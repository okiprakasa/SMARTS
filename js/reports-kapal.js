// PDF Rekap Tangki Kapal (fitur-kapal.js): tabel sounding semua tangki satu kapal dan jumlahnya per isi. Senada dengan reports-draft.js, selalu berbahasa Indonesia.
// Tanpa QR: rekap ini tidak disimpan. Yang bisa dicek adalah Laporan Hitung tiap tangki; kodenya dicetak di kolom terakhir bila sudah ada.
import { PdfDoc, textWidth, wrap } from './pdf.js';
import { fmt, fmtRaw, isNum, kgm, singkatKantor, waktuPendek } from './util.js';
import { kodeTampil } from './tautan.js';
import { dasarMassa } from './fitur-kapal.js';
import { alat, tandaTangan } from './reports-draft.js';
import { BIRU, EMAS, GARIS, KIRI, LEMBUT, PUTIH, REDUP } from './reports.js';

const unik = (l) => [...new Set(l.filter(Boolean))];
/** Teks dipotong agar muat di kolomnya. */
function muatkan(t, lebar, uk) {
  let s = String(t || '-');
  if (textWidth(s, uk) <= lebar) return s;
  while (s.length > 1 && textWidth(`${s}...`, uk) > lebar) s = s.slice(0, -1);
  return `${s}...`;
}

/** r = hasil rekapKapal. Dirapatkan dulu; bila tangkinya tetap tidak muat, dilanjutkan ke halaman berikutnya. */
export async function pdfRekapKapal(acuan, r) {
  let h;
  for (const rapat of [0, 1, 2]) { h = susun(acuan, r, rapat); if (h.halaman === 1) break; }
  return h.doc;
}

