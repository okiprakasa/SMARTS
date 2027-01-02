// Tata letak dokumen PDF:
//  1. Laporan Hitung Barang Curah (per sounding, dengan QR Code tautan ke laporan versi web)
//  2. Berita Acara Pemeriksaan Fisik sebelum Pengajuan PEB dalam Bentuk Curah
//     (+ Lembar Lanjutan bila lebih dari 1 tangki/pasangan sounding)
//  3. Berita Acara Pengambilan Contoh Barang

import { PdfDoc, wrap, textWidth } from './pdf.js';
import { qrEncode } from './qr.js';
import { tautanLaporan } from './tautan.js';
import { isianLain, tahapLain } from './calc.js';
import {
  isNum, parseNum,
  fmt, fmtRaw, teksMeja, kgm, waktuPanjang, tglPanjang, parseLocal, HARI, BULAN, terbilang,
  nipSpasi, formatNpwp, singkatKantor, panjangKantor,
} from './util.js';

const m3 = (v) => `${fmt(v, 3)} m`;
const liter = (v) => `${fmt(v, 3, true)} L`;
const mtKgm = (mt) => `${fmt(mt, 3)} MT (${kgm(mt)} KGM)`;
const metodeNama = (s) => (s.input.metode === 'fraksi' ? 'Metode Fraksi' : 'Metode Interpolasi');

// ------------------------------------------------------------ helper umum

/** Tabel "label : nilai" dengan pembungkusan teks. Mengembalikan y baru. */
function kv(doc, rows, y, o) {
  const { xNum = null, xLabel, xColon, xVal, right, size = 10, lead = 12.5, font = 'normal' } = o;
  for (const r of rows) {
    const lines = wrap(r.v ?? '', right - xVal, size, font);
    if (xNum !== null && r.n) doc.text(r.n, xNum, y, { size, font });
    if (Array.isArray(r.l)) doc.runs(r.l.map((s) => ({ ...s, font: s.font || font })), xLabel, y, size);
    else doc.text(r.l, xLabel, y, { size, font });
    if (r.colon !== false) doc.text(':', xColon, y, { size, font });
    lines.forEach((ln, i) => doc.text(ln, xVal, y + i * lead, { size, font: r.font || font }));
    y += Math.max(1, lines.length) * lead;
  }
  return y;
}

function para(doc, str, x, y, maxW, { size = 10, lead = 12.5, font = 'normal', align = 'left' } = {}) {
  for (const ln of wrap(str, maxW, size, font)) {
    const xx = align === 'center' ? x + maxW / 2 : align === 'justify' ? x : x;
    doc.text(ln, xx, y, { size, font, align: align === 'center' ? 'center' : 'left' });
    y += lead;
  }
  return y;
}

function waktuTanpaHari(iso, tz) { return waktuPanjang(iso, tz, false); }
/** Format BAP PER-11/BC/2023: dd/mm/yy hh:mm (petunjuk pengisian nomor 13, 19, 28). */
function waktuBap(iso, tz) {
  const p = parseLocal(iso);
  if (!p) return '';
  const dd = (v) => String(v).padStart(2, '0');
  return `${dd(p.d)}/${dd(p.m)}/${String(p.y).slice(-2)} ${p.hh}:${p.mi}${tz ? ' ' + tz : ''}`;
}
const CATATAN_SOUNDING = '*) diisi dalam hal pemeriksaan dilakukan menggunakan metode sounding pada tangki';

/** Koreksi trim/list tangki kapal (mm); kosong = 0. */
const trim = (i) => (Number.isFinite(i.koreksiTrim) ? i.koreksiTrim : 0);

function isiQr(s) {
  const h = s.hasil;
  const i = s.input;
  const baris = [
    'LAPORAN HITUNG BARANG CURAH',
    s.perusahaan?.nama || '',
    `Tangki ${s.noTangki}`,
    waktuTanpaHari(s.waktu, s.tz),
    `Tinggi Cairan ${fmt(h.tinggiRata / 1000, 3)} m`,
    ...isianLain(i, fmtRaw).map((x) => x.join(' ')),
    `Suhu Cairan ${fmtRaw(h.suhuRata)} C`,
    ...(i.objek === 'kapal' ? [`Kapal ${s.namaKapal || ''}`, `Isi ${s.isiTangki || ''}`, `Koreksi Trim/List ${fmtRaw(trim(i))} mm`]
      : [`Suhu Kalibrasi ${fmtRaw(i.suhuKalibrasi)} C`, `Tinggi Meja ${fmtRaw(i.tinggiMeja)} mm`, `Koef. Muai ${fmtRaw(i.muai)}`]),
    `${metodeNama(s)}`,
    `Tabel ${fmt(h.tabel.cmM, 2)} m ${fmtRaw(i.v1)} L`,
    i.metode === 'fraksi'
      ? `Fraksi ${fmtRaw(h.tabel.sisaMm)} mm ${fmtRaw(h.vFraksi)} L`
      : `Tabel ${fmt(h.tabel.nextCmM, 2)} m ${isNum(i.v2) ? `${fmtRaw(i.v2)} L` : 'tidak dipakai'}`,
    `Density ${fmtRaw(i.density)} MT/KL`,
    `Tinggi Terkoreksi ${fmt(h.tinggiTerkoreksiM, 3)} m`,
    `Volume App ${fmt(h.vApp, 3, true)} L`,
    `Volume Obs ${fmt(h.vObs, 3, true)} L`,
    `Volume ${fmt(h.volumeKL, 3)} KL`,
    `Hasil ${fmt(h.massaMT, 3)} MT (${kgm(h.massaMT)} KGM)`,
    `${s.pegawai?.nama || ''}, NIP ${s.pegawai?.nip || ''}`,
    ...(s.emailPetugas ? [`Email ${s.emailPetugas}`] : []),
  ];
  return baris.join('\n');
}

/**
 * QR verifikasi di pojok kanan atas (sejajar kop), keterangannya rata kanan di sebelah kiri QR.
 * Letaknya sama di setiap dokumen dan tidak pernah menimpa isi atau ruang tanda tangan/cap.
 * Mengembalikan batas kiri keterangan, agar teks kop dibungkus sebelum menyentuhnya.
 */
