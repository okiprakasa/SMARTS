// Pemeriksaan dokumen (.md): berkas dan nama fungsi yang disebut masih ada, letak fungsi di tabel "Peta kode" README benar,
// barisnya tidak lebih panjang dari yang terbaca lewat perintah di CLAUDE.md, dan setiap berkas kode tercantum di README.
// Jalankan: node tests/cek-panduan.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BATAS_BARIS = 600; // sama dengan `cut -c1-600` di CLAUDE.md
const LEWATI = new Set([
  'js/berkas.js', 'NAMA_CADANGAN', 'Smarts', // nama contoh dan nama folder, bukan berkas atau fungsi sungguhan
  '.claude/temuan-keamanan.md', '.claude/launch.json', 'tests/package-lock.json', // sengaja tidak ikut ke GitHub, jadi tidak ada di salinan lain
]);
const DATA = /(^|\/)(kamus|riwayat[\w-]*)\.js$/; // hanya berisi teks, jadi tidak dihitung sebagai letak fungsi

const semua = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: AKAR, encoding: 'utf8' })
  .trim().split('\n').filter((f) => existsSync(join(AKAR, f)));
const baca = (f) => readFileSync(join(AKAR, f), 'utf8');
const kode = semua.filter((f) => /^(js|css|functions|tests|\.github)\/|^[^/]+$/.test(f) && /\.(js|mjs|css|html|rules|json|yml|webmanifest)$/.test(f) && !/package-lock/.test(f));
const isi = new Map(kode.map((f) => [f, baca(f)]));
const letak = new Map();
for (const f of semua) letak.set(basename(f), [...(letak.get(basename(f)) || []), f]);
const memuat = (f, nama) => new RegExp(`(?<![\\w$])${nama.replace(/\$/g, '\\$')}(?![\\w$])`).test(isi.get(f) || '');

const galat = [];
const BERKAS = /^[\w./-]+\.(js|mjs|css|html|json|md|yml|rules)$/;
for (const md of semua.filter((f) => f.endsWith('.md') && !/^(promosi|mindmap)\//.test(f))) {
  baca(md).split('\n').forEach((b, i) => {
    for (const [, k] of b.matchAll(/`([^`]+)`/g)) {
      if (LEWATI.has(k)) continue;
      if (BERKAS.test(k)) {
        if (k.includes('/') ? !existsSync(join(AKAR, k)) && !existsSync(join(AKAR, dirname(md), k)) : !letak.has(k)) galat.push(`${md}:${i + 1} berkas ${k} tidak ada`);
      } else if (/^(?=.*[A-Z_$])[A-Za-z_$][\w$]{3,}$/.test(k) && !kode.some((f) => memuat(f, k))) galat.push(`${md}:${i + 1} nama ${k} tidak ada di kode`);
    }
  });
}

const readme = baca('README.md');
const mulai = readme.split('\n').findIndex((b) => b.startsWith('| Yang ingin diubah |'));
if (mulai < 0) galat.push('README.md: tabel "Yang ingin diubah" tidak ditemukan');
else {
  const baris = readme.split('\n');
  for (let i = mulai + 2; baris[i]?.startsWith('|'); i++) {
    const b = baris[i], topik = b.split('|')[1].trim().slice(0, 50);
    if (b.length > BATAS_BARIS) galat.push(`README.md:${i + 1} "${topik}" ${b.length} huruf (batas ${BATAS_BARIS}); pecah menurut topiknya`);
    const disebut = (b.match(/(?<![\w-])[\w-]+\.(?:js|mjs|css|html|rules)\b/g) || []).filter((n) => {
      if (!letak.has(n)) galat.push(`README.md:${i + 1} berkas ${n} tidak ada`);
      return letak.has(n);
    }).flatMap((n) => letak.get(n));
    if (!disebut.length) continue;
    for (const [, k] of b.matchAll(/`([A-Za-z_$][\w$]{3,})(?:\([^`]*\))?`/g)) {
      if (disebut.some((f) => memuat(f, k))) continue;
      const di = kode.filter((f) => !DATA.test(f) && memuat(f, k));
      galat.push(`README.md:${i + 1} ${k} ${di.length ? `tidak ada di berkas yang disebut barisnya; adanya di ${di.slice(0, 4).join(', ')}` : 'tidak ada di kode'}`);
    }
  }
}
for (const f of kode.filter((x) => /^(js|css|functions)\/[^/]+\.(js|css)$/.test(x) && !/\/fitur-/.test(x))) {
  if (!new RegExp(`(?<![\\w-])${basename(f).replace('.', '\\.')}`).test(readme)) galat.push(`README.md belum menyebut ${f}`);
}

if (galat.length) {
  for (const g of new Set(galat)) console.log(`  ✗ ${g}`);
  process.exit(1);
}
console.log('  ✓ Berkas dan fungsi yang disebut di dokumen sesuai dengan kode');
