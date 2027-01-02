// Login (Firebase Authentication) & sinkronisasi data (Cloud Firestore).
//
// Prinsip: aplikasi tetap membaca/menulis IndexedDB lokal (cepat & offline). Saat pengguna masuk,
// setiap perubahan lokal dikirim ke Firestore, dan perubahan dari perangkat lain diterapkan ke lokal.
// Konflik diselesaikan "yang terakhir diubah menang" memakai _ubah (milidetik, selalu naik per rekaman: waktuUbah di db.js).
//
// Struktur Firestore:  users/{uid}/{store}/{id}  = { j: JSON rekaman | null, u: _ubah, h: true bila dihapus }
//                      users/{uid}/meta/setelan  = { j: JSON setelan bersama, u: waktu ubah }
//                      users/{uid}/meta/pin      = { j: JSON sidik PIN (lihat pin.js), u: waktu ubah }
//                      users/{uid}/meta/identitas = { j: JSON { id, nama, nip, … } pemilik akun, u } (sekali tulis, lihat identitas.js)
//                      users/{uid}/meta/persetujuan = { j: JSON { v: versi kebijakan, t: waktu disetujui }, u }
//                      users/{uid}/meta/kunci    = kunci data yang terbungkus (lihat kunci.js); bila ada, semua `j` di atas kecuali persetujuan & perangkat terkunci
//                      users/{uid}/meta/sesi     = { u: batas waktu login (detik); sesi yang login sebelumnya harus keluar }
//                      users/{uid}/meta/perangkat_{id} = { j: JSON { n: nama, a: waktu login (detik) }, u: terakhir dibuka }
import { FIREBASE_CONFIG } from './firebase-config.js';
import { db, STORES, setKaitSinkron } from './db.js';
import * as K from './kunci.js';
import { CDN, pasangAppCheck, kepalaAppCheck, tandaAppCheck } from './appcheck.js';
export { tandaAppCheck } from './appcheck.js';

/** Kunci setelan yang ikut disinkronkan (sisanya khusus perangkat, mis. tema). */
// jenisBarang dan kapal: data master kecil, ikut setelan agar tidak perlu koleksi baru di Firebase
export const KUNCI_SETELAN_SINKRON = ['profilId', 'opts', 'jenisBarangDiBa', 'counters', 'jenisBarang', 'kapal'];

let fb = null;          // { auth, fs, A, F }
let lepas = [];         // fungsi berhenti-dengar onSnapshot
let uidAktif = null;
let tertunda = 0;       // jumlah tulisan yang belum dikonfirmasi server
let onStatus = () => {};

export const aktif = () => !!FIREBASE_CONFIG;
export const siap = () => !!fb;

/** Muat SDK Firebase dari CDN (di-cache service worker setelah pertama kali). Boleh dipanggil berkali-kali; gagal = bisa dicoba lagi. */
let sedangMuat = null;
export const muat = () => (sedangMuat ||= muatSdk().catch((e) => { sedangMuat = null; throw e; }));
async function muatSdk() {
  const [appM, A, F] = await Promise.all([
    import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js'),
  ]).catch((e) => { throw Object.assign(new Error('SDK Firebase gagal dimuat', { cause: e }), { code: 'auth/network-request-failed' }); });
  // tanpa popupRedirectResolver di sini: skrip apis.google.com untuk login Google baru dimuat saat tombolnya diketuk
  const app = appM.initializeApp(FIREBASE_CONFIG);
  await pasangAppCheck(app); // sebelum Auth & Firestore, agar permintaan pertamanya sudah bertanda
  const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
  auth.languageCode = 'id';
  // sisa keluar akun yang belum selesai dibersihkan: bila masih tertahan, sesi ini memakai memori saja
  const cacheSiap = !localStorage.getItem(KUNCI_BERSIH) || await hapusSisaCache();
  const fs = F.initializeFirestore(app, {
    localCache: cacheSiap ? F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) : F.memoryLocalCache(),
  });
  fb = { auth, fs, A, F };
  return fb;
}

const KUNCI_BERSIH = 'bersihkanCloud';
/**
 * Hapus sisa cache Firestore SEBELUM Firestore dinyalakan. Jangan memakai clearIndexedDbPersistence di sini: bila tertahan
 * tab/aplikasi lain, antrean Firestore ikut macet dan semua baca/tulis ke server tidak pernah dijawab (bug 3.3.0: PIN tidak bisa dibuat).
 * Resolve false bila belum terhapus dalam batas waktu; basis data itu jangan dibuka dulu pada sesi ini.
 */
export function hapusSisaCache(ms = 2500) {
  const nama = `firestore/[DEFAULT]/${FIREBASE_CONFIG.projectId}/main`;
  const hapus = new Promise((res) => {
    const q = indexedDB.deleteDatabase(nama);
    q.onsuccess = () => { localStorage.removeItem(KUNCI_BERSIH); res(true); };
    q.onerror = () => res(false);
  });
  return Promise.race([hapus, jeda(ms).then(() => false)]);
}
/**
 * Hapus salinan data Firestore di perangkat. Dibatasi 2,5 detik: browser bisa menahan penghapusan selama masih ada tab lain
 * yang terbuka, dan keluar akun tidak boleh ikut tertahan. Yang belum sempat terhapus diulang saat aplikasi dibuka lagi (muat()).
 */
async function bersihkanCache() {
  localStorage.setItem(KUNCI_BERSIH, '1');
  const hapus = async () => {
    await fb.F.terminate(fb.fs);
    await fb.F.clearIndexedDbPersistence(fb.fs);
    localStorage.removeItem(KUNCI_BERSIH);
  };
  await Promise.race([hapus().catch((e) => console.warn('bersihkan cache', e)), jeda(2500)]);
}

// ------------------------------------------------------------------ akun
export const pantauAkun = (cb) => fb.A.onAuthStateChanged(fb.auth, (u) => {
  // email dinas lewat Google sedang ditolak (masukGoogle): jangan sempat masuk, dan layar login tidak digambar ulang
  if (tolakDinas || (googleJalan && u && emailDinas(u.email) && u.providerData.some((p) => p.providerId === 'google.com'))) return;
  cb(u);
});
export const pengguna = () => fb?.auth.currentUser || null;

// Login Google (khusus akun Umum): jendela pilih akun Google (popup; di aplikasi terpasang Android terbuka sebagai tab Chrome).
// Harus dipanggil langsung dari ketukan tombol, tanpa await sebelumnya, agar popup tidak diblokir browser.
const penyediaGoogle = () => {
  const p = new fb.A.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
};
let googleJalan = false;
let tolakDinas = false;
/** Email dinas ditolak: Pegawai wajib email + password. Akun yang baru terbentuk karenanya dihapus lagi. */
export async function masukGoogle() {
  // jendela Google harus dibuka langsung dari ketukan, jadi tidak bisa menunggu SDK di sini
  if (!fb) throw sedangMuat ? new Error('Login Google sedang disiapkan. Ketuk sekali lagi.') : Object.assign(new Error('Offline'), { code: 'auth/network-request-failed' });
  googleJalan = true;
  try {
    const cred = await fb.A.signInWithPopup(fb.auth, penyediaGoogle(), fb.A.browserPopupRedirectResolver);
    if (!emailDinas(cred.user.email)) return;
    tolakDinas = true;
    if (fb.A.getAdditionalUserInfo(cred)?.isNewUser) await fb.A.deleteUser(cred.user).catch((e) => console.warn('hapus akun Google dinas', e));
    if (fb.auth.currentUser) await fb.A.signOut(fb.auth);
    await jeda(0); // kabar keluar dari SDK datang sesaat kemudian
    throw new Error('Email dinas @kemenkeu.go.id tidak bisa lewat Google. Gunakan email dan password sebagai akun Pegawai.');
  } finally { googleJalan = false; tolakDinas = false; }
}
/** Akun ini bisa masuk memakai password (bukan hanya Google)? */
export const punyaPassword = () => !!fb?.auth.currentUser?.providerData.some((p) => p.providerId === 'password');
/** Ketukan yang dibatalkan pengguna (jendela Google ditutup): tidak perlu pesan galat. */
export const dibatalkan = (e) => ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(e?.code);
/**
 * Konfirmasi identitas untuk tindakan penting: dengan password, atau memilih ulang akun Google bila akun Umum tidak punya password.
 */
export async function konfirmasiAkun(pw, opsi) {
  if (punyaPassword() || emailDinas(pengguna()?.email)) return cekPasswordAkun(pw, opsi);
  try {
    await fb.A.reauthenticateWithPopup(fb.auth.currentUser, penyediaGoogle(), fb.A.browserPopupRedirectResolver);
    return true;
  } catch (e) {
    if (e?.code === 'auth/user-mismatch') throw new Error('Akun Google yang dipilih berbeda dengan akun yang sedang masuk.');
    throw e;
  }
}

/** Email dinas Kemenkeu = akun Pegawai; email lain = akun Umum (tanpa data & laporan). Server memeriksa hal yang sama (firestore.rules). */
export const POLA_DINAS = /^[a-z0-9._%+-]+@kemenkeu\.go\.id$/i;
export const emailDinas = (e) => POLA_DINAS.test(String(e || '').trim());