const QR_POJOK = 58;
export function qrPojok(doc, v, kanan, atas, size = QR_POJOK) {
  const x = kanan - size;
  doc.qr(qrEncode(v.url, 'M'), x, atas, size);
  const xt = x - 7;
  const yt = atas + size / 2 - 12;
  doc.text('Pindai untuk cek', xt, yt, { size: 7, align: 'right' });
  doc.text('catatan SMARTS', xt, yt + 9, { size: 7, align: 'right' });
  doc.text(v.kodeTampil, xt, yt + 21, { size: 8.5, font: 'bold', align: 'right' });
  return xt - Math.max(textWidth('Pindai untuk cek', 7), textWidth('catatan SMARTS', 7), textWidth(v.kodeTampil, 8.5, 'bold')) - 10;
}
/** Batas kiri keterangan QR pojok tanpa menggambarnya (untuk membungkus teks kop lebih dulu). */
export const batasQrPojok = (v, kanan) => kanan - QR_POJOK - 7 - Math.max(textWidth('Pindai untuk cek', 7), textWidth('catatan SMARTS', 7), textWidth(v.kodeTampil, 8.5, 'bold')) - 10;

// ------------------------------------------------------------ 1. Laporan Hitung

// Tidak ada format baku untuk Laporan Hitung (hanya BA yang mengikuti lampiran peraturan), jadi tata letaknya bebas.
// Warna dipilih agar tetap terbaca bila dicetak hitam putih: teks tidak pernah bergantung pada warna saja.
export const BIRU = [22, 50, 92];
export const EMAS = [201, 154, 46];
export const LEMBUT = [241, 245, 250];
export const GARIS = [208, 216, 227];
export const REDUP = [84, 96, 112];
export const PUTIH = [255, 255, 255];
export const KIRI = 40;

/** PDF contoh: tulisan CONTOH besar di belakang isi dan keterangan di tepi atas, di setiap halaman. */
export function tandaiContoh(doc) {
  doc.capAir('CONTOH', 'CONTOH - DATA FIKTIF, JANGAN DIPAKAI');
}

/** Laporan Hitung selalu satu halaman: disusun longgar dulu, lalu makin rapat bila isinya (alamat, catatan) panjang. */
export async function pdfLaporanHitung(s, { verifikasi = null, contoh = false } = {}) {
  let qr = null;
  let keteranganQr = 'versi web laporan ini';
  if (!verifikasi) { // dicetak offline: QR berisi datanya sendiri, dicetak besar agar mudah dipindai
    try { qr = qrEncode(await tautanLaporan(s), 'L'); } catch (e) { console.warn('QR tautan', e); }
    if (!qr) { try { qr = qrEncode(isiQr(s), 'L'); keteranganQr = 'ringkasan data perhitungan'; } catch { /* terlalu panjang */ } }
  }
  let hasil;
  for (const rapat of [0, 1, 2, 3, 4]) {
    hasil = susunLaporanHitung(s, { verifikasi, qr, keteranganQr, rapat });
    if (hasil.muat) break;
  }
  if (contoh) tandaiContoh(hasil.doc);
  return hasil.doc;
}

/**
 * Tangki dengan tinggi isinya dan cara mengukurnya, mengikuti data soundingnya: tangki darat atau tangki kapal, diukur dari dasar
 * (bandul menyentuh meja ukur) atau ullage (ruang kosong di bawah titik acuan). Tinggi tangki tidak ada di datanya kecuali pada ullage,
 * jadi diperkirakan seperti di kalkulator dan gambarnya hanya ilustrasi.
 */
function gambarTangki(doc, x, y, w, t, i, h) {
  const AIR = [221, 234, 246]; const ISI = [232, 196, 112]; const PERMUKAAN = [214, 170, 74]; const DINDING = [62, 92, 138];
  const kapal = i.objek === 'kapal'; const ullage = isNum(i.ullageAcuan);
  const cairan = Math.max(0, h.tinggiRata);
  const penuh = ullage ? Math.max(i.ullageAcuan, cairan) : Math.max(kapal ? 8000 : 16000, cairan * 1.12);
  const wT = 74; const xT = x + (kapal ? 12 : 2); const atas = y + (kapal ? 13 : 17); const dasar = y + t - (kapal ? 21 : 13);
  const muka = dasar - (dasar - atas) * Math.min(1, cairan / penuh);
  if (kapal) { // potongan melintang lambung di air
    doc.kotak(x, atas + (dasar - atas) * 0.45, wT + 24, dasar + 9 - atas - (dasar - atas) * 0.45, { isi: AIR, r: 3 });
    doc.bidang([[xT - 6, atas - 4], [xT + wT + 6, atas - 4], [xT + wT + 6, dasar - 2], [xT + wT - 2, dasar + 6], [xT + 2, dasar + 6], [xT - 6, dasar - 2]], DINDING);
  } else {
    doc.bidang([[xT - 3, atas], [xT + wT / 2, atas - 8], [xT + wT + 3, atas]], DINDING);
    doc.line(x - 2, dasar + 1.5, xT + wT + 8, dasar + 1.5, 1.5, REDUP); // tanah
  }
  doc.kotak(xT, atas, wT, dasar - atas, { isi: PUTIH, garis: DINDING, lw: 1.4 });
  if (dasar - muka > 0.5) {
    doc.kotak(xT + 0.7, muka, wT - 1.4, dasar - muka - 0.7, { isi: ISI });
    doc.line(xT + 0.7, muka, xT + wT - 0.7, muka, 1.4, PERMUKAAN);
  }
  if (i.atapBerat > 0 && !kapal) doc.kotak(xT + 2, muka - 3.5, wT - 4, 3.5, { isi: REDUP }); // atap apung
  // pita ukur lewat lubang ukur: bandulnya di dasar, atau di permukaan bila ullage
  const xP = xT + 16; const ujung = ullage ? muka : dasar - 1.5;
  doc.kotak(xP - 4, atas - 7, 8, 7, { isi: REDUP });
  doc.line(xP, atas - 7, xP, ujung - 5, 0.8, [30, 30, 30]);
  doc.bidang([[xP - 2, ujung - 6], [xP + 2, ujung - 6], [xP + 2, ujung - 2.5], [xP, ujung], [xP - 2, ujung - 2.5]], [30, 30, 30]);
  if (!kapal && !ullage && i.tinggiMeja > 0) doc.kotak(xP - 7, dasar - 2, 14, 2, { isi: DINDING }); // meja ukur
  // panah ukuran di kanan tangki
  const xA = xT + wT + (kapal ? 18 : 11); const xL = xA + 7;
  const panah = (y1, y2, warna, tebal) => {
    for (const yy of [y1, y2]) doc.line(xA - 5, yy, xA + 3, yy, 0.5, warna);
    if (y2 - y1 < 1) return;
    doc.line(xA, y1, xA, y2, tebal, warna);
    const k = Math.min(3.5, (y2 - y1) / 2);
    doc.bidang([[xA, y1], [xA - 2, y1 + k], [xA + 2, y1 + k]], warna); doc.bidang([[xA, y2], [xA - 2, y2 - k], [xA + 2, y2 - k]], warna);
  };
  const ket = (yy, nama, nilai, tebal) => {
    doc.text(nama, xL, yy - 1.5, { size: 7, warna: REDUP });
    doc.text(nilai, xL, yy + 7.5, { size: tebal ? 8.5 : 7.5, font: tebal ? 'bold' : 'normal', warna: tebal ? BIRU : REDUP });
  };
  const mm = (v) => `${fmtRaw(v)} mm`;
  panah(muka, dasar, ullage ? REDUP : BIRU, ullage ? 0.6 : 1.1);
  const batas = (yy, a, b) => Math.max(a, Math.min(b, yy));
  if (ullage) {
    panah(atas, muka, BIRU, 1.1);
    const y1 = batas((atas + muka) / 2, atas + 2, dasar - 28);
    ket(y1, 'Ullage', mm(h.ullageRata), true);
    ket(batas((muka + dasar) / 2, y1 + 19, dasar - 6), 'Tinggi cairan', mm(h.tinggiRata), false);
  } else ket(batas((muka + dasar) / 2, atas + 8, dasar - 8), 'Tinggi cairan', mm(h.tinggiRata), true);
  doc.text('Ilustrasi, tidak menurut skala', x + w, y + t - 1, { size: 6.5, align: 'right', warna: REDUP });
}

