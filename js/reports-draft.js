// Laporan Berat Muatan dari dua survei (pdfDraft) dan Laporan Berat Kapal dari satu survei (pdfSurvei), masing-masing satu halaman. Senada dengan
// Laporan Hitung di reports.js. Bahasanya selalu Indonesia seperti PDF lain.
// Dimuat saat mencetak (fitur-draft.js) dan di halaman Cek Kode (lihat.js).
import { PdfDoc, wrap, textWidth } from './pdf.js';
import { BACAAN, HIDRO, KONDISI, kondisiSurvei, LIST, PENGURANG, adaList, angka, bobotTengah, caraRata, hasil, hasilSurvei, qmTabel } from './draft.js';
import { fmt, fmtRaw, isNum, kgm, nipSpasi, round, singkatKantor, waktuPanjang } from './util.js';
import { BIRU, EMAS, GARIS, KIRI, LEMBUT, PUTIH, REDUP, batasQrPojok, qrPojok, tandaiContoh } from './reports.js';

/** Satu halaman: disusun longgar dulu, lalu makin rapat bila catatannya panjang. */
function pasHalaman(tata, d, opsi) {
  let h;
  for (const rapat of [0, 1, 2, 3]) {
    h = tata(d, { ...opsi, rapat });
    if (h.muat) break;
  }
  if (opsi.contoh) tandaiContoh(h.doc);
  return h.doc;
}
export const pdfDraft = async (d, { verifikasi = null, contoh = false } = {}) => pasHalaman(susun, d, { verifikasi, contoh });
/** Satu survei saja. Berat muatannya baru ada di Laporan Berat Muatan. */
export const pdfSurvei = async (d, { verifikasi = null, contoh = false } = {}) => pasHalaman(susunSurvei, d, { verifikasi, contoh });

// ------------------------------------------------------------------ bagian yang sama di kedua laporan
export function alat(doc, uk, br) {
  const judul = (t, x, y, lebar) => {
    doc.text(t, x, y + 9, { size: 10, font: 'bold', warna: BIRU });
    doc.line(x, y + 14, x + lebar, y + 14, 0.8, BIRU);
  };
  const daftar = (rows, x, lebar, y0, wLabel) => {
    let yy = y0;
    rows.forEach(([l, v], n) => {
      const lines = wrap(v || '-', lebar - wLabel, uk);
      doc.text(l, x, yy + br * 0.7, { size: uk - 0.5, warna: REDUP });
      lines.forEach((ln, k) => doc.text(ln, x + wLabel, yy + br * 0.7 + k * (uk + 2), { size: uk }));
      yy += br + (lines.length - 1) * (uk + 2);
      if (n < rows.length - 1) doc.line(x, yy, x + lebar, yy, 0.4, GARIS);
    });
    return yy;
  };
  return { judul, daftar };
}
/** LCF yang tersimpan selalu dari tengah kapal, walau buku kapalnya mengukur dari AP atau dengan tanda terbalik. */
const ACUAN_LCF = 'dari tengah kapal, plus ke buritan';
/** Bentuk lambung hanya disebut bila bukan kapal biasa; rumus rata-ratanya selalu tercetak di perhitungan. */
const barisLambung = (kp) => [
  ...(bobotTengah(kp) === 4 ? [['Bentuk lambung', caraRata(kp).lambung]] : []), ...(kp.lunas > 0 ? [['Tebal pelat dasar', `${fmtRaw(kp.lunas)} mm, tabel draft moulded`]] : []),
];
function teksJarak(kp) {
  const jarak = [
    ['haluan', kp.jarakH, 'di belakang FP', 'di depan FP'], ['tengah', kp.jarakT, 'di belakang tengah kapal', 'di depan tengah kapal'],
    ['buritan', kp.jarakB, 'di depan AP', 'di belakang AP'],
  ].filter(([, v]) => v);
  if (jarak.length) return jarak.map(([l, v, plus, minus]) => `${l} ${fmtRaw(Math.abs(v))} m ${v > 0 ? plus : minus}`).join(', ');
  return isNum(kp.jarakH) && isNum(kp.jarakB) ? 'Tepat di garis tegak lurus' : 'Tidak diisi';
}
/** Kolom tanda tangan wakil kapal (kiri) dan petugas (kanan). Hasil: batas bawahnya. */
export function tandaTangan(doc, d, xKanan, y, ttd) {
  const kolom = (x, l1, peran, nama, bawah) => {
    let yy = y + 9;
    doc.text(l1, x, yy, { size: 9, warna: REDUP });
    yy += 13; doc.text(peran, x, yy, { size: 10 });
    yy += 40 + ttd;
    doc.text(nama || '', x, yy, { size: 10, font: 'bold' });
    doc.line(x, yy + 3.5, x + 190, yy + 3.5, 0.6);
    if (bawah) doc.text(bawah, x, yy + 14.5, { size: 9 });
    return yy + 17;
  };
  kolom(KIRI, 'Mengetahui,', 'Nakhoda/Wakil Pihak Kapal', d.wakil);
  return kolom(xKanan, 'Disusun oleh,', d.petugas?.nip ? 'Pemeriksa Bea dan Cukai' : 'Petugas', d.petugas?.nama, d.petugas?.nip ? `NIP ${nipSpasi(d.petugas.nip)}` : '');
}

