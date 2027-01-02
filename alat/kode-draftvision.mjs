// Menaruh kode pembaca DraftVision (baca.js) di Firestore, dari komputer pemilik. Kodenya tidak ada di repo maupun di situs; server hanya memberikannya
// kepada beta tester yang aktif (firestore.rules, kodeDraftvision). Aslinya di promosi/contoh-draft-video/baca.js, yang tidak ikut repo.
//   node alat/kode-draftvision.mjs periksa            membandingkan berkas, SIDIK_BACA di js/beta.js, dan isi server
//   node alat/kode-draftvision.mjs unggah [berkas]
// Versi lama tidak dihapus, supaya aplikasi yang belum diperbarui tetap jalan.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { baca, mulai, selesai, tulis } from './firestore-pemilik.mjs';

const [aksi, berkas = 'promosi/contoh-draft-video/baca.js'] = process.argv.slice(2);
if (!['periksa', 'unggah'].includes(aksi)) { console.error('Pakai: periksa | unggah [berkas]'); process.exit(1); }
const isi = readFileSync(berkas, 'utf8');
const sidik = createHash('sha256').update(isi).digest('hex');
const dipakai = /SIDIK_BACA = '([0-9a-f]{64})'/.exec(readFileSync('js/beta.js', 'utf8'))?.[1];
console.log(`berkas ${sidik.slice(0, 12)}, aplikasi ${dipakai?.slice(0, 12)}${sidik === dipakai ? ', cocok' : ', BERBEDA'}`);
try {
  await mulai();
  if (aksi === 'unggah') await tulis('kodeDraftvision', sidik, { isi });
  const ada = await baca('kodeDraftvision', sidik).catch(() => null);
  const sama = ada?.isi === isi;
  console.log(sama ? 'Di server: sama persis dengan berkasnya.' : 'Di server: belum ada atau berbeda.');
  selesai(sama && sidik === dipakai ? 0 : 1);
} catch (e) { console.error(e.message); selesai(1); }
