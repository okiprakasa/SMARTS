// Sounding: angka tabel kalibrasi yang sedang diisi dibandingkan dengan sounding lain di tangki darat yang sama. Hanya peringatan, sebab
// yang keliru bisa yang lama, dan tabelnya bisa sudah dikalibrasi ulang. Volume yang wajar ditulis sebagai
// kisaran kasar, bukan satu angka, supaya petugas tetap membaca ulang tabelnya.
import { fmt, isNum, round, waktuPendek } from './util.js';
import { barisDariSounding } from './tabel.js';

const RENDAH = 100; // cm: di bawahnya dasar tangki belum tentu rata, atap apung bisa masih berdiri di kakinya
/** Baris pertama sebuah sounding beserta kenaikan volumenya tiap cm (NaN pada metode fraksi). */
function titik(tabel, metode, v1, v2, asal) {
  const { cm } = barisDariSounding(tabel, metode, v1, v2, NaN, asal); const k = Math.round((tabel?.cmMm ?? NaN) / 10);
  return isNum(cm[k]) ? { k, v: cm[k], s: isNum(cm[k + 1]) && cm[k + 1] > cm[k] ? cm[k + 1] - cm[k] : NaN } : null;
}

/**
 * Kalimat kisaran wajar di sekitar perkiraan, dibulatkan ke luar. Volume yang dipersoalkan tidak boleh ikut masuk kisarannya,
 * jadi kisarannya dipersempit bila perlu; kosong bila selisihnya terlalu kecil untuk ditulis kasar.
 */
function kisaran(perkiraan, toleransi, v) {
  for (const [lebar, angka] of [[Math.max(toleransi, perkiraan * 0.01), 3], [toleransi, 3], [toleransi, 4]]) {
    const a = perkiraan - lebar; const b = perkiraan + lebar;
    if (!(a > 0) || lebar < 10) continue;
    const p = 10 ** Math.max(1, Math.floor(Math.log10(b)) + 1 - angka);
    const [x, y] = [Math.floor(a / p) * p, Math.ceil(b / p) * p];
    if (x > 0 && (v < x || v > y)) return ` Wajarnya sekitar ${fmt(x, 0)} sampai ${fmt(y, 0)} L.`;
  }
  return '';
}

/**
 * @param t tangki di Data Master; c: { id, tabel, metode, v1, v2, asal, atap } isian sekarang
 * @returns pesan peringatan, kosong bila cocok atau belum ada pembandingnya
 */
export function bandingkanTangki(t, c, sounding) {
  const kini = titik(c.tabel, c.metode, c.v1, c.v2, c.asal);
  if (!t || !kini) return '';
  const lalu = sounding.filter((x) => x.id !== c.id && x.input?.objek !== 'kapal' && x.noTangki === t.nomor
    && (x.raw?.tangkiId === t.id || (t.perusahaanId && x.perusahaan?.id === t.perusahaanId)))
    .sort((a, b) => String(b.waktu).localeCompare(String(a.waktu))).slice(0, 20)
    .map((x) => ({ x, t: titik(x.hasil?.tabel, x.input?.metode, x.input?.v1, x.input?.v2, x.raw?.baris) })).filter((y) => y.t);
  const semuaS = [kini, ...lalu.map((y) => y.t)].map((x) => x.s).filter(isNum).sort((a, b) => a - b);
  const s = semuaS[Math.floor(semuaS.length / 2)]; // nilai tengah: satu salah ketik tidak menggeser perkiraannya
  const kira = (a, b) => round(a.v + (a.k === b.k ? 0 : s * (b.k - a.k)), 0);
  const jauh = Math.max(RENDAH, c.atap ? 200 : 0);
  const bisa = (a, b) => a.k === b.k || (isNum(s) && Math.min(a.k, b.k) >= jauh);
  // keliling tangki tegak berbeda paling banyak sekitar 1% antarketinggian
  const batas = (a, b) => (a.k === b.k ? 1 : s * (0.5 + 0.01 * Math.abs(b.k - a.k)) + 1);
  const cocok = (a, b) => Math.abs(b.v - kira(a, b)) <= batas(a, b);
  const wajar = (a, b) => kisaran(kira(a, b), batas(a, b), b.v);
  const ada = lalu.filter((y) => bisa(y.t, kini));
  const beda = ada.filter((y) => !cocok(y.t, kini));
  if (!beda.length) return '';
  const dukung = (y) => ada.filter((z) => z !== y && bisa(z.t, y.t) && cocok(z.t, y.t)).length;
  const sama = ada.length - beda.length;
  const y = beda.sort((a, b) => dukung(b) - dukung(a))[0];
  const L = (v) => fmt(v, 0); const m = (x) => fmt(x.k / 100, 2); const waktu = waktuPendek(y.x.waktu, y.x.tz);
  if (sama > dukung(y)) return `Angka tabel sekarang sejalan dengan sounding tangki ini yang lain, tetapi tidak dengan sounding ${waktu}. Kemungkinan sounding lama itu yang keliru. Periksa lagi volumenya, ${L(y.t.v)} L di baris ${m(y.t)} m.${wajar(kini, y.t)}`;
  const awal = `Volume ${L(kini.v)} L di baris ${m(kini)} m tidak sejalan dengan sounding ${waktu}.${wajar(y.t, kini)}`;
  if (dukung(y) > sama || kira(kini, y.t) <= 0) return `${awal} Periksa lagi baris dan jumlah digitnya. Bila tabelnya sudah dikalibrasi ulang, perbedaan ini bisa terjadi.`;
  return `${awal} Periksa lagi baris dan jumlah digitnya, juga di sounding itu (baris ${m(y.t)} m). Bila tabelnya sudah dikalibrasi ulang, perbedaan ini bisa terjadi.`;
}
