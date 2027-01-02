// Kalender dan daftar nama SMARTS di halaman DraftVision. Isinya sama dengan di aplikasi (kalender-waktu.js, pilih-nama.js);
// di sini ditampilkan dalam <dialog>, karena halaman ini tidak memuat lembar.js.
import { lembarWaktu, tombolWaktu } from './kalender-waktu.js';
import { daftarNama, lembarNama, tombolNama } from './pilih-nama.js';

function dialog({ judul, isi, kaki = '', kelas = '' }, pasang) {
  const d = document.createElement('dialog');
  d.className = `isian-pilih ${kelas}`; d.setAttribute('aria-labelledby', 'judulIsian');
  d.innerHTML = `<div class="ip-kepala"><h2 id="judulIsian" tabindex="-1" autofocus>${judul}</h2><button type="button" class="icon-btn" data-tutup aria-label="Tutup"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="ip-isi">${isi}</div>${kaki}`;
  document.body.append(d);
  d.onclose = () => d.remove();
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-tutup]')) d.close(); });
  pasang(d, () => d.close());
  d.showModal();
}
function bukaWaktu({ nilai, jam, pakai }) {
  const k = lembarWaktu({ nilai, jam });
  dialog({ judul: k.judul, isi: k.isi, kaki: '<div class="dua"><button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn utama" id="kalPakai">Pakai</button></div>' }, (d, tutup) => k.pasang(d, tutup, pakai));
}
/** Sambungkan isian kapal, perusahaan, dan waktu di dalam el. nama: { kapal, perusahaan } dari Data Master. */
export function pasangIsian(el, nama) {
  el.querySelectorAll('input[type=datetime-local]:not(.waktu-asli)').forEach((x) => tombolWaktu(x, bukaWaktu));
  for (const [q, kunci, judul] of [['#isiKapal', 'kapal', 'Pilih Nama Kapal'], ['#isiPerusahaan', 'perusahaan', 'Pilih Nama Perusahaan']]) {
    const inp = el.querySelector(q);
    if (!inp || inp.parentElement.classList.contains('isi-nama')) continue;
    tombolNama(inp, async ({ nilai, maks, pakai }) => {
      const simpanan = await window.SimpanBacaan.daftar().catch(() => []); // nama yang baru ditambahkan langsung ikut di daftar
      const k = lembarNama({ nama: daftarNama(nama?.[kunci] || [], simpanan.map((d) => d.isi[kunci])), nilai, maks });
      dialog({ judul, isi: k.isi, kelas: 'ip-nama' }, (d, tutup) => k.pasang(d, tutup, pakai));
    });
  }
}
/** Tombol Kembali di HP: tutup yang terbuka. false: tidak ada. */
export function tutupIsian() { const d = document.querySelector('dialog.isian-pilih[open]'); d?.close(); return !!d; }