function susun(d, { verifikasi, rapat, contoh }) {
  const r = hasil(d); const kp = angka(d.kapal); const A = angka(d.awal); const B = angka(d.akhir);
  const doc = new PdfDoc({ title: `Laporan Berat Muatan ${d.namaKapal}`, author: d.petugas?.nama });
  const KANAN = doc.W - KIRI;
  const LEBAR = KANAN - KIRI;
  const uk = [9, 9, 8.5, 8][rapat];
  const br = [13.5, 12.5, 11.5, 10.6][rapat];
  const sela = [12, 9, 7, 5][rapat];

  // ---- kop, sama letaknya dengan Laporan Hitung
  let batas = KANAN;
  if (verifikasi) {
    try { qrPojok(doc, verifikasi, KANAN, 24, 62); batas = batasQrPojok(verifikasi, KANAN) - 4; } catch (e) { console.warn('QR verifikasi', e); }
  }
  let ukJudul = 16;
  while (ukJudul > 11 && textWidth('LAPORAN BERAT MUATAN', ukJudul, 'bold') > batas - KIRI) ukJudul -= 0.5;
  doc.text('LAPORAN BERAT MUATAN', KIRI, 47, { size: ukJudul, font: 'bold', warna: BIRU });
  doc.text('Draft Survey Curah Padat, Selisih Survei Awal dan Akhir', KIRI, 62, { size: 10 });
  if (d.kantor) wrap(singkatKantor(d.kantor), batas - KIRI, 8.5).slice(0, 2).forEach((ln, n) => doc.text(ln, KIRI, 75 + n * 10, { size: 8.5, warna: REDUP }));
  doc.line(KIRI, 95, KANAN, 95, 2, BIRU);
  doc.line(KIRI, 97.6, KIRI + 90, 97.6, 1.2, EMAS);

  // ---- hasil akhir
  let y = 97 + sela;
  const tHasil = 50;
  doc.kotak(KIRI, y, LEBAR, tHasil, { isi: LEMBUT, garis: GARIS, r: 5 });
  doc.kotak(KIRI, y + 8, 3.5, tHasil - 16, { isi: BIRU });
  doc.text(d.arah === 'bongkar' ? 'BERAT MUATAN DIBONGKAR' : 'BERAT MUATAN DIMUAT', KIRI + 16, y + 15, { size: 7.5, font: 'bold', warna: REDUP });
  const wMt = doc.text(`${fmt(r.muatan, 3)} MT`, KIRI + 16, y + 37, { size: 20, font: 'bold', warna: BIRU });
  doc.text(`${kgm(r.muatan)} KGM`, KIRI + 16 + wMt + 12, y + 37, { size: 11, font: 'bold' });
  [['Displacement akhir', r.akhir.bersih], ['Displacement awal', r.awal.bersih]].forEach(([l, v], n) => {
    const xk = KANAN - 14 - n * 98;
    doc.text(l, xk, y + 21, { size: 7.5, align: 'right', warna: REDUP });
    doc.text(`${fmt(v, 3)} MT`, xk, y + 35, { size: 9.5, font: 'bold', align: 'right' });
  });
  y += tHasil + sela;

  const { judul, daftar } = alat(doc, uk, br);

  // ---- data umum (kiri) dan data kapal (kanan)
  const JARAK = 22;
  const wK = (LEBAR - JARAK) / 2;
  const xK = KIRI + wK + JARAK;
  judul('Data Umum', KIRI, y, wK);
  judul('Data Kapal', xK, y, wK);
  const waktu = (k) => (k.waktu ? waktuPanjang(k.waktu, d.tz || '', false) : '');
  const yA = daftar([
    ['Barang', d.barang], ['Perusahaan', d.perusahaan], ['Kegiatan', d.arah === 'bongkar' ? 'Bongkar' : 'Muat'], ['Lokasi', d.lokasi],
    ['Survei Awal', waktu(d.awal)], ['Survei Akhir', waktu(d.akhir)],
  ], KIRI, wK, y + 17, 66);
  const yB = daftar([
    ['Nama Kapal', d.namaKapal], ['LBP', `${fmtRaw(kp.lbp)} m`], ['Lightship', isNum(kp.lightship) ? `${fmtRaw(kp.lightship)} MT` : ''],
    ['Konstanta kapal', isNum(r.konstanta) ? `${fmt(r.konstanta, 3)} MT` : ''], ['Density tabel', `${fmtRaw(r.awal.rhoTabel)} t/m³`],
    ['Jarak angka draft', teksJarak(kp)], ...barisLambung(kp),
  ], xK, wK, y + 17, 84);
  y = Math.max(yA, yB);
  if (d.catatan) { doc.line(KIRI, y, KANAN, y, 0.4, GARIS); y = daftar([['Catatan', d.catatan]], KIRI, LEBAR, y, 66); }
  y += sela;

  // ---- perhitungan: awal dan akhir berdampingan
  const K2 = KANAN - 8; const K1 = K2 - 96;
  doc.text('Perhitungan', KIRI, y + 9, { size: 10, font: 'bold', warna: BIRU });
  doc.text('Awal', K1, y + 9, { size: 9.5, font: 'bold', align: 'right', warna: BIRU });
  doc.text('Akhir', K2, y + 9, { size: 9.5, font: 'bold', align: 'right', warna: BIRU });
  doc.line(KIRI, y + 14, KANAN, y + 14, 0.8, BIRU);
  y += 15;
  const baris = (l, rumus, f, tebal = false) => {
    if (tebal) doc.kotak(KIRI, y, LEBAR, br, { isi: LEMBUT });
    const font = tebal ? 'bold' : 'normal';
    const w = doc.text(l, KIRI + 4, y + br * 0.7, { size: uk, font });
    if (rumus) doc.text(rumus, KIRI + 4 + w + 6, y + br * 0.7, { size: uk - 1.5, warna: REDUP });
    [[A, r.awal, K1], [B, r.akhir, K2]].forEach(([x, h, xx]) => doc.text(f(x, h), xx, y + br * 0.7, { size: uk, font, align: 'right' }));
    y += br;
    doc.line(KIRI, y, KANAN, y, 0.4, GARIS);
  };
  for (const [k, l] of BACAAN) baris(`Draft ${l.toLowerCase()}`, 'm', (x) => fmt(x[k], 3));
  baris('Trim terkoreksi', 'm, buritan − haluan', (_, h) => fmt(h.sarat.trim, 4));
  baris(caraRata(kp).nama, `${caraRata(kp).rumus}, m`, (_, h) => fmt(h.sarat.qm, 4), true);
  if (kp.lunas > 0) baris('Draft moulded', 'draft rata-rata − tebal pelat dasar, m', (_, h) => fmt(qmTabel(h.sarat, kp), 4));
  for (const [k, l, u] of HIDRO) baris(l, k === 'lcf' ? `${u}, ${ACUAN_LCF}` : u, (x) => fmtRaw(x[k]));
  const list = adaList(A) || adaList(B); // yang tidak memakainya tercetak seperti sebelumnya
  if (list) for (const [k, l, u] of LIST) baris(l, `${u}, pada draft tengah ${k === 'tpcKi' ? 'kiri' : 'kanan'}`, (x) => (isNum(x[k]) ? fmtRaw(x[k]) : '-'));
  baris('Koreksi trim 1', 'trim × LCF × TPC × 100 ÷ LBP, MT', (_, h) => fmt(h.koreksi1, 3));
  baris('Koreksi trim 2', 'trim² × 50 × selisih MTC ÷ LBP, MT', (_, h) => fmt(h.koreksi2, 3));
  if (list) baris('Koreksi list', '6 × selisih TPC × selisih draft tengah kiri dan kanan, MT', (_, h) => (isNum(h.koreksiList) ? fmt(h.koreksiList, 3) : '-'));
  baris(list ? 'Displacement terkoreksi trim dan list' : 'Displacement terkoreksi trim', 'MT', (_, h) => fmt(h.dispTrim, 3));
  baris('Displacement terkoreksi density', '× density air ÷ density tabel, MT', (_, h) => fmt(h.dispAir, 3));
  for (const [k, l] of PENGURANG) baris(l === 'Lainnya' ? 'Pengurang lainnya' : l, 'MT', (x) => fmt(x[k] || 0, 3));
  baris('Displacement bersih', 'MT', (_, h) => fmt(h.bersih, 3), true);
  y += 4;
  doc.kotak(KIRI, y, LEBAR, 21, { isi: BIRU, r: 3 });
  const wb = doc.text('Berat Muatan', KIRI + 14, y + 14, { size: 10, font: 'bold', warna: PUTIH });
  doc.text(d.arah === 'bongkar' ? 'awal − akhir' : 'akhir − awal', KIRI + 14 + wb + 8, y + 14, { size: 8, warna: PUTIH });
  doc.text(`${fmt(r.muatan, 3)} MT  (${kgm(r.muatan)} KGM)`, K2, y + 14, { size: 10.5, font: 'bold', align: 'right', warna: PUTIH });
  y += 21;

  // ---- tanda tangan: ruang yang tersisa dibagi
  const kaki = doc.H - 48;
  const lega = kaki - (y + 12) - 80;
  const atas = Math.max(0, Math.min(16, lega * 0.35));
  const ttd = Math.max(0, Math.min(30, lega - atas));
  y += 12 + atas;
  y = tandaTangan(doc, d, xK, y, ttd);

  doc.line(KIRI, doc.H - 42, KANAN, doc.H - 42, 0.5, GARIS);
  ['Dihitung dengan SMARTS dari data yang diisi petugas. SMARTS bukan aplikasi resmi instansi mana pun; QR dan kode cek bukan pengesahan.',
    contoh ? `Contoh laporan dengan data fiktif. Untuk mencoba pemeriksaannya, pindai QR di kanan atas, atau buka ${verifikasi.situs} lalu masukkan kode ${verifikasi.kodeTampil}.`
      : verifikasi ? `Cocokkan isinya lewat QR di kanan atas, atau buka ${verifikasi.situs} lalu masukkan kode ${verifikasi.kodeTampil}.`
      : 'Dicetak tanpa kode cek. Dokumen berlaku setelah diperiksa dan ditandatangani pihak yang tercantum di atas.',
  ].forEach((t, n) => doc.text(t, doc.W / 2, doc.H - 31 + n * 10, { size: 7, align: 'center', warna: REDUP }));
  return { doc, muat: y <= kaki + 2 };
}

