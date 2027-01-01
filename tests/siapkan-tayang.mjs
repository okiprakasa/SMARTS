// Menyiapkan folder .tayang untuk Firebase Hosting (smarts-run.web.app). Dijalankan sendiri oleh `firebase deploy --only hosting`.
// Isinya diambil dari commit terakhir, bukan dari folder kerja, dan hanya berkas situs: berkas yang belum masuk Git tidak mungkin ikut tayang.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TUJUAN = join(AKAR, '.tayang');
const SITUS = ['index.html', 'lihat.html', 'privasi.html', 'kirim.html', 'draftvision.html', 'manifest.webmanifest', 'alamat.json', 'sw.js', 'css', 'font', 'icons', 'img', 'js', 'peraturan', 'video'];
const git = (...a) => execFileSync('git', a, { cwd: AKAR, maxBuffer: 1 << 30 });
const batal = (sebab) => { console.error(`BATAL: ${sebab}`); process.exit(1); };

const HOSTING = process.env.TAYANG_HOSTING || 'https://smarts-run.web.app'; // diganti hanya saat alat ini diuji
const versi = (teks) => /VERSION = 'v([\d.]+)'/.exec(teks)?.[1].split('.').map(Number);
const termuat = (a, b) => { try { git('merge-base', '--is-ancestor', a, b); return true; } catch { return false; } };

// Yang boleh tayang: commit terbaru di main GitHub, atau commit sebelumnya bila GitHub Actions-nya sudah lolos dan tidak memundurkan situs.
// Yang kedua perlu karena beberapa sesi bisa push lebih cepat daripada ujinya selesai, sehingga smarts.run tidak pernah kebagian giliran.
git('fetch', '-q', 'origin', 'main');
const kini = git('rev-parse', 'HEAD').toString().trim();
if (kini !== git('rev-parse', 'origin/main').toString().trim()) {
  if (!termuat(kini, 'origin/main')) batal('commit di sini belum ada di main GitHub; push atau pull dulu.');
  let hasil = '';
  try { hasil = execFileSync('gh', ['run', 'list', '--workflow', 'uji.yml', '--commit', kini, '--limit', '1', '--json', 'conclusion', '-q', '.[0].conclusion'], { cwd: AKAR, encoding: 'utf8' }).trim(); } catch { /* dianggap belum lolos */ }
  if (hasil !== 'success') batal(`sudah ada commit yang lebih baru di main, dan uji GitHub Actions commit ini belum lolos (${hasil || 'tidak diketahui'}).`);
  const ambil = async (f) => { const r = await fetch(`${HOSTING}/${f}?x=${Date.now()}`, { signal: AbortSignal.timeout(15e3) }); return r.ok ? (await r.text()).trim() : ''; };
  let penanda, sw;
  try { [penanda, sw] = await Promise.all([ambil('tayang.txt'), ambil('sw.js')]); } catch { batal('situs yang sedang tayang tidak terbaca, jadi tidak bisa dipastikan versinya tidak mundur.'); }
  if (/^[0-9a-f]{40}$/.test(penanda)) {
    if (!termuat(penanda, kini)) batal('situs sudah menayangkan commit yang lebih baru.');
  } else { // tayangan lama belum punya penanda: bandingkan nomor versinya
    const [a, b] = [versi(sw), versi(git('show', 'HEAD:sw.js').toString())];
    if (!a || !b || (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0) batal('situs sudah menayangkan versi yang lebih baru, atau versinya tidak terbaca.');
  }
}

rmSync(TUJUAN, { recursive: true, force: true });
mkdirSync(TUJUAN);
execFileSync('tar', ['-x', '-C', TUJUAN], { input: git('archive', '--format=tar', 'HEAD', ...SITUS) });
writeFileSync(join(TUJUAN, 'tayang.txt'), `${kini}\n`); // penanda commit yang sedang tayang, dibaca lagi di atas dan oleh tayang.mjs
console.log(`Siap tayang: ${readFileSync(join(TUJUAN, 'sw.js'), 'utf8').match(/VERSION = '([^']+)'/)[1]} (${kini.slice(0, 7)})`);
