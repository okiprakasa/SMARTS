// Uji masuk akun & sinkronisasi di browser dengan akun palsu di emulator Firebase (Auth + Firestore, aturan asli firestore.rules).
// Server asli tidak pernah dihubungi: semua alamat Google selain berkas SDK diblokir.
// Jalankan dari folder repo: npm --prefix tests run sinkron   (butuh Chrome dan Java 21)
import { chromium } from 'playwright-core';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { FIRESTORE_EMULATOR_HOST: FS, FIREBASE_AUTH_EMULATOR_HOST: AU } = process.env;
if (!FS || !AU) { console.error('Jalankan lewat emulator (npm --prefix tests run sinkron)'); process.exit(1); }
const PROYEK = 'demo-smarts';
const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const ganti = (s, a, b) => { if (!s.includes(a)) throw new Error(`uji perlu disesuaikan, tidak ditemukan: ${a}`); return s.replaceAll(a, b); };
/** Berkas aplikasi apa adanya; hanya alamat servernya yang dialihkan ke emulator. */
const UBAH = {
  '/js/firebase-config.js': () => `export const FIREBASE_CONFIG = { apiKey: 'palsu', authDomain: 'localhost', projectId: '${PROYEK}', appId: '1:1:web:1' };`,
  '/js/sync.js': (s) => ganti(ganti(s, '  fb = { auth, fs, A, F };', `  A.connectAuthEmulator(auth, 'http://${AU}', { disableWarnings: true }); { const [h, p] = '${FS}'.split(':'); F.connectFirestoreEmulator(fs, h, +p); }\n  fb = { auth, fs, A, F };`), 'https://firestore.googleapis.com', `http://${FS}`),
  '/js/alamat.js': (s) => ganti(s, "'okiprakasa.github.io'", "'localhost'"), // App Check aktif, modulnya diganti tiruan di bawah
  '/js/lihat.js': (s) => ganti(s, 'https://firestore.googleapis.com', `http://${FS}`),
  '/index.html': (s) => ganti(s, "connect-src 'self'", `connect-src 'self' http://${FS} http://${AU} https://asia-southeast2-${PROYEK}.cloudfunctions.net`),
  '/lihat.html': (s) => ganti(s, "connect-src 'self'", `connect-src 'self' http://${FS}`),
};
const server = http.createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try {
    if (p.includes('..')) throw new Error('jalur');
    let b = await readFile(join(AKAR, p));
    if (UBAH[p]) b = UBAH[p](b.toString());
    r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b);
  } catch (e) { if (UBAH[p]) console.error(e.message); r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const DASAR = `http://localhost:${server.address().port}`;

const pastikan = (ya, pesan) => { if (!ya) throw new Error(pesan); };
const admin = async (url, opsi = {}) => { const r = await fetch(url, { ...opsi, headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' } }); return r.status === 404 ? {} : r.json(); };
const isiKoleksi = async (jalur) => (await admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/${jalur}`)).documents || [];
const buatAkun = async (email) => (await admin(`http://${AU}/identitytoolkit.googleapis.com/v1/projects/${PROYEK}/accounts`, { method: 'POST', body: JSON.stringify({ email, password: SANDI, emailVerified: true }) })).localId;
const sampai = async (fn, pesan) => { for (let i = 0; i < 60; i++) { if (await fn()) return; await new Promise((r) => setTimeout(r, 250)); } throw new Error(pesan); };
const SANDI = 'Sandi#Uji2026';
const PIN = '482915';

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });
const galat = []; const bocor = [];
async function perangkat() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname) && !u.href.startsWith('https://www.gstatic.com/firebasejs/'), (rt) => { bocor.push(rt.request().url()); return rt.abort(); });
  await ctx.route('**/firebase-app-check.js', (rt) => rt.fulfill({ contentType: 'text/javascript', body: TIRUAN }));
  // hasil uji tidak boleh bergantung pada ada tidaknya sensor sidik jari di komputer
  await ctx.addInitScript(() => { if (window.PublicKeyCredential) PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable = async () => false; });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(15000);
  pg.on('pageerror', (e) => galat.push(e.message));
  return pg;
}
/** Seperti Enforce: server menolak semuanya; tanda App Check di perangkat gagal atau ada sesuai localStorage ujiTanda. */
const aturan = await readFile(join(AKAR, 'firestore.rules'), 'utf8');
const TOLAK = "rules_version = '2';\nservice cloud.firestore { match /databases/{d}/documents { match /{x=**} { allow read, write: if false; } } }";
async function pasangAturan(isi) {
  const r = await fetch(`http://${FS}/emulator/v1/projects/${PROYEK}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: isi }] } }) });
  if (!r.ok) throw new Error('aturan emulator tidak terpasang: ' + await r.text());
}
const TIRUAN = `export class ReCaptchaEnterpriseProvider { async getToken() { return {}; } }
export const initializeAppCheck = () => ({});
export const getToken = async () => { if (localStorage.getItem('ujiTanda') === 'gagal') throw new Error('diblokir'); return { token: 'tanda-uji' }; };`;
const lembar = (pg) => pg.locator('#sheet-root .sheet-backdrop:not(.tertutup)').last();
async function masuk(pg, email, sandi = SANDI) {
  await pg.goto(DASAR + '/');
  await pg.locator('#aEmail').fill(email);
  await pg.locator('#aPw').fill(sandi);
  await pg.locator('#btnAuth').click();
}
async function setujui(pg) { await pg.locator('#btnSetuju').waitFor(); await pg.locator('#cbSetuju').check(); await pg.locator('#btnSetuju').click(); }
let gagal = 0; let n = 0;
async function uji(nama, fn) {
  n++;
  try { await fn(); console.log(`  ✓ ${nama}`); } catch (e) {
    gagal++;
    console.log(`  ✗ ${nama}\n      ${String(e?.message || e).split('\n').slice(0, 6).join('\n      ')}`);
    if (process.env.SIMPAN_LAYAR) for (const p of browser.contexts().flatMap((c) => c.pages())) await p.screenshot({ path: `${process.env.SIMPAN_LAYAR}/sinkron-${n}-${browser.contexts().indexOf(p.context())}.png` }).catch(() => {});
  }
}

const DINAS = 'uji.palsu@kemenkeu.go.id'; const UMUM = 'uji.palsu@example.com';
const [uid] = await Promise.all([buatAkun(DINAS), buatAkun(UMUM)]);
const [a, b, u] = await Promise.all([perangkat(), perangkat(), perangkat()]);
let kode = '';

await uji('password salah ditolak', async () => { await masuk(a, DINAS, 'Salah#12345'); await a.getByText('Email atau password salah').waitFor(); });

await uji('perangkat A: masuk, buat PIN, isi profil', async () => {
  await masuk(a, DINAS);
  await setujui(a);
  await a.locator('#wpBaru').waitFor();
  await sampai(async () => (await isiKoleksi(`users/${uid}/meta`)).some((d) => d.name.endsWith('/persetujuan')), 'persetujuan tidak tercatat di akun');
  await a.locator('#wpBaru').fill(PIN);
  await a.locator('#wpUlang').fill(PIN);
  await a.locator('#wpSimpan').click();
  await a.fill('[name=nama]', 'andi uji palsu');
  await a.fill('[name=nip]', '199001012010011001');
  await a.selectOption('[name=gol]', 'III/c');
  await a.fill('[name=jabatan]', 'Pemeriksa Bea dan Cukai');
  await a.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await lembar(a).locator('.kt-baris').first().click();
  await a.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await lembar(a).locator('[data-ok]').click();
  await a.locator('#f-density').waitFor();
});

await uji('perangkat A: sounding tersimpan sampai ke server', async () => {
  const isian = { 't.0': '12345', 't.1': '12346', 't.2': '12345', 's.0': '50', 's.1': '50', 's.2': '49', suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348', v1: '3595150', v2: '3598084', density: '0,9046' };
  for (const [k, v] of Object.entries(isian)) await a.fill(`[id="f-${k}"]`, v);
  await a.locator('#btnSimpan:not([disabled])').click();
  await lembar(a).locator('[name=noTangki]').fill('R17-A');
  await lembar(a).locator('[name=waktu]').fill('2026-12-20T08:00');
  await lembar(a).locator('#btnTambahPJ').click();
  await lembar(a).locator('[name=nama]').fill('Bagus Suhardja');
  await lembar(a).locator('[name=jabatan]').fill('Kepala Gudang');
  await lembar(a).locator('#btnAddPr').click();
  await lembar(a).locator('[name=nama]').fill('PT Maju Jaya Uji');
  await lembar(a).locator('[name=npwp]').fill('0012345678901000');
  await lembar(a).locator('[name=alamat]').fill('Jl. Pelabuhan No. 1, Dumai');
  await lembar(a).locator('#btnMSave').click();
  await a.locator('#sheet-root [name=npwp]').waitFor({ state: 'detached' });
  await lembar(a).locator('#btnMSave').click();
  await a.locator('#sheet-root #fMaster').waitFor({ state: 'detached' });
  await lembar(a).locator('#btnDoSave').click();
  await a.waitForFunction(() => !document.querySelector('#sheet-root [name=noTangki]'));
  await sampai(async () => (await isiKoleksi(`users/${uid}/sounding`)).length === 1, 'sounding tidak sampai ke server');
  const pin = JSON.stringify((await isiKoleksi(`users/${uid}/meta`)).find((d) => d.name.endsWith('/pin')) || {});
  pastikan(pin.length > 20 && !pin.includes(PIN), 'PIN belum tersimpan sebagai sidik di server');
});

await uji('QR: Laporan Hitung terbit dan Cek Kode tanpa akun menemukannya', async () => {
  if (await lembar(a).count()) await lembar(a).locator('[data-close]').first().click();
  await a.locator('#tabbar button[data-tab=data]').click();
  await a.locator('main [data-a=pdfS]').first().click();
  await sampai(async () => { kode = (await isiKoleksi('verifikasi'))[0]?.name.split('/').pop() || ''; return kode; }, 'catatan verifikasi tidak terbit');
  const nip = await a.evaluate(async () => (await (await import('/js/db.js')).db.all('sounding'))[0].pegawai.nip);
  const terbit = JSON.stringify(await isiKoleksi('verifikasi'));
  pastikan(/^\d{18}$/.test(nip) && !terbit.includes(nip) && terbit.includes('*'.repeat(14) + nip.slice(-4)), 'NIP lengkap tersimpan di data QR');
  const tamu = await perangkat();
  await tamu.goto(`${DASAR}/lihat.html?v=${kode}`);
  await tamu.getByText('Seharusnya isinya seperti di bawah ini').waitFor();
  if (process.env.SIMPAN_LAYAR) await tamu.screenshot({ path: `${process.env.SIMPAN_LAYAR}/cek-cocok.png` });
  await tamu.getByText('Kode terdaftar di SMARTS').waitFor();
  await tamu.getByText('R17-A').first().waitFor();
  await tamu.context().close();
});

await uji('galat: dikirim sekali tanpa isi pesan, dan dicoba lagi bila server gagal', async () => {
  const kiriman = []; let status = 500;
  const cors = { 'access-control-allow-origin': DASAR, 'access-control-allow-headers': '*, authorization, content-type, x-firebase-appcheck' };
  await a.route('**/laporGalat', (rt) => {
    if (rt.request().method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: cors });
    kiriman.push(rt.request().postDataJSON().data);
    return rt.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(status === 200 ? { result: { ok: true } } : { error: { status: 'INTERNAL', message: 'x' } }) });
  });
  const lempar = () => a.evaluate(() => { window.dispatchEvent(new ErrorEvent('error', { error: new TypeError('RAHASIA') })); });
  const tanda = () => a.evaluate(() => JSON.parse(localStorage.getItem('galatTerakhir')).filter((g) => g.j === 'TypeError').map((g) => g.s || 0).join());
  await lempar();
  await sampai(() => kiriman.length === 1, 'galat tidak dikirim');
  await a.waitForTimeout(500);
  pastikan(await tanda() === '0', 'galat yang gagal dikirim dianggap terkirim');
  status = 200;
  await lempar();
  await sampai(async () => await tanda() === '1,1', 'galat tidak dikirim ulang');
  const n = kiriman.length;
  await lempar();
  await a.waitForTimeout(700);
  pastikan(kiriman.length === n, 'galat yang sama dikirim berulang');
  pastikan(!JSON.stringify(kiriman).includes('RAHASIA') && kiriman.every((k) => k.galat.every((g) => Object.keys(g).sort().join() === 'j,l,v')), 'kiriman memuat lebih dari jenis, letak, dan versi');
  await a.unroute('**/laporGalat');
});

await uji('perangkat B: masuk dengan akun yang sama, data langsung ada tanpa mengisi profil lagi', async () => {
  await masuk(b, DINAS);
  await b.locator('#tabbar button[data-tab=data]').click();
  await b.getByText('R17-A').first().waitFor();
  pastikan(await b.locator('main [data-a=pdfS]').count() === 1, 'jumlah sounding di perangkat B tidak sama');
});

await uji('perubahan di perangkat B sampai ke A tanpa memuat ulang', async () => {
  await b.evaluate(async () => {
    const { db } = await import('/js/db.js');
    const [s] = await db.all('sounding');
    await db.put('sounding', { ...s, noTangki: 'R17-B', updatedAt: Date.now() });
  });
  if (await lembar(a).count()) await lembar(a).locator('[data-close]').first().click();
  await a.getByText('R17-B').first().waitFor();
});

await uji('jam perangkat A maju sehari: koreksi dan penghapusan di B tetap sampai ke A', async () => {
  await a.evaluate(async () => {
    const asli = Date.now; const { db } = await import('/js/db.js');
    Date.now = () => asli() + 864e5;
    try {
      const [s] = await db.all('sounding');
      await db.put('sounding', { ...s, noTangki: 'R17-MAJU' });
      await db.put('penggunaJasa', { id: 'uji-jam', nama: 'Uji Jam' });
    } finally { Date.now = asli; }
  });
  const isi = (pg) => pg.evaluate(async () => { const { db } = await import('/js/db.js'); return [(await db.all('sounding'))[0].noTangki, !!await db.get('penggunaJasa', 'uji-jam')].join(); });
  await sampai(async () => await isi(b) === 'R17-MAJU,true', 'perubahan A tidak sampai ke B');
  await b.evaluate(async () => {
    const { db } = await import('/js/db.js');
    const [s] = await db.all('sounding');
    await db.put('sounding', { ...s, noTangki: 'R17-B' });
    await db.del('penggunaJasa', 'uji-jam');
  });
  await sampai(async () => await isi(a) === 'R17-B,false', 'koreksi atau penghapusan di B diabaikan A');
});

await uji('Kunci otomatis: PIN dibatalkan = pilihan tidak bergeser, PIN benar = berubah', async () => {
  await a.locator('#tabbar button[data-tab=setelan]').click();
  const aktif = () => a.locator('#segKunci .active').getAttribute('data-v');
  const semula = await aktif();
  const baru = semula === '5' ? '15' : '5';
  await a.locator(`#segKunci [data-v="${baru}"]`).click();
  await lembar(a).locator('#pnCek').waitFor();
  pastikan(await aktif() === semula, 'pilihan bergeser sebelum PIN diisi');
  await lembar(a).locator('[data-close]').first().click();
  await a.locator('#pnCek').waitFor({ state: 'detached' });
  pastikan(await aktif() === semula, 'pilihan bergeser padahal PIN dibatalkan');
  await a.locator(`#segKunci [data-v="${baru}"]`).click();
  await lembar(a).locator('#pnCek').fill(PIN);
  await a.locator(`#segKunci .active[data-v="${baru}"]`).waitFor();
  await a.locator('#pnCek').waitFor({ state: 'detached' });
  if (process.env.SIMPAN_LAYAR) await a.screenshot({ path: `${process.env.SIMPAN_LAYAR}/setelan-akun.png`, fullPage: true });
  await a.locator('#btnEditProfil').click();
  await lembar(a).locator('.nilai-tetap').first().waitFor();
  pastikan(!(await lembar(a).locator('input[name=nama], input[name=nip]').evaluateAll((x) => x.some((i) => i.type !== 'hidden'))), 'nama/NIP terkunci masih berupa kolom isian');
  if (process.env.SIMPAN_LAYAR) { await a.waitForTimeout(500); await a.screenshot({ path: `${process.env.SIMPAN_LAYAR}/profil-terkunci.png` }); }
  await lembar(a).locator('[data-close]').first().click();
});

