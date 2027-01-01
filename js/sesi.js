// Masuk, membuka aplikasi, dan keluar akun, termasuk sesi yang dikeluarkan dari perangkat lain dan sisa mode coba.
import { adaBacaanBeta } from './beta-tanda.js';
import * as biometrik from './biometrik.js';
import { db, mintaPersisten, STORES } from './db.js';
import { sinkronKembali } from './gerak.js';
import * as sync from './sync.js';
import { I } from './ikon.js';
import { $, byId, kalkAwal, KV_UMUM, S, terkunci, umum } from './inti.js';
import {
  adopsiDataLokal, draftLokal, hapusDataLokal, isianBelumDisimpan, KUNCI_DRAF_SURVEI, loadAll, pecahDraftLama, pulihkanKunci, samaSeed,
  saveSettings,
} from './data.js';
import { bukaTerima, bukaTujuan, fitur, muatMenu, renderLogin, renderOnboarding, renderSetujuUlang, renderVerifikasi, siapkanMenu } from './muat.js';
import { confirmBox, toast } from './lembar.js';
import { applyTheme, gantiBahasa, go, renderMemuat } from './layar.js';
import { CALC_KEY, loadDraft, newCalc } from './isian.js';
import { prosesServer } from './dokumen.js';
import { munculkanPengingat } from './tunda.js';
import { KUNCI_WAJIB, kunciBilaPerlu, KV_WAJIB_PIN, perluPin, renderWajibGanti, renderWajibPin } from './layar-pin.js';
import { batalSetujuDaftar, cariSetuju, catatSetuju, kabarKebijakan, sudahSetuju } from './setuju.js';
import { cobaSambungLagi, mulaiSinkron, periksaData, tanyaIdentitas } from './sambungan.js';
import { catatGalat, kirimGalat } from './galat.js';
import { tutupSplash } from './app.js';

/**
 * Sesi ini dikeluarkan dari perangkat lain. Data di perangkat dihapus; bila masih ada perubahan yang belum terkirim,
 * datanya disimpan tetapi tidak bisa dibuka sampai akun yang sama masuk lagi (lihat KV_TERKUNCI).
 */
export async function dikeluarkan() {
  if (S.sedangKeluar) return;
  S.sedangKeluar = true;
  renderMemuat('Akun dikeluarkan dari perangkat lain…');
  $('#sheet-root').replaceChildren();
  await db.kvSet(KV_TERKUNCI, true);
  const simpan = sync.adaBelumTerkirim();
  await sync.keluar({ paksa: true });
  if (!simpan) { await hapusDataLokal(); await db.kvDel('akunUid'); await db.kvDel(KV_TERKUNCI); }
  sessionStorage.setItem('pesanLogin', `Anda dikeluarkan dari perangkat lain atau password telah diganti. Silakan masuk lagi.${simpan
    ? ' Perubahan yang belum terkirim masih tersimpan dan akan dikirim setelah akun yang sama masuk.'
    : ''}`);
  location.reload();
}

/** Sesi berakhir tanpa tombol Keluar: data lokal tidak boleh dibuka sebelum masuk lagi. */
const KV_TERKUNCI = 'terkunci';
export const KV_PESAN_SESI = 'pesanSesiDitutup';

/** Ditandai selama proses Keluar: bila halaman terlanjur dimuat ulang di tengah jalan, boot menyelesaikannya. */
const KUNCI_KELUAR = 'sedangKeluar';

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

