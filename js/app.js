// SMARTS (Sounding, Measurement And Reporting for Tanks & Ships) PWA — antarmuka utama.
import { db, mintaPersisten, STORES, setPencatat, waktuUbah } from './db.js';
import { KANTOR_AWAL, DEFAULT_SETTINGS, SEED_VERSI, gabungKantor, namaUnit } from './seed.js';
import { svgTangki, ketTangki, pasangPutar, htmlTabelKalibrasi, panelTabel, catatanViz, catatanVizKapal, catatanVizUllage } from './viz.js';
import { pasangPembacaAngka } from './angka.js';
import { kena, pasangSorot, polaCari } from './sorot.js';
import { bacaTabel, barisKolom, kolomBarisLama } from './tabel.js';
import { bukaIstilah, htmlTerkait, tandaiIstilah, tandaiKalkulator } from './istilah.js';
import { htmlAbjad, pasangAbjad } from './abjad.js';
import { aturPil, pasangKembali, sinkronKembali, pasangGeser, transisi } from './gerak.js';
import { htmlKetentuan, htmlPrivasi, htmlDisclaimer, KABAR_KEBIJAKAN, VERSI_KEBIJAKAN, VERSI_WAJIB } from './kebijakan.js';
import { buatIdentitas, perbaikanProfil } from './identitas.js';
import * as biometrik from './biometrik.js';
import { BAHASA, bahasa, setBahasa, siapkanBahasa, tr } from './bahasa.js';
import * as sync from './sync.js';
import { htmlSingkatan } from './singkatan.js';
import { CONTOH, BANTUAN, koreksiDensity, tampakRibuan } from './bantuan.js';
import { PANJANG_PIN, buatPin, cekPinBaru, periksaPin, lupakanSalah } from './pin.js';
import { cekPassword, syaratSandi } from './sandi.js';
import { hitung, hasilPasangan, salahSatuan, tahapLain, totalHasil, ujiPeka } from './calc.js';
import { htmlRincianBulat, PENGANTAR_BULAT } from './pembulatan.js';
import { cekPindah, dasarTautan } from './alamat.js';
import { jsonLaporan, jsonBa, samarkanJson, sidik, kodeAcak, kodeTampil, tautanVerifikasi } from './tautan.js';
import { parseNum, fmt, fmtRaw, kgm, esc, uid, round, isNum, debounce, waktuPendek, tglPanjang, nowLocalIso, batasTgl, detectTz, parseLocal, pangkatDari, cekNip, nipSpasi, formatNpwp } from './util.js';

export const APP_VERSION = '5.17.2';

// ================================================================== fitur dimuat saat dibutuhkan (js/fitur-*.js)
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
/** Lembar yang dibuka dari tombol: bila modulnya gagal dimuat, beri tahu. */
const bukaDari = (modul, nama) => (...a) => fitur(modul).then((m) => m[nama](...a)).catch((e) => { console.warn(modul, e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
export function renderDitolak(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderDitolak(...a); }); }
export function renderLogin(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderLogin(...a); }); }
export function renderVerifikasi(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderVerifikasi(...a); }); }
export function renderSetujuUlang(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderSetujuUlang(...a); }); }
export function renderOnboarding(...a) { const g = ++S.giliranGo; return fitur('masuk').then((m) => { if (g === S.giliranGo) m.renderOnboarding(...a); }); }
export function bukaLapForm(...a) { return fitur('ba').then((m) => m.bukaLapForm(...a)); }
export const bukaLembarContoh = bukaDari('lembar', 'bukaLembarContoh');
export function sinkronBa(...a) { return fitur('ba').then((m) => m.sinkronBa(...a)); }
export function renderLapForm(...a) { return fitur('ba').then((m) => { if (S.tab === 'data' && S.view === 'lap') m.renderLapForm(...a); }); }
export function sinkronSounding(...a) { return fitur('ba').then((m) => m.sinkronSounding(...a)); }
export function formMaster(...a) { return fitur('master').then((m) => m.formMaster(...a)); }
export function renderMaster(...a) { return fitur('master').then((m) => { if (S.tab === 'data' && S.dataTab === 'master' && !S.view) m.renderMaster(...a); }); }
export function formPin(...a) { return fitur('akun').then((m) => m.formPin(...a)); }
export function formResetPassword(...a) { return fitur('akun').then((m) => m.formResetPassword(...a)); }
export function renderPanduan(...a) { return fitur('panduan').then((m) => { if (S.tab === 'panduan') m.renderPanduan(...a); }); }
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
const bukaAjakanPindah = bukaDari('periksa', 'bukaAjakanPindah');
export const bukaPetunjukPasang = bukaDari('periksa', 'bukaPetunjukPasang');
export function renderDraft() { return fitur('draft').then((m) => { if (S.tab === 'draft' && !S.view) m.renderDraft(); }); }
export function bukaRekap(...a) { return fitur('rekap').then((m) => m.bukaRekap(...a)); }
export const bukaRiwayat = bukaDari('info', 'bukaRiwayat');
export const bukaBagikan = bukaDari('info', 'bukaBagikan');

// ------------------------------------------------------------------ ikon
const svg = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
export const I = {
  kartuId: svg('<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.5 1.8-2.3 3.2-2.3s2.6.8 3.2 2.3M14.5 10h4M14.5 13.5h3"/>'),
  bintang: svg('<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>'),
  peta: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  koin: svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.2h3.7a1.8 1.8 0 0 1 0 3.6H10.6a1.8 1.8 0 0 0 0 3.6h3.9M12 7.5v1.7M12 16.4v1.6"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  gembok: svg('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2"/>'),
  kunci: svg('<circle cx="8" cy="15.5" r="4.5"/><path d="M11.3 12.3L20 3.6M16 7.5l2.5 2.5M13.2 10.4l1.8 1.8"/>'),
  ringkas: svg('<path d="M4 7h16M4 12h10M4 17h6"/>'),
  lipat: svg('<path d="M7.5 4l4.5 4.5L16.5 4M7.5 20l4.5-4.5 4.5 4.5M4 12h16"/>'),
  bentang: svg('<path d="M7.5 8.5L12 4l4.5 4.5M7.5 15.5L12 20l4.5-4.5M4 12h16"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  pdf: svg('<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><path d="M9 12.5h6M9 16.5h3.5"/>'),
  edit: svg('<path d="M4 20l1-4.5L15.8 4.7a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>'),
  keluar: svg('<path d="M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>'),
  trash: svg('<path d="M4 6.5h16M9 6.5V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M6 6.5l.8 12.1A2.5 2.5 0 0 0 9.3 21h5.4a2.5 2.5 0 0 0 2.5-2.4L18 6.5M10 11v5.5M14 11v5.5"/>'),
  copy: svg('<rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 5.5a2 2 0 0 0-2-2h-7a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  segar: svg('<path d="M20 11.5A8 8 0 0 0 5.6 7.2L4 9"/><path d="M4 4.5V9h4.5"/><path d="M4 12.5a8 8 0 0 0 14.4 4.3L20 15"/><path d="M20 19.5V15h-4.5"/>'),
  reset: svg('<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5"/><path d="M4 4v4.5h4.5"/>'),
  share: svg('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  download: svg('<path d="M12 3.5V15M7 10.5l5 5 5-5M4.5 20.5h15"/>'),
  eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  save: svg('<path d="M6 3.5h9.5l5 5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5z"/><path d="M8 3.5V8h6M7.5 20.5V15A1.5 1.5 0 0 1 9 13.5h6a1.5 1.5 0 0 1 1.5 1.5v5.5"/>'),
  doc: svg('<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/>'),
  tank: svg('<ellipse cx="12" cy="6" rx="7.5" ry="2.75"/><path d="M19.5 6v12c0 1.5-3.35 2.75-7.5 2.75S4.5 19.5 4.5 18V6M4.5 13.5c1.25-1 2.5-1 3.75 0s2.5 1 3.75 0 2.5-1 3.75 0 2.5 1 3.75 0"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  chevron: svg('<path d="M9 6l6 6-6 6"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.7v.4M12 17v.5"/>'),
  phone: svg('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'),
  book: svg('<path d="M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13c-3.5 0-6.5.5-8.5 2zM12 6.5v13"/>'),
  docPlus: svg('<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><path d="M12 11.5v6M9 14.5h6"/>'),
  upload: svg('<path d="M12 15.5V4M7 8.5l5-5 5 5M4.5 20.5h15"/>'),
  warn: svg('<path d="M10.3 4.5L2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.5a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/>'),
  check: svg('<path d="M9 4.5H7.5A2.5 2.5 0 0 0 5 7v11.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V7a2.5 2.5 0 0 0-2.5-2.5H15"/><rect x="9" y="3" width="6" height="3.5" rx="1.2"/><path d="M9 13.5l2.2 2.2 4-4.2"/>'),
  table: svg('<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M3.5 14.75h17M10 9.5V20"/>'),
  globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5s1.2-6.2 3.6-8.5z"/>'),
  sidik: svg('<path d="M7.5 5.2A8 8 0 0 1 20 11.5v1M4 9a8 8 0 0 1 1.6-2.4M4 13.5v-1.8"/><path d="M8 18.5c.9-1.6 1.3-3.6 1.3-6a2.7 2.7 0 0 1 5.4 0c0 3-.5 5.6-1.6 7.8"/><path d="M12 12.5c0 3.4-.8 6.2-2.3 8.3M17.6 15.5c-.2 1.7-.6 3.3-1.2 4.7M5.2 17c.8-1.3 1.1-2.8 1.1-4.5"/>'),
  perisai: svg('<path d="M12 3l7.5 2.8v5.7c0 4.5-3.1 7.9-7.5 9.5-4.4-1.6-7.5-5-7.5-9.5V5.8z"/><path d="M8.8 12l2.3 2.3 4.2-4.4"/>'),
  pesan: svg('<path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-6.5L6 20v-4h0a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8.5 8.5h7M8.5 11.5h4.5"/>'),
  riwayat: svg('<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 2"/>'),
  awanCek: svg('<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18.5z"/><path d="M9.5 14l1.8 1.8 3.4-3.5"/>'),
  luring: svg('<path d="M2.5 8.5a15 15 0 0 1 3.8-2.4M10 5.1a15 15 0 0 1 11.5 3.4M5.5 12a10 10 0 0 1 3.2-1.9M15.8 10.3A10 10 0 0 1 18.5 12M8.8 15.6a5 5 0 0 1 6.4 0M12 19h.01M3.5 3.5l17 17"/>'),
  awan: svg('<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18.5z"/><path d="M12 11v3.5M12 17h.01"/>'),
  matahari: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
  bulan: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  orang: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>'),
  jam: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  kalender: svg('<rect x="4" y="5" width="16" height="15.5" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>'),
  suhu: svg('<path d="M14 13.5V6a2.5 2.5 0 0 0-5 0v7.5a4.5 4.5 0 1 0 5 0z"/><path d="M11.5 10v6"/>'),
  tinggi: svg('<path d="M12 4v16M8.5 7.5L12 4l3.5 3.5M8.5 16.5L12 20l3.5-3.5"/>'),
  kapal: svg('<path d="M4 14.5h16l-2 4.5H6zM7 14.5V9h7l3 5.5M10 9V5.5"/>'),
  kotak: svg('<path d="M12 3l8 4.3v9.4L12 21l-8-4.3V7.3z"/><path d="M4 7.3l8 4.4 8-4.4M12 11.7V21"/>'),
  lencana: svg('<rect x="4" y="6" width="16" height="14.500" rx="3"/><path d="M10 6V3.500h4V6M14.500 11.500H17M14.500 15H17"/><circle cx="9.200" cy="11.800" r="1.800"/><path d="M6.500 17a2.800 2.800 0 0 1 5.400 0"/>'),
  gedung: svg('<path d="M4 20.5h16M5.5 20.500V10M18.500 20.500V10M9.800 20.500V10M14.200 20.500V10M3.500 10L12 4l8.500 6z"/>'),
  centang: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  lonceng: svg('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.500l1.500 2h-15z"/><path d="M10 21a2.200 2.200 0 0 0 4 0"/>'),
  jalan: svg('<path d="M5 20V6.5A1.5 1.5 0 0 1 6.500 5h10l3.500 3.500L16.500 12H5M5 20H3M5 20h3"/>'),
  otomatis: svg('<path d="M12 3.500l1.900 5.100 5.100 1.900-5.100 1.900L12 17.500l-1.900-5.100L5 10.500l5.100-1.900z"/><path d="M18.500 16v4M16.500 18h4"/>'),
  laptop: svg('<rect x="4.500" y="5" width="15" height="10.500" rx="2"/><path d="M2.500 19h19"/>'),
  awanKirim: svg('<path d="M7 18.500a4.500 4.500 0 0 1-.6-9 6 6 0 0 1 11.400 1.600 3.800 3.800 0 0 1-.3 7.400"/><path d="M12 20.500v-7M9.300 16l2.700-2.700 2.700 2.700"/>'),
  angka: svg('<path d="M9.500 4L7.500 20M16.500 4l-2 16M4.500 9h15.500M4 15h15.500"/>'),
  arsip: svg('<path d="M4 8h16v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM3 4h18v4H3zM10 12h4"/>'),
  flask: svg('<path d="M9 3h6M10 3v6.5L4.9 18a2 2 0 0 0 1.7 3h10.8a2 2 0 0 0 1.7-3L14 9.5V3M7.6 14.5h8.8"/>'),
};

// ------------------------------------------------------------------ state
export const S = {
  settings: { ...DEFAULT_SETTINGS },
  kantor: [], pegawai: [], perusahaan: [], penggunaJasa: [], tangki: [], sounding: [], laporan: [], draft: [], survei: [],
  giliranGo: 0, tab: 'hitung', dataTab: 'sounding', masterTab: 'pegawai', panduanTab: 'panduan', q: '', qMaster: '', saring: { mode: 'semua', dari: '', sampai: '' },
  calc: null, editId: null, view: null, lap: null, installEvt: window.__instal || null, bukaManual: {}, bulatBuka: false,
};
// Jenis Barang disimpan di setelan tersinkron (daftarnya kecil); dibaca seperti data master lain lewat S.jenisBarang.
Object.defineProperty(S, 'jenisBarang', { get: () => [...((!umum() && S.settings?.jenisBarang) || [])].sort((a, b) => a.nama.localeCompare(b.nama)) });
// Kapal (data tetap dan tabel hidrostatik untuk draft survey) disimpan dengan cara yang sama.
Object.defineProperty(S, 'kapal', { get: () => [...((!umum() && S.settings?.kapal) || [])].sort((a, b) => a.nama.localeCompare(b.nama)) });
export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
/** Untuk tombol Simpan: ketukan berikutnya diabaikan sampai proses pertama selesai, agar data tidak tersimpan dua kali. */
export const sekali = (fn) => {
  let sibuk = false;
  return async (...a) => {
    if (sibuk) return;
    sibuk = true;
    try { await fn(...a); } finally { sibuk = false; }
  };
};
export const main = () => $('#main');
export const byId = (list, id) => list.find((x) => x.id === id);

/** Akun Umum (email selain @kemenkeu.go.id): hanya kalkulator & panduan, tanpa data & laporan. Server menegakkan hal yang sama (firestore.rules). */
export const umum = () => !!(S.coba || S.akun?.umum); // S.coba: mode coba tanpa akun (fitur-coba.js)
export const KV_UMUM = 'akunUmum'; // jenis akun terakhir, untuk membuka aplikasi saat offline

export async function loadAll() {
  await pindahkanDraftLama();
  for (const s of STORES) S[s] = umum() && !['kantor', 'draft'].includes(s) ? [] : await db.all(s); // draft survey akun Umum hanya di perangkat
  await pecahDraftLama();
  S.pinBa = (!umum() && await db.kvGet('pinBa')) || null;
  S.bio = (!umum() && await db.kvGet('biometrik')) || null; // sidik jari / Face ID di perangkat ini
  S.kantor = gabungKantor(S.kantor);
  if (!umum()) await terapkanIdentitas();
  S.sounding.sort((a, b) => (b.waktu || '').localeCompare(a.waktu || '') || b.updatedAt - a.updatedAt);
  S.laporan.sort((a, b) => b.updatedAt - a.updatedAt);
  S.pegawai.sort((a, b) => a.nama.localeCompare(b.nama));
  S.perusahaan.sort((a, b) => a.nama.localeCompare(b.nama));
  S.penggunaJasa.sort((a, b) => a.nama.localeCompare(b.nama));
  S.kantor.sort((a, b) => a.kota.localeCompare(b.kota));
  S.tangki.sort((a, b) => a.nomor.localeCompare(b.nomor));
}
/** Nama & NIP pemilik akun selalu mengikuti identitas yang terikat ke emailnya, dari mana pun perubahannya datang. */
async function terapkanIdentitas() {
  S.identitas = (await db.kvGet(KV_IDENTITAS)) || null;
  const rec = perbaikanProfil(S.identitas, S.pegawai);
  if (rec) {
    // sebelum data awal dari server lengkap: tulis lokal saja dengan waktu ubah lama, agar data server yang lebih baru tetap menang
    if (S.akunSiap) await db.put('pegawai', rec); else await db.putLokal('pegawai', { ...rec, _ubah: (rec._ubah || 0) + 1 });
    S.pegawai = await db.all('pegawai');
  }
  if (S.identitas && S.settings.profilId !== S.identitas.id) await saveSettings({ profilId: S.identitas.id });
}
export const KV_IDENTITAS = 'identitas';
/** Ikat nama & NIP petugas ini ke akun. Bila akun sudah punya identitas di server, yang di server yang berlaku. */
export async function kunciIdentitas(p) {
  const ident = buatIdentitas(p);
  let hasil = ident;
  try {
    const server = await sync.daftarkanIdentitas(ident);
    if (server) hasil = { ...server, terkirim: true };
  } catch (e) { console.warn('identitas', e); } // dikirim lagi saat server menjawab (terimaIdentitas)
  await db.kvSet(KV_IDENTITAS, hasil);
  await loadAll();
}
export async function saveSettings(patch) {
  const bersama = Object.keys(patch).some((k) => sync.KUNCI_SETELAN_SINKRON.includes(k));
  S.settings = { ...S.settings, ...patch, ...(bersama ? { _ubahSinkron: waktuUbah(S.settings._ubahSinkron) } : {}) };
  await db.kvSet('settings', S.settings);
  if (bersama) sync.kirimSetelan(S.settings);
}
export const profil = () => byId(S.pegawai, S.settings.profilId) || S.pegawai[0];
export const kantorProfil = () => byId(S.kantor, profil()?.kantorId) || S.kantor[0];
export const tzDefault = () => (!umum() && kantorProfil()?.tz) || detectTz();

// ------------------------------------------------------------------ UI kecil
export function toast(msg, type = '', action) {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  if (type === 'err') el.setAttribute('role', 'alert'); // dibacakan segera, bukan menunggu giliran
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button data-aksi>${esc(action.label)}</button>` : ''}<button class="toast-x" aria-label="Tutup">${I.x}</button>`;
  const tutup = () => { if (el.classList.contains('pergi')) return; el.classList.add('pergi'); setTimeout(() => el.remove(), 220); };
  el.querySelector('.toast-x').onclick = tutup;
  if (action) el.querySelector('[data-aksi]').onclick = () => { tutup(); action.fn(); };
  // pemberitahuan biasa saling menggantikan agar tidak menumpuk; galat dan yang punya tombol tetap tinggal
  $$('#toast-root .toast.biasa').forEach((x) => x.remove());
  if (type !== 'err' && !action) el.classList.add('biasa');
  $('#toast-root').appendChild(el);
  // lama tampil mengikuti panjang teks (±15 huruf per detik); pesan galat & yang punya tombol lebih lama
  setTimeout(tutup, Math.min(12000, Math.max(action ? 8000 : type === 'err' ? 5000 : 2800, 1200 + String(msg).length * 65)));
}

export function sheet({ title, body, foot = '', onMount }) {
  const root = $('#sheet-root');
  const el = document.createElement('div');
  el.className = 'sheet-backdrop';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sheet-grip"></div>
    <div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Tutup">${I.x}</button></div>
    <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
  const asal = document.activeElement;
  root.appendChild(el);
  document.body.style.overflow = 'hidden';
  aturInert();
  const close = () => {
    if (!el.isConnected) return;
    lembarPergi(el);
    el.remove();
    aturInert();
    kembaliFokus(asal);
    if (!root.children.length) {
      document.body.style.overflow = '';
      // pembaruan dari server yang tertahan selama lembar terbuka
      if (S.gambarNanti) { S.gambarNanti = false; setTimeout(() => terapkanRemote(), 0); }
    }
  };
  el.addEventListener('mousedown', (e) => { el._down = e.target; });
  el.addEventListener('click', (e) => {
    if ((e.target === el && el._down === el) || e.target.closest('[data-close]')) close();
  });
  onMount?.(el, close);
  // fokus pindah ke lembar (bukan ke isian, agar keyboard HP tidak muncul sendiri), kecuali onMount sudah memilih isiannya
  if (el.isConnected && !el.contains(document.activeElement)) { const s = $('.sheet', el); s.tabIndex = -1; s.focus({ preventScroll: true }); }
  return { el, close };
}
/** Selama lembar terbuka, layar dan lembar di bawahnya tidak bisa difokus keyboard maupun dibaca pembaca layar. */
export function aturInert() {
  const ls = $$('#sheet-root > .sheet-backdrop:not(.tertutup)');
  const kunci = document.body.classList.contains('terkunci');
  $('#app').inert = kunci || ls.length > 0;
  $$('.fab, .resultbar').forEach((x) => { x.inert = kunci || ls.length > 0; });
  if ($('#kunci')) $('#kunci').inert = ls.length > 0;
  ls.forEach((x, i) => { x.inert = i < ls.length - 1; });
}
/** Kembalikan fokus ke tombol pembuka lembar. Isian teks dilewati di layar sentuh: keyboard HP akan muncul lagi. */
function kembaliFokus(asal) {
  if (!asal?.isConnected || asal === document.body) return;
  if (asal.matches('input, textarea') && matchMedia('(pointer: coarse)').matches) return;
  asal.focus({ preventScroll: true });
}

/** Lembar yang ditutup langsung dilepas dari halaman; yang terlihat turun perlahan hanyalah salinannya. */
export const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
function lembarPergi(el) {
  if (kurangiGerak.matches || document.hidden || el.classList.contains('tertutup')) return;
  const g = el.cloneNode(true);
  g.classList.add('pergi');
  g.setAttribute('aria-hidden', 'true');
  g.inert = true;
  for (const x of g.querySelectorAll('[id], [name], [for]')) { x.removeAttribute('id'); x.removeAttribute('name'); x.removeAttribute('for'); }
  document.body.appendChild(g);
  g.querySelector('.sheet-body').scrollTop = el.querySelector('.sheet-body').scrollTop;
  setTimeout(() => g.remove(), 200);
}

/**
 * Tanya sebelum bertindak. Kalimat tanya di awal msg tampil besar, sisanya keterangan di bawahnya.
 * objek = [judul, keterangan, tetap] benda yang dikenai (mis. nomor BA); tetap = isian pengguna, jangan diterjemahkan. akibat = [[jenis, teks]]: 'bahaya' | 'info' | 'aman';
 * lain = tulisan tombol kiri pengganti Batal; ditekan menghasilkan 'lain' (menutup lembar tetap false).
 * teksnya HTML dari kode (bukan isian pengguna), agar statusnya bisa ditebalkan dan ikut berwarna.
 */
export function confirmBox(msg, { ok = 'Ya', batal = 'Batal', danger = false, title = 'Konfirmasi', objek = null, akibat = [], ikon = '', lain = '' } = {}) {
  const teks = tr(msg);
  const kalimat = teks.split(/(?<=[.?!])\s+(?=[\p{Lu}])|(?<=[。？！])/u);
  const t = Math.max(0, kalimat.findIndex((x) => /[?？]$/.test(x)));
  const tanya = kalimat[t].trim();
  const ket = kalimat.filter((x, i) => i !== t).join(' ');
  const IK_AKIBAT = { bahaya: I.x, info: I.info, aman: I.centang };
  return new Promise((res) => {
    let done = false;
    const { close } = sheet({
      title,
      body: `<div class="tanya${danger ? ' bahaya' : ''}"><i class="tanya-ik" aria-hidden="true">${ikon || (danger ? I.warn : I.help)}</i>
        <p class="tanya-inti" data-tetap>${esc(tanya)}</p>
        ${objek ? `<div class="tanya-objek"${objek[2] ? ' data-tetap' : ''}><b>${esc(objek[0])}</b>${objek[1] ? `<span>${esc(objek[1])}</span>` : ''}</div>` : ''}
        ${ket ? `<p class="tanya-ket" data-tetap>${esc(ket)}</p>` : ''}
        ${akibat.length ? `<ul class="tanya-akibat">${akibat.map(([j, t]) => `<li class="${j}"><i aria-hidden="true">${IK_AKIBAT[j]}</i><span>${t}</span></li>`).join('')}</ul>` : ''}</div>`,
      foot: `<button class="btn ghost" ${lain ? 'data-lain' : 'data-close'}>${esc(lain || batal)}</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${esc(ok)}</button>`,
      onMount: (el, cl) => {
        el.querySelector('[data-ok]').onclick = () => { done = true; cl(); res(true); };
        el.querySelector('[data-lain]')?.addEventListener('click', () => { done = true; cl(); res('lain'); });
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); if (!done) res(false); } });
        obs.observe($('#sheet-root'), { childList: true });
      },
    });
    void close;
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const last = $('#sheet-root').lastElementChild;
    if (last && !last.classList.contains('tertutup')) last.querySelector('[data-close]')?.click();
  }
});

/** Satu bentuk sakelar untuk semua lembar dan Setelan: ikon, judul & penjelasan di kiri, sakelar di kanan. ikon boleh kosong. */
export const saklar = (id, ikon, judul, ket, nyala, kelas = '') => `<label class="switch saklar${kelas}">${ikon ? `<i>${I[ikon]}</i>` : ''}<span class="sk-isi"><b>${judul}</b>${ket ? `<small>${ket}</small>` : ''}</span>
  <input type="checkbox" role="switch" id="${id}"${nyala ? ' checked' : ''}><span class="track"></span></label>`;

export const opt = (v, label, sel) => `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(label)}</option>`;
/**
 * Satu pola untuk semua unit: nama daerah dulu, baru jenis kantornya. "Banjarmasin · KPPBC Madya", "Aceh · Kanwil",
 * "Medan · BLBC", "Gresik · Lab BC (Satpel BLBC Surabaya)", "Sorong · PSO", "Jakarta · Direktorat Audit …".
 * Hanya tampilan; kop PDF tetap memakai nama resmi (k.kantor).
 */
export const labelKantor = (k) => (k ? namaUnit(k) : '-');
/** Hasil dalam dua baris: MT di atas, KGM di bawah. */
export const duaBaris = (mt) => `<b class="mtkgm"><span>${fmt(mt, 3)} MT</span><span>${kgm(mt)} KGM</span></b>`;
/** Cuaca saat sounding (opsional): memengaruhi pembacaan, mis. angin & hujan membuat permukaan cairan bergelombang. */
const CUACA = ['Cerah', 'Berawan', 'Mendung', 'Hujan'];
export const MAKS_CATATAN = 200;
export const segCuaca = (nilai) => `<div class="seg zona" role="radiogroup" aria-label="Cuaca">${CUACA
  .map((z) => `<label><input type="radio" name="cuaca" value="${z}" ${z === nilai ? 'checked' : ''}><span>${z}</span></label>`).join('')}</div>`;
/** Pilihan zona waktu sebagai tombol sebaris (radio), terbaca oleh ambilForm. */
export const segZona = (name, nilai) => `<div class="seg zona" role="radiogroup" aria-label="Zona waktu">${['WIB', 'WITA', 'WIT'].concat(nilai && !['WIB', 'WITA', 'WIT'].includes(nilai) ? [nilai] : [])
  .map((z) => `<label><input type="radio" name="${name}" value="${esc(z)}" ${z === nilai ? 'checked' : ''}><span>${esc(z)}</span></label>`).join('')}</div>`;
/** Kolom kantor: tombol yang membuka daftar berabjad dengan pencarian; nilainya di input tersembunyi (terbaca ambilForm). */
export const htmlPilihKantor = (sel) => {
  const k = byId(S.kantor, sel);
  return `<input type="hidden" name="kantorId" value="${k ? esc(k.id) : ''}"><button type="button" class="input pilih-kantor${k ? '' : ' kosong'}" data-kantor>${I.gedung}<span>${k ? esc(labelKantor(k)) : 'Pilih kantor Anda'}</span>${I.chevron}</button>`;
};
function bukaPilihKantor(tombol) {
  const nilai = tombol.parentElement.querySelector('input[name="kantorId"]');
  const semua = S.kantor.map((k) => { const [daerah, ...jenis] = labelKantor(k).split(' · '); return { k, daerah, jenis: jenis.join(' · ') }; })
    .sort((a, b) => a.daerah.localeCompare(b.daerah, 'id', { sensitivity: 'base' }) || a.jenis.localeCompare(b.jenis, 'id'));
  const baris = ({ k, daerah, jenis }) => `<button type="button" class="kt-baris${k.id === nilai.value ? ' dipilih' : ''}" data-id="${esc(k.id)}"><span><b>${esc(daerah)}</b><small>${esc(jenis)}</small></span>${k.id === nilai.value ? I.check : ''}</button>`;
  sheet({
    title: 'Pilih Kantor',
    body: '<div class="cari-tetap"><input class="input search" id="qKt" type="search" data-sorot="#ktIsi" autocomplete="off" placeholder="Cari kota, KPPBC, Kanwil, BLBC…"></div><div id="ktIsi"></div>',
    onMount: (el, close) => {
      el.classList.add('sheet-kantor');
      const isi = $('#ktIsi', el);
      const tulis = (q) => {
        const kata = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const cocok = semua.filter((x) => { const t = `${x.daerah} ${x.jenis} ${x.k.kantor} ${x.k.kanwil} ${x.k.lokasiBa || ''} ${x.k.kodeUnit || ''}`.toLowerCase(); return kata.every((w) => t.includes(w)); });
        // nama daerah yang diawali kata pencarian tampil lebih dulu
        if (kata.length) cocok.sort((a, b) => b.daerah.toLowerCase().startsWith(kata[0]) - a.daerah.toLowerCase().startsWith(kata[0]));
        isi.innerHTML = !cocok.length ? '<div class="empty"><p>Tidak ada hasil pencarian.</p></div>'
          : kata.length ? `<div class="abj-baris" data-tetap>${cocok.map(baris).join('')}</div>` : htmlAbjad(cocok, (x) => x.daerah, baris);
        if (!kata.length) pasangAbjad(isi);
      };
      tulis('');
      $('#qKt', el).oninput = (e) => { tulis(e.target.value); $('.sheet-body', el).scrollTop = 0; };
      requestAnimationFrame(() => $('.dipilih', isi)?.scrollIntoView({ block: 'center' }));
      isi.addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]');
        if (!b) return;
        nilai.value = b.dataset.id;
        $('span', tombol).textContent = labelKantor(byId(S.kantor, b.dataset.id));
        tombol.classList.remove('kosong');
        for (const t of ['input', 'change']) nilai.dispatchEvent(new Event(t, { bubbles: true })); // draf ikut tersimpan
        close();
      });
    },
  });
}

/** Warna bilah status HP. Halaman Masuk berkepala terang (polos), layar lain kembali ke warna semula di index.html. */
let kepalaPolos = false;
function warnaBilah() {
  $$('meta[name=theme-color]').forEach((m) => {
    m.dataset.asal ||= m.content;
    m.content = !kepalaPolos ? m.dataset.asal : document.documentElement.dataset.theme === 'dark' ? '#0b1424' : '#ffffff';
  });
}
export function setTopbar(title, sub, actions = '', { tema = true, polos = false } = {}) {
  kepalaPolos = polos;
  warnaBilah();
  $('#title').textContent = title;
  $('#subtitle').textContent = sub;
  // tombol tema di semua halaman: cepat ke terang (silau matahari di atas tangki) atau gelap (sounding malam)
  $('#topbar-actions').innerHTML = actions + (tema ? '<button class="icon-btn" id="btnTema"></button>' : '');
  // tombol kembali menempati tempat logo, di kiri judul
  $('.brand > #btnBack')?.remove();
  const kembali = $('#topbar-actions #btnBack');
  if (kembali) { kembali.classList.add('tb-kembali'); $('.brand').prepend(kembali); }
  tombolTema();
  $('#btnTema')?.addEventListener('click', gantiTema);
}
function tombolTema() {
  const b = $('#btnTema');
  if (!b) return;
  const gelap = document.documentElement.dataset.theme === 'dark';
  b.innerHTML = gelap ? I.matahari : I.bulan;
  b.title = gelap ? 'Tampilan terang' : 'Tampilan gelap';
  b.setAttribute('aria-label', b.title);
}
async function gantiTema(e) {
  const gelap = document.documentElement.dataset.theme === 'dark';
  await saveSettings({ theme: gelap ? 'light' : 'dark' });
  await transisi(applyTheme, { gaya: 'tema', asal: e?.currentTarget || $('#btnTema') });
  if (S.tab === 'setelan' && !S.view) $$('#segTheme button').forEach((x) => x.classList.toggle('active', x.dataset.v === S.settings.theme));
}

// ------------------------------------------------------------------ tema
export function applyTheme() {
  const t = S.settings.theme;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  tombolTema();
  warnaBilah();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// ------------------------------------------------------------------ tampilan laptop
/** Layar selebar 1024px ke atas: menu samping, Kalkulator dua kolom, dan daftar berupa tabel (css/laptop.css, fitur-tabel.js). */
export const laptop = () => document.documentElement.classList.contains('min-1024');
const MAC = /mac/i.test(navigator.platform);
/** Hasil akhir: di atas rincian (kolom kanan) pada laptop, menempel di atas menu bawah pada HP. */
export function tempatHasil() {
  const bar = $('.resultbar');
  const kolom = laptop() && $('.kalk-hasil');
  if (bar && kolom && bar.parentElement !== kolom) kolom.prepend(bar);
  else if (bar && !kolom && bar.parentElement !== document.body) document.body.append(bar);
}
let laptopTadi = laptop();
addEventListener('resize', () => { // jendela dilebarkan/disempitkan: isian yang sedang diketik tidak digambar ulang
  if (laptop() === laptopTadi) return;
  laptopTadi = laptop();
  if (KALKULATOR.includes(S.tab) && $('.kalk')) {
    tempatHasil();
    kelasTampilan();
    aturBukaIkut();
  }
  if (S.tab === 'data' && !S.view && $('#list')) renderList();
  aturPil();
});
/** Menu samping laptop: lebar, atau kecil (ikon saja). Diingat per perangkat. */
const menuKecil = () => localStorage.getItem('menuKecil') === '1';
function aturMenu(kecil = menuKecil()) {
  document.documentElement.classList.toggle('menu-kecil', kecil);
  const b = $('#navLipat'); const nama = tr(kecil ? 'Lebarkan menu' : 'Kecilkan menu');
  b.setAttribute('aria-expanded', !kecil); b.setAttribute('aria-label', nama); b.title = `${nama} (${MAC ? '⌥' : 'Alt+'}0)`;
}
function lipatMenu() { const kecil = !menuKecil(); try { localStorage.setItem('menuKecil', kecil ? '1' : '0'); } catch { /* penuh */ } aturMenu(kecil); aturPil(); }
$('#navLipat').onclick = lipatMenu;
$('#app').addEventListener('transitionend', (e) => { if (e.target.id === 'app' && e.propertyName === 'padding-left') aturPil(); }); // lebar isi baru pasti setelah menu selesai bergeser
/** Nama pemilik akun di bawah menu samping, dan pintasan tiap menu. */
function tulisNav() {
  const p = profil();
  const inisial = (p?.nama || '').split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  $('#navProfil').innerHTML = p?.nama ? `<i data-tetap>${esc(inisial)}</i><span data-tetap><b>${esc(p.nama)}</b><small>${esc(p.jabatan || '')}</small></span>` : '';
  $('#navProfil').hidden = !p?.nama;
  urutTab().forEach((t, i) => { $(`#tabbar [data-tab=${t}] .nav-teks`).dataset.pintas = `${MAC ? '⌥' : 'Alt '}${i + 1}`; });
  aturMenu();
}
$('#navProfil').onclick = () => go('setelan');
// Pintasan keyboard: Alt+1–5 pindah menu, Alt+0 mengecilkan menu samping, Ctrl/Cmd+S menyimpan sounding, "/" ke kotak cari
document.addEventListener('keydown', (e) => {
  if (!laptop() || terkunci() || $('#tabbar').classList.contains('hidden') || lembarTerbuka().length) return;
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && /^Digit[1-5]$/.test(e.code)) {
    const t = urutTab()[+e.code.slice(5) - 1];
    if (t) { e.preventDefault(); if (t !== S.tab || S.view) go(t); }
  } else if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'Digit0') {
    e.preventDefault(); if (!e.repeat) lipatMenu();
  } else if ((MAC ? e.metaKey : e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 's' && $('#btnSimpan')) {
    e.preventDefault(); // tanpa ini browser menyimpan halamannya
    if (!e.repeat && $('#btnSimpan').offsetParent && !$('#btnSimpan').disabled) $('#btnSimpan').click();
  } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && $('#q') && !e.target.closest('input, textarea, select, [contenteditable]')) {
    e.preventDefault(); $('#q').focus();
  }
});

