// Menu Laporan: pilihan bagian, pencarian, saringan tanggal, dan daftar Sounding serta Laporan BA.
import { bahasa, tr } from './bahasa.js';
import { db } from './db.js';
import { aturPil } from './gerak.js';
import { rencanaSounding } from './samakan.js';
import { kena, polaCari } from './sorot.js';
import * as sync from './sync.js';
import { kodeTampil } from './tautan.js';
import { batasTgl, esc, fmt, isNum, kgm, parseLocal, tglPanjang, waktuPendek } from './util.js';
import { cariPasangan } from './bantuan.js';
import { I } from './ikon.js';
import { $, $$, byId, laptop, main, S, umum } from './inti.js';
import { loadAll } from './data.js';
import {
  bukaBanding, bukaContohLaporan, bukaEkspor, bukaLapForm, bukaLembarContoh, bukaRekap, bukaRekapKapal, fitur, ke, renderLapForm, renderMaster, sinkronSounding,
} from './muat.js';
import { confirmBox, salinTeks, toast } from './lembar.js';
import { animasiMasuk, go, pasangFab, pilihSeg, setTopbar } from './layar.js';
import { newCalc, saveDraft } from './isian.js';
import { antre, bacaDrafLap, batalkanDokumen, buangDrafLap, JENIS_DOK, jenisDok, lanjutkanDrafLap } from './dokumen.js';
import { cetakLaporan, cetakSounding } from './cetak.js';
import { renderPengingat, tandaiTunda } from './tunda.js';
import { mintaPin } from './layar-pin.js';
import { betaTersimpan, daftarBacaanBeta } from './beta-tanda.js';

export const EMPTY_ICON = I.doc;

/** Menu Laporan: tiga bagian, dan di dalamnya jenis laporannya. Namanya sama dengan di lembar Contoh Laporan Jadi (fitur-contoh.js). */
const BAGIAN = {
  sounding: ['Sounding', [['sounding', 'Lap. Hitung', I.tank], ['laporan', 'Lap. BA', I.doc]]],
  draft: ['Draft Survey', [['survei', 'Berat Kapal', I.kapal], ['draft', 'Berat Muatan', I.kotak], ['bacaan', 'Draft Video', I.video]]],
  master: ['Data Master', [['master', '']]],
};
const bagianKini = () => Object.keys(BAGIAN).find((g) => BAGIAN[g][1].some(([k]) => k === S.dataTab));
/** Draft Video (bacaan DraftVision) hanya untuk beta tester. */
const subBagian = (g) => BAGIAN[g][1].filter(([k]) => k !== 'bacaan' || betaTersimpan());
const subTerakhir = {};

