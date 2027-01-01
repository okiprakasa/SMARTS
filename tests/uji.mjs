// Menjalankan semua uji bersamaan dan hanya menampilkan yang gagal beserta ringkasannya; keluaran lengkap disimpan ke berkas.
//   node tests/uji.mjs                    modul, dokumen, riwayat, dan e2e (wajib sebelum rilis)
//   node tests/uji.mjs --cepat            modul, dokumen, dan riwayat saja (beberapa detik, tanpa browser)
//   node tests/uji.mjs --hanya "Login"    uji e2e yang berdiri sendiri, ditambah modul, dokumen, dan riwayat
//   node tests/uji.mjs --safari           uji e2e diulang di mesin Safari sesudah Chrome (di GitHub selalu; sekali saja: npm --prefix tests exec playwright-core install webkit)
//   node tests/uji.mjs --server           ditambah aturan Firestore dan sinkronisasi di emulator (butuh Java 21)
// SIMPAN_LAYAR=folder tetap berlaku seperti pada e2e.mjs.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BAGIAN } from './bagian-e2e.mjs';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv.slice(2);
const salah = (pesan) => { console.error(pesan); process.exit(2); };
let cepat = false, denganServer = false, safari = false, hanya = '';
for (let i = 0; i < arg.length; i++) {
  if (arg[i] === '--cepat') cepat = true;
  else if (arg[i] === '--server') denganServer = true;
  else if (arg[i] === '--safari') safari = true;
  else if (arg[i] === '--hanya') { hanya = arg[++i]; if (!hanya) salah('--hanya perlu nama uji, mis. --hanya "Login"'); }
  else salah(`Pilihan tidak dikenal: ${arg[i]}`);
}
if (cepat && (hanya || denganServer || safari)) salah('--cepat tidak bisa digabung dengan --hanya, --safari, atau --server');
if (!existsSync(join(AKAR, 'tests/node_modules'))) salah('Alat uji belum terpasang. Jalankan: npm --prefix tests install');

const FOLDER = mkdtempSync(join(tmpdir(), 'smarts-uji-'));
const BATAS = 12 * 60e3; // uji yang macet dihentikan
const hasil = [];
const anak = new Set();
let konfig = '';
const hentikan = (p) => { try { process.kill(-p.pid, 'SIGTERM'); } catch { /* sudah selesai */ } };
process.on('exit', () => { anak.forEach(hentikan); if (konfig) rmSync(konfig, { force: true }); });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(130));

