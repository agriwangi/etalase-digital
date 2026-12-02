/* Etalase Digital — Service Worker v1.0 (MANDIRI)
   Aset statis: cache-first. Halaman HTML: network-first (fallback cache saat offline).
   Permintaan ke Apps Script (API) TIDAK pernah di-cache. */
const VERSI = 'etalase-v1.0';
const ASET = ['/', '/index.html', '/css/style.css?v=1.0', '/js/config.js?v=1.0', '/js/api.js?v=1.0', '/js/app.js?v=1.0',
  '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                // API GAS, font, pixel → langsung ke jaringan
  if (url.pathname.startsWith('/admin')) return;             // dashboard selalu segar
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(VERSI).then((ca) => ca.put('/index.html', c)); return r; })
      .catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok && r.type === 'basic') { const c = r.clone(); caches.open(VERSI).then((ca) => ca.put(req, c)); }
    return r;
  })));
});
