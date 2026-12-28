// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Contoh laporan jadi (akun Umum hanya melihat).
// Semua datanya fiktif dan hanya dibuat di memori: tidak masuk database, server, cadangan, ekspor, nomor BA, maupun pilihan sounding.
// PDF-nya bertanda CONTOH di setiap halaman, dan QR-nya mengarah ke keterangan "Ini dokumen contoh" (lihat.js).
import { hitung, hasilPasangan, totalHasil } from './calc.js';
import { dasarTautan } from './alamat.js';
import { CONTOH } from './bantuan.js';
import { LAPORAN_CONTOH, SURVEI_CONTOH, cariContoh } from './contoh-draft.js';
import { hasil, hasilSurvei } from './draft.js';
import { esc, fmt, kgm, parseNum } from './util.js';
import { $, $$, I, S, fitur, kantorProfil, sheet, snapKantor, tampilkanPdf, toast, umum } from './app.js';

const PETUGAS = { nama: 'Andi Contoh', nip: '000000000000000000', gol: 'III/a', pangkat: 'Penata Muda', jabatan: 'Pemeriksa Bea dan Cukai Ahli Pertama' };
const PETUGAS2 = { nama: 'Rina Contoh', nip: '000000000000000001', gol: 'II/c', pangkat: 'Pengatur', jabatan: 'Pemeriksa Bea dan Cukai Terampil' };
const PT = { nama: 'PT Contoh Sawit Nusantara', npwp: '0000000000000000', nitku: '', alamat: 'Jl. Contoh No. 1, Kota Contoh' };
const PT_MINYAK = { nama: 'PT Contoh Energi', npwp: '0000000000000000', nitku: '', alamat: 'Jl. Contoh No. 2, Kota Contoh' };
const PT_KIMIA = { nama: 'PT Contoh Kimia', npwp: '0000000000000000', nitku: '', alamat: 'Jl. Contoh No. 3, Kota Contoh' };
const SAKSI = { nama: 'Budi Contoh', jabatan: 'Kepala Gudang' };

/** Tanggal n hari lalu, YYYY-MM-DD. */
const hariLalu = (n) => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Sounding dan Laporan BA contoh: satu untuk tiap jenis isian kalkulator (skema = keadaan yang dicontohkan, tampil di kartunya). Isian baru di calc.js: tambah contohnya di sini.
 *  Minyak bumi: density 15 °C dan VCF tabel ASTM 54A (minyak mentah) atau 54B (solar, bahan bakar). Dihitung dengan mesin dan setelan pembulatan yang sama dengan data asli. */