function susunLaporanHitung(s, { verifikasi, qr, keteranganQr, rapat }) {
  const doc = new PdfDoc({ title: `Laporan Hitung Tangki ${s.noTangki}`, author: s.pegawai?.nama });
  const KANAN = doc.W - KIRI;
  const LEBAR = KANAN - KIRI;
  const h = s.hasil;
  const i = s.input;
  const kapal = i.objek === 'kapal';
  const fraksi = i.metode === 'fraksi';
  const uk = [9.5, 9.5, 9, 8.5, 8][rapat]; // ukuran huruf isi
  const br = [15, 14, 12.5, 11, 9.8][rapat]; // tinggi baris
  const sela = [15, 11, 8, 6, 4][rapat]; // jarak antarbagian

  // ---- kop
  let batas = KANAN;
  if (verifikasi) {
    try { qrPojok(doc, verifikasi, KANAN, 24, 62); batas = batasQrPojok(verifikasi, KANAN) - 4; } catch (e) { console.warn('QR verifikasi', e); }
  }
  const lebarJudul = batas - KIRI;
  let ukJudul = 16;
  while (ukJudul > 11 && textWidth('LAPORAN HITUNG BARANG CURAH', ukJudul, 'bold') > lebarJudul) ukJudul -= 0.5;
  doc.text('LAPORAN HITUNG BARANG CURAH', KIRI, 47, { size: ukJudul, font: 'bold', warna: BIRU });
  doc.text(`Hasil Pengukuran (Sounding) ${kapal ? 'Tangki Kapal' : 'Tangki Timbun'}`, KIRI, 62, { size: 10 });
  if (s.kantor?.kantor) wrap(singkatKantor(s.kantor.kantor), lebarJudul, 8.5).slice(0, 2).forEach((ln, n) => doc.text(ln, KIRI, 75 + n * 10, { size: 8.5, warna: REDUP }));
  doc.line(KIRI, 95, KANAN, 95, 2, BIRU);
  doc.line(KIRI, 97.6, KIRI + 90, 97.6, 1.2, EMAS);

  // ---- hasil akhir (paling dicari pembaca, jadi paling atas)
  let y = 97 + sela;
  const tHasil = 52;
  doc.kotak(KIRI, y, LEBAR, tHasil, { isi: LEMBUT, garis: GARIS, r: 5 });
  doc.kotak(KIRI, y + 8, 3.5, tHasil - 16, { isi: BIRU });
  doc.text(kapal ? `ISI TANGKI${s.isiTangki ? `: ${s.isiTangki.toUpperCase()}` : ''}` : 'HASIL AKHIR MUATAN', KIRI + 16, y + 15, { size: 7.5, font: 'bold', warna: REDUP });
  const wMt = doc.text(`${fmt(h.massaMT, 3)} MT`, KIRI + 16, y + 37, { size: 20, font: 'bold', warna: BIRU });
  doc.text(`${kgm(h.massaMT)} KGM`, KIRI + 16 + wMt + 12, y + 37, { size: 11, font: 'bold' });
  // minyak bumi: volume yang dikalikan density 15 °C, bukan volume pada suhu cairan
  const v15 = 'vcf' in i && isNum(h.volumeNet);
  const kecil = [v15 ? [isNum(i.bsw) ? 'Volume bersih 15 °C' : 'Volume 15 °C', `${fmt(h.volumeNet, 3)} KL`] : ['Volume', `${fmt(h.volumeKL, 3)} KL`], ['vcf' in i ? 'Density 15 °C' : 'Density', `${fmtRaw(i.density)} MT/KL`]];
  kecil.reverse().forEach(([l, v], n) => {
    const xk = KANAN - 14 - n * 92;
    doc.text(l, xk, y + 21, { size: 7.5, align: 'right', warna: REDUP });
    doc.text(v, xk, y + 35, { size: 9.5, font: 'bold', align: 'right' });
  });
  y += tHasil + sela;

  // ---- alat susun
  const judul = (t, x, lebar) => {
    doc.text(t, x, y + 9, { size: 10, font: 'bold', warna: BIRU });
    doc.line(x, y + 14, x + lebar, y + 14, 0.8, BIRU);
  };
  /** Baris "label  nilai" dengan garis tipis; mengembalikan y baru. */
  const daftar = (rows, x, lebar, y0, wLabel, kananRata = false) => {
    let yy = y0;
    rows.forEach(([l, v], n) => {
      const lines = wrap(v || '-', lebar - wLabel, uk);
      doc.text(l, x, yy + br * 0.7, { size: uk - 0.5, warna: REDUP });
      lines.forEach((ln, k) => doc.text(ln, kananRata ? x + lebar : x + wLabel, yy + br * 0.7 + k * (uk + 2), { size: uk, align: kananRata ? 'right' : 'left' }));
      yy += br + (lines.length - 1) * (uk + 2);
      if (n < rows.length - 1) doc.line(x, yy, x + lebar, yy, 0.4, GARIS);
    });
    return yy;
  };

  // ---- data umum
  const kondisi = [s.cuaca ? `Cuaca ${s.cuaca.toLowerCase()}` : '', s.catatan || ''].filter(Boolean).join('. ') || '-';
  judul('Data Umum', KIRI, LEBAR);
  const bergambar = rapat < 4; // isi yang sangat panjang: tempatnya untuk tulisan, tanpa gambar tangki
  const W_GAMBAR = 158; const yUmum = y + 17;
  const yDaftar = daftar([
    ...(kapal ? [['Nama Kapal', s.namaKapal]] : []),
    ['Nomor Tangki', s.noTangki],
    ['Nama Perusahaan', s.perusahaan?.nama],
    ['Alamat Perusahaan', s.perusahaan?.alamat],
    ['Waktu Sounding', waktuPanjang(s.waktu, s.tz, true)],
    ['Lokasi Sounding', s.lokasi],
    ['Kondisi Lapangan', kondisi],
  ], KIRI, bergambar ? LEBAR - W_GAMBAR - 18 : LEBAR, yUmum, bergambar ? 94 : 110);
  const tGambar = bergambar ? Math.max([96, 92, 84, 76][rapat], Math.min(112, yDaftar - yUmum - 4)) : 0;
  if (bergambar) gambarTangki(doc, KANAN - W_GAMBAR, yUmum + 4, W_GAMBAR, tGambar, i, h);
  y = Math.max(yDaftar, yUmum + 4 + tGambar) + sela;

  // ---- data lapangan (kiri) dan data tangki & tabel (kanan)
  const JARAK = 22;
  const wK = (LEBAR - JARAK) / 2;
  const xK = KIRI + wK + JARAK;
  judul('Data Lapangan', KIRI, wK);
  judul(kapal ? 'Data Tabel Tangki Kapal' : 'Data Tangki dan Tabel Kalibrasi', xK, wK);
  const yKolom = y + 17;
  // tabel bacaan: hanya titik yang diisi, rata-rata di kolom terakhir; satu bacaan cukup satu baris tanpa rata-rata
  const bacaan = (kepala, semua, angka, rata, y0) => {
    const terisi = semua.map((t, n) => [t, angka?.[n]]).filter(([, v]) => Number.isFinite(v));
    if (terisi.length < 2) return daftar([[kepala, terisi.length ? fmtRaw(terisi[0][1]) : rata]], KIRI, wK, y0, 110, true);
    const nama = terisi.map(([t]) => t); const nilai = terisi.map(([, v]) => v); const akhir = nama.length;
    const wKol = wK / (akhir + 1);
    const tKepala = br; const tNilai = br + 2;
    doc.text(kepala, KIRI, y0 + br * 0.7, { size: uk - 0.5, warna: REDUP });
    const ya = y0 + br;
    doc.kotak(KIRI, ya, wK, tKepala + tNilai, { garis: GARIS, r: 3 });
    doc.kotak(KIRI + akhir * wKol, ya + 0.3, wKol - 0.3, tKepala + tNilai - 0.6, { isi: LEMBUT, r: 3 });
    [...nama, 'Rata-rata'].forEach((t, n) => {
      const xc = KIRI + wKol * (n + 0.5);
      doc.text(t, xc, ya + tKepala * 0.72, { size: 7.5, align: 'center', warna: REDUP });
      doc.text(n === akhir ? rata : fmtRaw(nilai[n]), xc, ya + tKepala + tNilai * 0.6, { size: uk, align: 'center', font: n === akhir ? 'bold' : 'normal' });
    });
    return ya + tKepala + tNilai;
  };
  let yKiri = bacaan(isNum(i.ullageAcuan) ? 'Ullage (mm)' : 'Tinggi Cairan (mm)', ['Simplo', 'Duplo', 'Triplo'], i.tinggi, fmtRaw(h.ullageRata ?? h.tinggiRata), yKolom);
  yKiri = bacaan('Suhu Cairan (°C)', ['Atas', 'Tengah', 'Bawah'], i.suhu, fmtRaw(h.suhuRata), yKiri + 4);
  const yKanan = daftar([
    ...(kapal ? [['Koreksi Trim/List', `${fmtRaw(trim(i))} mm`]] : [
      ['Suhu Kalibrasi Tangki', `${fmtRaw(i.suhuKalibrasi)} °C`],
      ['Tinggi Meja Ukur', teksMeja(i.tinggiMeja)],
      ['Koefisien Muai Tangki', `${fmtRaw(i.muai)} per °C`]]),
    ['Metode Tabel', fraksi ? 'Fraksi' : 'Interpolasi'],
    [`Tabel ${fmt(h.tabel.cmM, 2)} m`, liter(i.v1)],
    fraksi ? [`Tabel Fraksi ${fmtRaw(h.tabel.sisaMm)} mm`, liter(h.vFraksi)] : [`Tabel ${fmt(h.tabel.nextCmM, 2)} m`, isNum(i.v2) ? liter(i.v2) : 'Tidak dipakai (sisa 0 mm)'],
    ['vcf' in i ? 'Density 15 °C' : 'Density Cairan', `${fmtRaw(i.density)} MT/KL`],
    ...(!kapal && isNum(i.airBebas) && parseNum(s.raw?.airTinggi) > 0 ? [['Tinggi Air', `${fmtRaw(parseNum(s.raw.airTinggi))} mm`]] : []),
    ...isianLain(i, fmtRaw),
  ], xK, wK, yKolom, 110, true);
  y = Math.max(yKiri, yKanan) + sela;

  // ---- perhitungan: tahap, cara hitung, hasil
  const fk = Number(h.faktorKoreksi.toPrecision(12));
  const fkMentah = Number.isFinite(h.faktorKoreksiRaw) && Math.abs(h.faktorKoreksiRaw - h.faktorKoreksi) > 1e-12 ? ` = ${fmtRaw(Number(h.faktorKoreksiRaw.toPrecision(12)))}` : '';
  const kt = trim(i);
  const lain = tahapLain(i, h, { fmt, fmtRaw });
  const tahap = [
    ...lain.ullage,
    ['Tinggi terkoreksi', kapal ? `${fmtRaw(h.tinggiRata)} mm ${kt < 0 ? '−' : '+'} ${fmtRaw(Math.abs(kt))} mm` : `${fmtRaw(h.tinggiRata)} mm + ${fmtRaw(i.tinggiMeja)} mm`, m3(h.tinggiTerkoreksiM)],
    ['Volume app', fraksi
      ? `${fmt(i.v1, 3, true)} + ${fmt(h.vFraksi, 3, true)}`
      : !isNum(i.v2)
      ? liter(i.v1)
      : `${fmt(i.v1, 3, true)} + ${fmtRaw(Number((h.tabel.sisaMm / 10).toPrecision(6)))} × (${fmt(i.v2, 3, true)} − ${fmt(i.v1, 3, true)})`, liter(h.vApp)],
    ...lain.air,
    ...(kapal ? [] : [
      ['Faktor koreksi tangki', `1 + (${fmtRaw(h.suhuRata)} − ${fmtRaw(i.suhuKalibrasi)}) × ${fmtRaw(i.muai)}${fkMentah}`, fmtRaw(fk)],
      [isNum(h.vDinding) ? 'Volume sebelum koreksi atap' : 'Volume obs', `${fmt(h.vBersih ?? h.vApp, 3, true)} × ${fmtRaw(fk)}`, liter(h.vDinding ?? h.vObs)]]),
    ...lain.atap,
    ['Volume', `${fmt(kapal ? h.vBersih ?? h.vApp : h.vObs, 3, true)} ÷ 1.000`, `${fmt(h.volumeKL, 3)} KL`],
    ...lain.minyak,
    ['Massa', 'vcf' in i ? lain.massa : `${fmt(h.volumeKL, 3)} × ${fmtRaw(i.density)}`, `${fmt(h.massaMT, 3)} MT`],
  ];
  judul(`Perhitungan ${metodeNama(s)}`, KIRI, LEBAR);
  y += 17;
  const xRumus = KIRI + 128;
  const wHasil = 100;
  tahap.forEach(([nama, rumus, nilai], n) => {
    const yb = y + br * 0.7;
    doc.text(`${n + 1}.`, KIRI, yb, { size: uk - 0.5, warna: REDUP });
    let un = uk;
    while (un > 6 && textWidth(nama, un) > xRumus - KIRI - 18) un -= 0.25;
    doc.text(nama, KIRI + 14, yb, { size: un });
    let ur = uk - 0.5;
    while (ur > 6 && textWidth(rumus, ur) > KANAN - wHasil - xRumus) ur -= 0.25;
    doc.text(rumus, xRumus, yb, { size: ur, warna: REDUP });
    doc.text(nilai, KANAN - 8, yb, { size: uk, align: 'right' });
    y += br;
    if (n < tahap.length - 1) doc.line(KIRI, y, KANAN, y, 0.4, GARIS);
  });
  y += 3;
  doc.kotak(KIRI, y, LEBAR, 21, { isi: BIRU, r: 3 });
  doc.text(kapal ? 'Isi Tangki' : 'Hasil Akhir Muatan', KIRI + 14, y + 14, { size: 10, font: 'bold', warna: PUTIH });
  doc.text(`${fmt(h.massaMT, 3)} MT  (${kgm(h.massaMT)} KGM)`, KANAN - 8, y + 14, { size: 10.5, font: 'bold', align: 'right', warna: PUTIH });
  y += 21;

  // ---- tanda tangan: ruang yang tersisa dibagi, agar tidak menumpuk kosong di kaki halaman
  const QR_BAWAH = 116;
  const kaki = doc.H - 48 - (qr ? QR_BAWAH + 8 : 0); // batas bawah isi
  const pokok = 14 + 13 + 40 + 13; // tinggi blok tanda tangan paling rapat
  const lega = kaki - (y + 16) - pokok;
  const tambahAtas = Math.max(0, Math.min(18, lega * 0.35));
  const tambahTtd = Math.max(0, Math.min(34, lega - tambahAtas));
  y += 16 + tambahAtas;
  const xR = xK;
  const kolomTtd = (x, atas, peran, nama, bawah) => {
    let yy = y + 9;
    doc.text(atas, x, yy, { size: 9, warna: REDUP });
    yy += 13;
    doc.text(peran, x, yy, { size: 10 });
    yy += 43 + tambahTtd;
    doc.text(nama || '', x, yy, { size: 10, font: 'bold' });
    doc.line(x, yy + 3.5, x + 190, yy + 3.5, 0.6);
    wrap(bawah || '', 200, 9).slice(0, 2).forEach((ln, n) => doc.text(ln, x, yy + 14.5 + n * 10.5, { size: 9 }));
    return yy + 17;
  };
  kolomTtd(KIRI, 'Mengetahui,', kapal ? 'Nakhoda/Wakil Pihak Kapal' : 'Eksportir/Pengguna Jasa', s.penggunaJasa?.nama, s.penggunaJasa?.jabatan);
  y = kolomTtd(xR, 'Disusun oleh,', 'Pemeriksa Bea dan Cukai', s.pegawai?.nama, `NIP ${nipSpasi(s.pegawai?.nip)}`);

  // ---- kaki: QR data (hanya bila offline) dan catatan
  if (qr) {
    const sisi = Math.max(90, Math.min(QR_BAWAH, doc.H - 52 - y)); // isi terpanjang: QR mengecil sedikit, tidak menimpa nama
    const yq = doc.H - 48 - sisi;
    doc.qr(qr, KIRI - 6, yq, sisi);
    doc.text(`Pindai untuk membuka ${keteranganQr}.`, KIRI + QR_BAWAH + 2, yq + sisi / 2 - 4, { size: 8 });
    doc.text('Dicetak saat offline, jadi belum tercatat di server SMARTS.', KIRI + QR_BAWAH + 2, yq + sisi / 2 + 7, { size: 8, warna: REDUP });
  }
  doc.line(KIRI, doc.H - 42, KANAN, doc.H - 42, 0.5, GARIS);
  const catatan = ['Dihitung dengan SMARTS dari data yang diisi petugas. SMARTS bukan aplikasi resmi instansi mana pun; QR dan kode cek bukan pengesahan.',
    verifikasi ? `Cocokkan isinya lewat QR di kanan atas, atau buka ${verifikasi.situs} lalu masukkan kode ${verifikasi.kodeTampil}.`
      : 'Dokumen berlaku setelah diperiksa dan ditandatangani pihak yang tercantum di atas.'];
  catatan.forEach((t, n) => doc.text(t, doc.W / 2, doc.H - 31 + n * 10, { size: 7, align: 'center', warna: REDUP }));
  return { doc, muat: y <= kaki + 2 };
}

