// Cloud Functions SMARTS: verifikasi email akun dan lupa password dengan kode 6 angka, serta Masukan & Lapor Bug (dengan foto).
//
// Sejak v3.7.0 ada dua jenis akun, ditentukan dari email yang sudah terverifikasi: Pegawai (@kemenkeu.go.id, boleh memakai
// data & laporan) dan Umum (email lain, hanya kalkulator & panduan). Kenapa kode, bukan tautan: email bawaan Firebase
// (verifikasi & reset password, berisi tautan …firebaseapp.com) ditahan karantina Microsoft Defender Kemenkeu sebagai Phish.
// Email kode ini dikirim dari Gmail khusus aplikasi, tanpa tautan sama sekali.
//
// Firestore (hanya server yang menulis; aturan menolak semua akses aplikasi kecuali baca statusDinas milik sendiri):
//   kodeDinas/{uid}            = { email, hash, kadaluarsa, salah, kirimPada, tgl, nHari }   kode verifikasi akun baru
//   kodeReset/{sidik email}    = { email, hash, kadaluarsa, salah, kirimPada, tgl, nHari }   kode lupa password
//   statusDinas/{uid}          = { email, pada }                                              email dinas terverifikasi
//   emailDinasTerpakai/{email} = { uid, pada }                                                satu email untuk satu akun
//   kirimDinasHarian/{tgl}     = { n }                                                        batas kirim seluruh aplikasi
//   kirimIpHarian/{tgl_sidik}  = { n }                                                        batas kirim per IP (lupa password & akun Umum)
//   kirimIpHarian/{tgl_sidik}_dinas = { n }                                                   batas kirim per IP (akun Dinas, lebih longgar)
//   masukanHarian/{tgl_uid}    = { n, terima }                                                batas Masukan & Lapor Bug per akun & email terima kasihnya
//   masukanHarian/{tgl}        = { n, terima }                                                batas Masukan & Lapor Bug seluruh aplikasi & email terima kasihnya
//   galat/{sidik}              = { v, j, l, n, pertama, terakhir }                            galat aplikasi per versi, jenis, dan letak (tanpa pengguna)
//   galatHarian/{tgl_uid}      = { n }                                                        batas laporan galat per akun
//   galatHarian/{tgl}          = { n, email }                                                 batas laporan galat seluruh aplikasi & email pemberitahuannya
//
// Rahasia: GMAIL_SANDI_APLIKASI = Sandi Aplikasi akun Gmail pengirim (lihat FIREBASE.md).
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const logger = require('firebase-functions/logger');
const { defineSecret } = require('firebase-functions/params');
const functionsV1 = require('firebase-functions/v1');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

initializeApp();
const db = getFirestore();
const auth = getAuth();

/**
 * SAKELAR App Check. false = hanya mencatat di log (tanda: 'ada' / 'tidak'); true = permintaan tanpa tanda App Check yang sah
 * ditolak sebelum fungsi berjalan. Baru berlaku setelah deploy. Kapan boleh dinyalakan: lihat KEAMANAN.md.
 */
const WAJIB_APP_CHECK = true; // sejak 29 Desember 2026
const enforceAppCheck = WAJIB_APP_CHECK || process.env.UJI_APP_CHECK === '1'; // env hanya untuk uji, dan hanya bisa memperketat

