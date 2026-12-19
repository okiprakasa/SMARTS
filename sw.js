// Service worker: simpan semua file aplikasi agar berjalan 100% offline.
// Naikkan VERSION setiap kali ada file yang berubah supaya pengguna mendapat pembaruan.
const VERSION = 'v2.7.1';
const CACHE = `sounding-${VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/calc.js',
  './js/db.js',
  './js/pdf.js',
  './js/qr.js',
  './js/reports.js',
  './js/seed.js',
  './js/util.js',
  './js/viz.js',
  './js/panduan.js',
  './js/asisten.js',
  './js/sync.js',
  './js/firebase-config.js',
  './js/tautan.js',
  './js/lihat.js',
  './lihat.html',
  './img/logo_bc.png',
  './icons/logo.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('sounding-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

// Cache-first untuk aset aplikasi; navigasi selalu jatuh ke index.html saat offline.
// SDK Firebase (URL berversi, tidak pernah berubah) disimpan di cache tersendiri agar login tetap bisa offline.
const FIREBASE_CACHE = 'firebase-sdk';
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method === 'GET' && url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith((async () => {
      const cache = await caches.open(FIREBASE_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      throw err;
    }
  })());
});