// ------------------------------------------------------------------ navigasi
const KALKULATOR = ['hitung', 'draft'];
/** Kalkulator yang terakhir dipakai: dibuka lebih dulu saat aplikasi dibuka lagi. */
export const kalkAwal = () => (localStorage.getItem('jenisHitung') === 'draft' ? 'draft' : 'hitung');
const urutTab = () => ['hitung', 'draft', 'data', 'panduan', 'setelan'].filter((t) => t !== 'data' || !umum());
/** arah: 1 = isi baru datang dari kanan, -1 = dari kiri; bila tidak diisi, dihitung dari urutan menu. */
export function go(tab, { keepView = false, arah } = {}) {
  if (!urutTab().includes(tab)) { tab = 'hitung'; keepView = false; } // menu Laporan khusus pegawai
  // pindah tab saat mengisi BA: simpan isian terakhir agar bisa dilanjutkan
  if (S.view === 'lap' && !keepView && $('#fLap')) { Object.assign(S.lap, ambilForm($('#fLap'))); tulisDrafLap(true); }
  const geser = arah ?? Math.sign(urutTab().indexOf(tab) - urutTab().indexOf(S.tab));
  S.tab = tab;
  if (KALKULATOR.includes(tab)) try { localStorage.setItem('jenisHitung', tab === 'draft' ? 'draft' : 'sounding'); } catch { /* penuh */ }
  if (!keepView) S.view = null;
  $$('#tabbar button').forEach((b) => { const ya = b.dataset.tab === tab; b.classList.toggle('active', ya); if (ya) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#tabbar').classList.remove('hidden');
  $('#tabbar').classList.toggle('umum', umum());
  $('#tabbar').style.setProperty('--tab', urutTab().indexOf(tab));
  tulisNav();
  main().classList.remove('with-result', 'ringkas', 'polos');
  $$('.fab, .resultbar').forEach((e) => e.remove());
  const giliran = ++S.giliranGo;
  const lanjut = () => {
    if (giliran !== S.giliranGo) return; // sudah pindah menu lagi sebelum modulnya selesai dimuat
    animasiMasuk(main(), geser);
    window.scrollTo({ top: 0, behavior: 'instant' });
    sinkronKembali();
  };
  const r = ({ hitung: renderHitung, draft: renderDraft, data: renderData, panduan: renderPanduan, setelan: renderSetelan })[tab]();
  if (!r?.then) return lanjut();
  return r.then(lanjut, (e) => { console.error('memuat menu', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
}
$('#tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  if (b.dataset.tab !== S.tab) navigator.vibrate?.(8);
  else if (!S.view) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; } // menu yang sama: cukup kembali ke atas
  go(b.dataset.tab);
});
/** Isi baru masuk dari arah perpindahannya (arah 0: naik perlahan), sehingga terasa bersambung. */
export function animasiMasuk(el = main(), arah = 0) {
  el.classList.remove('masuk', 'dari-kanan', 'dari-kiri');
  void el.offsetWidth;
  el.classList.add(arah > 0 ? 'dari-kanan' : arah < 0 ? 'dari-kiri' : 'masuk');
  clearTimeout(el._masuk);
  el._masuk = setTimeout(() => el.classList.remove('masuk', 'dari-kanan', 'dari-kiri'), 400);
  aturPil();
}
/** Pindah pilihan di bilah segmen tanpa menggambar ulang bilahnya: kapsulnya bergeser ke pilihan baru. */
export function pilihSeg(seg, btn) {
  const semua = $$('button', seg);
  const arah = Math.sign(semua.indexOf(btn) - semua.findIndex((x) => x.classList.contains('active')));
  semua.forEach((x) => { x.classList.toggle('active', x === btn); if (x.hasAttribute('aria-selected')) x.setAttribute('aria-selected', x === btn); });
  aturPil();
  return arah;
}

// tombol Kembali HP: tutup lembar teratas, keluar dari form, lalu ke kalkulator; baru sesudah itu keluar aplikasi
const lembarTerbuka = () => $$('#sheet-root > .sheet-backdrop:not(.tertutup)');
export const terkunci = () => document.body.classList.contains('terkunci');
pasangKembali({
  kedalaman: () => lembarTerbuka().length + ($('#sheet-root .pd-layar.penuh') ? 1 : 0)
    + (S.coba && S.view !== 'coba' ? 2 : 0) // mode coba: Masuk, layar pembuka, lalu menunya
    + (S.view ? 1 : 0) + (KALKULATOR.includes(S.tab) ? 0 : 1),
  mundur: () => {
    if (terkunci()) return false;
    const video = $('#sheet-root .pd-layar.penuh .pd-penuh'); // video layar penuh di atas lembarnya
    if (video) { video.click(); return true; }
    const atas = lembarTerbuka().pop();
    if (atas) { const x = $('[data-close]', atas); x?.click(); return !atas.isConnected; }
    if (S.view && $('#btnBack')) { $('#btnBack').click(); return true; }
    if (!KALKULATOR.includes(S.tab)) { go(kalkAwal()); return true; }
    const pilihan = S.coba && $('#bilahCoba [data-coba=pilihan]');
    if (pilihan) { pilihan.click(); return true; }
    return false;
  },
});
new MutationObserver(() => { aturInert(); sinkronKembali(); }).observe($('#sheet-root'), { childList: true });

// Pembaca layar: label "<div class=field><label>Nama</label><input>" disambungkan ke isiannya (for/id), sekaligus
// mengetuk label memfokuskan isian. Hanya bila field berisi tepat satu isian teks/pilihan (bukan grup radio).
let nomorLabel = 0;
function sambungLabel() {
  for (const lab of document.querySelectorAll('.field > label:not([for]):not(.switch)')) {
    const isian = lab.parentElement.querySelectorAll(':scope > :is(input, select, textarea), :scope > .pw-wrap > input, :scope > .input-wrap > :is(input, select)');
    if (isian.length !== 1 || /^(radio|checkbox|hidden)$/.test(isian[0].type) || lab.querySelector('input, select, textarea')) continue;
    const el = isian[0];
    if (!el.id) el.id = `isian-${++nomorLabel}`;
    lab.htmlFor = el.id;
  }
}
let antreLabel = false;
new MutationObserver(() => { if (!antreLabel) { antreLabel = true; queueMicrotask(() => { antreLabel = false; sambungLabel(); }); } })
  .observe(document.body, { childList: true, subtree: true });
pasangGeser(main(), {
  boleh: () => !S.view && !$('#tabbar').classList.contains('hidden') && !terkunci() && !$('#sheet-root').children.length,
  tetangga: (arah) => urutTab()[urutTab().indexOf(S.tab) + arah] || null,
  pindah: (tab, arah) => { navigator.vibrate?.(8); go(tab, { arah }); },
});
document.addEventListener('click', (e) => {
  const x = e.target.closest('[data-tutup-alert]');
  if (!x) return;
  x.closest('.alert').remove();
  if (x.dataset.tutupAlert === 'sesi') db.kvSet(KV_PESAN_SESI, true); // tidak muncul lagi sampai masuk dan berakhir lagi
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-kantor]'); if (b) bukaPilihKantor(b); });
// ------------------------------------------------------------------ pilihan (select)
// Daftar pilihan bawaan HP diganti lembar pilihan seperti Pilih Kantor: baris besar, tanda terpilih, dan kolom cari
// bila pilihannya banyak. <select> aslinya tetap ada (nilai, form, dan event change tidak berubah).
const pilihAsli = (sel) => sel.multiple || sel.size > 1 || sel.disabled || !!sel.closest('[data-pilih-asli]');
function judulPilihan(sel) {
  const f = sel.closest('.field');
  const l = (sel.id && $(`label[for="${CSS.escape(sel.id)}"]`)) || f?.querySelector(':scope > label, :scope > .label');
  return (l?.textContent || sel.getAttribute('aria-label') || 'Pilih').replace(/\s*\*\s*$/, '').trim();
}
function bukaPilihan(sel) {
  if ($('#sheet-root .sheet-pilih')) return;
  const opsi = [...sel.options];
  const kosong = (o) => o.value === '' || /^—.*—$/.test(o.text.trim());
  const baris = (o) => {
    const i = opsi.indexOf(o);
    const dipilih = i === sel.selectedIndex;
    const m = /^(.*?)\s*(\([^()]*\))$/.exec(o.text.trim()); // keterangan dalam kurung jadi baris kecil
    const utama = m && o.disabled ? m[1] : o.text.trim();
    return `<button type="button" class="kt-baris pl-baris${dipilih ? ' dipilih' : ''}${kosong(o) ? ' pl-kosong' : ''}" data-i="${i}"${o.disabled ? ' disabled' : ''}
      role="option" aria-selected="${dipilih}"><span><b>${esc(utama)}</b>${m && o.disabled ? `<small>${esc(m[2].slice(1, -1))}</small>` : ''}</span><i class="pl-tanda" aria-hidden="true">${dipilih ? I.centang : ''}</i></button>`;
  };
  const grup = (daftar) => daftar.map((x) => (x.tagName === 'OPTGROUP'
    ? `<div class="pl-grup">${esc(x.label)}</div>${[...x.children].map(baris).join('')}` : baris(x))).join('');
  const anak = [...sel.children];
  const banyak = opsi.length > 9;
  sheet({
    title: judulPilihan(sel),
    body: `${banyak ? '<div class="cari-tetap"><input class="input search" id="qPilih" type="search" data-sorot=".pl-daftar" autocomplete="off" placeholder="Cari…"></div>' : ''}<div class="pl-daftar" role="listbox">${grup(anak)}</div>`,
    onMount: (el, close) => {
      el.classList.add('sheet-pilih');
      const isi = $('.pl-daftar', el);
      if (banyak) {
        $('#qPilih', el).oninput = (e) => {
          const kata = e.target.value.trim().toLowerCase();
          $$('.pl-baris', isi).forEach((b) => { b.hidden = !!kata && !b.textContent.toLowerCase().includes(kata); });
          $$('.pl-grup', isi).forEach((g) => { let n = g.nextElementSibling; let ada = false; while (n && !n.classList.contains('pl-grup')) { if (!n.hidden) ada = true; n = n.nextElementSibling; } g.hidden = !ada; });
        };
      }
      requestAnimationFrame(() => $('.dipilih', isi)?.scrollIntoView({ block: 'center' }));
      isi.addEventListener('click', (e) => {
        const b = e.target.closest('[data-i]');
        if (!b || b.disabled) return;
        const i = +b.dataset.i;
        close();
        if (i === sel.selectedIndex) return;
        sel.selectedIndex = i;
        for (const t of ['input', 'change']) sel.dispatchEvent(new Event(t, { bubbles: true }));
      });
    },
  });
}
let sentuhPilih = null;
document.addEventListener('touchstart', (e) => {
  const s = e.target.closest?.('select');
  const t = e.touches[0];
  sentuhPilih = s && !pilihAsli(s) && e.touches.length === 1 ? { s, x: t.clientX, y: t.clientY } : null;
}, { capture: true, passive: true });
document.addEventListener('touchend', (e) => {
  const g = sentuhPilih;
  sentuhPilih = null;
  if (!g) return;
  const t = e.changedTouches[0];
  if (Math.hypot(t.clientX - g.x, t.clientY - g.y) > 10 || e.target.closest?.('select') !== g.s) return; // menggulir, bukan mengetuk
  e.preventDefault(); // daftar bawaan HP tidak terbuka
  g.s.focus({ preventScroll: true });
  g.s.dispatchEvent(new Event('pointerdown', { bubbles: true })); // mis. pramuat bahasa
  bukaPilihan(g.s);
}, { capture: true, passive: false });
document.addEventListener('mousedown', (e) => {
  const s = e.target.closest?.('select');
  if (!s || pilihAsli(s) || e.button !== 0) return;
  e.preventDefault();
  s.focus({ preventScroll: true });
  bukaPilihan(s);
}, true);
document.addEventListener('keydown', (e) => {
  const s = e.target;
  if (s.tagName !== 'SELECT' || pilihAsli(s)) return;
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'F4' || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); bukaPilihan(s); }
}, true);

// Cek Kode Dokumen dibuka dalam bingkai di atas aplikasi: Kembali menutupnya tanpa memuat ulang aplikasi.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="lihat.html"], a[href^="privasi.html"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') return;
  e.preventDefault();
  bukaLihat(a.getAttribute('href'));
});
function bukaLihat(href) {
  const el = document.createElement('div');
  el.className = 'sheet-backdrop lihat-lapis';
  el.innerHTML = `<button type="button" data-close hidden></button><iframe title="${href.startsWith('privasi') ? 'Kebijakan Privasi' : 'Verifikasi Dokumen'}" src="${esc(href)}"></iframe>`;
  const tutup = () => {
    if (!el.isConnected) return;
    el.remove();
    removeEventListener('message', pesan);
    if (!$('#sheet-root').children.length) document.body.style.overflow = '';
  };
  const pesan = (e) => { if (e.origin === location.origin && e.data === 'smarts:tutupLihat') tutup(); };
  // Kembali HP: Laporan Hitung yang dibuka dari Laporan BA kembali ke BA itu dulu (lihat.js)
  $('[data-close]', el).onclick = () => { let mundur = false; try { mundur = $('iframe', el).contentWindow.smartsMundur?.(); } catch { /* halaman belum siap */ } if (!mundur) tutup(); };
  addEventListener('message', pesan);
  $('#sheet-root').appendChild(el);
  document.body.style.overflow = 'hidden';
  $('iframe', el).focus();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ist]'); if (b) bukaIstilah(b.dataset.ist, { sheet, toast, salin: salinTeks, ikon: I.copy }); });

// ================================================================== HITUNG
export const CALC_KEY = 'calcDraft';
/** Draft survey (fitur-draft.js): daftar tersimpan di kv, isian yang belum disimpan di localStorage. */
const KV_DRAFT_LAMA = 'draftSurvey';
/** Sebelum v3.27.0 semua draft survey ada di satu kunci kv: dipindahkan sekali ke koleksi 'draft' agar ikut tersinkron. */
async function pindahkanDraftLama() {
  const lama = await db.kvGet(KV_DRAFT_LAMA);
  if (!lama) return;
  for (const d of lama) if (d?.id && !(await db.get('draft', d.id))) await db.put('draft', d);
  await db.kvDel(KV_DRAFT_LAMA);
}
const adaIsi = (k) => Object.entries(k || {}).some(([x, v]) => !['waktu', 'rho'].includes(x) && String(v ?? '').trim());
/** Koleksi 'draft' berisi dua macam: satu kali survei (tunggal: true) dan laporan draft survey yang memakai dua survei. */
export async function muatDraft() {
  const semua = await db.all('draft');
  S.survei = semua.filter((d) => d.tunggal).sort((a, b) => String(b.awal.waktu).localeCompare(String(a.awal.waktu)) || b.dibuat - a.dibuat);
  S.draft = semua.filter((d) => !d.tunggal);
}
/**
 * Sebelum v4 kondisi awal dan akhir diisi dalam satu rekaman. Rekamannya tetap menjadi laporan (kode ceknya tidak berubah), dan isinya
 * disalin menjadi dua survei. Rekaman yang baru terisi satu kondisi menjadi survei itu sendiri. Aman diulang: id surveinya selalu sama.
 */
async function pecahDraftLama() {
  let sisa = null;
  try { sisa = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); } catch { /* abaikan */ }
  if (sisa?.kapal && !sisa.tunggal) { // isian lama yang belum disimpan
    if ((adaIsi(sisa.awal) || adaIsi(sisa.akhir)) && !(await db.get('draft', sisa.id))) await db.put('draft', sisa);
    localStorage.removeItem(KUNCI_DRAF_SURVEI);
  }
  await muatDraft();
  if (umum() || (sync.aktif() && !S.akunSiap)) return; // data server yang lebih baru belum datang
  const lama = S.draft.filter((d) => !d.awalId && d.kapal && d.awal && d.akhir);
  if (!lama.length) return;
  for (const d of lama) {
    const { verifikasi, verifikasiLama, _ubah, ...isi } = d;
    const survei = (kondisi, id) => ({ ...isi, id, tunggal: true, kondisi, awal: { ...d[kondisi] }, akhir: { waktu: '' } });
    const ada = ['awal', 'akhir'].filter((g) => adaIsi(d[g]));
    if (ada.length < 2 && !verifikasi) await db.put('draft', survei(ada[0] || 'awal', d.id));
    else {
      for (const g of ada) if (!(await db.get('draft', `${d.id}-${g}`))) await db.put('draft', survei(g, `${d.id}-${g}`));
      await db.put('draft', { ...d, awalId: `${d.id}-awal`, akhirId: `${d.id}-akhir` });
    }
  }
  await muatDraft();
}
/** Isian kalkulator Draft Survey yang benar-benar akan hilang: bukan formulir kosong, salinan data kapal, atau survei tersimpan yang tidak diubah. */
function isianBelumDisimpan(sisa, semua) {
  if (!sisa?.kapal) return false;
  const teks = (v) => String(v ?? '').trim();
  const sama = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].every((k) => teks(a?.[k]) === teks(b?.[k]));
  const asli = semua.find((d) => d.id === sisa.id);
  const ombak = (d) => JSON.stringify(d.ombak || {}); // bacaan ombak yang belum dipakai juga hasil kerja petugas
  if (asli) return !(sama(asli.kapal, sisa.kapal) && ombak(asli) === ombak(sisa) && sama(asli.awal, sisa.awal) && sama(asli.akhir, sisa.akhir)
    && ['namaKapal', 'barang', 'perusahaan', 'lokasi', 'wakil', 'catatan', 'kondisi', 'tz'].every((k) => teks(asli[k]) === teks(sisa[k])));
  if (ombak(sisa) !== '{}' || [sisa.awal, sisa.akhir].some((g) => Object.values(g || {}).some(teks))) return true;
  // hanya data kapal: ditanyakan bila diketik sendiri, tidak bila sama dengan kapal atau survei yang sudah tersimpan
  const kapal = Object.entries(sisa.kapal).filter(([k, v]) => teks(v) && !(k === 'rhoTabel' && teks(v) === '1,025'));
  return kapal.length > 0 && ![...(S.kapal || []), ...semua.map((d) => d.kapal)].some((x) => x && kapal.every(([k, v]) => teks(x[k]) === teks(v)));
}
/** Draft survey hanya ada di perangkat ini: tanpa akun, akun Umum, atau aturan server belum mengizinkannya. */
export const draftLokal = () => !sync.aktif() || umum() || sync.draftDitolak();
export const catatanDraft = () => (draftLokal() ? '<p class="tiny muted ds-simpan">Draft survey tersimpan di perangkat ini saja dan hilang bila Anda keluar dari akun. Cetak PDF-nya atau buat Cadangan Data dulu.</p>' : '');

/** Alat di atas kedua kalkulator: satu baris, ikon di atas tulisan. Tiap tombol: [id, ikon, tulisan, keterangan panjang]. */
export const htmlAlat = (tombol) => `<div class="kalk-alat"><div class="atur-ringkas">
      <div class="alat-kecil" role="toolbar" aria-label="Alat kalkulator">${tombol.filter(Boolean).map(([id, ikon, tulisan, ket]) => `<button type="button" id="${id}"${ket ? ` title="${ket}"` : ''}>${ikon || ''}<span>${tulisan}</span></button>`).join('')}</div>
      <p class="petunjuk">Di semua kotak angka, <b>koma</b> untuk desimal dan <b>titik</b> untuk ribuan. Contoh: <b>12.345,67</b></p>
      <p class="saat-ringkas ajak-lengkap"><span>Bingung mengisinya?</span> <button type="button" data-petunjuk>Tampilkan petunjuk</button></p>
      <p class="petunjuk tutup-lengkap"><button type="button" data-sembunyi>Sembunyikan petunjuk</button></p>
    </div></div>`;
export const KUNCI_DRAF_SURVEI = 'drafSurvei';
export function newCalc(keep = {}) {
  return {
    metode: 'interpolasi', t: ['', '', ''], s: ['', '', ''],
    suhuKalibrasi: '', tinggiMeja: '', muai: '', v1: '', v2: '', vFraksi: '', density: '',
    densAsal: 'cairan', rhoLab: '', suhuLab: '', koefDens: '0,00068', // 'lab': density dihitung dari suhu lain
    ukur: 'tinggi', ullageAcuan: '', airBebas: '', cairan: 'umum', vcf: '', bsw: '', udara: false, // ullage, air di dasar tangki, dan minyak bumi
    objek: 'darat', koreksiTrim: '', namaKapal: '', isiTangki: '', // objek 'kapal': tangki ballast/bahan bakar/muatan kapal
    tangkiId: '', noTangki: '', lokasi: '', waktu: nowLocalIso(), tz: tzDefault(),
    pegawaiId: S.settings.profilId || '', penggunaJasaId: '', cuaca: '', catatan: '',
    ...keep,
  };
}
export const saveDraft = debounce(() => {
  try { localStorage.setItem(CALC_KEY, JSON.stringify({ calc: S.calc, editId: S.editId })); } catch { /* penuh */ }
}, 250);
function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(CALC_KEY));
    if (d?.calc) { S.editId = d.editId || null; return { ...newCalc(), ...d.calc }; }
  } catch { /* abaikan */ }
  return null;
}

export function calcInput(c, opts = S.settings.opts) {
  const i = {
    metode: c.metode,
    tinggi: c.t.map(parseNum), suhu: c.s.map(parseNum),
    suhuKalibrasi: parseNum(c.suhuKalibrasi), tinggiMeja: parseNum(c.tinggiMeja), muai: parseNum(c.muai),
    v1: parseNum(c.v1), v2: parseNum(c.v2), vFraksi: parseNum(c.vFraksi), density: parseNum(c.density),
  };
  // hanya ditulis untuk kapal, agar data & sidik QR tangki darat yang lama tidak berubah
  if (c.objek === 'kapal') Object.assign(i, { objek: 'kapal', suhuKalibrasi: NaN, tinggiMeja: NaN, muai: NaN, koreksiTrim: parseNum(c.koreksiTrim) });
  // isian tambahan juga hanya ditulis bila dipakai
  if (c.ukur === 'ullage') i.ullageAcuan = parseNum(c.ullageAcuan);
  if (String(c.airBebas ?? '').trim()) i.airBebas = parseNum(c.airBebas);
  if (c.cairan === 'minyak') { Object.assign(i, { vcf: parseNum(c.vcf), udara: !!c.udara }); if (String(c.bsw).trim()) i.bsw = parseNum(c.bsw); return i; }
  // density dari suhu lain dikoreksi ke suhu cairan rata-rata yang dipakai perhitungan
  if (c.densAsal === 'lab') i.density = koreksiDensity(parseNum(c.rhoLab), parseNum(c.suhuLab), hitung(i, opts).suhuRata, parseNum(c.koefDens));
  return i;
}

/** Tombol "?" yang membuka penjelasan kolom (isi di js/bantuan.js). */
export const tombolBantu = (k) => `<button type="button" class="bantu" data-bantu="${k}" aria-label="Penjelasan ${esc(BANTUAN[k].j)}">?</button>`;

const KET_ACUAN = 'Dari meja ukur sampai titik acuan di lubang ukur';
function numField(label, k, val, unit, { ph = '', hint = '', mode = 'decimal', ket = false, baca = false } = {}) {
  const bantu = BANTUAN[k] ? tombolBantu(k) : '';
  return `<div class="field ${bantu ? 'ada-bantu' : ''}"><label for="f-${k}"><span>${label}${ket ? `<small class="lbl-ket" id="ket-${k}"></small>` : ''}</span></label>
    <div class="input-unit"><input id="f-${k}" class="input num" inputmode="${mode}" autocomplete="off" enterkeyhint="next"
      data-k="${k}" value="${esc(val)}" placeholder="${esc(ph)}">${unit ? `<span class="unit">${unit}</span>` : ''}</div>
    ${hint || baca ? `<span class="hint${baca ? ' baca' : ''}" id="hint-${k}">${hint}</span>` : ''}${bantu}</div>`;
}

/** Isi langkah 2: tangki darat (data tetap dari dokumen tabel) atau tangki kapal (koreksi trim/list dari tabel kapal). */
function htmlDataTangki(c, tangkiOpts) {
  const kapal = c.objek === 'kapal';
  const seg = `<div class="seg seg-objek" id="segObjek" role="radiogroup" aria-label="Jenis tangki">
        <button type="button" role="radio" aria-checked="${!kapal}" data-o="darat" class="${kapal ? '' : 'active'}">Tangki Darat</button>
        <button type="button" role="radio" aria-checked="${kapal}" data-o="kapal" class="${kapal ? 'active' : ''}">Tangki Kapal</button></div>`;
  if (kapal) {
    return `${seg}<p class="tiny muted petunjuk" style="margin:0 2px 12px">Untuk air ballast, bahan bakar, atau muatan kapal. Bila yang diukur ruang kosong, pilih <b>Ullage</b> di Langkah 1.</p>
      <div class="grid">${numField('Koreksi Trim / List', 'koreksiTrim', c.koreksiTrim, 'mm', { ph: '-12', baca: true })}
        <button type="button" class="btn sm ghost" id="btnTanda" style="justify-self:start">± Ubah tanda plus/minus</button>
        <button type="button" class="btn sm secondary" id="btnTrimTabel" style="justify-self:start">${I.table} Hitung dari tabel kapal</button></div>`;
  }
  const dipilih = byId(S.tangki, c.tangkiId);
  const pilih = umum() || c.contoh ? '' : `<div class="field" style="margin-bottom:12px"><label for="selTangki">Isi dari tangki tersimpan</label>
        <div class="pilih-tambah">${S.tangki.length ? `<select id="selTangki" class="input"><option value="">— Pilih tangki (opsional) —</option>${tangkiOpts}</select>` : '<span class="hint">Belum ada tangki tersimpan.</span>'}
          <button type="button" class="btn sm ghost" id="btnTangkiBaru">${I.plus} Tangki baru</button></div>${dipilih?.letakUkur ? `<p class="small" style="margin:6px 2px 0"><span>Letak lubang ukur</span>: <b data-tetap>${esc(dipilih.letakUkur)}</b></p>` : ''}<p class="small hidden" id="isiTangki" style="margin:6px 2px 0"><span>Persen isi tangki</span>: <b class="num" data-tetap></b></p></div>`;
  return `${seg}${pilih}
      <div class="grid g2 sejajar">
        ${numField('Suhu Kalibrasi', 'suhuKalibrasi', c.suhuKalibrasi, '°C', { ph: CONTOH.suhuKalibrasi, baca: true })}
        ${numField('Tinggi Meja Ukur', 'tinggiMeja', c.tinggiMeja, 'mm', { ph: CONTOH.tinggiMeja, baca: true })}
      </div>
      <div class="grid" style="margin-top:12px">
        ${numField('Koefisien Muai Tangki', 'muai', c.muai, 'per °C', { ph: CONTOH.muai, baca: true })}
      </div>`;
}

