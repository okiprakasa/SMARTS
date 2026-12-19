// Login (Firebase Authentication) & sinkronisasi data (Cloud Firestore).
//
// Prinsip: aplikasi tetap membaca/menulis IndexedDB lokal (cepat & offline). Saat pengguna masuk,
// setiap perubahan lokal dikirim ke Firestore, dan perubahan dari perangkat lain diterapkan ke lokal.
// Konflik diselesaikan "yang terakhir diubah menang" memakai _ubah (milidetik).
//
// Struktur Firestore:  users/{uid}/{store}/{id}  = { j: JSON rekaman | null, u: _ubah, h: true bila dihapus }
//                      users/{uid}/meta/setelan  = { j: JSON setelan bersama, u: waktu ubah }
//                      users/{uid}/meta/pin      = { j: JSON sidik PIN Laporan BA (lihat pin.js), u: waktu ubah }
import { FIREBASE_CONFIG } from './firebase-config.js';
import { db, STORES, setKaitSinkron } from './db.js';

const VERSI_SDK = '13.5.1';
const CDN = `https://www.gstatic.com/firebasejs/${VERSI_SDK}/`;
/** Kunci setelan yang ikut disinkronkan (sisanya khusus perangkat, mis. tema). */
export const KUNCI_SETELAN_SINKRON = ['profilId', 'opts', 'jenisBarangDiBa', 'counters'];

let fb = null;          // { auth, fs, A, F }
let lepas = [];         // fungsi berhenti-dengar onSnapshot
let uidAktif = null;
let tertunda = 0;       // jumlah tulisan yang belum dikonfirmasi server
let onStatus = () => {};

export const aktif = () => !!FIREBASE_CONFIG;
export const siap = () => !!fb;

/** Muat SDK Firebase dari CDN (di-cache service worker setelah pertama kali). */
export async function muat() {
  if (fb) return fb;
  const [appM, A, F] = await Promise.all([
    import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js'),
  ]);
  const app = appM.initializeApp(FIREBASE_CONFIG);
  const auth = A.getAuth(app);
  auth.languageCode = 'id';
  const fs = F.initializeFirestore(app, {
    localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
  });
  fb = { auth, fs, A, F };
  return fb;
}

// ------------------------------------------------------------------ akun
export const pantauAkun = (cb) => fb.A.onAuthStateChanged(fb.auth, cb);
export const pengguna = () => fb?.auth.currentUser || null;
export async function masuk(email, pw) {
  const kirimMasuk = () => fb.A.signInWithEmailAndPassword(fb.auth, email.trim(), pw);
  try { return await kirimMasuk(); } catch (e) {
    if (!gagalSimpanSesi(e)) throw e;
    await jeda(500); // penyimpanan HP sedang lambat: coba sekali lagi
    return kirimMasuk();
  }
}
// Tautan "lanjut" di email memakai alamat aplikasi; bila domainnya belum diizinkan di Firebase, kirim tanpa tautan lanjut.
const GALAT_URL = ['auth/unauthorized-continue-uri', 'auth/invalid-continue-uri', 'auth/missing-continue-uri', 'auth/unauthorized-domain'];
async function kirimVerifikasi(user) {
  try {
    await fb.A.sendEmailVerification(user, { url: location.origin + location.pathname });
  } catch (e) {
    if (!GALAT_URL.includes(e?.code)) throw e;
    await fb.A.sendEmailVerification(user);
  }
}
/** Galat pengiriman email verifikasi saat mendaftar (akun tetap sudah dibuat), untuk ditampilkan di layar verifikasi. */
export let galatVerifikasi = null;
export async function daftar(email, pw) {
  const cred = await fb.A.createUserWithEmailAndPassword(fb.auth, email.trim(), pw);
  galatVerifikasi = null;
  try { await kirimVerifikasi(cred.user); } catch (e) { galatVerifikasi = e; console.warn('kirim verifikasi', e); }
  return cred.user;
}
export const kirimUlangVerifikasi = () => kirimVerifikasi(fb.auth.currentUser);
export async function lupaPassword(email) {
  try {
    await fb.A.sendPasswordResetEmail(fb.auth, email.trim(), { url: location.origin + location.pathname });
  } catch (e) {
    if (!GALAT_URL.includes(e?.code)) throw e;
    await fb.A.sendPasswordResetEmail(fb.auth, email.trim());
  }
}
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
 * Resolve false bila password sudah diganti tetapi sesinya gagal disimpan (mungkin diminta masuk lagi).
 */