// ------------------------------------------------------------------ satu survei
const LAUT = [221, 234, 246]; const LAMBUNG = [62, 92, 138];
const MUATAN = [172, 132, 82]; const PALKA = [226, 232, 241];
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
/**
 * Seberapa dalam dan seberapa penuh kapalnya, untuk gambar saja (tidak dicetak sebagai angka). Ukuran lengkapnya tidak ada di data,
 * jadi draft saat penuh dan tinggi lambungnya diperkirakan dari LBP. Isi penuhnya dari displacement kapal itu sendiri pada draft penuh.
 * dalam = bagian lambung yang terendam; isi = 0 (kosong) sampai 1 (penuh); miring = trim terhadap tinggi lambung.
 */
function keadaanKapal(r, kp, nama) {
  const tongkang = bobotTengah(kp) === 4 || /\b(tk|bg|tongkang|barge|ponton)\b/i.test(nama || ''); // tongkang berujung lancip memakai rumus kapal biasa, dikenali dari namanya ("TB. Melati / BG. Mawar")
  const { qm, trim } = r.sarat;
  const penuh = Math.max(kp.lbp / (tongkang ? 18 : 14.5), qm);
  const tinggi = penuh / (tongkang ? 0.84 : 0.78);
  const total = r.dispAir * (penuh / qm); // displacement bila draftnya penuh, termasuk air dan bahan bakar
  const ringan = kp.lightship > 0 ? kp.lightship : total * 0.17;
  const isi = jepit((r.bersih - ringan) / Math.max(total - ringan, 1), 0, 1);
  return { tongkang, dalam: jepit(qm / tinggi, 0.12, 0.88), isi: isi < 0.02 ? 0 : isi, miring: jepit(trim / tinggi, -0.3, 0.3) }; // di bawah 2% biasanya hanya konstanta
}
/** Tumpukan curah selebar w dengan kaki di (x, 0): makin terisi makin lebar dan tinggi. Titik [x, tinggi] dari kiri ke kanan. */
function tumpukan(x, w, isi, tinggi) {
  const lebar = w * Math.min(1, 0.5 + isi * 1.6);
  const sisi = jepit((isi - 0.3) / 0.7, 0, 1) * tinggi * 0.84; // baru menyentuh dinding setelah alasnya penuh
  const gunduk = tinggi * (isi < 0.3 ? 0.14 + isi * 0.9 : 0.41 - (isi - 0.3) * 0.22);
  const x0 = x + (w - lebar) / 2;
  return [[x0, 0], ...Array.from({ length: 13 }, (_, n) => [x0 + (lebar * n) / 12, sisi + gunduk * Math.sin((Math.PI * n) / 12) ** 1.3]), [x0 + lebar, 0]];
}
/**
 * Kapal atau tongkang dari samping, buritan di kiri seperti gambar di kalkulator. Kedalaman, trim, dan muatannya mengikuti surveinya,
 * tetapi hanya ilustrasi, bukan skala. xs: letak buritan, tengah, haluan; z = pengecil saat halamannya padat.
 */
