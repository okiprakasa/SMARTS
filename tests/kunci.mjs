// Uji js/kunci.js (kunci data, kode pemulihan, cadangan berpassword) tanpa browser. Jalankan: node tests/kunci.mjs
import * as K from '../js/kunci.js';

let gagal = 0;
const uji = async (nama, fn) => { try { await fn(); console.log(`  ✓ ${nama}`); } catch (e) { gagal++; console.log(`  ✗ ${nama}\n      ${e.message}`); } };
const pastikan = (ya, pesan) => { if (!ya) throw new Error(pesan); };
const ditolak = async (p, pesan) => { let ok = false; try { await p; } catch { ok = true; } pastikan(ok, pesan); };
const SANDI = 'Sandi#Uji2026';
const k = await K.kunciBaru();
const kode = K.kodeBaru();
const dok = { id: k.id, p: [await K.bungkus(k, SANDI)], r: await K.bungkusKode(k, kode) };

await uji('password membuka kunci yang sama, password lain ditolak', async () => {
  pastikan((await K.bukaDenganSandi(dok, SANDI))?.mentah === k.mentah, 'password benar tidak membuka');
  pastikan(await K.bukaDenganSandi(dok, SANDI + 'x') === null, 'password salah membuka');
});
await uji('kode pemulihan: huruf kecil, spasi, dan tanpa tanda hubung diterima; satu huruf salah ditolak', async () => {
  pastikan(/^([A-HJ-NP-Z2-9]{4}-){5}[A-HJ-NP-Z2-9]{4}$/.test(kode), `bentuk kode: ${kode}`);
  for (const t of [kode, kode.toLowerCase(), kode.replaceAll('-', ' '), kode.replaceAll('-', '')]) pastikan(K.sepertiKode(t) && (await K.bukaDenganKode(dok, t))?.mentah === k.mentah, `ditolak: ${t}`);
  const salah = (kode[0] === 'A' ? 'B' : 'A') + kode.slice(1);
  pastikan(await K.bukaDenganKode(dok, salah) === null, 'kode salah membuka');
  pastikan(!K.sepertiKode(SANDI), 'password dikira kode');
  pastikan(new Set(Array.from({ length: 200 }, K.kodeBaru)).size === 200, 'kode berulang');
});
await uji('selama ganti password, password lama dan baru sama-sama membuka', async () => {
  const dua = { ...dok, p: [...dok.p, await K.bungkus(k, 'Baru#Uji2027')] };
  for (const s of [SANDI, 'Baru#Uji2027']) pastikan((await K.bukaDenganSandi(dua, s))?.mentah === k.mentah, `ditolak: ${s}`);
});
await uji('rekaman: isinya tidak terbaca di server, kembali utuh, dan sidiknya selalu berbeda', async () => {
  const isi = JSON.stringify({ id: 's1', nama: 'PT Uji Coba 测试', nip: '199001012010011001' });
  const aad = K.aadRekaman('u1', 'sounding/s1', 5);
  const [a, b] = [await K.kunciTeks(k, isi, aad), await K.kunciTeks(k, isi, aad)];
  pastikan(K.terkunci(a) && !K.terkunci(isi) && a !== b, 'bentuk isi terkunci');
  pastikan(!a.includes('Uji') && !atob(a.split('.')[2]).includes('19900101'), 'isi masih terbaca');
  pastikan(await K.bukaTeks(k, a, aad) === isi, 'isi berubah');
});
await uji('rekaman yang dipindah, diputar mundur, diubah, atau berkunci lain ditolak', async () => {
  const j = await K.kunciTeks(k, '{}', K.aadRekaman('u1', 'sounding/s1', 5));
  for (const [u, l, t] of [['u2', 'sounding/s1', 5], ['u1', 'sounding/s2', 5], ['u1', 'laporan/s1', 5], ['u1', 'sounding/s1', 6]]) await ditolak(K.bukaTeks(k, j, K.aadRekaman(u, l, t)), `diterima: ${u} ${l} ${t}`);
  const rusak = j.slice(0, -6) + (j.at(-6) === 'A' ? 'B' : 'A') + j.slice(-5);
  await ditolak(K.bukaTeks(k, rusak, K.aadRekaman('u1', 'sounding/s1', 5)), 'isi rusak diterima');
  await ditolak(K.bukaTeks(await K.kunciBaru(), j, K.aadRekaman('u1', 'sounding/s1', 5)), 'kunci lain diterima');
  await ditolak(K.bukaTeks(null, j, ''), 'tanpa kunci diterima');
});
await uji('tabel tangki yang sangat besar dimampatkan sehingga tetap di bawah batas server', async () => {
  const isi = JSON.stringify(Array.from({ length: 42000 }, (_, i) => [i, 1000 + i * 3.217]));
  pastikan(isi.length > K.BATAS_MAMPAT && isi.length < 900000, `contoh ${isi.length} huruf`);
  const j = await K.kunciTeks(k, isi, 'a');
  pastikan(j.startsWith('E2.') && K.terkunci(j) && j.length < 900000, `terkirim ${j.length} huruf`);
  pastikan(await K.bukaTeks(k, j, 'a') === isi, 'isi berubah');
  await ditolak(K.bukaTeks(k, j.replace('E2', 'E1'), 'a'), 'jenis yang diganti diterima');
});
await uji('cadangan berpassword: isi kembali utuh, password salah = null, tidak ada nama di berkasnya', async () => {
  const json = { app: 'sounding-calculator-pwa', versi: 2, dibuat: '2026-12-26T00:00:00Z', data: { perusahaan: [{ id: 'p1', nama: 'PT Rahasia', npwp: '012345678901234' }] } };
  const b = JSON.parse(JSON.stringify(await K.kunciBerkas(json, 'Cadangan1')));
  pastikan(!JSON.stringify(b).includes('Rahasia') && !b.data, 'isi terbaca di berkas');
  pastikan(JSON.stringify(await K.bukaBerkas(b, 'Cadangan1')) === JSON.stringify(json), 'isi berubah');
  pastikan(await K.bukaBerkas(b, 'cadangan1') === null, 'password salah membuka');
  pastikan(await K.bukaBerkas({ terkunci: { ...b.terkunci, i: 9e12 } }, 'Cadangan1') === null, 'putaran berlebihan dijalankan');
});
console.log(gagal ? `\n${gagal} uji GAGAL` : '\nSemua uji kunci lulus');
process.exit(gagal ? 1 : 0);
