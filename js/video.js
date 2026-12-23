// Video tutorial di Panduan. Berkasnya di folder video/ (720p, tanpa narasi suara) dan diputar langsung dari server, tidak disimpan di HP.
// `yt`: tautan YouTube versi 1080p; tombolnya baru tampil setelah diisi. `bab`: [detik mulai, judul], judulnya diterjemahkan di kamus.js.
import { esc } from './util.js';
import { sheet } from './app.js';

export const VIDEO = [
  { id: 'umum', judul: 'Kenalan dengan SMARTS', dtk: 202, yt: '', bab: [[6, 'Buka lewat browser'], [33, 'Lima menu di bawah layar'], [48, 'Coba dengan data contoh'], [71, 'Draft survey untuk muatan curah'], [83, 'Semua hasil ada di Laporan'], [118, 'Panduan di dalam aplikasi'], [148, 'Atur sesuai kebutuhan']] },
  { id: 'sounding', judul: 'Sounding sampai jadi Laporan BA', dtk: 233, yt: '', bab: [[6, 'Siapkan dulu'], [20, 'Isi tinggi cairan'], [38, 'Isi data tangki'], [50, 'Lihat baris yang dibaca'], [68, 'Isi density, hasilnya keluar'], [86, 'Simpan sebagai sounding awal'], [125, 'Ukur lagi sesudah muat'], [155, 'Pasangan sounding terpilih'], [186, 'Simpan dengan PIN']] },
  { id: 'draft', judul: 'Draft survey sampai jadi laporan', dtk: 230, yt: '', bab: [[6, 'Survei dilakukan dua kali'], [22, 'Isi data kapal'], [33, 'Kenali angka draft'], [88, 'Baca tabel hidrostatik'], [107, 'Isi density air dan berat lain'], [120, 'Hasilnya langsung keluar'], [139, 'Simpan survei awal'], [158, 'Ulangi sesudah muat'], [193, 'Berat muatan sudah terhitung']] },
];

const jam = (d) => `${Math.floor(d / 60)}.${String(Math.floor(d % 60)).padStart(2, '0')}`;
const PUTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 6.200v11.600a.8.8 0 0 0 1.220.680l9.300-5.800a.8.8 0 0 0 0-1.360l-9.300-5.800a.8.8 0 0 0-1.220.680z"/></svg>';

export const htmlVideo = () => `<section class="pd-video" aria-labelledby="pdVideoJudul"><h3 id="pdVideoJudul">Video tutorial</h3>
    <div class="pd-video-baris">${VIDEO.map((v) => `<button type="button" data-video="${v.id}"><span class="pd-video-sampul"><img src="img/video-${v.id}.jpg" alt="" width="640" height="360" loading="lazy" decoding="async"><i>${PUTAR}</i><small data-tetap>${jam(v.dtk)}</small></span><b>${v.judul}</b></button>`).join('')}</div></section>`;

export function pasangVideo(root) {
  root.querySelector('.pd-video')?.addEventListener('click', (e) => {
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
      <p class="small muted">Penjelasannya tertulis di video, tanpa suara narasi. Putar HP ke samping dan buka layar penuh agar lebih jelas.</p>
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
