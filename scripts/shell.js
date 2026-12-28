const cacheName = "sv-shell-__RELEASE__";
const statics = new Set(__SHELL__);
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        Array.from(
          statics,
          (p) => new Request(p, { cache: "reload", credentials: "same-origin", redirect: "error" }),
        ),
      );
    })(),
  ),
);
// Let existing windows finish with their release. Never force-reload a draft.
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("sv-shell-") && key !== cacheName) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const r = event.request,
    u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin || !statics.has(u.pathname)) return;
  if (u.pathname === "/" && (u.search || r.mode !== "navigate")) return;
  if (u.search || r.headers.has("range")) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(u.pathname)) || fetch(r);
    })(),
  );
});