// ------------------------------------------------------------ 2. BA Pemeriksaan Fisik

const F = 10;
const LD = 12.5;

function blokSounding(doc, y, label, s, X) {
  doc.runs([{ t: label[0] }, { t: 'Sounding', font: 'italic' }, { t: label[1] }], X.sub, y, F);
  y += LD;
  if (!s) {
    return kv(doc, [{ n: '', l: 'Tangki dalam keadaan kosong (0 MT)', colon: false, v: '' }], y, X.list2) + 3;
  }
  const h = s.hasil;
  return kv(doc, [
    { n: '1)', l: 'Waktu dan Pukul', v: waktuBap(s.waktu, s.tz) },
    { n: '2)', l: 'Suhu', v: `${fmtRaw(h.suhuRata)} °C` },
    { n: '3)', l: 'Tinggi Cairan', v: `${fmtRaw(h.tinggiRata)} mm` },
    { n: '4)', l: [{ t: 'Density', font: 'italic' }, { t: ' Cairan' }], v: `${fmtRaw(s.input.density)} MT/KL${'vcf' in s.input ? ' (15 °C)' : ''}` },
    { n: '5)', l: 'Volume Tinggi', v: liter(h.vApp) },
    { n: '6)', l: 'Volume Tangki', v: mtKgm(h.massaMT) },
  ], y, X.list2) + 3;
}

