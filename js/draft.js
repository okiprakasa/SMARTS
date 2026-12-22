// Rumus draft survey: berat muatan curah padat dari sarat (draft) kapal sebelum dan sesudah muat/bongkar.
// Urutan mengikuti praktik draught survey UN/ECE: sarat di garis tegak lurus → quarter mean → displacement dari tabel hidrostatik
// → koreksi trim pertama & kedua → koreksi density air → dikurangi ballast, air tawar, bahan bakar, dan lainnya.
// Tanda: trim plus = buritan lebih dalam; LCF plus = di belakang tengah kapal (ke arah buritan).
import { isNum, round } from './util.js';

export const SARAT = ['haluanKi', 'haluanKa', 'tengahKi', 'tengahKa', 'buritanKi', 'buritanKa'];
const TABEL = [['disp', 'Displacement'], ['tpc', 'TPC'], ['lcf', 'LCF'], ['dmtc', 'Selisih MTC'], ['rho', 'Density air']];
const KURANG = ['ballast', 'airTawar', 'bahanBakar', 'lain'];
const nol = (v) => (isNum(v) ? v : 0);

/** Sarat rata-rata satu kondisi. k = angka (bukan teks); kapal = { lbp, jarakH, jarakT, jarakB } dalam meter. */
export function hitungSarat(k, kapal) {
  if (!SARAT.every((x) => isNum(k[x]))) return null;
  const H = (k.haluanKi + k.haluanKa) / 2; const T = (k.tengahKi + k.tengahKa) / 2; const B = (k.buritanKi + k.buritanKa) / 2;
  const dH = nol(kapal.jarakH); const dT = nol(kapal.jarakT); const dB = nol(kapal.jarakB);
  // jarak angka sarat ke garis tegak lurus. Plus: angka haluan di belakang FP, tengah di belakang midship, buritan di depan AP
  const antar = kapal.lbp - dH - dB;
  const miring = (dH || dT || dB) && antar > 0 ? (B - H) / antar : 0;
  const h = round(H - miring * dH, 4); const t = round(T - miring * dT, 4); const b = round(B + miring * dB, 4);
  return { h, t, b, trim: round(b - h, 4), qm: round((h + b + 6 * t) / 8, 4) };
}

/** Satu kondisi (awal atau akhir). Hasil: tiap tahap, err[], ok. */
export function hitungKondisi(k, kapal) {
  const err = [];
  if (!(kapal.lbp > 0)) err.push('LBP belum diisi');
  if (!SARAT.every((x) => isNum(k[x]))) err.push('Enam bacaan sarat belum lengkap');
  else if (SARAT.some((x) => k[x] < 0)) err.push('Sarat tidak boleh negatif');
  for (const [x, l] of TABEL) if (!isNum(k[x])) err.push(`${l} belum diisi`);
  for (const [x, l] of [['disp', 'Displacement'], ['tpc', 'TPC'], ['rho', 'Density air']]) if (isNum(k[x]) && k[x] <= 0) err.push(`${l} harus lebih dari 0`);
  if (isNum(k.dmtc) && k.dmtc < 0) err.push('Selisih MTC tidak boleh negatif');
  if (KURANG.some((x) => k[x] < 0)) err.push('Berat pengurang tidak boleh negatif');
  const rhoTabel = isNum(kapal.rhoTabel) ? kapal.rhoTabel : 1.025;
  if (!(rhoTabel > 0)) err.push('Density tabel harus lebih dari 0');
  const r = { err, warn: [], ok: false, sarat: kapal.lbp > 0 ? hitungSarat(k, kapal) : null };
  if (isNum(k.rho) && k.rho > 0 && (k.rho < 0.99 || k.rho > 1.04)) r.warn.push('Density air umumnya 0,995 sampai 1,030. Periksa lagi hidrometernya.');
  if (r.sarat && Math.abs(k.haluanKi - k.haluanKa) + Math.abs(k.tengahKi - k.tengahKa) + Math.abs(k.buritanKi - k.buritanKa) > 1.5) r.warn.push('Selisih sarat kiri dan kanan besar. Periksa kemiringan kapal atau bacaannya.');
  if (err.length || !r.sarat) return r;
  const { trim } = r.sarat;
  r.koreksi1 = round((trim * k.lcf * k.tpc * 100) / kapal.lbp, 3);
  r.koreksi2 = round((trim * trim * 50 * k.dmtc) / kapal.lbp, 3);
  r.dispTrim = round(k.disp + r.koreksi1 + r.koreksi2, 3);
  r.dispAir = round((r.dispTrim * k.rho) / rhoTabel, 3);
  r.pengurang = round(KURANG.reduce((a, x) => a + nol(k[x]), 0), 3);
  r.bersih = round(r.dispAir - r.pengurang, 3);
  r.rhoTabel = rhoTabel;
  if (r.bersih <= 0) err.push('Displacement bersih tidak lebih dari 0. Periksa lagi datanya.');
  r.ok = !err.length;
  return r;
}

/** Muatan = selisih displacement bersih. arah: 'muat' (akhir − awal) atau 'bongkar' (awal − akhir). Konstanta dari kondisi kosong. */
export function hitungDraft({ arah, kapal, awal, akhir }) {
  const a = hitungKondisi(awal, kapal); const b = hitungKondisi(akhir, kapal);
  const r = { awal: a, akhir: b, ok: false, err: [], warn: [], muatan: NaN, konstanta: NaN };
  const kosong = arah === 'bongkar' ? b : a;
  if (kosong.ok && isNum(kapal.lightship)) r.konstanta = round(kosong.bersih - kapal.lightship, 3);
  if (!a.ok || !b.ok) return r;
  if (awal.waktu && akhir.waktu && akhir.waktu < awal.waktu) r.warn.push('Waktu akhir lebih dulu dari waktu awal. Periksa lagi.');
  r.muatan = round(arah === 'bongkar' ? a.bersih - b.bersih : b.bersih - a.bersih, 3);
  if (r.muatan <= 0) r.err.push(arah === 'bongkar' ? 'Muatan tidak lebih dari 0. Pastikan kondisi awal adalah sebelum bongkar.' : 'Muatan tidak lebih dari 0. Pastikan kondisi awal adalah sebelum muat.');
  r.ok = !r.err.length;
  return r;
}
