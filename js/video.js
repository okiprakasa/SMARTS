// Video tutorial di Panduan. Kartunya membuka YouTube (`yt`). Yang punya `mb` (ukuran berkasnya) juga bisa disimpan di perangkat lewat video-simpan.js, lalu diputar di aplikasi tanpa internet.
// Berkasnya di folder video/ (tanpa narasi suara; versi HP 1080p, versi laptop 1440p berakhiran `-web`). `semua`: satu video untuk kedua versi.
// `bab`: [detik mulai, judul], judulnya diterjemahkan di kamus.js; hanya untuk pemutar di aplikasi.
import { esc } from './util.js';
import { sheet, laptop, toast, I } from './app.js';
import { sinkronKembali } from './gerak.js';
import { bisaSimpan, tersimpan, unduhan, bacaSimpanan, simpanVideo, hapusVideo, putarSimpanan } from './video-simpan.js';

export const VIDEO = [
  { id: 'umum', judul: 'Kenalan dengan SMARTS', dtk: 176, mb: 18, yt: 'https://youtu.be/Z3rPndqJJ_M', bab: [[5, 'Buka lewat browser'], [40, 'Lima menu di bawah layar'], [52, 'Coba dengan data contoh'], [70, 'Draft survey untuk muatan curah'], [79, 'Semua hasil ada di Laporan'], [108, 'Panduan di dalam aplikasi'], [134, 'Atur sesuai kebutuhan']] },
  { id: 'sounding', judul: 'Sounding sampai jadi Laporan BA', dtk: 169, mb: 18, yt: 'https://youtu.be/0r-LRHHYGnk', bab: [[5, 'Siapkan dulu'], [13, 'Isi tinggi cairan'], [28, 'Isi data tangki'], [36, 'Lihat baris yang dibaca'], [52, 'Isi density, hasilnya keluar'], [66, 'Simpan sebagai sounding awal'], [90, 'Ukur lagi sesudah muat'], [109, 'Pasangan sounding terpilih'], [132, 'Simpan dengan PIN']] },
  { id: 'draft', judul: 'Draft survey sampai jadi laporan', dtk: 197, mb: 20, yt: 'https://youtu.be/kd0FTqivQyU', bab: [[5, 'Survei dilakukan dua kali'], [14, 'Isi data kapal'], [33, 'Kenali angka draft'], [82, 'Baca tabel hidrostatik'], [107, 'Isi density air dan berat lain'], [117, 'Hasilnya langsung keluar'], [135, 'Simpan survei awal'], [147, 'Ulangi sesudah muat'], [169, 'Berat muatan sudah terhitung']] },
  { id: 'umum-web', judul: 'Kenalan dengan SMARTS', dtk: 175, mb: 21, yt: 'https://youtu.be/Omi9Llh-pH8', bab: [[5, 'Buka lewat browser'], [40, 'Lima menu di samping kiri'], [50, 'Coba dengan data contoh'], [71, 'Draft survey untuk muatan curah'], [79, 'Semua hasil ada di Laporan'], [107, 'Panduan di dalam aplikasi'], [133, 'Atur sesuai kebutuhan']] },
  { id: 'sounding-web', judul: 'Sounding sampai jadi Laporan BA', dtk: 168, mb: 24, yt: 'https://youtu.be/t1lGg0aw7iI', bab: [[5, 'Siapkan dulu'], [13, 'Isi tinggi cairan'], [28, 'Isi data tangki'], [36, 'Lihat baris yang dibaca'], [52, 'Isi density, hasilnya keluar'], [67, 'Simpan sebagai sounding awal'], [91, 'Ukur lagi sesudah muat'], [109, 'Pasangan sounding terpilih'], [132, 'Simpan dengan PIN']] },
  { id: 'draft-web', judul: 'Draft survey sampai jadi laporan', dtk: 188, mb: 25, yt: 'https://youtu.be/sRMmFjCHOW0', bab: [[5, 'Survei dilakukan dua kali'], [14, 'Isi data kapal'], [32, 'Kenali angka draft'], [78, 'Baca tabel hidrostatik'], [103, 'Isi density air dan berat lain'], [113, 'Hasilnya langsung keluar'], [130, 'Simpan survei awal'], [141, 'Ulangi sesudah muat'], [161, 'Berat muatan sudah terhitung']] },
  { id: 'belajar', semua: true, judul: 'Belajar draft survey dari nol', dtk: 1635, yt: 'https://youtu.be/78W0jluwAZ0' },
];