await uji('akun Umum: bisa menghitung, tidak punya menu Data', async () => {
  await masuk(u, UMUM);
  await setujui(u);
  await u.locator('#f-density').waitFor();
  pastikan(!(await u.locator('#tabbar button[data-tab=data]').isVisible().catch(() => false)), 'menu Data tampil di akun Umum');
});

await uji('server menolak & reCAPTCHA diblokir: data di perangkat tetap bisa dibuka dan diubah', async () => {
  await a.evaluate(() => localStorage.setItem('ujiTanda', 'gagal'));
  await pasangAturan(TOLAK);
  await a.reload();
  await a.locator('#tabbar button[data-tab=data]').click();
  await a.getByText('R17-B').first().waitFor();
  await a.locator('#netStatus.busy').waitFor();
  await a.evaluate(async () => {
    const { db } = await import('/js/db.js');
    const [s] = await db.all('sounding');
    await db.put('sounding', { ...s, noTangki: 'R17-C' });
    await db.put('perusahaan', { id: 'uji-hapus', nama: 'PT Sementara' });
    const [pj] = await db.all('penggunaJasa');
    await db.del('penggunaJasa', pj.id);
  });
  pastikan(!(await a.getByText('Akses ditolak server').count()), 'layar Akses ditolak masih muncul');
});