function gambarKapal(doc, x, y, lebar, xs, { tongkang, dalam, isi, miring }, z = 1) {
  const H = (tongkang ? 27 : 31) * z; // tinggi lambung
  const air = y + 43 * z; const tAir = 33 * z;
  const [kiri, tengah, kanan] = xs; const a = kiri - 34; const b = kanan + 34;
  // titik di kapal: t = tinggi dari lunas; seluruh kapal miring menurut trimnya
  const p = ([px, t]) => [px, air + H * dalam - t - (miring * H * (px - tengah)) / (kanan - kiri)];
  const bidang = (titik, warna) => doc.bidang(titik.map(p), warna);
  const petak = (px, t, w, h, warna) => bidang([[px, t], [px + w, t], [px + w, t + h], [px, t + h]], warna);
  doc.kotak(x, air, lebar, tAir, { isi: LAUT, r: 3 });
  if (tongkang) { // muatan di atas geladak, di dalam dinding rendah
    const n = 6; const dari = a + 20; const w = (b - a - 40) / n;
    if (isi) for (let i = 0; i < n; i++) bidang(tumpukan(dari + i * w - w * 0.08, w * 1.16, isi, 21 * z).map(([px, t]) => [px, t + H]), MUATAN);
    bidang([[a + 16, 0], [b - 16, 0], [b + 4, H * 0.55], [b + 4, H], [a - 4, H], [a - 4, H * 0.55]], LAMBUNG);
    petak(dari - 4, H, b - a - 32, 4 * z, REDUP);
    for (const px of [a + 2, b - 6]) petak(px, H, 4, 5 * z, REDUP); // tonggak tambat
  } else {
    petak(a + 8, H, 30, 15 * z, GARIS); petak(a + 12, H + 8 * z, 22, 4 * z, BIRU); petak(a + 16, H + 15 * z, 8, 5 * z, REDUP); // anjungan dan cerobong
    bidang([[a + 12, 0], [b - 8, 0], [b, H * 0.45], [b + 14, H + 3 * z], [b - 14, H], [a, H], [a + 1, H * 0.35]], LAMBUNG);
    const alas = 4 * z; const tPalka = H - alas; const w = ((tengah - kiri) - 36) / 2;
    for (const dari of [kiri + 14, tengah + 14]) for (const px of [dari, dari + w + 8]) {
      petak(px, alas, w, tPalka + 3 * z, PALKA);
      if (isi) bidang(tumpukan(px, w, isi, tPalka).map(([q, t]) => [q, t + alas]), MUATAN);
    }
  }
  doc.line(x, air, x + lebar, air, 0.9, BIRU);
  for (const q of xs) {
    const [, atas] = p([q, H]); const [, bawah] = p([q, 0]);
    doc.line(q, atas + 1.5, q, bawah - 1.5, 1.4, PUTIH); doc.line(q - 4, air, q + 4, air, 1.8, EMAS);
  }
  doc.text('Ilustrasi, tidak menurut skala', x + lebar - 4, air + tAir - 3, { size: 6.5, align: 'right', warna: REDUP });
  return air + tAir;
}

