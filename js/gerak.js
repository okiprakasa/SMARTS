// Gerak & navigasi: kapsul bilah segmen yang bergeser, tombol Kembali HP, dan geser layar antar menu.
// Semua efek mati bila perangkat memilih "kurangi gerakan".
const tenang = matchMedia('(prefers-reduced-motion: reduce)');

// ------------------------------------------------------------------ transisi seluruh layar
/**
 * Ubah tampilan dengan View Transitions API: layar lama memudar ke layar baru, bukan berganti mendadak.
 * gaya 'pudar' (ganti bahasa, tampilan ringkas) atau 'tema' (lingkaran menyebar dari elemen asal).
 * Browser tanpa dukungan atau "kurangi gerakan": langsung berubah.
 */
export function transisi(ubah, { gaya = 'pudar', asal = null } = {}) {
  if (tenang.matches || !document.startViewTransition || document.visibilityState !== 'visible') { ubah(); return Promise.resolve(); }
  const root = document.documentElement;
  root.dataset.vt = gaya;
  if (asal) {
    const r = asal.getBoundingClientRect();
    root.style.setProperty('--vt-x', `${r.left + r.width / 2}px`);
    root.style.setProperty('--vt-y', `${r.top + r.height / 2}px`);
  }
  let t;
  try { t = document.startViewTransition(ubah); } catch { delete root.dataset.vt; ubah(); return Promise.resolve(); }
  t.ready.catch(() => {}); // animasinya dibatalkan browser (mis. jendela diubah ukurannya); layarnya tetap berganti
  t.finished.finally(() => { if (root.dataset.vt === gaya) delete root.dataset.vt; });
  return t.updateCallbackDone.catch(() => {});
}

// ------------------------------------------------------------------ kapsul bilah segmen
const letak = new Map(); // id bilah -> letak kapsul terakhir, agar tetap bergeser walau bilahnya digambar ulang
/** Letakkan kapsul di belakang pilihan aktif pada semua .seg ber-id (lihat .seg.berpil di app.css). */
export function aturPil() {
  for (const seg of document.querySelectorAll('.seg[id]')) {
    const b = seg.querySelector('button.active');
    if (!b || !b.offsetWidth) continue;
    const baru = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight];
    const lama = letak.get(seg.id);
    const pasang = (v) => ['x', 'y', 'w', 'h'].forEach((k, i) => seg.style.setProperty(`--pil-${k}`, `${v[i]}px`));
    if (!seg.classList.contains('berpil')) {
      pasang(lama || baru);
      seg.classList.add('berpil');
      void seg.offsetWidth; // mulai dari letak lama, lalu bergeser
    }
    pasang(baru);
    letak.set(seg.id, baru);
  }
}
addEventListener('resize', aturPil);
// bilah yang pilihannya hanya ditandai 'active' oleh pemiliknya: kapsulnya tetap ikut bergeser sesudah diketuk
document.addEventListener('click', (e) => { if (e.target.closest?.('.seg[id]')) requestAnimationFrame(aturPil); });

// ------------------------------------------------------------------ tombol Kembali
// Riwayat browser dibuat sedalam layar yang terbuka: satu langkah untuk tiap lembar, form, dan menu selain Hitung.
// Menutup lewat tombol di layar memundurkan riwayatnya juga, jadi Kembali selalu menutup tepat satu lapis.
let atur = null;
let menunggu = 0; // history.go() milik sendiri yang popstate-nya belum datang
let jeda = 0;
const diRiwayat = () => history.state?.smarts || 0;

