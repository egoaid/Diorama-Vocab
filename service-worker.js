const CACHE_NAME = "diorama-vocab-cache-v0.4.0-beta.1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/layout.css",
  "./css/diorama-stage.css",
  "./js/version.js",
  "./js/debug-logger.js",
  "./js/data-loader.js",
  "./js/audio-core.js",
  "./js/ui-render.js",
  "./js/app-main.js",
  "./data/pairs.json",
  "./data/situations.json",
  "./data/scenes.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.endsWith("version.json")) {
    event.respondWith(fetch(event.request, { cache: "no-store" }));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});
