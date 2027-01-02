// Membaca dan menulis Firestore dari komputer pemilik lewat alat resmi `firebase mcp` (memakai login Firebase CLI yang sudah ada). Dipakai beta.mjs dan kode-draftvision.mjs.
import { spawn } from 'node:child_process';

export const AKAR = 'projects/sounding-calculator-pwa/databases/(default)/documents';
const p = spawn('firebase', ['mcp', '--only', 'firestore', '--dir', process.cwd()], { stdio: ['pipe', 'pipe', 'ignore'] });
const menunggu = new Map(); let sisa = ''; let n = 0;
p.stdout.on('data', (d) => {
  sisa += d;
  for (let i; (i = sisa.indexOf('\n')) >= 0; sisa = sisa.slice(i + 1)) {
    try { const m = JSON.parse(sisa.slice(0, i)); menunggu.get(m.id)?.(m); } catch { /* bukan jawaban */ }
  }
});
const kirim = (method, params) => new Promise((r) => { const id = ++n; menunggu.set(id, r); p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
export const selesai = (kode) => { p.kill(); process.exit(kode); };
setTimeout(() => { console.error('Firebase tidak menjawab.'); selesai(1); }, 90000);
export async function panggil(alat, arg) {
  const r = await kirim('tools/call', { name: alat, arguments: arg });
  const teks = (r.result?.content || []).map((c) => c.text || '').join('\n');
  if (r.error || r.result?.isError) throw new Error(`${alat}: ${r.error?.message || teks}`);
  return r.result.structuredContent || JSON.parse(teks || '{}');
}
const isi = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }])) });
export const buka = (d) => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, 'integerValue' in v ? Number(v.integerValue) : Object.values(v)[0]]));
export const tulis = (koleksi, id, data) => panggil('firestore_update_document', { document: { name: `${AKAR}/${koleksi}/${id}`, ...isi(data) } });
export const baca = async (koleksi, id) => buka(await panggil('firestore_get_document', { name: `${AKAR}/${koleksi}/${id}` }));
export async function mulai() {
  await kirim('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'smarts', version: '1' } });
  p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
}