export async function masuk(email, pw) {
  sandiIngat = pw; // sebelum masuk: pantauAkun() bisa berjalan lebih dulu
  const kirimMasuk = () => fb.A.signInWithEmailAndPassword(fb.auth, email.trim(), pw);
  try { return await kirimMasuk(); } catch (e) {
    if (!gagalSimpanSesi(e)) { sandiIngat = ''; throw e; }
    await jeda(500); // penyimpanan HP sedang lambat: coba sekali lagi
    return kirimMasuk();
  }
}
// Verifikasi email & lupa password memakai kode 6 angka dari Cloud Functions (functions/index.js), bukan tautan Firebase:
// email bertautan ditahan karantina email Kemenkeu.
/** Galat pengiriman kode verifikasi saat mendaftar (akun tetap sudah dibuat), untuk ditampilkan di layar verifikasi. */
export let galatVerifikasi = null;
export async function daftar(email, pw) {
  sandiIngat = pw;
  const cred = await fb.A.createUserWithEmailAndPassword(fb.auth, email.trim(), pw);
  galatVerifikasi = null;
  try { await kirimUlangVerifikasi(); } catch (e) { galatVerifikasi = e; console.warn('kirim kode verifikasi', e); }
  return cred.user;
}
/** Kirim (ulang) kode verifikasi ke email akun yang sedang masuk. */
export const kirimUlangVerifikasi = () => panggil('kirimKodeDinas', {}, { akun: 'baru' });
/** Cocokkan kode verifikasi akun. Benar: token diperbarui agar server langsung melihat email terverifikasi. Hasil { ok, sisa }. */
export async function cekKodeVerifikasi(kode) {
  const h = await panggil('cekKodeDinas', { kode }, { akun: 'baru' });
  if (h.ok) {
    await fb.auth.currentUser.getIdToken(true);
    await fb.A.reload(fb.auth.currentUser);
  }
  return h;
}
/** Minta kode untuk membuat password baru (tanpa login). Selalu berhasil walau email tidak terdaftar. */
export const lupaPassword = (email) => panggil('kirimKodeReset', { email: email.trim().toLowerCase() }, { akun: null });
/** Masukan & Lapor Bug lewat server (functions kirimMasukan), dengan foto opsional { nama, data: base64 }. */
export const kirimMasukan = (d) => panggil('kirimMasukan', d);
/** Periksa kode dari email sebelum password baru diketik. Hasil { ok: true } atau { ok: false, sisa }. Kodenya tetap berlaku. */
export const cekKodeReset = (email, kode) => panggil('cekKodeReset', { email: email.trim().toLowerCase(), kode, hanyaCek: true }, { akun: null });
/** Buat password baru dengan kode dari email; kodenya diperiksa lagi. Hasil sama dengan cekKodeReset. Semua perangkat dikeluarkan. */
export const resetPassword = (email, kode, password) => panggil('cekKodeReset', { email: email.trim().toLowerCase(), kode, password }, { akun: null });
/**
 * Server sudah menjawab, tetapi SDK gagal menyimpan sesi ke IndexedDB perangkat (mis. DB_TIMEOUT: penyimpanan HP lambat;
 * SDK menyerah setelah 2,5 detik tanpa mencoba lagi). Bukan penolakan dari server; token baru tetap terpakai di memori.
 */
const gagalSimpanSesi = (e) => e?.code === 'auth/internal-error' && !!e.customData?.originalError;
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

/** Periksa password akun yang sedang masuk ke server. Resolve false bila benar tetapi sesinya gagal disimpan di perangkat. */
export async function cekPasswordAkun(pw, { salah = 'Password saat ini salah.', coba = 1 } = {}) {
  const user = fb.auth.currentUser;
  for (let i = 1; ; i++) {
    try {
      await fb.A.reauthenticateWithCredential(user, fb.A.EmailAuthProvider.credential(user.email, pw));
      return true;
    } catch (e) {
      if (['auth/invalid-credential', 'auth/wrong-password'].includes(e?.code)) throw new Error(salah);
      if (!gagalSimpanSesi(e)) throw e;
      console.warn('sesi gagal disimpan', e);
      if (i >= coba) return false;
      await jeda(500);
    }
  }
}
/**
 * Ganti password akun yang sedang masuk. Password lama selalu diperiksa ulang ke server (syarat Firebase bila
 * sesi sudah lama, sekaligus mencegah orang lain yang memegang HP mengganti password).
 * Semua perangkat lain ikut dikeluarkan.
 * Resolve { sesi: false bila sesinya gagal disimpan (mungkin diminta masuk lagi), lain: perangkat lain sudah dikeluarkan }.
 */
export async function gantiPassword(lama, baru) {
  const sesi = await tukarPassword(lama, baru);
  // Firebase hanya mencabut token jangka panjang; token yang masih aktif (sampai 1 jam) dihentikan lewat batas sesi
  let lain = true;
  try { await keluarkanPerangkatLain(); } catch (e) { lain = false; console.warn('keluarkan perangkat lain', e); }
  return { sesi, lain };
}
async function tukarPassword(lama, baru) {
  await cekPasswordAkun(lama);
  const selesaiBungkus = await siapkanBungkusBaru(lama, baru);
  try {
    await fb.A.updatePassword(fb.auth.currentUser, baru);
    await selesaiBungkus();
    return true;
  } catch (e) {
    if (!gagalSimpanSesi(e)) throw e;
  }
  // server kemungkinan besar sudah mengganti: pastikan dengan password baru, sekaligus menyimpan ulang sesinya
  const BELUM = 'Password belum berhasil diganti. Silakan coba lagi.';
  try {
    const sesi = await cekPasswordAkun(baru, { salah: BELUM, coba: 3 });
    await selesaiBungkus();
    return sesi;
  } catch (e) {
    if (e.message === BELUM) throw e;
    throw new Error('Password kemungkinan sudah diganti, tetapi belum bisa dipastikan. Coba masuk dengan password baru.');
  }
}
export async function muatUlangPengguna() {
  await fb.A.reload(fb.auth.currentUser);
  // token perlu diperbarui agar email_verified terbaca oleh aturan Firestore
  await fb.auth.currentUser.getIdToken(true);
  return fb.auth.currentUser;
}

/** Pesan galat Firebase dalam bahasa Indonesia. */
export function pesanGalat(e) {
  const c = e?.code || '';
  const M = {
    'auth/invalid-email': 'Format email tidak valid.',
    'auth/missing-password': 'Password wajib diisi.',
    'auth/invalid-credential': 'Email atau password salah.',
    'auth/wrong-password': 'Email atau password salah.',
    'auth/user-not-found': 'Email atau password salah.',
    'auth/user-token-expired': 'Sesi sudah berakhir. Silakan masuk lagi.',
    'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk, atau ketuk "Lupa password?" bila belum pernah membuat password.',
    'auth/weak-password': 'Password terlalu lemah (minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol).',
    'auth/password-does-not-meet-requirements': 'Password belum memenuhi syarat keamanan (minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol). Bila ini password lama Anda, ketuk "Lupa password?" untuk membuat yang baru.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.',
    'auth/quota-exceeded': 'Batas pengiriman email harian Firebase tercapai. Coba lagi besok.',
    'auth/requires-recent-login': 'Sesi sudah lama. Keluar lalu masuk kembali.',
    'auth/network-request-failed': 'Tidak ada koneksi internet.',
    'auth/user-disabled': 'Akun ini dinonaktifkan admin.',
    'auth/operation-not-allowed': 'Cara masuk ini belum diaktifkan di Firebase Console (Security › Authentication › Sign-in method).',
    'auth/account-exists-with-different-credential': 'Email ini sudah terdaftar dengan cara masuk lain. Masuk dengan email dan password.',
    'auth/popup-blocked': 'Jendela login Google diblokir browser. Ketuk tombolnya sekali lagi.',
    'auth/web-storage-unsupported': 'Browser ini memblokir penyimpanan yang dibutuhkan login Google. Buka aplikasi di Chrome atau Safari.',
    'auth/operation-not-supported-in-this-environment': 'Login Google tidak didukung di browser ini. Buka aplikasi di Chrome atau Safari.',
    'auth/unauthorized-domain': 'Domain aplikasi belum didaftarkan di Firebase (Security › Authentication › Settings › Authorized domains).',
    'auth/invalid-api-key': 'Konfigurasi Firebase tidak valid (apiKey).',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Konfigurasi Firebase tidak valid (apiKey).',
    'auth/internal-error': 'Penyimpanan di perangkat ini sedang lambat atau terjadi gangguan. Tutup lalu buka lagi aplikasi, kemudian coba lagi.',
    'permission-denied': 'Akun belum diizinkan mengakses data.',
    'functions/not-found': 'Layanan kode verifikasi belum dipasang di server.',
    'functions/internal': 'Layanan kode verifikasi belum aktif atau sedang gangguan. Coba lagi nanti.',
    'functions/unauthenticated': 'Server menolak permintaan ini. Buka ulang aplikasi, lalu coba lagi.',
    'functions/unavailable': 'Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.',
    'functions/deadline-exceeded': 'Server terlalu lama menjawab. Coba lagi.',
    unavailable: 'Server tidak dapat dihubungi. Data tetap tersimpan di perangkat.',
  };
  // masuk/daftar ditolak karena App Check, mis. 'auth/firebase-app-check-token-is-invalid.': kodenya disusun SDK dari kalimat server
  if (c.startsWith('auth/') && c.includes('app-check')) return 'Pemeriksaan reCAPTCHA gagal. Coba jaringan lain atau matikan pemblokir iklan, lalu buka ulang aplikasi.';
  if (c === 'permission-denied' && modeLokal) return 'Server menolak karena pemeriksaan reCAPTCHA gagal. Coba jaringan lain, lalu ulangi.';
  // galat Cloud Functions membawa pesan Indonesia dari server; pesan umum hanya bila server tidak memberi pesan
  // (galat jaringan/CORS, mis. fungsi belum terpasang, hanya membawa kodenya: "internal [0]")
  if (c.startsWith('functions/') && e?.message && !e.message.toLowerCase().startsWith(c.slice(10))) return e.message;
  return M[c] || e?.message || 'Terjadi kesalahan.';
}

