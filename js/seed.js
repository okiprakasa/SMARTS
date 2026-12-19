// Data awal kantor DJBC: 3 KPU + 104 KPPBC menurut daftar kantor di https://www.beacukai.go.id/daftar-kantor-bea-cukai
// (diakses Desember 2026), ditambah unit lain yang juga bisa dipilih sebagai kantor petugas:
// - 20 Kantor Wilayah (susunan yang masih berjalan; PMK 58/2026 menata ulang menjadi 22 Kanwil, mulai beroperasi
//   menurut Keputusan Direktur Jenderal yang belum terbit saat data ini disusun),
// - 3 Balai Laboratorium Bea dan Cukai (PMK 121/2024), 6 Pangkalan Sarana Operasi (PMK 132/2024),
// - Sekretariat Direktorat Jenderal dan 12 Direktorat di Kantor Pusat (PMK 124/2024 Pasal 686).
// Data kantor tetap: pengguna tidak bisa mengubahnya. Perubahan dilakukan di berkas ini lalu dirilis sebagai versi baru.
//
// Format nomor BA dibentuk otomatis dari kode unit kantor: BA-PFP-X/<kode>/<tahun> dan BA-PCB-X/<kode>/<tahun>
// (X = nomor urut), dan tidak bisa diubah pengguna agar semua petugas sekantor memakai satu urutan nomor.

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Kode unit untuk penomoran naskah dinas.
 * - 12 kantor memakai kode dari aplikasi Android (sebagian sampai tingkat seksi, mis. KBC.150105). Jangan diubah:
 *   register nomor yang sudah berjalan memakai kode ini.
 * - Kantor lain memakai kode tingkat kantor KBC.<kanwil><urutan kantor>, mengikuti urutan di Lampiran
 *   KMK 249/KM.1/2017 (WBC.15/KPP.MP.01 = KBC.1501) dan PMK 183/PMK.01/2020. Dicocokkan dengan nomor surat yang
 *   terbit, mis. KBC.0402 Tanjung Pinang, KBC.0603 Bandar Lampung, KBC.1001 Tanjung Emas, KBC.1301 Ngurah Rai,
 *   KBC.1302 Denpasar, KBC.1303 Mataram, KPU.1 Tanjung Priok.
 * - Teluk Bayur sengaja kosong: kantornya pindah dari Kanwil Sumbagbar ke Riau dan kode barunya belum dipastikan.
 */
