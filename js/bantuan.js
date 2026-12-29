// Bantuan untuk petugas baru: data contoh (latihan), penjelasan tiap kolom, daftar periksa lapangan, koreksi density.
import { round, isNum } from './util.js';

/** Data contoh = placeholder di form Hitung = contoh perhitungan di Panduan (hasil 3.254.871 KGM dengan setelan bawaan). */
export const CONTOH = {
  t: ['12345', '12346', '12347'], s: ['50', '50', '49'],
  suhuKalibrasi: '40', tinggiMeja: '200', muai: '0,0000348',
  v1: '3595150', v2: '3598084', vFraksi: '1760,4', density: '0,9046',
};

/** Penjelasan kolom: j = judul, apa = artinya, cari = dari mana angkanya, awas = kesalahan yang sering terjadi, h = judul pengganti untuk bagian cari. */
export const BANTUAN = {
  metode: { j: 'Interpolasi atau Fraksi?',
    apa: 'Cara membaca volume di antara dua baris tabel kalibrasi. Pilih sesuai bentuk tabel tangki yang diukur.',
    cari: 'Lihat dokumen tabel kalibrasi. Ada lampiran volume per mm (1–9 mm)? Pilih <b>Fraksi</b>. Hanya ada volume per cm? Pilih <b>Interpolasi</b>.' },
  tinggi: { j: 'Tinggi Cairan (simplo, duplo, triplo)',
    apa: 'Bacaan batas basah pada pita ukur, dari meja ukur sampai permukaan cairan. Satu bacaan sudah bisa dihitung. Bila duplo dan triplo diisi, yang dipakai rata-ratanya.',
    cari: 'Turunkan pita dari gauge hatch (lubang ukur) sampai bandul menyentuh meja ukur, angkat, lalu baca batas basahnya. Mengulang sampai tiga kali tidak wajib, tetapi dianjurkan supaya salah baca ketahuan.',
    awas: 'Satuannya <b>milimeter</b>: 12,345 m ditulis <b>12345</b>, tanpa titik. Bila selisih bacaannya lebih dari 3 mm, ukur ulang.' },
  ullageAcuan: { j: 'Ullage dan Tinggi Acuan',
    apa: 'Ullage adalah jarak dari titik acuan di lubang ukur ke permukaan cairan. Tinggi cairan = tinggi acuan − ullage.',
    cari: 'Tinggi acuan tercantum di dokumen tabel kalibrasi atau pelat di dekat lubang ukur, diukur dari meja ukur sampai titik acuan.',
    awas: 'Bila tinggi acuannya dihitung dari dasar tangki, isi Tinggi Meja Ukur dengan 0 agar tidak terhitung dua kali.' },
  airBebas: { j: 'Volume Air Bebas',
    apa: 'Air yang mengendap di dasar tangki. Volumenya dikurangkan dari volume tabel karena bukan muatan.',
    cari: 'Oleskan pasta air di bandul, baca tinggi batas warnanya, tambahkan tinggi meja ukur (kecuali tabelnya dihitung dari meja ukur), lalu cari volumenya di tabel kalibrasi. Bila tabel tangkinya tersimpan, cukup isi <b>Tinggi Air</b>.',
    awas: 'Isi <b>volume</b> dalam liter. Tinggi airnya punya kolom sendiri, dalam mm.' },
  atapBerat: { j: 'Berat Atap Apung',
    apa: 'Atap yang mengapung mendesak cairan seberat atap itu, jadi volume di tabel lebih besar dari isi sebenarnya. Volume yang didesak = berat atap ÷ density cairan.',
    cari: 'Lihat dokumen tabel kalibrasi: floating roof weight atau berat atap apung. Di dekatnya tertulis juga apakah tabelnya sudah memuat koreksi atap.',
    awas: 'Hanya berlaku bila atapnya mengapung penuh, di atas <b>zona kritis</b>. Air hujan di atas atap dibuang dulu karena menambah berat.' },
  atapAcuan: { j: 'Density Acuan Atap',
    apa: 'Density yang dipakai pembuat tabel saat mengurangkan berat atap. Karena cairan Anda density-nya lain, selisihnya masih harus dikoreksi.',
    cari: 'Lihat catatan di dokumen tabel kalibrasi, misalnya: sudah dikurangi berat atap 120.000 kg pada density 0,750.',
    awas: 'Bila tabelnya belum memuat koreksi atap, pilih <b>Belum termasuk</b>. Salah pilih membuat berat atap terhitung dua kali atau tidak terhitung.' },
  vcf: { j: 'VCF (faktor koreksi volume)',
    apa: 'Mengubah volume pada suhu cairan menjadi volume pada 15 °C.',
    cari: 'Tabel ASTM 54A untuk minyak mentah, 54B untuk produk seperti solar dan bensin, 54D untuk pelumas. Cari baris suhu cairan dan kolom density 15 °C.',
    awas: 'Bila cairan lebih panas dari 15 °C, VCF selalu di bawah 1.' },
  bsw: { j: 'BSW (air dan endapan)',
    apa: 'Persentase air dan endapan yang masih tercampur di dalam minyak, dari hasil lab.',
    cari: 'Lihat sertifikat analisis: BSW atau water and sediment.',
    awas: 'Air yang sudah mengendap di dasar tangki diisi di Volume Air Bebas, bukan di sini.' },
  suhu: { j: 'Suhu Cairan (atas, tengah, bawah)',
    apa: 'Suhu cairan, dipakai untuk mengoreksi pemuaian dinding tangki. Satu bacaan sudah bisa dihitung. Bila tengah dan bawah diisi, yang dipakai rata-ratanya.',
    cari: 'Turunkan termometer ke bagian atas, tengah, dan bawah cairan. Tunggu angkanya stabil sebelum dibaca.',
    awas: 'Isi suhu <b>cairan</b> dalam °C, bukan suhu udara. Bila selisih bacaannya lebih dari 5 °C, ukur ulang.' },
  suhuKalibrasi: { j: 'Suhu Kalibrasi',
    apa: 'Suhu acuan dinding tangki saat tabel kalibrasi dibuat. Nilainya tetap untuk setiap tangki.',
    cari: 'Tercantum di dokumen tabel kalibrasi, biasanya di halaman depan atau catatan. Sering disebut suhu tetap atau suhu acuan.',
    awas: 'Jangan diisi suhu cairan hari ini.' },
  tinggiMeja: { j: 'Tinggi Meja Ukur',
    apa: 'Jarak meja ukur (tempat bandul berhenti) dari dasar tangki. Ditambahkan ke bacaan pita karena tabel umumnya dihitung dari dasar tangki.',
    cari: 'Tercantum di dokumen tabel kalibrasi atau di pelat dekat gauge hatch (lubang ukur). Lihat juga dari mana tabelnya dihitung: dasar tangki atau meja ukur. Tanyakan ke petugas tangki bila tidak ada.',
    awas: 'Satuannya <b>milimeter</b>: 20 cm ditulis 200. Bila angka 0 di tabel dimulai dari meja ukur, isi <b>0</b>, walau dokumennya mencantumkan tinggi meja.' },
  koreksiTrim: { j: 'Koreksi Trim / List',
    apa: 'Kapal jarang benar-benar rata. Trim adalah selisih draf depan dan belakang, list adalah kemiringan ke kiri atau kanan. Keduanya menggeser permukaan cairan sehingga tinggi yang terbaca perlu dikoreksi.',
    cari: 'Lihat tabel koreksi trim dan list pada buku tabel sounding tangki kapal (biasanya disimpan mualim I atau kamar mesin). Jumlahkan keduanya dalam milimeter.',
    awas: 'Perhatikan tandanya: <b>minus</b> mengurangi tinggi cairan. Bila tabel kapalnya langsung memberi volume untuk trim saat itu, kosongkan kolom ini.' },
  muai: { j: 'Koefisien Muai Tangki',
    apa: 'Besar pemuaian tangki untuk setiap kenaikan 1 °C.',
    cari: 'Salin dari dokumen tabel kalibrasi, misalnya 0,0000348.',
    awas: 'Hitung jumlah nolnya. Kurang satu nol membuat koreksi sepuluh kali lebih besar.' },
  v1: { j: 'Tabel Kalibrasi',
    apa: 'Volume (liter) di baris cm, yaitu tinggi terkoreksi tanpa sisa milimeternya.',
    cari: 'Isi dulu tinggi cairan dan tinggi meja. Setelah itu nama kolom dan gambar tangki menunjukkan baris yang harus dibaca, misalnya <b>12,54 m</b>.',
    awas: 'Pastikan nomor tangki pada tabel sama dengan tangki yang diukur. Ketik angkanya tanpa titik ribuan.' },
  v2: { j: 'Tabel Kalibrasi Berikutnya',
    apa: 'Volume (liter) di baris berikutnya, yaitu 1 cm lebih tinggi dari baris cm.',
    cari: 'Baca di tabel yang sama. Bila tinggi terkoreksi tepat di baris cm (sisa 0 mm), kolom ini boleh kosong.',
    awas: 'Nilainya harus lebih besar dari baris cm. Bila lebih kecil, kemungkinan tertukar atau salah baris.' },
  vFraksi: { j: 'Tabel Fraksi',
    apa: 'Volume tambahan (liter) untuk sisa milimeter di atas baris cm.',
    cari: 'Buka lampiran fraksi, lalu cari baris mm yang ditunjukkan pada nama kolom. Bila tabel fraksi dibagi per course (cincin) atau rentang tinggi, pakai bagian yang sesuai tinggi cairan.' },
  density: { j: 'Density Cairan',
    apa: 'Massa jenis cairan dalam MT/KL (sama dengan kg/L), dipakai untuk mengubah volume menjadi berat.',
    cari: 'Dari hasil uji laboratorium atau pengukuran di lapangan, pada <b>suhu cairan saat sounding</b>.',
    awas: 'Bila hasil laboratorium memakai suhu lain (misalnya 15 °C), pilih <b>Suhu lain</b>. Aplikasi mengoreksinya ke suhu cairan.' },

  // form Laporan BA (h = judul bagian "cari")
  baSounding: { j: 'Sounding Awal dan Akhir', h: 'Cara memilih',
    apa: 'Sounding <b>awal</b> diukur sebelum muat, sounding <b>akhir</b> sesudah muat. Jumlah barang adalah hasil awal dikurangi hasil akhir.',
    cari: 'Pilih dari sounding yang sudah disimpan di menu Sounding. Setelah salah satu dipilih, pilihan lainnya hanya menampilkan tangki yang sama. Pilih <b>Kosong (0 MT)</b> bila tangki kosong saat itu.',
    awas: 'Hasil negatif biasanya berarti pilihan awal dan akhir tertukar.' },
  baContoh: { j: 'Jumlah Contoh Barang', h: 'Cara mengisi',
    apa: 'Jumlah wadah dan isi contoh barang yang diambil. Teksnya tercetak apa adanya di kedua BA.',
    cari: 'Tulis jumlah wadah, lalu isi tiap wadah dalam mililiter, misalnya <b>1 botol @ 1.000 ml</b>.',
    awas: 'Sesuaikan dengan contoh yang benar-benar diambil. Isian awalnya hanya nilai yang umum dipakai.' },
  baWaktu: { j: 'Waktu Pengajuan Contoh', h: 'Cara mengisi',
    apa: 'Tanggal dan jam contoh barang diambil atau diajukan. Tercetak di BA Pemeriksaan Fisik.',
    cari: 'Awalnya terisi waktu saat form dibuka. Ganti dengan waktu sebenarnya, lalu periksa zona waktunya.',
    awas: 'Jangan tertukar dengan waktu sounding (saat tangki diukur) atau tanggal BA (tanggal dokumen).' },
  baNomor: { j: 'Nomor BA Otomatis', h: 'Kapan nomornya terbit?',
    apa: 'Nomor urut dari register pusat kantor. Tidak perlu diketik dan tidak bisa diubah.',
    cari: 'Nomor terbit saat laporan disimpan. Bila offline, laporan tetap tersimpan dan nomornya terbit otomatis setelah online.' },
  baNomorManual: { j: 'Nomor BA', h: 'Cara mengisi',
    apa: 'Nomor dokumen yang tercetak di bawah judul BA. BA-PFP dan BA-PCB punya nomor sendiri-sendiri.',
    cari: 'Ikuti penomoran kantor Anda. Bila kolom sudah terisi, cocokkan nomor urutnya dengan buku nomor kantor.',
    awas: 'Bila masih ada huruf <b>X</b> di tempat nomor urut, ganti dengan angkanya.' },
  baForm3d: { j: 'Dasar Dokumen', h: 'Cara mengisi',
    apa: 'Dokumen yang menjadi dasar pengambilan contoh. Nomornya tercetak di BA Pengambilan Contoh, dan dua pilihan lain dicoret.',
    cari: 'Pilih <b>Form 3D</b> bila pemeriksaan dilakukan sebelum PEB diajukan (umumnya begitu), <b>PEB</b> bila nomornya sudah ada, atau <b>PIB</b> untuk barang impor. Lalu salin nomornya lengkap.',
    awas: 'Nomor Form 3D yang lengkap umumnya paling sedikit 23 karakter. Jumlah yang sudah diketik tampil di bawah kolom.' },
  baOrang: { j: 'Petugas dan Saksi Tambahan', h: 'Cara mengisi',
    apa: 'Orang kedua yang ikut tercantum di BA Pengambilan Contoh. Petugas dan saksi pertama diambil otomatis dari sounding tangki 1.',
    cari: 'Pilih bila memang ada orang kedua. Namanya berasal dari Laporan › Data Master. Bila tidak ada, biarkan <b>Tidak ada</b>.' },
};

