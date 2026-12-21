// Mesin hitung sounding barang curah (cair) dalam tangki darat.
//
// Alur perhitungan (sama dengan versi Android, dengan perbaikan pembulatan):
//   1. Tinggi cairan rata-rata  = rata-rata simplo/duplo/triplo, dibulatkan ke 1 mm
//   2. Suhu cairan rata-rata    = rata-rata atas/tengah/bawah, dibulatkan (default 0,1 °C)
//   3. Tinggi terkoreksi (mm)   = tinggi rata-rata + tinggi meja ukur
//   4. Pembacaan tabel kalibrasi:
//        - level cm  = tinggi terkoreksi dibulatkan ke bawah per 10 mm
//        - sisa mm   = tinggi terkoreksi - level cm
//      Metode Fraksi     : V app = V tabel(cm) + V fraksi(mm)
//      Metode Interpolasi: V app = V1 + (sisa mm / 10) × (V2 − V1)
//   5. Faktor koreksi tangki  = 1 + (suhu cairan − suhu kalibrasi) × koefisien muai
//                               (bawaan aplikasi: dibulatkan 5 desimal seperti CTSh pada API MPMS 12.1.1)
//   6. V obs (L)  = V app × faktor koreksi          (3 desimal)
//   7. Volume (KL)= V obs / 1000                    (3 desimal)
//   8. Massa (MT) = Volume (KL) × density (MT/KL)   (3 desimal)
//   9. KGM        = Massa × 1000                    (bilangan bulat)
//
// Setiap pembulatan dilakukan SEKALI pada digit tujuan (tanpa pembulatan bertingkat).
//
// Tangki kapal (objek: 'kapal'; air ballast, bahan bakar, muatan): tinggi terkoreksi = tinggi rata-rata + koreksi trim/list
// dari tabel kapal (boleh negatif, kosong = 0). Tanpa meja ukur dan tanpa koreksi muai dinding (faktor 1), karena tabel
// sounding kapal tidak memuatnya. Tahap lain sama.

import { round, isNum } from './util.js';

export const DEFAULT_OPTS = {
  desTinggi: 0, // desimal tinggi rata-rata (mm)
  desSuhu: 1,   // desimal suhu rata-rata (°C)
  desVolume: 3, // desimal liter
  desMassa: 3,  // desimal MT
  desFaktor: null, // desimal faktor koreksi tangki (null = tidak dibulatkan; API MPMS 12.1.1: 5)
};

const avg = (arr) => {
  const v = arr.filter(isNum);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN;
};

/** Informasi baris tabel yang perlu dibaca untuk tinggi terkoreksi (mm). */
export function infoTabel(tinggiTerkoreksiMm) {
  if (!isNum(tinggiTerkoreksiMm)) return null;
  const h = round(tinggiTerkoreksiMm, 3);
  const cmLevel = Math.floor(round(h / 10, 6)) * 10; // mm, kelipatan 10
  const sisa = round(h - cmLevel, 3); // 0 <= sisa < 10
  return {
    h,
    cmMm: cmLevel,
    cmM: round(cmLevel / 1000, 2),
    nextCmMm: cmLevel + 10,
    nextCmM: round((cmLevel + 10) / 1000, 2),
    sisaMm: sisa,
  };
}

/**
 * Hitung satu sounding.
 * @param {object} i input: metode, tinggi[3], suhu[3], suhuKalibrasi, tinggiMeja, muai,
 *                  v1, v2 (interpolasi), vFraksi (fraksi), density; objek 'kapal' + koreksiTrim (mm) untuk tangki kapal
 */
