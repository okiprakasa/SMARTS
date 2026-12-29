// Menaikkan versi di js/app.js dan sw.js, lalu menambah entri paling atas di riwayat.js, riwayat-en.js, dan riwayat-zh.js.
// Tidak melakukan commit atau push. Poinnya dibaca dari berkas JSON atau masukan standar:
//   node tests/rilis.mjs <<'JSON'
//   { "naik": "patch", "id": ["Poin satu."], "en": ["Point one."], "zh": ["第一点。"] }
//   JSON
// "naik": "patch" (perbaikan, bawaan), "minor" (fitur baru), "major", atau nomor versi seperti "4.6.0".
// Lihat dulu tanpa menulis: tambahkan --coba.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const berhenti = (pesan) => { console.error(`BATAL: ${pesan}`); process.exit(1); };
const git = (...a) => { try { return execFileSync('git', a, { cwd: AKAR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64e6 }); } catch { return null; } };
const arg = process.argv.slice(2);
const coba = arg.includes('--coba');
const [sumber, ...lebih] = arg.filter((a) => a !== '--coba');
if (lebih.length || sumber?.startsWith('--')) berhenti('pilihan tidak dikenal. Pemakaian: node tests/rilis.mjs [poin.json] [--coba]');

let isi;
try { isi = JSON.parse(readFileSync(sumber ? resolve(sumber) : 0, 'utf8')); } catch (e) { berhenti(`poin rilis tidak terbaca sebagai JSON (${e.message})`); }
for (const b of ['id', 'en', 'zh']) {
  if (!Array.isArray(isi[b]) || !isi[b].length || isi[b].some((t) => typeof t !== 'string' || !t.trim())) berhenti(`"${b}" harus berisi paling sedikit satu kalimat`);
  const bertanda = isi[b].find((t) => /<\/?[a-z][^>]*>|&(#\d+|[a-z]+);|\*\*|`/i.test(t)); // pola yang sama di cek-riwayat.mjs
  if (bertanda) berhenti(`"${b}" memuat tanda HTML atau Markdown, padahal riwayat tampil sebagai tulisan biasa: ${bertanda}`);
  if (isi[b].length !== isi.id.length) berhenti(`jumlah poin berbeda: id ${isi.id.length}, ${b} ${isi[b].length}`);
}

// ---- versi
const POLA = { 'js/app.js': /(APP_VERSION = ')(\d+\.\d+\.\d+)(')/, 'sw.js': /(VERSION = 'v)(\d+\.\d+\.\d+)(')/ };
const versiDi = (teks, f) => POLA[f].exec(teks || '')?.[2];
const banding = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
const berkas = Object.fromEntries(['js/app.js', 'sw.js', 'js/riwayat.js', 'js/riwayat-en.js', 'js/riwayat-zh.js'].map((f) => [f, readFileSync(join(AKAR, f), 'utf8')]));
const lama = versiDi(berkas['js/app.js'], 'js/app.js');
if (!lama || versiDi(berkas['sw.js'], 'sw.js') !== lama) berhenti(`versi app.js (${lama}) dan sw.js (${versiDi(berkas['sw.js'], 'sw.js')}) belum sama`);
const commit = versiDi(git('show', 'HEAD:js/app.js'), 'js/app.js');
if (commit && commit !== lama) berhenti(`versi sudah dinaikkan dari ${commit} ke ${lama} tetapi belum di-commit, mungkin oleh sesi lain. Tambahkan poinnya langsung di entri ${lama} pada ketiga riwayat, atau selesaikan dulu rilis itu`);
if (git('fetch', '-q', 'origin', 'main') === null) console.log('Catatan: GitHub tidak terjangkau, versi terbaru di sana tidak diperiksa.');
const tayang = versiDi(git('show', 'origin/main:js/app.js'), 'js/app.js');
if (tayang && banding(tayang, lama) > 0) berhenti(`GitHub sudah di versi ${tayang}, folder ini masih ${lama}. Tarik dulu: git pull --rebase`);

const naik = isi.naik || 'patch';
const [a, b, c] = lama.split('.').map(Number);
const baru = { patch: `${a}.${b}.${c + 1}`, minor: `${a}.${b + 1}.0`, major: `${a + 1}.0.0` }[naik] || naik;
if (!/^\d+\.\d+\.\d+$/.test(baru)) berhenti(`"naik" tidak dikenal: ${naik}`);
if (banding(baru, lama) <= 0) berhenti(`versi ${baru} tidak lebih baru dari ${lama}`);

// ---- isi baru; semua disiapkan dulu, baru ditulis, supaya tidak ada berkas yang berubah sebagian
const tgl = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const poin = (d) => d.map((t) => `    ${JSON.stringify(t.trim())},\n`).join('');
const sisip = (f, awal, entri) => {
  if (berkas[f].split(awal).length !== 2) berhenti(`awal daftar tidak ditemukan di ${f}`);
  berkas[f] = berkas[f].replace(awal, () => awal + entri);
};
for (const f of Object.keys(POLA)) berkas[f] = berkas[f].replace(POLA[f], (_, x, __, z) => x + baru + z);
sisip('js/riwayat.js', 'export const RIWAYAT = [\n', `  { v: '${baru}', tgl: '${tgl}', poin: [\n${poin(isi.id)}  ] },\n`);
sisip('js/riwayat-en.js', 'export const RIWAYAT_EN = {\n', `  '${baru}': [\n${poin(isi.en)}  ],\n`);
sisip('js/riwayat-zh.js', 'export const RIWAYAT_ZH = {\n', `  '${baru}': [\n${poin(isi.zh)}  ],\n`);
if (coba) { console.log(`Percobaan: ${lama} → ${baru} (${tgl}), ${isi.id.length} poin. Tidak ada berkas yang diubah.`); process.exit(0); }
for (const [f, t] of Object.entries(berkas)) writeFileSync(join(AKAR, f), t);
console.log(`Versi ${lama} → ${baru} (${tgl})`);
try { execFileSync(process.execPath, ['tests/cek-riwayat.mjs'], { cwd: AKAR, stdio: 'inherit' }); } catch { process.exit(1); }