/** Daftar periksa; isinya mengikuti Panduan (langkah sounding dan contoh barang). */
export const PERIKSA_DRAFT = [
  ['Sebelum mulai', [
    ['dokumen', 'Buku stabilitas atau tabel hidrostatik kapal sudah diminta dari mualim'],
    ['alat', 'Hidrometer, botol contoh air, senter, dan alat tulis lengkap'],
    ['saksi', 'Wakil kapal dan wakil pemilik barang hadir menyaksikan'],
    ['tenang', 'Muat, bongkar, dan pemompaan ballast dihentikan selama survei'],
  ]],
  ['Saat membaca', [
    ['enam', 'Draft dibaca di enam titik: haluan, tengah, buritan, kiri dan kanan'],
    ['ombak', 'Bila berombak, dibaca beberapa kali lalu diambil rata-ratanya'],
    ['air', 'Air laut diambil di samping kapal dan density-nya langsung diukur'],
    ['tangki', 'Semua tangki ballast, air tawar, dan bahan bakar disounding'],
  ]],
  ['Sesudahnya', [
    ['cocok', 'Quarter mean dan angka tabel dicocokkan dengan hitungan mualim'],
    ['simpan', 'Survei disimpan di aplikasi, lalu diulang sesudah muat atau bongkar'],
  ]],
];
export const PERIKSA = [
  ['Sebelum naik ke tangki', [
    ['alat', 'Sounding tape (pita ukur), termometer, alat tulis, dan botol contoh lengkap'],
    ['apd', 'Alat pelindung diri dipakai dan izin dari petugas tangki sudah ada'],
    ['cuaca', 'Cuaca aman (tidak hujan atau petir)'],
    ['hp', 'Di area mudah terbakar, HP biasa ditinggal di bawah dan bacaan dicatat di kertas'],
    ['tabel', 'Tabel kalibrasi sesuai nomor tangki yang akan diukur'],
    ['tenang', 'Pompa mati, valve tertutup, dan permukaan cairan sudah diam'],
    ['saksi', 'Pengguna jasa atau wakilnya hadir menyaksikan'],
  ]],
  ['Di atas tangki', [
    ['angin', 'Lubang ukur dibuka sambil membelakangi angin, wajah tidak tepat di atasnya'],
    ['tinggi', 'Tinggi cairan dibaca 3 kali, selisih paling banyak 3 mm'],
    ['suhu', 'Suhu cairan diukur di atas, tengah, dan bawah; bila selisihnya lebih dari 5 °C, diukur ulang'],
    ['contoh', 'Contoh barang diambil bila diperlukan (caranya ada di Panduan)'],
  ]],
  ['Setelah turun', [
    ['volume', 'Volume dibaca pada baris tabel yang ditunjukkan aplikasi'],
    ['density', 'Density yang diisi adalah density pada suhu cairan yang baru diukur (bukan pada 15 °C atau suhu laboratorium)'],
    ['simpan', 'Hasil disimpan dan dicocokkan dengan catatan saksi'],
    ['akhir', 'Sounding akhir dijadwalkan setelah pemuatan selesai'],
  ]],
];