export async function gantiPassword(lama, baru) {
  await cekPasswordAkun(lama);
  try {
    await fb.A.updatePassword(fb.auth.currentUser, baru);
    return true;
  } catch (e) {
    if (!gagalSimpanSesi(e)) throw e;
  }
  // server kemungkinan besar sudah mengganti: pastikan dengan password baru, sekaligus menyimpan ulang sesinya
  const BELUM = 'Password belum berhasil diganti. Silakan coba lagi.';
  try {
    return await cekPasswordAkun(baru, { salah: BELUM, coba: 3 });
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
    'auth/user-not-found': 'Akun dengan email ini belum terdaftar.',
    'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk atau gunakan "Lupa password".',
    'auth/weak-password': 'Password terlalu lemah (minimal 8 karakter, kombinasikan huruf & angka).',
    'auth/password-does-not-meet-requirements': 'Password belum memenuhi syarat keamanan (panjang, huruf besar/kecil, angka).',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.',
    'auth/quota-exceeded': 'Batas pengiriman email harian Firebase tercapai. Coba lagi besok.',
    'auth/requires-recent-login': 'Sesi sudah lama. Keluar lalu masuk kembali.',
    'auth/network-request-failed': 'Tidak ada koneksi internet.',
    'auth/user-disabled': 'Akun ini dinonaktifkan admin.',
    'auth/operation-not-allowed': 'Login email/password belum diaktifkan di Firebase Console.',
    'auth/unauthorized-domain': 'Domain aplikasi belum didaftarkan di Firebase (Security › Authentication › Settings › Authorized domains).',
    'auth/invalid-api-key': 'Konfigurasi Firebase tidak valid (apiKey).',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Konfigurasi Firebase tidak valid (apiKey).',
    'auth/internal-error': 'Penyimpanan di perangkat ini sedang lambat atau terjadi gangguan. Tutup lalu buka lagi aplikasi, kemudian coba lagi.',
    'permission-denied': 'Akun belum diizinkan mengakses data.',
    unavailable: 'Server tidak dapat dihubungi. Data tetap tersimpan di perangkat.',
  };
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
// aplikasi ditutup. { 'store/id': [waktu pertama tertunda, _ubah terakhir] }; hanya sounding & laporan.
const KUNCI_CATATAN = 'belumTerkirim';
const bacaCatatan = () => { try { return JSON.parse(localStorage.getItem(KUNCI_CATATAN)) || {}; } catch { return {}; } };
const tulisCatatan = (c) => { try { localStorage.setItem(KUNCI_CATATAN, JSON.stringify(c)); } catch { /* penuh */ } };
/** Dipanggil setiap rekaman disimpan; ubah = 0 berarti rekaman dihapus (tidak perlu diingatkan lagi). */
export function catatPerubahan(store, id, ubah) {
  if (store !== 'sounding' && store !== 'laporan') return;
  const c = bacaCatatan();
  const k = `${store}/${id}`;
  if (ubah) c[k] = [c[k]?.[0] || Date.now(), ubah]; else delete c[k];
  tulisCatatan(c);
}
/** Server sudah menyimpan versi `u` (atau yang lebih baru) dari rekaman-rekaman ini. */
function hapusCatatan(daftar) {
  const c = bacaCatatan();
  let berubah = false;
  for (const [store, id, u] of daftar) {
    const k = `${store}/${id}`;
    if (c[k] && c[k][1] <= u) { delete c[k]; berubah = true; }
  }
  if (berubah) tulisCatatan(c);
  return berubah;
}
export const kosongkanCatatan = () => localStorage.removeItem(KUNCI_CATATAN);
/** Rekaman yang belum sampai ke server: [{ store, id, t: waktu pertama tertunda }]. */
export const belumTerkirim = () => Object.entries(bacaCatatan()).map(([k, [t]]) => {
  const i = k.indexOf('/');
  return { store: k.slice(0, i), id: k.slice(i + 1), t };
});

// ------------------------------------------------------------------ sinkronisasi
const refStore = (store, id) => fb.F.doc(fb.fs, 'users', uidAktif, store, id);
const refSetelan = () => fb.F.doc(fb.fs, 'users', uidAktif, 'meta', 'setelan');

function lacak(p) {
  tertunda++;
  onStatus();
  p.catch((e) => console.warn('sinkron gagal', e)).finally(() => { tertunda--; onStatus(); });
}
const kirim = (store, rec) => {
  const p = fb.F.setDoc(refStore(store, rec.id), { j: JSON.stringify(rec), u: rec._ubah, h: false });
  p.then(() => { if (hapusCatatan([[store, rec.id, rec._ubah]])) onStatus(); }, () => {});
  lacak(p);
};
const kirimHapus = (store, id) => lacak(fb.F.setDoc(refStore(store, id), { j: null, u: Date.now(), h: true }));

export function kirimSetelan(settings) {
  if (!uidAktif || !fb) return;
  const bagi = Object.fromEntries(KUNCI_SETELAN_SINKRON.map((k) => [k, settings[k] ?? null]));
  lacak(fb.F.setDoc(refSetelan(), { j: JSON.stringify(bagi), u: settings._ubahSinkron || Date.now() }));
}

const refPin = () => fb.F.doc(fb.fs, 'users', uidAktif, 'meta', 'pin');
export function kirimPin(rec) {
  if (!uidAktif || !fb) return;
  lacak(fb.F.setDoc(refPin(), { j: JSON.stringify(rec), u: rec.u }));
}

export const statusSinkron = () => ({ aktif: !!uidAktif, tertunda, online: navigator.onLine });

/**
 * Mulai sinkronisasi untuk pengguna. Resolve setelah data awal setiap koleksi diterima
 * (atau setelah batas waktu bila offline).
 * @param {object} h { terapkan(): setelah ada perubahan dari cloud, setelan(remote|null, u, dariServer), pin(remote|null, dariServer), galat(e), status() }
 */
export function mulai(uid, h) {
  berhenti();
  uidAktif = uid;
  onStatus = h.status || (() => {});
  setKaitSinkron({ put: kirim, del: kirimHapus });

  let menunggu = STORES.length + 2;
  let selesaiAwal;
  const awal = new Promise((res) => { selesaiAwal = res; });
  const satuSelesai = () => { if (--menunggu === 0) selesaiAwal(); };
  setTimeout(selesaiAwal, 8000);

  for (const store of STORES) {
    let pertama = true;
    let sudahRekonsiliasi = false;
    const un = fb.F.onSnapshot(fb.F.collection(fb.fs, 'users', uid, store), { includeMetadataChanges: true }, async (snap) => {
      let berubah = false;
      const remoteU = new Map();
      for (const d of snap.docs) remoteU.set(d.id, d.data().u || 0);
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') continue;
        const r = ch.doc.data();
        const lokal = await db.get(store, ch.doc.id);
        if (lokal && (lokal._ubah || 0) >= (r.u || 0)) continue;
        if (r.h) { if (lokal) { await db.delLokal(store, ch.doc.id); berubah = true; } } else if (r.j) {
          await db.putLokal(store, JSON.parse(r.j));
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
        for (const rec of await db.all(store)) {
          if ((rec._ubah || 0) > 0 && (rec._ubah || 0) > (remoteU.get(rec.id) ?? -1)) kirim(store, rec);
        }
      }
      if (berubah) h.terapkan();
    }, (e) => { h.galat?.(e); satuSelesai(); });
    lepas.push(un);
  }

  let pertamaSet = true;
  lepas.push(fb.F.onSnapshot(refSetelan(), { includeMetadataChanges: true }, async (snap) => {
    const r = snap.data();
    // dariServer=false: data dari cache offline (jangan dipakai untuk menimpa cloud)
    await h.setelan(r?.j ? JSON.parse(r.j) : null, r?.u || 0, !snap.metadata.fromCache);
    if (pertamaSet) { pertamaSet = false; satuSelesai(); }
  }, (e) => { h.galat?.(e); satuSelesai(); }));

  let pertamaPin = true;
  lepas.push(fb.F.onSnapshot(refPin(), { includeMetadataChanges: true }, async (snap) => {
    const r = snap.data();
    await h.pin(r?.j ? JSON.parse(r.j) : null, !snap.metadata.fromCache);
    if (pertamaPin) { pertamaPin = false; satuSelesai(); }
  }, (e) => { h.galat?.(e); satuSelesai(); }));

  window.addEventListener('online', onStatus);
  window.addEventListener('offline', onStatus);
  return awal;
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
    await Promise.race([fb.F.waitForPendingWrites(fb.fs), new Promise((r) => setTimeout(r, 10000))]);
    if (tertunda > 0) return false;
  }
  berhenti();
  await fb.A.signOut(fb.auth);
  try { await fb.F.terminate(fb.fs); await fb.F.clearIndexedDbPersistence(fb.fs); } catch (e) { console.warn(e); }
  return true;
}