function dataUmumTangki(s) {
  const i = s.input;
  return [
    { n: 'a.', l: 'Tangki Nomor', v: s.noTangki },
    { n: 'b.', l: 'Suhu Tetap Tangki', v: `${fmtRaw(i.suhuKalibrasi)} °C` },
    { n: 'c.', l: 'Tinggi Meja Ukur', v: teksMeja(i.tinggiMeja) },
  ];
}

const refSounding = (p) => p.awal || p.akhir;

function kolom(doc) {
  const x0 = 20, x1 = doc.W - 20;
  const base = { xColon: 222, xVal: 232, right: x1 - 12, size: F, lead: LD };
  return {
    x0, x1,
    num: x0 + 10,
    sub: x0 + 26,
    list: { ...base, xNum: x0 + 26, xLabel: x0 + 42 },
    list2: { ...base, xNum: x0 + 42, xLabel: x0 + 58 },
  };
}

function blokPasangan(doc, y, p, nomor, X, bintang = '') {
  const s = refSounding(p);
  doc.text(`${nomor}. Data Umum :${bintang}`, X.num, y, { size: F });
  y = kv(doc, dataUmumTangki(s), y + LD, X.list) + 4;
  doc.runs([{ t: `${nomor + 1}. Hasil ` }, { t: 'Sounding', font: 'italic' }, { t: bintang || ' :' }], X.num, y, F);
  y += LD;
  y = blokSounding(doc, y, ['a. ', ' Awal :'], p.awal, X);
  y = blokSounding(doc, y, ['b. ', ' Akhir :'], p.akhir, X);
  doc.runs([{ t: 'c. Hasil ' }, { t: 'Sounding', font: 'italic' }], X.sub, y, F);
  doc.text(':', X.list.xColon, y, { size: F });
  doc.text(mtKgm(p.hasilMT), X.list.xVal, y, { size: F, font: 'bold' });
  return y + LD + 6;
}