/**
 * Cari tahu kenapa server menolak akses: email belum terverifikasi di token, atau aturan Firestore
 * yang terpasang belum sesuai (dokumen setelan milik sendiri pun tak bisa dibaca).
 */
export async function diagnosaIzin() {
  const u = fb?.auth.currentUser;
  if (!u) return null;
  const email = (u.email || '').toLowerCase();
  const tok = await u.getIdTokenResult(true);
  const hasil = { email, verifikasi: tok.claims.email_verified === true };
  if (!hasil.verifikasi) return hasil;
  try {
    await fb.F.getDocFromServer(fb.F.doc(fb.fs, 'users', u.uid, 'meta', 'setelan'));
    hasil.izin = 'ok';
  } catch (e) {
    hasil.izin = e?.code === 'permission-denied' ? 'aturan' : 'galat';
    hasil.galat = e?.code || e?.message;
  }
  return hasil;
}

// ------------------------------------------------------------------ sesi & perangkat
const KUNCI_PERANGKAT = 'idPerangkat';
const refMeta = (uid, id) => fb.F.doc(fb.fs, 'users', uid, 'meta', id);
/** Waktu login sesi ini (detik, jam server). */
const waktuLogin = async (u) => Number((await u.getIdTokenResult()).claims.auth_time);

function idPerangkat() {
  let id = localStorage.getItem(KUNCI_PERANGKAT);
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(KUNCI_PERANGKAT, id);
  }
  return id;
}
export function namaPerangkat(ua = navigator.userAgent) {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Perangkat lain';
  const br = /Edg/.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
  return `${os} · ${br}`;
}
/** Catat perangkat ini di akun agar terlihat di daftar perangkat. Gagal = diabaikan (hanya informasi). */
async function catatPerangkat(u) {
  if (!navigator.onLine) return;
  try {
    const a = await waktuLogin(u);
    if (uidAktif === u.uid) await fb.F.setDoc(refMeta(u.uid, `perangkat_${idPerangkat()}`), { j: JSON.stringify({ n: namaPerangkat(), a }), u: Date.now() });
  } catch (e) { console.warn('catat perangkat', e); }
}
/** Perangkat yang masih masuk: [{ nama, u: terakhir dibuka, ini }], terbaru dulu. Catatan sesi yang sudah dicabut dibersihkan. */
export async function daftarPerangkat() {
  const u = wajibOnline();
  const snap = await batasWaktu(fb.F.getDocsFromServer(fb.F.collection(fb.fs, 'users', u.uid, 'meta')));
  const batas = snap.docs.find((d) => d.id === 'sesi')?.data().u || 0;
  const cabut = new Map(snap.docs.filter((d) => d.id.startsWith('cabut_')).map((d) => [d.id.slice(6), d]));
  const hasil = [];
  for (const d of snap.docs) {
    if (!d.id.startsWith('perangkat_')) continue;
    const id = d.id.slice(10);
    let n = '', a = 0;
    try { ({ n, a } = JSON.parse(d.data().j)); } catch { /* catatan rusak: dianggap sudah berakhir */ }
    const c = cabut.get(id);
    const dicabutSendiri = c && Number(c.data().u) > a * 1000;
    if (!n || a < batas || dicabutSendiri) fb.F.deleteDoc(d.ref).catch(() => {});
    else hasil.push({ id, nama: n, u: d.data().u, ini: id === idPerangkat() });
    if (c && !dicabutSendiri) fb.F.deleteDoc(c.ref).catch(() => {}); // perangkat itu sudah masuk lagi setelah dikeluarkan
    cabut.delete(id);
  }
  for (const c of cabut.values()) fb.F.deleteDoc(c.ref).catch(() => {}); // perangkatnya sudah tidak tercatat
  return hasil.sort((x, y) => y.ini - x.ini || y.u - x.u);
}
/**
 * Keluarkan SATU perangkat lain. Perangkat itu keluar dan datanya terhapus saat tersambung internet (ditandai di
 * meta/cabut_{id}). Ini permintaan, bukan pemblokiran di server: untuk perangkat hilang/dicuri pakai
 * keluarkanPerangkatLain() + ganti password, yang juga ditolak aturan Firestore.
 */
export async function keluarkanSatuPerangkat(id) {
  const u = wajibOnline();
  if (!/^[0-9a-f]{16}$/.test(String(id)) || id === idPerangkat()) throw Object.assign(new Error('Perangkat tidak valid'), { code: 'invalid-argument' });
  await batasWaktu(fb.F.setDoc(refMeta(u.uid, `cabut_${id}`), { u: Date.now() }));
  await batasWaktu(fb.F.deleteDoc(refMeta(u.uid, `perangkat_${id}`)));
}
/**
 * Keluarkan semua sesi lain. Harus dipanggil tepat setelah password diperiksa ulang: waktu login sesi ini menjadi
 * terbaru, lalu dipakai sebagai batas. Memakai jam server, jadi jam HP yang salah tidak berpengaruh.
 */
export async function keluarkanPerangkatLain() {
  const u = wajibOnline();
  const tulis = async () => batasWaktu(fb.F.setDoc(refMeta(u.uid, 'sesi'), { u: await waktuLogin(u) }));
  try { await tulis(); } catch (e) {
    if (e?.code !== 'permission-denied') throw e;
    await jeda(1500); // koneksi Firestore mungkin masih memakai token sebelum password diperiksa ulang
    await tulis();
  }
  await catatPerangkat(u);
}
/** Apakah sesi ini sudah dikeluarkan dari perangkat lain? batas = isi meta/sesi; tanpa batas dibaca dari server. */
export async function sesiDicabut(batas) {
  const u = fb?.auth.currentUser;
  if (!u) return false;
  if (batas === undefined) batas = (await batasWaktu(fb.F.getDocFromServer(refMeta(u.uid, 'sesi')))).data()?.u;
  if (!batas || await waktuLogin(u) >= batas) return false;
  // tab lain di perangkat ini mungkin baru memasukkan password: beri waktu token barunya sampai ke tab ini
  await jeda(2500);
  const kini = fb.auth.currentUser;
  return !!kini && await waktuLogin(kini) < batas;
}

// ------------------------------------------------------------------ kunci data (kunci.js)
// Akun Pegawai yang di server masih kosong langsung dikunci saat pertama masuk. Akun yang sudah punya data tetap seperti semula ('polos')
// sampai pemiliknya menguncinya sendiri lewat kunciAkunLama().
const KV_KUNCI = 'kunciData';   // { uid, id, mentah }: hanya di perangkat, tidak ikut cadangan
const KV_DICEK = 'kunciDicek';  // { uid, s: 'polos' | 'kunci' | 'baru' }: hasil pemeriksaan terakhir ke server; 'baru' = belum pasti, wajib diperiksa ke server
let kunci = null;       // { uid, id, mentah, kunci } akun yang sedang masuk
let kodeAwal = '';      // kode pemulihan yang baru dibuat dan belum ditampilkan
let kodeTersimpan = true;
let sandiIngat = '';    // password yang baru diketik, hanya di memori, sampai kunci datanya siap
export const ingatSandi = (pw) => { sandiIngat = pw; };
export const adaSandi = () => !!sandiIngat;
export const lupakanSandi = () => { sandiIngat = ''; };
export const infoKunci = () => ({ aktif: !!kunci, kodeTersimpan });
export const lihatKodeAwal = () => kodeAwal;
export const lupakanKodeAwal = () => { kodeAwal = ''; };
/** Lepaskan kunci dari perangkat (keluar akun, ganti akun, hapus akun). Tidak dipakai saat dikeluarkan dari perangkat lain: kuncinya masih diperlukan setelah reset password. */
export async function lupakanKunci() { kunci = null; await db.kvDel(KV_KUNCI); await db.kvDel(KV_DICEK); }

/** Kunci di perangkat ini bukan kunci akunnya: jangan mengirim apa pun sampai kunci yang benar terbuka. */
export async function tandaiTerkunci() {
  const uid = pengguna()?.uid;
  berhenti();
  await lupakanKunci();
  if (uid) await db.kvSet(KV_DICEK, { uid, s: 'kunci' });
}

const refKunci = (uid) => refMeta(uid, 'kunci');
function dokKunci(d) {
  const o = bacaJ(d?.j);
  if (!o || !Array.isArray(o.p) || !d.k) throw new Error('Kunci data di server tidak dikenali');
  return { id: d.k, p: o.p, r: o.r || null, s: !!o.s };
}
const isiDokKunci = ({ id, p, r, s }) => ({ j: JSON.stringify({ v: 1, p, r, s }), u: Date.now(), k: id });
const tulisKunci = (uid, dok) => batasWaktu(fb.F.setDoc(refKunci(uid), isiDokKunci(dok)));
async function bacaKunci() {
  const sn = await batasWaktu(fb.F.getDocFromServer(refKunci(wajibOnline().uid)), 8000);
  return sn.exists() ? dokKunci(sn.data()) : null;
}
async function pasangKunci(uid, k) {
  await db.kvSet(KV_KUNCI, { uid, id: k.id, mentah: k.mentah });
  await db.kvSet(KV_DICEK, { uid, s: 'kunci' });
  kunci = { ...k, uid };
}
/** Belum ada apa pun di server selain catatan perangkat dan persetujuan? */
async function akunKosong(uid) {
  const { F, fs } = fb;
  const ambil = (...x) => batasWaktu(F.getDocsFromServer(F.query(F.collection(fs, 'users', uid, x[0]), ...x.slice(1))), 8000);
  const [meta, ...isi] = await Promise.all([ambil('meta'), ...['pegawai', 'sounding', 'laporan'].map((k) => ambil(k, F.limit(1)))]);
  return isi.every((s) => s.empty) && !meta.docs.some((d) => ['setelan', 'pin', 'identitas'].includes(d.id));
}
/** Buat kunci akun. Resolve false bila perangkat lain mendahului. */
async function buatKunci(uid) {
  const k = await K.kunciBaru();
  const kode = K.kodeBaru();
  const dok = { id: k.id, p: [await K.bungkus(k, sandiIngat)], r: await K.bungkusKode(k, kode), s: false };
  const jadi = await batasWaktu(fb.F.runTransaction(fb.fs, async (tx) => {
    if ((await tx.get(refKunci(uid))).exists()) return false;
    tx.set(refKunci(uid), isiDokKunci(dok));
    return true;
  }));
  if (!jadi) return false;
  await pasangKunci(uid, k);
  kodeAwal = kode; kodeTersimpan = false;
  return true;
}
/**
 * Siapkan kunci sebelum mulai(). Resolve:
 *  'polos'      akun lama atau akun Umum: data dikirim apa adanya
 *  'siap'       kunci ada di perangkat ini
 *  'terkunci'   akun ini terkunci dan kuncinya belum terbuka di perangkat ini (perlu password atau kode pemulihan)
 *  'perluSandi' akun baru, tetapi passwordnya tidak ada di memori (halaman sempat dimuat ulang)
 *  'gagal'      belum bisa dipastikan ke server; jangan mengirim apa pun sebelum jelas
 * `lama`: akun ini sudah dipakai di perangkat ini sebelum halaman dibuka.
 */