/** Bilah yang tetap menempel di bawah judul selama mengedit atau berlatih, agar tidak dikira mengisi data baru. */
export const bilahMode = (jenis, judul, ket, tombol = '') => `<div class="mode-bar ${jenis}" role="status">${jenis === 'edit' ? I.edit : I.flask}<p><b>${judul}</b> <span>${esc(ket)}</span></p>${tombol}</div>`;
/** Hiasan di kotak hasil laptop; permukaan cairannya bukan skala, hanya tingginya yang dituliskan. */
let putarTangki = 0.5; // sudut pandang gambar tangki
const rataUllage = (c) => { const v = c.t.map(parseNum).filter(isNum); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
let isiViz = null; // isi gambar terakhir, dipakai lagi saat diputar
const TANGKI_HASIL = (ullage) => `<svg viewBox="0 0 120 125"><ellipse cx="60" cy="113" rx="52" ry="9" fill="#0002"/><path d="M14 22v82c0 6 20 11 46 11s46-5 46-11V22z" fill="#dfe6ef"/><path class="cairan" d="M14 45v59c0 6 20 11 46 11s46-5 46-11V45z" fill="#f0b445"/><ellipse class="cairan" cx="60" cy="45" rx="46" ry="9" fill="#d99524"/><ellipse cx="60" cy="22" rx="46" ry="10" fill="none" stroke="#9fb0c6" stroke-width="2"/><path d="M14 22v82c0 6 20 11 46 11s46-5 46-11V22" fill="none" stroke="#9fb0c6" stroke-width="2"/><path d="M84 6v${ullage ? 39 : 98}" stroke="#c62845" stroke-width="2.5"/><circle cx="84" cy="7" r="5" fill="#c62845"/></svg>`;
/** Bacaan tinggi yang disisihkan saat berpindah antara Tinggi cairan dan Ullage, supaya kembali utuh. Ikut hilang bila isian kalkulatornya diganti. */
const bacaanUkur = new WeakMap();
export function renderHitung() {
  const c = S.calc;
  const kapal = c.objek === 'kapal';
  const ullage = c.ukur === 'ullage';
  const phT = ullage ? CONTOH.t.map((v) => String(15200 - v)) : CONTOH.t; // contoh ullage untuk tinggi acuan 15200
  const minyak = c.cairan === 'minyak';
  // bilah atas cukup status & tema (sama dengan menu lain) agar judul tidak terpotong; Panduan & Kosongkan ada di baris Tampilan ringkas
  setTopbar(S.editId ? 'Edit Sounding' : 'Kalkulator Sounding', laptop() ? 'Desimal pakai koma: 12.345,67' : 'Hitung barang curah dalam tangki');
  const tangkiOpts = S.tangki.map((t) => opt(t.id, `${t.nomor} — ${byId(S.perusahaan, t.perusahaanId)?.nama || 'tanpa perusahaan'}`, c.tangkiId)).join('');
  const editing = S.editId ? byId(S.sounding, S.editId) : null;
  // density terakhir tangki ini ditawarkan, tidak diisikan sendiri: barangnya bisa sudah berganti
  const densLalu = !kapal && !minyak && !c.contoh && !editing && c.tangkiId && !String(c.density).trim() && S.sounding.filter((s) => s.raw?.tangkiId === c.tangkiId && s.input?.objek !== 'kapal' && !('vcf' in s.input) && isNum(s.input?.density))
    .sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))[0];
  main().innerHTML = `${editing ? bilahMode('edit', 'Mengedit sounding', `${editing.noTangki} · ${waktuPendek(editing.waktu, editing.tz)}`, '<button type="button" id="btnBatalEdit">Batal</button>')
    : c.contoh ? bilahMode('contoh', 'Data contoh', 'Bebas diubah, tidak bisa disimpan', '<button type="button" id="btnContohSelesai">Selesai</button>') : ''}
    <div id="installSlot"></div><div id="ingatSlot"></div>
    ${!S.settings.panduanDilihat && !editing && !c.contoh ? `<div class="card pd-ajak"><div class="pd-ajak-ic">${I.book}</div><div><b>Baru pertama kali?</b><br><span class="small muted petunjuk">Pelajari apa itu sounding dan cara mengisi aplikasi ini dalam 3 menit.</span><span class="small muted saat-ringkas">Halaman ini dibuat ringkas. Tampilkan petunjuk bila ingin penjelasan di setiap kolom, atau coba dulu dengan data contoh.</span>
      <div class="pd-ajak-btn"><button type="button" class="saat-ringkas" data-petunjuk>Tampilkan Petunjuk</button><button type="button" id="btnPanduanAjak">Buka Panduan</button></div></div><button type="button" class="pd-ajak-tutup" id="btnPanduanTutup" aria-label="Nanti saja" title="Nanti saja">${I.x}</button></div>` : ''}
    ${htmlAlat([!(c.contoh || editing) && ['btnContoh', I.flask, 'Contoh', 'Coba Data Contoh'], ['btnPeriksa', I.check, 'Periksa', 'Daftar Periksa'], ['btnLipat', I.lipat, 'Lipat'], ['btnTampil', I.eye, 'Tampilan', 'Tampilan Kalkulator'], ['btnHelp', I.help, 'Bantuan'], ['btnReset', I.reset, 'Kosongkan', 'Kosongkan form']])}
    <div class="kalk"><div class="kalk-isi">

    <div class="card k-sounding langkah" data-l="1">
      <div class="card-title lk-kepala"><h2><i class="ik">${I.check}</i><span class="judul-langkah" role="button" tabindex="0" aria-expanded="true"><small>Langkah 1 dari 4</small><span>Data Lapangan</span><em class="lk-ringkas" id="lkRingkas1" data-tetap></em></span></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div class="ukur-pilih"><div class="seg" id="segUkur" role="radiogroup" aria-label="Yang diukur">${[['tinggi', 'Tinggi cairan'], ['ullage', 'Ullage']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${(c.ukur || 'tinggi') === v}" data-v="${v}" class="${(c.ukur || 'tinggi') === v ? 'active' : ''}">${l}</button>`).join('')}</div>
        ${ullage ? numField('Tinggi Acuan', 'ullageAcuan', c.ullageAcuan, 'mm', { ph: '15200', hint: KET_ACUAN }) : ''}</div>
      <div class="lap">
        <div class="lap-kol">
          <div class="lap-judul">${I.tinggi}${ullage ? 'Ullage' : 'Tinggi Cairan'}${tombolBantu(ullage ? 'ullageAcuan' : 'tinggi')}</div>
          ${numField('Simplo', 't.0', c.t[0], 'mm', { ph: phT[0], baca: true })}
          ${numField('Duplo', 't.1', c.t[1], 'mm', { ph: phT[1], baca: true })}
          ${numField('Triplo', 't.2', c.t[2], 'mm', { ph: phT[2], baca: true })}
          <div class="avg-chip v"><span>${ullage ? 'Tinggi cairan' : 'Rata-rata'}</span><b id="avgT">–</b></div>
        </div>
        <div class="lap-kol k-mutu">
          <div class="lap-judul">${I.suhu}Suhu Cairan${tombolBantu('suhu')}</div>
          ${numField('Atas', 's.0', c.s[0], '°C', { ph: CONTOH.s[0] })}
          ${numField('Tengah', 's.1', c.s[1], '°C', { ph: CONTOH.s[1] })}
          ${numField('Bawah', 's.2', c.s[2], '°C', { ph: CONTOH.s[2] })}
          <div class="avg-chip v"><span>Rata-rata</span><b id="avgS">–</b></div>
        </div>
      </div>
      <p class="tiny muted lap-ket">Satu bacaan tinggi dan satu suhu sudah cukup. Sisanya boleh kosong.</p>
      <div class="k3 k3-tangki"><div id="vizSvg"></div><p class="k3-ket" id="vizKet"></p></div>
    </div>

    <div class="card k-alat langkah" data-l="2">
      <div class="card-title lk-kepala"><h2><i class="ik">${I.tank}</i><span class="judul-langkah" role="button" tabindex="0" aria-expanded="true"><small>Langkah 2 dari 4</small><span>Data Tangki</span><em class="lk-ringkas" id="lkRingkas2" data-tetap></em></span></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      ${htmlDataTangki(c, tangkiOpts)}
    </div>

    <div class="card k-barang langkah" data-l="3">
      <div class="card-title lk-kepala"><h2><i class="ik">${I.tinggi}</i><span class="judul-langkah" role="button" tabindex="0" aria-expanded="true"><small>Langkah 3 dari 4</small><span>Data Tabel Kalibrasi</span><em class="lk-ringkas" id="lkRingkas3" data-tetap></em></span></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <details class="viz-lipat" id="vizLipat" ${vizTerbuka() ? 'open' : ''}><summary>${I.tinggi}<span>Baris mana yang dibaca di tabel?</span><b class="num" id="vizRingkas" data-tetap></b></summary>
      <div class="viz" id="viz"><div id="vizTabel"></div><div><b class="viz-anda">Untuk isian Anda</b><div class="viz-side" id="vizSide"></div></div></div>
      <p class="viz-cap petunjuk">${kapal ? catatanVizKapal : ullage ? catatanVizUllage : catatanViz}</p></details>
      <div class="metode-blok">
        <div class="lap-judul" id="judulMetode">${I.table}Metode Tabel${tombolBantu('metode')}</div>
        <div class="seg" id="segMetode" role="radiogroup" aria-labelledby="judulMetode">
          <button type="button" role="radio" aria-checked="${c.metode === 'interpolasi'}" data-m="interpolasi" class="${c.metode === 'interpolasi' ? 'active' : ''}">Interpolasi</button>
          <button type="button" role="radio" aria-checked="${c.metode === 'fraksi'}" data-m="fraksi" class="${c.metode === 'fraksi' ? 'active' : ''}">Fraksi</button>
        </div>
        <p class="tiny muted petunjuk" id="metodeHint"></p>
      </div>
      <div class="grid g2 sejajar">
        ${numField('Tabel Kalibrasi', 'v1', c.v1, 'L', { ph: CONTOH.v1, ket: true, baca: true })}
        <div id="wrapV2">${numField('Tabel Kalibrasi', 'v2', c.v2, 'L', { ph: CONTOH.v2, ket: true, baca: true })}</div>
        <div id="wrapVf">${numField('Tabel Fraksi', 'vFraksi', c.vFraksi, 'L', { ph: CONTOH.vFraksi, ket: true, baca: true })}</div>
      </div>
      <details class="help lain-lipat" ${String(c.airBebas || '').trim() ? 'open' : ''}><summary>Ada air di dasar tangki?</summary>
        ${numField('Volume Air Bebas', 'airBebas', c.airBebas, 'L', { ph: 'Kosongkan bila tidak ada', hint: 'Baca di tabel kalibrasi pada tinggi air dari pasta air. Volume ini dikurangkan.' })}</details>
    </div>

    <div class="card dens k-sampling langkah" data-l="4">
      <div class="card-title lk-kepala"><h2><i class="ik">${I.flask}</i><span class="judul-langkah" role="button" tabindex="0" aria-expanded="true"><small>Langkah 4 dari 4</small><span>Density Cairan</span><em class="lk-ringkas" id="lkRingkas4" data-tetap></em></span></h2>${tombolBantu('density')}<i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div class="seg" id="segCairan" role="radiogroup" aria-label="Jenis cairan">${[['umum', 'Barang umum'], ['minyak', 'Minyak bumi']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${(c.cairan || 'umum') === v}" data-v="${v}" class="${(c.cairan || 'umum') === v ? 'active' : ''}">${l}</button>`).join('')}</div>
      ${minyak ? `<div class="grid g2 sejajar minyak-isi">
        ${numField('Density 15 °C', 'density', c.density, 'kg/L', { ph: '0,8450', hint: 'Dari hasil lab atau tabel ASTM 53' }).replace(tombolBantu('density'), '').replace('ada-bantu', '')}
        ${numField('VCF', 'vcf', c.vcf, '', { ph: '0,9789', hint: 'Dari tabel ASTM 54 pada suhu cairan' })}
        ${numField('BSW', 'bsw', c.bsw, '%', { ph: '0', hint: 'Air dan endapan dari hasil lab. Kosongkan bila tidak ada.' })}
        <div class="field massa-dasar"><span class="label">Massa dihitung</span><div class="seg" id="segUdara" role="radiogroup" aria-label="Massa dihitung">${[['', 'Ruang hampa'], ['1', 'Di udara']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${!!c.udara === !!v}" data-v="${v}" class="${!!c.udara === !!v ? 'active' : ''}">${l}</button>`).join('')}</div>
          <span class="hint">Di udara: density dikurangi 0,0011 kg/L</span></div></div>` : ''}
      <div class="dens-umum${minyak ? ' hidden' : ''}">
      <p class="dens-tanya petunjuk" id="densTanya">Density Anda diukur pada suhu berapa?</p>
      <div class="dens-pilih" id="densPilih" role="radiogroup" aria-labelledby="densTanya">
        <button type="button" role="radio" data-d="cairan"><b>Suhu cairan</b><span id="densSuhu" class="petunjuk"></span></button>
        <button type="button" role="radio" data-d="lab"><b>Suhu lain</b><span class="petunjuk">Misalnya 15 °C dari laboratorium</span></button>
      </div>
      <div id="densCairan">${numField('Density pada suhu cairan', 'density', c.density, 'MT/KL', { ph: CONTOH.density, baca: true }).replace(tombolBantu('density'), '').replace('ada-bantu', '')}${densLalu ? `<button type="button" class="chip dens-terakhir" id="btnDensLalu"><span>Pakai density terakhir</span> <b data-tetap>${fmtRaw(densLalu.input.density)}</b> <span class="tiny muted" data-tetap>${fmtRaw(densLalu.hasil?.suhuRata)} °C · ${esc(waktuPendek(densLalu.waktu).slice(0, 10))}</span></button>` : ''}</div>
      <div id="densLab">
        <div class="grid g2">
          ${numField('Density laboratorium', 'rhoLab', c.rhoLab, 'MT/KL', { ph: '0,9200' })}
          ${numField('Diukur pada suhu', 'suhuLab', c.suhuLab, '°C', { ph: '15' })}
        </div>
        <details class="help dens-koef" id="koefLipat" ${bukaIkut('koef') ? 'open' : ''}><summary>Perubahan density per °C</summary>
          <p class="dens-jelas">Cairan memuai saat panas, jadi density-nya turun bila suhu naik. Density dari suhu lain dikoreksi ke suhu cairan:</p>
          <p class="dens-rumus"><b>density suhu cairan = density lab − koefisien × (suhu cairan − suhu lab)</b></p>
          ${numField('Koefisien', 'koefDens', c.koefDens, 'per °C', { ph: '0,00068', hint: 'Rata-rata minyak nabati (ISO 6883), untuk beda suhu sampai 5 °C. Bila bedanya lebih besar, sebaiknya pakai density yang diuji dekat suhu cairan. Ganti angkanya bila barangnya lain.' })}</details>
        <div class="dens-alur" id="densAlur" aria-live="polite"></div>
      </div>
      ${!kapal && S.jenisBarang.some((j) => isNum(parseNum(j.densMin))) ? `<div class="dens-banding" id="densBanding">
        <div class="db-kepala"><b>Bandingkan dengan</b><span class="tiny muted petunjuk">hanya pembanding, tidak mengubah hitungan</span></div>
        <div class="db-pilih" role="radiogroup">${S.jenisBarang.filter((j) => isNum(parseNum(j.densMin))).map((j) => `<button type="button" role="radio" data-j="${j.id}" data-tetap>${esc(j.nama)}</button>`).join('')}</div>
        <div class="db-hasil" id="densBandingHasil" aria-live="polite"></div></div>` : ''}
      </div>
    </div>

    </div><div class="kalk-hasil">
    <div class="batas-otomatis"><i aria-hidden="true">${I.otomatis}</i><div><b>Dihitung otomatis</b><span>Hasil dari Langkah 1–4. Bagian ini tidak perlu diisi.</span></div></div>
    ${S.coba ? `<div class="card ajak-pegawai"><p><b>Ingin menyimpan hitungan?</b> Dengan akun Pegawai, hitungan tersimpan dan laporan BA bisa dibuat.</p><button type="button" class="btn sm" data-coba="daftar">Daftar</button></div>` : ''}
    <div class="card k-mutu">
      <div class="card-title kepala-lipat"><h2><i class="ik">${I.doc}</i><button type="button" id="btnDetail" aria-expanded="${bukaIkut('detail')}">Rincian Perhitungan</button></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div id="detailWrap" class="${bukaIkut('detail') ? '' : 'hidden'}"><table class="detail" id="detail"></table><table class="detail peka" id="peka"></table></div>
      <div id="alerts"></div>
    </div>

    <div class="card k-dokumen rincian-bulat">
      <div class="card-title kepala-lipat"><h2><i class="ik">${I.table}</i><button type="button" id="btnBulat" aria-expanded="${!!S.bulatBuka}">Rincian Pembulatan</button></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div id="bulatWrap" class="${S.bulatBuka ? '' : 'hidden'}">${PENGANTAR_BULAT}<div id="rincianBulat"></div>
        <p class="tiny muted" style="margin:10px 2px 0"${ke('Pembulatan')}>Pilihan pembulatan diubah di <b>Setelan › Aplikasi › Pembulatan</b>. Contoh tiap pilihan juga ada di sana.</p></div>
    </div>
    ${htmlTombolContoh()}
    ${htmlCatatanKeliru('Hasil kalkulator hanya alat bantu. Periksa lagi sebelum dipakai di laporan atau berita acara.')}
    </div></div>`;

  main().classList.add('with-result');
  kelasTampilan();
  $$('.resultbar').forEach((e) => e.remove());
  const bar = document.createElement('div');
  bar.className = 'resultbar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Hasil akhir');
  bar.innerHTML = `<div class="resultbar-inner"><small class="r-judul khusus-laptop">Hasil akhir</small>${kapal ? '' : `<div class="r-tangki khusus-laptop" aria-hidden="true">${TANGKI_HASIL(S.calc.ukur === 'ullage')}<b id="rTinggi" data-tetap></b></div>`}
      <div class="r-main" id="rMain"><div class="r-value num" id="rVal">0 KGM</div><div class="r-sub num" id="rSub">0,000 MT</div></div>
      <button class="btn${umum() || c.contoh ? ' hidden' : ''}${S.editId ? ' ubah' : ''}" id="btnSimpan">${I.save}<span>${S.editId ? 'Simpan Perubahan' : 'Simpan'}</span><kbd class="khusus-laptop" data-tetap>${MAC ? '⌘' : 'Ctrl '}S</kbd></button></div>`;
  document.body.appendChild(bar);
  tempatHasil();

  // event
  main().oninput = (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const [a, b] = k.split('.');
    // waktu sounding = saat bacaan pertama diketik, bukan saat sounding sebelumnya disimpan
    if (a === 't' && !S.editId && !S.calc.t.some((x) => String(x).trim())) S.calc.waktu = nowLocalIso();
    if (b !== undefined) S.calc[a][+b] = e.target.value; else S.calc[a] = e.target.value;
    if (S.calc.otomatis?.[a]) delete S.calc.otomatis[a]; // diketik sendiri: tidak lagi mengikuti tabel tersimpan
    if (KOLOM_TABEL.includes(a)) catatBaris(S.calc, a);
    e.target.classList.toggle('invalid', e.target.value.trim() !== '' && !isNum(parseNum(e.target.value)));
    saveDraft();
    updateCalc();
  };
  // angka tabel yang diketik sebelum barisnya diketahui: dicatat setelah semua terisi, bukan di tengah ketikan
  main().onchange = (e) => { if (e.target.dataset.k && lastCalc?.ok) { lengkapiBaris(S.calc); saveDraft(); } };
  main().onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.dataset.k) {
      e.preventDefault();
      const inputs = $$('input[data-k]', main()).filter((x) => !x.disabled && x.offsetParent);
      const i = inputs.indexOf(e.target);
      const lanjut = inputs[i + 1];
      // kolom terakhir di langkah ini: pindah ke kolom kosong berikutnya, langkahnya ikut terbuka
      if (lanjut && lanjut.closest('.langkah') === e.target.closest('.langkah')) lanjut.focus();
      else { const l = kolomBerikut(); if (l) keKolom(l.k); else e.target.blur(); }
    }
  };
  const ketukKepala = (e) => {
    const h = e.target.closest('.lk-kepala');
    if (!h || e.target.closest('.bantu-btn, button')) return;
    const n = +h.closest('.langkah').dataset.l;
    const buka = !langkahTerbuka(n);
    aturLangkah(n, buka);
    if (buka) h.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  $$('.lk-kepala', main()).forEach((h) => {
    h.addEventListener('click', ketukKepala);
    h.addEventListener('keydown', (e) => { if (e.target.matches('.judul-langkah') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ketukKepala(e); } });
  });
  $('#vizLipat').addEventListener('toggle', (e) => { if (S.settings.kalkPolos) S.bukaManual.viz = e.target.open; else localStorage.setItem('vizBuka', e.target.open ? '1' : '0'); });
  // semua langkah terbuka (petugas biasa menggulir ke atas untuk mengecek isian tadi);
  // langkah yang diciutkan sendiri tetap ciut selama masih sounding yang sama
  if (S.langkahJejak !== S.editId || !S.langkahTutup) S.langkahTutup = new Set();
  S.langkahJejak = S.editId;
  $$('.langkah', main()).forEach((el) => aturLangkah(+el.dataset.l, !S.langkahTutup.has(+el.dataset.l), false));
  $('#segMetode').onclick = (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b) return;
    if (S.calc.metode === b.dataset.m) return;
    S.calc.metode = b.dataset.m;
    pilihSeg($('#segMetode'), b);
    $$('#segMetode [role=radio]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    saveDraft();
    updateCalc();
    // tunjukkan kolom yang berganti (V2 <-> Fraksi) tepat di bawah pilihan
    const baru = $(b.dataset.m === 'fraksi' ? '#wrapVf' : '#wrapV2');
    baru.classList.toggle('sorot-ganti', false); void baru.offsetWidth; baru.classList.toggle('sorot-ganti', true);
  };
  $('#densPilih').onclick = (e) => {
    const b = e.target.closest('button[data-d]');
    if (!b || b.dataset.d === S.calc.densAsal) return;
    S.calc.densAsal = b.dataset.d;
    saveDraft();
    updateCalc();
    animasiMasuk($(b.dataset.d === 'lab' ? '#densLab' : '#densCairan'), b.dataset.d === 'lab' ? 1 : -1);
  };
  $('#btnDensLalu')?.addEventListener('click', () => {
    S.calc.density = $('#f-density').value = fmtRaw(densLalu.input.density);
    $('#btnDensLalu').remove(); saveDraft(); updateCalc();
  });
  $('#selTangki')?.addEventListener('change', (e) => isiDariTangki(e.target.value));
  $('#btnTangkiBaru')?.addEventListener('click', () => {
    const { suhuKalibrasi, tinggiMeja, muai, metode } = S.calc;
    formMaster('tangki', null, (t) => isiDariTangki(t.id, { baru: true }), { suhuKalibrasi, tinggiMeja, muai, metode });
  });
  $('#segObjek').onclick = (e) => {
    const o = e.target.closest('button[data-o]')?.dataset.o;
    if (!o || o === S.calc.objek) return;
    // tabel, nomor, dan lokasi tangki darat tidak berlaku untuk kapal (dan sebaliknya); bacaan tinggi & suhu tetap
    Object.assign(S.calc, { objek: o, tangkiId: '', noTangki: '', lokasi: '', v1: '', v2: '', vFraksi: '', ullageAcuan: '', airBebas: '', otomatis: {}, baris: {} });
    saveDraft(); renderHitung();
  };
  for (const [id, k] of [['#segUkur', 'ukur'], ['#segCairan', 'cairan'], ['#segUdara', 'udara']]) {
    $(id)?.addEventListener('click', (e) => {
      const v = e.target.closest('button[data-v]')?.dataset.v;
      if (v === undefined || v === String(S.calc[k] || (k === 'udara' ? '' : k === 'ukur' ? 'tinggi' : 'umum'))) return;
      const ukurLama = S.calc.ukur || 'tinggi';
      S.calc[k] = k === 'udara' ? !!v : v;
      // bacaan tinggi bukan ullage, dan density suhu cairan bukan density 15 °C: jangan terbawa
      if (k === 'ukur') {
        const sisih = bacaanUkur.get(S.calc) || {};
        sisih[ukurLama] = S.calc.t;
        bacaanUkur.set(S.calc, sisih);
        S.calc.t = sisih[v] || ['', '', ''];
      } else if (k === 'cairan') S.calc.density = '';
      saveDraft(); renderHitung(); $(`${id} .active`)?.focus({ preventScroll: true });
    });
  }
  $('#btnTrimTabel')?.addEventListener('click', () => fitur('trim').then((m) => m.bukaTrim(lastCalc?.tinggiRata, (mm) => {
    S.calc.koreksiTrim = $('#f-koreksiTrim').value = fmtRaw(mm); saveDraft(); updateCalc();
  })).catch(() => toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err')));
  // papan angka HP sering tanpa tombol minus
  $('#btnTanda')?.addEventListener('click', () => {
    const inp = $('#f-koreksiTrim');
    const v = inp.value.trim();
    inp.value = v.startsWith('-') ? v.slice(1) : `-${v}`;
    S.calc.koreksiTrim = inp.value;
    saveDraft(); updateCalc(); inp.focus();
  });
  $('#densBanding')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-j]');
    if (!b) return;
    S.calc.jenisId = S.calc.jenisId === b.dataset.j ? '' : b.dataset.j; // ketuk lagi untuk melepas
    saveDraft(); updateCalc();
  });
  pasangPutar($('#vizSvg'), (x) => { putarTangki = x; if (isiViz) $('#vizSvg').innerHTML = svgTangki(isiViz, x); }, putarTangki);
  $('#viz').onclick = (e) => {
    const b = e.target.closest('[data-go]');
    if (b) keKolom(b.dataset.go);
  };
  // Rincian Perhitungan & koefisien density: terbuka, kecuali Tampilan ringkas aktif. Bisa dibuka/tutup sendiri tanpa mengubah sakelar.
  $('#btnDetail').onclick = () => { S.bukaManual.detail = !bukaIkut('detail'); aturBukaIkut(); };
  $('#koefLipat').addEventListener('toggle', (e) => { if (e.target.open !== bukaIkut('koef')) S.bukaManual.koef = e.target.open; });
  // Rincian Pembulatan: tertutup sampai dibuka sendiri
  $('#btnLaporKeliru').onclick = () => bukaMasukan('bug');
  $('#btnContohJadi').onclick = () => bukaContohLaporan();
  $('#btnBulat').onclick = () => aturBulat(!S.bulatBuka);
  $('#btnSimpan').onclick = bukaSimpanSounding;
  $('#rMain').onclick = () => { const k = kolomBerikut()?.k || tandaBaris(S.calc, lastCalc?.tabel)[0]?.k; if (k) keKolom(k); };
  for (const k of KOLOM_TABEL) document.getElementById(`hint-${k}`).onclick = (e) => { if (e.target.closest('button')) { catatBaris(S.calc, k); saveDraft(); updateCalc(); } };
  $$('[data-bantu]', main()).forEach((b) => { b.onclick = () => bukaBantuan(b.dataset.bantu); });
  $('#btnContoh')?.addEventListener('click', isiContoh);
  tandaiKalkulator(main());
  pasangPembacaAngka(main(), () => KALKULATOR.includes(S.tab) && !S.view);
  $('#btnContohSelesai')?.addEventListener('click', selesaiContoh);
  $('#btnPeriksa').onclick = () => bukaPeriksa();
  // petunjuk disembunyikan lewat CSS (main.ringkas), jadi isian dan langkah yang diciutkan tidak berubah
  $('#btnLipat').onclick = () => {
    const buka = !adaYangTerbuka();
    transisi(() => {
      for (let n = 1; n <= 4; n++) aturLangkah(n, buka, false);
      S.bukaManual.detail = buka;
      aturBukaIkut();
      aturBulat(buka);
    });
  };
  $$('[data-petunjuk]', main()).forEach((b) => { b.onclick = () => aturTampilan('lengkap'); });
  $$('[data-sembunyi]', main()).forEach((b) => { b.onclick = () => aturTampilan('ringkas'); });
  $('#btnReset').onclick = async () => {
    if (S.calc.contoh) { selesaiContoh(); return; }
    if (await confirmBox('Kosongkan semua isian kalkulator?', { ok: 'Kosongkan', title: 'Kosongkan Kalkulator', ikon: I.reset })) {
      S.calc = newCalc(); S.editId = null; saveDraft(); renderHitung();
    }
  };
  $('#btnTampil').onclick = () => bukaTampilan();
  $('#btnHelp').onclick = () => bukaButuhBantuan();
  $('#btnPanduanAjak')?.addEventListener('click', () => bukaPanduan());
  $('#btnPanduanTutup')?.addEventListener('click', async () => { await saveSettings({ panduanDilihat: true }); renderHitung(); });
  renderInstallBanner();
  renderPengingat();
  $('#btnBatalEdit')?.addEventListener('click', async () => {
    const asli = { ...newCalc(), ...(editing.raw || {}) };
    const berubah = Object.keys(editing.raw || {}).some((k) => k !== 'baris' && JSON.stringify(asli[k]) !== JSON.stringify(S.calc[k]));
    if (berubah && !(await confirmBox('Buang perubahan ini?', { ok: 'Buang', batal: 'Lanjut mengedit', danger: true, title: 'Batal Mengedit', ikon: I.edit, akibat: [['aman', 'Data yang sudah tersimpan tetap seperti semula']] }))) return;
    S.calc = newCalc(); S.editId = null; saveDraft(); renderHitung();
    window.scrollTo({ top: 0 });
  });
  updateCalc();
  lengkapiBaris(S.calc);
}

/**
 * Contoh di Setelan › Pembulatan: pengaruh tiap pilihan pada data contoh, lalu semua tahap dengan setelan yang sedang dipakai.
 * Bacaan tinggi dibuat tidak bulat (12.345, 12.346, 12.348) agar pembulatannya terlihat.
 */
export function htmlContohBulat(o) {
  const inp = {
    metode: 'interpolasi', tinggi: [12345, 12346, 12348], suhu: [50, 50, 49],
    suhuKalibrasi: parseNum(CONTOH.suhuKalibrasi), tinggiMeja: parseNum(CONTOH.tinggiMeja), muai: parseNum(CONTOH.muai),
    v1: parseNum(CONTOH.v1), v2: parseNum(CONTOH.v2), vFraksi: NaN, density: parseNum(CONTOH.density),
  };
  const api = hitung(inp, { ...o, desTinggi: 0, desSuhu: 1, desFaktor: 5 });
  const non = hitung(inp, { ...o, desTinggi: 1, desSuhu: 0, desFaktor: null });
  const kini = hitung(inp, o);
  const baris = (judul, a, b) => `<tr><td>${judul}</td><td class="num" data-tetap>${a}</td><td class="num" data-tetap>${b}</td></tr>`;
  return `<p>Data contoh: tinggi <b>12.345 · 12.346 · 12.348 mm</b>, suhu <b>50 · 50 · 49 °C</b>, data tangki, tabel, dan density seperti tombol <b>Contoh</b> di Kalkulator.</p>
    <div class="tabel-geser"><table class="detail banding-bulat"><thead><tr><th>Tahap</th><th>API</th><th>Non-API</th></tr></thead><tbody>
      ${baris('Tinggi cairan rata-rata', `${fmt(api.tinggiRata, 0)} mm`, `${fmt(non.tinggiRata, 1)} mm`)}
      ${baris('Suhu cairan rata-rata', `${fmt(api.suhuRata, 1)} °C`, `${fmt(non.suhuRata, 0)} °C`)}
      ${baris('Faktor koreksi tangki', fmtRaw(api.faktorKoreksi), fmtRaw(Number(non.faktorKoreksi.toPrecision(12))))}
      ${baris('Hasil akhir', `${fmt(api.kgm, 0)} KGM`, `${fmt(non.kgm, 0)} KGM`)}
    </tbody></table></div>
    <p>Selisih karena pilihan pembulatan pada contoh ini: <b>${fmt(Math.abs(api.kgm - non.kgm), 0)} KGM</b>. Volume L, KL, dan massa MT selalu 3 desimal, KGM bilangan bulat.</p>
    <p><b>Semua tahap dengan setelan yang sedang dipakai:</b></p>
    ${PENGANTAR_BULAT}${htmlRincianBulat(inp, kini, o)}`;
}

/** Tampilan Kalkulator: lengkap, ringkas (tanpa petunjuk, HP saja), atau polos (tanpa petunjuk dan gambar, HP dan laptop). */
export const tampilanKalk = () => (S.settings.kalkPolos ? 'polos' : S.settings.kalkRingkas && !laptop() ? 'ringkas' : 'lengkap');
export const PILIHAN_TAMPILAN = () => [['lengkap', 'Lengkap'], !laptop() && ['ringkas', 'Ringkas'], ['polos', 'Polos']].filter(Boolean);
export const KET_TAMPILAN = () => (laptop() ? 'Lengkap: dengan gambar dan petunjuk. Polos: hanya isian dan hasil.' : 'Lengkap: dengan gambar dan petunjuk. Ringkas: tanpa petunjuk. Polos: hanya isian dan hasil.');
export function kelasTampilan() {
  const t = tampilanKalk();
  main().classList.toggle('ringkas', t !== 'lengkap'); // polos = ringkas tanpa gambar
  main().classList.toggle('polos', t === 'polos');
}
export function aturTampilan(t) {
  S.settings.kalkPolos = t === 'polos';
  if (t !== 'polos' && !laptop()) S.settings.kalkRingkas = t === 'ringkas';
  S.bukaManual = {}; // sakelar diubah: kotak yang ikut ringkas kembali mengikuti sakelar
  if (KALKULATOR.includes(S.tab) && !S.view) transisi(() => { kelasTampilan(); aturBukaIkut(); });
  return saveSettings({ kalkPolos: S.settings.kalkPolos, kalkRingkas: S.settings.kalkRingkas });
}

/** Kotak yang ikut Tampilan ringkas: terbuka bila ringkas mati, kecuali dibuka/ditutup sendiri (S.bukaManual). */
const bukaIkut = (k) => S.bukaManual?.[k] ?? petunjukTampil();
/** Kotak bantuan di Draft Survey (details[data-bantu]): tertutup saat petunjuk disembunyikan; selain itu terbuka sampai ditutup sendiri, dan pilihannya diingat perangkat. */
const petunjukTampil = () => tampilanKalk() === 'lengkap';
/** "Baris mana yang dibaca di tabel?": di tampilan polos tertutup sampai dibuka sendiri; barisnya tetap tertulis di judulnya. */
const vizTerbuka = () => (S.settings.kalkPolos ? !!S.bukaManual?.viz : localStorage.getItem('vizBuka') !== '0');
export const bukaBantu = (id) => (petunjukTampil() ? !localStorage.getItem(`${id}Tutup`) : !!S.bukaManual?.[id]);
export function ingatBantu(id, buka) {
  if (!petunjukTampil()) S.bukaManual[id] = buka;
  else if (buka) localStorage.removeItem(`${id}Tutup`); else localStorage.setItem(`${id}Tutup`, '1');
}
function aturBukaIkut() {
  $$('details[data-bantu]', main()).forEach((b) => { b.open = bukaBantu(b.id); });
  const v = $('#vizLipat'); if (v && v.open !== vizTerbuka()) v.open = vizTerbuka();
  const d = bukaIkut('detail');
  $('#detailWrap')?.classList.toggle('hidden', !d);
  const b = $('#btnDetail');
  b?.setAttribute('aria-expanded', d);
  const k = $('#koefLipat');
  if (k && k.open !== bukaIkut('koef')) k.open = bukaIkut('koef');
  tulisTombolLipat();
}
/** Rincian Pembulatan: tertutup sampai dibuka sendiri atau lewat tombol "Buka". */
function aturBulat(buka) {
  S.bulatBuka = buka;
  $('#bulatWrap').classList.toggle('hidden', !buka);
  $('#btnBulat').setAttribute('aria-expanded', buka);
  if (buka) tulisRincianBulat();
  tulisTombolLipat();
}
function tulisRincianBulat(r = lastCalc) {
  const box = $('#rincianBulat');
  if (!box || !S.bulatBuka || !r) return;
  const c = S.calc;
  const lab = c.densAsal === 'lab' ? { rho: parseNum(c.rhoLab), suhu: parseNum(c.suhuLab), koef: parseNum(c.koefDens) } : null;
  box.innerHTML = htmlRincianBulat(calcInput(c), r, S.settings.opts, lab);
}

