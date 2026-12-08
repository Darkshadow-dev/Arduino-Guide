
const CACHE_VERSION = "arduino-guide-v1.5.16";
const CORE_CACHE = CACHE_VERSION + "-core";
const ASSET_CACHE = CACHE_VERSION + "-assets";

self.addEventListener("install", event => {

    event.waitUntil((async () => {

        await caches.open(CORE_CACHE);

        await self.skipWaiting();

    })());

});


self.addEventListener("activate", event => {

    event.waitUntil((async () => {

        const names = await caches.keys();

        await Promise.all(
            names.map(name => {

                if (
                    name.startsWith("arduino-guide-") &&
                    name !== CORE_CACHE &&
                    name !== ASSET_CACHE
                ) {
                    return caches.delete(name);
                }

            })
        );

        await self.clients.claim();

    })());

});


self.addEventListener("message", event => {
    if (event.data?.type !== "CACHE_GUIDE") return;
    const port = event.ports?.[0];
    const urls = Array.isArray(event.data.urls) ? [...new Set(event.data.urls)] : [];
    const external = Array.isArray(event.data.externalAssets) ? event.data.externalAssets : [];
    const jobs = [...urls.map(url => ({ url, key: url })), ...external];
    event.waitUntil((async () => {
        const cache = await caches.open(CORE_CACHE);
        let done = 0, failed = [];
        for (const job of jobs) {
            try {
                const request = new Request(job.url, { cache: "reload", mode: job.url.startsWith("http") ? "cors" : "same-origin" });
                const response = await fetch(request);
                if (!response.ok) throw new Error(String(response.status));
                const cacheRequest = job.key === job.url ? request : new Request(new URL(job.key, self.location.href));
                await cache.put(cacheRequest, response);
            } catch (error) { failed.push(job.url); }
            done++;
            port?.postMessage({ type: "CACHE_PROGRESS", done, total: jobs.length, failed: failed.length });
        }
        port?.postMessage({ type: "CACHE_COMPLETE", done, total: jobs.length, failed });
    })());
});

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith((async () => {

        const cached = await caches.match(request);

        if (cached) return cached;

        try {

            const response = await fetch(request);

            if (response.ok) {

                const cache = await caches.open(ASSET_CACHE);

                await cache.put(
                    request,
                    response.clone()
                );

            }

            return response;

        } catch (error) {

            if (request.mode === "navigate") {

                const fallback = await caches.match(
                    "./Arduino%20Guide.html"
                );

                if (fallback) return fallback;

            }

            return new Response(
                "This Arduino Guide resource is not available offline.",
                { status: 503 }
            );

        }

    })());

});