export async function siapkanKunci({ lama = false } = {}) {
  const u = pengguna();
  if (!u || !emailDinas(u.email)) { kunci = null; return 'polos'; }
  const { uid } = u;
  if (kunci?.uid !== uid) {
    const x = await db.kvGet(KV_KUNCI);
    kunci = x?.uid === uid ? { ...await K.siapkan(x), uid } : null;
  }
  const dicek = await db.kvGet(KV_DICEK);
  const lalu = dicek?.uid === uid ? dicek.s : '';
  // server menolak semuanya (App Check, sesi dicabut): mulai() yang menjelaskan sebabnya
  const seadanya = (e) => (kunci ? 'siap' : lalu === 'kunci' ? 'terkunci' : lalu === 'polos' || e?.code === 'permission-denied' ? 'polos' : 'gagal');
  if (!sandiIngat && (kunci || lalu === 'polos')) return seadanya();
  // sudah berisi data sebelum ada penguncian: pasti akun lama, tidak perlu menunggu server
  if (!lalu && !kunci && lama && !sandiIngat && (await db.all('pegawai')).length) { await db.kvSet(KV_DICEK, { uid, s: 'polos' }); return 'polos'; }
  // ditandai dulu: bila halaman dimuat ulang di tengah jalan, isi perangkat tidak boleh dikira milik akun lama
  if (!lalu) await db.kvSet(KV_DICEK, { uid, s: 'baru' });
  if (!navigator.onLine) return seadanya();
  let dok;
  try { dok = await bacaKunci(); } catch (e) { console.warn('baca kunci', e); return seadanya(e); }
  if (!dok && !kunci) {
    try {
      if (!(await akunKosong(uid))) { await db.kvSet(KV_DICEK, { uid, s: 'polos' }); return 'polos'; }
      if (!sandiIngat) return 'perluSandi';
      if (await buatKunci(uid)) return 'siap';
      dok = await bacaKunci();
    } catch (e) {
      console.warn('buat kunci', e);
      if (e?.code !== 'permission-denied') return 'gagal';
      await db.kvSet(KV_DICEK, { uid, s: 'polos' });
      return 'polos';
    } // ditolak: aturan server belum mengenal kunci, berjalan seperti semula
  }
  if (dok && kunci && kunci.id !== dok.id) kunci = null;
  kodeTersimpan = !!dok?.s;
  if (sandiIngat) {
    const k = dok && await K.bukaDenganSandi(dok, sandiIngat);
    if (k && !kunci) await pasangKunci(uid, k);
    // password sudah berganti (reset lewat email), atau sisa ganti password yang terputus: bungkus ulang dengan password sekarang
    if (kunci && (!k || dok.p.length > 1)) {
      try { await tulisKunci(uid, { id: kunci.id, r: dok?.r || null, s: !!dok?.r && dok.s, p: [await K.bungkus(kunci, sandiIngat)] }); } catch (e) { console.warn('bungkus kunci', e); }
    }
  }
  if (!kunci) await db.kvSet(KV_DICEK, { uid, s: 'kunci' });
  return kunci ? 'siap' : 'terkunci';
}
// ---- akun lama: kunci data yang sudah terlanjur tersimpan terbaca di server
const META_TERKUNCI = ['setelan', 'pin', 'identitas'];
let sedangMengunci = false;
/** Akun Pegawai ini belum dikunci dan bisa dikunci sekarang? */
export const bisaDikunci = () => !kunci && !!uidAktif && !modeLokal && emailDinas(pengguna()?.email) && punyaPassword();
const terbaca = (d) => { const { j } = d.data(); return typeof j === 'string' && !K.terkunci(j); };
/** Identitas hanya boleh diganti sesaat setelah memasukkan password; yang ditolak dicoba lagi setelah login berikutnya, bukan setiap dibuka. */
const KUNCI_IDENTITAS_DITOLAK = 'identitasDitolak';
const identitasMenunggu = async () => localStorage.getItem(KUNCI_IDENTITAS_DITOLAK) === String(await waktuLogin(fb.auth.currentUser));
/**
 * Ganti setiap isi yang masih terbaca di server dengan isi terkunci. Waktu ubahnya tetap, jadi bagi perangkat lain tidak ada yang berubah.
 * Setiap isi dicoba dibuka lagi sebelum menggantikan aslinya; yang berubah di tengah jalan diulang, dan yang ditolak tidak menahan isi lain.
 * Resolve true hanya bila tidak ada lagi yang terbaca.
 */
async function kunciSisa(maju = () => {}) {
  const { F, fs } = fb;
  const u = wajibOnline(); const { uid } = u;
  const k = kunci;
  const gagal = new Set();
  const tulis = async (kelompok) => {
    try {
      await batasWaktu(F.runTransaction(fs, async (tx) => {
        const kini = await Promise.all(kelompok.map((x) => tx.get(x.ref)));
        kelompok.forEach((x, n) => { const r = kini[n].data(); if (r && r.j === x.isi.j && r.u === x.isi.u) tx.set(x.ref, { ...r, j: x.j }); });
      }), 60000);
    } catch (e) {
      if (!['permission-denied', 'invalid-argument'].includes(e?.code)) throw e; // jaringan: dilanjutkan lain waktu
      if (kelompok.length === 1) { console.warn('tidak bisa dikunci', kelompok[0].ref.path, e); gagal.add(kelompok[0].ref.path); return; }
      const t = kelompok.length >> 1;
      await tulis(kelompok.slice(0, t)); await tulis(kelompok.slice(t));
    }
  };
  for (let putaran = 0; putaran < 3; putaran++) {
    // meta dibaca lewat transaksi: jawaban biasa bisa tertahan ingatan SDK yang mengira dokumennya belum ada, lalu isinya tertinggal terbaca
    const [meta, ...snaps] = await Promise.all([
      batasWaktu(F.runTransaction(fs, (tx) => Promise.all(META_TERKUNCI.map((x) => tx.get(refMeta(uid, x))))), 30000),
      ...STORES.map((x) => batasWaktu(F.getDocsFromServer(F.collection(fs, 'users', uid, x)), 30000)),
    ]);
    const sisa = [...meta.filter((d) => d.exists()), ...snaps.flatMap((s) => s.docs)].filter(terbaca);
    if (!sisa.length) return true;
    const docs = sisa.filter((d) => !gagal.has(d.ref.path));
    if (!docs.length) return false;
    let selesai = 0;
    maju(0, docs.length);
    let kelompok = []; let besar = 0;
    const kirimkan = async () => { if (!kelompok.length) return; await tulis(kelompok); selesai += kelompok.length; maju(selesai, docs.length); kelompok = []; besar = 0; };
    // identitas lebih dulu dan sendirian: syaratnya password baru saja dimasukkan
    for (const d of docs.sort((a, b) => (b.id === 'identitas') - (a.id === 'identitas'))) {
      const isi = d.data();
      const aad = K.aadRekaman(uid, `${d.ref.parent.id}/${d.id}`, isi.u);
      const j = await K.kunciTeks(k, isi.j, aad);
      if (await K.bukaTeks(k, j, aad) !== isi.j) throw new Error('Isi terkunci tidak kembali utuh');
      kelompok.push({ ref: d.ref, isi, j });
      besar += j.length;
      if (kelompok.length >= 50 || besar >= 2000000 || d.id === 'identitas') await kirimkan();
      if (d.id === 'identitas' && gagal.has(d.ref.path)) localStorage.setItem(KUNCI_IDENTITAS_DITOLAK, String(await waktuLogin(u)));
    }
    await kirimkan();
  }
  return false;
}
let jadwalSisa = 0; let kaliSisa = 0;
/** Ada isi terbaca di akun terkunci (penguncian terputus, atau kiriman versi lama): lanjutkan di belakang layar, paling banyak 3 kali per pembukaan. */
async function cekSisa(snap, docs) {
  if (docs.length === 1 && docs[0].id === 'identitas' && await identitasMenunggu()) return;
  if (!kunci || sedangMengunci || jadwalSisa || kaliSisa >= 3 || snap.metadata.fromCache || !docs.some((d) => d.exists() && !d.metadata.hasPendingWrites && terbaca(d))) return;
  jadwalSisa = setTimeout(async () => {
    kaliSisa++;
    try { if (kunci && navigator.onLine) await kunciSisa(); } catch (e) { console.warn('kunci sisa', e); }
    jadwalSisa = 0;
  }, 3000);
}
/**
 * Kunci akun lama dengan password dan kode pemulihan yang sudah disimpan pengguna. Perangkat lain dikeluarkan dulu: versi lama di sana tidak mengenal isi terkunci.
 * Resolve 'selesai', 'sebagian' (kuncinya berlaku, sisanya dilanjutkan sendiri), atau 'sudah' (terkunci dari perangkat lain; muat ulang).
 */