// ------------------------------------------------------------------ bantuan petugas baru
/** Langkah (1–4) tempat sebuah kolom Kalkulator berada. */
const langkahKolom = (k) => (/^[ts]\./.test(k) || k === 'ullageAcuan' ? 1 : ['suhuKalibrasi', 'tinggiMeja', 'muai', 'koreksiTrim'].includes(k) ? 2 : ['v1', 'v2', 'vFraksi', 'airBebas'].includes(k) ? 3 : 4);
/** Semua langkah terbuka sejak awal; petugas boleh menciutkan langkah mana saja jadi satu baris ringkasan. */
const langkahTerbuka = (n) => !S.langkahTutup?.has(n);
const adaYangTerbuka = () => [1, 2, 3, 4].some(langkahTerbuka) || bukaIkut('detail') || !!S.bulatBuka;
/** Satu tombol dua arah untuk empat langkah dan dua kartu rincian: masih ada yang terbuka = lipat semua, selain itu = buka semua. */
function tulisTombolLipat() {
  const b = $('#btnLipat');
  const ket = adaYangTerbuka() ? 'Lipat' : 'Buka';
  if (b && b.dataset.ket !== ket) { b.dataset.ket = ket; b.innerHTML = `${ket === 'Lipat' ? I.lipat : I.bentang}<span>${ket}</span>`; }
}
function aturLangkah(n, buka, animasi = true) {
  const el = $(`.langkah[data-l="${n}"]`, main());
  if (!el) return;
  S.langkahTutup ||= new Set();
  if (buka) S.langkahTutup.delete(n); else S.langkahTutup.add(n);
  const tadi = !el.classList.contains('tutup');
  el.classList.toggle('tutup', !buka);
  $('.judul-langkah', el).setAttribute('aria-expanded', buka);
  tulisTombolLipat();
  if (buka && !tadi && animasi) animasiMasuk(el, 1);
}
function keKolom(k) {
  const l = langkahKolom(k);
  if (!langkahTerbuka(l)) aturLangkah(l, true);
  const inp = document.getElementById(`f-${k}`);
  inp?.focus({ preventScroll: true });
  inp?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
/** Koreksi trim/list boleh kosong (dianggap 0), tetapi bila diisi harus angka. */
const trimKeliru = (c) => c.objek === 'kapal' && String(c.koreksiTrim).trim() !== '' && !isNum(parseNum(c.koreksiTrim));
/** Kolom pertama yang masih kosong atau bukan angka, sesuai urutan kerja di lapangan. */
function kolomBerikut(semua = false) {
  const c = S.calc;
  const tb = lastCalc?.tabel;
  const fraksi = c.metode === 'fraksi';
  // satu bacaan sudah cukup; bacaan lain hanya ditunjuk bila isinya bukan angka
  const bacaan = (a, nama) => nama.map((n, i) => [`${a}.${i}`, n])
    .filter((_, i) => String(c[a][i]).trim() || (!i && !c[a].some((v) => isNum(parseNum(v)))));
  const urut = [...(c.ukur === 'ullage' ? [['ullageAcuan', 'tinggi acuan'], ...bacaan('t', ['ullage simplo', 'ullage duplo', 'ullage triplo'])] : bacaan('t', ['tinggi simplo', 'tinggi duplo', 'tinggi triplo'])), ...bacaan('s', ['suhu atas', 'suhu tengah', 'suhu bawah']),
    ...(c.objek === 'kapal' ? (trimKeliru(c) ? [['koreksiTrim', 'koreksi trim/list']] : [])
      : [['suhuKalibrasi', 'suhu kalibrasi'], ['tinggiMeja', 'tinggi meja ukur'], ['muai', 'koefisien muai']]),
    ['v1', tb ? `tabel baris ${fmt(tb.cmM, 2)} m` : 'tabel kalibrasi'],
    ...(fraksi ? (tb?.sisaMm === 0 ? [] : [['vFraksi', tb ? `tabel fraksi ${fmtRaw(tb.sisaMm)} mm` : 'tabel fraksi']]) : tb?.sisaMm === 0 && !String(c.v2).trim() ? [] : [['v2', tb ? `tabel baris ${fmt(tb.nextCmM, 2)} m` : 'tabel berikutnya']]),
    ...(c.cairan === 'minyak' ? [['density', 'density 15 °C'], ['vcf', 'VCF'], ...(String(c.bsw).trim() ? [['bsw', 'BSW']] : [])] : c.densAsal === 'lab' ? [['rhoLab', 'density laboratorium'], ['suhuLab', 'suhu pengujian'], ['koefDens', 'perubahan density per °C']] : [['density', 'density']]), ...(String(c.airBebas || '').trim() ? [['airBebas', 'volume air bebas']] : [])];
  const kosong = urut.filter(([k]) => { const [a, b] = k.split('.'); return !isNum(parseNum(b === undefined ? c[a] : c[a][+b])); });
  if (semua) return kosong.map(([k]) => k);
  const x = kosong[0];
  return x ? { k: x[0], label: x[1] } : null;
}

/** Mode latihan: isi semua kolom dengan contoh. Isian yang sedang dikerjakan dititipkan dan kembali saat latihan selesai. */
function isiContoh() {
  const c = S.calc;
  const adaIsi = [...c.t, ...c.s, c.suhuKalibrasi, c.tinggiMeja, c.muai, c.v1, c.v2, c.vFraksi, c.density, c.rhoLab, c.suhuLab, c.ullageAcuan, c.airBebas, c.vcf, c.bsw].some((v) => String(v).trim());
  S.calc = { ...newCalc({ metode: c.metode }), ...CONTOH, t: [...CONTOH.t], s: [...CONTOH.s], contoh: true, asli: adaIsi ? c : null };
  saveDraft();
  renderHitung();
  if (adaIsi) toast('Data contoh terisi. Isian Anda kembali setelah contoh selesai.', 'ok'); // selebihnya sudah dijelaskan bilah ungu
}
export function selesaiContoh() {
  const { asli } = S.calc;
  S.calc = asli || newCalc();
  saveDraft();
  renderHitung();
  window.scrollTo({ top: 0 });
  toast(asli ? 'Contoh selesai. Isian Anda sebelumnya dikembalikan.' : 'Contoh selesai. Silakan isi data sebenarnya.', 'ok');
}

export function bukaBantuan(k) {
  const b = BANTUAN[k];
  sheet({
    title: b.j,
    body: `${htmlSingkatan([b.j, b.apa, b.cari, b.awas].join(' '))}<div class="bantu-isi"><p>${b.apa}</p><h4>${b.h || 'Dari mana angkanya?'}</h4><p>${b.cari}</p>
      ${b.awas ? `<div class="alert warn">${I.warn}<span>${b.awas}</span></div>` : ''}</div>
      ${htmlTerkait(k) && `<h4 class="terkait-judul">Istilah terkait</h4>${htmlTerkait(k)}`}`,
    foot: '<button class="btn" data-close>Mengerti</button>',
    onMount: (el) => { el.classList.add('sheet-bantu'); tandaiIstilah(el, '.bantu-isi'); }, // ikut tertutup oleh "Tutup semua" di pop-up istilah
  });
}

export const KUNCI_PERIKSA = 'periksaLapangan';


/** Ringkasan satu baris di kepala tiap langkah + tanda selesai. */
function tulisRingkasLangkah(c, r, inp) {
  const kosong = new Set(kolomBerikut(true).map(langkahKolom));
  const tk = !c.contoh && byId(S.tangki, c.tangkiId);
  const ada = (v) => isNum(v);
  const teks = {
    1: [ada(r.tinggiRata) ? `${fmt(r.tinggiRata, 0)} mm` : '', ada(r.suhuRata) ? `${fmtRaw(round(r.suhuRata, 2))} °C` : ''],
    2: c.objek === 'kapal' ? [tr('Tangki Kapal'), isNum(inp.koreksiTrim) ? tr(`trim/list ${fmtRaw(inp.koreksiTrim)} mm`) : ''] : [tk ? tr(`Tangki ${tk.nomor}`) : '', ada(inp.suhuKalibrasi) ? `${fmtRaw(inp.suhuKalibrasi)} °C` : '', ada(inp.tinggiMeja) ? tr(`meja ${fmtRaw(inp.tinggiMeja)} mm`) : ''],
    3: [ada(inp.v1) ? `${fmt(inp.v1, 0, true)} L` : '', c.metode === 'fraksi' ? (ada(r.vFraksi) ? `+ ${fmt(r.vFraksi, 1, true)} L` : '') : (ada(inp.v2) ? `${fmt(inp.v2, 0, true)} L` : '')],
    4: [inp.density > 0 ? `${fmt(inp.density, 4)} MT/KL` : ''],
  };
  for (const n of [1, 2, 3, 4]) {
    const el = $(`.langkah[data-l="${n}"]`, main());
    if (!el) continue;
    const isi = teks[n].filter(Boolean);
    const selesai = !kosong.has(n);
    el.classList.toggle('selesai', selesai);
    $(`#lkRingkas${n}`).textContent = isi.length ? isi.join(n === 3 && c.metode !== 'fraksi' ? ' → ' : ' · ') : tr('Belum diisi');
  }
  const tb = r.tabel;
  const vr = $('#vizRingkas');
  if (vr) vr.textContent = tb ? `${fmt(tb.cmM, 2)} m${c.metode === 'fraksi' ? ` + ${fmtRaw(tb.sisaMm)} mm` : ` & ${fmt(tb.nextCmM, 2)} m`}` : '';
}
/** Density pembanding dari data master Jenis Barang: rentang wajar pada suhu cairan. Tidak pernah dipakai menghitung. */
function tulisBanding(c, r, inp) {
  const box = $('#densBanding');
  if (!box) return;
  const j = byId(S.jenisBarang, c.jenisId);
  $$('button[data-j]', box).forEach((b) => { const ya = b.dataset.j === j?.id; b.classList.toggle('active', ya); b.setAttribute('aria-checked', ya); });
  const out = $('#densBandingHasil');
  if (!j) { out.innerHTML = ''; out.className = 'db-hasil'; return; }
  const g = rentangDensity(j, r.suhuRata, parseNum(c.koefDens) || 0.00068);
  if (!g) { out.className = 'db-hasil'; out.innerHTML = '<span class="small muted">Isi suhu cairan dulu untuk melihat rentang wajarnya.</span>'; return; }
  const d = inp.density; const ada = isNum(d) && d > 0;
  const pas = ada && d >= g.min - 0.0005 && d <= g.max + 0.0005;
  out.className = `db-hasil ${ada ? (pas ? 'pas' : 'jauh') : ''}`;
  out.innerHTML = `<div class="db-rentang"><span>Umumnya ${esc(j.nama)} pada ${fmtRaw(round(r.suhuRata, 2))} °C</span><b class="num" data-tetap>${fmt(g.min, 4)} – ${fmt(g.max, 4)}</b></div>
    ${ada ? `<p>${pas ? `${I.check}<span>Density yang dipakai (${fmt(d, 4)}) dalam rentang wajar.</span>` : `${I.info}<span>Density yang dipakai (${fmt(d, 4)}) di luar rentang wajar. Tidak selalu salah, tapi periksa lagi suhu ukurnya dan angkanya.</span>`}</p>` : ''}`;
}
const KOLOM_TABEL = ['v1', 'v2', 'vFraksi'];
/** Catat baris tabel yang sedang ditunjuk sebagai asal angka di kolom k, supaya ketahuan bila tinggi cairannya pindah baris. */
function catatBaris(c, k, tb = lastCalc?.tabel) {
  c.baris = gantiBaris(c.baris, k, String(c[k] ?? '').trim() ? barisKolom(tb)[k] : undefined);
}
/** Salinan catatan baris dengan asal kolom k diganti; catatan tangki asalnya dihapus. */
function gantiBaris(baris, k, mm) {
  const { [k]: _, tangki, ...lain } = baris || {};
  const { [k]: __, ...sisa } = tangki || {};
  return { ...lain, ...(mm === undefined ? {} : { [k]: mm }), ...(Object.keys(sisa).length ? { tangki: sisa } : {}) };
}
/**
 * Tangki diganti ke id: angka yang terisi dari tabel tangki sebelumnya dikosongkan. Angka ketikan dibiarkan, tetapi tangki asalnya
 * dicatat supaya ditandai. Yang diketik sebelum ada tangki terpilih dianggap milik tangki yang baru dipilih.
 * Pilihan dikosongkan (id ''): isian masih milik tangki tadi, jadi hanya dicatat.
 */
function lepasTabelTangki(c, id) {
  if (id === c.tangkiId) return;
  const tadi = c.tangkiId && { id: c.tangkiId, nomor: byId(S.tangki, c.tangkiId)?.nomor || c.noTangki };
  const otomatis = {};
  for (const k of KOLOM_TABEL) {
    const asal = String(c[k] ?? '').trim() && (c.baris?.tangki?.[k] || (tadi && { ...tadi, ...(c.otomatis?.[k] ? { oto: true } : {}) }));
    if (!asal) continue;
    const mm = c.baris?.[k];
    if (asal.id === id) { c.baris = gantiBaris(c.baris, k, mm); if (asal.oto) otomatis[k] = true; } // kembali ke tangki asalnya
    else if (id && asal.oto) { c[k] = ''; c.baris = gantiBaris(c.baris, k); } else c.baris = { ...c.baris, tangki: { ...c.baris?.tangki, [k]: asal } };
  }
  c.otomatis = otomatis;
}
/** Angka yang asal barisnya belum tercatat (isian lama, data contoh, atau diketik sebelum tinggi cairan) dianggap dari baris sekarang. */
export function lengkapiBaris(c) {
  const kini = barisKolom(lastCalc?.tabel);
  for (const k of KOLOM_TABEL) if (c.baris?.[k] === undefined && kini[k] !== undefined && String(c[k] ?? '').trim()) c.baris = { ...c.baris, [k]: kini[k] };
}
/** Kolom yang angkanya masih dari baris atau tangki lama; yang nilainya sama dengan tabel tersimpan tangki tidak ditandai. */
function tandaBaris(c, tb) {
  const lama = kolomBarisLama(c, tb);
  const t = lama.length && !c.contoh && byId(S.tangki, c.tangkiId);
  if (!t) return lama;
  const cm = bacaTabel(t.tabel); const f = bacaTabel(t.fraksi);
  return lama.filter(({ k, kini }) => !angkaSama(k === 'vFraksi' ? f.get(kini) : cm.get(Math.round(kini / 10)), c[k]));
}
const teksBaris = (k, mm) => (k === 'vFraksi' ? fmtRaw(mm) : fmt(mm / 1000, 2));
/** Angka untuk kolom isian (koma desimal, tanpa pemisah ribuan). */
const angkaIsian = (v) => String(+v.toFixed(3)).replace('.', ',');
/**
 * Isi V1/V2/fraksi dari tabel kalibrasi tangki terpilih. Hanya kolom yang kosong atau yang sebelumnya diisi otomatis;
 * angka yang diketik petugas tidak pernah ditimpa. Mengembalikan true bila ada yang berubah.
 */
function isiDariTabel(c, tb) {
  const t = !c.contoh && byId(S.tangki, c.tangkiId);
  c.otomatis ||= {};
  if (!t || (!t.tabel && !t.fraksi)) { if (Object.keys(c.otomatis).length) c.otomatis = {}; return false; }
  const m = bacaTabel(t.tabel); const f = bacaTabel(t.fraksi);
  const k = tb ? Math.round(tb.cmMm / 10) : null;
  const mau = { v1: tb ? m.get(k) : undefined, v2: tb ? m.get(k + 1) : undefined, vFraksi: tb && Number.isInteger(tb.sisaMm) && tb.sisaMm > 0 ? f.get(tb.sisaMm) : undefined };
  let ubah = false;
  for (const key of ['v1', 'v2', 'vFraksi']) {
    const kini = String(c[key] ?? '').trim();
    if (kini && !c.otomatis[key]) continue;
    const baru = mau[key] !== undefined ? angkaIsian(mau[key]) : '';
    if (baru !== kini) {
      c[key] = baru; ubah = true;
      const inp = document.getElementById(`f-${key}`);
      if (inp && document.activeElement !== inp) { inp.value = baru; inp.classList.remove('invalid'); }
    }
    if (baru) c.otomatis[key] = true; else delete c.otomatis[key];
    if (baru) catatBaris(c, key, tb);
  }
  return ubah;
}
function isiDariTangki(id, { baru = false } = {}) {
  const t = byId(S.tangki, id);
  // tinggi acuan dan air di dasar milik tangki sebelumnya; tangki yang baru dibuat dari isian ini tetap memakainya
  if (id !== S.calc.tangkiId && !(baru && !S.calc.tangkiId)) Object.assign(S.calc, { ullageAcuan: '', airBebas: '' });
  lepasTabelTangki(S.calc, id);
  S.calc.tangkiId = id;
  if (t) {
    Object.assign(S.calc, {
      suhuKalibrasi: t.suhuKalibrasi ?? '', tinggiMeja: t.tinggiMeja ?? '', muai: t.muai ?? '',
      noTangki: t.nomor, lokasi: t.lokasi || S.calc.lokasi, metode: t.metode || S.calc.metode,
    });
    const pj = S.penggunaJasa.find((p) => p.perusahaanId === t.perusahaanId);
    if (pj && byId(S.penggunaJasa, S.calc.penggunaJasaId)?.perusahaanId !== t.perusahaanId) S.calc.penggunaJasaId = pj.id;
    saveDraft();
    renderHitung();
    toast(`Data tangki ${t.nomor} dimuat`, 'ok');
  } else { saveDraft(); renderHitung(); } // tinggi acuan dan air bebas sudah dikosongkan: layar harus ikut
}

export let lastCalc = null;
function tulisBacaanDarat(inp, r, tulis) {
  const sk = inp.suhuKalibrasi;
  if (isNum(sk) && sk === r.suhuRata) tulis('suhuKalibrasi', 'Sama dengan suhu cairan. Pastikan diambil dari dokumen tabel.', true);
  else tulis('suhuKalibrasi', 'Dari dokumen tabel, bukan suhu cairan');
  const mj = inp.tinggiMeja;
  if (!isNum(mj)) tulis('tinggiMeja', 'Dalam mm: 20 cm ditulis 200');
  else tulis('tinggiMeja', `= ${fmtRaw(round(mj / 10, 2))} cm${mj > 0 && mj < 5 ? '. Pastikan satuannya mm.' : ''}`, mj > 0 && mj < 5);
  if (!isNum(inp.muai)) tulis('muai', 'Salin dari dokumen tabel, hitung jumlah nolnya');
  else if (isNum(r.faktorKoreksiRaw)) { const p = round((r.faktorKoreksiRaw - 1) * 100, 3); tulis('muai', `Volume dikoreksi ${p > 0 ? '+' : ''}${fmt(p, 3)}%`, Math.abs(p) > 0.5); } else tulis('muai', '');
}
/** Bacaan pita yang tampak salah satuan: [{ k, nama, teks, mm, meter }] (salahSatuan di calc.js). */
const bacaanSalahSatuan = (c) => [...c.t.map((teks, i) => ({ k: `t.${i}`, nama: ['Simplo', 'Duplo', 'Triplo'][i], teks, ullage: c.ukur === 'ullage' })),
  ...(c.ukur === 'ullage' ? [{ k: 'ullageAcuan', nama: 'Tinggi acuan', teks: c.ullageAcuan }] : [])]
  .map((x) => ({ ...x, ...salahSatuan(x.teks, x.ullage) })).filter((x) => x.mm);
const saranSatuan = ({ mm, meter }) => (isNum(meter) ? `Bila maksudnya ${fmtRaw(mm)} meter, ketik ${meter}.` : 'Pastikan satuannya milimeter, bukan meter atau sentimeter.');
/** Keterangan di bawah kolom yang rawan salah arti: sebelum diisi menjelaskan maksudnya, sesudahnya membacakan ulang angkanya. */
function tulisBacaan(c, inp, r) {
  const tulis = (k, teks, awas = false) => { const el = document.getElementById(`hint-${k}`); el.textContent = teks; el.classList.toggle('awas', awas); };
  const suhu = isNum(r.suhuRata) ? `${fmt(r.suhuRata, S.settings.opts.desSuhu)} °C` : '';
  const satuan = new Map(bacaanSalahSatuan(c).map((x) => [x.k, x]));
  for (const k of ['t.0', 't.1', 't.2', ...(c.ukur === 'ullage' ? ['ullageAcuan'] : [])]) {
    const x = satuan.get(k);
    tulis(k, x ? `Terbaca ${fmtRaw(x.mm)} mm. ${saranSatuan(x)}` : k === 'ullageAcuan' ? KET_ACUAN : '', !!x);
  }
  const kapal = c.objek === 'kapal';
  if (kapal) {
    const kt = inp.koreksiTrim;
    if (trimKeliru(c)) tulis('koreksiTrim', 'Isi dengan angka, atau kosongkan', true);
    else tulis('koreksiTrim', !isNum(kt) || kt === 0 ? 'Kosongkan bila kapal rata (even keel) atau tabelnya sudah dibaca pada trim ini' : kt > 0 ? `Tinggi cairan ditambah ${fmtRaw(kt)} mm` : `Tinggi cairan dikurangi ${fmtRaw(-kt)} mm`);
  } else tulisBacaanDarat(inp, r, tulis);
  const tk = !c.contoh && byId(S.tangki, c.tangkiId);
  const tb = r.tabel;
  const simpan = tk && tb ? { v1: bacaTabel(tk.tabel).get(Math.round(tb.cmMm / 10)), v2: bacaTabel(tk.tabel).get(Math.round(tb.cmMm / 10) + 1), vFraksi: bacaTabel(tk.fraksi).get(tb.sisaMm) } : {};
  const lama = new Map(tandaBaris(c, tb).map((x) => [x.k, x]));
  for (const k of KOLOM_TABEL) {
    const liter = isNum(inp[k]) && inp[k] >= 1000 ? `${fmt(inp[k], 1, true)} liter` : '';
    if (c.otomatis?.[k]) tulis(k, `Dari tabel Tangki ${tk.nomor}${liter ? ` · ${liter}` : ''}`);
    else if (isNum(simpan[k]) && isNum(inp[k]) && Math.abs(simpan[k] - inp[k]) > 0.0005) tulis(k, `Berbeda dengan tabel tersimpan (${fmt(simpan[k], 3, true)} L). Periksa lagi.`, true);
    else if (lama.has(k)) {
      tulis(k, '', true);
      document.getElementById(`hint-${k}`).innerHTML = `<span>${lama.get(k).tangki ? `Masih angka tangki sebelumnya (${esc(lama.get(k).tangki)}). Baca lagi tabelnya.` : k === 'vFraksi' ? `Masih angka sisa ${teksBaris(k, lama.get(k).lama)} mm. Baca lagi tabelnya.` : `Masih angka baris ${teksBaris(k, lama.get(k).lama)} m. Baca lagi tabelnya.`}</span> <button type="button" class="btn sm ghost">Sudah sesuai</button>`;
    } else tulis(k, liter);
  }

  if (c.cairan === 'minyak') { tulisRingkasLangkah(c, r, inp); return; } // kolom density umum tidak dipakai
  const lab = c.densAsal === 'lab';
  $$('#densPilih button').forEach((b) => { const ya = (b.dataset.d === 'lab') === lab; b.classList.toggle('active', ya); b.setAttribute('aria-checked', ya); });
  $('#densCairan').classList.toggle('hidden', lab);
  $('#densLab').classList.toggle('hidden', !lab);
  $('#densSuhu').textContent = suhu ? `${suhu}, langsung dipakai` : 'Sama dengan suhu di langkah 1';
  // salah memakai density 15 °C adalah kekeliruan paling umum: tunjukkan besarnya (koefisien minyak nabati)
  const lebih = isNum(r.suhuRata) && inp.density > 0 ? round((0.00068 * (r.suhuRata - 15)) / inp.density * 100, 1) : NaN;
  if (!lab && kapal) tulis('density', isNum(inp.density) ? (suhu ? `Harus density pada ${suhu}, bukan pada 15 °C` : 'Harus density pada suhu cairan, bukan pada 15 °C') : 'Air laut umumnya sekitar 1,025. Bahan bakar: lihat nota bunker (BDN) atau hasil lab.');
  else if (!lab) tulis('density', lebih >= 0.5 ? `Pastikan angkanya pada ${suhu}. Bila ternyata pada 15 °C, beratnya kelebihan sekitar ${fmt(lebih, 1)}%.` : suhu ? `Harus density pada ${suhu}, bukan pada 15 °C` : 'Harus density pada suhu cairan, bukan pada 15 °C');
  tulisBanding(c, r, inp);
  tulisRingkasLangkah(c, r, inp);
  const titik = (nilai, ket, kelas = '') => `<div class="${kelas}"><b class="num" data-tetap>${nilai}</b><span>${ket}</span></div>`;
  const rho = parseNum(c.rhoLab); const sl = parseNum(c.suhuLab);
  $('#densAlur').innerHTML = `${titik(isNum(rho) ? fmt(rho, 4) : '–', isNum(sl) ? `pada ${fmtRaw(sl)} °C` : 'pada suhu uji')}<i aria-hidden="true">${I.chevron}</i>${titik(isNum(inp.density) ? fmt(inp.density, 4) : '–', suhu ? `pada ${suhu}, dipakai menghitung` : 'isi suhu cairan dulu', 'jadi')}`;
}
function updateCalc() {
  const c = S.calc;
  const inp = calcInput(c);
  let r = hitung(inp, S.settings.opts);
  if (isiDariTabel(c, r.tabel)) { saveDraft(); return updateCalc(); } // V1/V2/fraksi baru terisi dari tabel tangki: hitung ulang
  if (trimKeliru(c)) { r.ok = false; r.err.push('Koreksi trim/list bukan angka'); }
  for (const [k, l] of [['airBebas', 'Volume air bebas'], ...(c.cairan === 'minyak' ? [['bsw', 'BSW']] : []), ...(c.metode !== 'fraksi' && r.tabel?.sisaMm === 0 ? [['v2', 'Tabel kalibrasi berikutnya']] : [])]) if (String(c[k] ?? '').trim() && !isNum(parseNum(c[k]))) { r.ok = false; r.err.push(`${l} bukan angka`); }
  lastCalc = r;
  const lama = tandaBaris(c, r.tabel);
  const lamaTk = lama.find((x) => x.tangki); const lamaCm = lama.find((x) => x.k !== 'vFraksi' && !x.tangki); const lamaMm = lama.find((x) => x.k === 'vFraksi' && !x.tangki);
  if (lamaTk) r.warn.unshift(`Angka tabel masih dari tangki sebelumnya (${lamaTk.tangki}). Baca lagi tabelnya.`);
  if (lamaMm) r.warn.unshift(`Angka tabel fraksi masih untuk ${teksBaris('vFraksi', lamaMm.lama)} mm, padahal sisanya sekarang ${teksBaris('vFraksi', lamaMm.kini)} mm. Baca lagi tabelnya.`);
  if (lamaCm) r.warn.unshift(`Angka tabel kalibrasi masih dari baris ${teksBaris(lamaCm.k, lamaCm.lama)} m, padahal tinggi cairan sekarang di baris ${teksBaris(lamaCm.k, lamaCm.kini)} m. Baca lagi tabelnya.`);
  const kapal = c.objek === 'kapal';
  for (const [k, v, u] of [...c.t.map((x, i) => [['Simplo', 'Duplo', 'Triplo'][i], x, 'mm']), kapal ? ['Koreksi trim/list', c.koreksiTrim, 'mm'] : ['Tinggi meja ukur', c.tinggiMeja, 'mm'], ['Tabel kalibrasi', c.v1, 'L'],
    ...(c.metode === 'fraksi' ? [['Tabel fraksi', c.vFraksi, 'L']] : [['Tabel kalibrasi berikutnya', c.v2, 'L']]), ['Volume air bebas', c.airBebas, 'L'], ...(c.ukur === 'ullage' ? [['Tinggi acuan', c.ullageAcuan, 'mm']] : [])]) {
    if (tampakRibuan(v)) r.warn.unshift(`${k} "${String(v).trim()}" terbaca ${fmtRaw(parseNum(v))} ${u}. Bila titiknya pemisah ribuan, ketik ${String(v).trim().replace('.', '')} tanpa titik.`);
  }
  const [satuan] = bacaanSalahSatuan(c).filter((x) => !tampakRibuan(x.teks)); // yang bertitik sudah disebut di atas
  if (satuan) r.warn.unshift(`${satuan.nama} terbaca ${fmtRaw(satuan.mm)} mm. ${saranSatuan(satuan)}`);
  // persen isi hanya keterangan: tidak ikut dihitung, disimpan, atau dicetak
  const kapasitas = kapal || c.contoh ? NaN : parseNum(byId(S.tangki, c.tangkiId)?.kapasitas);
  const persenIsi = kapasitas > 0 && r.vApp >= 0 ? (r.vApp / kapasitas) * 100 : NaN;
  if ($('#isiTangki')) { $('#isiTangki').classList.toggle('hidden', !isNum(persenIsi)); $('#isiTangki b').textContent = `${fmt(persenIsi, 1)}%`; }
  if (persenIsi > 100) r.warn.unshift(`Isi tangki melebihi kapasitasnya (${fmtRaw(kapasitas)} liter). Periksa tinggi cairan dan angka tabelnya.`);
  const fraksi = c.metode === 'fraksi';
  const mh = $('#metodeHint');
  if (mh.dataset.m !== c.metode) { // ditulis ulang hanya saat metode berganti, agar istilah yang bisa diketuk tidak hilang saat mengetik
    mh.dataset.m = c.metode;
    mh.textContent = fraksi
      ? 'V app = V tabel kalibrasi (level cm) + V tabel fraksi (sisa mm).'
      : 'V app = V1 + (sisa mm ÷ 10) × (V2 − V1), interpolasi linier antarbaris cm.';
    tandaiIstilah(mh, '#metodeHint');
  }
  $('#wrapV2').classList.toggle('hidden', fraksi);
  $('#wrapVf').classList.toggle('hidden', !fraksi);

  $('#avgT').textContent = isNum(r.tinggiRata) ? `${fmt(r.tinggiRata, S.settings.opts.desTinggi)} mm` : '–';
  if ($('#rTinggi')) $('#rTinggi').textContent = isNum(r.tinggiRata) ? $('#avgT').textContent : '';
  $('#avgS').textContent = isNum(r.suhuRata) ? `${fmt(r.suhuRata, S.settings.opts.desSuhu)} °C` : '–';

  const tb = r.tabel;
  tulisBacaan(c, inp, r);
  // keterangan baris tabel selalu di baris kedua label agar kedua kolom sejajar
  $('#ket-v1').textContent = tb ? `${fraksi ? '' : 'V1 · '}${fmt(tb.cmM, 2)} m` : fraksi ? 'baris cm' : 'V1 · baris cm';
  $('#ket-v2').textContent = tb ? `V2 · ${fmt(tb.nextCmM, 2)} m` : 'V2 · baris berikutnya';
  $('#ket-vFraksi').textContent = tb ? `${fmtRaw(tb.sisaMm)} mm` : 'sisa mm';
  $('#f-v2').placeholder = tb?.sisaMm === 0 ? 'Tidak perlu' : CONTOH.v2;
  const fVf = $('#f-vFraksi');
  if (tb) {
    const nol = fraksi && tb.sisaMm === 0;
    fVf.disabled = nol;
    if (nol) fVf.placeholder = '0 (tidak perlu)'; else fVf.placeholder = CONTOH.vFraksi;
  } else {
    fVf.disabled = false;
  }

  const vz = {
    tinggiRata: r.tinggiRata, meja: parseNum(c.tinggiMeja), terkoreksi: isNum(r.tinggiTerkoreksiM) ? r.tinggiTerkoreksiM * 1000 : NaN,
    suhu: c.s.map(parseNum), tabel: tb, metode: c.metode, v1: parseNum(c.v1), v2: parseNum(c.v2), vf: parseNum(c.vFraksi),
    desTinggi: S.settings.opts.desTinggi, kapal, koreksi: isNum(inp.koreksiTrim) ? inp.koreksiTrim : 0,
    ullage: c.ukur === 'ullage' ? { acuan: parseNum(c.ullageAcuan), rata: rataUllage(c) } : null,
  };
  isiViz = vz;
  $('#vizSvg').innerHTML = svgTangki(vz, putarTangki);
  $('#vizKet').innerHTML = ketTangki(vz);
  $('#vizSide').innerHTML = panelTabel(vz);
  if ($('#vizTabel').dataset.m !== c.metode) { $('#vizTabel').dataset.m = c.metode; $('#vizTabel').innerHTML = htmlTabelKalibrasi(c.metode); }

  const row = (l, v, f = '') => `<tr><td>${l}${f ? `<span class="formula">${f}</span>` : ''}</td><td>${v}</td></tr>`;
  const n = (v, d = 3, t = false) => (isNum(v) ? fmt(v, d, t) : '–');
  // asal tiap hasil ditulis dengan angkanya; selama belum lengkap, dengan kata
  const L = (v) => `${n(v, 3, true)} L`;
  const f = isNum(r.faktorKoreksi) ? fmtRaw(Number(r.faktorKoreksi.toPrecision(12))) : '–';
  const asal = (siap, angka, kata) => (siap ? `<span data-tetap>${angka}</span>` : kata);
  const adaHasil = [r.tinggiTerkoreksiM, r.vApp, r.faktorKoreksi].some(isNum);
  const lain = tahapLain(inp, r, { fmt, fmtRaw });
  const baris = (l) => l.map(([nama, rumus, nilai]) => row(nama, nilai, `<span data-tetap>${rumus}</span>`));
  $('#detail').innerHTML = !adaHasil ? '<tr class="kosong"><td>Isi Langkah 1–4, perhitungannya muncul di sini.</td></tr>' : [
    ...baris(lain.ullage),
    row('Tinggi terkoreksi', isNum(r.tinggiTerkoreksiM) ? `${n(r.tinggiTerkoreksiM)} m` : '–', !isNum(r.tinggiTerkoreksiM) ? (kapal ? 'tinggi rata-rata + koreksi trim/list' : 'tinggi rata-rata + tinggi meja')
      : kapal ? `Cairan ${fmtRaw(r.tinggiRata)} mm, koreksi trim/list ${fmtRaw(vz.koreksi)} mm` : `Cairan ${fmtRaw(r.tinggiRata)} mm + meja ${fmtRaw(inp.tinggiMeja)} mm`),
    row('Volume app', isNum(r.vApp) ? L(r.vApp) : '–', fraksi ? asal(isNum(r.vApp), `${L(inp.v1)} + ${L(r.vFraksi ?? 0)}`, 'V tabel + V fraksi')
      : asal(isNum(r.vApp) && isNum(r.fraksiInterpolasi), !isNum(inp.v2) ? `${L(inp.v1)}` : `${fmtRaw(inp.v1)} + ${fmtRaw(r.fraksiInterpolasi)} × (${fmtRaw(inp.v2)} − ${fmtRaw(inp.v1)})`, 'interpolasi')),
    ...(isNum(persenIsi) ? [row('Persen isi tangki', `${fmt(persenIsi, 1)}%`, `<span data-tetap>${L(r.vApp)} ÷ ${L(kapasitas)}</span>`)] : []),
    ...baris(lain.air),
    ...(kapal ? [] : [row('Faktor koreksi tangki', f, asal(isNum(r.faktorKoreksi), `1 + (${fmtRaw(r.suhuRata)} − ${fmtRaw(inp.suhuKalibrasi)}) × ${fmtRaw(inp.muai)}`, '1 + (suhu cairan − suhu kalibrasi) × koefisien muai')),
      row('Volume obs', isNum(r.vObs) ? L(r.vObs) : '–', asal(isNum(r.vObs), `${L(r.vBersih ?? r.vApp)} × ${f}`, 'V app × faktor koreksi'))]),
    row('Volume', isNum(r.volumeKL) ? `${n(r.volumeKL)} KL` : '–', asal(isNum(r.volumeKL), `${L(kapal ? r.vBersih ?? r.vApp : r.vObs)} ÷ 1.000`, kapal ? 'V app ÷ 1.000' : 'V obs ÷ 1.000')),
    ...baris(lain.minyak),
    row('Massa', isNum(r.massaMT) ? `${n(r.massaMT)} MT` : '–', asal(isNum(r.massaMT), lain.massa, 'Volume × density')),
    `<tr class="total"><td>Hasil akhir</td><td>${isNum(r.kgm) ? `${fmt(r.kgm, 0)} KGM` : '–'}</td></tr>`,
  ].join('');

  const lab = c.densAsal === 'lab' && c.cairan !== 'minyak';
  const peka = r.ok ? ujiPeka(inp, S.settings.opts, { rhoPada: lab && ((x) => koreksiDensity(parseNum(c.rhoLab), parseNum(c.suhuLab), x, parseNum(c.koefDens))), fraksi: fraksi && !c.contoh ? bacaTabel(byId(S.tangki, c.tangkiId)?.fraksi) : null }) : {};
  const meleset = [['Tinggi meleset 1 mm', peka.tinggi], ['Suhu meleset 1 °C', peka.suhu, lab ? '' : 'Density dianggap tetap']].filter(([, v]) => v > 0);
  $('#peka').innerHTML = meleset.map(([l, v, ket]) => row(l, `<span data-tetap>± ${fmt(v, 0)} KGM</span>`, ket)).join('');

  const anyInput = [...c.t, ...c.s, c.v1, c.density, c.rhoLab].some((v) => String(v).trim());
  let al = '';
  if (r.warn.length) al += `<div class="alert warn">${I.warn}<ul>${r.warn.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
  // yang belum diisi bukan kesalahan: tampil tenang; merah hanya untuk nilai yang mustahil
  const kurang = r.err.filter((w) => w.endsWith('belum diisi'));
  const keliru = r.err.filter((w) => !w.endsWith('belum diisi'));
  if (anyInput && keliru.length) al += `<div class="alert err">${I.warn}<ul>${keliru.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
  if (anyInput && kurang.length) al += `<div class="alert info">${I.info}<ul>${kurang.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
  $('#alerts').innerHTML = al;
  tulisRincianBulat(r);

  const salah = isNum(r.kgm) && r.err.length > 0; // ada data yang tidak masuk akal: jangan tampilkan angka
  $('#rVal').textContent = salah ? '– KGM' : isNum(r.kgm) ? `${fmt(r.kgm, 0)} KGM` : '0 KGM';
  $('#rSub').textContent = salah ? 'Perbaiki data bertanda merah' : lama.length && isNum(r.massaMT) ? 'Periksa angka tabel ›' : isNum(r.massaMT) ? `${fmt(r.massaMT, 3)} MT · ${fmt(r.volumeKL, 3)} KL` : `Berikutnya: ${kolomBerikut()?.label || 'lengkapi data'} ›`;
  $('#btnSimpan').disabled = !(r.ok && r.massaMT >= 0);
}

/** Nama saja agar pilihan muat satu baris; jabatan ditampilkan di bawah kolom (infoPJ). Jabatan disertakan bila namanya kembar. */
export const namaPJ = (u) => (S.penggunaJasa.some((x) => x.id !== u.id && x.perusahaanId === u.perusahaanId && samaNama(x.nama, u.nama)) ? `${u.nama} (${u.jabatan || '-'})` : u.nama);
export function infoPJ(id) {
  const u = byId(S.penggunaJasa, id);
  return u ? [u.jabatan, byId(S.perusahaan, u.perusahaanId)?.nama].filter(Boolean).join(' · ') : '';
}
export function opsiPenggunaJasa(sel, kecuali = null) {
  const groups = S.perusahaan.map((p) => {
    const list = S.penggunaJasa.filter((u) => u.perusahaanId === p.id);
    if (!list.length) return '';
    return `<optgroup label="${esc(p.nama)}">${list.map((u) => {
      const sama = kecuali && (u.id === kecuali.id || samaNama(u.nama, kecuali.nama));
      return sama
        ? `<option value="${esc(u.id)}" disabled>${esc(u.nama)} (sudah saksi 1)</option>`
        : opt(u.id, namaPJ(u), sel);
    }).join('')}</optgroup>`;
  }).join('');
  return groups;
}

export const ISI_KAPAL = ['Air ballast', 'Bahan bakar', 'Muatan'];

export function ambilForm(f) {
  const o = {};
  for (const el of f.elements) {
    if (!el.name) continue;
    if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else if (el.type === 'checkbox') o[el.name] = el.checked ? 'on' : '';
    else o[el.name] = el.value.trim();
  }
  return o;
}

export const snapPegawai = (p) => p && ({
  id: p.id, nama: p.nama, nip: p.nip, gol: p.gol, pangkat: pangkatDari(p.gol), jabatan: p.jabatan, kantorId: p.kantorId,
});
export const snapKantor = (k) => k && ({ id: k.id, kota: k.kota, kantor: k.kantor, kanwil: k.kanwil });


// ================================================================== DATA / LAPORAN
export const EMPTY_ICON = I.doc;

/** Menu Laporan: tiga bagian, dan di dalamnya hasil pengukuran lalu laporannya. */
const BAGIAN = { sounding: ['Sounding', [['sounding', 'Hasil Sounding'], ['laporan', 'Laporan BA']]], draft: ['Draft Survey', [['survei', 'Hasil Survei'], ['draft', 'Laporan Draft Survey']]], master: ['Data Master', [['master', '']]] };
const bagianKini = () => Object.keys(BAGIAN).find((g) => BAGIAN[g][1].some(([k]) => k === S.dataTab));
const subTerakhir = {};

export function renderData() {
  if (S.view !== 'lap' && bacaDrafLap()?.terbuka && lanjutkanDrafLap()) S.dataTab = 'laporan'; // kembali ke BA yang sedang diisi
  if (S.view === 'lap') return renderLapForm();
  setTopbar('Laporan', '');
  const g = bagianKini();
  main().innerHTML = `<div id="ingatSlot"></div><div id="sinkronBar"></div>
    <div class="seg seg-data" id="segData" role="tablist" aria-label="Bagian data">
      ${Object.entries(BAGIAN).map(([k, [l]]) => `<button type="button" role="tab" data-g="${k}" aria-selected="${k === g}" class="${k === g ? 'active' : ''}">${l}</button>`).join('')}
    </div>
    <div id="subData"></div><div id="isiData"></div>`;
  $('#segData').onclick = (e) => {
    const b = e.target.closest('button[data-g]');
    if (!b || b.dataset.g === bagianKini()) return;
    S.dataTab = subTerakhir[b.dataset.g] || BAGIAN[b.dataset.g][1][0][0];
    gantiIsi(pilihSeg($('#segData'), b));
  };
  renderSubData();
  renderIsiData();
  renderPengingat();
  aturPil();
  if (S.laporan.length || S.sounding.length) fitur('ba').then((m) => m.segarkanSalinan()).catch((e) => console.error('salinan', e));
}
function gantiIsi(arah) {
  S.q = '';
  renderSubData();
  renderIsiData();
  animasiMasuk($('#isiData'), arah);
}
/** Baris kedua: hasil pengukuran atau laporannya. Data Master punya pilihannya sendiri (fitur-master.js). */
function renderSubData() {
  const g = bagianKini(); const sub = BAGIAN[g][1];
  subTerakhir[g] = S.dataTab;
  $('#subData').innerHTML = sub.length < 2 ? '' : `<div class="subseg" id="segSub" role="tablist" aria-label="Jenis data">${sub.map(([k, l]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === S.dataTab}" class="${k === S.dataTab ? 'active' : ''}"><span>${l}</span>${S.settings.tampilJumlah ? `<small data-tetap>${S[k].length}</small>` : ''}</button>`).join('')}</div>`;
  $('#segSub')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b || b.dataset.t === S.dataTab) return;
    const arah = Math.sign(sub.findIndex(([k]) => k === b.dataset.t) - sub.findIndex(([k]) => k === S.dataTab));
    S.dataTab = b.dataset.t;
    gantiIsi(arah);
  });
}
/** Per akun di perangkat ini; tidak ikut terhapus saat Keluar, dan tidak berlaku untuk akun berikutnya. */
export const kunciSurvei = () => `survei:${S.akun?.uid || ''}`;
/**
 * Survei satu pertanyaan: setelah lima sounding, paling sering sekali dalam 90 hari. Tiap akun mendapat giliran satu minggu yang
 * berbeda-beda, agar jawabannya tidak datang bersamaan dan menghabiskan kuota harian Masukan & Lapor Bug di server.
 */
function perluSurvei() {
  if (!sync.aktif() || !S.akun?.uid || !navigator.onLine || S.sounding.length < 5) return false;
  if (Date.now() - (+localStorage.getItem(kunciSurvei()) || 0) < 90 * 864e5) return false;
  const geser = [...S.akun.uid].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 9973, 7);
  return (Math.floor(Date.now() / 864e5) + geser) % 90 < 7;
}
/** Teks tiap daftar: [petunjuk kotak cari, tombol tambah, yang dilakukan tombolnya]. */
const DAFTAR = {
  sounding: ['Cari tangki atau kode…', 'Sounding Baru', () => go('hitung')],
  survei: ['Cari kapal atau barang…', 'Survei Baru', () => go('draft')],
  draft: ['Cari kapal atau barang…', 'Buat Laporan', () => fitur('lapdraft').then((m) => m.bukaLaporanBaru())],
  laporan: ['Cari BA atau tangki…', 'Buat Laporan BA', () => bukaLapForm()],
};
/** Isi di bawah pilihan bagian: daftar menurut S.dataTab, atau Data Master. */
function renderIsiData() {
  $('#subtitle').textContent = ''; // diisi lagi oleh tabel Sounding di laptop
  if (S.dataTab === 'master') return renderMaster();
  const [cari, tambah, buatBaru] = DAFTAR[S.dataTab];
  const adaData = S[S.dataTab].length;
  const draf = S.dataTab === 'laporan' ? bacaDrafLap() : null;
  $('#isiData').innerHTML = `
    ${draf?.lap ? `<div class="alert info draf-bar" style="margin:0 0 12px">${I.info}<span style="flex:1">Ada Laporan BA yang belum selesai diisi${draf.lap.noBaPfp ? ` (<b>${esc(draf.lap.noBaPfp)}</b>)` : ''}, terakhir diubah ${esc(new Date(draf.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}.</span>
      <button class="btn sm" id="btnDrafLanjut">Lanjutkan</button><button class="btn sm ghost" id="btnDrafBuang">Buang</button></div>` : ''}
    <div class="cari-rekap"><input class="input search" id="q" type="search" data-sorot="#list" aria-label="Cari tangki, nomor BA, kode cek…" placeholder="${cari}" value="${esc(S.q)}">
      ${adaData && S.dataTab !== 'survei' ? `<button type="button" class="btn secondary" id="btnRekap" aria-label="Rekap Bulanan">${I.table} Rekap</button>` : ''}${adaData ? `<button type="button" class="btn secondary khusus-laptop" id="btnEkspor">${I.table} Ekspor Excel</button>` : ''}</div>
    ${adaData ? htmlSaringTgl() : ''}
    <div id="list"></div>`;
  if (perluSurvei()) fitur('info').then((m) => m.tawarkanSurvei($('#isiData')));
  pasangSaringTgl();
  $('#btnDrafLanjut')?.addEventListener('click', () => { lanjutkanDrafLap(); go('data', { keepView: true, arah: 1 }); });
  $('#btnDrafBuang')?.addEventListener('click', async () => {
    if (!(await confirmBox('Buang isian Laporan BA yang belum disimpan?', { ok: 'Buang', danger: true }))) return;
    buangDrafLap(); renderData();
  });
  $('#btnRekap')?.addEventListener('click', () => bukaRekap(S.dataTab));
  $('#btnEkspor')?.addEventListener('click', () => bukaEkspor());
  $('#q').oninput = (e) => { S.q = e.target.value; renderList(); };
  renderList();
  tandaiTunda();
  pasangFab(`${I.plus} ${tambah}`, buatBaru);
}

/** Kode cek di bawah angka KGM pada kartu dan panel. Bila datanya berubah sejak dicetak, gantinya ajakan cetak ulang. */
export function htmlKode(v) {
  if (!v?.kode) return '';
  if (v.usang) return '<small class="it-kode usang">Perlu cetak ulang</small>'; // tombol cetaknya ikut berwarna oranye
  const kode = esc(kodeTampil(v.kode));
  // Setelan "Ketuk kode cek untuk menyalin": kodenya jadi tombol; bila mati, teksnya bisa dipilih manual seperti biasa
  return S.settings.salinKode
    ? `<button type="button" class="it-kode" data-a="salinKode" data-kode="${kode}" title="Kode cek. Ketuk untuk menyalin" aria-label="Salin kode cek"><span data-tetap>${kode}</span><i>${I.copy}</i></button>`
    : `<small class="it-kode" title="Kode cek" data-tetap>${kode}</small>`;
}
export async function salinKode(kode, tombol) {
  const ok = await salinTeks(kode);
  if (ok && tombol) { // ikonnya sebentar menjadi centang
    tombol.classList.add('tersalin'); $('i', tombol).innerHTML = I.centang;
    clearTimeout(tombol._salin);
    tombol._salin = setTimeout(() => { tombol.classList.remove('tersalin'); $('i', tombol).innerHTML = I.copy; }, 1800);
  }
  toast(ok ? `Kode cek ${kode} disalin` : 'Kode tidak dapat disalin di browser ini.', ok ? 'ok' : 'err');
}
/** Salin teks ke clipboard; cadangan execCommand untuk browser lama / browser di dalam aplikasi. */
export async function salinTeks(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { /* coba cara lama */ }
  const ta = document.createElement('textarea');
  ta.value = teks; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, teks.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}
/** Semua yang tampil di kartu bisa dicari; tiap kata harus ada, tanda baca boleh diabaikan ("8um99wj3ud", "3264121"). */
export function cocokCari(q, isian) {
  const teks = isian.flat().filter(Boolean).join(' ').toLowerCase();
  const polos = teks.replace(/[^a-z0-9]+/g, '');
  return q.split(/\s+/).every((kata) => {
    const p = kata.replace(/[^a-z0-9]+/g, '');
    return teks.includes(kata) || (p.length > 2 && polos.includes(p));
  });
}
/** Kata yang dicari ada di isian yang tidak tampil di kartu (mis. petugas atau lokasi): tulis isiannya, agar jelas kenapa data ini muncul. */
export function barisCocok(kolom) {
  const pola = S.q.trim() ? polaCari(S.q) : [];
  const ada = pola.length ? kolom.filter(([, v]) => v && pola.some((re) => kena(re, String(v)))) : [];
  return ada.length ? `<div class="it-cocok">${ada.map(([l, v]) => `<span><span>${l}</span>: <b data-tetap>${esc(v)}</b></span>`).join('')}</div>` : '';
}
const cariMassa = (mt) => [`${kgm(mt)} KGM`, `${fmt(mt, 3)} MT`];
/** Baris rincian kartu: ikon kecil + teks. */
const barisMeta = (ikon, isi, kelas = '') => (isi ? `<div class="it-meta ${kelas}">${ikon}<span>${isi}</span></div>` : '');
/** Lencana tanggal di kiri kartu: nama hari, tanggal, bulan (bahasa aktif). Hari lebih mudah diingat daripada tanggal. */
export function lencanaTgl(iso) {
  const d = iso && new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  if (!d || Number.isNaN(+d)) return '';
  const loc = { en: 'en-GB', zh: 'zh-CN' }[bahasa()] || 'id-ID';
  const hari = d.toLocaleDateString(loc, { weekday: 'short' }).replace('.', '');
  const bln = d.toLocaleDateString(loc, { month: 'short' }).replace('.', '');
  const libur = d.getDay() === 0 ? ' minggu' : '';
  return `<div class="it-tgl${libur}" data-tetap title="${esc(d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}"><small>${esc(hari)}</small><b>${d.getDate()}</b><small>${esc(bln)}</small></div>`;
}
/** Jam, tinggi & suhu cairan di kartu sounding: membedakan sounding awal/akhir tangki yang sama sekilas.
 *  Tanggal tidak diulang (sudah di lencana kiri); metode hitung tidak ditampilkan (ada di Laporan Hitung, tetap bisa dicari). */
export function ukurSounding(s) {
  const h = s.hasil || {};
  const p = parseLocal(s.waktu);
  const isi = [p ? `<span class="jam" title="${esc(waktuPendek(s.waktu, s.tz))}">${I.jam}${p.hh}.${p.mi}</span>` : '', isNum(h.tinggiRata) ? `<span>${I.tinggi}${fmt(h.tinggiRata, S.settings.opts.desTinggi)} mm</span>` : '', isNum(h.suhuRata) ? `<span>${I.suhu}${fmt(h.suhuRata, S.settings.opts.desSuhu)} °C</span>` : ''].filter(Boolean);
  return `<div class="it-ukur">${isi.join('')}</div>`;
}
const cariKode = (v) => (v?.kode ? [kodeTampil(v.kode), v.kode] : []);

/** Belum ada data: tombol ke contoh laporan jadi (js/fitur-contoh.js), sama di semua tab menu Laporan. */
function sisipContoh(el) {
  if (umum() || S.q.trim()) return;
  $('.empty', el).insertAdjacentHTML('beforeend', `<button type="button" class="btn sm secondary" id="btnContohKosong">${I.pdf} Lihat Contoh Laporan Jadi</button>`);
  $('#btnContohKosong', el).onclick = () => bukaContohLaporan(S.dataTab);
}
// ------------------------------------------------------------------ saringan tanggal (Sounding & Laporan BA)
export const SARING = [['semua', 'Semua'], ['hari', 'Hari ini'], ['pekan', '7 hari'], ['bulan', 'Bulan ini'], ['rentang', 'Tanggal']];
export const dalamTgl = (iso, [dari, sampai]) => { const t = String(iso || '').slice(0, 10); return (!dari || t >= dari) && (!sampai || t <= sampai); };
const htmlSaringTgl = () => `<div class="saring" id="saringTgl"><div class="saring-pil" role="group" aria-label="Saring menurut tanggal">
    ${SARING.map(([v, l]) => `<button type="button" class="chip" data-saring="${v}" aria-pressed="${S.saring.mode === v}">${v === 'rentang' ? I.kalender : ''}${l}</button>`).join('')}</div>
  <div class="saring-rentang${S.saring.mode === 'rentang' ? '' : ' hidden'}"><div class="field"><label for="tglDari">Dari</label><input class="input" type="date" id="tglDari" value="${esc(S.saring.dari)}"></div>
    <div class="field"><label for="tglSampai">Sampai</label><input class="input" type="date" id="tglSampai" value="${esc(S.saring.sampai)}"></div></div></div>`;
function pasangSaringTgl() {
  const el = $('#saringTgl');
  if (!el) return;
  el.onclick = (e) => { const b = e.target.closest('[data-saring]'); if (b) pilihSaring(b.dataset.saring); };
  $('#tglDari').onchange = (e) => { S.saring.dari = e.target.value; renderList(); };
  $('#tglSampai').onchange = (e) => { S.saring.sampai = e.target.value; renderList(); };
}
function pilihSaring(mode) {
  S.saring.mode = mode;
  $$('#saringTgl [data-saring]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.saring === mode));
  $('#saringTgl .saring-rentang')?.classList.toggle('hidden', mode !== 'rentang');
  renderList();
}
/** Daftar kosong padahal datanya ada: sebutkan penyebabnya dan beri jalan keluarnya. */
export function tulisTakKetemu(el, tersaring) {
  el.innerHTML = `<div class="empty">${EMPTY_ICON}<p>${tersaring ? 'Tidak ada data yang cocok pada tanggal ini.' : 'Tidak ada hasil pencarian.'}</p>${tersaring ? '<button type="button" class="btn sm ghost" id="btnSemuaTgl">Tampilkan semua tanggal</button>' : ''}</div>`;
  $('#btnSemuaTgl')?.addEventListener('click', () => pilihSaring('semua'));
}
export const infoSaring = (n, total, aktif) => (aktif ? `<p class="saring-jml" role="status">${n} dari ${total} data</p>` : '');

/** Laptop: daftar digambar sebagai tabel (fitur-tabel.js). Tombolnya memakai data-a yang sama, jadi ditangani el.onclick di renderList. */
export function tabel(el, list, total) {
  const giliran = el._giliran = (el._giliran || 0) + 1;
  fitur('tabel').then((m) => {
    if (!el.isConnected || giliran !== el._giliran || !laptop()) return; // sudah digambar ulang atau pindah bagian
    m.tulisTabel(el, S.dataTab, list, total);
  }).catch((e) => { console.error('tabel', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
}
/**
 * Kartu digambar 40 dulu, sisanya menyusul saat digulir mendekati akhir. Dengan ratusan data, daftar tetap langsung terbuka.
 * Jumlah yang sudah tampil diingat per daftar dan pencarian, agar menggambar ulang (mis. sinkronisasi) tidak menggeser layar.
 */
const SEKALI_GAMBAR = 40;
let kartuTampil = { kunci: '', n: SEKALI_GAMBAR };
export function kartuBertahap(el, atas, list, kartu) {
  const kunci = JSON.stringify([S.dataTab, S.q, S.saring]);
  if (kartuTampil.kunci !== kunci) kartuTampil = { kunci, n: SEKALI_GAMBAR };
  const tampil = kartuTampil;
  let n = Math.min(tampil.n, list.length);
  el.innerHTML = atas + list.slice(0, n).map(kartu).join('');
  if (n >= list.length) return;
  const ujung = document.createElement('div');
  ujung.className = 'ujung-daftar';
  el.append(ujung);
  el._pantau = new IntersectionObserver((e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    const lanjut = Math.min(n + SEKALI_GAMBAR, list.length);
    ujung.insertAdjacentHTML('beforebegin', list.slice(n, lanjut).map(kartu).join(''));
    n = lanjut; tampil.n = n;
    tandaiTunda();
    el._pantau.disconnect();
    if (n < list.length) el._pantau.observe(ujung); else ujung.remove(); // dipantau ulang: bila ujungnya masih terlihat, lanjut lagi
  }, { rootMargin: '1200px' });
  el._pantau.observe(ujung);
}

function renderList() {
  const batas = batasTgl(S.saring);
  const tersaring = batas.some(Boolean);
  const q = S.q.trim().toLowerCase();
  const el = $('#list');
  el._giliran = (el._giliran || 0) + 1;
  el._pantau?.disconnect(); // daftar lama berhenti menambah kartu (lihat kartuBertahap)
  if (['draft', 'survei'].includes(S.dataTab)) {
    const giliran = el._giliran;
    fitur('lapdraft').then((m) => { if (el.isConnected && giliran === el._giliran) m.daftar(el, S.dataTab, batas, tersaring); })
      .catch((e) => { console.error('draft', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
    return;
  }
  if (S.dataTab === 'sounding') {
    const list = S.sounding.filter((s) => dalamTgl(s.waktu, batas) && (!q || cocokCari(q, ['Tangki', tr('Tangki'), s.noTangki, s.namaKapal, s.isiTangki, s.input.metode, s.perusahaan?.nama, s.lokasi, s.pegawai?.nama, s.penggunaJasa?.nama, waktuPendek(s.waktu, s.tz), tglPanjang(s.waktu), cariMassa(s.hasil.massaMT), cariKode(s.verifikasi)])));
    if (!list.length) {
      if (S.sounding.length) return tulisTakKetemu(el, tersaring);
      el.innerHTML = `<div class="empty">${EMPTY_ICON}<p${ke('Kalkulator Sounding')}>Belum ada data sounding.<br>Hitung dan simpan dari menu <b>Sounding</b>.</p></div>`;
      sisipContoh(el);
      return;
    }
    if (laptop()) tabel(el, list, S.sounding.length);
    else kartuBertahap(el, infoSaring(list.length, S.sounding.length, tersaring), list, (s) => `
      <div class="item" data-id="${s.id}"><div class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></div>
        <div class="item-head ada-tgl">${lencanaTgl(s.waktu)}
          <div><div class="item-title">Tangki ${esc(s.noTangki)}</div>
            <div class="it-pt">${s.namaKapal ? `<span data-tetap>${esc(s.namaKapal)}</span> · <span>${esc(s.isiTangki || '')}</span>` : esc(s.perusahaan?.nama || '-')}</div></div>
          <div class="item-value">${kgm(s.hasil.massaMT)} KGM${htmlKode(s.verifikasi)}</div>
        </div>
        ${ukurSounding(s)}${barisCocok([['Lokasi', s.lokasi], ['Petugas', s.pegawai?.nama], ['Pengguna Jasa', s.penggunaJasa?.nama], ['Perusahaan', s.namaKapal && s.perusahaan?.nama], ['Metode', s.input.metode]])}
        <div class="item-actions">
          <button class="btn sm secondary" data-a="pdfS" data-id="${s.id}">${I.pdf} ${s.verifikasi?.usang ? 'Cetak Ulang' : 'Laporan Hitung'}</button>
          ${s.input.objek === 'kapal' ? '' : `<button class="icon-btn${s.contoh ? ' lc-ada' : ''}" data-a="contohS" data-id="${s.id}" title="Lembar Contoh" aria-label="Lembar Contoh">${I.flask}</button>`}
          <button class="icon-btn" data-a="editS" data-id="${s.id}" title="Edit" aria-label="Edit">${I.edit}</button>
          <button class="icon-btn danger" data-a="delS" data-id="${s.id}" title="Hapus" aria-label="Hapus">${I.trash}</button>
        </div>
      </div>`);
  } else {
    const list = S.laporan.filter((r) => dalamTgl(r.tglBaPfp, batas) && (!q || cocokCari(q, [r.noBaPfp || `Menunggu nomor BA ${tr('Menunggu nomor BA')}`, tr('Tangki'), tr(tglPanjang(r.tglBaPfp)), r.noBaPcb, r.form3d, jenisDok(r) === '3d' ? '' : JENIS_DOK[jenisDok(r)], r.produk, r.sarkut, 'Tangki', r.pairs.map((p) => (p.awal || p.akhir)?.noTangki), (r.pairs[0].awal || r.pairs[0].akhir)?.perusahaan?.nama, tglPanjang(r.tglBaPfp), waktuPendek(r.tglBaPfp).slice(0, 10), cariMassa(r.totalMT), cariKode(r.verifikasi)])));
    if (!list.length) {
      if (S.laporan.length) return tulisTakKetemu(el, tersaring);
      el.innerHTML = `<div class="empty">${EMPTY_ICON}<p>Belum ada laporan BA.<br>Buat dari minimal satu pasangan sounding awal & akhir.</p></div>`;
      sisipContoh(el);
      return;
    }
    if (laptop()) tabel(el, list, S.laporan.length);
    else kartuBertahap(el, infoSaring(list.length, S.laporan.length, tersaring), list, (r) => {
      const s0 = r.pairs[0].awal || r.pairs[0].akhir;
      const semua = [...new Set(r.pairs.map((p) => (p.awal || p.akhir)?.noTangki).filter(Boolean))];
      const tangki = semua.slice(0, 3).join(', ') + (semua.length > 3 ? ` +${semua.length - 3}` : '');
      return `<div class="item" data-id="${r.id}"><div class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></div>
        <div class="item-title item-nomor">${r.noBaPfp ? esc(r.noBaPfp).replace(/-/g, '\u2011').replace('/', '/<wbr>') : '<span class="badge badge-tunggu">Menunggu nomor BA</span>'}</div>
        <div class="item-head ada-tgl">${lencanaTgl(r.tglBaPfp)}
          <div><div class="it-pt">${esc(s0?.perusahaan?.nama || '-')}</div></div>
          <div class="item-value">${kgm(r.totalMT)} KGM${htmlKode(r.verifikasi)}</div>
        </div>
        <div class="it-rinci">${barisMeta(I.tank, `Tangki ${esc(tangki)}`)}${barisMeta(I.kotak, esc(r.produk || ''), 'kuat')}${barisMeta(I.kapal, esc(r.sarkut || ''), 'kapal')}</div>${barisCocok([['Nomor BA-PCB', r.noBaPcb], [jenisDok(r) === '3d' ? 'Form 3D' : JENIS_DOK[jenisDok(r)], r.form3d], ['Tangki', semua.slice(3).join(', ')]])}
        <div class="item-actions">
          <button class="btn sm secondary" data-a="pdfL" data-id="${r.id}">${I.pdf} ${r.verifikasi?.usang ? 'Cetak Ulang' : 'Cetak PDF BA'}</button>
          <button class="icon-btn" data-a="editL" data-id="${r.id}" title="Edit" aria-label="Edit">${I.edit}</button>
          <button class="icon-btn danger" data-a="delL" data-id="${r.id}" title="Hapus" aria-label="Hapus">${I.trash}</button>
        </div></div>`;
    });
  }
  tandaiTunda();
  el.onclick = async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const id = b.dataset.id;
    const act = b.dataset.a;
    if (act === 'salinKode') {
      salinKode(b.dataset.kode, b);
      return;
    }
    if (act === 'pdfS') cetakSounding(id);
    if (act === 'contohS') bukaLembarContoh(id);
    if (act === 'editS') {
      if (rencanaSounding(byId(S.sounding, id)).baru && !(await sinkronSounding(id))) return; // data di Data Master berubah: tawarkan dulu
      const s = byId(S.sounding, id);
      S.calc = { ...newCalc(), ...structuredClone(s.raw || {}) }; // salinan: t dan s berupa larik, tanpa ini ketikan langsung mengubah data tersimpan
      S.editId = id;
      saveDraft();
      go('hitung');
    }
    if (act === 'delS') {
      const s = byId(S.sounding, id);
      const dipakai = S.laporan.some((r) => r.pairs.some((p) => p.awalId === id || p.akhirId === id));
      const akibat = [s.verifikasi?.kode && ['bahaya', 'QR pada Laporan Hitung yang sudah dicetak menjadi <b>DIBATALKAN</b>'],
        dipakai && ['aman', 'Laporan BA yang memakai data ini tidak berubah karena menyimpan salinannya']].filter(Boolean);
      if (await confirmBox('Hapus sounding ini?', { ok: 'Hapus', danger: true, title: 'Hapus Sounding', ikon: I.trash, akibat, objek: [`Tangki ${s.noTangki}`, `${waktuPendek(s.waktu, s.tz)} · ${kgm(s.hasil.massaMT)} KGM`] })) {
        batalkanDokumen(s, 'Data sounding dihapus oleh petugas');
        await db.del('sounding', id); await loadAll(); renderData(); toast('Data dihapus');
      }
    }
    if (act === 'pdfL') cetakLaporan(id);
    if (act === 'editL') bukaLapForm(byId(S.laporan, id));
    if (act === 'delL') {
      const r = byId(S.laporan, id);
      const pusat = r.penomoran?.mode === 'pusat' && (r.noBaPfp || r.noBaPcb);
      const akibat = [r.verifikasi?.kode && ['bahaya', 'QR pada BA yang sudah dicetak menjadi <b>DIBATALKAN</b>'],
        pusat && ['bahaya', 'Nomor BA dicatat <b>BATAL</b> di register pusat dan tidak dipakai lagi'],
        ['aman', 'Data sounding yang dipakai laporan ini tidak ikut terhapus']].filter(Boolean);
      if (await confirmBox('Hapus Laporan BA ini?', { ok: 'Hapus', danger: true, title: 'Hapus Laporan BA', ikon: I.trash, akibat, objek: [r.noBaPfp || 'Belum bernomor', `${waktuPendek(r.tglBaPfp).slice(0, 10)} · ${kgm(r.totalMT)} KGM`] }) && await mintaPin('menghapus laporan BA')) {
        batalkanDokumen(r, 'Laporan BA dihapus oleh petugas');
        if (pusat) for (const j of ['pfp', 'pcb']) if (r.penomoran[j]?.n) antre({ jenis: 'nomor', seri: r.penomoran[j].seri, n: r.penomoran[j].n, alasan: 'Laporan BA dihapus oleh petugas' });
        await db.del('laporan', id); await loadAll(); renderData(); toast('Laporan dihapus');
      }
    }
  };
}

// ------------------------------------------------------------------ penomoran BA
/**
 * Mode nomor pusat: bila Firebase aktif dan format nomor kantor profil lengkap, nomor BA-PFP & BA-PCB
 * diambil dari register pusat (Firestore nomorBa/) saat laporan disimpan, tidak bisa diketik/diubah.
 * Offline: laporan tersimpan tanpa nomor dan nomornya terbit otomatis setelah online (seperti QR).
 */
export const modePusat = () => sync.aktif() && !!kantorProfil()?.formatBaSounding && !!kantorProfil()?.formatBaSampling;
export const nomorTertunda = (r) => r?.penomoran?.mode === 'pusat' && (!r.noBaPfp || !r.noBaPcb);
export const tahunDari = (tgl) => Number(String(tgl || '').slice(0, 4)) || new Date().getFullYear();

function nomorDari(format, n, year) {
  const f = format || '';
  return (f.includes('X') ? f.replace('X', String(n)) : f) + year;
}
export function nomorBerikut(type) {
  const k = kantorProfil();
  const year = new Date().getFullYear();
  const format = type === 'pfp' ? k?.formatBaSounding : k?.formatBaSampling;
  if (!format) return '';
  const n = (S.settings.counters?.[`${type}-${k.id}-${year}`] || 0) + 1;
  return nomorDari(format, n, year);
}
export async function catatNomor(type, nomor) {
  const k = kantorProfil();
  const format = type === 'pfp' ? k?.formatBaSounding : k?.formatBaSampling;
  if (!format || !format.includes('X')) return;
  const [pre, post] = format.split('X');
  const esc2 = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp('^' + esc2(pre) + '(\\d+)' + esc2(post) + '(\\d{4})$').exec(nomor);
  if (!m) return;
  const key = `${type}-${k.id}-${m[2]}`;
  const counters = { ...(S.settings.counters || {}) };
  counters[key] = Math.max(counters[key] || 0, Number(m[1]));
  await saveSettings({ counters });
}

// ------------------------------------------------------------------ form laporan
/** Hapus semua draf isian (dipanggil saat data perangkat dihapus/keluar akun). */
export function hapusSemuaDraf() {
  Object.keys(localStorage).filter((k) => k === 'lapDraft' || /^draf(Master|Contoh):/.test(k)).forEach((k) => localStorage.removeItem(k));
}
// Draf BA: isian yang belum disimpan disimpan di perangkat agar tidak hilang saat pindah halaman/menutup aplikasi.
export const LAP_KEY = 'lapDraft';
export function bacaDrafLap() { try { return JSON.parse(localStorage.getItem(LAP_KEY)); } catch { return null; } }
export function tulisDrafLap(terbuka) {
  if (!S.lap) return;
  try { localStorage.setItem(LAP_KEY, JSON.stringify({ lap: S.lap, t: Date.now(), terbuka })); } catch { /* penuh */ }
}
export const buangDrafLap = () => localStorage.removeItem(LAP_KEY);
export function lanjutkanDrafLap() {
  const d = bacaDrafLap();
  if (!d?.lap) return false;
  S.lap = d.lap;
  S.view = 'lap';
  return true;
}

export const cariSounding = (id) => byId(S.sounding, id) || S.lap?._arsip?.[id] || null;
// zona & hasil tampil di bawah kolom agar tidak terpotong
/** Petugas & saksi pertama laporan = petugas & pengguna jasa pada sounding tangki pertama. */
export const samaNama = (a, b) => !!a && !!b && String(a).trim().toLowerCase().replace(/\s+/g, ' ') === String(b).trim().toLowerCase().replace(/\s+/g, ' ');

/** Petugas/saksi yang sudah jadi orang pertama (dari sounding tangki 1) tidak bisa dipilih lagi sebagai orang kedua. */
/** Isian dari laporan sebelumnya (terbaru dulu), untuk ditawarkan lagi. Ikut tersinkron karena diambil dari laporan. */
// ------------------------------------------------------------------ data petugas & saksi terbaru dari Data Master
// Petugas 1 & saksi 1 laporan diambil dari sounding, yang menyimpan salinan data saat sounding disimpan.
// Bila golongan, jabatan, dsb. diubah di Data Master sesudahnya, laporan tetap memakai salinan lama sampai diperbarui di sini.
const BEDA_PEG = [['nama', 'nama'], ['nip', 'NIP'], ['gol', 'golongan'], ['jabatan', 'jabatan']];
const BEDA_PJ = [['nama', 'nama'], ['jabatan', 'jabatan']];
const BEDA_PR = [['nama', 'nama'], ['npwp', 'NPWP'], ['nitku', 'NITKU'], ['alamat', 'alamat']];
const segarPegawai = (lama) => { const p = lama?.id && byId(S.pegawai, lama.id); return p ? snapPegawai(p) : lama; };
const segarPJ = (lama) => { const u = lama?.id && byId(S.penggunaJasa, lama.id); return u ? { id: u.id, nama: u.nama, jabatan: u.jabatan } : lama; };
const segarPerusahaan = (lama) => {
  const p = lama?.id && byId(S.perusahaan, lama.id);
  return p ? { id: p.id, nama: p.nama, npwp: p.npwp, nitku: p.nitku || '', alamat: p.alamat } : lama;
};
/** Salinan sounding dengan petugas, pengguna jasa, dan perusahaan dari Data Master (bila datanya masih ada). */
export const soundingSegar = (s) => s && { ...s, pegawai: segarPegawai(s.pegawai), penggunaJasa: segarPJ(s.penggunaJasa), perusahaan: segarPerusahaan(s.perusahaan) };
/** Kolom yang berbeda antara salinan lama dan data master: ["golongan", ...]. */
const bedaKolom = (lama, baru, kolom) => (lama && baru ? kolom.filter(([k]) => String(lama[k] ?? '').trim() !== String(baru[k] ?? '').trim()).map(([, l]) => l) : []);
/** Daftar perbedaan untuk laporan yang sedang diubah: [{ nama, kolom: [...] }]. */
/** Sounding yang diubah setelah laporan disimpan: salinan di laporan (_arsip) berbeda dengan data sounding sekarang. */
export function soundingBerubah(L) {
  const out = [];
  for (const p of L.pairs || []) {
    for (const id of [p.awalId, p.akhirId]) {
      const lama = L._arsip?.[id]; const kini = id && byId(S.sounding, id);
      if (lama && kini && (kini.updatedAt || 0) > (lama.updatedAt || 0) && !out.includes(kini)) out.push(kini);
    }
  }
  return out;
}
export function bedaDataMaster(L) {
  const out = []; const sudah = new Set();
  const catat = (nama, kolom, kunci) => { if (kolom.length && !sudah.has(kunci)) { sudah.add(kunci); out.push({ nama, kolom }); } };
  for (const p of L.pairs || []) {
    for (const id of [p.awalId, p.akhirId]) {
      const s = id && id !== '0' ? cariSounding(id) : null;
      if (!s) continue;
      catat(s.pegawai?.nama, bedaKolom(s.pegawai, segarPegawai(s.pegawai), BEDA_PEG), `g${s.pegawai?.id}`);
      catat(s.penggunaJasa?.nama, bedaKolom(s.penggunaJasa, segarPJ(s.penggunaJasa), BEDA_PJ), `j${s.penggunaJasa?.id}`);
      catat(s.perusahaan?.nama, bedaKolom(s.perusahaan, segarPerusahaan(s.perusahaan), BEDA_PR), `p${s.perusahaan?.id}`);
    }
  }
  // petugas 2 & saksi 2 selalu diambil ulang dari Data Master saat disimpan; tetap diberitahukan agar tidak mengejutkan
  if (L.id && L.petugas2?.id === L.petugas2Id) catat(L.petugas2.nama, bedaKolom(L.petugas2, segarPegawai(L.petugas2), BEDA_PEG), `g${L.petugas2.id}`);
  if (L.id && L.saksi2?.id === L.saksi2Id) catat(L.saksi2.nama, bedaKolom(L.saksi2, segarPJ(L.saksi2), BEDA_PJ), `j${L.saksi2.id}`);
  return out;
}
/** Petugas 2 / saksi 2 laporan yang masih dipilih tetapi sudah dihapus dari Data Master (tetap memakai salinan di laporan). */
// ------------------------------------------------------------------ menyamakan salinan data di Sounding & Laporan BA dengan Data Master
// Sounding dan laporan BA menyimpan salinan data saat disimpan. Sinkronkan mengambil ulang data terkait yang terbaru:
// petugas, pengguna jasa, perusahaan, kantor, data & tabel tangki (hasil dihitung ulang dengan pembulatan sounding itu),
// dan untuk BA juga data sounding yang dipakainya. Semua yang akan berubah ditampilkan dulu untuk dikonfirmasi.
const BEDA_KANTOR = [['kantor', 'kantor'], ['kota', 'kota'], ['kanwil', 'kanwil']];
const BEDA_TANGKI = [['suhuKalibrasi', 'suhu kalibrasi'], ['tinggiMeja', 'tinggi meja'], ['muai', 'koefisien muai']];
const BEDA_VOLUME = [['v1', 'volume tabel'], ['v2', 'volume tabel berikutnya'], ['vFraksi', 'volume fraksi']];
const teksBanding = (v) => String(v ?? '').trim();
const angkaSama = (a, b) => { const x = parseNum(a); const y = parseNum(b); return isNum(x) && isNum(y) ? Math.abs(x - y) < 1e-9 : teksBanding(a) === teksBanding(b); };
/** Kolom yang berbeda beserta nilainya: [{ l, lama, baru }]. */
const bedaNilai = (lama, baru, kolom, sama = (a, b) => teksBanding(a) === teksBanding(b)) => (lama && baru
  ? kolom.filter(([k]) => !sama(lama[k], baru[k])).map(([k, l]) => ({ l, lama: teksBanding(lama[k]) || '-', baru: teksBanding(baru[k]) || '-' })) : []);
const kunciVolume = (metode) => (metode === 'fraksi' ? ['v1', 'vFraksi'] : ['v1', 'v2']);
const tampilVolume = (v) => (isNum(parseNum(v)) ? fmt(parseNum(v), 3, true) : '-');
/** Semua perbedaan antara dua versi data sounding, dikelompokkan per data: [{ kunci, jenis, nama, isi }]. */
function bedaSounding(a, b, label = '') {
  const out = [];
  const tambah = (kunci, jenis, nama, isi) => { if (isi.length) out.push({ kunci, jenis, nama, isi }); };
  tambah(`g${a.pegawai?.id}`, 'Petugas', a.pegawai?.nama, bedaNilai(a.pegawai, b.pegawai, BEDA_PEG));
  tambah(`j${a.penggunaJasa?.id}`, 'Pengguna jasa', a.penggunaJasa?.nama, bedaNilai(a.penggunaJasa, b.penggunaJasa, BEDA_PJ));
  tambah(`p${a.perusahaan?.id}`, 'Perusahaan', a.perusahaan?.nama, bedaNilai(a.perusahaan, b.perusahaan, BEDA_PR));
  tambah(`k${a.kantor?.id}`, 'Kantor', a.kantor?.kantor, bedaNilai(a.kantor, b.kantor, BEDA_KANTOR));
  const ra = a.raw || {}; const rb = b.raw || {};
  tambah(`t${a.id}`, 'Tangki', a.noTangki, [
    ...(a.noTangki !== b.noTangki ? [{ l: 'nomor tangki', lama: a.noTangki, baru: b.noTangki }] : []),
    ...bedaNilai(ra, rb, BEDA_TANGKI, angkaSama),
    ...BEDA_VOLUME.filter(([k]) => kunciVolume(rb.metode).includes(k) && !angkaSama(ra[k], rb[k])).map(([k, l]) => ({ l, lama: tampilVolume(ra[k]), baru: tampilVolume(rb[k]) })),
  ]);
  const ha = a.hasil || {}; const hb = b.hasil || {}; const o = b.opts || S.settings.opts;
  const isi = [];
  if (a.waktu !== b.waktu) isi.push({ l: 'waktu sounding', lama: waktuPendek(a.waktu, a.tz), baru: waktuPendek(b.waktu, b.tz) });
  if (teksBanding(a.lokasi) !== teksBanding(b.lokasi)) isi.push({ l: 'lokasi', lama: a.lokasi || '-', baru: b.lokasi || '-' });
  if (!angkaSama(ha.tinggiRata, hb.tinggiRata)) isi.push({ l: 'tinggi cairan', lama: `${fmt(ha.tinggiRata, o.desTinggi)} mm`, baru: `${fmt(hb.tinggiRata, o.desTinggi)} mm` });
  if (!angkaSama(ha.suhuRata, hb.suhuRata)) isi.push({ l: 'suhu cairan', lama: `${fmt(ha.suhuRata, o.desSuhu)} °C`, baru: `${fmt(hb.suhuRata, o.desSuhu)} °C` });
  if (!angkaSama(a.input?.density, b.input?.density)) isi.push({ l: 'density', lama: fmt(a.input?.density, 4), baru: fmt(b.input?.density, 4) });
  if (!angkaSama(ha.massaMT, hb.massaMT)) isi.push({ l: 'hasil', lama: `${fmt(ha.massaMT, 3)} MT`, baru: `${fmt(hb.massaMT, 3)} MT` });
  if (teksBanding(a.catatan) !== teksBanding(b.catatan)) isi.push({ l: 'catatan', lama: a.catatan || '-', baru: b.catatan || '-' });
  tambah(`s${a.id}`, 'Sounding', `${b.noTangki} · ${waktuPendek(b.waktu, b.tz)}`, isi);
  return label ? out.map((x) => (x.jenis === 'Sounding' ? { ...x, label } : x)) : out;
}
/** Isi sounding yang dibandingkan (tanpa Lembar Contoh, status QR, waktu simpan, dsb.). */
const ABAI_SINKRON = new Set(['contoh', 'verifikasi', 'verifikasiLama', 'updatedAt', 'createdAt', 'emailPetugas']);
const isiSounding = (s) => JSON.stringify(Object.entries(s || {}).filter(([k]) => !ABAI_SINKRON.has(k) && !k.startsWith('_')), (k, v) => (k === 'baris' ? undefined : v)); // _ubah dsb.: catatan internal penyimpanan; raw.baris: catatan asal angka tabel

/**
 * Rencana sinkron sounding: { baru (null bila sudah sesuai), beda, catatan }.
 * otomatis: hanya nama dan identitas; dokumen yang sudah dicetak, data tangki, dan hasil hitungnya tidak pernah diubah diam-diam.
 */
export function rencanaSounding(s, otomatis = false) {
  if (otomatis && s.verifikasi?.kode) return { baru: null, beda: [], catatan: [] };
  const catatan = [];
  const baru = { ...s, pegawai: segarPegawai(s.pegawai), penggunaJasa: segarPJ(s.penggunaJasa), perusahaan: segarPerusahaan(s.perusahaan) };
  if (s.pegawai?.id && !byId(S.pegawai, s.pegawai.id)) catatan.push(`Petugas ${s.pegawai.nama} sudah dihapus dari Data Master; datanya di sounding dipertahankan.`);
  if (s.penggunaJasa?.id && !byId(S.penggunaJasa, s.penggunaJasa.id)) catatan.push(`Pengguna jasa ${s.penggunaJasa.nama} sudah dihapus dari Data Master; datanya di sounding dipertahankan.`);
  const k = s.kantor && baru.pegawai?.kantorId && byId(S.kantor, baru.pegawai.kantorId);
  if (k && (!otomatis || k.id === s.kantor.id)) baru.kantor = snapKantor(k);
  // data tangki & tabel kalibrasinya; hasil dihitung ulang dengan pembulatan yang dipakai sounding ini
  const t = !otomatis && s.raw?.tangkiId && byId(S.tangki, s.raw.tangkiId);
  if (t) {
    const o = s.opts || S.settings.opts;
    const raw = { ...s.raw };
    if (t.nomor) raw.noTangki = t.nomor;
    for (const [kk] of BEDA_TANGKI) if (teksBanding(t[kk]) && !angkaSama(raw[kk], t[kk])) raw[kk] = t[kk];
    const r0 = hitung(calcInput(raw, o), o);
    let bisa = true;
    if (r0.tabel && (t.tabel || t.fraksi)) {
      const m = bacaTabel(t.tabel); const f = bacaTabel(t.fraksi); const baris = Math.round(r0.tabel.cmMm / 10);
      const mau = { v1: m.get(baris), v2: m.get(baris + 1), vFraksi: r0.tabel.sisaMm > 0 ? f.get(r0.tabel.sisaMm) : null };
      const pindah = s.hasil?.tabel && (s.hasil.tabel.cmMm !== r0.tabel.cmMm || s.hasil.tabel.sisaMm !== r0.tabel.sisaMm);
      for (const key of kunciVolume(raw.metode)) {
        if (mau[key] === null) continue; // fraksi 0 mm: tidak dibaca
        if (key === 'v2' && r0.tabel.sisaMm === 0) { // V2 tidak dipakai: yang kosong dibiarkan, yang dari baris lama dikosongkan
          if (!teksBanding(raw.v2)) continue;
          if (mau.v2 === undefined) {
            if (s.hasil?.tabel && s.hasil.tabel.cmMm !== r0.tabel.cmMm) { raw.v2 = ''; if (raw.baris) raw.baris = gantiBaris(raw.baris, 'v2'); }
            continue;
          }
        }
        if (mau[key] === undefined) { if (pindah) bisa = false; continue; }
        if (angkaSama(raw[key], mau[key])) continue;
        raw[key] = angkaIsian(mau[key]);
        if (raw.baris) raw.baris = gantiBaris(raw.baris, key, barisKolom(r0.tabel)[key]);
      }
    } else if (r0.tabel && s.hasil?.tabel && s.hasil.tabel.cmMm !== r0.tabel.cmMm) bisa = false;
    if (!bisa) {
      catatan.push(`Data Tangki ${t.nomor} berubah, tetapi tabel kalibrasinya belum memuat baris untuk tinggi barunya. Perbarui lewat Edit.`);
    } else if (isiSounding({ raw }) !== isiSounding({ raw: s.raw })) {
      const r = hitung(calcInput(raw, o), o);
      if (!r.ok) catatan.push(`Data Tangki ${t.nomor} berubah, tetapi tidak bisa dihitung: ${(r.err[0] || '').replace(/\.$/, '')}. Perbarui lewat Edit.`);
      else {
        const { err, warn, ok, ...hasil } = r; void err; void warn; void ok;
        Object.assign(baru, { raw, input: calcInput(raw, o), hasil, noTangki: String(raw.noTangki || s.noTangki).trim().toUpperCase() });
      }
    }
  }
  const beda = bedaSounding(s, baru);
  return { baru: beda.length ? baru : null, beda, catatan };
}

/** Rencana sinkron laporan BA: { rec (null bila sudah sesuai), beda, catatan, sounding: [sounding yang ikut diperbarui] }. */
export function rencanaBa(r, otomatis = false) {
  const beda = []; const catatan = []; const sounding = new Map(); const sudah = new Set();
  const tambah = (list) => { for (const b of list) { const k = `${b.kunci}|${b.isi.map((x) => x.l + x.baru).join()}`; if (!sudah.has(k)) { sudah.add(k); beda.push(b); } } };
  const pairs = r.pairs.map((p) => {
    const q = { ...p };
    for (const [k, idk, label] of [['awal', 'awalId', 'awal'], ['akhir', 'akhirId', 'akhir']]) {
      const salin = p[k];
      if (!salin) continue;
      const kini = byId(S.sounding, p[idk]);
      if (!kini) { catatan.push(`Sounding ${label} Tangki ${salin.noTangki} sudah dihapus; laporan tetap memakai salinannya.`); continue; }
      const rs = sounding.has(kini.id) ? { baru: sounding.get(kini.id), catatan: [] } : rencanaSounding(kini, otomatis);
      if (rs.baru) sounding.set(kini.id, rs.baru);
      for (const c of rs.catatan) if (!catatan.includes(c)) catatan.push(c);
      const target = rs.baru || kini;
      if (isiSounding(target) === isiSounding(salin)) continue;
      const d = bedaSounding(salin, target, label);
      tambah(d.length ? d : [{ kunci: `s${salin.id}`, jenis: 'Sounding', nama: `${salin.noTangki} · ${waktuPendek(salin.waktu, salin.tz)}`, label, isi: [{ l: 'data lainnya', lama: '-', baru: '✓' }] }]);
      q[k] = JSON.parse(JSON.stringify(target));
    }
    q.hasilMT = hasilPasangan(q.awal?.hasil.massaMT, q.akhir?.hasil.massaMT);
    return q;
  });
  const p2 = r.petugas2?.id && byId(S.pegawai, r.petugas2.id);
  const petugas2 = p2 ? snapPegawai(p2) : r.petugas2 || null;
  tambah(r.petugas2 ? [{ kunci: `g2${r.petugas2.id}`, jenis: 'Petugas 2', nama: r.petugas2.nama, isi: bedaNilai(r.petugas2, petugas2, BEDA_PEG) }].filter((b) => b.isi.length) : []);
  const s2 = r.saksi2?.id && byId(S.penggunaJasa, r.saksi2.id);
  const saksi2 = s2 ? { id: s2.id, nama: s2.nama, jabatan: s2.jabatan, perusahaan: byId(S.perusahaan, s2.perusahaanId)?.nama || '' } : r.saksi2 || null;
  tambah(r.saksi2 ? [{ kunci: `j2${r.saksi2.id}`, jenis: 'Saksi 2', nama: r.saksi2.nama, isi: bedaNilai(r.saksi2, saksi2, [...BEDA_PJ, ['perusahaan', 'perusahaan']]) }].filter((b) => b.isi.length) : []);
  const totalMT = totalHasil(pairs.map((p) => p.hasilMT));
  if (!angkaSama(totalMT, r.totalMT)) beda.push({ kunci: 'total', jenis: 'Laporan BA', nama: r.noBaPfp || '', isi: [{ l: 'jumlah barang', lama: `${fmt(r.totalMT, 3)} MT`, baru: `${fmt(totalMT, 3)} MT` }] });
  if (!beda.length) return { rec: null, beda, catatan, sounding: [] };
  const ref = pairs[0].awal || pairs[0].akhir;
  return { rec: { ...r, pairs, totalMT, petugas2, saksi2, kantor: ref?.kantor || r.kantor }, beda, catatan, sounding: [...sounding.values()] };
}

/** Lembar konfirmasi; selesai dengan { idSakelar: true/false } bila disetujui, atau null bila dibatalkan. */
/** Simpan hasil sinkron: sounding yang berubah dulu, lalu laporan BA (salinannya ikut bertanda waktu sama). */
/** Nomor Form 3D yang lengkap paling sedikit sekian karakter (tanpa spasi). */
/** Dasar dokumen BA-PCB: Form 3D (pemeriksaan sebelum PEB), PEB, atau PIB. Nomornya tetap di kolom form3d. */
export const JENIS_DOK = { '3d': 'Form 3D', peb: 'PEB', pib: 'PIB' };
export const jenisDok = (r) => (JENIS_DOK[r?.jenisDok] ? r.jenisDok : '3d');
/** Tiap jenis dokumen punya isian sendiri selama form terbuka: pindah lalu kembali tidak menghapus yang sudah diketik. */
/** Nomor BA di form tidak bisa diketik: laporan bernomor pusat, atau laporan baru saat mode pusat aktif. */
/** Data penomoran pusat sebuah laporan: format & tahun per jenis; n & seri terisi setelah nomor terbit. */
// ------------------------------------------------------------------ status QR & antrean server
/**
 * Bila isi dokumen (yang sudah punya QR terbit) berubah, tandai QR lama "diubah" di server.
 * Rekaman tetap menyimpan kode lama agar saat dicetak ulang kode baru dicatat sebagai penggantinya.
 */
export async function tandaiBilaBerubah(rec, dSidik, alasan, dSidikLengkap = null) {
  const v = rec.verifikasi;
  if (!v?.kode || v.usang) return;
  if (v.hx && dSidikLengkap ? (await sidik(dSidikLengkap)) === v.hx : (await sidik(dSidik)) === v.h) return;
  rec.verifikasi = { ...v, usang: true };
  antre({ jenis: 'verif', kode: v.kode, status: 'diubah', alasan });
}
/** Data dihapus: semua QR yang pernah terbit untuk data ini dibatalkan. */
export function batalkanDokumen(rec, alasan) {
  for (const kode of [rec?.verifikasi?.kode, ...(rec?.verifikasiLama || [])].filter(Boolean)) {
    antre({ jenis: 'verif', kode, status: 'dibatalkan', alasan });
  }
}

// Perubahan status di server dikerjakan lewat antrean (tersimpan di perangkat) agar tetap jalan saat offline.
const KUNCI_ANTRE = 'antreanServer';
function bacaAntre() { try { return JSON.parse(localStorage.getItem(KUNCI_ANTRE)) || []; } catch { return []; } }
function tulisAntre(a) { try { localStorage.setItem(KUNCI_ANTRE, JSON.stringify(a)); } catch { /* penuh */ } }
function antre(op) {
  if (!sync.aktif() || !S.akun?.uid) return;
  tulisAntre([...bacaAntre(), { ...op, id: uid(), uid: S.akun.uid }]);
  prosesServer();
}

let prosesBerjalan = null;
/** Kirim antrean status & ambil nomor BA yang tertunda. Aman dipanggil berkali-kali. */
export function prosesServer() {
  if (!sync.aktif() || !sync.siap() || !S.akun?.uid || !navigator.onLine || S.tanpaServer) return Promise.resolve();
  prosesBerjalan ||= jalankanServer().finally(() => { prosesBerjalan = null; });
  return prosesBerjalan;
}
async function jalankanServer() {
  const tolak = (e) => {
    if (e?.code === 'permission-denied') {
      if (!S.aturanLama) toast('Server menolak: aturan database (firestore.rules) perlu diperbarui di Firebase Console. Nomor BA & status QR menunggu sampai aturan dipasang.', 'err');
      S.aturanLama = true;
    } else console.warn('server', e);
  };
  // baca ulang antrean setiap putaran: operasi yang ditambahkan selama proses ikut dikerjakan
  for (let op; (op = bacaAntre().find((x) => x.uid === S.akun.uid));) {
    try {
      if (op.jenis === 'verif') await sync.ubahStatusVerifikasi(op);
      else if (op.jenis === 'nomor') await sync.batalkanNomor(op);
      tulisAntre(bacaAntre().filter((x) => x.id !== op.id));
    } catch (e) { tolak(e); return; }
  }
  const terbit = [];
  for (const r0 of S.laporan.filter(nomorTertunda)) {
    try {
      const p = JSON.parse(JSON.stringify(r0.penomoran));
      const nomor = { pfp: r0.noBaPfp, pcb: r0.noBaPcb };
      for (const j of ['pfp', 'pcb']) {
        if (nomor[j] || !p[j]?.format) continue;
        const { format, tahun } = p[j];
        const awal = (S.settings.counters?.[`${j}-${p.kantorId}-${tahun}`] || 0) + 1;
        const { n, seri } = await sync.ambilNomor({ format, tahun, kunci: `${r0.id}_${j}`, awal, nomorDari: (x) => nomorDari(format, x, tahun) });
        p[j] = { ...p[j], n, seri };
        nomor[j] = nomorDari(format, n, tahun);
      }
      const kini = await db.get('laporan', r0.id);
      if (!kini) { // dihapus selagi nomor diambil: nomor langsung dibatalkan
        for (const j of ['pfp', 'pcb']) if (p[j]?.n) await sync.batalkanNomor({ seri: p[j].seri, n: p[j].n, alasan: 'Laporan BA dihapus sebelum nomor tercatat' }).catch(() => {});
        continue;
      }
      await db.put('laporan', { ...kini, noBaPfp: nomor.pfp, noBaPcb: nomor.pcb, penomoran: p });
      terbit.push(nomor.pfp);
    } catch (e) { tolak(e); break; }
  }
  if (terbit.length) {
    S.aturanLama = false;
    await loadAll();
    if (S.tab === 'data' && !S.view) renderData(); else renderPengingat();
    toast(`Nomor BA terbit: ${terbit.join(', ')}`, 'ok', terbit.length === 1 ? { label: 'Buat PDF', fn: () => cetakLaporan(S.laporan.find((r) => r.noBaPfp === terbit[0])?.id) } : undefined);
  }
}
window.addEventListener('online', () => setTimeout(prosesServer, 1500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') prosesServer(); });

// ------------------------------------------------------------------ pengingat data belum sinkron (1, 3, 7 hari)
const HARI_MS = 864e5;
const KUNCI_INGAT = 'ingatTunda'; // { id: tingkat terakhir yang sudah diingatkan }
const tingkatTunda = (t) => { const h = (Date.now() - t) / HARI_MS; return h >= 7 ? 7 : h >= 3 ? 3 : h >= 1 ? 1 : 0; };

/** Sounding/draft survey/laporan yang belum sampai ke server, dan laporan yang belum mendapat nomor BA: [{ id, t, label, nomor }]. */
export function dataTertunda() {
  if (!sync.aktif()) return [];
  const m = new Map();
  const cari = (store, id) => byId(S[store], id) || (store === 'draft' && byId(S.survei, id));
  for (const { store, id, t } of sync.belumTerkirim()) if (cari(store, id) && !(store === 'draft' && draftLokal())) m.set(id, { id, t, store });
  for (const r of S.laporan.filter(nomorTertunda)) m.set(r.id, { id: r.id, store: 'laporan', nomor: true, t: Math.min(m.get(r.id)?.t || Infinity, r.createdAt || r.updatedAt || Date.now()) });
  return [...m.values()].sort((a, b) => a.t - b.t).map((x) => {
    const r = cari(x.store, x.id);
    return { ...x, label: x.store === 'laporan' ? `${r.noBaPfp || `Laporan BA ${r.produk}`} · ${tglPanjang(r.tglBaPfp)}` : x.store === 'draft' ? `Draft survey ${r.namaKapal || '-'} · ${waktuPendek(r.akhir?.waktu || r.awal?.waktu, r.tz)}` : `Sounding tangki ${r.noTangki} · ${waktuPendek(r.waktu, r.tz)}` };
  });
}
function teksTunda(list) {
  const nomor = list.filter((x) => x.nomor).length;
  const kirim = list.length - nomor;
  return [nomor ? `${nomor} laporan BA belum mendapat nomor` : '', kirim ? `${kirim} data belum terkirim ke server` : ''].filter(Boolean).join(' dan ');
}

/** Simpan ringkasannya untuk service worker (notifikasi saat aplikasi tertutup) & angka di ikon aplikasi. */
const titipkanTunda = debounce(async (list) => {
  await db.kvSet('tunda', list.map(({ id, t, nomor }) => ({ id, t, nomor: !!nomor })));
  if (navigator.setAppBadge) (list.length ? navigator.setAppBadge(list.length) : navigator.clearAppBadge()).catch(() => {});
  if (list.length && !navigator.onLine && !S.notifMati && 'Notification' in window && Notification.permission === 'granted') {
    navigator.serviceWorker?.ready.then((reg) => reg.sync?.register('tunda-online')).catch(() => {});
  }
}, 800);

/** Kotak pengingat di kalkulator & Laporan; tampil selama ada data yang tertunda 1 hari atau lebih. */
/** Kartu di tab Laporan yang datanya belum sampai ke server: diwarnai dan diberi tanda. */
export function tandaiTunda(semua = dataTertunda()) {
  const ids = new Set(semua.filter((x) => !x.nomor || sync.belumTerkirim().some((b) => b.id === x.id)).map((x) => x.id));
  const nomor = new Set(semua.filter((x) => x.nomor).map((x) => x.id));
  for (const el of $$('#list :is(.item, .dt-baris)[data-id]')) {
    const id = el.dataset.id;
    const tunda = ids.has(id) || nomor.has(id);
    el.classList.toggle('tunda', tunda);
    const t = $('.tunda-tanda', el);
    t.hidden = !tunda;
    if (tunda) $('span', t).textContent = ids.has(id) ? 'Belum sinkron ke server' : 'Belum sinkron: menunggu nomor BA dari server';
  }
}

export function renderPengingat() {
  const semua = dataTertunda();
  if (sync.aktif()) titipkanTunda(semua);
  tandaiTunda(semua);
  renderSinkronBar(semua);
  const el = $('#ingatSlot');
  if (!el) return;
  const list = semua.filter((x) => tingkatTunda(x.t));
  if (!list.length) { el.innerHTML = ''; return; }
  const tk = tingkatTunda(list[0].t);
  const hari = Math.floor((Date.now() - list[0].t) / HARI_MS);
  el.innerHTML = `<div class="ingat t${tk}" role="status"><b>Belum sinkron selama ${hari} hari</b>
    <p>${teksTunda(list)}. ${S.aturanLama ? 'Aturan database di Firebase perlu diperbarui oleh admin.' : navigator.onLine ? 'Biarkan aplikasi terbuka sampai semua terkirim.' : 'Sambungkan internet agar data terkirim dan nomor BA terbit.'}</p>
    <div class="ingat-btn"><button class="btn sm" data-sinkron>Sinkronkan</button><button class="btn sm ghost" data-rinci>Lihat rincian</button></div></div>`;
  $('[data-sinkron]', el).onclick = sinkronkanSekarang;
  $('[data-rinci]', el).onclick = () => bukaRincianTunda();
}
/** Tab Laporan: satu tombol untuk menyinkronkan semua sounding & laporan BA yang belum sampai ke server.
 *  Tidak tampil bila kotak pengingat (tertunda >= 1 hari) sudah ada, karena kotak itu punya tombol yang sama. */
function renderSinkronBar(semua) {
  const el = $('#sinkronBar');
  if (!el) return;
  if (!semua.length || semua.some((x) => tingkatTunda(x.t))) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="sinkron-bar" role="status">${I.awan}<span>${semua.length} data belum sinkron ke server</span>
    <button class="btn sm" data-sinkron>Sinkronkan semua</button></div>`;
  $('[data-sinkron]', el).onclick = sinkronkanSekarang;
}
let sedangSinkron = false;
export async function sinkronkanSekarang() {
  if (sedangSinkron) return;
  sedangSinkron = true;
  for (const b of $$('[data-sinkron]')) { b.disabled = true; b.textContent = 'Menyinkronkan…'; }
  try { await sinkronkanInti(); } finally { sedangSinkron = false; renderPengingat(); }
}
async function sinkronkanInti() {
  if (!navigator.onLine) { toast('Perangkat masih offline. Sambungkan internet dulu.', 'err'); return; }
  if (!sync.siap()) { location.reload(); return; } // aplikasi dibuka saat offline: muat ulang agar tersambung ke server
  toast('Menyinkronkan…');
  if (!(await cobaSambungLagi())) { toast(S.sebabTanpaServer, 'err'); return; }
  await prosesServer();
  await new Promise((res) => setTimeout(res, 2500));
  renderPengingat();
  const sisa = dataTertunda();
  toast(sisa.length ? `Masih tertunda: ${teksTunda(sisa)}` : 'Semua data sudah sinkron', sisa.length ? 'err' : 'ok');
}
/** Saat aplikasi dibuka: ingatkan sekali untuk setiap tingkat (1, 3, 7 hari) per data. */
function munculkanPengingat() {
  if (!S.pegawai.length || S.view || $('#sheet-root').children.length) return;
  let sudah = {};
  try { sudah = JSON.parse(localStorage.getItem(KUNCI_INGAT)) || {}; } catch { /* abaikan */ }
  const list = dataTertunda().filter((x) => tingkatTunda(x.t));
  const baru = list.some((x) => tingkatTunda(x.t) > (sudah[x.id] || 0));
  localStorage.setItem(KUNCI_INGAT, JSON.stringify(Object.fromEntries(list.map((x) => [x.id, tingkatTunda(x.t)]))));
  if (baru) bukaRincianTunda(`Belum Sinkron ${Math.floor((Date.now() - list[0].t) / HARI_MS)} Hari`);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.tab) setTimeout(munculkanPengingat, 8000); });

const KUNCI_PINDAH = 'pindahDiingatkan'; // tanggal terakhir ajakan pindah alamat ditampilkan
/** Alamat aplikasi berganti (alamat.json): ajak pindah sekali sehari, tanpa menutupi lembar atau isian yang sedang dibuka. */
export async function ajakPindah(aturan) {
  aturan ||= await cekPindah();
  const hari = nowLocalIso().slice(0, 10);
  if (!aturan || S.view || document.activeElement?.matches('input, textarea, select') || $('#sheet-root').children.length || localStorage.getItem(KUNCI_PINDAH) === hari) return;
  localStorage.setItem(KUNCI_PINDAH, hari);
  bukaAjakanPindah(aturan, !!S.akun || S.pegawai.length > 0);
}
setTimeout(ajakPindah, 5000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(ajakPindah, 5000); });

/** Notifikasi sistem. Pemeriksaan berkala saat aplikasi tertutup hanya didukung Chrome Android pada aplikasi terpasang. */
/** Dimatikan dari Setelan: izin browser tetap ada, tetapi aplikasi & service worker tidak mengirim notifikasi. */
export const KV_NOTIF_MATI = 'notifMati';
export async function aktifkanNotif() {
  if (!('Notification' in window)) { toast('Perangkat ini tidak mendukung notifikasi', 'err'); return; }
  if ((await Notification.requestPermission()) !== 'granted') { toast('Izin notifikasi ditolak. Ubah di pengaturan browser bila diperlukan.', 'err'); return; }
  await db.kvDel(KV_NOTIF_MATI);
  S.notifMati = false;
  await daftarkanCekBerkala();
  toast('Notifikasi pengingat aktif', 'ok');
}
export async function daftarkanCekBerkala() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    await reg?.periodicSync?.register('cek-tunda', { minInterval: 12 * 36e5 });
  } catch { /* tidak didukung / belum terpasang: pengingat tetap muncul saat aplikasi dibuka */ }
}
export async function hentikanCekBerkala() {
  try { await (await navigator.serviceWorker?.ready)?.periodicSync?.unregister('cek-tunda'); } catch { /* tidak didukung */ }
}
export function htmlNotif() {
  if (!('Notification' in window)) return '';
  const st = Notification.permission;
  const ket = 'Diingatkan bila ada data yang belum sinkron selama 1, 3, dan 7 hari.';
  if (st === 'granted') return saklar('swNotif', 'lonceng', 'Notifikasi pengingat', ket, !S.notifMati);
  if (st === 'denied') return '<div class="saklar"><i>' + I.lonceng + '</i><span class="sk-isi"><b>Notifikasi pengingat</b><small>Notifikasi diblokir di browser. Pengingat tetap tampil saat aplikasi dibuka.</small></span></div>';
  return `<button type="button" class="baris-tombol" id="btnNotif"><i>${I.lonceng}</i><span>Aktifkan notifikasi pengingat<small>${ket}</small></span>${I.chevron}</button>`;
}

// ------------------------------------------------------------------ PDF
/**
 * Terbitkan kode verifikasi untuk QR Laporan Hitung (butuh login & internet).
 * Kode disimpan di rekaman sounding sehingga cetak ulang memakai kode yang sama selama datanya tidak berubah.
 * dSidikLengkap (BA sejak v2.10): isi PDF selengkapnya, karena PDF-nya bisa dicetak ulang dari halaman verifikasi.
 * Mengembalikan null bila tidak bisa (QR lalu memakai tautan berisi data, tanpa verifikasi server).
 */
/** Kode cek Laporan Hitung yang masih berlaku untuk sounding (dari data terbaru di perangkat), '' bila belum dicetak. */
const kodeHitung = (s) => {
  const v = (s && byId(S.sounding, s.id))?.verifikasi;
  return v?.kode && !v.usang ? v.kode : '';
};
export async function siapkanVerifikasi(s, store, d, dSidik, dSidikLengkap = null) {
  if (!sync.aktif() || !S.akun || umum()) return null; // akun Umum tidak boleh menerbitkan kode (firestore.rules)
  try {
    const h = await sidik(dSidik);
    const hx = dSidikLengkap ? await sidik(dSidikLengkap) : null;
    const v0 = s.verifikasi;
    const sama = v0?.hx && hx ? v0.hx === hx : v0?.h === h; // QR BA sebelum v2.10 hanya punya h
    let kode = sama && !v0.usang ? v0.kode : null;
    if (!kode) {
      toast('Mendaftarkan kode verifikasi dokumen…');
      kode = kodeAcak();
      if (!(await sync.terbitkanVerifikasi(kode, samarkanJson(d)))) {
        toast(['draft', 'survei'].includes(store) ? 'Kode cek belum bisa didaftarkan (periksa internet). PDF dibuat tanpa QR; cetak ulang saat online.'
          : 'Kode verifikasi belum bisa didaftarkan (periksa internet). QR berisi data tanpa verifikasi; cetak ulang saat online.', 'err');
        return null;
      }
      const rec = byId(S[store], s.id);
      const lama = s.verifikasi?.kode;
      if (lama && lama !== kode) antre({ jenis: 'verif', kode: lama, status: 'diubah', pengganti: kode, alasan: 'Data diubah dan dicetak ulang' });
      if (rec) {
        const verifikasiLama = lama && lama !== kode ? [...(rec.verifikasiLama || []), lama] : rec.verifikasiLama;
        const baru = { ...rec, verifikasi: { kode, h, ...(hx ? { hx } : {}) }, ...(verifikasiLama ? { verifikasiLama } : {}) };
        await db.put(store === 'survei' ? 'draft' : store, baru); // satu koleksi, lihat muatDraft()
        await loadAll();
        gambarUlangDaftar(); // kode lama yang dicoret langsung berganti kode baru di kartu, tanpa memuat ulang aplikasi
      }
    }
    const url = tautanVerifikasi(kode);
    return { kode, url, kodeTampil: kodeTampil(kode), situs: new URL('lihat.html', dasarTautan()).href.replace(/^https?:\/\//, '') };
  } catch (e) { console.warn('verifikasi', e); return null; }
}

/** Data sounding untuk QR: email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas. */
export const dataSounding = (s) => ({ ...s, emailPetugas: s.emailPetugas || S.akun?.email || '' });

const sedangCetak = new Set();
/** Ketukan kedua saat laporan yang sama masih disiapkan diabaikan: tanpa ini terbit dua kode cek, dan yang pertama tidak tercatat. */
export async function cetakSekali(kunci, kerja) {
  if (sedangCetak.has(kunci)) return;
  sedangCetak.add(kunci);
  try { await kerja(); } catch (e) { console.error(e); toast('Gagal membuat PDF: ' + e.message, 'err'); } finally { sedangCetak.delete(kunci); }
}

export const cetakSounding = (id) => cetakSekali(id, async () => {
  const s = byId(S.sounding, id);
  if (!s) return;
  // email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas
  const data = dataSounding(s);
  const verifikasi = await siapkanVerifikasi(data, 'sounding', jsonLaporan(data, { bulat: true }), jsonLaporan(data));
  const { pdfLaporanHitung, namaFile } = await import('./reports.js'); // pembuat PDF dimuat saat pertama mencetak
  const doc = await pdfLaporanHitung(data, { verifikasi });
  tampilkanPdf(doc.output(), namaFile('Laporan Hitung', `Tangki ${s.noTangki}`, verifikasi?.kodeTampil), `Laporan Hitung Tangki ${s.noTangki}`);
});
export const cetakLaporan = (id) => cetakSekali(id, async () => {
  let r = byId(S.laporan, id);
  if (!r) return;
  if (nomorTertunda(r)) { await prosesServer(); r = byId(S.laporan, id) || r; }
  const tunda = nomorTertunda(r);
  // nomor belum terbit: PDF tanpa nomor & tanpa QR (cetak ulang setelah online)
  const verifikasi = tunda ? null : await siapkanVerifikasi(r, 'laporan', jsonBa(r, { lengkap: true, jenisDiBa: S.settings.jenisBarangDiBa, kodeHitung }), jsonBa(r), jsonBa(r, { lengkap: true }));
  const TITIK = '....................................';
  const cetak = tunda ? { ...r, noBaPfp: r.noBaPfp || TITIK, noBaPcb: r.noBaPcb || TITIK } : r;
  if (tunda) toast(S.aturanLama ? 'Nomor BA belum terbit: aturan database di Firebase perlu diperbarui. PDF dibuat tanpa nomor dan QR.'
    : 'Nomor BA belum terbit (perangkat offline). PDF dibuat tanpa nomor dan QR; cetak ulang setelah online.', 'err');
  const { pdfLaporanBa, namaBa } = await import('./reports.js');
  const doc = await pdfLaporanBa(cetak, { jenisBarangDiBa: S.settings.jenisBarangDiBa, verifikasi });
  tampilkanPdf(doc.output(), namaBa(r.noBaPfp, verifikasi?.kodeTampil), `BA ${r.noBaPfp || '(menunggu nomor)'}`);
});

export function tampilkanPdf(bytes, filename, title) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const file = new File([blob], filename, { type: 'application/pdf' });
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  sheet({
    title: 'PDF siap',
    body: `<div class="list-row"><div><b>${esc(title)}</b><div class="tiny muted">${esc(filename)} · ${fmt(bytes.length / 1024, 0)} KB</div></div>${I.pdf}</div>
      <div class="grid" style="margin-top:12px">
        <a class="btn" href="${url}" target="_blank" rel="noopener">${I.eye} Buka</a>
        ${canShare ? `<button class="btn secondary" id="btnShare">${I.share} Bagikan</button>` : ''}
        <a class="btn ghost" href="${url}" download="${esc(filename)}">${I.download} Unduh</a>
      </div>`,
    onMount: (el, close) => {
      $('#btnShare', el)?.addEventListener('click', async () => {
        try { await navigator.share({ files: [file], title }); close(); } catch (e) { if (e.name !== 'AbortError') toast('Gagal membagikan', 'err'); }
      });
      const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); setTimeout(() => URL.revokeObjectURL(url), 60000); } });
      obs.observe($('#sheet-root'), { childList: true });
    },
  });
}

// ================================================================== MASTER
export const JABATAN_SARAN = ['Pemeriksa Bea dan Cukai Ahli Pertama', 'Pemeriksa Bea dan Cukai Ahli Muda', 'Pemeriksa Bea dan Cukai Ahli Madya',
  'Pemeriksa Bea dan Cukai Terampil', 'Pemeriksa Bea dan Cukai Mahir', 'Pemeriksa Bea dan Cukai Penyelia', 'Pelaksana Pemeriksa'];

/** Rekaman petugas ini milik pemilik akun dan sudah terkunci? */
export const milikAkun = (r) => !!r && r.id === S.identitas?.id;

/** Contoh awal (angka perkiraan umum, tetap bisa diubah): apparent density sawit pada suhu acuannya. */
/** Data master yang disimpan di setelan tersinkron, bukan di tabel database sendiri. */
/** Rentang density pembanding pada suhu cairan: density turun ±0,00068 MT/KL per °C (minyak nabati). */
function rentangDensity(j, suhu, koef = 0.00068) {
  const [a, b, t] = [j?.densMin, j?.densMax, j?.suhuRef].map(parseNum);
  if (![a, b, t].every(isNum) || !isNum(suhu)) return null;
  const geser = koef * (suhu - t);
  return { min: a - geser, max: b - geser };
}
/** Profil petugas sendiri selalu paling atas. */
/** Warna lingkaran inisial: tetap untuk nama yang sama. */
/** Tombol Tabel Kalibrasi di kartu tangki, dengan jumlah baris tersimpan. */
/** Baris tabel yang pernah dipakai sounding tersimpan untuk tangki ini (yang terbaru menang). */
/** Kartu Data Master: kepala (lingkaran inisial/ikon, nama, keterangan), baris info berikon, tombol Ubah & Hapus. */
/** Satu tombol tambah per layar: yang lama selalu dibuang dulu agar tidak menumpuk saat digambar ulang.
 *  Di HP berupa baris penuh yang menempel di atas menu bawah; di laptop di kanan atas (laptop.css). */
export function pasangFab(html, fn) {
  $$('.fab').forEach((e) => e.remove());
  const fab = document.createElement('div');
  fab.className = 'fab';
  fab.innerHTML = `<button type="button" class="btn">${html}</button>`;
  fab.firstChild.onclick = fn;
  document.body.appendChild(fab);
  yFab = scrollY;
}
// menggulir ke bawah: barisnya hilang supaya kartu terbaca penuh; menggulir ke atas atau sampai ujung daftar: muncul lagi.
// Satu pemantau untuk semua tombol: bila dipasang per tombol, pemantau tombol yang sudah dibuang menumpuk setiap pindah menu.
let yFab = 0;
addEventListener('scroll', () => {
  const fab = $('.fab');
  const d = scrollY - yFab;
  if (!fab || Math.abs(d) < 8) return;
  fab.classList.toggle('turun', d > 0 && scrollY > 40 && scrollY + innerHeight < document.documentElement.scrollHeight - 40);
  yFab = scrollY;
}, { passive: true });

/** Tautan ke halaman verifikasi (lihat.html), yang bisa dipakai tanpa akun. */
// kamus dimuat dulu, baru layar dipudarkan: transisinya tidak tertahan menunggu berkas
export const gantiBahasa = async (v, sekalian) => { await siapkanBahasa(v); await transisi(async () => { await setBahasa(v); sekalian?.(); aturPil(); }); await db.kvSet('bahasa', v); };
// kamus dimuat sejak jari menyentuh pilihan bahasa (sebelum klik), jadi transisinya langsung jalan tanpa jeda
export const pramuatBahasa = (el) => el?.addEventListener('pointerdown', (e) => {
  const v = e.target.closest('[data-v]')?.dataset.v ?? (e.target.tagName === 'SELECT' ? 'en' : null);
  if (v && v !== 'id') siapkanBahasa(v).catch(() => {});
}, { passive: true });

/** Ganti semua: isian lokal ikut diganti. Gabung: hanya mengisi yang belum ada di perangkat ini. */
export async function pulihkanTambahan(json, ganti) {
  const lokal = json?.lokal && typeof json.lokal === 'object' ? json.lokal : {};
  const boleh = (k) => [CALC_KEY, LAP_KEY, KUNCI_PERIKSA, 'installTutup'].includes(k) || /^latihanTerbaik(-[a-z]+)?$/.test(k) || /^draf(Master:\w+|Contoh):[\w-]+$/.test(k);
  for (const [k, v] of Object.entries(lokal)) {
    if (!boleh(k) || typeof v !== 'string') continue;
    if (/^latihanTerbaik/.test(k)) { if (+v > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, v); continue; } // nilai terbaik: ambil yang tertinggi
    if (ganti || localStorage.getItem(k) === null) try { localStorage.setItem(k, v); } catch { /* penuh */ }
  }
  if (lokal[CALC_KEY] && ganti) S.calc = loadDraft() || S.calc;
  if (ganti && BAHASA.some(([b]) => b === json.bahasa) && json.bahasa !== bahasa()) await gantiBahasa(json.bahasa);
}

// ================================================================== SETELAN
/** Dua huruf awal nama untuk lingkaran profil ("Budi Santoso" → "BS"). */
export const inisial = (nama = '') => nama.split(/\s+/).filter((x) => /^\p{L}/u.test(x)).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';

/**
 * Perkecil foto untuk lampiran: JPEG, sisi terpanjang paling banyak 1600 px (diturunkan lagi bila masih besar).
 * Mengembalikan { nama, data: base64 tanpa awalan, url: pratinjau }.
 */
/** Catatan kecil di Kalkulator & Panduan: kemungkinan keliru dan jalan melaporkannya. */
export const htmlCatatanKeliru = (awal) => `<p class="catatan-keliru">${I.info}<span><span>${awal}</span> <span>Menemukan rumus, pembulatan, atau penjelasan yang salah?</span>
  <button type="button" class="link-btn" id="btnLaporKeliru">Laporkan</button></span></p>`;

/** Menu Panduan: cara memakai, istilah (pop-up bertingkat), dan latihan soal. */
/**
 * Panduan dari tombol "?" di halaman lain. bagian = id di halaman Panduan (tanpa "pd-") yang langsung dibuka.
 * Dari form BA: isian disimpan dan Kembali membuka form lagi.
 */
// ================================================================== INSTAL
const UA = navigator.userAgent;
const isAndroid = /android/i.test(UA);
export const isIOS = !isAndroid && (/iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
document.documentElement.classList.toggle('ios', isIOS);
document.documentElement.classList.toggle('android', isAndroid);
// Browser di dalam aplikasi lain (WhatsApp, Instagram, Facebook, dll.) tidak bisa memasang PWA
export const isInApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|MicroMessenger|TikTok|musical_ly|; wv\)|GSA\//i.test(UA);
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ikonBagikan = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const ikonTambah = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const ikonTitik = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/></svg>';
const lk = (ic) => `<span class="lk-ic">${ic}</span>`;

/**
 * Browser Android yang belum tentu bisa memasang atau mengabari hasilnya: namanya, atau '' bila tidak perlu dialihkan.
 * Chrome, Edge, dan Samsung Internet punya dialog pemasangan dan getInstalledRelatedApps sendiri, jadi dilewati.
 */
export const browserLain = (() => {
  if (!isAndroid || isInApp) return '';
  const merek = (navigator.userAgentData?.brands || []).map((b) => b.brand).join('|');
  if (/SamsungBrowser|EdgA?\//i.test(UA)) return '';
  if (navigator.brave || /Brave/i.test(merek)) return 'Brave';
  for (const [pola, nama] of [[/OPR\/|OPT\//i, 'Opera'], [/Firefox|FxiOS/i, 'Firefox'], [/DuckDuckGo/i, 'DuckDuckGo'], [/Vivaldi/i, 'Vivaldi'], [/UCBrowser/i, 'UC Browser'], [/MiuiBrowser/i, 'Mi Browser']]) if (pola.test(UA)) return nama;
  if (merek && !/Google Chrome/i.test(merek) && !/HeadlessChrome/i.test(merek)) return 'browser ini';
  return '';
})();
/** Edge di Android punya dialog sendiri, tetapi umumnya hanya membuat pintasan yang tidak ditemukan getInstalledRelatedApps. */
export const diEdge = isAndroid && /EdgA?\//i.test(UA);
/** iPhone/iPad di luar Safari: tombol Bagikan ada di tempat lain. */
const iosBukanSafari = isIOS && (!!navigator.brave || /CriOS|EdgiOS|FxiOS|OPiOS|OPT\/|OPR\/|DuckDuckGo|Ddg\/|Brave/i.test(UA));
/** Tautan yang membuka halaman ini di Chrome Android. Bila Chrome tidak ada, browser yang sekarang tetap di halaman ini. */
export function tautanChrome() {
  const u = new URL(location.pathname, location.origin);
  return `intent://${u.host}${u.pathname}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
}

/** Bisa ditawarkan pemasangan di perangkat ini? */
export const bisaPasang = () => !isStandalone() && !S.memasang && !!(S.installEvt || isIOS || isAndroid || isInApp);

/** Langkah pemasangan sesuai perangkat (dipakai di lembar petunjuk & Setelan). */
export function htmlLangkahPasang() {
  let langkah;
  if (isInApp) {
    const br = isIOS ? 'Safari' : 'Chrome';
    langkah = [
      `Halaman ini terbuka di dalam aplikasi lain (mis. WhatsApp), yang tidak bisa memasang aplikasi.`,
      `Ketuk menu ${lk(ikonTitik)} atau <b>…</b> di pojok layar, lalu pilih <b>Buka di ${br}</b> / <b>Buka di browser</b>.`,
      `Di ${br}, ikuti petunjuk pemasangan yang muncul.`,
    ];
  } else if (isIOS) {
    langkah = [
      `Ketuk tombol <b>Bagikan</b> ${lk(ikonBagikan)} ${iosBukanSafari ? 'di browser ini, biasanya di kolom alamat atau di dalam menunya.' : 'di bilah Safari (bawah layar di iPhone, atas di iPad).'}`,
      `Gulir ke bawah, lalu pilih <b>Tambah ke Layar Utama</b> ${lk(ikonTambah)}.${iosBukanSafari ? ' <span>Pilihan itu tidak ada? Buka SMARTS di Safari.</span>' : ''}`,
      `Ketuk <b>Tambah</b> di kanan atas.`,
    ];
  } else if (isAndroid) {
    langkah = [
      browserLain ? `Buka menu browser ini, biasanya ${lk(ikonTitik)} atau <b>☰</b>.` : `Ketuk menu ${lk(ikonTitik)} ${/SamsungBrowser|EdgA?\//i.test(UA) ? 'browser ini' : 'di kanan atas Chrome'}.`,
      `Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.`,
      `Ketuk <b>Instal</b>.`,
    ];
  } else {
    langkah = [
      `Klik ikon instal ${lk(I.download)} di ujung kanan kolom alamat Chrome/Edge, lalu <b>Instal</b>.`,
      `Atau buka alamat ini di HP dan pasang dari sana.`,
    ];
  }
  return `<ol class="lk-pasang">${langkah.map((t, i) => `<li><span class="lk-no">${i + 1}</span><div>${t}</div></li>`).join('')}</ol>`;
}

/** Baris ringkas ajakan memasang. denganTutup = tampilkan tombol × (kalkulator). */
function htmlChipPasang(denganTutup) {
  return `<div class="inst-chip-wrap"><button class="inst-chip" data-inst="buka">
      <img class="inst-chip-logo" src="icons/logo.svg" alt="">
      <span class="inst-chip-tx"><b>Pasang di layar utama</b><small>${browserLain ? 'Paling lancar lewat Chrome' : 'Bisa dipakai tanpa internet'}</small></span>
      <span class="inst-chip-cta">${adaDialogPasang() ? 'Pasang' : 'Caranya'}</span>
    </button>${denganTutup ? `<button class="inst-chip-x" data-inst="tutup" aria-label="Sembunyikan">${I.x}</button>` : ''}</div>`;
}

/** lengkap=true untuk kartu di Setelan (langkah langsung terlihat). */
export function htmlInstall(lengkap = false) {
  if (isStandalone()) return '';
  if (lengkap) {
    if (S.memasang) return '<div class="alert ok" style="margin:0">Buka SMARTS dari ikonnya di layar utama setelah pemasangan selesai.</div>';
    if (adaDialogPasang()) return htmlChipPasang(false);
    return `${htmlLangkahPasang()}${isInApp ? '<button class="btn sm ghost" data-inst="salin" style="margin-top:12px">Salin alamat</button>' : ''}`;
  }
  return bisaPasang() ? htmlChipPasang(true) : '';
}


/** Browser ini punya dialog pemasangan sendiri (Chrome, Edge, Samsung Internet); iPhone dan browser di dalam aplikasi lain tidak. */
export const adaDialogPasang = () => !!S.installEvt || (!isInApp && 'onbeforeinstallprompt' in window);
/** Dialog pemasangan bisa baru siap beberapa detik setelah halaman dibuka: tunggu sebentar. Di bawah 5 detik agar ketukan pengguna masih berlaku. */
function tungguDialogPasang(ms = 3000) {
  if (S.installEvt || !adaDialogPasang()) return Promise.resolve();
  return new Promise((res) => {
    const selesai = () => { clearTimeout(t); window.removeEventListener('instalsiap', selesai); res(); };
    const t = setTimeout(selesai, ms);
    window.addEventListener('instalsiap', selesai);
  });
}
/** Chrome tidak menawarkan dialog bila aplikasinya sudah terpasang (perlu related_applications di manifest). */
async function sudahTerpasang() {
  try { return (await navigator.getInstalledRelatedApps?.() || []).length > 0; } catch { return false; }
}
/**
 * Kabar pemasangan, masing-masing sekali. Di Android, 'appinstalled' datang begitu pengguna setuju, padahal ikonnya baru
 * muncul belasan detik kemudian; jadi "terpasang" baru dikatakan setelah aplikasinya benar-benar ditemukan di perangkat.
 */
async function pantauPemasangan(selesai = false) {
  const mulai = !S.memasang;
  S.memasang = true;
  S.installEvt = null;
  if (mulai) renderInstallBanner();
  if (!isAndroid) { if (selesai) toast('Aplikasi terpasang di layar utama', 'ok'); return; }
  if (!mulai) return;
  const lembar = await fitur('periksa').then((m) => m.bukaKemajuanPasang()).catch(() => null);
  const kabari = (hasil) => {
    if (lembar?.terbuka()) lembar[hasil]();
    else if (hasil === 'selesai') toast('Aplikasi terpasang di layar utama', 'ok');
  };
  if (!lembar) toast('Aplikasi sedang dipasang. Tunggu sampai ikon SMARTS muncul di layar utama.');
  // browser yang tidak pernah mengabari: jangan dibiarkan menunggu tanpa ujung; pemeriksaannya tetap berjalan
  const sabar = navigator.getInstalledRelatedApps && !browserLain && !diEdge ? 30 : 10;
  for (let n = 1; n <= 45; n++) {
    await new Promise((r) => setTimeout(r, 2000));
    if (await sudahTerpasang()) { kabari('selesai'); return; }
    if (n === sabar) kabari('periksaSendiri');
  }
}
/** Buka dialog pemasangan bawaan browser. false = dialognya tidak bisa dibuka. */
export async function mintaPasang() {
  const evt = S.installEvt;
  if (!evt) return false;
  // satu izin hanya untuk satu dialog; dikosongkan dulu karena setelah dibatalkan Chrome bisa langsung mengirim izin baru
  S.installEvt = null;
  try {
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    if (outcome === 'accepted') pantauPemasangan();
    return true;
  } catch { return false; }
}

export function pasangHandlerInstall(root, sesudah) {
  root.querySelectorAll('[data-inst]').forEach((b) => {
    b.onclick = async () => {
      const a = b.dataset.inst;
      if (a === 'buka') {
        if (b.getAttribute('aria-busy') === 'true') return;
        if (browserLain && !('sini' in b.dataset)) { (await fitur('periksa')).bukaBukanChrome(sesudah); return; }
        b.setAttribute('aria-busy', 'true');
        const info = setTimeout(() => toast('Menyiapkan pemasangan…'), 400);
        const terpasang = !S.installEvt && await Promise.race([sudahTerpasang(), new Promise((r) => setTimeout(r, 1000, false))]);
        if (!terpasang) await tungguDialogPasang();
        clearTimeout(info);
        const terbuka = !terpasang && await mintaPasang();
        b.removeAttribute('aria-busy');
        if (!terbuka) { if (b.isConnected) bukaPetunjukPasang(terpasang); return; }
      } else if (a === 'tutup') {
        localStorage.setItem('installTutup', String(Date.now()));
        toast('Aplikasi bisa dipasang kapan saja lewat Setelan › Aplikasi.', '', { label: 'Buka', fn: () => { S.setelanTab = 'aplikasi'; go('setelan'); } });
      } else if (a === 'salin') {
        const url = location.href.split('?')[0];
        try { await navigator.clipboard.writeText(url); toast('Alamat disalin, tempel di Chrome/Safari', 'ok'); } catch { toast(url); }
        return;
      }
      sesudah();
    };
  });
}

/** Slot ajakan memasang di bagian bawah halaman login, verifikasi & perkenalan. */
export function slotInstall() {
  if (!$('#installSlot')) main().insertAdjacentHTML('beforeend', '<div id="installSlot" class="inst-bawah" data-bawah="1"></div>');
  renderInstallBanner();
}

export function renderInstallBanner() {
  const slot = $('#installSlot');
  if (!slot) return;
  if (slot.dataset.bawah) {
    slot.innerHTML = bisaPasang() ? htmlChipPasang(false) : '';
  } else {
    const tutup = +localStorage.getItem('installTutup') || 0;
    const sembunyi = Date.now() - tutup < 3 * 864e5;
    slot.innerHTML = sembunyi ? '' : htmlInstall(false);
  }
  pasangHandlerInstall(slot, renderInstallBanner);
}

// ================================================================== AKUN (Firebase)
export function sembunyikanNavigasi() {
  $('#tabbar').classList.add('hidden');
  $$('.fab, .resultbar').forEach((e) => e.remove());
  main().classList.remove('with-result', 'ringkas', 'polos');
}

export function renderMemuat(teks) {
  S.giliranGo++; // layar penuh baru: batalkan layar dari modul yang masih dimuat
  sembunyikanNavigasi();
  setTopbar(teks, '', '', { tema: false });
  main().innerHTML = `<div class="loading"><div class="spinner"></div><p>${esc(teks)}</p></div>`;
}

export const isianPassword = (id, label, ac, ph = '') => `<div class="field"><label for="${id}">${label}</label><div class="pw-wrap">
    <input class="input" id="${id}" type="password" autocomplete="${ac}" placeholder="${ph}">
    <button type="button" class="pw-eye" data-eye="${id}" aria-label="Tampilkan password">${I.eye}</button></div></div>`;
export const pasangMata = (el) => $$('[data-eye]', el).forEach((b) => { b.onclick = () => { const i = $('#' + b.dataset.eye, el); i.type = i.type === 'password' ? 'text' : 'password'; }; });
/** Daftar syarat password baru yang tercentang selagi mengetik di isian `id`. */
export const htmlSyarat = (id) => `<ul class="syarat" data-syarat="${id}" aria-label="Syarat password"></ul>`;
export const pasangSyarat = (el) => $$('[data-syarat]', el).forEach((ul) => {
  const i = $('#' + ul.dataset.syarat, el);
  const u = ul.dataset.ulang && $('#' + ul.dataset.ulang, el);
  const isi = () => {
    const s = syaratSandi(i.value);
    if (u) s.push({ t: 'Kedua isian sama', ok: !!i.value && i.value === u.value });
    ul.innerHTML = s.map((x) => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '○'} <span>${x.t}</span></li>`).join('');
  };
  for (const x of [i, u]) x?.addEventListener('input', isi);
  isi();
});
/** Password baru dan ulangannya dalam satu kotak, syaratnya di bawah keduanya. */
export const htmlPwBaru = (id, idUlang) => `<fieldset class="pw-baru"><legend>Password baru</legend>
    ${isianPassword(id, 'Ketik password baru', 'new-password')}
    ${isianPassword(idUlang, 'Ulangi password baru', 'new-password')}
    <ul class="syarat" data-syarat="${id}" data-ulang="${idUlang}" aria-label="Syarat password"></ul></fieldset>`;
export const pesanLembar = (wadah) => (t, jenis = 'err') => {
  wadah.innerHTML = t ? `<div class="alert ${jenis}" style="margin:0 0 12px">${/err|warn/.test(jenis) ? I.warn : I.info}<span>${t}</span></div>` : '';
  if (t) wadah.scrollIntoView({ block: 'nearest' });
};

// ------------------------------------------------------------------ PIN
// Bukan type="password": agar pengelola password browser tidak menawarkan menyimpan PIN sebagai password akun.
export const isianPin = (id, label) => `<div class="field"><label for="${id}">${label}</label>
    <input class="input pin-in" id="${id}" type="text" inputmode="numeric" maxlength="${PANJANG_PIN}" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${'•'.repeat(PANJANG_PIN)}"></div>`;
export const hanyaAngka = (el) => $$('.pin-in', el).forEach((i) => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); }));

/** Lembar yang menghasilkan true/false: isi(el, selesai) memanggil selesai() bila berhasil; ditutup = false. */
export function lembarTanya(opsi, isi) {
  return new Promise((res) => {
    let ok = false;
    sheet({
      ...opsi,
      onMount: (el, close) => {
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); res(ok); } });
        obs.observe($('#sheet-root'), { childList: true });
        isi(el, () => { if (el.isConnected) { ok = true; close(); } });
      },
    });
  });
}

/** Minta PIN sebelum membuat/mengubah/menghapus laporan BA. Bila PIN belum ada, pengguna diminta membuatnya dulu. */
export function mintaPin(aksi) {
  if (!S.pinBa) return formPin('buat', aksi);
  return lembarTanya({
    title: 'Masukkan PIN',
    body: `<div id="pnMsg" role="alert"></div>
      ${S.bio ? `<button type="button" class="btn block" id="pnBio" style="margin-bottom:12px">${I.sidik} Pakai ${biometrik.namaCara()}</button>` : ''}
      <form id="fPin" class="grid" novalidate>${isianPin('pnCek', `PIN untuk ${esc(aksi)}`)}</form>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="pnLupa" style="margin-top:10px">Lupa PIN?</button>' : ''}`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fPin">Lanjut</button>',
  }, (el, selesai) => {
    const f = $('#fPin', el);
    const i = $('#pnCek', el);
    const pesan = pesanLembar($('#pnMsg', el));
    let sibuk = false;
    hanyaAngka(el);
    // sidik jari / Face ID langsung ditawarkan (masih dalam ketukan pengguna); batal = isi PIN
    if (S.bio) { const b = $('#pnBio', el); b.onclick = () => cobaBiometrik(b, selesai); cobaBiometrik(b, selesai); } else i.focus();
    i.addEventListener('input', () => { if (i.value.length === PANJANG_PIN) f.requestSubmit(); });
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (sibuk) return;
      if (i.value.length !== PANJANG_PIN) { pesan(`PIN harus ${PANJANG_PIN} angka.`); i.focus(); return; }
      sibuk = true;
      try {
        const salah = await periksaPin(i.value, S.pinBa);
        if (!salah) { selesai(); return; }
        pesan(esc(salah)); i.value = ''; i.focus();
      } catch (err) { pesan(esc(err.message)); } finally { sibuk = false; }
    };
    $('#pnLupa', el)?.addEventListener('click', async () => { if (await formPin('lupa')) selesai(); });
  });
}

/** Minta sidik jari / Face ID; berhasil = selesai(). Gagal atau batal: tidak apa-apa, PIN tetap bisa diisi. */
async function cobaBiometrik(tombol, selesai) {
  if (tombol.disabled) return;
  tombol.disabled = true;
  try { if (await biometrik.verifikasi(S.bio)) selesai(); } finally { tombol.disabled = false; }
}

/** Sakelar Setelan › PIN: daftarkan perangkat ini (lalu buktikan dengan PIN), atau matikan. */
export async function simpanPin(pin) {
  const rec = await buatPin(pin);
  rec.u = waktuUbah(S.pinBa?.u);
  await db.kvSet('pinBa', rec);
  S.pinBa = rec;
  lupakanSalah();
  sync.kirimPin(rec);
}

/** Akun baru (belum punya profil) wajib membuat PIN. Ditandai juga bila profil sempat dibuat saat offline tanpa PIN. */
export const KV_WAJIB_PIN = 'wajibPin';
const perluPin = async () => !umum() && !!S.akun?.email && !S.pinBa && (!S.pegawai.length || !!(await db.kvGet(KV_WAJIB_PIN)));

function renderWajibPin() {
  S.giliranGo++; // layar penuh baru: batalkan layar dari modul yang masih dimuat
  S.diWajibPin = true;
  sembunyikanNavigasi();
  setTopbar('Buat PIN', '');
  const akunBaru = !S.pegawai.length;
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt="">${akunBaru ? '<span class="langkah-ke">Langkah 1 dari 2</span>' : ''}<h2>Buat PIN</h2>
      <p>PIN wajib dibuat. PIN ini diminta setiap kali membuat, mengubah, atau menghapus laporan BA, dan berlaku di semua perangkat dengan akun yang sama.</p></div>
    <form class="card auth grid" id="fWajibPin" novalidate><div id="wpMsg" role="alert"></div>
      ${isianPin('wpBaru', `PIN Baru (${PANJANG_PIN} angka)`)}
      ${isianPin('wpUlang', 'Ulangi PIN Baru')}
      <button class="btn block" type="submit" id="wpSimpan">Simpan PIN</button>
      <button type="button" class="btn ghost sm block" id="btnKeluarP">Keluar / ganti akun</button></form>`;
  const f = $('#fWajibPin');
  const pesan = pesanLembar($('#wpMsg'));
  const salah = (id, t) => { pesan(esc(t)); $('#' + id).focus(); };
  hanyaAngka(f);
  $('#wpBaru').focus({ preventScroll: true });
  $('#btnKeluarP').onclick = () => keluarAkun();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#wpSimpan');
    if (btn.disabled) return;
    const baru = $('#wpBaru').value;
    const ep = cekPinBaru(baru);
    if (ep) return salah('wpBaru', ep);
    if (baru !== $('#wpUlang').value) return salah('wpUlang', 'Ulangi PIN baru tidak sama.');
    // tanpa jawaban server, PIN yang mungkin sudah ada di akun ini bisa tertimpa
    btn.disabled = true; btn.textContent = 'Memproses…';
    try {
      if (!S.pinDicek) {
        let ada;
        try { ada = await sync.ambilPin(); } catch (err) {
          if (err?.code === 'permission-denied') throw err;
          console.warn('cek PIN', err);
          throw new Error('Belum tersambung ke server. Periksa koneksi internet, lalu coba lagi.');
        }
        if (!f.isConnected) return; // server keburu menjawab lewat sinkronisasi dan layarnya sudah berganti
        await terimaPin(ada, true);
        if (ada) { toast('Akun ini sudah punya PIN. Pakai PIN yang lama.'); await lanjutApp(); return; }
      }
      await simpanPin(baru);
      toast('PIN dibuat', 'ok');
      if (S.bioBisa && !S.bio) tawarkanBiometrik(); else await lanjutApp();
    } catch (err) { pesan(esc(sync.pesanGalat(err))); btn.disabled = false; btn.textContent = 'Simpan PIN'; }
  };
}

/** Setelah PIN pertama dibuat: tawarkan sidik jari / Face ID (opsional, bisa diatur lagi di Setelan › Akun). */
function tawarkanBiometrik() {
  const cara = biometrik.namaCara();
  setTopbar(cara.charAt(0).toUpperCase() + cara.slice(1), '');
  main().innerHTML = `
    <div class="welcome"><div class="bio-ikon" aria-hidden="true">${I.sidik}</div><h2>Pakai ${esc(cara)}?</h2>
      <p>Opsional. Buka laporan BA dan kunci aplikasi dengan ${esc(cara)} sebagai pengganti mengetik PIN. Berlaku di perangkat ini saja; PIN tetap bisa dipakai.</p></div>
    <div class="card grid" style="margin-top:16px">
      <button class="btn block" id="bioYa">${I.sidik} Aktifkan ${esc(cara)}</button>
      <button class="btn ghost block" id="bioNanti">Lewati</button>
    </div>`;
  $('#bioNanti').onclick = () => lanjutApp();
  $('#bioYa').onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      // PIN baru saja dibuat oleh pemiliknya, jadi tidak perlu diminta lagi
      const rec = await biometrik.daftarkan({ uid: S.akun?.uid || 'lokal', email: S.akun?.email || '' });
      await db.kvSet('biometrik', rec);
      S.bio = rec;
      toast(`${cara} aktif di perangkat ini`, 'ok');
      await lanjutApp();
    } catch (err) {
      b.disabled = false;
      if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') toast(`${cara} tidak dapat diaktifkan: ${err?.message || err}`, 'err');
    }
  };
}

/** Buat, ganti (dengan PIN lama), atau buat ulang PIN yang lupa (dengan password akun). Resolve true bila tersimpan. */
/** Ditandai saat masuk dengan password lama yang belum memenuhi syarat; dihapus setelah diganti. */
export const KUNCI_WAJIB = 'wajibGantiPw';

export const htmlGantiPw = (email) => `<div id="gpMsg" role="alert"></div>
  <form id="fGantiPw" class="grid" novalidate>
    <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
    ${isianPassword('gpLama', 'Password Saat Ini', 'current-password')}
    ${htmlPwBaru('gpBaru', 'gpUlang')}
  </form>`;
export const CATATAN_GANTI = '<p class="tiny muted" style="margin:10px 2px 0">Butuh internet. Setelah diganti, semua perangkat lain dengan akun ini otomatis keluar.</p>';

/** Pasang perilaku form ganti password di dalam el; selesai() dipanggil setelah password berhasil diganti. */
export function pasangGantiPw(el, email, selesai) {
  const q = (id) => el.querySelector('#' + id);
  const pesan = pesanLembar(q('gpMsg'));
  const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
  const btn = q('gpSimpan');
  pasangMata(el);
  pasangSyarat(el);
  q('fGantiPw').onsubmit = async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    const lama = q('gpLama').value;
    const baru = q('gpBaru').value;
    if (!lama) return salah('gpLama', 'Password saat ini wajib diisi.');
    const ep = cekPassword(baru, email);
    if (ep) return salah('gpBaru', ep);
    if (baru === lama) return salah('gpBaru', 'Password baru harus berbeda dari password saat ini.');
    if (baru !== q('gpUlang').value) return salah('gpUlang', 'Ulangi password baru tidak sama.');
    pesan('');
    btn.disabled = true; btn.textContent = 'Memproses…';
    try {
      const h = await sync.gantiPassword(lama, baru);
      localStorage.removeItem(KUNCI_WAJIB);
      selesai();
      toast(!h.lain ? 'Password diganti, tetapi perangkat lain belum dikeluarkan. Ulangi lewat Setelan › Perangkat & sesi.'
        : h.sesi ? 'Password diganti. Perangkat lain sudah dikeluarkan.' : 'Password berhasil diganti. Bila nanti diminta masuk lagi, pakai password baru.', h.lain ? 'ok' : 'err', h.lain ? undefined : { label: 'Buka', fn: () => bukaTujuan('Perangkat & sesi') });
    } catch (err) {
      // lembar sudah ditutup saat proses berjalan: hasilnya tetap harus terlihat
      if (el.isConnected) pesan(esc(sync.pesanGalat(err))); else toast(sync.pesanGalat(err), 'err');
      btn.disabled = false; btn.textContent = 'Simpan';
    }
  };
  q('gpLupa').onclick = () => {
    if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
    formResetPassword(email, selesai);
  };
}

/** Lembar ganti password (Setelan › Akun & Sinkronisasi). */
/** Akun lama dengan password lemah: harus diganti dulu sebelum memakai aplikasi. */
function renderWajibGanti(user) {
  S.giliranGo++; // layar penuh baru: batalkan layar dari modul yang masih dimuat
  sembunyikanNavigasi();
  setTopbar('Perbarui password', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt=""><h2>Perbarui Password</h2>
      <p>Password akun <b>${esc(user.email)}</b> belum memenuhi syarat keamanan terbaru. Buat password baru untuk melanjutkan; data Anda tidak berubah.</p></div>
    <div class="card auth" id="kartuGanti">${htmlGantiPw(user.email)}
      <button class="btn block" type="submit" form="fGantiPw" id="gpSimpan" style="margin-top:14px">Simpan</button>
      <button type="button" class="btn ghost sm block" id="gpLupa" style="margin-top:10px">Lupa password saat ini?</button>
      <button type="button" class="btn ghost sm block" id="btnKeluarW" style="margin-top:8px">Keluar / ganti akun</button>${CATATAN_GANTI}</div>`;
  pasangGantiPw($('#kartuGanti'), user.email, () => masukAkun(user));
  $('#btnKeluarW').onclick = () => keluarAkun();
}

// ------------------------------------------------------------------ perangkat & sesi
/** Lembar daftar perangkat yang masuk + keluar dari semua perangkat. */
/**
 * Sesi ini dikeluarkan dari perangkat lain. Data di perangkat dihapus; bila masih ada perubahan yang belum terkirim,
 * datanya disimpan tetapi tidak bisa dibuka sampai akun yang sama masuk lagi (lihat KV_TERKUNCI).
 */
async function dikeluarkan() {
  if (S.sedangKeluar) return;
  S.sedangKeluar = true;
  renderMemuat('Akun dikeluarkan dari perangkat lain…');
  $('#sheet-root').replaceChildren();
  await db.kvSet(KV_TERKUNCI, true);
  const simpan = sync.adaBelumTerkirim();
  await sync.keluar({ paksa: true });
  if (!simpan) { await hapusDataLokal(); await db.kvDel('akunUid'); await db.kvDel(KV_TERKUNCI); }
  sessionStorage.setItem('pesanLogin', `Anda dikeluarkan dari perangkat lain atau password telah diganti. Silakan masuk lagi.${simpan ? ' Perubahan yang belum terkirim masih tersimpan dan akan dikirim setelah akun yang sama masuk.' : ''}`);
  location.reload();
}
/** Sesi berakhir tanpa tombol Keluar: data lokal tidak boleh dibuka sebelum masuk lagi. */
const KV_TERKUNCI = 'terkunci';
export const KV_PESAN_SESI = 'pesanSesiDitutup';
/** Ditandai selama proses Keluar: bila halaman terlanjur dimuat ulang di tengah jalan, boot menyelesaikannya. */
const KUNCI_KELUAR = 'sedangKeluar';

// ------------------------------------------------------------------ kunci aplikasi
const KUNCI_AKTIF = 'terakhirAktif';
const catatAktif = () => localStorage.setItem(KUNCI_AKTIF, String(Date.now()));
/** Tutup layar dengan PIN bila aplikasi ditinggalkan lebih lama dari setelan. Hanya mengunci tampilan, bukan mengenkripsi data. */
function kunciBilaPerlu() {
  const menit = S.settings.kunciApp;
  if (!menit || !S.pinBa || $('#kunci')) return;
  const lama = Date.now() - Number(localStorage.getItem(KUNCI_AKTIF) || 0);
  if (lama >= 0 && lama < menit * 60000) return;
  const el = document.createElement('div');
  el.id = 'kunci';
  el.innerHTML = `<div class="welcome"><img src="icons/logo.svg" alt=""><h2>Aplikasi Terkunci</h2><p>Masukkan PIN untuk melanjutkan.</p></div>
    <form class="card auth grid" id="fKunci" novalidate><div id="kcMsg" role="alert"></div>
      ${S.bio ? `<button type="button" class="btn block" id="kcBio">${I.sidik} Buka dengan ${biometrik.namaCara()}</button>` : ''}${isianPin('kcPin', 'PIN')}
      <button class="btn block" type="submit">Buka</button>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="kcLupa">Lupa PIN?</button>' : ''}</form>`;
  // lembar yang sedang terbuka ikut disembunyikan (isinya tidak hilang); lembar "Lupa PIN" yang dibuka sesudahnya tetap tampil
  [...$('#sheet-root').children].forEach((x) => x.classList.add('tertutup'));
  document.body.classList.add('terkunci');
  document.body.insertBefore(el, $('#sheet-root'));
  aturInert();
  const i = $('#kcPin', el);
  const pesan = pesanLembar($('#kcMsg', el));
  const buka = () => {
    catatAktif();
    el.remove();
    document.body.classList.remove('terkunci');
    $$('#sheet-root > .tertutup').forEach((x) => x.classList.remove('tertutup'));
    aturInert();
  };
  let sibuk = false;
  hanyaAngka(el);
  // Safari baru mengizinkan sidik jari / Face ID setelah ketukan: bila percobaan otomatis ditolak, tombolnya tetap ada
  if (S.bio) { const b = $('#kcBio', el); b.onclick = () => cobaBiometrik(b, buka); cobaBiometrik(b, buka); } else i.focus();
  i.addEventListener('input', () => { if (i.value.length === PANJANG_PIN) $('#fKunci', el).requestSubmit(); });
  $('#fKunci', el).onsubmit = async (e) => {
    e.preventDefault();
    if (sibuk) return;
    if (i.value.length !== PANJANG_PIN) { pesan(`PIN harus ${PANJANG_PIN} angka.`); return; }
    sibuk = true;
    try {
      const salah = await periksaPin(i.value, S.pinBa);
      if (!salah) { buka(); return; }
      pesan(esc(salah)); i.value = ''; i.focus();
    } catch (err) { pesan(esc(err.message)); } finally { sibuk = false; }
  };
  $('#kcLupa', el)?.addEventListener('click', async () => { if (await formPin('lupa')) buka(); });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (!$('#kunci')) catatAktif(); } else if (S.tab && !S.sedangKeluar) kunciBilaPerlu();
});

export const KODE_BAHASA = { id: 'ID', en: 'EN', zh: '中文' };
/** Ketentuan Penggunaan, Kebijakan Privasi, atau Disclaimer dalam lembar bawah (berjalan offline, ikut bahasa tampilan). */
export function bukaKebijakan(jenis) {
  const [title, isi] = { ketentuan: ['Ketentuan Penggunaan', htmlKetentuan], privasi: ['Kebijakan Privasi', htmlPrivasi], disclaimer: ['Disclaimer', htmlDisclaimer] }[jenis];
  sheet({ title, body: isi(), foot: '<button class="btn block" data-close>Tutup</button>' });
}
/**
 * Persetujuan dicentang sekali per akun (saat daftar) dan dicatat di akun; diminta lagi hanya bila perubahannya berarti (VERSI_WAJIB).
 * Salinan di perangkat { uid, v: versi, t: waktu, kirim: belum sampai di server } milik satu akun, jadi tidak berlaku untuk akun lain.
 */
const KUNCI_SETUJU = 'setujuAkun';
const KUNCI_SETUJU_DAFTAR = 'setujuDaftar'; // { email, v, t }: dicentang saat daftar, menunggu email diverifikasi
const KUNCI_KABAR_KEBIJAKAN = 'kabarKebijakan';
const bacaJson = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const uidSetuju = () => S.akun?.uid || ''; // '' = aplikasi dijalankan tanpa server
const simpanSetuju = (x) => localStorage.setItem(KUNCI_SETUJU, JSON.stringify({ uid: uidSetuju(), ...x }));
/** Persetujuan terakhir akun ini yang diketahui perangkat, atau null. */
export const setujuTerakhir = () => { const x = bacaJson(KUNCI_SETUJU); return x?.uid === uidSetuju() && x.v ? x : null; };
const sudahSetuju = () => (setujuTerakhir()?.v || '') >= VERSI_WAJIB;
export const tandaiSetuju = () => simpanSetuju({ v: VERSI_KEBIJAKAN, t: Date.now(), kirim: true });
/** Centang di formulir Daftar. Akun Google: emailnya belum diketahui, jadi cukup diingat selama halaman terbuka. */
export function tandaiSetujuDaftar(email = '') {
  S.setujuDaftar = { email: email.toLowerCase(), v: VERSI_KEBIJAKAN, t: Date.now() };
  if (email) localStorage.setItem(KUNCI_SETUJU_DAFTAR, JSON.stringify(S.setujuDaftar));
}
/** Email ini sudah mencentang persetujuan di perangkat ini saat mendaftar? */
export const sudahCentangDaftar = (email) => { const x = S.setujuDaftar || bacaJson(KUNCI_SETUJU_DAFTAR); return !!x && (!x.email || x.email === String(email).toLowerCase()); };
export const batalSetujuDaftar = () => { S.setujuDaftar = null; localStorage.removeItem(KUNCI_SETUJU_DAFTAR); };
/**
 * Lengkapi salinan di perangkat: dari pendaftaran barusan, dari versi aplikasi sebelumnya, lalu dari catatan di akun.
 * Resolve false bila catatan di akun tidak terbaca (offline, sinyal lemah): belum pasti, jadi jangan diminta lagi; diperiksa saat dibuka berikutnya.
 */
async function cariSetuju() {
  const daftar = S.setujuDaftar || bacaJson(KUNCI_SETUJU_DAFTAR);
  if (daftar && S.akun?.email && (!daftar.email || daftar.email === S.akun.email.toLowerCase())) {
    simpanSetuju({ v: daftar.v, t: daftar.t, kirim: true });
    batalSetujuDaftar();
  }
  if (sudahSetuju()) return true;
  // sampai v4.11.0: 'uid:versi' yang sudah tercatat di akun
  const [uidLama, vLama] = (localStorage.getItem('setujuKebijakanTercatat') || '').split(':');
  if (vLama && uidLama === uidSetuju() && !setujuTerakhir()) simpanSetuju({ v: vLama, t: Number(localStorage.getItem('setujuKebijakanPada')) || 0 });
  if (sudahSetuju()) return true;
  // persetujuan lama yang tercatat di perangkat sudah pasti perlu diperbarui, juga saat offline
  if (S.akun?.uid && !(navigator.onLine && sync.statusSinkron().aktif)) return !!setujuTerakhir();
  let x = null;
  try { x = await sync.bacaPersetujuan(); } catch (e) { console.warn('persetujuan', e); return !!setujuTerakhir(); }
  if (x && x.v > (setujuTerakhir()?.v || '')) simpanSetuju({ v: x.v, t: x.t });
  return true;
}
/** Bukti persetujuan di akun (UU 27/2022 Pasal 24): versi kebijakan & waktunya. Gagal = dicoba lagi saat aplikasi dibuka. */
function catatSetuju() {
  const x = setujuTerakhir();
  if (!S.akun?.email || !x?.kirim) return;
  sync.catatPersetujuan(x.v, x.t)
    .then((ok) => { if (ok && setujuTerakhir()?.t === x.t) simpanSetuju({ v: x.v, t: x.t }); }).catch((e) => console.warn('persetujuan', e));
}
/** Perubahan kecil diberitahukan sekali, tanpa meminta persetujuan. */
function kabarKebijakan() {
  if (!setujuTerakhir() || (setujuTerakhir()?.v || '') >= VERSI_KEBIJAKAN || localStorage.getItem(KUNCI_KABAR_KEBIJAKAN) === VERSI_KEBIJAKAN) return;
  localStorage.setItem(KUNCI_KABAR_KEBIJAKAN, VERSI_KEBIJAKAN);
  toast(KABAR_KEBIJAKAN.teks, '', { label: 'Lihat', fn: () => bukaKebijakan(KABAR_KEBIJAKAN.jenis) });
}
const samaSeed = (r) => {
  const a = KANTOR_AWAL.find((x) => x.id === r.id);
  return a && Object.keys(a).every((k) => a[k] === r[k]);
};
/** Rekaman lokal dari sebelum login diberi _ubah agar ikut terkirim ke akun (kecuali kantor bawaan). */
async function adopsiDataLokal() {
  for (const s of STORES) {
    for (const r of await db.all(s)) {
      if (r._ubah) continue;
      if (s === 'kantor' && samaSeed(r)) continue;
      await db.putLokal(s, { ...r, _ubah: r.updatedAt || 1 });
    }
  }
  // setelan lama dianggap paling tua: bila akun sudah punya setelan di cloud, setelan cloud yang dipakai
  if (!S.settings._ubahSinkron && S.settings.profilId) await db.kvSet('settings', (S.settings = { ...S.settings, _ubahSinkron: 1 }));
}

/**
 * Setelan kunci di perangkat ini (sidik jari / Face ID dan Kunci otomatis) diingat per akun saat keluar, lalu dipasang lagi bila akun
 * yang sama masuk. Isinya hanya kunci publik dan lama kunci; PIN tidak ikut dan datang lagi dari server.
 */
export const KV_KUNCI_AKUN = 'kunciAkun'; // { uid, bio, kunciApp }
async function ingatKunci() {
  const uid = S.akun?.uid || await db.kvGet('akunUid');
  const bio = (await db.kvGet('biometrik')) || null;
  const kunciApp = S.settings.kunciApp || 0;
  if (uid && (bio || kunciApp)) await db.kvSet(KV_KUNCI_AKUN, { uid, bio, kunciApp });
}
async function pulihkanKunci(uid) {
  const x = await db.kvGet(KV_KUNCI_AKUN);
  if (x?.uid !== uid) return;
  if (x.bio && !(await db.kvGet('biometrik'))) await db.kvSet('biometrik', x.bio);
  if (x.kunciApp && !S.settings.kunciApp) await saveSettings({ kunciApp: x.kunciApp });
  await db.kvDel(KV_KUNCI_AKUN); // dipakai sekali: setelan yang dimatikan sesudah ini tidak menyala lagi sendiri
  catatAktif(); // baru saja memasukkan password: jangan langsung terkunci
}

export async function hapusDataLokal() {
  await ingatKunci();
  for (const s of STORES) await db.clear(s);
  localStorage.removeItem(CALC_KEY);
  localStorage.removeItem(KUNCI_PERIKSA);
  localStorage.removeItem(KUNCI_DRAF_SURVEI);
  await db.kvDel(KV_DRAFT_LAMA);
  sync.kosongkanCatatan();
  localStorage.removeItem(KUNCI_INGAT);
  await db.kvDel('pinBa');
  await db.kvDel(KV_IDENTITAS);
  S.identitasDicek = false;
  await db.kvDel('biometrik');
  S.bio = null;
  await db.kvDel(KV_WAJIB_PIN);
  lupakanSalah();
  await db.kvDel('tunda');
  await db.kvDel('tundaNotif');
  hapusSemuaDraf();
  S.settings = { ...DEFAULT_SETTINGS, seedVersi: SEED_VERSI, theme: S.settings.theme, panduanDilihat: S.settings.panduanDilihat, kalkRingkas: S.settings.kalkRingkas, kalkPolos: S.settings.kalkPolos };
  await db.kvSet('settings', S.settings);
  await db.isiLokal('kantor', KANTOR_AWAL);
  await loadAll();
}

async function terimaSetelan(remote, u, dariServer) {
  const lokalU = S.settings._ubahSinkron || 0;
  if (remote && u > lokalU) {
    // nomor urut BA digabung (ambil yang terbesar) agar tidak dobel antarperangkat
    const counters = { ...(S.settings.counters || {}) };
    for (const [k, v] of Object.entries(remote.counters || {})) counters[k] = Math.max(counters[k] || 0, v || 0);
    S.settings = { ...S.settings, ...remote, counters, opts: { ...DEFAULT_SETTINGS.opts, ...(remote.opts || {}) }, _ubahSinkron: u };
    await db.kvSet('settings', S.settings);
    terapkanRemote();
  } else if (dariServer && lokalU > u && S.settings.profilId && S.setelanUlang !== lokalU) {
    S.setelanUlang = lokalU; // sekali per sambungan: server yang menolak atau belum melihatnya tidak dikirimi terus-menerus
    sync.kirimSetelan(S.settings);
  }
}

/** PIN dari akun: yang terakhir diganti yang berlaku di semua perangkat. */
async function terimaPin(remote, dariServer) {
  if (dariServer) S.pinDicek = true;
  const lokal = await db.kvGet('pinBa');
  if (remote && remote.u > (lokal?.u || 0)) {
    await db.kvSet('pinBa', remote);
    S.pinBa = remote;
    lupakanSalah();
    terapkanRemote();
  } else if (dariServer && lokal && lokal.u > (remote?.u || 0) && S.pinUlang !== lokal.u) { S.pinUlang = lokal.u; sync.kirimPin(lokal); }
}

/** Identitas (nama & NIP) dari akun. Yang di server selalu menang; yang belum sampai ke server dikirim. */
async function terimaIdentitas(remote, dariServer) {
  if (dariServer) S.identitasDicek = true;
  const lokal = await db.kvGet(KV_IDENTITAS);
  if (remote) {
    if (lokal?.terkirim && ['id', 'nama', 'nip'].every((k) => lokal[k] === remote[k])) return;
    await db.kvSet(KV_IDENTITAS, { ...remote, terkirim: true });
    terapkanRemote();
  } else if (dariServer && lokal?.terkirim) { // dihapus admin untuk perbaikan: tanyakan ulang
    if (await sync.adaIdentitas().catch(() => true)) return; // jawaban pendengar bisa keliru: pastikan dulu, supaya tidak ditanya tanpa perlu
    await db.kvDel(KV_IDENTITAS);
    S.identitas = null;
    tanyaIdentitas();
  } else if (dariServer && lokal) {
    const { terkirim, ...ident } = lokal;
    sync.daftarkanIdentitas(ident).catch((e) => console.warn('identitas', e)); // hasilnya kembali lewat fungsi ini
  }
}

/**
 * Akun lama yang belum punya identitas: pastikan sekali mana petugas pemilik akun ini, lalu kunci.
 * Ditutup tanpa memilih: ditanyakan lagi saat aplikasi dibuka berikutnya. Ditunda selama ada layar lain di atasnya atau server belum menjawab (mungkin sudah dikunci dari perangkat lain).
 */
export function tanyaIdentitas() {
  clearTimeout(tanyaIdentitas.jeda);
  if (S.identitas || !S.pegawai.length || S.sedangKeluar || S.akunDitolak) return;
  if ((S.akun && !S.identitasDicek) || S.diOnboarding || S.diWajibPin || sync.lihatKodeAwal() || S.view || terkunci() || $('#sheet-root').children.length) {
    tanyaIdentitas.jeda = setTimeout(tanyaIdentitas, 3000);
    return;
  }
  const awal = profil().id;
  sheet({
    title: 'Pastikan Identitas Anda',
    body: `<p class="small" style="margin:0 0 10px">Pilih data diri Anda sendiri. Setelah dikunci, nama dan NIP terikat ke akun${S.akun?.email ? ` <b>${esc(S.akun.email)}</b>` : ' ini'} dan tidak bisa diubah. Petugas lain tetap bisa dipilih saat membuat laporan.</p>
      <div class="pilih-petugas" role="radiogroup">${S.pegawai.map((x) => `<label>
        <input type="radio" name="pp" value="${x.id}"${x.id === awal ? ' checked' : ''}>
        <span class="profil-avatar kecil" aria-hidden="true">${esc(inisial(x.nama))}</span>
        <span class="pp-teks"><b>${esc(x.nama)}</b><span class="tiny muted">NIP ${esc(nipSpasi(x.nip))}</span></span></label>`).join('')}</div>`,
    foot: '<button class="btn ghost" id="idUbah">Perbaiki data</button><button class="btn" id="idKunci">Ya, ini saya</button>',
    onMount: (el, close) => {
      const pilihan = () => byId(S.pegawai, $('input[name="pp"]:checked', el).value);
      $('#idUbah', el).onclick = () => { const p = pilihan(); close(); formMaster('pegawai', p); tanyaIdentitas(); };
      $('#idKunci', el).onclick = async (e) => {
        const p = pilihan();
        const err = cekNip(p.nip);
        if (err) { toast(err, 'err'); return; }
        e.currentTarget.disabled = true;
        await kunciIdentitas(p);
        S.calc.pegawaiId = S.identitas.id;
        saveDraft();
        close();
        if (S.tab === 'setelan') renderSetelan(); else if (S.tab === 'data') renderData();
        toast('Nama dan NIP sudah terikat ke akun ini', 'ok');
      };
    },
  });
}

function galatSinkron(e) {
  console.warn('sinkron', e);
  if (e?.code === 'permission-denied' && !S.akunDitolak) {
    S.akunDitolak = true;
    sync.berhenti();
    tanganiDitolak().catch((err) => { console.warn('ditolak', err); renderDitolak(); });
  }
}
/**
 * Server menolak. Bila penyebabnya tanda App Check tidak didapat (reCAPTCHA diblokir), aplikasi tetap dipakai dengan data di
 * perangkat dan sinkronisasi dicoba lagi berkala. Sebab lain: sesi dikeluarkan, atau layar "Akses ditolak server".
 */
async function tanganiDitolak() {
  const tanda = await sync.tandaAppCheck();
  if (S.sedangKeluar) return;
  if (tanda === 'gagal') {
    if (!umum() && !(await db.all('pegawai')).length) { renderDitolak('tanda'); return; } // login pertama: belum ada data untuk dipakai
    await bukaTanpaServer();
    updateStatusSinkron();
    toast('Data di perangkat tetap bisa dipakai. Sinkronisasi menunggu karena pemeriksaan reCAPTCHA gagal; coba jaringan lain.', 'err');
    return;
  }
  // tandanya baru didapat setelah permintaan pertama ditolak: ulangi sekali
  if (tanda === 'ada' && Date.now() - (S.ulangTanda || 0) > 60000) {
    S.ulangTanda = Date.now();
    S.giliranMasuk++;
    S.akunDitolak = false;
    if (await mulaiSinkron() && !S.akunDitolak && !S.tanpaServer) await bukaAkun();
    return;
  }
  const dicabut = await sync.sesiDicabut().catch(() => false);
  if (S.sedangKeluar) return;
  if (dicabut) dikeluarkan(); else renderDitolak();
}
/** Buka data di perangkat tanpa server; sambungannya dicoba lagi berkala. */
async function bukaTanpaServer(sebab = TEKS_TANPA_SERVER) {
  S.sebabTanpaServer = sebab;
  S.akunDitolak = false;
  S.tanpaServer = true;
  sync.tanpaServer();
  clearInterval(tanganiDitolak.ulang);
  tanganiDitolak.ulang = setInterval(() => { if (!document.hidden) cobaSambungLagi(); }, 90000);
  await bukaAkun();
}
let sedangSambung = null;
/** Selama S.tanpaServer: coba dapatkan tanda App Check lagi, lalu lanjutkan sinkronisasi. Resolve true bila tersambung. */
export function cobaSambungLagi() {
  if (!S.tanpaServer) return Promise.resolve(true);
  sedangSambung ||= (async () => {
    if (!navigator.onLine || S.sedangKeluar || await sync.tandaAppCheck({ segera: true }) !== 'ada') return false;
    clearInterval(tanganiDitolak.ulang);
    S.tanpaServer = false;
    S.ulangTanda = Date.now();
    if (!(await mulaiSinkron()) || S.tanpaServer || S.akunDitolak) return false;
    updateStatusSinkron();
    terapkanRemote();
    toast('Tersambung lagi ke server. Data disinkronkan.', 'ok');
    setTimeout(prosesServer, 1500);
    return true;
  })().catch((e) => { console.warn('sambung lagi', e); return false; }).finally(() => { sedangSambung = null; });
  return sedangSambung;
}
window.addEventListener('online', () => setTimeout(cobaSambungLagi, 1500));
const TEKS_TANPA_SERVER = 'Belum tersinkron: pemeriksaan reCAPTCHA gagal. Data tersimpan di perangkat dan dikirim otomatis setelah berhasil. Coba jaringan lain atau matikan pemblokir iklan, lalu buka ulang aplikasi.';
const TEKS_BELUM_TERSAMBUNG = 'Belum tersambung ke server. Data tersimpan di perangkat dan dikirim otomatis setelah tersambung.';

/** Lencana Online/Offline di bilah atas (semua halaman). Saat online dan ada perubahan menunggu: "Mengirim". */
function updateLencanaNet() {
  const b = $('#netStatus');
  if (!b) return;
  const online = navigator.onLine;
  const tunda = S.akun?.uid && sync.aktif() ? sync.statusSinkron().tertunda : 0;
  const kls = !online ? 'off' : tunda || S.tanpaServer ? 'busy' : 'ok';
  const teks = !online ? 'Offline' : S.tanpaServer ? 'Tertahan' : tunda ? 'Mengirim' : 'Online';
  // bentuk ikonnya ikut berubah, jadi artinya tidak bergantung pada warna: awan centang, awan panah, awan seru, sinyal dicoret
  const ikon = !online ? I.luring : S.tanpaServer ? I.awan : tunda ? I.awanKirim : I.awanCek;
  b.hidden = false;
  b.className = 'net-st ' + kls;
  b.innerHTML = `${ikon}<span class="net-teks">${tr(teks)}</span>`;
  b.title = !online ? tr('Offline. Data tersimpan di perangkat dan dikirim otomatis saat online.')
    : S.tanpaServer ? tr(S.sebabTanpaServer) : tunda ? tr('Online. Sedang mengirim perubahan ke server.')
      : S.akun?.uid && sync.aktif() && !umum() && !((S.draft?.length || S.survei?.length) && draftLokal()) ? tr('Online. Semua data sudah tersimpan di server.') : tr('Online. Tersambung ke internet.');
  b.setAttribute('aria-label', b.title);
}
// unduhan peraturan (js/peraturan.js): browser HP sering diam saja, jadi beri tahu di mana berkasnya
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[data-unduh]');
  if (!a) return;
  if (!navigator.onLine) { e.preventDefault(); toast('Mengunduh butuh internet.', 'err'); return; }
  toast(isIOS ? 'Berkas dibuka. Ketuk Bagikan, lalu Simpan ke File.' : `Mengunduh ${a.dataset.unduh}. Berkasnya ada di folder Unduhan (Download).`, 'ok');
});
window.addEventListener('online', updateLencanaNet);
window.addEventListener('offline', updateLencanaNet);
document.addEventListener('DOMContentLoaded', updateLencanaNet);
updateLencanaNet();
$('#netStatus')?.addEventListener('click', (e) => { toast(e.currentTarget.title, navigator.onLine ? '' : 'err'); cobaSambungLagi(); });

export function updateStatusSinkron() {
  updateLencanaNet();
  renderPengingat();
  const el = $('#syncStatus');
  if (!el) return;
  const st = sync.statusSinkron();
  el.className = 'sync-st ' + (!st.online ? 'off' : st.tertunda ? 'busy' : 'ok');
  el.textContent = !st.online ? 'Offline' : st.tertunda ? 'Mengirim…' : 'Tersinkron';
  if (S.tanpaServer && st.online) { el.className = 'sync-st busy'; el.textContent = 'Tertahan'; }
  // rincian hanya bila ada yang perlu diketahui; keadaan normal cukup lencana di sebelah judul
  const rinci = $('#syncRinci');
  if (!rinci) return;
  rinci.classList.toggle('hidden', st.online && !st.tertunda && !S.tanpaServer);
  if (S.tanpaServer && st.online) { rinci.textContent = S.sebabTanpaServer; return; }
  rinci.textContent = st.tertunda ? (st.online ? `${st.tertunda} perubahan sedang dikirim ke cloud.` : `${st.tertunda} perubahan menunggu koneksi.`)
    : st.online ? '' : 'Perubahan akan dikirim saat online.';
}

/** Kartu di tab Laporan digambar ulang di tempat (juga saat ada lembar terbuka di atasnya); posisi gulir tetap. */
export function gambarUlangDaftar() {
  if (S.tab !== 'data' || S.view || !$('#list') || !DAFTAR[S.dataTab]) return;
  const y = scrollY;
  renderList();
  window.scrollTo({ top: y, behavior: 'instant' });
}
const terapkanRemote = debounce(async () => {
  await loadAll();
  if (!S.akunSiap || S.akunDitolak) return;
  if ($('#sheet-root').children.length || S.view) { S.gambarNanti = true; gambarUlangDaftar(); return; }
  if (S.diWajibPin) { if (!(await perluPin())) lanjutApp(); return; }
  if (S.diOnboarding && S.pegawai.length) { S.diOnboarding = false; go(kalkAwal()); return; }
  if (S.tab === 'data') renderData();
  else if (S.tab === 'setelan') renderSetelan();
}, 400);

/** Pengguna terverifikasi: ganti password lemah dulu (bila online), lalu masuk. */
export function lanjutAkun(user) {
  if (localStorage.getItem(KUNCI_WAJIB) && navigator.onLine && !S.akunSiap) renderWajibGanti(user);
  else masukAkun(user);
}

const KUNCI_BAWAAN = 'bawaanAkun'; // uid yang tampilan awalnya sudah dipasang di perangkat ini
/** Akun baru selalu mulai dengan Bahasa Indonesia dan tema terang, apa pun pilihan sebelumnya di perangkat ini. Sekali saja: pilihan sesudahnya tidak diubah lagi. */
async function pasangBawaan(user) {
  if (localStorage.getItem(KUNCI_BAWAAN) === user.uid) return;
  const { creationTime, lastSignInTime } = user.metadata || {}; // keduanya jam server
  if (!(Date.parse(lastSignInTime) - Date.parse(creationTime) < 7 * 864e5)) return; // akun lama yang masuk di perangkat baru
  await saveSettings({ theme: 'light' });
  applyTheme();
  await gantiBahasa('id');
  localStorage.setItem(KUNCI_BAWAAN, user.uid);
}
async function masukAkun(user) {
  if (S.akunSiap && S.akun?.uid === user.uid) return;
  renderMemuat('Menyinkronkan data…');
  const prev = await db.kvGet('akunUid');
  if (!prev) await buangSisaCoba(); // sebelum adopsiDataLokal: isian percobaan bukan data akun ini
  localStorage.removeItem(KUNCI_COBA);
  if (prev && prev !== user.uid) { await hapusDataLokal(); await sync.lupakanKunci(); }
  else if (!prev && sync.emailDinas(user.email)) await adopsiDataLokal();
  if (prev !== user.uid && sync.emailDinas(user.email)) await pulihkanKunci(user.uid);
  if (prev !== user.uid) await pasangBawaan(user);
  await db.kvSet('akunUid', user.uid);
  await db.kvDel(KV_TERKUNCI);
  await db.kvDel(KV_PESAN_SESI);
  S.akun = { uid: user.uid, email: user.email, umum: !sync.emailDinas(user.email) };
  await db.kvSet(KV_UMUM, S.akun.umum);
  S.akunLama = prev === user.uid;
  S.akunDitolak = false;
  S.tanpaServer = false;
  await lanjutMasuk();
}
/** Bagian kedua masukAkun; diulang dari layar kunci data setelah kuncinya terbuka. */
async function lanjutMasuk() {
  const giliran = S.giliranMasuk = (S.giliranMasuk || 0) + 1;
  if (await mulaiSinkron() && giliran === S.giliranMasuk && !S.akunDitolak) await bukaAkun();
}
/** Resolve false bila kunci data akun ini belum terbuka di perangkat ini: layarnya ditampilkan dan sinkronisasi belum berjalan. */
async function mulaiSinkron() {
  const st = await sync.siapkanKunci({ lama: S.akunLama });
  if (S.sedangKeluar) return false;
  // belum pasti ke server, tetapi perangkat ini sudah berisi data akunnya: tetap bisa dipakai, pengirimannya menunggu
  if (st === 'gagal' && S.akunLama && (await db.all('pegawai')).length) { await bukaTanpaServer(TEKS_BELUM_TERSAMBUNG); return false; }
  if (st !== 'siap' && st !== 'polos') {
    (await fitur('kunci')).renderKunci(st, async () => {
      if (!S.akunSiap) { renderMemuat('Menyinkronkan data…'); await lanjutMasuk(); return; }
      // aplikasinya sudah terbuka sebelum layar ini: muat ulang untuk kembali ke sana, kecuali layar kunci lain sudah tampil
      const siap = await mulaiSinkron();
      if (siap && sync.lihatKodeAwal()) (await fitur('kunci')).renderKodeAwal(() => location.reload());
      else if (siap || S.tanpaServer) location.reload();
    });
    return false;
  }
  await dengarkanServer();
  return true;
}
const dengarkanServer = () => { S.setelanUlang = S.pinUlang = 0; return sync.mulai(S.akun.uid, { terapkan: terapkanRemote, setelan: terimaSetelan, pin: terimaPin, identitas: terimaIdentitas, dicabut: dikeluarkan, kunciBeda: async () => { await sync.tandaiTerkunci(); location.reload(); }, galat: galatSinkron, status: updateStatusSinkron }); };
/** Buka aplikasi setelah data awal siap. Tidak berbuat apa-apa bila sudah terbuka. */
async function bukaAkun() {
  if (S.akunSiap) return;
  S.giliranMasuk++; // masukAkun yang masih menunggu server tidak perlu membukanya lagi
  await loadAll();
  if (S.akunSiap) return;
  S.akunSiap = true;
  sync.lupakanSandi();
  await pecahDraftLama();
  S.calc = loadDraft() || newCalc();
  if (S.editId && !byId(S.sounding, S.editId)) S.editId = null;
  await lanjutApp();
  setTimeout(prosesServer, 1500);
}

/** bisaBuka: hanya dari dalam aplikasi yang sudah terbuka; dari layar PIN dan layar masuk, isian tidak boleh bisa dibuka. */
export async function keluarAkun({ tanpaTanya = false, bisaBuka = false } = {}) {
  if (S.tanpaServer && !(await cobaSambungLagi())
    && !(await confirmBox('Server sedang menolak sinkronisasi. Perubahan yang belum terkirim akan HILANG bila Anda keluar sekarang. Sebaiknya coba jaringan lain dulu.', { ok: 'Tetap keluar', danger: true }))) return;
  // draft survey yang tidak ada di cloud ditanyakan tersendiri, juga bila keluar tanpa pertanyaan biasa
  if (!draftLokal()) await sync.tungguTerkirim();
  const belum = new Set(sync.belumTerkirim().filter((x) => x.store === 'draft').map((x) => x.id));
  const semua = await db.all('draft');
  const tersimpan = semua.filter((d) => draftLokal() || belum.has(d.id));
  let sisa = null;
  try { sisa = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); } catch { /* rusak */ }
  if (tersimpan.length && !(await confirmBox(`${tersimpan.length} draft survey hanya tersimpan di perangkat ini dan akan HILANG bila Anda keluar. Cetak PDF-nya dulu.`, { ok: 'Tetap keluar', danger: true, title: 'Draft Survey Belum Dicadangkan' }))) return;
  if (isianBelumDisimpan(sisa, semua)) {
    const jawab = await confirmBox('Ada isian Draft Survey yang belum disimpan. Isian itu akan HILANG bila Anda keluar.', { ok: 'Tetap keluar', danger: true, title: 'Isian Belum Disimpan', lain: bisaBuka ? 'Buka Isian' : '' });
    if (jawab === 'lain') (await fitur('draft')).bukaSisa();
    if (jawab !== true) return;
  }
  if (!tanpaTanya && !(await confirmBox('Keluar dari akun? Demi keamanan, data di perangkat ini akan dihapus. Data Anda tetap aman di cloud dan muncul kembali saat masuk lagi.', { ok: 'Keluar', title: 'Keluar', ikon: I.keluar }))) return;
  S.sedangKeluar = true; // jangan memuat ulang (pantauAkun, pembaruan aplikasi) sebelum data perangkat selesai dihapus
  renderMemuat('Mengeluarkan akun…'); // langsung terlihat: mengirim perubahan terakhir bisa butuh beberapa detik
  try {
    await selesaikanKeluar(); // dibatalkan pun dimuat ulang: kembali ke layar semula (termasuk layar PIN)
  } catch (e) {
    console.warn('keluar', e);
    catatGalat(e);
    // KUNCI_KELUAR dibiarkan. Setelah dimuat ulang (bootAkun): akun masih masuk = pesan ini tampil, sudah keluar = penghapusan dilanjutkan
    try { sessionStorage.setItem('pesanToast', 'Belum berhasil keluar. Coba lagi.'); } catch { /* penyimpanan penuh: tetap dimuat ulang */ }
  }
  location.reload();
}
async function selesaikanKeluar() {
  localStorage.setItem(KUNCI_KELUAR, '1');
  if (!(await sync.keluar())) {
    const n = sync.statusSinkron().tertunda;
    if (!(await confirmBox(`Masih ada ${n} perubahan yang belum terkirim karena perangkat offline. Jika keluar sekarang, perubahan tersebut HILANG. Sebaiknya sambungkan internet dulu.`, { ok: 'Tetap keluar', danger: true }))) { localStorage.removeItem(KUNCI_KELUAR); return; }
    await sync.keluar({ paksa: true });
  }
  await bersihkanPerangkat();
}
async function bersihkanPerangkat() {
  await hapusDataLokal();
  await sync.lupakanKunci();
  await db.kvDel('akunUid');
  await db.kvDel(KV_UMUM);
  await db.kvDel(KV_TERKUNCI);
  await db.kvDel(KV_PESAN_SESI);
  localStorage.removeItem(KUNCI_WAJIB);
  localStorage.removeItem(KUNCI_KELUAR);
  batalSetujuDaftar(); // memuat email
}

