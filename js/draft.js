// Rumus draft survey: berat muatan curah padat dari draft kapal sebelum dan sesudah muat/bongkar.
// Urutan mengikuti praktik draught survey UN/ECE: draft di garis tegak lurus → quarter mean → displacement dari tabel hidrostatik
// → koreksi trim pertama & kedua → koreksi list (bila TPC kedua sisi diisi) → koreksi density air → dikurangi ballast, air tawar, bahan bakar, dan lainnya.
// Tanda: trim plus = buritan lebih dalam; LCF plus = di belakang tengah kapal (ke arah buritan).
import { fmt, fmtRaw, isNum, kisaranWajar, parseNum, round, kasar, teksKisaran } from './util.js';
import { tampakRibuan } from './bantuan.js';

export const SARAT = ['haluanKi', 'haluanKa', 'tengahKi', 'tengahKa', 'buritanKi', 'buritanKa'];
const TABEL = [['disp', 'Displacement'], ['tpc', 'TPC'], ['lcf', 'LCF'], ['dmtc', 'Selisih MTC'], ['rho', 'Density air']];
const KURANG = ['ballast', 'airTawar', 'bahanBakar', 'lain'];
const nol = (v) => (isNum(v) ? v : 0);
/**
 * Opsional, untuk koreksi list: TPC di draft tengah sisi kiri dan kanan. Hanya tertulis di isian bila diketik, jadi hitungan, kode QR, dan sidik data lama
 * tidak berubah. Sisi yang lebih dalam bertambah lebar di garis air, sehingga rata-rata kiri dan kanan sedikit terlalu ringan: koreksinya selalu menambah.
 */
export const LIST = [['tpcKi', 'TPC sisi kiri', 't/cm'], ['tpcKa', 'TPC sisi kanan', 't/cm']];
export const adaList = (k) => LIST.every(([x]) => isNum(k?.[x]));

/**
 * Bobot draft tengah menurut bentuk lambung dilihat dari atas. Lengkungan lambung dianggap parabola, jadi rata-ratanya sepanjang kapal 2/3 dari
 * lengkungan di tengah: tepat untuk tongkang kotak yang lebarnya sama dari ujung ke ujung (4 dari 6). Kapal biasa menyempit di kedua ujung,
 * jadi tengahnya lebih menentukan: 3/4 (6 dari 8), yaitu quarter mean UN/ECE. kapal.bobot hanya ditulis untuk tongkang kotak (4);
 * tanpa itu, termasuk semua data lama, dihitung sebagai kapal biasa.
 */
export const LAMBUNG = [['', 'Kapal biasa', 'ujungnya menyempit'], ['4', 'Tongkang kotak', 'lebarnya sama']];
const RATA = {
  4: { w: 4, nama: 'Draft rata-rata', lambung: 'Tongkang kotak', rumus: '(haluan + buritan + 4 × tengah) ÷ 6' },
  6: { w: 6, nama: 'Quarter mean', lambung: 'Kapal biasa', rumus: '(haluan + buritan + 6 × tengah) ÷ 8' },
};
export const bobotTengah = (kapal) => (parseNum(kapal?.bobot) === 4 ? 4 : 6);
/** Draft rata-rata yang dipakai: { w: bobot draft tengah, nama, lambung, rumus }. Juga ada di hasil hitungSarat sebagai `cara`. */
export const caraRata = (kapal) => RATA[bobotTengah(kapal)];

/** Draft rata-rata satu kondisi. k = angka (bukan teks); kapal = { lbp, jarakH, jarakT, jarakB, bobot }, jaraknya dalam meter. qm = draft rata-rata untuk membaca tabel. */
export function hitungSarat(k, kapal) {
  if (!SARAT.every((x) => isNum(k[x]))) return null;
  const H = (k.haluanKi + k.haluanKa) / 2; const T = (k.tengahKi + k.tengahKa) / 2; const B = (k.buritanKi + k.buritanKa) / 2;
  const dH = nol(kapal.jarakH); const dT = nol(kapal.jarakT); const dB = nol(kapal.jarakB);
  // jarak angka draft ke garis tegak lurus. Plus: angka haluan di belakang FP, tengah di belakang midship, buritan di depan AP
  const antar = kapal.lbp - dH - dB;
  const miring = (dH || dT || dB) && antar > 0 ? (B - H) / antar : 0;
  const h = round(H - miring * dH, 4); const t = round(T - miring * dT, 4); const b = round(B + miring * dB, 4);
  const cara = caraRata(kapal);
  return { h, t, b, trim: round(b - h, 4), qm: round((h + b + cara.w * t) / (cara.w + 2), 4), cara };
}
/**
 * Draft untuk membaca tabel. Tabel moulded diukur dari sisi atas pelat dasar, jadi draft rata-ratanya dikurangi tebal pelat itu (kapal.lunas, mm).
 * kapal.lunas hanya ditulis bila dipakai; tanpa itu tabelnya dibaca pada draft rata-rata.
 */
export const qmTabel = (sarat, kapal) => (sarat ? (kapal?.lunas > 0 ? round(sarat.qm - kapal.lunas / 1000, 4) : sarat.qm) : NaN);
/** Draft tengah satu sisi untuk membaca TPC koreksi list, dikurangi tebal pelat dasar seperti qmTabel. */
export const draftSisi = (k, kapal, sisi) => round(k[sisi === 'tpcKi' ? 'tengahKi' : 'tengahKa'] - (kapal?.lunas > 0 ? kapal.lunas / 1000 : 0), 4);
/** Kapal rata: koreksi trimnya pasti 0, jadi LCF dan selisih MTC tidak diperlukan (tabel tongkang sering tidak memuatnya). */
const RATA_BOLEH_KOSONG = ['lcf', 'dmtc'];
export const bolehKosong = (k, sarat) => RATA_BOLEH_KOSONG.includes(k) && sarat?.trim === 0;

