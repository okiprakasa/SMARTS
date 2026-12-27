// Uji lupa password di emulator (Firestore + Auth) dengan pengirim email tiruan: jawaban untuk email terdaftar dan
// tidak terdaftar harus sama, baik isi, penolakan, maupun lamanya.  Jalankan: npm --prefix tests run aturan
const assert = require('node:assert/strict');
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) { console.error('Jalankan lewat emulator (npm --prefix tests run aturan)'); process.exit(1); }
process.env.GMAIL_SANDI_APLIKASI = 'uji';
const kotak = [];
require('nodemailer').createTransport = () => ({ sendMail: async (m) => { kotak.push(m); } });
const f = require('./index.js');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const panggil = async (fn, data) => {
  const t0 = Date.now();
  const r = await fn.run({ data, auth: null, rawRequest: { ip: '10.0.0.1', headers: {} } }).then((v) => ({ v }), (e) => ({ kode: e.code, pesan: e.message }));
  return { ...r, ms: Date.now() - t0 };
};
(async () => {
  const ada = 'ada@example.com'; const tidak = 'tidak@example.com';
  await getAuth().createUser({ email: ada, password: 'Lama#1234' });
  const [a1, t1] = await Promise.all([panggil(f.kirimKodeReset, { email: ada }), panggil(f.kirimKodeReset, { email: tidak })]);
  assert.equal(a1.v?.berlakuMenit, 15, JSON.stringify(a1)); assert.equal(t1.v?.berlakuMenit, 15, JSON.stringify(t1));
  assert.ok(a1.ms >= 3900 && t1.ms >= 3900, `terlalu cepat: ${a1.ms} / ${t1.ms} ms`);
  assert.deepEqual(kotak.map((m) => m.to), [ada], 'hanya email terdaftar yang dikirimi');
  const [a2, t2] = await Promise.all([panggil(f.kirimKodeReset, { email: ada }), panggil(f.kirimKodeReset, { email: tidak })]);
  assert.equal(a2.kode, 'resource-exhausted'); assert.deepEqual([a2.kode, a2.pesan], [t2.kode, t2.pesan]);
  const kode = /: (\d{6})$/.exec(kotak[0].subject)[1];
  const salah = kode === '000000' ? '111111' : '000000';
  const isi = { kode: salah, password: 'Kuat#98765' };
  const [a3, t3] = [await panggil(f.cekKodeReset, { email: ada, ...isi }), await panggil(f.cekKodeReset, { email: tidak, ...isi })];
  assert.deepEqual(a3.v, { ok: false, sisa: 4 }); assert.deepEqual(t3.v, a3.v);
  const simpan = (await getFirestore().collection('kodeReset').get()).docs.map((d) => d.data().email).sort();
  assert.deepEqual(simpan, ['', ada], 'email tidak terdaftar tidak boleh disimpan');
  // langkah 1 (hanyaCek): jatah salahnya sama, dan kode benar tidak mengubah atau menghabiskan apa pun
  const cek = { kode: salah, hanyaCek: true };
  const [a5, t5] = [await panggil(f.cekKodeReset, { email: ada, ...cek }), await panggil(f.cekKodeReset, { email: tidak, ...cek })];
  assert.deepEqual(a5.v, { ok: false, sisa: 3 }); assert.deepEqual(t5.v, a5.v);
  const sebelum = (await getAuth().getUserByEmail(ada)).toJSON();
  assert.deepEqual((await panggil(f.cekKodeReset, { email: ada, kode, hanyaCek: true, password: 'Kuat#98765' })).v, { ok: true });
  assert.deepEqual((await getAuth().getUserByEmail(ada)).toJSON(), sebelum, 'memeriksa kode tidak boleh mengubah akun');
  assert.equal((await panggil(f.cekKodeReset, { email: ada, kode })).kode, 'invalid-argument', 'tanpa hanyaCek password tetap wajib');
  const a4 = await panggil(f.cekKodeReset, { email: ada, ...isi, kode });
  assert.equal(a4.v?.ok, true, JSON.stringify(a4));
  assert.equal((await panggil(f.cekKodeReset, { email: ada, kode, hanyaCek: true })).kode, 'failed-precondition', 'kode hanya sekali pakai');
  for (let i = 0; i < 3; i++) await panggil(f.cekKodeReset, { email: tidak, ...cek });
  assert.equal((await panggil(f.cekKodeReset, { email: tidak, ...cek })).kode, 'resource-exhausted', 'tebakan lewat hanyaCek harus terbatas');
  console.log('  ✓ lupa password: email terdaftar dan tidak terdaftar dijawab sama; kode yang benar mengganti password');
  process.exit(0);
})().catch((e) => { console.error('  ✗ lupa password:', e.message); process.exit(1); });
