// Data awal kantor DJBC menurut PMK 58/2026 (Organisasi dan Tata Kerja Instansi Vertikal DJBC, Lampiran I & II):
// 22 Kantor Wilayah, 3 KPU, dan 108 KPPBC kelas Madya/Pratama. Ditambah unit lain yang juga bisa dipilih:
// - 3 Balai Laboratorium Bea dan Cukai Kelas I dan 27 satuan pelayanannya (PMK 121/2024 Lampiran I),
// - 6 Pangkalan Sarana Operasi (PMK 132/2024),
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
 * - Kantor lain memakai kode tingkat kantor KBC.<kanwil><urutan kantor> dari susunan sebelum PMK 58/2026 (Lampiran
 *   KMK 249/KM.1/2017 dan PMK 183/PMK.01/2020), dicocokkan dengan nomor surat yang terbit. Kantor pengganti
 *   (Palu untuk Pantoloan, Surabaya untuk Sidoarjo, Singkawang untuk Sintete) meneruskan kode kantor lamanya.
 * - Kantor baru (Selat Panjang, Serang, Pekalongan, Mamuju) dan Padang (dulu Teluk Bayur) belum punya kode: nomor manual.
 */
const KODE_UNIT = {
  'Tanjung Priok': 'KPU.1', Batam: 'KPU.2', 'Soekarno-Hatta': 'KPU.3',
  Sabang: 'KBC.0101', 'Banda Aceh': 'KBC.0102', Meulaboh: 'KBC.0103', Lhokseumawe: 'KBC.0104', Langsa: 'KBC.0105',
  Belawan: 'KBC.0201', Medan: 'KBC.0202', Pematangsiantar: 'KBC.0203', Sibolga: 'KBC.0204', 'Teluk Nibung': 'KBC.0205',
  'Kuala Tanjung': 'KBC.0206', Kualanamu: 'KBC.0207',
  Pekanbaru: 'KBC.0301', Dumai: 'KBC.0302', Tembilahan: 'KBC.0303', Bengkalis: 'KBC.0304',
  'Tanjung Balai Karimun': 'KBC.0401', Tanjungpinang: 'KBC.0402',
  Palembang: 'KBC.0501', Jambi: 'KBC.0502', Pangkalpinang: 'KBC.0503', Tanjungpandan: 'KBC.0504',
  Bengkulu: 'KBC.0602', 'Bandar Lampung': 'KBC.0603',
  Merak: 'KBC.0701', Tangerang: 'KBC.0702',
  Jakarta: 'KBC.0801', Marunda: 'KBC.0802', 'Kantor Pos Pasar Baru': 'KBC.0803',
  Bekasi: 'KBC.0901', Bogor: 'KBC.0902', Purwakarta: 'KBC.0903', Bandung: 'KBC.0904', Cirebon: 'KBC.0905',
  Tasikmalaya: 'KBC.0906', Cikarang: 'KBC.0907',
  'Tanjung Emas': 'KBC.100106', Kudus: 'KBC.1002', Surakarta: 'KBC.1003', Cilacap: 'KBC.1004', Purwokerto: 'KBC.1005',
  Tegal: 'KBC.1006', Semarang: 'KBC.1007', Yogyakarta: 'KBC.1008', Magelang: 'KBC.1009',
  'Tanjung Perak': 'KBC.110102', Pasuruan: 'KBC.1102', Juanda: 'KBC.1103', Gresik: 'KBC.110408', Madura: 'KBC.1105',
  Bojonegoro: 'KBC.1106', Surabaya: 'KBC.1107',
  Malang: 'KBC.1201', Kediri: 'KBC.1202', Blitar: 'KBC.1203', Madiun: 'KBC.1204', Jember: 'KBC.1205',
  Banyuwangi: 'KBC.1206', Probolinggo: 'KBC.1207',
  'Ngurah Rai': 'KBC.1301', Denpasar: 'KBC.1302', Mataram: 'KBC.1303', Sumbawa: 'KBC.1304', Kupang: 'KBC.1305',
  Atambua: 'KBC.1306', 'Labuan Bajo': 'KBC.1307',
  Pontianak: 'KBC.1401', Entikong: 'KBC.1402', 'Nanga Badau': 'KBC.1403', Singkawang: 'KBC.1404', Ketapang: 'KBC.1405',
  'Jagoi Babang': 'KBC.1406',
  Banjarmasin: 'KBC.150105', Sampit: 'KBC.1502', 'Pangkalan Bun': 'KBC.1503', 'Palangka Raya': 'KBC.1504', Kotabaru: 'KBC.150504',
  Balikpapan: 'KBC.160107', Samarinda: 'KBC.1602', Bontang: 'KBC.1603', Sangatta: 'KBC.1604', Tarakan: 'KBC.1605', Nunukan: 'KBC.1606',
  Makassar: 'KBC.1701', Parepare: 'KBC.1702', Malili: 'KBC.1703', Kendari: 'KBC.1704',
  Palu: 'KBC.180104', Morowali: 'KBC.1802', Luwuk: 'KBC.1803', Bitung: 'KBC.180404', Manado: 'KBC.1805', Gorontalo: 'KBC.1806',
  Ambon: 'KBC.1901', Tual: 'KBC.1902', Ternate: 'KBC.1903',
  Sorong: 'KBC.2001', Manokwari: 'KBC.2002', Fakfak: 'KBC.2003', Jayapura: 'KBC.2004', Timika: 'KBC.2005', Biak: 'KBC.2006', Merauke: 'KBC.2007',
};

