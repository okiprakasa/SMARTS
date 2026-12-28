// Menyiapkan folder .tayang untuk Firebase Hosting (smarts-run.web.app). Dijalankan sendiri oleh `firebase deploy --only hosting`.
// Isinya diambil dari commit terakhir, bukan dari folder kerja, dan hanya berkas situs: berkas yang belum masuk Git tidak mungkin ikut tayang.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TUJUAN = join(AKAR, '.tayang');
const SITUS = ['index.html', 'lihat.html', 'privasi.html', 'kirim.html', 'manifest.webmanifest', 'alamat.json', 'sw.js', 'css', 'font', 'icons', 'img', 'js', 'peraturan', 'video'];
const git = (...a) => execFileSync('git', a, { cwd: AKAR, maxBuffer: 1 << 30 });
const batal = (sebab) => { console.error(`BATAL: ${sebab}`); process.exit(1); };

// Hanya versi yang sudah di GitHub yang boleh tayang, supaya kedua alamat berisi versi yang sama.
git('fetch', '-q', 'origin', 'main');
const kini = git('rev-parse', 'HEAD').toString().trim();
if (kini !== git('rev-parse', 'origin/main').toString().trim()) batal('commit di sini belum sama dengan main di GitHub; push atau pull dulu.');

rmSync(TUJUAN, { recursive: true, force: true });
mkdirSync(TUJUAN);
execFileSync('tar', ['-x', '-C', TUJUAN], { input: git('archive', '--format=tar', 'HEAD', ...SITUS) });
console.log(`Siap tayang: ${readFileSync(join(TUJUAN, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)[1]} (${kini.slice(0, 7)})`);
