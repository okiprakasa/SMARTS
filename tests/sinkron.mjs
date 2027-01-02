// Uji masuk akun & sinkronisasi di browser dengan akun palsu di emulator Firebase (Auth + Firestore, aturan asli firestore.rules).
// Server asli tidak pernah dihubungi: semua alamat Google selain berkas SDK diblokir.
// Jalankan dari folder repo: npm --prefix tests run sinkron   (butuh Chrome dan Java 21)
import { chromium } from 'playwright-core';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as K from '../js/kunci.js';

const { FIRESTORE_EMULATOR_HOST: FS, FIREBASE_AUTH_EMULATOR_HOST: AU } = process.env;
if (!FS || !AU) { console.error('Jalankan lewat emulator (npm --prefix tests run sinkron)'); process.exit(1); }
const PROYEK = 'demo-smarts';
const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const ganti = (s, a, b) => { if (!s.includes(a)) throw new Error(`uji perlu disesuaikan, tidak ditemukan: ${a}`); return s.replaceAll(a, b); };
/** Pembaca draft DraftVision tidak ada di repo; di sini tiruannya, atau yang asli lewat PEMBACA_UJI. */
const KODE_UJI = await readFile(process.env.PEMBACA_UJI || join(AKAR, 'tests/pembaca-tiruan.js'), 'utf8');
const SIDIK_UJI = createHash('sha256').update(KODE_UJI).digest('hex');
/** Berkas aplikasi apa adanya; hanya alamat servernya yang dialihkan ke emulator. */
const UBAH = {
  '/js/firebase-config.js': () => `export const FIREBASE_CONFIG = { apiKey: 'palsu', authDomain: 'localhost', projectId: '${PROYEK}', appId: '1:1:web:1' };`,
  '/js/sync.js': (s) => ganti(ganti(s, '  fb = { auth, fs, A, F };', `  A.connectAuthEmulator(auth, 'http://${AU}', { disableWarnings: true }); { const [h, p] = '${FS}'.split(':'); F.connectFirestoreEmulator(fs, h, +p); }\n  // jendela Google diganti kredensial tiruan emulator: { sub, email, email_verified } dari localStorage ujiGoogle\n  fb = { auth, fs, F, A: { ...A, signInWithPopup: (x) => A.signInWithCredential(x, A.GoogleAuthProvider.credential(localStorage.getItem('ujiGoogle'))) } };`), 'https://firestore.googleapis.com', `http://${FS}`),
  '/js/alamat.js': (s) => ganti(s, "'okiprakasa.github.io'", "'localhost'"), // App Check aktif, modulnya diganti tiruan di bawah
  '/js/lihat.js': (s) => ganti(s, 'https://firestore.googleapis.com', `http://${FS}`),
  '/index.html': (s) => ganti(s, "connect-src 'self'", `connect-src 'self' http://${FS} http://${AU} https://asia-southeast2-${PROYEK}.cloudfunctions.net`),
  '/draftvision.html': (s) => ganti(s, "connect-src 'self'", `connect-src 'self' http://${FS} http://${AU}`),
  '/js/beta.js': (s) => (SIDIK_UJI === /SIDIK_BACA = '([0-9a-f]{64})'/.exec(s)[1] ? s : s.replace(/(SIDIK_BACA = ')[0-9a-f]{64}/, `$1${SIDIK_UJI}`)),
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
/** Isi koleksi di server setelah dibuka dengan kunci dari perangkat `pg`. */
async function isiTerbuka(jalur, pg) {
  const simpanan = await pg.evaluate(async () => (await import('/js/db.js')).db.kvGet('kunciData'));
  const k = await K.siapkan(simpanan);
  return Promise.all((await isiKoleksi(jalur)).map(async (d) => {
    const { j, u: t } = d.fields;
    const letak = d.name.split('/').slice(-2).join('/');
    return j.stringValue ? K.bukaTeks(k, j.stringValue, K.aadRekaman(simpanan.uid, letak, Number(t.integerValue ?? t.doubleValue))) : '';
  }));
}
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
const setujuiBilaDiminta = async (pg) => { await pg.locator('#btnSetuju, .kode-pulih').first().waitFor(); if (await pg.locator('#btnSetuju').count()) await setujui(pg); };
let gagal = 0; let n = 0;
/** BAGIAN=utama, kunci, lama, atau beta menjalankan sebagian saja; masing-masing memakai akun sendiri sehingga bisa berjalan bersamaan di emulator berbeda. */
const { BAGIAN, HANYA } = process.env; // HANYA: satu uji yang berdiri sendiri, dipilih dengan potongan namanya
async function uji(nama, fn) {
  if (HANYA && !nama.includes(HANYA)) return;
  if (BAGIAN && !nama.startsWith('tidak ada galat') && BAGIAN !== (/^kunci data/.test(nama) ? 'kunci' : /^akun lama/.test(nama) ? 'lama' : /^beta tester/.test(nama) ? 'beta' : 'utama')) return;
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

/** Layar kode pemulihan akun baru: simpan sebagai file, resolve kodenya. */
async function simpanKode(pg) {
  await pg.locator('.kode-pulih').waitFor();
  pastikan(await pg.locator('#kpLanjut').isDisabled(), 'bisa lanjut sebelum kode disimpan');
  const [unduh] = await Promise.all([pg.waitForEvent('download'), pg.locator('[data-kode=file]').click()]);
  const kodeFile = (await readFile(await unduh.path(), 'utf8')).match(/Kode : (.+)/)[1];
  pastikan(kodeFile === await pg.locator('.kode-pulih').getAttribute('aria-label'), 'kode di file berbeda dengan di layar');
  await pg.locator('#kpLanjut').click();
  return kodeFile;
}
async function isiAwal(pg, nama, nip) {
  await pg.locator('#wpBaru').fill(PIN);
  await pg.locator('#wpUlang').fill(PIN);
  await pg.locator('#wpSimpan').click();
  await pg.fill('[name=nama]', nama);
  await pg.fill('[name=nip]', nip);
  await pg.selectOption('[name=gol]', 'III/c');
  await pg.fill('[name=jabatan]', 'Pemeriksa Bea dan Cukai');
  await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await lembar(pg).locator('.kt-baris').first().click();
  await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
  await lembar(pg).locator('[data-ok]').click();
  await pg.locator('#f-density').waitFor();
}

await uji('perangkat A: masuk, simpan kode pemulihan, buat PIN, isi profil', async () => {
  await masuk(a, DINAS);
  await setujui(a);
  await simpanKode(a);
  await a.locator('#wpBaru').waitFor();
  await sampai(async () => (await isiKoleksi(`users/${uid}/meta`)).some((d) => d.name.endsWith('/persetujuan')), 'persetujuan tidak tercatat di akun');
  await isiAwal(a, 'andi uji palsu', '199001012010011001');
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
  await a.locator('main [data-a=pdfS]').first().evaluate((b) => { b.click(); b.click(); }); // ketuk ganda: tetap satu kode dan satu lembar PDF
  await sampai(async () => { kode = (await isiKoleksi('verifikasi'))[0]?.name.split('/').pop() || ''; return kode; }, 'catatan verifikasi tidak terbit');
  await lembar(a).getByText('PDF siap').waitFor();
  await a.waitForTimeout(1500);
  const jumlah = [(await isiKoleksi('verifikasi')).length, await a.locator('#sheet-root .sheet-backdrop:not(.tertutup)').count()].join();
  pastikan(jumlah === '1,1', `ketuk ganda menerbitkan kode,lembar = ${jumlah}`);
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

await uji('berbagi: sounding sampai ke akun lain lewat kode, satu salinan terkunci di server, tidak ganda, dan bisa dihentikan', async () => {
  const LAIN = 'rekan.palsu@kemenkeu.go.id'; await buatAkun(LAIN);
  const tutup = async (pg) => { while (await lembar(pg).count()) { await lembar(pg).locator('[data-close]').last().click(); await pg.waitForTimeout(400); } };
  const buatKode = async (untuk = '') => {
    await tutup(a);
    await a.locator('main [data-a=pdfS]').first().click();
    await lembar(a).locator('#btnShare').click(); // Chrome uji bisa punya lembar bagikan bawaan atau tidak
    await lembar(a).locator('#bdKode, #bsData').first().waitFor();
    if (await lembar(a).locator('#bsData').count()) await lembar(a).locator('#bsData').click();
    if (untuk) { await lembar(a).getByText('Hanya email tertentu').click(); await lembar(a).locator('#bdUntuk').fill(untuk); }
    await lembar(a).locator('#bdKode').click();
    await a.locator('.bd-kode').waitFor();
    return a.locator('.bd-kode').textContent();
  };
  const k1 = await buatKode();
  pastikan(await buatKode() === k1, 'data yang sama mendapat kode baru');
  const isi = await isiKoleksi('kiriman');
  pastikan(isi.length === 1 && !/Bagus|Maju Jaya|199001012010011001/.test(JSON.stringify(isi)) && !JSON.stringify(isi).includes(k1.replace(/-/g, '')), 'isi atau kode terbaca di server, atau tersimpan dua kali');
  const c = await perangkat();
  await c.goto(`${DASAR}/#terima=${k1.replace(/-/g, '')}`);
  await c.locator('#aEmail').fill(LAIN); await c.locator('#aPw').fill(SANDI); await c.locator('#btnAuth').click();
  await setujui(c); await simpanKode(c); await isiAwal(c, 'rekan uji palsu', '199102022011012002');
  await lembar(c).locator('#tdSimpan').waitFor();
  if (process.env.SIMPAN_LAYAR) { await a.waitForTimeout(500); await a.screenshot({ path: `${process.env.SIMPAN_LAYAR}/bagi-kode.png` }); await c.screenshot({ path: `${process.env.SIMPAN_LAYAR}/bagi-terima.png` }); }
  await lembar(c).locator('#tdSimpan').click(); // tautan yang dibuka sebelum masuk tetap diingat
  const punya = () => c.evaluate(async () => { const { db } = await import('/js/db.js'); const o = {}; for (const s of ['sounding', 'tangki', 'perusahaan', 'penggunaJasa', 'pegawai']) o[s] = await db.all(s); return o; });
  await sampai(async () => (await punya()).sounding.length === 1, 'sounding tidak tersimpan');
  const ringkas = (o) => Object.values(o).map((x) => x.length).join();
  const p1 = await punya();
  pastikan(ringkas(p1) === '1,1,1,1,2' || ringkas(p1) === '1,0,1,1,2', `jumlah data: ${ringkas(p1)}`);
  pastikan(p1.sounding[0].diterima.dari && p1.sounding[0].verifikasi.lain, 'asal data tidak dicatat');
  await c.locator('#tabbar button[data-tab=data]').click();
  await c.getByText('Kiriman dari').waitFor();
  const buka = async (k) => { await tutup(c); await c.evaluate(async () => (await import('/js/muat.js')).bukaTerima()); await lembar(c).locator('#tdKode').fill(k); await lembar(c).locator('#tdBuka').click(); };
  await buka(k1); await c.getByText('Semua data ini sudah Anda punya.').waitFor();
  pastikan(ringkas(await punya()) === ringkas(p1), 'data menjadi ganda');
  await tutup(c);
  await c.locator('main [data-a=pdfS]').click(); await lembar(c).getByText('PDF siap').waitFor();
  pastikan((await isiKoleksi('verifikasi')).length === 1, 'cetakan penerima menerbitkan kode cek kedua');
  await buka(await buatKode('orang.lain@kemenkeu.go.id')); await c.getByText('tidak ditujukan untuk akun Anda').waitFor();
  await buatKode(); await lembar(a).locator('#bkHenti').click(); await lembar(a).locator('[data-ok]').click(); await a.getByText('Kode dihentikan').waitFor();
  await buka(k1); await c.getByText('Kode tidak ditemukan').waitFor();
  await tutup(a); await c.context().close();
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

/** Potret keterangan jaringan di beberapa lebar, tema, dan bahasa, hanya bila diminta lewat SIMPAN_LAYAR. */
async function simpanJaringan(pg) {
  if (!process.env.SIMPAN_LAYAR) return;
  await pg.waitForTimeout(1500); // layar pembuka selesai memudar
  for (const [lebar, tema, bhs] of [[360, 'light', 'id'], [360, 'dark', 'en'], [360, 'light', 'zh'], [1366, 'dark', 'id']]) {
    await pg.setViewportSize({ width: lebar, height: 800 });
    await pg.emulateMedia({ colorScheme: tema });
    await pg.locator('#pilihBahasa').selectOption(bhs);
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: `${process.env.SIMPAN_LAYAR}/jaringan-${lebar}-${tema}-${bhs}.png` });
  }
}
await uji('halaman masuk: jaringan yang memblokir Google dijelaskan sebelum mencoba, dan tidak muncul di jaringan biasa', async () => {
  const baru = await perangkat();
  const info = baru.getByText('Jaringan ini mungkin memblokir proses masuk');
  await baru.goto(DASAR + '/');
  await baru.evaluate(async () => { const m = await import('/js/sync.js'); await m.muat(); await m.tandaAppCheck(); });
  await baru.waitForTimeout(800);
  pastikan(!(await info.count()), 'muncul padahal reCAPTCHA berhasil');
  await baru.evaluate(() => localStorage.setItem('ujiTanda', 'gagal'));
  await baru.reload();
  await info.waitFor(); // reCAPTCHA diblokir
  await simpanJaringan(baru);
  await baru.evaluate(() => localStorage.removeItem('ujiTanda'));
  await baru.locator('#muatUlang').click();
  await baru.waitForFunction(() => !document.querySelector('#muatUlang') && document.querySelector('#btnAuth'));
  await baru.context().route('https://www.gstatic.com/**', (rt) => rt.abort()); // SDK-nya sendiri diblokir
  await baru.reload();
  await baru.waitForTimeout(1000); // formulir digambar ulang sekali setelah SDK gagal dimuat
  await info.waitFor();
  await baru.locator('#aEmail').fill(DINAS); await baru.locator('#aPw').fill(SANDI); await baru.locator('#btnAuth').click();
  await baru.getByText('Belum berhasil dari jaringan ini.').waitFor();
  pastikan(!(await baru.getByText(/Tidak ada koneksi internet|Butuh koneksi internet/).count()), 'pesan internet mati masih tampil');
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

await uji('masuk ditolak App Check: sebab reCAPTCHA dijelaskan di formulir', async () => {
  const baru = await perangkat();
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  await baru.context().route('**/accounts:signInWithPassword**', (rt) => (rt.request().method() === 'OPTIONS' ? rt.fulfill({ status: 204, headers: cors })
    : rt.fulfill({ status: 401, headers: cors, contentType: 'application/json', body: '{"error":{"code":401,"message":"Firebase App Check token is invalid."}}' })));
  await baru.goto(DASAR + '/');
  await masuk(baru, DINAS);
  await baru.getByText('Pemeriksaan reCAPTCHA gagal.').waitFor();
  await baru.context().close();
});

await uji('tersambung lagi: perubahan dan penghapusan terkirim tanpa memuat ulang', async () => {
  await pasangAturan(aturan);
  await a.evaluate(() => localStorage.removeItem('ujiTanda'));
  await a.locator('#netStatus').click();
  await a.locator('#netStatus.ok').waitFor();
  await sampai(async () => String(await isiTerbuka(`users/${uid}/sounding`, a)).includes('R17-C'), 'perubahan sounding tidak terkirim');
  await sampai(async () => String(await isiTerbuka(`users/${uid}/perusahaan`, a)).includes('PT Sementara'), 'data baru tidak terkirim');
  await sampai(async () => (await isiKoleksi(`users/${uid}/penggunaJasa`)).every((d) => d.fields.h.booleanValue), 'penghapusan tidak terkirim');
  pastikan(await a.evaluate(async () => (await (await import('/js/db.js')).db.all('penggunaJasa')).length) === 0, 'data yang dihapus muncul lagi');
});

await uji('lupa password: kode salah berhenti di langkah 1, kode benar baru membuka isian password, kode kedaluwarsa kembali ke langkah 1', async () => {
  const LUPA = 'lupa.palsu@example.com'; const BARU = 'Gudang#Baru77';
  const localId = await buatAkun(LUPA);
  const baru = await perangkat();
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  const terkirim = []; let habis = true;
  await baru.context().route(/\/(kirim|cek)KodeReset$/, async (rt) => { // meniru functions/index.js; aslinya diuji di functions/uji-reset.js
    if (rt.request().method() === 'OPTIONS') return rt.fulfill({ status: 204, headers: cors });
    const balas = (status, isi) => rt.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(isi) });
    if (rt.request().url().endsWith('kirimKodeReset')) return balas(200, { result: { berlakuMenit: 15 } });
    const d = rt.request().postDataJSON().data; terkirim.push(d);
    if (d.kode !== '082046') return balas(200, { result: { ok: false, sisa: 4 } });
    if (d.hanyaCek) return balas(200, { result: { ok: true } });
    if (habis) { habis = false; return balas(504, { error: { status: 'DEADLINE_EXCEEDED', message: 'Kode sudah kedaluwarsa. Minta kode baru.' } }); }
    await admin(`http://${AU}/identitytoolkit.googleapis.com/v1/projects/${PROYEK}/accounts:update`, { method: 'POST', body: JSON.stringify({ localId, password: d.password }) });
    return balas(200, { result: { ok: true } });
  });
  await baru.goto(DASAR + '/');
  await baru.locator('#aEmail').fill(LUPA);
  await baru.locator('#btnLupa').click();
  await baru.getByText('sudah dikirim ke email').waitFor();
  pastikan(!await baru.locator('#rpBaru').isVisible(), 'isian password tampil sebelum kode diperiksa');
  await baru.locator('#rpKode').fill('111111');
  await baru.getByText('Kode salah. Sisa 4 kali').waitFor();
  pastikan(!await baru.locator('#rpBaru').isVisible() && await baru.locator('#rpKode').inputValue() === '', 'kode salah tidak ditahan');
  const simpan = async () => {
    await baru.locator('#rpKode').fill('082046');
    await baru.getByText('Kode benar').waitFor();
    pastikan(!await baru.locator('#rpKode').isVisible() && await baru.locator('#rpSimpan').innerText() === 'Simpan', 'langkah 2 tidak lengkap');
    await baru.locator('#rpBaru').fill(BARU); await baru.locator('#rpUlangi').fill(BARU);
    await baru.locator('#rpSimpan').click();
  };
  await simpan();
  await baru.getByText('Kode sudah kedaluwarsa').waitFor();
  pastikan(await baru.locator('#rpKode').isVisible() && !await baru.locator('#rpBaru').isVisible(), 'kode kedaluwarsa tidak kembali ke langkah 1');
  await simpan();
  await baru.locator('#btnSetuju').waitFor();
  pastikan(terkirim.every((x) => x.hanyaCek ? !('password' in x) : x.password === BARU) && terkirim.filter((x) => !x.hanyaCek).length === 2, `permintaan: ${terkirim.map((x) => Object.keys(x))}`);
  await baru.context().close();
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
  await sampai(async () => String(await isiTerbuka(`users/${uid}/sounding`, a)).includes('R17-D'), 'sounding ikut tertahan');
  pastikan(!(await isiKoleksi(`users/${uid}/draft`)).length, 'draft terkirim padahal ditolak');
  await a.evaluate(() => { import('/js/app.js').then((m) => m.keluarAkun({ tanpaTanya: true })); });
  await lembar(a).getByText('draft survey hanya tersimpan di perangkat ini').waitFor();
  await pasangAturan(aturan); // sebelum pop-up ditutup: waktu memasangnya (sekitar 60 ms) membuat jeda di bawah ini lewat 120 ms
  await lembar(a).locator('[data-close], [data-batal]').first().click();
  await a.waitForTimeout(60); // muat ulang sebelum riwayat sempat disamakan (120 ms, gerak.js): dulu muat ulangnya batal
  await a.reload();
  await sampai(async () => String(await isiTerbuka(`users/${uid}/draft`, a)).includes('MV Uji Sinkron'), 'draft tidak terkirim setelah aturan dipasang');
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
  await b.locator('#kpNanti').click();
  await b.locator('#wpBaru').waitFor();
  sama(await kunci(), '', 0, 'akun lain');
  await b.evaluate(async () => { const m = await import('/js/app.js'); m.keluarAkun({ tanpaTanya: true }); }).catch(() => {});
  await b.locator('#aEmail').waitFor();
  await masuk(b, DINAS);
  await b.locator('#f-density').waitFor();
  sama(await kunci(), 'uji', 15, 'akun yang sama');
  pastikan(await b.locator('#kunci').count() === 0, 'langsung terkunci padahal baru memasukkan password');
});

await uji('keluar yang gagal: penghapusan dilanjutkan, pesannya tidak terbawa ke login berikutnya', async () => {
  const pesan = b.getByText('Belum berhasil keluar');
  const sisa = () => b.evaluate(async () => { const { db } = await import('/js/db.js'); return { n: (await db.all('sounding')).length, uid: await db.kvGet('akunUid'), tanda: localStorage.getItem('sedangKeluar'), galat: JSON.parse(localStorage.getItem('galatTerakhir') || '[]').some((g) => g.j === 'UjiHapus') }; });
  pastikan((await sisa()).n > 0, 'uji perlu disesuaikan: tidak ada sounding di perangkat');
  // akun sudah keluar dari server, lalu penghapusan data gagal
  await b.evaluate(async () => {
    const m = await import('/js/app.js');
    IDBObjectStore.prototype.clear = () => { throw Object.assign(new Error('uji'), { name: 'UjiHapus', code: 'uji' }); }; // code: dicatat di perangkat saja, tidak dikirim ke server
    m.keluarAkun({ tanpaTanya: true });
  }).catch(() => {});
  await b.locator('#aEmail').waitFor();
  const x = await sisa();
  pastikan(!x.n && !x.uid && !x.tanda, `penghapusan tidak dilanjutkan: ${JSON.stringify(x)}`);
  pastikan(x.galat, 'penyebabnya tidak tercatat');
  await b.evaluate(() => sessionStorage.setItem('pesanToast', 'Belum berhasil keluar. Coba lagi.')); // sisa dari versi sebelumnya
  await masuk(b, DINAS);
  await b.locator('#f-density').waitFor();
  await b.waitForTimeout(500);
  pastikan(!(await pesan.count()), 'pesan gagal keluar muncul setelah login');
  // gagal sebelum akunnya keluar: masih masuk, dan langsung diberi tahu
  await b.evaluate(() => { localStorage.setItem('sedangKeluar', '1'); sessionStorage.setItem('pesanToast', 'Belum berhasil keluar. Coba lagi.'); });
  await b.reload();
  await pesan.waitFor();
  pastikan((await sisa()).n > 0 && !(await sisa()).tanda, 'data ikut terhapus padahal akunnya masih masuk');
});

await uji('persetujuan: perubahan kecil cukup diberitahukan sekali, perubahan berarti diminta lagi, centang saat daftar tidak ditanyakan ulang', async () => {
  const jalur = `http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${uid}/meta/persetujuan`;
  const versi = async () => JSON.parse((await admin(jalur)).fields.j.stringValue).v;
  const { VERSI_KEBIJAKAN, VERSI_WAJIB, KABAR } = await b.evaluate(async () => { const m = await import('/js/kebijakan.js'); return { VERSI_KEBIJAKAN: m.VERSI_KEBIJAKAN, VERSI_WAJIB: m.VERSI_WAJIB, KABAR: m.KABAR_KEBIJAKAN.teks }; });
  /** Muat ulang B dengan persetujuan versi v di akun, dan isi penyimpanan perangkat sesuai lokal. */
  const buka = async (v, lokal = {}) => {
    await admin(jalur, { method: 'PATCH', body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify({ v, t: 1 }) }, u: { integerValue: '1' } } }) });
    await b.evaluate((x) => { ['setujuAkun', 'setujuDaftar', 'setujuKebijakanTercatat'].forEach((k) => localStorage.removeItem(k)); Object.entries(x).forEach(([k, i]) => localStorage.setItem(k, i)); }, lokal);
    await b.reload();
  };
  const kabar = b.getByText(KABAR);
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
  // tunggu perangkat menerima jawaban server; bila dimuat ulang sebelum itu, kiriman yang sama diulang dan menimpa versi lama yang ditulis di bawah
  await sampai(() => b.evaluate(() => { const x = JSON.parse(localStorage.getItem('setujuAkun')); return !!x && !x.kirim; }), 'catatan persetujuan di perangkat masih menunggu server');
  await buka('2026-01-01', { setujuDaftar: JSON.stringify({ email: 'orang.lain@kemenkeu.go.id', v: VERSI_KEBIJAKAN, t: 2 }) });
  await b.getByText('Yang berubah').waitFor();
  await setujui(b);
  await b.locator('#f-density').waitFor();
  await sampai(async () => await versi() === VERSI_KEBIJAKAN, 'persetujuan ulang tidak tercatat di akun');
});

// ------------------------------------------------------------------ kunci data (akun sendiri, supaya tidak bergantung pada uji di atas)
const KUNCI = 'uji.kunci@kemenkeu.go.id'; const BARU = 'Baru#Uji2027';
const uidK = await buatAkun(KUNCI);
await uji('pendaftar baru tidak melihat layar Persetujuan: centangnya di tab Daftar atau di layar kode', async () => {
  const p = await perangkat();
  await p.context().route('https://*.cloudfunctions.net/**', (rt) => rt.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"error":{"status":"INTERNAL","message":"uji"}}' }));
  const email = 'daftar.palsu@example.com';
  await p.goto(DASAR + '/');
  await p.locator('#segAuth [data-m=daftar]').click();
  await p.locator('.jenis-akun [value=umum]').check({ force: true });
  await p.locator('#aEmail').fill(email); await p.locator('#aPw').fill(SANDI); await p.locator('#cbSetuju').check();
  await p.locator('#btnAuth').click();
  await p.locator('#vKode').waitFor();
  pastikan(!(await p.locator('#cbSetuju').count()), 'layar kode meminta centang lagi padahal sudah dicentang');
  // keluar sebelum memasukkan kode, lalu masuk lagi: centangnya diminta di layar kode, bukan di layar tersendiri
  await p.evaluate(async () => { const m = await import('/js/app.js'); m.keluarAkun({ tanpaTanya: true }); }).catch(() => {});
  await p.locator('#aEmail').waitFor();
  await masuk(p, email);
  await p.locator('#vKode').fill('123456');
  await p.getByText('Centang dulu kotak persetujuan').waitFor();
  await p.locator('#cbSetuju').check();
  pastikan(await p.evaluate((e) => JSON.parse(localStorage.getItem('setujuDaftar'))?.email === e, email), 'centang di layar kode tidak dicatat');
  await p.context().close();
});

await uji('Google: lewat tab Daftar tanpa layar Persetujuan, lewat tab Masuk akun baru diminta sekali; akun baru mulai berbahasa Indonesia dan terang', async () => {
  const p = await perangkat();
  const google = (sub) => p.evaluate((x) => localStorage.setItem('ujiGoogle', JSON.stringify({ sub: x, email: `${x}.palsu@example.com`, email_verified: true })), sub);
  const keluar = async () => { await p.evaluate(async () => { const m = await import('/js/app.js'); m.keluarAkun({ tanpaTanya: true }); }).catch(() => {}); await p.locator('#aEmail').waitFor(); await p.waitForTimeout(1500); await siapGoogle(); };
  // SDK dimuat setelah formulir tampil; sebelum siap, tombol Google hanya meminta diketuk sekali lagi
  const siapGoogle = () => p.evaluate(async () => { const m = await import('/js/sync.js'); for (const t0 = Date.now(); !m.siap();) { if (Date.now() - t0 > 30000) throw new Error('SDK Firebase tidak siap dalam 30 detik'); await new Promise((ok) => { setTimeout(ok, 50); }); } });
  await p.goto(DASAR + '/');
  await google('gdaftar');
  await siapGoogle();
  await p.locator('#segAuth [data-m=daftar]').click();
  await p.locator('.jenis-akun [value=umum]').check({ force: true });
  await p.locator('#cbSetuju').check();
  await p.locator('#btnGoogle').click();
  await p.locator('#f-density').waitFor();
  const pilih = () => p.evaluate(async () => { const m = await import('/js/app.js'); await m.saveSettings({ theme: 'dark' }); m.applyTheme(); await m.gantiBahasa('en'); });
  const tampilan = () => p.evaluate(() => [document.documentElement.lang, localStorage.getItem('bahasa'), document.documentElement.dataset.theme].join());
  await keluar();
  // pilihan yang tertinggal di perangkat tidak terbawa ke akun baru
  await pilih();
  await google('gmasuk');
  await p.locator('#btnGoogle').click();
  await setujui(p);
  await p.locator('#f-density').waitFor();
  pastikan(await tampilan() === 'id,id,light', `akun baru: ${await tampilan()}`);
  // pilihan pemilik akun sesudahnya tidak dikembalikan lagi
  await pilih();
  await keluar();
  await p.locator('#btnGoogle').click();
  await p.locator('#f-density').waitFor(); // sudah tercatat
  pastikan(await tampilan() === 'en,en,dark', `masuk lagi: ${await tampilan()}`);
  await p.context().close();
});

await uji('catatan persetujuan tidak terbaca: aplikasi tetap terbuka tanpa meminta persetujuan lagi', async () => {
  await u.evaluate(() => localStorage.removeItem('setujuAkun'));
  await u.route('**/js/sync.js', async (rt) => { const r = await rt.fetch(); const t = await r.text(); await rt.fulfill({ response: r, body: t.replace('export async function bacaPersetujuan() {', "export async function bacaPersetujuan() { throw new Error('uji');") }); });
  await u.reload();
  await u.locator('#f-density').waitFor();
  await u.unroute('**/js/sync.js');
});

await uji('keterangan "ganti password" di Perangkat & Sesi membuka tombolnya', async () => {
  await a.locator('#tabbar button[data-tab=setelan]').click();
  await a.locator('#segSetelan [data-g=akun]').click();
  await a.locator('#btnPerangkat').click();
  await lembar(a).locator('[data-tuju] b').click();
  await a.locator('#btnGantiPw.sorot-cari').waitFor();
  pastikan(!(await a.locator('#sheet-root > .sheet-backdrop:not(.tertutup)').count()), 'lembar Perangkat & Sesi masih terbuka');
});

await uji('identitas dihapus admin: ditanyakan lagi, dan jawaban keliru dari pendengar tidak membuatnya ditanyakan', async () => {
  const jalur = `http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${uid}/meta/identitas`;
  const judul = b.getByRole('heading', { name: 'Lengkapi Data Anda' });
  // pendengar menyebut identitas kosong padahal dokumennya ada di server
  await b.route('**/js/sync.js', async (rt) => { const r = await rt.fetch(); const t = await r.text(); const x = 'await h.identitas(isi, !snap.metadata.fromCache)'; pastikan(t.includes(x), 'uji perlu disesuaikan'); await rt.fulfill({ response: r, body: t.replace(x, 'await h.identitas(null, !snap.metadata.fromCache)') }); });
  await b.reload();
  await b.locator('#f-density').waitFor();
  await b.waitForTimeout(4000); // pertanyaannya bisa tertunda 3 detik
  pastikan(!(await judul.count()), 'ditanyakan padahal identitasnya ada');
  await b.unroute('**/js/sync.js');
  await b.reload();
  await b.locator('#f-density').waitFor();
  const isi = await admin(jalur);
  await admin(jalur, { method: 'DELETE' });
  await judul.waitFor();
  pastikan(!(await b.locator('#fileOn').count()), 'pemulihan yang mengganti semua data ditawarkan ke akun yang sudah berisi');
  await admin(jalur, { method: 'PATCH', body: JSON.stringify({ fields: isi.fields }) });
  await b.locator('#f-density').waitFor(); // dilengkapi dari perangkat lain: layarnya menutup sendiri
});

await uji('akun Pegawai dibuka di perangkat kedua sebelum datanya lengkap = wajib diisi dulu, lalu cukup sekali', async () => {
  const e = await buatAkun('uji.kedua@kemenkeu.go.id');
  const isiDok = (jalur, j) => admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${e}/${jalur}`, { method: 'PATCH', body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(j) }, u: { integerValue: '5' }, ...(jalur.startsWith('meta') ? {} : { h: { booleanValue: false } }) } }) });
  await isiDok('pegawai/pg2', { id: 'pg2', nama: 'Dewi Contoh', nip: '', gol: 'III/c', jabatan: 'Pemeriksa', kantorId: '', _ubah: 5 });
  await isiDok('meta/setelan', { profilId: 'pg2' });
  const p = await perangkat();
  await masuk(p, 'uji.kedua@kemenkeu.go.id');
  await setujui(p);
  const judul = p.getByRole('heading', { name: 'Lengkapi Data Anda' });
  await judul.waitFor();
  pastikan(!(await p.locator('#f-density, #tabbar:not(.hidden)').count()), 'kalkulator terbuka sebelum data lengkap');
  await p.reload();
  await judul.waitFor();
  pastikan(await p.inputValue('[name=nama]') === 'Dewi Contoh', 'nama yang ada tidak terisi');
  pastikan(await p.locator('#onKeluar').isVisible(), 'salah masuk akun: tidak ada jalan keluar');
  // layar akun baru terlanjur tampil sebelum data akunnya datang: berganti sendiri, ketikannya dibawa
  await p.evaluate(async () => { const { S, renderOnboarding } = window.__app; const x = S.pegawai; S.pegawai = []; await renderOnboarding(); S.pegawai = x; });
  await p.getByRole('heading', { name: 'Selamat Datang', exact: true }).waitFor();
  await p.fill('[name=jabatan]', 'Jabatan Ketikan');
  await p.evaluate(async () => (await import('/js/sambungan.js')).terapkanRemote());
  await judul.waitFor();
  pastikan(await p.inputValue('[name=jabatan]') === 'Jabatan Ketikan' && await p.inputValue('[name=nama]') === 'Dewi Contoh', 'ketikan atau isian lama hilang');
  await p.fill('[name=nip]', '199303032013012003');
  await p.getByRole('button', { name: 'Pilih kantor Anda' }).click();
  await lembar(p).locator('.kt-baris').first().click();
  await p.getByRole('button', { name: 'Simpan dan Lanjutkan' }).click();
  await lembar(p).locator('[data-ok]').click();
  await p.locator('#f-density').waitFor();
  await p.reload();
  await p.locator('#f-density').waitFor();
  await p.waitForTimeout(4000);
  pastikan(!(await judul.count()), 'ditanyakan lagi padahal sudah lengkap');
  // dibuka dari menu lain (mis. sesudah memulihkan cadangan di Setelan): tombol Kembali tidak melewatinya
  await p.locator('#tabbar button[data-tab=setelan]').click();
  await p.locator('#segSetelan').waitFor();
  await p.evaluate(async () => { const { S, tanyaIdentitas } = window.__app; S.pegawai.find((x) => x.id === S.identitas.id).kantorId = ''; await tanyaIdentitas(); });
  await judul.waitFor();
  await p.goBack().catch(() => {});
  await p.waitForTimeout(600);
  pastikan(await judul.isVisible(), 'tombol Kembali melewati layar wajib');
  await p.context().close();
});

const c = await perangkat();
let d = await perangkat();
let kodeK = '';
const nama = (pg) => pg.evaluate(async () => (await (await import('/js/db.js')).db.all('perusahaan')).map((x) => x.nama).join());
const tambah = (pg, id, n) => pg.evaluate(async ([i, x]) => { await (await import('/js/db.js')).db.put('perusahaan', { id: i, nama: x, npwp: '0987654321098765' }); }, [id, n]);
const gantiDariLuar = (sandi) => admin(`http://${AU}/identitytoolkit.googleapis.com/v1/projects/${PROYEK}/accounts:update`, { method: 'POST', body: JSON.stringify({ localId: uidK, password: sandi }) });
/** Batas sesi dihitung per detik: beri jeda supaya login yang baru saja terjadi ikut dikeluarkan. */
const keluarkan = async () => { await new Promise((r) => setTimeout(r, 1100)); await admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${uidK}/meta/sesi`, { method: 'PATCH', body: JSON.stringify({ fields: { u: { integerValue: String(Math.floor(Date.now() / 1000)) } } }) }); };
const hpBaru = async () => { await d.context().close(); d = await perangkat(); return d; };

await uji('kunci data: tidak ada nama, NIP, NPWP, atau isi lain yang terbaca di server', async () => {
  await masuk(c, KUNCI);
  await setujui(c);
  kodeK = await simpanKode(c);
  await isiAwal(c, 'citra uji kunci', '199202022012012002');
  await tambah(c, 'pk1', 'PT Terkunci Uji');
  await sampai(async () => String(await isiTerbuka(`users/${uidK}/perusahaan`, c)).includes('PT Terkunci Uji'), 'perusahaan tidak sampai');
  const semua = [];
  for (const k of ['pegawai', 'perusahaan', 'sounding', 'kantor', 'meta']) semua.push(...await isiKoleksi(`users/${uidK}/${k}`));
  pastikan(semua.some((x) => x.name.endsWith('/meta/identitas')) && semua.some((x) => x.name.includes('/pegawai/')), 'profil tidak terkirim');
  const teks = JSON.stringify(semua);
  for (const x of ['itra', '19920202', 'PT Terkunci', '0987654321', SANDI, kodeK, kodeK.replaceAll('-', '')]) pastikan(!teks.toLowerCase().includes(x.toLowerCase()), `terbaca di server: ${x}`);
  const kunciC = await c.evaluate(async () => (await (await import('/js/db.js')).db.kvGet('kunciData')).mentah);
  pastikan(!teks.includes(kunciC), 'kunci asli ada di server');
});

await uji('kunci data: password lupa, HP baru dibuka dengan kode pemulihan; HP lama terbuka tanpa kode', async () => {
  await gantiDariLuar(BARU);
  await keluarkan(); // seperti cekKodeReset di functions
  await c.locator('#aEmail').waitFor();
  await masuk(d, KUNCI, BARU);
  await d.locator('#kcKode').fill('kapal kapal kapal kapal kapal kapal kapal kapal');
  await d.locator('#kcBuka').click();
  await d.getByText('Kode tidak cocok').waitFor();
  await d.locator('#kcKode').fill('kapal mel');
  await d.locator('[data-kata=melati]').click();
  pastikan(await d.locator('#kcKode').inputValue() === 'kapal melati ', `saran kata: ${await d.locator('#kcKode').inputValue()}`);
  await d.locator('#kcKode').fill('kapal melatu ');
  pastikan((await d.locator('#kcAsing').innerText()).includes('melatu'), 'salah eja tidak ditandai');
  const pilihFile = (isi) => d.locator('#kcFile').setInputFiles({ name: 'kode-pemulihan-smarts.txt', mimeType: 'text/plain', buffer: Buffer.from(isi) });
  await pilihFile('catatan biasa');
  await d.getByText('Tidak ada kode pemulihan di file ini').waitFor();
  await pilihFile('Kode : kapal kapal kapal kapal kapal kapal kapal kapal\n');
  await d.getByText('Kode di file ini tidak cocok').waitFor();
  await d.locator('#kcKode').fill(` ${kodeK.toUpperCase().replaceAll(' ', '  ')} `);
  await d.locator('#kcBuka').click();
  await d.locator('#f-density').waitFor();
  pastikan(await nama(d) === 'PT Terkunci Uji', `isi HP baru: ${await nama(d)}`);
  await masuk(c, KUNCI, BARU);
  await c.locator('#f-density').waitFor();
  pastikan(await nama(c) === 'PT Terkunci Uji', `isi HP lama: ${await nama(c)}`);
});

await uji('kunci data: file kode yang diunduh langsung membuka data di HP baru', async () => {
  const LAIN = 'Dermaga#Uji2028';
  await gantiDariLuar(LAIN);
  await keluarkan();
  await c.locator('#aEmail').waitFor();
  await hpBaru();
  await masuk(d, KUNCI, LAIN);
  await d.locator('#kcPilih').waitFor();
  const isi = `KODE PEMULIHAN SMARTS\r\n\r\nAkun : ${KUNCI}\r\nKode : ${kodeK}\r\nDibuat: 2026-12-27\r\n`;
  const [pemilih] = await Promise.all([d.waitForEvent('filechooser'), d.locator('#kcPilih').click()]);
  await pemilih.setFiles({ name: 'kode-pemulihan-smarts.txt', mimeType: 'text/plain', buffer: Buffer.from(isi) });
  await d.locator('#f-density').waitFor();
  pastikan(await nama(d) === 'PT Terkunci Uji', `isi HP baru: ${await nama(d)}`);
});

await uji('kunci data: HP lama yang dikeluarkan membuka kunci untuk HP baru, tanpa kode', async () => {
  await gantiDariLuar(SANDI);
  await keluarkan();
  await c.locator('#aEmail').waitFor();
  await hpBaru();
  await masuk(d, KUNCI, SANDI);
  await d.locator('#kcKode').waitFor();
  await masuk(c, KUNCI, SANDI);
  await c.locator('#f-density').waitFor();
  await d.locator('.catatan summary').click();
  await d.locator('#kcUlang').click();
  await d.locator('#f-density').waitFor();
  pastikan(await nama(d) === 'PT Terkunci Uji', 'isi HP baru');
});

await uji('kunci data: ganti password dan kode baru di aplikasi berlaku di HP lain, yang lama tidak', async () => {
  await c.evaluate(async ([l, x]) => { await (await import('/js/sync.js')).gantiPassword(l, x); }, [SANDI, BARU]);
  const dok = async () => { const { j, k } = (await isiKoleksi(`users/${uidK}/meta`)).find((x) => x.name.endsWith('/kunci')).fields; return { id: k.stringValue, ...JSON.parse(j.stringValue) }; };
  pastikan((await dok()).p.length === 1 && await K.bukaDenganSandi(await dok(), BARU) && !await K.bukaDenganSandi(await dok(), SANDI), 'password lama masih membuka kunci');
  await c.locator('#tabbar button[data-tab=setelan]').click();
  await c.locator('#btnKode').scrollIntoViewIfNeeded();
  await c.locator('#btnKode').click();
  await c.locator('#pnCek').fill(PIN);
  await c.locator('#kbPakai').waitFor();
  const kode2 = await lembar(c).locator('.kode-pulih').getAttribute('aria-label');
  await Promise.all([c.waitForEvent('download'), lembar(c).locator('[data-kode=file]').click()]);
  await c.locator('#kbPakai').click();
  await c.getByText('Kode pemulihan baru berlaku').waitFor();
  pastikan(await K.bukaDenganKode(await dok(), kode2) && !await K.bukaDenganKode(await dok(), kodeK), 'kode lama masih berlaku');
  await hpBaru();
  await masuk(d, KUNCI, BARU);
  await d.locator('#f-density').waitFor();
  pastikan(await nama(d) === 'PT Terkunci Uji', 'isi HP baru');
});

await uji('kunci data: password, kode, dan HP hilang semua = bisa mulai dari kosong, data lama tidak tersisa', async () => {
  await gantiDariLuar(SANDI);
  await keluarkan();
  await hpBaru();
  await masuk(d, KUNCI, SANDI);
  await d.locator('.catatan summary').click();
  await d.locator('#kcKosong').click();
  await lembar(d).locator('[data-ok]').click();
  await d.locator('#tsPw').fill(SANDI);
  await lembar(d).locator('button[type=submit]').click();
  await setujuiBilaDiminta(d);
  const baru = await simpanKode(d);
  pastikan(baru !== kodeK, 'kode lama dipakai lagi');
  pastikan(!(await isiKoleksi(`users/${uidK}/perusahaan`)).length, 'data lama masih di server');
  await isiAwal(d, 'citra uji kunci', '199202022012012002');
});

await uji('kunci data: mulai dari kosong di perangkat yang masih berisi data = datanya terkirim lagi dan tetap terkunci', async () => {
  await tambah(d, 'pk2', 'PT Masih Ada');
  await sampai(async () => String(await isiTerbuka(`users/${uidK}/perusahaan`, d)).includes('PT Masih Ada'), 'perusahaan tidak sampai');
  await gantiDariLuar(BARU);
  await d.evaluate(async () => { await (await import('/js/sync.js')).tandaiTerkunci(); location.reload(); }).catch(() => {});
  const terbuka = d.locator('#kcPw, #aEmail').first();
  await terbuka.waitFor();
  if (await d.locator('#aEmail').count()) await masuk(d, KUNCI, BARU); else { await d.locator('#kcPw').fill(BARU); await d.locator('#kcBuka').click(); }
  await d.locator('#kcKode').waitFor();
  await d.locator('#kcKeluar').click();
  await lembar(d).getByText('yang belum terkirim ke server').waitFor();
  await lembar(d).locator('[data-close]').first().click();
  await d.locator('.catatan summary').click();
  await d.locator('#kcKosong').click();
  await lembar(d).locator('[data-ok]').click();
  await d.locator('#tsPw').fill(BARU);
  await lembar(d).locator('button[type=submit]').click();
  await setujuiBilaDiminta(d);
  await simpanKode(d);
  await sampai(async () => String(await isiTerbuka(`users/${uidK}/perusahaan`, d)).includes('PT Masih Ada'), 'data di perangkat tidak terkirim lagi');
  pastikan(!JSON.stringify(await isiKoleksi(`users/${uidK}/perusahaan`)).includes('PT Masih Ada'), 'terkirim tanpa dikunci');
});

await uji('kunci data: halaman dimuat ulang sebelum kunci dibuat = password diminta sekali', async () => {
  const e = await buatAkun('uji.muat@kemenkeu.go.id');
  await hpBaru();
  await d.addInitScript(() => { if (!sessionStorage.getItem('sudah')) { sessionStorage.setItem('sudah', '1'); import('/js/sync.js').then((s) => setInterval(s.lupakanSandi, 1)); } });
  await masuk(d, 'uji.muat@kemenkeu.go.id');
  await d.locator('#kcPw').waitFor();
  await d.evaluate(async () => (await import('/js/db.js')).db.put('pegawai', { id: 'sisa', nama: 'Sisa Lama', nip: '199001012010011009' })); // isi perangkat tidak boleh membuatnya dikira akun lama
  await d.reload();
  await d.locator('#kcPw').fill('Salah#12345');
  await d.locator('#kcBuka').click();
  await d.getByText('Password akun salah').waitFor();
  await d.locator('#kcPw').fill(SANDI);
  await d.locator('#kcBuka').click();
  await setujui(d);
  await simpanKode(d);
  await d.getByRole('heading', { name: 'Lengkapi Data Anda' }).waitFor(); // menunggu sampai layar kode selesai
  pastikan((await isiKoleksi(`users/${e}/meta`)).some((x) => x.name.endsWith('/kunci')), 'kunci tidak dibuat');
});

await uji('akun lama yang sudah punya data tetap seperti semula, dan akun baru tetap jalan bila aturan server belum diperbarui', async () => {
  const lama = await buatAkun('uji.lama@kemenkeu.go.id');
  await admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${lama}/perusahaan/pl1`, { method: 'PATCH', body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify({ id: 'pl1', nama: 'PT Lama', _ubah: 5 }) }, u: { integerValue: '5' }, h: { booleanValue: false } } }) });
  await admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${lama}/meta/setelan`, { method: 'PATCH', body: JSON.stringify({ fields: { j: { stringValue: '{}' }, u: { integerValue: '5' } } }) });
  await hpBaru();
  await masuk(d, 'uji.lama@kemenkeu.go.id');
  await setujui(d);
  await d.locator('#wpBaru').waitFor();
  pastikan(await nama(d) === 'PT Lama', 'data lama tidak terbaca');
  await tambah(d, 'pl2', 'PT Lama Dua');
  await sampai(async () => JSON.stringify(await isiKoleksi(`users/${lama}/perusahaan`)).includes('PT Lama Dua'), 'akun lama tidak tersinkron');
  const baru = await buatAkun('uji.aturan@kemenkeu.go.id');
  await pasangAturan(aturan.replace('match /users/{uid}/meta/kunci', 'match /users/{uid}/meta/belumada'));
  try {
    await hpBaru();
    await masuk(d, 'uji.aturan@kemenkeu.go.id');
    await setujui(d);
    await d.locator('#wpBaru').waitFor();
    await tambah(d, 'pa1', 'PT Aturan');
    await sampai(async () => JSON.stringify(await isiKoleksi(`users/${baru}/perusahaan`)).includes('PT Aturan'), 'akun baru tidak tersinkron dengan aturan lama');
  } finally { await pasangAturan(aturan); }
});

const PINDAH = 'uji.pindah@kemenkeu.go.id';
const uidP = await buatAkun(PINDAH);
let kodeP = '';
const semuaIsi = async () => (await Promise.all(['pegawai', 'perusahaan', 'sounding', 'laporan', 'draft', 'kantor', 'tangki', 'penggunaJasa', 'meta'].map((k) => isiKoleksi(`users/${uidP}/${k}`)))).flat();
const waktuUbah = async () => Object.fromEntries((await isiKoleksi(`users/${uidP}/perusahaan`)).map((x) => [x.name.split('/').pop(), x.fields.u.integerValue]));
const MASIH_TERBACA = (x) => x.fields.j?.stringValue && !K.terkunci(x.fields.j.stringValue) && !/\/(perangkat_\w+|persetujuan|kunci)$/.test(x.name);

await uji('akun lama dikunci: semua isi di server terkunci, waktu ubahnya tetap, kode dan password membukanya', async () => {
  await pasangAturan(aturan.replace('match /users/{uid}/meta/kunci', 'match /users/{uid}/meta/belumada'));
  await hpBaru();
  await masuk(d, PINDAH);
  await setujui(d);
  await isiAwal(d, 'dewi uji pindah', '199303032015032003');
  await pasangAturan(aturan);
  await d.evaluate(async () => { const { db } = await import('/js/db.js'); for (let i = 0; i < 130; i++) await db.put('perusahaan', { id: `pp${i}`, nama: `PT Pindah ${i}`, npwp: '0987654321098765' }); await db.del('perusahaan', 'pp129'); });
  await sampai(async () => (await isiKoleksi(`users/${uidP}/perusahaan?pageSize=300`)).length === 130, 'data awal tidak sampai');
  // perangkat kedua masuk selagi akunnya belum dikunci, lalu offline dan punya perubahan sendiri
  await masuk(c, PINDAH);
  await setujuiBilaDiminta(c);
  await c.locator('#f-density').waitFor();
  await c.context().setOffline(true);
  await tambah(c, 'offline1', 'PT Dari Offline');
  const sebelum = await waktuUbah();
  await d.evaluate(() => { document.querySelector('#sheet-root [data-close]')?.click(); });
  // penguncian ditolak selama masih ada kiriman yang belum dijawab server
  await sampai(() => d.evaluate(async () => !(await import('/js/sync.js')).statusSinkron().tertunda), 'data awal masih dikirim');
  await d.evaluate(() => import('/js/fitur-kunci.js').then((m) => m.formKunciLama()));
  await lembar(d).locator('#klPw').fill('Salah#12345');
  pastikan(await d.locator('#klKunci').isDisabled(), 'bisa mengunci sebelum kode disimpan');
  kodeP = await lembar(d).locator('.kode-pulih').getAttribute('aria-label');
  await Promise.all([d.waitForEvent('download'), lembar(d).locator('[data-kode=file]').click()]);
  await d.locator('#klKunci').click();
  await d.getByText('Password akun salah').waitFor();
  pastikan(!(await isiKoleksi(`users/${uidP}/meta`)).some((x) => x.name.endsWith('/kunci')), 'kunci dibuat dengan password salah');
  await d.locator('#klPw').fill(SANDI);
  await d.locator('#klKunci').click();
  await d.getByText('Data Anda di server sudah terkunci').waitFor();
  const isi = await semuaIsi();
  pastikan(isi.some((x) => x.name.endsWith('/meta/identitas')) && isi.some((x) => x.name.endsWith('/meta/pin')) && isi.some((x) => x.name.endsWith('/meta/setelan')), 'dokumen meta hilang');
  pastikan(!isi.filter(MASIH_TERBACA).length, `masih terbaca: ${isi.filter(MASIH_TERBACA).map((x) => x.name.split('/').slice(-2).join('/'))}`);
  for (const x of ['pindah', '19930303', '0987654321']) pastikan(!JSON.stringify(isi).replaceAll(PINDAH, '').toLowerCase().includes(x), `terbaca di server: ${x}`);
  pastikan(JSON.stringify(await waktuUbah()) === JSON.stringify(sebelum), 'waktu ubah berganti');
  const { j, k } = isi.find((x) => x.name.endsWith('/kunci')).fields; const dok = { id: k.stringValue, ...JSON.parse(j.stringValue) };
  pastikan(await K.bukaDenganSandi(dok, SANDI) && await K.bukaDenganKode(dok, kodeP) && dok.s, 'password atau kode tidak membuka');
});

await uji('akun lama dikunci: perangkat lain yang offline masuk lagi, perubahannya tidak hilang dan terkirim terkunci', async () => {
  if (process.env.LACAK) c.on('console', (m) => console.log('   c>', m.text().slice(0, 160)));
  await c.context().setOffline(false);
  await c.locator('#aEmail').waitFor({ timeout: 40000 });
  if (process.env.LACAK) console.log('   setelah keluar', (await nama(c)).split(',').length, await c.evaluate(() => sessionStorage.getItem('pesanLogin')), await c.locator('main').innerText());
  await masuk(c, PINDAH);
  await c.locator('#f-density').waitFor();
  const diC = (await nama(c)).split(',');
  pastikan(diC.length === 130 && diC.includes('PT Dari Offline'), `data di perangkat kedua: ${diC.length}, ${diC.includes('PT Dari Offline') ? 'dengan' : 'tanpa'} perubahan offline`);
  await sampai(async () => String(await isiTerbuka(`users/${uidP}/perusahaan?pageSize=300`, c)).includes('PT Dari Offline'), 'perubahan offline tidak terkirim');
  await sampai(async () => (await nama(d)).includes('PT Dari Offline'), 'perubahan offline tidak sampai ke perangkat pertama');
  pastikan(!(await semuaIsi()).filter(MASIH_TERBACA).length, 'ada isi terbaca setelah perangkat kedua masuk');
  pastikan(await c.evaluate(async () => (await (await import('/js/db.js')).db.kvGet('identitasAkun'))?.nama ?? 'x') !== '', 'identitas kosong');
});

await uji('akun lama dikunci: isi yang masih tertinggal terbaca dikunci sendiri saat aplikasi dibuka', async () => {
  await admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/users/${uidP}/perusahaan/tertinggal`, { method: 'PATCH', body: JSON.stringify({ fields: { j: { stringValue: JSON.stringify({ id: 'tertinggal', nama: 'PT Tertinggal', _ubah: 5 }) }, u: { integerValue: '5' }, h: { booleanValue: false } } }) });
  await d.reload();
  await sampai(async () => (await nama(d)).includes('PT Tertinggal'), 'isi tertinggal tidak diterima');
  await sampai(async () => !(await semuaIsi()).filter(MASIH_TERBACA).length, 'isi tertinggal tidak dikunci');
});

