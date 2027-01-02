// Service worker: simpan semua file aplikasi agar berjalan 100% offline.
// Naikkan VERSION setiap kali ada file yang berubah supaya pengguna mendapat pembaruan.
const VERSION = 'v5.48.0';
const CACHE = `sounding-${VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './css/laptop.css',
  './css/data.css',
  './css/panduan.css',
  './css/lihat.css',
  './font/jakarta-600.woff2',
  './js/app.js',
  './js/ikon.js',
  './js/inti.js',
  './js/data.js',
  './js/muat.js',
  './js/lembar.js',
  './js/pilihan.js',
  './js/layar.js',
  './js/isian.js',
  './js/isian-hitung.js',
  './js/hitung.js',
  './js/hitung-hasil.js',
  './js/hitung-html.js',
  './js/hitung-langkah.js',
  './js/laporan.js',
  './js/dokumen.js',
  './js/cetak.js',
  './js/tunda.js',
  './js/waktu.js',
  './js/kalender-waktu.js',
  './js/pilih-nama.js',
  './js/layar-pin.js',
  './js/setuju.js',
  './js/sambungan.js',
  './js/sesi.js',
  './js/pembaruan.js',
  './js/galat.js',
  './js/pasang.js',
  './js/samakan.js',
  './js/awal.js',
  './js/lebar.js',
  './js/calc.js',
  './js/bantuan.js',
  './js/singkatan.js',
  './js/angka-draft.js',
  './js/alur-tabel.js',
  './js/bahasa.js',
  './js/kamus.js',
  './js/db.js',
  './js/pdf.js',
  './js/qr.js',
  './js/reports.js',
  './js/seed.js',
  './js/util.js',
  './js/viz.js',
  './js/video.js',
  './js/video-simpan.js',
  './js/panduan.js',
  './js/contoh-barang.js',
  './js/contoh-draft.js',
  './js/contoh-kode.js',
  './js/gambar-laporan.js',
  './js/gambar-layar.js',
  './js/contoh-sounding.js',
  './js/istilah.js',
  './js/tandai-istilah.js',
  './js/isi-istilah.js',
  './js/isi-istilah-en.js',
  './js/isi-istilah-zh.js',
  './js/latihan-bahasa.js',
  './js/angka.js',
  './js/tabel.js',
  './js/tabel-ui.js',
  './js/riwayat-en.js',
  './js/riwayat-zh.js',
  './js/abjad.js',
  './js/latihan.js',
  './js/paket.js',
  './js/paket-soal.js',
  './js/permainan.js',
  './js/main-draft.js',
  './js/main-titik.js',
  './js/buku-kapal.js',
  './js/simulasi-panduan.js',
  './js/soal.js',
  './js/soal-draft.js',
  './js/peraturan.js',
  './js/gerak.js',
  './js/sorot.js',
  './js/kebijakan.js',
  './js/kebijakan-versi.js',
  './js/pembulatan.js',
  './js/xlsx.js',
  './js/fitur-akun.js',
  './js/fitur-ba.js',
  './js/bagi.js',
  './js/fitur-bagi.js',
  './js/fitur-info.js',
  './js/fitur-coba.js',
  './js/fitur-kunci.js',
  './js/kunci.js',
  './js/kata-pulih.js',
  './js/kapal-muat.js',
  './js/gambar-masuk.js',
  './js/fitur-contoh.js',
  './js/fitur-banding.js',
  './js/fitur-antara.js',
  './js/fitur-kapal.js',
  './js/reports-kapal.js',
  './js/fitur-rekap.js',
  './js/draft.js',
  './js/banding-survei.js',
  './js/banding-tangki.js',
  './js/isian-salah.js',
  './js/fitur-draft.js',
  './js/fitur-lapdraft.js',
  './js/ilustrasi-draft.js',
  './js/simulasi-draft.js',
  './js/alat-draft.js',
  './js/reports-draft.js',
  './js/fitur-tabel.js',
  './js/fitur-simpan.js',
  './js/fitur-lembar.js',
  './js/sampling.js',
  './js/fitur-periksa.js',
  './js/fitur-trim.js',
  './js/fitur-ekspor.js',
  './js/fitur-kalender.js',
  './js/fitur-master.js',
  './js/fitur-masuk.js',
  './js/fitur-panduan.js',
  './js/fitur-setelan.js',
  './js/identitas.js',
  './js/riwayat.js',
  './js/biometrik.js',
  './js/asisten.js',
  './js/sync.js',
  './js/pin.js',
  './js/sandi.js',
  './js/firebase-config.js',
  './js/appcheck.js',
  './js/alamat.js',
  './js/tautan.js',
  './js/lihat.js',
  './lihat.html',
  './js/gaya.js',
  './js/privasi.js',
  './css/privasi.css',
  './privasi.html',
  './js/kirim.js',
  './css/kirim.css',
  './kirim.html',
  './js/beta-tanda.js',
  './js/beta.js',
  './js/beta-kartu.js',
  './js/beta-bacaan.js',
  './js/beta-isian.js',
  './js/cadangan-video.js',
  './js/zip-kunci.js',
  './js/fitur-bacaan.js',
  './js/draftvision/sumber.js',
  './js/draftvision/tanda.js',
  './js/draftvision/tunggu.js',
  './js/draftvision/efek.js',
  './js/draftvision/saran-ketuk.js',
  './js/draftvision/excel-bacaan.js',
  './js/draftvision/simpan-bacaan.js',
  './js/draftvision/kirim-bacaan.js',
  './js/draftvision/layar.js',
  './css/draftvision.css',
  './draftvision.html',
  './img/video-umum.jpg',
  './img/video-sounding.jpg',
  './img/video-draft.jpg',
  './img/video-umum-web.jpg',
  './img/video-sounding-web.jpg',
  './img/video-draft-web.jpg',
  './img/video-belajar.jpg',
  './icons/logo.svg',
  './icons/icon.svg',
  './icons/smarts-s-192.png',
  './icons/smarts-s-512.png',
  './icons/smarts-s-maskable-512.png',
  './icons/apple-touch-icon.png',
  './img/draftvision-contoh.jpg',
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
  if (e.data === 'versi') e.ports[0]?.postMessage(VERSION.slice(1)); // ditanya aplikasi sebelum versi ini dipasang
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
  if (/\/(peraturan|video)\//.test(url.pathname)) return; // PDF dan video besar: langsung dari server, tidak memenuhi penyimpanan HP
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

// ------------------------------------------------------------ pengingat data belum sinkron (1, 3, 7 hari)
// Ringkasannya dititipkan aplikasi di IndexedDB (kv 'tunda'). Pemeriksaan berkala hanya jalan di browser yang
// mendukung Periodic Background Sync (Chrome Android, aplikasi terpasang); selain itu pengingat muncul saat aplikasi dibuka.
function kv(mode, fn) {
  return new Promise((res, rej) => {
    const buka = indexedDB.open('sounding-calculator');
    buka.onupgradeneeded = () => buka.transaction.abort(); // basis data belum dibuat aplikasi: jangan membuat yang kosong
    buka.onerror = () => rej(buka.error);
    buka.onsuccess = () => {
      const d = buka.result;
      const t = d.transaction('kv', mode);
      const q = fn(t.objectStore('kv'));
      t.oncomplete = () => { d.close(); res(q.result); };
      t.onerror = () => { d.close(); rej(t.error); };
    };
  });
}
async function ingatkanTunda({ online = false } = {}) {
  if (self.Notification?.permission !== 'granted') return;
  if (await kv('readonly', (s) => s.get('notifMati'))) return; // dimatikan di Setelan
  const jendela = await self.clients.matchAll({ type: 'window' });
  if (jendela.some((c) => c.visibilityState === 'visible')) return; // aplikasi sedang dibuka: sudah ada pengingat di layar
  const list = (await kv('readonly', (s) => s.get('tunda'))) || [];
  if (!list.length) return;
  const tingkat = (t) => { const h = (Date.now() - t) / 864e5; return h >= 7 ? 7 : h >= 3 ? 3 : h >= 1 ? 1 : 0; };
  const sudah = (await kv('readonly', (s) => s.get('tundaNotif'))) || {};
  if (!online && !list.some((x) => tingkat(x.t) > (sudah[x.id] || 0))) return;
  const hari = Math.floor((Date.now() - Math.min(...list.map((x) => x.t))) / 864e5);
  const nomor = list.filter((x) => x.nomor).length;
  const kirim = list.length - nomor;
  const bhs = await kv('readonly', (s) => s.get('bahasa')); // dipilih di Setelan
  const T = {
    id: { lang: 'id', nomor: `${nomor} laporan BA belum mendapat nomor`, kirim: `${kirim} data belum terkirim`, pisah: ', ',
      judul: online ? 'Internet sudah tersambung' : `Belum sinkron selama ${hari} hari`, ajak: '. Buka SMARTS untuk menyinkronkan.' },
    en: { lang: 'en', nomor: `BA reports without a number: ${nomor}`, kirim: `items not sent: ${kirim}`, pisah: ', ',
      judul: online ? 'Back online' : `Not synced for ${hari} day(s)`, ajak: '. Open SMARTS to sync.' },
    zh: { lang: 'zh-Hans', nomor: `${nomor} 份 BA 报告尚无编号`, kirim: `${kirim} 条数据未发送`, pisah: '，',
      judul: online ? '已连接互联网' : `已 ${hari} 天未同步`, ajak: '。请打开 SMARTS 进行同步。' },
  }[['en', 'zh'].includes(bhs) ? bhs : 'id'];
  const isi = [nomor ? T.nomor : '', kirim ? T.kirim : ''].filter(Boolean).join(T.pisah);
  await self.registration.showNotification(T.judul, {
    body: isi + T.ajak, tag: 'tunda', renotify: true, icon: './icons/smarts-s-192.png', badge: './icons/smarts-s-192.png', lang: T.lang,
  });
  if (!online) await kv('readwrite', (s) => s.put(Object.fromEntries(list.map((x) => [x.id, tingkat(x.t)])), 'tundaNotif'));
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'cek-tunda') e.waitUntil(ingatkanTunda()); });
self.addEventListener('sync', (e) => { if (e.tag === 'tunda-online') e.waitUntil(ingatkanTunda({ online: true })); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const c = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((x) => !/(lihat|privasi|kirim|draftvision)\.html/.test(x.url));
    if (c) await c.focus(); else await self.clients.openWindow('./');
  })());
});
