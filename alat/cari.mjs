// Pencari letak fitur, pengganti beberapa grep: baris tabel "Yang ingin diubah" di README, nomor baris fungsi yang disebutnya, dan teks di layar.
//   node alat/cari.mjs trim tangki        baris README yang memuat semua kata itu, beserta letak fungsinya
//   node alat/cari.mjs "Buat Kode"        teks di layar juga dicari di kode (tanpa kamus dan riwayat)
//   node alat/cari.mjs renderHitung       nama fungsi: letak dan pemakainya
// Keluarannya sengaja pendek; --semua menampilkan semua baris README yang cocok.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv.slice(2);
const semua = arg.includes('--semua');
const cari = arg.filter((a) => a !== '--semua').join(' ').trim();
if (!cari) { console.error('Pemakaian: node alat/cari.mjs <kata…> [--semua]'); process.exit(2); }
const kata = cari.toLowerCase().split(/\s+/);

const isi = new Map();
for (const folder of ['js', 'css', 'functions', '.']) {
  for (const f of readdirSync(join(AKAR, folder))) {
    if (/\.(js|css|html|rules)$/.test(f)) isi.set(f, { jalur: join(folder, f), baris: readFileSync(join(AKAR, folder, f), 'utf8').split('\n') });
  }
}
const aman = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const potong = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);

/** Letak pernyataan `nama` di satu berkas, mis. "js/hitung.js:120-188"; kosong bila tidak dinyatakan di sana. */
function letak(berkas, nama, hanyaLuar = false) {
  const b = isi.get(berkas);
  if (!b) return '';
  const nyata = `(export\\s+)?(default\\s+)?(async\\s+)?(function\\*?|const|let|class)\\s+`;
  let awal = b.baris.findIndex((t) => new RegExp(`^${nyata}${aman(nama)}(?![\\w$])`).test(t)); // yang di tingkat berkas didahulukan
  if (awal < 0 && !hanyaLuar) awal = b.baris.findIndex((t) => new RegExp(`^\\s+${nyata}${aman(nama)}(?![\\w$])`).test(t));
  if (awal < 0) return '';
  const lekuk = b.baris[awal].match(/^\s*/)[0];
  let akhir = awal;
  if (/[{[(`,]\s*$/.test(b.baris[awal])) {
    const tutup = b.baris.findIndex((t, i) => i > awal && new RegExp(`^${lekuk}[}\\])\`]`).test(t));
    const lain = b.baris.findIndex((t, i) => i > awal && new RegExp(`^${lekuk}${nyata}`).test(t));
    if (tutup > 0 && (lain < 0 || tutup < lain)) akhir = tutup; // penutupnya di tengah baris: cukup baris awalnya
  }
  return `${b.jalur}:${awal + 1}${akhir > awal ? `-${akhir + 1}` : ''}`;
}

const readme = readFileSync(join(AKAR, 'README.md'), 'utf8').split('\n');
const mulai = readme.findIndex((b) => b.startsWith('| Yang ingin diubah |'));
const cocok = [];
for (let i = mulai + 2; mulai >= 0 && readme[i]?.startsWith('|'); i++) {
  const kecil = readme[i].toLowerCase();
  if (!kata.every((k) => kecil.includes(k))) continue;
  const topik = readme[i].split('|')[1].trim();
  cocok.push({ topik, baris: readme[i], nilai: kata.filter((k) => topik.toLowerCase().includes(k)).length });
}
cocok.sort((a, b) => b.nilai - a.nilai);
const penuh = semua ? cocok.length : cocok.length > 4 ? 3 : 4;
for (const { topik, baris } of cocok.slice(0, penuh)) {
  console.log(`■ ${topik}\n  ${baris.split('|').slice(2, -1).join('|').trim()}`);
  const berkas = [...new Set(baris.match(/(?<![\w-])[\w-]+\.(?:js|css|html|rules)\b/g) || [])];
  const nama = [...new Set([...baris.matchAll(/`([A-Za-z_$][\w$]{3,})(?:\([^`]*\))?`/g)].map((m) => m[1]))];
  const titik = nama.map((n) => { const l = berkas.map((f) => letak(f, n)).find(Boolean); return l && `${n} ${l}`; }).filter(Boolean);
  if (titik.length) console.log(`  → ${titik.join(' · ')}`);
}
const sisa = cocok.slice(penuh);
if (sisa.length) console.log(`Juga memuat kata itu: ${sisa.slice(0, 12).map((c) => potong(c.topik, 60)).join(' | ')}${sisa.length > 12 ? ` | … ${sisa.length - 12} lagi` : ''}`);

// ---- nama fungsi atau teks di layar
const DATA = /^(kamus|riwayat[\w-]*)\.js$/;
if (kata.length === 1 && /^[A-Za-z_$][\w$]*$/.test(cari)) for (const f of isi.keys()) { const l = letak(f, cari, true); if (l) console.log(`Fungsi: ${cari} ${l}`); }
const pola = new RegExp(aman(cari), /[A-Z]/.test(cari) ? '' : 'i');
const teks = [];
for (const [f, b] of isi) {
  if (DATA.test(f)) continue;
  b.baris.forEach((t, i) => { const m = pola.exec(t); if (m) teks.push(`  ${b.jalur}:${i + 1}: ${potong(t.slice(Math.max(0, m.index - 50)).trim(), 130)}`); });
}
if (teks.length > 40 && cocok.length) console.log(`Di kode "${cari}": ${teks.length} baris, terlalu umum untuk ditampilkan`);
else if (teks.length) console.log(`Di kode "${cari}": ${teks.length} baris${teks.length > 8 ? ', 8 yang pertama' : ''}\n${teks.slice(0, 8).join('\n')}`);
if (!cocok.length && !teks.length) { console.log(`"${cari}" tidak ditemukan. Coba satu kata saja, atau kata lain yang searti.`); process.exitCode = 1; }
