// Tabel kalibrasi tersimpan per tangki (Data Master › Tangki). Disimpan ringkas sebagai teks di rekaman tangki agar
// ringan disinkronkan: tabel = "1234:5678901.5;1235:5683120" (baris cm : liter), fraksi = "1:421.3;2:842.6" (mm : liter).
// Baris terisi sendiri dari sounding yang disimpan, atau ditempel dari Excel. Kalkulator memakainya untuk mengisi V1/V2/fraksi.
import { parseNum, isNum } from './util.js';

const simpanan = new Map(); // teks -> Map, agar tidak diurai ulang setiap ketikan
/** Teks tersimpan -> Map(kunci angka -> liter). */
export function bacaTabel(teks) {
  if (!teks) return new Map();
  if (simpanan.has(teks)) return simpanan.get(teks);
  const m = new Map();
  for (const p of teks.split(';')) {
    const [k, v] = p.split(':').map(Number);
    if (Number.isFinite(k) && Number.isFinite(v)) m.set(k, v);
  }
  if (simpanan.size > 50) simpanan.clear();
  simpanan.set(teks, m);
  return m;
}
/** Map -> teks tersimpan, urut naik. */
export const tulisTabel = (m) => [...m].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${+v.toFixed(3)}`).join(';');

/** Ringkasan untuk kartu tangki: jumlah baris, rentang tinggi (m), jumlah fraksi. */
export function ringkasTabel(t) {
  const m = bacaTabel(t?.tabel); const f = bacaTabel(t?.fraksi);
  const k = [...m.keys()].sort((a, b) => a - b);
  return { baris: m.size, dari: k[0], sampai: k[k.length - 1], fraksi: f.size };
}

/** Baris yang volumenya tidak naik dibanding baris sebelumnya (kemungkinan salah ketik). */
export function barisJanggal(m) {
  const k = [...m.keys()].sort((a, b) => a - b);
  const salah = new Set();
  for (let i = 1; i < k.length; i++) if (m.get(k[i]) <= m.get(k[i - 1])) { salah.add(k[i]); salah.add(k[i - 1]); }
  return salah;
}

/**
 * Teks tempelan Excel / ketikan: satu baris = tinggi dan volume (dipisah tab, titik koma, atau spasi).
 * satuan = satuan kolom tinggi: 'cm', 'm', atau 'mm'. Hasil { baris: Map(cm -> liter), lewat: jumlah baris yang tidak terbaca }.
 */
export function bacaTempel(teks, satuan = 'cm') {
  const baris = new Map(); let lewat = 0;
  for (const l of String(teks).split(/\r?\n/)) {
    if (!l.trim()) continue;
    const kol = (l.includes('\t') ? l.split('\t') : l.includes(';') ? l.split(';') : l.trim().split(/\s+/)).map((x) => x.trim()).filter(Boolean);
    if (kol.length < 2) { lewat++; continue; }
    const h = parseNum(kol[0]); const v = parseNum(kol[kol.length - 1]);
    const cm = satuan === 'm' ? h * 100 : satuan === 'mm' ? h / 10 : h;
    if (!isNum(cm) || !isNum(v) || v < 0 || Math.abs(cm - Math.round(cm)) > 1e-6) { lewat++; continue; } // judul kolom, baris kosong, bukan baris cm
    baris.set(Math.round(cm), v);
  }
  return { baris, lewat };
}
/** Tebak satuan kolom tinggi dari angka-angkanya: ada desimal & kecil = meter, kelipatan 10 & besar = mm. */
export function tebakSatuan(teks) {
  const h = String(teks).split(/\r?\n/).map((l) => parseNum((l.includes('\t') ? l.split('\t') : l.trim().split(/[;\s]+/))[0])).filter(isNum);
  if (!h.length) return 'cm';
  if (h.every((x) => x < 40) && h.some((x) => !Number.isInteger(x))) return 'm';
  if (h.length > 2 && h.every((x) => x % 10 === 0) && Math.max(...h) > 3000) return 'mm';
  return 'cm';
}

/** Baris yang ditunjuk tinggi cairan untuk tiap kolom angka (mm): baris cm untuk V1 dan V2, sisa mm untuk fraksi. */
export const barisKolom = (tb) => (tb ? { v1: tb.cmMm, v2: tb.nextCmMm, vFraksi: tb.sisaMm } : {});
/**
 * Kolom yang angkanya diketik untuk baris atau tangki lain daripada yang sekarang: [{ k, lama, kini, tangki }] (mm; tangki = nomor tangki asal).
 * c.baris mencatat baris saat angkanya diketik, dan c.baris.tangki asal angka yang tertinggal saat tangki diganti;
 * tanpa catatan itu kolomnya tidak ditandai.
 */
export function kolomBarisLama(c, tb) {
  const kini = barisKolom(tb);
  return (c.metode === 'fraksi' ? (tb?.sisaMm === 0 ? ['v1'] : ['v1', 'vFraksi']) : ['v1', 'v2'])
    .map((k) => ({ k, lama: c.baris?.[k], kini: kini[k], tangki: (c.tangkiId && c.baris?.tangki?.[k]?.nomor) || '' }))
    .filter((x) => isNum(parseNum(c[x.k])) && (x.tangki || (tb && isNum(x.lama) && x.lama !== x.kini)));
}
/**
 * Baris yang dipakai satu sounding: { cm: {cm: liter}, fraksi: {mm: liter} }. tb = infoTabel; input dalam angka.
 * Fraksi hanya untuk sisa mm bulat 1–9.
 */
export function barisDariSounding(tb, metode, v1, v2, vf, asal) {
  const cm = {}; const fraksi = {};
  if (!tb) return { cm, fraksi };
  const k = Math.round(tb.cmMm / 10); const kini = barisKolom(tb);
  const cocok = (kolom) => !asal?.tangki?.[kolom] && (asal?.[kolom] ?? kini[kolom]) === kini[kolom]; // angka dari baris atau tangki lain tidak dicatat ke baris ini
  if (cocok('v1') && isNum(v1) && v1 > 0) cm[k] = v1;
  if (cocok('v2') && metode !== 'fraksi' && isNum(v2) && v2 > 0) cm[k + 1] = v2;
  if (cocok('vFraksi') && metode === 'fraksi' && isNum(vf) && vf > 0 && Number.isInteger(tb.sisaMm) && tb.sisaMm > 0) fraksi[tb.sisaMm] = vf;
  return { cm, fraksi };
}
/** Gabungkan baris baru ke tabel tangki; baris yang sudah ada tidak ditimpa. Mengembalikan rekaman baru, atau null bila tidak ada yang bertambah. */
export function pelajari(t, { cm, fraksi }) {
  const m = new Map(bacaTabel(t.tabel)); const f = new Map(bacaTabel(t.fraksi));
  let n = 0;
  for (const [k, v] of Object.entries(cm)) if (!m.has(+k)) { m.set(+k, v); n++; }
  for (const [k, v] of Object.entries(fraksi)) if (!f.has(+k)) { f.set(+k, v); n++; }
  return n ? { ...t, tabel: tulisTabel(m), fraksi: tulisTabel(f) } : null;
}
