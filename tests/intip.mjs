// Memotret layar SMARTS tanpa akun, untuk dilihat sendiri. Beberapa layar digabung menjadi satu gambar.
//   node tests/intip.mjs hitung setelan                      dua menu di HP 360 px, tema terang
//   node tests/intip.mjs "setelan>Info>Riwayat Pembaruan"    buka menu, lalu ketuk tulisan itu berurutan
//   node tests/intip.mjs "hitung>Simplo:=12345>Atas:=50"     ketik di kolom itu (nama kolom, contoh isian, atau pemilih CSS, lalu := dan isinya)
//   node tests/intip.mjs data --lebar=360,1366 --tema=terang,gelap --bahasa=id,en,zh
// Sebelum masuk: masuk, daftar, setuju, kode (kode pemulihan akun baru), kunci (buka data dengan kode), kuncilama (kunci akun lama), reset (password baru; ketik kode 6 angka untuk langkah 2), coba (tanpa akun), petugas (Data Petugas akun baru), lengkapi (Data Petugas akun lama). Menu: hitung, draft (Draft Survey), data (Laporan), panduan, setelan. Setelah ">" boleh tulisan di layar atau pemilih CSS (#btnSimpan).
// --teks   tampilkan tulisan di layar, tanpa gambar (jauh lebih hemat bila tampilannya tidak perlu dilihat)
// --penuh  potret seluruh panjang halaman
// --isi    isi dulu dengan data sounding contoh (fiktif), supaya daftar Laporan dan form Laporan BA tidak kosong
// --ke=folder  tempat menyimpan gambar (bawaan: folder sementara baru)
import { chromium } from 'playwright-core';
import http from 'node:http';
import { mkdtempSync, mkdirSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AWAL = ['masuk', 'daftar', 'setuju', 'kode', 'kunci', 'kuncilama', 'reset', 'coba', 'petugas', 'lengkapi'];
const MENU = [...AWAL, 'hitung', 'draft', 'data', 'panduan', 'setelan'];
const berhenti = (pesan) => { console.error(pesan); process.exit(2); };
const pilihan = { lebar: ['360'], tema: ['terang'], bahasa: ['id'] };
const layar = [];
let teks = false, penuh = false, isiData = false, ke = '';
for (const a of process.argv.slice(2)) {
  const [, kunci, nilai] = /^--(\w+)(?:=(.+))?$/.exec(a) || [];
  if (kunci === 'teks') teks = true;
  else if (kunci === 'penuh') penuh = true;
  else if (kunci === 'isi') isiData = true;
  else if (kunci === 'ke' && nilai) ke = resolve(nilai);
  else if (pilihan[kunci] && nilai) pilihan[kunci] = nilai.split(',');
  else if (a.startsWith('--')) berhenti(`Pilihan tidak dikenal: ${a}`);
  else layar.push(a.split('>').map((s) => s.trim()).filter(Boolean));
}
if (!layar.length) berhenti('Sebutkan layarnya, mis. node tests/intip.mjs hitung "setelan>Info"');
for (const [m] of layar) if (!MENU.includes(m)) berhenti(`Menu "${m}" tidak ada. Pilih: ${MENU.join(', ')}`);
if (pilihan.lebar.some((l) => !(+l >= 240 && +l <= 3000))) berhenti('--lebar harus angka 240 sampai 3000');
if (pilihan.tema.some((t) => !['terang', 'gelap'].includes(t))) berhenti('--tema: terang, gelap, atau keduanya dipisah koma');
if (pilihan.bahasa.some((b) => !['id', 'en', 'zh'].includes(b))) berhenti('--bahasa: id, en, zh, dipisah koma');

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.pdf': 'application/pdf' };
const server = http.createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p.includes('..')) { r.writeHead(400); r.end(); return; }
  try {
    // tanpa login: aplikasi langsung berjalan dan server asli tidak dihubungi
    let b = p === '/js/firebase-config.js' ? 'export const FIREBASE_CONFIG = null;' : await readFile(join(AKAR, p));
    if (p === '/js/sync.js') b = b.toString().replace(/^export const (lupaPassword|cekKodeReset) = .*$/gm, 'export const $1 = async () => ({ ok: true });'); // layar reset tanpa server
    if (p === '/js/sync.js') b = b.replace(/^export async function simpanKiriman\(.*$/m, '$&\n  return Date.now() + UMUR_KIRIMAN;'); // layar Kode Data tanpa server
    if (p === '/js/fitur-bagi.js') b = b.toString().replace(/^const bisaKode = .*$/m, 'const bisaKode = () => true;');
    r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
    r.end(b);
  } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const DASAR = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });

