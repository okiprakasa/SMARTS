// Mesin hitung sounding barang curah (cair) dalam tangki darat.
//
// Alur perhitungan (sama dengan versi Android, dengan perbaikan pembulatan):
//   1. Tinggi cairan rata-rata  = rata-rata simplo/duplo/triplo yang diisi (satu bacaan cukup), dibulatkan ke 1 mm
//   2. Suhu cairan rata-rata    = rata-rata atas/tengah/bawah, dibulatkan (default 0,1 °C)
//   3. Tinggi terkoreksi (mm)   = tinggi rata-rata + tinggi meja ukur
//   4. Pembacaan tabel kalibrasi:
//        - level cm  = tinggi terkoreksi dibulatkan ke bawah per 10 mm
//        - sisa mm   = tinggi terkoreksi - level cm
//      Metode Fraksi     : V app = V tabel(cm) + V fraksi(mm)
//      Metode Interpolasi: V app = V1 + (sisa mm / 10) × (V2 − V1); V2 boleh kosong bila sisa mm tepat 0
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

//
// Isian tambahan, hanya ada di input bila dipakai (tanpa ini hasilnya sama persis dengan alur di atas):
//   - ullageAcuan (mm): bacaan tinggi[] adalah ruang kosong; tinggi cairan = tinggi acuan − ullage rata-rata
//   - airBebas (L)    : dikurangkan dari V app sebelum faktor koreksi (API MPMS 12.1.1: (TOV − FW) × CTSh)
//   - atapBerat (kg)  : tangki beratap apung. Atap mendesak cairan seberat dirinya: V obs = (V app − air bebas) × faktor − koreksi atap
//     (API MPMS 12.1.1). Koreksi (L) = berat ÷ density pada suhu cairan (minyak bumi: density 15 °C × VCF).
//     atapAcuan (kg/L) hanya ada bila tabel tangkinya sudah memuat koreksi pada density itu: yang dikurangkan tinggal selisihnya,
//     berat ÷ density cairan − berat ÷ density acuan (boleh minus)
//   - vcf (minyak bumi; density = density 15 °C): volume 15 °C = volume × VCF, dikurangi BSW (%), lalu × density.
//     udara = true: massa di udara, density dikurangi 0,0011 kg/L (daya apung udara)

import { fmt, fmtRaw, round, isNum, parseNum, kasar, teksKisaran } from './util.js';

export const APUNG_UDARA = 0.0011;
/** Volume (L) yang masih harus dikurangkan karena didesak atap apung; NaN bila datanya belum lengkap. */
export function koreksiAtap(i) {
  const rho = 'vcf' in i ? i.density * i.vcf : i.density; // pada suhu cairan
  if (!(i.atapBerat > 0) || !(rho > 0) || ('atapAcuan' in i && !(i.atapAcuan > 0))) return NaN;
  return i.atapBerat / rho - ('atapAcuan' in i ? i.atapBerat / i.atapAcuan : 0);
}
/** Volume dan density turunan dari isian tambahan; dipakai hitung() dan saat membaca kembali laporan dari QR (tautan.js). */
export function lengkapiHasil(i, r) {
  if (isNum(i.ullageAcuan) && isNum(r.tinggiRata)) r.ullageRata = round(i.ullageAcuan - r.tinggiRata, 3);
  if (isNum(i.airBebas)) r.vBersih = round(r.vApp - i.airBebas, 3);
  if ('atapBerat' in i && i.objek !== 'kapal') {
    const v = koreksiAtap(i);
    if (isNum(v)) {
      r.vAtap = round(v, 3);
      if (isNum(r.vObs)) r.vDinding = round(r.vObs + r.vAtap, 3); // volume sesudah faktor koreksi, sebelum koreksi atap
    }
  }
  if (!('vcf' in i)) return r;
  r.volume15 = round(r.volumeKL * i.vcf, 3);
  r.volumeNet = isNum(i.bsw) ? round(r.volume15 * (1 - i.bsw / 100), 3) : r.volume15;
  r.densityPakai = i.udara ? round(i.density - APUNG_UDARA, 5) : i.density;
  return r;
}

const ATAP_RENDAH = 2500; // mm; kaki atap apung umumnya 1,6–2,2 m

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

