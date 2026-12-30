// Pemuat fitur: bagian yang tidak diperlukan saat aplikasi pertama dibuka (js/fitur-*.js) dan gayanya.
import { I } from './ikon.js';
import { $, lembarTerbuka, S } from './inti.js';
import { toast } from './lembar.js';

// Bagian yang tidak diperlukan saat aplikasi pertama dibuka dipisah ke modulnya sendiri. Pembungkus di bawah
// memuat modulnya sekali lalu meneruskan panggilan; semuanya disimpan service worker sehingga tetap jalan offline.
// Layar penuh (render*) memakai S.giliranGo: bila layar lain sudah tampil sebelum modulnya selesai dimuat, hasilnya dibuang.
const modulFitur = {};

export function fitur(nama) {
  return (modulFitur[nama] ||= Promise.all([import(`./fitur-${nama}.js`), ...(GAYA[nama] || ['data']).map(gaya)]).then(([m]) => m).catch((e) => { delete modulFitur[nama]; throw e; }));
}

/** Berkas CSS yang ditunggu sebelum fiturnya tampil; selain yang tertulis di sini cukup css/data.css. */
const GAYA = { masuk: [], panduan: ['panduan', 'data'], setelan: ['panduan', 'data'] };
const gayaDimuat = {};

/** Sisipkan css/<nama>.css sebelum laptop.css (urutannya menentukan aturan mana yang menang). */
function gaya(nama) {
  return (gayaDimuat[nama] ||= new Promise((ok, gagal) => {
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `css/${nama}.css`, onload: ok });
    l.onerror = () => { l.remove(); delete gayaDimuat[nama]; gagal(new Error(`css/${nama}.css`)); };
    const laptopCss = document.querySelector('link[href="css/laptop.css"]');
    laptopCss.before(l);
  }));
}

/**
 * Keterangan yang menyebut menu lain bisa diketuk dan langsung menuju ke sana: atribut untuk paragrafnya (kata yang ditebalkan tampil
 * sebagai tautan). nama = nama di TUJUAN fitur-setelan.js. Penandanya di paragraf, bukan di <b>, supaya kamus tetap cocok.
 */
export const ke = (nama) => ` data-tuju="${nama}" role="link" tabindex="0"`;

export async function bukaTujuan(nama) {
  try {
    const m = await fitur('setelan');
    lembarTerbuka().reverse().forEach((x) => $('[data-close]', x)?.click());
    await m.menuju(nama);
  } catch (e) { console.warn('tujuan', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); }
}

document.addEventListener('click', (e) => { const x = e.target.closest?.('[data-tuju]'); if (x) bukaTujuan(x.dataset.tuju); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches?.('[data-tuju][role=link]')) bukaTujuan(e.target.dataset.tuju); });

// Kalkulator Sounding dan menu Laporan dimuat sesudah layar pertama tampil. Sesudah dimuat dipanggil langsung, tanpa jeda.
const MENU = { hitung: () => import('./hitung.js'), laporan: () => import('./laporan.js') };
const menuSiap = {};
export const muatMenu = (nama) => MENU[nama]().then((m) => (menuSiap[nama] = m));
const layarMenu = (nama, fn) => (...a) => {
  if (menuSiap[nama]) return menuSiap[nama][fn](...a);
  const g = S.giliranGo;
  return muatMenu(nama).then((m) => (g === S.giliranGo ? m[fn](...a) : undefined));
};
export const renderHitung = layarMenu('hitung', 'renderHitung');
export const renderData = layarMenu('laporan', 'renderData');
/** Daftar yang sedang tampil; tidak berbuat apa-apa bila menu Laporan belum pernah dibuka. */
export const renderList = () => menuSiap.laporan?.renderList();
export const gambarUlangDaftar = () => menuSiap.laporan?.gambarUlangDaftar();

const FITUR_BELAKANG = ['simpan', 'setelan', 'panduan', 'info'];
let menuDisiapkan = false;
/**
 * Muat menu lain di belakang agar membukanya nanti terasa seketika. Dipanggil begitu pengguna ada di dalam aplikasi, bukan di layar Masuk
 * atau persetujuan: di sana belum terpakai dan hanya berebut sinyal dengan layar pertama.
 */
export function siapkanMenu() {
  if (menuDisiapkan) return;
  menuDisiapkan = true;
  const muatBelakang = () => [...['hitung', 'laporan'].map(muatMenu), ...FITUR_BELAKANG.map(fitur)].forEach((x) => x.catch(() => {}));
  if ('requestIdleCallback' in window) requestIdleCallback(muatBelakang, { timeout: 4000 }); else setTimeout(muatBelakang, 2500);
}