/** Isian di perangkat ini berasal dari mode coba (fitur-coba.js), bukan milik akun mana pun. */
export const KUNCI_COBA = 'modeCoba';
/** Buang isian mode coba. Tandanya baru dilepas saat ada akun yang masuk, karena tab lain bisa masih mencoba. */
async function buangSisaCoba() {
  if (!localStorage.getItem(KUNCI_COBA) || await db.kvGet('akunUid')) return;
  await hapusDataLokal();
  S.calc = newCalc();
  S.editId = null;
}
/** Mode coba hanya ditawarkan bila perangkat ini tidak menyimpan data siapa pun. */
const cekBisaCoba = async () => !(await db.kvGet('akunUid')) && !S.survei?.length && STORES.every((s) => (s === 'kantor' ? S.kantor.every(samaSeed) : !S[s]?.length))
  && ![CALC_KEY, KUNCI_DRAF_SURVEI].some((k) => localStorage.getItem(k));

const KUNCI_ADA_SESI = 'adaSesi'; // perangkat ini punya akun yang sedang masuk (termasuk yang emailnya belum diverifikasi)
async function bootAkun() {
  await buangSisaCoba();
  S.bisaCoba = await cekBisaCoba();
  const mode = sessionStorage.getItem('modeLogin') === 'daftar' ? 'daftar' : 'masuk'; // dari tombol Daftar di mode coba
  sessionStorage.removeItem('modeLogin');
  // Pengunjung baru langsung melihat formulir login; SDK Firebase dimuat di belakangnya (tombolnya menunggu sync.muat()).
  S.loginAwal = navigator.onLine && !(await db.kvGet('akunUid')) && ![KUNCI_ADA_SESI, KUNCI_KELUAR].some((k) => localStorage.getItem(k)) && !sessionStorage.getItem('pesanLogin');
  if (S.loginAwal) {
    await renderLogin(mode);
    sinkronKembali(); // langkah riwayat sisa mode coba
    tutupSplash();
    // SDK (±250 KB) baru diunduh setelah formulir tergambar, agar tidak berebut jaringan dengannya
    await new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok, 50)); setTimeout(ok, 500); });
  } else renderMemuat('Menyiapkan akun…');
  try {
    await sync.muat();
  } catch (e) {
    console.warn(e);
    // SDK gagal dimuat (offline & belum pernah di-cache). Bila perangkat ini sudah pernah login, pakai data lokal.
    if (await db.kvGet('akunUid') && !(await db.kvGet(KV_TERKUNCI))) {
      S.akun = { offline: true, uid: await db.kvGet('akunUid'), umum: !!(await db.kvGet(KV_UMUM)) }; // uid: agar antrean status QR tetap tercatat
      if (umum()) { await loadAll(); S.calc = loadDraft() || newCalc(); S.editId = null; }
      await lanjutApp();
      toast('Offline: memakai data di perangkat. Sinkronisasi berjalan setelah aplikasi dibuka saat online.');
      return;
    }
    if (S.coba) return; // sedang mencoba tanpa akun
    renderLogin('masuk', 'Butuh koneksi internet untuk masuk pertama kali.');
    return;
  }
  sync.pantauAkun(async (user) => {
    if (S.sedangKeluar) return;
    if (!user) sessionStorage.removeItem('pesanToast'); // untuk akun yang tadi masuk: jangan terbawa ke login berikutnya
    if (user) localStorage.setItem(KUNCI_ADA_SESI, '1'); else localStorage.removeItem(KUNCI_ADA_SESI);
    if (S.coba) { if (user) location.reload(); return; } // tidak menutup mode coba, kecuali ada akun yang masuk dari tab lain
    const loginAwal = S.loginAwal;
    S.loginAwal = false;
    if (localStorage.getItem(KUNCI_KELUAR)) { // proses Keluar terputus atau gagal di tengah jalan
      if (user) localStorage.removeItem(KUNCI_KELUAR);
      // gagal lagi: halaman Masuk tetap tampil, tandanya tetap ada, dan diulang saat aplikasi dibuka lagi
      else try { await bersihkanPerangkat(); } catch (e) { console.warn('bersihkan perangkat', e); catatGalat(e); }
    }
    if (!user) {
      const berakhir = !!(await db.kvGet('akunUid')); // pernah masuk & tidak lewat tombol Keluar (mis. password diganti)
      if (berakhir) await db.kvSet(KV_TERKUNCI, true);
      if (S.akunSiap) { location.reload(); return; }
      if (loginAwal && $('#fAuth')) return; // formulirnya sudah tampil, mungkin sedang diisi
      const pesan = sessionStorage.getItem('pesanLogin');
      sessionStorage.removeItem('pesanLogin');
      const sesi = !pesan && berakhir && !(await db.kvGet(KV_PESAN_SESI));
      renderLogin(mode, pesan || (sesi ? 'Sesi Anda sudah berakhir. Silakan masuk lagi.' : ''), { sesi });
      return;
    }
    if (!user.emailVerified) { renderVerifikasi(user); return; }
    lanjutAkun(user);
  });
}

