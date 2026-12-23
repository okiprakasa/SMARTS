// Video tutorial di Panduan. Berkasnya di folder video/ (tanpa narasi suara; versi HP 720p, versi laptop berakhiran `-web`) dan diputar langsung dari server, tidak disimpan di HP.
// `yt`: tautan YouTube versi 1080p; tombolnya baru tampil setelah diisi. `bab`: [detik mulai, judul], judulnya diterjemahkan di kamus.js.
import { esc } from './util.js';
import { sheet, laptop } from './app.js';

export const VIDEO = [
  { id: 'umum', judul: 'Kenalan dengan SMARTS', dtk: 202, yt: '', bab: [[6, 'Buka lewat browser'], [33, 'Lima menu di bawah layar'], [48, 'Coba dengan data contoh'], [71, 'Draft survey untuk muatan curah'], [83, 'Semua hasil ada di Laporan'], [118, 'Panduan di dalam aplikasi'], [148, 'Atur sesuai kebutuhan']] },
  { id: 'sounding', judul: 'Sounding sampai jadi Laporan BA', dtk: 233, yt: '', bab: [[6, 'Siapkan dulu'], [20, 'Isi tinggi cairan'], [38, 'Isi data tangki'], [50, 'Lihat baris yang dibaca'], [68, 'Isi density, hasilnya keluar'], [86, 'Simpan sebagai sounding awal'], [125, 'Ukur lagi sesudah muat'], [155, 'Pasangan sounding terpilih'], [186, 'Simpan dengan PIN']] },
  { id: 'draft', judul: 'Draft survey sampai jadi laporan', dtk: 242, yt: '', bab: [[6, 'Survei dilakukan dua kali'], [22, 'Isi data kapal'], [45, 'Kenali angka draft'], [100, 'Baca tabel hidrostatik'], [119, 'Isi density air dan berat lain'], [132, 'Hasilnya langsung keluar'], [151, 'Simpan survei awal'], [170, 'Ulangi sesudah muat'], [206, 'Berat muatan sudah terhitung']] },
  { id: 'umum-web', judul: 'Kenalan dengan SMARTS', dtk: 203, yt: '', bab: [[6, 'Buka lewat browser'], [36, 'Lima menu di samping kiri'], [47, 'Coba dengan data contoh'], [74, 'Draft survey untuk muatan curah'], [84, 'Semua hasil ada di Laporan'], [120, 'Panduan di dalam aplikasi'], [149, 'Atur sesuai kebutuhan']] },
  { id: 'sounding-web', judul: 'Sounding sampai jadi Laporan BA', dtk: 233, yt: '', bab: [[6, 'Siapkan dulu'], [20, 'Isi tinggi cairan'], [41, 'Isi data tangki'], [53, 'Lihat baris yang dibaca'], [71, 'Isi density, hasilnya keluar'], [90, 'Simpan sebagai sounding awal'], [129, 'Ukur lagi sesudah muat'], [156, 'Pasangan sounding terpilih'], [186, 'Simpan dengan PIN']] },
  { id: 'draft-web', judul: 'Draft survey sampai jadi laporan', dtk: 236, yt: '', bab: [[6, 'Survei dilakukan dua kali'], [22, 'Isi data kapal'], [46, 'Kenali angka draft'], [99, 'Baca tabel hidrostatik'], [118, 'Isi density air dan berat lain'], [131, 'Hasilnya langsung keluar'], [152, 'Simpan survei awal'], [169, 'Ulangi sesudah muat'], [200, 'Berat muatan sudah terhitung']] },
];

const jam = (d) => `${Math.floor(d / 60)}.${String(Math.floor(d % 60)).padStart(2, '0')}`;
const PUTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.200v11.600a.8.8 0 0 0 1.220.680l9.300-5.800a.8.8 0 0 0 0-1.360l-9.300-5.800a.8.8 0 0 0-1.220.680z"/></svg>';

/** Versi yang ditampilkan: mengikuti perangkatnya sampai pengguna memilih sendiri. */
let pilihan = null;
const versi = () => pilihan ?? (laptop() ? 'laptop' : 'hp');
const kartu = () => VIDEO.filter((v) => v.id.endsWith('-web') === (versi() === 'laptop')).map((v) => `<button type="button" data-video="${v.id}"><span class="pd-video-sampul"><img src="img/video-${v.id}.jpg" alt="" width="640" height="360" loading="lazy" decoding="async"><i>${PUTAR}</i><small data-tetap>${jam(v.dtk)}</small></span><b>${v.judul}</b></button>`).join('');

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
      const baris = bagian.querySelector('.pd-video-baris');
      baris.innerHTML = kartu();
      baris.scrollLeft = 0;
    }
    const id = e.target.closest('[data-video]')?.dataset.video;
    if (id) bukaVideo(id);
  });
}

export function bukaVideo(id) {
  const v = VIDEO.find((x) => x.id === id);
  if (!v) return;
  sheet({
    title: v.judul,
    body: `<video class="pd-putar" controls playsinline preload="metadata" poster="img/video-${v.id}.jpg" src="video/${v.id}.mp4" width="1280" height="720"></video>
      <div class="alert err" role="alert" hidden>Video belum bisa diputar. Periksa internet, lalu buka lagi.</div>
      <p class="small muted">${laptop() ? 'Penjelasannya tertulis di video, tanpa suara narasi. Buka layar penuh agar lebih jelas.' : 'Penjelasannya tertulis di video, tanpa suara narasi. Putar HP ke samping dan buka layar penuh agar lebih jelas.'}</p>
      ${v.yt ? `<p><a class="btn secondary block" href="${esc(v.yt)}" target="_blank" rel="noopener noreferrer">Tonton di YouTube</a></p>` : ''}
      <ol class="pd-bab">${v.bab.map(([d, j]) => `<li><button type="button" data-dtk="${d}"><span data-tetap>${jam(d)}</span><b>${j}</b></button></li>`).join('')}</ol>`,
    onMount(el) {
      const vid = el.querySelector('video');
      const tombol = [...el.querySelectorAll('[data-dtk]')];
      // tanpa atribut autoplay: salinan lembar saat ditutup (lembarPergi) tidak ikut berbunyi
      const putar = () => vid.play().catch(() => { /* ditolak browser: pengguna menekan putar sendiri */ });
      putar();
      const lepas = new MutationObserver(() => { if (!el.isConnected) { lepas.disconnect(); vid.pause(); } });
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