await uji('akun lama dikunci: identitas yang ditolak server tidak menahan isi lain, dan terkunci setelah masuk lagi', async () => {
  const E = 'uji.tolak@kemenkeu.go.id'; const uidE = await buatAkun(E);
  await pasangAturan(aturan.replace('match /users/{uid}/meta/kunci', 'match /users/{uid}/meta/belumada'));
  await hpBaru();
  await masuk(d, E);
  await setujui(d);
  await isiAwal(d, 'eka uji tolak', '199404042016041004');
  await tambah(d, 'pe1', 'PT Eka');
  await sampai(async () => (await isiKoleksi(`users/${uidE}/perusahaan`)).length === 1, 'data awal tidak sampai');
  const sisa = async () => (await Promise.all(['pegawai', 'perusahaan', 'meta'].map((k) => isiKoleksi(`users/${uidE}/${k}`)))).flat().filter(MASIH_TERBACA).map((x) => x.name.split('/').slice(-2).join('/')).join();
  await pasangAturan(aturan.replace('allow update: if pegawai() && request.auth.uid == uid\n        && request.resource.data.keys().hasOnly([\'j\', \'u\'])', 'allow update: if false'));
  const hasil = await d.evaluate(async ([x, k]) => { const asli = Date.now; Date.now = () => asli() + 3600e3; try { return await (await import('/js/sync.js')).kunciAkunLama(x, k); } finally { Date.now = asli; } }, [SANDI, K.kodeBaru()]);
  pastikan(hasil === 'sebagian', `hasil: ${hasil}`);
  pastikan(await sisa() === 'meta/identitas', `sisa terbaca: ${await sisa()}`);
  await pasangAturan(aturan);
  await d.evaluate(async () => (await import('/js/app.js')).keluarAkun({ tanpaTanya: true })).catch(() => {});
  await d.locator('#aEmail').waitFor();
  await new Promise((r) => setTimeout(r, 1100)); // waktu login dicatat per detik: login kedua harus di detik yang berbeda
  await masuk(d, E);
  await d.locator('#f-density').waitFor();
  await sampai(async () => await sisa() === '', `identitas tidak terkunci setelah masuk lagi: ${await sisa()}`);
});