/** Satu kondisi (awal atau akhir). Hasil: tiap tahap, err[], ok. */
export function hitungKondisi(k, kapal) {
  const err = [];
  if (!(kapal.lbp > 0)) err.push('LBP belum diisi');
  if (!SARAT.every((x) => isNum(k[x]))) err.push('Enam bacaan draft belum lengkap');
  else if (SARAT.some((x) => k[x] < 0)) err.push('Draft tidak boleh negatif. Hapus tanda minusnya, lalu cocokkan dengan angka draft di lambung.');
  const sarat = kapal.lbp > 0 ? hitungSarat(k, kapal) : null;
  for (const [x, l] of TABEL) if (!isNum(k[x]) && !bolehKosong(x, sarat)) err.push(`${l} belum diisi`);
  for (const [x, l] of [['disp', 'Displacement'], ['tpc', 'TPC'], ['rho', 'Density air']]) if (isNum(k[x]) && k[x] <= 0) err.push(`${l} harus lebih dari 0`);
  if (isNum(k.dmtc) && k.dmtc < 0) err.push('Selisih MTC tidak boleh negatif. Isi MTC pada draft + 50 cm dikurangi MTC pada draft − 50 cm, jangan terbalik.');
  if (KURANG.some((x) => k[x] < 0)) err.push('Berat pengurang tidak boleh negatif. Isi tanpa tanda minus, karena aplikasi yang mengurangkannya.');
  if (LIST.some(([x]) => isNum(k[x])) && !adaList(k)) err.push('Koreksi list perlu dua angka: TPC sisi kiri dan TPC sisi kanan. Isi keduanya, atau kosongkan keduanya.');
  if (LIST.some(([x]) => k[x] <= 0)) err.push('TPC sisi kiri dan kanan harus lebih dari 0');
  const rhoTabel = isNum(kapal.rhoTabel) ? kapal.rhoTabel : 1.025;
  if (!(rhoTabel > 0)) err.push('Density tabel harus lebih dari 0');
  const r = { err, warn: [], tolak: [], ok: false, sarat };
  if (err.length || !r.sarat) { periksaKondisi(k, kapal, r); return r; }
  const { trim } = r.sarat;
  r.koreksi1 = round((trim * nol(k.lcf) * k.tpc * 100) / kapal.lbp, 3);
  r.koreksi2 = round((trim * trim * 50 * nol(k.dmtc)) / kapal.lbp, 3);
  if (adaList(k)) r.koreksiList = round(6 * Math.abs(k.tpcKi - k.tpcKa) * Math.abs(k.tengahKi - k.tengahKa), 3);
  r.dispTrim = round(k.disp + r.koreksi1 + r.koreksi2 + nol(r.koreksiList), 3); // termasuk koreksi list
  r.dispAir = round((r.dispTrim * k.rho) / rhoTabel, 3);
  r.pengurang = round(KURANG.reduce((a, x) => a + nol(k[x]), 0), 3);
  r.bersih = round(r.dispAir - r.pengurang, 3);
  r.rhoTabel = rhoTabel;
  if (r.bersih <= 0) err.push('Displacement bersih tidak lebih dari 0. Periksa lagi datanya.');
  r.ok = !err.length;
  if (isNum(kapal.lightship)) r.isi = round(r.bersih - kapal.lightship, 3); // muatan + konstanta
  periksaKondisi(k, kapal, r);
  return r;
}

// ------------------------------------------------------------ pengaman pengisian
/**
 * Bandingkan isian dengan batas kapal sungguhan. r.tolak = tidak mungkin terjadi (tidak bisa disimpan atau dicetak), r.warn = jarang terjadi.
 * Tiap catatan: { l: langkah di kalkulator, p: apa yang janggal dan kemungkinan salahnya, k: kunci kolom yang dimaksud, untuk diwarnai }. Batasnya sengaja longgar, agar kapal yang tidak lazim tetap lolos.
 */