/** Daftar alamat di X-Forwarded-For, urut dari yang paling awal. */
const alamatTerusan = (req) => String(req.rawRequest?.headers?.['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
/**
 * Alamat jaringan pengirim: alamat TERAKHIR, karena itu yang ditambahkan server Google. Alamat sebelumnya (termasuk req.ip bawaan
 * Functions Framework, yaitu alamat pertama) bisa diisi sendiri oleh pengirim.
 */
const alamatPengirim = (req) => alamatTerusan(req).pop() || req.rawRequest?.ip || 'tanpa-ip';

/**
 * Pembungkus fungsi panggilan: galat yang tidak terduga dicatat di log lalu dijawab dengan pesan umum,
 * agar rincian internal (pesan Admin SDK, jejak tumpukan) tidak sampai ke aplikasi. Data harus berupa objek.
 */
const aman = (opsi, fn) => onCall({ enforceAppCheck, ...opsi }, async (req) => {
  // tanpa data pengguna; hop = jumlah alamat di X-Forwarded-For, lebih dari 1 berarti pengirim menyisipkan alamat sendiri
  const hop = alamatTerusan(req).length;
  logger.info('App Check', { tanda: req.app ? 'ada' : 'tidak', fungsi: process.env.K_SERVICE || '', hop });
  if (req.data !== null && req.data !== undefined && (typeof req.data !== 'object' || Array.isArray(req.data))) {
    throw new HttpsError('invalid-argument', 'Permintaan tidak valid.');
  }
  try {
    return await fn(req);
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('galat tak terduga', e);
    throw new HttpsError('internal', 'Terjadi gangguan di server. Coba lagi beberapa saat lagi.');
  }
});

const WILAYAH = 'asia-southeast2'; // Jakarta, sama dengan Firestore
setGlobalOptions({ region: WILAYAH, maxInstances: 3 });

const SANDI = defineSecret('GMAIL_SANDI_APLIKASI');
const PENGIRIM = 'smarts.noreply@gmail.com';
const POLA_DINAS = /^[a-z0-9._%+-]+@kemenkeu\.go\.id$/;
const POLA_EMAIL = /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const emailSah = (e) => e.length <= 254 && POLA_EMAIL.test(e);
const BERLAKU_MS = 15 * 60 * 1000;   // kode berlaku 15 menit
const JEDA_MS = 60 * 1000;           // kirim ulang paling cepat 1 menit
const MAKS_PER_HARI = 5;             // per akun / per email
const MAKS_IP_HARIAN = 20;           // kode lupa password & akun Umum per alamat IP
const MAKS_IP_DINAS = 100;           // kode akun Dinas per alamat IP: longgar, karena satu kantor bisa berbagi satu IP
const MAKS_APLIKASI_HARIAN = 300;    // seluruh aplikasi (batas Gmail sekitar 500/hari)
const MAKS_DAFTAR_HARIAN = 250;      // pendaftaran berhenti lebih dulu, sisanya dicadangkan untuk lupa password pegawai
const MAKS_UMUM_HARIAN = 200;        // email Umum berhenti lebih dulu, sisanya dicadangkan untuk pegawai
const MAKS_SALAH = 5;                // salah ketik per kode

/** Tanggal hari ini di WIB (YYYY-MM-DD), untuk batas harian. */
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const sidik = (kunci, email, kode) => sha(`${kunci}|${email}|${kode}`);
const normalEmail = (e) => (typeof e === 'string' ? e.slice(0, 320).trim().toLowerCase() : '');
/** Kode 6 angka dari input pengguna: hanya angka, panjang dibatasi sebelum diproses. */
const bersihKode = (k) => (typeof k === 'string' || typeof k === 'number' ? String(k).slice(0, 32).replace(/\D/g, '') : '');

// Syarat password: sama dengan js/sandi.js (Admin SDK tidak menjalankan Password policy Firebase Console).
const SIMBOL = /[\^$*.[\]{}()?"!@#%&/\\,><':;|_~]/;
const UMUM = ['password', 'passwort', 'katasandi', 'sandi', 'rahasia', 'admin', 'qwerty', 'qwertyuiop', 'smarts', 'sounding', 'beacukai', 'bismillah', 'indonesia', 'kemenkeu', 'abc', 'abcd'];
function cekPassword(pw, email) {
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 128 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/\d/.test(pw) || !SIMBOL.test(pw)) {
    return 'Password minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.';
  }
  const kecil = pw.toLowerCase();
  const nama = email.split('@')[0];
  if (nama.length >= 4 && kecil.includes(nama)) return 'Password tidak boleh memuat nama email Anda.';
  if (UMUM.includes(kecil.replace(/[^a-z]/g, ''))) return 'Password terlalu umum dan mudah ditebak. Pakai kata lain.';
  return '';
}

/**
 * Buat kode baru di refK (dengan batas jeda, harian per kunci, dan harian aplikasi), lalu kirim emailnya.
 * refBatas: dokumen batas tambahan { ref, maks, pesan } (mis. per IP), boleh null.
 * maksHarian: batas harian seluruh aplikasi untuk email dinas pada permintaan ini.
 * terkirim=false (email tidak terdaftar): semua batas diperiksa dan dicatat sama persis, tetapi email tidak dikirim dan
 * emailnya tidak disimpan. Tanpa ini, penolakan "tunggu satu menit" hanya muncul untuk email yang punya akun.
 */
async function buatDanKirimKode({ refK, kunci, email, subjek, isi, refBatas = null, maksHarian = MAKS_APLIKASI_HARIAN, terkirim = true }) {
  const kode = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const tgl = hariIni();
  const refH = db.doc(`kirimDinasHarian/${tgl}`);
  await db.runTransaction(async (tx) => {
    const [sK, sH, sB] = await Promise.all([tx.get(refK), tx.get(refH), refBatas ? tx.get(refBatas.ref) : null]);
    const k = sK.exists ? sK.data() : null;
    const nHari = k && k.tgl === tgl ? k.nHari || 0 : 0;
    if (k?.kirimPada && Date.now() - k.kirimPada.toMillis() < JEDA_MS) {
      throw new HttpsError('resource-exhausted', 'Tunggu satu menit sebelum meminta kode lagi.');
    }
    if (nHari >= MAKS_PER_HARI) throw new HttpsError('resource-exhausted', `Batas ${MAKS_PER_HARI} kali kirim kode per hari tercapai. Coba lagi besok.`);
    if (refBatas && (sB.exists ? sB.data().n : 0) >= refBatas.maks) throw new HttpsError('resource-exhausted', refBatas.pesan);
    if ((sH.exists ? sH.data().n : 0) >= (POLA_DINAS.test(email) ? maksHarian : MAKS_UMUM_HARIAN)) {
      throw new HttpsError('resource-exhausted', 'Mohon maaf, kuota pendaftaran dan pengiriman kode hari ini sudah habis. Silakan coba lagi besok mulai pukul 00.00 WIB.');
    }
    tx.set(refK, {
      email: terkirim ? email : '', hash: terkirim ? sidik(kunci, email, kode) : sha(crypto.randomBytes(32)), kadaluarsa: Timestamp.fromMillis(Date.now() + BERLAKU_MS),
      salah: 0, kirimPada: FieldValue.serverTimestamp(), tgl, nHari: nHari + 1,
    });
    if (terkirim) tx.set(refH, { n: FieldValue.increment(1) }, { merge: true });
    if (refBatas) tx.set(refBatas.ref, { n: FieldValue.increment(1) }, { merge: true });
  });
  if (!terkirim) return { email, berlakuMenit: BERLAKU_MS / 60000 };

  const kirim = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: PENGIRIM, pass: SANDI.value() } });
  try {
    await kirim.sendMail({
      from: `"SMARTS" <${PENGIRIM}>`,
      to: email,
      subject: `${subjek}: ${kode}`,
      text: [
        `${isi}: ${kode}`,
        '',
        'Kode berlaku 15 menit. Masukkan kode ini di aplikasi SMARTS.',
        'Jangan berikan kode ini kepada siapa pun, termasuk yang mengaku petugas SMARTS.',
        '',
        'Bila Anda tidak meminta kode ini, abaikan email ini.',
      ].join('\n'),
    });
  } catch (e) {
    console.error('kirim email gagal', e);
    await refK.delete().catch(() => {}); // jangan tinggalkan kode yang tidak pernah terkirim (jeda 1 menit ikut hilang)
    throw new HttpsError('unavailable', 'Email kode gagal dikirim. Coba lagi beberapa saat lagi.');
  }
  return { email, berlakuMenit: BERLAKU_MS / 60000 };
}