export function dataContoh() {
  const opts = { ...S.settings.opts };
  const kantor = snapKantor(kantorProfil()) || {};
  const tz = kantorProfil()?.tz || 'WIB';
  const sounding = (id, input, lain) => {
    const { err, warn, ok, ...hasil } = hitung(input, opts);
    return { id, input, hasil, opts, tz, kantor, pegawai: PETUGAS, penggunaJasa: SAKSI, perusahaan: PT, lokasi: `Tangki Timbun ${(lain.perusahaan || PT).nama}`, cuaca: 'Cerah', catatan: '', emailPetugas: '', ...lain };
  };
  const darat = { suhuKalibrasi: 40, tinggiMeja: 200, muai: 0.0000348, v2: NaN, vFraksi: NaN };
  const kapal = { objek: 'kapal', suhuKalibrasi: NaN, tinggiMeja: NaN, muai: NaN, v2: NaN, vFraksi: NaN };
  const awal1 = sounding('c1', { ...darat, metode: 'interpolasi', tinggi: CONTOH.t.map(parseNum), suhu: CONTOH.s.map(parseNum), v1: parseNum(CONTOH.v1), v2: parseNum(CONTOH.v2), density: parseNum(CONTOH.density) },
    { skema: 'Minyak sawit, volume dari dua baris tabel', noTangki: 'T-01', waktu: `${hariLalu(2)}T08:30` });
  const akhir1 = sounding('c2', { ...darat, metode: 'interpolasi', tinggi: [6451, 6452, 6452], suhu: [48, 48, 47], v1: 1937120, v2: 1940032, density: 0.906 },
    { noTangki: 'T-01', waktu: `${hariLalu(2)}T17:15` });
  const awal2 = sounding('c3', { ...darat, metode: 'fraksi', tinggiMeja: 150, tinggi: [8123, 8124, 8123], suhu: [45, 45, 44], v1: 1654210, vFraksi: 600.3, density: 0.8921 },
    { skema: 'Minyak sawit, milimeternya dari tabel fraksi', noTangki: 'T-02', waktu: `${hariLalu(1)}T09:10`, cuaca: 'Berawan' });
  const akhir2 = sounding('c4', { ...darat, metode: 'fraksi', tinggiMeja: 150, tinggi: [2210, 2211, 2211], suhu: [43, 43, 42], v1: 472410, vFraksi: 200.1, density: 0.8934 },
    { noTangki: 'T-02', waktu: `${hariLalu(1)}T15:40`, cuaca: 'Berawan' });
  const awal3 = sounding('c5', { ...darat, metode: 'interpolasi', tinggiMeja: 180, tinggi: [4310, 4311, 4311], suhu: [45, 44, 44], v1: 538920, v2: 540120, density: 0.8922 },
    { noTangki: 'T-03', waktu: `${hariLalu(1)}T09:50`, cuaca: 'Berawan' });
  // tabel kalibrasi yang angka 0-nya dimulai dari meja ukur: tinggi meja tidak ditambahkan
  const awal5 = sounding('c13', { ...darat, metode: 'interpolasi', tinggiMeja: 0, tinggi: [9246, 9247, 9247], suhu: [60, 60, 59], v1: 1857813, v2: 1859824, density: 0.8806 },
    { skema: 'Tabel mulai dari meja ukur, tinggi meja diisi 0', noTangki: 'T-04', waktu: `${hariLalu(2)}T07:40` });
  const akhir5 = sounding('c14', { ...darat, metode: 'interpolasi', tinggiMeja: 0, tinggi: [1364, 1365, 1364], suhu: [58, 58, 57], v1: 273444, v2: 275455, density: 0.8819 },
    { noTangki: 'T-04', waktu: `${hariLalu(2)}T16:30` });
  // diukur dari atas, dan minyak bumi: kunci ullageAcuan, airBebas, vcf, bsw, udara sama dengan calcInput
  const methanol = sounding('c8', { ...darat, metode: 'interpolasi', suhuKalibrasi: 30, tinggiMeja: 150, ullageAcuan: 15200, tinggi: [6842, 6843, 6842], suhu: [28, 28, 28], v1: 1308490, v2: 1310029, density: 0.7842 },
    { skema: 'Methanol, diukur dari atas (ullage)', noTangki: 'T-07', perusahaan: PT_KIMIA, waktu: `${hariLalu(2)}T13:20` });
  const solar = { ...darat, metode: 'interpolasi', suhuKalibrasi: 30, tinggiMeja: 180, density: 0.845, airBebas: 1850, bsw: 0.05, udara: true };
  const diMinyak = { perusahaan: PT_MINYAK, penggunaJasa: { nama: 'Dewi Contoh', jabatan: 'Kepala Terminal' } };
  const awal4 = sounding('c9', { ...solar, tinggi: [10432, 10433, 10432], suhu: [32, 32, 31], v1: 3333238, v2: 3336380, vcf: 0.986 },
    { ...diMinyak, skema: 'Minyak solar, ada air bebas di dasar tangki', noTangki: 'TK-11', waktu: `${hariLalu(1)}T08:05`, catatan: 'Air bebas diukur dengan pasta air' });
  const akhir4 = sounding('c10', { ...solar, tinggi: [3215, 3216, 3215], suhu: [31, 31, 31], v1: 1065002, v2: 1068144, vcf: 0.9866 },
    { ...diMinyak, noTangki: 'TK-11', waktu: `${hariLalu(1)}T18:30`, catatan: 'Air bebas diukur dengan pasta air' });
  const mentah = sounding('c11', { ...darat, metode: 'fraksi', suhuKalibrasi: 30, tinggiMeja: 215, ullageAcuan: 18250, tinggi: [5120, 5121, 5120], suhu: [31, 31, 30], v1: 16763578, vFraksi: 6283.2, airBebas: 24500, density: 0.86, vcf: 0.9869, bsw: 0.35, udara: false },
    { ...diMinyak, skema: 'Minyak mentah, diukur dari atas (ullage), ada air bebas', noTangki: 'TK-21', waktu: `${hariLalu(2)}T10:15`, cuaca: 'Berawan', catatan: 'Air bebas diukur dengan pasta air' });
  const diKapal = { namaKapal: 'MT Contoh Bahari', lokasi: 'Dermaga Pelabuhan Contoh', penggunaJasa: { nama: 'Capt. Budi Contoh', jabatan: 'Nakhoda' } };
  const ballast = sounding('c6', { ...kapal, metode: 'interpolasi', tinggi: [2345, 2346, 2345], suhu: [29, 29, 28], koreksiTrim: -12, v1: 215150, v2: 216084, density: 1.025 },
    { ...diKapal, skema: 'Air ballast, koreksi trim minus', noTangki: 'WBT 1P', isiTangki: 'Air Ballast', waktu: `${hariLalu(3)}T10:00` });
  const bahanBakar = sounding('c7', { ...kapal, metode: 'fraksi', tinggi: [1842, 1843, 1842], suhu: [45, 45, 45], koreksiTrim: 5, v1: 98420, vFraksi: 371.2, density: 0.965, vcf: 0.9787, udara: true },
    { ...diKapal, skema: 'Bahan bakar kapal, volumenya diubah ke 15 °C', noTangki: 'FOT 2S', isiTangki: 'Bahan Bakar', waktu: `${hariLalu(3)}T10:35` });

  const muatan = sounding('c12', { ...kapal, metode: 'interpolasi', ullageAcuan: 14850, tinggi: [3212, 3213, 3212], suhu: [46, 45, 45], koreksiTrim: -15, v1: 2509920, v2: 2512080, density: 0.965, vcf: 0.9785, bsw: 0.2, udara: true },
    { ...diKapal, skema: 'Muatan minyak bakar, diukur dari atas (ullage)', noTangki: 'COT 3P', isiTangki: 'Muatan', perusahaan: PT_MINYAK, waktu: `${hariLalu(3)}T11:20` });

  const ba = (id, no, hari, pasangan, lain) => {
    const pairs = pasangan.map(([awal, akhir]) => ({ awal, akhir, hasilMT: hasilPasangan(awal?.hasil.massaMT, akhir?.hasil.massaMT) }));
    const tgl = hariLalu(hari);
    return {
      id, pairs, totalMT: totalHasil(pairs.map((p) => p.hasilMT)), kantor, tzAju: tz, lokasiBa: 'Kota Contoh',
      noBaPfp: `BA-${no}/PFP/CONTOH/${tgl.slice(0, 4)}`, noBaPcb: `BA-${no}/PCB/CONTOH/${tgl.slice(0, 4)}`, tglBaPfp: tgl, tglBaPcb: tgl, noInstruksi: '', petugas2: null, saksi2: null, ...lain,
    };
  };
  return {
    sounding: [awal1, awal2, awal5, methanol, awal4, mentah, ballast, bahanBakar, muatan],
    laporan: [
      ba('b1', '01', 2, [[awal1, akhir1]], { skema: 'Satu tangki, awal dan akhir', produk: 'RBD Palm Olein', bentuk: 'Cair, kuning jernih, hampir tidak berbau', sarkut: 'MT Contoh Samudra V/01', jumlahContoh: '1 botol @ 1.000 ml', waktuAju: `${hariLalu(2)}T17:45`, form3d: 'CONTOH-000001' }),
      ba('b2', '02', 1, [[awal2, akhir2], [awal3, null]], { skema: 'Dua tangki, satu tanpa sounding akhir', produk: 'CPO', bentuk: 'Cair/semi padat, jingga kemerahan, bau khas', sarkut: 'MT Contoh Lautan V/02', jumlahContoh: '2 botol @ 1.000 ml', waktuAju: `${hariLalu(1)}T16:20`, form3d: 'CONTOH-000002', jenisDok: 'peb', petugas2: PETUGAS2, saksi2: { nama: 'Sari Contoh', jabatan: 'Staf Ekspor', perusahaan: PT.nama } }),
      ba('b3', '03', 1, [[awal4, akhir4]], { skema: 'Minyak bumi, massa di udara', produk: 'Minyak Solar (Gas Oil)', bentuk: 'Cair, kuning sampai kecokelatan, bau tidak diperiksa (bahan berbahaya)', sarkut: 'MT Contoh Selat V/03', jumlahContoh: '2 botol @ 1.000 ml', waktuAju: `${hariLalu(1)}T19:00`, form3d: 'CONTOH-000003' }),
      ba('b4', '04', 2, [[awal5, akhir5]], { skema: 'Tabel mulai dari meja ukur, tinggi meja diisi 0', produk: 'RBD Palm Stearin', bentuk: 'Cair, kuning, hampir tidak berbau', sarkut: 'MT Contoh Teluk V/04', jumlahContoh: '1 botol @ 1.000 ml', waktuAju: `${hariLalu(2)}T17:10`, form3d: 'CONTOH-000004' }),
    ],
  };
}