// Awalan Form 3D yang sudah diketahui (dari aplikasi Android)
const AWALAN_3D = {
  Balikpapan: 'DP100300', Banjarmasin: 'DP100100', Bitung: 'DP111100', Bontang: 'DP100600', Gresik: 'DP070300', Kotabaru: 'DP100200',
  'Pangkalan Bun': 'DP090800', Palu: 'DP110800', Samarinda: 'DP100500', Sampit: 'DP090700', 'Tanjung Emas': 'DP060100', 'Tanjung Perak': 'DP070100',
};

const formatBa = (jenis, kode) => (kode ? `BA-${jenis}-X/${kode}/` : '');

/**
 * Kanwil: [nama, tempat kedudukan, zona waktu, id lama (bila nama Kanwil berubah), daftar kantor].
 * Kantor: [nama, kelas M (Madya) / P (Pratama) / U (KPU), tempat penandatanganan (default = nama), zona waktu
 * (default = zona Kanwil), id lama (kantor yang berganti nama: profil petugas tetap menunjuk kantor yang sama)].
 */
const DATA = [
  ['', 'Jakarta', 'WIB', '', [
    ['Tanjung Priok', 'U', 'Jakarta'], ['Batam', 'U'], ['Soekarno-Hatta', 'U', 'Tangerang'],
  ]],
  ['Aceh', 'Banda Aceh', 'WIB', '', [
    ['Sabang', 'P'], ['Banda Aceh', 'P'], ['Meulaboh', 'P'], ['Lhokseumawe', 'P'], ['Langsa', 'P'],
  ]],
  ['Sumatera Utara', 'Medan', 'WIB', '', [
    ['Belawan', 'M', 'Medan'], ['Medan', 'M'], ['Pematangsiantar', 'P'], ['Sibolga', 'P'], ['Teluk Nibung', 'P', 'Tanjungbalai'],
    ['Kuala Tanjung', 'P', 'Batu Bara'], ['Kualanamu', 'M', 'Deli Serdang', '', 'k-kuala-namu'],
  ]],
  ['Riau dan Sumatera Barat', 'Pekanbaru', 'WIB', 'k-kanwil-riau', [
    ['Pekanbaru', 'M'], ['Dumai', 'M'], ['Tembilahan', 'P'], ['Bengkalis', 'P'], ['Padang', 'M', '', '', 'k-teluk-bayur'],
    ['Selat Panjang', 'P', 'Selatpanjang'],
  ]],
  ['Kepulauan Riau', 'Tanjung Balai Karimun', 'WIB', 'k-kanwil-khusus-kepulauan-riau', [
    ['Tanjung Balai Karimun', 'M'], ['Tanjungpinang', 'M', '', '', 'k-tanjung-pinang'],
  ]],
  ['Sumatera Selatan, Jambi, dan Kepulauan Bangka Belitung', 'Palembang', 'WIB', 'k-kanwil-sumatera-bagian-timur', [
    ['Palembang', 'M'], ['Jambi', 'M'], ['Pangkalpinang', 'P', '', '', 'k-pangkal-pinang'], ['Tanjungpandan', 'P'],
  ]],
  ['Lampung dan Bengkulu', 'Bandar Lampung', 'WIB', 'k-kanwil-sumatera-bagian-barat', [
    ['Bandar Lampung', 'M'], ['Bengkulu', 'P'],
  ]],
  ['Banten', 'Tangerang Selatan', 'WIB', '', [
    ['Merak', 'M', 'Cilegon'], ['Tangerang', 'M'], ['Serang', 'P'],
  ]],
  ['Jakarta', 'Jakarta', 'WIB', '', [
    ['Jakarta', 'M'], ['Marunda', 'M', 'Jakarta'], ['Kantor Pos Pasar Baru', 'P', 'Jakarta'], ['Bekasi', 'M'],
    ['Cikarang', 'M', 'Bekasi'],
  ]],
  ['Jawa Barat', 'Bandung', 'WIB', '', [
    ['Bogor', 'M'], ['Purwakarta', 'M'], ['Bandung', 'M'], ['Cirebon', 'M'], ['Tasikmalaya', 'P'],
  ]],
  ['Jawa Tengah I', 'Semarang', 'WIB', 'k-kanwil-jawa-tengah-dan-di-yogyakarta', [
    ['Tanjung Emas', 'M', 'Semarang'], ['Kudus', 'M'], ['Tegal', 'P'], ['Semarang', 'M'], ['Pekalongan', 'P'],
  ]],
  ['Daerah Istimewa Yogyakarta dan Jawa Tengah II', 'Yogyakarta', 'WIB', '', [
    ['Surakarta', 'M', 'Karanganyar'], ['Cilacap', 'P'], ['Purwokerto', 'P'], ['Yogyakarta', 'M', 'Sleman'], ['Magelang', 'P'],
  ]],
  ['Jawa Timur I', 'Sidoarjo', 'WIB', '', [
    ['Tanjung Perak', 'M', 'Surabaya'], ['Pasuruan', 'M'], ['Juanda', 'M', 'Sidoarjo'], ['Gresik', 'M'],
    ['Madura', 'P', 'Sumenep'], ['Bojonegoro', 'P'], ['Surabaya', 'M', 'Sidoarjo', '', 'k-sidoarjo'],
  ]],
  ['Jawa Timur II', 'Malang', 'WIB', '', [
    ['Malang', 'M'], ['Kediri', 'M'], ['Blitar', 'P'], ['Madiun', 'P'], ['Jember', 'P'], ['Banyuwangi', 'P'], ['Probolinggo', 'P'],
  ]],
  ['Bali dan Nusa Tenggara Barat', 'Badung', 'WITA', 'k-kanwil-bali-nusa-tenggara-barat-dan-nusa-tenggara-timur', [
    ['Ngurah Rai', 'M', 'Badung'], ['Denpasar', 'M'], ['Mataram', 'P'], ['Sumbawa', 'P', 'Sumbawa Besar'],
  ]],
  ['Nusa Tenggara Timur', 'Kupang', 'WITA', '', [
    ['Kupang', 'P'], ['Atambua', 'M'], ['Labuan Bajo', 'P'],
  ]],
  ['Kalimantan Barat', 'Pontianak', 'WIB', 'k-kanwil-kalimantan-bagian-barat', [
    ['Pontianak', 'M'], ['Entikong', 'P'], ['Nanga Badau', 'P'], ['Singkawang', 'P', '', '', 'k-sintete'], ['Ketapang', 'P'],
    ['Jagoi Babang', 'P'],
  ]],
  ['Kalimantan Tengah dan Selatan', 'Banjarmasin', 'WITA', 'k-kanwil-kalimantan-bagian-selatan', [
    ['Sampit', 'P', 'Sampit, Kotawaringin Timur', 'WIB'], ['Pangkalan Bun', 'P', '', 'WIB'],
    ['Palangka Raya', 'P', '', 'WIB', 'k-palangkaraya'], ['Banjarmasin', 'M'], ['Kotabaru', 'P'],
  ]],
  ['Kalimantan Timur dan Utara', 'Balikpapan', 'WITA', 'k-kanwil-kalimantan-bagian-timur', [
    ['Balikpapan', 'M'], ['Samarinda', 'M'], ['Bontang', 'P'], ['Sangatta', 'P'], ['Tarakan', 'M'], ['Nunukan', 'P'],
  ]],
  ['Sulawesi Selatan, Barat, dan Tenggara', 'Makassar', 'WITA', 'k-kanwil-sulawesi-bagian-selatan', [
    ['Makassar', 'M'], ['Parepare', 'P'], ['Malili', 'P'], ['Kendari', 'P'], ['Mamuju', 'P'],
  ]],
  ['Sulawesi Utara, Tengah, dan Gorontalo', 'Manado', 'WITA', 'k-kanwil-sulawesi-bagian-utara', [
    ['Palu', 'P', '', '', 'k-pantoloan'], ['Morowali', 'P'], ['Luwuk', 'P'], ['Bitung', 'P'], ['Manado', 'P'], ['Gorontalo', 'P'],
  ]],
  ['Maluku dan Maluku Utara', 'Ambon', 'WIT', 'k-kanwil-maluku', [
    ['Ambon', 'P'], ['Tual', 'P'], ['Ternate', 'P'],
  ]],
  ['Papua', 'Sorong', 'WIT', 'k-kanwil-khusus-papua', [
    ['Sorong', 'P'], ['Manokwari', 'P'], ['Fakfak', 'P'], ['Jayapura', 'P'], ['Timika', 'P'], ['Biak', 'P'], ['Merauke', 'P'],
  ]],
];