export async function masukAkun(user) {
  if (S.akunSiap && S.akun?.uid === user.uid) return;
  renderMemuat('Menyinkronkan data…');
  muatMenu('hitung').catch(() => {}); // kalkulatornya disiapkan selagi data disinkronkan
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
export async function lanjutMasuk() {
  const giliran = S.giliranMasuk = (S.giliranMasuk || 0) + 1;
  if (await mulaiSinkron() && giliran === S.giliranMasuk && !S.akunDitolak) await bukaAkun();
}

/** Buka aplikasi setelah data awal siap. Tidak berbuat apa-apa bila sudah terbuka. */
export async function bukaAkun() {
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
    && !(await confirmBox(
      'Server sedang menolak sinkronisasi. Perubahan yang belum terkirim akan HILANG bila Anda keluar sekarang. Sebaiknya coba jaringan lain dulu.',
      { ok: 'Tetap keluar', danger: true }
    ))) return;
  // draft survey yang tidak ada di cloud ditanyakan tersendiri, juga bila keluar tanpa pertanyaan biasa
  if (!draftLokal()) await sync.tungguTerkirim();
  const belum = new Set(sync.belumTerkirim().filter((x) => x.store === 'draft').map((x) => x.id));
  const semua = await db.all('draft');
  const tersimpan = semua.filter((d) => draftLokal() || belum.has(d.id));
  let sisa = null;
  try { sisa = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); } catch { /* rusak */ }
  if (tersimpan.length && !(await confirmBox(
    `${tersimpan.length} draft survey hanya tersimpan di perangkat ini dan akan HILANG bila Anda keluar. Cetak PDF-nya dulu.`,
    { ok: 'Tetap keluar', danger: true, title: 'Draft Survey Belum Dicadangkan' }
  ))) return;
  if (isianBelumDisimpan(sisa, semua)) {
    const jawab = await confirmBox(
      'Ada isian Draft Survey yang belum disimpan. Isian itu akan HILANG bila Anda keluar.',
      { ok: 'Tetap keluar', danger: true, title: 'Isian Belum Disimpan', lain: bisaBuka ? 'Buka Isian' : '' }
    );
    if (jawab === 'lain') (await fitur('draft')).bukaSisa();
    if (jawab !== true) return;
  }
  if (await adaBacaanBeta() && !(await confirmBox(
    'Bacaan DraftVision yang Anda simpan hanya ada di perangkat ini dan akan HILANG bila Anda keluar. Unduh Excel-nya dulu bila masih perlu.',
    { ok: 'Tetap keluar', danger: true, title: 'Bacaan DraftVision Akan Hilang' }
  ))) return;
  if (!tanpaTanya && !(await confirmBox(
    'Keluar dari akun? Demi keamanan, data di perangkat ini akan dihapus. Data Anda tetap aman di cloud dan muncul kembali saat masuk lagi.',
    { ok: 'Keluar', title: 'Keluar', ikon: I.keluar }
  ))) return;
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
    if (!(await confirmBox(
      `Masih ada ${n} perubahan yang belum terkirim karena perangkat offline. Jika keluar sekarang, perubahan tersebut HILANG. Sebaiknya sambungkan internet dulu.`,
      { ok: 'Tetap keluar', danger: true }
    ))) { localStorage.removeItem(KUNCI_KELUAR); return; }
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

export async function bootAkun() {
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
  if (!sync.bisaDikunci() || !navigator.onLine || S.tanpaServer || S.view || terkunci() || $('#sheet-root').children.length
    || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  const lalu = Number(localStorage.getItem(KUNCI_TAWAR_KUNCI)) || 0;
  if (Date.now() - lalu < 14 * 86400000) return;
  localStorage.setItem(KUNCI_TAWAR_KUNCI, String(Date.now()));
  const buka = () => fitur('kunci').then((m) => m.formKunciLama());
  if (lalu) toast('Data kerja Anda di server belum dikunci.', '', { label: 'Kunci Data', fn: buka }); else buka();
}

// Tautan data dari rekan (#terima=KODE): diingat dulu karena penerimanya mungkin harus masuk akun atau mengisi profil lebih dulu.
const KUNCI_TERIMA = 'terimaKode';
function catatKiriman() {
  const kode = /^#terima=([A-Za-z0-9-]{12,20})$/.exec(location.hash)?.[1];
  if (!kode) return;
  sessionStorage.setItem(KUNCI_TERIMA, kode);
  history.replaceState(history.state, '', location.pathname + location.search);
}
catatKiriman();
window.addEventListener('hashchange', () => { catatKiriman(); if (S.tab && !S.diWajibPin) bukaKiriman(); });
export function bukaKiriman() {
  const kode = sessionStorage.getItem(KUNCI_TERIMA);
  if (!kode || (!umum() && (!S.pegawai.length || S.diOnboarding))) return; // profil belum diisi: dibuka sesudahnya (fitur-masuk.js)
  sessionStorage.removeItem(KUNCI_TERIMA);
  bukaTerima(kode.toUpperCase().replace(/-/g, ''));
}

/** Layar pertama sesudah aplikasi terbuka. Kembali dari halaman DraftVision yang dibuka dari Data Master: pulang ke daftarnya. */
function bukaAwal() {
  const asal = sessionStorage.getItem('kembaliKe');
  sessionStorage.removeItem('kembaliKe');
  if (asal !== 'bacaan') { go(kalkAwal()); return; }
  S.dataTab = 'master'; S.masterTab = 'bacaan';
  go('data');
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
  else if (!S.pegawai.length || await Promise.race([periksaData(), new Promise((ok) => { setTimeout(ok, 5000); })])) { S.diOnboarding = true; renderOnboarding().then(siapkanMenu); } else { bukaAwal(); tanyaIdentitas(); }
  bukaKiriman();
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
