// Video tutorial di Panduan. Berkasnya di folder video/ (tanpa narasi suara, kecuali yang bertanda `suara`; versi HP 1080p, versi laptop 1440p berakhiran `-web`; `semua`: satu video untuk kedua versi) dan diputar langsung dari server, tidak disimpan di HP.
// `yt`: tautan YouTube versi 1440p; tombolnya baru tampil setelah diisi. `bab`: [detik mulai, judul], judulnya diterjemahkan di kamus.js.
import { esc } from './util.js';
import { sheet, laptop, I } from './app.js';
import { sinkronKembali } from './gerak.js';

export const VIDEO = [
  { id: 'umum', judul: 'Kenalan dengan SMARTS', dtk: 176, yt: 'https://youtu.be/Z3rPndqJJ_M', bab: [[5, 'Buka lewat browser'], [40, 'Lima menu di bawah layar'], [52, 'Coba dengan data contoh'], [70, 'Draft survey untuk muatan curah'], [79, 'Semua hasil ada di Laporan'], [108, 'Panduan di dalam aplikasi'], [134, 'Atur sesuai kebutuhan']] },
  { id: 'sounding', judul: 'Sounding sampai jadi Laporan BA', dtk: 169, yt: 'https://youtu.be/0r-LRHHYGnk', bab: [[5, 'Siapkan dulu'], [13, 'Isi tinggi cairan'], [28, 'Isi data tangki'], [36, 'Lihat baris yang dibaca'], [52, 'Isi density, hasilnya keluar'], [66, 'Simpan sebagai sounding awal'], [90, 'Ukur lagi sesudah muat'], [109, 'Pasangan sounding terpilih'], [132, 'Simpan dengan PIN']] },
  { id: 'draft', judul: 'Draft survey sampai jadi laporan', dtk: 197, yt: 'https://youtu.be/kd0FTqivQyU', bab: [[5, 'Survei dilakukan dua kali'], [14, 'Isi data kapal'], [33, 'Kenali angka draft'], [82, 'Baca tabel hidrostatik'], [107, 'Isi density air dan berat lain'], [117, 'Hasilnya langsung keluar'], [135, 'Simpan survei awal'], [147, 'Ulangi sesudah muat'], [169, 'Berat muatan sudah terhitung']] },
  { id: 'umum-web', judul: 'Kenalan dengan SMARTS', dtk: 175, yt: 'https://youtu.be/Omi9Llh-pH8', bab: [[5, 'Buka lewat browser'], [40, 'Lima menu di samping kiri'], [50, 'Coba dengan data contoh'], [71, 'Draft survey untuk muatan curah'], [79, 'Semua hasil ada di Laporan'], [107, 'Panduan di dalam aplikasi'], [133, 'Atur sesuai kebutuhan']] },
  { id: 'sounding-web', judul: 'Sounding sampai jadi Laporan BA', dtk: 168, yt: 'https://youtu.be/t1lGg0aw7iI', bab: [[5, 'Siapkan dulu'], [13, 'Isi tinggi cairan'], [28, 'Isi data tangki'], [36, 'Lihat baris yang dibaca'], [52, 'Isi density, hasilnya keluar'], [67, 'Simpan sebagai sounding awal'], [91, 'Ukur lagi sesudah muat'], [109, 'Pasangan sounding terpilih'], [132, 'Simpan dengan PIN']] },
  { id: 'draft-web', judul: 'Draft survey sampai jadi laporan', dtk: 188, yt: 'https://youtu.be/sRMmFjCHOW0', bab: [[5, 'Survei dilakukan dua kali'], [14, 'Isi data kapal'], [32, 'Kenali angka draft'], [78, 'Baca tabel hidrostatik'], [103, 'Isi density air dan berat lain'], [113, 'Hasilnya langsung keluar'], [130, 'Simpan survei awal'], [141, 'Ulangi sesudah muat'], [161, 'Berat muatan sudah terhitung']] },
  { id: 'belajar', semua: true, suara: true, judul: 'Belajar draft survey dari nol', dtk: 1417, yt: '', bab: [[0, 'Bagaimana menimbang kapal?'], [40, 'Kapal adalah timbangan'], [181, 'Membaca angka draft'], [268, 'Miring ke samping'], [318, 'Letak angka bergeser'], [457, 'Lambung melengkung'], [581, 'Kapal bukan kotak'], [729, 'Trim: koreksi 1'], [830, 'Trim: koreksi 2'], [966, 'Air tidak selalu sama'], [1051, 'Isinya bukan hanya muatan'], [1130, 'Survei kedua dan berat muatan'], [1261, 'Yang sering menjebak di soal'], [1354, 'Semua dalam satu gambar']] },
];

const jam = (d) => `${Math.floor(d / 60)}.${String(Math.floor(d % 60)).padStart(2, '0')}`;
const PUTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.200v11.600a.8.8 0 0 0 1.220.680l9.300-5.800a.8.8 0 0 0 0-1.360l-9.300-5.800a.8.8 0 0 0-1.220.680z"/></svg>';

