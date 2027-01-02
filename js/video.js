// Video tutorial di Panduan. Kartunya membuka pemutar di aplikasi: videonya diputar dari YouTube (`yt`), atau dari simpanan di perangkat bila ada.
// Yang punya `mb` (ukuran berkasnya) bisa disimpan lewat tombol di pemutarnya (video-simpan.js), lalu diputar tanpa internet.
// Berkasnya di folder video/ (tanpa narasi suara; versi HP 1080p, versi laptop 1440p berakhiran `-web`). `semua`: satu video untuk kedua versi.
// `yt` boleh alamat playlist (lima bagian "Belajar draft survey"); `dtk`-nya jumlah semua bagian.
// `bab`: [detik mulai, judul], judulnya diterjemahkan di kamus.js.
import { esc } from './util.js';
import { I } from './ikon.js';
import { laptop } from './inti.js';
import { sheet, toast } from './lembar.js';
import { sinkronKembali } from './gerak.js';
import { bahasa } from './bahasa.js';
import { bisaSimpan, tersimpan, unduhan, bacaSimpanan, simpanVideo, hapusVideo, putarSimpanan } from './video-simpan.js';

export const VIDEO = [
  { id: 'umum', judul: 'Kenalan dengan SMARTS', dtk: 176, mb: 18, yt: 'https://youtu.be/Z3rPndqJJ_M', bab: [
    [5, 'Buka lewat browser'], [40, 'Lima menu di bawah layar'], [52, 'Coba dengan data contoh'], [70, 'Draft survey untuk muatan curah'],
    [79, 'Semua hasil ada di Laporan'], [108, 'Panduan di dalam aplikasi'], [134, 'Atur sesuai kebutuhan'],
  ] },
  { id: 'sounding', judul: 'Sounding sampai jadi Laporan BA', dtk: 169, mb: 18, yt: 'https://youtu.be/0r-LRHHYGnk', bab: [
    [5, 'Siapkan dulu'], [13, 'Isi tinggi cairan'], [28, 'Isi data tangki'], [36, 'Lihat baris yang dibaca'], [52, 'Isi density, hasilnya keluar'],
    [66, 'Simpan sebagai sounding awal'], [90, 'Ukur lagi sesudah muat'], [109, 'Pasangan sounding terpilih'], [132, 'Simpan dengan PIN'],
  ] },
  { id: 'draft', judul: 'Draft survey sampai jadi laporan', dtk: 197, mb: 20, yt: 'https://youtu.be/kd0FTqivQyU', bab: [
    [5, 'Survei dilakukan dua kali'], [14, 'Isi data kapal'], [33, 'Kenali angka draft'], [82, 'Baca tabel hidrostatik'],
    [107, 'Isi density air dan berat lain'], [117, 'Hasilnya langsung keluar'], [135, 'Simpan survei awal'], [147, 'Ulangi sesudah muat'],
    [169, 'Berat muatan sudah terhitung'],
  ] },
  { id: 'umum-web', judul: 'Kenalan dengan SMARTS', dtk: 175, mb: 21, yt: 'https://youtu.be/Omi9Llh-pH8', bab: [
    [5, 'Buka lewat browser'], [40, 'Lima menu di samping kiri'], [50, 'Coba dengan data contoh'], [71, 'Draft survey untuk muatan curah'],
    [79, 'Semua hasil ada di Laporan'], [107, 'Panduan di dalam aplikasi'], [133, 'Atur sesuai kebutuhan'],
  ] },
  { id: 'sounding-web', judul: 'Sounding sampai jadi Laporan BA', dtk: 168, mb: 24, yt: 'https://youtu.be/t1lGg0aw7iI', bab: [
    [5, 'Siapkan dulu'], [13, 'Isi tinggi cairan'], [28, 'Isi data tangki'], [36, 'Lihat baris yang dibaca'], [52, 'Isi density, hasilnya keluar'],
    [67, 'Simpan sebagai sounding awal'], [91, 'Ukur lagi sesudah muat'], [109, 'Pasangan sounding terpilih'], [132, 'Simpan dengan PIN'],
  ] },
  { id: 'draft-web', judul: 'Draft survey sampai jadi laporan', dtk: 188, mb: 25, yt: 'https://youtu.be/sRMmFjCHOW0', bab: [
    [5, 'Survei dilakukan dua kali'], [14, 'Isi data kapal'], [32, 'Kenali angka draft'], [78, 'Baca tabel hidrostatik'],
    [103, 'Isi density air dan berat lain'], [113, 'Hasilnya langsung keluar'], [130, 'Simpan survei awal'], [141, 'Ulangi sesudah muat'],
    [161, 'Berat muatan sudah terhitung'],
  ] },
  { id: 'belajar', semua: true, judul: 'Belajar draft survey dari nol', dtk: 2784, yt: 'https://www.youtube.com/playlist?list=PLRvgV5ooIqRI' },
];

