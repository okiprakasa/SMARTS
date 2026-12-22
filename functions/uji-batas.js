// Uji di emulator dengan email tiruan: batas kode per IP untuk akun Dinas, cadangan kuota lupa password, dan laporan galat.
// Jalankan: npm --prefix tests run aturan
const assert = require('node:assert/strict');
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) { console.error('Jalankan lewat emulator (npm --prefix tests run aturan)'); process.exit(1); }
process.env.GMAIL_SANDI_APLIKASI = 'uji';
const kotak = [];
let tolak = () => false; // email yang ditolak Gmail tiruan
require('nodemailer').createTransport = () => ({ sendMail: async (m) => { if (tolak(m)) throw new Error('ditolak'); kotak.push(m); } });
const f = require('./index.js');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const db = getFirestore();
const panggil = (fn, { data = {}, uid, email, sah = false, ip = '10.9.0.1', palsu }) => fn.run({
  data, auth: uid ? { uid, token: { email, email_verified: sah } } : null,
  // seperti di server: alamat asli ditambahkan Google di akhir, sedangkan req.ip berisi alamat pertama
  rawRequest: { ip: palsu || ip, headers: { 'x-forwarded-for': palsu ? `${palsu}, ${ip}` : ip } },
}).then((v) => ({ v }), (e) => ({ kode: e.code, pesan: e.message }));
const daftar = (n, ip, palsu) => panggil(f.kirimKodeDinas, { uid: `batas${n}`, email: `batas${n}@kemenkeu.go.id`, ip, palsu });

(async () => {
  const tgl = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  assert.equal((await daftar(1)).v?.berlakuMenit, 15);
  const ipDinas = (await db.collection('kirimIpHarian').get()).docs.filter((d) => d.id.endsWith('_dinas'));
  assert.deepEqual(ipDinas.map((d) => d.data().n), [1], 'pendaftaran Dinas harus dihitung per IP');
  await ipDinas[0].ref.set({ n: 100 });
  const penuh = await daftar(2);
  assert.equal(penuh.kode, 'resource-exhausted'); assert.match(penuh.pesan, /jaringan ini/);
  assert.equal((await daftar(5, '10.9.0.1', '203.0.113.7')).kode, 'resource-exhausted', 'alamat sisipan tidak boleh melewati batas');
  assert.equal((await daftar(3, '10.9.0.2')).v?.berlakuMenit, 15, 'IP lain tidak ikut terbatas');
  console.log('  ✓ akun Dinas: dibatasi per IP, jaringan lain tetap bisa mendaftar, alamat palsu tidak melewati batas');

  await db.doc(`kirimDinasHarian/${tgl}`).set({ n: 250 });
  assert.match((await daftar(4, '10.9.0.3')).pesan || '', /kuota/);
  await getAuth().createUser({ email: 'lupa@kemenkeu.go.id', password: 'Lama#1234' });
  const jumlah = kotak.length;
  assert.equal((await panggil(f.kirimKodeReset, { data: { email: 'lupa@kemenkeu.go.id' } })).v?.berlakuMenit, 15);
  assert.equal(kotak.length, jumlah + 1);
  console.log('  ✓ kuota pendaftaran habis: lupa password pegawai tetap terkirim, juga dari IP yang batas pendaftarannya habis');

  kotak.length = 0;
  const g = { v: '3.19.0', j: 'TypeError', l: 'app.js:10' };
  const lapor = (galat, uid = 'g1') => panggil(f.laporGalat, { data: { galat }, uid, email: 'g@example.com', sah: true });
  assert.equal((await lapor([g, g, { ...g, l: 'Budi 1990' }])).v?.dicatat, 1);
  assert.equal((await lapor([g], 'g2')).v?.dicatat, 1);
  assert.equal(kotak.length, 1, 'galat yang sama hanya diberitahukan sekali');
  const isi = (await db.collection('galat').get()).docs.map((d) => d.data());
  assert.equal(isi.length, 1); assert.equal(isi[0].n, 2);
  assert.deepEqual(Object.keys(isi[0]).sort(), ['j', 'l', 'n', 'pertama', 'terakhir', 'v'], 'tidak boleh ada data pengguna');
  assert.ok(!/g1|example/.test(JSON.stringify(kotak)), 'email tidak boleh memuat akun');
  for (let i = 0; i < 8; i++) await lapor([{ ...g, l: `app.js:${100 + i}` }]);
  assert.equal(kotak.length, 5, 'paling banyak 5 email per hari');
  await db.doc(`galatHarian/${tgl}_g1`).set({ n: 20 });
  assert.equal((await lapor([g])).kode, 'resource-exhausted');
  console.log('  ✓ galat: dihitung tanpa akun, diberitahukan sekali, dan dibatasi');

  kotak.length = 0;
  const masukan = (uid, judul = 'Tombol macet') => panggil(f.kirimMasukan, { data: { jenis: 'bug', judul, isi: 'Langkahnya begini' }, uid, email: `${uid}@example.com`, sah: true });
  const terima = () => kotak.filter((m) => /^Terima kasih/.test(m.subject));
  assert.equal((await masukan('m1')).v?.terimaKasih, true);
  assert.deepEqual(kotak.map((m) => m.to), ['smarts.noreply@gmail.com', 'm1@example.com']);
  assert.ok(terima()[0].text.includes('Tombol macet'));
  assert.equal((await masukan('m1')).v?.terimaKasih, false);
  assert.equal(kotak.length, 3, 'masukan kedua tetap terkirim, tanpa email terima kasih kedua');
  tolak = (m) => m.to === 'm2@example.com';
  const m2 = await masukan('m2');
  assert.ok(m2.v?.ok && m2.v.terimaKasih === false, 'email terima kasih yang gagal tidak boleh menggagalkan masukan');
  tolak = (m) => m.to === 'smarts.noreply@gmail.com';
  assert.equal((await masukan('m3')).kode, 'unavailable');
  assert.equal(terima().length, 1, 'masukan yang gagal terkirim tidak boleh diberi ucapan terima kasih');
  tolak = () => false;
  assert.equal((await masukan('m3')).v?.terimaKasih, true, 'percobaan ulang yang berhasil tetap mendapat email');
  await db.doc(`masukanHarian/${tgl}`).set({ terima: 50 }, { merge: true });
  const m4 = await masukan('m4');
  assert.ok(m4.v?.ok && m4.v.terimaKasih === false, 'jatah harian habis: masukan tetap terkirim');
  console.log('  ✓ masukan: email terima kasih satu per akun per hari, dibatasi, dan tidak pernah menggagalkan masukan');
  process.exit(0);
})().catch((e) => { console.error('  ✗ batas & galat:', e.message); process.exit(1); });