export function renderData() {
  if (S.view !== 'lap' && bacaDrafLap()?.terbuka && lanjutkanDrafLap()) S.dataTab = 'laporan'; // kembali ke BA yang sedang diisi
  if (S.view === 'lap') return renderLapForm();
  if (S.dataTab === 'bacaan' && !betaTersimpan()) S.dataTab = 'survei';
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
  renderIsiData()?.catch?.((e) => { console.error('isi data', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
  renderPengingat();
  aturPil();
  if (S.laporan.length || S.sounding.length) fitur('ba').then((m) => m.segarkanSalinan()).catch((e) => console.error('salinan', e));
}

function gantiIsi(arah) {
  S.q = '';
  const tab = S.dataTab;
  const el = $('#isiData');
  const lanjut = () => {
    if (!el.isConnected || S.dataTab !== tab) return; // sudah pindah lagi sebelum Data Master selesai dimuat
    renderSubData();
    animasiMasuk(el, arah);
  };
  const r = renderIsiData();
  if (r?.then) r.then(lanjut, (e) => { console.error('data master', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); }); else lanjut();
}

/** Baris kedua: jenis laporannya. Data Master punya pilihannya sendiri (fitur-master.js). */
function renderSubData() {
  const g = bagianKini(); const sub = subBagian(g);
  subTerakhir[g] = S.dataTab;
  $('#subData').innerHTML = sub.length < 2
    ? ''
    : `<div class="subtab jenis-lap" id="segSub" role="tablist" aria-label="Jenis data">${sub.map(([k, l, ikon]) =>
      `<button type="button" role="tab" data-t="${k}" aria-selected="${k === S.dataTab}"
        class="${k === S.dataTab ? 'active' : ''}"><i>${ikon}</i><span>${l}</span>${S.settings.tampilJumlah
          ? `<small data-tetap data-jumlah="${k}">${S[k]?.length ?? ''}</small>`
          : ''}</button>`).join('')}</div>`;
  const nb = $('#segSub [data-jumlah=bacaan]');
  if (nb) daftarBacaanBeta().then((d) => { nb.textContent = d.length; });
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
  bacaan: ['Cari kapal atau perusahaan…', 'Baca Video', () => fitur('bacaan').then((m) => m.bacaBaru())],
};

/** Isi di bawah pilihan bagian: daftar menurut S.dataTab, atau Data Master. */
function renderIsiData() {
  $('#subtitle').textContent = ''; // diisi lagi oleh tabel Sounding di laptop
  if (S.dataTab === 'master') return renderMaster();
  if (S.dataTab === 'bacaan') return fitur('bacaan').then(async (m) => { await m.muatDaftar(); if (S.tab === 'data' && S.dataTab === 'bacaan' && $('#isiData')) tulisIsi(); });
  tulisIsi();
}
function tulisIsi() {
  const [cari, tambah, buatBaru] = DAFTAR[S.dataTab];
  const adaData = S[S.dataTab].length;
  const draf = S.dataTab === 'laporan' ? bacaDrafLap() : null;
  $('#isiData').innerHTML = `
    ${draf?.lap ? `<div class="j-0-0-12 alert info draf-bar">${I.info}<span class="isi-sisa">Ada Laporan BA yang belum selesai diisi${draf.lap.noBaPfp
      ? ` (<b>${esc(draf.lap.noBaPfp)}</b>)`
      : ''}, terakhir diubah ${esc(new Date(draf.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}.</span>
      <button class="btn sm" id="btnDrafLanjut">Lanjutkan</button><button class="btn sm ghost" id="btnDrafBuang">Buang</button></div>` : ''}
    <div class="cari-rekap"><input class="input search" id="q" type="search" data-sorot="#list" aria-label="Cari tangki, nomor BA, kode cek…" placeholder="${cari}" value="${esc(S.q)}">
      ${adaData && !['survei', 'bacaan'].includes(S.dataTab)
        ? `<button type="button" class="btn secondary" id="btnRekap" aria-label="Rekap Bulanan">${I.table} Rekap</button>`
        : ''}${adaData && S.dataTab !== 'bacaan' ? `<button type="button" class="btn secondary khusus-laptop" id="btnEkspor">${I.table} Ekspor Excel</button>` : ''}</div>
    ${adaData ? htmlSaring(S.saring) : ''}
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
    ? `<button type="button" class="it-kode" data-a="salinKode" data-kode="${kode}" title="Kode cek. Ketuk untuk menyalin"
      aria-label="Salin kode cek"><span data-tetap>${kode}</span><i>${I.copy}</i></button>`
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
  return `<div class="it-tgl${libur}" data-tetap title="${esc(d.toLocaleDateString(loc, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }))}"><small>${esc(hari)}</small><b>${d.getDate()}</b><small>${esc(bln)}</small></div>`;
}

/** Banyaknya desimal tinggi atau suhu satu sounding: menurut pembulatan yang tersimpan bersamanya, bukan setelan sekarang. */
export const desimal = (s, k) => s.opts?.[k] ?? S.settings.opts[k];
/** Jam, tinggi & suhu cairan di kartu sounding: membedakan sounding awal/akhir tangki yang sama sekilas.
 *  Tanggal tidak diulang (sudah di lencana kiri); metode hitung tidak ditampilkan (ada di Laporan Hitung, tetap bisa dicari). */
function ukurSounding(s) {
  const h = s.hasil || {};
  const p = parseLocal(s.waktu);
  const isi = [
    p ? `<span class="jam" title="${esc(waktuPendek(s.waktu, s.tz))}">${I.jam}${p.hh}.${p.mi}</span>` : '',
    isNum(h.tinggiRata) ? `<span>${I.tinggi}${fmt(h.tinggiRata, desimal(s, 'desTinggi'))} mm</span>` : '',
    isNum(h.suhuRata) ? `<span>${I.suhu}${fmt(h.suhuRata, desimal(s, 'desSuhu'))} °C</span>` : '',
  ].filter(Boolean);
  return `<div class="it-ukur">${isi.join('')}</div>`;
}

const cariKode = (v) => (v?.kode ? [kodeTampil(v.kode), v.kode] : []);

/** Belum ada data: tombol ke contoh laporan jadi (js/fitur-contoh.js), sama di semua tab menu Laporan. */
function sisipContoh(el) {
  if (umum() || S.q.trim()) return;
  $('.empty', el).insertAdjacentHTML('beforeend', `<button type="button" class="btn sm secondary" id="btnContohKosong">${I.pdf} Lihat Contoh Laporan Jadi</button>`);
  $('#btnContohKosong', el).onclick = () => bukaContohLaporan(S.dataTab);
}

const SARING = [['semua', 'Semua'], ['hari', 'Hari ini'], ['pekan', '7 hari'], ['bulan', 'Bulan ini'], ['rentang', 'Tanggal']];
export const dalamTgl = (iso, [dari, sampai]) => { const t = String(iso || '').slice(0, 10); return (!dari || t >= dari) && (!sampai || t <= sampai); };

/** "8–22 Des 2026" dalam bahasa aktif; tahun atau bulan yang sama tidak ditulis dua kali. */
function teksRentang(dari, sampai) {
  const f = new Intl.DateTimeFormat({ en: 'en-GB', zh: 'zh-CN' }[bahasa()] || 'id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const [a, b] = [dari, sampai].map((t) => new Date(`${t}T12:00:00Z`));
  if (dari === sampai) return f.format(a);
  return f.formatRange ? f.formatRange(a, b) : `${f.format(a)} – ${f.format(b)}`;
}

/** Rentang yang sedang dipakai: ketuk untuk mengubah, ✕ untuk kembali ke semua tanggal. Kosong bila saringannya bukan rentang. */
const htmlRentang = ({ mode, dari, sampai }) => (mode === 'rentang' && dari ? `<div class="saring-rentang">
    <button type="button" data-ubah-tgl>${I.kalender}<span data-tetap>${esc(teksRentang(dari, sampai || dari))}</span></button>
    <button type="button" class="icon-btn" data-hapus-tgl aria-label="Tampilkan semua tanggal" title="Tampilkan semua tanggal">${I.x}</button></div>` : '');

/** Pil saringan tanggal beserta rentangnya; dipakai daftar Laporan dan Ekspor ke Excel. Dipasang dengan pasangSaring. */
export const htmlSaring = (saring) => `<div class="saring"><div class="saring-pil" role="group" aria-label="Saring menurut tanggal">
    ${SARING.map(([v, l]) => `<button type="button" class="chip" data-saring="${v}" aria-pressed="${saring.mode === v}"${v === 'rentang' ? ' aria-haspopup="dialog"' : ''}>${v === 'rentang' ? I.kalender : ''}${l}</button>`).join('')}</div>
  <div data-rentang>${htmlRentang(saring)}</div></div>`;

/**
 * saring = { mode, dari, sampai } yang diubah di tempat; tanggal() = tanggal data yang bisa tampil (untuk titik dan jumlahnya di kalender);
 * tombol(n) = tulisan tombol kalender; berubah() dipanggil sesudah saringannya berganti. Mengembalikan fungsi untuk memilih saringan dari luar.
 */
export function pasangSaring(el, saring, { tanggal, tombol, berubah }) {
  const setel = (baru) => {
    Object.assign(saring, baru);
    $$('[data-saring]', el).forEach((x) => x.setAttribute('aria-pressed', x.dataset.saring === saring.mode));
    $('[data-rentang]', el).innerHTML = htmlRentang(saring);
    berubah();
  };
  const semua = () => { setel({ mode: 'semua', dari: '', sampai: '' }); $('[data-saring=semua]', el).focus({ preventScroll: true }); };
  const kalender = async () => {
    try {
      const [m, tgl] = await Promise.all([fitur('kalender'), tanggal()]);
      if (!el.isConnected || $('#sheet-root .kal')) return; // sudah pindah layar, atau diketuk dua kali
      m.bukaKalender({
        dari: saring.dari, sampai: saring.sampai, tanggal: tgl, tombol,
        pakai: (dari, sampai) => setel({ mode: 'rentang', dari, sampai }),
        hapus: saring.mode === 'rentang' ? semua : undefined,
      });
    } catch (e) { console.error('kalender', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); }
  };
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.saring === 'rentang' || 'ubahTgl' in b.dataset) kalender();
    else if ('hapusTgl' in b.dataset) semua();
    else if (b.dataset.saring) setel({ mode: b.dataset.saring });
  };
  return setel;
}

/** Tanggal data di daftar yang sedang terbuka, sesudah kata pencarian: jumlah di tombol kalender sama dengan yang nanti tampil. */
async function tanggalDaftar() {
  if (['draft', 'survei'].includes(S.dataTab)) return (await fitur('lapdraft')).tanggalCocok(S.dataTab);
  if (S.dataTab === 'bacaan') return (await fitur('bacaan')).tanggalCocok();
  const isi = ISI_DAFTAR[S.dataTab === 'sounding' ? 'sounding' : 'laporan'];
  const q = S.q.trim().toLowerCase();
  return isi.semua().filter((x) => !q || cocokCari(q, isi.teks(x))).map(isi.waktu);
}

let setelSaring = null;
function pasangSaringTgl() {
  const el = $('#isiData .saring');
  setelSaring = el && pasangSaring(el, S.saring, { tanggal: tanggalDaftar, tombol: (n) => (n ? `Tampilkan ${n} data` : 'Tampilkan'), berubah: renderList });
}

/** Daftar kosong padahal datanya ada: sebutkan penyebabnya dan beri jalan keluarnya. */
export function tulisTakKetemu(el, tersaring) {
  el.innerHTML = `<div class="empty">${EMPTY_ICON}<p>${tersaring
    ? 'Tidak ada data yang cocok pada tanggal ini.'
    : 'Tidak ada hasil pencarian.'}</p>${tersaring ? '<button type="button" class="btn sm ghost" id="btnSemuaTgl">Tampilkan semua tanggal</button>' : ''}</div>`;
  $('#btnSemuaTgl')?.addEventListener('click', () => setelSaring?.({ mode: 'semua' }));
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

/** Daftar Draft Survey ada di fitur-lapdraft.js, dimuat saat dibuka; hasilnya diabaikan bila sementara itu daftarnya sudah berganti. */
function daftarDraft(el, batas, tersaring) {
  const giliran = el._giliran;
  fitur('lapdraft').then((m) => { if (el.isConnected && giliran === el._giliran) m.daftar(el, S.dataTab, batas, tersaring); })
    .catch((e) => { console.error('draft', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
}

/** Teks yang ikut dicari untuk satu sounding. */
const teksSounding = (s) => [
  'Tangki', tr('Tangki'), s.noTangki, s.namaKapal, s.isiTangki, s.input.metode, s.perusahaan?.nama, s.lokasi, s.pegawai?.nama,
  s.penggunaJasa?.nama, waktuPendek(s.waktu, s.tz), tglPanjang(s.waktu), cariMassa(s.hasil.massaMT), cariKode(s.verifikasi),
];

/** Teks yang ikut dicari untuk satu Laporan BA. */
const teksLaporan = (r) => [
  r.noBaPfp || `Menunggu nomor BA ${tr('Menunggu nomor BA')}`, tr('Tangki'), tr(tglPanjang(r.tglBaPfp)), r.noBaPcb, r.form3d,
  jenisDok(r) === '3d' ? '' : JENIS_DOK[jenisDok(r)], r.produk, r.sarkut, 'Tangki', r.pairs.map((p) => (p.awal || p.akhir)?.noTangki),
  (r.pairs[0].awal || r.pairs[0].akhir)?.perusahaan?.nama, tglPanjang(r.tglBaPfp), waktuPendek(r.tglBaPfp).slice(0, 10), cariMassa(r.totalMT),
  cariKode(r.verifikasi),
];

/** Data kiriman rekan (fitur-bagi.js): asalnya ditulis di kartu dan panel. */
export const htmlDiterima = (r) => (r.diterima ? `<div class="it-dari">${I.share}<span>Kiriman dari</span> <span data-tetap>${esc(r.diterima.dari || '-')}</span></div>` : '');

/** Laporan BA yang memakai sounding ini. */
export const baDari = (id) => S.laporan.find((r) => r.pairs.some((p) => p.awalId === id || p.akhirId === id));
/** Form Laporan BA dengan sounding ini sudah terpilih, beserta pasangannya bila ada. */
export function buatBa(s) {
  const awal = cariPasangan(s, S.sounding, S.laporan);
  S.dataTab = 'laporan';
  return bukaLapForm(null, [awal ? { awalId: awal.id, akhirId: s.id } : { awalId: s.id, akhirId: '' }]);
}
/** Tombol bergambar mata: melihat laporan satu hasil ukur. Kode cek yang usang: laporannya perlu dicetak ulang, jadi namanya ikut berganti. */
export const tombolMata = (a, x, nama) => {
  const teks = x.verifikasi?.usang ? 'Cetak Ulang' : nama;
  return `<button class="icon-btn" data-a="${a}" data-id="${esc(x.id)}" title="${teks}" aria-label="${teks}">${I.eye}</button>`;
};

const kartuSounding = (s) => `
      <div class="item" data-id="${s.id}"><div class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></div>
        <div class="item-head ada-tgl">${lencanaTgl(s.waktu)}
          <div><div class="item-title">Tangki ${esc(s.noTangki)}</div>
            <div class="it-pt">${s.namaKapal ? `<span data-tetap>${esc(s.namaKapal)}</span> · <span>${esc(s.isiTangki || '')}</span>` : esc(s.perusahaan?.nama || '-')}</div></div>
          <div class="item-value">${kgm(s.hasil.massaMT)} KGM${htmlKode(s.verifikasi)}</div>
        </div>
        ${ukurSounding(s)}${htmlDiterima(s)}${barisCocok([
          ['Lokasi', s.lokasi], ['Petugas', s.pegawai?.nama], ['Pengguna Jasa', s.penggunaJasa?.nama],
          ['Perusahaan', s.namaKapal && s.perusahaan?.nama], ['Metode', s.input.metode],
        ])}
        <div class="item-actions">
          ${s.input.objek === 'kapal' ? `<button class="btn sm secondary" data-a="rekapS" data-id="${s.id}">${I.kapal} Rekap Tangki</button>${tombolMata('pdfS', s, 'Lihat Laporan Hitung')}`
            : `${umum() ? '' : baDari(s.id) ? `<button class="btn sm secondary" data-a="baS" data-id="${esc(s.id)}">${I.doc} Lihat BA</button>`
              : `<button class="btn sm secondary" data-a="baS" data-id="${esc(s.id)}">${I.docPlus} Buat Laporan</button>`}${umum()
              ? `<button class="btn sm secondary" data-a="pdfS" data-id="${s.id}">${I.eye} Laporan Hitung</button>`
              : tombolMata('pdfS', s, 'Lihat Laporan Hitung')}<button class="icon-btn${s.contoh ? ' lc-ada' : ''}" data-a="contohS" data-id="${s.id}" title="Pengambilan Contoh"
              aria-label="Pengambilan Contoh">${I.flask}</button>`}
          <button class="icon-btn" data-a="editS" data-id="${s.id}" title="Edit" aria-label="Edit">${I.edit}</button>
          <button class="icon-btn danger" data-a="delS" data-id="${s.id}" title="Hapus" aria-label="Hapus">${I.trash}</button>
        </div>
      </div>`;

function kartuLaporan(r) {
  const s0 = r.pairs[0].awal || r.pairs[0].akhir;
  const semua = [...new Set(r.pairs.map((p) => (p.awal || p.akhir)?.noTangki).filter(Boolean))];
  const tangki = semua.slice(0, 3).join(', ') + (semua.length > 3 ? ` +${semua.length - 3}` : '');
  return `<div class="item" data-id="${r.id}"><div class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></div>
    <div class="item-title item-nomor">${r.noBaPfp ? esc(r.noBaPfp).replace(/-/g, '\u2011').replace('/', '/<wbr>') : '<span class="badge badge-tunggu">Menunggu nomor BA</span>'}</div>
    <div class="item-head ada-tgl">${lencanaTgl(r.tglBaPfp)}
      <div><div class="it-pt">${esc(s0?.perusahaan?.nama || '-')}</div></div>
      <div class="item-value">${kgm(r.totalMT)} KGM${htmlKode(r.verifikasi)}</div>
    </div>
    <div class="it-rinci">${barisMeta(I.tank, `Tangki ${esc(tangki)}`)}${barisMeta(
      I.kotak, esc(r.produk || ''), 'kuat'
    )}${barisMeta(I.kapal, esc(r.sarkut || ''), 'kapal')}</div>${htmlDiterima(r)}${barisCocok([
      ['Nomor BA-PCB', r.noBaPcb], [jenisDok(r) === '3d' ? 'Form 3D' : JENIS_DOK[jenisDok(r)], r.form3d], ['Tangki', semua.slice(3).join(', ')],
    ])}
    <div class="item-actions">
      <button class="btn sm secondary" data-a="pdfL" data-id="${r.id}">${I.pdf} ${r.verifikasi?.usang ? 'Cetak Ulang' : 'Cetak PDF BA'}</button>
      <button class="icon-btn" data-a="bandingL" data-id="${r.id}" title="Bandingkan Jumlah" aria-label="Bandingkan Jumlah">${I.timbang}</button>
      ${r.diterima ? '' : `<button class="icon-btn" data-a="editL" data-id="${r.id}" title="Edit" aria-label="Edit">${I.edit}</button>`}
      <button class="icon-btn danger" data-a="delL" data-id="${r.id}" title="Hapus" aria-label="Hapus">${I.trash}</button>
    </div></div>`;
}

/** Yang berbeda antara daftar Sounding dan daftar Laporan BA. */
const ISI_DAFTAR = {
  sounding: {
    semua: () => S.sounding, waktu: (s) => s.waktu, teks: teksSounding, kartu: kartuSounding,
    kosong: () => `<p${ke('Kalkulator Sounding')}>Belum ada data sounding.<br>Hitung dan simpan dari menu <b>Sounding</b>.</p>`,
  },
  laporan: {
    semua: () => S.laporan, waktu: (r) => r.tglBaPfp, teks: teksLaporan, kartu: kartuLaporan,
    kosong: () => '<p>Belum ada laporan BA.<br>Buat dari minimal satu pasangan sounding awal & akhir.</p>',
  },
};

export function renderList() {
  const batas = batasTgl(S.saring);
  const tersaring = batas.some(Boolean);
  const q = S.q.trim().toLowerCase();
  const el = $('#list');
  el._giliran = (el._giliran || 0) + 1;
  el._pantau?.disconnect(); // daftar lama berhenti menambah kartu (lihat kartuBertahap)
  if (['draft', 'survei'].includes(S.dataTab)) return daftarDraft(el, batas, tersaring);
  if (S.dataTab === 'bacaan') { fitur('bacaan').then((m) => { if (el.isConnected) m.daftar(el, batas, tersaring); }); return undefined; }
  const isi = ISI_DAFTAR[S.dataTab === 'sounding' ? 'sounding' : 'laporan'];
  const semua = isi.semua();
  const list = semua.filter((x) => dalamTgl(isi.waktu(x), batas) && (!q || cocokCari(q, isi.teks(x))));
  if (!list.length) {
    if (semua.length) return tulisTakKetemu(el, tersaring);
    el.innerHTML = `<div class="empty">${EMPTY_ICON}${isi.kosong()}</div>`;
    sisipContoh(el);
    return;
  }
  if (laptop()) tabel(el, list, semua.length);
  else kartuBertahap(el, infoSaring(list.length, semua.length, tersaring), list, isi.kartu);
  tandaiTunda();
  el.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (b) AKSI[b.dataset.a]?.(b.dataset.id, b);
  };
}

/** Tombol di tiap kartu atau baris, menurut data-a. */
const AKSI = {
  salinKode: (id, b) => salinKode(b.dataset.kode, b),
  pdfS: (id) => cetakSounding(id),
  baS: (id) => { const ba = baDari(id); return ba ? cetakLaporan(ba.id) : buatBa(byId(S.sounding, id)); },
  contohS: (id) => bukaLembarContoh(id),
  rekapS: (id) => bukaRekapKapal(id),
  editS: (id) => editSounding(id),
  delS: (id) => hapusSounding(id),
  pdfL: (id) => cetakLaporan(id),
  bandingL: (id) => bukaBanding('laporan', id),
  editL: (id) => bukaLapForm(byId(S.laporan, id)),
  delL: (id) => hapusLaporan(id),
};

async function editSounding(id) {
  if (rencanaSounding(byId(S.sounding, id)).baru && !(await sinkronSounding(id))) return; // data di Data Master berubah: tawarkan dulu
  const s = byId(S.sounding, id);
  S.calc = { ...newCalc(), ...structuredClone(s.raw || {}) }; // salinan: t dan s berupa larik, tanpa ini ketikan langsung mengubah data tersimpan
  S.editId = id;
  saveDraft();
  go('hitung');
}

async function hapusSounding(id) {
  const s = byId(S.sounding, id);
  const dipakai = S.laporan.some((r) => r.pairs.some((p) => p.awalId === id || p.akhirId === id));
  const akibat = [s.verifikasi?.kode && !s.verifikasi.lain && ['bahaya', 'QR pada Laporan Hitung yang sudah dicetak menjadi <b>DIBATALKAN</b>'],
    dipakai && ['aman', 'Laporan BA yang memakai data ini tidak berubah karena menyimpan salinannya']].filter(Boolean);
  if (await confirmBox('Hapus sounding ini?', {
    ok: 'Hapus', danger: true, title: 'Hapus Sounding', ikon: I.trash, akibat,
    objek: [`Tangki ${s.noTangki}`, `${waktuPendek(s.waktu, s.tz)} · ${kgm(s.hasil.massaMT)} KGM`],
  })) {
    batalkanDokumen(s, 'Data sounding dihapus oleh petugas');
    await db.del('sounding', id); await loadAll(); renderData(); toast('Data dihapus');
  }
}

async function hapusLaporan(id) {
  const r = byId(S.laporan, id);
  const pusat = r.penomoran?.mode === 'pusat' && (r.noBaPfp || r.noBaPcb);
  const akibat = [r.verifikasi?.kode && !r.verifikasi.lain && ['bahaya', 'QR pada BA yang sudah dicetak menjadi <b>DIBATALKAN</b>'],
    pusat && ['bahaya', 'Nomor BA dicatat <b>BATAL</b> di register pusat dan tidak dipakai lagi'],
    ['aman', 'Data sounding yang dipakai laporan ini tidak ikut terhapus']].filter(Boolean);
  if (await confirmBox('Hapus Laporan BA ini?', {
    ok: 'Hapus', danger: true, title: 'Hapus Laporan BA', ikon: I.trash, akibat,
    objek: [r.noBaPfp || 'Belum bernomor', `${waktuPendek(r.tglBaPfp).slice(0, 10)} · ${kgm(r.totalMT)} KGM`],
  }) && await mintaPin('menghapus laporan BA')) {
    batalkanDokumen(r, 'Laporan BA dihapus oleh petugas');
    if (pusat) for (const j of ['pfp', 'pcb']) if (r.penomoran[j]?.n) antre({ jenis: 'nomor', seri: r.penomoran[j].seri, n: r.penomoran[j].n, alasan: 'Laporan BA dihapus oleh petugas' });
    await db.del('laporan', id); await loadAll(); renderData(); toast('Laporan dihapus');
  }
}

/** Kartu di tab Laporan digambar ulang di tempat (juga saat ada lembar terbuka di atasnya); posisi gulir tetap. */
export function gambarUlangDaftar() {
  if (S.tab !== 'data' || S.view || !$('#list') || !DAFTAR[S.dataTab]) return;
  const y = scrollY;
  renderList();
  window.scrollTo({ top: y, behavior: 'instant' });
}
