// Pembaruan aplikasi: memasang service worker, menawarkan versi baru, dan tombol Periksa Pembaruan.
import { $, S } from './inti.js';
import { toast } from './lembar.js';

/** Tunggu service worker baru selesai mengunduh; mengembalikan false bila gagal. */
function tungguTerunduh(w) {
  return new Promise((res) => {
    const cek = () => { if (w.state === 'redundant') res(false); else if (w.state !== 'installing') res(true); };
    w.addEventListener('statechange', cek);
    cek();
  });
}

/** Nomor versi service worker yang menunggu dipasang, mis. '4.7.0'; '' bila tidak dijawab. */
function versiSW(w) {
  return new Promise((res) => {
    const k = new MessageChannel();
    k.port1.onmessage = (e) => res(String(e.data || ''));
    setTimeout(() => res(''), 2000);
    try { w.postMessage('versi', [k.port2]); } catch { res(''); }
  });
}

/** Tombol "Check Update" di Setelan: tanya server, unduh, lalu tombolnya berubah menjadi "Pasang Pembaruan". */
export function pasangCekUpdate() {
  const btn = $('#btnCekUpdate');
  const label = $('span', btn);
  const ket = (t) => { $('#updStatus').textContent = t; };
  const tampil = (el) => el.isConnected; // Setelan bisa digambar ulang selagi menunggu
  const siapPasang = async (reg) => {
    label.textContent = 'Pasang Pembaruan';
    btn.classList.add('siap');
    btn.disabled = false;
    btn.onclick = () => { btn.disabled = true; if (reg.waiting) reg.waiting.postMessage('skipWaiting'); else location.reload(); };
    const v = await versiSW(reg.waiting);
    if (tampil(btn)) ket(`${v ? `Versi baru ${v}` : 'Pembaruan'} siap dipasang. Isian yang belum disimpan tetap ada sebagai draf.`);
  };
  const cek = async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!tampil(btn)) return;
    if (!reg) { ket('Pembaruan tidak tersedia di browser ini. Muat ulang halaman untuk memakai versi terbaru.'); return; }
    if (!reg.waiting && !navigator.onLine) { ket('Perangkat sedang offline. Sambungkan internet untuk memeriksa pembaruan.'); return; }
    btn.disabled = true;
    ket('Memeriksa pembaruan…');
    try {
      if (navigator.onLine) await reg.update();
      const w = reg.installing;
      if (w) {
        if (tampil(btn)) ket('Mengunduh pembaruan…');
        if (!(await tungguTerunduh(w))) throw new Error('unduhan gagal');
      }
      if (!tampil(btn)) return;
      if (reg.waiting) { siapPasang(reg); return; }
      ket('Aplikasi sudah versi terbaru.');
    } catch {
      if (!tampil(btn)) return;
      if (reg.waiting) { siapPasang(reg); return; }
      ket('Tidak bisa memeriksa pembaruan. Periksa internet, lalu coba lagi.');
    }
    btn.disabled = false;
  };
  btn.onclick = cek;
  navigator.serviceWorker?.getRegistration().then((reg) => { if (reg?.waiting && navigator.serviceWorker.controller && tampil(btn)) siapPasang(reg); });
}

export function daftarSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const tawarkan = async (w) => {
      const v = await versiSW(w);
      toast(v ? `Versi baru ${v} tersedia` : 'Versi baru aplikasi tersedia', '', { label: 'Muat ulang', fn: () => w.postMessage('skipWaiting') });
    };
    if (reg.waiting && navigator.serviceWorker.controller) tawarkan(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) tawarkan(w);
      });
    });
    // Aplikasi terpasang jarang ditutup penuh: cek pembaruan setiap kali kembali ke layar (paling sering 1×/10 menit)
    let terakhirCek = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine && Date.now() - terakhirCek > 10 * 60 * 1000) {
        terakhirCek = Date.now();
        reg.update().catch(() => {});
      }
    });
  }).catch(() => {});
  // Muat ulang hanya saat pembaruan (sudah ada SW sebelumnya), bukan pada kunjungan pertama
  let reloaded = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) { reloaded = false; return; }
    reloaded = true;
    // Keluar tidak boleh terputus di tengah jalan, begitu juga video DraftVision yang sedang dikirim atau dibaca
    const muat = () => { if (S.sedangKeluar || document.querySelector('.lihat-lapis iframe[src^="draftvision"]')) setTimeout(muat, 500); else location.reload(); };
    muat();
  });
}