await uji('login pertama di perangkat tanpa data: penyebab reCAPTCHA dijelaskan', async () => {
  const baru = await perangkat();
  await baru.goto(DASAR + '/');
  await baru.evaluate(() => localStorage.setItem('ujiTanda', 'gagal'));
  await masuk(baru, DINAS);
  await baru.getByText('Pemeriksaan reCAPTCHA Gagal').waitFor();
  await baru.context().close();
});

await uji('lupa password ditolak App Check: sebab reCAPTCHA dijelaskan', async () => {
  const baru = await perangkat();
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  await baru.context().route('**/kirimKodeReset', (rt) => (rt.request().method() === 'OPTIONS' ? rt.fulfill({ status: 204, headers: cors })
    : rt.fulfill({ status: 401, headers: cors, contentType: 'application/json', body: '{"error":{"message":"Unauthenticated","status":"UNAUTHENTICATED"}}' })));
  await baru.goto(DASAR + '/');
  await baru.evaluate(() => localStorage.setItem('ujiTanda', 'gagal'));
  const pesan = await baru.evaluate(async () => { const m = await import('/js/sync.js'); await m.muat(); return m.lupaPassword('a@b.co').then(() => 'diterima', (e) => m.pesanGalat(e)); });
  pastikan(/reCAPTCHA gagal/.test(pesan), pesan);
  await baru.context().close();
});

