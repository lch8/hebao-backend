// Hebao PWA Service Worker — Network-First HTML/JS/CSS (zero version skew) + Cache-First immutable audio/icons.
const SHELL_CACHE = 'hebao-shell-v20261130a';
const ASSET_CACHE = 'hebao-assets-v20261130a';
const MEDIA_CACHE = 'hebao-media-v1';

const PRECACHE_URLS = [
  '/delft/manifest.webmanifest',
  '/delft/icon-192.png',
  '/delft/icon-512.png',
  '/delft/apple-touch-icon.png',
  '/delft/favicon.svg',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(ASSET_CACHE).then(cache => cache.addAll(PRECACHE_URLS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  const keep = new Set([SHELL_CACHE, ASSET_CACHE, MEDIA_CACHE]);
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('hebao-') && !keep.has(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache live API responses or the service worker itself
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;

  // 1. HTML navigations: Network-First so new deploys show immediately, with offline cache fallback
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('/')))
    );
    return;
  }

  // 2. Immutable audio clips & icons: Cache-First for instant native playback
  if (
    url.pathname.startsWith('/delft/pulse-audio/') ||
    url.pathname.startsWith('/delft/a2-audio/') ||
    /\.(?:png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(cache =>
        cache.match(req).then(hit => {
          if (hit) return hit;
          return fetch(req).then(res => {
            if (res && res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
            return res;
          });
        })
      )
    );
    return;
  }

  // 3. Static JS/CSS/JSON/manifest: Network-First with ETag revalidation (prevents CSS/JS version skew across ES module imports) + offline cache fallback
  if (url.pathname.startsWith('/delft/')) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(res => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(ASSET_CACHE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.open(ASSET_CACHE).then(c => c.match(req)))
    );
  }
});