function periksaKondisi(k, kapal, r) {
  const L = kapal.lbp;
  const tolak = (l, p, ...kunci) => r.tolak.push({ l, p, k: kunci }); const awas = (l, p, ...kunci) => r.warn.push({ l, p, k: kunci });
  const dua = (x) => [`${x}Ki`, `${x}Ka`];
  const n = (v, d = 2) => fmt(v, d);
  // 1. data kapal
  const panjangOk = L >= 20 && L <= 400;
  const kotak = bobotTengah(kapal) === 4; const besar = !kotak && L >= 90 && L <= 400; // kapal laut biasa: bentuknya cukup seragam untuk diberi rentang yang lebih sempit
  const perM = k.tpc * 100; const ls = kapal.lightship; // perM = berat satu meter draft
  if (isNum(L) && !panjangOk) tolak(1, `LBP ${fmtRaw(L)} m tidak wajar, umumnya 20 sampai 400 m. Periksa koma dan satuannya.`, 'lbp');
  if (isNum(kapal.rhoTabel) && (kapal.rhoTabel < 0.98 || kapal.rhoTabel > 1.05))
    tolak(1, `Density tabel ${fmtRaw(kapal.rhoTabel)} t/m³ tidak mungkin, umumnya 1,025. Bila di buku tertulis 1025 kg/m³, isi 1,025.`, 'rhoTabel');
  else if (isNum(kapal.rhoTabel) && ![1, 1.025].some((x) => Math.abs(kapal.rhoTabel - x) <= 0.0011))
    awas(1, `Density tabel ${fmtRaw(kapal.rhoTabel)} t/m³ jarang dipakai. Umumnya 1,025 untuk air laut atau 1,000 untuk air tawar. Cocokkan dengan judul tabel di buku kapal.`, 'rhoTabel');
  if (besar && L >= 130 && kapal.lightship > 0 && perM > 0 && (kapal.lightship < perM || kapal.lightship > perM * 6))
    awas(1, `Lightship ${n(kapal.lightship, 0)} MT tidak lazim untuk kapal sebesar ini. Wajarnya sekitar ${teksKisaran(perM * 1.5, perM * 4, kapal.lightship)} MT. Periksa jumlah digitnya.`, 'lightship');
  if (panjangOk && ['jarakH', 'jarakT', 'jarakB'].some((x) => Math.abs(nol(kapal[x])) > L * 0.2))
    tolak(1, 'Jarak angka draft terlalu jauh. Isi jarak ke titik ukur terdekat (FP, tengah, atau AP), bukan ke ujung kapal yang lain.', ...['jarakH', 'jarakT', 'jarakB'].filter((x) => Math.abs(nol(kapal[x])) > L * 0.2));
  // 2. bacaan draft
  if (r.sarat && panjangOk) {
    const dalam = BACAAN.find(([x]) => k[x] > 25);
    if (dalam) tolak(2, `Draft ${dalam[1].toLowerCase()} ${n(k[dalam[0]])} m terlalu dalam. Periksa koma dan satuannya.`, ...BACAAN.map(([x]) => x).filter((x) => k[x] > 25));
    const beda = [['haluan', k.haluanKa - k.haluanKi], ['tengah', k.tengahKa - k.tengahKi], ['buritan', k.buritanKa - k.buritanKi]];
    const parah = beda.find(([, v]) => Math.abs(v) > L / 60);
    if (parah) tolak(2, `Draft ${parah[0]} kiri dan kanan berbeda ${n(Math.abs(parah[1]))} m. Kapal tidak mungkin semiring itu. Kemungkinan salah satu angkanya salah ketik.`, ...dua(parah[0]));
    else if (beda.some(([, v]) => Math.abs(v) > Math.max(0.3, L / 300))) awas(2, 'Selisih draft kiri dan kanan besar. Periksa kemiringan kapal atau bacaannya.', ...beda.filter(([, v]) => Math.abs(v) > Math.max(0.3, L / 300)).flatMap(([x]) => dua(x)));
    r.patah = patah(k);
    const cukup = dalam || parah; // satu salah ketik memicu catatan lain: tunjukkan sumbernya saja
    if (cukup) r.patah.length = 0;
    if (r.patah.length) (r.patah.kuat ? tolak : awas)(2, `Arah miringnya tidak sama: ${beda.filter(([, v]) => Math.abs(v) >= 0.02)
      .map(([x, v]) => `${x} lebih dalam di ${v > 0 ? 'kanan' : 'kiri'}`)
      .join(', ')}. Lambung kapal kaku, jadi semuanya harus miring ke sisi yang sama. Kemungkinan bacaan kiri dan kanan tertukar.`, ...r.patah.flatMap(dua));
    const { h, t, b, trim } = r.sarat;
    const lurus = (h + b) / 2; const lengkung = t - lurus; const batasLurus = Math.max(0.12, L / 800);
    const tengah = () => teksKisaran(lurus - batasLurus, lurus + batasLurus, t, [0.1, 0.01]); // draft tengah yang wajar
    if (!cukup && Math.abs(trim) > L * 0.05) tolak(2, `Trim ${n(trim)} m terlalu besar untuk kapal ${n(L, 0)} m. Periksa draft haluan dan buritan.`, ...dua('haluan'), ...dua('buritan'));
    else if (!cukup && trim < -0.3) awas(2, 'Haluan lebih dalam daripada buritan. Ini jarang terjadi. Pastikan bacaannya tidak tertukar.', ...dua('haluan'), ...dua('buritan'));
    else if (!cukup && trim > L * 0.025) awas(2, `Trim ${n(trim)} m cukup besar. Pastikan draft haluan dan buritan sudah benar.`, ...dua('haluan'), ...dua('buritan'));
    if (!cukup && Math.abs(lengkung) > Math.max(0.25, L / 250)) tolak(2, `Draft tengah menyimpang ${n(Math.abs(lengkung))} m dari garis lurus haluan ke buritan. Lambung tidak bisa melengkung sebanyak itu. Dari haluan dan buritan, draft tengah wajarnya sekitar ${tengah()} m.`, ...dua('tengah'));
    else if (!cukup && Math.abs(lengkung) > batasLurus) awas(2, `Lambung melengkung ${n(Math.abs(lengkung))} m di bagian tengah. Bila lambungnya lurus, draft tengah wajarnya sekitar ${tengah()} m.`, ...dua('tengah'));
  }
  // 3. tabel hidrostatik
  if (isNum(kapal.lunas) && kapal.lunas !== 0 && (kapal.lunas < 5 || kapal.lunas > 60))
    tolak(3, `Tebal pelat dasar ${fmtRaw(kapal.lunas)} mm tidak wajar, umumnya 10 sampai 30 mm. Isi dalam milimeter: 0,018 m ditulis 18.`, 'lunas');
  if (panjangOk && k.tpc > 0) {
    const kTpc = k.tpc / (L * L * 0.01025); // luas bidang air ÷ LBP²: kapal ramping ±0,1, tongkang ±0,3
    if (kTpc < 0.05 || kTpc > 0.42) tolak(3, `TPC ${fmtRaw(k.tpc)} tidak cocok dengan LBP ${fmtRaw(L)} m. Kapal sepanjang itu umumnya ber-TPC ${n(L * L * 0.01025 * 0.09, 0)} sampai ${n(L * L * 0.01025 * 0.3, 0)} t/cm.`, 'tpc', 'lbp');
    else if (r.sarat?.qm > 0 && k.disp > 0) {
      const penuh = k.tpc * 100 * r.sarat.qm; const f = k.disp / penuh; // berat bila lambung selebar bidang airnya sampai ke dasar
      const [bawah, ragu, atas] = kotak ? [0.9, 0.85, 1] : besar ? [0.82, 0.75, 0.96] : [0.65, 0.58, 1];
      const kira = teksKisaran(penuh * bawah, penuh * atas, k.disp);
      if (f < 0.45) tolak(3, `Displacement ${n(k.disp, 0)} MT terlalu kecil untuk draft ${n(r.sarat.qm)} m. Wajarnya sekitar ${kira} MT. Kemungkinan salah baris, salah kolom, atau digitnya kurang.`, 'disp');
      else if (f > 1.12) tolak(3, `Displacement ${n(k.disp, 0)} MT terlalu besar untuk draft ${n(r.sarat.qm)} m. Wajarnya sekitar ${kira} MT. Kemungkinan salah baris, salah kolom, atau digitnya kelebihan.`, 'disp');
      else if (f < ragu || f > 1.03) awas(3, `Displacement ${n(k.disp, 0)} MT kurang cocok dengan draft ${n(r.sarat.qm)} m. Wajarnya sekitar ${kira} MT. Periksa lagi baris displacement dan TPC-nya di tabel.`, 'disp');
    }
    if (besar && L >= 130 && kTpc >= 0.05 && kTpc <= 0.42 && (kTpc < 0.085 || kTpc > 0.25)) awas(3, `TPC ${fmtRaw(k.tpc)} tidak lazim untuk LBP ${fmtRaw(L)} m. Wajarnya sekitar ${n(L * L * 0.01025 * 0.1, 0)} sampai ${n(L * L * 0.01025 * 0.2, 0)} t/cm.`, 'tpc');
    const mtc = 7 * k.tpc * k.tpc * 6.5 / L;
    if (kTpc >= 0.05 && isNum(k.dmtc) && k.dmtc > mtc * 0.15 && k.dmtc <= mtc * 0.35) awas(3, `Selisih MTC ${fmtRaw(k.dmtc)} cukup besar. Umumnya di bawah ${n(mtc * 0.1, 0)}. Periksa lagi kedua baris MTC-nya.`, 'dmtc');
    if (kTpc >= 0.05 && isNum(k.dmtc) && k.dmtc > mtc * 0.35)
      tolak(3, `Selisih MTC ${fmtRaw(k.dmtc)} terlalu besar. Yang diisi bukan MTC-nya, melainkan selisih dua MTC: pada draft + 50 cm dikurangi pada draft − 50 cm.`, 'dmtc');
  }
  if (k.tpc > 0 && adaList(k)) {
    const jauh = LIST.find(([x]) => Math.abs(k[x] - k.tpc) > k.tpc * 0.2);
    if (jauh) tolak(3, `${jauh[1]} ${fmtRaw(k[jauh[0]])} terlalu jauh dari TPC ${fmtRaw(k.tpc)}. Ketiganya dari kolom yang sama di tabel kapal, hanya beda draft. Periksa koma dan barisnya.`, jauh[0]);
    else if ((k.tpcKa - k.tpcKi) * (k.tengahKa - k.tengahKi) < -1e-9) awas(3, 'TPC di sisi yang lebih dalam biasanya lebih besar. Kemungkinan TPC sisi kiri dan kanan tertukar atau salah baris.', 'tpcKi', 'tpcKa');
  }
  if (panjangOk && isNum(k.lcf)) {
    const balik = kapal.lcfBalik ? -1 : 1; const ketik = balik * k.lcf; // sebut angka seperti yang diketik
    if (isNum(kapal.lcfAp)) { // yang diketik angka dari AP: sebut angka itu, bukan hasil ubahannya
      if (Math.abs(k.lcf) > L * 0.12)
        tolak(3, `LCF ${fmtRaw(kapal.lcfAp)} m dari AP tidak cocok dengan LBP ${fmtRaw(L)} m. Dari AP, angkanya umumnya sekitar ${n(L / 2, 0)} m. Bila buku kapal mengukurnya dari tengah kapal, ganti pilihannya.`, 'lcf');
    } else if (ketik > L * 0.3 && ketik < L * 0.7) tolak(3, `LCF ${fmtRaw(ketik)} m sepertinya diukur dari garis AP. Pilih "Dari AP", atau isi ukuran dari tengah kapal: ${fmtRaw(balik * round(L / 2 - ketik, 3))}.`, 'lcf');
    else if (Math.abs(k.lcf) > L * 0.12) tolak(3, `LCF ${fmtRaw(ketik)} m terlalu jauh dari tengah kapal. Periksa koma dan titik acuannya di tabel.`, 'lcf');
    if (Math.abs(k.lcf) > L * 0.06 && Math.abs(k.lcf) <= L * 0.12) awas(3, `LCF ${n(Math.abs(k.lcf))} m dari tengah kapal cukup jauh. Umumnya paling jauh ${n(L * 0.05, 1)} m. Periksa baris dan titik acuannya.`, 'lcf');
  }
  if (ls > 0 && k.disp > 0 && k.disp < ls * 0.98) tolak(3, `Displacement ${n(k.disp, 0)} MT di bawah berat kapal kosong (lightship ${n(ls, 0)} MT). Salah satunya pasti keliru.`, 'disp', 'lightship');
  // 4. air dan pengurang
  if (isNum(k.rho) && k.rho > 0) {
    if (k.rho < 0.98 || k.rho > 1.05) tolak(4, `Density air ${fmtRaw(k.rho)} t/m³ tidak mungkin. Air tawar 1,000 dan air laut 1,025. Bila hidrometer menunjuk 1020, isi 1,020.`, 'rho');
    else if (k.rho < 0.99 || k.rho > 1.035) awas(4, 'Density air umumnya 0,995 sampai 1,030. Periksa lagi hidrometernya.', 'rho');
  }
  if (perM > 0 && panjangOk) {
    if (k.bahanBakar > perM * 0.8) awas(4, `Bahan bakar ${n(k.bahanBakar, 0)} MT sangat banyak untuk kapal ini. Umumnya di bawah ${n(perM * 0.5, 0)} MT. Periksa jumlah digitnya.`, 'bahanBakar');
    if (k.airTawar > perM * 0.3) awas(4, `Air tawar ${n(k.airTawar, 0)} MT sangat banyak untuk kapal ini. Umumnya di bawah ${n(perM * 0.1, 0)} MT. Pastikan bukan air ballast.`, 'airTawar');
    if (besar && L >= 130 && !(ls > 0) && r.bersih > 0 && r.bersih < perM && !r.tolak.length)
      awas(4, `Setelah dikurangi, berat kapal tinggal ${n(r.bersih, 0)} MT, terlalu ringan untuk kapal sebesar ini. Periksa ballast dan pengurang lainnya.`, 'ballast');
  }
  if (isNum(r.isi) && !r.tolak.length) {
    if (r.isi < -Math.max(30, ls * 0.02)) tolak(4, `Setelah dikurangi, berat kapal tinggal ${n(r.bersih, 0)} MT, lebih ringan daripada kapal kosong (${n(ls, 0)} MT). Kemungkinan ballast atau bahan bakarnya kebesaran, atau lightship-nya salah.`, 'ballast', 'bahanBakar', 'lightship');
    else if (r.isi < 0) awas(4, 'Berat kapal sedikit di bawah lightship. Konstanta wajarnya tidak minus. Periksa ballast dan bahan bakarnya.', 'ballast', 'bahanBakar');
  }
}

