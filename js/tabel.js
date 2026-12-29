// Tabel kalibrasi tersimpan per tangki (Data Master › Tangki). Disimpan ringkas sebagai teks di rekaman tangki agar
// ringan disinkronkan: tabel = "1234:5678901.5;1235:5683120" (baris cm : liter), fraksi = "1:421.3;2:842.6" (mm : liter).
// Baris terisi sendiri dari sounding yang disimpan, atau ditempel dari Excel. Kalkulator memakainya untuk mengisi V1/V2/fraksi.
import { parseNum, isNum, round } from './util.js';
import { tampakRibuan } from './bantuan.js';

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

/** Satu baris berkas CSV -> sel-selnya; pemisah di dalam tanda kutip tidak ikut memotong. */
function potong(l, pemisah) {
  if (!l.includes('"')) return l.split(pemisah);
  const sel = ['']; let kutip = false;
  for (let i = 0; i < l.length; i++) {
    if (l[i] === '"' && kutip && l[i + 1] === '"') { sel[sel.length - 1] += '"'; i++; } else if (l[i] === '"') kutip = !kutip;
    else if (l[i] === pemisah && !kutip) sel.push('');
    else sel[sel.length - 1] += l[i];
  }
  return sel;
}
/**
 * Teks tempelan atau isi CSV -> baris-baris sel (pemisah: tab, titik koma, atau spasi). Kolom tanpa satu angka pun (kosong, atau hanya judul) dibuang.
 * Koma hanya dianggap pemisah bila judulnya dipisah koma atau angkanya diberi tanda kutip, sebab "12,34" lebih sering berarti desimal.
 */
export function selTempel(teks) {
  const garis = String(teks).split(/\r?\n/).filter((l) => l.trim());
  const koma = garis.length > 1 && !garis.some((l) => /[\t;]/.test(l)) && (/^[^\d,]*[^\d\s,.-][^\d,]*,\S/.test(garis[0]) || garis.every((l) => /^\s*".*",/.test(l)));
  const sel = garis.map((l) => (l.includes('\t') ? potong(l, '\t') : l.includes(';') ? potong(l, ';') : koma ? potong(l, ',') : l.trim().split(/\s+/))
    .map((x) => (/^\d{1,3}(,\d{3}){2,}$/.test(x.trim()) ? x.replace(/,/g, '') : x).trim())); // "5,678,901" dari Excel berbahasa Inggris
  const isi = Array.from({ length: sel.reduce((n, x) => Math.max(n, x.length), 0) }, (_, i) => i).filter((i) => sel.some((x) => isNum(parseNum(x[i]))));
  return sel.map((x) => isi.map((i) => x[i] || ''));
}
const keCm = (h, satuan) => (satuan === 'm' ? h * 100 : satuan === 'mm' ? h / 10 : h);

/**
 * Tabel tempelan: kolom pertama tinggi, satu kolom lain volume. satuan = satuan kolom tinggi: 'cm', 'm', atau 'mm'.
 * Bila kolom angkanya lebih dari satu (mis. satu kolom per trim), pilih = nomor kolom volumenya; sebelum dipilih tidak ada baris yang terbaca.
 * Hasil { baris: Map(cm -> liter), lewat, sebab: { bukan, cm, minus }, kolom: [{ i, judul, contoh }], perluPilih, ribuan: contoh angka yang pemisahnya meragukan }.
 */
export function bacaTempel(teks, satuan = 'cm', pilih = null) {
  const sel = selTempel(teks); const lebar = sel[0]?.length || 0;
  const data = sel.filter((x) => isNum(parseNum(x[0])));
  const awal = sel.indexOf(data[0]);
  // judul yang dipisah spasi hanya dipakai bila jumlah katanya pas, sebab "Tinggi cairan" terpotong menjadi dua kolom
  const terisi = (x) => x.filter(Boolean).length;
  const judul = awal > 0 ? sel.slice(0, awal).filter((x) => terisi(x) > 1 && (/[\t;,]/.test(teks.split(/\r?\n/).find((l) => l.trim())) || terisi(x) === terisi(data[0]))).at(-1) : null;
  const kolom = [];
  for (let i = 1; i < lebar; i++) {
    const angka = data.map((x) => x[i]).filter((v) => isNum(parseNum(v)));
    if (angka.length) kolom.push({ i, judul: judul?.[i] || '', contoh: angka.slice(0, 3) });
  }
  const dipakai = kolom.length === 1 ? kolom[0] : kolom.find((k) => k.i === pilih);
  const hasil = { baris: new Map(), lewat: 0, sebab: { bukan: 0, cm: 0, minus: 0 }, kolom, perluPilih: kolom.length > 1 && !dipakai, ribuan: '' };
  if (hasil.perluPilih) return hasil;
  const kutip = String(teks).includes('"'); // CSV dengan "5,000": bisa lima ribu, bisa lima koma nol
  for (const x of sel) {
    const v = dipakai ? parseNum(x[dipakai.i]) : NaN; const cm = keCm(parseNum(x[0]), satuan);
    const sebab = !isNum(cm) || !isNum(v) ? 'bukan' : v < 0 ? 'minus' : Math.abs(cm - Math.round(cm)) > 1e-6 ? 'cm' : '';
    if (sebab) { hasil.sebab[sebab]++; hasil.lewat++; continue; }
    if (!hasil.ribuan && (tampakRibuan(x[dipakai.i]) || (kutip && /^[1-9]\d{0,2},\d{3}$/.test(x[dipakai.i])))) hasil.ribuan = x[dipakai.i];
    hasil.baris.set(Math.round(cm), v);
  }
  return hasil;
}
/** Tebak satuan kolom tinggi dari angka-angkanya: ada desimal & kecil = meter, kelipatan 10 & besar = mm. */
export function tebakSatuan(teks) {
  const h = selTempel(teks).map((x) => parseNum(x[0])).filter(isNum);
  if (!h.length) return 'cm';
  if (h.every((x) => x < 40) && h.some((x) => !Number.isInteger(x))) return 'm';
  if (h.length > 2 && h.every((x) => x % 10 === 0) && Math.max(...h) > 3000) return 'mm';
  return 'cm';
}