const jam = (d) => `${Math.floor(d / 60)}.${String(Math.floor(d % 60)).padStart(2, '0')}`;
const PUTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.200v11.600a.8.8 0 0 0 1.220.680l9.300-5.800a.8.8 0 0 0 0-1.360l-9.300-5.800a.8.8 0 0 0-1.220.680z"/></svg>';

const CEK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>';
const PERBESAR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
/**
 * Android: layar penuh buatan sendiri. Tombolnya di pojok kanan atas video; ikon bawaannya disembunyikan di panduan.css. Layar penuh bawaan Chrome
 * selalu menampilkan pesan "To exit full screen…" yang tidak bisa diatur situs.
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
  if (tersimpan.has(v.id))
    return `<p class="small muted pd-simpan-ket">${CEK}<span>Tersimpan. Bisa ditonton tanpa internet.</span></p><button type="button"
      class="btn secondary block" data-hapus-video="${v.id}">${I.trash}<span>Hapus Simpanan</span></button>`;
  const u = unduhan.get(v.id);
  return u ? `<button type="button" class="btn secondary block" data-batal="${v.id}">${I.x}<span>Batalkan unduhan</span><small data-tetap>${u.persen}%</small></button>`
    : `<button type="button" class="btn block" data-simpan="${v.id}">${I.download}<span>Simpan untuk offline</span><small data-tetap>${v.mb} MB</small></button>`;
};
const htmlAksi = (v) => `<div class="pd-video-aksi" data-aksi="${v.id}">${isiAksi(v)}</div>`;
const isiAksi = (v) => `${tombolSimpan(v)}<a class="btn secondary block" href="${esc(v.yt)}" target="_blank" rel="noopener noreferrer">Tonton di YouTube</a>`;
const htmlBab = (v) => (v.bab
  ? `<ol class="pd-bab">${v.bab.map(([d, j]) => `<li><button type="button" data-dtk="${d}"><span data-tetap>${jam(d)}</span><b>${j}</b></button></li>`).join('')}</ol>`
  : '');
const kartu = () => VIDEO.filter((v) => v.semua || v.id.endsWith('-web') === (versi() === 'laptop'))
  .map((v) => `<div class="pd-video-kartu"><button type="button" data-video="${v.id}"><span class="pd-video-sampul"><img src="img/video-${v.id}.jpg"
    alt="" width="640" height="360" loading="lazy" decoding="async"><i>${PUTAR}</i><small data-tetap>${jam(v.dtk)}</small></span><b>${v.judul}${tersimpan.has(v.id)
    ? '<span>Bisa tanpa internet</span>'
    : '<span data-tetap>YouTube</span>'}</b></button></div>`)
  .join('');
/** Gambar ulang kartu dan tombol simpan yang sedang di layar tanpa menghilangkan fokus keyboard. */
const segarkan = () => {
  const ganti = (el, html, cari) => {
    if (!el) return;
    const punya = el.contains(document.activeElement) && document.activeElement.dataset;
    el.innerHTML = html;
    if (punya) cari(el, punya)?.focus({ preventScroll: true });
  };
  ganti(document.querySelector('.pd-video-baris'), kartu(), (el, d) => d.video && el.querySelector(`[data-video="${d.video}"]`));
  const aksi = document.querySelector('#sheet-root [data-aksi]');
  if (aksi) ganti(aksi, isiAksi(VIDEO.find((v) => v.id === aksi.dataset.aksi)), (el) => el.querySelector('button, a'));
};