/** Haluan, tengah, dan buritan yang miringnya berlawanan arah. Beda 2 cm masih mungkin karena ombak; mulai 5 cm di kedua sisi pasti salah baca. */
export function patah(k) {
  const beda = [['haluan', k.haluanKa - k.haluanKi], ['tengah', k.tengahKa - k.tengahKi], ['buritan', k.buritanKa - k.buritanKi]].filter(([, v]) => isNum(v));
  const lawan = (min) => { const x = beda.filter(([, v]) => Math.abs(v) >= min - 1e-9); return x.some(([, v]) => v > 0) && x.some(([, v]) => v < 0) ? x.map(([l]) => l) : []; };
  const hasil = lawan(0.02);
  hasil.kuat = lawan(0.05).length > 0;
  return hasil;
}

/** Makin dalam kapalnya, LCF kapal biasa bergeser ke belakang. Bergeser ke depan lebih dari 1,5% LBP hampir selalu berarti tandanya terbalik; hanya peringatan. */
const GESER_LCF = 0.015;
/** Tabel kapal (LCF dari tengah, plus ke belakang) yang LCF-nya bergeser terbalik. Tongkang kotak tidak diperiksa: LCF-nya hampir tetap. */
export const lcfTerbalik = (baris, lbp) => baris.length > 1 && baris.at(-1).s - baris[0].s >= 2 && baris[0].lcf - baris.at(-1).lcf > lbp * GESER_LCF;