/**
 * Periksa kode di refK. Salah: hitungan salah bertambah dan resolve { ok: false, sisa }.
 * Benar: resolve { ok: true, email } TANPA menghapus kode (dihapus setelah tindakannya berhasil).
 */
async function periksaKode(refK, kunci, kode) {
  if (kode.length !== 6) throw new HttpsError('invalid-argument', 'Kode terdiri dari 6 angka.');
  return db.runTransaction(async (tx) => {
    const sK = await tx.get(refK);
    if (!sK.exists) throw new HttpsError('failed-precondition', 'Belum ada kode yang berlaku. Minta kode baru.');
    const k = sK.data();
    if (k.kadaluarsa.toMillis() < Date.now()) throw new HttpsError('deadline-exceeded', 'Kode sudah kedaluwarsa. Minta kode baru.');
    if ((k.salah || 0) >= MAKS_SALAH) throw new HttpsError('resource-exhausted', 'Terlalu banyak kode salah. Minta kode baru.');
    const cocok = crypto.timingSafeEqual(Buffer.from(sidik(kunci, k.email, kode)), Buffer.from(k.hash));
    if (!cocok) {
      const salah = (k.salah || 0) + 1;
      tx.update(refK, { salah });
      return { ok: false, sisa: MAKS_SALAH - salah };
    }
    return { ok: true, email: k.email };
  });
}