const kapalKah = (s) => s.input.objek === 'kapal';
const tetap = (t) => `<span data-tetap>${esc(t)}</span>`;
const berat = (mt) => `<b class="contoh-berat">${kgm(mt)} KGM</b>`;

/** Satu contoh = satu baris: keadaan yang dicontohkan, keterangan, dan beratnya. Seluruh baris bisa diketuk (.contoh-pdf::after). */
const baris = (jenis, id, skema, rinci, isi) => `<div class="item-contoh"><div><div class="contoh-nama">${skema}</div>
    <div class="contoh-deret">${rinci.map((x) => (x.startsWith('<span') ? x : `<span>${x}</span>`)).join('')}</div>${isi}</div>
    <button type="button" class="contoh-pdf" data-contoh="${jenis}" data-id="${id}" aria-label="Lihat PDF Contoh">${I.pdf}<span>PDF</span></button></div>`;
const kartuSounding = (s) => baris('sounding', s.id, s.skema, [`Tangki ${esc(s.noTangki)}`, tetap(kapalKah(s) ? s.namaKapal : s.perusahaan.nama)], berat(s.hasil.massaMT));
const kartuBa = (r) => baris('laporan', r.id, r.skema, [tetap(r.produk), `Tangki ${esc(r.pairs.map((p) => p.awal.noTangki).join(', '))}`], berat(r.totalMT));
const kartuDraft = (d) => baris('draft', d.id, d.skema, [tetap(d.barang), tetap(d.namaKapal)], berat(hasil(d).muatan));
const kartuSurvei = (d) => baris('survei', d.id, d.skema, [tetap(d.barang), tetap(d.namaKapal)], `<b class="contoh-berat"><span data-tetap>${fmt(hasilSurvei(d).bersih, 3)} MT</span> <small>Displacement bersih</small></b>`);