/**
 * Bacaan pita (mm) seperti yang diketik, bila tampak diketik dalam satuan lain: { mm, meter }, selain itu null.
 * Tinggi cairan dan tinggi acuan dicurigai bila di bawah 100 mm atau berkoma; ullage kecil wajar (tangki hampir penuh), jadi hanya bila berkoma.
 * meter = bacaannya dalam mm bila yang diketik ternyata meter (paling tinggi 30 m), NaN bila tidak masuk akal. 0 bukan salah satuan.
 */
export function salahSatuan(teks, ullage = false) {
  const mm = parseNum(teks);
  const koma = !Number.isInteger(mm) || String(teks).includes(',');
  if (!(mm > 0) || (!koma && (ullage || mm >= 100))) return null;
  return { mm, meter: mm <= 30 ? round(mm * 1000, 0) : NaN };
}

/** Density yang tampak ditulis dalam kg/m³ (904,6), bukan MT/KL (0,9046). */
export const densityKgM3 = (d) => d >= 500 && d <= 2000;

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
 * @param {object} i input: metode, tinggi[3], suhu[3] (di bawah 0 hanya diterima bila suhuMinus true: sudah dipastikan petugas), suhuKalibrasi, tinggiMeja, muai,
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

  const ullage = 'ullageAcuan' in i;
  const minyak = 'vcf' in i;
  r.tinggiRataRaw = ullage ? i.ullageAcuan - avg(tinggi) : avg(tinggi);
  r.tinggiRata = round(r.tinggiRataRaw, o.desTinggi);
  r.suhuRataRaw = avg(suhu);
  r.suhuRata = round(r.suhuRataRaw, o.desSuhu);

  if (!tinggi.length) err.push(ullage ? 'Ullage belum diisi' : 'Tinggi cairan belum diisi');
  if (tinggi.some((t) => t < 0)) err.push(ullage
    ? 'Ullage tidak boleh negatif. Hapus tanda minusnya, lalu cocokkan dengan bacaan pita.'
    : 'Tinggi cairan tidak boleh negatif. Hapus tanda minusnya, lalu cocokkan dengan bacaan pita.');
  if (ullage && !isNum(i.ullageAcuan)) err.push('Tinggi acuan belum diisi');
  else if (ullage && r.tinggiRataRaw < 0) err.push('Ullage lebih besar dari tinggi acuan. Periksa lagi datanya.');
  if (tinggi.length > 1 && Math.max(...tinggi) - Math.min(...tinggi) > 3) {
    warn.push(`Selisih bacaan tinggi cairan ${String(round(Math.max(...tinggi) - Math.min(...tinggi), 1)).replace('.', ',')} mm (> 3 mm). Sebaiknya ukur ulang.`);
  }
  if (!suhu.length) err.push('Suhu cairan belum diisi');
  else if (suhu.some((t) => t > 250)) err.push('Suhu cairan di atas 250 °C tidak mungkin. Umumnya 20 sampai 80 °C. Periksa koma dan satuannya.');
  else if (suhu.some((t) => t < -200)) err.push('Suhu cairan di bawah -200 °C tidak mungkin. Periksa koma dan satuannya.');
  else if (!i.suhuMinus && suhu.some((t) => t < 0)) err.push('Suhu cairan minus belum dipastikan. Centang pertanyaannya di Langkah 1, atau hapus tanda minusnya bila salah ketik.');
  else {
    if (suhu.some((t) => t > 100)) warn.push('Suhu cairan di atas 100 °C tidak lazim. Pastikan satuannya °C.');
    const sel = Math.max(...suhu) - Math.min(...suhu);
    if (suhu.length > 1 && sel > 5) warn.push(`Selisih suhu atas/tengah/bawah ${String(round(sel, 1)).replace('.', ',')} °C (> 5 °C). Sebaiknya ukur ulang.`);
  }
  if (!isNum(i.tinggiMeja)) err.push('Tinggi meja ukur belum diisi');
  else if (i.tinggiMeja > 5000) err.push('Tinggi meja ukur lebih dari 5.000 mm tidak mungkin. Umumnya 0 sampai 300 mm. Periksa satuannya.');
  else if (i.tinggiMeja > 500) warn.push('Tinggi meja ukur lebih dari 500 mm tidak lazim, umumnya 0 sampai 300 mm. Cocokkan dengan dokumen tabel kalibrasi.');
  else if (i.tinggiMeja < 0) err.push('Tinggi meja ukur tidak boleh negatif. Salin dari tabel kalibrasi, atau isi 0 bila tabelnya sudah dihitung dari meja ukur.');
  if (!isNum(i.suhuKalibrasi)) err.push('Suhu kalibrasi tangki belum diisi');
  else if (i.suhuKalibrasi < 0) err.push('Suhu kalibrasi tangki tidak boleh negatif. Salin dari dokumen tabel kalibrasi, umumnya 15–40 °C.');
  else if (i.suhuKalibrasi > 60 || (i.suhuKalibrasi < 10 && !kapal)) warn.push('Suhu kalibrasi tangki tidak lazim (umumnya 15–40 °C). Periksa tabel kalibrasi.');
  if (!isNum(i.muai)) err.push('Koefisien muai tangki belum diisi');
  else if (i.muai < 0) err.push('Koefisien muai tangki tidak boleh negatif. Salin dari dokumen tabel kalibrasi, misalnya 0,0000348.');
  else if (i.muai > 0.001) err.push('Koefisien muai tangki terlalu besar. Umumnya 0,00002 sampai 0,00006 per °C, misalnya 0,0000348. Periksa jumlah nolnya.');
  else if (i.muai > 0.0001) warn.push('Koefisien muai tidak lazim, umumnya 0,00002 sampai 0,00006 per °C. Periksa jumlah nolnya, dan pastikan bukan koefisien muai cairannya.');
  else if (i.muai > 0 && i.muai < 0.00002)
    warn.push('Koefisien muai ini tampak seperti koefisien muai linier baja (α ≈ 0,0000116). Tabel kalibrasi tangki umumnya mencantumkan koefisien koreksi dinding, misalnya 0,0000348 per °C. Pastikan nilainya sama dengan dokumen tabel kalibrasi.');
  if (!isNum(i.density)) err.push('Density cairan belum diisi');
  else if (i.density <= 0) err.push('Density harus lebih dari 0');
  else if (densityKgM3(i.density)) err.push(`Density ${fmtRaw(i.density)} tampaknya dalam kg/m³. Dalam MT/KL (= kg/L), ketik ${fmtRaw(round(i.density / 1000, 6))}.`);
  else if ((i.density < 0.3 && !(i.udara && i.density <= APUNG_UDARA)) || i.density > 3) err.push(`Density ${fmtRaw(i.density)} tidak mungkin. Cairan umumnya 0,5 sampai 2,0 MT/KL (= kg/L). Periksa komanya.`);
  else if (i.density < 0.5 || i.density > 2) warn.push('Density tidak lazim (umumnya 0,5–2,0 MT/KL). Pastikan satuannya MT/KL (= kg/L).');
  else if ('vcf' in i && i.density > 1.1) warn.push(`Density 15 °C ${fmtRaw(i.density)} tidak lazim untuk minyak bumi, umumnya 0,65 sampai 1,05 kg/L. Periksa angkanya di hasil laboratorium.`);

  if (isNum(r.tinggiRata) && isNum(i.tinggiMeja)) {
    r.tinggiTerkoreksiMm = round(r.tinggiRata + i.tinggiMeja + koreksiTrim, 3);
    r.tinggiTerkoreksiM = round(r.tinggiTerkoreksiMm / 1000, 3);
    if (r.tinggiTerkoreksiMm < 0) err.push('Tinggi terkoreksi negatif. Periksa koreksi trim/list.');
    if (r.tinggiTerkoreksiMm > 60000) err.push('Tinggi cairan lebih dari 60 m tidak mungkin, umumnya di bawah 25 m. Periksa jumlah digitnya dan pastikan satuannya milimeter.');
    if (kapal && Math.abs(koreksiTrim) > 1000) warn.push('Koreksi trim/list lebih dari 1.000 mm tidak lazim. Pastikan satuannya milimeter.');
    r.tabel = infoTabel(r.tinggiTerkoreksiMm);
  }

  // volume app dari tabel kalibrasi
  if (r.tabel) {
    if (i.metode === 'fraksi') {
      const vf = r.tabel.sisaMm === 0 ? 0 : i.vFraksi;
      if (!isNum(i.v1)) err.push(`Volume tabel kalibrasi (${r.tabel.cmM.toFixed(2).replace('.', ',')} m) belum diisi`);
      if (!isNum(vf)) err.push(`Volume tabel fraksi (${r.tabel.sisaMm} mm) belum diisi`);
      if (isNum(i.v1) && i.v1 < 0) err.push('Volume tabel kalibrasi tidak boleh negatif. Salin lagi angkanya dari tabel kalibrasi.');
      if (isNum(vf) && vf < 0) err.push('Volume tabel fraksi tidak boleh negatif. Salin lagi angkanya dari tabel fraksi.');
      if (isNum(i.v1) && isNum(vf)) {
        r.vFraksi = vf;
        r.vApp = round(i.v1 + vf, o.desVolume);
      }
    } else {
      if (!isNum(i.v1)) err.push(`Volume tabel kalibrasi (${r.tabel.cmM.toFixed(2).replace('.', ',')} m) belum diisi`);
      const tanpaV2 = r.tabel.sisaMm === 0 && !isNum(i.v2); // tepat di baris cm: V app = V1, dan di baris terakhir tabel V2 memang tidak ada
      if (!isNum(i.v2) && !tanpaV2) err.push(`Volume tabel kalibrasi (${r.tabel.nextCmM.toFixed(2).replace('.', ',')} m) belum diisi`);
      if (isNum(i.v1) && i.v1 < 0) err.push(`Volume tabel kalibrasi (${r.tabel.cmM.toFixed(2).replace('.', ',')} m) tidak boleh negatif. Salin lagi angkanya dari baris itu di tabel kalibrasi.`);
      if (isNum(i.v2) && i.v2 < 0) err.push(`Volume tabel kalibrasi (${r.tabel.nextCmM.toFixed(2).replace('.', ',')} m) tidak boleh negatif. Salin lagi angkanya dari baris itu di tabel kalibrasi.`);
      if (isNum(i.v1) && isNum(i.v2) && i.v2 < i.v1) {
        // tabel kalibrasi selalu naik: makin tinggi cairan, makin besar volumenya
        err.push(`Volume tabel ${r.tabel.nextCmM.toFixed(2).replace('.', ',')} m lebih kecil dari ${r.tabel.cmM
          .toFixed(2)
          .replace('.', ',')} m. Seharusnya lebih besar. Mungkin dua angka itu tertukar atau salah baris.`);
      }
      if (isNum(i.v1) && tanpaV2) {
        r.fraksiInterpolasi = 0;
        r.vMid = i.v1;
        r.vApp = round(i.v1, o.desVolume);
      } else if (isNum(i.v1) && isNum(i.v2)) {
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

  if (isNum(i.airBebas)) {
    if (i.airBebas < 0) err.push('Volume air bebas tidak boleh negatif. Hapus tanda minusnya, atau kosongkan bila tidak ada air bebas.');
    else if (isNum(r.vApp) && i.airBebas > r.vApp) err.push('Volume air bebas lebih besar dari volume di tabel. Periksa lagi datanya.');
    else if (isNum(r.vApp) && r.tinggiTerkoreksiMm > 3000 && i.airBebas > r.vApp * 0.05) warn.push(`Volume air bebas ${fmt((i.airBebas / r.vApp) * 100, 1)}% dari isi tangki tidak lazim, umumnya di bawah 1%. Periksa lagi tinggi airnya di tabel.`);
  }
  const atap = 'atapBerat' in i && !kapal;
  if (atap) {
    if (!isNum(i.atapBerat)) err.push('Berat atap apung belum diisi');
    else if (i.atapBerat <= 0) err.push('Berat atap apung harus lebih dari 0. Kosongkan bila atap tangkinya tidak mengapung.');
    else if (i.atapBerat < 500) warn.push('Berat atap apung kurang dari 500 kg tidak lazim. Pastikan satuannya kg, bukan ton.');
    if ('atapAcuan' in i) {
      if (!isNum(i.atapAcuan)) err.push('Density acuan atap belum diisi');
      else if (i.atapAcuan <= 0) err.push('Density acuan atap harus lebih dari 0');
      else if (i.atapAcuan < 0.5 || i.atapAcuan > 1.2) warn.push('Density acuan atap tidak lazim (umumnya 0,6–1,0). Pastikan satuannya kg/L.');
    }
    if (i.atapBerat > 0 && r.tinggiTerkoreksiMm < ATAP_RENDAH) warn.push('Cairannya rendah. Cocokkan dengan zona kritis di dokumen tabel: di bawah zona itu atap masih berdiri di kakinya, jadi kosongkan berat atapnya.');
  }
  if (minyak) {
    if (!isNum(i.vcf)) err.push('VCF belum diisi');
    else if (i.vcf <= 0) err.push('VCF harus lebih dari 0');
    else if (i.vcf < 0.6 || i.vcf > 1.15) err.push(`VCF ${fmtRaw(i.vcf)} tidak mungkin, umumnya 0,9 sampai 1,02. Periksa komanya.`);
    else if (isNum(r.suhuRata)) {
      // muai minyak bumi berkisar 0,0005-0,0013 per °C; di luar itu biasanya salah baris atau salah kolom
      const beda = r.suhuRata - 15;
      const batas = [1 - 0.0005 * beda, 1 - 0.0013 * beda].sort((a, b) => a - b);
      if (i.vcf < batas[0] - 0.002 || i.vcf > batas[1] + 0.002) warn.push(`VCF ${fmtRaw(i.vcf)} tidak lazim untuk suhu cairan ini, umumnya ${fmt(batas[0], 4)} sampai ${fmt(batas[1], 4)}. Periksa baris suhu dan density 15 °C di tabel.`);
    }
    if (isNum(i.bsw) && (i.bsw < 0 || i.bsw >= 100)) err.push('BSW harus antara 0 dan 100%');
    else if (i.bsw > 5) warn.push(`BSW ${fmtRaw(i.bsw)}% tidak lazim, umumnya di bawah 1%. Cocokkan dengan hasil laboratorium.`);
    if (i.udara && i.density > 0 && i.density <= APUNG_UDARA) err.push('Density harus lebih dari 0');
  }

  if (isNum(r.vApp) && isNum(r.faktorKoreksi)) {
    lengkapiHasil(i, r); // vBersih dan vAtap dulu
    r.vObs = round((r.vBersih ?? r.vApp) * r.faktorKoreksi, o.desVolume);
    if (isNum(r.vAtap)) {
      if (r.vAtap > r.vObs) err.push('Koreksi atap apung lebih besar dari volume cairannya. Periksa berat atapnya.');
      r.vObs = round(r.vObs - r.vAtap, o.desVolume);
    }
    r.volumeKL = round(r.vObs / 1000, 3);
    lengkapiHasil(i, r);
    if (isNum(i.density) && i.density > 0) {
      r.massaMT = round(minyak ? r.volumeNet * r.densityPakai : r.volumeKL * i.density, o.desMassa);
      r.kgm = round(r.massaMT * 1000, 0);
    }
  }

  // pengaman terakhir: hasil perhitungan tidak boleh negatif
  if (!err.length && [r.vApp, r.vObs, r.massaMT].some((v) => isNum(v) && v < 0)) {
    err.push('Hasil perhitungan negatif. Periksa lagi datanya.');
  }

  r.ok = err.length === 0 && isNum(r.massaMT);
  // baru sesudah lengkap: selagi mengetik, duplo dan triplo memang belum diisi
  if (r.ok && tinggi.length === 1) {
    warn.push(ullage
      ? 'Ullage baru diukur sekali. Ukur sekali lagi dan isi di Duplo, supaya salah baca ketahuan.'
      : 'Tinggi cairan baru diukur sekali. Ukur sekali lagi dan isi di Duplo, supaya salah baca ketahuan.');
  }
  return r;
}

/**
 * Uji peka: perubahan berat (KGM) bila tinggi meleset 1 mm atau suhu meleset 1 °C. Dihitung ulang dengan hitung(), satu isian diubah.
 * NaN bila tidak bisa diketahui dari isian yang ada: tinggi yang digeser keluar dari baris tabelnya, atau VCF yang harus dibaca lagi di tabel.
 * rhoPada(suhu) = density dari suhu lain, yang ikut berubah bersama suhu; fraksi = Map tabel fraksi tangki (mm → liter).
 */
export function ujiPeka(i, opts, { rhoPada = null, fraksi = null } = {}) {
  const r = hitung(i, opts);
  if (!r.ok) return { tinggi: NaN, suhu: NaN };
  const beda = (ubah) => { const h = hitung({ ...i, ...ubah }, opts); return h.ok && h.tabel.cmMm === r.tabel.cmMm ? Math.abs(h.kgm - r.kgm) : NaN; };
  const geser = (mm) => {
    const x = { tinggi: i.tinggi.map((v) => v + ('ullageAcuan' in i ? -mm : mm)) };
    if (i.metode === 'fraksi') { // sisa mm-nya lain, jadi volumenya dibaca lagi di tabel fraksi tangki itu
      const { sisaMm } = r.tabel;
      if (sisaMm && fraksi?.get(sisaMm) !== i.vFraksi) return NaN;
      x.vFraksi = fraksi?.get(sisaMm + mm);
    }
    return beda(x);
  };
  const naik = geser(1);
  const suhu = i.suhu.map((v) => v + 1);
  return { tinggi: isNum(naik) ? naik : geser(-1), suhu: 'vcf' in i ? NaN : beda({ suhu, ...(rhoPada && { density: rhoPada(hitung({ ...i, suhu }, opts).suhuRata) }) }) };
}

/**
 * Salah ketik/baca tabel: pada tangki tegak, tambahan volume per cm kira-kira sama dengan V1 ÷ tinggi.
 * Hanya peringatan, longgar (di luar 0,5–2 kali), dan dilewati di bawah 1 m karena dasar tangki tidak rata.
 */
function periksaTabel(i, r, warn) {
  const { cmMm, sisaMm } = r.tabel;
  if (r.tinggiTerkoreksiMm > 30000 && r.tinggiTerkoreksiMm <= 60000) warn.push('Tinggi cairan lebih dari 30 m tidak lazim. Pastikan satuannya milimeter.');
  if (cmMm < 1000 || !(i.v1 > 0)) return;
  const perMm = i.v1 / cmMm; // liter tiap mm = luas alas tangki dalam m²
  const garisTengah = fmt(Math.sqrt(perMm / 0.7854), 1);
  if (cmMm >= 2000 && perMm < 1) warn.push(`Volume tabel ${fmt(i.v1, 0)} L terlalu sedikit untuk tinggi ${fmt(cmMm / 1000, 2)} m, karena garis tengah tangkinya hanya sekitar ${garisTengah} m. Periksa jumlah digitnya dan pastikan satuannya liter.`);
  else if (perMm > 12000) warn.push(`Volume tabel ${fmt(i.v1, 0)} L terlalu banyak untuk tinggi ${fmt(cmMm / 1000, 2)} m, karena garis tengah tangkinya sekitar ${garisTengah} m. Periksa jumlah digitnya.`);
  if (i.objek !== 'kapal' && perMm >= 1 && i.atapBerat > perMm * 500) warn.push(`Berat atap apung ${fmt(i.atapBerat, 0)} kg terlalu berat untuk tangki ini, umumnya ${kasar(perMm * 30, 2)} sampai ${kasar(perMm * 150, 2)} kg. Periksa jumlah digitnya.`);
  const janggal = (v, wajar) => v < wajar * 0.5 || v > wajar * 2;
  const kisaran = (wajar, v) => teksKisaran(wajar * 0.9, wajar * 1.1, v); // 10% di sekitar perkiraan
  const kira = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '.');
  if (i.metode === 'fraksi') {
    if (sisaMm > 0 && i.vFraksi >= 0 && janggal(i.vFraksi, perMm * sisaMm))
      warn.push(`Volume fraksi tidak sebanding dengan tabel kalibrasi (wajarnya sekitar ${kisaran(perMm * sisaMm, i.vFraksi)} L). Periksa baris dan jumlah digitnya.`);
  } else if (i.v2 > i.v1 && i.v2 - i.v1 > perMm * 0.7 && i.v2 - i.v1 < perMm * 1.5) {
    // sekitar sepersepuluh perkiraan: paling sering karena tinggi diketik dalam cm, jadi terbaca sepuluh kali lebih pendek
    warn.push(`Selisih dua baris tabel ${kira(i.v2 - i.v1)} L sekitar sepuluh kali lebih kecil dari perkiraan. Bila tinggi diketik dalam cm, ganti ke mm (1.234 cm = 12340 mm). Bila sudah mm, periksa baris dan jumlah digitnya.`);
  } else if (i.v2 >= i.v1 && janggal(i.v2 - i.v1, perMm * 10)) {
    warn.push(`Selisih dua baris tabel ${kira(i.v2 - i.v1)} L tidak lazim (wajarnya sekitar ${kisaran(perMm * 10, i.v2 - i.v1)} L per cm). Periksa baris dan jumlah digitnya.`);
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

/**
 * Isian tambahan untuk ditampilkan (PDF, Cek Kode): [[label, nilai]]; kosong bila tidak dipakai.
 */
export const isianLain = (i, fmtRaw) => [
  ...(isNum(i.ullageAcuan) ? [['Tinggi Acuan', `${fmtRaw(i.ullageAcuan)} mm`]] : []),
  ...(isNum(i.airBebas) ? [['Volume Air Bebas', `${fmtRaw(i.airBebas)} L`]] : []),
  ...(isNum(i.atapBerat) ? [['Berat Atap Apung', `${fmtRaw(i.atapBerat)} kg`]] : []),
  ...(isNum(i.atapAcuan) ? [['Density Acuan Atap', `${fmtRaw(i.atapAcuan)} kg/L`]] : []),
  ...('vcf' in i ? [['VCF', fmtRaw(i.vcf)], ...(isNum(i.bsw) ? [['BSW', `${fmtRaw(i.bsw)}%`]] : []), ['Dasar Massa', i.udara ? 'Di udara (density dikurangi 0,0011 kg/L)' : 'Di ruang hampa']] : []),
];
/** Tahap hitungan tambahan: [nama, rumus dengan angka, hasil]. air = sebelum faktor koreksi, atap = setelah faktor koreksi (berakhir di volume obs), minyak = setelah volume KL, massa = rumus massa. */
export function tahapLain(i, h, { fmt, fmtRaw }) {
  const kl = (v) => `${fmt(v, 3)} KL`;
  const L = (v) => `${fmt(v, 3, true)} L`;
  const minyak = 'vcf' in i;
  const rho = minyak ? `(${fmtRaw(i.density)} × ${fmtRaw(i.vcf)})` : fmtRaw(i.density);
  const plus = h.vAtap < 0; // tabelnya sudah mengurangi terlalu banyak: selisihnya ditambahkan kembali
  return {
    ullage: isNum(h.ullageRata) ? [['Tinggi cairan', `${fmtRaw(i.ullageAcuan)} mm − ullage ${fmtRaw(h.ullageRata)} mm`, `${fmtRaw(h.tinggiRata)} mm`]] : [],
    air: isNum(h.vBersih) ? [['Volume tanpa air bebas', `${L(h.vApp)} − ${L(i.airBebas)}`, L(h.vBersih)]] : [],
    atap: isNum(h.vDinding) ? [
      ['Koreksi atap apung', isNum(i.atapAcuan) ? `${fmtRaw(i.atapBerat)} kg × (1 ÷ ${rho} − 1 ÷ ${fmtRaw(i.atapAcuan)})` : `${fmtRaw(i.atapBerat)} kg ÷ ${rho}`, `${plus ? '+' : '−'} ${L(Math.abs(h.vAtap))}`],
      ['Volume obs', `${L(h.vDinding)} ${plus ? '+' : '−'} ${L(Math.abs(h.vAtap))}`, L(h.vObs)]] : [],
    minyak: minyak && isNum(h.volume15) ? [['Volume 15 °C', `${kl(h.volumeKL)} × ${fmtRaw(i.vcf)}`, kl(h.volume15)],
      ...(isNum(i.bsw) ? [['Volume bersih 15 °C', `${kl(h.volume15)} × (1 − ${fmtRaw(i.bsw)} ÷ 100)`, kl(h.volumeNet)]] : [])] : [],
    massa: minyak
      ? `${isNum(h.volumeNet) ? kl(h.volumeNet) : '–'} × ${i.udara ? `(${fmtRaw(i.density)} − ${fmtRaw(APUNG_UDARA)})` : fmtRaw(i.density)}`
      : `${isNum(h.volumeKL) ? kl(h.volumeKL) : '–'} × ${fmtRaw(i.density)}`,
  };
}
