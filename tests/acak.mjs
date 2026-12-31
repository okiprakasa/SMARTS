// Uji hitungan dengan angka acak, tanpa browser: hasil js/calc.js dan js/draft.js harus sama persis dengan rumus acuan di acuan.mjs.
//   node tests/acak.mjs                 benih tetap ditambah benih hari ini, jadi setiap hari angkanya berbeda
//   BENIH=20261231 node tests/acak.mjs  ulangi benih yang disebut saat gagal
import { acuanDraft, acuanSounding, buatKasus } from './acuan.mjs';
import { hitung } from '../js/calc.js';
import { hitungDraft } from '../js/draft.js';

const PUTARAN = 10; // per benih: 700 sounding dan 400 draft survey setiap putaran
const hariIni = Number(new Date().toISOString().slice(0, 10).replaceAll('-', ''));
const benih = process.env.BENIH ? [Number(process.env.BENIH)] : [20261223, ...Array.from({ length: PUTARAN }, (_, i) => hariIni * 100 + i)];
const ang = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(Number) : typeof v === 'string' && /^-?[\d.]+$/.test(v) ? Number(v) : v]));
let gagal = 0; const jumlah = { sounding: 0, draft: 0 };
function cocok(jenis, b, n, isian, didapat, acuan, err) {
  jumlah[jenis]++;
  const x = Object.entries(acuan).find(([k, v]) => didapat[k] !== v);
  if (!x) return;
  if (++gagal <= 5) console.log(`  ✗ ${jenis} ${n}, BENIH=${b}: ${x[0]} = ${didapat[x[0]]}, acuan ${x[1]}${err?.length ? ` (${err[0]})` : ''}\n      ${JSON.stringify(isian)}`);
}
for (const b of benih) {
  const k = buatKasus({ trim: true, ullage: true, vcf: true, draft: true, tongkang: true, list: true }, b);
  k.sounding.forEach((i, n) => { const h = hitung(ang(i), { desFaktor: 5 }); cocok('sounding', b, n, i, h, acuanSounding(i), h.err); });
  k.draft.forEach((i, n) => {
    const h = hitungDraft({ arah: i.arah, kapal: ang(i.kapal), awal: ang(i.awal), akhir: ang(i.akhir) });
    cocok('draft', b, n, i, { qmAwal: h.awal.sarat?.qm, k1Awal: h.awal.koreksi1, k2Awal: h.awal.koreksi2, airAwal: h.awal.dispAir, bersihAwal: h.awal.bersih, bersihAkhir: h.akhir.bersih, muatan: h.muatan }, acuanDraft(i), h.err);
  });
}
console.log(gagal ? `\n${gagal} dari ${jumlah.sounding + jumlah.draft} hitungan berbeda dengan acuan` : `  ✓ ${jumlah.sounding} sounding dan ${jumlah.draft} draft survey sama persis dengan acuan`);
process.exit(gagal ? 1 : 0);