await uji('tersambung lagi: perubahan dan penghapusan terkirim tanpa memuat ulang', async () => {
  await pasangAturan(aturan);
  await a.evaluate(() => localStorage.removeItem('ujiTanda'));
  await a.locator('#netStatus').click();
  await a.locator('#netStatus.ok').waitFor();
  await sampai(async () => JSON.stringify(await isiKoleksi(`users/${uid}/sounding`)).includes('R17-C'), 'perubahan sounding tidak terkirim');
  await sampai(async () => JSON.stringify(await isiKoleksi(`users/${uid}/perusahaan`)).includes('PT Sementara'), 'data baru tidak terkirim');
  await sampai(async () => (await isiKoleksi(`users/${uid}/penggunaJasa`)).every((d) => d.fields.h.booleanValue), 'penghapusan tidak terkirim');
  pastikan(await a.evaluate(async () => (await (await import('/js/db.js')).db.all('penggunaJasa')).length) === 0, 'data yang dihapus muncul lagi');
});

await uji('ditolak bukan karena App Check: layar Akses ditolak tetap tampil', async () => {
  await pasangAturan(TOLAK);
  await a.reload();
  await a.getByText('Aturan Database Belum Sesuai').waitFor();
  await pasangAturan(aturan);
  await b.reload(); // sambungan B ikut terputus selama aturan ditolak
  await b.locator('#f-density').waitFor(); // aplikasi benar-benar sudah terbuka
});