function kopBa(doc, r, y, X, lanjutan, batasKanan = X.x1 - 12) {
  if (!lanjutan) {
    const kop = ['KEMENTERIAN KEUANGAN REPUBLIK INDONESIA', 'DIREKTORAT JENDERAL BEA DAN CUKAI',
      panjangKantor(r.kantor?.kanwil), panjangKantor(r.kantor?.kantor)].filter(Boolean);
    for (const k of kop) y = para(doc, k, X.num, y, batasKanan - X.num, { size: F });
    y += LD;
  }
  const cx = (X.x0 + X.x1) / 2;
  doc.text(`${lanjutan ? 'LEMBAR LANJUTAN ' : ''}BERITA ACARA PEMERIKSAAN FISIK SEBELUM PENGAJUAN PEB`, cx, y, { size: F, font: 'bold', align: 'center' });
  doc.text(lanjutan ? 'DALAM BENTUK CURAH*)' : 'DALAM BENTUK CURAH', cx, y + LD, { size: F, font: 'bold', align: 'center' });
  doc.text(`Nomor: ${r.noBaPfp}     Tanggal: ${tglPanjang(r.tglBaPfp)}`, cx, y + 2 * LD, { size: F, align: 'center' });
  return y + 4 * LD;
}

function ttdBawah(doc, yTop, r, pegawai, X, { kiri = true } = {}) {
  const mid = (X.x0 + X.x1) / 2;
  doc.line(X.x0, yTop, X.x1, yTop);
  doc.line(mid, yTop, mid, yTop + 150);
  let y = yTop + 18;
  const kvL = { xLabel: X.x0 + 10, xColon: X.x0 + 60, xVal: X.x0 + 68, right: mid - 8, size: F, lead: LD };
  const kvR = { xLabel: mid + 10, xColon: mid + 60, xVal: mid + 68, right: X.x1 - 8, size: F, lead: LD };
  if (kiri) {
    doc.text(`${r.lokasiBa},`, X.x0 + 10, y, { size: F });
    doc.text(tglPanjang(r.tglBaPfp), X.x0 + 10, y + LD, { size: F });
    doc.text('Tanda tangan dan cap perusahaan', X.x0 + 10, y + 6 * LD, { size: F });
    const pj = refSounding(r.pairs[0])?.penggunaJasa || {};
    kv(doc, [{ l: 'Nama', v: pj.nama }, { l: 'Jabatan', v: pj.jabatan }], y + 7 * LD + 2, kvL);
  }
  doc.text('Tanda tangan Pelaksana Pemeriksa', mid + 10, y + 6 * LD, { size: F });
  kv(doc, [{ l: 'Nama', v: pegawai?.nama }, { l: 'NIP', v: nipSpasi(pegawai?.nip) }], y + 7 * LD + 2, kvR);
  return yTop + 150;
}