/** Jalankan satu uji di grup prosesnya sendiri, supaya Chrome dan emulatornya ikut berhenti bila macet. */
function jalan(nama, perintah, env = {}) {
  const t0 = Date.now();
  return new Promise((ok) => {
    let teks = '', macet = false;
    const p = spawn(perintah[0], perintah.slice(1), { cwd: AKAR, env: { ...process.env, ...env }, detached: true });
    anak.add(p);
    const jam = setTimeout(() => { macet = true; hentikan(p); }, BATAS);
    p.stdout.on('data', (d) => { teks += d; });
    p.stderr.on('data', (d) => { teks += d; });
    p.on('error', (e) => { teks += e.message; });
    p.on('close', (kode) => {
      clearTimeout(jam);
      anak.delete(p);
      if (macet) teks += `\nDihentikan setelah ${BATAS / 60e3} menit`;
      writeFileSync(join(FOLDER, `${nama}.txt`), teks);
      const h = { nama, lolos: kode === 0 && !macet, detik: Math.round((Date.now() - t0) / 1000), teks };
      hasil.push(h);
      ok(h);
    });
  });
}
const node = (berkas) => [process.execPath, `tests/${berkas}`];
const portBebas = () => new Promise((ok, gagal) => { const s = createServer().once('error', gagal).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

/** Emulator memakai salinan firebase.json dengan port kosong, jadi tidak berebut dengan emulator lain yang sedang berjalan. */
async function ujiServer(browser) {
  const isi = JSON.parse(readFileSync(join(AKAR, 'firebase.json'), 'utf8'));
  isi.emulators.firestore.port = await portBebas();
  isi.emulators.auth.port = await portBebas();
  konfig = join(AKAR, `firebase.uji-${process.pid}.json`); // harus di folder repo karena letak firestore.rules dihitung dari sini
  writeFileSync(konfig, JSON.stringify(isi));
  const java = '/opt/homebrew/opt/openjdk@21/bin';
  // XDG_CONFIG_HOME kosong: firebase-tools tidak mengirim statistik pemakaian; kirimannya yang lambat (batas 5 detik) membuat uji yang sudah lulus dianggap gagal
  const env = { XDG_CONFIG_HOME: FOLDER, ...(existsSync(java) ? { PATH: `${java}:${process.env.PATH}` } : {}) };
  const skrip = JSON.parse(readFileSync(join(AKAR, 'tests/package.json'), 'utf8')).scripts;
  // bergantian karena keduanya memakai nama proyek emulator yang sama; sinkron menunggu e2e karena pernah kehabisan waktu saat berebut prosesor
  for (const nama of ['aturan', 'sinkron']) {
    if (nama === 'sinkron') await Promise.all(browser);
    await jalan(nama, ['sh', '-c', skrip[nama].replace(/^cd \.\. && /, '').replace('emulators:exec', `emulators:exec --config "${konfig}"`)], env);
  }
}

const tugas = [jalan('modul', node('cek-modul.mjs')), jalan('panduan', node('cek-panduan.mjs')), jalan('riwayat', node('cek-riwayat.mjs')), jalan('kunci', node('kunci.mjs')), jalan('bagi', node('bagi.mjs')), jalan('acak', node('acak.mjs'))];
const layar = cepat ? [] : BAGIAN.map((b) => jalan(`e2e-${b}`, node('e2e.mjs'), { BAGIAN: b, HANYA: hanya, MESIN: '' }));
tugas.push(...layar);
// Safari menunggu Chrome selesai: delapan browser sekaligus membuat uji yang bergantung waktu gagal sendiri
if (safari) tugas.push(...BAGIAN.map((b) => Promise.all(layar).then(() => jalan(`safari-${b}`, node('e2e.mjs'), { BAGIAN: b, HANYA: hanya, MESIN: 'webkit' }))));
if (denganServer) tugas.push(ujiServer([...tugas]));
await Promise.all(tugas);

const jumlah = hasil.reduce((a, h) => a + (h.teks.match(/^ {2}✓ /gm) || []).length, 0);
if (hanya && !hasil.some((h) => h.nama.startsWith('e2e') && /^ {2}[✓✗] /m.test(h.teks))) {
  console.log(`✗ Tidak ada uji e2e yang namanya memuat "${hanya}"`);
  process.exitCode = 1;
}
for (const h of hasil) {
  if (hanya && /Semua 0 uji/.test(h.teks)) continue; // bagian e2e yang tidak memuat uji itu
  console.log(`${h.lolos ? '✓' : '✗'} ${h.nama} (${h.detik} detik)`);
  if (h.lolos) continue;
  process.exitCode = 1;
  const baris = h.teks.split('\n').filter((b) => b.trim() && !/^\s*✓/.test(b)).map((b) => b.slice(0, 400));
  // yang gagal didahulukan; tanpa tanda ✗ (mis. skripnya sendiri rusak) tampilkan bagian akhirnya
  const mulai = baris.findIndex((b) => /^\s*✗/.test(b));
  console.log((mulai < 0 ? baris.slice(-15) : baris.slice(mulai, mulai + 40)).map((b) => `    ${b}`).join('\n'));
}
console.log(process.exitCode ? `\nGAGAL. Keluaran lengkap: ${FOLDER}` : `\nSemua lolos${jumlah ? ` (${jumlah} uji di browser dan server)` : ''}`);
if (!process.exitCode) rmSync(FOLDER, { recursive: true, force: true });