const jam = (d) => `${Math.floor(d / 60)}.${String(Math.floor(d % 60)).padStart(2, '0')}`;
const PUTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.200v11.600a.8.8 0 0 0 1.220.680l9.300-5.800a.8.8 0 0 0 0-1.360l-9.300-5.800a.8.8 0 0 0-1.220.680z"/></svg>';

const CEK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>';
const PERBESAR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
/**
 * Android: layar penuh buatan sendiri. Tombolnya di pojok kanan atas video; ikon bawaannya disembunyikan di panduan.css. Layar penuh bawaan Chrome selalu menampilkan pesan "To exit full screen…" yang tidak bisa diatur situs.
 * iPhone dan laptop tetap memakai tombol bawaannya, begitu juga browser lama tanpa popover.
 */
const layarSendiri = () => document.documentElement.classList.contains('android') && 'showPopover' in HTMLElement.prototype;

const LAJU = [0.75, 1, 1.25, 1.5, 1.75, 2];
const teksLaju = (x) => `${String(x).replace('.', ',')}×`;
let laju = 1; // tetap dipakai untuk video berikutnya sampai aplikasi ditutup

/** Versi yang ditampilkan: mengikuti perangkatnya sampai pengguna memilih sendiri. */
let pilihan = null;
const versi = () => pilihan ?? (laptop() ? 'laptop' : 'hp');
const tombolSimpan = (v) => {
  if (!v.mb || !bisaSimpan()) return '';
  if (tersimpan.has(v.id)) return `<span class="pd-simpan ada">${CEK}<span>Tersimpan</span></span>`;
  const u = unduhan.get(v.id);
  return u ? `<button type="button" class="pd-simpan" data-batal="${v.id}" aria-label="Batalkan unduhan" title="Batalkan unduhan">${I.x}<span data-tetap>${u.persen}%</span></button>`
    : `<button type="button" class="pd-simpan" data-simpan="${v.id}" aria-label="Simpan untuk offline" title="Simpan untuk offline">${I.download}<span>Simpan</span><small data-tetap>${v.mb} MB</small></button>`;
};
const kartu = () => VIDEO.filter((v) => v.semua || v.id.endsWith('-web') === (versi() === 'laptop')).map((v) => {
  const ada = tersimpan.has(v.id);
  const isi = `<span class="pd-video-sampul"><img src="img/video-${v.id}.jpg" alt="" width="640" height="360" loading="lazy" decoding="async"><i>${PUTAR}</i><small data-tetap>${jam(v.dtk)}</small></span><b>${v.judul}${ada ? '<span>Bisa tanpa internet</span>' : '<span data-tetap>YouTube ↗</span>'}</b>`;
  return `<div class="pd-video-kartu">${ada ? `<button type="button" data-video="${v.id}">${isi}</button>` : `<a href="${esc(v.yt)}" target="_blank" rel="noopener noreferrer" data-yt="${v.id}">${isi}</a>`}${tombolSimpan(v)}</div>`;
}).join('');
/** Gambar ulang kartu di layar (bila Panduan sedang terbuka) tanpa menghilangkan fokus keyboard. */
const segarkan = (fokus) => {
  const baris = document.querySelector('.pd-video-baris');
  if (!baris) return;
  const punya = fokus && baris.contains(document.activeElement);
  baris.innerHTML = kartu();
  if (punya) baris.querySelector(`[data-batal="${fokus}"], [data-simpan="${fokus}"], [data-video="${fokus}"]`)?.focus({ preventScroll: true });
};

async function simpan(id) {
  if (!navigator.onLine) { toast('Belum ada internet. Simpan videonya saat internet tersambung.', 'err'); return; }
  const kerja = simpanVideo(id, (persen) => { const el = document.querySelector(`[data-batal="${id}"] span`); if (el) el.textContent = `${persen}%`; });
  segarkan(id);
  try {
    await kerja;
    toast('Video tersimpan. Sekarang bisa ditonton tanpa internet.', 'ok');
  } catch (e) {
    if (e?.name === 'QuotaExceededError') toast('Penyimpanan perangkat tidak cukup untuk video ini.', 'err');
    else if (e?.name !== 'AbortError') toast('Video belum tersimpan. Periksa internet, lalu coba lagi.', 'err');
  }
  segarkan(id);
}