// ---- tabel koreksi trim tangki kapal: { trim: [m, naik], baris: [[tinggi mm, koreksi mm per trim], ...] }
/** Nomor tangki kapal sebagai kunci simpanan: "wbt  1p" sama dengan "WBT 1P". */
export const kunciTangki = (nomor) => String(nomor || '').trim().replace(/\s+/g, ' ').toUpperCase();
/** Teks tempelan -> { tabel, err }. Baris pertama = angka trim (m), baris berikutnya = tinggi lalu koreksi tiap trim. Satu baris meragukan menolak semuanya. */
export function bacaTabelTrim(teks, satuan = 'cm', satuanKoreksi = 'mm') {
  const gagal = (err) => ({ tabel: null, err });
  const angka = selTempel(teks).map((x) => x.filter(Boolean).map((v) => parseNum(v.replace(/\s*m(eter)?$/i, ''))));
  const mulai = angka.findIndex((x) => x.some(isNum));
  if (mulai < 0) return gagal('Baris pertama harus berisi angka trim, minimal dua kolom');
  const trim = angka[mulai].filter(isNum);
  if (angka.length - mulai < 3) return gagal('Tabel trim minimal satu baris judul trim dan dua baris tinggi');
  if (trim.length < 2) return gagal('Baris pertama harus berisi angka trim, minimal dua kolom');
  if (trim.some((x) => Math.abs(x) > 10)) return gagal('Trim di baris pertama harus dalam meter, antara −10 dan 10');
  if (new Set(trim).size < trim.length) return gagal('Ada angka trim yang sama di baris pertama');
  const urut = trim.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]);
  const kali = { mm: 1, cm: 10, m: 1000 }[satuanKoreksi];
  const baris = [];
  for (const [n, x] of angka.slice(mulai + 1).entries()) {
    const no = mulai + n + 2;
    if (x.length !== trim.length + 1 || !x.every(isNum)) return gagal(`Tabel baris ${no}: harus ${trim.length + 1} angka, yaitu tinggi dan ${trim.length} koreksi`);
    const k = urut.map(([, i]) => round(x[i + 1] * kali, 3));
    if (x[0] < 0 || k.some((v) => Math.abs(v) > 3000)) return gagal(`Tabel baris ${no}: ada angka yang tidak wajar. Periksa satuannya`);
    baris.push([round(keCm(x[0], satuan) * 10, 3), ...k]);
  }
  baris.sort((a, b) => a[0] - b[0]);
  if (baris.some((x, i) => i && x[0] === baris[i - 1][0])) return gagal('Ada tinggi yang sama di dua baris');
  return { tabel: { trim: urut.map(([x]) => x), baris }, err: '' };
}
/** Dua angka tabel yang mengapit x (nomor urutnya); tepat di satu angka = nomor itu dua kali; di luar tabel = null. */
function apit(daftar, x) {
  const i = daftar.indexOf(x);
  if (i >= 0) return [i, i];
  const j = daftar.findIndex((v) => v > x);
  return isNum(x) && j > 0 ? [j - 1, j] : null;
}
/**
 * Dua kolom trim yang mengapit t (m), koreksinya sudah dihitung pada tinggi h (mm).
 * Hasil { kolom: [[trim, koreksi], ...], dari, sampai (tinggi barisnya) } atau { luar: 'trim' | 'tinggi' }; di luar tabel tidak ditebak.
 */
export function pilihTrim(tabel, h, t) {
  const kt = apit(tabel.trim, t); const kb = apit(tabel.baris.map((x) => x[0]), h);
  if (!kt || !kb) return { luar: kt ? 'tinggi' : 'trim' };
  const [a, b] = kb.map((i) => tabel.baris[i]);
  const nilai = (i) => round(a === b ? a[i + 1] : a[i + 1] + ((h - a[0]) / (b[0] - a[0])) * (b[i + 1] - a[i + 1]), 3);
  return { kolom: [...new Set(kt)].map((i) => [tabel.trim[i], nilai(i)]), dari: a[0], sampai: b[0] };
}

/**
 * Volume air di dasar tangki dari tabel kalibrasi (m = Map cm -> liter), interpolasi antarbaris cm: { cm, sisa, tinggi (mm dari titik nol tabel), liter }.
 * liter NaN bila barisnya belum tersimpan; tidak ditebak. Tabel fraksi tidak dipakai, sebab bisa berlaku hanya untuk cincin lain.
 */
export function volumeAir(m, airMm, mejaMm) {
  if (!(airMm > 0) || !(mejaMm >= 0)) return null;
  const tinggi = round(airMm + mejaMm, 3); const cm = Math.floor(round(tinggi / 10, 6)); const sisa = round(tinggi - cm * 10, 3);
  const a = m.get(cm); const b = m.get(cm + 1);
  const liter = !isNum(a) ? NaN : sisa === 0 ? a : isNum(b) && b >= a ? a + (sisa / 10) * (b - a) : NaN;
  return { cm, sisa, tinggi, liter: round(liter, 3) };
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