/** Displacement saran masih mungkin: lebih berat daripada kapal kosong, dan tidak melebihi lambung penuh pada draft itu. */
export const dispMungkin = (disp, tpc, qm, lightship) => disp > (lightship > 0 ? lightship : 0) && disp <= tpc * 100 * qm * 1.12;
/** Survei mana yang diperiksa bila displacement dua survei tidak sejalan. Yang wajar ditulis sebagai kisaran kasar: petugas harus membaca ulang tabelnya. */
function saranDua(awal, akhir, a, b, tambah, batas, lightship) {
  const [akhirnya, awalnya] = [awal.disp + tambah, akhir.disp - tambah];
  const [bisaAkhir, bisaAwal] = [dispMungkin(akhirnya, akhir.tpc, b.sarat.qm, lightship), dispMungkin(awalnya, awal.tpc, a.sarat.qm, lightship)];
  const wajar = bisaAkhir ? kisaranWajar(akhirnya, batas, akhir.disp, 'MT') : kisaranWajar(awalnya, batas, awal.disp, 'MT');
  if (bisaAkhir === bisaAwal) return `${bisaAkhir && wajar ? `Bila survei awal benar, displacement survei akhir${wajar.replace(' Wajarnya', ' wajarnya')} ` : ''}Periksa lagi draft, displacement, dan TPC kedua survei.`;
  return `Kemungkinan yang keliru displacement survei ${bisaAkhir ? 'akhir' : 'awal'}.${wajar} Periksa lagi draft, displacement, dan TPC-nya.`;
}
/** Muatan = selisih displacement bersih. arah: 'muat' (akhir − awal) atau 'bongkar' (awal − akhir). Konstanta dari kondisi kosong. */
export function hitungDraft({ arah, kapal, awal, akhir }) {
  const a = hitungKondisi(awal, kapal); const b = hitungKondisi(akhir, kapal);
  const r = { awal: a, akhir: b, ok: false, err: [], warn: [], tolak: [], muatan: NaN, konstanta: NaN };
  const kosong = arah === 'bongkar' ? b : a;
  if (kosong.ok && isNum(kapal.lightship)) r.konstanta = round(kosong.bersih - kapal.lightship, 3);
  if (!a.ok || !b.ok) return r;
  if (awal.waktu && akhir.waktu && akhir.waktu < awal.waktu) r.tolak.push('Waktu survei akhir lebih dulu daripada survei awal. Kemungkinan pilihannya terbalik.');
  r.muatan = round(arah === 'bongkar' ? a.bersih - b.bersih : b.bersih - a.bersih, 3);
  if (r.muatan <= 0) r.err.push(arah === 'bongkar'
    ? 'Kapal menjadi lebih berat setelah bongkar. Kemungkinan kegiatannya Muat, atau survei awal dan akhirnya terbalik.'
    : 'Kapal menjadi lebih ringan setelah muat. Kemungkinan kegiatannya Bongkar, atau survei awal dan akhirnya terbalik.');
  // dua pembacaan tabel kapal yang sama: kenaikan displacement per cm harus mendekati TPC-nya
  const dSarat = (b.sarat.qm - a.sarat.qm) * 100;
  if (Math.abs(dSarat) > 30) {
    const naik = (akhir.disp - awal.disp) / dSarat; const tambah = ((awal.tpc + akhir.tpc) / 2) * dSarat;
    const beda = Math.abs(akhir.disp - awal.disp - tambah);
    const jauh = naik < Math.min(awal.tpc, akhir.tpc) * 0.8 || naik > Math.max(awal.tpc, akhir.tpc) * 1.2;
    const batas = ((awal.tpc + akhir.tpc) / 2) * (0.06 * Math.abs(dSarat) + 2);
    const saran = saranDua(awal, akhir, a, b, tambah, batas, kapal.lightship);
    if (jauh) r.tolak.push(`Displacement kedua survei tidak cocok dengan perubahan draft: ${fmt(naik, 1)} t tiap cm, padahal TPC-nya ${fmtRaw(awal.tpc)} dan ${fmtRaw(akhir.tpc)}. ${saran}`);
    else if (beda > batas) r.warn.push(`Displacement kedua survei kurang sejalan dengan perubahan draft, selisihnya sekitar ${kasar(beda, 2)} MT. ${saran}`);
  }
  if (Math.abs(dSarat) > 200 && bobotTengah(kapal) !== 4) {
    const [ringan, dalam] = dSarat > 0 ? [awal, akhir] : [akhir, awal];
    if (ringan.lcf - dalam.lcf > kapal.lbp * GESER_LCF) r.warn.push('LCF kedua survei bergeser ke depan saat kapal makin dalam, padahal umumnya ke belakang. Periksa tanda plus dan minus LCF di buku kapal.');
  }
  if (r.konstanta > Math.max(500, kapal.lightship * 0.08)) r.warn.push(
    `Konstanta kapal besar. Asalnya displacement bersih survei ${arah === 'bongkar' ? 'akhir' : 'awal'} ${fmt(kosong.bersih, 3)} MT dikurangi lightship ${fmtRaw(kapal.lightship)} MT. Mungkin masih ada muatan di kapal, atau ada ballast yang belum dicatat.`);
  r.ok = !r.err.length;
  return r;
}