const KODE_UNIT = {
  'Tanjung Priok': 'KPU.1', Batam: 'KPU.2', 'Soekarno-Hatta': 'KPU.3',
  Sabang: 'KBC.0101', 'Banda Aceh': 'KBC.0102', Meulaboh: 'KBC.0103', Lhokseumawe: 'KBC.0104', Langsa: 'KBC.0105',
  Belawan: 'KBC.0201', Medan: 'KBC.0202', Pematangsiantar: 'KBC.0203', Sibolga: 'KBC.0204', 'Teluk Nibung': 'KBC.0205',
  'Kuala Tanjung': 'KBC.0206', 'Kuala Namu': 'KBC.0207',
  Pekanbaru: 'KBC.0301', Dumai: 'KBC.0302', Tembilahan: 'KBC.0303', Bengkalis: 'KBC.0304',
  'Tanjung Balai Karimun': 'KBC.0401', 'Tanjung Pinang': 'KBC.0402',
  Palembang: 'KBC.0501', Jambi: 'KBC.0502', 'Pangkal Pinang': 'KBC.0503', Tanjungpandan: 'KBC.0504',
  Bengkulu: 'KBC.0602', 'Bandar Lampung': 'KBC.0603',
  Merak: 'KBC.0701', Tangerang: 'KBC.0702',
  Jakarta: 'KBC.0801', Marunda: 'KBC.0802', 'Kantor Pos Pasar Baru': 'KBC.0803',
  Bekasi: 'KBC.0901', Bogor: 'KBC.0902', Purwakarta: 'KBC.0903', Bandung: 'KBC.0904', Cirebon: 'KBC.0905',
  Tasikmalaya: 'KBC.0906', Cikarang: 'KBC.0907',
  'Tanjung Emas': 'KBC.100106', Kudus: 'KBC.1002', Surakarta: 'KBC.1003', Cilacap: 'KBC.1004', Purwokerto: 'KBC.1005',
  Tegal: 'KBC.1006', Semarang: 'KBC.1007', Yogyakarta: 'KBC.1008', Magelang: 'KBC.1009',
  'Tanjung Perak': 'KBC.110102', Pasuruan: 'KBC.1102', Juanda: 'KBC.1103', Gresik: 'KBC.110408', Madura: 'KBC.1105',
  Bojonegoro: 'KBC.1106', Sidoarjo: 'KBC.1107',
  Malang: 'KBC.1201', Kediri: 'KBC.1202', Blitar: 'KBC.1203', Madiun: 'KBC.1204', Jember: 'KBC.1205',
  Banyuwangi: 'KBC.1206', Probolinggo: 'KBC.1207',
  'Ngurah Rai': 'KBC.1301', Denpasar: 'KBC.1302', Mataram: 'KBC.1303', Sumbawa: 'KBC.1304', Kupang: 'KBC.1305',
  Atambua: 'KBC.1306', 'Labuan Bajo': 'KBC.1307',
  Pontianak: 'KBC.1401', Entikong: 'KBC.1402', 'Nanga Badau': 'KBC.1403', Sintete: 'KBC.1404', Ketapang: 'KBC.1405',
  'Jagoi Babang': 'KBC.1406',
  Banjarmasin: 'KBC.150105', Sampit: 'KBC.1502', 'Pangkalan Bun': 'KBC.1503', Palangkaraya: 'KBC.1504', Kotabaru: 'KBC.150504',
  Balikpapan: 'KBC.160107', Samarinda: 'KBC.1602', Bontang: 'KBC.1603', Sangatta: 'KBC.1604', Tarakan: 'KBC.1605', Nunukan: 'KBC.1606',
  Makassar: 'KBC.1701', Parepare: 'KBC.1702', Malili: 'KBC.1703', Kendari: 'KBC.1704',
  Pantoloan: 'KBC.180104', Morowali: 'KBC.1802', Luwuk: 'KBC.1803', Bitung: 'KBC.180404', Manado: 'KBC.1805', Gorontalo: 'KBC.1806',
  Ambon: 'KBC.1901', Tual: 'KBC.1902', Ternate: 'KBC.1903',
  Sorong: 'KBC.2001', Manokwari: 'KBC.2002', Fakfak: 'KBC.2003', Jayapura: 'KBC.2004', Timika: 'KBC.2005', Biak: 'KBC.2006', Merauke: 'KBC.2007',
};

// Awalan Form 3D yang sudah diketahui (dari aplikasi Android)
const AWALAN_3D = {
  Balikpapan: 'DP100300', Banjarmasin: 'DP100100', Bitung: 'DP111100', Bontang: 'DP100600', Gresik: 'DP070300', Kotabaru: 'DP100200',
  'Pangkalan Bun': 'DP090800', Pantoloan: 'DP110800', Samarinda: 'DP100500', Sampit: 'DP090700', 'Tanjung Emas': 'DP060100', 'Tanjung Perak': 'DP070100',
};

const formatBa = (jenis, kode) => (kode ? `BA-${jenis}-X/${kode}/` : '');

const JENIS = {
  A: 'KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI TIPE MADYA PABEAN A',
  B: 'KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI TIPE MADYA PABEAN B',
  C: 'KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI TIPE MADYA PABEAN C',
  '': 'KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI TIPE MADYA PABEAN',
  TMC: 'KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI TIPE MADYA CUKAI',
  'KPU-A': 'KANTOR PELAYANAN UTAMA BEA DAN CUKAI TIPE A',
  'KPU-B': 'KANTOR PELAYANAN UTAMA BEA DAN CUKAI TIPE B',
  'KPU-C': 'KANTOR PELAYANAN UTAMA BEA DAN CUKAI TIPE C',
};

/**
 * [kota/nama kantor, jenis, tempat penandatanganan (default = nama), zona waktu (default = zona kanwil)]
 */