/** Batas kirim per alamat IP per hari. Akun Dinas dihitung terpisah, agar pendaftaran sekantor tidak menghabiskan jatah lupa password. */
const batasIp = (req, { dinas = false } = {}) => ({
  ref: db.doc(`kirimIpHarian/${hariIni()}_${sha(alamatPengirim(req)).slice(0, 32)}${dinas ? '_dinas' : ''}`),
  maks: dinas ? MAKS_IP_DINAS : MAKS_IP_HARIAN, pesan: 'Terlalu banyak permintaan kode dari jaringan ini hari ini. Coba lagi besok.',
});

/**
 * Tandai email akun terbukti milik pemiliknya: emailVerified di Firebase Auth, dan untuk email dinas catatan statusDinas.
 * Emailnya ikut ditulis agar yang terverifikasi pasti email yang menerima kode, bukan email yang diganti sesudahnya.
 */
async function tandaiTerverifikasi(uid, email, tambahan = {}) {
  await auth.updateUser(uid, { email, emailVerified: true, ...tambahan });
  if (!POLA_DINAS.test(email)) return;
  const b = db.batch();
  b.set(db.doc(`emailDinasTerpakai/${email}`), { uid, pada: FieldValue.serverTimestamp() });
  b.set(db.doc(`statusDinas/${uid}`), { email, pada: FieldValue.serverTimestamp() });
  await b.commit();
}

/** Akun yang sedang masuk, dengan email yang BELUM terverifikasi. */
function akunBaru(req) {
  const a = req.auth;
  if (!a) throw new HttpsError('unauthenticated', 'Masuk akun dulu.');
  const email = normalEmail(a.token.email);
  if (!emailSah(email)) throw new HttpsError('invalid-argument', 'Format email tidak valid.');
  if (a.token.email_verified === true) throw new HttpsError('already-exists', 'Email akun ini sudah terverifikasi.');
  return { uid: a.uid, email };
}

// ------------------------------------------------------------------ verifikasi akun baru
// (Nama fungsi dipertahankan dari v3.6.0 agar tidak perlu menghapus fungsi lama di server.)
exports.kirimKodeDinas = aman({ secrets: [SANDI] }, async (req) => {
  const { uid, email } = akunBaru(req);
  return buatDanKirimKode({
    refK: db.doc(`kodeDinas/${uid}`), kunci: uid, email,
    subjek: 'Kode verifikasi akun SMARTS', isi: 'Kode verifikasi akun SMARTS Anda',
    refBatas: batasIp(req, { dinas: POLA_DINAS.test(email) }), maksHarian: MAKS_DAFTAR_HARIAN,
  });
});