// ------------------------------------------------------------ rekaman draft survey (dipakai formulir, daftar, PDF, rekap, dan Cek Kode)
// [kunci, label, satuan, contoh]
export const KAPAL = [['lbp', 'LBP', 'm', '182,00'], ['lightship', 'Lightship', 'MT', '9850'], ['rhoTabel', 'Density tabel', 't/m³', '1,025'],
  ['jarakH', 'Jarak angka haluan', 'm', '0'], ['jarakT', 'Jarak angka tengah', 'm', '0'], ['jarakB', 'Jarak angka buritan', 'm', '0']];
export const BACAAN = [
  ['haluanKi', 'Haluan kiri'], ['haluanKa', 'Haluan kanan'], ['tengahKi', 'Tengah kiri'], ['tengahKa', 'Tengah kanan'], ['buritanKi', 'Buritan kiri'],
  ['buritanKa', 'Buritan kanan'],
];
export const HIDRO = [['disp', 'Displacement', 'MT'], ['tpc', 'TPC', 't/cm'], ['lcf', 'LCF', 'm'], ['dmtc', 'Selisih MTC', 't·m/cm'], ['rho', 'Density air', 't/m³']];
export const PENGURANG = [['ballast', 'Air ballast'], ['airTawar', 'Air tawar'], ['bahanBakar', 'Bahan bakar'], ['lain', 'Lainnya']];

/** Isian tersimpan sebagai teks seperti yang diketik; angka() mengubahnya jadi bilangan. */
export const angka = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'waktu' ? v : parseNum(v)]));
export const hasil = (d) => hitungDraft({ arah: d.arah, kapal: angka(d.kapal), awal: angka(d.awal), akhir: angka(d.akhir) });
/** Isian boleh kosong, tetapi yang terisi harus angka: salah ketik tidak boleh dianggap 0. */
export const keliru = (d) => [...Object.entries(d.kapal), ...Object.entries(d.awal), ...Object.entries(d.akhir)].some(([k, v]) => k !== 'waktu' && String(v).trim() && !isNum(parseNum(v)));
/** "12.345" terbaca 12,345 MT. Berat kapal dan pengurangnya tidak wajar sekecil itu, jadi hasilnya ditahan sampai penulisannya jelas. */
const BERAT = new Set(['lightship', 'disp', ...KURANG]);
const LABEL_BERAT = Object.fromEntries([...KAPAL, ...HIDRO, ...PENGURANG].map(([k, l]) => [k, l]));
export const ribuan = (d) => [['', d.kapal], ['Awal', d.awal], ['Akhir', d.akhir]].flatMap(([g, o]) => Object.entries(o).filter(([k, v]) => BERAT.has(k) && tampakRibuan(v))
  .map(([k, v]) => {
    const x = `${LABEL_BERAT[k]} "${String(v).trim()}" terbaca ${fmtRaw(parseNum(v))} MT. Bila titiknya pemisah ribuan, ketik ${String(v).trim().replace('.', '')} tanpa titik.`;
    return g ? [g, x] : x;
  }));
export const sah = (d, r = hasil(d)) => r.ok && !keliru(d) && !ribuan(d).length && !janggal(r).length;
/** Semua hasil yang tidak mungkin pada satu laporan: [teks] atau [['Awal' | 'Akhir', teks]]. */
export const janggal = (r) => [...r.tolak, ...[['Awal', r.awal], ['Akhir', r.akhir]].flatMap(([g, x]) => x.tolak.map((t) => [g, t.p]))];