const DATA = [
  ['', 'WIB', [
    ['Tanjung Priok', 'KPU-A', 'Jakarta'],
    ['Batam', 'KPU-B'],
    ['Soekarno-Hatta', 'KPU-C', 'Tangerang'],
  ]],
  ['Aceh', 'WIB', [
    ['Banda Aceh', 'C'], ['Sabang', 'C'], ['Lhokseumawe', 'C'], ['Meulaboh', 'C'], ['Langsa', 'C'],
  ]],
  ['Sumatera Utara', 'WIB', [
    ['Belawan', ''], ['Medan', 'B'], ['Kuala Namu', 'B', 'Deli Serdang'], ['Teluk Nibung', 'C', 'Tanjungbalai'],
    ['Pematangsiantar', 'C'], ['Sibolga', 'C'], ['Kuala Tanjung', 'C', 'Batu Bara'],
  ]],
  ['Riau', 'WIB', [
    ['Pekanbaru', 'B'], ['Dumai', 'B'], ['Bengkalis', 'C'], ['Tembilahan', 'C'], ['Teluk Bayur', 'B', 'Padang'],
  ]],
  ['Khusus Kepulauan Riau', 'WIB', [
    ['Tanjung Balai Karimun', 'B'], ['Tanjung Pinang', 'B'],
  ]],
  ['Sumatera Bagian Timur', 'WIB', [
    ['Palembang', 'B'], ['Jambi', 'B'], ['Pangkal Pinang', 'C'], ['Tanjungpandan', 'C'],
  ]],
  ['Sumatera Bagian Barat', 'WIB', [
    ['Bandar Lampung', 'B'], ['Bengkulu', 'C'],
  ]],
  ['Banten', 'WIB', [
    ['Merak', '', 'Cilegon'], ['Tangerang', 'A'],
  ]],
  ['Jakarta', 'WIB', [
    ['Jakarta', 'A'], ['Marunda', 'A', 'Jakarta'], ['Kantor Pos Pasar Baru', 'C', 'Jakarta'],
  ]],
  ['Jawa Barat', 'WIB', [
    ['Bekasi', 'A'], ['Cikarang', '', 'Bekasi'], ['Bogor', 'A'], ['Purwakarta', 'A'], ['Bandung', 'A'],
    ['Cirebon', 'C'], ['Tasikmalaya', 'C'],
  ]],
  ['Jawa Tengah dan DI Yogyakarta', 'WIB', [
    ['Tanjung Emas', '', 'Semarang'], ['Semarang', 'A'], ['Kudus', 'TMC'], ['Surakarta', 'B'], ['Cilacap', 'C'],
    ['Yogyakarta', 'B'], ['Purwokerto', 'C'], ['Tegal', 'C'], ['Magelang', 'C'],
  ]],
  ['Jawa Timur I', 'WIB', [
    ['Tanjung Perak', '', 'Surabaya'], ['Pasuruan', 'A'], ['Juanda', '', 'Sidoarjo'], ['Gresik', 'B'],
    ['Sidoarjo', 'B'], ['Madura', 'C', 'Pamekasan'], ['Bojonegoro', 'C'],
  ]],
  ['Jawa Timur II', 'WIB', [
    ['Malang', 'TMC'], ['Kediri', 'TMC'], ['Blitar', 'C'], ['Madiun', 'C'], ['Jember', 'C'],
    ['Banyuwangi', 'C'], ['Probolinggo', 'C'],
  ]],
  ['Bali, Nusa Tenggara Barat dan Nusa Tenggara Timur', 'WITA', [
    ['Ngurah Rai', '', 'Badung'], ['Denpasar', 'A'], ['Mataram', 'C'], ['Sumbawa', 'C', 'Sumbawa Besar'], ['Labuan Bajo', 'C'],
    ['Kupang', 'C'], ['Atambua', 'B'],
  ]],
  ['Kalimantan Bagian Barat', 'WIB', [
    ['Pontianak', 'B'], ['Entikong', 'C'], ['Sintete', 'C', 'Sambas'], ['Nanga Badau', 'C'], ['Ketapang', 'C'],
    ['Jagoi Babang', 'C'],
  ]],
  ['Kalimantan Bagian Selatan', 'WITA', [
    ['Banjarmasin', 'B'], ['Kotabaru', 'C'], ['Sampit', 'C', 'Sampit, Kotawaringin Timur', 'WIB'],
    ['Pangkalan Bun', 'C', 'Pangkalan Bun', 'WIB'], ['Palangkaraya', 'C', 'Palangka Raya', 'WIB'],
  ]],
  ['Kalimantan Bagian Timur', 'WITA', [
    ['Balikpapan', 'B'], ['Samarinda', 'B'], ['Bontang', 'C'], ['Sangatta', 'C'], ['Tarakan', 'B'], ['Nunukan', 'C'],
  ]],
  ['Sulawesi Bagian Selatan', 'WITA', [
    ['Makassar', 'B'], ['Parepare', 'C'], ['Malili', 'C'], ['Kendari', 'C'],
  ]],
  ['Sulawesi Bagian Utara', 'WITA', [
    ['Pantoloan', 'C', 'Pasangkayu'], ['Morowali', 'C'], ['Luwuk', 'C'], ['Bitung', 'C'], ['Manado', 'C'],
    ['Gorontalo', 'C'],
  ]],
  ['Maluku', 'WIT', [
    ['Ambon', 'C'], ['Tual', 'C'], ['Ternate', 'C'],
  ]],
  ['Khusus Papua', 'WIT', [
    ['Sorong', 'C'], ['Manokwari', 'C'], ['Fakfak', 'C'], ['Jayapura', 'C'], ['Biak', 'C'], ['Merauke', 'C'],
    ['Timika', 'C'],
  ]],
];