const KELAS = { M: 'Madya', P: 'Pratama', U: 'Utama' };
const namaKanwil = (n) => `KANTOR WILAYAH DIREKTORAT JENDERAL BEA DAN CUKAI ${n}`.toUpperCase();

const KANTOR_KPPBC = DATA.flatMap(([kanwil, , tzKanwil, , list]) => list.map(([kota, kelas, lokasiBa, tz, idLama]) => {
  const kode = KODE_UNIT[kota] || '';
  return {
    id: idLama || 'k-' + slug(kota),
    kota,
    kantor: `${kelas === 'U' ? 'KANTOR PELAYANAN UTAMA BEA DAN CUKAI' : 'KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI'} ${kota}`.toUpperCase(),
    kelas: KELAS[kelas],
    kanwil: kanwil ? namaKanwil(kanwil) : '',
    lokasiBa: lokasiBa || kota,
    kodeUnit: kode,
    formatBaSounding: formatBa('PFP', kode),
    formatBaSampling: formatBa('PCB', kode),
    format3d: AWALAN_3D[kota] || '',
    tz: tz || tzKanwil,
  };
}));

/** Balai Laboratorium: [kota, satuan pelayanan (Laboratorium Bea dan Cukai ...)] */
const BLBC = [
  ['Medan', ['Banda Aceh', 'Pekanbaru', 'Teluk Bayur', 'Batam', 'Kuala Tanjung', 'Tanjung Pandan', 'Dumai', 'Jambi', 'Palembang', 'Lampung']],
  ['Jakarta', ['Tanjung Priok', 'Soekarno Hatta', 'Merak', 'Bandung', 'Pontianak', 'Kantor Pos Pasar Baru', 'Cikarang']],
  ['Surabaya', ['Tanjung Emas', 'Sampit', 'Pangkalan Bun', 'Banjarmasin', 'Kotabaru', 'Balikpapan', 'Ngurah Rai', 'Bitung',
    'Pantoloan', 'Gresik']],
];
const ZONA_LAB = { Sampit: 'WIB', 'Pangkalan Bun': 'WIB', Banjarmasin: 'WITA', Kotabaru: 'WITA', Balikpapan: 'WITA',
  'Ngurah Rai': 'WITA', Bitung: 'WITA', Pantoloan: 'WITA' };