exports.cekKodeDinas = aman({}, async (req) => {
  const { uid, email } = akunBaru(req);
  const refK = db.doc(`kodeDinas/${uid}`);
  const h = await periksaKode(refK, uid, bersihKode(req.data?.kode));
  if (!h.ok) return h;
  if (h.email !== email) { await refK.delete(); throw new HttpsError('failed-precondition', 'Belum ada kode yang berlaku. Minta kode baru.'); }
  await tandaiTerverifikasi(uid, h.email);
  await refK.delete();
  return h;
});

// ------------------------------------------------------------------ lupa password (tanpa login)
// Jawaban, batas, dan lama menjawab tidak membedakan email terdaftar atau tidak, agar tidak bisa dipakai menebak siapa yang punya akun.
const WAKTU_JAWAB_MS = 4000; // mengirim email butuh ±1–3 detik; semua jawaban ditahan sampai selama ini
/** Jalankan fn dengan lama menjawab minimal ms, baik berhasil maupun ditolak. */
async function samakanWaktu(ms, fn) {
  const tunggu = new Promise((r) => { setTimeout(r, ms); });
  try { return await fn(); } finally { await tunggu; }
}
const refReset = (email) => db.doc(`kodeReset/${sha(email)}`);
const cariAkun = (email) => auth.getUserByEmail(email).catch((e) => {
  if (e?.code === 'auth/user-not-found') return null;
  throw e;
});

exports.kirimKodeReset = aman({ secrets: [SANDI] }, async (req) => {
  const email = normalEmail(req.data?.email);
  if (!emailSah(email)) throw new HttpsError('invalid-argument', 'Format email tidak valid.');
  return samakanWaktu(WAKTU_JAWAB_MS, async () => {
    const akun = await cariAkun(email);
    return buatDanKirimKode({
      refK: refReset(email), kunci: 'reset', email,
      subjek: 'Kode buat password baru SMARTS', isi: 'Kode untuk membuat password baru akun SMARTS Anda',
      refBatas: batasIp(req), terkirim: !!akun && !akun.disabled,
    });
  });
});

/**
 * hanyaCek: kodenya diperiksa dulu sebelum pengguna mengetik password baru. Kode salah dihitung di jatah yang sama, kode benar
 * tidak dihapus dan tidak memberi izin apa pun: saat password disimpan, kodenya diperiksa lagi dari awal.
 */
exports.cekKodeReset = aman({}, async (req) => {
  const email = normalEmail(req.data?.email);
  const password = req.data?.password;
  const hanyaCek = req.data?.hanyaCek === true;
  if (!emailSah(email)) throw new HttpsError('invalid-argument', 'Format email tidak valid.');
  const ep = hanyaCek ? '' : cekPassword(password, email);
  if (ep) throw new HttpsError('invalid-argument', ep);
  const refK = refReset(email);
  const h = await periksaKode(refK, 'reset', bersihKode(req.data?.kode));
  if (!h.ok) return h;
  if (hanyaCek) return { ok: true };
  const akun = await cariAkun(email);
  if (!akun || akun.disabled) { await refK.delete(); throw new HttpsError('failed-precondition', 'Akun tidak ditemukan. Minta kode baru.'); }
  // kode terbukti diterima di email itu: password diganti, email ikut terverifikasi
  await tandaiTerverifikasi(akun.uid, email, { password });
  // keluarkan semua perangkat: token jangka panjang dicabut, token yang masih aktif ditolak aturan lewat batas sesi
  await auth.revokeRefreshTokens(akun.uid);
  await db.doc(`users/${akun.uid}/meta/sesi`).set({ u: Math.floor(Date.now() / 1000) });
  await refK.delete();
  return { ok: true, email };
});

