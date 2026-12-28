// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Mode coba: memakai SMARTS dari halaman Masuk tanpa akun.
// Menunya sama dengan akun Umum (umum() bernilai benar). Isiannya ditandai KUNCI_COBA dan dibuang sesi.js (buangSisaCoba)
// saat aplikasi dibuka lagi atau sebelum ada akun yang masuk, sehingga tidak pernah tercampur dengan data akun.
import { I } from './ikon.js';
import { $, main, S } from './inti.js';
import { loadAll } from './data.js';
import { toast } from './lembar.js';
import { animasiMasuk, go, sembunyikanNavigasi, setTopbar } from './layar.js';
import { newCalc } from './isian.js';
import { isiContoh } from './hitung.js';
import { bukaKebijakan } from './setuju.js';
import { KUNCI_COBA } from './sesi.js';
import { db } from './db.js';
import { htmlKapalMuat, pasangKapalMuat } from './kapal-muat.js';
import { sinkronKembali } from './gerak.js';
import { bukaBagian } from './panduan.js';

const IK_MAIN = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 7.500h9a5 5 0 0 1 4.900 6l-.6 2.800a2.300 2.300 0 0 1-4 1L15 15.500H9l-1.800 1.800a2.300 2.300 0 0 1-4-1l-.6-2.800a5 5 0 0 1 4.900-6zM8 10v3M6.500 11.500h3M15.500 11h.01M17.500 12.800h.01"/></svg>';
const PILIHAN = [
  ['hitung', 'k-sounding', I.tank, 'Hitung isi tangki', 'Data contoh sudah terisi, hasilnya langsung tampil'],
  ['simulasi', 'k-sampling', I.tinggi, 'Baca angka di lambung kapal', 'Geser airnya naik turun, atau coba saat berombak'],
  ['main', 'k-barang', IK_MAIN, 'Main sebentar', 'Delapan permainan singkat, dari baca pita sampai baca draft kapal'],
];

export async function mulaiCoba() {
  // perangkat yang menyimpan data akun (mis. sesinya berakhir) tidak boleh terbuka tanpa masuk lagi
  if (!S.bisaCoba || await db.kvGet('akunUid')) { location.reload(); return; }
  localStorage.setItem(KUNCI_COBA, '1');
  S.coba = true;
  await loadAll();
  S.calc = newCalc();
  S.editId = null;
  renderCoba();
}

/** Layar pembuka: kapal yang bisa dimuati dan tiga hal yang bisa dicoba. */
function renderCoba() {
  S.giliranGo++; // batalkan menu yang masih dimuat
  S.view = 'coba';
  S.tab = 'hitung';
  $('#bilahCoba')?.remove();
  sembunyikanNavigasi();
  setTopbar('Coba SMARTS', 'Tanpa akun, isian tidak disimpan', `<button class="icon-btn" id="btnBack" data-coba="masuk" aria-label="Kembali">${I.back}</button>`);
  main().innerHTML = `<div class="coba">
      <section class="card coba-kapal"><h2>Makin berat, makin dalam</h2>${htmlKapalMuat()}</section>
      <div class="coba-pilih"><h3>Mau coba apa?</h3>${PILIHAN.map(([k, w, ik, j, ket]) =>
        `<button type="button" class="card pd-link" data-coba="${k}"><i class="ik ${w}">${ik}</i><span><b>${j}</b><br><span
          class="small muted">${ket}</span></span>${I.chevron}</button>`).join('')}
        <div class="coba-akun"><button type="button" class="btn ghost" data-coba="masuk">Masuk</button><button type="button" class="btn" data-coba="daftar">Daftar</button></div>
        <p class="coba-resmi muted"><span>Aplikasi mandiri, bukan aplikasi resmi</span><i aria-hidden="true">·</i><button type="button" class="tautan"
          data-coba="disclaimer">Disclaimer</button></p></div></div>`;
  pasangKapalMuat(main());
  window.scrollTo({ top: 0, behavior: 'instant' });
  animasiMasuk();
  sinkronKembali();
}

/** Bilah tipis di atas isi semua menu selama mencoba. */
function pasangBilah() {
  if ($('#bilahCoba')) return;
  main().insertAdjacentHTML('beforebegin', `<section id="bilahCoba" class="bilah-coba" aria-label="Mode coba"><p><b>Mode coba</b> <span>Isian tidak disimpan</span></p>
      <button type="button" class="btn sm ghost" data-coba="pilihan">Coba yang lain</button><button type="button" class="btn sm" data-coba="daftar">Daftar</button></section>`);
}

/** Kembali ke halaman Masuk atau Daftar. Dimuat ulang supaya tidak ada isian percobaan yang tertinggal di memori. */
function keluarCoba(mode) {
  sessionStorage.setItem('modeLogin', mode);
  Object.assign(S, { coba: false, view: null, tab: 'hitung' }); // tidak ada lapis lagi untuk tombol Kembali HP
  location.reload();
}

async function buka(ke) {
  pasangBilah();
  if (ke === 'hitung') { await go('hitung'); if (!S.calc.contoh) isiContoh(); return; }
  S.panduanTab = ke === 'main' ? 'latihan' : 'panduan';
  await go('panduan');
  if (ke === 'main') {
    await import('./latihan.js');
    requestAnimationFrame(() => $('.mn-judul')?.scrollIntoView({ block: 'start' }));
    return;
  }
  bukaBagian('dssarat');
  setTimeout(() => $('#pd-dssarat [data-sim-air]')?.scrollIntoView({ block: 'start' }), 350); // setelah bagiannya selesai membuka
}

// tandanya dilepas saat ada akun yang masuk di tab lain: berhenti di sini supaya isian percobaan tidak menimpa isian akun itu
addEventListener('storage', (e) => { if (S.coba && e.key === KUNCI_COBA && e.newValue === null) location.reload(); });

document.addEventListener('click', (e) => {
  const ke = S.coba && e.target.closest('[data-coba]')?.dataset.coba;
  if (!ke) return;
  if (ke === 'daftar' || ke === 'masuk') keluarCoba(ke);
  else if (ke === 'pilihan') renderCoba();
  else if (ke === 'disclaimer') bukaKebijakan('disclaimer');
  else buka(ke).catch(() => toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'));
});
