// SIGAP v4.0 - service worker.
// Ganti VERSI_CACHE setiap kali index.html diubah, supaya HP yang sudah memasang aplikasi ikut memuat versi baru.
const VERSI_CACHE = 'sigap-v4.0';
const FILE_INTI = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI_CACHE).then(c => c.addAll(FILE_INTI)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nama => Promise.all(nama.filter(n => n !== VERSI_CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Data stasiun (Apps Script) tidak pernah disimpan: selalu langsung ke jaringan
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  // Chart.js dan font: cache dulu, jaringan sebagai cadangan
  if (url.origin !== location.origin) {
    if (/cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.hostname)) {
      e.respondWith(caches.open(VERSI_CACHE).then(c => c.match(req).then(hit => hit ||
        fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }))));
    }
    return;
  }
  // File aplikasi: jaringan dulu (selalu versi terbaru), cache bila offline
  e.respondWith(fetch(req).then(res => {
    const salin = res.clone();
    caches.open(VERSI_CACHE).then(c => c.put(req, salin));
    return res;
  }).catch(() => caches.match(req).then(hit => hit || caches.match('index.html'))));
});