// Akun dihapus (dari aplikasi maupun Console): lepaskan email dinasnya dan hapus sisa data users/{uid}.
// meta/sesi dibiarkan (hanya berisi waktu): token perangkat lain yang masih aktif tetap ditolak aturan.
exports.bersihkanEmailDinas = functionsV1.region(WILAYAH).auth.user().onDelete(async (user) => {
  const refS = db.doc(`statusDinas/${user.uid}`);
  const sS = await refS.get();
  const b = db.batch();
  if (sS.exists) {
    const refT = db.doc(`emailDinasTerpakai/${sS.data().email}`);
    const sT = await refT.get();
    if (sT.exists && sT.data().uid === user.uid) b.delete(refT);
    b.delete(refS);
  }
  b.delete(db.doc(`kodeDinas/${user.uid}`));
  if (user.email) b.delete(refReset(normalEmail(user.email)));
  await b.commit();
  for (const kol of await db.doc(`users/${user.uid}`).listCollections()) {
    const tulis = db.bulkWriter();
    for (const d of await kol.listDocuments()) if (!(kol.id === 'meta' && d.id === 'sesi')) tulis.delete(d);
    await tulis.close();
  }
});

// ------------------------------------------------------------------ masukan & lapor bug
// Dikirim ke kotak masuk aplikasi (PENGIRIM) dengan Reply-To email pengguna, agar pengembang bisa membalas langsung.
// Foto sudah diperkecil di aplikasi (JPEG, sisi terpanjang 1600 px); di sini hanya diperiksa jenis dan ukurannya.
const JENIS_MASUKAN = { saran: 'Saran', bug: 'Lapor Bug', tanya: 'Pertanyaan' };
const MAKS_FOTO = 3;
const MAKS_FOTO_BYTE = 2 * 1024 * 1024;
const MAKS_MASUKAN_AKUN = 10;      // per akun per hari
const MAKS_MASUKAN_APLIKASI = 100; // seluruh aplikasi per hari (bersama kode verifikasi tetap di bawah batas Gmail)
const MAKS_TERIMA_KASIH = 50;      // email terima kasih seluruh aplikasi per hari; per akun satu kali sehari
const jenisGambar = (b) => (b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.slice(0, 4).toString('hex') === '89504e47' ? 'png' : '');

/**
 * Email terima kasih ke pengirim masukan: satu per akun per hari, dan berhenti lebih dulu agar jatah Gmail tetap ada untuk kode verifikasi.
 * Jatahnya dicatat sebelum mengirim. Tidak pernah melempar galat: masukannya sendiri sudah terkirim.
 */
async function kirimTerimaKasih(kirim, { email, judul, refA, refH }) {
  try {
    const boleh = await db.runTransaction(async (tx) => {
      const [sA, sH] = await Promise.all([tx.get(refA), tx.get(refH)]);
      if (sA.data()?.terima || (sH.data()?.terima || 0) >= MAKS_TERIMA_KASIH) return false;
      tx.set(refA, { terima: 1 }, { merge: true });
      tx.set(refH, { terima: FieldValue.increment(1) }, { merge: true });
      return true;
    });
    if (!boleh) return false;
    await kirim.sendMail({
      from: `"SMARTS" <${PENGIRIM}>`,
      to: email,
      subject: 'Terima kasih, masukan Anda sudah kami terima',
      text: [
        'Terima kasih sudah membantu memperbaiki SMARTS. Masukan Anda sudah kami terima:',
        '',
        judul,
        '',
        'Masukan Anda akan kami baca. Bila perlu keterangan tambahan, kami akan membalas ke email ini.',
        '',
        'Email ini terkirim otomatis, paling banyak satu kali sehari, walaupun Anda mengirim beberapa masukan.',
      ].join('\n'),
      headers: { 'Auto-Submitted': 'auto-generated' },
    });
    return true;
  } catch (e) {
    console.error('kirim terima kasih gagal', e);
    return false;
  }
}