function halamanBa1(doc, r, opt) {
  const X = kolom(doc);
  const top = 30;
  let y = top + 20;
  const v = opt.verifikasi;
  y = kopBa(doc, r, y, X, false, v ? batasQrPojok(v, X.x1 - 10) : undefined);
  if (v) { try { qrPojok(doc, v, X.x1 - 10, top + 8); } catch { /* lewati */ } }
  const p0 = r.pairs[0];
  const s0 = refSounding(p0);

  doc.text('1. Telah dilakukan pemeriksaan fisik sebelum pengajuan PEB atas barang ekspor pada :', X.num, y, { size: F });
  y = kv(doc, [
    { n: 'a.', l: 'Lokasi dan tanggal', v: [s0.lokasi, tglPanjang(r.tglBaPfp)].filter(Boolean).join(', ') },
    { n: 'b.', l: 'Nama Sarana Pengangkut', v: r.sarkut },
  ], y + LD, X.list) + 4;

  doc.text('2. Eksportir :', X.num, y, { size: F });
  const pr = s0.perusahaan || {};
  y = kv(doc, [
    { n: 'a.', l: 'NPWP', v: formatNpwp(pr.npwp) + (pr.nitku ? ` (NITKU ${pr.nitku})` : '') },
    { n: 'b.', l: 'Nama', v: pr.nama },
    { n: 'c.', l: 'Alamat', v: pr.alamat },
  ], y + LD, X.list) + 4;

  y = blokPasangan(doc, y, p0, 3, X, '*)');

  doc.text('5. Keterangan :', X.num, y, { size: F });
  const ket = [];
  const huruf = 'abcdefg';
  if (opt.jenisBarangDiBa) ket.push({ l: 'Jenis Barang', v: r.produk });
  ket.push({ l: 'Bentuk Fisik/Warna/Bau', v: r.bentuk });
  ket.push({
    l: 'Jumlah Barang',
    v: mtKgm(r.totalMT) + (r.pairs.length > 1 ? ` (total ${r.pairs.length} tangki, rincian pada lembar lanjutan)` : ''),
    font: 'bold',
  });
  ket.push({ l: 'Contoh Barang Diambil/Diajukan', v: '', colon: false });
  ket.forEach((k, i) => { k.n = huruf[i] + '.'; });
  y = kv(doc, ket, y + LD, X.list);
  y = kv(doc, [
    { n: '1)', l: 'Waktu dan Pukul', v: waktuBap(r.waktuAju, r.tzAju) },
    { n: '2)', l: 'Jumlah Contoh Barang', v: r.jumlahContoh },
  ], y, X.list2) + 2;
  doc.text(CATATAN_SOUNDING, X.num, y, { size: 8, font: 'italic' });
  y += LD;

  doc.text('Mengetahui :', X.num, y, { size: F });
  y += 8;
  const bottom = ttdBawah(doc, y, r, s0.pegawai, X);
  doc.rect(X.x0, top, X.x1 - X.x0, bottom - top);
  return bottom;
}

function halamanLanjutan(doc, r, pairs, X) {
  const top = 30;
  let y = top + 20;
  y = kopBa(doc, r, y, X, true);
  let nomor = 1;
  for (const p of pairs) {
    y = blokPasangan(doc, y, p, nomor, X);
    nomor += 2;
  }
  y += 4;
  doc.text('Mengetahui :', (X.x0 + X.x1) / 2 + 10, y, { size: F });
  y += 8;
  const peg = refSounding(pairs[0])?.pegawai;
  const bottom = ttdBawah(doc, y, r, peg, X, { kiri: false });
  doc.rect(X.x0, top, X.x1 - X.x0, bottom - top);
  doc.text(CATATAN_SOUNDING, X.x0, bottom + 12, { size: 8, font: 'italic' });
}

// ------------------------------------------------------------ 3. BA Pengambilan Contoh

