// Mengurus beta tester DraftVision dari komputer pemilik, lewat alat resmi `firebase mcp` (memakai login Firebase CLI yang sudah ada).
//   node alat/beta.mjs daftar
//   node alat/beta.mjs tambah <email dinas> "<nama di kartu>"
//   node alat/beta.mjs cabut <email dinas>
// Email dan nama hanya ada di Firestore. Jangan menulisnya di repo, uji, catatan, atau commit.
import { spawn } from 'node:child_process';
import { webcrypto } from 'node:crypto';

const AKAR = 'projects/sounding-calculator-pwa/databases/(default)/documents';
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sama dengan kode dokumen di js/tautan.js
const [aksi, emailMentah = '', nama = ''] = process.argv.slice(2);
const email = emailMentah.trim().toLowerCase();
const berhenti = (t) => { console.error(t); process.exit(1); };
if (!['daftar', 'tambah', 'cabut'].includes(aksi)) berhenti('Pakai: daftar | tambah <email> "<nama>" | cabut <email>');
if (aksi !== 'daftar' && !/^[a-z0-9._-]+@kemenkeu\.go\.id$/.test(email)) berhenti('Emailnya harus @kemenkeu.go.id');
if (aksi === 'tambah' && (nama.trim().length < 3 || nama.length > 60)) berhenti('Tulis nama untuk kartunya, 3 sampai 60 huruf.');

const p = spawn('firebase', ['mcp', '--only', 'firestore', '--dir', process.cwd()], { stdio: ['pipe', 'pipe', 'ignore'] });
const menunggu = new Map(); let sisa = ''; let n = 0;
p.stdout.on('data', (d) => {
  sisa += d;
  for (let i; (i = sisa.indexOf('\n')) >= 0; sisa = sisa.slice(i + 1)) {
    try { const m = JSON.parse(sisa.slice(0, i)); menunggu.get(m.id)?.(m); } catch { /* bukan jawaban */ }
  }
});
const kirim = (method, params) => new Promise((r) => { const id = ++n; menunggu.set(id, r); p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
const selesai = (kode) => { p.kill(); process.exit(kode); };
setTimeout(() => { console.error('Firebase tidak menjawab.'); selesai(1); }, 90000);
async function panggil(alat, arg) {
  const r = await kirim('tools/call', { name: alat, arguments: arg });
  const teks = (r.result?.content || []).map((c) => c.text || '').join('\n');
  if (r.error || r.result?.isError) throw new Error(`${alat}: ${r.error?.message || teks}`);
  return r.result.structuredContent || JSON.parse(teks || '{}');
}
const isi = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }])) });
const buka = (d) => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, 'integerValue' in v ? Number(v.integerValue) : Object.values(v)[0]]));
const tulis = (koleksi, id, data) => panggil('firestore_update_document', { document: { name: `${AKAR}/${koleksi}/${id}`, ...isi(data) } });

try {
  await kirim('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'beta', version: '1' } });
  p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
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
    const cek = buka(await panggil('firestore_get_document', { name: `${AKAR}/betaTester/${email}` }));
    if (cek.aktif !== baru.aktif || cek.kode !== kode) throw new Error('Yang tersimpan tidak sama dengan yang ditulis.');
    console.log(`${aksi === 'tambah' ? 'Beta tester' : 'Dicabut:'} No. ${String(baru.no).padStart(3, '0')}, kode kartu ${kode}`);
  }
  selesai(0);
} catch (e) { console.error(e.message); selesai(1); }