/** Kanwil: [nama, tempat kedudukan, zona waktu] */
const KANWIL = [
  ['Aceh', 'Banda Aceh', 'WIB'], ['Sumatera Utara', 'Medan', 'WIB'], ['Riau', 'Pekanbaru', 'WIB'],
  ['Khusus Kepulauan Riau', 'Tanjung Balai Karimun', 'WIB'], ['Sumatera Bagian Timur', 'Palembang', 'WIB'],
  ['Sumatera Bagian Barat', 'Bandar Lampung', 'WIB'], ['Banten', 'Tangerang Selatan', 'WIB'], ['Jakarta', 'Jakarta', 'WIB'],
  ['Jawa Barat', 'Bandung', 'WIB'], ['Jawa Tengah dan DI Yogyakarta', 'Semarang', 'WIB'], ['Jawa Timur I', 'Sidoarjo', 'WIB'],
  ['Jawa Timur II', 'Malang', 'WIB'], ['Bali, Nusa Tenggara Barat dan Nusa Tenggara Timur', 'Badung', 'WITA'],
  ['Kalimantan Bagian Barat', 'Pontianak', 'WIB'], ['Kalimantan Bagian Selatan', 'Banjarmasin', 'WITA'],
  ['Kalimantan Bagian Timur', 'Balikpapan', 'WITA'], ['Sulawesi Bagian Selatan', 'Makassar', 'WITA'],
  ['Sulawesi Bagian Utara', 'Manado', 'WITA'], ['Maluku', 'Ambon', 'WIT'], ['Khusus Papua', 'Sorong', 'WIT'],
];

/** Unit selain KPU/KPPBC: [nama tampilan (kota), nama lengkap, tempat penandatanganan, zona waktu, jenis unit] */
const UNIT_LAIN = [
  ...KANWIL.map(([n, lokasi, tz]) => [`Kanwil ${n}`, `KANTOR WILAYAH DIREKTORAT JENDERAL BEA DAN CUKAI ${n}`, lokasi, tz, 'kanwil']),
  ...['Jakarta', 'Medan', 'Surabaya'].map((n) => [`BLBC ${n}`, `BALAI LABORATORIUM BEA DAN CUKAI KELAS I ${n}`, n, 'WIB', 'blbc']),
  ...[['Tipe A', 'Tanjung Balai Karimun', 'Tanjung Balai Karimun', 'WIB'], ['Tipe B', 'Lhokseumawe', 'Lhokseumawe', 'WIB'],
    ['Tipe B', 'Tanjung Priok', 'Jakarta', 'WIB'], ['Tipe B', 'Pantoloan', 'Palu', 'WITA'], ['Tipe B', 'Sorong', 'Sorong', 'WIT'],
    ['Tipe B', 'Kupang', 'Kupang', 'WITA']]
    .map(([tipe, n, lokasi, tz]) => [`PSO ${n}`, `PANGKALAN SARANA OPERASI BEA DAN CUKAI ${tipe} ${n}`, lokasi, tz, 'pso']),
  ['Sekretariat Direktorat Jenderal', 'SEKRETARIAT DIREKTORAT JENDERAL BEA DAN CUKAI', 'Jakarta', 'WIB', 'pusat'],
  ...['Teknis Kepabeanan', 'Fasilitas Kepabeanan', 'Teknis dan Fasilitas Cukai', 'Kerja Sama Internasional Kepabeanan dan Cukai',
    'Keberatan Banding dan Peraturan', 'Informasi Kepabeanan dan Cukai', 'Kepatuhan Internal', 'Audit Kepabeanan dan Cukai',
    'Penindakan dan Penyidikan', 'Penerimaan dan Perencanaan Strategis', 'Interdiksi Narkotika', 'Komunikasi dan Bimbingan Pengguna Jasa']
    .map((n) => [`Direktorat ${n}`, `DIREKTORAT ${n}`, 'Jakarta', 'WIB', 'pusat']),
];

