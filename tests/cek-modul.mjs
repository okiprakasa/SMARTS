// Pemeriksaan statis semua modul js/: setiap nama yang diimpor dari berkas lokal benar-benar diekspor berkas itu,
// tidak ada nama yang diimpor dua kali, dan setiap berkas yang dimuat terdaftar di ASSETS sw.js (agar tetap jalan offline).
// Jalankan: node tests/cek-modul.mjs   (butuh paket acorn: npm i --no-save acorn)
import * as acorn from 'acorn';
import { readFileSync, readdirSync } from 'fs';
import { dirname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';
import { BAGIAN } from './bagian-e2e.mjs';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const JS = join(AKAR, 'js');
const galat = [];
const pohon = new Map();
const baca = (f) => {
  if (!pohon.has(f)) pohon.set(f, acorn.parse(readFileSync(f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }));
  return pohon.get(f);
};
function ekspor(f) {
  const nama = new Set();
  for (const n of baca(f).body) {
    if (n.type === 'ExportNamedDeclaration') {
      const d = n.declaration;
      if (d?.id) nama.add(d.id.name);
      if (d?.declarations) d.declarations.forEach((v) => v.id.type === 'Identifier' && nama.add(v.id.name));
      n.specifiers.forEach((s) => nama.add(s.exported.name));
    }
    if (n.type === 'ExportDefaultDeclaration') nama.add('default');
  }
  return nama;
}
const berkas = readdirSync(JS).filter((f) => f.endsWith('.js')).map((f) => join(JS, f));
const dimuat = new Set();
for (const f of berkas) {
  const lokal = new Set();
  const ast = baca(f);
  for (const n of ast.body) {
    if (n.type !== 'ImportDeclaration' || !n.source.value.startsWith('.')) continue;
    const tuju = resolve(dirname(f), n.source.value);
    dimuat.add(tuju);
    let ada;
    try { ada = ekspor(tuju); } catch (e) { galat.push(`${relative(AKAR, f)}: tidak dapat membaca ${n.source.value} (${e.message})`); continue; }
    for (const s of n.specifiers) {
      if (lokal.has(s.local.name)) galat.push(`${relative(AKAR, f)}: ${s.local.name} diimpor dua kali`);
      lokal.add(s.local.name);
      if (s.type === 'ImportSpecifier' && !ada.has(s.imported.name)) galat.push(`${relative(AKAR, f)}: ${s.imported.name} tidak diekspor oleh ${n.source.value}`);
    }
  }
  // import('./x.js') dengan teks tetap
  for (const m of readFileSync(f, 'utf8').matchAll(/import\(\s*['"`](\.\/[^'"`$]+)['"`]\s*\)/g)) dimuat.add(resolve(dirname(f), m[1]));
  // import(`./fitur-${nama}.js`): semua fitur-*.js
  if (/import\(`\.\/fitur-\$\{/.test(readFileSync(f, 'utf8'))) berkas.filter((x) => /fitur-[^/]+\.js$/.test(x)).forEach((x) => dimuat.add(x));
}
const sw = readFileSync(join(AKAR, 'sw.js'), 'utf8');
for (const f of dimuat) {
  const rel = './' + relative(AKAR, f);
  if (rel.startsWith('./js/') && !sw.includes(`'${rel}'`)) galat.push(`sw.js: ${rel} belum ada di ASSETS (tidak tersedia offline)`);
}
// modulepreload di index.html = semua modul yang diimpor app.js dan layar login (langsung maupun lewat modul lain)
const awal = new Set();
function jalan(f) {
  if (awal.has(f)) return;
  awal.add(f);
  for (const n of baca(f).body) if (/^(Import|Export)/.test(n.type) && n.source?.value.startsWith('.')) jalan(resolve(dirname(f), n.source.value));
}
['app.js', 'fitur-masuk.js'].forEach((f) => jalan(join(JS, f)));
// berat dan belum terpakai di layar Masuk: jangan sampai terimpor lagi dari modul awal
for (const n of ['calc', 'isian-hitung', 'cetak', 'tautan', 'samakan', 'tabel', 'bantuan', 'kebijakan', 'hitung', 'laporan']) if (awal.has(join(JS, `${n}.js`))) galat.push(`js/${n}.js ikut dimuat di layar pertama; impor lewat muat.js`);
const pramuat = [...readFileSync(join(AKAR, 'index.html'), 'utf8').matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => join(AKAR, m[1]));
for (const f of awal) if (!pramuat.includes(f)) galat.push(`index.html: ${relative(AKAR, f)} belum ada di modulepreload`);
for (const f of pramuat) if (!awal.has(f)) galat.push(`index.html: modulepreload ${relative(AKAR, f)} tidak dipakai app.js atau layar login`);
// kata yang ditandai di teks (tandai-istilah.js) harus punya isi, karena isinya baru dimuat saat diketuk
const daftarIsi = readFileSync(join(JS, 'isi-istilah.js'), 'utf8');
const idKata = [...readFileSync(join(JS, 'tandai-istilah.js'), 'utf8').matchAll(/(?:'[^'\n]+'|[\p{L}\p{N}]+): '(\w+)'/gu)].map((m) => m[1]);
if (idKata.length < 100) galat.push(`tandai-istilah.js: hanya ${idKata.length} kata terbaca, pemeriksaannya perlu disesuaikan`);
for (const id of new Set(idKata)) if (!new RegExp(`^  '?${id}'?: \\[`, 'm').test(daftarIsi)) galat.push(`tandai-istilah.js: istilah ${id} tidak ada di isi-istilah.js`);
// Kolom angka memakai papan ketik angka; yang boleh minus diberi TOMBOL_TANDA (lembar.js), bukan inputmode="text" yang memunculkan papan ketik huruf.
for (const f of readdirSync(JS).filter((x) => x.endsWith('.js'))) {
  for (const [m] of readFileSync(join(JS, f), 'utf8').matchAll(/<input class="input num"[^>]*>/g)) if (/inputmode="text"/.test(m)) galat.push(`${f}: kolom angka memakai inputmode="text"`);
}
// Ukuran huruf cukup dari daftar ini: ragam yang hampir sama (12,5; 13,5; 14,5 px) membuat layar tidak seragam, dan di bawah 11 px sulit dibaca di lapangan.
const HURUF = new Set([11, 12, 13, 14, 15, 16, 18, 20, 24, 30, 40, 56].map((x) => `${x}px`));
for (const f of ['app', 'data', 'panduan', 'lihat', 'laptop']) {
  for (const [, u] of readFileSync(join(AKAR, `css/${f}.css`), 'utf8').matchAll(/font-size:\s*([^;}]+)/g)) if (u.trim() !== '0' && !HURUF.has(u.trim())) galat.push(`css/${f}.css: font-size ${u.trim()} tidak ada di daftar ukuran huruf`);
}
// CSP melarang gaya di dalam HTML: gaya yang ditulis langsung diam-diam tidak berlaku di layar
const halaman = ['index', 'lihat', 'kirim', 'draftvision', 'privasi'].map((n) => join(AKAR, `${n}.html`));
for (const f of [...halaman, ...berkas]) if (/\sstyle=\\?["'`]|<style[\s>]/.test(readFileSync(f, 'utf8'))) galat.push(`${relative(AKAR, f)}: style="" atau <style> ditolak CSP; pakai kelas CSS atau data-css (js/gaya.js)`);
for (const f of halaman) if (/style-src[^;]*unsafe/.test(readFileSync(f, 'utf8'))) galat.push(`${relative(AKAR, f)}: style-src tidak boleh memakai unsafe-inline`);
// setiap bagian uji layar harus dijalankan juga di GitHub, di kedua mesin
const alur = readFileSync(join(AKAR, '.github/workflows/uji.yml'), 'utf8');
if (/^ +bagian: \[(.+)\]$/m.exec(alur)?.[1] !== BAGIAN.join(', ')) galat.push(`uji.yml: daftar bagian harus sama dengan tests/bagian-e2e.mjs (${BAGIAN.join(', ')})`);
if (/^ +mesin: \[(.+)\]$/m.exec(alur)?.[1] !== 'chrome, webkit') galat.push('uji.yml: uji layar harus berjalan di chrome dan webkit');
const pw = JSON.parse(readFileSync(join(AKAR, 'tests/package.json'), 'utf8')).devDependencies['playwright-core'];
if (!alur.includes(`mcr.microsoft.com/playwright:v${pw}-`)) galat.push(`uji.yml: paket mesin Safari harus versi ${pw}, sama dengan playwright-core di tests/package.json`);
if (galat.length) { console.error(galat.join('\n')); process.exit(1); }
console.log(`OK: ${berkas.length} modul diperiksa, semua impor cocok dan terdaftar di sw.js`);