/** Gambar kecil bentuk laporannya, supaya tiap jenis langsung dikenali. */
const garis = (y, x2 = 42, x1 = 8) => `<path class="g" d="M${x1} ${y}H${x2}"/>`;
const kepala = '<path class="k" d="M14 10H36"/><path class="g" d="M18 14.5H32"/>';
const kapalKecil = (y) => `<path class="w" d="M11 ${y}h28l-4 7H15zM22 ${y}v-5h8v5"/><path class="a" d="M8 ${y + 10}c3-2 5.500-2 8.500 0s5.500 2 8.500 0 5.500-2 8.500 0 5.500 2 8.500 0"/>`;
const lembaran = (isi) => `<svg class="contoh-lembar" viewBox="0 0 50 66" aria-hidden="true"><path class="l" d="M4 2h33l9 9v53H4z"/><path class="l" d="M37 2v9h9"/>${isi}</svg>`;
const GAMBAR = {
  coHitung: lembaran(`${kepala}<ellipse class="w" cx="25" cy="22.500" rx="9" ry="2.800"/><path class="w" d="M16 22.500v12c0 1.600 4 2.800 9 2.800s9-1.200 9-2.800v-12"/><path class="a" d="M16 29.500c3-1.600 6-1.600 9 0s6 1.600 9 0"/>${garis(44)}${garis(49)}<path class="b" d="M8 53.500h34v6H8z"/>`),
  coBa: lembaran(`${kepala}${garis(21)}${garis(25.5)}${garis(30, 34)}<path class="b" d="M8 34.500h34v6H8z"/><path class="w" d="M9 53c2-5 4-5 4-1s2 2 3-1 2 0 4 1M29 53c2-5 4-5 4-1s2 2 3-1 2 0 4 1"/>${garis(58, 21)}${garis(58, 42, 29)}`),
  coDraft: lembaran(`${kepala}${kapalKecil(24)}${garis(42, 22)}${garis(47, 22)}${garis(42, 42, 28)}${garis(47, 42, 28)}<path class="b" d="M8 53h34v6H8z"/>`),
  coSurvei: lembaran(`${kepala}${kapalKecil(24)}${garis(42)}${garis(47)}${garis(52)}${garis(57, 28)}`),
};

const CATATAN_KAPAL = '<p class="tiny muted contoh-kaki">Hasil sounding tangki kapal dicetak sebagai Laporan Hitung. Laporan BA hanya memakai tangki darat.</p>';

