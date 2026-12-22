// Uji jalur validasi Cloud Functions tanpa server: memanggil handler langsung (.run) dengan permintaan yang salah.
// Semua kasus di sini harus ditolak SEBELUM menyentuh Firestore, Auth, atau email.  Jalankan: node uji.js
process.env.GCLOUD_PROJECT ||= 'uji';
const assert = require('node:assert/strict');
const f = require('./index.js');

const kasus = [
  ['data bukan objek ditolak', f.kirimMasukan, { data: 'teks', auth: null }, 'invalid-argument'],
  ['data array ditolak', f.cekKodeReset, { data: [1, 2], auth: null }, 'invalid-argument'],
  ['masukan tanpa login', f.kirimMasukan, { data: { isi: 'x' }, auth: null }, 'unauthenticated'],
  ['masukan email belum terverifikasi', f.kirimMasukan, { data: { isi: 'x' }, auth: { uid: 'u', token: { email: 'a@b.co', email_verified: false } } }, 'failed-precondition'],
  ['masukan kosong', f.kirimMasukan, { data: { isi: '   ' }, auth: { uid: 'u', token: { email: 'a@b.co', email_verified: true } } }, 'invalid-argument'],
  ['masukan isi bukan teks', f.kirimMasukan, { data: { isi: { $gt: '' } }, auth: { uid: 'u', token: { email: 'a@b.co', email_verified: true } } }, 'invalid-argument'],
  ['foto bukan gambar', f.kirimMasukan, { data: { isi: 'ok', foto: [{ data: Buffer.from('bukan gambar').toString('base64') }] }, auth: { uid: 'u', token: { email: 'a@b.co', email_verified: true } } }, 'invalid-argument'],
  ['galat tanpa login', f.laporGalat, { data: { galat: [] }, auth: null }, 'unauthenticated'],
  ['galat berisi teks bebas', f.laporGalat, { data: { galat: [{ v: '3.19.0', j: 'TypeError', l: 'NIP 199001012010011001' }, { v: '3.19.0', j: 'pesan panjang', l: '' }, null, 'x'] }, auth: { uid: 'u', token: { email: 'a@b.co', email_verified: true } } }, 'invalid-argument'],
  ['kode akun tanpa login', f.kirimKodeDinas, { data: {}, auth: null }, 'unauthenticated'],
  ['kode akun sudah terverifikasi', f.cekKodeDinas, { data: { kode: '123456' }, auth: { uid: 'u', token: { email: 'a@kemenkeu.go.id', email_verified: true } } }, 'already-exists'],
  ['reset: email tidak valid', f.kirimKodeReset, { data: { email: 'bukan-email' }, auth: null }, 'invalid-argument'],
  ['reset: email bukan teks', f.kirimKodeReset, { data: { email: ['a@b.co'] }, auth: null }, 'invalid-argument'],
  ['reset: password lemah', f.cekKodeReset, { data: { email: 'a@b.co', kode: '123456', password: 'abc' }, auth: null }, 'invalid-argument'],
];

(async () => {
  let gagal = 0;
  for (const [nama, fn, req, kode] of kasus) {
    try {
      await assert.rejects(() => fn.run({ rawRequest: { ip: '127.0.0.1', headers: {} }, ...req }), (e) => e.code === kode, nama);
      console.log(`  ✓ ${nama}`);
    } catch (e) { gagal++; console.log(`  ✗ ${nama}: ${e.message}`); }
  }
  console.log(gagal ? `${gagal} uji gagal` : `Semua ${kasus.length} uji fungsi lulus`);
  process.exit(gagal ? 1 : 0);
})();