/** Setujui ketentuan dan isi profil contoh, sampai halaman Hitung terbuka. */
async function masuk(pg) {
  await pg.goto(DASAR);
  await pg.locator('main input[type=checkbox]').check();
  await pg.click('#btnSetuju');
  await pg.fill('[name=nama]', 'andi uji coba');
  await pg.fill('[name=nip]', '199001012010011001');
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.fill('[name=jabatan]', 'Pemeriksa Bea dan Cukai');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await pg.locator('#sheet-root .kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await pg.locator('#sheet-root [data-ok]').last().click();
  await pg.locator('#btnSimpan').waitFor();
}
/** Ketuk tulisan atau pemilih CSS; lembar yang sedang terbuka didahulukan, lalu yang tulisannya sama persis di seluruh layar, baru yang memuatnya. */
async function ketuk(pg, apa) {
  const lembar = pg.locator('#sheet-root .sheet-backdrop:not(.tertutup)').last();
  const css = /^[#.[]/.test(apa);
  const persis = (t) => css ? [t.locator(apa)] : [t.getByRole('button', { name: apa, exact: true }), t.getByText(apa, { exact: true })];
  const sebagian = (t) => css ? [] : [t.getByText(apa)];
  const main = pg.locator('main'), body = pg.locator('body');
  const calon = [...(await lembar.count() ? [...persis(lembar), ...sebagian(lembar)] : []), ...persis(main), ...persis(body), ...sebagian(main), ...sebagian(body)];
  for (const c of calon) {
    const satu = c.filter({ visible: true }).first();
    if (await satu.count()) { await satu.click({ timeout: 5000 }); await pg.waitForTimeout(700); return; }
  }
  throw new Error(`"${apa}" tidak ditemukan di layar`);
}
/** Isi satu kolom; dicari dengan urutan tempat yang sama seperti ketuk(), menurut nama kolomnya lalu contoh isiannya. */
async function ketik(pg, apa, nilai) {
  const lembar = pg.locator('#sheet-root .sheet-backdrop:not(.tertutup)').last();
  for (const t of [...(await lembar.count() ? [lembar] : []), pg.locator('main')]) {
    const calon = /^[#.[]/.test(apa) ? [t.locator(apa)] : [t.getByLabel(apa, { exact: true }), t.getByLabel(apa), t.getByPlaceholder(apa)];
    for (const c of calon) {
      const satu = c.and(pg.locator('input, textarea, select')).filter({ visible: true }).first();
      if (!await satu.count()) continue;
      if (await satu.evaluate((x) => x.tagName === 'SELECT')) await satu.selectOption({ label: nilai }, { timeout: 5000 });
      else await satu.fill(nilai, { timeout: 5000 });
      await pg.waitForTimeout(300);
      return;
    }
  }
  throw new Error(`Kolom "${apa}" tidak ditemukan di layar`);
}

const foto = [];
let gagal = false;
let awalNomor = 0; // folder --ke yang sudah berisi: nomornya dilanjutkan supaya gambar lama tidak tertimpa
try {
  if (!teks) { ke ? mkdirSync(ke, { recursive: true }) : ke = mkdtempSync(join(tmpdir(), 'smarts-layar-')); awalNomor = Math.max(0, ...readdirSync(ke).map((f) => parseInt(f, 10) || 0)); }
  for (const bahasa of pilihan.bahasa) for (const tema of pilihan.tema) for (const lebar of pilihan.lebar) {
    const ctx = await browser.newContext({ viewport: { width: +lebar, height: +lebar < 768 ? 740 : 768 }, colorScheme: tema === 'gelap' ? 'dark' : 'light', locale: 'id-ID', timezoneId: 'Asia/Jakarta', serviceWorkers: 'block' });
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(15000);
    pg.on('pageerror', (e) => { gagal = true; console.log(`GALAT JavaScript: ${e.message}`); });
    await masuk(pg);
    if (isiData) await pg.evaluate(async () => { for (const [i, s] of (await import('/js/fitur-contoh.js')).dataContoh().sounding.entries()) await window.__app.db.put('sounding', { ...s, id: `contoh-${i}` }); });
    if (bahasa !== 'id') await pg.evaluate((b) => import('/js/bahasa.js').then((m) => m.setBahasa(b)), bahasa); // tersimpan, jadi tetap berlaku setelah dimuat ulang
    for (const [menu, ...langkah] of layar) {
      await pg.goto('about:blank'); // bukan muat ulang, supaya letak gulir sebelumnya tidak dipulihkan browser
      await pg.goto(DASAR);
      await pg.locator('#btnSimpan').waitFor();
      const nama = [menu, ...langkah, lebar, tema, bahasa].join(' · ');
      try {
        if (menu === 'setuju') await pg.evaluate(() => { localStorage.setItem('setujuAkun', JSON.stringify({ uid: '', v: '2026-01-01', t: 1 })); return window.__app.lanjutApp(); });
        else if (menu === 'kode') await pg.evaluate(async () => (await import('/js/fitur-kunci.js')).renderKodeAwal(() => {}, 'kapal melati jendela sungai kurcaci rembulan pelatih kebaya'));
        else if (menu === 'kunci') await pg.evaluate(async () => { (await import('/js/sync.js')).ingatSandi('x'); (await import('/js/fitur-kunci.js')).renderKunci('terkunci', () => {}); });
        else if (menu === 'kuncilama') await pg.evaluate(async () => (await import('/js/fitur-kunci.js')).formKunciLama({ potret: true }));
        else if (menu === 'petugas' || menu === 'lengkapi') await pg.evaluate((baru) => { const { S, renderOnboarding } = window.__app; S.identitas = null; S.akun = { ...S.akun, email: 'andi@contoh.id' }; if (baru) S.pegawai = []; return renderOnboarding(); }, menu === 'petugas');
        else if (menu === 'reset') await pg.evaluate(async () => (await import('/js/fitur-akun.js')).formResetPassword('andi@contoh.id'));
        else if (menu === 'coba') await pg.evaluate(async () => { window.__app.S.bisaCoba = true; await (await import('/js/fitur-coba.js')).mulaiCoba(); localStorage.removeItem('modeCoba'); }); // tandanya dilepas supaya isian contoh untuk layar berikutnya tidak dibuang
        else await pg.evaluate(([m, awal]) => { window.__app.S.bisaCoba = awal; return (awal ? window.__app.renderLogin(m) : window.__app.go(m)); }, [menu, AWAL.includes(menu)]);
        await pg.waitForTimeout(900);
        for (const l of langkah) { const [, kolom, nilai] = /^(.+?):=(.*)$/s.exec(l) || []; await (kolom ? ketik(pg, kolom.trim(), nilai.trim()) : ketuk(pg, l)); }
      } catch (e) { gagal = true; console.log(`✗ ${nama}: ${e.message.split('\n')[0]}`); }
      if (teks) {
        const isi = await pg.evaluate(() => ([...document.querySelectorAll('#sheet-root .sheet-backdrop:not(.tertutup)')].at(-1) || document.querySelector('main')).innerText);
        console.log(`== ${nama}\n${isi.replace(/\s*\n\s*/g, '\n').trim().slice(0, 4000)}`);
      } else {
        const jalur = join(ke, `${String(awalNomor + foto.length + 1).padStart(2, '0')}-${[menu, ...langkah, lebar, tema, bahasa].join('-').replace(/[^\p{L}\p{N}-]+/gu, '_').slice(0, 90)}.png`);
        await pg.screenshot({ path: jalur, fullPage: penuh });
        foto.push({ nama, jalur, lebar: +lebar });
      }
      if (menu === 'coba') { await pg.evaluate(() => document.querySelector('#btnContohSelesai')?.click()); await pg.waitForTimeout(400); } // data contoh tidak terbawa ke layar berikutnya
    }
    await ctx.close();
  }
  if (foto.length === 1) console.log(foto[0].jalur);
  if (foto.length > 1) {
    const pg = await browser.newPage({ viewport: { width: 1500, height: 800 } });
    const gambar = await Promise.all(foto.map(async (f) => `<figure style="width:${Math.min(f.lebar, 720)}px"><figcaption>${f.nama.replace(/[<&]/g, '')}</figcaption><img src="data:image/png;base64,${(await readFile(f.jalur)).toString('base64')}"></figure>`));
    await pg.setContent(`<style>body{margin:0;background:#999;font:13px sans-serif}#g{display:flex;flex-wrap:wrap;gap:10px;padding:10px;width:max-content;max-width:1480px}figure{margin:0}figcaption{background:#222;color:#fff;padding:3px 6px}img{width:100%;display:block}</style><div id="g">${gambar.join('')}</div>`);
    await pg.waitForFunction(() => [...document.images].every((i) => i.complete));
    const jalur = join(ke, 'gabungan.png');
    await pg.locator('#g').screenshot({ path: jalur });
    console.log(`${jalur}\n(${foto.length} layar; gambar satuannya di folder yang sama)`);
  }
} finally {
  await browser.close();
  server.close();
}
process.exitCode = gagal ? 1 : 0;