await uji('beta tester DraftVision: gerbang, kartu ber-QR, dan hasil yang baru terbuka sesudah video terkirim', async () => {
  const E = 'beta.uji@kemenkeu.go.id'; const KARTU = 'BETA234567';
  const VIDEO = process.env.VIDEO_UJI || join(AKAR, 'tests/video-uji.mp4'); // VIDEO_UJI dan TITIK_UJI: coba dengan video yang bisa terbaca
  const TITIK = JSON.parse(process.env.TITIK_UJI || '[["8,4",230,100],["8,2",230,240],["8",230,380]]');
  // tiap layar dilihat juga dalam bahasa Inggris dan Mandarin: teks yang tidak berubah berarti belum ada di kamus
  const foto = async (nama, h = pg) => {
    const potret = async (b) => process.env.SIMPAN_LAYAR && h.screenshot({ path: `${process.env.SIMPAN_LAYAR}/beta-${nama}${b}.png`, fullPage: true });
    await potret('');
    if (process.env.SIMPAN_LAYAR) {
      const ukuran = h.viewportSize(); const tema = (t) => h.evaluate((x) => { document.documentElement.dataset.theme = x; }, t);
      const awal = await h.evaluate(() => document.documentElement.dataset.theme || 'light');
      await tema('dark'); await h.waitForTimeout(250); await potret('-gelap');
      await tema('light'); await h.setViewportSize({ width: 1366, height: 768 }); await h.waitForTimeout(250); await potret('-laptop');
      await tema(awal); await h.setViewportSize(ukuran);
    }
    const teks = () => h.evaluate(() => {
      const o = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) if (/\p{L}{3}/u.test(n.data) && !n.parentElement.closest('[data-tetap], script, [hidden]')) o.push(n.data.trim());
      document.querySelectorAll('[aria-label], [placeholder], [title]').forEach((e) => { if (!e.closest('[data-tetap]')) for (const a of ['aria-label', 'placeholder', 'title']) if (/\p{L}{3}/u.test(e.getAttribute(a) || '')) o.push(e.getAttribute(a)); });
      return o;
    });
    const bahasa = (b) => h.evaluate((x) => import('/js/bahasa.js').then((m) => m.setBahasa(x)), b);
    const asli = new Set(await teks());
    for (const b of ['en', 'zh']) {
      await bahasa(b); await h.waitForTimeout(60); await potret(`-${b}`);
      const sisa = (await teks()).filter((t) => asli.has(t) && !['Beta tester', 'SMARTS', 'DraftVision', ...BOLEH_SAMA].includes(t) && !t.includes('Contoh'));
      if (sisa.length) belum.push(`${b}, layar ${nama}: ${sisa.join(' | ')}`);
    }
    await bahasa('id'); await h.waitForTimeout(60);
  };
  const belum = []; const BOLEH_SAMA = ['Video', 'Excel', 'Edit', 'Disclaimer', 'Januari 2027', 'BETA2-34567', 'Online', 'Sounding', 'Draft Survey', 'Aplikasi ini memerlukan JavaScript.', 'Sounding, Measurement And', 'Reporting for Tanks & Ships']; // bulannya digambar menurut bahasa saat halaman dibuka
  await buatAkun(E);
  const pg = await perangkat(); const kirim = []; const unggah = []; let tahan = true; let lepas;
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'PUT, POST', 'access-control-expose-headers': 'Range' };
  await pg.context().route('https://script.google.com/**', (rt) => { const m = JSON.parse(rt.request().postData()); kirim.push(m); return rt.fulfill({ headers: cors, json: m.aksi === 'mulai' ? { ok: true, kode: 'DV-UJI234', url: 'https://www.googleapis.com/upload/drive/v3/files?upload_id=uji' } : { ok: true } }); });
  await pg.context().route('https://www.googleapis.com/**', async (rt) => {
    const q = rt.request();
    if (q.method() === 'OPTIONS') return rt.fulfill({ status: 200, headers: cors });
    const rentang = q.headers()['content-range']; unggah.push(rentang);
    if (rentang.startsWith('bytes *')) return rt.fulfill({ status: 308, headers: cors });
    if (tahan) await new Promise((r) => { lepas = r; });
    return rt.fulfill({ headers: cors, json: { id: 'x' } }).catch(() => {});
  });
  // belum masuk, lalu masuk tetapi belum terdaftar
  await pg.goto(`${DASAR}/draftvision.html`); await pg.getByText('Masuk ke SMARTS dulu').waitFor();
  await masuk(pg, E); await pg.locator('#btnSetuju, .kode-pulih').first().waitFor();
  await pg.goto(`${DASAR}/draftvision.html`); await pg.getByText('Belum dibuka untuk akun ini').waitFor(); await foto('ditolak');
  pastikan(!await pg.evaluate(() => !!window.Bacaan), 'pembaca dimuat untuk akun yang tidak terdaftar');
  // nama bertag hanya di data kartunya: halaman cek harus menampilkannya apa adanya, bukan sebagai HTML
  const isi = (aktif, nama = 'Nama Contoh') => JSON.stringify({ fields: { no: { integerValue: '7' }, nama: { stringValue: nama }, sejak: { stringValue: '2027-01' }, kode: { stringValue: KARTU }, aktif: { booleanValue: aktif } } });
  const daftarkan = (aktif) => Promise.all([`betaTester/${E}`, `kartuBeta/${KARTU}`].map((d) => admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/${d}`, { method: 'PATCH', body: isi(aktif, d.startsWith('kartuBeta') ? 'Beta <b>Contoh</b>' : undefined) })));
  // kode pembacanya diambil dari server, dan yang isinya tidak cocok dengan sidiknya tidak dijalankan
  const taruhKode = (kode) => admin(`http://${FS}/v1/projects/${PROYEK}/databases/(default)/documents/kodeDraftvision/${SIDIK_UJI}`, { method: 'PATCH', body: JSON.stringify({ fields: { isi: { stringValue: kode } } }) });
  await taruhKode('window.BacaDraft = { palsu: 1 };'); await daftarkan(true);
  await pg.reload(); await pg.getByText('Belum dapat memeriksa akun').waitFor(); pastikan(!await pg.evaluate(() => window.BacaDraft), 'kode pembaca yang tidak cocok tetap dijalankan');
  await taruhKode(KODE_UJI); await pg.reload(); await pg.getByText('Selamat bergabung, penguji pilihan').waitFor();
  for (const [width, height] of [[360, 640], [390, 844]]) { await pg.setViewportSize({ width, height }); pastikan(await pg.evaluate(() => document.documentElement.scrollHeight <= innerHeight), `sambutan tidak muat satu layar di ${width}x${height}`); }
  await foto('kartu');
  const unduhan = pg.waitForEvent('download'); await pg.locator('#bagiKartu').click();
  pastikan((await unduhan).suggestedFilename() === 'Beta-Tester-DraftVision-007.png', 'nama gambar kartu keliru');
  if (process.env.SIMPAN_LAYAR) await (await unduhan).saveAs(`${process.env.SIMPAN_LAYAR}/beta-bagikan.png`);
  // QR di kartu: alamat yang sama dibuka orang lain tanpa akun
  const tamu = await perangkat(); await tamu.goto(`${DASAR}/lihat.html?v=${KARTU}`); await tamu.getByText('Kartu beta tester asli').waitFor();
  const dicek = await tamu.locator('#isi').innerText(); pastikan(/Beta <b>Contoh<\/b>/.test(dicek) && /007/.test(dicek) && !dicek.includes('@'), `isi cek kartu keliru: ${dicek}`);
  await foto('cek', tamu);
  await pg.locator('#cobaBeta').click(); await pg.getByText('Rekam atau pilih video').waitFor(); await foto('pilih');
  pastikan(await pg.locator('.langkah .no').evaluateAll((d) => d.length === 3 && new Set(d.map((x) => Math.round(x.getBoundingClientRect().top))).size === 1), 'langkah 1, 2, 3 tidak sebaris');
  await pg.locator('[data-a=kartu]').click(); await pg.locator('#cobaBeta').waitFor(); await pg.goBack(); await pg.getByText('Rekam atau pilih video').waitFor();
  // tanpa persetujuan tidak ada yang terkirim
  await pg.setInputFiles('input[type=file]:not([capture])', VIDEO); await pg.locator('[data-a=kirim]').click(); await pg.getByText('Centang dulu').waitFor(); pastikan(!kirim.length, 'video terkirim sebelum disetujui');
  const KAPAL = 'MV Contoh Bahari'; const PT = 'PT Contoh Sejahtera';
  pastikan(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(await pg.locator('#isiWaktu').inputValue()), 'waktu pengambilan tidak terisi sendiri');
  // nama kapal ditambah lewat daftarnya, perusahaan diketik langsung, waktu lewat kalender SMARTS
  const pilih = pg.locator('dialog.isian-pilih'); await pg.locator('#isiKapal + .buka-nama').click(); await pilih.locator('#pnCari').fill(KAPAL); await foto('pilih-nama'); await pilih.locator('[data-baru]').click(); await pilih.waitFor({ state: 'detached' });
  pastikan(await pg.locator('#isiKapal').inputValue() === KAPAL, 'nama kapal baru tidak masuk'); await pg.locator('#isiPerusahaan').fill(PT);
  await pg.evaluate(() => { const i = document.querySelector('#isiWaktu'); i.value = '2027-01-15T08:30'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.locator('.pilih-waktu').click(); await pilih.locator('.kal-tgl button').filter({ hasText: /^2$/ }).first().click(); await foto('kalender'); pastikan((await pilih.locator('.kal-tgl [aria-pressed=true] span').boundingBox()).width > 30 && (await pilih.locator('.kal-tgl button').evaluateAll((d) => new Set(d.map((x) => Math.round(x.getBoundingClientRect().width))).size)) === 1, 'tanggal terpilih atau hari ini tidak tampak'); await pilih.locator('#kalPakai').click(); await pilih.waitFor({ state: 'detached' });
  pastikan(await pg.locator('#isiWaktu').inputValue() === '2027-01-02T08:30', `waktu dari kalender: ${await pg.locator('#isiWaktu').inputValue()}`);
  await pg.locator('.pilih-waktu').click(); await pilih.waitFor(); await pg.goBack(); await pilih.waitFor({ state: 'detached' }); await pg.locator('#isiKapal').waitFor(); // Kembali HP menutup kalendernya saja
  await pg.locator('#setuju').check(); await foto('kirim'); await pg.locator('[data-a=kirim]').click();
  await pg.locator('#nilai').waitFor(); await sampai(() => unggah.length === 1, 'unggahan tidak mulai'); await foto('tandai');
  pastikan(kirim[0].catatan === 'Beta DraftVision.' && !JSON.stringify(kirim[0]).includes(E) && !kirim[0].nama.includes('uji'), `isi kiriman keliru: ${JSON.stringify(kirim[0])}`);
  // angka yang tidak masuk akal: diberi tahu, dan usulannya tinggal diketuk
  for (const [tulis, pesan, usul] of [['-8,4', 'Draft tidak bisa minus', '8,4'], ['84', 'terlalu besar', '8,4'], ['0,1', 'terlalu kecil'], ['8.4', 'Titik dibaca sebagai desimal', '8,4'], ['8,43', 'satu angka di belakang koma', '8,4'], ['8a', 'Tulis angkanya saja']]) {
    await pg.locator('#nilai').fill(tulis); await pg.locator('#bacaNilai').filter({ hasText: pesan }).waitFor(); await foto(`nilai${tulis.replace(/\W/g, '')}`);
    if (usul) { await pg.locator('#bacaNilai [data-pakai]').click(); pastikan(await pg.locator('#nilai').inputValue() === usul, `usulan untuk ${tulis}: ${await pg.locator('#nilai').inputValue()}`); }
  }
  const diGambar = (x, y, geser = 0) => pg.evaluate(([a, b, g]) => { const c = document.querySelector('#c').getBoundingClientRect(); const s = c.height / 832; return [c.left + (c.width - 464 * s) / 2 + a * s + g, c.top + b * s]; }, [x, y, geser]);
  const tandaiDi = async ([nilai, x, y]) => { await pg.locator('#nilai').fill(nilai); await pg.mouse.click(...await diGambar(x, y)); };
  for (const t of TITIK) await tandaiDi(t);
  // tanda di tengah dipilih lewat labelnya lalu dihapus, tanpa menghapus yang ditandai sesudahnya
  if (!process.env.TITIK_UJI) {
    const tombol = pg.locator('[data-a=hapus]'); const label = async ([, x, y]) => pg.mouse.click(...await diGambar(x, y, -34)); const [, TENGAH] = TITIK;
    const isiTombol = async (v) => pastikan((await tombol.innerText()).trim() === `Hapus ${v} m`, `tombol hapus: ${await tombol.innerText()}, seharusnya ${v}`);
    await isiTombol('8,0'); await label(TENGAH); await pg.getByText('8,2 m dipilih').waitFor(); await isiTombol('8,2'); await foto('tanda-dipilih');
    await label(TENGAH); await pg.getByText('8,2 m dipilih').waitFor({ state: 'detached' }); await isiTombol('8,0');
    await label(TENGAH); await tombol.click(); await isiTombol('8,0'); pastikan(await pg.locator('#nilai').inputValue() === '8,2' && await pg.locator('.titik3 .ada').count() === 2, 'tanda tengah tidak terhapus sendiri');
    await tandaiDi(TENGAH); pastikan(await pg.locator('#nilai').inputValue() === '7,8', `usulan berikutnya sudah ditandai: ${await pg.locator('#nilai').inputValue()}`);
    // enam tanda: gambarnya tidak menerima tanda baru, tetapi labelnya tetap bisa dipilih
    for (const t of [['7,8', 230, 520], ['7,6', 230, 660], ['7,4', 230, 790]]) await tandaiDi(t);
    await pg.getByText('Enam angka sudah ditandai').waitFor(); await label(TENGAH); await isiTombol('8,2'); await foto('tanda-penuh'); await label(TENGAH);
    for (const v of ['7,4', '7,6', '7,8']) { await isiTombol(v); await tombol.click(); }
    await pg.getByText('Tiga angka sudah ditandai').waitFor();
  }
  await foto('bertanda');
  await pg.locator('[data-a=baca]').click();
  await pg.getByText('Menunggu video terkirim').waitFor({ timeout: 90000 }); await foto('menunggu');
  pastikan(!/Draft \d|belum terbaca|tidak jelas/i.test(await pg.locator('#isi').innerText()), 'hasil bocor sebelum video terkirim');
  tahan = false; lepas();
  await pg.waitForFunction(() => ['hasil', 'tolak'].includes(document.body.className)); await foto('hasil'); const TERBACA = await pg.evaluate(() => document.body.className === 'hasil');
  if (process.env.SIMPAN_LAYAR && await pg.locator('#kendali').isVisible()) { await pg.waitForTimeout(6000); for (let i = 0; i < 5; i++) { await pg.waitForTimeout(700); await pg.screenshot({ path: `${process.env.SIMPAN_LAYAR}/beta-tengah${i}.png` }); } await pg.waitForFunction(() => ['selesai', 'jeda'].includes(document.querySelector('#kendali').dataset.gerak), null, { timeout: 60000 }).catch(() => {}); await pg.screenshot({ path: `${process.env.SIMPAN_LAYAR}/beta-akhir.png` }); }
  pastikan(kirim.at(-1).aksi === 'selesai' && await pg.locator('#kiriman').isHidden() === TERBACA, 'kiriman tidak ditutup');
  // kapal, perusahaan, dan waktunya tampil di hasilnya, tetapi tidak ada di satu pun yang dikirim
  pastikan(!/Contoh|08:30|08\.30/.test(JSON.stringify(kirim)), `data kapal ikut terkirim: ${JSON.stringify(kirim)}`);
  if (TERBACA) {
    pastikan((await pg.locator('#identitas').innerText()).includes(KAPAL) && (await pg.locator('#identitas').innerText()).includes(PT), 'kapal dan perusahaan tidak tampil di hasil');
    const g = pg.waitForEvent('download'); await pg.locator('[data-a=bagikan]').click(); pastikan(/^Draft MV Contoh Bahari .*\.png$/.test((await g).suggestedFilename()), `nama gambar bacaan keliru: ${(await g).suggestedFilename()}`);
    if (process.env.SIMPAN_LAYAR) await (await g).saveAs(`${process.env.SIMPAN_LAYAR}/beta-bagikan-bacaan.png`);
  }
  // video yang sama tidak dikirim dua kali
  if (await pg.locator('.bilah [data-a=baru]').count()) { await pg.locator('.bilah [data-a=baru]').click(); await pg.locator('[data-a=keluar]').click(); } else await pg.locator('#isi [data-a=baru]').first().click();
  await pg.getByText('Rekam atau pilih video').waitFor(); await pg.setInputFiles('input[type=file]:not([capture])', VIDEO); await pg.locator('#nilai').waitFor();
  pastikan(unggah.length === 1, 'video yang sama dikirim lagi');
  // bacaan yang disimpan hanya ada di perangkat: keluar akun memperingatkan dulu, dan memeriksanya tidak membuat database baru
  const ada = (h) => h.evaluate(() => import('/js/beta-tanda.js').then((m) => m.adaBacaanBeta()));
  pastikan(!await ada(tamu) && !await tamu.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'draftvision-beta')), 'memeriksa bacaan membuat database baru');
  await pg.evaluate(() => window.SimpanBacaan.simpan({ tgl: '2027-01-01' }, null)); pastikan(await ada(pg), 'bacaan tersimpan tidak terlihat');
  await pg.evaluate(() => window.SimpanBacaan.simpan({ v: 2, batas: [[7, 39, 1], [39, 70, 1]], tgl: '2027-01-01T05:00:00.000Z', draft: 7.4208, galat: 0.15, singkat: true, penyebab: '', ombak: 3, hz: 10, z: Array.from({ length: 90 }, (_, i) => Math.round(74200 + 3000 * Math.sin(i / 5))), letak: 'tengahKi', kapal: '<i>Kapal</i>', perusahaan: 'PT Contoh Sejahtera', waktu: '2027-01-01T13:05', catatan: '<i>Dermaga</i>' }, null));
  await pg.goto(`${DASAR}/index.html`); await pg.locator('#btnSetuju, .kode-pulih').first().waitFor();
  await pg.evaluate(() => { import('/js/sesi.js').then((m) => m.keluarAkun()); });
  await pg.getByText('Bacaan DraftVision Akan Hilang').waitFor(); await foto('keluar'); await pg.getByRole('button', { name: 'Batal', exact: true }).click();
  await pg.goto(`${DASAR}/draftvision.html`); await pg.getByText('Rekam atau pilih video').waitFor(); pastikan(await ada(pg), 'batal keluar menghapus bacaan');
  // bacaan yang disimpan terlihat di Laporan › Draft Survey › Draft Video, dan dibuka di atas aplikasi tanpa memuatnya ulang
  await pg.goto(`${DASAR}/index.html`); await setujuiBilaDiminta(pg); await pg.locator('.kode-pulih, #wpBaru').first().waitFor(); if (await pg.locator('.kode-pulih').count()) await simpanKode(pg); await isiAwal(pg, 'Beta Uji', '199001012010011001');
  await pg.locator('#tabbar [data-tab=data]').click(); await pg.locator('#segData [data-g=draft]').click(); await pg.locator('#segSub [data-t=bacaan]').click();
  const baris = pg.locator('#isiData .item').filter({ hasText: '7,42' }); await baris.waitFor(); await foto('daftar'); await pg.evaluate(() => { window.belumDimuatUlang = 1; });
  pastikan(/Tengah kiri/.test(await baris.innerText()) && await baris.locator('.item-title i, .it-pt i, .it-catatan i').count() === 0 && (await baris.innerText()).includes('<i>Dermaga</i>'), 'isi daftar bacaan keliru');
  await pg.locator('#q').fill('contoh sejahtera'); await baris.waitFor(); await pg.locator('#q').fill('tidak ada'); await baris.waitFor({ state: 'detached' }); await pg.locator('#q').fill(''); await baris.waitFor();
  for (const [a, nama] of [['bagi', /^Draft i Kapal i 7,42.*\.png$/], ['unduh', /\.xlsx$/]]) { const u = pg.waitForEvent('download'); await baris.locator(`[data-a=${a}]`).click(); pastikan(nama.test((await u).suggestedFilename()), `nama unduhan ${a} keliru: ${(await u).suggestedFilename()}`); }
  // dengan videonya: tombol unduh yang sama menawarkan Video atau Excel
  await pg.evaluate(async () => { const r = (await window.SimpanBacaan.daftar())[0].isi; await window.SimpanBacaan.simpan({ ...r, draft: 6.1208, z: r.z.map((v) => v - 13000), kapal: 'MV Contoh Video' }, { berkas: new Blob(['x'], { type: 'video/mp4' }), jenis: 'video/mp4', titik: [], T: [] }); });
  await pg.locator('#segSub [data-t=survei]').click(); await pg.locator('#segSub [data-t=bacaan]').click(); const berVideo = pg.locator('#isiData .item').filter({ hasText: '6,12' }); await berVideo.waitFor(); await foto('daftar-video');
  for (const [k, pola] of [['video', /^Video draft MV Contoh Video .*\.mp4$/], ['excel', /\.xlsx$/]]) { await berVideo.locator('[data-a=unduh]').click(); await pg.locator('[data-unduh]').first().waitFor(); if (k === 'video') await foto('unduh'); const u = pg.waitForEvent('download'); await pg.locator(`[data-unduh=${k}]`).click(); pastikan(pola.test((await u).suggestedFilename()), `nama unduhan ${k} keliru: ${(await u).suggestedFilename()}`); await pg.locator('[data-unduh]').first().waitFor({ state: 'detached' }); }
  await berVideo.locator('[data-a=hapus]').click(); await pg.getByText('Videonya di perangkat ini ikut terhapus').waitFor(); await pg.getByRole('button', { name: 'Hapus', exact: true }).last().click(); await berVideo.waitFor({ state: 'detached' });
  await baris.locator('[data-a=ubah]').click(); await pg.locator('#bv-kapal').fill('MV Contoh Bahari'); await foto('ubah'); await pg.locator('#bvSimpan').click(); await baris.filter({ hasText: 'MV Contoh Bahari' }).waitFor();
  const dv = pg.frameLocator('.lihat-lapis iframe'); const tertutup = () => pg.locator('.lihat-lapis').waitFor({ state: 'detached' });
  await baris.locator('[data-a=buka]').click(); await dv.locator('body.bacaan').waitFor(); pastikan(pg.context().pages().length === 1, 'DraftVision terbuka di tab baru');
  await dv.locator('#balik').click(); await tertutup(); await baris.waitFor();
  await baris.locator('[data-a=buka]').click(); await dv.locator('body.bacaan').waitFor(); await pg.goBack(); await tertutup(); await baris.waitFor();
  // dari kartu di Draft Survey: Kembali HP menutup kartu beta dulu, baru halamannya
  await pg.evaluate(() => import('/js/lembar.js').then((m) => m.bukaLihat('draftvision.html'))); await dv.getByText('Rekam atau pilih video').waitFor(); await dv.locator('[data-a=kartu]').click(); await dv.locator('#cobaBeta').waitFor();
  await pg.goBack(); await dv.getByText('Rekam atau pilih video').waitFor(); await pg.goBack(); await tertutup();
  // Bacaan tersimpan di layar pertama: menutup DraftVision beserta lembar di bawahnya, lalu membuka Laporan di daftarnya
  await pg.evaluate(async () => { const l = await import('/js/lembar.js'); await (await import('/js/layar.js')).go('draft'); l.sheet({ title: 'Lembar uji', body: '' }); l.bukaLihat('draftvision.html'); });
  await dv.getByText('1 bacaan di Laporan').waitFor(); await dv.locator('[data-a=laporan]').click(); await tertutup(); await baris.waitFor();
  pastikan(await pg.evaluate(() => !document.querySelector('#sheet-root').children.length), 'lembar lama menutupi Laporan');
  pastikan(await pg.evaluate(() => window.belumDimuatUlang === 1), 'aplikasi dimuat ulang saat DraftVision ditutup');
  const idBacaan = await baris.getAttribute('data-id'); await pg.goto(`${DASAR}/draftvision.html#bacaan=${idBacaan}`); await pg.waitForFunction(() => document.body.className === 'bacaan'); await foto('bacaan');
  await pg.goto(`${DASAR}/draftvision.html`); await pg.locator('[data-a=laporan]').waitFor(); await foto('pilih-ada'); await pg.locator('[data-a=laporan]').click(); await baris.waitFor(); // dibuka di tab sendiri: aplikasinya langsung di Laporan
  await pg.evaluate(() => import('/js/layar.js').then((m) => m.go('hitung'))); await pg.goto(`${DASAR}/index.html`); await baris.or(pg.locator('#tabbar [data-tab=data]')).first().waitFor(); await pg.locator('#tabbar [data-tab=data]').click(); await pg.locator('#segData [data-g=draft]').click(); await pg.locator('#segSub [data-t=bacaan]').click(); await baris.waitFor();
  await baris.locator('[data-a=hapus]').click(); await pg.getByText('Hapus bacaan ini dari perangkat?').waitFor(); await foto('hapus'); await pg.getByRole('button', { name: 'Hapus', exact: true }).last().click(); await baris.waitFor({ state: 'detached' });
  await pg.goto(`${DASAR}/draftvision.html`); await pg.getByText('Rekam atau pilih video').waitFor();
  // dicabut: halaman tertutup dan kartunya dinyatakan tidak berlaku
  await daftarkan(false); await pg.reload(); await pg.getByText('Belum dibuka untuk akun ini').waitFor();
  await tamu.reload(); await tamu.getByText('Kartu sudah tidak berlaku').waitFor();
  pastikan(!belum.length, `belum diterjemahkan:\n${belum.join('\n')}`);
});

await uji('tidak ada galat JavaScript dan server asli tidak dihubungi', async () => {
  pastikan(!galat.length, galat.join('; '));
  pastikan(!bocor.length, 'mencoba menghubungi: ' + bocor.join(', ')); // sudah diblokir, tetapi tidak boleh dicoba
});

await browser.close();
server.close();
console.log(gagal ? `${gagal} uji masuk & sinkronisasi GAGAL` : `Semua ${n} uji masuk & sinkronisasi lulus`);
process.exit(gagal ? 1 : 0);