const KUNCI_INGAT_KODE = 'kodeDiingatkan';
/** Kode pemulihan belum disimpan: diingatkan seminggu sekali, tidak menghalangi pekerjaan. */
function ingatkanKode() {
  const { aktif, kodeTersimpan } = sync.infoKunci();
  if (!aktif || kodeTersimpan || !navigator.onLine || !sync.statusSinkron().aktif || $('#sheet-root').children.length) return;
  if (Date.now() - (Number(localStorage.getItem(KUNCI_INGAT_KODE)) || 0) < 7 * 86400000) return;
  localStorage.setItem(KUNCI_INGAT_KODE, String(Date.now()));
  toast('Kode pemulihan belum disimpan. Tanpa kode, data tidak bisa dibuka bila password lupa.', '', { label: 'Buat Kode', fn: () => fitur('kunci').then((m) => m.formKodeBaru()) });
}

const KUNCI_TAWAR_KUNCI = 'kunciDitawarkan';
/** Akun lama yang datanya belum dikunci: lembarnya dibuka sekali, sesudah itu cukup pemberitahuan 2 minggu sekali. */
function tawarkanKunci() {
  if (!sync.bisaDikunci() || !navigator.onLine || S.tanpaServer || S.view || terkunci() || $('#sheet-root').children.length || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  const lalu = Number(localStorage.getItem(KUNCI_TAWAR_KUNCI)) || 0;
  if (Date.now() - lalu < 14 * 86400000) return;
  localStorage.setItem(KUNCI_TAWAR_KUNCI, String(Date.now()));
  const buka = () => fitur('kunci').then((m) => m.formKunciLama());
  if (lalu) toast('Data kerja Anda di server belum dikunci.', '', { label: 'Kunci Data', fn: buka }); else buka();
}

export async function lanjutApp() {
  const pasti = sudahSetuju() || await cariSetuju();
  if (S.sedangKeluar) return;
  if (pasti && !sudahSetuju()) { renderSetujuUlang(); return; }
  catatSetuju();
  if (sync.lihatKodeAwal()) { (await fitur('kunci')).renderKodeAwal(() => lanjutApp()); return; }
  S.bioBisa = await biometrik.tersedia();
  if (await perluPin()) { renderWajibPin(); return; }
  S.diWajibPin = false;
  if (S.pinBa) await db.kvDel(KV_WAJIB_PIN);
  kunciBilaPerlu();
  if (umum()) go(kalkAwal()); // tanpa PIN, nama, dan NIP
  else if (!S.pegawai.length) renderOnboarding(); else { go(kalkAwal()); tanyaIdentitas(); }
  mintaPersisten();
  setTimeout(kirimGalat, 8000); // galat dari sesi sebelumnya, setelah sinkronisasi awal
  const pesanToast = sessionStorage.getItem('pesanToast');
  if (pesanToast) { sessionStorage.removeItem('pesanToast'); toast(pesanToast, 'err', pesanToast.includes('Setelan › Akun') ? { label: 'Buka', fn: () => bukaTujuan('Kode pemulihan') } : undefined); }
  // beri waktu sinkronisasi awal dulu: yang masih tertunda sesudahnya baru diingatkan
  setTimeout(munculkanPengingat, navigator.onLine ? 12000 : 2500);
  setTimeout(ingatkanKode, 6000);
  setTimeout(tawarkanKunci, 6000);
  kabarKebijakan();
}

// ================================================================== BOOT
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  S.installEvt = e;
  window.dispatchEvent(new Event('instalsiap'));
  if (S.view) return;
  if (S.tab === 'setelan') renderSetelan();
  else renderInstallBanner();
});
window.addEventListener('appinstalled', () => { pantauPemasangan(true); });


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