const ATURAN_LAMA = aturan.replace("'draft', ", '');
await uji('aturan server lama: draft survey tetap di perangkat, sounding tetap tersinkron, lalu terkirim setelah aturan dipasang', async () => {
  pastikan(ATURAN_LAMA !== aturan, 'uji perlu disesuaikan: koleksi draft tidak ditemukan di aturan');
  await pasangAturan(ATURAN_LAMA);
  await a.evaluate(async () => { // bentuk penyimpanan sebelum v3.27.0
    const { db } = await import('/js/db.js');
    const k = { waktu: '2026-12-20T08:00' };
    await db.kvSet('draftSurvey', [{ id: 'ds1', namaKapal: 'MV Uji Sinkron', barang: 'Bungkil', arah: 'muat', kapal: { lbp: '100' }, awal: k, akhir: k, dibuat: 1 }]);
  });
  await a.reload();
  await a.locator('#tabbar button[data-tab=data]').click();
  await a.locator('main [data-g=draft]').first().click();
  await a.getByText('MV Uji Sinkron').first().waitFor();
  await a.getByText('Draft survey tersimpan di perangkat ini saja').first().waitFor();
  pastikan(!(await a.getByText('Akses ditolak').count()) && !(await a.getByText('Aturan Database Belum Sesuai').count()), 'aplikasi terkunci karena koleksi draft ditolak');
  await a.evaluate(async () => { const { db } = await import('/js/db.js'); const [s] = await db.all('sounding'); await db.put('sounding', { ...s, noTangki: 'R17-D' }); });
  await sampai(async () => JSON.stringify(await isiKoleksi(`users/${uid}/sounding`)).includes('R17-D'), 'sounding ikut tertahan');
  pastikan(!(await isiKoleksi(`users/${uid}/draft`)).length, 'draft terkirim padahal ditolak');
  await a.evaluate(() => { import('/js/app.js').then((m) => m.keluarAkun({ tanpaTanya: true })); });
  await lembar(a).getByText('draft survey hanya tersimpan di perangkat ini').waitFor();
  await pasangAturan(aturan); // sebelum pop-up ditutup: waktu memasangnya (sekitar 60 ms) membuat jeda di bawah ini lewat 120 ms
  await lembar(a).locator('[data-close], [data-batal]').first().click();
  await a.waitForTimeout(60); // muat ulang sebelum riwayat sempat disamakan (120 ms, gerak.js): dulu muat ulangnya batal
  await a.reload();
  await sampai(async () => JSON.stringify(await isiKoleksi(`users/${uid}/draft`)).includes('MV Uji Sinkron'), 'draft tidak terkirim setelah aturan dipasang');
});

