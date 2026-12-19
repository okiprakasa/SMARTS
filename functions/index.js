// Cloud Functions SMARTS: verifikasi email dinas (@kemenkeu.go.id) dengan kode 6 angka.
//
// Kenapa kode, bukan tautan: email verifikasi bawaan Firebase (berisi tautan …firebaseapp.com) ditahan karantina
// Microsoft Defender Kemenkeu sebagai Phish. Email ini dikirim dari Gmail khusus aplikasi, tanpa tautan sama sekali.
//
// Firestore (hanya server yang menulis; aturan menolak semua akses aplikasi kecuali baca statusDinas milik sendiri):
//   kodeDinas/{uid}            = { email, hash, kadaluarsa, salah, kirimPada, tgl, nHari }   kode yang sedang berlaku
//   statusDinas/{uid}          = { email, pada }                                              email dinas terverifikasi
//   emailDinasTerpakai/{email} = { uid, pada }                                                satu email untuk satu akun
//   kirimDinasHarian/{tgl}     = { n }                                                        batas kirim seluruh aplikasi
//
// Rahasia: GMAIL_SANDI_APLIKASI = Sandi Aplikasi akun Gmail pengirim (lihat FIREBASE.md bagian 9).
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const { defineSecret } = require('firebase-functions/params');
const functionsV1 = require('firebase-functions/v1');
const admin = require('firebase-admin');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

admin.initializeApp();
const db = admin.firestore();
const { FieldValue, Timestamp } = admin.firestore;

const WILAYAH = 'asia-southeast2'; // Jakarta, sama dengan Firestore
setGlobalOptions({ region: WILAYAH, maxInstances: 3 });

const SANDI = defineSecret('GMAIL_SANDI_APLIKASI');
const PENGIRIM = 'smarts.noreply@gmail.com';
const POLA_EMAIL = /^[a-z0-9._%+-]+@kemenkeu\.go\.id$/;
const BERLAKU_MS = 15 * 60 * 1000;   // kode berlaku 15 menit
const JEDA_MS = 60 * 1000;           // kirim ulang paling cepat 1 menit
const MAKS_PER_HARI = 5;             // per akun
const MAKS_APLIKASI_HARIAN = 300;    // seluruh aplikasi (batas Gmail sekitar 500/hari)
const MAKS_SALAH = 5;                // salah ketik per kode

/** Tanggal hari ini di WIB (YYYY-MM-DD), untuk batas harian. */
const hariIni = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const sidik = (uid, email, kode) => crypto.createHash('sha256').update(`${uid}|${email}|${kode}`).digest('hex');

function wajibMasuk(req) {
  const a = req.auth;
  if (!a) throw new HttpsError('unauthenticated', 'Masuk akun dulu.');
  if (a.token.email_verified !== true) throw new HttpsError('permission-denied', 'Verifikasi email akun Anda dulu.');
  return a.uid;
}

exports.kirimKodeDinas = onCall({ secrets: [SANDI] }, async (req) => {
  const uid = wajibMasuk(req);
  const email = String(req.data?.email || '').trim().toLowerCase();
  if (!POLA_EMAIL.test(email)) throw new HttpsError('invalid-argument', 'Gunakan alamat email dinas @kemenkeu.go.id.');

  const terpakai = await db.doc(`emailDinasTerpakai/${email}`).get();
  if (terpakai.exists && terpakai.data().uid !== uid) throw new HttpsError('already-exists', 'Email dinas ini sudah dipakai akun SMARTS lain.');

  const kode = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const tgl = hariIni();
  const refK = db.doc(`kodeDinas/${uid}`);
  const refH = db.doc(`kirimDinasHarian/${tgl}`);
  await db.runTransaction(async (tx) => {
    const [sK, sH] = await Promise.all([tx.get(refK), tx.get(refH)]);
    const k = sK.exists ? sK.data() : null;
    const nHari = k && k.tgl === tgl ? k.nHari || 0 : 0;
    if (k?.kirimPada && Date.now() - k.kirimPada.toMillis() < JEDA_MS) {
      throw new HttpsError('resource-exhausted', 'Tunggu satu menit sebelum meminta kode lagi.');
    }
    if (nHari >= MAKS_PER_HARI) throw new HttpsError('resource-exhausted', `Batas ${MAKS_PER_HARI} kali kirim kode per hari tercapai. Coba lagi besok.`);
    if ((sH.exists ? sH.data().n : 0) >= MAKS_APLIKASI_HARIAN) {
      throw new HttpsError('resource-exhausted', 'Batas pengiriman email aplikasi hari ini tercapai. Coba lagi besok.');
    }
    tx.set(refK, {
      email, hash: sidik(uid, email, kode), kadaluarsa: Timestamp.fromMillis(Date.now() + BERLAKU_MS),
      salah: 0, kirimPada: FieldValue.serverTimestamp(), tgl, nHari: nHari + 1,
    });
    tx.set(refH, { n: FieldValue.increment(1) }, { merge: true });
  });

  const kirim = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: PENGIRIM, pass: SANDI.value() } });
  try {
    await kirim.sendMail({
      from: `"SMARTS" <${PENGIRIM}>`,
      to: email,
      subject: `Kode verifikasi SMARTS: ${kode}`,
      text: [
        `Kode verifikasi email dinas SMARTS Anda: ${kode}`,
        '',
        'Kode berlaku 15 menit. Masukkan kode ini di aplikasi SMARTS, menu Setelan, Email Dinas.',
        'Jangan berikan kode ini kepada siapa pun.',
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
});

exports.cekKodeDinas = onCall(async (req) => {
  const uid = wajibMasuk(req);
  const kode = String(req.data?.kode || '').replace(/\D/g, '');
  if (kode.length !== 6) throw new HttpsError('invalid-argument', 'Kode terdiri dari 6 angka.');
  const refK = db.doc(`kodeDinas/${uid}`);
  const refS = db.doc(`statusDinas/${uid}`);
  return db.runTransaction(async (tx) => {
    const sK = await tx.get(refK);
    if (!sK.exists) throw new HttpsError('failed-precondition', 'Belum ada kode yang berlaku. Minta kode baru.');
    const k = sK.data();
    if (k.kadaluarsa.toMillis() < Date.now()) throw new HttpsError('deadline-exceeded', 'Kode sudah kedaluwarsa. Minta kode baru.');
    if ((k.salah || 0) >= MAKS_SALAH) throw new HttpsError('resource-exhausted', 'Terlalu banyak kode salah. Minta kode baru.');
    const cocok = crypto.timingSafeEqual(Buffer.from(sidik(uid, k.email, kode)), Buffer.from(k.hash));
    if (!cocok) {
      const salah = (k.salah || 0) + 1;
      tx.update(refK, { salah });
      return { ok: false, sisa: MAKS_SALAH - salah };
    }
    const refT = db.doc(`emailDinasTerpakai/${k.email}`);
    const [sT, sS] = await Promise.all([tx.get(refT), tx.get(refS)]);
    if (sT.exists && sT.data().uid !== uid) throw new HttpsError('already-exists', 'Email dinas ini sudah dipakai akun SMARTS lain.');
    const lama = sS.exists ? sS.data().email : null;
    if (lama && lama !== k.email) tx.delete(db.doc(`emailDinasTerpakai/${lama}`));
    tx.set(refT, { uid, pada: FieldValue.serverTimestamp() });
    tx.set(refS, { email: k.email, pada: FieldValue.serverTimestamp() });
    tx.delete(refK);
    return { ok: true, email: k.email };
  });
});

// Akun dihapus: lepaskan email dinasnya agar bisa dipakai lagi.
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
  await b.commit();
});
