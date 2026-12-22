// Mengukur mutu SMARTS untuk panduan di agen/MUTU.md. Hanya melaporkan angka; tidak menggagalkan apa pun.
// Jalankan dari folder repo:  node tests/ukur.mjs            (butuh Google Chrome, sama seperti e2e.mjs)
// Tangkapan layar tiap menu (360 × 740, terang dan gelap):  SIMPAN_LAYAR=folder node tests/ukur.mjs
// Tampilan laptop:  LEBAR=1366 TINGGI=768 node tests/ukur.mjs
import { chromium } from 'playwright-core';
import http from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const PADAT = ['.html', '.js', '.css', '.webmanifest', '.svg']; // dikirim gzip, seperti GitHub Pages
const LAYAR = process.env.SIMPAN_LAYAR;
const LEBAR = +process.env.LEBAR || 360, TINGGI = +process.env.TINGGI || 740;
let muatan = [];
const server = http.createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p.includes('..')) { r.writeHead(400); r.end(); return; }
  try {
    // tanpa login: aplikasi langsung berjalan dan server asli tidak dihubungi
    let b = p === '/js/firebase-config.js' ? Buffer.from('export const FIREBASE_CONFIG = null;') : await readFile(join(AKAR, p));
    const e = extname(p);
    const kepala = { 'content-type': MIME[e] || 'application/octet-stream', 'cache-control': 'no-store' };
    if (PADAT.includes(e)) { b = gzipSync(b); kepala['content-encoding'] = 'gzip'; }
    muatan.push({ p, e, n: b.length });
    r.writeHead(200, kepala); r.end(b);
  } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const DASAR = `http://localhost:${server.address().port}/`;
const kb = (n) => `${Math.round(n / 1024)} KB`;
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });
const konteks = (lain) => browser.newContext({ viewport: { width: LEBAR, height: TINGGI }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', serviceWorkers: 'block', ...lain });

try {
  // 1. Buka pertama kali: CPU 4 kali lebih lambat, jaringan 1,6 Mbps dengan jeda 150 ms; nilai tengah dari 3 kali
  const waktu = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await konteks();
    const pg = await ctx.newPage();
    const cdp = await ctx.newCDPSession(pg);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    muatan = [];
    const t0 = Date.now();
    await pg.goto(DASAR);
    await pg.locator('#btnSetuju').waitFor();
    waktu.push(Date.now() - t0);
    await pg.waitForLoadState('networkidle'); // modul yang dimuat di latar ikut dihitung, supaya angkanya tetap
    await pg.waitForTimeout(3000);
    await ctx.close();
  }
  const js = muatan.filter((m) => m.e === '.js');
  const jumlah = (d) => d.reduce((a, m) => a + m.n, 0);
  console.log('PERFORMA');
  console.log(`  Buka pertama, HP lambat : ${(waktu.sort((a, b) => a - b)[1] / 1000).toFixed(1)} detik`);
  console.log(`  Unduhan sampai tenang   : ${kb(jumlah(muatan))} dalam ${muatan.length} berkas (JS ${kb(jumlah(js))}, CSS ${kb(jumlah(muatan.filter((m) => m.e === '.css')))})`);
  console.log(`  Terbesar                : ${[...muatan].sort((a, b) => b.n - a.n).slice(0, 5).map((m) => `${m.p.split('/').pop()} ${kb(m.n)}`).join(', ')}`);

  // 2. Tiap menu di layar sempit, terang dan gelap
  console.log(`TAMPILAN (${LEBAR} px)`);
  for (const tema of ['light', 'dark']) {
    const ctx = await konteks({ colorScheme: tema });
    const pg = await ctx.newPage();
    const galat = [];
    pg.on('pageerror', (e) => galat.push(e.message));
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
    for (const menu of ['hitung', 'data', 'panduan', 'setelan']) {
      await pg.evaluate((m) => window.__app.go(m), menu);
      await pg.waitForTimeout(900);
      const h = await pg.evaluate(() => {
        const nama = (el) => (el.getAttribute('aria-label') || el.innerText || el.id || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 28);
        const ketuk = [...document.querySelectorAll('main button, main a[href], main select, #tabbar button')].map((el) => [el, el.getBoundingClientRect()]).filter(([el, r]) => r.width && r.height && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
        const kecil = ketuk.filter(([, r]) => r.height < 40 || r.width < 40).map(([el, r]) => `${nama(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
        return { isi: Math.round(document.querySelector('main').getBoundingClientRect().width / innerWidth * 100), tema: document.documentElement.dataset.theme || 'light', lewat: document.documentElement.scrollWidth - innerWidth, ketuk: ketuk.length, kecil };
      });
      console.log(`  ${menu.padEnd(8)} ${h.tema.padEnd(5)}: lebar isi ${h.isi}%; meluber ${Math.max(0, h.lewat)} px; sasaran ketuk < 40 px: ${h.kecil.length} dari ${h.ketuk}${tema === 'light' && h.kecil.length ? ` (${h.kecil.slice(0, 6).join('; ')}${h.kecil.length > 6 ? '; …' : ''})` : ''}`);
      if (LAYAR) await pg.screenshot({ path: `${LAYAR}/${menu}-${tema}.png` });
    }
    if (galat.length) console.log(`  GALAT ${tema}: ${galat.join('; ')}`);
    await ctx.close();
  }

  // 3. Keseragaman gaya: makin sedikit nilai berbeda, makin seragam
  const css = (await Promise.all(['app', 'data', 'panduan', 'lihat'].map((n) => readFile(join(AKAR, `css/${n}.css`), 'utf8')))).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const beda = (re) => new Set([...css.matchAll(re)].map((m) => m[1].toLowerCase())).size;
  console.log('KESERAGAMAN (css, tanpa laptop.css)');
  console.log(`  Ukuran huruf berbeda    : ${beda(/font-size:\s*([^;}]+)/g)}`);
  console.log(`  Sudut membulat berbeda  : ${beda(/border-radius:\s*([^;}]+)/g)}`);
  console.log(`  Warna hex berbeda       : ${beda(/(#[0-9a-f]{3,8})\b(?=[^{}]*[;}])/gi)}`);
} finally {
  await browser.close();
  server.close();
}