await uji('draft survey: sampai ke perangkat B, tanpa catatan perangkat ini saja, penghapusan ikut', async () => {
  await b.reload();
  await b.locator('#tabbar button[data-tab=data]').click();
  await b.locator('main [data-g=draft]').first().click();
  await b.getByText('MV Uji Sinkron').first().waitFor();
  pastikan(!(await b.getByText('Draft survey tersimpan di perangkat ini saja').count()), 'catatan lama masih tampil');
  if (process.env.SIMPAN_LAYAR) await b.screenshot({ path: `${process.env.SIMPAN_LAYAR}/draft-sinkron.png` });
  await a.locator('#f-density').waitFor();
  await a.evaluate(async () => { const { db } = await import('/js/db.js'); await db.del('draft', 'ds1'); });
  await b.getByText('MV Uji Sinkron').first().waitFor({ state: 'detached' });
});

await uji('keluar: data hilang dari perangkat, tetap ada di server', async () => {
  await b.evaluate(async () => {
    const [m, { db }] = await Promise.all([import('/js/app.js'), import('/js/db.js')]);
    await db.kvSet('biometrik', { id: 'uji', alg: -7, kunci: null, dibuat: 1 });
    await m.saveSettings({ kunciApp: 15 });
    m.keluarAkun({ tanpaTanya: true });
  }).catch(() => {});
  await b.locator('#aEmail').waitFor();
  pastikan(await b.evaluate(async () => (await (await import('/js/db.js')).db.all('sounding')).length) === 0, 'sounding masih tersisa di perangkat');
  pastikan((await isiKoleksi(`users/${uid}/sounding`)).length === 1, 'sounding di server ikut hilang');
});

