// Dari perubahan yang sudah jadi sampai tayang, dalam satu perintah: rahasia, uji, commit, push, GitHub Actions, Firebase Hosting, periksa alamatnya.
// Dijalankan sesudah tests/rilis.mjs (bila versinya naik), di latar belakang karena bisa 15 menit. Keluarannya hanya ringkasan.
//   node tests/tayang.mjs --berkas js/a.js js/b.js … <<'PESAN'
//   v5.0.1: ringkasan
//   PESAN
//   --server   ujinya ditambah aturan Firestore dan sinkronisasi (butuh Java 21)
//   --lanjut   commit sudah di GitHub (PR yang digabung, atau perintah ini terputus): langsung menunggu dan menayangkan
//   --coba     berhenti sesudah pemeriksaan, tanpa uji, commit, atau push
// Berhenti dengan BATAL bila ada yang janggal; sebabnya dibereskan, bukan dilewati.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ALAMAT = (process.env.TAYANG_ALAMAT || 'https://smarts.run https://smarts-run.web.app https://okiprakasa.github.io/SMARTS').split(' ');
const JEDA = Number(process.env.TAYANG_JEDA || 20) * 1000; // jeda tunggu; dipendekkan saat alat ini diuji
const SITUS = /^(index|lihat|privasi|kirim)\.html$|^(manifest\.webmanifest|alamat\.json|sw\.js|firebase\.json)$|^(css|font|icons|img|js|peraturan|video)\//;
const DOKUMEN = /\.md$|^agen\/|^\.claude\//; // tidak menyentuh aplikasi maupun ujinya
const batal = (sebab) => { console.log(`BATAL: ${sebab}`); process.exit(1); };
const tidur = (ms) => new Promise((ok) => setTimeout(ok, ms));
const jalan = (cmd, a, o = {}) => spawnSync(cmd, a, { cwd: AKAR, encoding: 'utf8', maxBuffer: 1 << 28, ...o });
const git = (...a) => execFileSync('git', a, { cwd: AKAR, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
const ekor = (r, n) => `${r.stdout || ''}${r.stderr || ''}${r.error ? r.error.message : ''}`.trim().split('\n').slice(-n).map((b) => `    ${b.slice(0, 300)}`).join('\n');
const daftar = (teks) => teks.split('\0').filter(Boolean);
const ambil = () => { try { git('fetch', '-q', 'origin', 'main'); return git('rev-parse', 'origin/main'); } catch { return ''; } };
const versi = (commit) => { try { return /VERSION = '(v[\d.]+)'/.exec(git('show', `${commit}:sw.js`))?.[1] || ''; } catch { return ''; } };
const termuat = (a, b) => jalan('git', ['merge-base', '--is-ancestor', a, b]).status === 0;

const arg = process.argv.slice(2);
const b = arg.indexOf('--berkas');
const pilihan = b < 0 ? arg : arg.slice(0, b);
const berkas = [...new Set(b < 0 ? [] : arg.slice(b + 1))];
const asing = pilihan.find((a) => !['--server', '--lanjut', '--coba'].includes(a)) || berkas.find((a) => a.startsWith('--'));
if (asing) batal(`"${asing}" tidak dikenal. Pilihan (--server, --lanjut, --coba) ditulis sebelum --berkas`);
const [server, lanjut, coba] = ['--server', '--lanjut', '--coba'].map((p) => pilihan.includes(p));
if (lanjut && berkas.length) batal('--lanjut tidak memakai --berkas');

let nomor = 0; // proses GitHub Actions yang sedang ditunggu
if (!lanjut) await kirim();
await tunggu(git('rev-parse', 'HEAD'));

/** Periksa, uji, commit, dan push. Hanya berkas yang disebut yang ikut. */
async function kirim() {
  if (!berkas.length) batal('sebutkan berkasnya satu per satu sesudah --berkas');
  const pesan = readFileSync(0, 'utf8').trim();
  if (!pesan) batal('pesan commit kosong; tulis lewat masukan standar');
  const awal = ambil();
  if (!awal) batal('GitHub tidak terjangkau');
  if (git('rev-parse', 'HEAD') !== awal) batal('commit di sini tidak sama dengan main di GitHub. Jalankan git pull --rebase dulu (versi yang bentrok dinaikkan lagi)');

  const berubah = daftar(git('diff', '--name-only', '--no-renames', '-z', 'HEAD'));
  const baru = daftar(git('ls-files', '--others', '--exclude-standard', '-z'));
  const kosong = berkas.filter((f) => !berubah.includes(f) && !baru.includes(f));
  if (kosong.length) batal(`tidak ada perubahan di: ${kosong.join(', ')}`);
  // uji berjalan pada isi folder, jadi perubahan lain di folder ini membuat hasil ujinya tidak mewakili commit
  const lain = [...berubah, ...baru.filter((f) => /^(js|css|functions|tests)\/[^/]+\.(m?js|css|html)$/.test(f))].filter((f) => !berkas.includes(f));
  if (lain.length) batal(`ada perubahan yang tidak disebut: ${lain.join(', ')}. Milik Anda: tambahkan. Milik sesi lain: rilis dari git worktree`);
  const naik = versi('HEAD') !== /VERSION = '(v[\d.]+)'/.exec(readFileSync(join(AKAR, 'sw.js'), 'utf8'))?.[1];
  const kode = berkas.filter((f) => /^js\/|^css\/|^index\.html$/.test(f));
  if (kode.length && !naik) batal(`${kode[0]} dipakai aplikasi, tetapi versinya belum naik. Jalankan node tests/rilis.mjs dulu`);
  const perluServer = berkas.filter((f) => /^functions\/|^firestore\.rules$|^js\/(sync|appcheck|lihat)\.js$/.test(f));
  if (perluServer.length && !server) batal(`${perluServer.join(', ')} berubah: tambahkan --server`);
  if (coba) { console.log(`Percobaan: ${berkas.length} berkas siap dikirim. Belum ada yang diuji atau di-commit.`); process.exit(0); }

  const sidik = () => berkas.map((f) => (existsSync(join(AKAR, f)) ? git('hash-object', '--', f) : '-')).join();
  const semula = sidik();
  const rahasia = jalan(process.execPath, ['alat/cek-rahasia.mjs']);
  if (rahasia.status !== 0) { console.log(ekor(rahasia, 12)); batal('pemeriksaan rahasia tidak lolos'); }
  const dokumen = berkas.every((f) => DOKUMEN.test(f));
  const uji = jalan(process.execPath, ['tests/uji.mjs', ...(server ? ['--server'] : dokumen ? ['--cepat'] : [])]);
  if (uji.status !== 0) { console.log(ekor(uji, 60)); batal('uji belum lolos; belum ada yang di-commit'); }
  console.log(`✓ Uji lolos${dokumen ? ' (hanya dokumen, tanpa browser)' : ''}`);
  if (sidik() !== semula) batal('berkasnya berubah selagi diuji. Jalankan lagi');
  const kini = ambil();
  if (!kini) batal('GitHub tidak terjangkau; belum ada yang di-commit');
  // Didahului sesi lain. Lanjut tanpa uji lengkap ulang hanya bila salah satu pihak tidak menyentuh aplikasi: push itu hanya dokumen,
  // atau commit ini hanya panduan, alat, dan uji. GitHub Actions tetap menguji gabungannya secara lengkap sebelum tayang.
  const aplikasi = (f) => SITUS.test(f) || /^functions\/|^firestore\./.test(f);
  const bolehSusun = kini === awal || !berkas.some(aplikasi) || daftar(git('diff', '--name-only', '--no-renames', '-z', awal, kini)).every((f) => DOKUMEN.test(f));
  if (!bolehSusun) batal('sesi lain sudah push selagi diuji. Jalankan git pull --rebase, naikkan versinya bila bentrok, lalu ulangi');

  const ada = berkas.filter((f) => existsSync(join(AKAR, f)));
  const tambah = ada.length ? jalan('git', ['add', '--', ...ada]) : { status: 0 };
  if (tambah.status !== 0) { console.log(ekor(tambah, 5)); batal('git add ditolak'); }
  const simpan = jalan('git', ['commit', '-q', '-F', '-', '--', ...berkas], { input: pesan });
  if (simpan.status !== 0) { console.log(ekor(simpan, 12)); batal('commit ditolak'); }
  if (kini !== awal) {
    if (jalan('git', ['rebase', '-q', kini]).status !== 0) {
      jalan('git', ['rebase', '--abort']);
      git('reset', '-q', awal); // commit dibuka lagi; isi berkasnya tidak berubah
      batal('berkas yang sama diubah sesi lain yang baru push. Jalankan git stash, git pull --rebase, git stash pop, bereskan yang bentrok, lalu ulangi');
    }
    const ulang = jalan(process.execPath, ['tests/uji.mjs', '--cepat']);
    if (ulang.status !== 0) { git('reset', '-q', kini); console.log(ekor(ulang, 30)); batal('tidak cocok dengan push sesi lain; belum ada yang terkirim'); }
    console.log(`✓ Disusun di atas push sesi lain (${kini.slice(0, 7)})`);
  }
  const dorong = jalan('git', ['push', '-q', 'origin', 'HEAD:main']);
  if (dorong.status !== 0) { console.log(ekor(dorong, 6)); batal('push ditolak; commit-nya masih di folder ini. Jalankan git pull --rebase, uji lagi, push, lalu --lanjut'); }
  console.log(`✓ Terkirim: ${git('log', '-1', '--format=%h %s')}`);
}

/** Tunggu GitHub Actions. Bila sesi lain push sesudahnya, commit ini ikut tayang bersama yang terbaru, jadi itulah yang ditunggu. */
async function tunggu(milik) {
  for (let n = 0; n < 8; n++) {
    const utama = ambil();
    if (!utama) { await tidur(JEDA); continue; }
    if (!termuat(milik, utama)) batal('commit ini belum ada di main GitHub');
    const h = await hasilUji(utama);
    if (h !== 'success') {
      if (ambil() !== utama) continue; // digeser push yang lebih baru
      if (h === 'failure') { const log = jalan('gh', ['run', 'view', String(nomor), '--log-failed']); console.log(ekor(log, 25)); }
      batal(`GitHub Actions: ${h} (${utama.slice(0, 7)}${utama === milik ? '' : ', commit sesi lain yang memuat commit ini'}). Versi lama tetap tayang`);
    }
    console.log(`✓ GitHub Actions lolos (${utama.slice(0, 7)})`);
    if (await tayangkan(milik, utama)) return;
  }
  batal('main terus berganti selagi ditunggu. Jalankan lagi dengan --lanjut');
}

async function hasilUji(commit) {
  for (let i = 0; i < 180; i++) { // paling lama satu jam
    const r = jalan('gh', ['run', 'list', '--workflow', 'uji.yml', '--commit', commit, '--limit', '1', '--json', 'databaseId,status,conclusion']);
    let j; try { [j] = JSON.parse(r.stdout); } catch { j = null; } // jaringan putus sesaat: coba lagi
    if (j) nomor = j.databaseId;
    if (j?.status === 'completed') return j.conclusion;
    if (i % 6 === 5 && ambil() !== commit) return 'digeser';
    await tidur(JEDA);
  }
  return 'tidak selesai dalam satu jam';
}

/** Firebase Hosting dari salinan bersih commit terbaru, lalu cocokkan versi di setiap alamat. */
async function tayangkan(milik, utama) {
  const dasar = jalan('git', ['rev-parse', '-q', '--verify', `${milik}~1`]).stdout.trim();
  const situs = !dasar || daftar(git('diff', '--name-only', '-z', dasar, utama)).some((f) => SITUS.test(f));
  if (!situs) { console.log('Selesai. Tidak ada berkas situs yang berubah, jadi Firebase Hosting tidak perlu.'); return true; }
  const salinan = mkdtempSync(join(tmpdir(), 'smarts-tayang-'));
  let r;
  try {
    r = jalan('git', ['worktree', 'add', '-q', '--detach', '--force', salinan, utama]);
    if (r.status === 0) r = jalan('firebase', ['deploy', '--only', 'hosting'], { cwd: salinan });
  } finally {
    jalan('git', ['worktree', 'remove', '--force', salinan]);
    rmSync(salinan, { recursive: true, force: true });
  }
  if (r.status !== 0) {
    if (ambil() !== utama) return false; // siapkan-tayang.mjs menolak karena main baru saja berganti
    console.log(ekor(r, 10));
    batal('Firebase Hosting gagal, jadi smarts.run masih versi lama. Bila belum login, minta pengguna menjalankan firebase login, lalu --lanjut');
  }
  const ingin = versi(utama);
  let belum = ALAMAT;
  for (let i = 0; i < 6 && belum.length; i++) {
    if (i) await tidur(JEDA);
    const cek = await Promise.all(belum.map(async (a) => {
      try { return (await (await fetch(`${a}/sw.js?x=${Date.now()}`, { signal: AbortSignal.timeout(15e3) })).text()).includes(`VERSION = '${ingin}'`); } catch { return false; }
    }));
    belum = belum.filter((_, k) => !cek[k]);
  }
  if (belum.length) batal(`${ingin} belum terlihat di ${belum.join(', ')}. Periksa lagi beberapa menit lagi`);
  console.log(`TAYANG: ${ingin} di ${ALAMAT.length} alamat${versi(milik) === ingin ? '' : ` (memuat ${versi(milik)} milik commit ini)`}`);
  return true;
}
