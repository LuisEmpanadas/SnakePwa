const CACHE_NAME = "snake-pwa-cache-v2";
const FILES = [
  "index.html",
  "style.css",
  "game.js",
  "manifest.json",
  "icons/snake.svg",
  "icons/icon-192.svg",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((k) => {
            if (k !== CACHE_NAME) return caches.delete(k);
            return null;
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const req = event.request;

  // Network-first for navigations and crucial assets
  const acceptHeader = req.headers.get("Accept") || "";
  if (
    acceptHeader.includes("text/html") ||
    req.url.endsWith(".css") ||
    req.url.endsWith(".js")
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || caches.match("index.html")),
        ),
    );
    return;
  }

  // Fallback to cache-first for other resources
  event.respondWith(
    caches
      .match(req)
      .then((resp) => resp || fetch(req))
      .catch(() => caches.match("index.html")),
  );
});