export async function kunciAkunLama(pw, kode, maju) {
  const { uid } = wajibOnline();
  if (kunci) return 'selesai';
  if (tertunda) throw new Error('Masih ada data yang sedang dikirim. Tunggu sebentar, lalu coba lagi.');
  await cekPasswordAkun(pw, { salah: 'Password akun salah.', coba: 3 });
  const k = await K.kunciBaru();
  const dok = { id: k.id, p: [await K.bungkus(k, pw)], r: await K.bungkusKode(k, kode), s: true };
  if (!(await K.bukaDenganSandi(dok, pw)) || !(await K.bukaDenganKode(dok, kode))) throw new Error('Kunci data tidak bisa dibuat di perangkat ini.');
  sedangMengunci = true;
  try {
    await keluarkanPerangkatLain();
    let jadi;
    try {
      jadi = await batasWaktu(fb.F.runTransaction(fb.fs, async (tx) => {
        if ((await tx.get(refKunci(uid))).exists()) return false;
        tx.set(refKunci(uid), isiDokKunci(dok));
        return true;
      }));
    } catch (e) { // jawaban server bisa hilang padahal sudah tersimpan
      if ((await bacaKunci())?.id !== k.id) throw e;
      jadi = true;
    }
    if (!jadi) { await tandaiTerkunci(); return 'sudah'; }
    await pasangKunci(uid, k);
    kodeTersimpan = true;
    try { return await kunciSisa(maju) ? 'selesai' : 'sebagian'; } catch (e) { console.warn('kunci akun lama', e); return 'sebagian'; }
  } finally { sedangMengunci = false; }
}
/** Buka dengan kode pemulihan atau password lama. Resolve false bila tidak cocok. */
export async function bukaKunci(teks) {
  const { uid } = wajibOnline();
  const dok = await bacaKunci();
  if (!dok) return true; // sudah dikosongkan dari perangkat lain: siapkanKunci() membuat yang baru
  const k = (K.sepertiKode(teks) && await K.bukaDenganKode(dok, teks)) || await K.bukaDenganSandi(dok, teks);
  if (k) await pasangKunci(uid, k);
  return !!k;
}
export const kodePemulihanBaru = () => K.kodeBaru();
/** Jadikan `kode` satu-satunya kode pemulihan yang berlaku. Dipanggil setelah pengguna menyimpannya. */
export async function pasangKodePemulihan(kode) {
  const { uid } = wajibOnline();
  const dok = await bacaKunci();
  if (!dok || !kunci || dok.id !== kunci.id) throw new Error('Kunci data belum terbuka di perangkat ini.');
  await tulisKunci(uid, { ...dok, r: await K.bungkusKode(kunci, kode), s: true });
  kodeTersimpan = true;
}
/** Sebelum password diganti: bungkus baru ditambahkan dulu, supaya kuncinya tetap terbuka walau prosesnya terputus di tengah. Resolve fungsi penutupnya. */
async function siapkanBungkusBaru(lama, baru) {
  const { uid, email } = fb.auth.currentUser;
  const selesai = () => { if (sandiIngat) sandiIngat = baru; };
  let dok = null;
  try { if (emailDinas(email)) dok = await bacaKunci(); } catch (e) {
    if (kunci || (await db.kvGet(KV_DICEK))?.s !== 'polos') throw e;
  }
  let k = null; let asal = null;
  for (const b of dok?.p || []) if ((k = await K.bukaBungkus(dok.id, b, lama))) { asal = b; break; }
  if (dok && !k && kunci?.id === dok.id) k = kunci;
  if (!k) return async () => selesai();
  const b = await K.bungkus(k, baru);
  await tulisKunci(uid, { ...dok, p: asal ? [asal, b] : [b] });
  return async () => {
    selesai();
    try { await tulisKunci(uid, { ...dok, p: [b] }); } catch (e) { console.warn('bungkus lama belum dilepas', e); } // dirapikan saat masuk berikutnya
  };
}

/** Teks `j` untuk dikirim: terkunci bila akunnya punya kunci. */
const isiKirim = async (k, uid, letak, teks, u) => (k?.uid === uid ? K.kunciTeks(k, teks, K.aadRekaman(uid, letak, u)) : teks);
/** Isi dokumen cloud sebagai objek; null bila kosong/rusak, undefined bila terkunci dan tidak bisa dibuka (jangan dianggap kosong). */
async function isiBaca(uid, letak, r) {
  if (!K.terkunci(r?.j)) return bacaJ(r?.j);
  try { return bacaJ(await K.bukaTeks(kunci?.uid === uid ? kunci : null, r.j, K.aadRekaman(uid, letak, r.u))); } catch (e) { console.warn('isi terkunci dilewati', letak, e); return undefined; }
}
// Mengunci isi butuh waktu, jadi tulisan akun terkunci antre agar urutannya tetap sama dengan urutan perubahan.
let antrean = Promise.resolve();
/** Tulis dokumen { j, u, … }; teks null = hapus. Resolve setelah server menyimpannya. */
function tulisIsi(ref, letak, teks, u, lain = {}) {
  if (!kunci) return fb.F.setDoc(ref, { j: teks, u, ...lain });
  const uid = uidAktif;
  const k = kunci; // dipegang sejak sekarang: kuncinya bisa dilepas selagi antre
  let kirimnya;
  const siap = antrean.then(() => (teks === null ? null : isiKirim(k, uid, letak, teks, u))).then((j) => { kirimnya = fb.F.setDoc(ref, { j, u, ...lain }); });
  antrean = siap.catch(() => {});
  return siap.then(() => kirimnya); // menunggu server di luar antrean: saat offline tulisan berikutnya tetap masuk ke cache
}

// ------------------------------------------------------------------ verifikasi dokumen
/**
 * Simpan salinan data laporan di verifikasi/{kode} agar QR dapat dicek siapa saja (tanpa login).
 * Resolve true bila server sudah mengonfirmasi dalam batas waktu; false bila tidak (offline, dsb.).
 */
export async function terbitkanVerifikasi(kode, d, batasMs = 12000) {
  const u = pengguna();
  if (!fb || !u || !u.emailVerified || !navigator.onLine) return false;
  const tulis = fb.F.setDoc(fb.F.doc(fb.fs, 'verifikasi', kode), {
    d, uid: u.uid, email: u.email, dibuat: fb.F.serverTimestamp(),
  });
  try {
    return await Promise.race([tulis.then(() => true), new Promise((r) => setTimeout(() => r(false), batasMs))]);
  } catch (e) { console.warn('verifikasi gagal', e); return false; }
}

const batasWaktu = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('Server tidak menjawab'), { code: 'unavailable' })), ms))]);
function wajibOnline() {
  const u = pengguna();
  if (!fb || !u || !u.emailVerified) throw Object.assign(new Error('Belum masuk akun'), { code: 'unauthenticated' });
  if (!navigator.onLine) throw Object.assign(new Error('Offline'), { code: 'unavailable' });
  return u;
}

// ------------------------------------------------------------------ data yang dibagikan dengan kode
// kiriman/{dok} = { d: isi terkunci (kunci.js kunciPaket), uid, untuk: [email], dibuat, habis }. Satu dokumen untuk semua penerimanya.
export const UMUR_KIRIMAN = 7 * 864e5;
export async function simpanKiriman(dok, d, untuk = []) {
  const u = wajibOnline(); const { F, fs } = fb;
  const habis = Date.now() + UMUR_KIRIMAN;
  await batasWaktu(F.setDoc(F.doc(fs, 'kiriman', dok), { d, uid: u.uid, untuk, dibuat: F.serverTimestamp(), habis: F.Timestamp.fromMillis(habis) }), 20000);
  return habis;
}
/** Resolve isi terkunci, atau null bila kodenya tidak ada. Yang sudah berakhir atau untuk akun lain ditolak server (permission-denied). */
export async function ambilKiriman(dok) {
  wajibOnline();
  return (await batasWaktu(fb.F.getDocFromServer(fb.F.doc(fb.fs, 'kiriman', dok)), 20000)).data()?.d || null;
}
export async function hapusKiriman(dok) { wajibOnline(); await batasWaktu(fb.F.deleteDoc(fb.F.doc(fb.fs, 'kiriman', dok))); }

// ------------------------------------------------------------------ Cloud Functions (functions/index.js)
let modFungsi = null;
/** akun: 'aktif' = harus masuk & terverifikasi, 'baru' = harus masuk (belum terverifikasi), null = tanpa login. */
async function panggil(nama, data, { akun = 'aktif' } = {}) {
  if (akun === 'aktif') wajibOnline();
  else {
    if (navigator.onLine) await muat();
    if (!fb || (akun === 'baru' && !pengguna())) throw Object.assign(new Error('Belum masuk akun'), { code: 'unauthenticated' });
    if (!navigator.onLine) throw Object.assign(new Error('Offline'), { code: 'unavailable' });
  }
  modFungsi ||= await import(CDN + 'firebase-functions.js');
  const f = modFungsi.httpsCallable(modFungsi.getFunctions(fb.auth.app, 'asia-southeast2'), nama, { timeout: 30000 });
  try { return (await f(data)).data; } catch (e) {
    // penolakan App Check datang sebelum fungsi berjalan, jadi tanpa pesan Indonesia dari server
    if (e?.code === 'functions/unauthenticated' && /^unauthenticated\b/i.test(e.message) && await tandaAppCheck() === 'gagal') {
      throw Object.assign(new Error('Pemeriksaan reCAPTCHA gagal. Coba jaringan lain atau matikan pemblokir iklan, lalu buka ulang aplikasi.'), { code: e.code });
    }
    throw e;
  }
}