// App Check tidak pernah diwajibkan di sini: pengguna yang reCAPTCHA-nya gagal harus tetap bisa melapor.
// Fungsi ini sudah dibatasi untuk akun terverifikasi dengan kuota harian.
exports.kirimMasukan = aman({ secrets: [SANDI], memory: '512MiB', enforceAppCheck: false }, async (req) => {
  const a = req.auth;
  if (!a) throw new HttpsError('unauthenticated', 'Masuk akun dulu.');
  if (a.token.email_verified !== true) throw new HttpsError('failed-precondition', 'Verifikasi email akun dulu.');
  const email = normalEmail(a.token.email);
  const d = req.data || {};
  const jenis = Object.hasOwn(JENIS_MASUKAN, d.jenis) ? d.jenis : 'saran';
  const teks = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
  const isi = teks(d.isi, 4000).trim();
  if (!isi) throw new HttpsError('invalid-argument', 'Isi masukan wajib diisi.');
  const judul = teks(d.judul, 120).replace(/\s+/g, ' ').trim() || isi.split('\n')[0].replace(/\s+/g, ' ').slice(0, 60);
  const info = teks(d.info, 1000);
  const foto = (Array.isArray(d.foto) ? d.foto : []).slice(0, MAKS_FOTO).map((f, i) => {
    const data = typeof f?.data === 'string' ? f.data : '';
    if (data.length > MAKS_FOTO_BYTE * 1.4) throw new HttpsError('invalid-argument', `Foto ${i + 1} terlalu besar.`);
    const b = Buffer.from(data, 'base64');
    const ext = jenisGambar(b);
    if (!ext || b.length > MAKS_FOTO_BYTE) throw new HttpsError('invalid-argument', `Foto ${i + 1} bukan gambar JPEG/PNG atau terlalu besar.`);
    return { filename: `foto-${i + 1}.${ext}`, content: b, contentType: ext === 'png' ? 'image/png' : 'image/jpeg' };
  });

  const tgl = hariIni();
  const refA = db.doc(`masukanHarian/${tgl}_${a.uid}`);
  const refH = db.doc(`masukanHarian/${tgl}`);
  await db.runTransaction(async (tx) => {
    const [sA, sH] = await Promise.all([tx.get(refA), tx.get(refH)]);
    if ((sA.exists ? sA.data().n : 0) >= MAKS_MASUKAN_AKUN) throw new HttpsError('resource-exhausted', `Batas ${MAKS_MASUKAN_AKUN} masukan per hari tercapai. Coba lagi besok.`);
    if ((sH.exists ? sH.data().n : 0) >= MAKS_MASUKAN_APLIKASI) throw new HttpsError('resource-exhausted', 'Batas masukan aplikasi hari ini tercapai. Coba lagi besok, atau kirim lewat email.');
    tx.set(refA, { n: FieldValue.increment(1) }, { merge: true });
    tx.set(refH, { n: FieldValue.increment(1) }, { merge: true });
  });

  const kirim = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: PENGIRIM, pass: SANDI.value() } });
  try {
    await kirim.sendMail({
      from: `"SMARTS Masukan" <${PENGIRIM}>`,
      to: PENGIRIM,
      replyTo: email,
      subject: `SMARTS [${JENIS_MASUKAN[jenis]}] ${judul}`,
      text: [isi, '', '---', info, `Akun: ${email} (${a.uid})`, `Foto: ${foto.length}`].filter((x, i) => i < 3 || x).join('\n'),
      attachments: foto,
    });
  } catch (e) {
    console.error('kirim masukan gagal', e);
    throw new HttpsError('unavailable', 'Masukan gagal dikirim. Coba lagi beberapa saat lagi, atau kirim lewat email.');
  }
  return { ok: true, foto: foto.length, terimaKasih: await kirimTerimaKasih(kirim, { email, judul, refA, refH }) };
});