async function simpan(id) {
  if (!navigator.onLine) { toast('Belum ada internet. Simpan videonya saat internet tersambung.', 'err'); return; }
  const kerja = simpanVideo(id, (persen) => { const el = document.querySelector(`[data-batal="${id}"] small`); if (el) el.textContent = `${persen}%`; });
  segarkan();
  try {
    await kerja;
    toast('Video tersimpan. Sekarang bisa ditonton tanpa internet.', 'ok');
  } catch (e) {
    if (e?.name === 'QuotaExceededError') toast('Penyimpanan perangkat tidak cukup untuk video ini.', 'err');
    else if (e?.name !== 'AbortError') toast('Video belum tersimpan. Periksa internet, lalu coba lagi.', 'err');
  }
  segarkan();
}

export const htmlVideo = () => `<section class="pd-video" aria-labelledby="pdVideoJudul"><div class="pd-video-kop"><h2 id="pdVideoJudul">Video tutorial</h2>
    <div class="seg" role="group" aria-label="Versi video">${[['hp', 'HP'], ['laptop', 'Laptop']]
      .map(([v, l]) => `<button type="button" data-versi="${v}" aria-pressed="${versi() === v}"${versi() === v ? ' class="active"' : ''}>${l}</button>`)
      .join('')}</div></div>
    <div class="pd-video-baris">${kartu()}</div></section>`;

export function pasangVideo(root) {
  const bagian = root.querySelector('.pd-video');
  if (!bagian) return;
  bacaSimpanan().then((ubah) => { if (ubah) segarkan(); }, () => { /* penyimpanan ditolak browser: videonya tetap diputar dari YouTube */ });
  bagian.addEventListener('click', (e) => {
    const v = e.target.closest('[data-versi]')?.dataset.versi;
    if (v) {
      pilihan = v;
      for (const b of bagian.querySelectorAll('[data-versi]')) { b.classList.toggle('active', b.dataset.versi === v); b.setAttribute('aria-pressed', b.dataset.versi === v); }
      segarkan();
    }
    const id = e.target.closest('[data-video]')?.dataset.video;
    if (id) bukaVideo(id);
  });
}

let membuka = false; // ketukan ganda tidak membuka dua lembar
/** Memutar video dari simpanan perangkat; bila tidak disimpan, dari YouTube. */
export async function bukaVideo(id) {
  const v = VIDEO.find((x) => x.id === id);
  if (!v || membuka) return;
  membuka = true;
  const ada = tersimpan.has(id);
  const src = ada ? await putarSimpanan(id).catch(() => null) : null;
  if (ada && !src) { await bacaSimpanan().catch(() => {}); segarkan(); } // dihapus sistem HP
  membuka = false;
  if (src) bukaSimpanan(v, src);
  else if (navigator.onLine) bukaYoutube(v);
  else if (ada) toast('Simpanan video ini sudah tidak ada di perangkat. Sambungkan internet untuk menontonnya.', 'err');
  else toast(v.mb ? 'Belum ada internet. Simpan videonya saat internet tersambung.' : 'Belum ada internet. Video ini hanya ada di YouTube.', 'err');
}

/** Tombol simpan, batal, dan hapus di lembar pemutar. `terhapus` dipanggil sesudah simpanannya dihapus. */
function pasangAksi(el, terhapus) {
  el.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-simpan], [data-batal], [data-hapus-video]')?.dataset;
    if (!t) return;
    if (t.simpan) simpan(t.simpan);
    if (t.batal) unduhan.get(t.batal)?.batal.abort();
    if (t.hapusVideo) {
      try { await hapusVideo(t.hapusVideo); } catch { toast('Simpanan belum terhapus. Coba lagi.', 'err'); return; }
      terhapus?.();
      segarkan();
      toast('Simpanan video dihapus.');
    }
  });
}
const tandaiBab = (tombol, dtk) => {
  const kini = tombol.filter((b) => +b.dataset.dtk <= dtk + 0.3).pop();
  for (const b of tombol) if (b === kini) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
};