function susunSurvei(d, { verifikasi, rapat, contoh }) {
  const r = hasilSurvei(d); const kp = angka(d.kapal); const k = angka(d.awal);
  const kondisi = kondisiSurvei(d);
  const doc = new PdfDoc({ title: `Laporan Berat Kapal ${d.namaKapal}`, author: d.petugas?.nama });
  const KANAN = doc.W - KIRI; const LEBAR = KANAN - KIRI;
  const uk = [9, 9, 8.5, 8][rapat]; const br = [14.5, 13, 11.8, 10.6][rapat]; const sela = [14, 10, 7, 5][rapat];
  const { judul, daftar } = alat(doc, uk, br);
  const bertanda = (v) => `${v > 0 ? '+' : ''}${fmt(v, 3)}`;

  // ---- kop
  let batas = KANAN;
  if (verifikasi) {
    try { qrPojok(doc, verifikasi, KANAN, 24, 62); batas = batasQrPojok(verifikasi, KANAN) - 4; } catch (e) { console.warn('QR verifikasi', e); }
  }
  const cap = `SURVEI ${KONDISI[kondisi].toUpperCase()}`;
  const wCap = textWidth(cap, 8.5, 'bold') + 20;
  const xCap = KIRI + doc.text('LAPORAN BERAT KAPAL', KIRI, 47, { size: 16, font: 'bold', warna: BIRU }) + 12;
  doc.kotak(xCap, 32.5, wCap, 18, { isi: { awal: BIRU, antara: REDUP, akhir: EMAS }[kondisi], r: 9 });
  doc.text(cap, xCap + wCap / 2, 44.5, { size: 8.5, font: 'bold', align: 'center', warna: PUTIH });
  doc.text('Satu Kali Draft Survey, Belum Berat Muatan', KIRI, 62, { size: 10 });
  if (d.kantor) wrap(singkatKantor(d.kantor), batas - KIRI, 8.5).slice(0, 2).forEach((ln, n) => doc.text(ln, KIRI, 75 + n * 10, { size: 8.5, warna: REDUP }));
  doc.line(KIRI, 95, KANAN, 95, 2, BIRU);
  doc.line(KIRI, 97.6, KIRI + 90, 97.6, 1.2, EMAS);

  // ---- hasil
  let y = 97 + sela;
  doc.kotak(KIRI, y, LEBAR, 60, { isi: LEMBUT, garis: GARIS, r: 5 });
  doc.kotak(KIRI, y + 8, 3.5, 44, { isi: BIRU });
  doc.text('DISPLACEMENT BERSIH', KIRI + 16, y + 15, { size: 7.5, font: 'bold', warna: REDUP });
  doc.text(`${fmt(r.bersih, 3)} MT`, KIRI + 16, y + 37, { size: 20, font: 'bold', warna: BIRU });
  doc.text('Berat kapal dan isinya, tanpa ballast, air tawar, dan bahan bakar', KIRI + 16, y + 51, { size: 8, warna: REDUP });
  const { trim, qm } = r.sarat;
  const arahTrim = Math.abs(trim) < 0.005 ? 'rata' : trim > 0 ? 'buritan lebih dalam' : 'haluan lebih dalam';
  [['Trim', `${fmt(Math.abs(trim), 3)} m`, arahTrim], [caraRata(kp).nama, `${fmt(qm, 4)} m`, bobotTengah(kp) === 4 ? 'tongkang kotak' : 'draft rata-rata']].forEach(([l, v, ket], n) => {
    const xk = KANAN - 14 - n * 98;
    doc.text(l, xk, y + 18, { size: 7.5, align: 'right', warna: REDUP });
    doc.text(v, xk, y + 34, { size: 12, font: 'bold', align: 'right' });
    doc.text(ket, xk, y + 47, { size: 7.5, align: 'right', warna: REDUP });
  });
  y += 60 + sela;

  // ---- data survei dan data kapal
  const wK = (LEBAR - 22) / 2; const xK = KIRI + wK + 22;
  judul('Data Survei', KIRI, y, wK);
  judul('Data Kapal', xK, y, wK);
  const yA = daftar([
    ['Waktu', k.waktu ? waktuPanjang(k.waktu, d.tz || '', false) : ''], ['Lokasi', d.lokasi], ['Barang', d.barang], ['Perusahaan', d.perusahaan],
    ['Density air', `${fmtRaw(k.rho)} t/m³`], ...(isNum(k.lcf) ? [['LCF', `${fmtRaw(k.lcf)} m ${ACUAN_LCF}`]] : []),
  ], KIRI, wK, y + 17, 66);
  const yB = daftar([
    ['Nama Kapal', d.namaKapal], ['LBP', `${fmtRaw(kp.lbp)} m`], ['Lightship', isNum(kp.lightship) ? `${fmtRaw(kp.lightship)} MT` : ''],
    ['Density tabel', `${fmtRaw(r.rhoTabel)} t/m³`], ['Jarak angka draft', teksJarak(kp)], ...barisLambung(kp),
  ], xK, wK, y + 17, 84);
  y = Math.max(yA, yB);
  if (d.catatan) { doc.line(KIRI, y, KANAN, y, 0.4, GARIS); y = daftar([['Catatan', d.catatan]], KIRI, LEBAR, y, 66); }
  y += sela;

  // ---- 1. bacaan draft, tepat di bawah letaknya di gambar
  judul('1. Draft yang dibaca di lambung', KIRI, y, LEBAR);
  const wKartu = (LEBAR - 20) / 3;
  const xs = [0, 1, 2].map((n) => KIRI + n * (wKartu + 10) + wKartu / 2);
  y = gambarKapal(doc, KIRI, y + 18, LEBAR, xs, keadaanKapal(r, kp, d.namaKapal), [1, 0.95, 0.85, 0.75][rapat]) + 5;
  [['Buritan (belakang)', k.buritanKi, k.buritanKa], ['Tengah', k.tengahKi, k.tengahKa], ['Haluan (depan)', k.haluanKi, k.haluanKa]].forEach(([l, ki, ka], n) => {
    const x = xs[n] - wKartu / 2;
    doc.kotak(x, y, wKartu, 38, { garis: GARIS, r: 4 });
    doc.text(l, xs[n], y + 11, { size: 8, font: 'bold', align: 'center', warna: BIRU });
    [['Kiri', ki, 0.18], ['Kanan', ka, 0.5], ['Rata-rata', (ki + ka) / 2, 0.82]].forEach(([t, v, letak], i) => {
      doc.text(t, x + wKartu * letak, y + 21, { size: 7, align: 'center', warna: REDUP });
      doc.text(`${fmt(v, 3)} m`, x + wKartu * letak, y + 32, { size: 9, font: i === 2 ? 'bold' : 'normal', align: 'center' });
    });
  });
  y += 38 + sela;

  // ---- 2. dari displacement tabel sampai bersih, angka asalnya ditulis di tiap baris
  judul('2. Dari displacement sampai hasil bersih', KIRI, y, LEBAR);
  const xAngka = KANAN - 8;
  doc.text('MT', xAngka, y + 9, { size: 9, font: 'bold', align: 'right', warna: BIRU });
  y += 15;
  const baris = (l, asal, v, tebal = false) => {
    if (tebal) doc.kotak(KIRI, y, LEBAR, br, { isi: LEMBUT });
    const font = tebal ? 'bold' : 'normal';
    doc.text(l, KIRI + 4, y + br * 0.7, { size: uk, font });
    if (asal) doc.text(asal, KIRI + 168, y + br * 0.7, { size: uk - 1.2, warna: REDUP });
    doc.text(v, xAngka, y + br * 0.7, { size: uk, font, align: 'right' });
    y += br;
    doc.line(KIRI, y, KANAN, y, 0.4, GARIS);
  };
  const tr = `trim ${fmt(trim, 4)}`;
  baris('Displacement dari tabel kapal', kp.lunas > 0 ? `pada draft moulded ${fmt(qmTabel(r.sarat, kp), 4)} m = ${caraRata(kp).nama.toLowerCase()} ${fmt(qm, 4)} − ${fmtRaw(kp.lunas)} mm`
    : `pada ${caraRata(kp).nama.toLowerCase()} ${fmt(qm, 4)} m = ${caraRata(kp).rumus}`, fmt(k.disp, 3));
  if (!isNum(k.lcf) || !isNum(k.dmtc)) for (const n of [1, 2]) baris(`Koreksi trim ${n}`, 'kapal rata (trim 0), tidak ada koreksi', bertanda(r[`koreksi${n}`]));
  else {
  baris('Koreksi trim 1', `${tr} × LCF ${fmtRaw(k.lcf)} × TPC ${fmtRaw(k.tpc)} × 100 ÷ LBP ${fmtRaw(kp.lbp)}`, bertanda(r.koreksi1));
  baris('Koreksi trim 2', `${tr}² × 50 × selisih MTC ${fmtRaw(k.dmtc)} ÷ LBP ${fmtRaw(kp.lbp)}`, bertanda(r.koreksi2));
  }
  if (isNum(r.koreksiList)) baris('Koreksi list', `6 × selisih TPC (${fmtRaw(k.tpcKi)} dan ${fmtRaw(k.tpcKa)}) × selisih draft tengah (${fmtRaw(k.tengahKi)} dan ${fmtRaw(k.tengahKa)})`, bertanda(r.koreksiList));
  baris('Koreksi density air', `${fmt(r.dispTrim, 3)} × ${fmtRaw(k.rho)} ÷ ${fmtRaw(r.rhoTabel)}, lalu diambil selisihnya`, bertanda(round(r.dispAir - r.dispTrim, 3)));
  baris('Displacement terkoreksi', 'berat kapal dengan semua isinya', fmt(r.dispAir, 3), true);
  for (const [x, l] of PENGURANG) baris(l === 'Lainnya' ? 'Pengurang lainnya' : l, 'dikurangkan', bertanda(-(k[x] || 0) || 0));
  y += 4;
  doc.kotak(KIRI, y, LEBAR, 21, { isi: BIRU, r: 3 });
  doc.text('Displacement Bersih', KIRI + 14, y + 14, { size: 10, font: 'bold', warna: PUTIH });
  doc.text(`${fmt(r.bersih, 3)} MT`, xAngka, y + 14, { size: 10.5, font: 'bold', align: 'right', warna: PUTIH });
  y += 21 + sela;

  // ---- arti angkanya
  const arti = [
    isNum(r.isi) ? `Dikurangi berat kapal kosong (lightship) ${fmtRaw(kp.lightship)} MT, sisanya ${fmt(r.isi, 3)} MT. Itu muatan yang ada di kapal ditambah konstanta.` : '',
    'Berat yang dimuat atau dibongkar didapat dari dua survei: selisih displacement bersih survei awal dan akhir.',
  ].filter(Boolean).flatMap((t) => wrap(t, LEBAR - 28, 8.5));
  const tArti = 22 + arti.length * 11.5;
  doc.kotak(KIRI, y, LEBAR, tArti, { isi: [253, 248, 236], garis: [236, 220, 180], r: 4 });
  doc.text('Cara membaca hasil ini', KIRI + 14, y + 13, { size: 8.5, font: 'bold', warna: BIRU });
  arti.forEach((ln, n) => doc.text(ln, KIRI + 14, y + 25.5 + n * 11.5, { size: 8.5 }));
  y += tArti;

  // ---- tanda tangan dan kaki
  const kaki = doc.H - 48;
  const lega = kaki - (y + 10) - 80;
  const atas = Math.max(0, Math.min(12, lega * 0.35));
  y = tandaTangan(doc, d, xK, y + 10 + atas, Math.max(0, Math.min(24, lega - atas)));
  doc.line(KIRI, doc.H - 42, KANAN, doc.H - 42, 0.5, GARIS);
  [`Dihitung dengan SMARTS dari data yang diisi petugas. SMARTS bukan aplikasi resmi instansi mana pun${verifikasi ? '; QR dan kode cek bukan pengesahan' : ''}.`,
    contoh ? `Contoh laporan dengan data fiktif. Untuk mencoba pemeriksaannya, pindai QR di kanan atas, atau buka ${verifikasi.situs} lalu masukkan kode ${verifikasi.kodeTampil}.`
      : verifikasi ? `Hasil satu survei. Cocokkan isinya lewat QR di kanan atas, atau buka ${verifikasi.situs} lalu masukkan kode ${verifikasi.kodeTampil}.`
      : 'Hasil satu survei, dicetak tanpa kode cek. Berat muatannya dihitung di Laporan Berat Muatan.',
  ].forEach((t, n) => doc.text(t, doc.W / 2, doc.H - 31 + n * 10, { size: 7, align: 'center', warna: REDUP }));
  return { doc, muat: y <= kaki + 2 };
}