export const htmlVideo = () => `<section class="pd-video" aria-labelledby="pdVideoJudul"><div class="pd-video-kop"><h3 id="pdVideoJudul">Video tutorial</h3>
    <div class="seg" role="group" aria-label="Versi video">${[['hp', 'HP'], ['laptop', 'Laptop']].map(([v, l]) => `<button type="button" data-versi="${v}" aria-pressed="${versi() === v}"${versi() === v ? ' class="active"' : ''}>${l}</button>`).join('')}</div></div>
    ${bisaSimpan() ? '<p class="small muted pd-video-ket">Ketuk Simpan bila ingin menonton tanpa internet.</p>' : ''}
    <div class="pd-video-baris">${kartu()}</div></section>`;

export function pasangVideo(root) {
  const bagian = root.querySelector('.pd-video');
  if (!bagian) return;
  bacaSimpanan().then((ubah) => { if (ubah) segarkan(); }, () => { /* penyimpanan ditolak browser: kartunya tetap membuka YouTube */ });
  bagian.addEventListener('click', (e) => {
    const v = e.target.closest('[data-versi]')?.dataset.versi;
    if (v) {
      pilihan = v;
      for (const b of bagian.querySelectorAll('[data-versi]')) { b.classList.toggle('active', b.dataset.versi === v); b.setAttribute('aria-pressed', b.dataset.versi === v); }
      segarkan();
    }
    const t = e.target.closest('[data-video], [data-yt], [data-simpan], [data-batal]')?.dataset ?? {};
    if (t.video) bukaVideo(t.video);
    if (t.simpan) simpan(t.simpan);
    if (t.batal) unduhan.get(t.batal)?.batal.abort();
    if (t.yt && !navigator.onLine) { // tanpa ini yang terbuka hanya halaman galat browser
      e.preventDefault();
      toast(VIDEO.find((x) => x.id === t.yt).mb ? 'Belum ada internet. Simpan videonya saat internet tersambung.' : 'Belum ada internet. Video ini hanya ada di YouTube.', 'err');
    }
  });
}