/** Lembar yang dibuka dari tombol: bila modulnya gagal dimuat, beri tahu. */
const bukaDari = (modul, nama) => (...a) => fitur(modul).then((m) => m[nama](...a)).catch((e) => { console.warn(modul, e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
export function renderDitolak(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderDitolak(...a); }); }
export function renderLogin(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderLogin(...a); }); }
export function renderVerifikasi(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderVerifikasi(...a); }); }
export function renderSetujuUlang(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderSetujuUlang(...a); }); }
export function renderOnboarding(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderOnboarding(...a); }); }
/** Dari pemberitahuan nomor BA yang terbit: pembuat PDF baru dimuat saat tombolnya diketuk. */
export const cetakLaporan = (id) => import('./cetak.js').then((m) => m.cetakLaporan(id))
  .catch((e) => { console.warn('cetak', e); toast('Gagal membuat PDF: ' + e.message, 'err'); });
export function bukaLapForm(...a) { return fitur('ba').then((m) => m.bukaLapForm(...a)); }
export const bukaLembarContoh = bukaDari('lembar', 'bukaLembarContoh');
export function sinkronBa(...a) { return fitur('ba').then((m) => m.sinkronBa(...a)); }
export function renderLapForm(...a) { return fitur('ba').then((m) => { if (S.tab === 'data' && S.view === 'lap') m.renderLapForm(...a); }); }
export function sinkronSounding(...a) { return fitur('ba').then((m) => m.sinkronSounding(...a)); }
export function formMaster(...a) { return fitur('master').then((m) => m.formMaster(...a)); }
export function renderMaster(...a) { return fitur('master').then((m) => { if (S.tab === 'data' && S.dataTab === 'master' && !S.view) m.renderMaster(...a); }); }
export function formPin(...a) { return fitur('akun').then((m) => m.formPin(...a)); }
export function formResetPassword(...a) { return fitur('akun').then((m) => m.formResetPassword(...a)); }
export function renderPanduan(...a) { return fitur('panduan').then((m) => { if (S.tab === 'panduan') return m.renderPanduan(...a); }); }
export function bukaPanduan(...a) { return fitur('panduan').then((m) => m.bukaPanduan(...a)); }
export function renderSetelan(...a) { return fitur('setelan').then((m) => { if (S.tab === 'setelan') m.renderSetelan(...a); }); }
export function bukaMasukan(...a) { return fitur('info').then((m) => m.bukaMasukan(...a)); }

/** Di bawah rincian kedua kalkulator: laporan jadinya seperti apa, sebelum ada yang diisi. */
export const htmlTombolContoh = () => `<button type="button" class="btn sm ghost contoh-jadi" id="btnContohJadi">${I.doc} Lihat Contoh Laporan Jadi</button>`;
export function bukaContohLaporan(...a) { return fitur('contoh').then((m) => m.bukaContohLaporan(...a)); }
export function bukaEkspor(...a) { return fitur('ekspor').then((m) => m.bukaEkspor(...a)); }
export const bukaSimpanSounding = bukaDari('simpan', 'bukaSimpanSounding');
export const bukaPeriksa = bukaDari('periksa', 'bukaPeriksa');
export const bukaButuhBantuan = bukaDari('periksa', 'bukaButuhBantuan');
export const bukaTampilan = bukaDari('periksa', 'bukaTampilan');
export const bukaRincianTunda = bukaDari('periksa', 'bukaRincianTunda');
export const bukaAjakanPindah = bukaDari('periksa', 'bukaAjakanPindah');
export const bukaPetunjukPasang = bukaDari('periksa', 'bukaPetunjukPasang');
export function renderDraft() { return fitur('draft').then((m) => { if (S.tab === 'draft' && !S.view) m.renderDraft(); }); }
export function bukaBanding(...a) { return fitur('banding').then((m) => m.bukaBanding(...a)); }
export function bukaAntara(...a) { return fitur('antara').then((m) => m.bukaAntara(...a)); }
export function bukaRekapKapal(...a) { return fitur('kapal').then((m) => m.bukaRekapKapal(...a)); }
export function bukaRekap(...a) { return fitur('rekap').then((m) => m.bukaRekap(...a)); }
export const bukaRiwayat = bukaDari('info', 'bukaRiwayat');
export const bukaBagi = bukaDari('bagi', 'bukaBagi');
export const bukaTerima = bukaDari('bagi', 'bukaTerima');
export const bukaBagikan = bukaDari('info', 'bukaBagikan');
