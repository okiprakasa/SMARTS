// Uji js/kunci.js (kunci data, kode pemulihan, cadangan berpassword) tanpa browser. Jalankan: node tests/kunci.mjs
import { KATA } from '../js/kata-pulih.js';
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
await uji('kode pemulihan: 8 kata; huruf besar, spasi ganda, dan tanda hubung diterima; salah kata atau urutan ditolak', async () => {
  const kata = kode.split(' ');
  pastikan(kata.length === 8 && kata.every((x) => KATA.includes(x)), `bentuk kode: ${kode}`);
  pastikan(dok.r.i === K.PUTARAN_SANDI, `putaran kode: ${dok.r.i}`);
  for (const t of [kode, kode.toUpperCase(), ` ${kata.join('  ')}\n`, kata.join('-'), kata.join(', ')]) pastikan(K.sepertiKode(t) && (await K.bukaDenganKode(dok, t))?.mentah === k.mentah, `ditolak: ${t}`);
  const lain = KATA.find((x) => x !== kata[0]);
  pastikan(await K.bukaDenganKode(dok, [lain, ...kata.slice(1)].join(' ')) === null, 'kata salah membuka');
  const beda = kata.findIndex((x) => x !== kata[0]);
  const tukar = [...kata]; [tukar[0], tukar[beda]] = [tukar[beda], tukar[0]];
  pastikan(await K.bukaDenganKode(dok, tukar.join(' ')) === null, 'urutan tertukar membuka');
  pastikan(!K.sepertiKode(SANDI) && !K.sepertiKode(kata.slice(1).join(' ')), 'bukan kode dikira kode');
  pastikan(new Set(Array.from({ length: 200 }, K.kodeBaru)).size === 200, 'kode berulang');
});
await uji('kode pemulihan lama (24 huruf, 10.000 putaran) tetap membuka kunci', async () => {
  const lama = 'K7QM-2XRD-9PLA-VN4C-TB6W-HE3Y';
  const d = { ...dok, r: await K.bungkus(k, lama.replaceAll('-', ''), 10000) }; // seperti yang dibuat v4.13.0–v4.17.6
  for (const t of [lama, lama.toLowerCase(), lama.replaceAll('-', ' '), lama.replaceAll('-', '')]) pastikan(K.sepertiKode(t) && (await K.bukaDenganKode(d, t))?.mentah === k.mentah, `ditolak: ${t}`);
  pastikan(await K.bukaDenganKode(d, 'A' + lama.slice(1)) === null, 'kode salah membuka');
});
await uji('kode dibaca dari file yang diunduh, dari catatan biasa, dan ditolak bila tidak ada', async () => {
  const lama = 'K7QM-2XRD-9PLA-VN4C-TB6W-HE3Y';
  const file = (x) => `KODE PEMULIHAN SMARTS\n\nAkun : uji@contoh.id\nKode : ${x}\nDibuat: 2026-12-27\n\nKode ini membuka data Anda bila password lupa.\n`;
  for (const x of [kode, lama]) for (const t of [file(x), file(x).replaceAll('\n', '\r\n'), `\uFEFF${file(x)}`, x, `catatan\n${x}\n`]) pastikan(K.kodeDariTeks(t) === x, `tidak terbaca: ${JSON.stringify(t)} -> ${K.kodeDariTeks(t)}`);
  pastikan(K.rapikanKode(K.kodeDariTeks(kode.replaceAll(' ', '\n'))) === kode, 'satu kata per baris tidak terbaca');
  for (const t of ['', 'Kode : ', file('kapal melati'), '{"app":"sounding-calculator-pwa"}']) pastikan(K.kodeDariTeks(t) === '', `dikira kode: ${t}`);
});
await uji('daftar kata: tepat 2.048, tidak ganda, 4-8 huruf kecil; saran dan tanda salah eja benar', async () => {
  pastikan(KATA.length === 2048 && new Set(KATA).size === 2048, `jumlah kata: ${KATA.length}`);
  pastikan(KATA.every((x) => /^[a-z]{4,8}$/.test(x)), `bentuk kata: ${KATA.filter((x) => !/^[a-z]{4,8}$/.test(x))}`);
  const s = K.bantuKode('kapal mel');
  pastikan(s.saran.includes('melati') && s.saran.length <= 4 && !s.asing.length, `saran: ${JSON.stringify(s)}`);
  pastikan(K.bantuKode('kapal melatu ').asing.join() === 'melatu', 'salah eja tidak ditandai');
  for (const t of ['', 'Sandi#Uji2026', 'rahasiaku sekali ', 'K7QM-2XRD']) pastikan(!K.bantuKode(t).asing.length, `password atau kode lama ditandai: ${t}`);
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
  // potongannya panjang: tiga huruf seperti "Uji" sesekali muncul kebetulan di base64
  const terbaca = [a, ...a.split('.').map((x) => Buffer.from(x, 'base64').toString('utf8'))];
  for (const p of ['Uji Coba', '19900101', '"nama"', '测试']) pastikan(!terbaca.some((x) => x.includes(p)), `isi masih terbaca: ${p}`);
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
