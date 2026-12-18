// Service worker for the installable app (PWA).
// - Page loads are left to the browser while online, so content and sign-in
//   state are never stale and a page load that is cancelled (a redirect
//   right after sign-in or sign-out) never turns into an error page. Only
//   without a connection is the designed offline page shown instead of the
//   browser's own error.
// - Hashed build files and icons are cached after first use.
// Bump CACHE_NAME when the offline page or the files below change; the old
// cache (which held the previous design's home page) is deleted on activate.
const CACHE_NAME = "oresundsvet-v3";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [
  OFFLINE_URL,
  "/offline.css",
  "/images/site/logo.webp",
  "/images/site/pattern.webp",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    // Online: do not call respondWith, the browser loads the page itself.
    if (self.navigator.onLine) return;
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL).then((page) => page ?? Response.error()))
    );
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/images/site/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          })
      )
    );
  }
});