/** Laporkan galat aplikasi: [{ v: versi, j: jenis, l: 'berkas.js:baris' }]. */
export const laporGalat = (galat) => panggil('laporGalat', { galat });

/**
 * Tandai status dokumen verifikasi milik sendiri:
 *  - 'diubah'     : data dokumen sudah diubah setelah terbit (pengganti = kode versi baru, bila sudah dicetak ulang)
 *  - 'dibatalkan' : data dihapus; dokumen tidak berlaku lagi.
 * Waktu status pertama dipertahankan. Dokumen yang sudah dibatalkan tidak berubah lagi.
 */
export async function ubahStatusVerifikasi({ kode, status, pengganti = null, alasan = '' }) {
  const u = wajibOnline();
  const { F, fs } = fb;
  const ref = F.doc(fs, 'verifikasi', kode);
  return batasWaktu(F.runTransaction(fs, async (tx) => {
    const sn = await tx.get(ref);
    if (!sn.exists()) return false;
    const v = sn.data();
    if (v.uid !== u.uid || v.status === 'dibatalkan') return false;
    const patch = {};
    if (status === 'dibatalkan') Object.assign(patch, { status, statusPada: F.serverTimestamp(), alasan: String(alasan).slice(0, 280) });
    else {
      if (v.status !== 'diubah') Object.assign(patch, { status: 'diubah', statusPada: F.serverTimestamp(), alasan: String(alasan).slice(0, 280) });
      if (pengganti && v.pengganti !== pengganti) Object.assign(patch, { pengganti, penggantiPada: F.serverTimestamp() });
    }
    if (!Object.keys(patch).length) return false;
    tx.update(ref, patch);
    return true;
  }));
}

// ------------------------------------------------------------------ nomor BA terpusat
// nomorBa/{seri}                     = { n: nomor terakhir, diubah }
// nomorBa/{seri}/terbit/{n}          = { uid, email, laporan, nomor, dibuat, [status: 'batal', statusPada, alasan] }
// nomorBa/{seri}/laporan/{lapId_jenis} = { n, uid }  (kunci agar satu laporan tidak mendapat dua nomor)
// Aturan Firestore memastikan nomor hanya bisa naik tepat satu dan setiap nomor tercatat penerbitnya.
/** Id seri: tahun + format nomor ('/' tidak boleh ada di id dokumen). */
export const idSeri = (format, tahun) => `${tahun}_${String(format).replace(/\//g, '~')}`;

/** Ambil nomor urut berikutnya dari register pusat (idempoten per laporan & jenis). */
export async function ambilNomor({ format, tahun, kunci, awal = 1, nomorDari }) {
  const u = wajibOnline();
  const { F, fs } = fb;
  const seri = idSeri(format, tahun);
  const refC = F.doc(fs, 'nomorBa', seri);
  const refL = F.doc(fs, 'nomorBa', seri, 'laporan', kunci);
  return batasWaktu(F.runTransaction(fs, async (tx) => {
    const sL = await tx.get(refL);
    if (sL.exists()) return { n: sL.data().n, seri };
    const sC = await tx.get(refC);
    const n = sC.exists() ? sC.data().n + 1 : Math.max(1, Math.floor(awal) || 1);
    tx.set(refC, { n, diubah: F.serverTimestamp() });
    tx.set(F.doc(fs, 'nomorBa', seri, 'terbit', String(n)), {
      uid: u.uid, email: u.email, laporan: kunci, nomor: nomorDari(n), dibuat: F.serverTimestamp(),
    });
    tx.set(refL, { n, uid: u.uid });
    return { n, seri };
  }));
}

/** Tandai nomor BA yang sudah terbit sebagai batal (laporannya dihapus). Nomor tidak dipakai ulang. */
export async function batalkanNomor({ seri, n, alasan = '' }) {
  const u = wajibOnline();
  const { F, fs } = fb;
  const ref = F.doc(fs, 'nomorBa', seri, 'terbit', String(n));
  return batasWaktu(F.runTransaction(fs, async (tx) => {
    const sn = await tx.get(ref);
    if (!sn.exists() || sn.data().uid !== u.uid || sn.data().status) return false;
    tx.update(ref, { status: 'batal', statusPada: F.serverTimestamp(), alasan: String(alasan).slice(0, 280) });
    return true;
  }));
}

// ------------------------------------------------------------------ catatan data yang belum sampai ke server
// Disimpan di perangkat (bukan hanya hitungan di memori) agar umur data yang tertunda tetap diketahui setelah
// aplikasi ditutup. { 'store/id': [waktu pertama tertunda, _ubah terakhir] }; sounding, draft survey & laporan.
const KUNCI_CATATAN = 'belumTerkirim';
// Data Master, setelan, dan PIN: tidak ditampilkan sebagai pengingat, tetapi perangkat yang dikeluarkan tidak boleh menghapusnya (adaBelumTerkirim)
const KUNCI_CATATAN_LAIN = 'belumTerkirimLain';
const bacaCatatan = (kunciLs = KUNCI_CATATAN) => { try { return JSON.parse(localStorage.getItem(kunciLs)) || {}; } catch { return {}; } };
const tulisCatatan = (c, kunciLs = KUNCI_CATATAN) => { try { localStorage.setItem(kunciLs, JSON.stringify(c)); } catch { /* penuh */ } };
/** Dipanggil setiap rekaman disimpan; ubah = 0 berarti rekaman dihapus (tidak perlu diingatkan lagi). */
export function catatPerubahan(store, id, ubah) {
  const tempat = ['sounding', 'draft', 'laporan'].includes(store) ? KUNCI_CATATAN : KUNCI_CATATAN_LAIN;
  const c = bacaCatatan(tempat);
  const k = `${store}/${id}`;
  if (ubah) c[k] = [c[k]?.[0] || Date.now(), ubah]; else delete c[k];
  tulisCatatan(c, tempat);
}
/** Server sudah menyimpan versi `u` (atau yang lebih baru) dari rekaman-rekaman ini. */
function hapusCatatan(daftar) {
  const ada = hapusDari(KUNCI_CATATAN, daftar);
  return hapusDari(KUNCI_CATATAN_LAIN, daftar) || ada;
}
function hapusDari(tempat, daftar) {
  const c = bacaCatatan(tempat);
  let berubah = false;
  for (const [store, id, u] of daftar) {
    const k = `${store}/${id}`;
    if (c[k] && c[k][1] <= u) { delete c[k]; berubah = true; }
  }
  if (berubah) tulisCatatan(c, tempat);
  return berubah;
}
export const kosongkanCatatan = () => {
  localStorage.removeItem(KUNCI_DRAFT_DITOLAK);
  localStorage.removeItem(KUNCI_CATATAN);
  localStorage.removeItem(KUNCI_CATATAN_LAIN);
  localStorage.removeItem(KUNCI_HAPUS);
};
/** Rekaman yang belum sampai ke server: [{ store, id, t: waktu pertama tertunda }]. */
export const belumTerkirim = () => Object.entries(bacaCatatan()).map(([k, [t]]) => {
  const i = k.indexOf('/');
  return { store: k.slice(0, i), id: k.slice(i + 1), t };
});

/** Masih ada perubahan apa pun, termasuk Data Master, setelan, dan PIN, yang belum diterima server? */
export const adaBelumTerkirim = () => tertunda > 0 || [KUNCI_CATATAN, KUNCI_CATATAN_LAIN].some((x) => Object.keys(bacaCatatan(x)).length);

// Aturan Firestore yang terpasang belum mengenal koleksi draft (firestore.rules belum di-deploy): membaca boleh, menulis ditolak.
// Draft survey tetap di perangkat, koleksi lain berjalan biasa. Dikirim lagi setiap kali sinkronisasi dimulai (rekonsiliasi di mulai()).
let terapkanLagi = () => {};
const KUNCI_DRAFT_DITOLAK = 'draftDitolak';
export const draftDitolak = () => !!localStorage.getItem(KUNCI_DRAFT_DITOLAK);
function catatDraftDitolak(ya) {
  if (ya === draftDitolak()) return;
  if (ya) localStorage.setItem(KUNCI_DRAFT_DITOLAK, '1'); else localStorage.removeItem(KUNCI_DRAFT_DITOLAK);
  terapkanLagi();
}
/** Beri kesempatan perubahan terakhir sampai ke server. */
export async function tungguTerkirim(ms = 5000) {
  if (!fb || !tertunda || !navigator.onLine) return;
  await Promise.race([antrean, jeda(ms)]);
  await Promise.race([fb.F.waitForPendingWrites(fb.fs).catch(() => {}), jeda(ms)]);
  await jeda(100); // catatan "belum terkirim" dihapus sesaat setelah server menjawab
}

// Penghapusan selama server menolak (tanpaServer): dikirim saat tersambung lagi. { 'store/id': waktu dihapus }
const KUNCI_HAPUS = 'hapusTertunda';
const bacaHapus = () => { try { return JSON.parse(localStorage.getItem(KUNCI_HAPUS)) || {}; } catch { return {}; } };
function ubahHapus(k, t) {
  const c = bacaHapus();
  if (t) c[k] = t; else if (k in c) delete c[k]; else return;
  try { localStorage.setItem(KUNCI_HAPUS, JSON.stringify(c)); } catch { /* penuh */ }
}
let modeLokal = false;
/** Berhenti menyinkronkan tetapi tetap mencatat perubahan, sampai mulai() dipanggil lagi. Rekaman yang diubah dikenali dari _ubah. */
export function tanpaServer() {
  berhenti();
  modeLokal = true;
  setKaitSinkron({ put: (store, rec) => ubahHapus(`${store}/${rec.id}`, 0), del: (store, id, u) => ubahHapus(`${store}/${id}`, u) });
  onStatus();
}

