// Sounding dan Laporan BA contoh. Semua fiktif, tidak tersimpan, dan tidak ada di server.
// Dipakai aplikasi (fitur-contoh.js) dan Cek Kode (lihat.js), jadi tidak boleh mengimpor app.js.
// Tanggal, kantor, dan pembulatannya tetap: PDF contoh yang sudah dicetak harus sama dengan yang tampil saat kodenya dicek.
import { hitung, hasilPasangan, totalHasil } from './calc.js';
import { CONTOH } from './bantuan.js';
import { parseNum } from './util.js';

const PETUGAS = { nama: 'Andi Contoh', nip: '000000000000000000', gol: 'III/a', pangkat: 'Penata Muda', jabatan: 'Pemeriksa Bea dan Cukai Ahli Pertama' };
const PETUGAS2 = { nama: 'Rina Contoh', nip: '000000000000000001', gol: 'II/c', pangkat: 'Pengatur', jabatan: 'Pemeriksa Bea dan Cukai Terampil' };
const PT = { nama: 'PT Contoh Sawit Nusantara', npwp: '0000000000000000', nitku: '', alamat: 'Jl. Contoh No. 1, Kota Contoh' };
const PT_MINYAK = { nama: 'PT Contoh Energi', npwp: '0000000000000000', nitku: '', alamat: 'Jl. Contoh No. 2, Kota Contoh' };
const PT_KIMIA = { nama: 'PT Contoh Kimia', npwp: '0000000000000000', nitku: '', alamat: 'Jl. Contoh No. 3, Kota Contoh' };
const SAKSI = { nama: 'Budi Contoh', jabatan: 'Kepala Gudang' };

const hari = (n) => `2026-06-${String(11 - n).padStart(2, '0')}`; // n hari sebelum 11 Juni 2026
const KANTOR = { kantor: 'Kantor Pabean Contoh', kanwil: 'Kantor Wilayah Contoh' };
const OPSI = { desTinggi: 0, desSuhu: 1, desFaktor: 5 }; // sama dengan bawaan di seed.js

/** Sounding dan Laporan BA contoh: satu untuk tiap jenis isian kalkulator (skema = keadaan yang dicontohkan, tampil di kartunya). Isian baru di calc.js: tambah contohnya di sini.
 *  Minyak bumi: density 15 °C dan VCF tabel ASTM 54A (minyak mentah) atau 54B (solar, bahan bakar). Dihitung dengan mesin yang sama dengan data asli. */
