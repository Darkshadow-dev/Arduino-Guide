/* Shared local and hosted GSE / Arduino CLI API endpoint selection. */
(function (root) {
  "use strict";

  const localHost = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const local = "http://127.0.0.1:5000";
  const hosted = "https://arduino-guide-6.onrender.com";

  root.GSEConfig = Object.freeze({
    apiBase: localHost ? local : hosted,
    localBase: local,
    hostedBase: hosted,
    healthUrl: (localHost ? local : hosted) + "/health",
    cliReleasesUrl: "https://github.com/arduino/arduino-cli/releases",
    cliInstallUrl: "https://arduino.github.io/arduino-cli/latest/installation/"
  });
})(window);