await uji('keluar lalu masuk lagi: sidik jari dan Kunci otomatis kembali untuk akun yang sama, tidak untuk akun lain', async () => {
  const kunci = () => b.evaluate(async () => { const { db } = await import('/js/db.js'); return { bio: (await db.kvGet('biometrik'))?.id || '', menit: (await db.kvGet('settings')).kunciApp || 0 }; });
  const sama = (x, bio, menit, kapan) => pastikan(x.bio === bio && x.menit === menit, `${kapan}: ${JSON.stringify(x)}`);
  sama(await kunci(), '', 0, 'setelah keluar');
  await buatAkun('uji.lain@kemenkeu.go.id');
  await masuk(b, 'uji.lain@kemenkeu.go.id');
  await b.getByText('Cukup sekali untuk setiap akun').waitFor(); // persetujuan akun sebelumnya di perangkat ini tidak berlaku untuk akun lain
  await setujui(b);
  await b.locator('#wpBaru').waitFor();
  sama(await kunci(), '', 0, 'akun lain');
  await b.evaluate(async () => { const m = await import('/js/app.js'); m.keluarAkun({ tanpaTanya: true }); }).catch(() => {});
  await b.locator('#aEmail').waitFor();
  await masuk(b, DINAS);
  await b.locator('#f-density').waitFor();
  sama(await kunci(), 'uji', 15, 'akun yang sama');
  pastikan(await b.locator('#kunci').count() === 0, 'langsung terkunci padahal baru memasukkan password');
});

await uji('persetujuan: perubahan kecil cukup diberitahukan sekali, perubahan berarti diminta lagi, centang saat daftar tidak ditanyakan ulang', async () => {
  const jalur = `http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${uid}/meta/persetujuan`;
  const versi = async () => JSON.parse((await admin(jalur)).fields.j.stringValue).v;
  const { VERSI_KEBIJAKAN, VERSI_WAJIB } = await b.evaluate(async () => { const m = await import('/js/kebijakan.js'); return { VERSI_KEBIJAKAN: m.VERSI_KEBIJAKAN, VERSI_WAJIB: m.VERSI_WAJIB }; });
  /** Muat ulang B dengan persetujuan versi v di akun, dan isi penyimpanan perangkat sesuai lokal. */
  const buka = async (v, lokal = {}) => {
    await admin(jalur, { method: 'PATCH', body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify({ v, t: 1 }) }, u: { integerValue: '1' } } }) });
    await b.evaluate((x) => { ['setujuAkun', 'setujuDaftar', 'setujuKebijakanTercatat'].forEach((k) => localStorage.removeItem(k)); Object.entries(x).forEach(([k, i]) => localStorage.setItem(k, i)); }, lokal);
    await b.reload();
  };
  const kabar = b.getByText('persetujuan cukup sekali per akun');
  pastikan(VERSI_WAJIB < VERSI_KEBIJAKAN, 'uji perlu disesuaikan: tidak ada perubahan kecil');
  await buka(VERSI_WAJIB);
  await b.locator('#f-density').waitFor();
  await kabar.waitFor();
  await buka(VERSI_WAJIB);
  await b.locator('#f-density').waitFor();
  await b.waitForTimeout(500);
  pastikan(!(await kabar.count()), 'pemberitahuan muncul lagi');
  await buka('2026-01-01', { setujuKebijakanTercatat: `${uid}:${VERSI_WAJIB}` }); // pengguna v4.11.0 yang masih masuk
  await b.locator('#f-density').waitFor();
  await buka('2026-01-01', { setujuDaftar: JSON.stringify({ email: DINAS, v: VERSI_KEBIJAKAN, t: 2 }) });
  await b.locator('#f-density').waitFor();
  await sampai(async () => await versi() === VERSI_KEBIJAKAN, 'centang saat daftar tidak tercatat di akun');
  await buka('2026-01-01', { setujuDaftar: JSON.stringify({ email: 'orang.lain@kemenkeu.go.id', v: VERSI_KEBIJAKAN, t: 2 }) });
  await b.getByText('Yang berubah').waitFor();
  await setujui(b);
  await b.locator('#f-density').waitFor();
  await sampai(async () => await versi() === VERSI_KEBIJAKAN, 'persetujuan ulang tidak tercatat di akun');
});

await uji('tidak ada galat JavaScript dan server asli tidak dihubungi', async () => {
  pastikan(!galat.length, galat.join('; '));
  pastikan(!bocor.length, 'mencoba menghubungi: ' + bocor.join(', ')); // sudah diblokir, tetapi tidak boleh dicoba
});

await browser.close();
server.close();
console.log(gagal ? `${gagal} uji masuk & sinkronisasi GAGAL` : `Semua ${n} uji masuk & sinkronisasi lulus`);
process.exit(gagal ? 1 : 0);
