/* Long-running Arduino builds use short HTTP requests, idempotent jobs and clear status messages. */
(function (root) {
  "use strict";

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function jsonRequest(url, options) {
    let response;
    try {
      response = await fetch(url, options);
    } catch (_error) {
      const error = new Error("The build service could not be reached.");
      error.retryable = true;
      throw error;
    }

    const body = await response.text();
    let data;
    try {
      data = JSON.parse(body);
    } catch (_error) {
      const statusHint = response.status ? " (HTTP " + response.status + ")" : "";
      const error = new Error("The build service returned an unreadable response" + statusHint + ". Check the Render deployment.");
      error.retryable = response.status >= 500 || response.status === 408 || response.status === 429;
      throw error;
    }

    if (!response.ok) {
      const error = new Error(data.error || data.output || "Build service returned HTTP " + response.status + ".");
      error.status = response.status;
      error.retryable = response.status >= 500 || response.status === 408 || response.status === 429;
      throw error;
    }

    return data;
  }

  async function requestWithRetry(url, options, onStatus, label, attempts = 6) {
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        return await jsonRequest(url, options);
      } catch (error) {
        if (!error.retryable || attempt === attempts - 1) throw error;
        const wait = Math.min(12000, 1200 * (2 ** attempt));
        onStatus(label + " Retrying in " + Math.ceil(wait / 1000) + "s…");
        await sleep(wait);
      }
    }
    throw new Error("The build service did not respond.");
  }

  function makeRequestId() {
    if (root.crypto?.randomUUID) return root.crypto.randomUUID();
    return "build-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }

  async function run(api, payload, onStatus = () => {}) {
    onStatus("Checking the build service…");
    const health = await requestWithRetry(
      api + "/health",
      { method: "GET", cache: "no-store" },
      onStatus,
      "The build service is waking."
    );

    if (health.arduino_cli_available === false) {
      throw new Error("Arduino CLI is missing from the build service. Review the Render build logs and redeploy.");
    }

    const board = String(payload.board || "arduino:avr:uno");
    const coreId = board.split(":").slice(0, 2).join(":");
    if (health.core_check_ok && Array.isArray(health.installed_cores) && !health.installed_cores.includes(coreId)) {
      const coreName = coreId === "esp32:esp32" ? "ESP32" : coreId === "arduino:avr" ? "Arduino AVR" : coreId;
      throw new Error(coreName + " board support is missing from the build service. Check that the latest Render deploy completed its core-install step.");
    }

    const requestId = makeRequestId();
    const body = JSON.stringify({ ...payload, request_id: requestId });
    onStatus("Starting the " + (board.startsWith("esp32:") ? "ESP32" : "Arduino") + " compiler…");
    const started = await requestWithRetry(
      api + "/compile-jobs",
      { method: "POST", headers: { "Content-Type": "application/json" }, body },
      onStatus,
      "The build service is starting."
    );

    if (!started.job_id) {
      throw new Error("The build service did not return a job ID. Redeploy the API.");
    }

    const deadline = Date.now() + 15 * 60 * 1000;
    let failures = 0;

    while (Date.now() < deadline) {
      await sleep(2000);
      let job;
      try {
        job = await requestWithRetry(
          api + "/compile-jobs/" + encodeURIComponent(started.job_id),
          { method: "GET", cache: "no-store" },
          message => onStatus(message),
          "Compiler status is temporarily unavailable.",
          5
        );
        failures = 0;
      } catch (error) {
        if (error.status === 404) {
          throw new Error("The compiler lost this build job, usually after a server restart. Start the compile again.");
        }
        if (!error.retryable || ++failures >= 4) throw error;
        onStatus("Reconnecting to the compiler…");
        continue;
      }

      if (job.status === "done" || job.status === "error") {
        return job.result || { success: false, output: "The build service returned an empty result." };
      }
      onStatus(job.status === "queued" ? "Waiting for the compiler queue…" : "Compiling on the build server…");
    }

    throw new Error("The build exceeded 15 minutes. Check the build service logs and try again.");
  }

  root.GuideCompile = { run };
})(window);

