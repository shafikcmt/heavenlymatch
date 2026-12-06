/* HeavenlyMatch service worker.
 *
 * Kept intentionally minimal: a service worker with a `fetch` handler is a
 * hard requirement for PWA installability (so `beforeinstallprompt` fires).
 * Strategy = network-first passthrough, with the app shell ("/") cached so a
 * navigation still resolves when offline. This is NOT a full offline cache. */
const CACHE = 'hm-shell-v2';
const SHELL = ['/', '/offline.html'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Only intercept top-level navigations; everything else hits the network
  // directly so nothing (auth, uploads, API) is unexpectedly cached.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(request).then((c) => c || caches.match('/offline.html')).then((cached) => cached || Response.error())
      )
    );
  }
});
