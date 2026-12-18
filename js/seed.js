// Data awal kantor (dari versi Android). Dapat diubah/ditambah di menu Master > Kantor.
// Format nomor: "X" akan diganti nomor urut, tahun ditambahkan otomatis.

const K = (kota, tipe, kanwil, lokasiBa, kode, format3d, tz) => ({
  id: 'k-' + kota.toLowerCase().replace(/\s+/g, '-'),
  kota,
  kantor: `KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI TIPE MADYA PABEAN ${tipe}${kota}`.toUpperCase(),
  kanwil: `KANTOR WILAYAH DIREKTORAT JENDERAL BEA DAN CUKAI ${kanwil}`.toUpperCase(),
  lokasiBa,
  formatBaSounding: `BA-PFP-X/${kode}/`,
  formatBaSampling: `BA-PCB-X/${kode}/`,
  format3d,
  tz,
});

export const KANTOR_AWAL = [
  K('Balikpapan', 'B ', 'Kalimantan Bagian Timur', 'Balikpapan', 'KBC.160107', 'DP100300', 'WITA'),
  K('Banjarmasin', 'B ', 'Kalimantan Bagian Selatan', 'Banjarmasin', 'KBC.150105', 'DP100100', 'WITA'),
  K('Bitung', 'C ', 'Sulawesi Bagian Utara', 'Bitung', 'KBC.180404', 'DP111100', 'WITA'),
  K('Bontang', 'C ', 'Kalimantan Bagian Timur', 'Bontang', 'KBC.1603', 'DP100600', 'WITA'),
  K('Gresik', 'B ', 'Jawa Timur I', 'Gresik', 'KBC.110408', 'DP070300', 'WIB'),
  K('Kotabaru', 'C ', 'Kalimantan Bagian Selatan', 'Kotabaru', 'KBC.150504', 'DP100200', 'WITA'),
  K('Pangkalan Bun', 'C ', 'Kalimantan Bagian Selatan', 'Pangkalan Bun', 'KBC.1503', 'DP090800', 'WIB'),
  K('Pantoloan', 'C ', 'Sulawesi Bagian Utara', 'Pasangkayu', 'KBC.180104', 'DP110800', 'WITA'),
  K('Samarinda', 'B ', 'Kalimantan Bagian Timur', 'Samarinda', 'KBC.1602', 'DP100500', 'WITA'),
  K('Sampit', 'C ', 'Kalimantan Bagian Selatan', 'Sampit, Kotawaringin Timur', 'KBC.1502', 'DP090700', 'WIB'),
  K('Tanjung Emas', '', 'Jawa Tengah dan DI Yogyakarta', 'Semarang', 'KBC.100106', 'DP060100', 'WIB'),
  K('Tanjung Perak', '', 'Jawa Timur I', 'Surabaya', 'KBC.110102', 'DP070100', 'WIB'),
];

export const DEFAULT_SETTINGS = {
  onboarded: false,
  profilId: null,
  opts: { desTinggi: 0, desSuhu: 1 },
  jenisBarangDiBa: true,
  counters: {},
  theme: 'auto',
};