let membuka = false; // ketukan ganda tidak membuka dua lembar
/** Memutar video yang sudah disimpan. */
export async function bukaVideo(id) {
  const v = VIDEO.find((x) => x.id === id);
  if (!v || membuka) return;
  membuka = true;
  const src = await putarSimpanan(id).catch(() => null);
  membuka = false;
  if (!src) {
    await bacaSimpanan().catch(() => {});
    segarkan();
    toast('Simpanan video ini sudah tidak ada di perangkat. Simpan lagi, atau tonton di YouTube.', 'err');
    return;
  }
  const sendiri = layarSendiri();
  sheet({
    title: v.judul,
    body: `<div class="pd-layar"><video class="pd-putar" controls${sendiri ? ' controlslist="nofullscreen"' : ''} playsinline preload="metadata" poster="img/video-${v.id}.jpg" src="${src}" width="1280" height="720"></video>${sendiri ? `<button type="button" class="pd-penuh" aria-label="Layar penuh" title="Layar penuh">${PERBESAR}</button><button type="button" class="pd-laju" aria-label="Kecepatan video" title="Kecepatan video"><span data-tetap>1×</span></button>` : ''}</div>
      <div class="pd-kecepatan"><span class="small muted" id="pdLaju">Kecepatan</span><div class="seg" role="group" aria-labelledby="pdLaju">${LAJU.map((x) => `<button type="button" data-laju="${x}" data-tetap>${teksLaju(x)}</button>`).join('')}</div></div>
      <div class="alert err" role="alert" hidden>Video belum bisa diputar. Hapus simpanannya lalu simpan lagi, atau tonton di YouTube.</div>
      <p class="small muted">${laptop() ? 'Penjelasannya tertulis di video, tanpa suara narasi. Buka layar penuh agar lebih jelas. Tekan panah kiri atau kanan di keyboard untuk mundur atau maju 5 detik.' : 'Penjelasannya tertulis di video, tanpa suara narasi. Putar HP ke samping dan buka layar penuh agar lebih jelas.'}</p>
      <div class="pd-video-aksi"><a class="btn secondary block" href="${esc(v.yt)}" target="_blank" rel="noopener noreferrer">Tonton di YouTube</a><button type="button" class="btn secondary block" data-hapus-video>${I.trash}<span>Hapus Simpanan</span></button></div>
      <ol class="pd-bab">${v.bab.map(([d, j]) => `<li><button type="button" data-dtk="${d}"><span data-tetap>${jam(d)}</span><b>${j}</b></button></li>`).join('')}</ol>`,
    onMount(el, close) {
      const vid = el.querySelector('video');
      const wadah = el.querySelector('.pd-layar');
      const bPenuh = el.querySelector('.pd-penuh');
      const bLaju = el.querySelector('.pd-laju');
      const tulisLaju = () => {
        laju = vid.playbackRate;
        if (bLaju) bLaju.firstElementChild.textContent = teksLaju(laju);
        for (const b of el.querySelectorAll('[data-laju]')) { const ya = +b.dataset.laju === laju; b.classList.toggle('active', ya); b.setAttribute('aria-pressed', ya); }
      };
      vid.defaultPlaybackRate = laju; vid.playbackRate = laju; tulisLaju();
      bLaju?.addEventListener('click', () => { vid.playbackRate = LAJU.find((x) => x > vid.playbackRate) ?? LAJU[0]; tulisLaju(); });
      el.querySelector('.pd-kecepatan').addEventListener('click', (e) => { const b = e.target.closest('[data-laju]'); if (b) { vid.playbackRate = +b.dataset.laju; tulisLaju(); } });
      vid.addEventListener('ratechange', tulisLaju); // juga saat diubah lewat menu bawaan browser
      // popover: tampil di atas segalanya tanpa memindahkan videonya, jadi putarannya tidak terputus
      const aturPenuh = (ya) => {
        if (ya) { wadah.popover = 'manual'; wadah.showPopover(); } else wadah.removeAttribute('popover');
        wadah.classList.toggle('penuh', ya);
        // menu titik tiga bawaan Chrome tidak ikut diputar bersama videonya, jadi keluar dari layar: isinya dikosongkan selama layar penuh, kecepatannya lewat .pd-laju
        vid.setAttribute('controlslist', ya ? 'nofullscreen nodownload noplaybackrate noremoteplayback' : 'nofullscreen');
        vid.disablePictureInPicture = ya; vid.disableRemotePlayback = ya;
        bPenuh.innerHTML = ya ? I.x : PERBESAR;
        for (const a of ['aria-label', 'title']) bPenuh.setAttribute(a, ya ? 'Keluar dari layar penuh' : 'Layar penuh');
        sinkronKembali(); // tombol Kembali HP keluar dari layar penuh dulu, baru menutup lembarnya
      };
      bPenuh?.addEventListener('click', () => aturPenuh(!wadah.classList.contains('penuh')));
      const tombol = [...el.querySelectorAll('[data-dtk]')];
      // tanpa atribut autoplay: salinan lembar saat ditutup (lembarPergi) tidak ikut berbunyi
      const putar = () => vid.play().catch(() => { /* ditolak browser: pengguna menekan putar sendiri */ });
      putar();
      // panah kiri/kanan langsung jalan tanpa mengklik videonya dulu. Ditangkap lebih dulu (capture) agar geseran bawaan Chrome (1% durasi) tidak ikut terhitung
      const geser = (e) => {
        if (e.key === 'Escape' && wadah.classList.contains('penuh')) { e.stopPropagation(); aturPenuh(false); return; }
        const arah = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!arah || el.inert || !vid.duration || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); e.stopPropagation();
        const habis = vid.ended;
        vid.currentTime = Math.min(Math.max(vid.currentTime + arah * 5, 0), vid.duration);
        if (habis && arah < 0) putar();
      };
      document.addEventListener('keydown', geser, true);
      const lepas = new MutationObserver(() => { if (!el.isConnected) { lepas.disconnect(); document.removeEventListener('keydown', geser, true); vid.pause(); URL.revokeObjectURL(src); } });
      lepas.observe(el.parentNode, { childList: true });
      el.querySelector('[data-hapus-video]').addEventListener('click', async () => {
        try { await hapusVideo(id); } catch { toast('Simpanan belum terhapus. Coba lagi.', 'err'); return; }
        close();
        segarkan();
        toast('Simpanan video dihapus.');
      });
      vid.addEventListener('error', () => { el.querySelector('.alert').hidden = false; });
      vid.addEventListener('playing', () => { el.querySelector('.alert').hidden = true; });
      vid.addEventListener('timeupdate', () => {
        const kini = tombol.filter((b) => +b.dataset.dtk <= vid.currentTime + 0.3).pop();
        for (const b of tombol) if (b === kini) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      el.querySelector('.pd-bab').addEventListener('click', (e) => {
        const b = e.target.closest('[data-dtk]');
        if (!b) return;
        vid.currentTime = +b.dataset.dtk;
        putar();
        vid.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    },
  });
}
