// Uji alur utama SMARTS di browser sungguhan (Chrome headless lewat playwright-core).
// Jalankan dari folder repo:  npm --prefix tests install && node tests/e2e.mjs
// Butuh Google Chrome terpasang (sudah ada di runner GitHub Actions ubuntu-latest).
//
// Yang diuji:
//  1. Uji perhitungan di tests/index.html: semua lulus.
//  2. Halaman login: daftar akun Pegawai dengan email non-kemenkeu ditolak di aplikasi sebelum menghubungi server.
//  3. Mode tanpa akun (FIREBASE_CONFIG = null): setujui ketentuan → isi profil → hitung → simpan sounding awal & akhir
//     → cetak Laporan Hitung (PDF) → buat Laporan BA → cetak BA (PDF).
//  4. Menu lain yang dimuat terpisah (js/fitur-*.js): Panduan, Setelan, Riwayat, Masukan, Data Master; ganti bahasa ke English.
//  5. Halaman Cek Kode dari tautan QR offline: data tampil beserta rincian pembulatan dan catatan bukan pengesahan.
//  6. Offline: setelah service worker terpasang, aplikasi tetap terbuka tanpa jaringan.
import { chromium, webkit } from 'playwright-core';
import http from 'node:http';
import { brotliCompressSync, constants as zlib } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BAGIAN } from './bagian-e2e.mjs';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
let versiPalsu = ''; // diisi = sw.js disajikan sebagai versi ini, seolah ada rilis baru
const server = http.createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p.includes('..')) { r.writeHead(400); r.end(); return; }
  try {
    let b = await readFile(join(AKAR, p));
    if (versiPalsu && p === '/sw.js') b = Buffer.from(b.toString().replace(/VERSION = 'v[^']+'/, `VERSION = 'v${versiPalsu}'`));
    if (p === '/js/firebase-config.js' && /tanpaAkun=1/.test(q.headers.cookie || '')) b = Buffer.from('export const FIREBASE_CONFIG = null;');
    const jenis = { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' };
    const [, a, z] = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '') || []; // video hanya bisa dilompati bila server melayani potongan
    if (a) {
      const akhir = Math.min(z ? +z : b.length - 1, b.length - 1);
      r.writeHead(206, { ...jenis, 'content-range': `bytes ${a}-${akhir}/${b.length}`, 'accept-ranges': 'bytes' });
      r.end(b.subarray(+a, akhir + 1));
      return;
    }
    if (extname(p) === '.mp4' && /\bbr\b/.test(q.headers['accept-encoding'] || '')) { // seperti smarts.run: videonya dikirim terkompresi, content-length bukan ukuran aslinya
      b = brotliCompressSync(b, { params: { [zlib.BROTLI_PARAM_QUALITY]: 1 } });
      Object.assign(jenis, { 'content-encoding': 'br', 'content-length': b.length });
    }
    r.writeHead(200, { ...jenis, 'accept-ranges': 'bytes' });
    r.end(b);
  } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const DASAR = `http://localhost:${server.address().port}`;
if (process.env.SIMPAN_LAYAR) await mkdir(process.env.SIMPAN_LAYAR, { recursive: true });
if (process.env.BAGIAN && !BAGIAN.includes(process.env.BAGIAN)) { console.error(`BAGIAN tidak dikenal: ${process.env.BAGIAN}. Pilih: ${BAGIAN.join(', ')}`); process.exit(2); }

let gagal = 0;
const hasil = [];
// BAGIAN=masuk|mandiri|alur|lanjutan (daftarnya di bagian-e2e.mjs): tidak saling bergantung, jadi dijalankan bersamaan. Tanpa BAGIAN semuanya berurutan.
// Uji di "alur" dan "lanjutan" berbagi satu halaman. langkah: true = persiapan bagian itu (profil, sounding contoh), diulang sendiri bila hanya satu uji yang diminta.
// di: 'mandiri' = uji di tengah alur yang membuka halamannya sendiri, dijalankan di bagian itu supaya lamanya seimbang.
// hanyaChrome: sebab uji itu tidak bisa dijalankan dengan MESIN=webkit; bukanLinux: sebab tidak bisa di mesin Safari versi Linux (GitHub), di Mac tetap jalan. Keduanya ditulis di keluaran.
const LAMA_UJI = 4 * 60e3; // yang terlama ±1 menit di GitHub; tanpa batas ini uji yang macet berhenti tanpa nama
let bagian = '';
let persiapan = [];
const aktif = () => !process.env.BAGIAN || process.env.BAGIAN === bagian;
const mulaiBagian = (nama) => { if (!BAGIAN.includes(nama)) throw new Error(`bagian ${nama} belum ada di bagian-e2e.mjs`); bagian = nama; persiapan = []; };
async function uji(nama, fn, { langkah = false, di = '', hanyaChrome = '', bukanLinux = '' } = {}) {
  if (process.env.BAGIAN && process.env.BAGIAN !== (di || bagian)) return;
  if (process.env.HANYA && !nama.includes(process.env.HANYA)) { if (langkah) persiapan.push(fn); return; } // sebagian uji saja, mis. HANYA="Login"
  const lewati = SAFARI && (hanyaChrome || (process.platform === 'linux' && bukanLinux));
  if (lewati) { console.log(`  – ${nama} (tidak dijalankan di Safari${hanyaChrome ? '' : ' versi Linux'}: ${lewati})`); return; }
  const t0 = Date.now();
  let jam;
  const macet = new Promise((_, tolak) => { jam = setTimeout(() => tolak(new Error(`belum selesai dalam ${LAMA_UJI / 60e3} menit`)), LAMA_UJI); });
  const kerjakan = async () => { if (!di) for (const siap of persiapan.splice(0)) await siap(); await fn(); };
  try { await Promise.race([kerjakan(), macet]); hasil.push(`  ✓ ${nama} (${Date.now() - t0} ms)`); } catch (e) {
    gagal++;
    if (process.env.SIMPAN_LAYAR) for (const p of browser.contexts().flatMap((c) => c.pages())) {
      const catatan = p.galat?.slice();
      await p.screenshot({ path: `${process.env.SIMPAN_LAYAR}/${gagal}-${p.url().split('/').pop() || 'app'}.png` }).catch(() => {});
      if (SAFARI && catatan) { await new Promise((ok) => setTimeout(ok, 200)); p.galat = catatan; } // penolakan CSP dari alat potret (lihat foto) tidak dibawa ke uji berikutnya
    }
    hasil.push(`  ✗ ${nama}\n      ${String(e?.message || e).split('\n').slice(0, 6).join('\n      ')}`);
  }
  clearTimeout(jam);
  console.log(hasil.at(-1));
}
const pastikan = (kondisi, pesan) => { if (!kondisi) throw new Error(pesan); };
/** Ketuk tepat di lambang panah kartu lipat, seperti jari: lewat koordinat, bukan lewat tombolnya. */
async function ketukPanah(pg, tombol) {
  const panah = pg.locator(`.kepala-lipat:has(${tombol}) .lk-panah`);
  await panah.scrollIntoViewIfNeeded();
  await panah.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const k = await panah.boundingBox();
  await pg.mouse.click(k.x + k.width / 2, k.y + k.height / 2);
}

// MESIN=webkit: mesin Safari (iPhone, iPad, Mac), dari `npx playwright-core install webkit`. Bawaannya Google Chrome.
const SAFARI = process.env.MESIN === 'webkit';
const browser = await (SAFARI ? webkit.launch({ headless: true }) : chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true }));
let selesai = false;
browser.on('disconnected', () => { if (!selesai) console.log('!! browser berhenti sendiri di tengah uji'); });
/** Berkas SDK Firebase yang asli, diunduh sekali lalu dipakai ulang di setiap halaman, supaya hasil uji tidak ditentukan kecepatan internet. */
const SDK = 'https://www.gstatic.com/firebasejs/**';
const berkasSdk = new Map();
function ambilSdk(url) {
  if (!berkasSdk.has(url)) berkasSdk.set(url, (async () => {
    for (let i = 1; ; i++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(60e3) });
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return { status: 200, headers: { 'content-type': r.headers.get('content-type'), 'access-control-allow-origin': '*' }, body: Buffer.from(await r.arrayBuffer()) };
      } catch (e) { if (i === 3) { berkasSdk.delete(url); console.log(`!! SDK Firebase tidak terunduh, periksa internet: ${url} (${e.message})`); throw e; } }
    }
  })());
  return berkasSdk.get(url);
}
const layaniSdk = async (rt) => { try { await rt.fulfill(await ambilSdk(rt.request().url())); } catch { await rt.abort().catch(() => {}); } };
/** Halaman HP baru; galat JavaScript di halaman langsung menggagalkan uji. */
async function halaman({ tanpaAkun = false, luring = !SAFARI } = {}) {
  // Di Safari permintaan lewat service worker tidak bisa diganti atau ditahan oleh uji, jadi dimatikan kecuali diminta
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', acceptDownloads: true, serviceWorkers: luring ? 'allow' : 'block' });
  const pg = await ctx.newPage();
  pg.galat = [];
  pg.on('pageerror', (e) => pg.galat.push(e.message));
  pg.on('crash', () => console.log('!! halaman macet (crash) di tengah uji'));
  pg.on('console', (m) => { if (/Content Security Policy/.test(m.text())) pg.galat.push(`ditolak CSP: ${m.text().slice(0, 200)}`); });
  // lewat konteks (bukan halaman) agar permintaan dari service worker ikut diganti
  await ctx.route(SDK, layaniSdk);
  if (tanpaAkun) await ctx.route('**/js/firebase-config.js', (rt) => rt.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE_CONFIG = null;' }));
  if (tanpaAkun && SAFARI) await ctx.addCookies([{ name: 'tanpaAkun', value: '1', url: DASAR }]); // untuk permintaan service worker, dijawab server uji
  pg.setDefaultTimeout(15000);
  return { ctx, pg };
}
/** Nama berkas unduhan. Mesin Safari versi Linux (GitHub) mengganti spasi dengan garis bawah; di Mac dan Chrome namanya apa adanya. */
const namaUnduhan = (d) => (SAFARI && process.platform === 'linux' ? d.suggestedFilename().replaceAll('_', ' ') : d.suggestedFilename());
/** Tangkapan layar untuk dilihat sendiri (SIMPAN_LAYAR=folder). Tidak di Safari: di sana alat potretnya menyisipkan <style> yang ditolak CSP, lalu terbaca sebagai galat halaman. */
const foto = async (p, nama, penuh = false) => { if (process.env.SIMPAN_LAYAR && !SAFARI) { await p.waitForTimeout(600); await p.screenshot({ path: `${process.env.SIMPAN_LAYAR}/${nama}.png`, fullPage: penuh }); } };
/** Data contoh ada di lembar Bantuan kalkulator; tombol: '#btnHelp' (Sounding) atau '#dsBantu' (Draft Survey). */
const isiDataContoh = async (pg, tombol) => { await pg.locator(tombol).click(); await lembar(pg).locator('[data-b=contoh]').click(); };
/** Tombol Lipat / Buka di atas Kalkulator (HP). Diketuk hanya bila tulisannya cocok dengan `hanya`; mengembalikan tulisannya ('Lipat …' atau 'Buka …'). */
const lipatSemua = async (pg, hanya = /./) => {
  const b = pg.locator('#btnLipat');
  const t = await b.innerText();
  if (hanya.test(t)) await b.click();
  return t;
};
const lembar = (pg) => pg.locator('#sheet-root .sheet-backdrop:not(.tertutup)').last();
async function unduhPdf(pg) {
  const [dl] = await Promise.all([pg.waitForEvent('download'), lembar(pg).locator('a[download]').click()]);
  const b = await readFile(await dl.path());
  pastikan(b.subarray(0, 5).toString() === '%PDF-', 'berkas unduhan bukan PDF');
  pastikan(b.length > 3000, `PDF terlalu kecil (${b.length} byte)`);
  await lembar(pg).locator('[data-close]').first().click();
  return b;
}
/** Semua tulisan di PDF, urut seperti ditulis. PDF buatan SMARTS tidak dimampatkan dan hurufnya windows-1252. */
const teksPdf = (b) => [...new TextDecoder('windows-1252').decode(b).matchAll(/\(((?:\\.|[^\\()])*)\) Tj/g)].map((m) => m[1].replace(/\\([0-7]{3}|.)/g, (_, x) => (x.length === 3 ? String.fromCharCode(parseInt(x, 8)) : x)));

// ------------------------------------------------------------------ 1. uji perhitungan
mulaiBagian('masuk');
if (aktif()) { // diunduh sebelum uji pertama, supaya tidak memakan waktu tunggu uji login
  const [, v] = /VERSI_SDK = '([\d.]+)'/.exec(await readFile(join(AKAR, 'js/appcheck.js'), 'utf8'));
  await Promise.all(['app', 'auth', 'firestore', 'app-check'].map((n) => ambilSdk(`https://www.gstatic.com/firebasejs/${v}/firebase-${n}.js`).catch(() => {})));
}
await uji('Uji perhitungan (tests/index.html) semua lulus', async () => {
  const { ctx, pg } = await halaman();
  await pg.goto(`${DASAR}/tests/index.html`);
  await pg.waitForFunction(() => /\d+ lulus, \d+ gagal/.test(document.body.innerText), null, { timeout: 30000 });
  await pg.waitForTimeout(1500);
  const [, lulus, salah] = /(\d+) lulus, (\d+) gagal/.exec(await pg.locator('body').innerText());
  pastikan(+salah === 0, `${salah} uji perhitungan gagal: ${(await pg.locator('li.bad').allInnerTexts()).join(' | ')}`);
  pastikan(+lulus >= 150, `hanya ${lulus} uji yang berjalan`);
  await ctx.close();
});

// ------------------------------------------------------------------ 2. login
await uji('Login: akun Pegawai wajib email @kemenkeu.go.id', async () => {
  const { ctx, pg } = await halaman();
  await pg.goto(DASAR + '/');
  await pg.locator('main').getByRole('button', { name: 'Daftar', exact: true }).first().click();
  await pg.getByText('Pegawai', { exact: true }).first().click();
  await pg.locator('main input[type=email]').fill('uji.coba@gmail.com');
  await pg.locator('main input[type=password]').nth(0).fill('Sandi#Uji2026');
  pastikan(await pg.locator('main input[type=password]').count() === 1, 'password masih diminta dua kali');
  await pg.locator('main form button[type=submit]').click();
  await pg.getByText('Akun Pegawai harus memakai email @kemenkeu.go.id').waitFor();
  await pg.locator('main input[type=email]').fill('uji.coba@kemenkeu.go.id');
  await pg.locator('main form button[type=submit]').click();
  await pg.getByText('Centang dulu kotak persetujuan').waitFor();
  await pg.locator('#cbSetuju').check();
  await pg.evaluate(() => { window.__app.S.setujuDaftar = { email: '', v: '9', t: 1 }; }); // jendela Google yang tidak pernah kembali
  await pg.locator('#segAuth [data-m=masuk]').click();
  pastikan(await pg.evaluate(() => window.__app.S.setujuDaftar) === null, 'centang Daftar terbawa ke akun lain lewat Masuk');
  await pg.locator('#segAuth [data-m=daftar]').click();
  pastikan(await pg.locator('#cbSetuju').isChecked(), 'centang hilang setelah berpindah Masuk dan Daftar');
  await pg.locator('main input[type=email]').fill('uji.coba@gmail.com');
  await pg.locator('main form button[type=submit]').click();
  await pg.getByText('Akun Pegawai harus memakai email @kemenkeu.go.id').waitFor();
  pastikan(!pg.galat.length, 'galat halaman: ' + pg.galat.join('; '));
  await ctx.close();
});

await uji('Login: Coba tanpa daftar membuka kapal, kalkulator, simulasi, dan permainan, lalu isiannya tidak terbawa ke halaman Masuk atau akun', async () => {
  const { ctx, pg } = await halaman();
  let lepas;
  const tahan = new Promise((ok) => { lepas = ok; });
  await ctx.route(SDK, async (rt) => { await tahan; await layaniSdk(rt); });
  await pg.goto(DASAR + '/');
  await pg.locator('#btnCoba').waitFor();
  pastikan(await pg.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'halaman Masuk tidak lagi muat satu layar');
  await foto(pg, 'coba-masuk');
  await pg.locator('#btnCoba').click();
  const km = pg.locator('.coba [data-kapal-muat]');
  await km.waitFor();
  await foto(pg, 'coba-awal');
  for (let i = 0; i < 5; i++) await km.locator('[data-muat="1"]').click();
  pastikan(/20\.000 MT/.test(await km.innerText()) && /8,00 m/.test(await km.innerText()), `angka kapal penuh salah: ${await km.innerText()}`);
  pastikan(await km.locator('[data-muat="1"]').isDisabled(), 'kapal penuh masih bisa ditambah');
  await foto(pg, 'coba-penuh');
  // SDK selesai dimuat dan tidak ada akun: mode coba tidak boleh tertutup
  lepas();
  await pg.waitForTimeout(4000);
  pastikan(await km.isVisible() && !(await pg.locator('#fAuth').count()), 'mode coba tertutup setelah SDK selesai dimuat');
  await pg.locator('[data-coba=hitung]').click();
  await pg.locator('.mode-bar.contoh').waitFor();
  pastikan(/\d/.test(await pg.locator('.resultbar .r-value').innerText()), 'data contoh belum menghasilkan angka');
  pastikan(!(await pg.locator('#btnSimpan').isVisible()), 'tombol Simpan tampil di mode coba');
  pastikan(!(await pg.locator('#tabbar [data-tab=data]').isVisible()), 'menu Laporan tampil di mode coba');
  pastikan(await pg.locator('.kalk-hasil .ajak-pegawai [data-coba=daftar]').count() === 1, 'kartu ajakan daftar tidak tampil di mode coba');
  await foto(pg, 'coba-sounding');
  const terlihat = (p) => pg.waitForFunction((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && r.top >= 60 && r.top < innerHeight * 0.6; }, p);
  await pg.locator('#tabbar [data-tab=draft]').click();
  await isiDataContoh(pg, '#dsBantu');
  await pg.locator('#dsContohSelesai').waitFor();
  pastikan(await pg.locator('.kalk-hasil .ajak-pegawai [data-coba=daftar]').count() === 1, 'kartu ajakan daftar tidak tampil di Draft Survey mode coba');
  pastikan(await pg.locator('.ajak-video a[href="kirim.html"]').getAttribute('target') === '_blank', 'kartu video di mode coba memuat ulang halaman, isian percobaan hilang');
  await foto(pg, 'coba-draft');
  await pg.evaluate(() => window.scrollTo(0, 0));
  // tanpa akun Pegawai: tidak menjanjikan laporan, tetapi contoh dan alurnya bisa dilihat
  await pg.locator('#dsContohSelesai').click();
  pastikan((await pg.locator('.lk-mulai').textContent()).includes('perlu akun Pegawai'), 'petunjuk Draft Survey menjanjikan laporan untuk akun Umum');
  await pg.locator('#btnContohJadi').click();
  await pg.waitForFunction(() => { const r = document.querySelector('#coDraft')?.getBoundingClientRect(); return r && r.height && r.top < innerHeight; });
  await foto(pg, 'coba-contoh');
  pastikan(await pg.locator('#coSurvei [data-contoh=survei]').count() === 9, 'contoh hasil satu survei tidak lengkap');
  await pg.locator('#coDraft [data-contoh=draft]').first().click();
  await pg.locator('#sheet-root .sheet-backdrop').nth(1).waitFor();
  while (await pg.locator('#sheet-root .sheet-backdrop').count()) { await pg.locator('#sheet-root .sheet-backdrop').last().locator('[data-close]').first().click(); }
  await pg.locator('#dsBantu').click();
  await pg.locator('#sheet-root [data-b=alur]').click();
  await terlihat('#pd-alur-draft');
  await foto(pg, 'coba-alur');
  await pg.locator('#tabbar [data-tab=draft]').click();
  await pg.locator('#dsBantu').waitFor();
  await pg.evaluate(() => window.scrollTo(0, 0));
  await pg.locator('[data-coba=pilihan]').click();
  await pg.locator('[data-coba=simulasi]').click();
  await terlihat('#pd-dssarat [data-sim-air]');
  await foto(pg, 'coba-simulasi');
  await pg.evaluate(() => window.scrollTo(0, 0));
  await pg.locator('[data-coba=pilihan]').click();
  await pg.locator('[data-coba=main]').click();
  await terlihat('.mn-judul');
  await foto(pg, 'coba-main');
  await pg.evaluate(() => window.__app.go('setelan'));
  await pg.locator('main [data-coba=masuk]').waitFor();
  pastikan(!(await pg.locator('#syncStatus, #btnKeluar, #btnHapusAkun').count()), 'setelan akun tampil di mode coba');
  await foto(pg, 'coba-setelan');
  // isian sendiri (bukan contoh) tersimpan sementara, lalu dibuang saat pindah ke Daftar
  await pg.locator('#tabbar [data-tab=hitung]').click();
  await pg.locator('#btnContohSelesai').click();
  await pg.locator('[data-k="t.0"], #f-t\\.0, [name="t.0"]').first().fill('7.777');
  await pg.waitForTimeout(500);
  pastikan(await pg.evaluate(() => Object.values(localStorage).some((v) => v.includes('7.777'))), 'uji tidak menguji apa pun: isian tidak tercatat');
  await pg.evaluate(() => window.scrollTo(0, 0));
  await pg.locator('#bilahCoba [data-coba=daftar]').click();
  await pg.locator('.jenis-akun').waitFor();
  pastikan(!(await pg.locator('#bilahCoba').count()), 'bilah mode coba masih tampil');
  pastikan(await pg.evaluate(() => !window.__app.S.coba && !Object.values(localStorage).some((v) => v.includes('7.777')) && !window.__app.S.calc.t.join('')), 'isian mode coba masih tersimpan');
  await pg.locator('#btnCoba').waitFor();
  // tombol kembali di layar pembuka menuju halaman Masuk; Kembali HP: menu, layar pembuka, lalu halaman Masuk
  await pg.locator('#btnCoba').click();
  await km.waitFor();
  await pg.locator('.brand > #btnBack').click();
  await pg.locator('#fAuth').waitFor();
  await pg.waitForFunction(() => !history.state?.smarts);
  await pg.locator('#btnCoba').click();
  await km.waitFor();
  await pg.locator('[data-coba=simulasi]').click();
  await terlihat('#pd-dssarat [data-sim-air]');
  await pg.waitForFunction(() => history.state?.smarts === 3);
  await pg.evaluate(() => history.back());
  await pg.locator('#tabbar [data-tab=hitung].active').waitFor();
  await pg.evaluate(() => history.back());
  await km.waitFor();
  pastikan(!(await pg.locator('#bilahCoba').count()), 'bilah mode coba tampil di layar pembuka');
  await pg.evaluate(() => history.back());
  await pg.locator('#fAuth').waitFor();
  pastikan(await pg.evaluate(() => !window.__app.S.coba && !history.state?.smarts), 'Kembali HP tidak keluar dari mode coba');
  await pg.locator('#btnCoba').waitFor();
  // akun masuk di tab lain (tandanya dilepas): tab ini berhenti mencoba
  await pg.locator('#btnCoba').click();
  await km.waitFor();
  const lain = await ctx.newPage();
  await lain.goto(DASAR + '/manifest.webmanifest');
  await lain.evaluate(() => localStorage.removeItem('modeCoba'));
  await lain.close();
  await pg.locator('#fAuth').waitFor();
  // kantor buatan sendiri dari masa sebelum ada akun: tidak ditawarkan, supaya tidak ikut dibuang
  await pg.evaluate(() => { const { db, S } = window.__app; return db.putLokal('kantor', { ...S.kantor[0], id: 'k-uji' }); });
  await pg.reload();
  await pg.locator('#fAuth').waitFor();
  pastikan(!(await pg.locator('#btnCoba').count()), 'mode coba ditawarkan padahal ada kantor buatan sendiri');
  // perangkat yang masih menyimpan data akun (sesi berakhir): tidak ditawarkan, dan datanya tidak ikut dibuang
  await pg.evaluate(async () => { await window.__app.db.kvSet('akunUid', 'uid-uji'); await window.__app.db.putLokal('perusahaan', { id: 'p-uji', nama: 'PT Uji' }); });
  await pg.reload();
  await pg.locator('#fAuth').waitFor();
  pastikan(!(await pg.locator('#btnCoba').count()), 'mode coba ditawarkan padahal ada data akun');
  pastikan((await pg.evaluate(() => window.__app.db.all('perusahaan'))).length === 1, 'data akun terhapus');
  pastikan(!pg.galat.length, 'galat halaman: ' + pg.galat.join('; '));
  await ctx.close();
});

await uji('Login: formulir tampil sebelum SDK Firebase selesai, isian tidak hilang, dan mengirim menunggu SDK', async () => {
  const { ctx, pg } = await halaman();
  let lepas;
  const tahan = new Promise((ok) => { lepas = ok; });
  await ctx.route(SDK, async (rt) => { await tahan; await layaniSdk(rt); });
  await ctx.route('https://identitytoolkit.googleapis.com/**', (rt) => rt.fulfill({ status: 400, contentType: 'application/json', body: '{"error":{"code":400,"message":"INVALID_LOGIN_CREDENTIALS"}}' }));
  await pg.goto(DASAR + '/');
  await pg.locator('#aEmail').fill('uji.coba@gmail.com');
  await pg.locator('#aPw').fill('Sandi#Uji2026');
  pastikan(!(await pg.locator('#cbSetuju').count()), 'halaman Masuk masih meminta centang persetujuan');
  await pg.locator('#btnAuth').click();
  lepas();
  await pg.getByText('Email atau password salah').waitFor();
  pastikan(await pg.locator('#aEmail').inputValue() === 'uji.coba@gmail.com', 'isian email hilang');
  pastikan(!pg.galat.length, 'galat halaman: ' + pg.galat.join('; '));
  await ctx.close();
});

await uji('Pasang Aplikasi: menunggu izin browser, membuka dialog lagi setelah batal, petunjuk hanya sebagai cadangan', async () => {
  const { ctx, pg } = await halaman();
  await pg.addInitScript(() => {
    window.jumlahDialog = 0;
    window.terpasang = [];
    navigator.getInstalledRelatedApps = async () => window.terpasang;
    // hanya izin tiruan yang dipakai, bukan yang mungkin dikirim Chrome sendiri
    window.addEventListener('beforeinstallprompt', (e) => { if (e.isTrusted) e.stopImmediatePropagation(); });
    window.kirimIzin = (outcome) => {
      const e = new Event('beforeinstallprompt', { cancelable: true });
      // seperti Chrome: izin baru dikirim begitu dialog dibatalkan
      e.prompt = async () => { window.jumlahDialog++; if (outcome === 'dismissed') window.kirimIzin('accepted'); };
      e.userChoice = Promise.resolve({ outcome });
      window.dispatchEvent(e);
    };
  });
  await pg.goto(DASAR + '/');
  // Chrome versi komputer: tombol hanya tampil bila ada izin
  await pg.evaluate(() => window.kirimIzin('dismissed'));
  await pg.locator('#segAuth [data-m=daftar]').click();
  const tombol = pg.locator('.login-cek [data-inst=buka]');
  await tombol.click();
  await pg.waitForFunction(() => window.jumlahDialog === 1);
  await tombol.click();
  await pg.waitForFunction(() => window.jumlahDialog === 2);
  pastikan(await pg.locator('#sheet-root .sheet').count() === 0, 'petunjuk manual muncul padahal dialog bisa dibuka');
  await ctx.close();

  const hp = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'id-ID', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
  const p2 = await hp.newPage();
  await p2.addInitScript(() => {
    window.jumlahDialog = 0;
    window.terpasang = [];
    navigator.getInstalledRelatedApps = async () => window.terpasang;
    window.addEventListener('beforeinstallprompt', (e) => { if (e.isTrusted) e.stopImmediatePropagation(); });
    window.kirimIzin = () => {
      const e = new Event('beforeinstallprompt', { cancelable: true });
      e.prompt = async () => { window.jumlahDialog++; };
      e.userChoice = Promise.resolve({ outcome: 'dismissed' });
      window.dispatchEvent(e);
    };
  });
  await p2.goto(DASAR + '/');
  const t2 = p2.locator('.login-cek [data-inst=buka]');
  await t2.click(); // izin datang setelah tombol diketuk
  await p2.waitForTimeout(700);
  await p2.evaluate(() => window.kirimIzin());
  await p2.waitForFunction(() => window.jumlahDialog === 1);
  await t2.click(); // izin tidak datang: petunjuk, lalu tombolnya memasang bila izin menyusul
  await lembar(p2).getByText('Browser belum bisa memasang otomatis').waitFor();
  if (process.env.SIMPAN_LAYAR) { await p2.waitForTimeout(600); await p2.screenshot({ path: `${process.env.SIMPAN_LAYAR}/pasang.png` }); }
  await p2.evaluate(() => window.kirimIzin());
  await lembar(p2).getByText('Pasang Sekarang').click();
  await p2.waitForFunction(() => window.jumlahDialog === 2);
  await p2.evaluate(() => { window.terpasang = [{ platform: 'webapp' }]; });
  await t2.click();
  await lembar(p2).getByText('Sudah Terpasang').waitFor();
  if (process.env.SIMPAN_LAYAR) { await p2.waitForTimeout(600); await p2.screenshot({ path: `${process.env.SIMPAN_LAYAR}/terpasang.png` }); }
  await lembar(p2).locator('[data-close]').first().click();
  // Android: 'appinstalled' datang sebelum aplikasinya ada di perangkat, kadang dua kali
  await p2.evaluate(() => { window.terpasang = []; window.dispatchEvent(new Event('appinstalled')); window.dispatchEvent(new Event('appinstalled')); });
  const potret = async (h, nama) => { if (process.env.SIMPAN_LAYAR) { await h.waitForTimeout(900); await h.screenshot({ path: `${process.env.SIMPAN_LAYAR}/${nama}.png` }); } };
  await lembar(p2).getByText('SMARTS sedang dipasang').waitFor();
  pastikan(await p2.locator('#sheet-root .ps').count() === 1, 'lembar kemajuan terbuka lebih dari sekali');
  await p2.mouse.click(195, 20); // ketukan di luar lembar tidak menutupnya
  await potret(p2, 'kemajuan');
  await p2.waitForTimeout(2500);
  pastikan(await lembar(p2).getByText('SMARTS sudah terpasang').count() === 0, 'dikatakan terpasang padahal belum');
  await p2.evaluate(() => { window.terpasang = [{ platform: 'webapp' }]; });
  await lembar(p2).getByText('SMARTS sudah terpasang').waitFor();
  await potret(p2, 'selesai');
  await lembar(p2).getByText('Mengerti').click();
  pastikan(await p2.locator('#sheet-root .sheet').count() === 0, 'lembar selesai tidak bisa ditutup');
  await hp.close();

  // Brave di Android: dijelaskan sebelum memasang, dan tidak menunggu tanpa ujung bila browsernya tidak mengabari
  const br = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'id-ID', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
  const p3 = await br.newPage();
  await p3.addInitScript(() => {
    navigator.brave = {};
    window.jumlahDialog = 0;
    navigator.getInstalledRelatedApps = async () => [];
    window.addEventListener('beforeinstallprompt', (e) => { if (e.isTrusted) e.stopImmediatePropagation(); });
    window.kirimIzin = () => {
      const e = new Event('beforeinstallprompt', { cancelable: true });
      e.prompt = async () => { window.jumlahDialog++; };
      e.userChoice = Promise.resolve({ outcome: 'accepted' });
      window.dispatchEvent(e);
    };
  });
  await p3.goto(DASAR + '/');
  await p3.evaluate(() => window.kirimIzin());
  await p3.locator('.login-cek [data-inst=buka]').click();
  await lembar(p3).getByText('Lebih baik lewat Chrome').waitFor();
  pastikan((await lembar(p3).getByText('Buka di Chrome', { exact: true }).last().getAttribute('href')).startsWith('intent://'), 'tombol Buka di Chrome tidak menuju Chrome');
  await potret(p3, 'brave');
  await lembar(p3).getByText('Pasang di Sini').click();
  await p3.waitForFunction(() => window.jumlahDialog === 1);
  await lembar(p3).getByText('SMARTS sedang dipasang').waitFor();
  await lembar(p3).getByText('Periksa layar utama Anda').waitFor({ timeout: 25000 });
  pastikan(await p3.locator('#sheet-root .sheet').count() === 1, 'lembar bertumpuk di Brave');
  await potret(p3, 'periksa');
  await br.close();

  // Edge di Android: dialognya sendiri tetap dipakai, tetapi tidak menunggu selama Chrome dan akhirnya menawarkan Chrome
  const ed = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'id-ID', userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 EdgA/140.0.0.0' });
  const p4 = await ed.newPage();
  await p4.addInitScript(() => { navigator.getInstalledRelatedApps = async () => []; });
  await p4.goto(DASAR + '/');
  await p4.locator('.login-cek [data-inst=buka]').waitFor();
  await p4.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await lembar(p4).getByText('SMARTS sedang dipasang').waitFor();
  await lembar(p4).getByText('Periksa layar utama Anda').waitFor({ timeout: 25000 });
  pastikan((await lembar(p4).getByText('Buka di Chrome', { exact: true }).getAttribute('href')).startsWith('intent://'), 'Edge tidak menawarkan Chrome');
  await potret(p4, 'edge');
  await ed.close();
}, { hanyaChrome: 'izin pemasangan otomatis hanya ada di Chrome dan sejenisnya' });

await uji('Pasang Aplikasi di iPhone: petunjuknya mengikuti browser yang dipakai', async () => {
  const potret = async (h, nama) => { if (process.env.SIMPAN_LAYAR) { await h.waitForTimeout(900); await h.screenshot({ path: `${process.env.SIMPAN_LAYAR}/${nama}.png` }); } };
  for (const [nama, tanda, teks] of [['safari', 'Version/18.0 Mobile/15E148 Safari/604.1', 'di bilah Safari'], ['chrome', 'CriOS/140.0.0.0 Mobile/15E148 Safari/604.1', 'di browser ini'], ['edge', 'Version/18.0 EdgiOS/140.0.0.0 Mobile/15E148 Safari/604.1', 'di browser ini']]) {
    const ip = await browser.newContext({ viewport: { width: 390, height: 780 }, locale: 'id-ID', userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${tanda}` });
    const p5 = await ip.newPage();
    await p5.addInitScript(() => { delete window.onbeforeinstallprompt; window.addEventListener('beforeinstallprompt', (e) => e.stopImmediatePropagation()); });
    await p5.goto(DASAR + '/');
    await p5.locator('.login-cek [data-inst=buka]').click();
    await lembar(p5).getByText(teks).waitFor();
    pastikan(await lembar(p5).getByText('Buka SMARTS di Safari').count() === (nama === 'safari' ? 0 : 1), `petunjuk iPhone di ${nama} keliru`);
    await potret(p5, `iphone-${nama}`);
    await ip.close();
  }
});

await uji('Bilah A–Z di HP: tiap huruf selebar jari, digulir ke samping, huruf yang diketuk dan yang terlihat tetap ditandai', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true }); // halaman sendiri, jadi bisa dijalankan terpisah dengan --hanya
  await pg.goto(DASAR);
  await pg.waitForFunction(() => document.querySelector('main')?.childElementCount);
  const pasang = () => pg.evaluate(async () => {
    const { htmlAbjad, pasangAbjad } = await import('/js/abjad.js');
    document.querySelector('#ujiPita')?.remove();
    const d = document.createElement('div'); d.id = 'ujiPita';
    // huruf terakhir hanya satu baris, jadi tidak bisa sampai ke atas layar
    d.innerHTML = htmlAbjad([...'ABCDEFGHIJKLMNOPQRSTUVW'].flatMap((h) => Array.from({ length: 12 }, (_, i) => `${h}${i}`)).concat('X0'), (x) => x, (x) => `<p>${x}</p>`);
    document.querySelector('main').append(d); pasangAbjad(d);
    d.scrollIntoView({ behavior: 'instant' });
  });
  await pasang();
  const kecil = await pg.locator('#ujiPita [data-h]').evaluateAll((d) => d.map((b) => b.getBoundingClientRect()).filter((r) => r.width < 40 || r.height < 40).length);
  pastikan(kecil === 0, `${kecil} huruf lebih kecil dari 40 px`);
  const tampak = (h) => pg.waitForFunction((x) => {
    const b = document.querySelector(`#ujiPita [data-h=${x}].active`); if (!b) return false;
    const r = b.getBoundingClientRect(); const w = b.parentElement.getBoundingClientRect(); return r.left >= w.left - 1 && r.right <= w.right + 1;
  }, h);
  await pg.locator('#ujiPita [data-h=P]').click();
  await tampak('P');
  await pg.locator('#ujiPita [data-h=X]').click();
  await pg.waitForTimeout(400); // pemantau gulir sempat berjalan
  await tampak('X');
  await pg.evaluate(() => document.querySelector('#ujiPita [data-kel=C]').scrollIntoView({ behavior: 'instant' }));
  await tampak('C');
  // laptop: semua huruf muat, jadi tetap bisa digeser
  await pg.setViewportSize({ width: 1366, height: 768 });
  await pasang();
  const r = await pg.locator('#ujiPita .abj-rel').boundingBox();
  await pg.mouse.move(r.x + 20, r.y + r.height / 2); await pg.mouse.down(); await pg.mouse.move(r.x + r.width - 12, r.y + r.height / 2, { steps: 6 });
  pastikan(await pg.locator('#ujiPita .abj-pita.geser').count() === 1, 'bilah di laptop tidak bisa digeser');
  await pg.mouse.up();
  await tampak('X');
  pastikan(!pg.galat.length, `galat: ${pg.galat.join('; ')}`);
  await ctx.close();
});

mulaiBagian('mandiri');
await uji('Pindah menu: layar lama tidak berubah selagi menu baru dimuat, urutan judul tidak melompat, pilihan terbaca di mode gelap', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true }); // halaman sendiri, jadi bisa dijalankan terpisah dengan --hanya
  let lepas;
  const tahan = new Promise((ok) => { lepas = ok; });
  await ctx.route('**/js/fitur-draft.js', async (rt) => { await tahan; await rt.continue(); });
  let lepasIst;
  const tahanIst = new Promise((ok) => { lepasIst = ok; });
  // ditahan sejak awal: service worker juga mengunduhnya
  await ctx.route('**/js/istilah.js', async (rt) => { await tahanIst; await rt.continue(); });
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  pastikan(await pg.locator('main.ringkas').count() === 1, 'pengguna baru tidak memakai tampilan ringkas');
  const letak = () => pg.evaluate(() => Math.round(document.querySelector('main .card.langkah').getBoundingClientRect().top));
  await pg.waitForTimeout(500); // animasi masuk selesai
  const semula = await letak();
  await pg.locator('#tabbar [data-tab=draft]').click();
  await pg.waitForTimeout(300);
  pastikan(await pg.locator('main.ringkas .card.langkah').count() > 0 && await letak() === semula, `layar Sounding bergeser sebelum Draft Survey tampil: ${semula} menjadi ${await letak()}`);
  lepas();
  await pg.locator('.ds-geser').first().waitFor();
  pastikan(await pg.locator('main.ringkas.with-result').count() === 1, 'tampilan Draft Survey tidak ringkas');
  // mode gelap: tulisan pilihan aktif paling sedikit 4,5 : 1
  await pg.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await pg.waitForTimeout(400);
  const kontras = await pg.locator('.ds-geser input:checked + span').first().evaluate((el) => {
    const l = (w) => { const [r, g, b] = w.match(/[\d.]+/g).map((x) => x / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const g = getComputedStyle(el); const [a, b] = [l(g.color), l(g.backgroundColor)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05);
  });
  pastikan(kontras >= 4.5, `kontras pilihan aktif hanya ${kontras.toFixed(2)}`);
  // Istilah pertama kali dibuka: Panduan tetap diam sampai isinya siap, lalu yang bergeser masuk sudah berisi daftarnya
  await pg.evaluate(() => window.__app.go('panduan'));
  await pg.waitForTimeout(500);
  await pg.evaluate(() => {
    window.__masuk = [];
    document.addEventListener('animationstart', (e) => { if (e.target.id === 'isiPanduan') window.__masuk.push(e.target.querySelectorAll('.ist-baris').length); });
  });
  await pg.locator('#segPanduan [data-t=istilah]').click();
  await pg.waitForTimeout(300);
  const diam = await pg.evaluate(() => ({ panduan: document.querySelectorAll('#pdVideoJudul').length, istilah: document.querySelectorAll('.ist-baris').length, masuk: window.__masuk }));
  pastikan(diam.panduan === 1 && !diam.masuk.length, `Panduan sudah berganti atau bergerak sebelum Istilah siap: ${JSON.stringify(diam)}`);
  lepasIst();
  await pg.locator('#daftarIst .ist-baris').first().waitFor();
  await pg.waitForTimeout(600);
  const masukIst = await pg.evaluate(() => window.__masuk);
  pastikan(masukIst.length === 1 && masukIst[0] > 100, `Istilah masuk tanpa isinya atau lebih dari sekali: ${masukIst}`);
  await pg.locator('#segPanduan [data-t=panduan]').click();
  for (const [tab, seg] of [['panduan'], ['panduan', 'Latihan']]) {
    await pg.evaluate((x) => window.__app.go(x), tab);
    if (seg) await pg.locator('#segPanduan').getByText(seg, { exact: true }).click();
    await pg.locator(seg ? '#menuPaket' : '#pdVideoJudul').waitFor();
    pastikan(await pg.locator('main.ringkas, main.with-result').count() === 0, 'gaya kalkulator terbawa ke Panduan');
    const loncat = await pg.evaluate(() => { document.querySelectorAll('main details').forEach((d) => { d.open = true; }); let lalu = 1; return [...document.querySelectorAll('main :is(h1, h2, h3, h4)')].filter((h) => h.offsetParent).filter((h) => { const n = +h.tagName[1]; const x = n > lalu + 1; lalu = n; return x; }).map((h) => `${h.tagName} ${h.textContent.slice(0, 30)}`); });
    pastikan(!loncat.length, `urutan judul melompat: ${loncat.join('; ')}`);
  }
  pastikan(!pg.galat.length, `galat: ${pg.galat.join('; ')}`);
  await ctx.close();
});

await uji('Draft survey: LCF dari AP, catat ombak, salin berat, sounding tangki kapal, dan konstanta lama', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true }); // halaman sendiri, jadi bisa dijalankan terpisah dengan --hanya
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  const simpanan = () => pg.evaluate(() => JSON.parse(localStorage.getItem('drafSurvei')));
  const nilai = (k) => pg.locator(`#ds-awal-${k}`).inputValue();
  const hasil = () => pg.locator('.resultbar').innerText();
  await pg.evaluate(async () => {
    const { db, loadAll, go } = window.__app; const { saveSettings } = await import('/js/app.js');
    localStorage.removeItem('drafSurvei');
    const kapal = { lbp: '190', lightship: '10500', rhoTabel: '1,025', jarakH: '0', jarakB: '0' };
    const kosong = { haluanKi: '5', haluanKa: '5', tengahKi: '5,5', tengahKa: '5,5', buritanKi: '6', buritanKa: '6', disp: '27000', tpc: '52', lcf: '-3', dmtc: '9', rho: '1,025', airTawar: '200', bahanBakar: '900', lain: '' };
    const penuh = { ...kosong, haluanKi: '12', haluanKa: '12', tengahKi: '12,1', tengahKa: '12,1', buritanKi: '12,2', buritanKa: '12,2', disp: '63500', tpc: '56,8', lcf: '3', ballast: '100' };
    const survei = (id, kondisi, waktu, awal) => ({ id, tunggal: true, kondisi, namaKapal: 'MV Uji Alat', arah: 'muat', tz: 'WIB', kapal, awal: { ...awal, waktu }, akhir: { waktu: '' }, dibuat: 1 });
    const [a, b, c, d] = [survei('ua1', 'awal', '2026-02-01T08:00', { ...kosong, ballast: '15000' }), survei('ua2', 'akhir', '2026-02-02T08:00', penuh), survei('ua3', 'awal', '2026-03-01T08:00', { ...kosong, ballast: '14700' }), survei('ua4', 'akhir', '2026-03-02T08:00', penuh)];
    for (const x of [a, b, c, d]) await db.put('draft', x);
    await db.put('draft', { ...a, id: 'ual', tunggal: undefined, akhir: b.awal, awalId: 'ua1', akhirId: 'ua2' });
    const hari = new Date(); const tgl = (n) => { const x = new Date(hari - n * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    const s = (id, noTangki, isiTangki, waktu, massaMT, namaKapal = 'MV Uji Alat') => ({ id, noTangki, isiTangki, waktu, tz: 'WIB', namaKapal, input: { objek: 'kapal', metode: 'tabel' }, hasil: { massaMT }, raw: {}, dibuat: 1 });
    for (const x of [s('ut1', 'WBT 1P', 'Air Ballast', `${tgl(0)}T00:01`, 100.5), s('ut2', 'WBT 1P', 'Air Ballast', `${tgl(0)}T00:02`, 90.25), s('ut3', 'WBT 1S', 'Air Ballast', `${tgl(0)}T00:02`, 95), s('ut4', 'WBT 2P', 'Air Ballast', `${tgl(3)}T08:00`, 50), s('ut5', 'FOT 1', 'Bahan Bakar', `${tgl(0)}T00:03`, 310.125), s('ut6', 'COT 1', 'Muatan', `${tgl(0)}T00:03`, 5000), s('ut7', 'WBT 9', 'Air Ballast', `${tgl(0)}T00:03`, 999, 'MV Lain')]) await db.put('sounding', x);
    await saveSettings({ kapal: [...window.__app.S.settings.kapal || [], { id: 'uak', nama: 'MV Uji Alat', ...kapal, lcfAsal: 'ap', tabel: '5 24000 51,5 640 98\n6 29200 52,2 655 97,5\n7 34450 52,9 670 97' }] });
    await loadAll(); go('draft');
  });
  // U3: LCF diketik dari AP, yang tersimpan dari tengah kapal
  const kosongkan = async () => { await pg.locator('#dsKosong').click(); await lembar(pg).locator('[data-ok]').click(); await lembar(pg).waitFor({ state: 'detached' }); };
  await pg.locator('#ds-kapal-lbp').waitFor();
  await kosongkan();
  await pg.locator('#ds-awal-lcf').fill('91,545');
  await pg.locator('.ds-asal label:has([value=ap])').click();
  pastikan((await pg.locator('#dsLcfHasil').innerText()).includes('Isi LBP') && !(await simpanan()).awal.lcf, 'LBP kosong tidak diberi petunjuk');
  await pg.locator('#ds-kapal-lbp').fill('190');
  pastikan((await simpanan()).awal.lcf === '3,455' && await nilai('lcf') === '91,545' && (await pg.locator('#dsLcfHasil').innerText()).includes('3,455 m'), 'LCF dari AP salah diubah');
  const segitiga = () => pg.locator('.ds-asal .lcf-tumpu').evaluateAll((s) => s.map((x) => +/translateX\((-?[\d.]+)px/.exec(x.style.transform)[1])); // 72 = tengah kapal, kiri = buritan
  pastikan((await segitiga()).every((x) => x < 72), 'LCF plus harus digambar ke arah buritan');
  await pg.locator('#ds-kapal-lbp').fill('192');
  pastikan((await simpanan()).awal.lcf === '4,455', 'LBP diganti tetapi LCF tidak dihitung ulang');
  await pg.locator('.ds-asal label:has([value=tengah])').click();
  pastikan((await simpanan()).awal.lcf === '91,545' && !(await simpanan()).lcfAsal && !await pg.locator('#dsLcfHasil').isVisible(), 'kembali ke tengah kapal tidak bersih');
  await kosongkan();
  await pg.locator('#dsKapal').selectOption('uak');
  pastikan(await pg.locator('.ds-asal [value=ap]').isChecked(), 'pilihan LCF kapal tidak diingat');
  for (const [k, v] of Object.entries({ haluanKi: '5', haluanKa: '5', tengahKi: '5,5', tengahKa: '5,5', buritanKi: '6', buritanKa: '6' })) await pg.locator(`#ds-awal-${k}`).fill(v);
  await pg.locator('#dsDariTabel').click();
  pastikan(await nilai('lcf') === '97,75' && (await simpanan()).awal.lcf === '-2,75', `tabel dari AP salah dibaca: ${await nilai('lcf')} ${(await simpanan()).awal.lcf}`);
  pastikan((await segitiga()).every((x) => x > 72), 'LCF minus harus digambar ke arah haluan');
  await pg.locator('#dsLcfHasil').scrollIntoViewIfNeeded(); await foto(pg, 'alat-lcf');
  // bentuk lambung: tongkang kotak ÷ 6, kapal biasa ÷ 8, dan hanya tongkang yang tersimpan
  const rata = async () => (await pg.locator('#dsQm').innerText()).trim();
  await pg.locator('#ds-awal-tengahKi').fill('5,9'); await pg.locator('#ds-awal-tengahKa').fill('5,9');
  pastikan(await rata() === '5,8000 m' && (await pg.locator('#dsQmNama').innerText()).includes('Quarter mean') && !('bobot' in (await simpanan()).kapal), `quarter mean kapal biasa: ${await rata()}`);
  await pg.locator('.ds-lambung label:has([value="4"])').click();
  pastikan(await rata() === '5,7667 m' && (await pg.locator('#dsQmNama').innerText()).includes('Draft rata-rata') && (await pg.locator('#dsLambungKet').innerText()).includes('÷ 6') && (await simpanan()).kapal.bobot === '4', `draft rata-rata tongkang kotak: ${await rata()}`);
  await pg.locator('.ds-lambung label:has([value=""])').click();
  pastikan(await rata() === '5,8000 m' && (await pg.locator('#dsLambungKet').innerText()).includes('÷ 8') && !('bobot' in (await simpanan()).kapal), 'kembali ke kapal biasa tidak bersih');
  await pg.locator('#ds-awal-tengahKi').fill('5,5'); await pg.locator('#ds-awal-tengahKa').fill('5,5');
  // U1: tidak ada angka yang bergeser; tengah kedua rata-rata; bacaan tersimpan; ketikan sendiri melepasnya
  await pg.locator('#ds-awal-tengahKi').fill('6,00');
  await pg.locator('[data-ombak=tengahKi]').click();
  const angka = (s, v) => lembar(pg).locator(`.om-angka[data-s=${s}] [data-cm="${v}"]`);
  await angka('atas', 610).scrollIntoViewIfNeeded(); await angka('bawah', 592).scrollIntoViewIfNeeded();
  const letak = async () => JSON.stringify([await angka('atas', 610).boundingBox(), await angka('bawah', 592).boundingBox()]);
  await pg.waitForTimeout(400);
  const mula = await letak();
  pastikan(await lembar(pg).locator('#omPakai').isDisabled(), 'tombol pakai aktif tanpa bacaan');
  await angka('atas', 610).click();
  pastikan(await lembar(pg).locator('#omPakai').isDisabled(), 'tombol pakai aktif dengan satu sisi saja');
  await angka('bawah', 592).click(); await angka('bawah', 592).click(); await angka('atas', 610).click(); await angka('atas', 610).click();
  pastikan(await letak() === mula, 'angka bergeser saat diketuk');
  await lembar(pg).locator('.om-keping[data-s=atas] .chip').last().click(); await lembar(pg).locator('.om-keping[data-s=atas] .chip').last().click(); await lembar(pg).locator('.om-keping[data-s=bawah] .chip').last().click();
  for (const [s, v] of [['atas', 614], ['bawah', 590], ['bawah', 594]]) await angka(s, v).click();
  pastikan((await lembar(pg).locator('[data-rata=draft]').innerText()) === '6,020 m', 'rata-rata ombak salah');
  await foto(pg, 'alat-ombak');
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  pastikan(await nilai('tengahKi') === '6,00' && (await simpanan()).ombak.tengahKi.bawah.length === 3, 'bacaan hilang saat lembar ditutup');
  await pg.locator('[data-ombak=tengahKi]').click();
  pastikan(await lembar(pg).locator('.om-keping .chip').count() === 5, 'bacaan tidak dipulihkan');
  // pintu DraftVision di lembar ini hanya untuk beta tester, membuka halamannya di atas aplikasi, dan catatannya tetap ada
  pastikan(!await pg.locator('.pintu-video').count(), 'akun biasa melihat pintu DraftVision');
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  await pg.evaluate(() => localStorage.setItem('dv-beta', JSON.stringify({ uid: 'x', no: 1, nama: 'Contoh', sejak: '2027-01', kode: 'x', disambut: true })));
  await pg.locator('[data-ombak=tengahKi]').click();
  await lembar(pg).locator('.pintu-video').click();
  await pg.locator('.lihat-lapis iframe[src="draftvision.html"]').waitFor();
  await pg.evaluate(() => { localStorage.removeItem('dv-beta'); document.querySelector('.lihat-lapis [data-close]').click(); });
  await pg.locator('.lihat-lapis').waitFor({ state: 'detached' });
  pastikan(await lembar(pg).locator('.om-keping .chip').count() === 5, 'catatan ombak hilang sesudah DraftVision ditutup');
  await lembar(pg).locator('#omPakai').click();
  pastikan(await nilai('tengahKi') === '6,02' && await pg.locator('[data-ombak=tengahKi].aktif').count() === 1, 'hasil ombak tidak masuk');
  await pg.locator('#ds-awal-tengahKi').fill('5,5');
  pastikan(!(await simpanan()).ombak && !await pg.locator('.ds-ombak.aktif').count(), 'catatan ombak tidak dilepas');
  await pg.locator('#ds-awal-tengahKa').fill('');
  await pg.locator('[data-ombak=tengahKa]').click();
  await foto(pg, 'alat-ombak-kosong');
  await lembar(pg).locator('#omPusat').fill('5,5'); await lembar(pg).locator('#omTanya button').click();
  await angka('atas', 555).click(); await angka('bawah', 545).click(); await lembar(pg).locator('#omPakai').click();
  pastikan(await nilai('tengahKa') === '5,5', 'pencatat tanpa angka awal tidak jalan');
  // U8: hanya kolom kosong yang diisi, tandanya hilang bila diubah
  await pg.locator('#ds-awal-rho').fill('1,025');
  await pg.locator('#ds-awal-airTawar').fill('150');
  await pg.locator('#dsSalin').click();
  pastikan(await nilai('airTawar') === '150' && await nilai('bahanBakar') === '900' && await nilai('ballast') === '100' && await pg.locator('.ds-tanda[data-tanda]:visible').count() === 2, 'salinan berat keliru');
  await pg.locator('#ds-awal-bahanBakar').scrollIntoViewIfNeeded(); await foto(pg, 'alat-salin');
  // U4: satu bacaan per tangki, tanggal lain dan muatan tidak ikut, kapal lain tidak tampil
  await pg.locator('#dsTangki').click();
  const t = await lembar(pg).innerText();
  pastikan(!t.includes('WBT 9') && t.includes('Tanggal lain') && t.includes('185,250 MT') && t.includes('310,125 MT') && await lembar(pg).locator('.tk-baris').count() === 5, `daftar tangki keliru: ${t}`);
  await foto(pg, 'alat-tangki');
  await lembar(pg).locator('#tkPakai').click();
  pastikan(await nilai('ballast') === '185,25' && await nilai('bahanBakar') === '310,125' && !await pg.locator('.ds-tanda[data-tanda]:visible').count(), 'jumlah tangki tidak masuk');
  await pg.locator('#ds-awal-ballast').fill('14800'); await pg.locator('#ds-awal-bahanBakar').fill(''); await pg.locator('#dsSalin').click();
  // U5 dan U14: ketuk angka untuk rumus dan asal isiannya; ketukan pertama setelah mengetik tidak hilang
  const rumus = async (k) => { await pg.locator(`#dsRinci [data-rumus=${k}] .ds-rumus`).click(); await lembar(pg).locator('.ds-dasar').waitFor(); const x = await lembar(pg).innerText(); return x; };
  const tutupLembar = async () => { await lembar(pg).locator('.sheet-foot [data-close]').click(); await lembar(pg).waitFor({ state: 'detached' }); };
  await pg.locator('#ds-awal-lain').fill('12');
  const isiRumus = await rumus('koreksi1');
  pastikan(isiRumus.includes('trim × LCF × TPC × 100 ÷ LBP') && isiRumus.includes('97,75 m') && isiRumus.includes('-2,75 m') && !isiRumus.includes('Air ballast'), `rumus koreksi trim 1 keliru: ${isiRumus}`);
  pastikan(await lembar(pg).locator('.rb').count() === 2 && await lembar(pg).locator('.ds-apit tbody tr').count() === 2, 'tahap atau baris tabel kapal tidak tampil');
  pastikan(/LCF dari AP[\s\S]*24\.000\s+51,5\s+98\s[\s\S]*29\.200\s+52,2\s+97,5\b/.test(await lembar(pg).locator('.ds-apit').innerText()), 'baris tabel tidak sama dengan buku kapal yang memakai AP');
  await foto(pg, 'alat-rumus'); await tutupLembar();
  pastikan((await rumus('pengurang')).includes('14.800 + 150 + 900 + 12 = 15.862 MT'), 'rumus pengurang keliru'); await tutupLembar();
  await pg.locator('#dsRinci [data-rumus=bersih] td.num').click(); // angkanya juga bisa diketuk
  pastikan((await lembar(pg).innerText()).includes('displacement terkoreksi − semua pengurang'), 'angka hasil tidak bisa diketuk'); await tutupLembar();
  await pg.locator('#dsDasar').click();
  const semua = await lembar(pg).innerText();
  pastikan(['Dari buku kapal', 'Dibaca di lapangan', 'Lightship', 'Haluan kiri', 'Air ballast', '5,5000 m'].every((x) => semua.includes(x)), `dasar perhitungan tidak lengkap: ${semua}`); await foto(pg, 'alat-dasar', true); await tutupLembar();
  pastikan((await pg.locator('#dsPeka').innerText()).includes('± 51,850 MT'), `uji peka draft keliru: ${await pg.locator('#dsPeka').innerText()}`);
  await pg.locator('#ds-awal-disp').fill('2700');
  pastikan(!await pg.locator('#dsRinci [data-rumus]').count() && !await pg.locator('#dsDasar').isVisible() && !await pg.locator('#dsPeka').innerText(), 'rumus tampil pada angka yang tidak mungkin');
  await pg.locator('#dsDariTabel').click(); await pg.locator('#ds-awal-lain').fill('');
  await pg.locator('#btnSimpan').click();
  pastikan((await lembar(pg).innerText()).includes('Masih sama dengan survei sebelumnya: Bahan bakar.'), 'salinan tidak disebut sebelum menyimpan');
  await foto(pg, 'alat-simpan');
  await lembar(pg).locator('[name=waktu]').fill('2026-04-01T08:00');
  await lembar(pg).locator('#ssSimpan').click(); await lembar(pg).locator('#lsLihat').waitFor();
  const rec = await pg.evaluate(() => window.__app.S.survei.find((x) => x.awal.waktu === '2026-04-01T08:00'));
  pastikan(rec.lcfAsal === 'ap' && rec.lcfAp === '97,75' && rec.awal.lcf === '-2,75' && rec.ombak?.tengahKa && !rec.salin && !('lcfAp' in rec.kapal), `survei tersimpan keliru: ${JSON.stringify(rec)}`);
  await lembar(pg).locator('[data-close]').first().click();
  pastikan(await pg.locator('.ds-asal [value=ap]').isChecked() && await nilai('lcf') === '', 'survei berikutnya tidak mengingat asal LCF');
  await pg.locator('#ds-kapal-lbp').fill('191');
  pastikan((await simpanan()).kapal.lbp === '191', 'LBP yang diubah sebelum LCF diisi tidak tersimpan');
  // hanya data kapal: diganti tanpa bertanya; ada catatan ombak yang belum dipakai: ditanyakan dulu
  const buka = (id) => pg.evaluate(async (x) => { const { S } = window.__app; (await import('/js/fitur-draft.js')).bukaDiForm(S.survei.find((d) => d.id === x)); }, id);
  await buka('ua1'); await pg.locator('#dsBatal').waitFor(); await pg.locator('#dsBatal').click();
  await pg.locator('#list [data-a=editV]').first().waitFor(); // Batal kembali ke daftar tempat Edit ditekan
  await pg.evaluate(() => window.__app.go('draft'));
  await pg.locator('[data-ombak=haluanKi]').click(); await lembar(pg).locator('#omPusat').fill('5'); await lembar(pg).locator('#omTanya button').click();
  await angka('atas', 505).click(); await lembar(pg).locator('.sheet-foot [data-close]').click();
  await buka('ua1'); await lembar(pg).getByText('Isian draft survey yang belum disimpan akan diganti.').waitFor();
  await lembar(pg).locator('[data-ok]').click(); await pg.locator('#dsBatal').click();
  // U2: konstanta 300 MT lebih besar dari laporan Februari
  await pg.evaluate(async () => { const { S, go } = window.__app; Object.assign(S, { dataTab: 'survei', q: '' }); go('data'); const { db, loadAll } = window.__app; await db.del('draft', S.survei.find((x) => x.awal.waktu === '2026-04-01T08:00').id); await loadAll(); (await import('/js/fitur-lapdraft.js')).bukaLaporanBaru(); });
  await lembar(pg).locator('#ld-kapal').selectOption({ label: 'MV Uji Alat' });
  await lembar(pg).locator('#ld-awal').selectOption('ua3'); await lembar(pg).locator('#ld-akhir').selectOption('ua4');
  const k = await lembar(pg).locator('#ldHasil').innerText();
  pastikan(k.includes('Laporan sebelumnya') && k.includes('Konstanta berbeda 300 MT') && !await lembar(pg).locator('#ldSimpan').isDisabled(), `peringatan konstanta tidak tampil: ${k}`);
  await foto(pg, 'alat-konstanta');
  await lembar(pg).locator('#ld-awal').selectOption('ua1'); await lembar(pg).locator('#ld-akhir').selectOption('ua2');
  pastikan(!(await lembar(pg).locator('#ldHasil').innerText()).includes('Laporan sebelumnya'), 'laporan dibandingkan dengan survei kosongnya sendiri');
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  // bentuk lambung: dua survei yang berbeda tidak bisa dipasangkan, dan nama yang diketik sendiri tidak diam-diam mengganti bentuk di Data Master
  await pg.evaluate(async () => {
    const { S, db, loadAll } = window.__app; const { saveSettings } = await import('/js/app.js');
    const b = S.survei.find((x) => x.id === 'ua2'); await db.put('draft', { ...b, kapal: { ...b.kapal, bobot: '4' } });
    await saveSettings({ kapal: S.kapal.map((x) => (x.id === 'uak' ? { ...x, bobot: '4' } : x)) }); await loadAll();
    (await import('/js/fitur-lapdraft.js')).bukaLaporanBaru();
  });
  await lembar(pg).locator('#ld-kapal').selectOption({ label: 'MV Uji Alat' });
  await lembar(pg).locator('#ld-awal').selectOption('ua1'); await lembar(pg).locator('#ld-akhir').selectOption('ua2');
  pastikan((await lembar(pg).locator('#ldHasil').innerText()).includes('Bentuk lambung Kapal biasa dan Tongkang kotak') && await lembar(pg).locator('#ldSimpan').isDisabled(), 'dua survei beda bentuk lambung bisa dipasangkan');
  await lembar(pg).locator('.sheet-foot [data-close]').click(); await lembar(pg).waitFor({ state: 'detached' });
  await buka('ua1'); await pg.locator('#btnSimpan').click();
  await lembar(pg).locator('label:has([name=simpanKapal])').click(); await lembar(pg).locator('#ssSimpan').click();
  await lembar(pg).getByText('Tetap simpan sebagai Kapal biasa?').waitFor();
  await lembar(pg).locator('.sheet-foot [data-close]').last().click();
  pastikan(await pg.evaluate(() => window.__app.S.kapal.find((x) => x.id === 'uak').bobot) === '4', 'bentuk lambung di Data Master tergantikan');
  pastikan(!pg.galat.length, pg.galat.join('; '));
  await ctx.close();
});

await uji('Isian: pembaca titik dan koma, papan ketik angka, tombol plus/minus, dan pemilih tanggal sendiri', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true }); // halaman sendiri, jadi bisa dijalankan terpisah dengan --hanya
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  // semua kolom angka memakai papan ketik angka, dan yang boleh minus punya tombol ±
  await pg.evaluate(() => window.__app.go('draft'));
  await pg.locator('#ds-awal-lcf').waitFor();
  pastikan(!(await pg.locator('input.num:not([inputmode="decimal"])').count()), 'ada kolom angka tanpa papan ketik angka');
  const baca = pg.locator('.baca-angka.tampil');
  await pg.waitForTimeout(600); // menunya selesai bergeser masuk
  await pg.locator('#ds-j-jarakB').fill('1.7');
  await baca.waitFor();
  const k = await baca.boundingBox();
  pastikan((await baca.innerText()).includes('1,7') && k.x >= 0 && k.x + k.width <= pg.viewportSize().width, `pembaca jarak keliru: ${await baca.innerText()} ${JSON.stringify(k)}`);
  await baca.locator('[data-jadi]').first().click();
  pastikan(await pg.locator('#ds-j-jarakB').inputValue() === '1,7', 'titik tidak menjadi koma');
  const lcf = pg.locator('#ds-awal-lcf');
  await lcf.fill('2,5');
  await pg.locator('.isi-tanda:has(+ #ds-awal-lcf)').click();
  pastikan(await lcf.inputValue() === '-2,5' && await pg.evaluate(() => document.activeElement.id) === 'ds-awal-lcf', 'tombol ± tidak mengubah LCF');
  await pg.locator('.isi-tanda:has(+ #ds-awal-lcf)').click();
  pastikan(await lcf.inputValue() === '2,5', 'tombol ± tidak mengembalikan tandanya');
  // pembaca juga ada di dalam lembar
  await pg.locator('#dsKapalBaru').click();
  await lembar(pg).locator('[name=lbp]').fill('182.5');
  await lembar(pg).locator('.baca-angka.tampil').waitFor();
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  // pemilih tanggal: nilainya masuk ke input asli, dan jam yang mustahil ditolak
  const kalender = (o) => pg.evaluate(async (x) => { window.hasilWaktu = null; (await import('/js/fitur-kalender.js')).bukaWaktu({ ...x, pakai: (v) => { window.hasilWaktu = v; } }); }, o);
  await kalender({ nilai: '2026-12-30T08:57', jam: true });
  await lembar(pg).locator('[data-bln="1"]').click();
  await lembar(pg).locator('[data-tgl="2027-01-02"]').click();
  const menit = lembar(pg).locator('#kal-menit');
  await menit.locator('xpath=following-sibling::button').click();
  pastikan(await menit.inputValue() === '00', `menit tidak melompat ke kelipatan lima: ${await menit.inputValue()}`);
  await lembar(pg).locator('#kal-jam').fill('24');
  pastikan(await lembar(pg).locator('#kalPakai').isDisabled(), 'jam 24 diterima');
  await lembar(pg).locator('#kal-jam').fill('9');
  await lembar(pg).locator('#kalPakai').click();
  pastikan(await pg.evaluate(() => window.hasilWaktu) === '2027-01-02T09:00', `waktu keliru: ${await pg.evaluate(() => window.hasilWaktu)}`);
  await kalender({ nilai: '2026-02-28', jam: false });
  pastikan(!(await lembar(pg).locator('.kal-jam').count()), 'jam tampil di isian tanggal saja');
  await lembar(pg).locator('[data-tgl="2026-02-28"]').press('ArrowRight');
  await lembar(pg).locator('#kalPakai').click();
  pastikan(await pg.evaluate(() => window.hasilWaktu) === '2026-03-01', 'panah keyboard tidak melewati batas bulan');
  // tombolnya di form: terisi, ikut "Pakai waktu sekarang", dan labelnya tersambung
  await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'ujiWaktu'; d.innerHTML = '<div class="field"><label>Waktu Uji</label><input class="input" type="datetime-local" name="w"></div>'; document.querySelector('main').prepend(d); });
  const tombol = pg.locator('#ujiWaktu .pilih-waktu');
  await tombol.waitFor();
  pastikan((await tombol.innerText()).includes('Pilih tanggal dan jam'), 'tombol waktu kosong keliru');
  await pg.evaluate(() => { document.querySelector('#ujiWaktu input').value = '2027-01-02T09:40'; });
  pastikan((await tombol.innerText()).includes('2 Januari 2027 · 09.40'), `tombol waktu tidak ikut berubah: ${await tombol.innerText()}`);
  await pg.evaluate(() => { document.querySelector('#ujiWaktu input').addEventListener('change', (e) => { window.berubah = e.target.value; }); });
  await tombol.click();
  await lembar(pg).locator('[data-tgl="2027-01-05"]').click();
  await lembar(pg).locator('#kalPakai').click();
  pastikan(await pg.evaluate(() => window.berubah) === '2027-01-05T09:40', 'form tidak diberi tahu waktunya berubah');
  pastikan(!pg.galat.length, pg.galat.join('; '));
  await ctx.close();
});

await uji('Kelengkapan kalkulator: LCF plus ke depan, tabel tongkang, draft moulded, tiga density air, dan tinggi air di tangki', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true }); // halaman sendiri, jadi bisa dijalankan terpisah dengan --hanya
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  const simpanan = () => pg.evaluate(() => JSON.parse(localStorage.getItem('drafSurvei')));
  const isi = async (awalan, o) => { for (const [k, v] of Object.entries(o)) await pg.fill(`[id="${awalan}${k}"]`, v); };
  const bacaan = (h, b = h) => ({ haluanKi: h, haluanKa: h, tengahKi: h, tengahKa: h, buritanKi: b, buritanKa: b });
  await pg.evaluate(async () => {
    const { db, loadAll, go } = window.__app; const { saveSettings } = await import('/js/app.js');
    localStorage.removeItem('drafSurvei');
    const kapal = { lightship: '500', rhoTabel: '1,025', jarakH: '0', jarakB: '0' };
    await saveSettings({ kapal: [{ id: 'kk1', nama: 'MV Plus Depan', ...kapal, lbp: '190', lcfAsal: 'haluan', lunas: '20', tabel: '5 24000 51,5 640 3\n6 29200 52,2 655 2\n7 34450 52,9 670 1' },
      { id: 'kk2', nama: 'TK Uji', ...kapal, lbp: '90', bobot: '4', lcfAsal: 'tengah', tabel: '2 3.800 19,5\n3 5.760 19,7\n4 7.740 19,9' }] });
    await db.put('tangki', { id: 'kt1', nomor: 'T-01', perusahaanId: '', lokasi: 'Uji', suhuKalibrasi: '28', tinggiMeja: '20', muai: '0,0000348', metode: 'interpolasi', tabel: '5:900;6:1100;1000:500000;1001:500500' });
    await loadAll(); go('draft');
  });
  // LCF plus ke depan dan draft moulded: qm 6,02 dibaca di tabel pada 6,000
  await pg.selectOption('#dsKapal', 'kk1');
  pastikan(await pg.locator('.ds-asal [value=haluan]').isChecked() && await pg.locator('#dsMoulded').evaluate((x) => x.open), 'cara baca tabel kapal tidak ikut terpilih');
  await isi('ds-awal-', { ...bacaan('5,92', '6,12'), tengahKi: '6,02', tengahKa: '6,02' });
  pastikan((await pg.locator('#dsQmTabel').innerText()).includes('6,0000'), `draft moulded keliru: ${await pg.locator('#dsQmTabel').innerText()}`);
  await pg.locator('#dsDariTabel').click();
  let d = await simpanan();
  pastikan(d.awal.disp === '29200' && d.awal.lcf === '-2' && d.lcfAp === '2' && await pg.locator('#ds-awal-lcf').inputValue() === '2', `isian dari tabel keliru: ${JSON.stringify([d.awal, d.lcfAp])}`);
  pastikan(await pg.locator('#ds-awal-dmtc').inputValue() === '15', 'selisih MTC tidak dibaca pada draft moulded');
  // letaknya ditulis dengan kata, tanpa tanda yang berlawanan dengan yang diketik
  const letak = () => pg.locator('#dsLcfHasil').innerText();
  pastikan(await letak() === 'Letak LCF: 2 m di depan tengah kapal', `letak LCF membingungkan: ${await letak()}`);
  await pg.locator('#ds-awal-lcf').fill('-3,5');
  pastikan((await simpanan()).awal.lcf === '3,5' && await letak() === 'Letak LCF: 3,5 m di belakang tengah kapal', 'tanda LCF tidak dibalik');
  await pg.locator('#ds-awal-lcf').fill('0');
  pastikan(await letak() === 'Letak LCF: tepat di tengah kapal', `letak LCF 0 keliru: ${await letak()}`);
  await pg.locator('#ds-awal-lcf').fill('2');
  // density air: satu, tiga, lalu salah ketik
  const rho = async (...x) => { for (const [i, v] of x.entries()) await pg.locator(`[data-rho="${i}"]`).fill(v); return (await simpanan()).awal.rho; };
  pastikan(await rho('1,02') === '1,02' && !(await simpanan()).rho3, 'satu bacaan density air berubah');
  pastikan(await rho('1,010', '1,014', '1,019') === '1,0143', `rata-rata density air keliru: ${(await simpanan()).awal.rho}`);
  await rho('1,010', '1,0x', '1,019');
  await pg.locator('#btnSimpan').click();
  pastikan(!await pg.locator('#ssSimpan').isVisible(), 'density air yang salah ketik bisa disimpan');
  await rho('1,010', '1,014', '1,019');
  await pg.locator('#btnSimpan').click();
  await lembar(pg).locator('[name=waktu]').fill('2026-04-01T08:00');
  await lembar(pg).locator('#ssSimpan').click(); await lembar(pg).locator('#lsLihat').waitFor();
  const rec = await pg.evaluate(() => window.__app.S.survei.find((x) => x.awal.waktu === '2026-04-01T08:00'));
  pastikan(rec.lcfAsal === 'haluan' && rec.kapal.lunas === '20' && rec.rho3?.length === 3 && rec.awal.rho === '1,0143' && !('rho3' in rec.awal), `survei tersimpan keliru: ${JSON.stringify(rec)}`);
  await lembar(pg).locator('[data-close]').first().click();
  pastikan(await pg.locator('[data-rho="1"]').inputValue() === '' && await pg.locator('.ds-asal [value=haluan]').isChecked(), 'survei berikutnya membawa density air lama');
  await pg.evaluate(async (id) => { const { S } = window.__app; (await import('/js/fitur-draft.js')).bukaDiForm(S.survei.find((x) => x.id === id)); }, rec.id);
  await pg.locator('#dsBatal').waitFor();
  pastikan(await pg.locator('[data-rho="1"]').inputValue() === '1,014' && await pg.locator('#ds-kapal-lunas').inputValue() === '20', 'survei yang dibuka lagi tidak lengkap');
  await pg.locator('#ds-kapal-lunas').fill(''); await pg.locator('#btnSimpan').click();
  await lembar(pg).locator('label:has([name=simpanKapal])').click(); await lembar(pg).locator('#ssSimpan').click();
  await lembar(pg).getByText('Tetap simpan tanpa tebal pelat dasar?').waitFor();
  await lembar(pg).locator('[data-ok]').last().click(); await pg.locator('#sheet-root').getByText('Tetap simpan tanpa').waitFor({ state: 'detached' });
  await pg.waitForFunction((id) => !window.__app.S.survei.find((x) => x.id === id).kapal.lunas, rec.id);
  pastikan(await pg.evaluate(() => window.__app.S.kapal.find((x) => x.id === 'kk1').lunas) === '20', 'tebal pelat di Data Master terhapus lewat survei');
  await pg.evaluate(() => window.__app.go('draft')); await pg.locator('#dsKosong').waitFor();
  // tongkang tanpa LCF dan MTC: rata boleh, ada trim tidak; angka kapal sebelumnya tidak terbawa
  await pg.evaluate(async () => { localStorage.removeItem('drafSurvei'); });
  await pg.locator('#dsKosong').click(); if (await lembar(pg).count()) { await lembar(pg).locator('[data-ok]').click(); await lembar(pg).waitFor({ state: 'detached' }); }
  await pg.selectOption('#dsKapal', 'kk2');
  await isi('ds-awal-', { ...bacaan('2,5'), lcf: '9', dmtc: '9', rho: '1,025' });
  await pg.locator('#dsDariTabel').click();
  d = await simpanan();
  pastikan(d.awal.disp === '4780' && !d.awal.lcf && !d.awal.dmtc, `tabel tongkang keliru: ${JSON.stringify(d.awal)}`);
  pastikan((await pg.locator('.resultbar').innerText()).includes('4.780,000'), `tongkang rata tidak terhitung: ${await pg.locator('.resultbar').innerText()}`);
  await isi('ds-awal-', { buritanKi: '2,6', buritanKa: '2,6' });
  pastikan(/LCF/.test(await pg.locator('.resultbar').innerText()), 'tongkang yang trim tetap terhitung tanpa LCF');
  // sounding: tinggi air dibaca di tabel tangki, 35 + 20 = 55 mm → 1.000 L
  await pg.evaluate(async () => { const { S, go } = window.__app; const { newCalc } = await import('/js/app.js'); S.calc = newCalc(); await go('hitung'); });
  await pg.selectOption('#selTangki', 'kt1');
  await isi('f-', { 't.0': '9985', 's.0': '28', density: '0,9' });
  await pg.locator('.lain-lipat:has(#f-airBebas) summary').click();
  await isi('f-', { airTinggi: '35' });
  const air = () => pg.evaluate(() => [document.getElementById('f-airBebas').value, window.__app.S.calc.airBebas, window.__app.S.calc.airOto]);
  pastikan(JSON.stringify(await air()) === '["1000","1000",true]', `volume air keliru: ${JSON.stringify(await air())}`);
  await isi('f-', { airTinggi: '45' });
  pastikan(JSON.stringify(await air()) === '["","",false]' && await pg.locator('#btnSimpan').isDisabled(), 'baris yang belum tersimpan ditebak');
  pastikan(/–/.test(await pg.locator('#detail tr.total').textContent()), 'rincian menampilkan hasil akhir padahal volume airnya belum diisi');
  await isi('f-', { airBebas: '1300', airTinggi: '35' });
  pastikan(JSON.stringify(await air()) === '["1300","1300",false]' && /Berbeda/.test(await pg.locator('#hint-airBebas').innerText()), 'volume yang diketik ditimpa');
  await pg.locator('#f-airBebas').fill(''); await pg.locator('#f-density').focus();
  pastikan(JSON.stringify(await air()) === '["1000","1000",true]', `kolom yang dikosongkan berbeda dengan yang dihitung: ${JSON.stringify(await air())}`);
  // tabelnya dihapus sesudah terisi: angka yang sudah dipakai tidak hilang
  await pg.evaluate(async () => { const { db, S, loadAll, go } = window.__app; await db.put('tangki', { ...S.tangki.find((t) => t.id === 'kt1'), tabel: '' }); await loadAll(); await go('data'); await go('hitung'); });
  await pg.locator('#f-airBebas').waitFor({ state: 'attached' });
  pastikan(JSON.stringify(await air()) === '["1000","1000",false]', `volume air hilang bersama tabelnya: ${JSON.stringify(await air())}`);
  await pg.selectOption('#selTangki', '');
  pastikan((await air())[0] === (await air())[1], 'volume air di layar berbeda dengan yang dihitung');
  await ctx.close();
});

await uji('Bandingkan Jumlah: dokumen dan tangki kapal, hanya di layar, laporannya tidak berubah', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true }); // halaman sendiri, jadi bisa dijalankan terpisah dengan --hanya
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  const salah = await pg.evaluate(async () => {
    const { selisih, bacaJumlah, usulTangki, muatanTangki, satuanTertukar } = await import('/js/fitur-banding.js');
    const cek = (nama, ada, harap) => (JSON.stringify(ada) === JSON.stringify(harap) ? [] : [`${nama}: ${JSON.stringify(ada)}`]);
    const s = (id, noTangki, waktu, massaMT, x = {}) => ({ id, noTangki, waktu, namaKapal: 'MT. Uji', isiTangki: 'CPO', input: { objek: 'kapal' }, hasil: { massaMT }, ...x });
    const u = usulTangki([s('a', '1P', '2026-03-01T08:00', 10), s('b', '1P', '2026-03-01T20:00', 510.5), s('c', '1S', '2026-03-01T20:00', 490), s('d', '1P', '2026-01-01T08:00', 700),
      s('e', 'FOT', '2026-03-01T08:00', 30, { isiTangki: 'Bahan Bakar' }), s('f', '2P', '2026-03-01T20:00', 5, { namaKapal: 'MT Lain' }), s('g', '2S', '2026-03-01T20:00', null)], 'mt uji', ['2026-03-01T07:00', '2026-03-01T21:00']);
    const m = muatanTangki(u); const g = muatanTangki(u.map((x) => (x.id === 'd' ? { ...x, saat: 'sesudah' } : x)));
    return [
      ...cek('selisih', [selisih(995, 1000), selisih(1000.5, 1000), selisih(1, 0), selisih(NaN, 5), selisih(1, NaN)], [{ beda: -5, persen: -0.5 }, { beda: 0.5, persen: 0.05 }, null, null, null]),
      ...cek('jumlah', [['5800', 'MT'], ['5800000', 'KGM'], ['5.800.000', 'KGM'], ['990,5', 'MT']].map((x) => bacaJumlah(...x).mt), [5800, 5800, 5800, 990.5]),
      ...cek('satuan tertukar', [[34000, 34000000, 'MT'], [34000, 34, 'KGM'], [34000, 34100, 'MT'], [34000, 33900, 'KGM'], [34000, 340000, 'MT']].map((x) => /(KGM|MT)\.$/.exec(satuanTertukar(...x))?.[1] || ''), ['KGM', 'MT', '', '', '']),
      ...cek('jumlah yang ditolak', ['5.800', 'abc', '0', '-5'].map((x) => !!bacaJumlah(x, 'MT').salah), [true, true, true, true]),
      ...cek('usul tangki', u.map((x) => [x.id, x.saat]), [['d', ''], ['a', 'sebelum'], ['b', 'sesudah'], ['c', 'sesudah'], ['g', '']]),
      ...cek('muatan', [m.sebelum, m.sesudah, m.mt, m.ganda], [10, 1000.5, 990.5, []]),
      ...cek('tangki ganda ditahan', [g.mt, g.ganda], [null, ['1P']]),
      ...cek('hanya sebelum', [muatanTangki([{ no: '1', mt: 5, saat: 'sebelum' }]).mt, muatanTangki([{ no: '1', mt: 5, saat: 'sebelum' }, { no: '2', mt: 9, saat: 'sesudah' }]).tanpaSesudah], [null, ['1']]),
    ];
  });
  pastikan(!salah.length, salah.join('; '));
  await pg.evaluate(async () => {
    const { db, loadAll, go, S } = window.__app;
    const darat = (id, waktu, massaMT) => ({ id, noTangki: 'T1', waktu, tz: 'WIB', perusahaan: { nama: 'PT Uji' }, input: { metode: 'interpolasi' }, hasil: { massaMT } });
    await db.put('laporan', { id: 'bdL', noBaPfp: 'BA-9/UJI/2026', tglBaPfp: '2026-03-01', produk: 'CPO', sarkut: 'MT Uji <b>V.12</b>', totalMT: 995, createdAt: 1, pairs: [{ awal: darat('x1', '2026-03-01T07:00', 1000), akhir: darat('x2', '2026-03-01T21:00', 5), hasilMT: 995 }] });
    const kpl = (id, noTangki, waktu, massaMT) => ({ id, noTangki, waktu, tz: 'WIB', namaKapal: 'MT Uji', isiTangki: 'CPO', input: { objek: 'kapal', metode: 'tabel' }, hasil: { massaMT }, raw: {} });
    for (const x of [kpl('k1', '1P', '2026-03-01T08:00', 10), kpl('k2', '1P', '2026-03-01T20:00', 510.5), kpl('k3', '1S', '2026-03-01T20:00', 490), kpl('k4', '1S', '2026-01-01T20:00', 400)]) await db.put('sounding', x);
    const awal = { haluanKi: '5', haluanKa: '5', tengahKi: '5,5', tengahKa: '5,5', buritanKi: '6', buritanKa: '6', disp: '27000', tpc: '52', lcf: '-3', dmtc: '9', rho: '1,025', ballast: '15000', waktu: '2026-02-01T08:00' };
    const akhir = { ...awal, haluanKi: '12', haluanKa: '12', tengahKi: '12,1', tengahKa: '12,1', buritanKi: '12,2', buritanKa: '12,2', disp: '63500', tpc: '56,8', lcf: '3', ballast: '100', waktu: '2026-02-02T08:00' };
    await db.put('draft', { id: 'bdD', arah: 'muat', tz: 'WIB', namaKapal: 'MV Uji', kapal: { lbp: '190', lightship: '10500', rhoTabel: '1,025', jarakH: '0', jarakB: '0' }, awal, akhir, dibuat: 1 });
    await loadAll(); S.saring.mode = 'semua'; S.dataTab = 'laporan'; await go('data');
  });
  const rekaman = () => pg.evaluate(async () => { const { db } = window.__app; return JSON.stringify([await db.all('laporan'), await db.all('draft'), await db.all('sounding')]); });
  const semula = await rekaman();
  const hasil = () => lembar(pg).locator('#bdHasil').innerText();
  await pg.setViewportSize({ width: 360, height: 780 });
  pastikan(await pg.locator('main .item-actions').first().evaluate((x) => x.scrollWidth <= x.clientWidth + 1 && new Set([...x.children].map((b) => Math.round(b.getBoundingClientRect().top + b.offsetHeight / 2))).size === 1), 'tombol kartu Laporan BA tidak muat satu baris di HP');
  await foto(pg, 'banding-kartu');
  await pg.setViewportSize({ width: 1366, height: 800 }); await pg.evaluate(() => window.__app.go('data'));
  await pg.locator('main tbody tr').first().click(); await pg.locator('.btn[data-a=bandingL]').waitFor();
  await foto(pg, 'banding-laptop');
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.evaluate(() => window.__app.go('data'));
  await pg.locator('[data-a=bandingL]').first().click();
  await lembar(pg).locator('#bdJumlah').fill('1.000');
  pastikan((await hasil()).includes('ketik 1000 tanpa titik') && !(await hasil()).includes('Selisih'), `titik ribuan tidak ditanyakan: ${await hasil()}`);
  await lembar(pg).locator('#bdJumlah').fill('1000');
  pastikan(/−5,000 MT/.test(await hasil()) && /−0,500%/.test(await hasil()), `selisih dokumen keliru: ${await hasil()}`);
  await foto(pg, 'banding-dokumen');
  await lembar(pg).locator('[data-u=KGM]').click();
  pastikan(/1,000 MT/.test(await hasil()), 'satuan KGM tidak dipakai');
  const pil = () => lembar(pg).locator('#bdSatuan').evaluate((x) => { const b = x.querySelector('button.active'); return [x.style.getPropertyValue('--pil-x'), `${b.offsetLeft}px`, b.dataset.u].join(); });
  await pg.waitForTimeout(60); const pilKgm = await pil(); // kapsulnya ikut pindah ke satuan yang dipilih
  pastikan(pilKgm.split(',')[0] === pilKgm.split(',')[1] && pilKgm.endsWith('KGM'), `kapsul satuan tidak bergeser: ${pilKgm}`);
  await lembar(pg).locator('[data-u=MT]').click();
  await lembar(pg).locator('[data-p=kapal]').click();
  pastikan(await lembar(pg).locator('#bdNama').inputValue() === 'mt uji' && /990,500 MT/.test(await hasil()) && /\+4,500 MT/.test(await hasil()) && /\+0,454%/.test(await hasil()), `banding tangki kapal keliru: ${await hasil()}`);
  pastikan(await lembar(pg).locator('.bd-saat').count() === 3, 'sounding dari pelayaran lain ikut ditampilkan');
  await foto(pg, 'banding-kapal');
  await lembar(pg).locator('#bdSemua').click();
  await lembar(pg).locator('.bd-saat[data-id=k4]').selectOption('sesudah');
  pastikan(/lebih dari sekali/.test(await hasil()) && !/Selisih/.test(await hasil()), 'tangki yang dipilih dua kali tetap dijumlahkan');
  await lembar(pg).locator('.bd-saat[data-id=k4]').selectOption('sebelum');
  pastikan(/590,500 MT/.test(await hasil()), `pilihan sebelum muat tidak dihitung: ${await hasil()}`);
  await lembar(pg).locator('.sheet-foot [data-close]').click(); await lembar(pg).waitFor({ state: 'detached' });
  await pg.locator('[data-a=bandingL]').first().click();
  pastikan(await lembar(pg).locator('#bdJumlah').inputValue() === '1000' && /−5,000 MT/.test(await hasil()), 'jumlah dokumen tidak diingat');
  await lembar(pg).locator('.sheet-foot [data-close]').click(); await lembar(pg).waitFor({ state: 'detached' });
  await pg.evaluate(async () => { const { S, go } = window.__app; S.dataTab = 'draft'; await go('data'); });
  await pg.locator('[data-a=bandingD]').first().click();
  pastikan(!await lembar(pg).locator('#bdSeg').count() && await lembar(pg).locator('#bdJumlah').inputValue() === '', 'jumlah dari laporan lain terbawa');
  await lembar(pg).locator('#bdJumlah').fill('50000');
  pastikan(/Berat muatan/.test(await hasil()) && /Selisih/.test(await hasil()), 'laporan berat muatan tidak bisa dibandingkan');
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  pastikan(await rekaman() === semula, 'membandingkan mengubah data laporan');
  pastikan(!pg.galat.length, pg.galat.join('; '));
  await ctx.close();
});

await uji('Sounding salah satuan dan kolom kurang: peringatan menyebut satuannya, layar menuju kolomnya, rekap kapal mudah dicapai', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true });
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  const salah = await pg.evaluate(async () => {
    const { hitung } = await import('/js/calc.js');
    const { pdfLaporanHitung } = await import('/js/reports.js');
    const { PdfDoc } = await import('/js/pdf.js');
    const dasar = { tinggi: [12345, 12345, 12345], suhu: [50, 50, 50], suhuKalibrasi: 40, tinggiMeja: 200, muai: 0.0000348, metode: 'interpolasi', v1: 3595150, v2: 3598084, density: 0.9046 };
    const w = (x) => hitung({ ...dasar, ...x }, window.__app.S.settings.opts).warn.join(' ');
    const luar = [];
    if (w({})) luar.push(`isian wajar diperingatkan: ${w({})}`);
    if (!/diketik dalam cm/.test(w({ tinggi: [1234, 1234, 1234] }))) luar.push(`cm: ${w({ tinggi: [1234, 1234, 1234] })}`);
    if (/diketik dalam cm/.test(w({ v2: 3695150 })) || !/tidak lazim/.test(w({ v2: 3695150 }))) luar.push(`digit tabel: ${w({ v2: 3695150 })}`);
    const e = (x) => hitung({ ...dasar, ...x }, window.__app.S.settings.opts).err.join(' ');
    for (const [d, m, f] of [[904.6, /kg\/m³\)?.* ketik 0,9046/, e], [845, /ketik 0,845/, e], [90.46, /tidak mungkin/, e], [2.5, /tidak lazim/, w]]) if (!m.test(f({ density: d }))) luar.push(`density ${d}: ${f({ density: d })}`);
    // kotak hasil minyak bumi: volume yang dikalikan density 15 °C
    const input = { ...dasar, density: 0.845, vcf: 0.975, bsw: 0.2, udara: true };
    const { err, warn, ok, ...hasil } = hitung(input, window.__app.S.settings.opts);
    const teks = []; const asli = PdfDoc.prototype.text;
    PdfDoc.prototype.text = function text(t, ...a) { teks.push(String(t)); return asli.call(this, t, ...a); };
    try { await pdfLaporanHitung({ id: 'x', noTangki: 'T1', waktu: '2026-03-01T08:00', tz: 'WIB', lokasi: 'Dumai', pegawai: { nama: 'Andi' }, input, hasil, raw: {} }); } finally { PdfDoc.prototype.text = asli; }
    const n = teks.indexOf('Volume bersih 15 °C'); const { fmt } = await import('/js/util.js');
    if (teks[n + 1] !== `${fmt(hasil.volumeNet, 3)} KL` || teks.indexOf('Volume') > -1 && teks.indexOf('Volume') < n) luar.push(`kotak minyak bumi: ${teks.slice(3, 12).join(' | ')}`);
    if (!teks.some((t) => t.includes('0,0011 kg/L'))) luar.push('pengurang density di udara tidak dijelaskan');
    return { luar };
  });
  pastikan(!salah.luar.length, salah.luar.join('; '));
  // density kg/m³ disebut di bawah kolomnya, juga pada tampilan ringkas
  await pg.fill('[data-k=density]', '904,6');
  pastikan(/ketik 0,9046/.test(await pg.locator('#hint-density').innerText()) && await pg.locator('#hint-density').isVisible(), 'density kg/m³ tidak diperingatkan di kolomnya');
  await pg.fill('[data-k=density]', '0,9046');
  pastikan(!/ketik 0,/.test(await pg.locator('#hint-density').textContent()), 'peringatan density tertinggal');
  // kolom yang dimaksud ikut berwarna: merah bila tidak mungkin, kuning bila perlu diperiksa, dan kembali biasa sesudah dibetulkan
  const warna = (id) => pg.evaluate((x) => ['salah', 'ragu'].filter((k) => document.getElementById(x).classList.contains(k)).join(), id);
  await pg.fill('[data-k="t.0"]', '12345'); await pg.fill('[data-k="t.1"]', '12a46'); await pg.fill('[data-k=muai]', '0,000348');
  pastikan(await warna('f-t.1') === 'salah' && await warna('f-t.0') === '' && await warna('f-muai') === 'ragu', `warna kolom keliru: ${await warna('f-t.1')} | ${await warna('f-t.0')} | ${await warna('f-muai')}`);
  await pg.fill('[data-k="t.1"]', ''); await pg.fill('[data-k=muai]', '0,0000348');
  pastikan(await warna('f-t.1') === '' && await warna('f-muai') === '', 'warna kolom tertinggal sesudah dibetulkan');
  // suhu minus: ditahan sampai dipastikan; bacaan lain yang ikut minus ditanya lagi, dan jawabannya hilang bersama minusnya
  const suhu = (i, v) => pg.fill(`[data-k="s.${i}"]`, v); const pasti = pg.locator('#cbSuhuMinus');
  const tertahan = () => pg.evaluate(() => /belum dipastikan/.test(document.querySelector('#alerts').textContent));
  await suhu(0, '-33');
  pastikan(await tertahan() && await warna('f-s.0') === 'salah' && !await pasti.isChecked(), 'suhu minus tidak ditahan');
  await pasti.check();
  pastikan(!await tertahan() && await warna('f-s.0') === '', 'suhu minus yang sudah dipastikan masih ditahan');
  await suhu(1, '-32');
  pastikan(await tertahan() && !await pasti.isChecked(), 'bacaan minus yang baru tidak ditanyakan lagi');
  await pasti.check(); await suhu(0, '33'); await suhu(1, '32');
  pastikan(!await tertahan() && await pg.locator('#suhuMinus').isHidden(), 'pertanyaan suhu minus tertinggal');
  await suhu(0, '-33');
  pastikan(await tertahan(), 'jawaban suhu minus yang lama terbawa');
  await pg.setViewportSize({ width: 360, height: 780 }); await pg.evaluate(() => document.documentElement.classList.add('ios'));
  await suhu(1, '-33,5'); await pg.locator('#suhuMinus').scrollIntoViewIfNeeded(); await foto(pg, 'suhu-minus-iphone');
  const tanda = pg.locator('.lap .isi-tanda');
  pastikan(await tanda.count() === 3 && await tanda.first().isVisible(), 'tombol ± suhu tidak ada di iPhone');
  await tanda.first().click();
  pastikan(await pg.inputValue('[data-k="s.0"]') === '33', 'tombol ± suhu tidak mengubah tanda');
  await pg.evaluate(() => document.documentElement.classList.remove('ios')); await suhu(0, ''); await suhu(1, '');
  // density lab dalam kg/m³: sarannya dari angka yang diketik, bukan dari angka yang sudah dikoreksi suhu
  await pg.evaluate(() => { Object.assign(window.__app.S.calc, { densAsal: 'lab', rhoLab: '904,6', suhuLab: '30' }); window.__app.S.calc.s[0] = '45'; return window.__app.go('hitung'); });
  await pg.waitForFunction(() => /tampaknya dalam kg/.test(document.querySelector('main').textContent));
  pastikan(/Density 904,6 tampaknya dalam kg\/m³\. Dalam MT\/KL \(= kg\/L\), ketik 0,9046\./.test(await pg.locator('main').textContent()), 'saran density lab memakai angka yang sudah dikoreksi suhu');
  await pg.evaluate(() => { Object.assign(window.__app.S.calc, { densAsal: 'cairan', rhoLab: '', suhuLab: '' }); window.__app.S.calc.s[0] = ''; return window.__app.go('hitung'); });
  // titik menjadi koma: ketukan yang meleset dari tombolnya tidak menembus ke tombol Catat ombak di bawahnya
  await pg.setViewportSize({ width: 360, height: 780 }); await pg.evaluate(() => window.__app.go('draft'));
  const haluan = pg.locator('#ds-awal-haluanKi'); await haluan.click(); await pg.keyboard.type('5.01');
  const saran = pg.locator('.baca-angka .ba-saran'); await saran.waitFor(); await pg.waitForTimeout(250);
  const kotakSaran = await saran.boundingBox(); await pg.mouse.click(kotakSaran.x + 6, kotakSaran.y + kotakSaran.height - 3);
  pastikan(await haluan.inputValue() === '5,01' && !(await lembar(pg).locator('#omPusat').count()), `titik menjadi koma: ${await haluan.inputValue()}, lembar ombak ${await lembar(pg).locator('#omPusat').count()}`);
  await pg.evaluate(() => window.__app.go('hitung'));
  await pg.fill('[data-k="t.0"]', '');
  // tangki kapal: lokasi yang kosong ditandai dan terlihat, dan rekap ditawarkan sejak tangki kedua
  await pg.setViewportSize({ width: 360, height: 700 });
  for (const [nomor, waktu] of [['1P', '2026-03-01T08:00'], ['1S', '2026-03-01T08:10']]) {
    if (nomor === '1P') await pg.locator('#segObjek [data-o=kapal]').click();
    for (const [k, v] of Object.entries({ 't.0': '8123', 's.0': '45', v1: '600000', v2: '603000', density: '0,9046' })) await pg.fill(`[data-k="${k}"]`, v);
    await pg.locator('#btnSimpan').click();
    const f = lembar(pg).locator('#fSimpan');
    await f.waitFor();
    if (nomor === '1P') { await f.locator('[name=namaKapal]').fill('MT Uji'); await f.locator('[name=isiTangki]').fill('Muatan'); }
    await f.locator('[name=noTangki]').fill(nomor);
    await f.locator('[name=waktu]').fill(waktu);
    if (nomor === '1P') {
      await lembar(pg).locator('#btnDoSave').click();
      const lok = f.locator('[name=lokasi]');
      await pg.waitForTimeout(300);
      const kotak = await lok.boundingBox();
      pastikan(await lok.evaluate((x) => x.classList.contains('invalid') && x === document.activeElement) && kotak.y > 0 && kotak.y + kotak.height < 700, 'kolom Lokasi yang kosong tidak ditunjukkan');
      await lok.fill('Dermaga Uji');
      pastikan(!(await lok.evaluate((x) => x.classList.contains('invalid'))), 'tanda merah tertinggal setelah diisi');
    }
    await lembar(pg).locator('#btnDoSave').click();
    await lembar(pg).locator('#lsPdf').waitFor();
    pastikan(await lembar(pg).locator('#lsRekap').count() === (nomor === '1P' ? 0 : 1), `tombol rekap sesudah tangki ${nomor} keliru`);
    if (nomor === '1P') { await lembar(pg).locator('[data-close]').last().click(); await pg.waitForTimeout(400); }
  }
  await lembar(pg).locator('#lsRekap').click();
  await pg.locator('#sheet-root #rkJumlah .item-value').first().waitFor();
  pastikan(await pg.locator('#sheet-root .tk-baris input:checked').count() === 2, 'rekap dari lembar simpan tidak memuat dua tangki');
  await pg.locator('#sheet-root [data-close]').first().click();
  await pg.waitForTimeout(400);
  await pg.evaluate(async () => { const m = await import('/js/muat.js'); await m.bukaRekap('sounding'); });
  await pg.locator('#segRekap [data-m=perusahaan]').click();
  await pg.locator('#isiRekap [data-kapal]').click();
  await pg.locator('#sheet-root #rkJumlah .item-value').first().waitFor();
  await ctx.close();
});

await uji('Rekap Tangki Kapal: satu sounding per tangki, jumlah per isi, dan PDF-nya, tanpa mengubah data', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true });
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  const salah = await pg.evaluate(async () => {
    const { dasarMassa, pilihTangki, rekapKapal } = await import('/js/fitur-kapal.js');
    const { pdfRekapKapal } = await import('/js/reports-kapal.js');
    const { PdfDoc } = await import('/js/pdf.js');
    const cek = (nama, ada, harap) => (JSON.stringify(ada) === JSON.stringify(harap) ? [] : [`${nama}: ${JSON.stringify(ada)}`]);
    const s = (id, noTangki, waktu, massaMT, isiTangki = 'CPO', x = {}) => ({ id, noTangki, waktu, tz: 'WIB', namaKapal: 'MT. Uji', isiTangki, lokasi: 'Dumai', pegawai: { nama: 'Andi' }, input: { objek: 'kapal', density: 0.9 }, hasil: { massaMT, volumeKL: massaMT === null ? null : massaMT * 2, tinggiRata: 1000.5, suhuRata: 40 }, ...x });
    const semua = [s('a', '1P', '2026-03-01T08:00', 10.001), s('b', '1P', '2026-03-01T20:00', 510.5), s('c', '1S', '2026-03-01T20:30', 490.25), s('d', '1P', '2026-03-01T19:00', 7),
      s('e', 'FOT', '2026-03-01T21:00', 30, 'Bahan Bakar'), s('f', '2P', '2026-03-01T20:00', 5, 'CPO', { namaKapal: 'MT Lain' }), s('g', '2S', '2026-03-01T20:00', null), s('h', 'T1', '2026-03-01T20:00', 99, '', { input: {}, namaKapal: '' })];
    const l = pilihTangki(semua, semua[1]); const r = rekapKapal(l);
    const g = rekapKapal(l.map((x) => ({ ...x, pilih: x.pilih || x.s.id === 'd' })));
    // jumlahnya sama walau urutan datanya dibalik, dan sounding acuan selalu yang dipakai untuk tangkinya
    const balik = rekapKapal(pilihTangki([...semua].reverse(), semua[1]));
    const awal = pilihTangki(semua, semua[0]).filter((x) => x.pilih).map((x) => x.s.id);
    const teks = []; const asli = PdfDoc.prototype.text;
    PdfDoc.prototype.text = function text(t, x, y, o) { teks.push([String(t), x, y, this]); return asli.call(this, t, x, y, o); };
    let hal; let banyak; let luar;
    const hitungHal = (doc) => (new TextDecoder('latin1').decode(doc.output()).match(/\/Type \/Page\b(?!s)/g) || []).length;
    try {
      hal = hitungHal(await pdfRekapKapal(semua[1], r));
      const isi = teks.map((t) => t[0]);
      luar = ['1.030,750 MT', '1.030.750 KGM', '1.000,750', 'Jumlah 2 tangki', 'Semua tangki', '01/03/2026 20.00 WIB sampai 01/03/2026 21.00 WIB'].filter((x) => !isi.includes(x));
      teks.length = 0;
      await pdfRekapKapal(semua[1], rekapKapal([semua[1], semua[2], semua[4]].map((x, i) => ({ s: { ...x, isiTangki: ['Muatan', 'Muatan', 'Air ballast'][i] }, mt: x.hasil.massaMT, kl: x.hasil.volumeKL, pilih: true }))));
      const besar = teks.map((t) => t[0]);
      luar.push(...['JUMLAH MUATAN', '1.000,750 MT', '1.030,750'].filter((x) => !besar.includes(x)).map((x) => `muatan ditonjolkan: ${x}`));
      if (besar.includes('JUMLAH SEMUA TANGKI')) luar.push('ballast ikut di angka besar');
      // isi ketiga yang bisa jadi juga muatan: tidak boleh hanya sebagian yang ditulis sebagai jumlah muatan
      teks.length = 0;
      await pdfRekapKapal(semua[1], rekapKapal([semua[1], semua[2], semua[4]].map((x, i) => ({ s: { ...x, isiTangki: ['Muatan', 'CPO', 'Air ballast'][i] }, mt: x.hasil.massaMT, kl: x.hasil.volumeKL, pilih: true }))));
      if (!teks.some((t) => t[0] === 'JUMLAH SEMUA TANGKI') || teks.some((t) => t[0] === 'JUMLAH MUATAN')) luar.push('sebagian muatan ditulis sebagai jumlah muatan');
      teks.length = 0;
      const b = Array.from({ length: 70 }, (_, n) => s(`n${n}`, `T${n + 1}`, '2026-03-01T20:00', 1.5, n % 2 ? 'CPO' : 'Air Ballast Laut'));
      const doc = await pdfRekapKapal(b[0], rekapKapal(pilihTangki(b, b[0])));
      banyak = hitungHal(doc);
      const baris = new Set(teks.filter((t) => t[3] === doc).map((t) => t[0]).filter((t) => /^T\d+$/.test(t)));
      if (baris.size !== 70) luar.push(`${baris.size} dari 70 tangki tercetak`);
      if (teks.some((t) => t[2] > doc.H - 20 || t[1] < 0 || t[1] > doc.W)) luar.push('tulisan keluar halaman');
    } finally { PdfDoc.prototype.text = asli; }
    return [
      ...cek('pilihan', l.map((x) => [x.s.id, x.pilih, x.dekat]), [['a', false, false], ['d', false, true], ['b', true, true], ['c', true, true], ['g', false, true], ['e', true, true]]),
      ...cek('jumlah', [r.n, r.mt, r.kl, r.isi.map((x) => [x.isi, x.d.length, x.mt]), r.ganda], [3, 1030.75, 2061.5, [['Bahan Bakar', 1, 30], ['CPO', 2, 1000.75]], []]),
      ...cek('urutan data', [balik.n, balik.mt], [3, 1030.75]), ...cek('acuan sebelum muat', awal, ['a']), ...cek('tangki ganda', g.ganda, ['1P']),
      ...cek('dasar massa', [
        dasarMassa([semua[1], { ...semua[2], input: { vcf: 0.98, udara: true } }]).map(([t, n]) => [t, n.join()]),
        [true, false].map((udara) => rekapKapal([semua[1], semua[2]].map((x, i) => ({ s: { ...x, input: { vcf: 0.98, udara: i ? udara : true } }, mt: 1, kl: 1, pilih: true }))).campur),
      ], [[['density pada suhu cairan', '1P'], ['density 15 °C, massa di udara', '1S']], [false, true]]),
      ...cek('isi PDF', luar, []), ...cek('halaman', [hal, banyak > 1 && banyak < 4], [1, true]),
    ];
  });
  pastikan(!salah.length, salah.join('; '));
  await pg.evaluate(async () => {
    const { db, loadAll, go, S } = window.__app;
    const kpl = (id, noTangki, waktu, massaMT, isiTangki = 'CPO') => ({ id, noTangki, waktu, tz: 'WIB', namaKapal: 'MT Uji <b>Dua</b>', isiTangki, lokasi: 'Pelabuhan Dumai', pegawai: { nama: 'Andi Uji Coba', nip: '199001012010011001' }, penggunaJasa: { nama: 'Budi Contoh' },
      kantor: S.kantor[0], input: { objek: 'kapal', metode: 'interpolasi', density: 0.8912, tinggi: [], suhu: [] }, hasil: { massaMT, volumeKL: Math.round(massaMT / 0.8912 * 1000) / 1000, tinggiRata: 8120.5, suhuRata: 41.5 }, raw: {} });
    for (const x of [kpl('r1', '1P', '2026-03-01T08:00', 10), kpl('r2', '1P', '2026-03-01T20:00', 510.5), kpl('r3', '1S', '2026-03-01T20:10', 490), kpl('r4', '2P', '2026-03-01T20:20', 505.125), kpl('r5', 'FOT 1P', '2026-03-01T20:40', 85.4, 'Bahan Bakar')]) await db.put('sounding', x);
    await loadAll(); S.saring.mode = 'semua'; S.dataTab = 'sounding'; await go('data');
  });
  const rekaman = () => pg.evaluate(async () => JSON.stringify(await window.__app.db.all('sounding')));
  const semula = await rekaman();
  await pg.setViewportSize({ width: 360, height: 780 });
  await foto(pg, 'rekap-kapal-kartu');
  await pg.locator('[data-a=rekapS][data-id=r3]').click();
  const jumlah = () => lembar(pg).locator('#rkJumlah').innerText();
  await lembar(pg).locator('#rkJumlah .rekap-total').waitFor(); // modulnya dimuat saat tombolnya ditekan
  pastikan(await lembar(pg).locator('.tk-baris input:checked').count() === 4 && /1\.505\.625 KGM/.test(await jumlah()) && /1\.591\.025 KGM/.test(await jumlah()), `jumlah tangki keliru: ${await jumlah()}`);
  await foto(pg, 'rekap-kapal');
  await lembar(pg).locator('#rkSemua').click();
  await lembar(pg).locator('.tk-baris [data-id=r1]').check();
  pastikan(/lebih dari sekali/.test(await jumlah()) && !/KGM/.test(await jumlah()) && await lembar(pg).locator('#rkCetak').isDisabled(), 'tangki yang dicentang dua kali tetap dijumlahkan');
  await lembar(pg).locator('.tk-baris [data-id=r1]').uncheck();
  await lembar(pg).locator('.tk-baris [data-id=r5]').uncheck();
  pastikan(/3 tangki/.test(await jumlah()) && !/Semua tangki/.test(await jumlah()), `satu isi saja tidak perlu dua jumlah: ${await jumlah()}`);
  await lembar(pg).locator('.tk-baris [data-id=r5]').check();
  await lembar(pg).locator('#rkCetak').click();
  const unduh = pg.locator('#sheet-root a[download]');
  await unduh.waitFor();
  pastikan(/^Rekap Tangki Kapal.*\.pdf$/.test(await unduh.getAttribute('download')), `nama file: ${await unduh.getAttribute('download')}`);
  const pdf = await unduhPdf(pg);
  const isiPdf = teksPdf(pdf);
  pastikan(['1.591,025 MT', 'MT Uji <b>Dua</b>', 'Budi Contoh', 'Andi Uji Coba'].every((x) => isiPdf.includes(x)) && !isiPdf.some((x) => /NaN|undefined|null/.test(x)), `isi PDF rekap keliru: ${isiPdf.slice(0, 30).join(' | ')}`);
  if (process.env.SIMPAN_LAYAR) (await import('node:fs')).writeFileSync(`${process.env.SIMPAN_LAYAR}/rekap-kapal.pdf`, pdf);
  while (await lembar(pg).count()) { await lembar(pg).last().locator('[data-close]').first().click(); await pg.waitForTimeout(400); }
  pastikan(await rekaman() === semula, 'merekap mengubah data sounding');
  await pg.setViewportSize({ width: 1366, height: 800 }); await pg.evaluate(() => window.__app.go('data'));
  await pg.locator('main tbody tr').first().click(); await pg.locator('.btn[data-a=rekapS]').waitFor();
  await foto(pg, 'rekap-kapal-laptop');
  pastikan(!pg.galat.length, pg.galat.join('; '));
  await ctx.close();
});

await uji('Survei antara: muatan sementara, tidak masuk laporan, dan laporannya tidak berubah', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true });
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  for (const [k, v] of Object.entries({ nama: 'andi uji coba', nip: '199001012010011001', jabatan: 'Pemeriksa Bea dan Cukai' })) await pg.fill(`[name=${k}]`, v);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
  const salah = await pg.evaluate(async () => {
    const { rangkaian, muatanSementara, sebabKosong } = await import('/js/fitur-antara.js');
    const D = await import('/js/draft.js'); const { susun } = await import('/js/fitur-lapdraft.js');
    const cek = (nama, ada, harap) => (JSON.stringify(ada) === JSON.stringify(harap) ? [] : [`${nama}: ${JSON.stringify(ada)}`]);
    const kapal = { lbp: '190', lightship: '10500', rhoTabel: '1,025', jarakH: '0', jarakB: '0' };
    const rata = (m, lain) => ({ ...Object.fromEntries(['haluanKi', 'haluanKa', 'tengahKi', 'tengahKa', 'buritanKi', 'buritanKa'].map((k) => [k, m])), dmtc: '9', rho: '1,025', ...lain });
    const isi = { kosong: rata('5,5', { disp: '27000', tpc: '52', lcf: '-3', ballast: '15000' }), sepertiga: rata('7,7', { disp: '38900', tpc: '54', lcf: '-1', ballast: '9000' }),
      separuh: rata('8,8', { disp: '44850', tpc: '54,4', lcf: '0', ballast: '4000' }), penuh: rata('12,1', { disp: '63500', tpc: '56,8', lcf: '3', ballast: '100' }) };
    const s = (id, kondisi, waktu, m, x = {}) => ({ id, tunggal: true, kondisi, namaKapal: 'MV Uji', arah: 'muat', tz: 'WIB', kapal: { ...kapal }, awal: { ...isi[m], waktu }, akhir: { waktu: '' }, dibuat: 1, ...x });
    window.__antara = { s: s.toString(), kapal, isi };
    const semua = [s('z', 'akhir', '2026-02-04T08:00', 'penuh'), s('a', 'awal', '2026-02-01T08:00', 'kosong'), s('n2', 'antara', '2026-02-03T08:00', 'separuh', { namaKapal: 'mv  UJI' }), s('n1', 'antara', '2026-02-02T08:00', 'sepertiga'),
      s('lama', 'akhir', '2026-01-02T08:00', 'penuh'), s('lain', 'antara', '2026-02-02T09:00', 'separuh', { namaKapal: 'MV Lain' }), s('baru', 'awal', '2026-03-01T08:00', 'kosong'), s('n3', 'antara', '2026-02-05T08:00', 'separuh')];
    const id = (x) => { const r = rangkaian(semua.find((y) => y.id === x), semua); return [r.awal?.id || null, r.titik.map((y) => y.id)]; };
    const r = rangkaian(semua.find((x) => x.id === 'n1'), semua); const m = muatanSementara(r);
    const lap = D.hasil(susun({}, r.awal, r.titik.at(-1), { arah: 'muat' })).muatan;
    // bongkar: dari penuh ke kosong; konstanta di survei antara tidak dipersoalkan
    const bongkar = [s('p', 'awal', '2026-02-01T08:00', 'penuh'), s('q', 'antara', '2026-02-02T08:00', 'separuh')];
    const b = muatanSementara(rangkaian(bongkar[1], bongkar));
    // data kapal berbeda: ditahan dengan sebabnya, dan titik berikutnya tetap dihitung
    const beda = [semua[1], { ...semua[3], kapal: { ...kapal, lbp: '180' } }, semua[2]];
    const g = muatanSementara(rangkaian(beda[2], beda));
    // kapal tidak bertambah berat: disebut, bukan dianggap sah
    const mundur = [semua[1], semua[3], s('n9', 'antara', '2026-02-02T20:00', 'kosong'), semua[2]];
    const v = muatanSementara(rangkaian(mundur[3], mundur));
    // satu salah ketik di titik terakhir tidak membalik arah kegiatan
    const ketik = [semua[1], semua[3], { ...s('n8', 'antara', '2026-02-03T08:00', 'kosong'), awal: { ...isi.kosong, ballast: '16000', waktu: '2026-02-03T08:00' } }];
    const t = muatanSementara(rangkaian(ketik[1], ketik));
    const json = (k) => JSON.parse(D.jsonSurvei(s('j', k, '2026-02-01T08:00', 'kosong'))).kondisi;
    return [
      ...cek('rangkaian', ['n1', 'n2', 'a', 'z', 'n3', 'lain', 'lama', 'baru'].map(id), [['a', ['n1', 'n2', 'z']], ['a', ['n1', 'n2', 'z']], ['a', ['n1', 'n2', 'z']], ['a', ['n1', 'n2', 'z']], [null, []], [null, []], [null, []], ['baru', []]]),
      ...cek('muat', [m.arah, m.baris.map((x) => [x.mt, x.tambah])], ['muat', [[17900, 17900], [28850, 10950], [51400, 22550]]]),
      ...cek('sama dengan laporan', m.baris.at(-1).mt, lap),
      ...cek('bongkar', [b.arah, b.baris[0].mt, b.warn.some((x) => x.startsWith('Konstanta'))], ['bongkar', 22550, false]),
      ...cek('data kapal berbeda', [g.baris.map((x) => [x.mt, x.tambah]), /LBP 190 dan 180/.test(g.baris[0].salah[0])], [[[null, null], [28850, 28850]], true]),
      ...cek('tidak bertambah berat', [v.baris[1].mt, v.baris[1].salah.length > 0, v.baris[2].tambah], [null, true, 10950]),
      ...cek('salah ketik di ujung', [t.arah, t.baris[0].mt, t.baris[1].mt, t.baris[1].salah.length > 0], ['muat', 17900, null, true]),
      // survei awal yang ada tetapi belum lengkap disebut begitu, bukan "belum ada"; yang dari kegiatan sebelumnya tidak dihitung
      ...cek('sebab kosong', [
        [semua[3]], [semua[3], s('x', 'awal', '2026-02-01T08:00', 'kosong', { awal: { ...isi.kosong, tpc: '', waktu: '2026-02-01T08:00' } })], [semua[3], s('x', 'awal', '', 'kosong')],
        [semua[3], s('x', 'awal', '2025-12-30T08:00', 'kosong', { awal: { ...isi.kosong, tpc: '', waktu: '2025-12-30T08:00' } }), semua[4]],
      ].map((l) => /sudah ada/.test(sebabKosong(l[0], l))), [false, true, true, false]),
      ...cek('survei sendiri kurang', /^Survei ini belum lengkap/.test(sebabKosong(s('y', 'antara', '', 'separuh'), semua)), true),
      ...cek('isi kode cek', ['awal', 'antara', 'akhir', undefined, 'constructor'].map(json), ['awal', 'antara', 'akhir', 'awal', 'awal']),
    ];
  });
  pastikan(!salah.length, salah.join('; '));
  await pg.evaluate(async () => {
    const { db, loadAll, go, S } = window.__app; const { kapal, isi } = window.__antara;
    const s = (id, kondisi, waktu, m) => ({ id, tunggal: true, kondisi, namaKapal: 'MV Uji <b>X</b>', barang: 'Batu Bara', arah: 'muat', tz: 'WIB', kapal: { ...kapal }, awal: { ...isi[m], waktu }, akhir: { waktu: '' }, dibuat: 1, petugas: { nama: 'Andi Uji Coba', nip: '199001012010011001' } });
    for (const x of [s('a', 'awal', '2026-02-01T08:00', 'kosong'), s('n1', 'antara', '2026-02-02T08:00', 'sepertiga'), s('n2', 'akhir', '2026-02-03T08:00', 'separuh')]) await db.put('draft', x);
    await loadAll(); S.saring.mode = 'semua'; S.dataTab = 'survei'; await go('data');
  });
  await pg.setViewportSize({ width: 360, height: 780 });
  // survei kedua diubah menjadi Antara lewat lembar simpannya
  await pg.locator('[data-a=editV][data-id=n2]').click();
  await pg.locator('#dsSimpan, #btnSimpanDs, #btnSimpan').first().waitFor();
  await pg.getByRole('button', { name: /^(Simpan|Perbarui)/ }).last().click();
  await lembar(pg).locator('#fSurvei').waitFor();
  await lembar(pg).locator('.ds-saat label:has([value=antara])').click();
  await foto(pg, 'antara-simpan');
  pastikan(await lembar(pg).locator('.ds-saat').evaluate((x) => x.scrollWidth <= x.clientWidth + 1 && new Set([...x.children].map((y) => Math.round(y.getBoundingClientRect().top))).size === 1), 'tiga pilihan survei tidak muat satu baris di HP');
  await lembar(pg).locator('#ssSimpan').click();
  await pg.locator('[data-a=antaraV][data-id=n2]').waitFor();
  pastikan(await pg.evaluate(() => window.__app.S.survei.find((x) => x.id === 'n2').kondisi) === 'antara', 'penanda Antara tidak tersimpan');
  await foto(pg, 'antara-kartu');
  for (const lebar of [320, 360, 390]) {
    await pg.setViewportSize({ width: lebar, height: 780 }); await pg.waitForTimeout(150);
    const luber = await pg.locator('.ds-item .item-actions').evaluateAll((l) => l.flatMap((x) => { const k = x.getBoundingClientRect(); return [...x.children].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > k.right + 1).map((b) => b.textContent.trim() || b.title); }));
    pastikan(!luber.length, `tombol kartu survei terpotong di ${lebar} px: ${luber.join(', ')}`);
    await foto(pg, `antara-kartu-${lebar}`);
  }
  await pg.setViewportSize({ width: 360, height: 780 });
  // baru ada survei awal: belum bisa dibuat laporan
  await pg.locator('[data-a=lapV][data-id=a]').click();
  await pg.getByText('Kapal ini baru punya satu survei').waitFor();
  await pg.locator('.toast button').last().click();
  await pg.evaluate(async () => {
    const { db, loadAll, go } = window.__app; const { kapal, isi } = window.__antara;
    await db.put('draft', { id: 'z', tunggal: true, kondisi: 'akhir', namaKapal: 'MV Uji <b>X</b>', barang: 'Batu Bara', arah: 'muat', tz: 'WIB', kapal: { ...kapal }, awal: { ...isi.penuh, waktu: '2026-02-04T08:00' }, akhir: { waktu: '' }, dibuat: 1 });
    await loadAll(); await go('data');
  });
  const rekaman = () => pg.evaluate(async () => JSON.stringify(await window.__app.db.all('draft')));
  const semula = await rekaman();
  await pg.locator('[data-a=antaraV][data-id=n1]').click();
  await lembar(pg).locator('.rekap-baris').first().waitFor();
  const teks = await lembar(pg).locator('.sheet-body').innerText();
  pastikan(['17.900.000 KGM', '28.850.000 KGM', '51.400.000 KGM', '+10.950,000 MT', 'MV Uji <b>X</b>'].every((x) => teks.includes(x)), `muatan sementara keliru: ${teks}`);
  pastikan(await lembar(pg).locator('.an-baris .ds-kond').evaluateAll((x) => x.length === 4 && x.every((y) => y.offsetHeight < 32)), 'lencana kondisi terpotong di HP');
  await foto(pg, 'antara-muatan');
  await lembar(pg).locator('.sheet-foot [data-close]').click(); await pg.waitForTimeout(400);
  pastikan(await rekaman() === semula, 'melihat muatan sementara mengubah data');
  // yang perlu diperiksa punya tombol menuju surveinya
  await pg.evaluate(async () => {
    const { db, loadAll, S } = window.__app; const x = structuredClone(S.survei.find((y) => y.id === 'n1'));
    window.__n1 = structuredClone(x); x.kapal.lbp = '180'; await db.put('draft', x); await loadAll();
    (await import('/js/fitur-antara.js')).bukaAntara('n1');
  });
  await lembar(pg).locator('[data-ubah=n1]').waitFor();
  await foto(pg, 'antara-periksa');
  await lembar(pg).locator('[data-ubah=n1]').click();
  await pg.waitForFunction(() => window.__app.S.tab === 'draft' && document.querySelector('#ds-kapal-lbp')?.value === '180');
  await pg.evaluate(async () => { const { db, loadAll, go } = window.__app; await db.put('draft', window.__n1); (await import('/js/fitur-draft.js')).lupakan('n1'); await loadAll(); await go('data'); });
  // displacement tidak sejalan: tombolnya menuju survei yang salah (awal atau antara), langsung di kolom Displacement
  for (const id of ['a', 'n1']) {
    const ada = await pg.evaluate(async (k) => {
      const { S, db, loadAll } = window.__app; const { hasilSurvei, sahSurvei, sah, hasil } = await import('/js/draft.js'); const { susun } = await import('/js/fitur-lapdraft.js');
      const asli = structuredClone(S.survei.find((y) => y.id === k)); window.__asli = asli; const lain = S.survei.find((y) => y.id === (k === 'a' ? 'n1' : 'a'));
      for (const f of [0.6, 0.65, 0.7, 0.75, 0.8, 1.1, 1.15, 1.2, 1.25, 1.3, 1.4]) {
        const x = structuredClone(asli); x.awal.disp = String(Math.round(Number(String(asli.awal.disp).replace(',', '.')) * f)); const rec = susun({}, ...(k === 'a' ? [x, lain] : [lain, x]), { arah: 'muat' });
        if (sahSurvei(x) && hasilSurvei(x).warn.some((w) => /^Displacement/.test(w.p)) && !sah(rec, hasil(rec))) { await db.put('draft', x); await loadAll(); (await import('/js/fitur-antara.js')).bukaAntara('n1'); return true; }
      }
      return false;
    }, id);
    pastikan(ada, `tidak ada displacement janggal untuk uji survei ${id}`);
    const baris = lembar(pg).locator('.an-baris').nth(1);
    await baris.locator('[data-ubah]').first().waitFor();
    pastikan(JSON.stringify(await baris.locator('[data-ubah]').evaluateAll((x) => x.map((y) => [y.dataset.ubah, y.innerText.trim()]))) === JSON.stringify([id === 'a' ? ['a', 'Ubah Survei Awal'] : ['n1', 'Ubah Survei Antara']])
      && (await baris.innerText()).includes(id === 'a' ? 'displacement survei awal' : 'displacement survei antara ini'), `survei yang dicurigai keliru: ${await baris.innerText()}`);
    await foto(pg, `antara-curiga-${id}`);
    await baris.locator('[data-ubah]').click();
    await pg.waitForFunction(() => document.activeElement?.id === 'ds-awal-disp');
    await pg.waitForTimeout(300);
    const kotak = await pg.locator('#ds-awal-disp').boundingBox();
    pastikan(kotak.y > 0 && kotak.y + kotak.height < 780, 'kolom Displacement tidak terlihat');
    await pg.evaluate(async (k) => { const { db, loadAll, go } = window.__app; await db.put('draft', window.__asli); (await import('/js/fitur-draft.js')).lupakan(k); await loadAll(); await go('data'); }, id);
  }
  // laporan: survei antara tidak bisa dipilih, dan muatannya dari survei awal dan akhir
  await pg.locator('[data-a=lapV][data-id=a]').click();
  await lembar(pg).locator('#ldHasil .ds-hasil').waitFor();
  pastikan(JSON.stringify(await lembar(pg).locator('#ld-awal option, #ld-akhir option').evaluateAll((o) => o.map((x) => x.value))) === '["a","z","a","z"]', 'survei antara bisa dipilih untuk laporan');
  pastikan(/51\.400\.000 KGM/.test(await lembar(pg).locator('#ldHasil').innerText()), 'muatan laporan berubah karena survei antara');
  await lembar(pg).locator('.sheet-foot [data-close]').click(); await pg.waitForTimeout(400);
  // survei yang sudah dipakai laporan tidak bisa menjadi Antara
  await pg.evaluate(async () => {
    const { db, loadAll, go, S } = window.__app; const { susun } = await import('/js/fitur-lapdraft.js');
    const [a, z] = ['a', 'z'].map((x) => S.survei.find((y) => y.id === x));
    await db.put('draft', susun({ id: 'lap', arah: 'muat', dibuat: 1 }, a, z, {})); await loadAll(); await go('data');
  });
  await pg.locator('[data-a=editV][data-id=z]').click();
  await pg.locator('#dsSimpan, #btnSimpanDs, #btnSimpan').first().waitFor();
  await pg.getByRole('button', { name: /^(Simpan|Perbarui)/ }).last().click();
  await lembar(pg).locator('.ds-saat label:has([value=antara])').click();
  await lembar(pg).locator('#ssSimpan').click();
  await pg.getByText('Survei ini sudah dipakai di Laporan Berat Muatan').waitFor();
  pastikan(await pg.evaluate(() => window.__app.S.survei.find((x) => x.id === 'z').kondisi) === 'akhir', 'survei yang dipakai laporan berubah menjadi Antara');
  await lembar(pg).locator('.sheet-foot [data-close]').click(); await pg.waitForTimeout(400);
  await pg.evaluate(() => window.__app.go('data'));
  // PDF satu survei menyebut Antara
  await pg.locator('[data-a=pdfV][data-id=n1]').click();
  await lembar(pg).locator('a[download]').waitFor({ timeout: 20000 });
  pastikan(/Laporan Berat Kapal Antara/.test(await lembar(pg).innerText()), 'judul PDF bukan Antara');
  pastikan(teksPdf(await unduhPdf(pg)).includes('SURVEI ANTARA'), 'PDF tidak menyebut SURVEI ANTARA');
  await pg.waitForTimeout(400);
  await pg.setViewportSize({ width: 1366, height: 800 }); await pg.evaluate(() => window.__app.go('data'));
  await pg.locator('main tbody tr', { hasText: 'Antara' }).first().click(); await pg.locator('.btn[data-a=antaraV]').waitFor();
  await foto(pg, 'antara-laptop');
  pastikan(!pg.galat.length, pg.galat.join('; '));
  await ctx.close();
});

// ------------------------------------------------------------------ 3–4. alur utama tanpa akun
let ctxUtama, pg;
/** Halaman baru yang dipakai bersama oleh semua uji di bagian ini. */
async function halamanBersama(nama) {
  mulaiBagian(nama);
  await ctxUtama?.close();
  ctxUtama = null;
  if (aktif()) ({ ctx: ctxUtama, pg } = await halaman({ tanpaAkun: true }));
}
await halamanBersama('alur');

async function isiProfil() {
  await pg.goto(DASAR + '/');
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  await pg.fill('[name=nama]', 'andi uji coba');
  await pg.fill('[name=nip]', '199001012010011001');
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.fill('[name=jabatan]', 'Pemeriksa Bea dan Cukai');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await lembar(pg).locator('.kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await lembar(pg).locator('[data-ok]').click();
  // pengguna baru: tampilan ringkas, dengan jalan menuju petunjuk dan data contoh
  await pg.locator('#btnSimpan').waitFor();
  pastikan(await pg.locator('main.ringkas').count() === 1, 'pengguna baru tidak memakai tampilan ringkas');
  await pg.locator('#btnHelp').click();
  await lembar(pg).locator('[data-b=contoh]').waitFor();
  await lembar(pg).locator('[data-close]').first().click();
  pastikan(await pg.evaluate(() => window.__app.S.calc.tz) === 'WIB', 'zona waktu sounding pertama tidak mengikuti kantor (Aceh, WIB)');
  pastikan(!(await pg.locator('#detailWrap').isVisible()) && !(await pg.locator('#bulatWrap').isVisible()), 'rincian terbuka di tampilan ringkas');
  await foto(pg, 'ringkas');
  pastikan(await pg.locator('.seg-tampil [aria-checked=true]').getAttribute('data-tampil') === 'ringkas', 'pilihan Ringkas tidak ditandai di atas kalkulator');
  await pg.locator('.seg-tampil [data-tampil=lengkap]').click();
  await pg.waitForFunction(() => !document.querySelector('main.ringkas'));
  await pg.locator('#btnPanduanTutup').click();
  await pg.locator('#btnSimpan').waitFor();
}
for (const orangLain of [false, true]) await uji('Pulihkan cadangan di akun baru: nama, NIP, dan kantor tetap wajib, juga setelah dimuat ulang' + (orangLain ? ' (cadangan milik rekan)' : ''), async () => {
  const { ctx, pg: p } = await halaman({ tanpaAkun: true });
  await p.goto(DASAR + '/');
  await p.locator('main input[type=checkbox]').check();
  await p.click('#btnSetuju');
  await p.locator('#fOn').waitFor();
  const cadangan = await p.evaluate(async () => {
    const j = await window.__app.db.exportAll();
    j.data.pegawai = [{ id: 'pgLama', nama: 'Budi Contoh', nip: '', gol: 'III/c', jabatan: 'Pemeriksa', kantorId: '' }];
    j.settings = { ...j.settings, profilId: 'pgLama', onboarded: true };
    return JSON.stringify(j);
  });
  await p.setInputFiles('#fileOn', { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(cadangan) });
  await p.locator('.card .alert.info').waitFor();
  await foto(p, 'pulih-akun-baru');
  await p.reload();
  await p.locator('.card .alert.info').waitFor();
  pastikan(await p.inputValue('[name=nama]') === 'Budi Contoh', 'nama dari cadangan tidak terisi');
  const kirim = () => p.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await kirim();
  pastikan(/18 digit/.test(await p.locator('#nipErr').textContent()), 'NIP kosong diterima');
  if (orangLain) await p.fill('[name=nama]', 'Citra Contoh');
  await p.fill('[name=nip]', '199001012010011001');
  await kirim();
  await p.getByText('Kantor wajib dipilih').first().waitFor();
  pastikan(!(await lembar(p).locator('[data-ok]').count()), 'kantor kosong diterima');
  await p.locator('#fOn [data-kantor]').click();
  await lembar(p).locator('.kt-baris').first().click();
  await kirim();
  await lembar(p).locator('[data-ok]').click();
  await p.locator('#btnSimpan').waitFor();
  const r = await p.evaluate(async () => { const { S } = window.__app; return { n: S.pegawai.length, lama: S.pegawai.find((x) => x.id === 'pgLama'), p: S.pegawai.find((x) => x.id === S.identitas?.id), i: S.identitas, kv: await window.__app.db.kvGet('wajibData') }; });
  pastikan(r.p?.kantorId && r.i?.nip === '199001012010011001' && !r.kv, 'identitas tidak terkunci atau tandanya tertinggal');
  pastikan(r.lama.nama === 'Budi Contoh' && r.n === (orangLain ? 2 : 1) && (r.p.id === 'pgLama') === !orangLain, 'petugas di cadangan tertimpa atau ganda');
  await p.reload();
  await p.locator('#btnSimpan').waitFor();
  pastikan(!p.galat.length, p.galat.join('; '));
  await ctx.close();
}, { di: 'mandiri' });
await uji('Setujui ketentuan dan isi profil petugas', isiProfil, { langkah: true });

await uji('Contoh laporan: tampil saat daftar kosong, PDF bertanda CONTOH, tidak masuk data', async () => {
  await pg.locator('#tabbar button[data-tab=data]').click();
  await pg.locator('#btnContohKosong').click();
  await lembar(pg).locator('#coHitung:not([hidden]) .item-contoh').nth(8).waitFor();
  await foto(pg, 'contoh-sounding');
  // mengetuk kartu langsung membuka PDF di tab baru; lembar "PDF siap" tetap ada sebagai cadangan
  const simpan = async (jenis, i, nama) => {
    const [tab] = await Promise.all([pg.context().waitForEvent('page'), lembar(pg).locator(`[data-contoh=${jenis}]`).nth(i).click()]);
    await tab.close();
    const b = await unduhPdf(pg);
    pastikan(b.toString('latin1').includes('CONTOH - DATA FIKTIF'), `${nama}: tanda CONTOH tidak ada`);
    pastikan(/CNTH[HBDS]-[A-Z2-9]{5}/.test(b.toString('latin1')), `${nama}: kode cek 10 huruf dan angka tidak tercetak`);
    if (process.env.SIMPAN_LAYAR) await writeFile(`${process.env.SIMPAN_LAYAR}/${nama}.pdf`, b);
  };
  // satu contoh untuk tiap jenis isian: tangki darat dan kapal, interpolasi dan fraksi, ullage, air bebas, minyak bumi di udara dan di ruang hampa
  const jenis = await pg.evaluate(async () => (await import('/js/fitur-contoh.js')).dataContoh().sounding.map((s) => [s.input.objek === 'kapal' ? 'kapal' : 'darat', s.input.metode, 'ullageAcuan' in s.input && 'ullage', 'airBebas' in s.input && 'air', 'bsw' in s.input && 'bsw', 'vcf' in s.input && (s.input.udara ? 'udara' : 'hampa'), s.input.tinggiMeja === 0 && 'meja 0', 'atapBerat' in s.input && ('atapAcuan' in s.input ? 'atap di tabel' : 'atap')].filter(Boolean)));
  for (const x of ['darat', 'kapal', 'interpolasi', 'fraksi', 'ullage', 'air', 'bsw', 'udara', 'hampa', 'meja 0', 'atap', 'atap di tabel']) pastikan(jenis.some((j) => j.includes(x)), `contoh Laporan Hitung belum ada untuk: ${x}`);
  for (let i = 0; i < jenis.length; i++) await simpan('sounding', i, `hitung-${i + 1}`);
  await lembar(pg).locator('[data-jenis=coDraft]').click();
  pastikan(await lembar(pg).locator('#coHitung').isHidden() && await lembar(pg).locator('#coDraft').isVisible(), 'jenis laporan yang lama tidak ikut tertutup');
  pastikan(await lembar(pg).locator('.contoh-jenis[aria-expanded=true]').count() === 1, 'kotak jenis laporan yang terpilih harusnya satu');
  await simpan('draft', 4, 'draft-5');
  await simpan('draft', 8, 'draft-9');
  // gambar tiap contoh: yang pertama langsung terbuka, yang lain dibuka dari gambar kecilnya tanpa membuka PDF, dan tidak ada angka yang rusak
  const gambar = lembar(pg).locator('#coDraft [data-gambar]');
  pastikan(await gambar.first().getAttribute('aria-expanded') === 'true' && await lembar(pg).locator('#coDraft .contoh-besar:not([hidden])').count() === 1, 'gambar contoh pertama harusnya langsung terbuka');
  await gambar.nth(7).click();
  await lembar(pg).locator('#coDraft .contoh-besar:not([hidden])', { hasText: 'Trim ke haluan' }).waitFor();
  const rusak = await lembar(pg).evaluate((el) => {
    for (const b of el.querySelectorAll('[data-gambar][aria-expanded=false]')) b.click();
    const kartu = [...el.querySelectorAll('.item-contoh')];
    return { tanpa: kartu.filter((k) => !k.querySelector('.contoh-mini svg') || !k.querySelector('.contoh-besar svg')).length, salah: kartu.filter((k) => /NaN|undefined|Infinity/.test(k.innerHTML)).map((k) => k.querySelector('.contoh-nama').textContent) };
  });
  pastikan(!rusak.tanpa && !rusak.salah.length, `gambar contoh: ${JSON.stringify(rusak)}`);
  await lembar(pg).locator('[data-close]').first().click();
  await pg.locator('#segSub button', { hasText: 'Lap. BA' }).click();
  await pg.locator('#btnContohKosong').click();
  await lembar(pg).locator('#coBa:not([hidden]) [data-contoh=laporan]').nth(5).waitFor();
  await foto(pg, 'contoh-ba');
  for (let i = 0; i < 6; i++) await simpan('laporan', i, `ba-${i + 1}`);
  await lembar(pg).locator('[data-close]').first().click();
  const n = await pg.evaluate(async () => { const { db } = await import('/js/db.js'); return (await db.all('sounding')).length + (await db.all('laporan')).length; });
  pastikan(n === 0, 'contoh ikut tersimpan ke database');
  const salah = await pg.evaluate(async () => {
    const [{ dataContoh }, { hitung }] = await Promise.all([import('/js/fitur-contoh.js'), import('/js/calc.js')]);
    const d = dataContoh();
    const semua = [...d.sounding, ...d.laporan.flatMap((r) => r.pairs.flatMap((p) => [p.awal, p.akhir]))].filter(Boolean);
    return [...semua.flatMap((s) => { const h = hitung(s.input, s.opts); return [...h.err, ...h.warn].map((x) => `${s.noTangki}: ${x}`); }), ...d.laporan.filter((r) => !(r.totalMT > 0)).map((r) => r.noBaPfp)];
  });
  pastikan(!salah.length, salah.join('; '));
  await pg.locator('#segSub [data-t=sounding]').click();
  await pg.locator('#tabbar button[data-tab=panduan]').click();
  await pg.locator('#btnContohLaporan').click();
  await lembar(pg).locator('[data-jenis=coSurvei]').waitFor();
  pastikan(!(await lembar(pg).locator('.contoh-bagian:not([hidden])').count()), 'dari Panduan, keempat jenis harusnya masih tertutup');
  await lembar(pg).locator('[data-close]').first().click();
  await pg.locator('#tabbar button[data-tab=hitung]').click();
});

/** Isi kalkulator lalu simpan sounding lewat lembar Simpan Data Sounding. */
async function simpanSounding({ tinggi, suhu, v1, v2, waktu, pjBaru }) {
  for (let i = 0; i < 3; i++) await pg.fill(`[id="f-t.${i}"]`, String(tinggi[i]));
  for (let i = 0; i < 3; i++) await pg.fill(`[id="f-s.${i}"]`, String(suhu[i]));
  await pg.fill('#f-suhuKalibrasi', '40');
  await pg.fill('#f-tinggiMeja', '200');
  await pg.fill('#f-muai', '0,0000348');
  await pg.fill('#f-v1', String(v1));
  await pg.fill('#f-v2', String(v2));
  await pg.fill('#f-density', '0,9046');
  await pg.locator('#btnSimpan:not([disabled])').click();
  const s = lembar(pg);
  await s.locator('[name=noTangki]').fill('R17-A');
  await s.locator('[name=waktu]').fill(waktu);
  if (pjBaru) {
    await s.locator('#btnTambahPJ').click();
    await lembar(pg).locator('[name=nama]').fill('Bagus Suhardja');
    await lembar(pg).locator('[name=jabatan]').fill('Kepala Gudang');
    await lembar(pg).locator('#btnAddPr').click();
    await lembar(pg).locator('[name=nama]').fill('PT Maju Jaya Uji');
    await lembar(pg).locator('[name=npwp]').fill('0012345678901000');
    await lembar(pg).locator('[name=alamat]').fill('Jl. Pelabuhan No. 1, Dumai');
    // ketukan ganda tidak boleh menyimpan dua kali; tunggu tiap lembar benar-benar tertutup sebelum mengetuk Simpan berikutnya
    await lembar(pg).locator('#btnMSave').evaluate((b) => { b.click(); b.click(); });
    await pg.locator('#sheet-root [name=npwp]').waitFor({ state: 'detached' });
    pastikan(await lembar(pg).locator('select[name=perusahaanId] option', { hasText: 'PT Maju Jaya Uji' }).count() === 1, 'perusahaan tersimpan ganda');
    await lembar(pg).locator('#btnMSave').click();
    await pg.locator('#sheet-root #fMaster').waitFor({ state: 'detached' });
  } else {
    await s.locator('select[name*=enggunaJasa]').selectOption({ index: 1 });
  }
  await lembar(pg).locator('[name=lokasi]').fill('Tangki Timbun PT Maju Jaya Uji');
  await lembar(pg).locator('#btnDoSave').evaluate((b) => { b.click(); b.click(); });
  // setelah tersimpan muncul lembar langkah berikutnya atau kembali ke kalkulator
  await pg.waitForFunction(() => !document.querySelector('#sheet-root [name=noTangki]'));
}

async function duaSounding() {
  await simpanSounding({ tinggi: [12345, 12346, 12345], suhu: [50, 50, 49], v1: 3595150, v2: 3598084, waktu: '2026-12-20T08:00', pjBaru: true });
  if (await lembar(pg).count()) await lembar(pg).locator('[data-close]').first().click();
  await pg.locator('#btnReset').click();
  if (await lembar(pg).locator('[data-ok]').count()) await lembar(pg).locator('[data-ok]').click();
  await simpanSounding({ tinggi: [6451, 6452, 6452], suhu: [40, 40.2, 40.2], v1: 1745243, v2: 1747867, waktu: '2026-12-20T14:00' });
  if (await lembar(pg).count()) await lembar(pg).locator('[data-close]').first().click();
  await pg.locator('#tabbar button[data-tab=data]').click();
  await pg.getByText('R17-A').first().waitFor();
  pastikan(await pg.locator('main [data-a=pdfS]').count() === 2, 'dua sounding belum tampil di daftar');
}
await uji('Simpan sounding awal dan akhir', duaSounding, { langkah: true });

await uji('Saringan tanggal: rentang, jumlah data, dan kembali ke semua tanggal', async () => {
  const kartu = () => pg.locator('main [data-a=pdfS]').count();
  const tgl = (t) => lembar(pg).locator(`[data-tgl="${t}"]`);
  const pakai = lembar(pg).locator('#kalPakai');
  const keDes = async () => { for (let i = 0; i < 60 && !await tgl('2026-12-20').count(); i++) await lembar(pg).locator(`[data-bln="${await pg.evaluate(() => document.querySelector('.kal [data-tgl]').dataset.tgl < '2026-12' ? 1 : -1)}"]`).click(); };
  await pg.locator('[data-saring=rentang]').click();
  await lembar(pg).locator('.kal').waitFor();
  pastikan(await pakai.isDisabled(), 'kalender bisa dipakai sebelum memilih tanggal');
  await lembar(pg).locator('[data-close]').first().click();
  pastikan(await pg.locator('[data-saring=semua]').getAttribute('aria-pressed') === 'true', 'menutup kalender mengubah saringan');
  await pg.locator('[data-saring=rentang]').click();
  await keDes();
  pastikan(await tgl('2026-12-20').locator('i').count() === 1 && await tgl('2026-12-19').locator('i').count() === 0, 'titik data di kalender salah');
  await tgl('2026-12-19').click();
  pastikan(await pakai.isDisabled(), 'rentang tanpa data bisa dipakai');
  await tgl('2026-12-20').click(); // 19–20
  await tgl('2026-12-20').click(); // ketukan ketiga memulai rentang baru
  await tgl('2026-12-18').click(); // urutan terbalik: 18–20
  pastikan(await lembar(pg).locator('.dalam').count() === 3 && await tgl('2026-12-18').evaluate((x) => x.classList.contains('awal')), 'rentang terbalik tidak dibalik');
  await foto(pg, 'kalender');
  pastikan(await pakai.innerText() === 'Tampilkan 2 data', `tombol kalender: ${await pakai.innerText()}`);
  await pakai.click();
  pastikan(await kartu() === 2, `sounding 20 Desember tidak tampil (${await kartu()})`);
  await pg.getByText('2 dari 2 data').waitFor();
  pastikan(/18.+20 Des 2026/.test(await pg.locator('[data-ubah-tgl]').innerText()), 'rentang yang dipakai tidak tertulis');
  await foto(pg, 'saring');
  await pg.locator('[data-ubah-tgl]').click(); // dibuka lagi: rentangnya masih ada, ujungnya bisa diganti sendiri
  await lembar(pg).locator('[data-kotak=dari]').click();
  await tgl('2026-12-20').click();
  await pakai.click();
  pastikan(/^20 Des 2026$/.test((await pg.locator('[data-ubah-tgl]').innerText()).trim()), 'satu hari tidak tertulis sebagai satu tanggal');
  await pg.locator('[data-ubah-tgl]').click();
  await lembar(pg).locator('#kalHapus').click();
  pastikan(await pg.locator('[data-ubah-tgl]').count() === 0 && await pg.locator('[data-saring=semua]').getAttribute('aria-pressed') === 'true', 'Hapus tidak kembali ke Semua');
  await pg.evaluate(() => { Object.assign(window.__app.S.saring, { mode: 'rentang', dari: '2026-12-01', sampai: '2026-12-19' }); window.__app.go('data'); });
  await pg.locator('#btnSemuaTgl').waitFor();
  pastikan(await kartu() === 0, 'sounding di luar rentang tetap tampil');
  await pg.locator('#btnSemuaTgl').click();
  pastikan(await kartu() === 2 && await pg.locator('[data-saring=semua]').getAttribute('aria-pressed') === 'true', 'saringan tidak kembali ke Semua');
  await pg.locator('main [data-a=delS]').first().click();
  await lembar(pg).locator('.tanya-inti').waitFor();
  await foto(pg, 'hapus');
  await lembar(pg).locator('[data-close]').first().click();
  pastikan(await kartu() === 2, 'sounding terhapus padahal dibatalkan');
});

await uji('Lipat semua ikut melipat rincian perhitungan dan pembulatan', async () => {
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  const terbuka = () => pg.evaluate(() => [...document.querySelectorAll('.judul-langkah[aria-expanded=true]')].length + ['#detailWrap', '#bulatWrap'].filter((x) => document.querySelector(x).offsetParent).length);
  await lipatSemua(pg, /^Buka/);
  pastikan(/^Lipat/.test(await lipatSemua(pg)), 'pilihannya bukan Lipat padahal ada yang terbuka');
  await pg.waitForTimeout(400);
  pastikan(await terbuka() === 0, `masih ada ${await terbuka()} bagian terbuka`);
  pastikan(/^Buka/.test(await lipatSemua(pg)), 'pilihannya bukan Buka padahal semua terlipat');
  await pg.waitForTimeout(400);
  pastikan(await terbuka() === 6, `baru ${await terbuka()} dari 6 bagian terbuka`);
  await foto(pg, 'terbuka', true);
});

await uji('Tampilan polos: gambar dan petunjuk hilang, isian, hasil, dan peringatan tetap, pilihannya diingat', async () => {
  const lihat = () => pg.evaluate(() => { const ya = (e) => e.checkVisibility({ visibilityProperty: true });
    return { isian: [...document.querySelectorAll('main .kalk :is(input, select, textarea, .seg button)')].filter((e) => ya(e) && !e.closest('.petunjuk, .hint, .k3, [data-sim-air]')).map((e) => e.id || e.name || e.textContent.trim()).join('|'),
      awas: [...document.querySelectorAll('main .kalk .alert.warn, main .kalk .alert.danger')].filter((e) => ya(e) && !e.closest('.petunjuk, details[data-bantu]')).length,
      gambar: [...document.querySelectorAll('main .kalk :is(.k3 svg, .viz)')].filter(ya).length, petunjuk: [...document.querySelectorAll('main .kalk :is(.petunjuk, .hint)')].filter(ya).length, tinggi: document.querySelector('main').offsetHeight }; });
  const pilih = async (t) => { await pg.locator(`.seg-tampil [data-tampil=${t}]`).click(); await pg.waitForFunction((x) => document.querySelector('main').classList.contains('polos') === (x === 'polos') && !document.querySelector('#sheet-root .sheet-backdrop:not(.tertutup)'), t); await pg.waitForTimeout(300); };
  for (const menu of ['hitung', 'draft']) {
    await pg.locator(`#tabbar button[data-tab=${menu}]`).click();
    await pg.locator(menu === 'hitung' ? '#f-t\\.0' : '#ds-kapal-lbp').waitFor();
    if (menu === 'hitung') await pg.locator('#f-t\\.0').fill('1234');
    const lengkap = await lihat();
    pastikan(lengkap.gambar > 0 && lengkap.petunjuk > 0, `${menu}: tampilan lengkap tidak memuat gambar atau petunjuk`);
    await pilih('polos');
    await pg.waitForFunction(() => [...document.querySelectorAll('main .kalk .viz')].every((e) => !e.checkVisibility()), null, { timeout: 3000 }).catch(() => {}); // kotaknya menutup dengan animasi
    const polos = await lihat();
    pastikan(polos.gambar === 0 && polos.petunjuk === 0, `${menu}: masih ada ${polos.gambar} gambar dan ${polos.petunjuk} petunjuk`);
    pastikan(polos.isian === lengkap.isian, `${menu}: isian berubah\n${lengkap.isian}\n${polos.isian}`);
    pastikan(polos.awas === lengkap.awas, `${menu}: peringatan ${lengkap.awas} menjadi ${polos.awas}`);
    pastikan(polos.tinggi < lengkap.tinggi * 0.8, `${menu}: tidak lebih pendek (${lengkap.tinggi} menjadi ${polos.tinggi})`);
    if (menu === 'draft') { // kemiringan kapal tetap disebut, tanpa gambar dan keterangannya
      pastikan(!(await pg.locator('#dsKet').isVisible()), 'kotak kosong bekas gambar kapal masih tampil');
      const baca = async (ki, ka) => { for (const x of ['haluan', 'tengah', 'buritan']) { await pg.locator(`#ds-awal-${x}Ki`).fill(ki); await pg.locator(`#ds-awal-${x}Ka`).fill(ka); } };
      await baca('5,00', '5,00');
      pastikan(!(await pg.locator('#dsKet').isVisible()), 'kapal yang rata tidak perlu kalimat');
      await baca('5,00', '5,05');
      await pg.locator('#dsKet > .miring').waitFor();
      pastikan(/miring ke kanan/i.test(await pg.locator('#dsKet').innerText()) && await pg.locator('#dsKet > :visible').count() === 1 && !(await pg.locator('#dsKapal3d').isVisible()), 'kalimat kapal miring tidak tampil sendirian');
    }
    pastikan(await pg.locator('.seg-tampil .active').getAttribute('data-tampil') === 'polos', `${menu}: pilihan Polos tidak ditandai`);
    const atas = () => pg.evaluate(() => [...document.querySelectorAll('.atur-ringkas :is(.lk-ket, .lk-mulai, .lk-singkat)')].filter((e) => e.checkVisibility()).map((e) => e.dataset.ket || e.className.split(' ').pop()).join('|'));
    pastikan(await atas() === 'polos', `${menu}: bagian atas Polos memuat ${await atas()}`);
    await pilih('ringkas');
    pastikan(await atas() === 'ringkas|lk-singkat', `${menu}: bagian atas Ringkas memuat ${await atas()}`);
    await pilih('lengkap');
    pastikan(await atas() === 'lengkap|lk-mulai', `${menu}: bagian atas Lengkap memuat ${await atas()}`);
    await pilih('polos');
    await foto(pg, `polos-${menu}`, true);
    if (menu === 'draft') for (const x of ['haluan', 'tengah', 'buritan']) for (const s of ['Ki', 'Ka']) await pg.locator(`#ds-awal-${x}${s}`).fill('');
    if (menu === 'hitung') { // diingat sesudah dimuat ulang, dan sama dengan pilihan di Setelan
      pastikan(await pg.locator('#f-t\\.0').inputValue() === '1234', 'isian hilang saat tampilan diganti');
      await pg.reload();
      await pg.locator('#btnSimpan').waitFor();
      await pg.waitForFunction(() => document.querySelector('main.polos'));
      await pg.locator('#tabbar button[data-tab=setelan]').click();
      await pg.waitForFunction(() => document.querySelector('#segTampilan .active')?.dataset.v === 'polos');
      await pg.locator('#tabbar button[data-tab=hitung]').click();
    }
    await pg.locator('.kalk-alat .alat-kecil button', { hasText: 'Bantuan' }).click(); // Bantuan tidak lagi memuat pilihan tampilan
    await lembar(pg).locator('.pilih-bantuan').waitFor();
    pastikan(await lembar(pg).locator('[data-tampil]').count() === 0, `${menu}: pilihan tampilan masih di lembar Bantuan`);
    await lembar(pg).locator('[data-close]').first().click();
    await pilih('lengkap');
    await pg.waitForFunction(() => !document.querySelector('main.polos') && !document.querySelector('main.ringkas'));
  }
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  await pg.locator('#f-t\\.0').fill('');
});

await uji('Mode edit dan data contoh: bilah penanda tetap terlihat saat digulir, Batal bertanya bila ada perubahan', async () => {
  const menempel = async (nama) => {
    await pg.waitForTimeout(500); // animasi pindah menu selesai
    await lipatSemua(pg, /^Buka/);
    await pg.waitForTimeout(500);
    await pg.evaluate(() => window.scrollTo(0, 600));
    await pg.waitForTimeout(200);
    const jarak = await pg.evaluate(() => { const b = document.querySelector('.mode-bar').getBoundingClientRect(); return [scrollY > 150, Math.abs(b.top - document.querySelector('.topbar').getBoundingClientRect().bottom)]; });
    pastikan(jarak[0] && jarak[1] <= 1, `bilah ${nama} tidak menempel: ${jarak} ${await pg.evaluate(() => [scrollY, document.body.scrollHeight])}`);
  };
  await pg.locator('#tabbar button[data-tab=data]').click();
  const semula = await pg.evaluate(() => import('/js/app.js').then((m) => JSON.stringify(m.S.sounding)));
  await pg.locator('main [data-a=editS]').first().click();
  await pg.locator('.mode-bar.edit').waitFor();
  await menempel('edit');
  pastikan(await pg.locator('.resultbar .r-value').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), 'angka hasil terpotong tombol Simpan Perubahan');
  await foto(pg, 'mode-edit');
  await pg.getByRole('button', { name: 'Simpan Perubahan' }).waitFor();
  for (const k of ['t.1', 't.2', 's.1']) await pg.locator(`[id="f-${k}"]`).fill(''); // larik t dan s tidak boleh ikut mengubah data tersimpan
  await pg.locator('#btnBatalEdit').click();
  await lembar(pg).getByRole('button', { name: 'Lanjut mengedit' }).click();
  await pg.locator('.mode-bar.edit').waitFor();
  await pg.locator('#btnBatalEdit').click();
  await lembar(pg).getByRole('button', { name: 'Buang', exact: true }).click();
  await pg.locator('.mode-bar').waitFor({ state: 'detached' });
  pastikan(await pg.evaluate(() => import('/js/app.js').then((m) => JSON.stringify(m.S.sounding))) === semula, 'data tersimpan berubah setelah Batal');
  await pg.locator('#list').waitFor(); // Batal kembali ke Laporan, tempat Edit ditekan
  await pg.evaluate(() => window.__app.go('hitung'));
  await isiDataContoh(pg, '#btnHelp');
  await pg.locator('.mode-bar.contoh').waitFor();
  await menempel('contoh');
  pastikan(!(await pg.locator('#btnSimpan').isVisible()), 'tombol Simpan tampil di data contoh');
  pastikan(/Bila tinggi salah 1 mm\s*hasil berubah\s*± \d+ KGM/.test(await pg.locator('#peka').innerText()) && (await pg.locator('#peka').innerText()).includes('Bila suhu salah 1 °C'), `uji peka tidak tampil: ${await pg.locator('#peka').innerText()}`);
  pastikan(await pg.locator('#detail').innerText().then((t) => t.includes('Cairan 12.346 mm + meja 200 mm') && t.includes('× 0,9046')), 'Rincian Perhitungan tidak memuat angka asalnya');
  for (const [tombol, isi] of [['#btnDetail', '#detailWrap'], ['#btnBulat', '#bulatWrap']]) {
    const semula = await pg.locator(isi).isVisible();
    await ketukPanah(pg, tombol);
    pastikan(await pg.locator(isi).isVisible() !== semula, `ketukan di panah ${tombol} tidak membuka atau menutup kartunya`);
    await ketukPanah(pg, tombol);
    pastikan(await pg.locator(isi).isVisible() === semula, `ketukan kedua di panah ${tombol} tidak mengembalikan kartunya`);
  }
  await foto(pg, 'mode-contoh');
  await pg.setViewportSize({ width: 340, height: 844 });
  await pg.waitForTimeout(300);
  const potong = await pg.evaluate(() => [...document.querySelectorAll('main input.input')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.id));
  await pg.setViewportSize({ width: 390, height: 844 });
  pastikan(!potong.length, `angka terpotong di layar 340 px: ${potong}`);
  await pg.locator('#btnContohSelesai').click();
  await pg.locator('.mode-bar').waitFor({ state: 'detached' });
});

await uji('Laporan Hitung hanya memuat bacaan tinggi dan suhu yang diisi', async () => {
  const hasil = await pg.evaluate(async () => {
    const { hitung, DEFAULT_OPTS } = await import('/js/calc.js'); const { pdfLaporanHitung } = await import('/js/reports.js'); const { htmlRincianBulat } = await import('/js/pembulatan.js');
    const satu = async (tinggi, suhu) => {
      const input = { metode: 'interpolasi', tinggi, suhu, suhuKalibrasi: 30, tinggiMeja: 0, muai: 0.0000348, v1: 1000000, v2: 1001000, density: 0.9 };
      const h = hitung(input);
      const doc = await pdfLaporanHitung({ id: 'x', noTangki: 'R1', waktu: '2026-01-10T08:00', tz: 'WIB', input, hasil: h, pegawai: { nama: 'Uji', nip: '199001012010011001' } });
      return { pdf: btoa(Array.from(doc.output(), (x) => String.fromCharCode(x)).join('')), bulat: htmlRincianBulat(input, h, DEFAULT_OPTS) };
    };
    return Promise.all([satu([5001, NaN, NaN], [NaN, 50, NaN]), satu([5001, 5002, NaN], [50, 51, NaN]), satu([5001, 5002, 5001], [50, 51, 52])]);
  });
  const kata = ['Simplo', 'Duplo', 'Triplo', 'Atas', 'Tengah', 'Bawah', 'Rata-rata'];
  const ada = hasil.map(({ pdf }) => { const t = Buffer.from(pdf, 'base64').toString('latin1'); return kata.filter((k) => t.includes(`(${k})`)).join(' '); });
  if (process.env.SIMPAN_LAYAR) for (const [n, h] of hasil.entries()) await writeFile(`${process.env.SIMPAN_LAYAR}/bacaan-${n + 1}.pdf`, Buffer.from(h.pdf, 'base64'));
  pastikan(ada[0] === '' && ada[1] === 'Simplo Duplo Atas Tengah Rata-rata' && ada[2] === kata.join(' '), `bacaan di laporan keliru: ${JSON.stringify(ada)}`);
  pastikan(!/rata-rata<|simplo|÷ 1 =/.test(hasil[0].bulat) && hasil[2].bulat.includes('(simplo + duplo + triplo)'), 'rincian pembulatan satu bacaan masih menyebut rata-rata');
});

await uji('Duplo-triplo dan suhu tengah-bawah selalu tampil tetapi boleh kosong', async () => {
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  const kol = (k) => pg.locator(`[id="f-${k}"]`);
  for (const k of ['t.0', 't.1', 't.2', 's.0', 's.1', 's.2']) pastikan(await kol(k).isVisible(), `kolom ${k} tidak tampil`);
  for (const [k, v] of Object.entries({ 't.0': '12345', 's.0': '50', suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348', v1: '3595150', v2: '3598084', density: '0,9046' })) await kol(k).fill(v);
  await pg.locator('#btnSimpan:not([disabled])').waitFor();
  pastikan(await pg.locator('.langkah.selesai[data-l="1"]').count() === 1, 'satu bacaan belum dianggap selesai');
  pastikan(!/simplo|3 kali/i.test(await pg.locator('main .alert').allInnerTexts().then((x) => x.join())), 'satu bacaan masih diperingatkan');
  await kol('t.1').fill('12349');
  pastikan(/12\.347 mm/.test(await pg.locator('#avgT').innerText()), 'duplo tidak ikut dirata-rata');
  // berpindah ke ullage lalu kembali tidak menghapus bacaan
  await pg.locator('#segUkur [data-v=ullage]').click();
  pastikan(await kol('t.0').inputValue() === '' && await kol('t.1').inputValue() === '', 'bacaan tinggi terbawa menjadi ullage');
  await pg.locator('#segUkur [data-v=tinggi]').click();
  pastikan(await kol('t.0').inputValue() === '12345' && await kol('t.1').inputValue() === '12349', 'bacaan tinggi hilang setelah melihat ullage');
  for (const k of ['t.0', 't.1', 's.0', 'suhuKalibrasi', 'tinggiMeja', 'muai', 'v1', 'v2', 'density']) await kol(k).fill('');
});

await uji('Tangki kapal: hitung dengan trim, simpan, tidak ditawarkan di Laporan BA', async () => {
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  await pg.locator('#segObjek [data-o=kapal]').click();
  for (const [k, v] of Object.entries({ 't.0': '2345', 't.1': '2346', 't.2': '2345', 's.0': '29', 's.1': '29', 's.2': '28', koreksiTrim: '12', v1: '215150', v2: '216084', density: '1,025' })) await pg.fill(`[id="f-${k}"]`, v);
  await pg.locator('#f-koreksiTrim ~ .isi-tanda, .isi-tanda:has(+ #f-koreksiTrim)').click();
  await pg.locator('#btnSimpan:not([disabled])').click();
  const s = lembar(pg);
  await s.locator('[name=namaKapal]').fill('MT Uji Coba');
  await s.locator('[name=noTangki]').fill('WBT 1P');
  // tombol isi tangki menyimpan kata Indonesianya, walau layarnya berbahasa lain
  const bahasa = (b) => pg.evaluate((x) => import('/js/bahasa.js').then((m) => m.setBahasa(x)), b);
  await bahasa('zh');
  await s.locator('#chipIsi button', { hasText: '压载水' }).click();
  pastikan(await s.locator('[name=isiTangki]').inputValue() === 'Air ballast', 'tombol isi tangki menyimpan tulisan terjemahan');
  await bahasa('id');
  await s.locator('[name=waktu]').fill('2026-12-20T09:00');
  await s.locator('select[name=penggunaJasaId]').selectOption({ index: 1 });
  await s.locator('[name=lokasi]').fill('Dermaga uji');
  await s.locator('#btnDoSave').click();
  await pg.waitForFunction(() => !document.querySelector('#sheet-root [name=noTangki]'));
  if (await lembar(pg).count()) await lembar(pg).locator('[data-close]').first().click();
  await pg.locator('#tabbar button[data-tab=data]').click();
  await pg.getByText('220.816 KGM').first().waitFor();
  await pg.locator('#segSub button', { hasText: 'Lap. BA' }).click();
  await pg.locator('.fab').click();
  await pg.locator('select[data-p=awalId]').first().waitFor();
  const opsi = await pg.locator('select[data-p=awalId]').first().innerText();
  pastikan(opsi.includes('R17-A') && !opsi.includes('WBT'), 'sounding kapal ditawarkan di Laporan BA');
  await pg.locator('#btnLapBatal').click();
  if (await lembar(pg).locator('[data-ok]').count()) await lembar(pg).locator('[data-ok]').click();
  await pg.locator('#segSub [data-t=sounding]').click();
  await pg.locator('main [data-a=pdfS]').first().waitFor();
});

await uji('Cetak Laporan Hitung (PDF)', async () => {
  await pg.locator('main [data-a=pdfS]').first().click();
  await unduhPdf(pg);
});


await uji('Angka di PDF Laporan Hitung sama dengan angka di layar', async () => {
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  const sebelum = await pg.evaluate(() => window.__app.S.sounding.map((s) => s.id));
  const tangki = { suhuKalibrasi: '28', tinggiMeja: '200', muai: '0,0000348' };
  const minyak = { density: '0,8517', vcf: '0,9835', bsw: '0,5', airBebas: '512,5' };
  const kasus = [
    ['interpolasi', {}, { 't.0': '12345', 't.1': '12347', 't.2': '12346', 's.0': '50', 's.1': '49,5', 's.2': '49', ...tangki, v1: '3595150', v2: '3598084,5', density: '0,9046' }],
    ['fraksi', { metode: 'fraksi' }, { 't.0': '8123', 's.0': '45,3', ...tangki, v1: '1654210', vFraksi: '600,3', density: '0,8921' }],
    ['tepat di baris, tanpa V2', { metode: 'interpolasi' }, { 't.0': '12340', 's.0': '47,2', ...tangki, v1: '3595150', density: '0,9046' }],
    ['ullage dan minyak bumi', { ukur: 'ullage', cairan: 'minyak' }, { ullageAcuan: '15000', 't.0': '6843', 's.0': '35', ...tangki, v1: '1308490', v2: '1310029', ...minyak }],
    ['atap apung, tabel belum dikoreksi', { ukur: 'tinggi', cairan: 'umum' }, { 't.0': '12345', 's.0': '35', ...tangki, v1: '5000000', v2: '5005000', density: '0,8012', atapBerat: '120000' }],
    ['atap apung, minyak bumi, tabel sudah dikoreksi', { cairan: 'minyak' }, { 't.0': '12345', 's.0': '35', ...tangki, v1: '5000000', v2: '5005000', ...minyak, atapBerat: '120000', atapAcuan: '0,75' }],
    ['tangki kapal', { objek: 'kapal', ukur: 'tinggi', cairan: 'umum' }, { 't.0': '2345', 't.1': '2347', 's.0': '29', koreksiTrim: '-12', v1: '215150', v2: '216084', density: '1,025' }],
  ];
  const tombol = { metode: ['#segMetode', 'm'], ukur: ['#segUkur', 'v'], cairan: ['#segCairan', 'v'], objek: ['#segObjek', 'o'] };
  const beda = [];
  try {
    for (const [n, [nama, pilih, isi]] of kasus.entries()) {
      await pg.evaluate(async () => { const { S, go } = window.__app; const { newCalc } = await import('/js/app.js'); S.editId = null; S.calc = newCalc(); await go('data'); await go('hitung'); });
      for (const [k, v] of Object.entries(pilih)) await pg.locator(`${tombol[k][0]} [data-${tombol[k][1]}=${v}]`).click();
      if (isi.atapBerat) { await pg.locator('#atapLipat summary').click(); if (isi.atapAcuan) await pg.locator('#segAtap [data-v=sudah]').click(); }
      if (isi.airBebas) await pg.locator('.lain-lipat:has(#f-airBebas) summary').click();
      for (const [k, v] of Object.entries(isi)) await pg.fill(`[id="f-${k}"]`, v);
      await pg.locator('#btnSimpan:not([disabled])').waitFor();
      const layar = await pg.evaluate(() => ({
        baris: [...document.querySelectorAll('#detail tr')].map((r) => [r.cells[0].firstChild.textContent.trim(), r.cells[1].textContent.trim()]),
        kgm: document.querySelector('#rVal').textContent.trim(), sub: document.querySelector('#rSub').textContent.trim(), tinggi: document.querySelector('#avgT').textContent.trim(), suhu: document.querySelector('#avgS').textContent.trim(),
      }));
      await pg.locator('#btnSimpan').click();
      const s = lembar(pg);
      if (pilih.objek === 'kapal') { await s.locator('[name=namaKapal]').fill('MT Uji Angka'); await s.locator('#chipIsi button').first().click(); }
      await s.locator('[name=noTangki]').fill(`PDF-${n}`);
      await s.locator('[name=waktu]').fill(`2026-12-19T0${n}:00`);
      await s.locator('select[name=penggunaJasaId]').selectOption({ index: 1 });
      await s.locator('[name=lokasi]').fill('Lokasi Uji');
      if (await s.locator('[name=simpanTangki]').count()) await s.locator('[name=simpanTangki]').evaluate((x) => { x.checked = false; });
      await s.locator('#btnDoSave').click();
      await pg.waitForFunction(() => !document.querySelector('#sheet-root [name=noTangki]'));
      if (await lembar(pg).count()) await lembar(pg).locator('[data-close]').first().click();
      await pg.evaluate(() => { const { S, go } = window.__app; S.dataTab = 'sounding'; S.q = ''; return go('data'); });
      const kartu = pg.locator('#list .item', { hasText: `PDF-${n}` });
      const diKartu = (await kartu.locator('.item-value').innerText()).split('\n')[0].trim();
      await kartu.locator('[data-a=pdfS]').click();
      const t = teksPdf(await unduhPdf(pg));
      // huruf bawaan PDF tidak punya tanda minus (−), jadi ditulis dengan tanda hubung
      const sama = (apa, dapat, harus) => { if (dapat !== String(harus).replaceAll('−', '-')) beda.push(`${nama}, ${apa}: PDF "${dapat}", layar "${harus}"`); };
      // tahap di PDF ditulis: nomor, nama, cara hitung, hasil
      const tahap = new Map(t.flatMap((x, i) => (/^\d+\.$/.test(x) ? [[t[i + 1], t[i + 3]]] : [])));
      const baris = layar.baris.filter(([l]) => l !== 'Hasil akhir');
      pastikan(baris.length >= 4 && tahap.size === baris.length, `${nama}: ${baris.length} tahap di layar, ${tahap.size} di PDF`);
      for (const [l, v] of baris) sama(l, tahap.get(l), v);
      const akhir = t.find((x) => /MT {2}\(.*KGM\)$/.test(x)) || '';
      sama('KGM', /\((.*)\)/.exec(akhir)?.[1], layar.kgm); sama('MT', akhir.split('  ')[0], layar.sub.split(' · ')[0]); sama('KGM di kartu', diKartu, layar.kgm);
      // yang diketik: di PDF nilainya tepat sesudah nama barisnya, dengan pemisah ribuan
      const ribu = (v) => { const [a, b] = v.split(','); return a.replace(/\B(?=(\d{3})+$)/g, '.') + (b ? `,${b}` : ''); };
      const isian = (awalan, k, u) => { if (isi[k] !== undefined) sama(k, t[t.findIndex((x) => x.startsWith(awalan)) + 1], `${ribu(isi[k])}${u}`); };
      for (const [a, k, u] of [['Suhu Kalibrasi Tangki', 'suhuKalibrasi', ' °C'], ['Tinggi Meja Ukur', 'tinggiMeja', ' mm'], ['Koefisien Muai Tangki', 'muai', ' per °C'], ['Koreksi Trim/List', 'koreksiTrim', ' mm'], ['Tabel Fraksi', 'vFraksi', ' L'],
        [pilih.cairan === 'minyak' ? 'Density 15' : 'Density Cairan', 'density', ' MT/KL'], ['Tinggi Acuan', 'ullageAcuan', ' mm'], ['Volume Air Bebas', 'airBebas', ' L'], ['Berat Atap Apung', 'atapBerat', ' kg'], ['Density Acuan Atap', 'atapAcuan', ' kg/L'], ['VCF', 'vcf', ''], ['BSW', 'bsw', '%']]) isian(a, k, u);
      const tabel = t.flatMap((x, i) => (/^Tabel \d+,\d\d m$/.test(x) ? [t[i + 1]] : []));
      sama('V1', tabel[0], `${ribu(isi.v1)} L`);
      if (pilih.metode !== 'fraksi') sama('V2', tabel[1], isi.v2 ? `${ribu(isi.v2)} L` : 'Tidak dipakai (sisa 0 mm)');
      pastikan(!t.some((x) => /NaN|undefined/.test(x)), `${nama}: PDF memuat NaN`);
      if (pilih.ukur !== 'ullage' && isi['t.1']) sama('tinggi rata-rata', `${t[t.indexOf('Tinggi Cairan (mm)') + 1 + 2 * (isi['t.2'] ? 4 : 3) - 1]} mm`, layar.tinggi);
      if (isi['s.1']) sama('suhu rata-rata', `${t[t.indexOf('Suhu Cairan (°C)') + 8]} °C`, layar.suhu);
    }
  } finally {
    await pg.evaluate(async (ada) => { const { S, db, loadAll, go } = window.__app; const { newCalc } = await import('/js/app.js'); for (const s of S.sounding) if (!ada.includes(s.id)) await db.del('sounding', s.id); await loadAll(); S.calc = newCalc(); S.dataTab = 'sounding'; await go('hitung'); await go('data'); }, sebelum);
  }
  pastikan(!beda.length, beda.join(' | '));
});

await uji('Pengambilan Contoh: rencana, catatan, bertahan saat sounding diubah, ikut terisi di Laporan BA', async () => {
  const pagi = await pg.evaluate(() => window.__app.S.sounding.find((s) => s.noTangki === 'R17-A' && s.waktu.endsWith('T08:00'))?.id);
  pastikan(pagi, 'sounding pukul 08.00 tidak ada');
  const rekaman = () => pg.evaluate((id) => window.__app.db.get('sounding', id), pagi);
  const buka = async () => { await pg.locator(`#list [data-a=contohS][data-id="${pagi}"]`).click(); await lembar(pg).locator('#fContoh').waitFor(); };
  const awal = await rekaman();
  await buka();
  const h = awal.hasil.tinggiTerkoreksiMm;
  const angka = (x) => Math.round(x).toLocaleString('id-ID');
  const gambar = await lembar(pg).locator('.lc-tangki .bs').allTextContents();
  pastikan(gambar.join() === [0.1, 0.5, 0.9].map((x) => `${angka(h * x)} mm`).join(), `kedalaman titik keliru: ${gambar}`);
  await foto(pg, 'lembar-rencana');
  // isian yang belum disimpan tidak hilang saat lembarnya tertutup
  await lembar(pg).locator('#lc-lab').fill('500');
  await lembar(pg).locator('[data-close]').first().click();
  await buka();
  pastikan(await lembar(pg).locator('#lc-lab').inputValue() === '500', 'isian Pengambilan Contoh hilang setelah ditutup');
  pastikan(/1\.500 mL/.test(await lembar(pg).locator('.lc-total').innerText()), 'jumlah volume tidak mengikuti isian');
  await lembar(pg).locator('#lcLanjut').click();
  await lembar(pg).locator('#lcSimpan').click();
  pastikan(await lembar(pg).locator('#fContoh').count() === 1 && !(await rekaman()).contoh, 'lembar tersimpan tanpa waktu pengambilan');
  await lembar(pg).locator('[name=waktu]').fill('2026-12-20T09:40');
  await lembar(pg).locator('[name=segelLab]').fill('cth-1');
  await lembar(pg).locator('[name=segelArsip]').fill('CTH-1');
  await lembar(pg).locator('#lcSimpan').click();
  pastikan(await lembar(pg).locator('#fContoh').count() === 1 && !(await rekaman()).contoh, 'segel uji lab dan arsip yang sama diterima');
  await lembar(pg).locator('[name=segelArsip]').fill('<b>CTH-2');
  await foto(pg, 'lembar-catatan');
  await lembar(pg).locator('#lcSimpan').click();
  await pg.locator(`#list .lc-ada[data-id="${pagi}"]`).waitFor();
  const isi = await rekaman();
  pastikan(isi.contoh.lab === 500 && isi.contoh.arsip === 1000 && isi.contoh.segelLab === 'CTH-1', `isi lembar keliru: ${JSON.stringify(isi.contoh)}`);
  const { contoh, _ubah, ...sisa } = isi; const { _ubah: u0, ...semula } = awal;
  pastikan(JSON.stringify(sisa) === JSON.stringify(semula) && _ubah > u0, 'menyimpan lembar mengubah data sounding lainnya');
  // mengubah sounding tidak menghapus lembarnya
  await pg.locator(`#list [data-a=editS][data-id="${pagi}"]`).click();
  await pg.locator('#btnSimpan:not([disabled])').click();
  await lembar(pg).locator('#fCatatan').fill('Diperiksa ulang');
  await lembar(pg).locator('#btnDoSave').click();
  await pg.locator(`#list .lc-ada[data-id="${pagi}"]`).waitFor();
  const ubah = await rekaman();
  pastikan(ubah.catatan === 'Diperiksa ulang' && JSON.stringify(ubah.contoh) === JSON.stringify(contoh), 'Pengambilan Contoh hilang saat sounding diubah');
  // form BA: terisi sendiri, tidak menimpa ketikan, dan kembali ke isian awal bila tangkinya dilepas
  await pg.locator('#segSub button', { hasText: 'Lap. BA' }).click();
  await pg.locator('.fab').click();
  const jumlah = pg.locator('#fLap [name=jumlahContoh]');
  const pilih = pg.locator('select[data-p=awalId]').first();
  await pilih.selectOption(pagi);
  pastikan(await jumlah.inputValue() === '1 botol @ 500 ml', `Jumlah Contoh tidak terisi: ${await jumlah.inputValue()}`);
  pastikan((await pg.locator('#lapLembar').innerText()).includes('Segel CTH-1, <B>CTH-2'), 'baris Pengambilan Contoh di BA keliru');
  await foto(pg, 'ba-lembar');
  await pilih.selectOption('');
  pastikan(await jumlah.inputValue() === '1 botol @ 1.000 ml', 'jumlah dari tangki yang dilepas masih terbawa');
  await jumlah.fill('3 botol @ 250 ml');
  await pilih.selectOption(pagi);
  pastikan(await jumlah.inputValue() === '3 botol @ 250 ml', 'jumlah yang diketik sendiri tertimpa');
  await pg.locator('#hintJumlah [data-isi]').click();
  pastikan(await jumlah.inputValue() === '1 botol @ 500 ml', 'saran jumlah dari Pengambilan Contoh tidak dipakai');
  // hapus lembar langsung dari form BA
  await pg.locator('#lapLembar [data-lembar]').click();
  await lembar(pg).locator('#lcHapus').click();
  await lembar(pg).locator('[data-ok]').click();
  await pg.getByText('Belum diisi. Ketuk untuk melihat rencananya.').waitFor();
  pastikan(!('contoh' in await rekaman()) && await jumlah.inputValue() === '1 botol @ 1.000 ml', 'Pengambilan Contoh yang dihapus masih terpakai');
  await pg.locator('#btnLapBatal').click();
  await lembar(pg).locator('[data-ok]').click();
  await pg.locator('#segSub [data-t=sounding]').click();
  await pg.locator('main [data-a=pdfS]').first().waitFor();
});

await uji('Buat Laporan BA dan cetak PDF', async () => {
  await pg.locator('#segSub button', { hasText: 'Lap. BA' }).click();
  await pg.locator('.fab').click();
  await pg.locator('#fLap').waitFor();
  if (!(await pg.locator('select[data-p=awalId]').count())) await pg.click('#btnAddPair');
  // sounding awal = pukul 08.00 (isi lebih banyak), akhir = pukul 14.00
  for (const [p, jam] of [['awalId', '08.00'], ['akhirId', '14.00']]) {
    const sel = pg.locator(`select[data-p=${p}]`).first();
    const nilai = await sel.locator('option').evaluateAll((o, j) => o.find((x) => x.textContent.includes(j))?.value, jam);
    pastikan(nilai, `pilihan sounding ${jam} tidak ada`);
    await sel.selectOption(nilai);
  }
  await pg.locator('.pair-result b').first().waitFor();
  for (const [k, v] of [['produk', 'RBD Palm Olein'], ['bentuk', 'Cair, kuning jernih'], ['sarkut', 'MT Uji V/1'], ['jumlahContoh', '1 botol @ 1.000 ml'],
    ['noBaPfp', 'BA-1/UJI/2026'], ['noBaPcb', 'BA-2/UJI/2026'], ['form3d', '000123/KPU.01/2026/UJI-COBA']]) {
    const el = pg.locator(`#fLap [name=${k}]`);
    if (await el.count() && await el.isEditable()) await el.fill(v);
  }
  if (process.env.DEBUG_BA) console.log(await pg.evaluate(() => [...document.querySelectorAll('#fLap input, #fLap select, #fLap textarea, button')].map((x) => `${x.id}/${x.name}/${x.type}/${x.required ? 'W' : ''}:${(x.value || x.innerText || '').slice(0, 18)}`).join('\n')));
  await pg.click('#btnLapSimpan');
  // pertama kali: buat PIN (6 angka, dua kali)
  const pin = lembar(pg).locator('input');
  await pin.first().waitFor();
  await pin.nth(0).fill('739154');
  await pin.nth(1).fill('739154');
  await lembar(pg).getByRole('button', { name: 'Simpan PIN' }).click();
  await pg.waitForTimeout(800);
  if (await lembar(pg).locator('[data-ok]').count()) await lembar(pg).locator('[data-ok]').click();
  await pg.locator('main [data-a=pdfL]').first().waitFor();
  const kartuBa = (await pg.locator('#list .item .item-value').first().innerText()).split('\n')[0].trim();
  const simpananBa = await pg.evaluate(() => { const [p] = window.__app.S.laporan[0].pairs; return [p.awalId, p.akhirId]; });
  await pg.locator('main [data-a=pdfL]').first().click();
  const isiBa = teksPdf(await unduhPdf(pg));
  // angka di BA sama dengan kartu Laporan BA dan kedua kartu sounding-nya
  pastikan(isiBa.some((x) => x.endsWith(`(${kartuBa})`)), `jumlah barang di PDF BA tidak sama dengan layar (${kartuBa})`);
  await pg.locator('#segSub [data-t=sounding]').click();
  for (const id of simpananBa) {
    const krt = pg.locator(`#list .item[data-id="${id}"]`);
    const berat = (await krt.locator('.item-value').innerText()).split('\n')[0].trim(); const ukur = await krt.innerText();
    pastikan(isiBa.some((x) => x.endsWith(`(${berat})`)), `sounding ${berat} di layar tidak ada di PDF BA`);
    const [, tinggi, suhu] = /([\d.]+) mm\s*([\d,]+) °C/.exec(ukur) || [];
    pastikan(tinggi && isiBa.includes(`${tinggi} mm`) && isiBa.some((x) => x === `${suhu.replace(/,0$/, '')} °C`), `tinggi ${tinggi} mm atau suhu ${suhu} °C di layar tidak ada di PDF BA`);
  }
  await pg.locator('#segSub button', { hasText: 'Lap. BA' }).click();
});

await uji('Pengguna jasa dan lokasi boleh menyusul: sounding tersimpan tanpa keduanya, wajib di Laporan BA', async () => {
  const ada = await pg.evaluate(() => { const { S } = window.__app; return { sounding: S.sounding.map((s) => s.id), laporan: S.laporan.map((r) => r.id), tangki: S.tangki.map((t) => t.id) }; });
  const daftar = () => pg.evaluate(() => window.__app.S.sounding.filter((s) => s.noTangki === 'T49-A').sort((a, b) => a.waktu.localeCompare(b.waktu)));
  try {
    await pg.evaluate(async () => { const { S, go } = window.__app; const { newCalc } = await import('/js/app.js'); S.editId = null; S.calc = newCalc(); await go('hitung'); });
    for (const [k, v] of Object.entries({ 't.0': '12345', 's.0': '50', suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348', v1: '3595150', v2: '3598084', density: '0,9046' })) await pg.fill(`[id="f-${k}"]`, v);
    await pg.locator('#btnSimpan:not([disabled])').click();
    const s = lembar(pg);
    await s.locator('[name=noTangki]').fill('T49-A');
    await s.locator('[name=waktu]').fill('2026-12-21T08:00');
    await s.locator('#btnDoSave').click();
    await pg.waitForFunction(() => !document.querySelector('#sheet-root [name=noTangki]'));
    if (await lembar(pg).count()) await lembar(pg).locator('[data-close]').first().click();
    const [awal] = await daftar();
    pastikan(awal && !awal.penggunaJasa.nama && !awal.perusahaan.nama && !awal.lokasi, 'sounding tanpa pengguna jasa dan lokasi tidak tersimpan');
    // sounding akhir langsung sesudahnya: id tangki baru satu-satunya petunjuk bahwa keduanya sepasang
    const pasang = await pg.evaluate(async (a) => {
      const { S } = window.__app; const { cariPasangan } = await import('/js/bantuan.js');
      const akhir = { ...a, id: 'uji-t49-lanjut', waktu: '2026-12-21T14:00', raw: { ...a.raw, tangkiId: S.calc.tangkiId }, hasil: { ...a.hasil, massaMT: a.hasil.massaMT / 2 } };
      return [S.tangki.find((t) => t.nomor === 'T49-A')?.id === a.raw.tangkiId, cariPasangan(akhir, S.sounding, S.laporan)?.id === a.id];
    }, awal);
    pastikan(pasang[0] && pasang[1], `sounding pertama tangki baru tidak dipasangkan: ${pasang}`);
    await pg.evaluate(async (a) => {
      const { S, db, loadAll, go } = window.__app;
      const contoh = S.sounding.find((x) => x.noTangki === 'R17-A' && x.waktu.endsWith('T14:00'));
      await db.put('sounding', { ...structuredClone(contoh), id: 'uji-t49-akhir', noTangki: 'T49-A', waktu: '2026-12-21T14:00', penggunaJasa: {}, perusahaan: {}, lokasi: '', raw: { ...contoh.raw, noTangki: 'T49-A', penggunaJasaId: '', lokasi: '' }, verifikasi: undefined });
      await loadAll(); S.dataTab = 'sounding'; S.q = ''; await go('data'); void a;
    });
    await pg.locator(`#list .item[data-id="${awal.id}"] [data-a=pdfS]`).click();
    pastikan(!teksPdf(await unduhPdf(pg)).some((x) => /NaN|undefined|null/.test(x)), 'Laporan Hitung tanpa pengguna jasa memuat undefined');
    await pg.locator('#segSub button', { hasText: 'Lap. BA' }).click();
    await pg.locator('.fab').click();
    await pg.locator('#fLap').waitFor();
    pastikan(!(await pg.locator('#selSaksi1').count()), 'kolom pengguna jasa tampil sebelum tangki dipilih');
    await pg.locator('select[data-p=awalId]').first().selectOption(awal.id);
    await pg.locator('select[data-p=akhirId]').first().selectOption('uji-t49-akhir');
    await pg.locator('#selSaksi1').waitFor();
    // kode verifikasi dipasang di memori saja: petunjuk cetak ulang tampil tepat satu kali, juga setelah pengguna jasanya terisi
    const cetakUlang = (isi) => pg.evaluate(async ([id, x]) => {
      const { S } = window.__app; const s = S.sounding.find((y) => y.id === id); const semula = { ...s };
      const { renderLapForm } = await import('/js/fitur-ba.js');
      Object.assign(s, { verifikasi: { kode: 'UJI' } }, x); renderLapForm();
      const n = [...document.querySelectorAll('#slotSaksi1, #slotLokasi')].map((e) => e.textContent).join().split('perlu dicetak ulang').length - 1;
      delete s.verifikasi; Object.assign(s, semula); renderLapForm(); return n;
    }, [awal.id, isi]);
    const ulang = [await cetakUlang({}), await cetakUlang({ penggunaJasa: { nama: 'Uji' } })];
    pastikan(ulang.join() === '1,1', `petunjuk cetak ulang tidak tampil tepat satu kali: ${ulang}`);
    for (const [k, v] of [['produk', 'RBD Palm Olein'], ['bentuk', 'Cair'], ['sarkut', 'MT Uji'], ['jumlahContoh', '1 botol'], ['lokasiBa', 'Dumai'], ['noBaPfp', 'BA-T49/1'], ['noBaPcb', 'BA-T49/2'], ['form3d', '000123/KPU.01/2026/UJI-T49']]) {
      const el = pg.locator(`#fLap [name=${k}]`);
      if (await el.count() && await el.isEditable()) await el.fill(v);
    }
    await pg.locator('#slotLokasi').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await foto(pg, 'ba-pengguna-jasa');
    await pg.click('#btnLapSimpan');
    await lembar(pg).getByText('Pengguna jasa, Lokasi sounding belum diisi').waitFor();
    await lembar(pg).locator('[data-close]').last().click();
    pastikan(await pg.inputValue('#inpLokasi') === '', 'lokasi sudah terisi sebelum pengguna jasa dipilih');
    await pg.locator('#selSaksi1').selectOption({ index: 1 });
    pastikan(/^Tangki Timbun ./.test(await pg.inputValue('#inpLokasi')), 'lokasi tidak diusulkan dari perusahaan pengguna jasa');
    await pg.fill('#inpLokasi', 'dermaga uji');
    const nama = await pg.evaluate(() => window.__app.S.penggunaJasa.find((u) => u.id === document.querySelector('#selSaksi1').value).nama);
    await pg.click('#btnLapSimpan');
    await pg.waitForTimeout(500);
    if (await lembar(pg).locator('input').count()) { await lembar(pg).locator('input').first().fill('739154'); await lembar(pg).locator('.btn').last().click().catch(() => {}); }
    await pg.waitForFunction((n) => window.__app.S.laporan.length > n, ada.laporan.length);
    const dua = await daftar();
    pastikan(dua.length === 2 && dua.every((x) => x.penggunaJasa.nama === nama && x.perusahaan.npwp && x.raw.penggunaJasaId === x.penggunaJasa.id), 'pengguna jasa tidak ikut tersimpan ke kedua sounding');
    pastikan(dua.every((x) => x.lokasi === 'Dermaga uji' && x.raw.lokasi === 'Dermaga uji'), `lokasi tidak ikut tersimpan ke kedua sounding: ${dua.map((x) => x.lokasi)}`);
    const ba = await pg.evaluate(async (lama) => {
      const { S, db, loadAll } = window.__app; const { rencanaBa } = await import('/js/samakan.js');
      const r = S.laporan.find((x) => !lama.includes(x.id));
      const s = S.sounding.find((x) => x.id === r.pairs[0].awalId);
      // salinan lama dari perangkat lain yang belum memuat pengguna jasa tidak boleh menghapusnya dari laporan
      await db.put('sounding', { ...s, penggunaJasa: {}, perusahaan: {}, lokasi: '', catatan: 'dari perangkat lain' }); await loadAll();
      const p = rencanaBa(S.laporan.find((x) => x.id === r.id)).rec;
      return { id: r.id, awal: r.pairs[0].awal.penggunaJasa.nama, akhir: r.pairs[0].akhir.penggunaJasa.nama, sesudah: p?.pairs[0].awal.penggunaJasa.nama, catatan: p?.pairs[0].awal.catatan, lokasi: p?.pairs[0].awal.lokasi };
    }, ada.laporan);
    pastikan(ba.awal === nama && ba.akhir === nama, `pengguna jasa di BA keliru: ${JSON.stringify(ba)}`);
    pastikan(ba.sesudah === nama && ba.lokasi === 'Dermaga uji' && ba.catatan === 'dari perangkat lain', `pengguna jasa di BA terhapus oleh salinan lama: ${JSON.stringify(ba)}`);
    const asing = await pg.evaluate(async () => {
      const { S } = window.__app; const { barisSoundingTangki } = await import('/js/fitur-master.js');
      const t = S.tangki.find((x) => x.nomor === 'T49-A'); const s = S.sounding.find((x) => x.id === 'uji-t49-akhir');
      const semula = S.sounding; const baris = (x) => { S.sounding = [x]; return Object.keys(barisSoundingTangki(t).cm).length; };
      try { return [baris({ ...s, perusahaan: {}, raw: { ...s.raw, tangkiId: '' } }), baris({ ...s, perusahaan: {}, raw: { ...s.raw, tangkiId: t.id } })]; } finally { S.sounding = semula; }
    });
    pastikan(asing[0] === 0 && asing[1] > 0, `baris kalibrasi dari sounding tanpa perusahaan keliru: ${asing}`);
    const pemilik = await pg.evaluate(() => { const { S } = window.__app; const t = S.tangki.filter((x) => x.nomor === 'T49-A'); return [t.length, S.perusahaan.some((p) => p.id === t[0]?.perusahaanId), t[0]?.lokasi]; });
    pastikan(pemilik[0] === 1 && pemilik[1] && pemilik[2] === 'Dermaga uji', `tangki T49-A ganda, tanpa pemilik, atau tanpa lokasi: ${pemilik}`);
    // form BA memakai pengguna jasa di salinan laporan, tidak meminta pilih ulang, lalu mengembalikannya ke soundingnya
    await pg.evaluate(async (id) => { const { S } = window.__app; const { bukaLapForm } = await import('/js/fitur-ba.js'); await bukaLapForm(S.laporan.find((x) => x.id === id)); }, ba.id);
    await pg.locator('#fLap').waitFor();
    pastikan(!(await pg.locator('#selSaksi1, #inpLokasi').count()), 'pengguna jasa atau lokasi di salinan laporan diminta lagi');
    await pg.click('#btnLapSimpan');
    await pg.waitForTimeout(500);
    if (await lembar(pg).locator('input').count()) { await lembar(pg).locator('input').first().fill('739154'); await lembar(pg).locator('.btn').last().click().catch(() => {}); }
    await pg.waitForFunction(() => !document.querySelector('#fLap'));
    const kembali = (await daftar())[0];
    pastikan(kembali.penggunaJasa.nama === nama && kembali.lokasi === 'Dermaga uji', 'pengguna jasa atau lokasi tidak dikembalikan ke soundingnya');
    // sounding yang sudah dipakai BA: kolomnya kembali wajib
    await pg.locator('#segSub [data-t=sounding]').click();
    await pg.locator('#list [data-a=editS][data-id="uji-t49-akhir"]').click();
    await pg.locator('#btnSimpan:not([disabled])').click();
    await lembar(pg).locator('select[name=penggunaJasaId]').selectOption('');
    await lembar(pg).locator('[name=lokasi]').fill('');
    await lembar(pg).locator('#btnDoSave').click();
    await pg.getByText('Pengguna jasa, Lokasi sounding belum diisi').first().waitFor();
    pastikan((await daftar())[1].penggunaJasa.nama === nama, 'pengguna jasa terhapus dari sounding yang dipakai BA');
    await lembar(pg).locator('[data-close]').first().click();
  } finally {
    await pg.evaluate(async (lama) => {
      const { S, db, loadAll, go } = window.__app; const { newCalc } = await import('/js/app.js');
      for (const t of ['sounding', 'laporan', 'tangki']) for (const x of S[t]) if (!lama[t].includes(x.id)) await db.del(t, x.id);
      await loadAll(); S.editId = null; S.calc = newCalc(); S.view = null; S.dataTab = 'laporan'; await go('hitung'); await go('data');
    }, ada);
  }
});

await uji('Rekap bulanan: hitungan, tampilan, dan ekspor Excel', async () => {
  const salah = await pg.evaluate(async () => {
    const { rekapBulanan, bulanTersedia } = await import('/js/fitur-rekap.js');
    const s = (noTangki, nama) => ({ noTangki, perusahaan: { nama } });
    const L = [
      { id: '1', noBaPfp: 'BA-1', tglBaPfp: '2026-11-30', pairs: [{ awal: s('T1', 'PT A'), hasilMT: 10.001 }, { awal: s('T2', 'PT A'), hasilMT: 5 }] },
      { id: '2', noBaPfp: '', tglBaPfp: '2026-11-01', pairs: [{ awal: null, akhir: s('t1 ', 'pt  a'), hasilMT: 0.002 }, { awal: s('T1', 'PT B'), hasilMT: 7 }] },
      { id: '3', noBaPfp: 'BA-3', tglBaPfp: '2026-12-01', pairs: [{ awal: s('T1', 'PT A'), hasilMT: 99 }] },
    ];
    const ringkas = (m) => { const d = rekapBulanan(L, '2026-11', m); return [d.ba, d.tanpaNomor, d.mt, d.baris.map((b) => [b.perusahaan, b.tangki, b.ba, b.jumlahTangki, b.mt])]; };
    const cek = (nama, ada, harap) => (JSON.stringify(ada) === JSON.stringify(harap) ? [] : [`${nama}: ${JSON.stringify(ada)}`]);
    return [
      ...cek('bulan', bulanTersedia(L), ['2026-12', '2026-11']),
      ...cek('tangki', ringkas('tangki'), [2, 1, 22.003, [['PT A', 'T1', 2, 1, 10.003], ['PT A', 'T2', 1, 1, 5], ['PT B', 'T1', 1, 1, 7]]]),
      ...cek('perusahaan', ringkas('perusahaan'), [2, 1, 22.003, [['PT A', 'T1', 2, 2, 15.003], ['PT B', 'T1', 1, 1, 7]]]),
    ];
  });
  pastikan(!salah.length, salah.join('; '));
  while (await lembar(pg).count()) await lembar(pg).locator('[data-close]').first().click();
  const kartu = (await pg.locator('main .item-value').first().innerText()).split('\n')[0].trim();
  await pg.locator('#btnRekap').click();
  const isi = lembar(pg).locator('#isiRekap');
  await isi.getByText('Tangki R17-A').waitFor();
  pastikan((await isi.locator('.rekap-total').innerText()).includes(kartu), `total rekap tidak sama dengan Laporan BA (${kartu})`);
  await foto(pg, 'rekap-tangki');
  await lembar(pg).locator('[data-m=perusahaan]').click();
  await isi.getByText('1 BA · 1 tangki').waitFor();
  pastikan((await isi.innerText()).includes('PT Maju Jaya Uji'), 'nama perusahaan tidak tampil');
  await foto(pg, 'rekap-perusahaan');
  const [unduhan] = await Promise.all([pg.waitForEvent('download'), lembar(pg).locator('#btnRekapXlsx').click()]);
  pastikan(/^SMARTS Rekap \d{4}-\d{2}\.xlsx$/.test(namaUnduhan(unduhan)), `nama file: ${namaUnduhan(unduhan)}`);
  if (process.env.SIMPAN_LAYAR) await unduhan.saveAs(`${process.env.SIMPAN_LAYAR}/rekap.xlsx`);
  await lembar(pg).locator('[data-close]').first().click();
  await foto(pg, 'daftar-ba');
});

await uji('Rekap Sounding: hasil terakhir per tangki, tanpa menjumlahkan massa', async () => {
  const salah = await pg.evaluate(async () => {
    const { rekapSounding } = await import('/js/fitur-rekap.js');
    const s = (noTangki, nama, waktu, mt, namaKapal) => ({ noTangki, perusahaan: { nama }, waktu, hasil: { massaMT: mt }, namaKapal });
    const d = [s('T1', 'PT A', '2026-11-02T14:00', 3), s('t1 ', 'pt  a', '2026-11-01T08:00', 9), s('T1', 'PT B', '2026-11-03T08:00', 5), s('WBT', '', '2026-11-04T08:00', 7, 'MT X'), s('T1', 'PT A', '2026-12-01T08:00', 99)];
    const r = (m) => { const x = rekapSounding(d, '2026-11', m); return JSON.stringify([x.n, x.jumlahTangki, x.baris.map((b) => [b.pemilik, b.tangki, b.n, b.jumlahTangki, b.akhir.hasil.massaMT])]); };
    return r('tangki') === '[4,3,[["MT X","WBT",1,1,7],["PT A","T1",2,1,3],["PT B","T1",1,1,5]]]' ? '' : r('tangki');
  });
  pastikan(!salah, salah);
  await pg.locator('#segSub [data-t=sounding]').click();
  await pg.locator('#btnRekap').click();
  const isi = lembar(pg).locator('#isiRekap');
  await isi.getByText('Tangki R17-A').waitFor();
  pastikan((await isi.locator('.rekap-total').innerText()).includes('3 sounding'), 'jumlah sounding di rekap salah');
  await foto(pg, 'rekap-sounding');
  await lembar(pg).locator('[data-m=perusahaan]').click();
  await isi.getByText('MT Uji Coba').waitFor();
  const [f] = await Promise.all([pg.waitForEvent('download'), lembar(pg).locator('#btnRekapXlsx').click()]);
  pastikan(/^SMARTS Rekap Sounding \d{4}-\d{2}\.xlsx$/.test(namaUnduhan(f)), namaUnduhan(f));
  await lembar(pg).locator('[data-close]').first().click();
});

await uji('Ekspor Excel: hanya data dan tanggal yang dipilih', async () => {
  await pg.locator('#tabbar button[data-tab=setelan]').click();
  await pg.evaluate(() => import('/js/app.js').then((m) => m.bukaEkspor()));
  const s = lembar(pg);
  const ringkas = () => s.locator('#eksRingkas').innerText();
  await s.locator('#eksRingkas b').nth(2).waitFor();
  pastikan(/3 baris[^]*1 baris[^]*1 baris/.test(await ringkas()), `bawaan bukan semua data: ${await ringkas()}`);
  await foto(pg, 'ekspor');
  for (const k of ['sounding', 'rincian']) await s.locator(`#eks-${k}`).evaluate((e) => e.click());
  const [f] = await Promise.all([pg.waitForEvent('download'), s.locator('#eksKirim').click()]);
  const teks = (await readFile(await f.path())).toString('utf8');
  pastikan(teks.includes('name="Laporan BA"') && !teks.includes('name="Sounding"') && !teks.includes('name="Rincian'), 'lembar yang tidak dipilih ikut diekspor');
  await pg.evaluate(() => import('/js/app.js').then((m) => m.bukaEkspor()));
  await lembar(pg).locator('[data-saring=rentang]').click();
  await lembar(pg).locator('.kal [data-tgl]:has(i)').first().click();
  await lembar(pg).locator('#kalPakai').click();
  await lembar(pg).locator('[data-ubah-tgl]').waitFor();
  pastikan(await lembar(pg).locator('#eksKirim').isEnabled(), 'tanggal yang ada datanya tidak bisa diekspor');
  for (const k of ['sounding', 'laporan', 'rincian', 'survei', 'draft']) await lembar(pg).locator(`#eks-${k}`).evaluate((e) => e.checked && e.click());
  pastikan(await lembar(pg).locator('#eksKirim').isDisabled(), 'bisa mengekspor tanpa data');
  await lembar(pg).locator('[data-close]').first().click();
});

await uji('Panduan: semua video dan saran Asisten terlihat tanpa digeser, sisanya lewat Topik lainnya', async () => {
  const semula = pg.viewportSize();
  await pg.evaluate(() => window.__app.go('panduan'));
  await pg.locator('#astSaran [data-lain]').waitFor();
  const periksa = async (width) => {
    await pg.setViewportSize({ width, height: 800 });
    await pg.waitForFunction(() => !document.getAnimations().some((x) => x.effect.target?.contains(document.querySelector('.pd-video')))); // layar selesai bergeser masuk
    const luar = await pg.evaluate(() => ['.pd-video-baris', '#astSaran'].flatMap((s) => {
      const w = document.querySelector(s); const k = w.getBoundingClientRect();
      return [...w.children].filter((b) => { const q = b.getBoundingClientRect(); return q.left < k.left - 1 || q.right > k.right + 1 || q.right > innerWidth || b.scrollWidth > b.clientWidth; }).map((b) => b.innerText);
    }));
    pastikan(!luar.length, `lebar ${width}, terpotong: ${luar.join('; ')}`);
  };
  for (const w of [320, 360, 390, 600, 768, 1366]) await periksa(w);
  await pg.setViewportSize({ width: 320, height: 800 });
  await pg.locator('#astSaran [data-lain]').click();
  pastikan(await pg.locator('#astSaran [data-q]').count() === 7 && !(await pg.locator('#astSaran [data-lain]').count()), 'saran lain tidak terbuka');
  await periksa(320);
  await pg.setViewportSize(semula);
  await pg.evaluate(() => window.__app.go('hitung'));
});

await uji('Asisten: percakapan digulir di kotaknya, pertanyaan lama tetap ada, halaman tetap bisa digulir', async () => {
  await pg.locator('#tabbar button[data-tab=panduan]').click();
  for (const t of ['cara pakai aplikasi', 'cadangan data', 'nomor BA', 'akun umum']) {
    const n = await pg.locator('.ast-msg.bot:not(.ketik)').count();
    await pg.locator('#astIn').fill(t);
    await pg.keyboard.press('Enter');
    await pg.waitForFunction((x) => document.querySelectorAll('.ast-msg.bot:not(.ketik)').length > x, n);
  }
  await pg.waitForTimeout(900);
  await foto(pg, 'asisten');
  const h = await pg.evaluate(() => { const l = document.querySelector('#astLog'); const u = [...l.querySelectorAll('.ast-msg.user')]; return { user: u.filter((x) => x.checkVisibility()).length, gulir: l.scrollHeight > l.clientHeight + 50, atas: l.scrollTop, jarak: u.at(-1).getBoundingClientRect().top - l.getBoundingClientRect().top, tinggi: l.clientHeight }; });
  pastikan(h.user === 4 && h.gulir && h.atas > 0 && h.jarak >= 0 && h.jarak < h.tinggi, JSON.stringify(h));
  await pg.locator('#astLog').hover();
  const y = await pg.evaluate(() => scrollY);
  for (let i = 0; i < 14; i++) { await pg.mouse.wheel(0, -500); await pg.waitForTimeout(120); }
  pastikan(await pg.evaluate(() => scrollY) < y, 'halaman tersangkut di kotak Asisten');
});

await uji('Paket lengkap: Belajar dengan pembahasan, lanjut setelah pindah menu, dan Ujian dinilai di akhir', async () => {
  const kirim = () => pg.locator('#pkForm button[type=submit]').evaluate((b) => b.click());
  /** Kunci bagian yang sedang tampil, dihitung dari sesi yang tersimpan. */
  const kunci = (id, mode) => pg.evaluate(async ([k, m]) => {
    const { buatPaket } = await import('/js/paket-soal.js');
    const s = JSON.parse(localStorage.getItem('latihanPaket'))[`${k}-${m}`]; const p = buatPaket(k, s.benih);
    return p.tahap[s.i].isi.filter((f) => !f.diam).map((f) => ({ id: f.id, jenis: f.jenis, n: f.langkah?.length, v: f.jenis === 'angka' ? p.v[f.id].toFixed(f.des).replace('.', ',') : f.benar }));
  }, [id, mode]);
  const isi = async (l) => {
    for (const f of l) {
      if (f.jenis === 'angka') await pg.fill(`#pkt-${f.id}`, f.v);
      else if (f.jenis === 'pilih') await pg.locator(`[data-f="${f.id}"] [data-p="${f.v}"]`).click();
      else for (let i = 0; i < f.n; i++) await pg.locator(`[data-f="${f.id}"] [data-u="${i}"]`).click();
    }
  };
  const bagian = async () => +/\d+/.exec(await pg.locator('.pkt .lat-no').innerText())[0];
  await pg.locator('#tabbar button[data-tab=panduan]').click();
  await pg.locator('#segPanduan [data-t=latihan]').click();
  await pg.locator('[data-paket=sounding]').click();
  pastikan(await pg.locator('[data-kasus]').count() === 17, 'bukan 17 kasus sounding');
  await foto(pg, 'paket-daftar', true);
  await pg.locator('[data-kasus=sdasar]').click();
  await kirim(); // belum diisi: diberi tahu, tidak dinilai
  await pg.getByText('Isi semuanya dulu, lalu periksa.').waitFor();
  await pg.locator('[data-f] [data-u="0"]').click();
  await pg.locator('[data-f] [data-u="0"]').click(); // ketuk lagi: batal
  pastikan(await pg.locator('[data-ulang]').isHidden(), 'Ulangi urutan tampil padahal belum ada yang dipilih');
  await pg.locator('#pkForm').dispatchEvent('change');
  await isi(await kunci('sdasar', 'belajar'));
  await kirim();
  await pg.getByText('Semuanya benar.').waitFor();
  await kirim();
  pastikan(await bagian() === 2, 'tidak lanjut ke bagian 2');
  // salah dua kali: petunjuk, lalu jawaban dan pembahasan
  const [pita] = await kunci('sdasar', 'belajar');
  await pg.fill(`#pkt-${pita.id}`, '1');
  await kirim();
  await pg.locator('.pkt .lat-petunjuk').waitFor();
  await kirim();
  await pg.locator('.pkt-kunci').waitFor();
  pastikan((await pg.locator('.pkt-kunci').innerText()).replace(/\D/g, '') === pita.v, 'jawaban yang ditampilkan keliru');
  await foto(pg, 'paket-pembahasan', true);
  await kirim();
  // pindah menu lalu kembali: tetap di bagian yang sama; setelah dimuat ulang, dilanjutkan dari daftar kasus
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  await pg.locator('#tabbar button[data-tab=panduan]').click();
  await pg.locator('.pkt .lat-no').waitFor();
  pastikan(await bagian() === 3, 'tidak kembali ke bagian yang sama');
  await pg.locator('#pkDaftar').click();
  await pg.locator('[data-kasus=sdasar] .jalan', { hasText: 'Bagian 3' }).waitFor();
  // Ujian: satu kasus draft survey dari awal sampai akhir
  await pg.locator('#pkMenu').click();
  await pg.locator('[data-paket=draft]').click();
  pastikan(await pg.locator('[data-kasus]').count() === 19, 'bukan 19 kasus draft survey');
  await foto(pg, 'paket-daftar-draft', true);
  await pg.locator('#pkMode [data-m=ujian]').click();
  await pg.locator('[data-kasus=dap]').click();
  pastikan(await pg.locator('#pkPetunjuk').count() === 0, 'petunjuk ada di mode Ujian');
  await pg.waitForFunction(() => document.querySelector('.pkt-jam').textContent !== '0:00');
  const n = await pg.locator('.pkt .lat-titik button').count();
  for (let i = 1; i <= n; i++) {
    await pg.locator('#pkForm').dispatchEvent('change');
    if (i !== 3) await isi(await kunci('dap', 'ujian'));
    pastikan(await pg.locator('.pkt-isian.ok, .pkt-isian.no').count() === 0, 'jawaban sudah dinilai sebelum dikumpulkan');
    const potong = await pg.evaluate(() => [...document.querySelectorAll('.pkt .tabel-geser, .pkt .input')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className));
    pastikan(!potong.length, `terpotong di bagian ${i}: ${potong}`);
    if (i === 7) await foto(pg, 'paket-ujian', true);
    await kirim();
  }
  await pg.getByText('Masih ada 3 isian kosong').waitFor();
  await kirim();
  await pg.locator('.lat-cincin').waitFor();
  await foto(pg, 'paket-hasil', true);
  pastikan(await pg.locator('.pkt-ulas').count() === 1, 'hanya satu bagian yang perlu dipelajari lagi');
  const nilai = +(await pg.locator('.lat-cincin').innerText());
  pastikan(nilai > 85 && nilai < 100, `nilai ujian ${nilai}`);
  pastikan(await pg.evaluate(() => Number(localStorage.getItem('latihanTerbaik-dap'))) === nilai, 'nilai terbaik tidak tersimpan');
  await pg.locator('#pkDaftar').click();
  await pg.locator('[data-kasus=dap] .lat-terbaik').waitFor();
  await pg.locator('#pkMenu').click();
  await pg.locator('#menuPaket').waitFor();
  // latihan Draft Survey: 5 pengetahuan, lalu 5 hitungan yang diketik
  await foto(pg, 'latihan-menu', true);
  await pg.locator('[data-mode=draft]').click();
  for (let i = 0; i < 10; i++) {
    pastikan(await pg.locator('#latJwb').count() === (i < 5 ? 0 : 1), `jenis soal ${i + 1} keliru`);
    if (i < 5) await pg.locator('.lat-pil [data-p="0"]').click();
    else { await pg.locator('#latPetunjuk').click(); await pg.locator('.lat-petunjuk').waitFor(); await pg.fill('#latJwb', '1'); await pg.locator('#latHit button[type=submit]').click(); }
    await pg.locator('.lat-bahas').waitFor();
    pastikan(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `soal ${i + 1} melebar keluar layar`);
    if (i === 0 || i === 9) await foto(pg, `latihan-draft-${i + 1}`, true);
    await pg.locator('#latLanjut').click();
  }
  await pg.locator('.lat-cincin').waitFor();
  await pg.locator('#latGanti').click();
  await pg.locator('#menuPaket').waitFor();
  await pg.locator('#segPanduan [data-t=panduan]').click();
});

await uji('Latihan draft: nilai tanda meter tertulis, garis per cm setelah petunjuk, dan penjelasan di tabel cocok dengan jawabannya', async () => {
  await pg.locator('#tabbar button[data-tab=panduan]').click();
  await pg.locator('#segPanduan [data-t=latihan]').click();
  await pg.locator('[data-paket=draft]').click();
  await pg.locator('[data-kasus]').first().waitFor();
  // semua kasus, beberapa soal: hasil langkah terakhir di tabel = kunci jawaban
  const beda = await pg.evaluate(async () => {
    const [{ buatPaket }, { langkahAlur }, { svgAngkaDraft, meterAtas, bacaDariAtas }] = await Promise.all([import('/js/paket-soal.js'), import('/js/alur-tabel.js'), import('/js/angka-draft.js')]);
    const salah = []; let mtc = 0; let baca = 0; const angka = (x) => Number(x.replace(/[^\d,]/g, '').replace(',', '.'));
    const kasus = [...document.querySelectorAll('[data-kasus]')].map((e) => e.dataset.kasus);
    for (const k of kasus) for (let benih = 1; benih <= 12; benih++) {
      const p = buatPaket(k, benih);
      for (const th of p.tahap) {
        if (!th.alur) continue;
        const L = langkahAlur(th.alur, true);
        if (L.some((l) => /NaN|undefined|Infinity/.test(l.isi))) salah.push(`${k}-${benih}: NaN`);
        if (th.alur.jenis === 'baca') { // angka tiap kolom = kunci, dan letak yang masih ditanyakan tidak ikut tertulis
          baca++; const hasil = [...L.at(-1).isi.matchAll(/= <b>([^<]+)<\/b><\/p>/g)].map((x) => Number(x[1].replace(/\./g, '').replace(',', '.')));
          const kunci = ['a_disp', 'a_tpc', 'a_lcfB' in p.v ? 'a_lcfB' : 'a_lcf'].map((x) => p.v[x]);
          if (hasil.join() !== kunci.join()) salah.push(`${k}-${benih}: ${hasil} bukan ${kunci}`);
          if (langkahAlur(th.alur, false).some((l) => /= <b>|maju \d/.test(l.isi))) salah.push(`${k}-${benih}: letaknya terbaca sebelum dijawab`);
          continue;
        }
        mtc++; const f = th.isi.find((x) => /dm$/.test(x.id)); const v = angka(/= <b>([^<]+)<\/b><\/p>$/.exec(L.at(-1).isi)[1]);
        if (Math.abs(v - p.v[f.id]) > 0.051) salah.push(`${k}-${benih}: ${v} bukan ${p.v[f.id]}`);
      }
    }
    for (let cm = 101; cm < 1800; cm++) { // tanda meter patokan selalu di atas air dan utuh di gambar, dan bacaan dari angka yang tampak = tinggi airnya
      const y = Number(/ad-meter" d="M84 ([\d.-]+)H/.exec(svgAngkaDraft(cm, true))?.[1]);
      if (!(y > 5 && y < 250) || meterAtas(cm) < cm || meterAtas(cm) - cm > 99) salah.push(`gambar ${cm} cm`);
      const [b, k] = [bacaDariAtas(cm), bacaDariAtas(cm, 12, 6)];
      if (b.nilai - b.turun !== cm || k.nilai - k.turun !== cm || b.turun > 10 || k.turun > 6 || b.nilai < cm) salah.push(`bacaan ${cm}`);
    }
    return { salah: salah.slice(0, 5), mtc, baca };
  });
  pastikan(!beda.salah.length && beda.mtc > 20 && beda.baca > 20, JSON.stringify(beda));
  // di layar: garis bantu belum ada, lalu muncul setelah Petunjuk
  await pg.locator('#pkMode [data-m=belajar]').click();
  await pg.locator('[data-kasus]').first().click();
  const n = await pg.locator('.pkt .lat-titik button').count();
  const lanjut = () => pg.locator('#pkForm button[type=submit]').evaluate((b) => b.click());
  let gambar = false; let tabel = false;
  for (let i = 0; i < n && !(gambar && tabel); i++) {
    const adaDraft = await pg.locator('.pkt-draft').count(); const adaTabel = await pg.locator('#pkForm, .pkt').first().evaluate(() => !!document.querySelector('.pkt .il-tabel'));
    if (adaDraft) pastikan(await pg.locator('.pkt-draft .ad-nilai').count() === 1 && await pg.locator('.ad-garis').count() === 0, 'nilai tanda meter tidak ada, atau garis cm muncul sebelum petunjuk');
    if (adaTabel) pastikan(await pg.locator('.at').count() === 0, 'penjelasan tabel muncul sebelum petunjuk');
    if (await pg.locator('#pkPetunjuk').count()) await pg.locator('#pkPetunjuk').click();
    if (adaDraft) { pastikan(await pg.locator('.ad-garis').count() === 13, 'garis per cm tidak muncul setelah petunjuk'); await foto(pg, 'latihan-angka-draft', true); gambar = true; }
    if (await pg.locator('.at').count()) {
      if (await pg.locator('.at-buka').isVisible()) await pg.locator('.at-buka').click();
      const kali = +/(\d+)\D*$/.exec(await pg.locator('.at-tombol span').innerText())[1];
      for (let j = 1; j < kali; j++) { await pg.locator('.at [data-at="1"]').click(); pastikan(await pg.locator('.at-apit').count() >= 2, `langkah ${j + 1}: baris pengapit tidak disorot`); }
      if (kali === 6) { pastikan(await pg.locator('.at-apit').count() === 4 && await pg.locator('.at-sel').count() === 4, 'langkah terakhir tidak menyorot empat angka MTC'); await foto(pg, 'latihan-mtc', true); tabel = true; }
    }
    for (let j = 0; j < 3; j++) { // dijawab salah sampai pembahasannya terbuka
      if (await pg.locator('.pkt-buka').count()) break; // sudah selesai, benar atau salah
      for (const f of await pg.locator('#pkForm input.input:not([readonly])').all()) await f.fill('1');
      for (const f of await pg.locator('#pkForm [data-f]').all()) { if (await f.locator('[data-p]:enabled').count()) await f.locator('[data-p]').first().click(); const u = await f.locator('[data-u]').count(); for (let a = 0; a < u; a++) if (await f.locator(`[data-u="${a}"]`).isEnabled()) await f.locator(`[data-u="${a}"]`).click(); }
      await lanjut();
    }
    await lanjut();
  }
  pastikan(gambar && tabel, `tidak semua gambar ditemukan: draft ${gambar}, tabel ${tabel}`);
  await pg.locator('#pkDaftar').click();
  await pg.locator('#pkMenu').click();
  await pg.locator('#menuPaket').waitFor();
  await pg.locator('#segPanduan [data-t=panduan]').click();
});

await uji('Peraturan Rujukan: kotak cari', async () => {
  await pg.evaluate(() => import('/js/panduan.js').then((m) => m.bukaBagian('hukum')));
  const cari = pg.locator('.per-cari');
  await cari.fill('per 08 2020');
  const no = () => pg.locator('.per-daftar .per:visible h3').allInnerTexts();
  pastikan((await no()).includes('PER-8/BC/2020') && (await no()).length < 4, `hasil cari: ${await no()}`);
  await cari.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await foto(pg, 'peraturan-cari');
  await cari.fill('zzz');
  pastikan((await no()).length === 0 && await pg.locator('.per-kosong').isVisible(), 'hasil kosong tidak diberi keterangan');
  await cari.fill('');
  pastikan((await no()).length > 10, 'daftar tidak kembali');
});

await uji('Hapus Akun: tombol cadangan dan email acuan', async () => {
  await pg.evaluate(async () => { const { S } = await import('/js/app.js'); const m = await import('/js/fitur-setelan.js'); const lama = S.akun; S.akun = { uid: 'u', email: 'uji.coba@kemenkeu.go.id' }; m.formHapusAkun(); S.akun = lama; });
  const s = lembar(pg);
  await s.locator('#haCadangan').click();
  const [f] = await Promise.all([pg.waitForEvent('download'), pg.locator('#cdTanpa').click()]);
  pastikan(JSON.parse(await readFile(await f.path(), 'utf8')).data.sounding.length === 3, 'cadangan tidak lengkap');
  await s.getByText('File cadangan sudah dibuat').waitFor();
  pastikan(await s.locator('#haKirim').isDisabled(), 'tombol hapus aktif sebelum email diketik');
  await s.locator('#haEmail').fill('uji.coba@kemenkeu.go.id');
  pastikan(await s.locator('#haKirim').isEnabled(), 'email cocok tidak dikenali');
  await s.locator('#haEmail').scrollIntoViewIfNeeded();
  await foto(pg, 'hapus-akun');
  await s.locator('[data-close]').first().click();
  await pg.locator('#tabbar button[data-tab=data]').click();
});

await uji('Menu yang dimuat terpisah: Data Master, Panduan, Setelan, Riwayat, Masukan', async () => {
  await pg.locator('#segData button', { hasText: 'Data Master' }).click();
  await pg.getByText('Bagus Suhardja').or(pg.getByText('Andi Uji Coba')).first().waitFor();
  await pg.locator('#tabbar button[data-tab=panduan]').click();
  await pg.locator('.pd-grup').first().waitFor();
  pastikan(await pg.locator('.pd-grup').count() === 4 && !(await pg.locator('.pd-grup .acc summary').first().isVisible()), 'topik Panduan tidak tertutup di awal');
  pastikan(!(await pg.locator('.acc > summary').allInnerTexts()).some((t) => /^\d/.test(t)), 'judul bagian Panduan masih ada yang bernomor');
  for (const id of ['alur', 'pakai', 'ba', 'perbaikan', 'faq', 'apa', 'lapangan', 'sampling', 'keliru', 'metode', 'contoh', 'hukum']) {
    await pg.evaluate((x) => import('/js/panduan.js').then((m) => m.bukaBagian(x)), id);
    await pg.waitForFunction((x) => { const e = document.getElementById(`pd-${x}`); return (e.querySelector('.acc-body') || e).checkVisibility(); }, id); // terbukanya beranimasi
  }
  await pg.locator('#tabbar button[data-tab=setelan]').click();
  await pg.getByText('Andi Uji Coba').first().waitFor();
  await pg.locator('#segSetelan button[data-g=info]').click();
  await pg.locator('.legal .acc summary').first().click();
  if (process.env.SIMPAN_LAYAR) await pg.locator('.legal').scrollIntoViewIfNeeded();
  await foto(pg, 'legal', true);
  // versi web Kebijakan Privasi terbuka di atas aplikasi, dan tombolnya maupun Kembali HP kembali ke Setelan
  for (const tutup of [() => pg.frameLocator('.lihat-lapis iframe').locator('.tb-kembali').click(), () => pg.goBack()]) {
    await pg.locator('.set-kaki a[href="privasi.html"]').click();
    await pg.frameLocator('.lihat-lapis iframe').locator('#isiPrivasi li').first().waitFor();
    await pg.frameLocator('.lihat-lapis iframe').locator('.tb-kembali').waitFor();
    await foto(pg, 'privasi-dalam');
    await tutup();
    await pg.locator('.lihat-lapis').waitFor({ state: 'detached' });
    pastikan(await pg.locator('.set-kaki a[href="privasi.html"]').isVisible(), 'tidak kembali ke Setelan › Info');
  }
  const minta = []; const catat = (q) => minta.push(new URL(q.url()).pathname);
  pg.on('request', catat);
  await pg.evaluate(() => import('/js/app.js').then((m) => m.bukaRiwayat()));
  await lembar(pg).getByRole('heading', { name: 'Riwayat Pembaruan' }).waitFor();
  pg.off('request', catat);
  pastikan(minta.includes('/js/riwayat.js'), 'riwayat.js sudah terunduh sebelum Riwayat Pembaruan dibuka');
  await lembar(pg).locator('[data-close]').first().click();
  await pg.evaluate(() => import('/js/app.js').then((m) => m.bukaMasukan()));
  await lembar(pg).getByRole('heading', { name: 'Masukan & Lapor Bug' }).waitFor();
  const info = lembar(pg).locator('#mkInfo');
  pastikan(!(await info.isChecked()), 'info perangkat menyala di Saran');
  await lembar(pg).getByRole('button', { name: 'Lapor Bug', exact: true }).click();
  pastikan(await info.isChecked(), 'info perangkat mati di Lapor Bug');
  pastikan(await lembar(pg).getByText('GitHub').count() === 0, 'tombol GitHub masih ada');
  await lembar(pg).locator('[data-close]').first().click();
});

/** Pengganti YouTube: menjawab sapaan dengan waktu putar dan mencatat perintah yang diterima. */
const youtubePalsu = (p) => p.route('https://www.youtube-nocookie.com/**', (rt) => rt.fulfill({ contentType: 'text/html', body: `<script>
  window.perintah = []; let kini = 0;
  const kabar = () => parent.postMessage(JSON.stringify({ event: 'infoDelivery', info: { currentTime: kini } }), '*');
  addEventListener('message', (e) => { const d = JSON.parse(e.data); perintah.push(d); if (d.func === 'seekTo') kini = d.args[0]; kabar(); });
</script>` }));
/** Buka kartunya, simpan lewat tombol di pemutar, lalu tutup pemutarnya. */
async function simpanLewatPemutar(p, id) {
  await youtubePalsu(p);
  await p.locator(`[data-video=${id}]`).click();
  await p.locator(`#sheet-root [data-simpan=${id}]`).click();
  await p.locator(`#sheet-root [data-hapus-video=${id}]`).waitFor();
  await p.locator('#sheet-root [data-close]').first().click();
  await p.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
}

await uji('Video di Android: layar penuh sendiri tanpa pesan Chrome, keluar lewat tombol X, Kembali, dan putar HP', async () => {
  const hp = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'id-ID', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
  const p = await hp.newPage();
  try {
    await p.route('**/js/firebase-config.js', (rt) => rt.fulfill({ contentType: 'text/javascript', body: 'export const FIREBASE_CONFIG = null;' }));
    await p.goto(`${DASAR}/index.html`);
    await p.waitForFunction(() => window.__app && !document.querySelector('#splash'), null, { timeout: 30000 }); // layar pertama selesai dulu, agar tidak menimpa Panduan
    await p.evaluate(() => __app.go('panduan'));
    await simpanLewatPemutar(p, 'sounding');
    await p.locator('[data-video=sounding]').click();
    await p.locator('#sheet-root video').waitFor();
    const penuh = () => p.evaluate(() => { const w = document.querySelector('#sheet-root .pd-layar'); const v = w.querySelector('video').getBoundingClientRect(); const x = w.querySelector('.pd-penuh').getBoundingClientRect(); return { ya: w.matches('.penuh:popover-open'), bawaan: !!document.fullscreenElement, pas: Math.abs(v.width - innerWidth) < 2 && Math.abs(v.height - innerHeight) < 2, x: x.top >= 0 && x.right <= innerWidth && x.bottom <= innerHeight }; });
    await p.evaluate(() => document.querySelector('#sheet-root video').pause()); // dijeda: tombol bawaannya terlihat di potret
    await foto(p, 'video-android');
    await p.locator('[data-laju="1.75"]').click();
    pastikan(await p.evaluate(() => document.querySelector('#sheet-root video').playbackRate) === 1.75 && await p.locator('[data-laju="1.75"].active').count() === 1, 'pilihan kecepatan tidak berlaku');
    for (const cara of ['tombol', 'kembali']) {
      await p.locator('.pd-penuh').click();
      let k = await penuh();
      pastikan(k.ya && !k.bawaan && k.pas && k.x, `layar penuh tegak: ${JSON.stringify(k)}`);
      const menu = await p.evaluate(() => { const v = document.querySelector('#sheet-root video'); return [v.disablePictureInPicture, ...['nodownload', 'noplaybackrate'].map((x) => v.controlsList.contains(x))].every(Boolean); });
      pastikan(menu, 'menu titik tiga bawaan masih berisi saat layar penuh');
      const laju = await p.evaluate(() => document.querySelector('#sheet-root video').playbackRate);
      await p.locator('.pd-laju').click();
      pastikan(await p.evaluate(() => document.querySelector('#sheet-root video').playbackRate) !== laju, 'tombol kecepatan tidak mengubah kecepatan');
      await foto(p, 'video-penuh-tegak');
      await p.setViewportSize({ width: 844, height: 390 });
      k = await penuh();
      pastikan(k.ya && k.pas && k.x, `layar penuh mendatar: ${JSON.stringify(k)}`);
      await foto(p, 'video-penuh-mendatar');
      await p.setViewportSize({ width: 390, height: 844 });
      if (cara === 'tombol') await p.locator('.pd-penuh').click(); else await p.goBack();
      await p.waitForFunction(() => document.querySelector('#sheet-root .pd-layar') && !document.querySelector('.pd-layar.penuh'));
      await p.waitForTimeout(400); // langkah riwayat yang tersisa ikut dirapikan
      pastikan(!(await p.locator('.pd-laju').isVisible()) && !(await p.evaluate(() => document.querySelector('#sheet-root video').controlsList.contains('noplaybackrate'))), 'menu bawaan tidak kembali sesudah layar penuh');
      pastikan(await p.locator('#sheet-root .pd-layar').count() === 1, `lembar video ikut tertutup lewat ${cara}`);
    }
    await p.goBack();
    await p.waitForFunction(() => !document.querySelector('#sheet-root .pd-layar'));
  } finally { await hp.close(); }
}, { di: 'mandiri', hanyaChrome: 'pemutar Android' });

await uji('Video tutorial di Panduan: YouTube diputar di aplikasi, disimpan untuk offline lewat pemutarnya, bab melompat ke waktunya, berhenti saat ditutup', async () => {
  await pg.locator('#tabbar button[data-tab=panduan]').click();
  await youtubePalsu(pg);
  await pg.locator('.pd-video [data-video]').first().waitFor();
  const tampil = () => pg.locator('.pd-video [data-video]').evaluateAll((l) => l.map((b) => b.dataset.video).join());
  pastikan(await tampil() === (await pg.evaluate(() => document.documentElement.classList.contains('min-1024')) ? 'umum-web,sounding-web,draft-web,belajar' : 'umum,sounding,draft,belajar'), 'versi video tidak mengikuti perangkat');
  const semua = await pg.evaluate(() => import('/js/video.js').then((m) => m.VIDEO.map(({ id, dtk, bab, yt, mb }) => ({ id, dtk, bab, yt, mb }))));
  pastikan(semua.length === 7 && semua.every((v) => (v.id === 'belajar' ? /^https:\/\/www\.youtube\.com\/playlist\?list=PL[\w-]+$/ : /^https:\/\/youtu\.be\/[\w-]{11}$/).test(v.yt)), 'ada video tanpa tautan YouTube');
  const belajar = pg.locator('.pd-video [data-video=belajar]');
  const tutup = async () => { await lembar(pg).locator('[data-close]').first().click(); await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop')); };
  pastikan(await belajar.locator('img').evaluate((i) => { i.loading = 'eager'; return i.decode().then(() => i.naturalWidth === 640, () => false); }), 'kartu video belajar tidak lengkap');
  pastikan(await pg.locator('.pd-video [data-simpan]').count() === 0, 'tombol simpan masih ada di kartu');
  await belajar.click();
  await lembar(pg).locator('iframe').waitFor();
  pastikan((await lembar(pg).locator('iframe').getAttribute('src')).startsWith('https://www.youtube-nocookie.com/embed/videoseries?list=PLRvgV5ooIqRI&autoplay=1'), 'video belajar tidak membuka playlist');
  pastikan(await lembar(pg).locator('[data-simpan]').count() === 0, 'video belajar tidak punya berkas, tetapi bisa disimpan');
  await tutup();
  const daftar = semua.filter((v) => v.mb);
  pastikan(daftar.length === 6, 'jumlah video yang bisa disimpan bukan enam');
  // unduhan yang dibatalkan atau terpotong tidak meninggalkan simpanan
  const isiWadah = () => pg.evaluate(async () => (await (await caches.open('smarts-video')).keys()).length);
  await pg.locator('.pd-video [data-versi=hp]').click();
  await pg.locator('[data-video=umum]').click();
  // bab memindahkan waktu putar YouTube dan ditandai menurut kabar darinya
  const bingkai = await (await lembar(pg).locator('iframe').elementHandle()).contentFrame();
  pastikan(bingkai.url().startsWith('https://www.youtube-nocookie.com/embed/Z3rPndqJJ_M?'), `pemutar membuka ${bingkai.url()}`);
  await bingkai.waitForFunction(() => window.perintah?.some((d) => d.event === 'listening'));
  await lembar(pg).locator('[data-dtk]').nth(2).click();
  await pg.waitForFunction(() => document.querySelector('.pd-bab [aria-current]')?.dataset.dtk === '52');
  pastikan(await bingkai.evaluate(() => perintah.some((d) => d.func === 'seekTo' && d.args[0] === 52)), 'bab tidak memindahkan video YouTube');
  await foto(pg, 'video-youtube');
  let lanjut; const tahan = new Promise((ok) => { lanjut = ok; });
  await pg.route('**/video/umum.mp4', async (rt) => { await tahan; await rt.abort().catch(() => {}); });
  await pg.locator('[data-simpan=umum]').click();
  await pg.locator('[data-batal=umum]').click();
  await pg.locator('[data-simpan=umum]').waitFor();
  lanjut();
  await pg.unroute('**/video/umum.mp4');
  await pg.route('**/video/umum.mp4', (rt) => rt.abort());
  await pg.locator('[data-simpan=umum]').click();
  await pg.locator('.toast', { hasText: 'Video belum tersimpan' }).waitFor();
  await pg.unroute('**/video/umum.mp4');
  pastikan(await isiWadah() === 0, 'unduhan yang gagal tetap tersimpan');
  await tutup();
  for (const v of daftar) {
    await pg.locator(`.pd-video [data-versi=${v.id.endsWith('-web') ? 'laptop' : 'hp'}]`).click();
    pastikan(await pg.evaluate((id) => { const i = document.querySelector(`[data-video=${id}] img`); i.loading = 'eager'; return i.decode().then(() => i.naturalWidth === 640, () => false); }, v.id), `sampul ${v.id} tidak tampil`);
    await simpanLewatPemutar(pg, v.id);
    pastikan(Math.abs(await pg.evaluate(async (id) => (await (await (await caches.open('smarts-video')).match(`/video/${id}.mp4`)).blob()).size, v.id) / 1e6 - v.mb) <= 0.6, `ukuran ${v.id} di layar tidak sama dengan berkasnya`);
    await pg.context().setOffline(true); // simpanannya harus bisa diputar tanpa internet
    await pg.locator(`[data-video=${v.id}]`).click();
    await lembar(pg).locator('video').waitFor();
    const durasi = await lembar(pg).locator('video').evaluate((el) => new Promise((ok) => { if (el.error) ok(0); else if (el.readyState) ok(el.duration); else { el.onloadedmetadata = () => ok(el.duration); el.onerror = () => ok(0); setTimeout(() => ok(`tidak terbaca (jaringan ${el.networkState})`), 20000); } }));
    pastikan(Math.abs(durasi - v.dtk) < 1.5, `durasi video ${v.id} ${durasi}, tercatat ${v.dtk}`);
    pastikan(v.bab.length > 4 && v.bab.every(([d], i) => d < v.dtk && (!i || d > v.bab[i - 1][0])), `bab video ${v.id} tidak berurutan`);
    await lembar(pg).locator('[data-dtk]').nth(2).click();
    await pg.waitForFunction((d) => { const el = document.querySelector('#sheet-root video'); return Math.abs(el.currentTime - d) < 3 && document.querySelector('.pd-bab [aria-current]')?.dataset.dtk === String(d); }, v.bab[2][0]);
    pastikan(await lembar(pg).locator('.alert').isHidden(), 'pesan gagal putar tampil');
    await foto(pg, `video-${v.id}`);
    // panah kiri/kanan bergeser 5 detik, baik fokusnya di lembar maupun di videonya
    for (const fokus of ['.sheet', 'video']) {
      const geser = await lembar(pg).locator('video').evaluate((x) => { x.pause(); x.currentTime = 60; return x.currentTime; });
      await lembar(pg).locator(fokus).evaluate((x) => { x.tabIndex = -1; x.focus(); });
      for (const [tombol, tuju] of [['ArrowRight', geser + 5], ['ArrowLeft', geser], ['ArrowLeft', geser - 5]]) {
        await pg.keyboard.press(tombol);
        const kini = await lembar(pg).locator('video').evaluate((x) => x.currentTime);
        pastikan(Math.abs(kini - tuju) < 0.1, `${tombol} dengan fokus di ${fokus}: ${kini}, seharusnya ${tuju}`);
      }
    }
    const el = await lembar(pg).locator('video').elementHandle();
    await lembar(pg).locator('[data-close]').first().click();
    pastikan(await el.evaluate((x) => x.paused), 'video tetap berjalan setelah lembar ditutup');
    await pg.context().setOffline(false);
  }
  // tanpa internet, video yang tidak disimpan memberi tahu dan tidak membuka pemutar
  await pg.context().setOffline(true);
  await belajar.click();
  await pg.locator('.toast', { hasText: 'hanya ada di YouTube' }).waitFor();
  pastikan(await lembar(pg).locator('iframe').count() === 0, 'pemutar YouTube tetap terbuka tanpa internet');
  await pg.context().setOffline(false);
  // simpanan bertahan sesudah Panduan dibuka ulang, bisa dihapus, dan yang dihapus sistem HP diberitahukan
  await pg.evaluate(() => { window.__app.go('setelan'); window.__app.go('panduan'); });
  await pg.locator('.pd-video [data-versi=hp]').click();
  await foto(pg, 'video-tersimpan');
  await pg.locator('[data-video=umum]').click();
  await lembar(pg).locator('[data-hapus-video]').click();
  await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop') && !document.querySelector('[data-video=umum]').textContent.includes('tanpa internet'));
  pastikan(await isiWadah() === 5, 'simpanan tidak terhapus');
  await pg.evaluate(() => caches.delete('smarts-video'));
  await pg.context().setOffline(true);
  await pg.locator('[data-video=draft]').click();
  await pg.locator('.toast', { hasText: 'sudah tidak ada di perangkat' }).waitFor();
  await pg.context().setOffline(false);
  await pg.locator('[data-video=draft]').click(); // dengan internet: kembali diputar dari YouTube dan bisa disimpan lagi
  await lembar(pg).locator('[data-simpan=draft]').waitFor();
  await tutup();
  await pg.locator('#tabbar button[data-tab=setelan]').click();
}, { bukanLinux: 'mesinnya berhenti sendiri saat memutar video' });

await uji('Tidak ada galat JavaScript selama alur Sounding dan Laporan', async () => {
  pastikan(!pg.galat.length, pg.galat.join('; '));
});

// ------------------------------------------------------------------ alur utama, lanjutan: halaman baru dengan profil dan dua sounding yang sama
await halamanBersama('lanjutan');
await uji('Persiapan bagian lanjutan: profil dan dua sounding', async () => { await isiProfil(); await duaSounding(); }, { langkah: true });

await uji('Pop-up: fokus masuk, layar di belakang tidak terjangkau, fokus kembali ke pembuka', async () => {
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  const pembuka = pg.locator('main [data-bantu=density]').first();
  await pembuka.focus();
  await pg.keyboard.press('Enter');
  await lembar(pg).locator('.sheet').waitFor();
  pastikan(await pg.evaluate(() => !!document.activeElement.closest('#sheet-root .sheet')), 'fokus tidak pindah ke pop-up');
  pastikan(await pg.evaluate(() => document.querySelector('#app').inert), 'layar di belakang masih bisa difokus');
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
  pastikan(await pg.evaluate(() => !document.querySelector('#app').inert && document.activeElement.dataset.bantu === 'density'), 'fokus tidak kembali ke tombol pembuka');
  const kepala = pg.locator('.langkah[data-l="4"] .judul-langkah');
  await kepala.focus();
  await pg.keyboard.press('Enter');
  pastikan(await kepala.getAttribute('aria-expanded') === 'false', 'langkah tidak menciut lewat keyboard');
  await pg.keyboard.press('Enter');
});

await uji('Bagikan SMARTS: QR, lembar bagikan HP, pintasan aplikasi, dan salin tautan memakai alamat yang benar', async () => {
  const a = await pg.evaluate(async () => {
    const { alamatPengguna } = await import('/js/alamat.js');
    const isi = await (await fetch('/alamat.json')).json();
    navigator.share = async (d) => { window.__bagi = d; };
    window.__app.go('setelan');
    return { kini: alamatPengguna(isi, Date.parse('2027-01-01')), nanti: alamatPengguna(isi, Date.parse('2028-01-01')), kosong: alamatPengguna(null), sini: new URL('./', document.baseURI).href };
  });
  pastikan(a.kini === 'https://smarts.run/' && a.nanti === 'https://smarts-run.web.app/' && a.kosong === a.kini, `alamat yang dibagikan keliru: ${JSON.stringify(a)}`);
  await pg.locator('#segSetelan [data-g="info"]').click();
  await pg.locator('#btnBagikan').click();
  const l = lembar(pg);
  await l.getByRole('heading', { name: 'Bagikan SMARTS' }).waitFor();
  await l.locator('#bgQr svg').waitFor();
  const tautan = await l.locator('[data-ke]').evaluateAll((x) => x.map((e) => decodeURIComponent(e.href)));
  pastikan(tautan.length === 6 && tautan.every((t) => t.includes(a.sini)), `pintasan tanpa alamat: ${tautan}`);
  await l.locator('#bgSemua').click();
  const d = await pg.evaluate(() => window.__bagi);
  pastikan(d?.url === a.sini && d.text.startsWith('SMARTS'), `isi lembar bagikan keliru: ${JSON.stringify(d)}`);
  await foto(pg, 'bagikan');
  await l.locator('[data-close]').first().click();
  await pg.evaluate(() => { delete navigator.share; });
});

await uji('Pindah alamat: aturannya mengikuti tanggal dan hanya ke alamat SMARTS, ajakannya muncul sekali sehari', async () => {
  const h = await pg.evaluate(async () => {
    const { aturanPindah, dasarTautan } = await import('/js/alamat.js');
    const isi = await (await fetch('/alamat.json')).json();
    const pada = (host, tgl, x = isi) => aturanPindah(x, host, Date.parse(tgl))?.ke || '';
    const palsu = (ke, mulai = '2026-01-01') => pada('smarts.run', '2027-01-01', { pindah: [{ dari: 'smarts.run', ke, mulai }] });
    return { sebelum: pada('smarts.run', '2027-09-23'), sesudah: pada('smarts.run', '2027-10-01'), tetap: pada('smarts-run.web.app', '2030-01-01'),
      sah: palsu('https://smarts-run.web.app/'), asing: palsu('https://smarts-run.web.app.contoh.com/'), skrip: palsu('javascript:alert(1)'), sendiri: palsu('https://smarts.run/'),
      tanpaTanggal: palsu('https://smarts-run.web.app/', ''), rusak: aturanPindah(null, 'smarts.run'), dasar: dasarTautan() === document.baseURI };
  });
  pastikan(h.sebelum === '' && h.sesudah === 'https://smarts-run.web.app/' && h.tetap === '', `tanggal pindah smarts.run keliru: ${JSON.stringify(h)}`);
  pastikan(h.sah && !h.asing && !h.skrip && !h.sendiri && !h.tanpaTanggal && h.rusak === null && h.dasar, `aturan pindah menerima isi yang salah: ${JSON.stringify(h)}`);
  const ajak = () => pg.evaluate(() => { document.activeElement?.blur(); return window.__app.ajakPindah({ ke: 'https://smarts-run.web.app/', akhir: '2027-12-24' }); });
  await pg.evaluate(() => localStorage.removeItem('pindahDiingatkan'));
  await ajak();
  const l = lembar(pg);
  await l.getByRole('heading', { name: 'SMARTS Pindah Alamat' }).waitFor();
  await l.getByText('hanya aktif sampai 24 Desember 2027').waitFor();
  await foto(pg, 'pindah-alamat');
  pastikan(await l.locator('#btnKePindah').getAttribute('href') === 'https://smarts-run.web.app/', 'tombol pindah menuju alamat lain');
  await l.getByRole('button', { name: 'Nanti' }).click();
  await ajak();
  await pg.waitForTimeout(400);
  pastikan(await pg.getByRole('heading', { name: 'SMARTS Pindah Alamat' }).count() === 0, 'ajakan muncul dua kali di hari yang sama');
});

await uji('Pulihkan cadangan: Batal tidak mengubah data, Gabungkan tidak menimpa, Ganti semua mengganti', async () => {
  const baca = () => pg.evaluate(async () => { const d = (await import('/js/db.js')).db; return { s: (await d.all('sounding')).length, t: (await d.all('tangki')).map((x) => x.nomor).sort().join() }; });
  await pg.evaluate(async () => { const d = (await import('/js/db.js')).db; await d.clear('tangki'); await d.put('tangki', { id: 'tuji', nomor: 'ASLI' }); });
  const awal = await baca();
  const isi = await pg.evaluate(async () => { const c = await (await import('/js/db.js')).db.exportAll(); c.data.tangki = [{ id: 'tuji', nomor: 'LAMA', _ubah: 1 }, { id: 'tbaru', nomor: 'TAMBAH', _ubah: 1 }]; return JSON.stringify(c); });
  await pg.locator('#tabbar button[data-tab=setelan]').click();
  await pg.locator('#fileRestore').waitFor({ state: 'attached' });
  const pilih = async (cara, teks = isi) => {
    await pg.setInputFiles('#fileRestore', { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(teks) });
    if (!cara) return;
    await lembar(pg).getByRole('heading', { name: 'Pulihkan Cadangan' }).waitFor();
    await lembar(pg).locator(cara).first().click();
    await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
  };
  await pilih('[data-close]');
  await pg.waitForTimeout(300);
  pastikan(JSON.stringify(await baca()) === JSON.stringify(awal), 'data berubah padahal dibatalkan');
  await pilih('[data-cara=gabung]');
  await pg.getByText('data dipulihkan').first().waitFor();
  pastikan((await baca()).t === 'ASLI,TAMBAH', `gabung: ${(await baca()).t}`);
  await pilih(null, '{rusak');
  await pg.getByText('File tidak bisa dibaca').first().waitFor();
  pastikan((await baca()).t === 'ASLI,TAMBAH', 'file rusak mengubah data');
  await pilih('[data-cara=ganti]');
  await pg.waitForFunction(async () => (await (await import('/js/db.js')).db.all('tangki')).some((x) => x.nomor === 'LAMA'));
  pastikan((await baca()).s === awal.s, 'sounding hilang setelah ganti semua');
});

await uji('Kartu dari file cadangan yang diutak-atik: teks bertag tidak menjadi bagian halaman', async () => {
  const n = await pg.evaluate(async () => {
    const jahat = 'x"><b class="susup">'; const el = document.createElement('div');
    const survei = { id: jahat, kondisi: jahat, tunggal: true, kapal: {}, awal: {}, akhir: {} };
    el.innerHTML = (await import('/js/fitur-master.js')).kartuMaster('kapal', { id: jahat, nama: jahat, lbp: jahat, rhoTabel: jahat })
      + (await import('/js/fitur-lapdraft.js')).kartuSurvei(survei);
    return [el.querySelectorAll('.susup').length, el.querySelectorAll('.item').length];
  });
  pastikan(n[0] === 0 && n[1] === 2, `sisipan ${n[0]}, kartu ${n[1]}`);
});

await uji('Cadangan berpassword: isinya tidak terbaca, password salah ditolak, password benar memulihkan', async () => {
  await pg.locator('#tabbar button[data-tab=setelan]').click();
  await pg.evaluate(async () => { await (await import('/js/db.js')).db.put('tangki', { id: 'tkunci', nomor: 'RAHASIA-9' }); import('/js/fitur-setelan.js').then((m) => m.unduhCadangan()); });
  await pg.locator('#cdPw').fill('pendek');
  await pg.locator('#cdSimpan').click();
  await pg.getByText('Password file minimal 8 karakter.', { exact: true }).waitFor();
  await pg.locator('#cdPw').fill('Cadangan1');
  await pg.locator('#cdUlang').fill('Cadangan1');
  const [f] = await Promise.all([pg.waitForEvent('download'), pg.locator('#cdSimpan').click()]);
  const buffer = await readFile(await f.path());
  pastikan(!buffer.toString().includes('RAHASIA-9') && JSON.parse(buffer).terkunci, 'isi cadangan terbaca');
  await pg.evaluate(async () => (await import('/js/db.js')).db.del('tangki', 'tkunci'));
  await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
  await pg.setInputFiles('#fileRestore', { name: 'c.json', mimeType: 'application/json', buffer });
  await pg.locator('#bcPw').fill('Cadangan2');
  await pg.locator('#bcBuka').click();
  await pg.getByText('Password file salah').first().waitFor();
  await pg.locator('#bcPw').fill('Cadangan1');
  await pg.locator('#bcBuka').click();
  await lembar(pg).locator('[data-cara=gabung]').click();
  await pg.waitForFunction(async () => (await (await import('/js/db.js')).db.all('tangki')).some((x) => x.nomor === 'RAHASIA-9'));
});

/** Pembaca dan pembuat ZIP milik uji, terpisah dari js/cadangan-video.js. Tidak memakai `unzip` karena mesin Safari di GitHub tidak punya. */
function isiZip(b) {
  const akhir = b.lastIndexOf(Buffer.from('PK\x05\x06')); let p = b.readUInt32LE(akhir + 16); const hasil = new Map();
  for (let n = b.readUInt16LE(akhir + 10); n > 0; n--) {
    pastikan(b.readUInt32LE(p) === 0x02014b50, 'daftar isi ZIP rusak');
    const [cara, sidik, padat, asli] = [b.readUInt16LE(p + 10), b.readUInt32LE(p + 16), b.readUInt32LE(p + 20), b.readUInt32LE(p + 24)];
    const [nama, tambahan, komentar, letak] = [b.readUInt16LE(p + 28), b.readUInt16LE(p + 30), b.readUInt16LE(p + 32), b.readUInt32LE(p + 42)];
    const awal = letak + 30 + b.readUInt16LE(letak + 26) + b.readUInt16LE(letak + 28); const mentah = b.subarray(awal, awal + padat); const isi = cara === 8 ? inflateRawSync(mentah) : mentah;
    pastikan(b.readUInt32LE(letak) === 0x04034b50 && isi.length === asli && crc32(isi) === sidik, 'isi ZIP tidak cocok dengan sidiknya');
    hasil.set(b.toString('utf8', p + 46, p + 46 + nama), isi); p += 46 + nama + tambahan + komentar;
  }
  return hasil;
}
function zipPadat(daftar) {
  const badan = [], pusat = []; let letak = 0;
  for (const [n, isi] of daftar) {
    const nama = Buffer.from(n), padat = deflateRawSync(isi); const k = Buffer.alloc(26);
    k.writeUInt16LE(20, 0); k.writeUInt16LE(0x800, 2); k.writeUInt16LE(8, 4); k.writeUInt16LE(0x21, 8); k.writeUInt32LE(crc32(isi), 10); k.writeUInt32LE(padat.length, 14); k.writeUInt32LE(isi.length, 18); k.writeUInt16LE(nama.length, 22);
    const ekor = Buffer.alloc(14); ekor.writeUInt32LE(letak, 10);
    const lokal = Buffer.concat([Buffer.from('PK\x03\x04'), k, nama, padat]); badan.push(lokal); letak += lokal.length;
    pusat.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00'), k, ekor, nama]));
  }
  const p = Buffer.concat(pusat); const akhir = Buffer.alloc(22); akhir.write('PK\x05\x06', 'latin1'); akhir.writeUInt16LE(pusat.length, 8); akhir.writeUInt16LE(pusat.length, 10); akhir.writeUInt32LE(p.length, 12); akhir.writeUInt32LE(letak, 16);
  return Buffer.concat([...badan, p, akhir]);
}

await uji('Cadangan Draft Video: angka, Excel, dan video dalam satu ZIP, lalu dipulihkan tanpa menghapus yang ada', async () => {
  await pg.locator('#tabbar button[data-tab=setelan]').click();
  await pg.locator('#segSetelan [data-g=aplikasi]').click();
  const isi = await pg.evaluate(async () => {
    await (await import('/js/beta-bacaan.js')).muatBacaan(); const S = window.SimpanBacaan;
    const r = { v: 2, batas: [[7, 39, 1], [39, 70, 1]], tgl: '2027-01-01T05:00:00.000Z', draft: 7.4208, galat: 0.15, singkat: true, penyebab: '', ombak: 3, hz: 10, z: Array.from({ length: 90 }, (_, i) => Math.round(74200 + 3000 * Math.sin(i / 5))), kapal: 'MV Contoh <i>A</i>' };
    window.videoUji = new Uint8Array(5e6).map((_, i) => (i * 7) % 251);
    const a = await S.simpan(r, { berkas: new Blob([window.videoUji], { type: 'video/quicktime' }), jenis: 'video/quicktime', kode: 'DV-UJI234', titik: [8.4, 8.2, 8].map((nilai, i) => ({ nilai, x: 230, y: 100 + 140 * i })), tAwal: 1.5, lebar: 464, tinggi: 832, miring: 0, T: [null, [1, 2, 3]] });
    return { a, b: await S.simpan({ ...r, kapal: 'MV Tanpa Video', tgl: '2027-01-01T06:00:00.000Z' }, null) };
  });
  const keadaan = () => pg.evaluate(async () => Object.fromEntries(await Promise.all((await window.SimpanBacaan.daftar()).map(async (d) => { const v = await window.SimpanBacaan.video(d.id); return [d.id, [d.isi.kapal, d.video, v ? v.berkas.size : 0, v && v.titik.length]]; }))));
  const kosongkan = () => pg.evaluate(async () => { for (const d of await window.SimpanBacaan.daftar()) await window.SimpanBacaan.hapus(d.id); });
  const cadangkan = async (pilihan, password) => {
    await pg.locator('#btnBackup').click(); await lembar(pg).locator('#cdAngka').waitFor();
    pastikan(await lembar(pg).locator('#cdAngka').isChecked() && await lembar(pg).locator('#cdExcel:checked, #cdVideo:checked').count() === 0, 'pilihan awal cadangan keliru');
    for (const p of pilihan) await lembar(pg).locator(p).check();
    await foto(pg, `cadangan-video-${pilihan.length}`);
    if (password) { await pg.locator('#cdPw').fill(password); await pg.locator('#cdUlang').fill(password); }
    const [f] = await Promise.all([pg.waitForEvent('download'), lembar(pg).locator(password ? '#cdSimpan' : '#cdTanpa').click()]);
    await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
    return { nama: f.suggestedFilename(), buffer: await readFile(await f.path()) };
  };
  const pulihkan = async (f, cara, tunggu = true) => {
    await pg.setInputFiles('#fileRestore', { name: f.nama, mimeType: 'application/octet-stream', buffer: f.buffer });
    await lembar(pg).getByRole('heading', { name: 'Pulihkan Cadangan' }).waitFor(); await foto(pg, `pulihkan-video-${cara}`);
    await lembar(pg).locator(`[data-cara=${cara}]`).click(); await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
    if (tunggu) await pg.waitForTimeout(1200);
  };
  try { // sisa bacaan memunculkan peringatan saat keluar akun, jadi selalu dihapus walau uji ini gagal
  const json = await cadangkan([]);
  pastikan(/\.json$/.test(json.nama) && JSON.parse(json.buffer).bacaan.length === 2, 'tanpa Excel dan video seharusnya tetap satu file JSON');
  const zip = await cadangkan(['#cdExcel', '#cdVideo']);
  pastikan(/^cadangan-smarts-.*\.zip$/.test(zip.nama), `nama cadangan: ${zip.nama}`);
  // HP yang menolak lembar Bagikan karena menyiapkannya lama: file tetap bisa disimpan dengan satu ketukan lagi
  await pg.evaluate(() => { const n = window.navigator; window.bagiUji = []; window.uaAsli = n.userAgent; Object.defineProperty(n, 'userAgent', { configurable: true, get: () => 'iPhone' }); n.canShare = () => true; n.share = async (d) => { window.bagiUji.push(d.files[0].name); if (window.bagiUji.length === 1) throw new DOMException('', 'NotAllowedError'); }; });
  await pg.locator('#btnBackup').click(); await lembar(pg).locator('#cdVideo').check(); await lembar(pg).locator('#cdTanpa').click();
  await lembar(pg).locator('#cdBagi').click(); await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
  pastikan(await pg.evaluate(() => { const b = window.bagiUji; for (const x of ['userAgent', 'canShare', 'share']) delete window.navigator[x]; return b.length === 2 && b[1].endsWith('.zip') && window.navigator.userAgent === window.uaAsli; }), 'file tidak bisa disimpan sesudah lembar Bagikan ditolak');
  // ZIP-nya sah menurut program lain, bukan hanya menurut SMARTS
  const dir = await mkdtemp(join(tmpdir(), 'smarts-zip-')); await writeFile(join(dir, 'a.zip'), zip.buffer);
  const periksa = spawnSync('unzip', ['-t', join(dir, 'a.zip')], { encoding: 'utf8' }); await rm(dir, { recursive: true });
  if (periksa.error?.code !== 'ENOENT') pastikan(/No errors detected/.test(periksa.stdout), `unzip: ${periksa.stdout}${periksa.stderr}`);
  const isiA = isiZip(zip.buffer); const daftar = [...isiA.keys()];
  pastikan(daftar.filter((n) => n.endsWith('.xlsx')).length === 2 && daftar.filter((n) => n.endsWith('.mov')).length === 1, `isi ZIP: ${daftar}`);
  const awal = JSON.stringify(await keadaan());
  await kosongkan(); await pulihkan(zip, 'gabung');
  pastikan(JSON.stringify(await keadaan()) === awal, `pulih dari ZIP: ${JSON.stringify(await keadaan())}`);
  pastikan(await pg.evaluate(async (id) => { const v = await window.SimpanBacaan.video(id); const b = new Uint8Array(await v.berkas.arrayBuffer()); return v.kode === 'DV-UJI234' && v.T[1][2] === 3 && b.every((x, i) => x === window.videoUji[i]); }, isi.a), 'video yang dipulihkan berbeda');
  // dibungkus ulang oleh komputer: terkompresi dan di dalam folder
  await kosongkan(); await pulihkan({ nama: 'b.zip', buffer: zipPadat([...isiA].map(([n, isi]) => [`Cadangan/${n}`, isi])) }, 'gabung');
  pastikan(JSON.stringify(await keadaan()) === awal, 'ZIP yang dibungkus ulang tidak pulih');
  // nama berhuruf khusus tetap ketemu walau komputer menuliskannya dengan cara lain (Mac memisahkan huruf dan tandanya)
  pastikan(await pg.evaluate(async () => { const m = await import('/js/cadangan-video.js'); const z = await m.bukaZip(await m.buatZip([['x/Video/MV \u00c4 \u8239.mp4'.normalize('NFD'), new Blob(['isi'])]])); return (await (await z.ambil('Video/MV \u00c4 \u8239.mp4', 'video/mp4')).text()) === 'isi' && await z.ambil('Video/lain.mp4', 'video/mp4') === null; }), 'nama berhuruf khusus tidak ketemu');
  // gabung tidak menimpa yang diubah; ganti dari JSON tanpa video tidak menghilangkan video di perangkat, tetapi menghapus bacaan lain
  await pg.evaluate(async ({ a }) => { const d = await window.SimpanBacaan.ambil(a); await window.SimpanBacaan.ubah(a, { ...d.isi, kapal: 'MV Diubah' }); }, isi);
  await pulihkan(json, 'gabung'); pastikan((await keadaan())[isi.a][0] === 'MV Diubah', 'gabung menimpa bacaan di perangkat');
  const lain = await pg.evaluate(async ({ b }) => window.SimpanBacaan.simpan((await window.SimpanBacaan.ambil(b)).isi, null), isi);
  await pulihkan(json, 'ganti'); const k = await keadaan();
  pastikan(k[isi.a][0] === 'MV Contoh <i>A</i>' && k[isi.a][2] === 5e6 && !k[lain], `ganti semua: ${JSON.stringify(k)}`);
  // cadangan lama tanpa Draft Video, dan isi yang diutak-atik
  const lama = JSON.parse(json.buffer); delete lama.bacaan; await pulihkan({ nama: 'l.json', buffer: Buffer.from(JSON.stringify(lama)) }, 'ganti');
  pastikan(JSON.stringify(await keadaan()) === JSON.stringify(k), 'cadangan tanpa Draft Video menghapus bacaan');
  const jahat = JSON.parse(json.buffer); jahat.bacaan = [{ id: '"><b>', isi: jahat.bacaan[0].isi }, { id: 'jahat', isi: { v: 2, kapal: 'x' } }, null]; await pulihkan({ nama: 'j.json', buffer: Buffer.from(JSON.stringify(jahat)) }, 'ganti');
  pastikan(JSON.stringify(await keadaan()) === JSON.stringify(k), 'isi yang tidak sah ikut masuk atau menghapus bacaan');
  // ZIP rusak: video yang tidak cocok sidiknya tidak dipakai, angkanya tetap masuk
  const rusak = Buffer.from(zip.buffer); rusak[rusak.length >> 1] ^= 255; await kosongkan(); await pulihkan({ nama: 'r.zip', buffer: rusak }, 'gabung', false);
  await pg.getByText('1 video tidak ikut, hanya angkanya').first().waitFor(); pastikan((await keadaan())[isi.a][2] === 0, 'video rusak dipakai');
  await pg.setInputFiles('#fileRestore', { name: 'x.zip', mimeType: 'application/zip', buffer: zip.buffer.subarray(0, 4000) }); await pg.getByText('File ZIP ini tidak bisa dibaca').first().waitFor();
  // dengan password: angka, Excel, dan videonya terkunci dengan password yang sama, lalu pulih kembali
  await pulihkan(zip, 'gabung'); const utuh = JSON.stringify(await keadaan());
  await pg.locator('#btnBackup').click(); await lembar(pg).locator('#cdVideo').check(); await pg.locator('#cdPw').fill('Cadangan1'); await pg.locator('#cdUlang').fill('Cadangan1'); await pg.locator('#cdSimpan').click();
  await lembar(pg).getByText('Password file minimal 12 karakter').first().waitFor(); await lembar(pg).locator('.foot [data-close], [data-close]').last().click(); await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop'));
  const SANDI = 'Cadangan Tank 1'; const kunci = await cadangkan(['#cdExcel', '#cdVideo'], SANDI); const teks = kunci.buffer.toString('latin1');
  pastikan(!teks.includes('MV Contoh') && !teks.includes('MV Tanpa Video') && !teks.includes('xl/worksheets') && !kunci.buffer.includes(Buffer.from(Array.from({ length: 64 }, (_, i) => (i * 7) % 251))), 'isi cadangan berpassword terbaca');
  // dibuka program lain dengan password yang sama (bsdtar hanya ada di Mac)
  const dk = await mkdtemp(join(tmpdir(), 'smarts-kunci-')); await writeFile(join(dk, 'k.zip'), kunci.buffer); const buka = (s) => spawnSync('bsdtar', ['-xOf', join(dk, 'k.zip'), '--passphrase', s, 'Video/*'], { maxBuffer: 1 << 26 });
  const luar = buka(SANDI); const salah = buka('Cadangan Tank 2'); await rm(dk, { recursive: true });
  if (luar.error?.code !== 'ENOENT') pastikan(luar.stdout.length === 5e6 && luar.stdout.every((v, i) => v === (i * 7) % 251) && salah.stdout.length === 0, `bsdtar: ${luar.stdout.length} ${luar.stderr}`);
  await kosongkan(); await pg.setInputFiles('#fileRestore', { name: kunci.nama, mimeType: 'application/zip', buffer: kunci.buffer }); await pg.locator('#bcPw').fill('keliru'); await pg.locator('#bcBuka').click(); await lembar(pg).getByText('Password file salah').first().waitFor();
  await pg.locator('#bcPw').fill(SANDI); await pg.locator('#bcBuka').click(); await lembar(pg).locator('[data-cara=gabung]').click(); await pg.waitForFunction(() => !document.querySelector('#sheet-root .sheet-backdrop')); await pg.waitForTimeout(1500);
  pastikan(JSON.stringify(await keadaan()) === utuh, `pulih dari ZIP berpassword: ${JSON.stringify(await keadaan())}`);
  } finally { await kosongkan(); }
});

await uji('Galat tak terduga: pengguna diberi tahu dan tercatat tanpa isi pesannya', async () => {
  await pg.evaluate(() => { setTimeout(() => { throw new Error('rahasia-123'); }, 0); });
  await pg.getByText('Terjadi gangguan').first().waitFor();
  const g = await pg.evaluate(() => localStorage.getItem('galatTerakhir'));
  pastikan(g && !g.includes('rahasia'), 'catatan galat memuat isi pesan');
  pg.galat = pg.galat.filter((x) => !x.includes('rahasia-123'));
});

await uji('Terjemahan: format angka, daftar kolom yang kurang, dan sebutan survei seragam', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true });
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').waitFor();
  // angka di layar selalu 1.234,56, jadi "1,000" di terjemahan akan terbaca satu
  const angka = await pg.evaluate(async () => {
    const ambil = (s) => s.match(/\d+(?:[.,]\d+)+/g) || []; const balik = (v) => v.replace(/[.,]/g, (q) => (q === '.' ? ',' : '.'));
    return (await import('/js/kamus.js')).KAMUS.filter(([a, ...l]) => { const A = new Set(ambil(a)); return l.some((x) => ambil(x).some((v) => !A.has(v) && A.has(balik(v)))); }).map(([a]) => a);
  });
  pastikan(!angka.length, `format angka terjemahan berbeda: ${angka.join(' | ')}`);
  // daftar kolom yang kurang diterjemahkan satu per satu, dan penanda survei sama dengan sebutan di tombolnya
  const tulis = async (b) => pg.evaluate(async (x) => {
    const m = await import('/js/bahasa.js'); await m.setBahasa(x);
    const el = document.createElement('div'); el.innerHTML = '<p>Isi tangki, Lokasi sounding belum diisi</p><p>Awal</p><p>Akhir</p><p>Ubah Survei Awal</p><p>Ubah Survei Akhir</p>'; document.body.append(el);
    await new Promise((ok) => setTimeout(ok, 200)); const h = [...el.children].map((y) => y.textContent); el.remove(); return h;
  }, b);
  const [en, zh] = [await tulis('en'), await tulis('zh')];
  pastikan(en[0] === 'Tank contents, Sounding location: not filled in' && zh[0] === '舱内液体、检尺地点：未填写', `daftar kolom kurang: ${en[0]} | ${zh[0]}`);
  pastikan([en, zh].every(([, x, y, p, q]) => p.includes(x) && q.includes(y)), `penanda survei berbeda dengan tombolnya: ${en} | ${zh}`);
  // satu istilah Mandarin untuk satu hal: akun, kode cek dokumen, kode dari email, dan tabel tangki
  const beda = await pg.evaluate(async () => { const { KAMUS } = await import(`${location.origin}/js/kamus.js`); return KAMUS.filter(([a, , z]) => /账号|校验码|校准表|标定表/.test(z) || (a === 'Kode verifikasi' && z !== '验证码')).map(([a]) => a); });
  pastikan(!beda.length, `istilah Mandarin tidak seragam: ${beda.join(' | ')}`);
  for (const f of ['latihan-bahasa', 'isi-istilah-zh', 'isi-istilah-en', 'buku-kapal', 'permainan']) {
    const isi = await pg.evaluate((x) => fetch(`/js/${x}.js`).then((r) => r.text()), f);
    const salah = isi.match(/账号|校验码|校准表|标定表|油罐(?!车)|(?:0\.001|0\.002|1\.016|141\.5|0\.0011)(?=[^)\d,;]*['"<。.])/g);
    pastikan(!salah, `${f}.js: ${[...new Set(salah || [])].join(', ')}`);
  }
  // teks yang disusun dengan angka atau nomor di dalamnya mudah terlewat karena tidak tampil di data contoh
  const lewat = await pg.evaluate(async () => {
    const m = await import(`${location.origin}/js/bahasa.js`); const h = [];
    for (const b of ['en', 'zh']) { await m.setBahasa(b); for (const s of ['3 laporan', '3 laporan belum lengkap atau perlu diperiksa, jadi tidak dihitung.', 'Survei lama di perangkat ini', 'Naskah resmi PER-8/BC/2020', 'Halaman sumber PER-24/BC/2024', 'Daftar penjual resmi API MPMS']) if (m.tr(s) === s) h.push(`${b}: ${s}`); }
    return h;
  });
  pastikan(!lewat.length, `belum diterjemahkan: ${lewat}`);
  await ctx.close();
});

await uji('Ganti bahasa ke English', async () => {
  await pg.evaluate(() => import('/js/bahasa.js').then((m) => m.setBahasa('en')));
  await pg.waitForFunction(() => document.documentElement.lang === 'en');
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  await pg.locator('#btnReset').getByText('Clear').waitFor();
  await pg.evaluate(() => import('/js/bahasa.js').then((m) => m.setBahasa('id')));
});

await uji('Terbaca: warna peringatan di mode terang dan gelap, judul dan tombol alat tidak terpotong di HP', async () => {
  const semula = [pg.viewportSize(), await pg.evaluate(() => document.documentElement.dataset.theme || '')];
  const bahasa = (b) => pg.evaluate((x) => import('/js/bahasa.js').then((m) => m.setBahasa(x)), b);
  try {
    await pg.evaluate(() => Promise.all(['data', 'panduan'].map((n) => (document.querySelector(`link[href="css/${n}.css"]`) ? 0 : new Promise((ok) => document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `css/${n}.css`, onload: ok })))))));
    for (const tema of ['light', 'dark']) {
      const redup = await pg.evaluate((t) => {
        document.documentElement.dataset.theme = t;
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const terang = (w) => { cv.fillStyle = w; cv.fillRect(0, 0, 1, 1); const [r, g, b] = [...cv.getImageData(0, 0, 1, 1).data].map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const rasio = (a, b) => { const [x, y] = [terang(a), terang(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n);
        // warna sebagai tulisan, lalu tulisan di atas latar berwarna bahaya
        const hasil = [['--warn', '--warn-soft'], ['--warn', '--card'], ['--danger', '--danger-soft'], ['--danger', '--card'], ['--ok', '--ok-soft'], ['--ok', '--card'], ['--muted', '--card'], ['--text', '--card']].map(([a, b]) => [`${a} di ${b}`, rasio(v(a), v(b))]);
        const wadah = document.createElement('div');
        wadah.innerHTML = '<button class="btn danger">x</button><button class="btn danger-ghost">x</button><button class="lat-nav yakin">x</button><div class="toast err">x</div><div class="alert warn">x</div><div class="alert err">x</div><div class="item-head ada-tgl"><div class="it-tgl minggu"><small>x</small><b>1</b><small>y</small></div></div>';
        wadah.querySelectorAll('button').forEach((e) => { e.style.transition = 'none'; }); // lewat kode: CSP menolak style=""
        document.body.append(wadah);
        for (const s of ['.btn.danger', '.btn.danger-ghost', '.lat-nav.yakin', '.toast.err', '.alert.warn', '.alert.err', '.it-tgl.minggu small']) { const g = getComputedStyle(wadah.querySelector(s)); hasil.push([s, rasio(g.color, g.backgroundColor)]); }
        wadah.remove();
        return hasil.filter(([, k]) => k < 4.5).map(([n, k]) => `${n} ${k.toFixed(2)}`);
      }, tema);
      pastikan(!redup.length, `kontras di mode ${tema}: ${redup}`);
    }
    const lebarkan = async (w) => { await pg.setViewportSize({ width: w, height: 740 }); await pg.waitForFunction((x) => innerWidth === x && document.documentElement.classList.contains('maks-350') === x <= 350 && document.documentElement.classList.contains('maks-380') === x <= 380, w); }; // kelas lebar dari lebar.js menyusul sesudah ukurannya berubah
    const periksa = async (ket) => {
      const potong = await pg.evaluate(() => [...document.querySelectorAll('.topbar h1, .alat-kecil span, .mode-bar span')].filter((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width > e.getBoundingClientRect().width + 0.1; }).map((e) => e.textContent)); // lebar pecahan: selisih di bawah 1 px pun sudah memunculkan …
      pastikan(!potong.length, `terpotong ${ket}: ${potong}`);
    };
    for (const bhs of ['id', 'en', 'zh']) {
      await bahasa(bhs);
      for (const menu of ['hitung', 'draft']) {
        await pg.locator(`#tabbar button[data-tab=${menu}]`).click();
        await pg.locator(menu === 'draft' ? '#ds-kapal-lbp' : '#segUkur').waitFor();
        for (const offline of [false, true]) {
          await pg.context().setOffline(offline);
          await pg.locator(offline ? '#netStatus.off' : '#netStatus:not(.off)').waitFor();
          for (const lebar of [320, 360, 390, 412]) { await lebarkan(lebar); await periksa(`${bhs} ${menu} ${lebar} px${offline ? ' offline' : ''}`); }
        }
        await pg.context().setOffline(false);
      }
      await isiDataContoh(pg, '#dsBantu');
      await pg.locator('.mode-bar.contoh').waitFor();
      await lebarkan(320);
      await periksa(`${bhs} data contoh 320 px`);
      await pg.locator('#dsContohSelesai').click();
    }
  } finally {
    await pg.context().setOffline(false);
    await bahasa('id');
    await pg.setViewportSize(semula[0]);
    await pg.evaluate((t) => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }, semula[1]);
  }
  await pg.locator('#tabbar button[data-tab=hitung]').click();
});

await uji('Bulatan kuning bernomor: angkanya tepat di tengah', async () => {
  await pg.locator('#tabbar button[data-tab=draft]').click();
  await pg.locator('#ds-kapal-lbp').waitFor();
  const [n, geser] = await pg.evaluate(() => { const b = [...document.querySelectorAll('.il-no')].filter((e) => e.checkVisibility()); return [b.length, b.map((e) => { const r = document.createRange(); r.selectNodeContents(e); const [t, k] = [r.getBoundingClientRect(), e.getBoundingClientRect()]; return Math.hypot((t.left + t.right - k.left - k.right) / 2, (t.top + t.bottom - k.top - k.bottom) / 2); }).filter((x) => x > 0.75)]; });
  pastikan(n > 0 && !geser.length, `${geser.length} dari ${n} angka tidak di tengah: ${geser.map((x) => x.toFixed(1))}`);
  await pg.locator('#tabbar button[data-tab=hitung]').click();
});

await uji('Pencarian: kata yang cocok ditandai, dan kotak cari di Panduan membuka bagiannya', async () => {
  const tanda = async (sel, isi) => { await pg.locator(sel).fill(isi); await pg.waitForTimeout(250); return pg.evaluate(() => [...(CSS.highlights.get('cari') || [])].map((r) => r.toString().toLowerCase())); };
  await pg.evaluate(async () => { const { S, go } = await import('/js/app.js'); S.panduanTab = 'panduan'; await go('panduan'); });
  await pg.locator('#cariPanduan').waitFor();
  const h = await tanda('#cariPanduan', 'quarter mean');
  pastikan(h.includes('quarter') && h.includes('mean'), `tanda di Panduan: ${h}`);
  await pg.locator('#hasilPanduan [data-i]', { hasText: 'Membaca tabel hidrostatik' }).click();
  pastikan(await pg.locator('#pd-dstabel').evaluate((e) => e.open && e.closest('.pd-grup').open), 'bagian Panduan tidak terbuka');
  await tanda('#cariPanduan', 'zzzqq');
  await pg.locator('#hasilPanduan').getByText('Tidak ditemukan').waitFor();
  pastikan((await tanda('#cariPanduan', '')).length === 0, 'tanda tidak hilang saat kotak dikosongkan');
  await pg.evaluate(() => import('/js/panduan.js').then((m) => m.bukaBagian('hukum')));
  const per = await tanda('.per-cari', 'per08');
  pastikan(per.includes('per') && per.includes('8'), `tanda di Peraturan: ${per}`);
  await tanda('.per-cari', '');
  await pg.evaluate(() => import('/js/fitur-info.js').then((m) => m.bukaRiwayat()));
  pastikan((await tanda('#rwCari', 'v3.9')).includes('3.9'), 'nomor versi tidak ditandai');
  await lembar(pg).locator('[data-close]').last().click();
  await pg.evaluate(async () => { const { S, go } = await import('/js/app.js'); S.dataTab = 'sounding'; await go('data'); });
  const petugas = await tanda('#q', 'andi uji');
  pastikan(petugas.includes('andi') && await pg.locator('.it-cocok', { hasText: 'Petugas' }).first().isVisible(), `isian yang tidak tampil di kartu tidak dijelaskan: ${petugas}`);
  await tanda('#q', '');
});

await uji('Gambar tangki 3D mengikuti isian dan bisa diputar; contoh tabel mengikuti metode', async () => {
  await pg.evaluate(() => import('/js/app.js').then((m) => m.go('hitung')));
  await pg.locator('#vizSvg').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); // bukan di balik bilah hasil
  const isi = () => pg.locator('#vizSvg').innerHTML();
  const awal = await isi(); const k = await pg.locator('#vizSvg').boundingBox();
  await pg.mouse.move(k.x + 200, k.y + 60); await pg.mouse.down(); await pg.mouse.move(k.x + 100, k.y + 60); await pg.mouse.up();
  pastikan(await isi() !== awal && !/NaN|undefined/.test(await isi()), 'gambar tangki tidak berputar');
  await pg.locator('#segMetode [data-m=fraksi]').click();
  pastikan(await pg.locator('#vizTabel .il-tabel').count() === 2, 'contoh tabel fraksi tidak tampil');
  await pg.locator('#segMetode [data-m=interpolasi]').click();
  pastikan(await pg.locator('#vizTabel .il-tabel').count() === 1, 'contoh tabel interpolasi tidak tampil');
  // ullage: pita berhenti di permukaan, dan garis ukurnya ullage + tinggi cairan; dikembalikan sesudahnya
  const ujung = () => pg.locator('#vizSvg').evaluate((e) => { const y = (k) => e.querySelector(k).getBBox(); const b = y('.vz-bob'); const p = y('.vz-plate'); return { bandul: b.y + b.height, meja: p.y, teks: e.textContent }; });
  const semula = await pg.evaluate(async () => { const { S } = await import('/js/app.js'); return structuredClone(S.calc); });
  const pakai = (o) => pg.evaluate(async (x) => { const { S, go } = await import('/js/app.js'); Object.assign(S.calc, x); await go('panduan'); await go('hitung'); }, o);
  await pakai({ objek: 'darat', ukur: 'tinggi', tinggiMeja: '200', t: ['12345', '12346', '12347'] });
  let u = await ujung();
  pastikan(Math.abs(u.bandul - u.meja) < 1 && u.teks.includes('12.346 mm') && !u.teks.includes('Ullage'), 'tinggi cairan: bandul tidak sampai meja ukur');
  await pakai({ ukur: 'ullage', ullageAcuan: '15200', t: ['2853', '2854', '2855'] });
  u = await ujung();
  pastikan(u.meja - u.bandul > 60 && ['Ullage2.854 mm', 'Tinggi acuan15.200 mm', 'Tinggi cairan12.346 mm', '12,546 m'].every((x) => u.teks.includes(x)), `ullage: gambar tidak sesuai: ${JSON.stringify(u)}`);
  pastikan((await pg.locator('#vizSide').textContent()).includes('Ullage rata-rata'), 'ullage: rincian masih memakai bacaan tinggi');
  await pakai({ ullageAcuan: '15200', t: ['14800', '14800', '14800'] });
  const bertumpuk = () => pg.locator('#vizSvg').evaluate((e) => { const k = [...e.querySelectorAll('.vz-lbl, .vz-temp text')].map((x) => x.getBBox()); return k.some((a, i) => k.slice(i + 1).some((b) => a.x < b.x + b.width - 2 && b.x < a.x + a.width - 2 && a.y < b.y + b.height - 4 && b.y < a.y + a.height - 4)); });
  const tumpuk = await bertumpuk();
  pastikan(!tumpuk, 'tangki hampir kosong: tulisan bertumpuk');
  // air bebas, BSW, atap apung, dan koreksi trim hanya digambar bila diisi
  const lapis = () => pg.locator('#vizSvg').evaluate((e) => ['air', 'butir', 'ponton', 'rata'].filter((x) => e.querySelector(`.vz-${x}`)).join());
  await pakai({ ukur: 'tinggi', cairan: 'umum', ullageAcuan: '', t: ['9800', '9800', '9800'], airBebas: '', airTinggi: '', atapBerat: '', bsw: '', koreksiTrim: '' });
  pastikan(await lapis() === '', `lapisan tanpa isian ikut digambar: ${await lapis()}`);
  await pakai({ cairan: 'minyak', airBebas: '24000', atapBerat: '80000', bsw: '0.4' });
  pastikan(await lapis() === 'air,butir,ponton' && !await bertumpuk(), `tangki darat lengkap: ${await lapis()}`);
  await pakai({ objek: 'kapal', atapBerat: '', koreksiTrim: '-25' });
  pastikan(await lapis() === 'air,butir,rata' && !await bertumpuk() && !/NaN|undefined/.test(await isi()), `tangki kapal lengkap: ${await lapis()}`);
  await pakai(semula);
});

await uji('Setelan: cari menu lalu langsung menuju letaknya', async () => {
  await pg.locator('#tabbar button[data-tab=setelan]').click();
  await pg.locator('#cariSetelan').fill('desimal');
  await pg.locator('#hasilSetelan [data-i]').first().click();
  pastikan(await pg.locator('#segDT').isVisible(), 'Pembulatan tidak terbuka dari pencarian');
  await pg.locator('#cariSetelan').fill('meja ukur');
  await pg.locator('#hasilSetelan [data-i]').first().click();
  await pg.locator('#segData button.active', { hasText: 'Data Master' }).waitFor();
});

await uji('Hitung: ullage, air bebas, minyak bumi, dan koreksi trim dari tabel', async () => {
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  await pg.locator('#segUkur [data-v=ullage]').click();
  await pg.locator('#segCairan [data-v=minyak]').click();
  await pg.locator('#segObjek [data-o=darat]').click();
  await pg.locator('.lain-lipat:has(#f-airBebas) summary').click();
  const isi = { ullageAcuan: '15000', 't.0': '13000', 't.1': '13000', 't.2': '13000', 's.0': '35', 's.1': '35', 's.2': '35', suhuKalibrasi: '28', tinggiMeja: '0', muai: '0,0000348', v1: '100000', v2: '100500', airBebas: '500', density: '0,85', vcf: '0,9835', bsw: '0,5' };
  for (const [k, v] of Object.entries(isi)) await pg.fill(`[id="f-${k}"]`, v);
  await pg.locator('#btnSimpan:not([disabled])').waitFor();
  const rinci = await pg.locator('#detail').innerText();
  pastikan(/Volume tanpa air bebas/i.test(rinci) && /Volume bersih 15/i.test(rinci), `rincian tidak lengkap: ${rinci}`);
  await pg.locator('#segObjek [data-o=kapal]').click();
  await pg.locator('#btnTrimTabel').click();
  for (const [k, v] of Object.entries({ depan: '5', belakang: '6,5', t1: '1', k1: '-10', t2: '2', k2: '-20' })) await lembar(pg).locator(`[data-tr=${k}]`).fill(v);
  const arah = async (depan) => { await lembar(pg).locator('[data-tr=depan]').fill(depan); return [await lembar(pg).locator('#trArah').textContent(), Math.sign(parseFloat(await lembar(pg).locator('#trGambar').evaluate((x) => x.style.getPropertyValue('--a'))))]; };
  pastikan(JSON.stringify([await arah('8'), await arah('5')]) === '[["ke haluan",1],["ke buritan",-1]]', 'arah miring kapal di gambar trim terbalik'); // buritan di kiri: turun = berlawanan jarum jam
  await lembar(pg).locator('#trPakai').click();
  pastikan(await pg.locator('#f-koreksiTrim').inputValue() === '-15', 'koreksi trim tidak terisi');
  await pg.locator('#btnTrimTabel').click();
  pastikan(await lembar(pg).locator('#trLuar').isHidden(), 'trim di antara kolom diperingatkan');
  await lembar(pg).locator('[data-tr=t2]').fill('1,2');
  await lembar(pg).locator('#trLuar').waitFor();
  await lembar(pg).locator('[data-close]').first().click();
  // kembali seperti semula untuk uji berikutnya
  for (const s of ['#segUkur [data-v=tinggi]', '#segCairan [data-v=umum]', '#segObjek [data-o=darat]']) await pg.locator(s).click();
});

await uji('Hitung: tangki beratap apung', async () => {
  const S = (f, x) => pg.evaluate(f, x);
  const semula = await S(() => structuredClone(window.__app.S.calc));
  const isi = async (o) => { for (const [k, v] of Object.entries(o)) await pg.fill(`[id="f-${k}"]`, v); };
  const kgm = () => pg.locator('#rVal').textContent();
  const pesan = () => pg.locator('#alerts').textContent();
  try {
    await S(async () => {
      const { S, db, loadAll, go } = window.__app; const { newCalc } = await import('/js/app.js');
      await db.put('tangki', { id: 'atap1', nomor: 'ATAP-1', perusahaanId: S.perusahaan[0].id, suhuKalibrasi: '28', tinggiMeja: '0', muai: '0,0000348', metode: 'interpolasi', atapBerat: '120000', atapAcuan: '0,75' });
      await db.put('tangki', { id: 'atap2', nomor: 'ATAP-2', perusahaanId: S.perusahaan[0].id, suhuKalibrasi: '28', tinggiMeja: '0', muai: '0,0000348', metode: 'interpolasi' });
      await loadAll(); S.editId = null; S.calc = newCalc(); await go('data'); await go('hitung');
    });
    await isi({ 't.0': '10000', 's.0': '35', suhuKalibrasi: '28', tinggiMeja: '0', muai: '0,0000348', v1: '5000000', v2: '5005000', density: '0,8' });
    const polos = await kgm();
    await pg.locator('#atapLipat summary').click();
    // 5.000.000 × 1,00024 (atau faktor tanpa pembulatan) − 120.000 ÷ 0,8 = 150.000 L
    await isi({ atapBerat: '120000' });
    const beda = (a, b) => Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, ''));
    pastikan(beda(polos, await kgm()) === 120000, `atap 120.000 kg mengurangi ${beda(polos, await kgm())} KGM`);
    // tabel sudah dikoreksi pada 0,75: 150.000 − 160.000 = −10.000 L, jadi beratnya bertambah 8.000 KGM
    await pg.locator('#segAtap [data-v=sudah]').click();
    pastikan((await pesan()).includes('Density acuan atap belum diisi') && await pg.locator('#btnSimpan').isDisabled(), 'density acuan kosong tetap bisa disimpan');
    await isi({ atapAcuan: '0,75' });
    pastikan(beda(await kgm(), polos) === 8000, `selisih density acuan ${beda(await kgm(), polos)} KGM`);
    await pg.locator('#segAtap [data-v=belum]').click();
    pastikan(beda(polos, await kgm()) === 120000, 'density acuan masih terpakai sesudah memilih Belum termasuk');
    await isi({ 't.0': '1500', v1: '750000', v2: '755000' });
    pastikan((await pesan()).includes('zona kritis'), 'cairan rendah tidak diperingatkan');
    // tangki tersimpan mengisi berat atapnya; tangki lain tidak mewarisinya
    await pg.selectOption('#selTangki', 'atap1');
    pastikan(await pg.locator('#f-atapBerat').inputValue() === '120000' && await pg.locator('#f-atapAcuan').inputValue() === '0,75', 'berat atap tangki tersimpan tidak terisi');
    await pg.selectOption('#selTangki', 'atap2');
    pastikan(await pg.locator('#f-atapBerat').inputValue() === '' && await pg.locator('#f-atapAcuan').count() === 0, 'berat atap tangki lama terbawa');
    // pilihan tangki dilepas: berat atapnya tidak boleh tertinggal untuk tangki yang diketik sendiri
    await pg.selectOption('#selTangki', 'atap1');
    await pg.selectOption('#selTangki', '');
    pastikan(!(await S(() => window.__app.S.calc.atapBerat)), 'berat atap tertinggal sesudah pilihan tangki dilepas');
    if (!(await pg.locator('#atapLipat').evaluate((d) => d.open))) await pg.locator('#atapLipat summary').click();
    await isi({ atapBerat: '120000' });
    await pg.locator('#segObjek [data-o=kapal]').click();
    pastikan(await pg.locator('#atapLipat').count() === 0 && !(await S(() => window.__app.S.calc.atapBerat)), 'berat atap terbawa ke tangki kapal');
  } finally {
    await S(async (c) => { const { S, db, loadAll, go } = window.__app; for (const id of ['atap1', 'atap2']) await db.del('tangki', id); await loadAll(); S.calc = c; await go('data'); await go('hitung'); }, semula);
  }
});

await uji('Isian tidak terbawa keliru: sesudah menyimpan minyak bumi, menyalin, dan berganti tangki', async () => {
  const jam = await pg.evaluate(() => Date.now());
  const isi = async (o) => { for (const [k, v] of Object.entries(o)) await pg.fill(`[id="f-${k}"]`, v); };
  const calc = () => pg.evaluate(() => structuredClone(window.__app.S.calc));
  await pg.evaluate(async () => { const { db, loadAll, S, go } = window.__app; for (const n of ['A', 'B']) await db.put('tangki', { id: `uji${n}`, nomor: `UJI-${n}`, perusahaanId: S.perusahaan[0].id, lokasi: n === 'A' ? 'Uji' : '', suhuKalibrasi: '28', tinggiMeja: '0', muai: '0,0000348', metode: 'interpolasi' }); await loadAll(); await go('data'); await go('hitung'); });
  await pg.selectOption('#selTangki', 'ujiA');
  await pg.locator('#segUkur [data-v=ullage]').click();
  await pg.locator('#segCairan [data-v=minyak]').click();
  await isi({ ullageAcuan: '15000', 't.0': '13000', 't.1': '13000', 't.2': '13000', 's.0': '35', 's.1': '35', 's.2': '35', v1: '100000', v2: '100500', density: '0,85', vcf: '0,9835', bsw: '0,5' });
  await pg.locator('#btnSimpan:not([disabled])').click();
  await lembar(pg).locator('.btn[data-ok], .btn[type=submit], .foot .btn:last-child, .sheet-foot .btn:last-child').last().click();
  await pg.waitForFunction((t) => window.__app.S.sounding.some((s) => s.input.vcf && s.noTangki === 'UJI-A') && !window.__app.S.calc.t[0], jam);
  let c = await calc();
  pastikan(c.cairan === 'minyak' && c.density === '0,85' && c.ukur === 'ullage' && c.ullageAcuan === '15000', `dasar hitung tidak terbawa: ${JSON.stringify(c)}`);
  pastikan(!c.vcf && !c.bsw && !c.airBebas, 'VCF, BSW, atau air bebas lama terbawa');
  await pg.evaluate(() => { document.querySelectorAll('#sheet-root [data-close]').forEach((x) => x.click()); });
  await pg.selectOption('#selTangki', 'ujiB');
  c = await calc();
  pastikan(c.tangkiId === 'ujiB' && !c.ullageAcuan, 'tinggi acuan tangki lama terbawa');
  pastikan(c.lokasi === '', `lokasi tangki lama terbawa: ${c.lokasi}`);
  const id = await pg.evaluate(() => window.__app.S.sounding.find((s) => s.input.vcf && s.noTangki === 'UJI-A').id);
  await pg.evaluate(() => { const { S, go } = window.__app; S.dataTab = 'sounding'; S.q = ''; return go('data'); });
  // kartu ringkas: tanpa tombol sinkron dan salin, satuannya KGM saja, kode cek tepat di bawah angkanya
  const krt = pg.locator(`#list .item[data-id="${id}"]`);
  const tombol = await krt.locator('.item-actions button').evaluateAll((l) => l.map((x) => x.dataset.a).join());
  pastikan(tombol === 'baS,pdfS,contohS,editS,delS' && !/\bMT\b/.test(await krt.innerText()), 'kartu sounding tidak ringkas');
  await pg.evaluate(async (x) => { const { db, loadAll, S, go } = window.__app; await db.del('sounding', x); for (const n of ['A', 'B']) await db.del('tangki', `uji${n}`); await loadAll(); Object.assign(S.calc, { tangkiId: '', noTangki: '' }); await go('data'); await go('hitung'); }, id);
  for (const s of ['#segUkur [data-v=tinggi]', '#segCairan [data-v=umum]']) await pg.locator(s).click();
});

await uji('Angka tabel dari baris lama: ditandai saat tinggi cairan pindah baris, tidak saat mengetik atau bila barisnya sama', async () => {
  const isi = async (o) => { for (const [k, v] of Object.entries(o)) await pg.fill(`[id="f-${k}"]`, v); };
  const tanda = () => pg.evaluate(() => ['v1', 'v2', 'vFraksi'].filter((k) => { const h = document.getElementById(`hint-${k}`); return h.offsetParent && h.querySelector('button'); }).join());
  const harus = async (mau, ket) => { const t = await tanda(); pastikan(t === mau, `${ket}: tanda di "${t}", seharusnya "${mau}"`); };
  const mulai = () => pg.evaluate(async () => { const { S, go } = window.__app; const { newCalc } = await import('/js/app.js'); S.editId = null; S.calc = newCalc(); await go('data'); await go('hitung'); });
  const tangki = () => pg.evaluate(() => window.__app.S.tangki.find((t) => t.id === 'ujiBrs'));
  const dasar = { 's.0': '50', suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348' };
  await pg.evaluate(async () => { const { db, loadAll, S } = window.__app; await db.put('tangki', { id: 'ujiBrs', nomor: 'UJI-BRS', perusahaanId: S.perusahaan[0].id, lokasi: 'Uji', suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348', metode: 'interpolasi' }); await loadAll(); });
  try {
    // angka diketik lebih dulu, tinggi menyusul huruf demi huruf: tidak ada tanda di tengah ketikan
    await mulai();
    await isi({ v1: '3595150', v2: '3598084', density: '0,9046', ...dasar });
    for (const h of '12346') { await pg.locator('[id="f-t.0"]').press(h); await harus('', `mengetik ${h}`); }
    await pg.locator('[id="f-t.0"]').press('Tab');
    await isi({ 't.0': '12349' });
    await harus('', 'baris yang sama');
    await isi({ 't.0': '9250' });
    await harus('v1,v2', 'pindah baris');
    pastikan(/baris 12,54 m/.test(await pg.locator('#hint-v1').innerText()) && /baris 12,55 m/.test(await pg.locator('#hint-v2').innerText()), 'baris asal tidak disebut');
    pastikan(/dari baris 12,54 m, padahal tinggi cairan sekarang di baris 9,45 m/.test(await pg.locator('#alerts').innerText()), 'peringatan hasil tidak ada');
    pastikan(/Periksa angka tabel/.test(await pg.locator('#rSub').innerText()), 'bilah hasil tidak menandai');
    await foto(pg, 'baris-lama');
    await isi({ 't.0': '12346' });
    await harus('', 'tinggi dikembalikan');
    await isi({ 't.0': '9250', v1: '2700100' });
    await harus('v2', 'V1 sudah dibaca ulang');
    await pg.locator('#rMain').click();
    pastikan(await pg.evaluate(() => document.activeElement.id) === 'f-v2', 'bilah hasil tidak menuju kolom yang ditandai');
    await pg.locator('#hint-v2 button').click();
    await harus('', 'dinyatakan sesuai');
    pastikan(/MT/.test(await pg.locator('#rSub').innerText()), 'bilah hasil masih menandai');
    // fraksi: sisa mm punya baris sendiri
    await pg.locator('#segMetode [data-m=fraksi]').click();
    await isi({ 't.0': '9254', vFraksi: '1200' });
    await harus('', 'fraksi baru diisi');
    await isi({ 't.0': '9257' });
    await harus('vFraksi', 'sisa mm berganti');
    // disimpan dengan tanda: diperingatkan, dan angkanya tidak masuk tabel tangki pada baris yang baru
    await mulai();
    await pg.selectOption('#selTangki', 'ujiBrs'); // sekaligus memilih pengguna jasanya
    await isi({ ...dasar, 't.0': '12346', v1: '3595150', v2: '3598084', density: '0,9046' });
    await isi({ 't.0': '9250' });
    await pg.locator('#btnSimpan:not([disabled])').click();
    pastikan(/Angka tabel kalibrasi masih dari baris/.test(await lembar(pg).innerText()), 'lembar simpan tidak memperingatkan');
    await lembar(pg).locator('#btnDoSave').click();
    await pg.waitForFunction(() => window.__app.S.sounding.some((s) => s.noTangki === 'UJI-BRS') && !window.__app.S.calc.t[0]);
    pastikan(!(await tangki()).tabel, `angka baris lama masuk tabel tangki: ${(await tangki()).tabel}`);
    await pg.evaluate(() => { document.querySelectorAll('#sheet-root [data-close]').forEach((x) => x.click()); });
    // sounding tersimpan tanpa catatan baris (versi lama): tidak ditandai sampai tingginya diganti, dan Batal tidak bertanya
    const id = await pg.evaluate(async () => { const { db, loadAll, S } = window.__app; const s = structuredClone(S.sounding.find((x) => x.noTangki === 'UJI-BRS')); delete s.raw.baris; await db.put('sounding', s); await loadAll(); S.dataTab = 'sounding'; S.q = ''; await window.__app.go('data'); return s.id; });
    await pg.locator(`#list [data-id="${id}"] [data-a=editS], #list [data-a=editS][data-id="${id}"]`).first().click();
    await pg.locator('.mode-bar.edit').waitFor();
    await harus('', 'sounding lama dibuka');
    await isi({ 't.0': '9350' });
    await harus('v1,v2', 'sounding lama diganti tingginya');
    await isi({ 't.0': '9250' });
    await pg.locator('#btnBatalEdit').click();
    await pg.locator('.mode-bar.edit').waitFor({ state: 'detached' });
    // catatan baris bukan perubahan isi: Laporan BA yang menyimpan salinan lamanya tidak dianggap berbeda
    const bedaBa = await pg.evaluate(async (x) => {
      const { rencanaBa } = await import('/js/samakan.js'); const { S } = window.__app; const s = S.sounding.find((y) => y.id === x); const salin = structuredClone(s);
      s.raw = { ...s.raw, baris: { v1: 9450, v2: 9460 } };
      try { return rencanaBa({ id: 'x', pairs: [{ awalId: x, awal: salin, akhir: null, hasilMT: salin.hasil.massaMT }], totalMT: salin.hasil.massaMT }).beda; } finally { delete s.raw.baris; }
    }, id);
    pastikan(!bedaBa.length, `catatan baris dianggap perubahan: ${JSON.stringify(bedaBa)}`);
    // terisi dari tabel tangki: ikut pindah sendiri tanpa tanda
    await pg.evaluate(async () => { const { db, loadAll, S } = window.__app; const t = S.tangki.find((x) => x.id === 'ujiBrs'); await db.put('tangki', { ...t, tabel: '945:2700100;946:2703000;1254:3595150;1255:3598084' }); await loadAll(); });
    await mulai();
    await pg.selectOption('#selTangki', 'ujiBrs');
    await isi({ ...dasar, 't.0': '12346', density: '0,9046' });
    await isi({ 't.0': '9250' });
    pastikan(await pg.locator('#f-v1').inputValue() === '2700100', 'tabel tangki tidak ikut pindah');
    await harus('', 'terisi dari tabel tangki');
  } finally {
    await pg.evaluate(async () => { document.querySelectorAll('#sheet-root [data-close]').forEach((x) => x.click()); const { db, loadAll, S } = window.__app; for (const s of S.sounding.filter((x) => x.noTangki === 'UJI-BRS')) await db.del('sounding', s.id); await db.del('tangki', 'ujiBrs'); await loadAll(); });
    await mulai();
  }
});

await uji('Angka tabel dari tangki lama: yang terisi otomatis diganti, yang diketik ditandai, yang diketik sebelum memilih tangki dibiarkan', async () => {
  const isi = async (o) => { for (const [k, v] of Object.entries(o)) await pg.fill(`[id="f-${k}"]`, v); };
  const pilih = (id) => pg.selectOption('#selTangki', id && `gt${id}`);
  const lihat = () => pg.evaluate(() => ['v1', 'v2'].map((k) => `${document.getElementById(`f-${k}`).value}${document.querySelector(`#hint-${k} button`) ? '!' : ''}`).join(' '));
  const harus = async (mau, ket) => { const t = await lihat(); pastikan(t === mau, `${ket}: "${t}", seharusnya "${mau}"`); };
  const mulai = () => pg.evaluate(async () => { const { S, go } = window.__app; const { newCalc } = await import('/js/app.js'); S.editId = null; S.calc = newCalc(); await go('data'); await go('hitung'); });
  // A dan C punya tabel tersimpan, B dan D tidak; nomor B memuat tanda HTML
  await pg.evaluate(async () => {
    const { db, loadAll, S } = window.__app;
    for (const [n, x] of Object.entries({ A: { tabel: '1254:3595150;1255:3598084' }, B: { nomor: 'GT<i>B' }, C: { tabel: '1254:1111000;1255:1112000' }, D: {} })) await db.put('tangki', { id: `gt${n}`, nomor: `GT-${n}`, perusahaanId: S.perusahaan[0].id, lokasi: 'Uji', suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348', metode: 'interpolasi', ...x });
    await loadAll();
  });
  const bacaan = { 't.0': '12346', 's.0': '50', density: '0,9046' };
  try {
    await mulai();
    await pilih('A'); await isi(bacaan);
    await harus('3595150 3598084', 'terisi dari tabel A');
    await pilih('B');
    await harus(' ', 'B tanpa tabel');
    pastikan(await pg.locator('#btnSimpan').isDisabled(), 'hasil tangki lama masih bisa disimpan');
    await pilih('A');
    await harus('3595150 3598084', 'kembali ke A');
    await pilih('C');
    await harus('1111000 1112000', 'terisi dari tabel C');
    await pg.locator('.lain-lipat:has(#f-airBebas) summary').click();
    await isi({ airBebas: '500' });
    await pilih('');
    await harus('1111000 1112000', 'pilihan dikosongkan');
    const air = await pg.evaluate(() => [document.getElementById('f-airBebas').value, window.__app.S.calc.airBebas]);
    pastikan(air[0] === air[1], `air bebas di layar "${air[0]}", yang dihitung "${air[1]}"`);
    await pilih('B');
    await harus(' ', 'C, kosong, lalu B');
    // diketik saat B terpilih, lalu pindah ke D
    await isi({ v1: '2000100', v2: '2002000' });
    await pilih('D');
    await harus('2000100! 2002000!', 'ketikan B di D');
    pastikan((await pg.locator('#hint-v1').innerText()).includes('tangki sebelumnya (GT<i>B)'), 'tangki asal tidak disebut apa adanya');
    pastikan(/masih dari tangki sebelumnya/.test(await pg.locator('#alerts').innerText()) && /Periksa angka tabel/.test(await pg.locator('#rSub').innerText()), 'hasil tidak menandai');
    await foto(pg, 'tangki-lama');
    const catat = () => pg.evaluate(async () => { const { barisDariSounding } = await import('/js/tabel.js'); const { lastCalc } = await import('/js/isian-hitung.js'); return Object.keys(barisDariSounding(lastCalc.tabel, 'interpolasi', 1, 2, NaN, window.__app.S.calc.baris).cm).join(); });
    pastikan(await catat() === '', 'angka tangki lama akan masuk tabel tangki baru');
    await pilih('B');
    await harus('2000100 2002000', 'kembali ke B');
    await pilih(''); await pilih('D');
    await harus('2000100! 2002000!', 'B, kosong, lalu D');
    await isi({ v1: '2500100' });
    await harus('2500100 2002000!', 'V1 dibaca ulang');
    await pg.locator('#hint-v2 button').click();
    await harus('2500100 2002000', 'dinyatakan sesuai');
    pastikan(await catat() === '1254,1255', 'angka yang sudah sesuai tidak dicatat');
    // diketik sebelum ada tangki terpilih: milik tangki yang baru dipilih
    await mulai();
    await isi({ ...bacaan, suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348', v1: '2000100', v2: '2002000' });
    await pilih('D');
    await harus('2000100 2002000', 'diketik sebelum memilih tangki');
  } finally {
    await pg.evaluate(async () => { const { db, loadAll } = window.__app; for (const n of 'ABCD') await db.del('tangki', `gt${n}`); await loadAll(); });
    await mulai();
  }
});

await uji('Salinan data: ikut Data Master sendiri bila belum dicetak, yang sudah dicetak dan angkanya tidak diubah diam-diam', async () => {
  const hasil = await pg.evaluate(async () => {
    const { S, db, loadAll } = window.__app;
    const { segarkanSalinan } = await import('/js/fitur-ba.js');
    const dasar = S.sounding.find((s) => s.pegawai?.id);
    const pr = { id: 'ujiPr', nama: 'PT Nama Baru', npwp: '', nitku: '', alamat: '' };
    await db.put('perusahaan', pr);
    await db.put('tangki', { id: 'ujiT', nomor: 'UJI-T', perusahaanId: 'ujiPr', tinggiMeja: '999' });
    const buat = (id, x = {}) => ({ ...structuredClone(dasar), id, noTangki: 'UJI-T', raw: { ...dasar.raw, tangkiId: 'ujiT', noTangki: 'UJI-T' }, verifikasi: undefined, perusahaan: { ...pr, nama: 'PT Nama Lama' }, ...x });
    const a = buat('sgrA'); const b = buat('sgrB', { verifikasi: { kode: 'ABCDE23456', h: 'x' } });
    const lap = (id, x = {}) => ({ id, noBaPfp: id, tglBaPfp: '2026-01-02', pairs: [{ awalId: 'sgrA', akhirId: '', awal: structuredClone(a), akhir: null, hasilMT: a.hasil.massaMT }], totalMT: a.hasil.massaMT, updatedAt: 1, ...x });
    for (const s of [a, b]) await db.put('sounding', s);
    for (const r of [lap('sgrL1'), lap('sgrL2', { verifikasi: { kode: 'FGHJK23456', h: 'x' } })]) await db.put('laporan', r);
    await loadAll();
    await segarkanSalinan();
    const c = (id) => S.sounding.find((s) => s.id === id); const l = (id) => S.laporan.find((s) => s.id === id);
    const out = { a: c('sgrA').perusahaan.nama, b: c('sgrB').perusahaan.nama, l1: l('sgrL1').pairs[0].awal.perusahaan.nama, l2: l('sgrL2').pairs[0].awal.perusahaan.nama, massa: c('sgrA').hasil.massaMT === dasar.hasil.massaMT, meja: c('sgrA').raw.tinggiMeja === dasar.raw.tinggiMeja, urut: l('sgrL1').updatedAt === 1 };
    for (const id of ['sgrL1', 'sgrL2']) await db.del('laporan', id);
    return out;
  });
  pastikan(JSON.stringify(hasil) === JSON.stringify({ a: 'PT Nama Baru', b: 'PT Nama Lama', l1: 'PT Nama Baru', l2: 'PT Nama Lama', massa: true, meja: true, urut: true }), JSON.stringify(hasil));
  // tinggi meja berubah sehingga tepat di baris tabel, dan baris berikutnya tidak ada di tabel: V2 hanya dikosongkan bila berasal dari baris lain
  const v2 = await pg.evaluate(async () => {
    const { S } = window.__app;
    const { newCalc } = await import('/js/app.js'); const { calcInput } = await import('/js/isian-hitung.js'); const { rencanaSounding } = await import('/js/samakan.js'); const { hitung } = await import('/js/calc.js');
    const o = S.settings.opts;
    const rencana = (tinggiMeja) => {
      const raw = { ...newCalc(), metode: 'interpolasi', t: ['1995', '', ''], s: ['30', '', ''], suhuKalibrasi: '28', tinggiMeja, muai: '0,0000348', density: '0,9', v1: '100000', v2: '100500', tangkiId: 'ujiV2', noTangki: 'UJI-V2' };
      S.tangki.push({ id: 'ujiV2', nomor: 'UJI-V2', suhuKalibrasi: '28', tinggiMeja: '5', muai: '0,0000348', tabel: '200:100000' });
      try { const { baru } = rencanaSounding({ id: 'x', noTangki: 'UJI-V2', opts: o, raw, input: calcInput(raw, o), hasil: hitung(calcInput(raw, o), o) }); return [baru?.raw.v2, baru?.hasil.vApp]; } finally { S.tangki.pop(); }
    };
    return [rencana('10'), rencana('15')]; // 2,005 m dan 2,010 m menjadi 2,000 m
  });
  pastikan(JSON.stringify(v2) === JSON.stringify([['100500', 100000], ['', 100000]]), `V2 sesudah tinggi meja berubah: ${JSON.stringify(v2)}`);
  // Ubah sounding yang datanya berbeda dengan Data Master: ditawari dulu, dan boleh tetap memakai data lama
  await pg.evaluate(async () => { const { S, go, loadAll } = window.__app; await loadAll(); S.dataTab = 'sounding'; S.q = ''; return go('data'); });
  await foto(pg, 'daftar-sounding');
  await pg.locator('#list [data-a=editS][data-id=sgrB]').click();
  await lembar(pg).getByText('PT Nama Baru').waitFor();
  await foto(pg, 'pakai-terbaru');
  await lembar(pg).locator('[data-lain]').click();
  await pg.locator('.mode-bar.edit').waitFor();
  await pg.evaluate(async () => { const { S, db, loadAll, go } = window.__app; for (const id of ['sgrA', 'sgrB']) await db.del('sounding', id); await db.del('tangki', 'ujiT'); await db.del('perusahaan', 'ujiPr'); await loadAll(); S.editId = null; Object.assign(S.calc, { tangkiId: '', noTangki: '' }); await go('data'); return go('hitung'); });
});

await uji('Draft survey: dua survei terpisah, pengaman isian, laporan dari keduanya, PDF, ubah, rekap, dan cadangan', async () => {
  const tab = (t) => pg.locator(`#tabbar button[data-tab=${t}]`).click();
  const isi = async (o) => { for (const [x, v] of Object.entries(o)) await pg.locator(`#ds-awal-${x}`).fill(v); };
  const catatan = () => pg.locator('.ds-catat .alert.err').allInnerTexts();
  const hasil = () => pg.locator('.resultbar').innerText();
  await tab('draft');
  await pg.locator('#ds-kapal-lbp').waitFor();
  await foto(pg, 'draft-kosong', true);
  // pembaca angka melayang: kolom sebelahnya tidak bergeser
  const y = async (id) => (await pg.locator(id).boundingBox()).y - (await pg.locator('#ds-kapal-lbp').boundingBox()).y;
  const tadi = [await y('#ds-kapal-lightship'), await y('#ds-awal-haluanKi')];
  await pg.locator('#ds-kapal-lbp').fill('200.5');
  await pg.locator('.baca-angka.tampil').waitFor();
  pastikan(tadi[0] === await y('#ds-kapal-lightship') && tadi[1] === await y('#ds-awal-haluanKi'), 'kolom bergeser saat mengetik');
  await foto(pg, 'draft-ketik');
  await pg.locator('#ds-kapal-lbp').fill('200');
  pastikan(/Isi dulu.*Haluan kiri/.test(await hasil()), 'isian berikutnya tidak ditunjuk');
  // letak angka draft: tampil sejak awal, tanda dibuat dari pilihan arah, gambar dan isian mengikuti
  const jarakSimpan = () => pg.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => localStorage[k]?.includes('"tunggal":true')))).kapal.jarakH);
  pastikan(await pg.locator('#ds-j-jarakH').isVisible() && await pg.locator('#dsKetJarak').isVisible(), 'letak angka draft tidak tampil sejak awal');
  await pg.locator('#ds-j-jarakH').fill('1,2');
  pastikan(await jarakSimpan() === '1,2' && (await pg.locator('#dsGambarJarak').textContent()).includes('+1,20 m'), 'jarak di belakang FP harus plus');
  await pg.locator('.ds-jarak label:has([data-arah=jarakH][value="-"])').click();
  pastikan(await jarakSimpan() === '-1,2' && (await pg.locator('#dsGambarJarak').textContent()).includes('−1,20 m'), 'jarak di depan FP harus minus');
  // tiap tanda draft menempel di lambung atau kemudi (dulu menggantung di depan FP dan di belakang AP), dan garisnya bergeser saat arahnya berganti
  const jarakGambar = await pg.evaluate(() => {
    const w = document.querySelector('#dsGambarJarak'); const lepas = []; const gerak = [];
    for (const k of ['jarakB', 'jarakT', 'jarakH']) {
      const semula = document.querySelector(`[data-arah=${k}]:checked`);
      for (const r of [...document.querySelectorAll(`[data-arah=${k}]`)].sort((a) => (a === semula ? -1 : 1)).concat(semula)) {
        const ganti = !r.checked; r.click();
        const a = w.getAnimations({ subtree: true }); if (ganti) gerak.push(a.length); a.forEach((x) => x.finish());
        const badan = [...w.querySelectorAll('.il-lambung, .il-kemudi')];
        const x = +w.querySelector(`[data-pindah=${k}]`).dataset.x;
        for (let y = 49; y < 112; y += 1) for (const dx of [-5, 0, 5]) { // tanpa celah dari dasar sampai atas
          if (!badan.some((b) => b.isPointInFill(new DOMPoint(x + dx, y)))) lepas.push(`${k}${r.value} ${x + dx},${y}`);
        }
      }
    }
    return { lepas, gerak, tenang: matchMedia('(prefers-reduced-motion: reduce)').matches };
  });
  pastikan(!jarakGambar.lepas.length, `tanda draft tidak menempel di kapal: ${jarakGambar.lepas}`);
  pastikan(jarakGambar.gerak.length === 6 && jarakGambar.gerak.every((n) => (jarakGambar.tenang ? n === 0 : n >= 3)), `garis draft tidak bergeser: ${jarakGambar.gerak}`);
  await pg.locator('.ds-jarak label:has([data-arah=jarakH][value=""])').click();
  await pg.locator('#ds-j-jarakH').fill('-1,2');
  pastikan(await jarakSimpan() === '-1,2' && await pg.locator('#ds-j-jarakH').inputValue() === '1,2', 'minus yang diketik tidak pindah ke pilihan arah');
  const lebih = await pg.evaluate(() => [...document.querySelectorAll('.ds-kondisi > *')].filter((e) => e.getBoundingClientRect().right > e.closest('.card').getBoundingClientRect().right).map((e) => e.id || e.className));
  pastikan(!lebih.length, `isian draft keluar dari kartunya: ${lebih}`);
  await foto(pg, 'draft-jarak', true);
  await pg.locator('#ds-j-jarakB').fill('0');
  pastikan(!await pg.locator('#dsKetJarak').isVisible(), 'catatan jarak kosong tetap tampil');
  await pg.locator('.ds-jarak label:has([data-arah=jarakH][value=""])').click();
  for (const x of ['H', 'B']) await pg.locator(`#ds-j-jarak${x}`).fill('');
  const awal = { haluanKi: '8', haluanKa: '8', tengahKi: '9', tengahKa: '9', buritanKi: '10', buritanKa: '10', disp: '40000', tpc: '50', lcf: '2', dmtc: '10', rho: '1,02', ballast: '1000' };
  await isi(awal);
  pastikan((await hasil()).includes('38.914,341'), await hasil());
  await pg.locator('#dsBulat').click();
  pastikan((await pg.locator('#dsRincianBulat').innerText()).includes('39.914,341'), 'rincian pembulatan tidak lengkap');
  await foto(pg, 'draft-terisi', true);
  await ketukPanah(pg, '#dsBulat');
  pastikan(!await pg.locator('#dsBulatWrap').isVisible(), 'ketukan di panah tidak menutup Rincian Pembulatan');
  // pengaman: bacaan terpuntir, salah kolom, dan lebih ringan daripada kapal kosong
  const coba = async (o, kata, layar) => { await isi(o); await pg.locator('#ds-awal-lain').focus(); await pg.locator('#ds-awal-ballast').focus(); const c = (await catatan()).join(' '); pastikan(c.includes(kata), `pengaman "${kata}" tidak muncul: ${c}`); pastikan(!/38\.914|MT:/.test(await hasil()), 'hasil janggal tetap tampil'); if (layar) await foto(pg, layar, true); await isi(awal); };
  await coba({ haluanKi: '7,9', haluanKa: '8,1', tengahKi: '9,1', tengahKa: '8,9', buritanKi: '9,9', buritanKa: '10,1' }, 'Arah miringnya tidak sama', 'draft-patah');
  await coba({ disp: '4000' }, 'terlalu kecil');
  await coba({ dmtc: '430' }, 'bukan MTC-nya');
  await coba({ rho: '1020' }, 'tidak mungkin');
  await pg.locator('#ds-kapal-lightship').fill('39900');
  await coba({}, 'lebih ringan daripada kapal kosong');
  await pg.locator('#btnSimpan').click();
  pastikan(await lembar(pg).count() === 0, 'hasil yang tidak mungkin bisa disimpan');
  await pg.locator('#ds-kapal-lightship').fill('8900');
  // titik ribuan: hasil ditahan
  await pg.locator('#ds-awal-ballast').fill('1.250');
  pastikan(!(await hasil()).includes('38.'), 'angka bertitik ribuan tetap dihitung');
  await pg.locator('#ds-awal-ballast').fill('1000');
  // isian tidak hilang saat pindah menu
  await tab('hitung');
  await pg.locator('#segUkur').waitFor();
  await tab('draft');
  pastikan((await hasil()).includes('38.914,341'), 'isian hilang setelah pindah ke Sounding');
  const simpan = async (kondisi, waktu, nama) => {
    await pg.locator('#btnSimpan').click();
    if (nama) await lembar(pg).locator('[name=namaKapal]').fill(nama);
    await lembar(pg).locator(`.ds-saat label:has([value=${kondisi}])`).click();
    await lembar(pg).locator('[name=waktu]').fill(waktu);
    await lembar(pg).locator('[name=barang]').fill('Batu bara');
    await foto(pg, `draft-simpan-${kondisi}`);
    await lembar(pg).locator('#ssSimpan').click();
    await lembar(pg).locator('#lsLihat').waitFor();
    await foto(pg, `draft-sesudah-${kondisi}`);
  };
  await simpan('awal', '2026-01-10T08:00', 'MV Uji Draft');
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  // survei kedua: data kapal sudah terisi dan tersimpan di Data Master
  pastikan(await pg.locator('#ds-kapal-lbp').inputValue() === '200' && await pg.locator('#ds-awal-disp').inputValue() === '', 'formulir survei kedua keliru');
  pastikan(await pg.evaluate(() => window.__app.S.kapal.some((k) => k.nama === 'MV Uji Draft' && k.lbp === '200')), 'data kapal tidak tersimpan');
  await isi({ ...awal, haluanKi: '2', haluanKa: '2', tengahKi: '3', tengahKa: '3', buritanKi: '4', buritanKa: '4', disp: '10000', tpc: '45' });
  await simpan('akhir', '2026-01-12T17:00');
  await lembar(pg).locator('#lsLap').click();
  await lembar(pg).locator('.ds-hasil', { hasText: '29.863.609 KGM' }).waitFor();
  pastikan(await lembar(pg).locator('#ldArah .active').innerText() === 'Bongkar', 'kegiatan tidak disarankan dari selisihnya');
  await foto(pg, 'draft-laporan');
  await lembar(pg).locator('#ldArah [data-v=muat]').click();
  pastikan(await lembar(pg).locator('#ldSimpan').isDisabled(), 'laporan dengan arah terbalik bisa disimpan');
  await lembar(pg).locator('#ldArah [data-v=bongkar]').click();
  await lembar(pg).locator('#ldSimpan').click();
  const kartu = pg.locator('#list .item', { hasText: 'MV Uji Draft' });
  await kartu.waitFor();
  pastikan((await kartu.innerText()).includes('29.863.609 KGM'), 'berat tidak tampil di daftar');
  await foto(pg, 'draft-daftar');
  await kartu.locator('[data-a=pdfD]').click();
  const pdf = await unduhPdf(pg);
  if (process.env.SIMPAN_LAYAR) await writeFile(`${process.env.SIMPAN_LAYAR}/draft.pdf`, pdf);
  pastikan(pdf.toString('latin1').split('/Type /Page ').length <= 2, 'laporan lebih dari satu halaman');
  const cad = await pg.evaluate(() => import('/js/fitur-setelan.js').then((m) => m.buatCadangan()).then((c) => JSON.stringify(c)));
  pastikan(cad.includes('MV Uji Draft'), 'draft survey tidak ikut cadangan');
  // ubah survei: rekamannya diganti, dan laporannya ikut diperbarui
  await pg.locator('#segSub [data-t=survei]').click();
  await pg.locator('#list [data-a=pdfV]').first().click();
  const pdfV = (await unduhPdf(pg)).toString('latin1');
  pastikan(pdfV.includes('LAPORAN BERAT KAPAL') && !pdfV.includes('LAPORAN BERAT MUATAN') && pdfV.split('/Type /Page ').length <= 2, 'cetak hasil satu survei keliru');
  await pg.locator('#list .item').nth(1).waitFor();
  await foto(pg, 'draft-survei');
  await pg.locator('#list [data-a=editV]').first().click();
  await pg.locator('.mode-bar.edit').waitFor();
  await isi({ disp: '10500' });
  await pg.locator('#btnSimpan').click();
  await lembar(pg).locator('#ssSimpan').click();
  if (await lembar(pg).locator('[data-ok]').waitFor({ timeout: 3000 }).then(() => true, () => false)) await lembar(pg).locator('[data-ok]').click();
  await pg.locator('#list .item').nth(1).waitFor();
  pastikan(await pg.locator('#list .item').count() === 2, 'mengubah malah menambah data');
  await pg.waitForFunction(() => window.__app.S.draft[0].akhir.disp === '10500');
  await pg.locator('#segSub [data-t=draft]').click();
  await kartu.waitFor();
  pastikan(!(await kartu.innerText()).includes('29.863.609'), 'laporan tidak ikut diperbarui');
  await pg.locator('#btnRekap').click();
  pastikan((await lembar(pg).innerText()).includes('Total Bongkar'), 'rekap draft survey tidak tampil');
  await lembar(pg).locator('[data-close]').first().click();
  // Data Master: tabel hidrostatik kapal, lalu dipakai di kalkulator
  await pg.locator('#segData [data-g=master]').click();
  await pg.locator('#segMaster [data-t=kapal]').click();
  await pg.locator('#mList [data-a=edit]').click();
  await lembar(pg).locator('[name=tabel]').fill('sarat\tdispl\tTPC\tMTC\tLCF\n8\t35.000\t49,5\t420\t2,2\n9\t40000\t50\t430\t2\n10\t45100\t50,6\t442\t1,7');
  // displacement salah ketik: diperingatkan, form tetap terbuka, lalu dibetulkan
  const tabelBenar = await lembar(pg).locator('[name=tabel]').inputValue();
  await lembar(pg).locator('[name=tabel]').fill(tabelBenar.replace('40000', '43000'));
  await lembar(pg).locator('#btnMSave').click();
  await lembar(pg).locator('[data-ok]', { hasText: 'Tetap Simpan' }).waitFor();
  pastikan((await lembar(pg).innerText()).includes('Draft 8 ke 9 m: displacement naik 80,0 MT tiap cm'), 'baris yang tidak cocok dengan TPC tidak disebut');
  await foto(pg, 'draft-tabel-tpc');
  await lembar(pg).locator('[data-close]', { hasText: 'Periksa lagi' }).click();
  await lembar(pg).locator('[name=tabel]').fill(tabelBenar);
  await lembar(pg).locator('#btnMSave').click();
  await pg.locator('#mList', { hasText: 'Tabel hidrostatik 3 baris' }).waitFor();
  await foto(pg, 'draft-master');
  await tab('draft');
  await pg.locator('#dsKosong').click();
  await lembar(pg).locator('[data-ok]').click();
  // keluar akun: hanya isian yang benar-benar ada yang diperingatkan, dan bisa dibuka dari peringatannya
  const keluar = async (bisaBuka = true) => {
    await pg.evaluate((b) => { import('/js/app.js').then((m) => m.keluarAkun({ bisaBuka: b })); }, bisaBuka);
    await lembar(pg).filter({ hasText: 'hanya tersimpan di perangkat ini' }).locator('[data-ok]').click(); // tanpa akun, survei tersimpan selalu ditanyakan
  };
  const tutupLembar = async (teks) => { const l = lembar(pg).filter({ hasText: teks }); await l.locator('[data-close]').first().click(); await l.waitFor({ state: 'detached' }); };
  await pg.locator('#ds-kapal-lbp').fill('9');
  await pg.locator('#ds-kapal-lbp').fill('');
  pastikan(await pg.evaluate(() => !!localStorage.getItem('drafSurvei')), 'uji perlu disesuaikan: isian kosong tidak lagi dititipkan');
  await keluar();
  await lembar(pg).getByText('Keluar dari akun?').waitFor(); // isian kosong tidak diperingatkan
  await tutupLembar('Keluar dari akun?');
  await pg.locator('#ds-awal-haluanKi').fill('3,1');
  await keluar(false);
  await lembar(pg).getByText('Ada isian Draft Survey yang belum disimpan').waitFor();
  pastikan(!(await lembar(pg).locator('[data-lain]').count()), 'isian bisa dibuka dari luar aplikasi');
  await tutupLembar('Ada isian Draft Survey');
  await tab('setelan');
  await keluar();
  await lembar(pg).locator('[data-lain]').waitFor();
  await foto(pg, 'keluar-isian-draft');
  await lembar(pg).locator('[data-lain]').click();
  await pg.locator('#ds-awal-haluanKi').waitFor();
  pastikan(await pg.locator('#ds-awal-haluanKi').inputValue() === '3,1', 'isian tidak terbuka dari peringatan keluar');
  await pg.evaluate(() => { const s = document.querySelector('#dsKapal'); s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await isi(Object.fromEntries(Object.entries(awal).slice(0, 6)));
  await pg.locator('#dsDariTabel').click();
  pastikan(await pg.locator('#ds-awal-disp').inputValue() === '40000' && await pg.locator('#ds-awal-dmtc').inputValue() === '11', 'angka dari tabel kapal keliru');
  // koreksi list: kolomnya muncul saat kapal miring, terisi dari tabel, dan tidak boleh hanya satu sisi
  pastikan(!await pg.locator('#dsList').isVisible(), 'koreksi list tampil padahal kapal rata');
  await isi({ tengahKi: '8,8', tengahKa: '9,2', rho: '1,025' });
  pastikan((await pg.locator('#dsListKet').innerText()).includes('kiri 8,80 m dan kanan 9,20 m'), 'draft untuk membaca TPC tidak disebut');
  await pg.locator('#dsDariTabel').click();
  pastikan(await pg.locator('#ds-awal-tpcKi').inputValue() === '49,9' && await pg.locator('#ds-awal-tpcKa').inputValue() === '50,12', 'TPC kedua sisi dari tabel kapal keliru');
  await pg.locator('#dsRinci [data-rumus=koreksiList] button').click(); // 6 × 0,22 × 0,4
  pastikan((await lembar(pg).innerText()).includes('0,528 MT'), 'rumus koreksi list keliru');
  await foto(pg, 'draft-koreksi-list');
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  // tabel moulded: TPC kedua sisi ikut dibaca pada draft dikurangi tebal pelat (8,78 dan 9,18 m)
  await pg.evaluate(() => { document.querySelector('#dsMoulded').open = true; });
  await pg.locator('#ds-kapal-lunas').fill('20');
  pastikan((await pg.locator('#dsListKet').innerText()).includes('moulded kiri 8,780 m dan kanan 9,180 m'), 'draft moulded untuk membaca TPC kedua sisi tidak disebut');
  await pg.locator('#dsDariTabel').click();
  pastikan(await pg.locator('#ds-awal-tpcKi').inputValue() === '49,89' && await pg.locator('#ds-awal-tpcKa').inputValue() === '50,11', `TPC kedua sisi dari tabel moulded keliru: ${await pg.locator('#ds-awal-tpcKi').inputValue()} ${await pg.locator('#ds-awal-tpcKa').inputValue()}`);
  await pg.locator('#ds-kapal-lunas').fill('');
  // sisi yang lebih dalam di luar tabel (berakhir di 10 m): TPC dari draft sebelumnya tidak tertinggal
  await isi({ haluanKi: '9,6', haluanKa: '9,6', tengahKi: '9,5', tengahKa: '10,1' });
  await pg.locator('#dsDariTabel').click();
  pastikan(await pg.locator('#ds-awal-tpcKi').inputValue() === '' && await pg.locator('#ds-awal-tpcKa').inputValue() === '' && !await pg.locator('#dsRinci [data-rumus=koreksiList]').count(), 'TPC sisi dari draft sebelumnya tertinggal');
  await isi({ haluanKi: '8', haluanKa: '8', tengahKi: '8,8', tengahKa: '9,2' });
  await pg.locator('#dsDariTabel').click();
  await pg.locator('#ds-awal-tpcKi').fill('');
  pastikan((await pg.locator('#dsPesan').innerText()).includes('Koreksi list perlu dua angka') && !/\d MT/.test(await pg.locator('#dsNilai').innerText()), 'TPC satu sisi saja tetap dihitung');
  await isi({ tpcKa: '', tengahKi: '9', tengahKa: '9', rho: '' });
  pastikan(!await pg.locator('#dsList').isVisible(), 'koreksi list tidak hilang setelah dikosongkan');
  await isi({ tengahKi: '8,9', tengahKa: '9,1' }); // rata-ratanya tetap 9
  await isi({ tpcKi: '49,9', tpcKa: '50,1' });
  await pg.locator('#dsDuaBaris').click();
  await foto(pg, 'draft-dua-baris');
  for (const [x, v] of Object.entries({ s1: '8,9', disp1: '39500', tpc1: '49', lcf1: '2', s2: '9,1', disp2: '42500', tpc2: '51', lcf2: '1,8', mtc1: '420', mtc2: '431' })) await lembar(pg).locator(`#db-${x}`).fill(v);
  await lembar(pg).locator('#dbPakai').click();
  // displacement tidak cocok dengan TPC: diperingatkan dulu, bisa kembali membetulkan
  await lembar(pg).locator('[data-ok]', { hasText: 'Tetap Pakai' }).waitFor();
  await foto(pg, 'draft-dua-baris-tpc');
  await lembar(pg).locator('[data-close]', { hasText: 'Periksa lagi' }).click();
  await lembar(pg).locator('#db-disp2').fill('40500');
  await lembar(pg).locator('#dbPakai').click();
  await lembar(pg).locator('#dbPakai').waitFor({ state: 'detached' });
  pastikan(await pg.locator('#ds-awal-disp').inputValue() === '40000' && await pg.locator('#ds-awal-lcf').inputValue() === '1,9', 'hitungan dari dua baris keliru');
  await pg.locator('#toast-root').getByText('Periksa lagi TPC sisi kiri dan kanan').waitFor(); // bisa milik draft sebelumnya
  await isi({ tpcKi: '', tpcKa: '', tengahKi: '9', tengahKa: '9' });
  if (await pg.locator('main.ringkas').count()) await pg.evaluate(() => document.querySelector('[data-petunjuk]').click());
  await pg.locator('.ds-tabel .bantu[data-ist=tpc]').click();
  await lembar(pg).getByText('Tonnes Per Centimetre').first().waitFor();
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  // setiap kolom yang ada istilahnya punya tombol "?", dan istilahnya memang ada
  const tanya = await pg.evaluate(async () => { const { ISTILAH } = await import('./js/isi-istilah.js'); return [...document.querySelectorAll('main .bantu[data-ist]')].map((b) => (ISTILAH[b.dataset.ist] ? '' : 'TIDAK ADA: ') + b.dataset.ist); });
  for (const x of ['lbp', 'lightship', 'densitytabel', 'bentuklambung', 'letakangka', 'angkadraft', 'quartermean', 'trim', 'hidrostatik', 'displacement', 'tpc', 'lcf', 'mtc', 'pelatlunas', 'densityair', 'ballast', 'bekal', 'pengurang']) pastikan(tanya.includes(x), `tombol ? untuk ${x} tidak ada`);
  pastikan(!tanya.some((x) => x.startsWith('TIDAK')), `istilah tombol ? tidak ditemukan: ${tanya}`);
  await pg.locator('.lk-kepala .bantu[data-ist=hidrostatik]').click(); // tombol ? di judul langkah tidak ikut melipat langkahnya
  await lembar(pg).locator('.sheet-foot [data-close]').click();
  pastikan(!(await pg.locator('.langkah.tutup').count()), 'tombol ? di judul ikut melipat langkahnya');
  // petunjuk ditampilkan dan disembunyikan langsung dari tulisannya, di kedua kalkulator
  for (const t of ['draft', 'hitung', 'draft']) {
    await tab(t);
    for (let i = 0; i < 2; i++) {
      const ringkas = await pg.locator('main.ringkas').count();
      await pg.locator(`.seg-tampil [data-tampil=${ringkas ? 'lengkap' : 'ringkas'}]`).click();
      await pg.waitForFunction((r) => document.querySelectorAll('main.ringkas').length !== r, ringkas);
      pastikan(await pg.locator('.seg-tampil .active').getAttribute('data-tampil') === (ringkas ? 'lengkap' : 'ringkas'), `${t}: pilihan tampilan tidak ditandai`);
      pastikan(await pg.locator('.lk-mulai [data-alur]').isVisible() === !!ringkas, `${t}: tautan alur tidak mengikuti pilihan tampilan`);
      // kotak bantuan di Draft Survey ikut tertutup, dan catatan jarak kosong menjadi satu baris
      if (t === 'draft') {
        await pg.waitForFunction((buka) => [...document.querySelectorAll('details[data-bantu]')].filter((x) => x.open === buka).length === 3, !!ringkas);
        pastikan((await pg.locator('#dsKetJarak').innerText()).startsWith(ringkas ? 'Jarak haluan atau buritan' : 'Jarak yang kosong'), 'catatan jarak kosong tidak mengikuti sakelar petunjuk');
        pastikan(await pg.locator('#dsGambarJarak + figcaption').isVisible() === !!ringkas, 'keterangan gambar jarak tidak mengikuti sakelar petunjuk');
        pastikan(await pg.locator('.bantu.tetap[data-ist=lcf]').isVisible(), 'tanda ? LCF tersembunyi');
      }
    }
  }
  for (const b of ['#dsPeriksa', '#dsBantu']) { await pg.locator(b).click(); await lembar(pg).locator('[data-close]').first().waitFor(); await foto(pg, `draft-${b.slice(3)}`); await lembar(pg).locator('[data-close]').first().click(); }
  // contoh angka di kotak isian: angkanya saja, di semua kalkulator dan formulir kapal
  const cth = () => pg.evaluate(() => [...document.querySelectorAll('[placeholder]')].map((x) => x.placeholder).filter((x) => /^(Cth|mis\.|E\.g\.)\W*-?[\d.,]+$/.test(x)));
  pastikan(!(await cth()).length, `contoh angka tidak seragam: ${await cth()}`);
  // penanda menu tepat di tengah ikonnya, juga di layar 360
  await pg.setViewportSize({ width: 360, height: 780 });
  const geser = await pg.evaluate(() => { const t = [...document.querySelectorAll('#tabbar button svg')].filter((x) => x.getClientRects().length); const l = document.querySelector('#tabbar').clientWidth / t.length; return t.map((x, i) => { const r = x.getBoundingClientRect(); return Math.abs(r.x + r.width / 2 - (i + 0.5) * l); }); });
  pastikan(Math.max(...geser) < 1, `ikon menu tidak di tengah: ${geser}`);
  // laptop: tabel dengan panel rincian
  await pg.setViewportSize({ width: 1366, height: 768 });
  await tab('data');
  await pg.locator('#segData [data-g=draft]').click();
  await pg.locator('#segSub [data-t=draft]').click();
  await pg.locator('.dt-panel [data-a=pdfD]').waitFor();
  await foto(pg, 'draft-tabel');
  await tab('draft');
  await isiDataContoh(pg, '#dsBantu');
  await foto(pg, 'draft-laptop');
  await pg.setViewportSize({ width: 390, height: 844 });
  await foto(pg, 'draft-contoh', true);
  await pg.locator('#dsContohSelesai').click();
  await tab('hitung');
  await pg.locator('#segUkur').waitFor();
  await foto(pg, 'hitung-sounding');
});

await uji('Angka di kolom Sounding dan Draft Survey tidak terpotong di semua lebar laptop', async () => {
  const panjang = { 'f-t': '12345,5', 'f-s': '50,5', 'f-v1': '13595150,5', 'f-v2': '13598084,5', 'f-muai': '0,0000348', 'f-density': '0,90465', 'ds-kapal-lightship': '19850,5', 'ds-awal-disp': '104850,5', 'ds-awal-ballast': '36200,5', 'ds-awal-tpc': '148,25' };
  const potong = [];
  for (const t of ['hitung', 'draft']) {
    await pg.evaluate((x) => window.__app.go(x), t);
    await pg.locator(t === 'draft' ? '#ds-awal-disp' : '#segUkur').waitFor();
    for (const w of [1024, 1100, 1200, 1280, 1359, 1366, 1440]) {
      await pg.setViewportSize({ width: w, height: 800 });
      // kelas min-… dipasang js/lebar.js sesudah peristiwa resize: tunggu dua bingkai agar yang diukur tata letak barunya
      await pg.waitForFunction((x) => innerWidth === x && document.documentElement.classList.contains('min-1200') === (x >= 1200), w);
      await pg.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); }));
      const r = await pg.evaluate((p) => {
        const c = document.createElement('canvas').getContext('2d');
        const kolom = [...document.querySelectorAll('main .input-unit input')].filter((e) => e.offsetParent);
        return { n: kolom.length, salah: kolom.filter((e) => {
          const g = getComputedStyle(e); c.font = `${g.fontWeight} ${g.fontSize} ${g.fontFamily}`;
          return c.measureText(p[e.id] || p[e.id.split('.')[0]] || '12,345').width > e.clientWidth; // clientWidth isian teks di Chrome sudah tanpa jarak tepi
        }).map((e) => e.id) };
      }, panjang);
      pastikan(r.n >= 10, `kolom isian tidak ditemukan di ${t}`);
      if (r.salah.length) potong.push(`${t} ${w}: ${r.salah}`);
      const lebih = await pg.evaluate(() => { const k = document.querySelector('.kalk-hasil'); return k.scrollWidth - k.clientWidth; });
      if (lebih > 0) potong.push(`${t} ${w}: kolom hasil terpotong ${lebih} piksel`);
    }
  }
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.evaluate(() => window.__app.go('hitung'));
  await pg.locator('#segUkur').waitFor();
  pastikan(!potong.length, `angka terpotong: ${potong.join('; ')}`);
});

await uji('HP pendek: pilihan Baca Pita tidak tertutup menu bawah, dan gulir sesudah pindah menu tidak ditarik kembali', async () => {
  await pg.setViewportSize({ width: 360, height: 640 });
  await pg.evaluate(() => { window.__app.S.panduanTab = 'latihan'; return window.__app.go('panduan'); });
  await pg.locator('.mn-menu button').first().click();
  await pg.locator('.mn-pil').waitFor();
  const [bawah, menu] = await pg.evaluate(() => ['.mn-pil', '#tabbar'].map((q) => document.querySelector(q).getBoundingClientRect()).map((r, i) => (i ? r.top : r.bottom)));
  pastikan(bawah <= menu, `pilihan jawaban sampai ${bawah} px, menu bawah mulai ${menu} px`);
  await pg.evaluate(() => { window.__app.S.panduanTab = 'panduan'; return window.__app.go('hitung'); });
  const letak = await pg.evaluate(async () => { scrollTo({ top: 300, behavior: 'instant' }); const awal = scrollY; await new Promise((ok) => setTimeout(ok, 900)); return [awal, scrollY]; });
  pastikan(letak[0] > 0 && letak[0] === letak[1], `gulir tertarik dari ${letak[0]} ke ${letak[1]}`);
  await pg.setViewportSize({ width: 390, height: 844 });
});

await uji('Permainan Latihan: kedelapannya bisa dimainkan sampai nilai, soal bergambar muat di HP pendek', async () => {
  await pg.setViewportSize({ width: 360, height: 640 });
  await pg.evaluate(() => { window.__app.S.panduanTab = 'latihan'; return window.__app.go('panduan'); });
  await pg.locator('.mn-menu button').first().waitFor();
  const jumlah = await pg.locator('.mn-menu button').count();
  pastikan(jumlah === 8, `ada ${jumlah} permainan`);
  for (let i = 0; i < jumlah; i++) {
    await pg.locator('.mn-menu button').nth(i).click();
    await pg.locator('.m-main').waitFor();
    // Tiap putaran: ketuk semua pilihan yang masih aktif sampai tombol lanjut muncul, seperti pemakai yang mencoba-coba.
    const masalah = await pg.evaluate(async () => {
      const q = (x) => document.querySelector(x); const cacat = []; let lebar = 0; let kaki = 0;
      scrollTo(0, 0);
      for (let n = 0; n < 12 && !q('.lat-cincin'); n++) {
        const pil = q('.mn-pil'); const gambar = q('.mn-pita, .mn-draft, .mn-lebar');
        if (q('.mn-lebar')) { lebar++; if (q('.mn-lebar svg').getBoundingClientRect().width < q('.mn-soal').clientWidth * 0.95) cacat.push(`soal ${n + 1}: gambar draft tidak selebar kartu`); if (/′/.test(pil.textContent)) kaki++; }
        if (pil && gambar && pil.getBoundingClientRect().bottom > q('#tabbar').getBoundingClientRect().top) cacat.push(`soal ${n + 1}: pilihan sampai ${Math.round(pil.getBoundingClientRect().bottom)} px`);
        if (document.documentElement.scrollWidth > innerWidth) cacat.push(`soal ${n + 1}: meluber ke samping`);
        const buku = q('.mn-buku'); // tabel kapal: ajakan menggeser hanya bila ada kolom di luar layar, dan salah kolom dijelaskan
        if (buku) {
          const g = buku.parentElement; if (q('.mn-geser').hidden === (g.scrollWidth > g.clientWidth + 1)) cacat.push(`soal ${n + 1}: ajakan menggeser tidak sesuai`);
          const dicari = q('.lat-tanya').textContent.split(' ')[1]; const lain = [...buku.querySelectorAll('tbody tr:first-child button')];
          let jelas = false; let ketuk = 0; for (const b of lain) { if (q('[data-lanjut]')) break; b.click(); ketuk++; jelas ||= !!q('.mn-arti')?.textContent.startsWith(dicari); }
          if (!jelas && ketuk > 1) cacat.push(`soal ${n + 1}: salah kolom tidak dijelaskan`);
        }
        for (let k = 0; k < 40 && !q('[data-lanjut]') && !q('.lat-cincin'); k++) for (const b of document.querySelectorAll('.mn-pil button, .mn-cair button, .mn-buku button, .mn-urut button')) if (!b.disabled && !q('[data-lanjut]')) b.click();
        if (!q('[data-lanjut]') && !q('.lat-cincin')) { cacat.push(`soal ${n + 1}: tidak bisa diselesaikan`); break; }
        q('[data-lanjut]')?.click(); scrollTo(0, 0);
      }
      if (!q('.lat-cincin')) cacat.push('nilai tidak muncul');
      if (lebar && (lebar !== 5 || kaki !== 1)) cacat.push(`gambar lebar di ${lebar} soal, ${kaki} di antaranya kaki`);
      return cacat;
    });
    pastikan(!masalah.length, `permainan ke-${i + 1}: ${masalah.join('; ')}`);
    await pg.locator('.m-main [data-menu], .lat-awal [data-menu]').first().click();
  }
  await pg.evaluate(() => { window.__app.S.panduanTab = 'panduan'; return window.__app.go('hitung'); });
  await pg.setViewportSize({ width: 390, height: 844 });
});

await uji('Simulasi angka draft: air digeser, berombak dicatat lima kali, lalu dirata-rata', async () => {
  await pg.evaluate(() => { localStorage.removeItem('dsSaratTutup'); return window.__app.go('draft'); });
  const sa = pg.locator('[data-sim-air]');
  const teks = async (l) => (await sa.locator(l).innerText()).replace(/\s+/g, ' ');
  await sa.scrollIntoViewIfNeeded();
  pastikan((await teks('.sa-isi-tenang')).includes('Tepi atas angka 4 3,50 m − Yang tampak 5 cm = Bacaan draft 3,45 m'), 'bacaan awal salah');
  const pita = await sa.locator('.sa-tarik').boundingBox(); // ditarik dari tepi kiri garis air, bukan dari tombol kuningnya
  await pg.mouse.move(pita.x + 20, pita.y + pita.height / 2 + 20); await pg.mouse.down(); await pg.mouse.move(pita.x + 20, pita.y + pita.height / 2 - 20, { steps: 4 }); await pg.mouse.up();
  const tarikan = Number(await sa.locator('input').inputValue());
  pastikan(tarikan > 360 && tarikan < 372, `air tidak ikut tarikan: ${tarikan}`);
  await sa.locator('input').fill('372');
  pastikan((await teks('.sa-isi-tenang')).includes('Tepi bawah angka 8 3,80 m − Jarak ke air 8 cm = Bacaan draft 3,72 m'), 'bacaan tidak mengikuti geseran');
  await sa.locator('[data-air=ombak]').click();
  await pg.waitForFunction(() => document.querySelector('.sa-tengah').textContent !== '–', null, { timeout: 25000 });
  pastikan(await teks('.sa-tengah') === '(3,82 + 3,62) ÷ 2 = 3,72 m' && await teks('.sa-dua') === '3,75 m', `hasil ombak salah: ${await teks('.sa-tengah')}`);
  await sa.locator('[data-cara="3"]').click();
  pastikan(await teks('.sa-tengah') === '3,62 + ⅔ × 0,20 = 3,75 m' && await sa.locator('.sa-ruas i.isi').count() === 2 && await sa.locator('.sa-ket-dua').isVisible(), `cara dua pertiga salah: ${await teks('.sa-tengah')}`);
  await sa.locator('[data-cara="2"]').click();
  pastikan(await teks('.sa-tengah') === '(3,82 + 3,62) ÷ 2 = 3,72 m', 'tidak kembali ke titik tengah');
  pastikan(await pg.locator('.langkah :is(.petunjuk, .help) .ist').count() > 2 && !(await pg.locator('.langkah :is(label, summary, .lk-kepala, .field) .ist').count()), 'istilah harus bisa diketuk hanya di teks penjelasan');
  await sa.locator('[data-air=tenang]').click();
  await pg.evaluate(() => window.__app.go('hitung'));
  await pg.locator('#segUkur').waitFor();
});

await uji('Draft survey bentuk lama dipecah menjadi dua survei tanpa mengubah laporannya', async () => {
  const h = await pg.evaluate(async () => {
    const { db, loadAll, S } = window.__app; const { jsonDraft } = await import('/js/draft.js');
    const k = { waktu: '2026-02-01T08:00', disp: '1', rho: '1,02' };
    const lama = { id: 'lama', namaKapal: 'MV Lama', arah: 'muat', tz: 'WIB', kapal: { lbp: '100' }, awal: k, akhir: { ...k, disp: '2' }, verifikasi: { kode: 'ABCDE23456' }, dibuat: 1 };
    await db.put('draft', lama); await db.put('draft', { ...lama, id: 'separuh', verifikasi: undefined, akhir: { waktu: '', rho: '' } });
    await loadAll(); await loadAll();
    const r = [S.draft.filter((d) => d.namaKapal === 'MV Lama').map((d) => d.id), S.survei.filter((d) => d.namaKapal === 'MV Lama').map((d) => d.id).sort(), jsonDraft(S.draft.find((d) => d.id === 'lama')) === jsonDraft(lama)];
    for (const id of ['lama', 'separuh', 'lama-awal', 'lama-akhir']) await db.del('draft', id);
    await loadAll();
    return JSON.stringify(r);
  });
  pastikan(h === '[["lama"],["lama-akhir","lama-awal","separuh"],true]', h);
});

await uji('Cek Kode: laporan berat muatan tampil dari data server dan NIP disamarkan', async () => {
  const { ctx: c2, pg: p2 } = await halaman();
  const d = await pg.evaluate(async () => { const { jsonDraft } = await import('/js/draft.js'); const { samarkanJson } = await import('/js/tautan.js'); return samarkanJson(jsonDraft({ ...window.__app.S.draft[0], petugas: { nama: 'Petugas Uji', nip: '199001012015011001' } })); });
  await c2.route('**/documents/verifikasi/**', (rt) => rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ fields: { d: { stringValue: d }, email: { stringValue: 'uji@contoh.test' }, dibuat: { timestampValue: '2026-01-01T00:00:00Z' } } }) }));
  await p2.goto(`${DASAR}/lihat.html?v=ABCDE23456`);
  await p2.locator('.lihat-hero', { hasText: 'MV Uji Draft' }).waitFor();
  await p2.locator('#btnPdf[href^="blob:"]').waitFor();
  const isi = await p2.locator('#isi').innerText();
  pastikan(isi.includes('Kondisi Akhir') && isi.includes('Petugas Uji'), 'rincian tidak lengkap');
  pastikan(!isi.replace(/\s/g, '').includes('199001012015011001'), 'NIP tampil lengkap');
  await foto(p2, 'draft-cek', true);
  pastikan(!p2.galat.length, p2.galat.join(' | '));
  await c2.close();
});

await uji('Contoh draft survey: angkanya wajar, dan QR-nya membuka isi laporan dengan peringatan data fiktif', async () => {
  const { ctx: c2, pg: p2 } = await halaman();
  await c2.route('**/documents/verifikasi/**', (rt) => rt.abort());
  await p2.goto(`${DASAR}/lihat.html?v=CONTOH`);
  await p2.getByText('Ini dokumen contoh').waitFor();
  const semua = await p2.evaluate(async () => {
    const [C, D, K] = await Promise.all([import('/js/contoh-draft.js'), import('/js/draft.js'), import('/js/contoh-kode.js')]);
    return [...C.LAPORAN_CONTOH, ...C.SURVEI_CONTOH].map((d) => {
      const r = d.tunggal ? D.hasilSurvei(d) : D.hasil(d);
      return { id: d.id, nama: d.namaKapal, satu: !!d.tunggal, url: K.qrContoh(d.id).url, ok: d.tunggal ? D.sahSurvei(d, r) : D.sah(d, r), catatan: d.tunggal ? r.warn.length : r.warn.length + r.awal.warn.length + r.akhir.warn.length };
    });
  });
  pastikan(semua.length === 18 && semua.every((x) => x.ok && !x.catatan), JSON.stringify(semua));
  for (const x of semua) {
    await p2.goto(x.url);
    await p2.locator('.verif-warn', { hasText: 'semua data ini fiktif' }).waitFor();
    await p2.locator('.lihat-hero', { hasText: x.nama }).waitFor();
    await p2.locator('#btnPdf[href^="blob:"]').waitFor();
    pastikan(!(await p2.locator('.verif-ok').count()), `${x.id}: contoh tampil seperti dokumen terdaftar`);
    pastikan(await p2.locator('.lihat-kartu svg.gbr').count() === (x.satu ? 1 : 2), `${x.id}: gambar kapalnya tidak tampil`);
    pastikan((await p2.locator('.lihat-label').innerText()).toLowerCase() === (x.satu ? 'displacement bersih' : 'berat muatan'), `${x.id}: judul hasil keliru`);
    await p2.locator('#btnPdf').evaluate((a) => a.setAttribute('download', 'contoh.pdf')); // CSP halaman ini menolak fetch ke blob:, jadi berkasnya diunduh
    const [unduhan] = await Promise.all([p2.waitForEvent('download'), p2.locator('#btnPdf').click()]);
    const isi = (await readFile(await unduhan.path())).toString('latin1');
    pastikan(isi.includes('CONTOH - DATA FIKTIF') && isi.split('/Type /Page ').length <= 2, `${x.id}: PDF contoh keliru`);
    if (['bongkar', 'tongkang-akhir', 'list'].includes(x.id)) await foto(p2, `contoh-qr-${x.id}`, true);
    if (process.env.SIMPAN_LAYAR) await writeFile(`${process.env.SIMPAN_LAYAR}/contoh-${x.id}.pdf`, Buffer.from(isi, 'latin1'));
  }
  pastikan(!p2.galat.length, p2.galat.join(' | '));
  await c2.close();
}, { di: 'mandiri' });

await uji('Ekspor Excel draft survey: angka yang tercetak di PDF ikut diekspor, dan kolom lama tidak bergeser', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true });
  await pg.goto(DASAR);
  const excel = await pg.evaluate(async () => {
    const [{ lembarEkspor }, C, S, D] = await Promise.all([import('/js/fitur-ekspor.js'), import('/js/contoh-draft.js'), import('/js/contoh-sounding.js'), import('/js/draft.js')]);
    const e = lembarEkspor(S.dataContoh().sounding, [], C.LAPORAN_CONTOH, C.SURVEI_CONTOH);
    const nilai = (l, n, k) => l.baris[n][l.kolom.indexOf(k)];
    const i = C.LAPORAN_CONTOH.findIndex((d) => d.id === 'list'); const r = D.hasil(C.LAPORAN_CONTOH[i]); const v = D.hasilSurvei(C.SURVEI_CONTOH[0]);
    return {
      rata: Object.values(e).every((l) => new Set(l.kolom).size === l.kolom.length && l.baris.every((b) => b.length === l.kolom.length)),
      letak: [e.sounding.kolom[14], e.sounding.kolom[39], e.survei.kolom[13], e.survei.kolom[19], e.draft.kolom[11]],
      draft: ['Zona', 'Tebal Pelat Dasar (mm)', 'Draft Moulded Awal (m)', 'Koreksi Trim 1 Akhir (MT)', 'Displacement Terkoreksi Density Akhir (MT)', 'Trim Awal (m)'].map((k) => nilai(e.draft, i, k)),
      harap: ['WIB', 16, 3.7515, r.akhir.koreksi1, r.akhir.dispAir, r.awal.sarat.trim],
      survei: ['Koreksi Trim 2 (MT)', 'Displacement Terkoreksi Trim (MT)', 'Draft Moulded (m)'].map((k) => nilai(e.survei, 0, k)), harapSurvei: [v.koreksi2, v.dispTrim, ''],
      density: ['c1', 'c9'].map((id) => nilai(e.sounding, S.dataContoh().sounding.findIndex((s) => s.id === id), 'Suhu Density')),
    };
  });
  pastikan(excel.rata, 'jumlah kolom dan isi lembar Excel tidak sama, atau judulnya ganda');
  pastikan(JSON.stringify(excel.letak) === JSON.stringify(['Density (MT/KL)', 'Koreksi Atap Apung (L)', 'Haluan kiri (m)', 'Draft Rata-rata (m)', 'Waktu Awal']), `kolom lama bergeser: ${excel.letak}`);
  pastikan(JSON.stringify(excel.draft) === JSON.stringify(excel.harap) && JSON.stringify(excel.survei) === JSON.stringify(excel.harapSurvei), `isi Excel draft: ${JSON.stringify(excel)}`);
  pastikan(excel.density.join() === 'Suhu cairan,15 C', `suhu density di Excel: ${excel.density}`);
  await ctx.close();
});

await uji('Laporan Hitung: tinggi air dari pasta air ikut tercetak di samping volumenya', async () => {
  const { ctx, pg } = await halaman({ tanpaAkun: true });
  await pg.goto(DASAR);
  const isi = await pg.evaluate(async () => {
    const [{ pdfLaporanHitung }, S] = await Promise.all([import('/js/reports.js'), import('/js/contoh-sounding.js')]);
    const s = S.dataContoh().sounding.find((x) => x.id === 'c9'); const hasil = [];
    for (const raw of [undefined, { airTinggi: '150' }, { airTinggi: '' }]) {
      const b = new Blob([(await pdfLaporanHitung({ ...s, raw })).output()]); let teks = '';
      for (const x of new Uint8Array(await b.arrayBuffer())) teks += String.fromCharCode(x);
      hasil.push(teks);
    }
    return hasil;
  });
  const ada = isi.map((x) => { const t = teksPdf(Buffer.from(x, 'latin1')); return [t.includes('Tinggi Air'), t.includes('150 mm'), t.includes('Volume Air Bebas')]; });
  pastikan(JSON.stringify(ada) === '[[false,false,true],[true,true,true],[false,false,true]]', `tinggi air di Laporan Hitung: ${JSON.stringify(ada)}`);
  await ctx.close();
});

await uji('Gambar Kapal di form Draft Survey: sama dengan di laporan, mengikuti isian, dan tidak berayun di tiap ketukan', async () => {
  const { ctx: c2, pg: p2 } = await halaman({ tanpaAkun: true });
  await p2.goto(`${DASAR}/`);
  await p2.locator('#btnSetuju').waitFor(); // layar awal selesai dulu, supaya tidak menimpa form yang dibuka di bawah
  await p2.evaluate(async () => {
    const { S, go } = window.__app; S.settings.tampilan = 'ringkas';
    const { SURVEI_CONTOH } = await import('/js/contoh-draft.js'); const d = structuredClone(SURVEI_CONTOH.find((x) => x.id === 'lengkap-awal'));
    for (const k of ['ballast', 'airTawar', 'bahanBakar', 'lain']) d.awal[k] = '';
    const { KUNCI_DRAF_SURVEI } = await import('/js/data.js'); localStorage.setItem(KUNCI_DRAF_SURVEI, JSON.stringify({ ...d, id: 'ujiGambar', tunggal: true, contoh: false }));
    await go('draft');
  });
  const kartu = p2.locator('#dsGambar'); await kartu.locator('svg.gbr').waitFor();
  const ket = () => kartu.innerText();
  pastikan(/Trim ke/.test(await ket()) && /Miring ke/.test(await ket()) && !/Air ballast|Air tawar|Bahan bakar/.test(await ket()), `keterangan awal keliru: ${await ket()}`);
  for (const [k, nama, v] of [['ballast', 'Air ballast', '5000'], ['airTawar', 'Air tawar', '300'], ['bahanBakar', 'Bahan bakar', '900']]) {
    await p2.locator(`#ds-awal-${k}`).fill(v);
    pastikan((await ket()).includes(nama) && await kartu.locator(`.gbr .gw-${k}`).count(), `${nama} tidak tampil di gambar`);
  }
  pastikan(await kartu.locator('svg.gbr').evaluate((s) => s.getCurrentTime()) >= 60, 'gambar berayun lagi saat mengetik');
  const sama = await p2.evaluate(async () => {
    const [{ kapalBesar }, { hasilSurvei }, { KUNCI_DRAF_SURVEI }] = await Promise.all([import('/js/gambar-layar.js'), import('/js/draft.js'), import('/js/data.js')]);
    const d = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); const w = document.createElement('div'); w.innerHTML = kapalBesar({ ...d, tunggal: true }, hasilSurvei(d));
    const rapi = (e) => e.innerHTML.replace(/gbk\d+/g, ''); return rapi(w) === rapi(document.querySelector('#dsGambarIsi'));
  });
  pastikan(sama, 'gambar di form berbeda dari gambar laporan');
  await p2.locator('#ds-awal-haluanKi').fill('');
  pastikan(!(await kartu.isVisible()), 'gambar tetap tampil padahal bacaannya belum lengkap');
  pastikan(!p2.galat.length, p2.galat.join(' | '));
  await c2.close();
}, { di: 'mandiri' });

await uji('Kode laporan contoh: setiap contoh punya kode sendiri, bisa diketik di Cek Kode, dan tidak menghubungi server', async () => {
  const { ctx: c2, pg: p2 } = await halaman();
  let keServer = 0;
  await c2.route('**/documents/verifikasi/**', (rt) => { keServer++; return rt.abort(); });
  await p2.goto(`${DASAR}/lihat.html`);
  const kode = await p2.evaluate(async () => {
    const [K, C, S, T] = await Promise.all([import('/js/contoh-kode.js'), import('/js/contoh-draft.js'), import('/js/contoh-sounding.js'), import('/js/tautan.js')]);
    const d = S.dataContoh(); const id = [...d.sounding, ...d.pasangan, ...d.laporan, ...C.LAPORAN_CONTOH, ...C.SURVEI_CONTOH].map((x) => x.id);
    const isi = Object.values(K.KODE_CONTOH);
    return { semua: K.KODE_CONTOH, tanpa: id.filter((x) => !K.KODE_CONTOH[x]), sisa: Object.keys(K.KODE_CONTOH).filter((x) => !id.includes(x)), keliru: isi.filter((x) => !T.POLA_KODE.test(x)), ganda: isi.length - new Set(isi).size };
  });
  pastikan(!kode.tanpa.length && !kode.sisa.length && !kode.keliru.length && !kode.ganda, JSON.stringify(kode));
  await p2.locator('#inKode').fill(kode.semua.b1.toLowerCase());
  await p2.locator('#fKode button[type=submit]').click();
  await p2.locator('.verif-warn', { hasText: 'semua data ini fiktif' }).waitFor();
  await p2.locator('.bc-kode').first().waitFor(); // dari BA contoh ke Laporan Hitung contohnya
  for (const [id, k] of Object.entries(kode.semua)) {
    await p2.goto(`${DASAR}/lihat.html?v=${k}`);
    await p2.locator('.verif-warn', { hasText: 'semua data ini fiktif' }).waitFor();
    await p2.locator('.lihat-hero').waitFor();
    await p2.locator('#btnPdf[href^="blob:"]').waitFor();
    pastikan(!(await p2.locator('.verif-ok').count()), `${id}: contoh tampil seperti dokumen terdaftar`);
    if (['c9', 'b2'].includes(id)) await foto(p2, `contoh-kode-${id}`, true);
  }
  pastikan(!keServer, 'kode contoh ditanyakan ke server');
  // contoh yang belum dikenal versi di perangkat ini tidak disebut palsu; kode lain yang tidak ada tetap ditolak
  await c2.unroute('**/documents/verifikasi/**');
  await c2.route('**/documents/{verifikasi,kartuBeta}/**', (rt) => rt.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p2.goto(`${DASAR}/lihat.html?v=CNTHHZZZZZ`);
  await p2.locator('.verif-warn', { hasText: 'Ini kode contoh, perbarui SMARTS dulu' }).waitFor();
  pastikan(/data fiktif/.test(await p2.locator('.verif').innerText()) && !(await p2.locator('.verif-ok, .lihat-hero').count()), 'kode contoh yang belum dikenal tampil seperti dokumen');
  await p2.goto(`${DASAR}/lihat.html?v=ABCDE23456`);
  await p2.locator('.verif-no', { hasText: 'TIDAK terdaftar' }).waitFor();
  pastikan(!p2.galat.length, p2.galat.join(' | '));
  await c2.close();
}, { di: 'mandiri' });

await uji('Cek Kode: hasil satu survei tampil sebagai displacement, dan NIP disamarkan sebelum dikirim', async () => {
  const { ctx: c2, pg: p2 } = await halaman();
  const d = await pg.evaluate(async () => { const { jsonSurvei } = await import('/js/draft.js'); const { samarkanJson } = await import('/js/tautan.js'); return samarkanJson(jsonSurvei({ ...window.__app.S.survei.find((x) => x.namaKapal === 'MV Uji Draft'), petugas: { nama: 'Petugas Uji', nip: '199001012015011001' } })); });
  pastikan(!d.includes('199001012015011001'), 'NIP lengkap akan terkirim ke server');
  await c2.route('**/documents/verifikasi/**', (rt) => rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ fields: { d: { stringValue: d }, email: { stringValue: 'uji@contoh.test' }, dibuat: { timestampValue: '2026-01-01T00:00:00Z' } } }) }));
  await p2.goto(`${DASAR}/lihat.html?v=ABCDE23456`);
  await p2.locator('.lihat-hero', { hasText: 'MV Uji Draft' }).waitFor();
  await p2.locator('#btnPdf[href^="blob:"]').waitFor();
  const isi = await p2.locator('#isi').innerText();
  pastikan(isi.includes('bukan berat muatan') && isi.includes('Kode terdaftar di SMARTS'), 'keterangan satu survei tidak lengkap');
  await foto(p2, 'survei-cek', true);
  pastikan(!p2.galat.length, p2.galat.join(' | '));
  await c2.close();
});

await uji('Laporan dengan banyak data: digambar bertahap, lengkap saat digulir, dan tidak kembali ke awal saat digambar ulang', async () => {
  await pg.evaluate(async () => {
    const { db, loadAll, S, go } = window.__app;
    const s = S.sounding.find((x) => x.input.objek !== 'kapal');
    for (let i = 0; i < 100; i++) await db.putLokal('sounding', { ...s, id: `banyak${i}`, noTangki: `BANYAK-${i}`, waktu: '2020-01-01T08:00' });
    await loadAll(); S.dataTab = 'sounding'; S.q = 'BANYAK'; await go('data');
  });
  const kartu = pg.locator('#list > .item');
  pastikan(await kartu.count() < 100, 'semua kartu digambar sekaligus');
  await pg.waitForFunction(() => { window.scrollTo(0, document.body.scrollHeight); return document.querySelectorAll('#list > .item').length === 100; });
  pastikan(await pg.locator('.ujung-daftar').count() === 0, 'penanda ujung tertinggal');
  await pg.locator('#q').evaluate((e) => e.dispatchEvent(new Event('input', { bubbles: true })));
  pastikan(await kartu.count() === 100, 'daftar menciut saat digambar ulang');
  await pg.evaluate(async () => { const { db, loadAll, S, go } = window.__app; for (let i = 0; i < 100; i++) await db.delLokal('sounding', `banyak${i}`); await loadAll(); S.q = ''; await go('data'); });
});

await uji('Data berisi tanda HTML tampil sebagai teks di daftar, tabel laptop, dan draft survey', async () => {
  const X = '<b class=sisip>x</b>';
  await pg.evaluate(async (t) => {
    const { db, loadAll, S, go } = window.__app;
    const s = S.sounding.find((x) => x.input.objek !== 'kapal');
    await db.put('sounding', { ...s, id: 'sisip', noTangki: t, lokasi: t, catatan: t, perusahaan: { ...s.perusahaan, nama: t, alamat: t }, pegawai: { ...s.pegawai, nama: t }, penggunaJasa: { nama: t, jabatan: t } });
    await db.kvSet('draftSurvey', [{ id: 'd', namaKapal: t, barang: t, lokasi: t, arah: 'muat', kapal: { lbp: t }, awal: { waktu: t, disp: t }, akhir: { waktu: t }, dibuat: 1 }]);
    await loadAll(); await go('data');
  }, X);
  const bersih = async (di) => { await pg.getByText(X).first().waitFor(); pastikan(!(await pg.locator('.sisip').count()), `markup dari data dijalankan di ${di}`); };
  await bersih('daftar');
  await pg.setViewportSize({ width: 1366, height: 768 });
  await pg.locator('.dt-baris[data-id=sisip]').click();
  await bersih('tabel laptop');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  await pg.evaluate(() => { window.__app.S.dataTab = 'survei'; return window.__app.go('data'); });
  await bersih('daftar draft survey');
  await pg.setViewportSize({ width: 1366, height: 768 });
  await pg.locator('.dt-panel [data-a=editV]').waitFor();
  await bersih('tabel draft survey');
  await pg.locator('.dt-panel [data-a=editV]').click();
  await lembar(pg).locator('[data-ok]').click(); // isian kapal dari uji sebelumnya belum disimpan
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.locator('#ds-kapal-lbp').waitFor();
  pastikan(!(await pg.locator('.sisip').count()), 'markup dari data dijalankan di formulir draft survey');
  await pg.locator('#dsBatal').click();
  await pg.locator('#tabbar button[data-tab=hitung]').click();
  await pg.evaluate(async () => { const { db, loadAll } = window.__app; await db.del('sounding', 'sisip'); await db.del('draft', 'd'); localStorage.removeItem('drafSurvei'); await loadAll(); });
});

await uji('Data Master: semua jenis langsung terlihat di HP tanpa digeser', async () => {
  const semula = pg.viewportSize();
  await pg.evaluate(() => { window.__app.S.dataTab = 'master'; return window.__app.go('data'); });
  await pg.locator('#segMaster').waitFor();
  for (const width of [320, 360, 390, 600, 768]) {
    await pg.setViewportSize({ width, height: 800 });
    await pg.waitForFunction(() => !document.getAnimations().some((x) => x.effect.target?.contains(document.querySelector('#segMaster')))); // layar selesai bergeser masuk
    const r = await pg.evaluate(() => {
      const w = document.querySelector('#segMaster');
      const luar = [...w.querySelectorAll('button')].filter((b) => { const q = b.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth || q.bottom > innerHeight || b.scrollWidth > b.clientWidth; });
      return { n: w.children.length, luar: luar.map((b) => b.innerText), geser: w.scrollWidth > w.clientWidth };
    });
    pastikan(r.n === 6 && !r.luar.length && !r.geser, `lebar ${width}: ${JSON.stringify(r)}`);
  }
  await pg.setViewportSize(semula);
  await pg.locator('#segMaster [data-t=jenisBarang]').click();
  await pg.locator('#btnContohJenis').waitFor();
  await pg.evaluate(() => { const { S, go } = window.__app; S.masterTab = 'pegawai'; S.dataTab = 'sounding'; return go('hitung'); });
});

await uji('Data Master: hapus menyebut datanya dan akibatnya dalam tiga bahasa, dan Batal tidak menghapus', async () => {
  const semula = pg.viewportSize();
  const bahasa = (b) => pg.evaluate((x) => import('/js/bahasa.js').then((m) => m.setBahasa(x)), b);
  const jenis = (t) => pg.evaluate((x) => { const { S, go } = window.__app; S.masterTab = x; S.dataTab = 'master'; return go('data'); }, t);
  const hapus = async (id, tombol) => { // buka pertanyaannya, baca, lalu tutup dengan tombol itu
    await pg.locator(`#mList [data-a=del][data-id=${id}]`).click();
    await lembar(pg).locator('.tanya').waitFor();
    const r = await lembar(pg).evaluate((e) => ({ teks: e.innerText.replace(/\s+/g, ' '), luber: [...e.querySelectorAll('h2, h3, .tanya *, .btn')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map((x) => x.textContent) }));
    pastikan(!r.luber.length, `keluar dari lembar: ${r.luber}`);
    await foto(pg, `hapus-master-${id}-${await pg.evaluate(() => document.documentElement.lang)}`);
    await lembar(pg).locator(tombol).last().click();
    await pg.waitForFunction(() => !document.querySelector('#sheet-root .tanya'));
    return r.teks;
  };
  const cocok = (teks, ...isi) => { for (const x of isi) pastikan(teks.includes(x), `"${x}" tidak ada di: ${teks}`); };
  const ada = (toko, id) => pg.evaluate(([t, i]) => window.__app.S[t].some((x) => x.id === i), [toko, id]);
  try {
    await pg.evaluate(async () => {
      const { db, loadAll } = window.__app;
      const { putMaster } = await import('/js/fitur-master.js');
      await db.put('perusahaan', { id: 'hpsP', nama: 'PT Hapus Coba', npwp: '0012345678901000', alamat: 'Jl. A' });
      await db.put('tangki', { id: 'hpsT', nomor: 'HPS-1', perusahaanId: 'hpsP', suhuKalibrasi: 28, tinggiMeja: 10, muai: 0.0000348, metode: 'interpolasi', tabel: '100:1000;101:1010', fraksi: '1:1' });
      await putMaster('jenisBarang', { id: 'hpsJ', nama: 'Minyak bumi' });
      await putMaster('kapal', { id: 'hpsK', nama: 'MV Hapus Coba', lbp: '180', rhoTabel: '1,025', tabel: '8 35000 49,5 420 2,2' });
      await loadAll();
    });
    await pg.setViewportSize({ width: 320, height: 740 });
    await jenis('tangki');
    cocok(await hapus('hpsT', '[data-close]'), 'Hapus Tangki', 'Hapus tangki ini?', 'Tidak bisa dikembalikan.', 'Tangki HPS-1', 'PT Hapus Coba', '3 baris tabel kalibrasinya ikut TERHAPUS', 'Hasil dan laporan yang sudah tersimpan tidak berubah');
    pastikan(await ada('tangki', 'hpsT'), 'Batal tetap menghapus tangki');
    await jenis('kapal');
    cocok(await hapus('hpsK', '[data-close]'), 'MV Hapus Coba', 'Tabel hidrostatiknya ikut TERHAPUS');
    await jenis('tangki');
    await pg.locator('#mList [data-a=tabel][data-id=hpsT]').click();
    await lembar(pg).locator('#tbHapusSemua').click();
    await lembar(pg).locator('.tanya').waitFor();
    cocok((await lembar(pg).innerText()).replace(/\s+/g, ' '), 'Hapus Tabel Kalibrasi', '3 baris TERHAPUS', 'Sounding yang sudah tersimpan tidak berubah');
    await lembar(pg).locator('[data-close]').last().click();
    await pg.waitForFunction(() => !document.querySelector('#sheet-root .tanya'));
    await lembar(pg).locator('[data-close]').last().click();
    await pg.waitForFunction(() => !document.querySelector('#sheet-root').children.length);
    for (const [b, ...isi] of [['en', 'Delete Company', 'Delete this company?', '1 tank(s) in Master Data will no longer have a company name', 'Saved results and reports stay the same'], ['zh', '删除公司', '删除此公司？', '主数据中 1 个储罐将不再有公司名称', '已保存的结果和报告不受影响']]) {
      await bahasa(b);
      await jenis('perusahaan');
      cocok(await hapus('hpsP', '[data-close]'), 'PT Hapus Coba', ...isi);
    }
    await bahasa('en');
    await jenis('jenisBarang');
    cocok(await hapus('hpsJ', '[data-close]'), 'Delete Type of Goods', 'Minyak bumi');
    await bahasa('id');
    pastikan(await pg.locator('.topbar h1').innerText() === 'Laporan', 'judul halaman tidak sama dengan nama menunya');
    await jenis('tangki');
    await hapus('hpsT', '[data-ok]');
    await pg.waitForFunction(() => !window.__app.S.tangki.some((x) => x.id === 'hpsT'));
  } finally {
    await bahasa('id');
    await pg.evaluate(async () => {
      const { S, db, go, loadAll } = window.__app;
      const { delMaster } = await import('/js/fitur-master.js');
      for (const [t, id] of [['tangki', 'hpsT'], ['perusahaan', 'hpsP']]) await db.del(t, id);
      await delMaster('kapal', 'hpsK');
      await delMaster('jenisBarang', 'hpsJ');
      await loadAll();
      S.masterTab = 'pegawai'; S.dataTab = 'sounding';
      return go('hitung');
    });
    await pg.setViewportSize(semula);
  }
});

await uji('Berbagi data: Kirim File memperingatkan dulu, lalu file .txt-nya bisa diterima lagi', async () => {
  await pg.evaluate(async () => {
    await window.__app.db.put('perusahaan', { id: 'bagi-file', nama: 'PT Bagi File', npwp: '8888888888888888', alamat: 'Jalan Uji' });
    await window.__app.loadAll(); await (await import('/js/muat.js')).bukaBagi('perusahaan', 'bagi-file');
  });
  await pg.locator('#bdFile').click();
  await pg.getByText('File tidak terkunci.').waitFor();
  const [f] = await Promise.all([pg.waitForEvent('download'), pg.locator('#sheet-root [data-ok]').last().click()]);
  pastikan(namaUnduhan(f) === 'SMARTS-Perusahaan-PT-Bagi-File.txt', `nama file: ${namaUnduhan(f)}`);
  const isi = await readFile(await f.path());
  await pg.evaluate(async () => { const { db, loadAll } = window.__app; await db.del('perusahaan', 'bagi-file'); await loadAll(); await (await import('/js/muat.js')).bukaTerima(); });
  await pg.locator('#tdFile').setInputFiles({ name: namaUnduhan(f), mimeType: 'text/plain', buffer: isi });
  await pg.locator('#tdSimpan').click(); await pg.locator('#tdSimpan').waitFor({ state: 'detached' });
  const ada = await pg.evaluate(async () => { const { db, loadAll, S } = window.__app; await loadAll(); const n = S.perusahaan.filter((x) => x.id === 'bagi-file').length; await db.del('perusahaan', 'bagi-file'); await loadAll(); return n; });
  pastikan(ada === 1, 'data dari file .txt tidak tersimpan');
  while (await pg.locator('#sheet-root [data-close]').count()) { await pg.locator('#sheet-root [data-close]').last().click(); await pg.waitForTimeout(400); }
});

await uji('Berbagi data: Laporan BA lewat file sampai utuh, tidak bisa diubah, dan terhapus tanpa menyentuh nomor pengirim; kapal kembar dikenali', async () => {
  const paket = await pg.evaluate(async () => {
    const [{ dataContoh }, { susunPaket }] = await Promise.all([import('/js/fitur-contoh.js'), import('/js/bagi.js')]);
    const d = dataContoh(); const l = { ...structuredClone(d.laporan[0]), id: 'bagi-ba', noBaPfp: 'BA-BAGI/2026', penomoran: { mode: 'pusat', pfp: { n: 7, seri: 'x' } }, verifikasi: { kode: 'ABCDEFGH23', h: 'x' } };
    l.pairs.forEach((p, i) => { for (const k of ['awal', 'akhir']) if (p[k]) { p[k].id = `bagi-${i}-${k}`; p[`${k}Id`] = p[k].id; } });
    const sounding = l.pairs.flatMap((p) => [p.awal, p.akhir]).filter(Boolean);
    await window.__app.db.put('perusahaan', { id: 'bagi-lama', nama: 'PT Bagi', npwp: '9999999999999999', alamat: 'Alamat lama' });
    await window.__app.loadAll();
    return {
      ba: susunPaket({ ...window.__app.S, perusahaan: [{ id: 'bagi-pr', nama: 'PT Bagi', npwp: '9999999999999999', alamat: 'Alamat baru' }], tangki: [], sounding: sounding.map((s) => ({ ...s, perusahaan: { ...s.perusahaan, id: 'bagi-pr' } })) }, 'laporan', l, { dari: 'Rekan <b>Uji</b>' }),
      kapal: susunPaket({}, 'kapal', { id: 'bagi-kpl', nama: 'MV  Bagi Uji', lbp: '180' }), kembar: susunPaket({}, 'kapal', { id: 'bagi-kpl2', nama: 'mv bagi uji', lbp: '181' }),
    };
  });
  const terima = async (p) => {
    await pg.evaluate(async () => (await import('/js/muat.js')).bukaTerima());
    await pg.locator('#tdFile').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(p)) });
    await pg.locator('#tdSimpan').waitFor();
  };
  const baca = () => pg.evaluate(async () => { await window.__app.loadAll(); const { S } = window.__app; return { l: S.laporan.find((x) => x.id === 'bagi-ba'), s: S.sounding.filter((x) => x.id.startsWith('bagi-')).length, pr: S.perusahaan.filter((x) => x.npwp === '9999999999999999'), k: S.kapal.filter((x) => /bagi uji/i.test(x.nama)) }; });
  await pg.evaluate(() => { window.__app.S.dataTab = 'laporan'; window.__app.go('data'); });
  await terima(paket.ba);
  pastikan(await pg.locator('#sheet-root').getByText('Rekan <b>Uji</b>').count() === 1, 'nama pengirim tidak tampil sebagai teks');
  await pg.locator('#tdSimpan').click(); await pg.locator('main .item[data-id=bagi-ba]').waitFor();
  const x = await baca();
  pastikan(x.l && !x.l.penomoran && x.l.verifikasi.lain && x.s === paket.ba.data.sounding.length, 'laporan atau soundingnya tidak utuh');
  pastikan(x.pr.length === 1 && x.pr[0].alamat === 'Alamat lama', 'perusahaan menjadi ganda atau tertimpa tanpa dicentang');
  pastikan(await pg.locator('main .item[data-id=bagi-ba] [data-a=editL]').count() === 0, 'laporan kiriman bisa diubah');
  const lepas = await pg.evaluate(async () => {
    const { S, db } = window.__app; const s = S.sounding.find((z) => z.id.startsWith('bagi-')); const semula = !!s.diterima;
    await (await import('/js/fitur-ba.js')).simpanSinkron([s]); return semula && !(await db.all('sounding')).find((z) => z.id === s.id).diterima;
  });
  pastikan(lepas, 'sounding kiriman yang diubah penerima masih dianggap kiriman');
  await terima(paket.kapal); await pg.locator('#tdSimpan').click(); await pg.locator('#tdSimpan').waitFor({ state: 'detached' });
  await terima(paket.kembar); await pg.locator('#sheet-root [data-i]').check(); await pg.locator('#tdSimpan').click(); await pg.locator('#tdSimpan').waitFor({ state: 'detached' });
  const y = await baca(); pastikan(y.k.length === 1 && y.k[0].lbp === '181' && y.k[0].id === 'bagi-kpl', `kapal: ${JSON.stringify(y.k)}`);
  await pg.evaluate(async () => { const { db, S, loadAll, go } = window.__app; for (const s of ['laporan', 'sounding', 'perusahaan', 'penggunaJasa', 'pegawai', 'jenisBarang']) for (const r of S[s] || []) if (String(r.id).startsWith('bagi-') && s !== 'jenisBarang') await db.del(s, r.id); await (await import('/js/data.js')).saveSettings({ kapal: S.kapal.filter((k) => !k.id.startsWith('bagi-')) }); await loadAll(); S.dataTab = 'sounding'; go('hitung'); });
});

await uji('Tangki: salin, tabel banyak kolom dan CSV, persen isi, dan tabel koreksi trim kapal', async () => {
  const S = (f, x) => pg.evaluate(f, x);
  const semula = await S(() => structuredClone(window.__app.S.calc));
  const isiCalc = (o) => S(async (x) => { const { S, go } = window.__app; const { newCalc } = await import('/js/app.js'); S.calc = newCalc(x); await go('panduan'); await go('hitung'); }, o);
  const tangki = (nomor) => S((n) => window.__app.S.tangki.find((x) => x.nomor === n), nomor);
  try {
    await S(async () => {
      const { S, db, go, loadAll } = window.__app;
      const { putMaster } = await import('/js/fitur-master.js');
      await db.put('perusahaan', { id: 'pbP', nama: 'PT Paket B', npwp: '0012345678901000', alamat: 'Jl. B' });
      await db.put('tangki', { id: 'pbT', nomor: 'PB-1', perusahaanId: 'pbP', suhuKalibrasi: '28', tinggiMeja: '0', muai: '0,0000348', metode: 'interpolasi', tabel: '90:4000', kapasitas: '6000', letakUkur: 'Dekat tangga' });
      await putMaster('kapal', { id: 'pbK', nama: 'MT Paket B', lbp: '180', lcfAsal: 'tengah' });
      await loadAll();
      localStorage.setItem('drafMaster:tangki:baru', JSON.stringify({ nomor: 'LAMA', tinggiMeja: '999' }));
      S.masterTab = 'tangki'; S.dataTab = 'master';
      return go('data');
    });
    // salin: isian lama tidak menang, nomor kosong, tabel tidak ikut
    await pg.locator('#mList [data-a=salin][data-id=pbT]').click();
    const f = (k) => lembar(pg).locator(`[name=${k}]`);
    pastikan(await f('nomor').inputValue() === '' && await f('tinggiMeja').inputValue() === '0' && await f('letakUkur').inputValue() === 'Dekat tangga', 'isian salinan tangki keliru');
    await f('nomor').fill('PB-2');
    await f('kapasitas').fill('6.000');
    await lembar(pg).locator('#btnMSave').click();
    pastikan(!await tangki('PB-2'), 'kapasitas bertitik ribuan diterima');
    await f('kapasitas').fill('6000');
    await lembar(pg).locator('#btnMSave').click();
    await pg.waitForFunction(() => window.__app.S.tangki.some((x) => x.nomor === 'PB-2'));
    const t2 = await tangki('PB-2');
    pastikan(!t2.tabel && t2.id !== 'pbT' && t2.perusahaanId === 'pbP', 'tabel kalibrasi ikut tersalin');
    // tiga kolom: tidak bisa ditambahkan sebelum kolomnya dipilih
    await pg.locator(`#mList [data-a=tabel][data-id="${t2.id}"]`).click();
    await lembar(pg).locator('#tbTempel summary').click();
    const tambah = lembar(pg).locator('#tbTambah');
    await lembar(pg).locator('#tbTeks').fill('100 5000 5100');
    pastikan(await tambah.isDisabled(), 'tabel tiga kolom bisa disimpan sebelum dipilih');
    await lembar(pg).locator('.tb-kolom label').first().click();
    await tambah.click();
    await pg.waitForFunction((id) => window.__app.S.tangki.find((x) => x.id === id).tabel === '100:5000', t2.id);
    // CSV: koma desimal, titik koma, dan baris janggal ditunjukkan sebelum disimpan
    await lembar(pg).locator('#tbTempel:not([open])').waitFor(); // menutup sendiri sesudah tersimpan
    await lembar(pg).locator('#tbTempel summary').click();
    await lembar(pg).locator('#tbFile').setInputFiles({ name: 'tabel.csv', mimeType: 'text/csv', buffer: Buffer.from('Tinggi (cm);Volume (liter)\r\n101;5.010,5\r\n102;4.900,5\r\n') });
    await lembar(pg).locator('#tbBaca .tb-awas').waitFor();
    pastikan((await tangki('PB-2')).tabel === '100:5000', 'berkas CSV tersimpan sebelum diperiksa');
    await lembar(pg).locator('#tbTeks').fill('101;5.010,5\n102;5.020,5');
    pastikan(await lembar(pg).locator('#tbBaca .tb-awas').count() === 0, 'baris yang benar ditandai janggal');
    await tambah.click();
    await pg.waitForFunction((id) => window.__app.S.tangki.find((x) => x.id === id).tabel === '100:5000;101:5010.5;102:5020.5', t2.id);
    await lembar(pg).locator('[data-close]').last().click();
    // kalkulator: letak lubang ukur, persen isi, dan peringatan di atas 100%
    await isiCalc({ tangkiId: t2.id, noTangki: 'PB-2', suhuKalibrasi: '28', tinggiMeja: '0', muai: '0,0000348', t: ['1000', '1000', '1000'], s: ['28', '28', '28'], density: '0,9' });
    pastikan((await pg.locator('main').innerText()).includes('Dekat tangga'), 'letak lubang ukur tidak tampil');
    pastikan((await pg.locator('#detail').textContent()).includes('83,3%') && (await pg.locator('#isiTangki').innerText()).includes('83,3%'), 'persen isi tidak tampil');
    pastikan(!(await pg.locator('#alerts').textContent()).includes('melebihi kapasitas'), 'isi wajar diperingatkan');
    await pg.fill('#f-v1', '6100'); await pg.fill('#f-v2', '6200');
    pastikan((await pg.locator('#alerts').textContent()).includes('melebihi kapasitas'), 'isi di atas kapasitas tidak diperingatkan');
    // tabel koreksi trim: disimpan sekali, lalu kolomnya terisi sendiri
    await isiCalc({ objek: 'kapal', namaKapal: 'MT Paket B', t: ['1500', '1500', '1500'] });
    await pg.locator('#btnTrimTabel').click();
    const tr = (k) => lembar(pg).locator(`[data-tr=${k}]`);
    for (const [k, v] of Object.entries({ depan: '5', belakang: '6,5', t1: '', k1: '', t2: '', k2: '' })) await tr(k).fill(v);
    pastikan(await lembar(pg).locator('#trKapal').inputValue() === 'pbK', 'kapal tidak terpilih sendiri');
    await lembar(pg).locator('#trTempel summary').click();
    await lembar(pg).locator('#trTeks').fill('Tinggi 0 1 2\n100 0 -10 -20\n200 0 -12 -24');
    pastikan(await lembar(pg).locator('#trSimpanTabel').isDisabled(), 'tabel trim tersimpan tanpa nomor tangki');
    await lembar(pg).locator('#trTangki').fill('wbt 1p'); await lembar(pg).locator('#trTangki').blur();
    await lembar(pg).locator('#trSimpanTabel').click();
    await pg.waitForFunction(() => window.__app.S.kapal.find((x) => x.id === 'pbK').trimTangki?.['WBT 1P']);
    await lembar(pg).locator('#trTempel:not([open])').waitFor(); // menutup sendiri sesudah tersimpan
    pastikan(await tr('k1').inputValue() === '-11' && await tr('k2').inputValue() === '-22', 'kolom koreksi tidak terisi dari tabel');
    await tr('belakang').fill('8');
    pastikan(await tr('k1').inputValue() === '' && await lembar(pg).locator('#trPakai').isDisabled(), 'trim di luar tabel ditebak');
    await tr('belakang').fill('6,5');
    await tr('k1').fill('-13'); await tr('depan').fill('5,1');
    pastikan(await tr('k1').inputValue() === '-13', 'angka ketikan ditimpa tabel');
    await lembar(pg).locator('[data-a=isi]').click(); await tr('depan').fill('5');
    await lembar(pg).locator('#trPakai').click();
    pastikan(await pg.locator('#f-koreksiTrim').inputValue() === '-17', 'koreksi dari tabel tidak terpakai');
    // diketik dulu, baru memilih tangki yang punya tabel: ketikannya tetap
    await isiCalc({ objek: 'kapal', namaKapal: 'MT Paket B', t: ['1500', '1500', '1500'] });
    await pg.locator('#btnTrimTabel').click();
    await tr('t1').fill('1'); await tr('k1').fill('-9');
    await lembar(pg).locator('#trTangki').fill('WBT 1P'); await lembar(pg).locator('#trTangki').blur();
    await lembar(pg).locator('[data-a=isi]').waitFor();
    pastikan(await tr('k1').inputValue() === '-9', 'ketikan ditimpa saat tangki dipilih');
    await lembar(pg).locator('[data-a=isi]').click();
    pastikan(await tr('k1').inputValue() === '-11', 'Isi dari tabel tidak bekerja');
    await lembar(pg).locator('[data-close]').first().click();
    // tangki berikutnya: nomor dan angka dari tabel tadi tidak terbawa
    await isiCalc({ objek: 'kapal', namaKapal: 'MT Paket B', t: ['1200', '1200', '1200'] });
    await pg.locator('#btnTrimTabel').click();
    pastikan(await lembar(pg).locator('#trTangki').inputValue() === '' && await tr('k1').inputValue() === '', 'koreksi tangki sebelumnya terbawa');
    await lembar(pg).locator('[data-close]').first().click();
    // mengubah kapal di Data Master tidak menghapus tabel trimnya
    await S(async () => { const { S, go } = window.__app; S.masterTab = 'kapal'; S.dataTab = 'master'; await go('data'); });
    await pg.locator('#mList [data-a=edit][data-id=pbK]').click();
    await f('lightship').fill('9000');
    await lembar(pg).locator('#btnMSave').click();
    await pg.waitForFunction(() => window.__app.S.kapal.find((x) => x.id === 'pbK').lightship === '9000');
    pastikan(await S(() => !!window.__app.S.kapal.find((x) => x.id === 'pbK').trimTangki['WBT 1P']), 'tabel trim hilang saat kapal diubah');
  } finally {
    await S(async (calc) => {
      const { S, db, go, loadAll } = window.__app;
      const { delMaster } = await import('/js/fitur-master.js');
      for (const t of S.tangki.filter((x) => x.perusahaanId === 'pbP')) await db.del('tangki', t.id);
      await db.del('perusahaan', 'pbP'); await delMaster('kapal', 'pbK');
      await loadAll();
      S.calc = calc; S.masterTab = 'pegawai'; S.dataTab = 'sounding';
      return go('hitung');
    }, semula);
  }
});

await uji('Pemantau gulir tidak menumpuk: tombol mengambang dan bilah A–Z tetap mengikuti gulir', async () => {
  const sisa = await pg.evaluate(async () => {
    const { htmlAbjad, pasangAbjad } = await import('/js/abjad.js');
    const { go } = window.__app;
    const jeda = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const daftar = [...'ABCDEFGH'].flatMap((h) => Array.from({ length: 20 }, (_, i) => `${h}${i}`));
    const hidup = new Set();
    const pulih = [window, document].map((t) => {
      t.addEventListener = function (j, f, o) { if (j === 'scroll' || j === 'resize') hidup.add(f); return EventTarget.prototype.addEventListener.call(this, j, f, o); };
      t.removeEventListener = function (j, f, o) { hidup.delete(f); return EventTarget.prototype.removeEventListener.call(this, j, f, o); };
      return () => { delete t.addEventListener; delete t.removeEventListener; };
    });
    try {
      for (let i = 0; i < 5; i++) {
        await go('data'); await jeda(); await go('hitung'); await jeda();
        const d = document.createElement('div');
        d.innerHTML = htmlAbjad(daftar, (x) => x, (x) => `<p>${x}</p>`);
        document.querySelector('main').append(d); pasangAbjad(d); await jeda(); d.remove();
      }
    } finally { pulih.forEach((f) => f()); }
    return hidup.size;
  });
  pastikan(sisa === 0, `${sisa} pemantau gulir tertinggal setelah 5 kali buka`);
  // masih bekerja: tombol tambah hilang saat digulir ke bawah dan kembali saat ke atas; huruf ikut berpindah
  await pg.evaluate(async () => {
    const { htmlAbjad, pasangAbjad } = await import('/js/abjad.js');
    window.__app.S.dataTab = 'sounding'; await window.__app.go('data');
    const d = document.createElement('div'); d.id = 'ujiAbjad';
    d.innerHTML = htmlAbjad([...'ABCDEFGH'].flatMap((h) => Array.from({ length: 20 }, (_, i) => `${h}${i}`)), (x) => x, (x) => `<p>${x}</p>`);
    document.querySelector('main').append(d); pasangAbjad(d);
  });
  await pg.locator('#ujiAbjad [data-h=A].active').waitFor();
  await pg.waitForTimeout(1000); // riwayat browser dari pindah menu di atas selesai dulu; browser memulihkan posisi gulir lama (T35)
  await pg.evaluate(() => { document.querySelector('#ujiAbjad [data-kel=E]').scrollIntoView({ behavior: 'instant' }); });
  await pg.waitForFunction(() => { const f = document.querySelector('.fab.turun'); return f && getComputedStyle(f).opacity === '0' && getComputedStyle(f).pointerEvents === 'none'; });
  await pg.locator('#ujiAbjad [data-h=E].active').waitFor();
  await pg.evaluate(() => { window.scrollTo({ top: 0, behavior: 'instant' }); });
  await pg.locator('.fab:not(.turun)').waitFor();
  await pg.waitForFunction(() => document.querySelector('.fab').getAnimations({ subtree: true }).length === 0); // selesai meluncur naik
  // di HP tombolnya selebar layar di atas menu bawah, jadi tidak menutupi sebagian kartu (dulu menutupi KGM); di ujung daftar muncul lagi
  const letak = await pg.evaluate(() => { const b = document.querySelector('.fab').getBoundingClientRect(); return { kiri: b.left, sisa: innerWidth - b.right, jarak: Math.round(document.querySelector('#tabbar').getBoundingClientRect().top - b.bottom) }; });
  pastikan(letak.kiri === 0 && letak.sisa === 0 && Math.abs(letak.jarak) <= 1, `letak tombol tambah: ${JSON.stringify(letak)}`);
  await pg.evaluate(() => { document.querySelector('#ujiAbjad [data-kel=E]').scrollIntoView({ behavior: 'instant' }); });
  await pg.locator('.fab.turun').waitFor({ state: 'attached' });
  await pg.evaluate(() => { window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); });
  await pg.locator('.fab:not(.turun)').waitFor();
  // di laptop tombolnya di kanan atas dan tetap bisa diklik sesudah digulir
  const semula = pg.viewportSize();
  await pg.setViewportSize({ width: 1366, height: 768 });
  await pg.waitForFunction(() => innerWidth === 1366 && document.documentElement.classList.contains('min-1024'));
  // dua bingkai: gulir ke atas harus terbaca dulu, kalau tidak keduanya menyatu menjadi satu gulir
  await pg.evaluate(() => { window.scrollTo({ top: 0, behavior: 'instant' }); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
  await pg.evaluate(() => { window.scrollTo({ top: 900, behavior: 'instant' }); });
  await pg.locator('.fab.turun').waitFor({ state: 'attached' });
  pastikan(await pg.evaluate(() => { const b = document.querySelector('.fab .btn'); const r = b.getBoundingClientRect(); return r.top < 80 && b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), 'tombol tambah di laptop tidak bisa diklik sesudah digulir');
  await pg.setViewportSize(semula);
  await pg.evaluate(() => { document.querySelector('#ujiAbjad').remove(); return window.__app.go('hitung'); });
});

await uji('Baris gambar tangki mudah diketuk di HP; Asisten di laptop setinggi layar dan topiknya tidak terpotong; kotak cari Panduan dan Setelan lurus dengan isinya', async () => {
  const semula = pg.viewportSize();
  await pg.setViewportSize({ width: 360, height: 740 });
  await pg.waitForFunction(() => innerWidth === 360 && !document.documentElement.classList.contains('min-1024'));
  await pg.evaluate(() => window.__app.go('hitung'));
  await pg.locator('button.vz-row').first().waitFor();
  const pendek = await pg.evaluate(() => [...document.querySelectorAll('button.vz-row, button.vz-trow')].map((e) => Math.round(e.getBoundingClientRect().height)).filter((t) => t < 44));
  pastikan(!pendek.length, `baris gambar tangki terlalu pendek: ${pendek.join(', ')} px`);
  await pg.evaluate(() => { window.__app.S.panduanTab = 'panduan'; return window.__app.go('panduan'); });
  for (const [w, h] of [[1200, 640], [1366, 768], [1728, 962]]) {
    await pg.setViewportSize({ width: w, height: h });
    await pg.waitForFunction((x) => innerWidth === x && document.documentElement.classList.contains('min-1200'), w);
    const k = await pg.evaluate(async () => {
      const kotak = (s) => document.querySelector(s).getBoundingClientRect();
      scrollTo({ top: 0, behavior: 'instant' });
      const a = kotak('.ast'); const awal = { atas: Math.abs(a.top - kotak('#segPanduan').top), bawah: innerHeight - a.bottom, tindih: kotak('.pd-topik').right > a.left };
      const potong = [...document.querySelectorAll('.ast-chip')].filter((c) => c.getBoundingClientRect().right > a.right).length;
      scrollTo({ top: 9999, behavior: 'instant' });
      await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
      return { ...awal, potong, geser: Math.abs(kotak('.ast').top - a.top), form: kotak('#astForm').bottom <= innerHeight, log: kotak('#astLog').height };
    });
    const c = await pg.evaluate(() => {
      const [seg, cari, isi] = ['#segPanduan', '#cariPanduan', '.pd-topik'].map((x) => document.querySelector(x).getBoundingClientRect());
      const terpotong = [...document.querySelectorAll('#segPanduan button')].some((b) => b.scrollWidth > b.clientWidth);
      return { kiri: Math.abs(seg.left - isi.left), kanan: Math.abs(cari.right - isi.right), atas: Math.abs(seg.top - cari.top), bawah: Math.abs(seg.bottom - cari.bottom), jarak: cari.left - seg.right, terpotong };
    });
    pastikan(c.kiri <= 1 && c.kanan <= 1 && c.atas <= 1 && c.bawah <= 1 && c.jarak >= 8 && !c.terpotong, `pilihan Panduan dan kotak cari di ${w} px tidak lurus dengan isinya: ${JSON.stringify(c)}`);
    pastikan(k.atas <= 2 && k.bawah >= 0 && k.bawah <= 40 && !k.tindih && !k.potong && k.geser <= 2 && k.form && k.log >= 80, `letak Asisten di ${w} px: ${JSON.stringify(k)}`);
  }
  await pg.evaluate(() => { window.__app.S.setelanTab = 'aplikasi'; return window.__app.go('setelan'); });
  for (const w of [1200, 1366, 1728]) {
    await pg.setViewportSize({ width: w, height: 800 });
    await pg.waitForFunction((x) => innerWidth === x && document.documentElement.classList.contains('min-1200'), w);
    const s = await pg.evaluate(() => {
      const [seg, cari] = ['#segSetelan', '#cariSetelan'].map((x) => document.querySelector(x).getBoundingClientRect());
      const kartu = [...document.querySelectorAll('.set-grup:not(.hidden) > .card:not(.hidden)')].map((e) => e.getBoundingClientRect());
      const kiri = kartu[0]; const kanan = kartu.at(-1);
      return { kolom: kanan.left > kiri.right, kiri: Math.abs(seg.left - kiri.left) + Math.abs(seg.right - kiri.right), kanan: Math.abs(cari.left - kanan.left) + Math.abs(cari.right - kanan.right), baris: Math.abs(seg.top - cari.top) + Math.abs(seg.bottom - cari.bottom) };
    });
    pastikan(s.kolom && s.kiri <= 2 && s.kanan <= 2 && s.baris <= 2, `pilihan dan kotak cari Setelan di ${w} px tidak lurus dengan kolom kartunya: ${JSON.stringify(s)}`);
  }
  await pg.setViewportSize(semula);
});

await uji('Laptop: menu samping, tabel, panel rincian, dan pintasan keyboard', async () => {
  await pg.setViewportSize({ width: 1366, height: 768 });
  await pg.reload();
  await pg.locator('#btnSimpan').waitFor();
  pastikan(await pg.locator('.kalk-hasil .resultbar').count() === 1, 'kotak hasil tidak di kolom kanan');
  // isinya muat di layar: tidak boleh ada baris gulir
  await pg.setViewportSize({ width: 1366, height: 1100 });
  const lebihTinggi = await pg.evaluate(() => { const k = document.querySelector('.kalk-hasil'); return k.scrollHeight - k.clientHeight; });
  pastikan(lebihTinggi <= 0, `kolom hasil masih bergulir ${lebihTinggi} px padahal isinya muat`);
  await pg.setViewportSize({ width: 1366, height: 768 });
  // tempat baris gulir tetap ada saat lembar terbuka, supaya isi tidak bergeser (baris gulirnya sendiri disembunyikan browser uji)
  const tahan = () => pg.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter);
  await pg.locator('.kalk-alat').getByText('Tampilan', { exact: true }).click();
  await pg.locator('#sheet-root .sheet').waitFor();
  pastikan(await tahan() === 'stable', 'isi bergeser saat lembar dibuka: tempat baris gulir tidak ditahan');
  await pg.keyboard.press('Escape');
  await pg.locator('#sheet-root .sheet').waitFor({ state: 'detached' });
  const nav = await pg.locator('#tabbar').boundingBox();
  pastikan(nav.x === 0 && nav.height > 700, 'menu tidak di samping');
  // menu kecil: ikon saja, isi halaman melebar, namanya muncul saat disorot, dan diingat
  const kiri = () => pg.evaluate(() => Math.round(document.querySelector('main').getBoundingClientRect().left));
  const lebarNav = async () => { await pg.waitForTimeout(300); return Math.round((await pg.locator('#tabbar').boundingBox()).width); };
  const [navLebar, kiriLebar] = [await lebarNav(), await kiri()];
  await pg.locator('#navLipat').click();
  const navKecil = await lebarNav();
  pastikan(navKecil < navLebar / 2 && await kiri() < kiriLebar, `menu tidak mengecil: ${navLebar} menjadi ${navKecil}`);
  pastikan(await pg.locator('#navLipat').getAttribute('aria-expanded') === 'false', 'tombol menu tidak menyebut keadaannya');
  await pg.mouse.move(700, 400);
  pastikan(!(await pg.locator('#tabbar [data-tab=draft] .nav-teks').isVisible()), 'nama menu tetap tampil di menu kecil');
  await pg.locator('#tabbar [data-tab=draft]').hover();
  pastikan(await pg.locator('#tabbar [data-tab=draft] .nav-teks').isVisible(), 'nama menu tidak muncul saat disorot');
  await foto(pg, 'menu-kecil');
  await pg.reload();
  await pg.locator('#btnSimpan').waitFor();
  pastikan(await lebarNav() === navKecil, 'menu kecil tidak diingat');
  await pg.keyboard.press('Alt+0');
  pastikan(await lebarNav() === navLebar, 'Alt+0 tidak melebarkan menu');
  await pg.keyboard.press('Alt+3');
  await pg.locator('#segData [data-g=sounding]').click();
  await pg.locator('#segSub [data-t=sounding]').click();
  await pg.locator('.dt-baris').first().waitFor();
  const jumlah = await pg.locator('.dt-baris').count();
  await pg.locator('[data-urut=massa]').click();
  const kg = (await pg.locator('.dt-baris td:nth-child(6)').allInnerTexts()).map((x) => +x.replace(/\D/g, ''));
  pastikan(kg.length === jumlah && kg.every((x, i) => !i || kg[i - 1] >= x), `massa tidak urut: ${kg}`);
  await pg.locator('.dt-baris').first().click();
  await pg.keyboard.press('ArrowDown');
  const pilih = await pg.locator('.dt-baris[aria-selected=true] b').first().innerText();
  pastikan((await pg.locator('.dt-panel h2').innerText()).includes(pilih), 'panel tidak mengikuti baris yang dipilih');
  pastikan(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'halaman meluber ke samping');
  const ukuranSemula = pg.viewportSize();
  for (const width of [1024, 1200, 1280, 1366]) { // kolom terakhir pernah terpotong di lebar ini
    await pg.setViewportSize({ width, height: 768 });
    await pg.waitForFunction((w) => innerWidth === w && document.documentElement.classList.contains('min-1200') === (w >= 1200), width);
    const lebih = await pg.evaluate(() => { const k = document.querySelector('.dt-gulir'); return k.scrollWidth - k.clientWidth; });
    pastikan(lebih <= 0, `tabel Laporan terpotong ${lebih} px di lebar ${width}`);
  }
  await pg.setViewportSize(ukuranSemula);
  await pg.locator('body').press('/');
  pastikan(await pg.evaluate(() => document.activeElement.id === 'q'), 'tombol / tidak ke kotak cari');
  await pg.keyboard.press('Alt+1');
  await pg.locator('#f-t\\.0').waitFor();
  await pg.locator('#f-t\\.0').fill('1234');
  await pg.setViewportSize({ width: 390, height: 844 }); // jendela disempitkan: isian tetap, kotak hasil kembali ke bawah
  await pg.waitForFunction(() => document.querySelector('.resultbar')?.parentElement === document.body);
  pastikan(await pg.locator('#f-t\\.0').inputValue() === '1234', 'isian hilang saat jendela berubah');
  await pg.locator('#f-t\\.0').fill('');
});

await uji('Laptop: pilihan Ringkas, nama di menu samping membuka Akun, tautan bawah Info di tengah, dan layar penuh dikenali sebagai aplikasi terpasang', async () => {
  const semula = pg.viewportSize();
  await pg.setViewportSize({ width: 1366, height: 768 });
  await pg.waitForFunction(() => document.documentElement.classList.contains('min-1024'));
  const awalHp = await pg.evaluate(() => window.__app.S.settings.kalkRingkas);
  const pilih = async (t) => {
    await pg.locator('.kalk-alat').getByText('Tampilan', { exact: true }).click();
    await lembar(pg).locator(`[data-tampil=${t}]`).click();
    await pg.waitForFunction((x) => { const k = document.querySelector('main').classList; return k.contains('ringkas') === (x !== 'lengkap') && !k.contains('polos'); }, t);
    await pg.locator('#sheet-root .sheet').waitFor({ state: 'detached' });
  };
  for (const menu of ['hitung', 'draft']) {
    await pg.locator(`#tabbar button[data-tab=${menu}]`).click();
    await pg.locator(menu === 'hitung' ? '#f-t\\.0' : '#ds-kapal-lbp').waitFor();
    await pilih('ringkas');
    const n = await pg.evaluate(() => { const ada = (q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility()).length; return [ada('main .petunjuk'), ada('main .kalk :is(.k3 svg, .viz)')]; });
    pastikan(n[0] === 0 && n[1] > 0, `${menu}: Ringkas di laptop memuat ${n[0]} petunjuk dan ${n[1]} gambar`);
    await pilih('lengkap');
  }
  pastikan(await pg.evaluate(() => window.__app.S.settings.kalkRingkas) === awalHp, 'pilihan di laptop mengubah pilihan HP');
  await pg.evaluate(() => { window.__app.S.setelanTab = 'info'; return window.__app.go('setelan'); });
  const geser = await pg.evaluate(() => { const t = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.left + r.width / 2; }; return Math.abs(t('.set-kaki a') - t('.set-grup:not(.hidden)')); });
  pastikan(geser <= 2, `tautan di bawah Info meleset ${geser} px dari tengah`);
  await pg.locator('#navProfil').click();
  await pg.waitForFunction(() => document.querySelector('#segSetelan .active')?.dataset.g === 'akun' && !document.querySelector('[data-grup=akun]').classList.contains('hidden'));
  // jendela aplikasi yang dilayarpenuhkan melapor "fullscreen", bukan "standalone"
  const judul = (penuh, ditawari) => pg.evaluate(async ([p, d]) => {
    const asli = window.matchMedia; const S = window.__app.S; const evt = S.installEvt;
    window.matchMedia = (q) => (q.includes('display-mode') ? { matches: p && q.includes('fullscreen') } : asli.call(window, q));
    S.installEvt = d ? {} : null; S.setelanTab = 'aplikasi';
    try { await window.__app.go('setelan'); return document.querySelector('#kartuPasang h2').textContent; } finally { window.matchMedia = asli; S.installEvt = evt; }
  }, [penuh, ditawari]);
  const punyaDialog = await pg.evaluate(() => 'onbeforeinstallprompt' in window);
  if (punyaDialog) pastikan(await judul(true, false) === 'Aplikasi Offline', 'aplikasi layar penuh masih diminta memasang');
  pastikan(await judul(true, true) === 'Pasang Aplikasi', 'tab browser layar penuh dikira aplikasi terpasang');
  pastikan(await judul(false, false) === 'Pasang Aplikasi', 'tab browser biasa dikira aplikasi terpasang');
  await pg.evaluate(() => window.__app.go('hitung'));
  await pg.setViewportSize(semula);
});

await uji('Tidak ada galat JavaScript selama alur utama', async () => {
  pastikan(!pg.galat.length, pg.galat.join('; '));
});

// ------------------------------------------------------------------ 5. Cek Kode dari QR offline
await uji('Cek Kode: rincian pembulatan dan catatan bukan pengesahan', async () => {
  const url = await pg.evaluate(async () => {
    const { hitung } = await import('/js/calc.js');
    const { tautanLaporan } = await import('/js/tautan.js');
    const opts = { desTinggi: 0, desSuhu: 1, desFaktor: 5 };
    const input = { tinggi: [6451, 6452, 6452], suhu: [40, 40.2, 40.2], tinggiMeja: 200, suhuKalibrasi: 41, muai: 0.0000348, v1: 1745243, v2: 1746000, vFraksi: 485, density: 0.9114, metode: 'fraksi' };
    const s = { noTangki: 'R17-A', waktu: '2026-12-20T08:31', tz: 'WIB', lokasi: 'Tangki', perusahaan: { nama: 'PT Uji', alamat: 'Jl', npwp: '' },
      kantor: { kantor: 'Direktorat Teknis Kepabeanan' }, pegawai: { nama: 'Uji', nip: '199001012010011001' }, penggunaJasa: { nama: 'B', jabatan: 'K' }, input, hasil: hitung(input, opts), opts };
    return tautanLaporan(s, location.origin + '/');
  });
  const { ctx, pg: p2 } = await halaman();
  await p2.goto(url);
  await p2.locator('.cek-arti').waitFor();
  pastikan(await p2.getByText('Seharusnya isinya seperti di bawah ini').count() === 0, 'data yang belum diverifikasi server dinyatakan pasti');
  await foto(p2, 'cek-atas');
  await p2.getByText('******** ****** 1 001').waitFor();
  pastikan(!(await p2.content()).includes('199001012010011001'), 'NIP lengkap tampil di halaman QR');
  await p2.locator('.rb-lipat summary').click();
  await p2.locator('.rb-lipat li').first().waitFor();
  await p2.getByText('QR bukan pengganti tanda tangan, cap, maupun stempel', { exact: false }).waitFor();
  await foto(p2, 'cek');
  // satu bacaan: tanpa strip; di dalam aplikasi: tombol kembali tepat di tempat logo
  pastikan(await p2.locator('.alir > li').count() === 5 && await p2.locator('.bc-strip:not(.satu)').count() === 2, 'susunan hasil cek berubah');
  const letak = (w) => w.locator('.topbar h1').evaluate((e) => Math.round(e.getBoundingClientRect().left));
  const biasa = await letak(p2);
  await p2.goto(`${DASAR}/`);
  await p2.evaluate(() => { const f = Object.assign(document.createElement('iframe'), { src: '/lihat.html' }); f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:999'; document.body.append(f); });
  const bingkai = p2.frameLocator('iframe');
  await bingkai.locator('#btnTutupLihat').waitFor();
  pastikan(await letak(bingkai) === biasa, 'judul bergeser saat ada tombol kembali');
  await p2.goto(`${DASAR}/lihat.html?v=CONTOH`);
  await p2.getByText('Ini dokumen contoh').waitFor();
  pastikan(!p2.galat.length, p2.galat.join('; '));
  await ctx.close();
});

await uji('Halaman privasi: terbuka tanpa akun, isinya sama dengan aplikasi, dan semua teksnya diterjemahkan', async () => {
  const { ctx, pg: p } = await halaman();
  const luar = [];
  p.on('request', (q) => { if (!q.url().startsWith(DASAR) && !q.url().startsWith('data:')) luar.push(q.url()); });
  const ditolak = [];
  p.on('console', (m) => { if (/Content Security Policy/.test(m.text())) ditolak.push(m.text().slice(0, 160)); });
  await p.goto(`${DASAR}/privasi.html#hapus-akun`);
  pastikan(await p.evaluate(() => document.fonts.load('600 16px "Jakarta SMARTS"').then((f) => f.length)) === 1 && !ditolak.length, `huruf atau isi halaman ditolak aturan keamanan: ${ditolak.join('; ')}`);
  await p.locator('#isiPrivasi li').first().waitFor();
  const { jumlah, email } = await p.evaluate(() => import('/js/kebijakan.js').then((m) => ({ jumlah: m.PRIVASI.length, email: m.EMAIL_PENGEMBANG })));
  pastikan(await p.locator('#isiPrivasi li').count() === jumlah, 'isi kebijakan tidak lengkap');
  pastikan(await p.locator(`#hapus-akun a[href^="mailto:${email}?"]`).innerText() === email, 'email kontak berbeda dengan kebijakan.js');
  pastikan((await p.locator('#hapus-akun h2').innerText()) === 'Cara menghapus akun SMARTS', 'bagian hapus akun tidak ada');
  await foto(p, 'privasi', true);
  // teks (atau paragraf bertag) yang tidak ada di kamus tetap berbahasa Indonesia
  const teks = () => p.evaluate(() => [document.title, ...[...document.querySelectorAll('h1, h2, h3, p, li, a.btn')].filter((e) => !e.querySelector('[data-tetap], svg')).map((e) => e.innerText.trim())].filter(Boolean));
  const id = await teks();
  for (const b of ['en', 'zh']) {
    await p.evaluate((x) => import('/js/bahasa.js').then((m) => m.setBahasa(x)), b);
    const kini = await teks();
    const sama = id.filter((t, i) => t === kini[i]);
    pastikan(kini.length === id.length && !sama.length, `belum diterjemahkan (${b}): ${sama}`);
    await foto(p, `privasi-${b}`, true);
  }
  for (const w of [340, 1280]) {
    await p.setViewportSize({ width: w, height: 800 });
    pastikan(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `halaman melebar di ${w} px`);
    await foto(p, `privasi-${w}`);
  }
  pastikan(!luar.length, `menghubungi server lain: ${luar}`);
  pastikan(!p.galat.length, p.galat.join('; '));
  await ctx.close();
}, { di: 'mandiri' });

await uji('Halaman kirim video: tanpa akun, unggahan disambung lagi setelah putus, dan semua teksnya diterjemahkan', async () => {
  const { ctx, pg: p } = await halaman();
  const luar = [], tanya = [], potong = [];
  let sampai = 0, putus = true, tutup = false;
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'PUT, POST', 'access-control-expose-headers': 'Range' };
  p.on('request', (q) => { if (!/^(data|blob):/.test(q.url()) && !q.url().startsWith(DASAR)) luar.push(q.url()); });
  await ctx.route('https://script.google.com/**', (rt) => {
    const m = JSON.parse(rt.request().postData()); tanya.push(m);
    rt.fulfill({ headers: cors, json: tutup ? { ok: false, sebab: 'tutup' } : m.aksi === 'mulai' ? { ok: true, kode: 'DV-UJI234', url: 'https://www.googleapis.com/upload/drive/v3/files?upload_id=uji' } : { ok: true } });
  });
  await ctx.route('https://www.googleapis.com/**', (rt) => {
    const q = rt.request();
    if (q.method() === 'OPTIONS') return rt.fulfill({ status: 200, headers: cors });
    const [, dari, akhir, total] = /^bytes (?:(\d+)-(\d+)|\*)\/(\d+)$/.exec(q.headers()['content-range']);
    potong.push(q.headers()['content-range']);
    if (dari !== undefined) {
      pastikan(+dari === sampai, `potongan mulai di ${dari}, seharusnya ${sampai}`);
      if (+dari > 0 && putus) { putus = false; return rt.abort('connectionreset'); }
      sampai = +akhir + 1;
    }
    return rt.fulfill(sampai === +total ? { headers: cors, json: { id: 'x' } } : { status: 308, headers: { ...cors, ...(sampai ? { range: `bytes=0-${sampai - 1}` } : {}) } });
  });
  await p.goto(`${DASAR}/kirim.html`);
  await p.locator('.kv-pilih').waitFor();
  pastikan(!luar.length, `menghubungi server lain sebelum mengirim: ${luar}`);
  await foto(p, 'kirim', true);
  pastikan(await p.locator('#kirim').isHidden() && await p.locator('#setuju').isHidden(), 'langkah berikutnya tampil sebelum ada video');
  await p.setInputFiles('#berkas', [{ name: 'catatan.txt', mimeType: 'text/plain', buffer: Buffer.from('bukan video') }]);
  await p.getByText('Berkas ini bukan video yang dikenal').waitFor();
  const isi = 20 * 1024 * 1024 + 123;
  await p.setInputFiles('#berkas', [{ name: '<b>draft</b>.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(isi, 7) }]);
  pastikan(await p.locator('#daftar .nm').innerText() === '<b>draft</b>.mp4', 'nama berkas tidak tampil apa adanya');
  pastikan(await p.locator('#cara0').isHidden(), 'cara membaca ditanyakan sebelum draftnya diisi');
  await p.locator('#draft0').fill('7,42 m <i>'); // satuannya tetap, jadi hanya angkanya yang tersisa;
  await p.locator('#cara0').selectOption('dibaca di lokasi');
  await p.setInputFiles('#berkas', [{ name: 'dua.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(9, 7) }]);
  pastikan(await p.locator('#draft0').inputValue() === '7,42' && await p.locator('#cara0').inputValue() === 'dibaca di lokasi' && await p.locator('#draft1').inputValue() === '', 'draft hilang atau tertukar saat video ditambah');
  pastikan((await p.locator('#daftar .no').allInnerTexts()).join() === 'Video 1 dari 2,Video 2 dari 2', 'urutan dan jumlah video tidak tampil');
  for (const [b, t] of [['en', 'Video 2 of 2'], ['zh', '第 2 个视频，共 2 个'], ['id', 'Video 2 dari 2']]) { await p.locator('#pilihBahasa').selectOption(b); await p.getByText(t, { exact: true }).waitFor(); await foto(p, `kirim-urut-${b}`); }
  await foto(p, 'kirim-draft', true);
  // Ditolak: alasannya terlihat di dekat tombol Tambah video, tanpa menggulir
  await p.setViewportSize({ width: 360, height: 640 });
  await p.setInputFiles('#berkas', [{ name: 'tiga.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(9, 7) }]);
  await p.locator('.kv-pilih').evaluate((k) => {
    scrollTo(0, k.offsetTop - 200);
    const e = new Event('drop', { cancelable: true }), f = new File(['x'], 'besar.mp4', { type: 'video/mp4' });
    Object.defineProperty(f, 'size', { value: 501 * 1024 ** 2 }); e.dataTransfer = { files: [f] }; k.dispatchEvent(e);
  });
  await p.waitForTimeout(100);
  const tolak = p.locator('#tolak');
  pastikan((await tolak.innerText()).replace(/\s+/g, ' ') === 'besar.mp4 (525 MB) Videonya terlalu besar. Paling besar 500 MB. Potong videonya sampai sekitar 60 detik, lalu coba lagi.', `alasan ditolak keliru: ${await tolak.innerText()}`);
  pastikan(await tolak.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'alasan ditolak di luar layar');
  await foto(p, 'kirim-besar');
  await p.locator('.hps').nth(2).click();
  pastikan(await tolak.isHidden() && await p.locator('#daftar li').count() === 2, 'alasan ditolak masih tampil');
  // Salah satuan atau salah koma: dibacakan ulang, dan yang meragukan ditawarkan pilihannya
  const baca = async (t) => { await p.locator('#draft1').fill(t); return (await p.locator('#draft1').locator('xpath=../..').locator('.kv-baca').innerText()).replace(/\s+/g, ' ').trim(); };
  for (const [t, harap] of [['6.456', 'Dibaca 6,456 m = 645,6 cm'], ['7,40', 'Dibaca 7,40 m = 740 cm'], ['25', 'Dibaca 25 m = 2.500 cm'], ['', ''],
    ['745', 'Isinya dalam meter. Maksud Anda ini? 7,45 m bila sentimeter'], ['6456', 'Isinya dalam meter. Maksud Anda ini? 6,456 m bila milimeter'], ['6.456,0', 'Isinya dalam meter. Maksud Anda ini? 6,456 m bila milimeter'],
    ['1245', 'Maksud Anda yang mana? 12,45 m bila sentimeter 1,245 m bila milimeter'], ['1.245', 'Maksud Anda yang mana? 1,245 m bila meter 12,45 m bila sentimeter'],
    ...['0', '74', '99999', '7,4,2', ','].map((x) => [x, 'Isi dalam meter, paling besar 25. Contoh: 7,42'])]) {
    const kini = await baca(t); pastikan(kini === harap, `draft "${t}" dibaca "${kini}"`);
  }
  await baca('745'); await foto(p, 'kirim-draft-cm', true);
  await p.locator('#setuju').check(); await p.locator('#kirim').click();
  await p.getByText('Periksa dulu angka draftnya').waitFor();
  pastikan(!tanya.length && await p.locator('#draft1').evaluate((e) => e === document.activeElement), 'draft yang meragukan tetap terkirim');
  await baca('1.245'); await foto(p, 'kirim-draft-ragu', true);
  await p.locator('[data-jadi="12,45"]').click();
  pastikan(await p.locator('#draft1').inputValue() === '12,45' && await p.locator('#pesan').isHidden() && !await p.locator('[data-jadi]').count(), 'pilihan draft tidak terpakai');
  await p.locator('#setuju').uncheck();
  await p.locator('.hps').nth(1).click();
  pastikan(!await p.locator('#daftar .no').count(), 'satu video tidak perlu nomor');
  await p.locator('#kirim').click();
  await p.getByText('Centang dulu pernyataan').waitFor();
  pastikan(!tanya.length, 'mengirim tanpa persetujuan');
  await foto(p, 'kirim-terisi', true);
  await p.locator('#keadaan .chip', { hasText: 'Malam' }).click();
  await p.locator('#tambahan > summary').click();
  await p.locator('#catatan').fill('uji');
  await p.locator('#setuju').check();
  pastikan(await p.locator('#pesan').isHidden(), 'peringatan masih tampil setelah dicentang');
  await foto(p, 'kirim-siap', true);
  tutup = true;
  await p.locator('#kirim').click();
  await p.getByText('Penerimaan video sedang ditutup').waitFor();
  tutup = false; tanya.length = 0;
  await p.locator('#kirim').click();
  await p.locator('#terima').waitFor();
  await foto(p, 'kirim-selesai', true);
  pastikan(await p.locator('#kode').innerText() === 'DV-UJI234', 'kode kiriman tidak tampil');
  pastikan(sampai === isi && !putus, `terkirim ${sampai} dari ${isi} byte`);
  pastikan(potong.some((x) => x.startsWith('bytes */')), 'tidak bertanya posisi setelah putus');
  pastikan(tanya.map((m) => m.aksi).join() === 'mulai,selesai' && tanya[0].setuju === true && tanya[0].tayang === false && tanya[0].keadaan.join() === 'Malam' && tanya[0].catatan === 'Draft pengirim: 7,42 m (dibaca di lokasi). uji' && tanya[0].ukuran === isi, `isi kiriman keliru: ${JSON.stringify(tanya)}`);
  await p.locator('#lagi').click();
  pastikan(await p.locator('#lanjut').isHidden() && await p.locator('.kv-ajak').first().isVisible(), 'tidak kembali ke ajakan semula');
  await p.setInputFiles('#berkas', [{ name: 'a.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(9, 7) }]);
  await p.locator('a[href="#ke-mana"]').click();
  await p.getByText('Disimpan di Google Drive milik').waitFor();
  await p.locator('#berkas').evaluate(() => { for (const e of document.querySelectorAll('details')) e.open = true; });
  const teks = () => p.evaluate(() => [document.title, ...[...document.querySelectorAll('h1, h2, p, li, .btn, .chip, .label, .field > label, .setuju span, .kv-pilih b, .kv-tanya > *, .kv-lencana, summary')].filter((e) => !e.matches('[data-tetap], .kv-daftar *') && !e.querySelector('[data-tetap], svg') && (e.offsetParent || e.closest('.kv-ajak'))).map((e) => e.textContent.trim())].filter(Boolean));
  const id = await teks();
  for (const b of ['en', 'zh']) {
    await p.locator('#pilihBahasa').selectOption(b);
    await p.waitForFunction((x) => document.documentElement.lang.startsWith(x), b);
    const kini = await teks(), sama = id.filter((t, i) => t === kini[i]);
    pastikan(kini.length === id.length && !sama.length, `belum diterjemahkan (${b}): ${sama}`);
    await foto(p, `kirim-${b}`, true);
  }
  for (const w of [340, 1280]) {
    await p.setViewportSize({ width: w, height: 800 });
    pastikan(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `halaman melebar di ${w} px`);
    await foto(p, `kirim-${w}`, true);
  }
  pastikan(!p.galat.length, p.galat.join('; '));
  await ctx.close();
}, { di: 'mandiri', hanyaChrome: 'jawaban 308 dari Google Drive tidak bisa ditirukan di sana' });

await uji('Cek Kode: dari Laporan BA ke Laporan Hitung, Kembali menuju BA dulu', async () => {
  const { ctx, pg: p } = await halaman({ tanpaAkun: true });
  await ctx.unroute('**/js/firebase-config.js');
  await ctx.route('**/js/firebase-config.js', (rt) => rt.fulfill({ contentType: 'text/javascript', body: "export const FIREBASE_CONFIG = location.pathname.includes('lihat') ? { projectId: 'uji', apiKey: 'x' } : null; export const APPCHECK_KUNCI = '';" }));
  await p.goto(DASAR + '/');
  const [BA, HITUNG] = ['K7Q2M9XAB3', 'H7Q2M9XAB4'];
  const isi = await p.evaluate(async ([kh]) => {
    const { dataContoh } = await import('/js/fitur-contoh.js'); const t = await import('/js/tautan.js');
    const d = dataContoh(); const r = d.laporan[1]; r.pairs[0].awal.verifikasi = { kode: kh };
    return { ba: t.jsonBa(r, { lengkap: true, kodeHitung: (x) => x?.verifikasi?.kode || '' }), hitung: t.jsonLaporan(r.pairs[0].awal, { bulat: true }) };
  }, [HITUNG]);
  await ctx.route('https://firestore.googleapis.com/**', (rt) => {
    const v = rt.request().url().includes(BA) ? isi.ba : isi.hitung;
    return rt.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ fields: { d: { stringValue: v }, email: { stringValue: 'a@b.id' }, dibuat: { timestampValue: '2026-12-20T01:00:00Z' } } }) });
  });
  const diBa = (w) => w.getByText('Berita Acara', { exact: true }).first().waitFor();
  const keHitung = async (w) => { await w.locator('.bc-kode').first().click(); await w.locator('#btnKeBa').waitFor(); };
  // di browser (QR dipindai)
  await p.goto(`${DASAR}/lihat.html?v=${BA}`);
  await diBa(p); await keHitung(p);
  await foto(p, 'cek-dari-ba');
  await p.locator('#btnKeBa').click(); await diBa(p);
  pastikan(await p.evaluate(() => scrollY) > 100, 'tempat membaca di BA tidak kembali');
  await keHitung(p); await p.goBack(); await diBa(p);
  // di dalam aplikasi
  await p.goto(DASAR + '/');
  await p.locator('main').waitFor();
  await p.evaluate((k) => { const a = document.createElement('a'); a.href = `lihat.html?v=${k}`; document.body.append(a); a.click(); }, BA);
  const w = p.frameLocator('.lihat-lapis iframe');
  await diBa(w); await p.waitForTimeout(500); // lapisannya masuk dengan animasi
  await keHitung(w);
  await w.locator('#btnTutupLihat').click(); await diBa(w);
  await keHitung(w);
  await p.evaluate(() => history.back()); await diBa(w); // Kembali HP
  await p.waitForTimeout(400);
  await p.evaluate(() => history.back());
  await p.locator('.lihat-lapis').waitFor({ state: 'detached' });
  pastikan(!p.galat.length, p.galat.join('; '));
  await ctx.close();
}, { di: 'mandiri' });

// ------------------------------------------------------------------ 6. offline
await uji('Tetap terbuka saat offline (service worker)', async () => {
  if (SAFARI) { // halaman bersama tanpa service worker, jadi dibuka lagi dengan service worker
    await ctxUtama.close();
    ({ ctx: ctxUtama, pg } = await halaman({ tanpaAkun: true, luring: true }));
    await isiProfil();
  }
  await pg.goto(DASAR + '/');
  await pg.evaluate(() => navigator.serviceWorker.ready);
  await pg.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('sounding-')), null, { timeout: 30000 });
  await pg.reload();
  await pg.locator('#tabbar').waitFor();
  await ctxUtama.setOffline(true);
  await pg.reload();
  await pg.locator('#tabbar button[data-tab=setelan]').click();
  await pg.getByText('Andi Uji Coba').first().waitFor();
  await ctxUtama.setOffline(false);
});

await uji('Periksa Pembaruan menyebut nomor versi baru', async () => {
  const { ctx, pg: p } = await halaman({ tanpaAkun: true, luring: true });
  await p.goto(DASAR + '/');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload(); // kunjungan kedua: halaman sudah dikendalikan service worker
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  await p.locator('main input[type=checkbox]').check();
  await p.click('#btnSetuju');
  await p.locator('[name=nip]').waitFor();
  await p.evaluate(async () => { const m = await import('/js/app.js'); m.S.setelanTab = 'info'; m.go('setelan'); });
  await p.locator('#btnCekUpdate').click();
  await p.getByText('Aplikasi sudah versi terbaru.').waitFor();
  versiPalsu = '99.1.2';
  try {
    await p.locator('#btnCekUpdate').click();
    await p.locator('#updStatus', { hasText: 'Versi baru 99.1.2 siap dipasang.' }).waitFor({ timeout: 30000 });
    await p.locator('#toast-root', { hasText: 'Versi baru 99.1.2 tersedia' }).waitFor();
    pastikan((await p.locator('#btnCekUpdate').innerText()).trim() === 'Pasang Pembaruan', 'tombolnya tidak berubah menjadi Pasang Pembaruan');
    await foto(p, 'pembaruan');
  } finally { versiPalsu = ''; }
  pastikan(!p.galat.length, p.galat.join('; '));
  await ctx.close();
}, { di: 'mandiri' });

selesai = true;
await ctxUtama?.close();
await browser.close();
server.close();
console.log(gagal ? `\n${gagal} uji GAGAL` : `\nSemua ${hasil.length} uji lulus`);
process.exit(gagal ? 1 : 0);