const PERBESAR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
/**
 * Android: layar penuh buatan sendiri. Tombolnya di pojok kanan atas video; ikon bawaannya disembunyikan di panduan.css. Layar penuh bawaan Chrome selalu menampilkan pesan "To exit full screen…" yang tidak bisa diatur situs.
 * iPhone dan laptop tetap memakai tombol bawaannya, begitu juga browser lama tanpa popover.
 */
const layarSendiri = () => document.documentElement.classList.contains('android') && 'showPopover' in HTMLElement.prototype;

/** Versi yang ditampilkan: mengikuti perangkatnya sampai pengguna memilih sendiri. */
let pilihan = null;
const versi = () => pilihan ?? (laptop() ? 'laptop' : 'hp');
const kartu = () => VIDEO.filter((v) => v.semua || v.id.endsWith('-web') === (versi() === 'laptop')).map((v) => `<button type="button" data-video="${v.id}"><span class="pd-video-sampul"><img src="img/video-${v.id}.jpg" alt="" width="640" height="360" loading="lazy" decoding="async"><i>${PUTAR}</i><small data-tetap>${jam(v.dtk)}</small></span><b>${v.judul}</b></button>`).join('');

export const htmlVideo = () => `<section class="pd-video" aria-labelledby="pdVideoJudul"><div class="pd-video-kop"><h3 id="pdVideoJudul">Video tutorial</h3>
    <div class="seg" role="group" aria-label="Versi video">${[['hp', 'HP'], ['laptop', 'Laptop']].map(([v, l]) => `<button type="button" data-versi="${v}" aria-pressed="${versi() === v}"${versi() === v ? ' class="active"' : ''}>${l}</button>`).join('')}</div></div>
    <div class="pd-video-baris">${kartu()}</div></section>`;

export function pasangVideo(root) {
  const bagian = root.querySelector('.pd-video');
  bagian?.addEventListener('click', (e) => {
    const v = e.target.closest('[data-versi]')?.dataset.versi;
    if (v) {
      pilihan = v;
      for (const b of bagian.querySelectorAll('[data-versi]')) { b.classList.toggle('active', b.dataset.versi === v); b.setAttribute('aria-pressed', b.dataset.versi === v); }
      bagian.querySelector('.pd-video-baris').innerHTML = kartu();
    }
    const id = e.target.closest('[data-video]')?.dataset.video;
    if (id) bukaVideo(id);
  });
}

export function bukaVideo(id) {
  const v = VIDEO.find((x) => x.id === id);
  if (!v) return;
  const sendiri = layarSendiri();
  sheet({
    title: v.judul,
    body: `<div class="pd-layar"><video class="pd-putar" controls${sendiri ? ' controlslist="nofullscreen"' : ''} playsinline preload="metadata" poster="img/video-${v.id}.jpg" src="video/${v.id}.mp4" width="1280" height="720"></video>${sendiri ? `<button type="button" class="pd-penuh" aria-label="Layar penuh" title="Layar penuh">${PERBESAR}</button>` : ''}</div>
      <div class="alert err" role="alert" hidden>Video belum bisa diputar. Periksa internet, lalu buka lagi.</div>
      <p class="small muted">${v.suara ? (laptop() ? 'Ada narasi suara dan tulisannya. Hentikan sebentar untuk mencoba hitungannya. Tekan panah kiri atau kanan di keyboard untuk mundur atau maju 5 detik.' : 'Ada narasi suara dan tulisannya. Hentikan sebentar untuk mencoba hitungannya. Putar HP ke samping dan buka layar penuh agar lebih jelas.') : laptop() ? 'Penjelasannya tertulis di video, tanpa suara narasi. Buka layar penuh agar lebih jelas. Tekan panah kiri atau kanan di keyboard untuk mundur atau maju 5 detik.' : 'Penjelasannya tertulis di video, tanpa suara narasi. Putar HP ke samping dan buka layar penuh agar lebih jelas.'}</p>
      ${v.yt ? `<p><a class="btn secondary block" href="${esc(v.yt)}" target="_blank" rel="noopener noreferrer">Tonton di YouTube</a></p>` : ''}
      <ol class="pd-bab">${v.bab.map(([d, j]) => `<li><button type="button" data-dtk="${d}"><span data-tetap>${jam(d)}</span><b>${j}</b></button></li>`).join('')}</ol>`,
    onMount(el) {
      const vid = el.querySelector('video');
      const wadah = el.querySelector('.pd-layar');
      const bPenuh = el.querySelector('.pd-penuh');
      // popover: tampil di atas segalanya tanpa memindahkan videonya, jadi putarannya tidak terputus
      const aturPenuh = (ya) => {
        if (ya) { wadah.popover = 'manual'; wadah.showPopover(); } else wadah.removeAttribute('popover');
        wadah.classList.toggle('penuh', ya);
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
      const lepas = new MutationObserver(() => { if (!el.isConnected) { lepas.disconnect(); document.removeEventListener('keydown', geser, true); vid.pause(); } });
      lepas.observe(el.parentNode, { childList: true });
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
