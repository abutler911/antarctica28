/* Offline support for the Antarctica 2028 page.
   - Page, styles and scripts: try the network first (so updates show straight
     away), fall back to the saved copy when offline.
   - Photos and fonts: use the saved copy, refreshing it in the background.
   - The shared checklist (/api/...) is never cached.
   Bump VERSION when the list of core files changes. */
const VERSION = "v1";
const CACHE = "antarctica28-" + VERSION;
const CORE = [
  "/", "/index.html", "/styles.css", "/script.js", "/updates.js", "/manifest.webmanifest",
  "/images/hero-iceberg.jpg", "/images/buenos-aires.jpg", "/images/ushuaia.jpg",
  "/images/zodiac.jpg", "/images/gentoo-chicks.jpg", "/images/humpback.jpg",
  "/images/iceberg.jpg", "/images/ship.jpg", "/images/gentoo.jpg",
  "/images/icon-192.png", "/images/icon-180.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Save each file separately so one missing file doesn't stop the rest.
    await Promise.allSettled(CORE.map((url) => cache.add(new Request(url, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("antarctica28-") && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) return saved;
    if (request.mode === "navigate") {
      const home = await cache.match("/");
      if (home) return home;
    }
    throw err;
  }
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request);
  const refresh = fetch(request).then((fresh) => {
    if (fresh && (fresh.ok || fresh.type === "opaque")) cache.put(request, fresh.clone());
    return fresh;
  }).catch(() => saved);
  if (saved) { event.waitUntil(refresh); return saved; }
  return refresh;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!sameOrigin && !isFont) return;
  if (sameOrigin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/.netlify/"))) return;
  if (sameOrigin && url.pathname.startsWith("/calendar/")) return;

  if (isFont || /\.(jpe?g|png|webp|svg|gif)$/i.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, event));
  } else {
    event.respondWith(networkFirst(request));
  }
});