function susun(acuan, r, rapat) {
  const doc = new PdfDoc({ title: `Rekap Tangki Kapal ${acuan.namaKapal}`, author: acuan.pegawai?.nama });
  const KANAN = doc.W - KIRI; const LEBAR = KANAN - KIRI;
  const uk = [9, 8.5, 8][rapat]; const br = [15, 13, 11][rapat]; const sela = [13, 10, 7][rapat];
  const bawah = doc.H - 54;
  let halaman = 1; let y = 97 + sela;
  const semua = r.isi.flatMap((g) => g.d.map((x) => x.s));

  const kaki = () => {
    doc.line(KIRI, doc.H - 42, KANAN, doc.H - 42, 0.5, GARIS);
    ['Dihitung dengan SMARTS dari data yang diisi petugas. SMARTS bukan aplikasi resmi instansi mana pun.',
      'Rekap ini tanpa kode QR. Hitungan tiap tangki ada di Laporan Hitung masing-masing; kode ceknya di kolom terakhir bila sudah dicetak.',
    ].forEach((t, n) => doc.text(t, doc.W / 2, doc.H - 31 + n * 10, { size: 7, align: 'center', warna: REDUP }));
  };
  const lanjut = () => { kaki(); doc.addPage(); halaman++; y = 40; };

  // ---- kop
  doc.text('REKAP TANGKI KAPAL', KIRI, 47, { size: 16, font: 'bold', warna: BIRU });
  doc.text('Jumlah Hasil Pengukuran (Sounding) Tangki Kapal', KIRI, 62, { size: 10 });
  if (acuan.kantor?.kantor) wrap(singkatKantor(acuan.kantor.kantor), LEBAR, 8.5).slice(0, 2).forEach((ln, n) => doc.text(ln, KIRI, 75 + n * 10, { size: 8.5, warna: REDUP }));
  doc.line(KIRI, 95, KANAN, 95, 2, BIRU);
  doc.line(KIRI, 97.6, KIRI + 90, 97.6, 1.2, EMAS);

  // ---- hasil akhir
  doc.kotak(KIRI, y, LEBAR, 50, { isi: LEMBUT, garis: GARIS, r: 5 });
  doc.kotak(KIRI, y + 8, 3.5, 34, { isi: BIRU });
  // yang ditonjolkan muatannya; air ballast dan bahan bakar tidak ikut terjumlah di angka besar.
  // Ada isi lain (misalnya sebagian tangki ditulis CPO): bisa jadi itu juga muatan, jadi yang ditulis jumlah semuanya
  const bernama = (g, pola) => pola.test(g.isi.trim());
  const muatan = r.isi.filter((g) => bernama(g, /^(muatan|cargo|货物)$/i));
  const lain = r.isi.filter((g) => !muatan.includes(g));
  const u = r.isi.length === 1 ? r.isi[0] : muatan.length === 1 && lain.every((g) => bernama(g, /^(air ballast|ballast water|压载水|bahan bakar|fuel|燃油)$/i)) ? muatan[0] : null;
  const utama = u ? { mt: u.mt, kl: u.kl, n: u.d.length } : r;
  doc.text(u ? muatkan(`JUMLAH ${u.isi.toUpperCase()}`, LEBAR - 200, 7.5) : 'JUMLAH SEMUA TANGKI', KIRI + 16, y + 15, { size: 7.5, font: 'bold', warna: REDUP });
  const wMt = doc.text(`${fmt(utama.mt, 3)} MT`, KIRI + 16, y + 37, { size: 20, font: 'bold', warna: BIRU });
  doc.text(`${kgm(utama.mt)} KGM`, KIRI + 16 + wMt + 12, y + 37, { size: 11, font: 'bold' });
  [['Volume', `${fmt(utama.kl, 3)} KL`], ['Tangki', String(utama.n)]].forEach(([l, v], n) => {
    const xk = KANAN - 14 - n * 98;
    doc.text(l, xk, y + 21, { size: 7.5, align: 'right', warna: REDUP });
    doc.text(v, xk, y + 35, { size: 9.5, font: 'bold', align: 'right' });
  });
  y += 50 + sela;

  // ---- data umum
  const { judul, daftar } = alat(doc, uk, br);
  const waktu = semua.map((s) => s.waktu).filter(Boolean).sort();
  const [dari, sampai] = [waktu[0], waktu.at(-1)].map((w) => waktuPendek(w, acuan.tz));
  const dasar = dasarMassa(semua); // sebagian tangki bisa memakai density 15 °C (minyak bumi), sebagian density pada suhu cairan
  judul('Data Umum', KIRI, y, LEBAR);
  y = daftar([
    ['Nama Kapal', acuan.namaKapal], ['Waktu Sounding', dari === sampai ? dari : `${dari} sampai ${sampai}`],
    ['Lokasi Sounding', unik(semua.map((s) => s.lokasi)).join(', ')], ['Petugas Sounding', unik(semua.map((s) => s.pegawai?.nama)).join(', ')],
    ['Dasar Massa', dasar.map(([t, n]) => (dasar.length === 1 ? t[0].toUpperCase() + t.slice(1) : `${unik(n).join(', ')}: ${t}`)).join('; ')],
  ], KIRI, LEBAR, y + 17, 100) + sela;

  // ---- tabel: tepi kanan tiap kolom angka
  const K = { waktu: KIRI + 78, tinggi: KIRI + 222, suhu: KIRI + 266, kl: KIRI + 334, density: KIRI + 384, mt: KIRI + 452, kode: KANAN - 4 };
  const kepala = () => {
    doc.kotak(KIRI, y, LEBAR, 26, { isi: BIRU, r: 3 });
    const t = (a, b, x, align = 'right') => { doc.text(a, x, y + (b ? 11 : 16), { size: 8, font: 'bold', align, warna: PUTIH }); if (b) doc.text(b, x, y + 20.5, { size: 7, align, warna: PUTIH }); };
    t('Tangki', '', KIRI + 6, 'left'); t('Waktu', '', K.waktu, 'left'); t('Tinggi', 'mm', K.tinggi); t('Suhu', '°C', K.suhu);
    t('Volume', 'KL', K.kl); t('Density', 'MT/KL', K.density); t('Massa', 'MT', K.mt); t('Kode cek', '', K.kode);
    y += 26;
  };
  const ruang = (perlu) => { if (y + perlu > bawah) { lanjut(); kepala(); } };
  kepala();
  for (const g of r.isi) {
    ruang(br * 3);
    doc.text(muatkan(g.isi, LEBAR - 12, uk), KIRI + 6, y + br * 0.7, { size: uk, font: 'bold', warna: BIRU });
    y += br; doc.line(KIRI, y, KANAN, y, 0.4, GARIS);
    for (const { s } of g.d) {
      ruang(br);
      const tulis = (t, x) => doc.text(t, x, y + br * 0.7, { size: uk, align: 'right' });
      const h = s.hasil; const v = s.verifikasi;
      doc.text(muatkan(s.noTangki, 66, uk), KIRI + 6, y + br * 0.7, { size: uk });
      doc.text(waktuPendek(s.waktu, s.tz), K.waktu, y + br * 0.7, { size: uk });
      tulis(isNum(h.tinggiRata) ? fmtRaw(h.tinggiRata) : '-', K.tinggi); tulis(isNum(h.suhuRata) ? fmtRaw(h.suhuRata) : '-', K.suhu);
      tulis(isNum(h.volumeKL) ? fmt(h.volumeKL, 3) : '-', K.kl); tulis(isNum(s.input.density) ? fmtRaw(s.input.density) : '-', K.density);
      tulis(fmt(h.massaMT, 3), K.mt);
      doc.text(v?.kode && !v.usang ? kodeTampil(v.kode) : '-', K.kode, y + br * 0.7, { size: uk - 2, align: 'right', warna: REDUP });
      y += br; doc.line(KIRI, y, KANAN, y, 0.4, GARIS);
    }
    ruang(br);
    doc.kotak(KIRI, y, LEBAR, br, { isi: LEMBUT });
    doc.text(`Jumlah ${g.d.length} tangki`, KIRI + 6, y + br * 0.7, { size: uk, font: 'bold' });
    doc.text(fmt(g.kl, 3), K.kl, y + br * 0.7, { size: uk, font: 'bold', align: 'right' });
    doc.text(fmt(g.mt, 3), K.mt, y + br * 0.7, { size: uk, font: 'bold', align: 'right' });
    y += br + 3;
  }
  if (r.isi.length > 1) {
    ruang(24);
    doc.kotak(KIRI, y, LEBAR, 21, { isi: BIRU, r: 3 });
    doc.text('Semua tangki', KIRI + 6, y + 14, { size: 9.5, font: 'bold', warna: PUTIH });
    doc.text(fmt(r.kl, 3), K.kl, y + 14, { size: uk, font: 'bold', align: 'right', warna: PUTIH });
    doc.text(fmt(r.mt, 3), K.mt, y + 14, { size: uk, font: 'bold', align: 'right', warna: PUTIH });
    y += 21;
  }

  // ---- tanda tangan tidak terpisah dari halamannya
  if (y + 112 > bawah) lanjut();
  const lega = bawah - (y + 12) - 92;
  tandaTangan(doc, { wakil: acuan.penggunaJasa?.nama, petugas: acuan.pegawai }, KIRI + LEBAR / 2 + 11, y + 12 + Math.min(16, lega * 0.35), Math.min(24, lega * 0.5));
  kaki();
  return { doc, halaman };
}