function samakan() {
  if (!atur || menunggu) return;
  const perlu = atur.kedalaman();
  const ada = diRiwayat();
  for (let i = ada + 1; i <= perlu; i++) history.pushState({ smarts: i }, '');
  if (perlu < ada) {
    menunggu = setTimeout(() => { menunggu = 0; }, 800);
    history.go(perlu - ada);
  }
}
/** Panggil setiap kali lembar, form, atau menu berubah. Pengurangan ditunda sebentar: sering langsung disusul lembar lain. */
export function sinkronKembali() {
  if (!atur) return;
  clearTimeout(jeda);
  if (atur.kedalaman() >= diRiwayat()) samakan(); else jeda = setTimeout(samakan, 120);
}
/** kedalaman(): jumlah lapis di atas halaman Hitung. mundur(): tutup satu lapis; false bila tidak bisa ditutup. */
export function pasangKembali(opsi) {
  atur = opsi;
  history.scrollRestoration = 'manual'; // go() yang mengatur letak gulir; pemulihan browser datang terlambat dan menarik layar yang sudah digulir
  addEventListener('beforeunload', () => clearTimeout(jeda)); // history.go() di tengah muat ulang membatalkan muat ulangnya
  addEventListener('popstate', () => {
    if (menunggu) { clearTimeout(menunggu); menunggu = 0; samakan(); return; }
    while (atur.kedalaman() > diRiwayat()) if (!atur.mundur()) break;
    sinkronKembali(); // lapis yang tidak bisa ditutup (mis. aplikasi terkunci) mendapat langkahnya kembali
  });
}

// ------------------------------------------------------------------ geser layar antar menu
const bisaDigulirMendatar = (el, batas) => {
  for (let x = el; x && x !== batas; x = x.parentElement) {
    if (x.scrollWidth > x.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true;
  }
  return false;
};
/** boleh(): keadaan layar mengizinkan. tetangga(arah): menu di sebelahnya atau null. pindah(menu, arah). */
export function pasangGeser(el, { boleh, tetangga, pindah }) {
  let g = null;
  const lepas = () => {
    el.style.transition = 'transform .22s cubic-bezier(.2, .8, .2, 1), opacity .22s';
    el.style.transform = '';
    el.style.opacity = '';
    setTimeout(() => { if (!g) el.style.transition = ''; }, 240);
  };
  el.addEventListener('touchstart', (e) => {
    if (g?.kunci) lepas();
    g = null;
    const t = e.touches[0];
    // 24px dari tepi milik sistem (gestur Kembali); kolom yang sedang diketik dan daftar mendatar tidak diganggu
    if (e.touches.length > 1 || t.clientX < 24 || t.clientX > innerWidth - 24 || !boleh()) return;
    if (e.target === document.activeElement || e.target.closest('input[type=range], textarea') || bisaDigulirMendatar(e.target, el)) return;
    g = { x: t.clientX, y: t.clientY, t: e.timeStamp, dx: 0, kunci: false };
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!g) return;
    if (e.touches.length > 1) { if (g.kunci) lepas(); g = null; return; }
    const dx = e.touches[0].clientX - g.x;
    const dy = e.touches[0].clientY - g.y;
    if (!g.kunci) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { g = null; return; } // menggulir
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.7) return;
      g.kunci = true;
      el.style.transition = 'none';
    }
    g.dx = dx;
    if (tenang.matches) return;
    const ada = tetangga(dx < 0 ? 1 : -1);
    el.style.transform = `translateX(${dx * (ada ? 0.55 : 0.15)}px)`;
    el.style.opacity = ada ? String(1 - Math.min(0.45, Math.abs(dx) / innerWidth)) : '';
  }, { passive: true });
  const selesai = (e) => {
    const s = g;
    g = null;
    if (!s?.kunci) return;
    const arah = s.dx < 0 ? 1 : -1;
    const menu = tetangga(arah);
    const laju = Math.abs(s.dx) / Math.max(1, e.timeStamp - s.t);
    if (e.type === 'touchcancel' || !menu || !boleh() || !(Math.abs(s.dx) > innerWidth * 0.26 || (laju > 0.45 && Math.abs(s.dx) > 40))) { lepas(); return; }
    el.style.transition = el.style.transform = el.style.opacity = '';
    pindah(menu, arah);
  };
  el.addEventListener('touchend', selesai);
  el.addEventListener('touchcancel', selesai);
}