const KANTOR_KPPBC = DATA.flatMap(([kanwil, tzKanwil, list]) => list.map(([kota, jenis, lokasiBa, tz]) => {
  const kode = KODE_UNIT[kota] || '';
  return {
    id: 'k-' + slug(kota),
    kota,
    kantor: `${JENIS[jenis]} ${kota}`.toUpperCase(),
    kanwil: kanwil ? `KANTOR WILAYAH DIREKTORAT JENDERAL BEA DAN CUKAI ${kanwil}`.toUpperCase() : '',
    lokasiBa: lokasiBa || kota,
    kodeUnit: kode,
    formatBaSounding: formatBa('PFP', kode),
    formatBaSampling: formatBa('PCB', kode),
    format3d: AWALAN_3D[kota] || '',
    tz: tz || tzKanwil,
  };
}));

/** Kanwil, BLBC, PSO, dan Kantor Pusat: kop surat langsung di bawah DJBC (kanwil kosong), nomor BA diketik manual. */
export const KANTOR_AWAL = [...KANTOR_KPPBC, ...UNIT_LAIN.map(([kota, kantor, lokasiBa, tz, jenisUnit]) => ({
  id: 'k-' + slug(kota), kota, kantor: kantor.toUpperCase(), kanwil: '', lokasiBa, kodeUnit: '',
  formatBaSounding: '', formatBaSampling: '', format3d: '', tz, jenisUnit,
}))];

const KODE_RESMI = new Map(KANTOR_AWAL.filter((k) => k.kodeUnit).map((k) => [k.id, k.kodeUnit]));

/**
 * Lengkapi kode unit & format nomor BA sebuah kantor. Kantor bawaan selalu memakai kode di atas; kantor lain
 * memakai kode yang diisi pengguna (data lama: diambil dari format nomor yang pernah diketik).
 */
export function lengkapiKantor(k) {
  const kode = KODE_RESMI.get(k.id) || k.kodeUnit || /\b(?:KBC|KPU)\.\d{1,6}\b/.exec(k.formatBaSounding || '')?.[0] || '';
  if (!kode) return { ...k, kodeUnit: '' };
  return { ...k, kodeUnit: kode, formatBaSounding: formatBa('PFP', kode), formatBaSampling: formatBa('PCB', kode) };
}

/**
 * Daftar kantor yang dipakai aplikasi: data bawaan selalu menang atas salinan di perangkat/cloud. Isian lama pengguna hanya
 * dipakai untuk yang belum ada di data bawaan (kode unit, awalan Form 3D) dan untuk kantor yang dulu ditambahkan sendiri.
 */
export function gabungKantor(tersimpan) {
  const lama = new Map(tersimpan.map((k) => [k.id, k]));
  const bawaan = KANTOR_AWAL.map((a) => {
    const k = lama.get(a.id);
    lama.delete(a.id);
    return lengkapiKantor(k ? { ...k, ...a, kodeUnit: a.kodeUnit || k.kodeUnit, formatBaSounding: a.formatBaSounding || k.formatBaSounding || '',
      formatBaSampling: a.formatBaSampling || k.formatBaSampling || '', format3d: a.format3d || k.format3d || '' } : a);
  });
  return [...bawaan, ...[...lama.values()].map(lengkapiKantor)];
}

/** Versi data kantor bawaan; naikkan jika DATA berubah agar kantor baru ditambahkan ke data pengguna. */
export const SEED_VERSI = 4;

export const DEFAULT_SETTINGS = {
  onboarded: false,
  profilId: null,
  opts: { desTinggi: 0, desSuhu: 1, desFaktor: 5 },
  jenisBarangDiBa: true,
  counters: {},
  theme: 'auto',
  seedVersi: 0,
  panduanDilihat: false,
  pemandu: true,
};