function halamanBaSampling(doc, r) {
  const x0 = 45, x1 = doc.W - 45;
  const s0 = refSounding(r.pairs[0]);
  const peg = s0.pegawai || {};
  const pj = s0.penggunaJasa || {};
  const pr = s0.perusahaan || {};
  let y = 70;
  const cx = doc.W / 2;
  doc.text('BERITA ACARA PENGAMBILAN CONTOH BARANG', cx, y, { size: 11, font: 'bold', align: 'center', underline: true });
  doc.text(`NOMOR: ${String(r.noBaPcb || '').toUpperCase()}`, cx, y + 14, { size: F, align: 'center' });
  y += 50;

  const t = parseLocal(r.tglBaPcb);
  const hari = t ? HARI[t.date.getDay()] : '…';
  const kalimat = t
    ? `Pada hari ini ${hari}, tanggal ${terbilang(t.d)} bulan ${BULAN[t.m - 1]} tahun ${terbilang(t.y)}, kami yang bertanda tangan di bawah ini :`
    : 'Pada hari ini …, kami yang bertanda tangan di bawah ini :';
  y = para(doc, kalimat, x0, y, x1 - x0) + 4;

  const base = { xColon: x0 + 120, xVal: x0 + 130, right: x1, size: F, lead: LD };
  const L1 = { ...base, xNum: x0 + 4, xLabel: x0 + 20 };
  const petugas = [peg];
  if (r.petugas2) petugas.push(r.petugas2);
  petugas.forEach((p, i) => {
    y = kv(doc, [
      { n: `${i + 1}.`, l: 'Nama/NIP', v: `${p.nama} / ${nipSpasi(p.nip)}` },
      { n: '', l: 'Pangkat/Gol.', v: `${p.pangkat} / ${p.gol}` },
      { n: '', l: 'Jabatan', v: String(p.jabatan || '').replace(/\bPBC\b/, 'Pemeriksa Bea dan Cukai') },
    ], y, L1) + 4;
  });

  y = para(doc, `Masing-masing petugas ${singkatKantor(r.kantor?.kantor || peg.kantor)}, dengan disaksikan oleh :`, x0, y + 4, x1 - x0) + 4;

  const L2 = { ...L1, right: x1 - 150 };
  const saksi = [{ nama: pj.nama, perusahaan: pr.nama, jabatan: pj.jabatan }];
  if (r.saksi2) saksi.push(r.saksi2);
  saksi.forEach((sk, i) => {
    doc.text('(importir/eksportir/kuasanya*)', x1 - 140, y, { size: F });
    y = kv(doc, [
      { n: `${i + 1}.`, l: 'Nama', v: sk.nama },
      { n: '', l: 'Perusahaan', v: sk.perusahaan },
      { n: '', l: 'Jabatan', v: sk.jabatan },
    ], y, L2) + 4;
  });

  // "Berdasarkan instruksi pemeriksaan nomor : - atas PIB/PEB/dokumen form 3d nomor ..."
  y += 4;
  const segs = [
    { t: `Berdasarkan instruksi pemeriksaan nomor: ${String(r.noInstruksi || '').trim() || '-'} atas ` },
    // yang dicoret adalah dua dasar dokumen yang tidak dipakai
    { t: 'PIB', strike: r.jenisDok !== 'pib' }, { t: '/' }, { t: 'PEB', strike: r.jenisDok !== 'peb' }, { t: '/' },
    { t: 'dokumen form 3d', strike: r.jenisDok === 'pib' || r.jenisDok === 'peb' },
    { t: ` nomor ${r.form3d} telah melakukan pengambilan contoh barang yang ditimbun di ${s0.lokasi} berupa:` },
  ];
  y = runsWrap(doc, segs, x0, y, x1 - x0);
  doc.text(`a. ${r.produk}`, x0 + 12, y, { size: F });
  y += LD;
  y = para(doc, `Yang selanjutnya dikemas dalam ${String(r.jumlahContoh || '').replace(/\.$/, '')}.`, x0, y, x1 - x0) + 10;
  y = para(doc, 'Demikian berita acara pengambilan contoh barang ini dibuat dengan sebenar-benarnya dengan mengingat sumpah jabatan.', x0, y, x1 - x0) + 26;

  // tanda tangan
  const xL = x0, xR = doc.W / 2 + 20;
  // urutan & nomor sesuai PER-24/BC/2024 angka 3.7; di bawah nama: jabatan (saksi) dan NIP (petugas)
  doc.text('Yang menyaksikan,', xL, y, { size: F });
  doc.text('Yang mengambil contoh barang,', xR, y, { size: F });
  const RUANG = 72; // ruang tanda tangan di atas nama
  const lebar = xR - xL - 30;
  const tulisOrang = (x, yy, i, nama, bawah) => {
    doc.text(`${i + 1}. ${nama || ''}`, x, yy, { size: F });
    let yb = yy + LD;
    for (const ln of bawah ? wrap(bawah, lebar, F) : []) { doc.text(ln, x + 12, yb, { size: F }); yb += LD; }
    return yb;
  };
  let yl = y + RUANG, yr = y + RUANG;
  saksi.forEach((sk, i) => { yl = tulisOrang(xL, yl, i, sk.nama, sk.jabatan) + RUANG - LD; });
  petugas.forEach((p, i) => { yr = tulisOrang(xR, yr, i, p.nama, p.nip ? `NIP ${nipSpasi(p.nip)}` : '') + RUANG - LD; });
  yl -= RUANG - LD; yr -= RUANG - LD;
  doc.text('*) coret yang tidak perlu', x0, Math.max(yl, yr) + 10, { size: 8, font: 'italic' });
  return Math.max(yl, yr) + 10;
}

/** Teks kaya yang dibungkus per kata (untuk paragraf dengan coretan). */
function runsWrap(doc, segs, x, y, maxW) {
  const words = [];
  for (const s of segs) {
    const parts = s.t.split(/( +)/).filter((p) => p !== '');
    for (const p of parts) words.push({ ...s, t: p });
  }
  let line = [];
  let w = 0;
  const flush = () => {
    while (line.length && /^ +$/.test(line[line.length - 1].t)) line.pop();
    doc.runs(line, x, y, F);
    y += LD;
    line = []; w = 0;
  };
  for (const wd of words) {
    const ww = textWidth(wd.t, F, wd.font || 'normal');
    if (w + ww > maxW && line.length && !/^ +$/.test(wd.t)) flush();
    if (!line.length && /^ +$/.test(wd.t)) continue;
    line.push(wd); w += ww;
  }
  if (line.length) flush();
  return y + 2;
}

// ------------------------------------------------------------ ekspor gabungan

export async function pdfLaporanBa(r, opt = {}) {
  const doc = new PdfDoc({ title: `BA ${r.noBaPfp}`, author: refSounding(r.pairs[0])?.pegawai?.nama });
  halamanBa1(doc, r, opt);
  const sisa = r.pairs.slice(1);
  const X = kolom(doc);
  for (let i = 0; i < sisa.length; i += 2) {
    doc.addPage();
    halamanLanjutan(doc, r, sisa.slice(i, i + 2), X);
  }
  doc.addPage();
  halamanBaSampling(doc, r);
  if (opt.verifikasi) { try { qrPojok(doc, opt.verifikasi, doc.W - 45, 14); } catch { /* lewati */ } }
  if (opt.contoh) tandaiContoh(doc);
  return doc;
}

const amanFile = (s) => String(s).replace(/[\\/:*?"<>|]+/g, '-');
/** Nama PDF BA: nomor BA + kode cek, tanpa waktu, sehingga cetak ulang dokumen yang sama bernama sama. Belum bernomor: diberi waktu. */
export const namaBa = (nomor, kode) => (nomor ? `${amanFile(nomor)}${kode ? ` ${kode}` : ''}.pdf` : namaFile('BA', 'tanpa nomor'));
/** Dengan kode cek: tanpa waktu. Tanpa kode: diberi waktu agar dokumen berbeda tidak saling menimpa. */
export function namaFile(prefix, label, kode = '') {
  if (kode) return `${prefix} ${amanFile(label)} ${kode}.pdf`;
  const d = new Date();
  const pad = (v) => String(v).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `${prefix} ${amanFile(label)} ${stamp}.pdf`;
}
