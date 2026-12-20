// Tata letak dokumen PDF:
//  1. Laporan Hitung Barang Curah (per sounding, dengan QR Code tautan ke laporan versi web)
//  2. Berita Acara Pemeriksaan Fisik sebelum Pengajuan PEB dalam Bentuk Curah
//     (+ Lembar Lanjutan bila lebih dari 1 tangki/pasangan sounding)
//  3. Berita Acara Pengambilan Contoh Barang

import { PdfDoc, wrap, textWidth, loadJpeg } from './pdf.js';
import { qrEncode } from './qr.js';
import { tautanLaporan } from './tautan.js';
import {
  fmt, fmtRaw, kgm, waktuPanjang, tglPanjang, parseLocal, HARI, BULAN, terbilang,
  nipSpasi, formatNpwp, singkatKantor, panjangKantor,
} from './util.js';

const L = 'Hasil Perhitungan';
const m3 = (v) => `${fmt(v, 3)} m`;
const liter = (v) => `${fmt(v, 3, true)} L`;
const mtKgm = (mt) => `${fmt(mt, 3)} MT (${kgm(mt)} KGM)`;
const metodeNama = (s) => (s.input.metode === 'fraksi' ? 'Metode Fraksi' : 'Metode Interpolasi');

let logoCache;
async function logo() {
  if (logoCache === undefined) {
    try { logoCache = await loadJpeg('./img/logo_bc.png', 300); } catch { logoCache = null; }
  }
  return logoCache;
}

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

