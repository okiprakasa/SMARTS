// Laporan draft survey contoh untuk berbagai keadaan di lapangan. Semua fiktif, tidak tersimpan, dan tidak ada di server.
// Dipakai aplikasi (fitur-contoh.js) dan halaman QR (lihat.js: ?v=CONTOH&c=id), jadi tidak boleh mengimpor app.js.
// id dan angkanya tetap: PDF contoh yang sudah dicetak harus sama dengan yang tampil saat QR-nya dipindai.
import { dasarTautan } from './alamat.js';

const PETUGAS = { nama: 'Petugas Contoh', nip: '' };
const isi = (kunci, nilai) => Object.fromEntries(kunci.map((k, n) => [k, nilai[n]]));
/** Bacaan satu survei: waktu, enam draft, lima angka tabel dan density, empat pengurang. */
const baca = (waktu, draft, tabel, kurang) => ({
  waktu, ...isi(['haluanKi', 'haluanKa', 'tengahKi', 'tengahKa', 'buritanKi', 'buritanKa'], draft), ...isi(['disp', 'tpc', 'lcf', 'dmtc', 'rho'], tabel), ...isi(['ballast', 'airTawar', 'bahanBakar', 'lain'], kurang),
});
const laporan = (id, skema, d) => ({ id, skema, contoh: true, catatan: '', tz: 'WIB', petugas: PETUGAS, kantor: '', dibuat: 0, wakil: 'Nakhoda Contoh', ...d });