// ------------------------------------------------------------------ sinkronisasi
const refStore = (store, id) => fb.F.doc(fb.fs, 'users', uidAktif, store, id);
const refSetelan = () => fb.F.doc(fb.fs, 'users', uidAktif, 'meta', 'setelan');

function lacak(p) {
  tertunda++;
  onStatus();
  p.catch((e) => console.warn('sinkron gagal', e)).finally(() => { tertunda--; onStatus(); });
}
const kirim = (store, rec) => {
  const p = tulisIsi(refStore(store, rec.id), `${store}/${rec.id}`, JSON.stringify(rec), rec._ubah, { h: false });
  p.then(() => { if (hapusCatatan([[store, rec.id, rec._ubah]])) onStatus(); if (store === 'draft') catatDraftDitolak(false); },
    (e) => { if (store === 'draft' && e?.code === 'permission-denied') catatDraftDitolak(true); });
  lacak(p);
};
const kirimHapus = (store, id, u) => {
  const letak = `${store}/${id}`;
  if (kunci) ubahHapus(letak, u); // menunggu antrean: dicatat dulu supaya tetap terkirim walau aplikasi ditutup saat itu juga
  lacak(tulisIsi(refStore(store, id), letak, null, u, { h: true }));
  if (kunci) antrean.then(() => { if (bacaHapus()[letak] === u) ubahHapus(letak, 0); }); // sudah masuk cache Firestore
};

/** Kirim setelan atau PIN; dicatat dulu sampai server menerimanya. */
function kirimMeta(ref, id, isi, u) {
  catatPerubahan('meta', id, u);
  const p = tulisIsi(ref, `meta/${id}`, JSON.stringify(isi), u);
  p.then(() => hapusCatatan([['meta', id, u]]), () => {});
  lacak(p);
}
export function kirimSetelan(settings) {
  if (!uidAktif || !fb) return;
  const bagi = Object.fromEntries(KUNCI_SETELAN_SINKRON.map((k) => [k, settings[k] ?? null]));
  kirimMeta(refSetelan(), 'setelan', bagi, settings._ubahSinkron || Date.now());
}

const refPin = () => fb.F.doc(fb.fs, 'users', uidAktif, 'meta', 'pin');
export function kirimPin(rec) {
  if (!uidAktif || !fb) return;
  kirimMeta(refPin(), 'pin', rec, rec.u);
}

/**
 * Tanya langsung ke server apakah akun ini sudah punya PIN, lewat REST: tidak bergantung pada cache & koneksi langsung
 * Firestore yang bisa tertahan di sebagian HP. Resolve rekaman PIN atau null; melempar galat bila server tidak menjawab/menolak.
 */
export async function ambilPin() {
  const u = wajibOnline();
  const minta = async () => {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/users/${u.uid}/meta/pin`,
      { headers: { Authorization: `Bearer ${await u.getIdToken()}`, ...await kepalaAppCheck() }, cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw Object.assign(new Error(`Server menolak (${r.status})`), { code: r.status === 403 ? 'permission-denied' : 'unavailable' });
    const { j, u: t } = (await r.json()).fields || {};
    const pin = await isiBaca(u.uid, 'meta/pin', { j: j?.stringValue, u: Number(t?.integerValue ?? t?.doubleValue) });
    if (pin === undefined) throw new Error('PIN di server tidak bisa dibuka');
    return pin;
  };
  return batasWaktu(minta());
}

/** Daftarkan identitas pemilik akun bila belum ada. Resolve identitas yang berlaku di server, atau null bila tanpa akun/offline. */
export async function daftarkanIdentitas(ident) {
  if (!uidAktif || !fb || !navigator.onLine) return null;
  const { F, fs } = fb;
  const uid = uidAktif;
  const ref = refMeta(uid, 'identitas');
  const u = Date.now();
  const j = await isiKirim(kunci, uid, 'meta/identitas', JSON.stringify(ident), u);
  return batasWaktu(F.runTransaction(fs, async (tx) => {
    const sn = await tx.get(ref);
    if (sn.exists()) {
      const ada = await isiBaca(uid, 'meta/identitas', sn.data());
      if (!ada) throw new Error('Identitas di server tidak bisa dibuka');
      return ada;
    }
    tx.set(ref, { j, u });
    return ident;
  }));
}
/** Identitas akun ini masih ada di server? Dibaca lewat transaksi karena jawaban biasa bisa tertahan ingatan SDK. Melempar galat bila server tidak menjawab. */
export async function adaIdentitas() {
  const { uid } = wajibOnline();
  return batasWaktu(fb.F.runTransaction(fb.fs, async (tx) => (await tx.get(refMeta(uid, 'identitas'))).exists()));
}
/** Keikutsertaan akun ini sebagai beta tester DraftVision: { no, nama, sejak, kode }, atau null bila tidak terdaftar. Gagal terhubung: melempar galat. */
export async function bacaBeta() {
  const email = pengguna()?.email?.toLowerCase();
  if (!emailDinas(email)) return null;
  let x;
  try { x = (await batasWaktu(fb.F.getDocFromServer(fb.F.doc(fb.fs, 'betaTester', email)), 10000)).data(); } catch (e) {
    if (e.code === 'permission-denied') return null;
    throw e;
  }
  return x?.aktif === true ? { no: x.no, nama: x.nama, sejak: x.sejak, kode: x.kode } : null;
}
/** Pembaca draft DraftVision (js/beta.js). Server hanya memberikannya kepada beta tester yang masih aktif (firestore.rules). Lewat REST, supaya tidak tertinggal di cache Firestore di perangkat. */
export async function bacaKodeBaca(sidik) {
  const u = wajibOnline();
  const minta = async () => {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/kodeDraftvision/${sidik}`,
      { headers: { Authorization: `Bearer ${await u.getIdToken()}`, ...await kepalaAppCheck() }, cache: 'no-store' });
    if (!r.ok) throw Object.assign(new Error(`Server menolak (${r.status})`), { code: r.status === 403 ? 'permission-denied' : 'unavailable' });
    const isi = (await r.json()).fields?.isi?.stringValue;
    if (typeof isi !== 'string') throw new Error('kode pembaca tidak ada');
    return isi;
  };
  return batasWaktu(minta(), 30000);
}
/** Persetujuan kebijakan yang tercatat di akun: { v, t }, atau null bila belum ada atau perangkat offline. */
export async function bacaPersetujuan() {
  if (!uidAktif || !fb || !navigator.onLine) return null;
  const j = (await batasWaktu(fb.F.getDocFromServer(refMeta(uidAktif, 'persetujuan')), 8000)).data()?.j;
  const x = j ? JSON.parse(j) : null;
  return typeof x?.v === 'string' ? x : null;
}
/** Catat persetujuan kebijakan di akun. Resolve true bila server sudah menyimpannya. */
export async function catatPersetujuan(v, t) {
  if (!uidAktif || !fb || !navigator.onLine) return false;
  await batasWaktu(fb.F.setDoc(refMeta(uidAktif, 'persetujuan'), { j: JSON.stringify({ v, t }), u: Date.now() }));
  return true;
}

export const statusSinkron = () => ({ aktif: !!uidAktif, tertunda, online: navigator.onLine });

/**
 * Mulai sinkronisasi untuk pengguna. Resolve setelah data awal setiap koleksi diterima
 * (atau setelah batas waktu bila offline). Akun Umum hanya menyinkronkan setelan: koleksi data, PIN, dan identitas khusus pegawai.
 * @param {object} h { terapkan(): setelah ada perubahan dari cloud, setelan(remote|null, u, dariServer), pin(remote|null, dariServer),
 * identitas(remote|null, dariServer), dicabut(): sesi dikeluarkan dari perangkat lain, kunciBeda(): kunci data di server bukan yang dipakai di sini,
 * galat(e), status() }
 */