function isiQr(s) {
  const h = s.hasil;
  const i = s.input;
  const baris = [
    'LAPORAN HITUNG BARANG CURAH',
    s.perusahaan?.nama || '',
    `Tangki ${s.noTangki}`,
    waktuTanpaHari(s.waktu, s.tz),
    `Tinggi Cairan ${fmt(h.tinggiRata / 1000, 3)} m`,
    `Suhu Cairan ${fmtRaw(h.suhuRata)} C`,
    `Suhu Kalibrasi ${fmtRaw(i.suhuKalibrasi)} C`,
    `Tinggi Meja ${fmtRaw(i.tinggiMeja)} mm`,
    `Koef. Muai ${fmtRaw(i.muai)}`,
    `${metodeNama(s)}`,
    `Tabel ${fmt(h.tabel.cmM, 2)} m ${fmtRaw(i.v1)} L`,
    i.metode === 'fraksi'
      ? `Fraksi ${fmtRaw(h.tabel.sisaMm)} mm ${fmtRaw(h.vFraksi)} L`
      : `Tabel ${fmt(h.tabel.nextCmM, 2)} m ${fmtRaw(i.v2)} L`,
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
function qrPojok(doc, v, kanan, atas, size = QR_POJOK) {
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
const batasQrPojok = (v, kanan) => kanan - QR_POJOK - 7 - Math.max(textWidth('Pindai untuk cek', 7), textWidth('catatan SMARTS', 7), textWidth(v.kodeTampil, 8.5, 'bold')) - 10;

// ------------------------------------------------------------ 1. Laporan Hitung

export async function pdfLaporanHitung(s, { verifikasi = null } = {}) {
  const doc = new PdfDoc({ title: `Laporan Hitung Tangki ${s.noTangki}`, author: s.pegawai?.nama });
  const W = doc.W;
  const h = s.hasil;
  const i = s.input;
  // cuaca & catatan lapangan (opsional) dalam satu baris, selalu tampil ("-" bila tidak diisi)
  const kondisi = [s.cuaca ? `Cuaca ${s.cuaca.toLowerCase()}` : '', s.catatan || ''].filter(Boolean).join('. ') || '-';
  const jarak = 4;
  let qrAtas = false;
  if (verifikasi) {
    try { qrPojok(doc, verifikasi, W - 40, 26, 62); qrAtas = true; } catch (e) { console.warn('QR verifikasi', e); }
  }

  // kop
  const lg = await logo();
  if (lg) {
    const hh = 58, ww = (lg.w / lg.h) * hh;
    doc.jpeg(lg.bytes, lg.w, lg.h, 45, 22, ww, hh);
  }
  doc.text('LAPORAN HITUNG BARANG CURAH', 125, 48, { size: 16, font: 'bold' });
  doc.text('Hasil Pengukuran (Sounding) Tangki Timbun', 125, 66, { size: 11 });
  if (s.kantor?.kantor) doc.text(singkatKantor(s.kantor.kantor), 125, 80, { size: 9 });
  doc.line(40, 96, W - 40, 96, 1.5);

  const o = { xLabel: 40, xColon: 205, xVal: 213, right: W - 40, size: 11, lead: 15 };
  let y = 124;
  const judul = (t) => {
    doc.text(t, 38, y, { size: 12.5, font: 'bold', underline: true });
    y += 18;
  };

  judul('Data Umum');
  y = kv(doc, [
    { l: 'Nama Perusahaan', v: s.perusahaan?.nama },
    { l: 'Alamat Perusahaan', v: s.perusahaan?.alamat },
    { l: 'Nomor Tangki', v: s.noTangki },
    { l: 'Waktu Sounding', v: waktuPanjang(s.waktu, s.tz, true) },
    { l: 'Lokasi Sounding', v: s.lokasi },
    { l: 'Kondisi Lapangan', v: kondisi },
  ], y, o) + jarak;

  judul('Data Lapangan');
  const tinggiList = i.tinggi.filter(Number.isFinite).map((t) => fmtRaw(t)).join(' / ');
  const suhuList = i.suhu.filter(Number.isFinite).map((t) => fmtRaw(t)).join(' / ');
  y = kv(doc, [
    { l: 'Tinggi Cairan', v: `${m3(h.tinggiRata / 1000)}  (bacaan: ${tinggiList} mm)` },
    { l: 'Suhu Cairan', v: `${fmtRaw(h.suhuRata)} °C  (atas/tengah/bawah: ${suhuList} °C)` },
  ], y, o) + jarak;

  judul('Data Tangki');
  y = kv(doc, [
    { l: 'Suhu Kalibrasi Tangki', v: `${fmtRaw(i.suhuKalibrasi)} °C` },
    { l: 'Tinggi Meja', v: `${fmtRaw(i.tinggiMeja)} mm` },
    { l: 'Koefisien Muai Tangki', v: fmtRaw(i.muai) },
  ], y, o) + jarak;

  judul('Data Tabel');
  const rowsTabel = i.metode === 'fraksi'
    ? [
      { l: `Tabel Kalibrasi (${fmt(h.tabel.cmM, 2)} m)`, v: liter(i.v1) },
      { l: `Tabel Fraksi (${fmtRaw(h.tabel.sisaMm)} mm)`, v: liter(h.vFraksi) },
    ]
    : [
      { l: `Tabel Kalibrasi (${fmt(h.tabel.cmM, 2)} m)`, v: liter(i.v1) },
      { l: `Tabel Kalibrasi (${fmt(h.tinggiTerkoreksiM, 3)} m)`, v: `${liter(h.vApp)} (interpolasi)` },
      { l: `Tabel Kalibrasi (${fmt(h.tabel.nextCmM, 2)} m)`, v: liter(i.v2) },
    ];
  rowsTabel.push({ l: 'Massa Jenis Cairan', v: `${fmtRaw(i.density)} MT/KL` });
  y = kv(doc, rowsTabel, y, o) + jarak;

  judul(`${L} ${metodeNama(s)}`);
  y = kv(doc, [
    { l: 'Tinggi Terkoreksi', v: m3(h.tinggiTerkoreksiM) },
    { l: 'Volume App', v: liter(h.vApp) },
    { l: 'Faktor Koreksi Tangki', v: `1 + (${fmtRaw(h.suhuRata)} − ${fmtRaw(i.suhuKalibrasi)}) × ${fmtRaw(i.muai)} = ${
      Number.isFinite(h.faktorKoreksiRaw) && Math.abs(h.faktorKoreksiRaw - h.faktorKoreksi) > 1e-12
        ? `${fmtRaw(Number(h.faktorKoreksiRaw.toPrecision(12)))}, dibulatkan ` : ''}${fmtRaw(Number(h.faktorKoreksi.toPrecision(12)))}` },
    { l: 'Volume Obs', v: liter(h.vObs) },
    { l: 'Volume', v: `${fmt(h.volumeKL, 3)} KL` },
    { l: 'Hasil Akhir Muatan', v: `${fmt(h.massaMT, 3)} MT (${kgm(h.massaMT)} KGM)`, font: 'bold' },
  ], y, o) + 16;

  // tanda tangan: sisa ruang di bawah dibagi agar tidak menumpuk kosong di kaki halaman.
  // Paling banyak +24 pt (±2 baris) sebelum "Mengetahui," dan +36 pt ruang tanda tangan/cap.
  const QR_BAWAH = 116;
  const dasar = 15 + 50 + 15 + 12;
  const lega = Math.max(0, (qrAtas ? doc.H - 62 : doc.H - QR_BAWAH - 54) - y - dasar);
  const tambahAtas = Math.min(24, Math.round(lega * 0.4));
  const tambahTtd = Math.min(36, Math.round(lega - tambahAtas));
  y += tambahAtas;
  const xL = 40, xR = W / 2 + 30;
  doc.text('Mengetahui,', xL, y, { size: 11 });
  doc.text('Disusun oleh,', xR, y, { size: 11 });
  y += 15;
  doc.text('Eksportir/Pengguna Jasa', xL, y, { size: 11 });
  doc.text('Pemeriksa Bea dan Cukai', xR, y, { size: 11 });
  y += 50 + tambahTtd;
  doc.text(s.penggunaJasa?.nama || '', xL, y, { size: 11, underline: true });
  doc.text(s.pegawai?.nama || '', xR, y, { size: 11, underline: true });
  y += 15;
  doc.text(s.penggunaJasa?.jabatan || '', xL, y, { size: 11 });
  doc.text(`NIP ${nipSpasi(s.pegawai?.nip)}`, xR, y, { size: 11 });

  if (qrAtas) {
    // alamat cek manual di kaki halaman, untuk yang tidak bisa memindai
    doc.line(40, doc.H - 46, W - 40, doc.H - 46, 0.5);
    doc.text('Isi dokumen dapat dicocokkan dengan catatan SMARTS lewat QR di kanan atas,', W / 2, doc.H - 34, { size: 7.5, align: 'center' });
    doc.text(`atau membuka ${verifikasi.situs} lalu memasukkan kode ${verifikasi.kodeTampil}. Bukan pengesahan DJBC.`, W / 2, doc.H - 24, { size: 7.5, align: 'center' });
    return doc;
  }
  // tanpa verifikasi (dicetak offline): QR besar berisi data di bawah, agar tetap mudah dipindai
  const qrSize = QR_BAWAH;
  const qy = Math.max(y + 12, doc.H - qrSize - 40);
  let qr = null;
  let caption = 'Pindai QR untuk membuka laporan ini versi web';
  {
    try { qr = qrEncode(await tautanLaporan(s), 'L'); } catch (e) { console.warn('QR tautan', e); }
  }
  if (!qr) {
    try { qr = qrEncode(isiQr(s), 'L'); caption = 'Pindai QR untuk melihat ringkasan data perhitungan'; } catch { /* terlalu panjang */ }
  }
  if (qr) {
    doc.qr(qr, W / 2 - qrSize / 2, qy, qrSize);
    doc.text(caption, W / 2, qy + qrSize + 8, { size: 7.5, align: 'center' });
  }

  return doc;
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
    { n: '4)', l: [{ t: 'Density', font: 'italic' }, { t: ' Cairan' }], v: `${fmtRaw(s.input.density)} MT/KL` },
    { n: '5)', l: 'Volume Tinggi', v: liter(h.vApp) },
    { n: '6)', l: 'Volume Tangki', v: mtKgm(h.massaMT) },
  ], y, X.list2) + 3;
}

function dataUmumTangki(s) {
  const i = s.input;
  return [
    { n: 'a.', l: 'Tangki Nomor', v: s.noTangki },
    { n: 'b.', l: 'Suhu Tetap Tangki', v: `${fmtRaw(i.suhuKalibrasi)} °C` },
    { n: 'c.', l: 'Tinggi Meja Ukur', v: `${fmtRaw(i.tinggiMeja)} mm` },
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