const YT = 'https://www.youtube-nocookie.com';
/** Bagian alamat pemutar sesudah /embed/: satu video, atau playlist yang diputar berurutan. */
const sematan = (yt) => { const daftar = new URL(yt).searchParams.get('list'); return daftar ? `videoseries?list=${daftar}&` : `${yt.split('/').pop()}?`; };
/** Pemutar YouTube di dalam aplikasi. Bab dan waktunya lewat postMessage, jadi tidak ada skrip YouTube yang dimuat di halaman ini. */
function bukaYoutube(v) {
  const alamat = `${YT}/embed/${sematan(v.yt)}autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}&hl=${{ zh: 'zh-CN' }[bahasa()] ?? bahasa()}`;
  sheet({
    title: v.judul,
    body: `<div class="pd-yt"><iframe src="${esc(alamat)}" title="${esc(v.judul)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      ${v.bab ? `<p class="small muted">${laptop()
        ? 'Penjelasannya tertulis di video, tanpa suara narasi. Buka layar penuh agar lebih jelas.'
        : 'Penjelasannya tertulis di video, tanpa suara narasi. Putar HP ke samping dan buka layar penuh agar lebih jelas.'}</p>` : ''}
      ${htmlAksi(v)}${htmlBab(v)}`,
    onMount(el) {
      const f = el.querySelector('iframe');
      const kirim = (isi) => f.contentWindow?.postMessage(JSON.stringify(isi), YT);
      const tombol = [...el.querySelectorAll('[data-dtk]')];
      // YouTube baru mengirim waktu putarnya setelah disapa; diulang sampai ia menjawab
      let sisa = 60;
      const sapa = setInterval(() => { if (sisa-- > 0) kirim({ event: 'listening', id: v.id, channel: 'widget' }); else clearInterval(sapa); }, 500);
      const dengar = (e) => {
        if (e.source !== f.contentWindow || e.origin !== YT) return;
        clearInterval(sapa);
        let d; try { d = JSON.parse(e.data); } catch { return; }
        if (typeof d?.info?.currentTime === 'number') tandaiBab(tombol, d.info.currentTime);
      };
      window.addEventListener('message', dengar);
      const lepas = new MutationObserver(() => { if (!el.isConnected) { lepas.disconnect(); clearInterval(sapa); window.removeEventListener('message', dengar); } });
      lepas.observe(el.parentNode, { childList: true });
      pasangAksi(el);
      el.querySelector('.pd-bab')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-dtk]');
        if (!b) return;
        kirim({ event: 'command', func: 'seekTo', args: [+b.dataset.dtk, true] });
        kirim({ event: 'command', func: 'playVideo', args: [] });
        f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    },
  });
}

/** Pemutar untuk video yang sudah disimpan di perangkat. */
function bukaSimpanan(v, src) {
  const sendiri = layarSendiri();
  sheet({
    title: v.judul,
    body: `<div class="pd-layar"><video class="pd-putar" controls${sendiri ? ' controlslist="nofullscreen"' : ''} playsinline preload="metadata"
      poster="img/video-${v.id}.jpg" src="${src}" width="1280" height="720"></video>${sendiri
      ? `<button type="button" class="pd-penuh" aria-label="Layar penuh" title="Layar penuh">${PERBESAR}</button><button type="button" class="pd-laju"
        aria-label="Kecepatan video" title="Kecepatan video"><span data-tetap>1×</span></button>`
      : ''}</div>
      <div class="pd-kecepatan"><span class="small muted" id="pdLaju">Kecepatan</span><div class="seg" role="group" aria-labelledby="pdLaju">${LAJU.map((x) =>
        `<button type="button" data-laju="${x}" data-tetap>${teksLaju(x)}</button>`).join('')}</div></div>
      <div class="alert err" role="alert" hidden>Video belum bisa diputar. Hapus simpanannya lalu simpan lagi, atau tonton di YouTube.</div>
      <p class="small muted">${laptop()
        ? 'Penjelasannya tertulis di video, tanpa suara narasi. Buka layar penuh agar lebih jelas. Tekan panah kiri atau kanan di keyboard untuk mundur atau maju 5 detik.'
        : 'Penjelasannya tertulis di video, tanpa suara narasi. Putar HP ke samping dan buka layar penuh agar lebih jelas.'}</p>
      ${htmlAksi(v)}${htmlBab(v)}`,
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
      pasangAksi(el, close);
      vid.addEventListener('error', () => { el.querySelector('.alert').hidden = false; });
      vid.addEventListener('playing', () => { el.querySelector('.alert').hidden = true; });
      vid.addEventListener('timeupdate', () => tandaiBab(tombol, vid.currentTime));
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