// ------------------------------------------------------------ satu survei (satu kali baca) dan data tetap kapal
// Tersimpan di koleksi 'draft' bersama laporannya, dengan tunggal: true. Isiannya di `awal`; `akhir` kosong agar bentuknya sama dengan laporan.
// Di luar `awal` dan `kapal`, supaya tidak ikut ke laporan dan kode QR: lcfAsal 'ap' atau 'haluan' + lcfAp (angka yang diketik), rho3, ombak, salin.
/** Hasil satu survei. */
export const hasilSurvei = (d) => hitungKondisi(angka(d.awal), {
  ...angka(d.kapal), lcfAp: d.lcfAsal === 'ap' ? parseNum(d.lcfAp) : NaN, lcfBalik: d.lcfAsal === 'haluan',
});
export const sahSurvei = (d, r = hasilSurvei(d)) => r.ok && !r.tolak.length && !keliru(d) && !ribuan(d).length;
/** "MV. Bahari  Jaya" dan "mv bahari jaya" adalah kapal yang sama. */
export const kunciKapal = (nama) => String(nama || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Tabel hidrostatik yang ditempel atau diketik: tiap baris "draft displacement TPC MTC LCF", dipisah spasi, tab, atau titik koma.
 * Tabel tongkang boleh tiga angka saja, tanpa MTC dan LCF (keduanya NaN); semua barisnya harus sama banyak angkanya.
 * @returns {{ baris: {s: number, disp: number, tpc: number, mtc: number, lcf: number}[], err: string }}
 */
export function bacaTabelKapal(teks) {
  const baris = []; let banyak = 0; const garis = String(teks || '').split(/\n/).map((x) => x.trim()).filter(Boolean);
  const gagal = (n, t) => ({ baris: [], err: `Tabel baris ${n}: ${t}` });
  for (const [i, g] of garis.entries()) {
    const x = g.split(/[\s;|]+/).filter(Boolean).map((v, n) => (n === 1 && tampakRibuan(v) ? parseNum(v.replace('.', '')) : parseNum(v)));
    if (!i && !x.some(isNum)) continue; // judul kolom ikut tersalin
    banyak ||= x.length;
    if (![3, 5].includes(x.length) || x.length !== banyak || !x.every(isNum)) return gagal(i + 1, `harus ${banyak === 3 ? 'tiga angka: draft, displacement, TPC' : 'lima angka: draft, displacement, TPC, MTC, LCF'}`);
    const [s, disp, tpc, mtc = NaN, lcf = NaN] = x;
    const lalu = baris.at(-1);
    if (s <= 0 || s > 25 || disp < 20 || tpc <= 0 || mtc <= 0) return gagal(i + 1, 'ada angka yang tidak wajar. Periksa urutan kolomnya');
    if (lalu && (s <= lalu.s || disp <= lalu.disp)) return gagal(i + 1, 'draft dan displacement harus makin besar ke bawah');
    baris.push({ s, disp, tpc, mtc, lcf });
  }
  return baris.length === 1 ? { baris: [], err: 'Tabel kapal minimal dua baris' } : { baris, err: '' };
}
/**
 * Salah ketik di tabel kapal: kenaikan displacement tiap cm antarbaris harus mendekati rata-rata TPC-nya. Hanya peringatan, sebab bukunya sendiri bisa salah cetak.
 * Longgarnya 5% (selisih wajar di buku asli paling besar 3,5%) ditambah pembulatan displacement ke 1 MT.
 */
export function tidakCocokTpc(baris) {
  const p = baris.slice(1).flatMap((b, i) => {
    const a = baris[i]; const cm = (b.s - a.s) * 100; const naik = (b.disp - a.disp) / cm; const tpc = (a.tpc + b.tpc) / 2;
    return Math.abs(naik - tpc) <= tpc * 0.05 + 1 / cm ? []
      : [`Draft ${fmtRaw(a.s)} ke ${fmtRaw(b.s)} m: displacement naik ${fmt(naik, 1)} MT tiap cm, padahal TPC-nya ${fmtRaw(a.tpc)} dan ${fmtRaw(b.tpc)}`];
  });
  return p.length > 4 ? [...p.slice(0, 3), `${p.length - 3} pasang baris lain juga tidak cocok`] : p;
}
/** Angka tabel pada draft qm (interpolasi lurus antarbaris); null bila draft di luar tabel. dmtc NaN bila ±50 cm-nya di luar tabel. */
export function interpolasiTabel(baris, qm) {
  const di = (s, k) => {
    const i = baris.findIndex((x) => x.s >= s - 1e-9);
    if (i < 0 || (i === 0 && baris[0].s > s + 1e-9)) return NaN;
    if (!i) return baris[0][k];
    const [a, b] = [baris[i - 1], baris[i]];
    return a[k] + ((b[k] - a[k]) * (s - a.s)) / (b.s - a.s);
  };
  if (!isNum(qm) || !isNum(di(qm, 'disp'))) return null;
  return { disp: round(di(qm, 'disp'), 1), tpc: round(di(qm, 'tpc'), 2), lcf: round(di(qm, 'lcf'), 3), dmtc: round(di(qm + 0.5, 'mtc') - di(qm - 0.5, 'mtc'), 2) };
}
/** Dua baris tabel kapal yang mengapit draft qm (satu baris bila tepat); kosong bila di luar tabel. */
export function barisApit(baris, qm) {
  const i = baris.findIndex((x) => x.s >= qm - 1e-9);
  if (i < 0) return [];
  return Math.abs(baris[i].s - qm) < 1e-9 ? [baris[i]] : i ? [baris[i - 1], baris[i]] : [];
}
/** Uji peka: perubahan displacement bersih (MT) bila draft rata-rata meleset 1 cm, yaitu displacement tabelnya bergeser sebesar TPC. */
export const pekaDraft = (k, kapal, r) => {
  const h = hitungKondisi({ ...k, disp: k.disp + k.tpc }, kapal);
  return isNum(h.bersih) && isNum(r.bersih) ? round(Math.abs(h.bersih - r.bersih), 3) : NaN;
};
/** LCF dari AP ⇄ dari tengah kapal (rumusnya sama untuk kedua arah). Yang dipakai rumus dan yang tersimpan di `awal.lcf` selalu dari tengah kapal. */
export const balikLcf = (v, lbp) => (lbp > 0 ? round(lbp / 2 - v, 4) : NaN);
/** Cara buku kapal mengukur LCF, selain bawaannya 'tengah' (plus ke belakang): 'ap', atau 'haluan' = dari tengah kapal dengan plus ke depan. */
export const asalLcf = (x) => (['ap', 'haluan'].includes(x?.lcfAsal) ? x.lcfAsal : 'tengah');
/** LCF menurut buku kapal ⇄ cara SMARTS (dari tengah kapal, plus ke belakang); rumusnya sama untuk kedua arah. */
export const ubahLcf = (v, asal, lbp) => (asal === 'ap' ? balikLcf(v, lbp) : asal === 'haluan' ? round(-v, 4) : v);

/** Bacaan ombak satu titik draft: tengah antara rata-rata air tertinggi dan terendah, jadi jumlah bacaan yang berbeda tidak menggesernya. */
export function rataOmbak(o) {
  const rata = (x) => (x?.length ? x.reduce((a, v) => a + v, 0) / x.length : NaN);
  const atas = rata(o?.atas); const bawah = rata(o?.bawah);
  return { atas, bawah, draft: round((atas + bawah) / 2, 3) };
}

// ------------------------------------------------------------ sounding tangki kapal → pengurang
/** Kolom tujuan dari isi tangki yang diketik bebas; '' = tidak dikenal atau muatan, jadi petugas yang memilih. */
export function kolomTangki(isi) {
  const t = kunciKapal(isi);
  if (/ballast|balast|\bbalas\b|压载/.test(t)) return 'ballast';
  if (/tawar|fresh|minum|potable|淡水|饮用水/.test(t)) return 'airTawar';
  if (/lumas|\blub|slop|\bgot\b|bilge|sludge|limbah|滑油|污水|污油/.test(t)) return 'lain';
  return /bahan bakar|solar|fuel|diesel|燃油|燃料|柴油|\b(hfo|mfo|lsfo|mgo|mdo|hsd|bbm)\b/.test(t) ? 'bahanBakar' : '';
}
/**
 * Satu sounding per tangki kapal ini, yang waktunya paling dekat dengan surveinya (survei baru: yang terbaru). Tangki yang disounding dua kali
 * tidak terjumlah dua kali. mt NaN = soundingnya tidak punya berat.
 */
export function tangkiKapal(sounding, nama, waktu) {
  const kapal = kunciKapal(nama); const m = new Map();
  if (!kapal) return [];
  const jarak = (s) => { const x = Math.abs(Date.parse(s.waktu) - Date.parse(waktu)); return isNum(x) ? x : Infinity; };
  for (const s of sounding) {
    if (s.input?.objek !== 'kapal' || kunciKapal(s.namaKapal) !== kapal) continue;
    const kolom = kolomTangki(s.isiTangki);
    const id = JSON.stringify([kunciKapal(s.noTangki) || s.noTangki, kolom || kunciKapal(s.isiTangki)]);
    const x = {
      no: s.noTangki, isi: s.isiTangki || '', kolom, waktu: s.waktu, tz: s.tz, mt: isNum(s.hasil?.massaMT) ? s.hasil.massaMT : NaN,
      sama: String(s.waktu).slice(0, 10) === String(waktu).slice(0, 10), jarak: jarak(s),
    };
    const lama = m.get(id);
    if (!lama || x.jarak < lama.jarak || (x.jarak === lama.jarak && x.waktu > lama.waktu)) m.set(id, x);
  }
  return [...m.values()].sort((a, b) => String(a.no).localeCompare(String(b.no), 'id', { numeric: true }));
}
/** Jumlah per kolom tujuan. Tangki tanpa berat atau tanpa kolom tujuan tidak dihitung. */
export function jumlahTangki(tangki) {
  const j = {};
  for (const { kolom, mt } of tangki) if (kolom && isNum(mt)) j[kolom] = round((j[kolom] || 0) + mt, 3);
  return j;
}

/**
 * Konstanta di laporan sah sebelumnya untuk kapal yang sama; null bila tidak ada. Lightship yang berbeda dan laporan dari survei kosong yang sama tidak dibandingkan.
 * jauh = bedanya lebih dari 0,5% displacement survei kosong (ketelitian draft survey yang lazim), hanya untuk peringatan.
 */
export function konstantaLalu(d, laporan, r = hasil(d)) {
  if (!isNum(r.konstanta)) return null;
  const idKosong = (x) => (x.arah === 'bongkar' ? x.akhirId : x.awalId);
  const x = laporan.filter((y) => y.id !== d.id && waktuDraft(y) <= waktuDraft(d) && kunciKapal(y.namaKapal) === kunciKapal(d.namaKapal) && parseNum(y.kapal?.lightship) === parseNum(d.kapal.lightship)
    && !(idKosong(d) && idKosong(y) === idKosong(d)) && sah(y) && isNum(hasil(y).konstanta)).sort((a, b) => waktuDraft(a).localeCompare(waktuDraft(b))).at(-1);
  if (!x) return null;
  const { konstanta } = hasil(x); const beda = round(r.konstanta - konstanta, 3);
  const kosong = d.arah === 'bongkar' ? r.akhir : r.awal;
  return { waktu: waktuDraft(x), tz: x.tz, konstanta, beda, jauh: Math.abs(beda) > kosong.dispAir * 0.005 };
}
/** Waktu yang mewakili survei di daftar, saringan, dan rekap: kondisi akhir, atau awal bila akhirnya belum diisi. */
export const waktuDraft = (d) => d.akhir.waktu || d.awal.waktu || '';

/** Data untuk kode cek (verifikasi/{kode}) sekaligus bahan sidiknya. Isian kosong tidak ditulis. */
const terisi = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => String(v ?? '').trim()));
const keterangan = (d) => ({ namaKapal: d.namaKapal || '', barang: d.barang || '', lokasi: d.lokasi || '', perusahaan: d.perusahaan || '', wakil: d.wakil || '', catatan: d.catatan || '' });
const penyusun = (d) => ({ tz: d.tz || '', petugas: { nama: d.petugas?.nama || '', nip: d.petugas?.nip || '' }, kantor: d.kantor || '' });
export const jsonDraft = (d) => JSON.stringify({
  t: 'ds', v: 1, arah: d.arah, ...keterangan(d), kapal: terisi(d.kapal), awal: terisi(d.awal), akhir: terisi(d.akhir), ...penyusun(d),
  mt: hasil(d).muatan,
});
/** Saat survei dibaca. Survei antara (di tengah kegiatan) hanya catatan perkembangan: tidak pernah dipakai di Laporan Berat Muatan. */
export const KONDISI = { awal: 'Awal', antara: 'Antara', akhir: 'Akhir' };
export const kondisiSurvei = (d) => (Object.hasOwn(KONDISI, d.kondisi) ? d.kondisi : 'awal');
/** Laporan Berat Kapal (satu survei). mt = displacement bersih, bukan berat muatan. */
export const jsonSurvei = (d) => JSON.stringify({
  t: 'sv', v: 1, kondisi: kondisiSurvei(d), ...keterangan(d), kapal: terisi(d.kapal), awal: terisi(d.awal), akhir: {},
  ...penyusun(d), mt: hasilSurvei(d).bersih,
});