export function hitung(i, opts = {}) {
  const o = { ...DEFAULT_OPTS, ...opts };
  const err = [];
  const warn = [];
  const r = { ok: false, err, warn };

  const kapal = i.objek === 'kapal';
  if (kapal) i = { ...i, tinggiMeja: 0, muai: 0, suhuKalibrasi: 0 }; // tidak dipakai untuk kapal: tanpa pengaruh pada hasil
  const koreksiTrim = kapal && isNum(i.koreksiTrim) ? i.koreksiTrim : 0;
  const tinggi = (i.tinggi || []).filter(isNum);
  const suhu = (i.suhu || []).filter(isNum);

  r.tinggiRataRaw = avg(tinggi);
  r.tinggiRata = round(r.tinggiRataRaw, o.desTinggi);
  r.suhuRataRaw = avg(suhu);
  r.suhuRata = round(r.suhuRataRaw, o.desSuhu);

  if (!tinggi.length) err.push('Tinggi cairan belum diisi');
  if (tinggi.some((t) => t < 0)) err.push('Tinggi cairan tidak boleh negatif');
  if (tinggi.length > 1 && Math.max(...tinggi) - Math.min(...tinggi) > 3) {
    warn.push(`Selisih bacaan tinggi cairan ${String(round(Math.max(...tinggi) - Math.min(...tinggi), 1)).replace('.', ',')} mm (> 3 mm). Pertimbangkan pengukuran ulang.`);
  }
  if (tinggi.length && tinggi.length < 3) warn.push('Tinggi cairan diukur kurang dari 3 kali (simplo/duplo/triplo).');
  if (!suhu.length) err.push('Suhu cairan belum diisi');
  else if (suhu.some((t) => t < 0)) err.push('Suhu cairan tidak boleh negatif');
  else {
    if (suhu.some((t) => t > 100)) warn.push('Suhu cairan di atas 100 °C tidak lazim. Pastikan satuannya °C.');
    const sel = Math.max(...suhu) - Math.min(...suhu);
    if (suhu.length > 1 && sel > 5) warn.push(`Selisih suhu atas/tengah/bawah ${String(round(sel, 1)).replace('.', ',')} °C (> 5 °C). Pertimbangkan pengukuran ulang.`);
  }
  if (!isNum(i.tinggiMeja)) err.push('Tinggi meja ukur belum diisi');
  else if (i.tinggiMeja < 0) err.push('Tinggi meja ukur tidak boleh negatif');
  if (!isNum(i.suhuKalibrasi)) err.push('Suhu kalibrasi tangki belum diisi');
  else if (i.suhuKalibrasi < 0) err.push('Suhu kalibrasi tangki tidak boleh negatif');
  else if (i.suhuKalibrasi > 60) warn.push('Suhu kalibrasi tangki tidak lazim (umumnya 15–40 °C). Periksa tabel kalibrasi.');
  if (!isNum(i.muai)) err.push('Koefisien muai tangki belum diisi');
  else if (i.muai < 0) err.push('Koefisien muai tangki tidak boleh negatif');
  else if (i.muai > 0.001) warn.push('Koefisien muai tidak lazim (umumnya 0,00001–0,0001 per °C).');
  else if (i.muai > 0 && i.muai < 0.00002) warn.push('Koefisien muai ini tampak seperti koefisien muai linier baja (α ≈ 0,0000116). Tabel kalibrasi tangki umumnya mencantumkan koefisien koreksi dinding, misalnya 0,0000348 per °C. Pastikan nilainya sama dengan dokumen tabel kalibrasi.');
  if (!isNum(i.density)) err.push('Density cairan belum diisi');
  else if (i.density <= 0) err.push('Density harus lebih dari 0');
  else if (i.density < 0.5 || i.density > 2) warn.push('Density tidak lazim (umumnya 0,5–2,0 MT/KL). Pastikan satuannya MT/KL (= kg/L).');

  if (isNum(r.tinggiRata) && isNum(i.tinggiMeja)) {
    r.tinggiTerkoreksiMm = round(r.tinggiRata + i.tinggiMeja + koreksiTrim, 3);
    r.tinggiTerkoreksiM = round(r.tinggiTerkoreksiMm / 1000, 3);
    if (r.tinggiTerkoreksiMm < 0) err.push('Tinggi terkoreksi negatif. Periksa koreksi trim/list.');
    if (kapal && Math.abs(koreksiTrim) > 1000) warn.push('Koreksi trim/list lebih dari 1.000 mm tidak lazim. Pastikan satuannya milimeter.');
    r.tabel = infoTabel(r.tinggiTerkoreksiMm);
  }

  // volume app dari tabel kalibrasi
  if (r.tabel) {
    if (i.metode === 'fraksi') {
      const vf = r.tabel.sisaMm === 0 ? 0 : i.vFraksi;
      if (!isNum(i.v1)) err.push(`Volume tabel kalibrasi (${r.tabel.cmM.toFixed(2).replace('.', ',')} m) belum diisi`);
      if (!isNum(vf)) err.push(`Volume tabel fraksi (${r.tabel.sisaMm} mm) belum diisi`);
      if (isNum(i.v1) && i.v1 < 0) err.push('Volume tabel kalibrasi tidak boleh negatif');
      if (isNum(vf) && vf < 0) err.push('Volume tabel fraksi tidak boleh negatif');
      if (isNum(i.v1) && isNum(vf)) {
        r.vFraksi = vf;
        r.vApp = round(i.v1 + vf, o.desVolume);
      }
    } else {
      if (!isNum(i.v1)) err.push(`Volume tabel kalibrasi (${r.tabel.cmM.toFixed(2).replace('.', ',')} m) belum diisi`);
      if (!isNum(i.v2)) err.push(`Volume tabel kalibrasi (${r.tabel.nextCmM.toFixed(2).replace('.', ',')} m) belum diisi`);
      if (isNum(i.v1) && i.v1 < 0) err.push(`Volume tabel kalibrasi (${r.tabel.cmM.toFixed(2).replace('.', ',')} m) tidak boleh negatif`);
      if (isNum(i.v2) && i.v2 < 0) err.push(`Volume tabel kalibrasi (${r.tabel.nextCmM.toFixed(2).replace('.', ',')} m) tidak boleh negatif`);
      if (isNum(i.v1) && isNum(i.v2) && i.v2 < i.v1) {
        // tabel kalibrasi selalu naik: makin tinggi cairan, makin besar volumenya
        err.push(`Volume tabel ${r.tabel.nextCmM.toFixed(2).replace('.', ',')} m lebih kecil dari ${r.tabel.cmM.toFixed(2).replace('.', ',')} m. Tidak mungkin: volume tabel kalibrasi selalu bertambah seiring tinggi. Periksa kembali pembacaan tabel (mungkin tertukar).`);
      }
      if (isNum(i.v1) && isNum(i.v2)) {
        r.fraksiInterpolasi = round(r.tabel.sisaMm / 10, 6);
        r.vMid = i.v1 + r.fraksiInterpolasi * (i.v2 - i.v1);
        r.vApp = round(r.vMid, o.desVolume);
      }
    }
    if (!kapal) periksaTabel(i, r, warn); // bentuk tangki kapal tidak tegak lurus: volumenya tidak sebanding dengan tinggi
  }

  if (isNum(r.suhuRata) && isNum(i.suhuKalibrasi) && isNum(i.muai)) {
    r.faktorKoreksiRaw = 1 + (r.suhuRata - i.suhuKalibrasi) * i.muai;
    r.faktorKoreksi = isNum(o.desFaktor) ? round(r.faktorKoreksiRaw, o.desFaktor) : r.faktorKoreksiRaw;
    if (r.faktorKoreksi <= 0) err.push('Faktor koreksi tangki tidak masuk akal (≤ 0). Periksa suhu dan koefisien muai.');
  }

  if (isNum(r.vApp) && isNum(r.faktorKoreksi)) {
    r.vObs = round(r.vApp * r.faktorKoreksi, o.desVolume);
    r.volumeKL = round(r.vObs / 1000, 3);
    if (isNum(i.density) && i.density > 0) {
      r.massaMT = round(r.volumeKL * i.density, o.desMassa);
      r.kgm = round(r.massaMT * 1000, 0);
    }
  }

  // pengaman terakhir: hasil perhitungan tidak boleh negatif
  if (!err.length && [r.vApp, r.vObs, r.massaMT].some((v) => isNum(v) && v < 0)) {
    err.push('Hasil perhitungan bernilai negatif. Periksa kembali data.');
  }

  r.ok = err.length === 0 && isNum(r.massaMT);
  return r;
}

