// Uji firestore.rules di emulator Firestore (butuh Java 21): siapa boleh membaca/menulis apa.
// Jalankan: npm --prefix tests run aturan
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch, setLogLevel } from 'firebase/firestore';

setLogLevel('silent');
const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
const env = await initializeTestEnvironment({ projectId: 'demo-smarts', firestore: { host, port: +port, rules: readFileSync(join(AKAR, 'firestore.rules'), 'utf8') } });
const kini = Math.floor(Date.now() / 1000);
const akun = (uid, email, lain = {}) => env.authenticatedContext(uid, { email, email_verified: true, auth_time: kini, ...lain }).firestore();
const ani = akun('ani', 'ani@kemenkeu.go.id');
const budi = akun('budi', 'budi@kemenkeu.go.id');
const citra = akun('citra', 'citra@kemenkeu.go.id');
const dodi = akun('dodi', 'dodi@kemenkeu.go.id');
const E1 = `E1.${'a'.repeat(16)}.${'A'.repeat(40)}`;
const umum = akun('umum', 'umum@gmail.com');
const belum = akun('ani', 'ani@kemenkeu.go.id', { email_verified: false });
const tamu = env.unauthenticatedContext().firestore();
const isi = (u = 1) => ({ j: '{}', u, h: false });
const KODE = 'ABCDEFGH23';
const bukti = (d, uid, email) => setDoc(doc(d, 'verifikasi', KODE), { d: 'isi', uid, email, dibuat: serverTimestamp() });
function nomor(d, n, uid = 'ani', email = 'ani@kemenkeu.go.id', { tanpaTerbit = false } = {}) {
  const b = writeBatch(d);
  const seri = doc(d, 'nomorBa', '2026_X');
  b.set(seri, { n, diubah: serverTimestamp() });
  if (!tanpaTerbit) b.set(doc(seri, 'terbit', String(n)), { uid, email, laporan: `lap${n}`, nomor: `BA-${n}`, dibuat: serverTimestamp() });
  b.set(doc(seri, 'laporan', `lap${n}`), { n, uid });
  return b.commit();
}
const ya = assertSucceeds; const tidak = assertFails;
const kasus = [
  ['pemilik menulis & membaca soundingnya', async () => { await ya(setDoc(doc(ani, 'users/ani/sounding/s1'), isi())); await ya(getDoc(doc(ani, 'users/ani/sounding/s1'))); }],
  ['draft survey: pemilik boleh, pegawai lain dan akun Umum ditolak', async () => { await ya(setDoc(doc(ani, 'users/ani/draft/d1'), isi())); await ya(getDocs(collection(ani, 'users/ani/draft'))); await tidak(getDoc(doc(budi, 'users/ani/draft/d1'))); await tidak(setDoc(doc(umum, 'users/umum/draft/d1'), isi())); }],
  ['pegawai lain tidak bisa membaca/menulis data orang', async () => { await tidak(getDoc(doc(budi, 'users/ani/sounding/s1'))); await tidak(setDoc(doc(budi, 'users/ani/sounding/s1'), isi())); await tidak(getDocs(collection(budi, 'users/ani/sounding'))); }],
  ['tamu dan email belum terverifikasi ditolak', async () => { await tidak(getDoc(doc(tamu, 'users/ani/sounding/s1'))); await tidak(getDoc(doc(belum, 'users/ani/sounding/s1'))); }],
  ['akun Umum: setelan boleh, sounding ditolak', async () => { await ya(setDoc(doc(umum, 'users/umum/meta/setelan'), isi())); await tidak(setDoc(doc(umum, 'users/umum/sounding/s1'), isi())); }],
  ['email yang hanya mirip dinas dianggap Umum', async () => { for (const e of ['x@kemenkeu.go.id.evil.com', 'x@akemenkeu.go.id', 'x@kemenkeu-go.id']) await tidak(setDoc(doc(akun('x', e), 'users/x/sounding/s1'), isi())); }],
  ['meta: hanya nama yang dipakai aplikasi', async () => {
    for (const id of ['pin', 'persetujuan', 'perangkat_0123456789abcdef']) await ya(setDoc(doc(ani, `users/ani/meta/${id}`), { j: '{}', u: 1 }));
    await ya(setDoc(doc(ani, 'users/ani/meta/cabut_0123456789abcdef'), { u: 1 }));
    for (const id of ['timbunan1', 'perangkat_x', 'pin2']) await tidak(setDoc(doc(umum, `users/umum/meta/${id}`), { j: '{}', u: 1 }));
  }],
  ['meta kecil tidak bisa diisi data besar', async () => { await tidak(setDoc(doc(ani, 'users/ani/meta/pin'), { j: 'x'.repeat(5000), u: 1 })); await ya(setDoc(doc(ani, 'users/ani/meta/setelan'), { j: 'x'.repeat(5000), u: 1 })); }],
  ['kolom asing dan koleksi asing ditolak', async () => { await tidak(setDoc(doc(ani, 'users/ani/sounding/s2'), { ...isi(), admin: true })); await tidak(setDoc(doc(ani, 'users/ani/lain/s2'), isi())); }],
  ['kunci data: hanya Pegawai pemilik, id kunci tidak bisa diganti, hapus hanya sesaat setelah memasukkan password', async () => {
    const isi = (k, lain = {}) => ({ j: '{}', u: 1, k: k.repeat(16), ...lain });
    const r = doc(citra, 'users/citra/meta/kunci');
    await tidak(setDoc(r, { j: '{}', u: 1 })); await tidak(setDoc(r, isi('a', { x: 1 }))); await tidak(setDoc(r, isi('a', { j: 'x'.repeat(4000) })));
    await ya(setDoc(r, isi('a'))); await ya(setDoc(r, isi('a', { j: '{"p":[]}', u: 2 }))); await tidak(setDoc(r, isi('b')));
  }],
  ['akun terkunci menolak isi yang terbaca, kecuali catatan persetujuan dan perangkat', async () => {
    const d = (x) => doc(citra, `users/citra/${x}`);
    for (const x of ['sounding/s1', 'laporan/l1', 'meta/setelan', 'meta/pin']) { await tidak(setDoc(d(x), { j: '{"nama":"terbaca sekali di server"}', u: 1 })); await ya(setDoc(d(x), { j: E1, u: 1 })); }
    await tidak(setDoc(d('sounding/s1'), { j: 'E1.', u: 2 })); await ya(setDoc(d('sounding/s1'), { j: null, u: 2, h: true }));
    await tidak(setDoc(d('meta/identitas'), { j: '{}', u: 1 })); await ya(setDoc(d('meta/persetujuan'), { j: '{}', u: 1 }));
  }],
  ['akun lama yang dikunci: identitas boleh berganti dari terbaca ke terkunci sekali, tanpa mengubah waktunya', async () => {
    const r = doc(dodi, 'users/dodi/meta/identitas');
    await ya(setDoc(r, { j: '{"nama":"Dodi"}', u: 1 })); await tidak(setDoc(r, { j: E1, u: 1 })); // belum punya kunci
    await ya(setDoc(doc(dodi, 'users/dodi/meta/kunci'), { j: '{}', u: 1, k: 'a'.repeat(16) }));
    await tidak(setDoc(r, { j: E1, u: 2 })); await tidak(setDoc(r, { j: '{"nama":"Lain"}', u: 1 }));
    await tidak(setDoc(doc(akun('dodi', 'dodi@kemenkeu.go.id', { auth_time: kini - 600 }), 'users/dodi/meta/identitas'), { j: E1, u: 1 }));
    await ya(setDoc(r, { j: E1, u: 1 })); await tidak(setDoc(r, { j: E1 + 'A', u: 1 }));
  }],
  ['identitas sekali tulis', async () => { const r = doc(ani, 'users/ani/meta/identitas'); await ya(setDoc(r, { j: '{}', u: 1 })); await tidak(setDoc(r, { j: '{"a":1}', u: 2 })); }],
  ['sesi yang dikeluarkan langsung ditolak', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/budi/meta/sesi'), { u: kini + 100 }));
    await tidak(setDoc(doc(budi, 'users/budi/sounding/s1'), isi()));
    await ya(getDoc(doc(budi, 'users/budi/meta/sesi')));
    await env.withSecurityRulesDisabled((c) => deleteDoc(doc(c.firestore(), 'users/budi/meta/sesi')));
  }],
  ['batas sesi hanya oleh login yang baru', async () => { const lama = akun('ani', 'ani@kemenkeu.go.id', { auth_time: kini - 3600 }); await tidak(setDoc(doc(lama, 'users/ani/meta/sesi'), { u: kini - 3600 })); await tidak(setDoc(doc(ani, 'users/ani/meta/sesi'), { u: kini + 999 })); }],
  ['kiriman: dibuka Pegawai pemegang kode, daftar dan isi terbaca ditolak', async () => {
    const id = '0'.repeat(32); const isiK = (uid, lain = {}) => ({ d: E1, uid, untuk: [], dibuat: serverTimestamp(), habis: new Date(Date.now() + 7 * 864e5), ...lain });
    await ya(setDoc(doc(ani, 'kiriman', id), isiK('ani'))); await ya(getDoc(doc(budi, 'kiriman', id))); await ya(getDoc(doc(budi, 'kiriman', 'f'.repeat(32))));
    for (const x of [umum, belum, tamu]) await tidak(getDoc(doc(x, 'kiriman', id)));
    await tidak(getDocs(collection(ani, 'kiriman')));
    await tidak(setDoc(doc(budi, 'kiriman', id), isiK('budi'))); await tidak(updateDoc(doc(ani, 'kiriman', id), { untuk: ['x'] }));
    const baru = (lain, x = ani, nama = '1'.repeat(32)) => setDoc(doc(x, 'kiriman', nama), isiK('ani', lain));
    await tidak(baru({ d: '{"nama":"terbaca"}' })); await tidak(baru({ uid: 'budi' })); await tidak(baru({ habis: new Date(Date.now() + 30 * 864e5) })); await tidak(baru({ habis: new Date(Date.now() - 60e3) }));
    await tidak(baru({ admin: true })); await tidak(baru({ untuk: Array(21).fill('a') })); await tidak(baru({}, ani, 'timbunan')); await tidak(setDoc(doc(umum, 'kiriman', '2'.repeat(32)), isiK('umum')));
    await tidak(deleteDoc(doc(budi, 'kiriman', id))); await ya(deleteDoc(doc(ani, 'kiriman', id)));
  }],
  ['kiriman: untuk email tertentu dan yang sudah berakhir ditolak bagi yang lain', async () => {
    const id = '3'.repeat(32); const id2 = '4'.repeat(32);
    await ya(setDoc(doc(ani, 'kiriman', id), { d: E1, uid: 'ani', untuk: ['budi@kemenkeu.go.id'], dibuat: serverTimestamp(), habis: new Date(Date.now() + 864e5) }));
    await ya(getDoc(doc(budi, 'kiriman', id))); await tidak(getDoc(doc(citra, 'kiriman', id))); await ya(getDoc(doc(ani, 'kiriman', id)));
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'kiriman', id2), { d: E1, uid: 'ani', untuk: [], dibuat: new Date(), habis: new Date(Date.now() - 60e3) })); // jam emulator bisa tertinggal beberapa detik
    await tidak(getDoc(doc(budi, 'kiriman', id2)));
  }],
  ['verifikasi: terbit atas nama sendiri, dibaca siapa saja, tidak bisa didaftar', async () => {
    await tidak(bukti(ani, 'budi', 'budi@kemenkeu.go.id')); await tidak(bukti(umum, 'umum', 'umum@gmail.com'));
    await ya(bukti(ani, 'ani', 'ani@kemenkeu.go.id')); await ya(getDoc(doc(tamu, 'verifikasi', KODE))); await tidak(getDocs(collection(tamu, 'verifikasi')));
  }],
  ['verifikasi: isi tidak bisa diubah/dihapus, status hanya oleh penerbit', async () => {
    const st = { status: 'dibatalkan', statusPada: serverTimestamp(), alasan: 'x' };
    await tidak(updateDoc(doc(ani, 'verifikasi', KODE), { d: 'palsu' })); await tidak(deleteDoc(doc(ani, 'verifikasi', KODE))); await tidak(updateDoc(doc(budi, 'verifikasi', KODE), st));
    await ya(updateDoc(doc(ani, 'verifikasi', KODE), st)); await tidak(updateDoc(doc(ani, 'verifikasi', KODE), { status: 'diubah', statusPada: serverTimestamp() }));
  }],
  ['nomor BA naik satu per satu dan tercatat', async () => {
    await tidak(nomor(ani, 1, 'ani', 'ani@kemenkeu.go.id', { tanpaTerbit: true })); await ya(nomor(ani, 1)); await tidak(nomor(ani, 3)); await ya(nomor(budi, 2, 'budi', 'budi@kemenkeu.go.id'));
    await tidak(deleteDoc(doc(ani, 'nomorBa/2026_X/terbit/1'))); await tidak(nomor(umum, 3, 'umum', 'umum@gmail.com'));
  }],
  ['beta tester: hanya terbaca pemiliknya, kartunya terbaca lewat kode, tidak ada yang bisa ditulis', async () => {
    const isiB = { no: 1, nama: 'Ani Contoh', sejak: '2027-01-01', kode: 'BETA234567', aktif: true };
    await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'betaTester/ani@kemenkeu.go.id'), isiB); await setDoc(doc(c.firestore(), 'betaTester/umum@gmail.com'), isiB); await setDoc(doc(c.firestore(), 'kartuBeta/BETA234567'), isiB); });
    await ya(getDoc(doc(ani, 'betaTester/ani@kemenkeu.go.id'))); await ya(getDoc(doc(budi, 'betaTester/budi@kemenkeu.go.id'))); await ya(getDoc(doc(akun('ani', 'Ani@Kemenkeu.go.id'), 'betaTester/ani@kemenkeu.go.id')));
    for (const x of [budi, umum, belum, tamu]) await tidak(getDoc(doc(x, 'betaTester/ani@kemenkeu.go.id')));
    await tidak(getDoc(doc(umum, 'betaTester/umum@gmail.com')));
    for (const x of [ani, tamu]) { await ya(getDoc(doc(x, 'kartuBeta/BETA234567'))); for (const k of ['betaTester', 'kartuBeta']) await tidak(getDocs(collection(x, k))); }
    for (const x of [ani, budi, tamu]) for (const k of ['betaTester/ani@kemenkeu.go.id', 'betaTester/budi@kemenkeu.go.id', 'kartuBeta/BETA234567', 'kartuBeta/BETA765432']) { await tidak(setDoc(doc(x, k), { ...isiB, no: 9 })); await tidak(deleteDoc(doc(x, k))); }
  }],
  ['kode pembaca DraftVision: hanya beta tester aktif, tidak bisa didaftar atau ditulis', async () => {
    const K = 'kodeDraftvision/abc'; const isiB = { no: 1, nama: 'Contoh', sejak: '2027-01', kode: 'BETA234567' };
    const daftar = (aktif) => env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), K), { isi: 'x' }); await setDoc(doc(c.firestore(), 'betaTester/ani@kemenkeu.go.id'), { ...isiB, aktif }); await setDoc(doc(c.firestore(), 'betaTester/umum@gmail.com'), { ...isiB, aktif: true }); });
    await daftar(true); await ya(getDoc(doc(ani, K))); await ya(getDoc(doc(akun('ani', 'Ani@Kemenkeu.go.id'), K)));
    for (const x of [budi, umum, belum, tamu]) await tidak(getDoc(doc(x, K)));
    for (const x of [ani, budi, tamu]) { await tidak(getDocs(collection(x, 'kodeDraftvision'))); await tidak(setDoc(doc(x, K), { isi: 'y' })); await tidak(setDoc(doc(x, 'kodeDraftvision/baru'), { isi: 'y' })); await tidak(deleteDoc(doc(x, K))); }
    await daftar(false); await tidak(getDoc(doc(ani, K)));
  }],
  ['koleksi server tertutup untuk aplikasi', async () => { for (const k of ['kodeDinas/ani', 'kodeReset/x', 'emailDinasTerpakai/x', 'kirimDinasHarian/x', 'kirimIpHarian/x', 'masukanHarian/x', 'galat/x', 'galatHarian/x']) { await tidak(getDoc(doc(ani, k))); await tidak(setDoc(doc(ani, k), { a: 1 })); } await tidak(setDoc(doc(ani, 'statusDinas/ani'), { email: 'x' })); }],
];
let gagal = 0;
await env.clearFirestore();
for (const [nama, fn] of kasus) try { await fn(); console.log(`  ✓ ${nama}`); } catch (e) { gagal++; console.log(`  ✗ ${nama}: ${String(e.message).split('\n')[0]}`); }
await env.cleanup();
console.log(gagal ? `${gagal} uji aturan GAGAL` : `Semua ${kasus.length} uji aturan lulus`);
process.exit(gagal ? 1 : 0);
