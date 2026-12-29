// Uji sakelar App Check lewat HTTP seperti panggilan aplikasi: tanpa tanda, tanda palsu, dan tanda yang diterima.
// Semua permintaan berisi data salah, jadi yang lolos App Check pun berhenti di pemeriksaan isian (tidak menyentuh Firestore/email).
// Yang diuji sakelar WAJIB_APP_CHECK seperti yang akan tayang (tanpa UJI_APP_CHECK), jadi uji ini gagal bila sakelarnya dimatikan.
// Jalankan: node uji-appcheck.js
process.env.GCLOUD_PROJECT ||= 'uji';
const { spawnSync } = require('node:child_process');
if (!process.argv[2]) {
  const hasil = ['wajib'].map((m) => spawnSync(process.execPath, [__filename, m], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', env: { ...process.env, UJI_APP_CHECK: '' } }));
  for (const h of hasil) { process.stdout.write(h.stdout.split('\n').filter((b) => /^ {2}[✓✗]/.test(b)).join('\n') + '\n'); if (h.status) process.stderr.write(h.stderr); }
  const gagal = hasil.some((h) => h.status);
  console.log(gagal ? 'uji App Check GAGAL' : 'Uji App Check fungsi lulus');
  process.exit(gagal ? 1 : 0);
}
const wajib = process.argv[2] === 'wajib';
const assert = require('node:assert/strict');
// tanda "sah" ditiru: verifikasi ke server Google diganti, yang palsu tetap ditolak
const ac = require('firebase-admin/app-check');
const tiruan = { verifyToken: async (t) => { if (t !== 'sah') throw new Error('tanda palsu'); return { appId: 'a', token: {} }; } };
Object.defineProperty(ac, 'getAppCheck', { value: () => tiruan, configurable: true });
const express = require('express');
const f = require('./index.js');
const srv = express().use(express.json()).post('/:nama', (q, r) => f[q.params.nama](q, r)).listen(0, '127.0.0.1', async () => {
  const minta = async (nama, tanda) => {
    const r = await fetch(`http://127.0.0.1:${srv.address().port}/${nama}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tanda ? { 'X-Firebase-AppCheck': tanda } : {}) }, body: JSON.stringify({ data: { email: 'bukan-email' } }) });
    return (await r.json()).error;
  };
  let gagal = 0;
  const cek = async (nama, fn, tanda, status) => {
    const e = await minta(fn, tanda);
    try { assert.equal(e?.status, status); console.log(`  ✓ ${process.argv[2]}: ${nama}`); } catch { gagal++; console.log(`  ✗ ${process.argv[2]}: ${nama} → ${JSON.stringify(e)}`); }
  };
  await cek('tanda sah diteruskan', 'kirimKodeReset', 'sah', 'INVALID_ARGUMENT');
  for (const [nama, tanda] of [['tanpa tanda', ''], ['tanda palsu', 'palsu']]) await cek(`${nama} ${wajib ? 'ditolak' : 'masih diterima'}`, 'kirimKodeReset', tanda, wajib ? 'UNAUTHENTICATED' : 'INVALID_ARGUMENT');
  if (wajib) {
    for (const fn of ['kirimKodeDinas', 'cekKodeDinas', 'cekKodeReset']) assert.equal((await minta(fn, '')).message, 'Unauthenticated', fn);
    const m = await minta('kirimMasukan', '');
    try { assert.notEqual(m.message, 'Unauthenticated'); console.log('  ✓ wajib: Lapor Bug tetap bisa dicapai tanpa tanda'); } catch { gagal++; console.log('  ✗ wajib: Lapor Bug ikut diblokir'); }
  }
  process.exit(gagal ? 1 : 0);
});