/** Contoh hanya untuk dilihat, jadi PDF-nya langsung dibuka. Lembar "PDF siap" tetap ada di belakangnya, untuk browser yang menolak membuka sendiri. */
function langsungBuka() {
  const a = $$('#sheet-root a[target="_blank"][href^="blob:"]').at(-1);
  if (a) window.open(a.href, '_blank');
}
function pasangTombol(el, d) {
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-contoh]');
    if (!b || b.disabled) return;
    b.disabled = true;
    try {
      if (['draft', 'survei'].includes(b.dataset.contoh)) { const m = await fitur('lapdraft'); await m[b.dataset.contoh === 'draft' ? 'cetakDraft' : 'cetakSurvei'](cariContoh(b.dataset.id)); langsungBuka(); return; }
      const rec = d[b.dataset.contoh].find((x) => x.id === b.dataset.id);
      const { pdfLaporanHitung, pdfLaporanBa } = await import('./reports.js');
      const situs = new URL('lihat.html', dasarTautan()).href;
      const opsi = { contoh: true, verifikasi: { kode: 'CONTOH', kodeTampil: 'CONTOH', url: `${situs}?v=CONTOH`, situs: situs.replace(/^https?:\/\//, '') } };
      if (b.dataset.contoh === 'laporan') {
        const doc = await pdfLaporanBa(rec, { ...opsi, jenisBarangDiBa: S.settings.jenisBarangDiBa });
        tampilkanPdf(doc.output(), `CONTOH Laporan BA ${rec.pairs.length} tangki.pdf`, `Contoh BA ${rec.noBaPfp}`);
      } else {
        const doc = await pdfLaporanHitung(rec, opsi);
        tampilkanPdf(doc.output(), `CONTOH Laporan Hitung Tangki ${rec.noTangki}.pdf`, `Contoh Laporan Hitung Tangki ${rec.noTangki}`);
      }
      langsungBuka();
    } catch (err) { console.error(err); toast('Gagal membuat PDF: ' + err.message, 'err'); } finally { b.disabled = false; }
  });
}

/** Semua contoh dalam satu lembar (dari Panduan atau daftar kosong): empat jenis laporan yang bisa dibuka satu per satu. jenis: yang langsung terbuka ('sounding', 'laporan', 'draft', 'survei'). */
export async function bukaContohLaporan(jenis) {
  const d = dataContoh();
  const bagian = [
    ['coHitung', 'Laporan Hitung', 'Hasil sounding satu tangki', d.sounding.map(kartuSounding), CATATAN_KAPAL],
    ['coBa', 'Laporan BA', 'Berita acara dari pasangan sounding awal dan akhir', d.laporan.map(kartuBa), ''],
    ['coDraft', 'Laporan Draft Survey', 'Berat muatan curah padat dari dua survei, awal dan akhir', LAPORAN_CONTOH.map(kartuDraft), ''],
    ['coSurvei', 'Laporan Hasil Survei', 'Berat kapal saat itu dari satu survei, belum berat muatan', SURVEI_CONTOH.map(kartuSurvei), ''],
  ];
  const buka = { sounding: 'coHitung', laporan: 'coBa', draft: 'coDraft', survei: 'coSurvei' }[jenis];
  sheet({
    title: 'Contoh Laporan Jadi',
    body: `<p class="small muted contoh-pembuka">Semua data di sini fiktif dan tidak tersimpan. PDF-nya bertanda CONTOH di setiap halaman. QR-nya bisa dipindai untuk mencoba pemeriksaannya.</p>${umum() ? '<p class="small muted contoh-pembuka">Membuat laporan perlu akun Pegawai.</p>' : ''}
      ${bagian.map(([id, judul, ket, isi, kaki]) => `<details class="contoh-bagian" id="${id}" name="contoh"${id === buka ? ' open' : ''}><summary>${GAMBAR[id]}<span><b>${judul}</b><small>${ket}</small><span class="badge">${isi.length} contoh</span></span>${I.chevron}</summary><div class="contoh-daftar">${isi.join('')}</div>${kaki}</details>`).join('')}`,
    onMount: (el) => {
      const badan = $('.sheet-body', el);
      pasangTombol(badan, d);
      const ke = (x) => x.scrollIntoView({ block: 'start' });
      if (buka) ke($(`#${buka}`, el));
      // jenis yang lain ikut tertutup, jadi letaknya bergeser: yang baru dibuka dibawa ke atas
      badan.addEventListener('toggle', (e) => { if (e.target.open) ke(e.target); }, true);
    },
  });
}