// ------------------------------------------------------------------ pemantauan galat
// Aplikasi mengirim jenis galat, letaknya di kode, dan versi aplikasi; tidak pernah isi pesan maupun data pengguna.
// Yang disimpan hanya jumlah per galat, tanpa akun. Galat yang belum pernah tercatat diberitahukan ke kotak masuk aplikasi.
const MAKS_GALAT_KIRIMAN = 5;     // galat per permintaan
const MAKS_GALAT_AKUN = 20;       // permintaan per akun per hari
const MAKS_GALAT_APLIKASI = 1000; // permintaan seluruh aplikasi per hari
const MAKS_GALAT_EMAIL = 5;       // email pemberitahuan per hari
/** Hanya bentuk yang memang dibuat aplikasi yang diterima, agar data pengguna tidak bisa ikut tersimpan. */
function bersihGalat(x) {
  const { v, j, l } = x && typeof x === 'object' ? x : {};
  if (typeof v !== 'string' || !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v)) return null;
  if (typeof j !== 'string' || !/^\w{1,40}$/.test(j)) return null;
  if (typeof l !== 'string' || !/^([\w-]{1,60}\.js:\d{1,6})?$/.test(l)) return null;
  return { v, j, l };
}

// App Check tidak diwajibkan, alasannya sama dengan kirimMasukan: galat di perangkat yang reCAPTCHA-nya gagal juga perlu diketahui.
exports.laporGalat = aman({ secrets: [SANDI], enforceAppCheck: false }, async (req) => {
  const a = req.auth;
  if (!a) throw new HttpsError('unauthenticated', 'Masuk akun dulu.');
  if (a.token.email_verified !== true) throw new HttpsError('failed-precondition', 'Verifikasi email akun dulu.');
  const masuk = (Array.isArray(req.data?.galat) ? req.data.galat : []).slice(0, MAKS_GALAT_KIRIMAN).map(bersihGalat).filter(Boolean);
  const unik = [...new Map(masuk.map((g) => [sha(`${g.v}|${g.j}|${g.l}`).slice(0, 32), g]))];
  if (!unik.length) throw new HttpsError('invalid-argument', 'Tidak ada galat yang sah.');

  const tgl = hariIni();
  const refA = db.doc(`galatHarian/${tgl}_${a.uid}`);
  const refH = db.doc(`galatHarian/${tgl}`);
  const beritahu = await db.runTransaction(async (tx) => {
    const [sA, sH, ...sG] = await tx.getAll(refA, refH, ...unik.map(([id]) => db.doc(`galat/${id}`)));
    const h = sH.data() || {};
    if ((sA.data()?.n || 0) >= MAKS_GALAT_AKUN || (h.n || 0) >= MAKS_GALAT_APLIKASI) throw new HttpsError('resource-exhausted', 'Batas laporan galat hari ini tercapai.');
    const baru = unik.filter((_, i) => !sG[i].exists).map(([, g]) => g);
    const kirimEmail = baru.length > 0 && (h.email || 0) < MAKS_GALAT_EMAIL;
    tx.set(refA, { n: FieldValue.increment(1) }, { merge: true });
    tx.set(refH, { n: FieldValue.increment(1), ...(kirimEmail ? { email: FieldValue.increment(1) } : {}) }, { merge: true });
    unik.forEach(([, g], i) => tx.set(sG[i].ref, {
      ...g, n: FieldValue.increment(1), terakhir: FieldValue.serverTimestamp(), ...(sG[i].exists ? {} : { pertama: FieldValue.serverTimestamp() }),
    }, { merge: true }));
    return kirimEmail ? baru : [];
  });

  if (beritahu.length) {
    const baris = beritahu.map((g) => `v${g.v}  ${g.j}  ${g.l || '(letak tidak diketahui)'}`);
    try {
      await nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: PENGIRIM, pass: SANDI.value() } }).sendMail({
        from: `"SMARTS Galat" <${PENGIRIM}>`, to: PENGIRIM,
        subject: `SMARTS [Galat baru] ${baris[0].replace(/ {2}/g, ' ')}`,
        text: ['Galat yang belum pernah tercatat:', '', ...baris, '', 'Jumlah kejadiannya ada di Firestore, koleksi galat. Langkah berikutnya: OPERASIONAL.md.'].join('\n'),
      });
    } catch (e) { console.error('kirim pemberitahuan galat gagal', e); } // galatnya sudah tercatat
  }
  return { ok: true, dicatat: unik.length };
});