/** Isi `j` dokumen cloud sebagai objek; null bila kosong, rusak, atau bukan objek. */
function bacaJ(j) {
  if (typeof j !== 'string' || !j) return null;
  try {
    const o = JSON.parse(j);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}

/** Batas galat untuk pendengar cloud: satu pembaruan yang gagal dicatat dan dilaporkan, pendengarnya tetap hidup. */
const jaga = (h, fn) => async (snap) => {
  try { await fn(snap); } catch (e) { console.error('sinkron', e); h.galat?.(e); }
};

export function mulai(uid, h) {
  berhenti();
  modeLokal = false;
  uidAktif = uid;
  onStatus = h.status || (() => {});
  terapkanLagi = h.terapkan;
  const pegawai = emailDinas(pengguna()?.email);
  const koleksi = pegawai ? STORES : [];
  if (pegawai) setKaitSinkron({ put: kirim, del: kirimHapus });

  let menunggu = koleksi.length + (pegawai ? 3 : 1);
  let selesaiAwal;
  const awal = new Promise((res) => { selesaiAwal = res; });
  const satuSelesai = () => { if (--menunggu === 0) selesaiAwal(); };
  setTimeout(selesaiAwal, 8000);

  for (const store of koleksi) {
    let pertama = true;
    let sudahRekonsiliasi = false;
    const un = fb.F.onSnapshot(fb.F.collection(fb.fs, 'users', uid, store), { includeMetadataChanges: true }, jaga(h, async (snap) => {
      let berubah = false;
      const remoteU = new Map();
      for (const d of snap.docs) remoteU.set(d.id, d.data().u || 0);
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') continue;
        const r = ch.doc.data();
        if (bacaHapus()[`${store}/${ch.doc.id}`] >= (r.u || 0)) continue; // sudah dihapus di sini, tandanya dikirim di bawah
        const lokal = await db.get(store, ch.doc.id);
        if (lokal && (lokal._ubah || 0) >= (r.u || 0)) continue;
        if (r.h) { if (lokal) { await db.delLokal(store, ch.doc.id); berubah = true; } } else if (r.j) {
          const rec = await isiBaca(uid, `${store}/${ch.doc.id}`, r);
          // data rusak, tidak bisa dibuka, atau tidak cocok dengan id dokumennya dilewati, agar perubahan lain tetap diterapkan
          if (!rec || rec.id !== ch.doc.id) { console.warn('data cloud dilewati', store, ch.doc.id); continue; }
          await db.putLokal(store, rec);
          berubah = true;
        }
      }
      if (!snap.metadata.fromCache) {
        const sampai = snap.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => [store, d.id, d.data().u || 0]);
        if (hapusCatatan(sampai)) onStatus();
      }
      if (pertama) { pertama = false; satuSelesai(); }
      if (!sudahRekonsiliasi && !snap.metadata.fromCache) {
        // Hanya setelah data dari server diterima: kirim data lokal yang lebih baru / belum ada di cloud
        // (mis. data sebelum login). Jangan dilakukan dari cache offline agar tidak menimpa data cloud yang lebih baru.
        sudahRekonsiliasi = true;
        for (const [k, t] of Object.entries(bacaHapus())) {
          if (!k.startsWith(`${store}/`)) continue;
          const id = k.slice(store.length + 1);
          if (await db.get(store, id)) { ubahHapus(k, 0); continue; } // dibuat lagi (mis. dari cadangan)
          const p = fb.F.setDoc(refStore(store, id), { j: null, u: t, h: true });
          p.then(() => ubahHapus(k, 0), () => {});
          lacak(p);
        }
        for (const rec of await db.all(store)) {
          if ((rec._ubah || 0) > 0 && (rec._ubah || 0) > (remoteU.get(rec.id) ?? -1)) kirim(store, rec);
        }
      }
      cekSisa(snap, snap.docs);
      if (berubah) h.terapkan();
    }), (e) => { h.galat?.(e); satuSelesai(); });
    lepas.push(un);
  }

  let pertamaSet = true;
  lepas.push(fb.F.onSnapshot(refSetelan(), { includeMetadataChanges: true }, jaga(h, async (snap) => {
    const r = snap.data();
    // dariServer=false: data dari cache offline (jangan dipakai untuk menimpa cloud)
    const isi = await isiBaca(uid, 'meta/setelan', r);
    if (isi !== undefined) await h.setelan(isi, r?.u || 0, !snap.metadata.fromCache);
    if (r && !snap.metadata.fromCache && !snap.metadata.hasPendingWrites) hapusCatatan([['meta', 'setelan', r.u || 0]]);
    cekSisa(snap, pegawai ? [snap] : []);
    if (pertamaSet) { pertamaSet = false; satuSelesai(); }
  }), (e) => { h.galat?.(e); satuSelesai(); }));

  let pertamaPin = true;
  if (pegawai) lepas.push(fb.F.onSnapshot(refPin(), { includeMetadataChanges: true }, jaga(h, async (snap) => {
    const r = snap.data();
    const isi = await isiBaca(uid, 'meta/pin', r);
    if (isi !== undefined) await h.pin(isi, !snap.metadata.fromCache);
    if (r && !snap.metadata.fromCache && !snap.metadata.hasPendingWrites) hapusCatatan([['meta', 'pin', r.u || 0]]);
    cekSisa(snap, [snap]);
    if (pertamaPin) { pertamaPin = false; satuSelesai(); }
  }), (e) => { h.galat?.(e); satuSelesai(); }));

  let pertamaIdent = true;
  if (pegawai) lepas.push(fb.F.onSnapshot(refMeta(uid, 'identitas'), { includeMetadataChanges: true }, jaga(h, async (snap) => {
    const r = snap.data();
    const isi = await isiBaca(uid, 'meta/identitas', r);
    if (isi !== undefined) await h.identitas(isi, !snap.metadata.fromCache);
    cekSisa(snap, [snap]);
    if (pertamaIdent) { pertamaIdent = false; satuSelesai(); }
  }), (e) => { h.galat?.(e); satuSelesai(); }));

  // akun ini dikunci dari perangkat lain, atau kuncinya diganti baru (mulai dari kosong)
  if (pegawai) lepas.push(fb.F.onSnapshot(refKunci(uid), { includeMetadataChanges: true }, jaga(h, async (snap) => {
    if (!snap.exists() || snap.metadata.fromCache || sedangMengunci) return;
    const dok = dokKunci(snap.data());
    kodeTersimpan = dok.s;
    if (dok.id !== kunci?.id) h.kunciBeda?.();
  }), (e) => console.warn('pantau kunci', e)));

  lepas.push(fb.F.onSnapshot(refMeta(uid, 'sesi'), { includeMetadataChanges: true }, async (snap) => {
    try { if (await sesiDicabut(snap.data()?.u || 0)) h.dicabut?.(); } catch (e) { console.warn('cek sesi', e); }
  }, (e) => console.warn('cek sesi', e)));
  // dikeluarkan satu per satu dari perangkat lain (hanya berlaku untuk login sebelum tanda itu dibuat)
  lepas.push(fb.F.onSnapshot(refMeta(uid, `cabut_${idPerangkat()}`), { includeMetadataChanges: true }, async (snap) => {
    const t = Number(snap.data()?.u);
    if (!snap.exists() || snap.metadata.fromCache || !Number.isFinite(t)) return;
    try {
      const u = fb.auth.currentUser;
      if (u && t > (await waktuLogin(u)) * 1000) {
        await fb.F.deleteDoc(snap.ref).catch(() => {});
        h.dicabut?.();
      }
    } catch (e) { console.warn('cek cabut', e); }
  }, (e) => console.warn('cek cabut', e)));
  catatPerangkat(fb.auth.currentUser);

  window.addEventListener('online', onStatus);
  window.addEventListener('offline', onStatus);
  return awal;
}

/** Hapus semua data akun di server; `meta` memilih dokumen meta yang ikut dihapus. meta terakhir: bila terputus, kuncinya masih ada dan bisa diulang. */
async function hapusIsi(u, meta) {
  const { F, fs } = fb;
  for (const koleksi of emailDinas(u.email) ? [...STORES, 'meta'] : ['meta']) { // sisa lain dihapus server (bersihkanEmailDinas)
    const snap = await batasWaktu(F.getDocsFromServer(F.collection(fs, 'users', u.uid, koleksi)));
    const docs = snap.docs.filter((d) => koleksi !== 'meta' || meta(d.id));
    for (let i = 0; i < docs.length; i += 400) {
      const b = F.writeBatch(fs);
      docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
      await batasWaktu(b.commit(), 30000);
    }
  }
}
/**
 * Password lupa dan kode pemulihan hilang: isi akun di server tidak bisa dibuka siapa pun lagi. Hapus isinya supaya akunnya bisa dipakai dari awal.
 * Harus dipanggil tepat setelah cekPasswordAkun(). Data yang masih ada di perangkat ini tidak disentuh.
 */
export async function kosongkanAkun() {
  const u = wajibOnline();
  await keluarkanPerangkatLain();
  berhenti();
  await hapusIsi(u, (id) => ['setelan', 'pin', 'identitas', 'kunci'].includes(id));
  await lupakanKunci();
  await db.kvSet(KV_DICEK, { uid: u.uid, s: 'baru' });
}
/**
 * Hapus akun yang sedang masuk beserta seluruh datanya di server (users/{uid}/...), lalu akun login-nya.
 * Harus dipanggil tepat setelah konfirmasiAkun() (Firebase mewajibkan login baru untuk menghapus akun).
 * Perangkat lain dikeluarkan dulu. Yang tetap ada: meta/sesi (tidak bisa dihapus menurut aturan, hanya berisi waktu),
 * catatan verifikasi QR dokumen yang sudah terbit dan register nomor BA (agar dokumen tercetak tetap bisa dicek).
 */
export async function hapusAkun() {
  const u = wajibOnline();
  await keluarkanPerangkatLain();
  berhenti();
  await hapusIsi(u, (id) => id !== 'sesi');
  await fb.A.deleteUser(u);
  kosongkanCatatan();
  await bersihkanCache();
}

export function berhenti() {
  lepas.forEach((f) => f());
  lepas = [];
  uidAktif = null;
  setKaitSinkron(null);
}

/**
 * Keluar dengan aman: tunggu perubahan terkirim (bila online), lalu hapus cache Firestore di perangkat.
 * @returns {Promise<boolean>} false bila masih ada perubahan yang belum terkirim (offline).
 */
export async function keluar({ paksa = false } = {}) {
  if (!fb) return true;
  if (tertunda > 0 && !paksa) {
    if (!navigator.onLine) return false;
    await Promise.race([antrean, jeda(5000)]);
    await Promise.race([fb.F.waitForPendingWrites(fb.fs), new Promise((r) => setTimeout(r, 10000))]);
    if (tertunda > 0) return false;
  }
  const u = fb.auth.currentUser;
  berhenti();
  if (u && navigator.onLine) await Promise.race([fb.F.deleteDoc(refMeta(u.uid, `perangkat_${idPerangkat()}`)).catch(() => {}), jeda(3000)]);
  await fb.A.signOut(fb.auth);
  sandiIngat = ''; kodeAwal = '';
  await bersihkanCache();
  return true;
}