function daftarSW() {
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
    const muat = () => { if (S.sedangKeluar) setTimeout(muat, 500); else location.reload(); }; // Keluar tidak boleh terputus di tengah jalan
    muat();
  });
}

function tutupSplash() {
  const sp = document.getElementById('splash');
  if (!sp) return;
  sp.classList.add('pergi');
  setTimeout(() => sp.remove(), 350);
}

// ------------------------------------------------------------------ galat tak terduga
// Dicatat di perangkat tanpa isi pesannya (pesan galat bisa memuat potongan data): jenis, letak di kode, waktu, versi.
// Dikirim ke server sekali per galat per hari (kirimGalat); ikut juga di Lapor Bug bila "Sertakan info perangkat" tercentang.
const KUNCI_GALAT = 'galatTerakhir';
export const galatTerakhir = () => { try { const g = JSON.parse(localStorage.getItem(KUNCI_GALAT)); return Array.isArray(g) ? g : []; } catch { return []; } };
const simpanGalat = (l) => { try { localStorage.setItem(KUNCI_GALAT, JSON.stringify(l)); } catch { /* penyimpanan penuh */ } };
const samaGalat = (a, b) => a.v === b.v && a.j === b.j && a.l === b.l;
let galatDikirim = false;
/** Kirim galat yang belum terkirim (jenis, letak, versi saja). Gagal = dicoba lagi saat aplikasi dibuka atau galat berikutnya. */
async function kirimGalat() {
  if (galatDikirim || !S.akun || !sudahSetuju() || !navigator.onLine) return;
  const antrean = galatTerakhir().filter((g) => !g.s && g.v && g.j);
  if (!antrean.length) return;
  galatDikirim = true;
  try {
    await sync.laporGalat(antrean.map(({ v, j, l }) => ({ v, j, l: l || '' })));
    simpanGalat(galatTerakhir().map((g) => (antrean.some((x) => samaGalat(x, g)) ? { ...g, s: 1 } : g)));
  } catch { /* tidak boleh mengganggu pengguna */ } finally { galatDikirim = false; }
}
let galatTampil = 0;
/** Catat dan kirim tanpa memberi tahu pengguna. Hasilnya true bila galat Firebase. */
function catatGalat(e) {
  const letak = /([\w-]+\.js):(\d+):\d+/.exec(e?.stack || '');
  const jenis = String(e?.name || 'Error').replace(/[^\w]/g, '').slice(0, 40);
  const g = { t: Date.now(), v: APP_VERSION, j: jenis, l: letak ? `${letak[1]}:${letak[2]}` : '' };
  const firebase = typeof e?.code === 'string'; // galat Firebase di belakang layar sudah punya penanganannya sendiri
  // s = tidak perlu dikirim: sudah terkirim hari ini, atau galat jaringan Firebase
  if (firebase || galatTerakhir().some((x) => x.s && samaGalat(x, g) && g.t - x.t < 864e5)) g.s = 1;
  simpanGalat([g, ...galatTerakhir()].slice(0, 5));
  kirimGalat();
  return firebase;
}
function tangkapGalat(e) {
  if (!e || e.name === 'AbortError' || /ResizeObserver loop/.test(e.message || '')) return;
  if (catatGalat(e)) return;
  if (Date.now() - galatTampil < 30000) return;
  galatTampil = Date.now();
  if (e.name === 'QuotaExceededError') { toast('Penyimpanan perangkat penuh, data terakhir belum tersimpan. Kosongkan ruang lalu simpan lagi.', 'err'); return; }
  toast('Terjadi gangguan. Bila berulang, muat ulang aplikasi atau laporkan.', 'err', { label: 'Laporkan', fn: () => bukaMasukan('bug') });
}
window.addEventListener('error', (e) => tangkapGalat(e.error));
window.addEventListener('unhandledrejection', (e) => tangkapGalat(e.reason));

