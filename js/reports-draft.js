// Laporan Draft Survey (PDF satu halaman), senada dengan Laporan Hitung di reports.js. Bahasanya selalu Indonesia seperti PDF lain.
// Dimuat saat mencetak (fitur-draft.js) dan di halaman Cek Kode (lihat.js).
import { PdfDoc, wrap, textWidth } from './pdf.js';
import { BACAAN, HIDRO, PENGURANG, angka, hasil } from './draft.js';
import { fmt, fmtRaw, isNum, kgm, nipSpasi, singkatKantor, waktuPanjang } from './util.js';
import { BIRU, EMAS, GARIS, KIRI, LEMBUT, PUTIH, REDUP, batasQrPojok, qrPojok, tandaiContoh } from './reports.js';

/** Satu halaman: disusun longgar dulu, lalu makin rapat bila catatannya panjang. */
export async function pdfDraft(d, { verifikasi = null, contoh = false } = {}) {
  let h;
  for (const rapat of [0, 1, 2, 3]) {
    h = susun(d, { verifikasi, rapat, contoh });
    if (h.muat) break;
  }
  if (contoh) tandaiContoh(h.doc);
  return h.doc;
}

function susun(d, { verifikasi, rapat, contoh }) {
  const r = hasil(d); const kp = angka(d.kapal); const A = angka(d.awal); const B = angka(d.akhir);
  const doc = new PdfDoc({ title: `Laporan Draft Survey ${d.namaKapal}`, author: d.petugas?.nama });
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
  while (ukJudul > 11 && textWidth('LAPORAN HITUNG DRAFT SURVEY', ukJudul, 'bold') > batas - KIRI) ukJudul -= 0.5;
  doc.text('LAPORAN HITUNG DRAFT SURVEY', KIRI, 47, { size: ukJudul, font: 'bold', warna: BIRU });
  doc.text('Berat Muatan Curah Padat dari Draft Kapal', KIRI, 62, { size: 10 });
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

  const judul = (t, x, lebar) => {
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

  // ---- data umum (kiri) dan data kapal (kanan)
  const JARAK = 22;
  const wK = (LEBAR - JARAK) / 2;
  const xK = KIRI + wK + JARAK;
  judul('Data Umum', KIRI, wK);
  judul('Data Kapal', xK, wK);
  const waktu = (k) => (k.waktu ? waktuPanjang(k.waktu, d.tz || '', false) : '');
  const yA = daftar([
    ['Barang', d.barang], ['Perusahaan', d.perusahaan], ['Kegiatan', d.arah === 'bongkar' ? 'Bongkar' : 'Muat'], ['Lokasi', d.lokasi],
    ['Survei Awal', waktu(d.awal)], ['Survei Akhir', waktu(d.akhir)],
  ], KIRI, wK, y + 17, 66);
  const jarak = [['haluan', kp.jarakH, 'di belakang FP', 'di depan FP'], ['tengah', kp.jarakT, 'di belakang tengah kapal', 'di depan tengah kapal'], ['buritan', kp.jarakB, 'di depan AP', 'di belakang AP']].filter(([, v]) => v);
  const yB = daftar([
    ['Nama Kapal', d.namaKapal], ['LBP', `${fmtRaw(kp.lbp)} m`], ['Lightship', isNum(kp.lightship) ? `${fmtRaw(kp.lightship)} MT` : ''],
    ['Konstanta kapal', isNum(r.konstanta) ? `${fmt(r.konstanta, 3)} MT` : ''], ['Density tabel', `${fmtRaw(r.awal.rhoTabel)} t/m³`],
    ['Jarak angka draft', jarak.length ? jarak.map(([l, v, plus, minus]) => `${l} ${fmtRaw(Math.abs(v))} m ${v > 0 ? plus : minus}`).join(', ') : isNum(kp.jarakH) && isNum(kp.jarakB) ? 'Tepat di garis tegak lurus' : 'Tidak diisi'],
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
  baris('Quarter mean', '(haluan + buritan + 6 × tengah) ÷ 8, m', (_, h) => fmt(h.sarat.qm, 4), true);
  for (const [k, l, u] of HIDRO) baris(l, u, (x) => fmtRaw(x[k]));
  baris('Koreksi trim 1', 'trim × LCF × TPC × 100 ÷ LBP, MT', (_, h) => fmt(h.koreksi1, 3));
  baris('Koreksi trim 2', 'trim² × 50 × selisih MTC ÷ LBP, MT', (_, h) => fmt(h.koreksi2, 3));
  baris('Displacement terkoreksi trim', 'MT', (_, h) => fmt(h.dispTrim, 3));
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
  const kolomTtd = (x, l1, peran, nama, bawah) => {
    let yy = y + 9;
    doc.text(l1, x, yy, { size: 9, warna: REDUP });
    yy += 13; doc.text(peran, x, yy, { size: 10 });
    yy += 40 + ttd;
    doc.text(nama || '', x, yy, { size: 10, font: 'bold' });
    doc.line(x, yy + 3.5, x + 190, yy + 3.5, 0.6);
    if (bawah) doc.text(bawah, x, yy + 14.5, { size: 9 });
    return yy + 17;
  };
  kolomTtd(KIRI, 'Mengetahui,', 'Nakhoda/Wakil Pihak Kapal', d.wakil);
  y = kolomTtd(xK, 'Disusun oleh,', d.petugas?.nip ? 'Pemeriksa Bea dan Cukai' : 'Petugas', d.petugas?.nama, d.petugas?.nip ? `NIP ${nipSpasi(d.petugas.nip)}` : '');

  doc.line(KIRI, doc.H - 42, KANAN, doc.H - 42, 0.5, GARIS);
  ['Dihitung dengan SMARTS dari data yang diisi petugas. SMARTS bukan aplikasi resmi instansi mana pun; QR dan kode cek bukan pengesahan.',
    verifikasi ? `Cocokkan isinya lewat QR di kanan atas, atau buka ${verifikasi.situs} lalu masukkan kode ${verifikasi.kodeTampil}.`
      : contoh ? 'Contoh laporan dengan data fiktif.' : 'Dicetak tanpa kode cek. Dokumen berlaku setelah diperiksa dan ditandatangani pihak yang tercantum di atas.',
  ].forEach((t, n) => doc.text(t, doc.W / 2, doc.H - 31 + n * 10, { size: 7, align: 'center', warna: REDUP }));
  return { doc, muat: y <= kaki + 2 };
}
