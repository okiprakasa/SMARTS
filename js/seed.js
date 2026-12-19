// Data awal kantor DJBC (3 KPU + 103 KPPBC, 20 Kanwil) menurut daftar kantor di
// https://www.beacukai.go.id/daftar-kantor-bea-cukai (diakses Desember 2026).
// Semua data dapat diubah/ditambah di menu Master > Kantor.
//
// Format nomor BA: "X" diganti nomor urut, tahun ditambahkan otomatis.
// Kode unit (KBC.xxxxxx) & awalan Form 3D hanya diketahui untuk 12 kantor dari versi Android;
// kantor lain perlu melengkapinya sendiri (nomor BA tetap bisa diketik manual).

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Kode unit & awalan Form 3D yang sudah diketahui (dari aplikasi Android)
const KODE = {
  Balikpapan: ['KBC.160107', 'DP100300'],
  Banjarmasin: ['KBC.150105', 'DP100100'],
  Bitung: ['KBC.180404', 'DP111100'],
  Bontang: ['KBC.1603', 'DP100600'],
  Gresik: ['KBC.110408', 'DP070300'],
  Kotabaru: ['KBC.150504', 'DP100200'],
  'Pangkalan Bun': ['KBC.1503', 'DP090800'],
  Pantoloan: ['KBC.180104', 'DP110800'],
  Samarinda: ['KBC.1602', 'DP100500'],
  Sampit: ['KBC.1502', 'DP090700'],
  'Tanjung Emas': ['KBC.100106', 'DP060100'],
  'Tanjung Perak': ['KBC.110102', 'DP070100'],
};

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
    ['Denpasar', 'A'], ['Mataram', 'C'], ['Sumbawa', 'C', 'Sumbawa Besar'], ['Labuan Bajo', 'C'],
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

export const KANTOR_AWAL = DATA.flatMap(([kanwil, tzKanwil, list]) => list.map(([kota, jenis, lokasiBa, tz]) => {
  const [kode, format3d] = KODE[kota] || ['', ''];
  return {
    id: 'k-' + slug(kota),
    kota,
    kantor: `${JENIS[jenis]} ${kota}`.toUpperCase(),
    kanwil: kanwil ? `KANTOR WILAYAH DIREKTORAT JENDERAL BEA DAN CUKAI ${kanwil}`.toUpperCase() : '',
    lokasiBa: lokasiBa || kota,
    formatBaSounding: kode ? `BA-PFP-X/${kode}/` : '',
    formatBaSampling: kode ? `BA-PCB-X/${kode}/` : '',
    format3d,
    tz: tz || tzKanwil,
  };
}));

/** Versi data kantor bawaan; naikkan jika DATA berubah agar kantor baru ditambahkan ke data pengguna. */
export const SEED_VERSI = 2;

export const DEFAULT_SETTINGS = {
  onboarded: false,
  profilId: null,
  opts: { desTinggi: 0, desSuhu: 1, desFaktor: 5 },
  jenisBarangDiBa: true,
  counters: {},
  theme: 'auto',
  seedVersi: 0,
  panduanDilihat: false,
};