if (sync.aktif()) setPencatat((...a) => { if (a[0] === 'draft' && umum()) return; sync.catatPerubahan(...a); renderPengingat(); });

async function boot() {
  const t0 = Date.now();
  setTimeout(tutupSplash, 4000); // pengaman bila ada yang macet
  try {
    const stored = await db.kvGet('settings');
    // yang sudah memakai aplikasi sebelum Tampilan ringkas jadi bawaan (v3.16) tetap melihat petunjuk seperti biasa
    S.settings = { ...DEFAULT_SETTINGS, ...(stored ? { kalkRingkas: false, ...stored } : {}), opts: { ...DEFAULT_SETTINGS.opts, ...(stored?.opts || {}) } };
    applyTheme();
    await loadAll();
    if ((S.settings.seedVersi || 0) < SEED_VERSI) {
      // Tambahkan kantor bawaan yang belum ada & lengkapi zona waktu, tanpa menimpa data yang sudah diubah pengguna
      const tulis = [];
      const tersimpan = new Map((await db.all('kantor')).map((k) => [k.id, k]));
      for (const awal of KANTOR_AWAL) {
        const k = tersimpan.get(awal.id);
        if (!k || k._ubah === 0) tulis.push(awal); // belum ada, atau belum pernah diubah pengguna
        else if (!k.tz) tulis.push({ ...k, tz: awal.tz });
      }
      await db.isiLokal('kantor', tulis); // satu transaksi: pembukaan pertama tidak menunggu ratusan kali tulis
      await saveSettings({ seedVersi: SEED_VERSI });
      await loadAll();
    }
    S.calc = loadDraft() || newCalc();
    if (S.editId && !byId(S.sounding, S.editId)) S.editId = null;
    if (sync.aktif()) await bootAkun();
    else await lanjutApp();
    setTimeout(tutupSplash, Math.max(0, 600 - (Date.now() - t0)));
  } catch (e) {
    tutupSplash();
    console.error(e);
    main().innerHTML = `<div class="alert err">Gagal memuat penyimpanan lokal: ${esc(e.message)}. Pastikan browser tidak dalam mode privat.</div>`;
  }
  daftarSW();
  S.notifMati = !!(await db.kvGet(KV_NOTIF_MATI).catch(() => false));
  if ('Notification' in window && Notification.permission === 'granted' && !S.notifMati) daftarkanCekBerkala();
  // modul menu lain dimuat di belakang setelah layar pertama tampil, agar membukanya nanti terasa seketika
  const muatBelakang = () => FITUR_BELAKANG.forEach((n) => fitur(n).catch(() => {}));
  if ('requestIdleCallback' in window) requestIdleCallback(muatBelakang, { timeout: 4000 }); else setTimeout(muatBelakang, 2500);
}
const FITUR_BELAKANG = ['simpan', 'setelan', 'panduan', 'info'];

boot();
pasangSorot();

// untuk pengujian manual dari konsol (hanya di komputer pengembang)
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__app = { S, db, ajakPindah, terimaIdentitas, tanyaIdentitas, hitung, round, go, loadAll, lanjutApp, renderLogin, renderVerifikasi, renderSetelan, renderOnboarding, renderWajibPin, tawarkanBiometrik };
void parseLocal; void formatNpwp;