/**
 * Salah ketik/baca tabel: pada tangki tegak, tambahan volume per cm kira-kira sama dengan V1 ÷ tinggi.
 * Hanya peringatan, longgar (di luar 0,5–2 kali), dan dilewati di bawah 1 m karena dasar tangki tidak rata.
 */
function periksaTabel(i, r, warn) {
  const { cmMm, sisaMm } = r.tabel;
  if (r.tinggiTerkoreksiMm > 30000) warn.push('Tinggi cairan lebih dari 30 m tidak lazim. Pastikan satuannya milimeter.');
  if (cmMm < 1000 || !(i.v1 > 0)) return;
  const perMm = i.v1 / cmMm;
  const janggal = (v, wajar) => v < wajar * 0.5 || v > wajar * 2;
  const kira = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '.');
  if (i.metode === 'fraksi') {
    if (sisaMm > 0 && i.vFraksi >= 0 && janggal(i.vFraksi, perMm * sisaMm)) warn.push(`Volume fraksi tidak sebanding dengan tabel kalibrasi (perkiraan sekitar ${kira(perMm * sisaMm)} L). Periksa baris dan jumlah digitnya.`);
  } else if (i.v2 >= i.v1 && janggal(i.v2 - i.v1, perMm * 10)) {
    warn.push(`Selisih dua baris tabel ${kira(i.v2 - i.v1)} L tidak lazim (perkiraan sekitar ${kira(perMm * 10)} L per cm). Periksa baris dan jumlah digitnya.`);
  }
}

/** Hasil satu pasangan sounding (awal − akhir) dalam MT. */
export function hasilPasangan(awalMT, akhirMT) {
  const a = isNum(awalMT) ? awalMT : 0;
  const b = isNum(akhirMT) ? akhirMT : 0;
  return round(a - b, 3);
}

export function totalHasil(list) {
  return round(list.reduce((s, v) => s + (isNum(v) ? v : 0), 0), 3);
}