/** Perkiraan density pada suhu sounding: ρ = ρ lab − koefisien × (suhu cairan − suhu lab), 4 desimal. */
export function koreksiDensity(rho, suhuLab, suhuCairan, koef) {
  if (![rho, suhuLab, suhuCairan, koef].every(isNum)) return NaN;
  return round(rho - koef * (suhuCairan - suhuLab), 4);
}

/** "12.345" dibaca sebagai 12,345 padahal biasanya maksudnya dua belas ribu lebih. */
export const tampakRibuan = (s) => /^[1-9]\d{0,2}\.\d{3}$/.test(String(s ?? '').trim());

/** Perusahaan sama; bila salah satunya belum diisi, tangki dari Data Master-nya sama, atau lokasinya bila tangkinya diketik sendiri. */
const rapiLokasi = (s) => String(s.lokasi || '').trim().toLowerCase();
const lokasiSama = (a, b) => !!rapiLokasi(a) && rapiLokasi(a) === rapiLokasi(b); // sama-sama kosong belum tentu tangki yang sama
const sepemilik = (a, b) => (a.perusahaan?.id && b.perusahaan?.id ? a.perusahaan.id === b.perusahaan.id
  : a.raw?.tangkiId && b.raw?.tangkiId ? a.raw.tangkiId === b.raw.tangkiId : lokasiSama(a, b));

/** Sounding awal untuk sounding yang baru disimpan: tangki & perusahaan sama (perusahaan boleh belum diisi), paling akhir sebelumnya, isi lebih banyak, belum dipakai di BA. */
export function cariPasangan(rec, sounding, laporan) {
  if (rec.input?.objek === 'kapal') return null; // sounding kapal tidak dipakai di Laporan BA
  const dipakai = new Set(laporan.flatMap((r) => r.pairs.flatMap((p) => [p.awalId, p.akhirId])));
  return sounding.filter((s) => s.id !== rec.id && s.input?.objek !== 'kapal' && !dipakai.has(s.id) && s.noTangki === rec.noTangki
    && sepemilik(s, rec) && s.waktu < rec.waktu && s.hasil.massaMT > rec.hasil.massaMT)
    .sort((a, b) => b.waktu.localeCompare(a.waktu))[0] || null;
}