export function dataContoh() {
  const opts = { ...OPSI };
  const kantor = KANTOR;
  const tz = 'WIB';
  const sounding = (id, input, lain) => {
    const { err, warn, ok, ...hasil } = hitung(input, opts);
    return {
      id, input, hasil, opts, tz, kantor, pegawai: PETUGAS, penggunaJasa: SAKSI, perusahaan: PT,
      lokasi: `Tangki Timbun ${(lain.perusahaan || PT).nama}`, cuaca: 'Cerah', catatan: '', emailPetugas: '', ...lain,
    };
  };
  const darat = { suhuKalibrasi: 40, tinggiMeja: 200, muai: 0.0000348, v2: NaN, vFraksi: NaN };
  const kapal = { objek: 'kapal', suhuKalibrasi: NaN, tinggiMeja: NaN, muai: NaN, v2: NaN, vFraksi: NaN };
  const awal1 = sounding('c1', {
    ...darat, metode: 'interpolasi', tinggi: CONTOH.t.map(parseNum), suhu: CONTOH.s.map(parseNum), v1: parseNum(CONTOH.v1), v2: parseNum(CONTOH.v2),
    density: parseNum(CONTOH.density),
  },
    { skema: 'Minyak sawit, volume dari dua baris tabel', noTangki: 'T-01', waktu: `${hari(2)}T08:30` });
  const akhir1 = sounding('c2', { ...darat, metode: 'interpolasi', tinggi: [6451, 6452, 6452], suhu: [48, 48, 47], v1: 1937120, v2: 1940032, density: 0.906 },
    { noTangki: 'T-01', waktu: `${hari(2)}T17:15` });
  const awal2 = sounding('c3', { ...darat, metode: 'fraksi', tinggiMeja: 150, tinggi: [8123, 8124, 8123], suhu: [45, 45, 44], v1: 1654210, vFraksi: 600.3, density: 0.8921 },
    { skema: 'Minyak sawit, milimeternya dari tabel fraksi', noTangki: 'T-02', waktu: `${hari(1)}T09:10`, cuaca: 'Berawan' });
  const akhir2 = sounding('c4', { ...darat, metode: 'fraksi', tinggiMeja: 150, tinggi: [2210, 2211, 2211], suhu: [43, 43, 42], v1: 472410, vFraksi: 200.1, density: 0.8934 },
    { noTangki: 'T-02', waktu: `${hari(1)}T15:40`, cuaca: 'Berawan' });
  const awal3 = sounding('c5', { ...darat, metode: 'interpolasi', tinggiMeja: 180, tinggi: [4310, 4311, 4311], suhu: [45, 44, 44], v1: 538920, v2: 540120, density: 0.8922 },
    { noTangki: 'T-03', waktu: `${hari(1)}T09:50`, cuaca: 'Berawan' });
  // tabel kalibrasi yang angka 0-nya dimulai dari meja ukur: tinggi meja tidak ditambahkan
  const awal5 = sounding('c13', { ...darat, metode: 'interpolasi', tinggiMeja: 0, tinggi: [9246, 9247, 9247], suhu: [60, 60, 59], v1: 1857813, v2: 1859824, density: 0.8806 },
    { skema: 'Tabel mulai dari meja ukur, tinggi meja diisi 0', noTangki: 'T-04', waktu: `${hari(2)}T07:40` });
  const akhir5 = sounding('c14', { ...darat, metode: 'interpolasi', tinggiMeja: 0, tinggi: [1364, 1365, 1364], suhu: [58, 58, 57], v1: 273444, v2: 275455, density: 0.8819 },
    { noTangki: 'T-04', waktu: `${hari(2)}T16:30` });
  // diukur dari atas, dan minyak bumi: kunci ullageAcuan, airBebas, vcf, bsw, udara sama dengan calcInput
  const methanol = sounding('c8', {
    ...darat, metode: 'interpolasi', suhuKalibrasi: 30, tinggiMeja: 150, ullageAcuan: 15200, tinggi: [6842, 6843, 6842], suhu: [28, 28, 28],
    v1: 1308490, v2: 1310029, density: 0.7842,
  },
    { skema: 'Methanol, diukur dari atas (ullage)', noTangki: 'T-07', perusahaan: PT_KIMIA, waktu: `${hari(2)}T13:20` });
  const solar = { ...darat, metode: 'interpolasi', suhuKalibrasi: 30, tinggiMeja: 180, density: 0.845, airBebas: 1850, bsw: 0.05, udara: true };
  const diMinyak = { perusahaan: PT_MINYAK, penggunaJasa: { nama: 'Dewi Contoh', jabatan: 'Kepala Terminal' } };
  const awal4 = sounding('c9', { ...solar, tinggi: [10432, 10433, 10432], suhu: [32, 32, 31], v1: 3333238, v2: 3336380, vcf: 0.986 },
    { ...diMinyak, skema: 'Minyak solar, ada air bebas di dasar tangki', noTangki: 'TK-11', waktu: `${hari(1)}T08:05`, catatan: 'Air bebas diukur dengan pasta air' });
  const akhir4 = sounding('c10', { ...solar, tinggi: [3215, 3216, 3215], suhu: [31, 31, 31], v1: 1065002, v2: 1068144, vcf: 0.9866 },
    { ...diMinyak, noTangki: 'TK-11', waktu: `${hari(1)}T18:30`, catatan: 'Air bebas diukur dengan pasta air' });
  const mentah = sounding('c11', {
    ...darat, metode: 'fraksi', suhuKalibrasi: 30, tinggiMeja: 215, ullageAcuan: 18250, tinggi: [5120, 5121, 5120], suhu: [31, 31, 30], v1: 16763578,
    vFraksi: 6283.2, airBebas: 24500, density: 0.86, vcf: 0.9869, bsw: 0.35, udara: false,
  },
    { ...diMinyak, skema: 'Minyak mentah, diukur dari atas (ullage), ada air bebas', noTangki: 'TK-21', waktu: `${hari(2)}T10:15`, cuaca: 'Berawan', catatan: 'Air bebas diukur dengan pasta air' });
  // tangki beratap apung: berat atap belum dan sudah termasuk di tabel kalibrasinya (VCF tabel ASTM 54B)
  const beratap = { ...darat, metode: 'interpolasi', suhuKalibrasi: 30, tinggiMeja: 180, udara: true };
  const bensin = sounding('c15', { ...beratap, tinggi: [8214, 8215, 8214], suhu: [31, 31, 31], v1: 2635796, v2: 2638938, atapBerat: 48500, density: 0.74, vcf: 0.9803 },
    { ...diMinyak, skema: 'Bensin, tangki beratap apung', noTangki: 'TK-14', waktu: `${hari(3)}T14:10` });
  const nafta = sounding('c16', { ...beratap, tinggi: [7102, 7103, 7102], suhu: [30, 30, 30], v1: 2287079, v2: 2290221, atapBerat: 48500, atapAcuan: 0.75, density: 0.71, vcf: 0.9803 },
    { ...diMinyak, skema: 'Nafta, koreksi atap apung sudah ada di tabelnya', noTangki: 'TK-15', waktu: `${hari(3)}T15:05` });
  const diKapal = { namaKapal: 'MT Contoh Bahari', lokasi: 'Dermaga Pelabuhan Contoh', penggunaJasa: { nama: 'Capt. Budi Contoh', jabatan: 'Nakhoda' } };
  const ballast = sounding('c6', { ...kapal, metode: 'interpolasi', tinggi: [2345, 2346, 2345], suhu: [29, 29, 28], koreksiTrim: -12, v1: 215150, v2: 216084, density: 1.025 },
    { ...diKapal, skema: 'Air ballast, koreksi trim minus', noTangki: 'WBT 1P', isiTangki: 'Air Ballast', waktu: `${hari(3)}T10:00` });
  const bahanBakar = sounding('c7', { ...kapal, metode: 'fraksi', tinggi: [1842, 1843, 1842], suhu: [45, 45, 45], koreksiTrim: 5, v1: 98420, vFraksi: 371.2, density: 0.965, vcf: 0.9787, udara: true },
    { ...diKapal, skema: 'Bahan bakar kapal, volumenya diubah ke 15 °C', noTangki: 'FOT 2S', isiTangki: 'Bahan Bakar', waktu: `${hari(3)}T10:35` });

  const muatan = sounding('c12', {
    ...kapal, metode: 'interpolasi', ullageAcuan: 14850, tinggi: [3212, 3213, 3212], suhu: [46, 45, 45], koreksiTrim: -15, v1: 2509920, v2: 2512080,
    density: 0.965, vcf: 0.9785, bsw: 0.2, udara: true,
  },
    { ...diKapal, skema: 'Muatan minyak bakar, diukur dari atas (ullage)', noTangki: 'COT 3P', isiTangki: 'Muatan', perusahaan: PT_MINYAK, waktu: `${hari(3)}T11:20` });

  // gabungan beberapa keadaan sekaligus (VCF tabel ASTM 54A)
  const mentahKapal = sounding('c17', {
    ...kapal, metode: 'interpolasi', ullageAcuan: 15600, tinggi: [4105, 4106, 4105], suhu: [33, 33, 32], koreksiTrim: 18, v1: 2877500, v2: 2880000,
    airBebas: 3200, density: 0.87, vcf: 0.9855, bsw: 0.4, udara: true,
  },
    { ...diKapal, skema: 'Minyak mentah di kapal: miring, ada air bebas dan BSW', noTangki: 'COT 4S', isiTangki: 'Muatan', perusahaan: PT_MINYAK, waktu: `${hari(3)}T11:50`, catatan: 'Air bebas diukur dengan pasta air' });
  const beratapAir = { ...beratap, tinggiMeja: 215, atapBerat: 92000, airBebas: 15700, density: 0.855, bsw: 0.3 };
  const awal6 = sounding('c18', { ...beratapAir, tinggi: [11240, 11241, 11240], suhu: [32, 32, 31], v1: 14388528, v2: 14401094, vcf: 0.986 },
    { ...diMinyak, skema: 'Minyak mentah: atap apung, air bebas, dan BSW sekaligus', noTangki: 'TK-22', waktu: `${hari(2)}T07:20`, catatan: 'Air bebas diukur dengan pasta air' });
  const akhir6 = sounding('c21', { ...beratapAir, tinggi: [4620, 4621, 4620], suhu: [31, 31, 31], v1: 6069571, v2: 6082137, vcf: 0.9865 },
    { ...diMinyak, noTangki: 'TK-22', waktu: `${hari(2)}T20:10`, catatan: 'Air bebas diukur dengan pasta air' });
  const sawitKapal = sounding('c19', { ...kapal, metode: 'interpolasi', tinggi: [7433, 7434, 7433], suhu: [47, 46, 46], koreksiTrim: -20, v1: 1333800, v2: 1335600, density: 0.8912 },
    { ...diKapal, skema: 'Minyak sawit di tangki kapal, diukur dari dasar', noTangki: 'COT 2P', isiTangki: 'Muatan', waktu: `${hari(2)}T18:40`, cuaca: 'Berawan' });
  const akhir7 = sounding('c20', {
    ...darat, metode: 'interpolasi', suhuKalibrasi: 30, tinggiMeja: 150, ullageAcuan: 15200, tinggi: [13105, 13106, 13105], suhu: [28, 28, 28],
    v1: 344826, v2: 346365, density: 0.7842,
  },
    { noTangki: 'T-07', perusahaan: PT_KIMIA, waktu: `${hari(2)}T19:45` });

  const ba = (id, no, lalu, pasangan, lain) => {
    const pairs = pasangan.map(([awal, akhir]) => ({ awal, akhir, hasilMT: hasilPasangan(awal?.hasil.massaMT, akhir?.hasil.massaMT) }));
    const tgl = hari(lalu);
    return {
      id, pairs, totalMT: totalHasil(pairs.map((p) => p.hasilMT)), kantor, tzAju: tz, lokasiBa: 'Kota Contoh',
      noBaPfp: `BA-${no}/PFP/CONTOH/${tgl.slice(0, 4)}`, noBaPcb: `BA-${no}/PCB/CONTOH/${tgl.slice(0, 4)}`, tglBaPfp: tgl, tglBaPcb: tgl, noInstruksi: '', petugas2: null, saksi2: null, ...lain,
    };
  };
  return {
    sounding: [awal1, awal2, awal5, methanol, awal4, mentah, ballast, bahanBakar, muatan, bensin, nafta, mentahKapal, awal6, sawitKapal],
    pasangan: [akhir1, akhir2, awal3, akhir5, akhir4, akhir6, akhir7], // hanya ada di Laporan BA, tetapi Laporan Hitung-nya juga bisa dicek
    laporan: [
      ba('b1', '01', 2, [[awal1, akhir1]], {
        skema: 'Satu tangki, awal dan akhir', produk: 'RBD Palm Olein', bentuk: 'Cair, kuning jernih, hampir tidak berbau',
        sarkut: 'MT Contoh Samudra V/01', jumlahContoh: '1 botol @ 1.000 ml', waktuAju: `${hari(2)}T17:45`, form3d: 'CONTOH-000001',
      }),
      ba('b2', '02', 1, [[awal2, akhir2], [awal3, null]], {
        skema: 'Dua tangki, satu tanpa sounding akhir', produk: 'CPO', bentuk: 'Cair/semi padat, jingga kemerahan, bau khas',
        sarkut: 'MT Contoh Lautan V/02', jumlahContoh: '2 botol @ 1.000 ml', waktuAju: `${hari(1)}T16:20`, form3d: 'CONTOH-000002', jenisDok: 'peb',
        petugas2: PETUGAS2, saksi2: { nama: 'Sari Contoh', jabatan: 'Staf Ekspor', perusahaan: PT.nama },
      }),
      ba('b3', '03', 1, [[awal4, akhir4]], {
        skema: 'Minyak bumi, massa di udara', produk: 'Minyak Solar (Gas Oil)',
        bentuk: 'Cair, kuning sampai kecokelatan, bau tidak diperiksa (bahan berbahaya)', sarkut: 'MT Contoh Selat V/03',
        jumlahContoh: '2 botol @ 1.000 ml', waktuAju: `${hari(1)}T19:00`, form3d: 'CONTOH-000003',
      }),
      ba('b4', '04', 2, [[awal5, akhir5]], {
        skema: 'Tabel mulai dari meja ukur, tinggi meja diisi 0', produk: 'RBD Palm Stearin', bentuk: 'Cair, kuning, hampir tidak berbau',
        sarkut: 'MT Contoh Teluk V/04', jumlahContoh: '1 botol @ 1.000 ml', waktuAju: `${hari(2)}T17:10`, form3d: 'CONTOH-000004',
      }),
      ba('b5', '05', 2, [[methanol, akhir7]], {
        skema: 'Methanol, diukur dari atas (ullage)', produk: 'Methanol', bentuk: 'Cair, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)',
        sarkut: 'MT Contoh Tanjung V/05', jumlahContoh: '1 botol @ 1.000 ml', waktuAju: `${hari(2)}T20:20`, form3d: 'CONTOH-000005',
      }),
      ba('b6', '06', 2, [[awal6, akhir6]], {
        skema: 'Minyak mentah: atap apung, air bebas, dan BSW', produk: 'Minyak Mentah (Crude Oil)',
        bentuk: 'Cair, cokelat tua sampai hitam, bau tidak diperiksa (bahan berbahaya)', sarkut: 'MT Contoh Karang V/06',
        jumlahContoh: '2 botol @ 1.000 ml', waktuAju: `${hari(2)}T21:00`, form3d: 'CONTOH-000006',
      }),
    ],
  };
}

/** Satu contoh menurut id-nya: { jenis: 'hitung' | 'ba', data }. */
export function cariSoundingContoh(id) {
  const d = dataContoh();
  const s = [...d.sounding, ...d.pasangan].find((x) => x.id === id);
  if (s) return { jenis: 'hitung', data: s };
  const r = d.laporan.find((x) => x.id === id);
  return r ? { jenis: 'ba', data: r } : null;
}