const LOKASI_LAB = { 'Tanjung Priok': 'Jakarta', 'Soekarno Hatta': 'Tangerang', 'Kantor Pos Pasar Baru': 'Jakarta',
  Cikarang: 'Bekasi', 'Tanjung Emas': 'Semarang', 'Ngurah Rai': 'Badung', Lampung: 'Bandar Lampung', 'Kuala Tanjung': 'Batu Bara' };

/**
 * Unit selain KPU/KPPBC: [nama tampilan, nama lengkap, induk (baris kop di atas nama unit), tempat penandatanganan,
 * zona waktu, jenis unit, id lama].
 */
const UNIT_LAIN = [
  ...DATA.filter(([n]) => n).map(([n, lokasi, tz, idLama]) => [`Kanwil ${n}`, namaKanwil(n), '', lokasi, tz, 'kanwil', idLama]),
  ...BLBC.flatMap(([n, satpel]) => [
    [`BLBC ${n}`, `BALAI LABORATORIUM BEA DAN CUKAI KELAS I ${n}`, '', n, 'WIB', 'blbc'],
    ...satpel.map((s) => [`Lab BC ${s}`, `LABORATORIUM BEA DAN CUKAI ${s}`,
      `BALAI LABORATORIUM BEA DAN CUKAI KELAS I ${n}`, LOKASI_LAB[s] || s, ZONA_LAB[s] || 'WIB', 'satpel']),
  ]),
  ...[['Tipe A', 'Tanjung Balai Karimun', 'Tanjung Balai Karimun', 'WIB'], ['Tipe B', 'Lhokseumawe', 'Lhokseumawe', 'WIB'],
    ['Tipe B', 'Tanjung Priok', 'Jakarta', 'WIB'], ['Tipe B', 'Pantoloan', 'Palu', 'WITA'], ['Tipe B', 'Sorong', 'Sorong', 'WIT'],
    ['Tipe B', 'Kupang', 'Kupang', 'WITA']]
    .map(([tipe, n, lokasi, tz]) => [`PSO ${n}`, `PANGKALAN SARANA OPERASI BEA DAN CUKAI ${tipe} ${n}`, '', lokasi, tz, 'pso']),
  ['Sekretariat Direktorat Jenderal', 'SEKRETARIAT DIREKTORAT JENDERAL BEA DAN CUKAI', '', 'Jakarta', 'WIB', 'pusat'],
  ...['Teknis Kepabeanan', 'Fasilitas Kepabeanan', 'Teknis dan Fasilitas Cukai', 'Kerja Sama Internasional Kepabeanan dan Cukai',
    'Keberatan Banding dan Peraturan', 'Informasi Kepabeanan dan Cukai', 'Kepatuhan Internal', 'Audit Kepabeanan dan Cukai',
    'Penindakan dan Penyidikan', 'Penerimaan dan Perencanaan Strategis', 'Interdiksi Narkotika', 'Komunikasi dan Bimbingan Pengguna Jasa']
    .map((n) => [`Direktorat ${n}`, `DIREKTORAT ${n}`, '', 'Jakarta', 'WIB', 'pusat']),
];