/** Laporan dari dua survei. skema: keadaan yang dicontohkan, tampil di kartunya. */
export const LAPORAN_CONTOH = [
  laporan('muat', 'Kapal kosong lalu dimuat penuh', {
    namaKapal: 'MV Contoh Bahari', barang: 'Batu bara', perusahaan: 'PT Contoh Tambang', lokasi: 'Pelabuhan Contoh', arah: 'muat', wakil: 'Wakil Kapal',
    kapal: { lbp: '180', lightship: '9850', rhoTabel: '1,025' },
    awal: baca('2026-01-10T08:00', ['3,10', '3,14', '3,84', '3,90', '4,60', '4,64'], ['17850', '48,2', '-4,1', '9,5', '1,022'], ['6200', '210', '940', '0']),
    akhir: baca('2026-01-12T16:30', ['10,42', '10,44', '10,50', '10,54', '10,70', '10,72'], ['52400', '53,6', '2,3', '14,2', '1,022'], ['180', '195', '905', '0']),
  }),
  laporan('bongkar', 'Bongkar di air payau, letak angka draft diisi', {
    namaKapal: 'MV Contoh Samudra', barang: 'Bungkil kedelai', perusahaan: 'PT Contoh Pakan', lokasi: 'Dermaga Curah Contoh', arah: 'bongkar', catatan: 'Muara sungai, air payau. Air ballast diisi selama bongkar.',
    kapal: { lbp: '182', lightship: '10200', rhoTabel: '1,025', jarakH: '1,5', jarakT: '0', jarakB: '3,2' },
    awal: baca('2026-02-03T07:15', ['11,10', '11,14', '11,20', '11,24', '11,32', '11,36'], ['55600', '55,1', '1,9', '14,8', '1,010'], ['320', '310', '1150', '0']),
    akhir: baca('2026-02-06T21:40', ['3,80', '3,84', '4,82', '4,86', '5,86', '5,90'], ['22300', '50,4', '-5,2', '10,1', '1,012'], ['10050', '240', '905', '0']),
  }),
  laporan('tongkang', 'Tongkang di sungai, tanpa ballast dan bahan bakar', {
    namaKapal: 'TK Contoh 3001', barang: 'Bijih nikel', perusahaan: 'PT Contoh Mineral', lokasi: 'Jetty Sungai Contoh', arah: 'muat', tz: 'WITA', wakil: 'Kapten Tugboat Contoh', catatan: 'Tongkang 300 kaki. Air sungai tawar.',
    kapal: { lbp: '87,8', lightship: '1150', rhoTabel: '1,025' },
    awal: baca('2026-03-15T09:20', ['0,56', '0,58', '0,59', '0,61', '0,64', '0,66'], ['1190', '20,9', '-0,3', '0,8', '1,000'], ['0', '0', '0', '0']),
    akhir: baca('2026-03-16T18:05', ['4,24', '4,26', '4,28', '4,32', '4,36', '4,38'], ['9150', '22,4', '0,4', '1,6', '1,000'], ['0', '0', '0', '0']),
  }),
  laporan('lanjutan', 'Kapal sudah membawa muatan dari pelabuhan lain', {
    namaKapal: 'MV Contoh Lautan', barang: 'Klinker semen', perusahaan: 'PT Contoh Semen', lokasi: 'Dermaga Contoh Timur', arah: 'muat', catatan: 'Muat kedua. Kapal sudah membawa klinker dari pelabuhan sebelumnya, jadi yang dihitung hanya muatan di pelabuhan ini.',
    kapal: { lbp: '190', lightship: '', rhoTabel: '1,025' },
    awal: baca('2026-04-20T13:00', ['6,86', '6,90', '7,18', '7,22', '7,50', '7,54'], ['37400', '56,5', '-2,4', '12,6', '1,024'], ['1250', '280', '1310', '0']),
    akhir: baca('2026-04-22T05:45', ['10,78', '10,82', '10,88', '10,92', '10,98', '11,02'], ['58700', '59,3', '1,7', '16,3', '1,024'], ['260', '265', '1275', '0']),
  }),
  laporan('lain', 'Kapal agak miring, ada air got yang ikut dikurangkan', {
    namaKapal: 'MV Contoh Nusantara', barang: 'Pupuk urea', perusahaan: 'PT Contoh Pupuk', lokasi: 'Dermaga Contoh Barat', arah: 'bongkar', tz: 'WITA', catatan: 'Kapal miring ke kanan. Air got dicatat di Lainnya.',
    kapal: { lbp: '170', lightship: '8200', rhoTabel: '1,025' },
    awal: baca('2026-05-11T06:40', ['9,38', '9,46', '9,58', '9,70', '9,80', '9,88'], ['38900', '47,0', '1,2', '11,4', '1,023'], ['410', '265', '1120', '135']),
    akhir: baca('2026-05-14T14:25', ['3,66', '3,72', '4,54', '4,62', '5,40', '5,46'], ['16150', '43,4', '-3,6', '8,3', '1,023'], ['6300', '215', '870', '120']),
  }),
];
const satu = (dari, kondisi, skema) => {
  const { arah, awal, akhir, ...d } = LAPORAN_CONTOH.find((x) => x.id === dari);
  return { ...d, id: `${dari}-${kondisi}`, skema, tunggal: true, kondisi, awal: kondisi === 'akhir' ? akhir : awal, akhir: {} };
};
/** Hasil satu survei, diambil dari laporan di atas. */
export const SURVEI_CONTOH = [
  satu('muat', 'awal', 'Kapal kosong sebelum dimuat'),
  satu('bongkar', 'awal', 'Kapal penuh sebelum dibongkar'),
  satu('tongkang', 'akhir', 'Tongkang sesudah dimuat'),
];
export const cariContoh = (id) => [...LAPORAN_CONTOH, ...SURVEI_CONTOH].find((x) => x.id === id) || null;

/** Keterangan QR untuk PDF contoh. Kodenya CONTOH, bukan kode acak, supaya tidak tertukar dengan dokumen asli. */
export function qrContoh(id) {
  const situs = new URL('lihat.html', dasarTautan()).href;
  return { kode: 'CONTOH', kodeTampil: 'CONTOH', url: `${situs}?v=CONTOH&c=${id}`, situs: situs.replace(/^https?:\/\//, '') };
}
