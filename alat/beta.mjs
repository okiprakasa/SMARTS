// Mengurus beta tester DraftVision dari komputer pemilik, lewat alat resmi `firebase mcp` (memakai login Firebase CLI yang sudah ada).
//   node alat/beta.mjs daftar
//   node alat/beta.mjs tambah <email dinas> "<nama di kartu>"
//   node alat/beta.mjs cabut <email dinas>
// Email dan nama hanya ada di Firestore. Jangan menulisnya di repo, uji, catatan, atau commit.
import { webcrypto } from 'node:crypto';
import { AKAR, baca, buka, mulai, panggil, selesai, tulis } from './firestore-pemilik.mjs';

const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sama dengan kode dokumen di js/tautan.js
const [aksi, emailMentah = '', nama = ''] = process.argv.slice(2);
const email = emailMentah.trim().toLowerCase();
const berhenti = (t) => { console.error(t); process.exit(1); };
if (!['daftar', 'tambah', 'cabut'].includes(aksi)) berhenti('Pakai: daftar | tambah <email> "<nama>" | cabut <email>');
if (aksi !== 'daftar' && !/^[a-z0-9._-]+@kemenkeu\.go\.id$/.test(email)) berhenti('Emailnya harus @kemenkeu.go.id');
if (aksi === 'tambah' && (nama.trim().length < 3 || nama.length > 60)) berhenti('Tulis nama untuk kartunya, 3 sampai 60 huruf.');

try {
  await mulai();
  const semua = [];
  for (let hal = ''; ;) {
    const r = await panggil('firestore_list_documents', { parent: AKAR, collectionId: 'betaTester', pageSize: 100, ...(hal && { pageToken: hal }) });
    semua.push(...(r.documents || []).map((d) => ({ email: d.name.split('/').pop(), ...buka(d) })));
    if (!(hal = r.nextPageToken)) break;
  }
  semua.sort((a, b) => a.no - b.no);
  const ada = semua.find((x) => x.email === email);
  if (aksi === 'daftar') {
    console.log(semua.map((x) => `${String(x.no).padStart(3, '0')}  ${x.aktif ? 'aktif  ' : 'dicabut'}  ${x.sejak}  ${x.nama}  ${x.email}  ${x.kode}`).join('\n') || 'Belum ada beta tester.');
  } else if (aksi === 'cabut' && !ada) throw new Error('Email itu tidak terdaftar.');
  else {
    // yang dicabut lalu ditambah lagi memakai nomor dan kodenya yang lama; nomor tidak pernah dipakai ulang oleh orang lain
    const { email: _, ...lama } = ada || { no: Math.max(0, ...semua.map((x) => x.no)) + 1, kode: [...webcrypto.getRandomValues(new Uint8Array(10))].map((x) => HURUF[x & 31]).join(''),
      sejak: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 7) }; // cukup bulannya: kartunya terbaca siapa saja yang punya kodenya
    const baru = { ...lama, aktif: aksi === 'tambah', ...(aksi === 'tambah' && { nama: nama.trim() }) };
    const { kode, ...kartu } = baru;
    await tulis('betaTester', email, baru); // ini dulu: bila kartunya gagal ditulis, ulangi perintahnya dan nomor serta kodenya tetap sama
    await tulis('kartuBeta', kode, kartu);
    const cek = await baca('betaTester', email);
    if (cek.aktif !== baru.aktif || cek.kode !== kode) throw new Error('Yang tersimpan tidak sama dengan yang ditulis.');
    console.log(`${aksi === 'tambah' ? 'Beta tester' : 'Dicabut:'} No. ${String(baru.no).padStart(3, '0')}, kode kartu ${kode}`);
  }
  selesai(0);
} catch (e) { console.error(e.message); selesai(1); }