const besarAwal = (s) => s.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase());
/** Nama tampilan satu pola: daerah dulu, baru jenis kantornya (k.kota unit selain KPPBC diawali jenisnya, mis. "BLBC Medan"). */
export function namaUnit(k) {
  const kota = String(k.kota || '');
  const tanpa = (awalan) => (kota.startsWith(`${awalan} `) ? kota.slice(awalan.length + 1) : kota);
  if (k.jenisUnit === 'kanwil') return `${tanpa('Kanwil')} · Kanwil`;
  if (k.jenisUnit === 'blbc') return `${tanpa('BLBC')} · BLBC`;
  if (k.jenisUnit === 'satpel') return `${tanpa('Lab BC')} · Lab BC (Satpel BLBC ${besarAwal(String(k.kanwil).split(' ').pop())})`;
  if (k.jenisUnit === 'pso') return `${tanpa('PSO')} · PSO`;
  if (k.jenisUnit === 'pusat') return `Jakarta · ${kota}`;
  return `${kota} · ${/PELAYANAN UTAMA/i.test(k.kantor) ? 'KPU' : 'KPPBC'}${k.kelas && k.kelas !== 'Utama' ? ` ${k.kelas}` : ''}`;
}

/** Kanwil, BLBC, PSO, Kantor Pusat: kop langsung di bawah DJBC; satpel laboratorium: di bawah BLBC induknya. Nomor BA manual. */
export const KANTOR_AWAL = [...KANTOR_KPPBC, ...UNIT_LAIN.map(([kota, kantor, induk, lokasiBa, tz, jenisUnit, idLama]) => ({
  id: idLama || 'k-' + slug(kota), kota, kantor: kantor.toUpperCase(), kanwil: induk.toUpperCase(), lokasiBa, kodeUnit: '',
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
export const SEED_VERSI = 5;

export const DEFAULT_SETTINGS = {
  onboarded: false,
  profilId: null,
  opts: { desTinggi: 0, desSuhu: 1, desFaktor: 5 },
  jenisBarangDiBa: true,
  counters: {},
  theme: 'auto',
  seedVersi: 0,
  panduanDilihat: false,
  kalkRingkas: true, // Kalkulator tanpa teks petunjuk (per perangkat); pengguna sebelum v3.16 tetap false, lihat boot()
  kalkPolos: false, // Kalkulator tanpa petunjuk dan tanpa gambar, untuk yang memakainya tiap hari (per perangkat)
  contohTutup: false, // contoh laporan di daftar kosong disembunyikan (per perangkat)
  pemandu: true,
  tampilJumlah: false, // angka total di tab Laporan
  salinKode: true, // ketuk kode cek di kartu Laporan langsung tersalin
};
