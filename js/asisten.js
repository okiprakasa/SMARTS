// Asisten Panduan: tanya-jawab offline berbasis kata kunci (tanpa AI, tanpa internet).
// Setiap entri: t = judul pertanyaan, k = kata kunci (frasa diberi bobot lebih), a = jawaban (HTML), s = id bagian panduan terkait.

import { bahasa, tr } from './bahasa.js';

const KB = [
  { t: 'Cara memakai aplikasi ini, langkah demi langkah', k: [
    'step by step', 'langkah demi langkah', 'langkah langkah', 'cara pakai', 'cara memakai', 'cara menggunakan', 'cara penggunaan', 'pakai aplikasi',
    'memakai aplikasi', 'menggunakan aplikasi', 'jelaskan aplikasi', 'aplikasi ini', 'tutorial', 'alur', 'mulai dari mana', 'fungsi aplikasi',
  ], s: 'alur',
    a: '<p>SMARTS punya <b>dua alur kerja</b>. Pilih menurut barangnya.</p><p><b>Siapkan data dulu.</b> Di <b>Laporan › Data Master</b>, isi perusahaan, pengguna jasa, tangki, dan kapal. Cukup sekali, lalu tinggal dipilih.</p><p><b>Sounding: cairan di dalam tangki</b></p><ol class="ast-langkah"><li><b>Hitung.</b> Di menu <b>Sounding</b>, isi tinggi dan suhu cairan, pilih tangkinya, isi volume dari tabel kalibrasi, lalu density. Hasilnya langsung tampil di bawah.</li><li><b>Simpan</b> sebagai sounding awal.</li><li><b>Ukur lagi</b> setelah pemuatan selesai, lalu simpan sebagai sounding akhir.</li><li><b>Buat Laporan BA</b> dari pasangan sounding awal dan akhir.</li><li><b>Cetak</b> Laporan Hitung dan BA, periksa, lalu tanda tangani.</li></ol><p><b>Draft survey: curah padat di kapal</b></p><ol class="ast-langkah"><li><b>Hitung.</b> Di menu <b>Draft Survey</b>, isi data kapal, enam bacaan draft, angka tabel hidrostatik, density air, dan isi ballast.</li><li><b>Simpan</b> sebagai survei awal.</li><li><b>Baca lagi</b> setelah muat atau bongkar selesai, lalu simpan sebagai survei akhir.</li><li><b>Buat Laporan</b> dari kedua survei di <b>Laporan › Draft Survey</b>.</li><li><b>Cetak</b> Laporan Berat Muatan, periksa, lalu tanda tangani.</li></ol><span>Akun Umum cukup langkah 1: menghitung tanpa menyimpan. Belum yakin? Di menu Sounding atau Draft Survey, ketuk <b>Bantuan</b>, lalu <b>Coba Data Contoh</b> untuk berlatih.</span>' },
  { t: 'Beda akun Pegawai dan akun Umum', k: ['akun umum', 'akun pegawai', 'akun dinas', 'jenis akun', 'beda akun', 'tidak ada menu data', 'umum'],
    a: 'Akun <b>Pegawai</b> (email @kemenkeu.go.id) bisa menyimpan sounding dan draft survey, membuat Laporan Hitung, Laporan BA, dan Laporan Berat Muatan, serta memakai Data Master. Akun <b>Umum</b> memakai Kalkulator Sounding dan Draft Survey, Panduan, Istilah, dan Latihan. Isian terakhir di Kalkulator tetap tersimpan di perangkat, tetapi tidak menjadi data.' },
  { t: 'Sounding tangki kapal (ballast, bahan bakar)', k: ['kapal', 'ballast', 'air ballast', 'bahan bakar', 'bunker', 'tangki kapal', 'trim', 'list', 'even keel'], s: 'pakai',
    a: 'Di menu <b>Sounding</b> langkah 2, pilih <b>Tangki Kapal</b>. Isi tinggi cairan (sounding), koreksi trim/list dari tabel kapal bila ada, volume dari tabel sounding kapal (1 m³ = 1.000 L), lalu density pada suhu cairan. Hasilnya bisa disimpan dan dicetak sebagai Laporan Hitung, tetapi tidak dipakai di Laporan BA. Bila yang diukur ruang kosongnya, pilih <b>Ullage</b> di langkah 1.' },
  { t: 'Mengukur ullage (ruang kosong)', k: ['ullage', 'ruang kosong', 'tinggi acuan', 'utti', 'uti'], s: 'pakai',
    a: 'Di menu <b>Sounding</b> langkah 1, pilih <b>Ullage</b>. Isi tinggi acuan dari dokumen tabel atau pelat di lubang ukur, lalu tiga bacaan ullage. Tinggi cairannya dihitung sendiri: tinggi acuan − ullage.' },
  { t: 'Mengurangi air di dasar tangki', k: ['air bebas', 'air di dasar', 'free water', 'pasta air'], s: 'pakai',
    a: 'Di menu <b>Sounding</b> langkah 3, buka <b>Ada air di dasar tangki?</b> lalu isi tinggi air dari pasta air, dalam mm. Bila tabel tangkinya tersimpan, volumenya terisi otomatis. Bila tidak, cari volumenya di tabel kalibrasi lalu isi dalam liter.' },
  { t: 'Tangki beratap apung (floating roof)', k: ['atap apung', 'atap mengapung', 'floating roof', 'berat atap', 'zona kritis', 'critical zone'], s: 'pakai',
    a: 'Di menu <b>Sounding</b> langkah 3, buka <b>Atap tangkinya mengapung?</b> lalu isi berat atapnya dari dokumen tabel kalibrasi. Bila tabelnya sudah memuat koreksi atap, pilih <b>Sudah termasuk</b> dan isi density acuannya. Jangan dipakai bila cairannya di bawah zona kritis, karena atapnya masih berdiri di kakinya.' },
  { t: 'Menghitung minyak bumi (VCF dan BSW)', k: ['minyak bumi', 'vcf', 'bsw', 'astm', 'solar', 'bensin', 'density 15', 'minyak mentah'], s: 'pakai',
    a: 'Di menu <b>Sounding</b> langkah 4, pilih <b>Minyak bumi</b>. Isi density 15 °C, VCF dari tabel ASTM 54 pada suhu cairan, dan BSW dari hasil lab. Pilih massa di ruang hampa atau di udara sesuai dokumennya.' },
  { t: 'Menghitung draft survey (curah padat)',
    k: ['draft survey', 'curah padat', 'batu bara', 'pupuk', 'sarat kapal', 'quarter mean', 'displacement', 'laporan draft survey', 'laporan berat muatan'],
    s: 'dslangkah',
    a: 'Buka menu <b>Draft Survey</b>. Isi data kapal, enam bacaan draft, angka tabel hidrostatik, lalu density air dan pengurangnya untuk <b>satu kali baca</b>. Ketuk <b>Simpan</b> dan isi nama kapalnya. Sesudah muat atau bongkar, isi lagi sebagai survei kedua. Laporannya dibuat di <b>Laporan</b> › <b>Draft Survey</b> dengan memilih survei awal dan akhir dari kapal yang sama. Untuk memantau di tengah kegiatan, simpan sebagai survei <b>Antara</b>, lalu ketuk <b>Muatan Sementara</b> di kartunya. Akun Umum hanya memakai kalkulatornya.' },
  { t: 'Konstanta kapal minus atau hasil draft survey ditolak', k: ['konstanta', 'minus', 'tidak mungkin', 'ditolak', 'perlu diperiksa', 'lightship', 'patah', 'terpuntir'], s: 'dskonstanta',
    a: 'Konstanta kapal wajarnya positif dan kecil. Bila minus, displacement, lightship, atau pengurangnya tidak cocok. Aplikasi menolak angka yang tidak mungkin dan menuliskan penyebabnya di langkah yang perlu diperiksa. Yang paling sering: displacement salah baris, ballast kebesaran, MTC diisi padahal yang diminta selisihnya, atau bacaan kiri dan kanan tertukar.' },
  { t: 'Menyimpan data kapal dan tabel hidrostatik', k: ['data kapal', 'simpan kapal', 'tabel hidrostatik', 'lbp', 'tpc', 'lcf', 'mtc'], s: 'dstabel',
    a: 'Buka <b>Laporan</b> › <b>Data Master</b> › <b>Kapal</b>. Isi nama, LBP, dan lightship. Tabel hidrostatiknya bisa disalin dari Excel: draft, displacement, TPC, MTC, LCF. Sesudah itu pilih kapalnya di menu <b>Draft Survey</b>, lalu ketuk <b>Isi dari tabel kapal</b>.' },
  { t: 'Tabel hidrostatik kapal berbeda bentuk atau nama kolomnya',
    k: ['macam tabel hidrostatik', 'nama kolom', 'moulded', 'extreme', 'lcb', 'kmt', 'tkm', 'tanda lcf', 'tpi', 'long ton', 'skala deadweight', 'loading manual'],
    s: 'dsmacam',
    a: 'Yang dicari tetap lima angka: draft, displacement, TPC, MTC, dan LCF. Pakai kolom <b>DISP(E)</b> atau <b>DIS.(A)</b> untuk displacement, dan <b>LCF</b> atau <b>MF</b> untuk titik tumpu. Periksa arah plus LCF di buku kapal, lalu pilih yang sama di Langkah 3: <b>plus ke belakang</b> atau <b>plus ke depan</b>. Ketik tandanya apa adanya. Bila tabelnya memakai draft moulded, isi tebal pelat dasarnya. Tabel tongkang tanpa MTC dan LCF bisa dipakai bila trimnya 0.' },
  { t: 'Membaca tabel tangki kapal dengan kolom trim',
    k: ['tabel tangki kapal', 'tabel ballast', 'kolom trim', 'koreksi heel', 'heel', 'sounding pipe', 'pipa sounding', 'sounding table', 'capacity table'],
    s: 'dstangki',
    a: 'Cari dua baris yang mengapit sounding dan dua kolom yang mengapit trim. Hitung dulu volume pada trim itu di kedua baris, lalu hitung volume pada soundingnya. Kalikan density air untuk mendapat berat. Perhatikan tandanya: sebagian buku memakai <b>minus untuk trim ke buritan</b>.' },
  { t: 'LCF di buku kapal diukur dari AP', k: ['lcf dari ap', 'dari ap', 'lcf ap', 'tanda lcf', 'lcf tengah kapal'], s: 'dsmacam',
    a: 'Di Langkah 3 <b>Draft Survey</b>, pilih <b>Dari AP</b> lalu ketik angkanya apa adanya. SMARTS mengubahnya ke ukuran dari tengah kapal. Pilihan itu diingat untuk kapal tersebut.' },
  { t: 'Membaca draft saat berombak', k: ['ombak', 'berombak', 'gelombang', 'bergelombang', 'catat ombak'], s: 'dssarat',
    a: 'Ketuk tombol bergambar ombak di kolom draft. Setiap ada ombak, ketuk angka air tertinggi dan terendah. Rata-ratanya dihitung dan diisikan ke kolom itu. Bisa dilatih di <b>Latihan</b>, permainan draft saat berombak.' },
  { t: 'Cara mengukur density air', k: ['density air', 'hidrometer', 'ukur density air', 'air laut', 'air tawar', '1 025'], s: 'dsdensity',
    a: 'Ambil air di samping kapal saat membaca draft, masukkan ke gelas ukur, lalu apungkan hidrometer. Baca skalanya setinggi mata, tepat di permukaan air. Isi angkanya di Langkah 4 <b>Draft Survey</b>. Bila diukur di beberapa kedalaman, isi semuanya dan rata-ratanya dihitung.' },
  { t: 'Menyalin berat ballast dan bahan bakar', k: ['salin berat', 'survei sebelumnya', 'jumlah tangki kapal', 'ambil dari sounding'], s: 'hemat',
    a: 'Di Langkah 4 <b>Draft Survey</b>, ketuk <b>Salin dari survei sebelumnya</b> atau <b>Ambil dari sounding tangki kapal</b>. Kolom yang disalin diberi tanda sampai angkanya diubah.' },
  { t: 'Menyimpan tabel kalibrasi dari Excel atau CSV', k: ['tabel kalibrasi excel', 'csv', 'tempel tabel', 'kolom volume', 'banyak kolom', 'impor tabel'], s: 'hemat',
    a: 'Buka <b>Laporan › Data Master › Tangki</b>, ketuk <b>Tabel kalibrasi</b>, lalu <b>Tempel dari Excel</b> atau <b>Buka berkas CSV</b>. Bila tabelnya punya banyak kolom, pilih kolom volumenya. Baris yang janggal ditunjukkan sebelum disimpan.' },
  { t: 'Menyimpan tabel koreksi trim tangki kapal', k: ['tabel koreksi trim', 'koreksi trim tangki', 'koreksi heel', 'isi koreksi otomatis'], s: 'dstangki',
    a: 'Di Kalkulator Sounding pilih <b>Tangki Kapal</b>, lalu buka <b>Koreksi Trim dan Heel</b>. Pilih kapal dan nomor tangkinya, lalu simpan tabelnya sekali. Berikutnya koreksi terisi sesuai trim dan tinggi cairan.' },
  { t: 'Kode pemulihan dan kunci data', k: ['kode pemulihan', 'kunci data', '8 kata', 'delapan kata', 'enkripsi', 'data terkunci', 'lupa password data'], s: 'akun',
    a: 'Data akun Pegawai bisa dikunci sebelum dikirim ke server. <b>Kode pemulihan</b> berisi 8 kata untuk membukanya bila password lupa. Buat atau ganti di <b>Setelan › Akun › Kode pemulihan</b>, lalu simpan di tempat aman. Jangan mengetikkan kode itu di sini.' },
  { t: 'Mencoba SMARTS tanpa daftar', k: ['coba', 'tanpa daftar', 'mode coba', 'coba dulu'], s: 'akun',
    a: 'Di halaman Masuk, ketuk <b>Coba tanpa daftar</b>. Kalkulatornya berisi data contoh, dan ada simulasi serta permainan. Isiannya tidak disimpan.' },
  { t: 'Memilih tangki tersimpan atau menambah tangki', k: ['pilih tangki', 'tangki tersimpan', 'tangki baru', 'tambah tangki', 'ketik ulang tangki', 'nomor tangki'], s: 'pakai',
    a: 'Di menu <b>Sounding</b> langkah 2, pilih tangkinya di <b>Isi dari tangki tersimpan</b>. Suhu kalibrasi, tinggi meja, koefisien muai, nomor, dan lokasinya langsung terisi. Belum ada? Ketuk <b>Tangki baru</b>, tanpa perlu membuka Data Master.' },
  { t: 'Data Master berubah', k: ['tombol sinkronkan', 'sinkronkan', 'data terbaru', 'perbarui dari data master'],
    a: 'Sounding dan Laporan BA menyimpan salinan data saat disimpan. Bila nama atau identitas di Data Master berubah, dokumen yang belum dicetak ikut berubah sendiri. Untuk data tangki atau dokumen yang sudah dicetak, ketuk ikon pensil di kartunya; perubahannya ditampilkan dulu sebelum Anda setujui.' },
  { t: 'Mencari pembaruan atau versi aplikasi', k: ['versi', 'pembaruan', 'update', 'riwayat pembaruan', 'fitur baru', 'apa yang baru'],
    a: 'Buka <b>Setelan › Info › Riwayat Pembaruan</b>. Yang tampil versi terbaru dulu; versi lama bisa dibuka atau dicari dengan nomor versi maupun kata, misalnya <i>pembulatan</i>.' },
  { t: 'Mengganti bahasa', k: ['bahasa', 'ganti bahasa', 'english', 'inggris', 'mandarin', 'cina'],
    a: 'Buka <b>Setelan › Aplikasi › Tampilan</b>, lalu pilih bahasa: Indonesia, English, atau 中文. Dokumen yang dicetak tetap berbahasa Indonesia.' },
  { t: 'Melapor masalah atau memberi saran', k: ['lapor', 'lapor bug', 'saran', 'masukan', 'kritik', 'hubungi pengembang', 'kontak', 'error aplikasi'],
    a: 'Buka <b>Setelan › Info › Masukan &amp; Lapor Bug</b>. Ceritakan langkah sampai masalahnya muncul, dan lampirkan tangkapan layar bila ada.' },
  { t: 'Menghapus akun', k: ['hapus akun', 'tutup akun', 'berhenti memakai', 'menghapus akun'],
    a: 'Buka <b>Setelan › Akun</b>, lalu ketuk <b>Hapus akun</b> di bagian paling bawah. Akun dan datanya terhapus permanen, jadi buat cadangan dulu bila datanya masih diperlukan.' },
  { t: 'Apakah SMARTS aplikasi resmi?', k: ['resmi', 'aplikasi resmi', 'djbc', 'siapa pembuat', 'pembuat', 'pengembang aplikasi'],
    a: 'Bukan. SMARTS dikembangkan mandiri sebagai alat bantu dan bukan aplikasi resmi instansi mana pun. Periksa hasil dan isi dokumennya sebelum ditandatangani. Lihat <b>Setelan › Info › Disclaimer</b>.' },
  { t: 'Apa itu sounding?', k: ['sounding', 'pengertian sounding', 'pita ukur', 'gauge hatch'], s: 'apa',
    a: '<b>Sounding</b> adalah pengukuran tinggi cairan di tangki timbun dengan sounding tape (pita ukur) yang diturunkan dari gauge hatch (lubang ukur) di atap sampai ke meja ukur. Tinggi itu diubah menjadi volume memakai <b>tabel kalibrasi</b>, dikoreksi suhu, lalu dikali <b>density</b> untuk mendapat berat (MT/KGM).' },
  { t: 'Latihan dengan data contoh', k: ['contoh data', 'data contoh', 'isi contoh', 'latihan', 'belajar', 'coba coba', 'pemula', 'pertama kali', 'petugas baru', 'mode latihan'], s: 'pakai',
    a: 'Di menu <b>Sounding</b> atau <b>Draft Survey</b>, ketuk <b>Bantuan</b>, lalu <b>Coba Data Contoh</b>. Semua kolom terisi dan hasilnya langsung tampil. Data contoh <b>tidak bisa disimpan</b>, jadi tidak tercampur dengan data asli. Ketuk <b>Selesai</b> untuk kembali; isian Anda sebelumnya dipulihkan.' },
  { t: 'Latihan soal untuk ujian',
    k: ['ujian', 'sertifikasi', 'latihan soal', 'soal', 'kuis', 'paket lengkap', 'simulasi ujian', 'latihan ujian', 'latihan draft survey', 'latihan sounding'],
    s: 'pakai',
    a: 'Buka <b>Belajar</b> › <b>Latihan</b>, lalu pilih <b>Paket Sounding</b> atau <b>Paket Draft Survey</b>. Ada 17 kasus sounding dan 19 kasus draft survey yang dikerjakan dari awal sampai akhir, misalnya tangki berbeda, letak angka draft berbeda, atau konstanta minus. Angkanya baru setiap kali dimulai. Untuk soal singkat, pilih <b>Draft Survey</b>, <b>Hitungan</b>, atau <b>Pengetahuan</b>. Mode <b>Belajar</b> memberi petunjuk dan pembahasan di setiap bagian. Mode <b>Ujian</b> tanpa petunjuk dan dinilai di akhir. Soalnya buatan SMARTS, bukan soal resmi ujian sertifikasi.' },
  { t: 'Melihat contoh laporan', k: ['contoh laporan', 'contoh ba', 'contoh pdf', 'laporan contoh', 'dummy', 'bentuk laporan', 'hasil laporan'],
    a: 'Buka <b>Belajar</b> › <b>Panduan</b>, lalu ketuk <b>Contoh Laporan Jadi</b>. Ada Laporan Hitung tangki darat dan tangki kapal, termasuk ullage dan minyak bumi, Laporan BA, Laporan Berat Kapal (satu survei), serta Laporan Berat Muatan (dua survei). Ketuk jenisnya, lalu ketuk contohnya untuk membuka PDF. Semuanya data fiktif dan PDF-nya bertanda CONTOH. Akun Umum membukanya dari tombol di bawah hasil Kalkulator.' },
  { t: 'Daftar periksa lapangan', k: ['daftar periksa', 'checklist', 'ceklis', 'persiapan', 'peralatan', 'alat yang dibawa', 'sebelum sounding'], s: 'lapangan',
    a: 'Di menu <b>Sounding</b>, ketuk <b>Siapkan</b>: persiapan sebelum naik, pengukuran di atas tangki, dan langkah setelah turun. Menu <b>Draft Survey</b> punya daftarnya sendiri. Centangnya tersimpan di HP; ketuk <b>Mulai ulang</b> untuk pengukuran berikutnya.' },
  { t: 'Tampilan ringkas Kalkulator', k: [
    'tampilan ringkas', 'tampilan polos', 'tampilan lengkap', 'tombol tampilan', 'lipat semua', 'tutup semua', 'buka semua', 'lipat', 'versi ringkas',
    'ringkas', 'sembunyikan petunjuk', 'hilangkan petunjuk', 'tanpa panduan',
  ],
    a: 'Di HP, kalkulator dibuat ringkas sejak awal: teks petunjuk dan tombol <b>?</b> tiap kolom disembunyikan, sedangkan peringatan dan hasil tetap tampil. Untuk mengubahnya, pilih <b>Lengkap</b>, <b>Ringkas</b>, atau <b>Polos</b> di atas kalkulator. Polos juga menyembunyikan gambar, jadi yang tampil hanya isian, hasil, dan peringatan. Tombol <b>Lipat</b> di atasnya melipat keempat langkah dan kartu rincian sekaligus. Di laptop, kalkulator awalnya lengkap, dan ketiga pilihan itu ada di tombol <b>Tampilan</b>.' },
  { t: 'Titik ribuan saat mengetik angka', k: ['titik ribuan', 'pemisah ribuan', 'ketik angka', 'koma atau titik', 'salah baca angka'],
    a: 'Ketik angka <b>tanpa titik ribuan</b>, misalnya <b>12345</b>. Koma dipakai untuk desimal. Satu titik seperti 12.345 terbaca sebagai 12,345, dan aplikasi memberi peringatan.' },
  { t: 'Simplo, duplo, triplo itu apa?', k: ['simplo', 'duplo', 'triplo', 'tiga kali', '3 kali', 'rata rata tinggi'], s: 'apa',
    a: 'Tinggi cairan diukur <b>tiga kali</b> (simplo, duplo, triplo) dalam mm; yang dipakai adalah <b>rata-ratanya</b>. Bila selisih bacaan terbesar dan terkecil lebih dari <b>3 mm</b>, aplikasi memberi peringatan kuning agar Anda mempertimbangkan pengukuran ulang. Data tetap boleh disimpan. Duplo dan triplo tidak wajib: satu bacaan sudah bisa dihitung, tetapi aplikasi mengingatkan untuk mengukur sekali lagi.' },
  { t: 'Selisih bacaan lebih dari 3 mm, bagaimana?', k: ['selisih', '3 mm', 'peringatan', 'kuning', 'ukur ulang', 'pengukuran ulang', 'warning'],
    a: 'Itu hanya <b>peringatan ketelitian</b> (kotak kuning). Sebaiknya ulangi pengukuran bila memungkinkan, tetapi data tetap bisa disimpan. Yang <b>diblokir</b> (kotak merah) hanya data yang mustahil, misalnya volume tabel atas lebih kecil dari tabel bawah atau nilai negatif.' },
  { t: 'Kenapa tombol Simpan tidak bisa ditekan?', k: ['simpan tidak bisa', 'tidak bisa simpan', 'tombol simpan', 'merah', 'galat', 'error', 'diblokir', 'tidak masuk akal', 'abu abu'],
    a: 'Simpan terkunci bila data belum lengkap atau ada <b>kotak merah</b>: misalnya volume tabel berikutnya lebih kecil dari tabel bawah (tabel kalibrasi selalu naik), nilai negatif (volume, tinggi meja, koefisien muai), suhu minus yang belum dipastikan, atau hasil negatif. Perbaiki isian bertanda merah; angka hasil akan muncul kembali.' },
  { t: 'Tinggi meja ukur dan tinggi terkoreksi', k: ['meja ukur', 'tinggi meja', 'datum', 'titik nol', 'tabel mulai dari meja', 'terkoreksi', 'tinggi terkoreksi'], s: 'apa',
    a: 'Pita dibaca dari <b>meja ukur</b> (datum plate), sedangkan tabel kalibrasi umumnya dihitung dari <b>dasar tangki</b>. Karena itu <b>tinggi terkoreksi = rata-rata bacaan + tinggi meja ukur</b>. Baris tabel yang dibaca mengikuti tinggi terkoreksi ini (aplikasi menampilkannya di gambar tangki). <b>Bila angka 0 di tabel dimulai dari meja ukur</b>, tinggi meja tidak ditambahkan lagi: isi <b>0</b>, walau dokumennya mencantumkan tinggi meja.' },
  { t: 'Beda metode Interpolasi dan Fraksi', k: ['interpolasi', 'fraksi', 'metode', 'tabel fraksi', 'v1', 'v2', 'per mm'], s: 'metode',
    a: '<b>Interpolasi</b>: isi volume baris cm (V1) dan baris berikutnya (V2); V app = V1 + (sisa mm ÷ 10) × (V2 − V1).<br><b>Fraksi</b>: bila tabel punya lampiran volume per mm, isi volume baris cm + volume fraksi untuk sisa mm; V app = V tabel + V fraksi.' },
  { t: 'Suhu kalibrasi, koefisien muai, faktor koreksi', k: ['suhu kalibrasi', 'suhu tetap', 'koefisien', 'muai', 'faktor koreksi', 'koreksi suhu'],
    a: 'Dinding tangki memuai saat panas. <b>Faktor koreksi = 1 + (suhu cairan − suhu kalibrasi) × koefisien muai</b>. Volume obs = V app × faktor koreksi. Suhu kalibrasi (suhu tetap tangki) dan koefisien muai ada di dokumen tabel kalibrasi tangki.' },
  { t: 'Density cairan', k: ['density', 'densitas', 'massa jenis', 'berat jenis', 'mt kl'],
    a: '<b>Density</b> (massa jenis) dalam <b>MT/KL</b> (sama dengan kg/L), dari hasil uji <b>pada suhu cairan saat sounding</b>. Bila laboratorium memberi density pada suhu acuan (mis. 15 °C), koreksi dulu ke suhu sounding (minyak nabati sekitar 0,00068 kg/L per °C) lewat tombol <b>?</b> di kolom Density › <b>Koreksi suhu</b>. Massa (MT) = Volume (KL) × density. Aplikasi memberi peringatan bila nilainya di luar 0,5–2,0.' },
  { t: 'Bagaimana rumus perhitungannya?', k: ['rumus', 'cara hitung', 'perhitungan', 'kgm', 'mt', 'volume obs', 'volume app', 'hasil akhir'], s: 'contoh',
    a: '1) Tinggi terkoreksi = rata-rata bacaan + tinggi meja (0 bila tabel dihitung dari meja ukur).<br>2) V app dari tabel (interpolasi/fraksi), liter.<br>3) V obs = V app × faktor koreksi.<br>4) Volume KL = V obs ÷ 1.000.<br>5) Massa MT = KL × density; KGM = MT × 1.000.<br>Hasil BA per tangki = sounding awal − sounding akhir.' },
  { t: 'Aturan pembulatan', k: ['pembulatan', 'dibulatkan', 'desimal', 'angka di belakang koma', 'bulat', 'standar', 'api mpms', 'ilmiah'], s: 'contoh',
    a: 'PER-11/BC/2023 hanya mengatur satuan (mm, °C, MT/KL, L, MT), tidak mengatur pembulatan. SMARTS mengacu pada standar internasional: tinggi dibaca 1 mm dari 3 pembacaan yang selisihnya ≤ 3 mm (API MPMS 3.1A), suhu 0,1 °C (resolusi termometer elektronik, API MPMS 7), faktor koreksi tangki 5 desimal (CTSh, API MPMS 12.1.1), volume liter 3 desimal, KL dan MT 3 desimal (= 1 liter dan 1 kg), KGM bulat. Di Setelan › Pembulatan, pilihan tanpa rujukan API bertanda Non-API. Aturan SMARTS sendiri: setiap tahap dibulatkan satu kali saja (angka 5 ke atas dibulatkan naik, di bawah 5 dibulatkan turun), dan nilai yang sudah dibulatkan dipakai di tahap berikutnya.' },
  { t: 'Density harus pada suhu berapa?', k: ['density suhu', 'density 15', 'koreksi density', 'in air', 'in vacuo', 'vakum', 'udara', 'berat di udara', 'density laboratorium'],
    a: 'Density harus pada <b>suhu cairan saat sounding</b> (PER-11: density cairan pelaksanaan sounding, MT/KL). Bila laboratorium memberi density pada suhu acuan (mis. 15 °C), koreksi dulu ke suhu sounding (minyak nabati sekitar 0,00068 kg/L per °C). Bila kontrak memakai berat di udara, pakai density <i>in air</i> (sekitar 0,0011 kg/L lebih kecil dari density <i>in vacuo</i>).' },
  { t: 'Koefisien muai 0,0000348 atau 2α?', k: ['0 0000348', '0000348', '2 alfa', 'alfa', 'koefisien linier', 'ctsh', 'koefisien muai baja'],
    a: 'Isi koefisien sesuai <b>tabel kalibrasi tangki</b> (dokumen tera resminya), umumnya 0,0000348 per °C. Standar API MPMS 12.1.1 memakai 1 + 2αΔT (α baja ≈ 0,0000116), sehingga hasilnya bisa sedikit berbeda dari laporan surveyor yang memakai API. Bila Anda mengisi angka sekitar 0,0000116, SMARTS memberi peringatan karena itu koefisien linier.' },
  { t: 'Arti tanda *) di BA Pemeriksaan Fisik', k: ['bintang', 'tanda bintang', 'metode sounding', 'diisi dalam hal', 'catatan kaki', 'footnote'],
    a: 'Catatan "*) diisi dalam hal pemeriksaan dilakukan menggunakan metode sounding pada tangki" berasal dari format PER-11/BC/2023. Artinya bagian bertanda *), yaitu <b>Data Umum</b> dan <b>Hasil Sounding</b>, hanya diisi bila jumlah barang ditetapkan dengan sounding tangki. Bila memakai cara lain (mis. timbangan atau flowmeter), bagian itu dikosongkan. Di SMARTS selalu diisi karena pemeriksaannya memang memakai sounding.' },
  { t: 'Apa itu Lembar Lanjutan BA?', k: ['lembar lanjutan', 'lanjutan', 'halaman lanjutan', 'tangki kedua', 'tangki ke 2'],
    a: 'Halaman pertama BA Pemeriksaan Fisik hanya memuat <b>satu tangki</b>. Bila barang diambil dari lebih dari satu tangki, data tangki kedua dan seterusnya dicetak di <b>Lembar Lanjutan</b> (format PER-11/BC/2023, 2 tangki per halaman), dan Jumlah Barang di halaman pertama adalah total semua tangki. Tanda *) di judul lembar lanjutan bermakna sama: diisi bila memakai metode sounding.' },
  { t: 'Cara menyimpan sounding', k: ['simpan sounding', 'menyimpan', 'save', 'data tangki', 'nomor tangki'],
    a: 'Isi data di menu <b>Sounding</b>, lalu tekan <b>Simpan</b> di bilah hasil bawah. Lengkapi nomor tangki, waktu, dan petugas. Lokasi dan pengguna jasa boleh menyusul saat membuat Laporan BA. Data tangki (suhu kalibrasi, tinggi meja, koefisien) bisa disimpan agar sounding berikutnya cukup memilih tangki.' },
  { t: 'Membuat Laporan BA', k: ['ba', 'buat ba', 'laporan ba', 'berita acara', 'ba pfp', 'ba pcb', 'pemeriksaan fisik', 'buat laporan', 'peb'], s: 'ba',
    a: 'Buka <b>Laporan › Sounding › Lap. BA</b>, lalu ketuk <b>Buat Laporan BA</b>. Pilih sounding <b>awal</b> dan <b>akhir</b> untuk setiap tangki, isi data barang, nomor BA-PFP & BA-PCB, dasar dokumen (Form 3D, PEB, atau PIB), lalu <b>Simpan</b>. Satu laporan menghasilkan BA Pemeriksaan Fisik (format PER-11/BC/2023 Lampiran II huruf D) dan BA Pengambilan Contoh Barang (format PER-24/BC/2024 angka 3.7).' },
  { t: 'Tangki kosong di awal atau akhir', k: ['kosong', '0 mt', 'nol', 'tangki kosong', 'akhir kosong', 'awal kosong'],
    a: 'Pada pilihan sounding awal/akhir tersedia <b>Kosong (0 MT)</b>. Contoh: bila seluruh isi tangki dimuat, pilih sounding awal lalu akhir = Kosong. Hasil per tangki = awal − akhir dan tidak boleh negatif.' },
  { t: 'Lebih dari satu tangki', k: ['lebih dari satu', 'beberapa tangki', 'banyak tangki', 'tambah tangki', 'lembar lanjutan'],
    a: 'Tekan <b>Tambah Tangki</b> di form Laporan BA. Tangki pertama tercetak di halaman BA, tangki berikutnya otomatis di <b>Lembar Lanjutan</b> (2 tangki per halaman); Jumlah Barang adalah total semua tangki.' },
  { t: 'Nomor BA otomatis', k: ['nomor ba', 'nomor otomatis', 'nomor urut', 'format nomor', 'kbc'],
    a: 'Nomor BA-PFP dan BA-PCB diambil dari <b>register pusat</b> di server, satu urutan untuk semua petugas yang memakai format nomor kantor yang sama, dan <b>tidak bisa diubah</b>. Nomor terbit saat laporan disimpan. Bila offline, laporan tetap tersimpan dan bisa dicetak tanpa nomor dan QR; nomornya terbit otomatis setelah online, lalu cetak ulang. Format nomor dibentuk <b>otomatis</b> dari kode kantor (mis. <code>BA-PFP-1/KBC.xxxx/2026</code>) dan tidak bisa diubah. Bila kode kantor Anda belum ada, nomor diketik manual sampai kodenya ditambahkan lewat pembaruan aplikasi.' },
  { t: 'Pengingat data belum sinkron', k: ['pengingat', 'notifikasi', 'belum sinkron', 'belum terkirim', 'belum dapat nomor', 'menunggu nomor', 'ingatkan'],
    a: 'Bila ada sounding/laporan yang belum sampai ke server atau laporan yang belum mendapat nomor BA, aplikasi mengingatkan pada hari ke-<b>1, 3, dan 7</b>: kotak pengingat di menu Sounding dan Laporan, serta jendela saat aplikasi dibuka. Ketuk <b>Sinkronkan</b> saat ada internet. Notifikasi HP diaktifkan di <b>Setelan</b>; saat aplikasi tertutup, notifikasi hanya bisa muncul di Android (Chrome) bila SMARTS sudah dipasang. Di iPhone, pengingat muncul saat aplikasi dibuka.' },
  { t: 'Mencari laporan atau kode cek', k: ['cari', 'mencari', 'filter', 'filter tanggal', 'saring', 'pencarian', 'search', 'kode cek', 'kode dokumen', 'kode verifikasi'],
    a: 'Semua yang tampil di kartu pada tab <b>Laporan</b> bisa dicari: nomor BA, tangki, perusahaan, barang, sarana pengangkut, tanggal, jumlah, dan <b>kode cek</b> (dengan atau tanpa tanda hubung). Tombol di bawah kolom cari menyaring menurut tanggal: hari ini, 7 hari, bulan ini, atau rentang pilihan Anda. Kode cek muncul di kanan kartu setelah PDF dicetak saat online.' },
  { t: 'Laporan BA dihapus: nomornya bagaimana?', k: ['nomor batal', 'nomor hilang', 'nomor dihapus', 'nomor loncat', 'nomor lompat', 'pakai ulang nomor'],
    a: 'Nomor yang sudah terbit <b>tidak dipakai ulang</b>. Saat laporan dihapus, nomornya dicatat <b>BATAL</b> di register pusat beserta waktunya, sehingga urutan nomor tetap bisa dipertanggungjawabkan.' },
  { t: 'Status QR bila data diubah atau dihapus', k: ['status qr', 'qr dibatalkan', 'qr tidak berlaku', 'dibatalkan', 'tidak berlaku', 'qr lama', 'versi terbaru', 'qr diubah'],
    a: 'QR yang sudah terbit tidak dihapus, tetapi statusnya diperbarui: <br>• <b>Data diubah</b>: QR lama tampil oranye "Dokumen sudah DIUBAH, versi ini tidak berlaku" beserta tanggal perubahannya. Setelah dicetak ulang, halaman itu menautkan ke <b>versi terbaru</b>.<br>• <b>Data dihapus</b>: QR tampil merah "Dokumen DIBATALKAN, tidak berlaku".<br>Bila perangkat offline, perubahan status dikirim otomatis saat online.' },
  { t: 'Nomor instruksi pemeriksaan', k: ['instruksi', 'instruksi pemeriksaan', 'nomor instruksi'],
    a: 'Kolom <b>Nomor Instruksi Pemeriksaan</b> di bagian BA-PCB bersifat <b>opsional</b>. Bila kosong, BA mencetak "-" sesuai kebiasaan; bila diisi, nomornya tercetak pada kalimat "Berdasarkan instruksi pemeriksaan nomor: …".' },
  { t: 'Jumlah contoh barang', k: ['jumlah contoh', 'berapa ml', 'botol', 'ml', 'mililiter', 'dikemas dalam'],
    a: 'Menurut petunjuk pengisian BAP (PER-11/BC/2023), jumlah contoh barang ditulis dalam <b>mililiter (ml)</b>, misalnya "1 botol @ 1.000 ml". Teks yang sama dipakai di BA-PCB: "Yang selanjutnya dikemas dalam …". PER-24/BC/2024 mensyaratkan contoh cairan <b>minimal 250 mL</b> untuk uji laboratorium.', s: 'sampling' },
  { t: 'Form 3D, PEB, atau PIB', k: ['form 3d', '3d', 'dokumen form', 'peb', 'pib', 'dasar dokumen'],
    a: 'Di bagian BA-PCB pilih <b>Dasar Dokumen</b>: Form 3D, PEB, atau PIB, lalu isi nomornya. Di PDF tercetak "atas PIB/PEB/dokumen form 3d nomor …" dan dua yang tidak dipakai dicoret. Umumnya Form 3D, karena pemeriksaan dilakukan sebelum PEB diajukan. Aplikasi mengingatkan bila nomor Form 3D tampak kurang dari 23 karakter.' },
  { t: 'Cara sampling yang representatif',
    k: ['sampling', 'representatif', 'mewakili', 'ambil contoh', 'pengambilan contoh', 'ambil sampling', 'cara sampling', 'per 24', 'cpo', 'contoh barang'],
    s: 'sampling',
    a: 'Menurut <b>PER-24/BC/2024</b> Lampiran huruf D (minyak &amp; lemak nabati): perhatikan K3, keterwakilan, kecukupan jumlah (min. 250 mL), dan cuaca. Homogenkan dulu bila berlapis. Untuk tangki: barang homogen diambil di <b>5 titik</b> (1 atas, 3 tengah, 1 bawah) berurutan atas → tengah → bawah dengan volume sama, lalu dicampur. Barang tidak homogen diambil setiap <b>30 cm</b> dari permukaan sampai dasar.' },
  { t: 'Titik pengambilan contoh di tangki', k: ['titik sampling', 'sampling point', 'atas tengah bawah', 'top middle bottom', 'kedalaman', 'berapa titik', '5 titik', 'lima titik'], s: 'sampling',
    a: 'Barang homogen: <b>atas</b> 1× (1/10 kedalaman di bawah permukaan), <b>tengah</b> 3× (setengah tinggi cairan), <b>bawah</b> 1× (1/10 tinggi cairan dari dasar). Di bagian <b>Pengambilan contoh barang</b> ada kalkulator: isi tinggi cairan, kedalaman tiap titik langsung dihitung (otomatis terisi dari tinggi terkoreksi di Kalkulator).' },
  { t: 'Barang tidak homogen atau berlapis', k: ['tidak homogen', 'berlapis', 'lapisan', 'dua fase', 'endapan', 'homogen', 'pemanasan', 'aduk'], s: 'sampling',
    a: 'Homogenkan dulu dengan pengadukan dan/atau pemanasan bila memungkinkan. Bila tetap berlapis, ambil contoh setiap <b>minimal 30 cm</b> dari permukaan sampai dasar, dan setiap <b>minimal 10 cm</b> pada lapisan yang berbeda. Volume tiap pengambilan sama, semuanya dicampur menjadi satu contoh.' },
  { t: 'Sampling dari pipa atau flexitank', k: ['pipa', 'pipa penyalur', 'pemompaan', 'flexitank', 'flexibag', 'isotank', 'tangki mobil', 'horizontal'], s: 'sampling',
    a: '<b>Pipa</b>: setelah flow rate dan tekanan stabil, ambil dengan jeda waktu dan volume yang sama, minimal 1 L (≤20 ton), 5 L (>20–50 ton), atau 10 L (>50–500 ton). <b>Flexitank</b>: saat pemuatan lewat pipa khusus 30 cm, minimal 5 L. <b>Tangki mobil/horizontal/isotank</b>: cara 5 titik atau tiap 30 cm seperti tangki vertikal.' },
  { t: 'Setelah sampling: arsip, label, segel',
    k: ['label', 'label contoh', 'segel', 'tanda pengaman', 'arsip', 'dibagi dua', 'wadah', 'menyimpan contoh', 'simpan contoh', 'laboratorium', 'blbc'],
    s: 'sampling',
    a: 'Contoh dari setiap tangki <b>dibagi dua</b>: satu untuk <b>arsip</b> petugas, satu lagi dicampur dengan tangki lain yang karakternya sama untuk uji lab. Masukkan ke wadah bersih, kering, tertutup rapat, beri <b>label</b> (no./tgl. permohonan, nama barang, bentuk/warna/bau, perusahaan, dokumen, pemohon) dan <b>segel</b>, simpan jauh dari cahaya dan perubahan suhu, lalu buat BA Pengambilan Contoh Barang.' },
  { t: 'Bagaimana QR verifikasi bekerja?', k: ['qr', 'qr code', 'kode qr', 'verifikasi', 'keaslian', 'asli', 'palsu', 'scan', 'pindai'],
    a: 'Saat dokumen dicetak (login & online), salinan datanya didaftarkan ke server dengan <b>kode acak</b>. Siapa pun yang memindai QR, <b>tanpa akun</b>, akan melihat <b>"Terdaftar di SMARTS, data cocok"</b> beserta isi dokumen dari server. Artinya dokumen dibuat dengan SMARTS dan isinya belum diubah; <b>bukan</b> pengesahan dan bukan pengganti cap atau stempel. Dokumen resmi bila ditandatangani pejabat yang berwenang. Kode yang tidak terdaftar tampil <b>"Dokumen TIDAK terdaftar"</b>. Kode juga tercetak di samping QR untuk diketik manual.' },
  { t: 'QR tertulis "Belum diverifikasi server"', k: ['belum diverifikasi', 'offline qr', 'qr offline', 'cetak offline'],
    a: 'Dokumen dicetak saat offline atau belum login, jadi QR hanya berisi data tanpa pendaftaran di server. <b>Cetak ulang saat online</b> agar mendapat QR verifikasi. Bila data sounding tidak berubah, cetak ulang memakai kode yang sama.' },
  { t: 'Cetak, unduh, atau kirim PDF', k: ['cetak', 'print', 'pdf', 'unduh', 'download', 'bagikan', 'kirim', 'whatsapp', 'share'],
    a: 'Di tab <b>Laporan</b>, ketuk tombol PDF pada sounding (Laporan Hitung), laporan BA, atau laporan berat muatan. Muncul pilihan <b>Buka</b> (dari situ bisa dicetak), <b>Bagikan</b> (WhatsApp, Email, Drive…), dan <b>Unduh</b>.' },
  { t: 'PIN', ke: 'PIN', pegawai: true, k: ['pin', 'pin ba', 'ganti pin', 'ubah pin', 'lupa pin', 'buat pin', 'reset pin'],
    a: 'PIN 6 angka diminta saat <b>membuat, mengubah, dan menghapus laporan BA</b>; mencetak tidak perlu PIN. Laporan berat muatan tidak memakai PIN. Akun baru membuat PIN setelah login pertama. PIN berlaku di semua perangkat dengan akun yang sama. Ganti di <b>Setelan › PIN</b>. Lupa PIN: ketuk <b>Lupa PIN?</b> lalu masukkan password akun (butuh internet). Salah 5 kali: terkunci 5 menit.' },
  { t: 'Mengubah atau menghapus data', k: ['edit', 'ubah', 'hapus', 'perbaiki', 'perbaikan', 'koreksi data', 'salah input', 'duplikat'],
    a: 'Di tab <b>Laporan</b>, setiap sounding, survei, dan laporan punya tombol ubah dan hapus. Bila dokumennya sudah punya QR, QR lama otomatis berstatus <b>diubah</b> (atau <b>dibatalkan</b> bila dihapus) dan cetak ulang menerbitkan kode baru. Nomor BA tidak berubah saat laporan diedit.', s: 'perbaikan' },
  { t: 'Isian hilang saat pindah halaman?', k: ['hilang', 'draf', 'draft', 'pindah halaman', 'lanjutkan', 'belum selesai', 'tersimpan sebagian'],
    a: 'Tidak lagi. Isian Kalkulator, Laporan BA, dan form Data Master tersimpan otomatis sebagai <b>draf</b>. Kembali ke halaman yang sama untuk melanjutkan; di daftar Laporan muncul pilihan <b>Lanjutkan</b> atau <b>Buang</b>. Tombol <b>Batal</b> membuang draf.' },
  { t: 'Bisa dipakai offline? Sinkron antar HP?', k: ['offline', 'tanpa internet', 'sinkron', 'sync', 'cloud', 'hp lain', 'beberapa perangkat'],
    a: 'Ya. Semua data disimpan di HP sehingga aplikasi bisa dipakai <b>tanpa sinyal</b>. Saat online dan login, perubahan dikirim ke cloud dan muncul di perangkat lain dengan akun yang sama. Yang butuh internet: login pertama kali dan pendaftaran QR verifikasi.' },
  { t: 'Login, lupa/ganti password, email verifikasi', ke: 'Ganti password', k: [
    'login', 'masuk', 'password', 'kata sandi', 'lupa', 'ganti password', 'ubah password', 'daftar', 'akun', 'email verifikasi', 'kode verifikasi',
    'gmail', 'google', 'kemenkeu', 'email dinas', 'umum', 'pegawai', 'jenis akun',
  ],
    a: 'Saat mendaftar pilih <b>Pegawai</b> (wajib email dinas @kemenkeu.go.id, semua fitur terbuka) atau <b>Umum</b> (email apa saja, tanpa NIP, hanya Kalkulator, Panduan, dan Latihan). Akun Umum juga bisa daftar dan masuk <b>dengan Google</b>, tanpa kode. Bila memakai email dan password, setelah daftar masukkan <b>kode 6 angka</b> yang dikirim ke email itu (pengirim smarts.noreply@gmail.com; cek juga folder Spam dan tab Lainnya/Other). Lupa password: di layar Masuk, isi email lalu ketuk <b>Lupa password?</b>, kemudian buat password baru dengan kode dari email. Ganti password: <b>Setelan › Akun &amp; Sinkronisasi › Ganti password</b> (butuh internet). Password minimal 8 karakter dengan <b>huruf besar, huruf kecil, angka, dan simbol</b>.' },
  { t: 'Keluar dari semua perangkat, HP hilang', ke: 'Perangkat & sesi', k: ['logout', 'keluar', 'semua perangkat', 'semua device', 'hp hilang', 'dicuri', 'perangkat', 'sesi', 'device'],
    a: 'Buka <b>Setelan › Akun &amp; Sinkronisasi › Perangkat &amp; sesi</b>, isi password akun, lalu ketuk <b>Keluar dari semua</b>. Matikan pilihan <b>Keluar juga dari perangkat ini</b> bila hanya ingin mengeluarkan perangkat lain. Perangkat yang offline keluar saat tersambung internet. Bila HP hilang, ganti password juga.' },
  { t: 'Kunci aplikasi', k: ['kunci aplikasi', 'terkunci', 'kunci layar', 'aplikasi terkunci'],
    a: 'Di <b>Setelan › PIN</b>, pilih <b>1, 5, atau 15 menit</b> pada Kunci aplikasi. Bila aplikasi ditinggalkan lebih lama dari itu, PIN diminta untuk membukanya. Berlaku per perangkat.' },
  { t: 'Memasang aplikasi di HP', ke: 'Pasang Aplikasi', k: ['install', 'pasang', 'instal', 'layar utama', 'home screen', 'iphone', 'android', 'unduh aplikasi'],
    a: 'Buka <b>Setelan › Aplikasi › Pasang Aplikasi</b>, juga bila ajakan di Kalkulator sudah telanjur ditutup. Cara lewat browser:<br><b>Android (Chrome)</b>: menu ⋮ › <b>Instal aplikasi</b> / Tambahkan ke layar utama.<br><b>iPhone (Safari)</b>: tombol Bagikan › <b>Tambahkan ke Layar Utama</b>.<br>Alamat: <b>smarts.run</b>.' },
  { t: 'Tampilan kecil / harus di-zoom', k: ['kecil', 'zoom', 'tidak penuh', 'mengecil', 'situs desktop', 'desktop site', 'tampilan', 'geser'],
    a: 'Biasanya karena Chrome memakai <b>Situs desktop</b>. Buka Chrome › menu ⋮ › hilangkan centang <b>Situs desktop</b>, lalu buka ulang aplikasi. SMARTS juga mencoba menyesuaikan otomatis.' },
  { t: 'Cadangan data', k: ['cadangan', 'backup', 'pulihkan', 'restore', 'pindah hp', 'csv', 'excel', 'ekspor'],
    a: 'Di <b>Setelan › Cadangan Data</b>: <b>Cadangkan</b> membuat file yang bisa dikunci dengan password (bacaan DraftVision bisa ikut: angka, video, dan Excel, dengan password yang sama), <b>Pulihkan</b> memasukkannya kembali, dan <b>Ekspor ke Excel</b> membuat file .xlsx dari data dan tanggal yang Anda pilih. Bila login, data juga tersimpan di cloud.' },
  { t: 'Menambah pegawai, perusahaan, tangki', k: ['master', 'pegawai', 'petugas', 'perusahaan', 'pengguna jasa', 'tambah data', 'saksi', 'kantor'],
    a: 'Buka tab <b>Laporan</b> › <b>Data Master</b>, pilih jenis data (Petugas BC, Tangki, Kapal, Perusahaan, Pengguna Jasa), lalu tekan tombol <b>Tambah</b> di bawah. Data kantor sudah tetap dan diperbarui lewat pembaruan aplikasi. Profil Anda ada di <b>Setelan › Akun</b>; nama dan NIP-nya terikat ke akun dan tidak bisa diubah.' },
  { t: 'Peraturan rujukan format BA', ke: 'Peraturan Rujukan', k: ['peraturan', 'dasar hukum', 'per 11', 'per-11', 'per 24', 'per-24', 'pmk', 'lampiran', 'format ba'],
    a: '• <b>BA Pemeriksaan Fisik sebelum PEB dalam bentuk curah</b>: PER-11/BC/2023 (perubahan PER-08/BC/2020) Lampiran II huruf D.<br>• <b>BA Pengambilan Contoh Barang</b> dan <b>tata cara sampling</b>: PER-24/BC/2024, format BA di Lampiran angka 3.7, sampling minyak nabati di Lampiran huruf D.<br>• Ekspor kelapa sawit: PMK 22/PMK.04/2019. Ekspor umum: PMK 155/PMK.04/2022 dan PER-9/BC/2023.<br>Naskahnya ada di <b>Setelan › Info › Peraturan Rujukan</b>.' },
  { t: 'Jenis Barang di BA', k: ['jenis barang', 'nama barang', 'produk', 'identifikasi'],
    a: 'Format BAP curah di lampiran tidak memuat baris Jenis Barang, tetapi PER-08/BC/2020 Pasal 13 (diubah dengan PER-11/BC/2023) menyebut hasil pemeriksaan meliputi jumlah dan identifikasi barang. Baris ini bisa dinyalakan/dimatikan di <b>Setelan › Aplikasi › Format Laporan</b>.' },
  { t: 'Kesalahan yang sering terjadi', k: ['kesalahan', 'kesalahan umum', 'sering salah', 'hasil salah', 'keliru', 'salah hitung', 'sepele', 'dihindari'], s: 'keliru',
    a: 'Yang paling sering: bacaan pita meleset, tinggi meja ukur terlewat, tabel kalibrasi milik tangki lain, dan density 15 °C dipakai untuk cairan panas. Salah 1 cm pada tangki berdiameter 20 m saja sudah hampir 3 ton. Daftar lengkap beserta cara menghindarinya ada di Panduan.' },
  { t: 'Keselamatan kerja di atas tangki', k: ['keselamatan', 'kecelakaan', 'kecelakaan kerja', 'k3', 'apd', 'bahaya', 'gas', 'uap', 'petir', 'listrik statis', 'jatuh'], s: 'keliru',
    a: 'Berdiri membelakangi angin saat membuka lubang ukur, pegang pagar dengan kedua tangan, dan jangan naik saat hujan atau petir. <b>Jangan pernah masuk ke tangki</b> tanpa izin kerja ruang terbatas. Di area mudah terbakar, tinggalkan HP biasa dan catat bacaan di kertas. Ikuti prosedur K3 terminal.' },
  { t: 'Arti ikon awan di kanan atas', k: ['ikon awan', 'awan', 'ikon kanan atas', 'status koneksi', 'tanda online', 'tertahan', 'mengirim'],
    a: 'Awan bercentang: online dan data sudah terkirim. Awan berpanah: perubahan sedang dikirim. Awan bertanda seru: pengiriman tertahan. Sinyal dicoret: offline, data tersimpan di HP dan dikirim saat online. Ketuk ikonnya untuk membaca keterangannya.' },
  { t: 'Mode gelap', k: ['gelap', 'dark', 'terang', 'tema', 'warna'],
    a: 'Ketuk ikon bulan atau matahari di kanan atas. Agar mengikuti HP, pilih Otomatis di <b>Setelan › Aplikasi › Tampilan</b>.' },
];

// Kata kunci tambahan saat tampilan berbahasa Inggris/Cina: [judul entri KB, Inggris, Cina]. Judulnya sendiri juga ikut dicari.
const KATA = [
  ['Cara memakai aplikasi ini, langkah demi langkah', 'step by step,how to use,use this app,this app,tutorial,getting started,workflow,where to start', '怎么用,如何使用,使用方法,步骤,教程,这个应用,流程'],
  ['Beda akun Pegawai dan akun Umum', 'general account,official account,employee account,work account,account type,public account', '普通账户,员工账户,公务账户,账户类型'],
  ['Sounding tangki kapal (ballast, bahan bakar)', 'ship,vessel,ballast,ballast water,fuel,bunker,trim,list', '船,船舶,压载水,压载,燃油,纵倾,横倾'],
  ['Mengukur ullage (ruang kosong)', 'ullage,empty space,reference height,outage', '空高,空距,基准高度'],
  ['Mengurangi air di dasar tangki', 'free water,water at the bottom,water paste', '游离水,罐底水,试水膏'],
  ['Tangki beratap apung (floating roof)', 'floating roof,roof weight,critical zone', '浮顶,浮顶罐,浮顶重量,临界区'],
  ['Menghitung minyak bumi (VCF dan BSW)', 'petroleum,vcf,bsw,astm,diesel,gasoline,crude oil', '石油,原油,柴油,汽油,体积修正系数'],
  ['Menghitung draft survey (curah padat)', 'draft survey,dry bulk,coal,fertilizer,quarter mean,displacement', '水尺计重,固体散货,煤炭,化肥,吃水,排水量'],
  ['Konstanta kapal minus atau hasil draft survey ditolak', 'constant,negative,rejected,impossible,twisted,lightship', '常数,负数,被拒绝,不可能,空船重量'],
  ['Menyimpan data kapal dan tabel hidrostatik', 'ship data,hydrostatic table,save ship,lbp,tpc,lcf,mtc', '船舶数据,静水力表,保存船舶'],
  ['Tabel hidrostatik kapal berbeda bentuk atau nama kolomnya', 'column names,moulded,extreme,lcb,kmt,tkm,lcf sign,tpi,long ton,deadweight scale,loading manual', '栏名,型吃水,漂心符号,长吨,载重标尺,稳心'],
  ['Membaca tabel tangki kapal dengan kolom trim', 'ship tank table,ballast table,trim column,heel,heel correction,sounding pipe,sounding table,capacity table', '船舱容积表,压载舱表,纵倾栏,横倾修正,测深管'],
  ['LCF di buku kapal diukur dari AP', 'lcf from ap,aft perpendicular,lcf midship', '从 ap,漂心,尾垂线'],
  ['Membaca draft saat berombak', 'wave,waves,swell,rough water', '波浪,浪,涌浪'],
  ['Cara mengukur density air', 'water density,hydrometer,sea water,fresh water', '水密度,密度计,比重计,海水,淡水'],
  ['Menyalin berat ballast dan bahan bakar', 'copy weights,previous survey,ship tank total', '复制重量,上次计重,船舱合计'],
  ['Menyimpan tabel kalibrasi dari Excel atau CSV', 'calibration table,import table,paste table,volume column', '罐容表,导入表格,粘贴表格,容积栏'],
  ['Menyimpan tabel koreksi trim tangki kapal', 'trim correction table,heel correction,ship tank correction', '纵倾修正表,横倾修正,船舱修正'],
  ['Kode pemulihan dan kunci data', 'recovery code,data key,encryption,eight words,locked data', '恢复码,数据密钥,加密,数据锁'],
  ['Mencoba SMARTS tanpa daftar', 'try,without signing up,trial,demo', '试用,免注册,演示'],
  ['Memilih tangki tersimpan atau menambah tangki', 'saved tank,new tank,choose tank,select tank,tank number', '已保存储罐,新储罐,选择储罐,罐号'],
  ['Data Master berubah', 'sync button,update from master data,latest data', '同步按钮,最新数据'],
  ['Mencari pembaruan atau versi aplikasi', 'version,update,updates,update history,what s new,new features', '版本,更新,新功能'],
  ['Mengganti bahasa', 'language,change language,indonesian,english,chinese', '语言,更改语言,中文,英文,印尼语'],
  ['Melapor masalah atau memberi saran', 'report,report bug,bug,feedback,suggestion,contact,developer', '报告,反馈,建议,联系,开发者'],
  ['Menghapus akun', 'delete account,close account,remove account', '删除账户,注销'],
  ['Apakah SMARTS aplikasi resmi?', 'official,official app,djbc,who made,developer', '官方,官方应用,谁开发'],
  ['Apa itu sounding?', 'sounding,gauging,gauge tape,dip', '检尺,量油尺,液位测量'],
  ['Latihan dengan data contoh', 'practice,sample data,example,beginner,first time,training', '练习,示例,新手,第一次'],
  ['Latihan soal untuk ujian', 'exam,certification,quiz,practice questions,test,full cases', '考试,认证,题目,测验,案例'],
  ['Daftar periksa lapangan', 'checklist,preparation,equipment,tools,before sounding', '清单,准备,工具'],
  ['Titik ribuan saat mengetik angka', 'thousands separator,typing numbers,comma,dot', '千位,分隔符,小数点,逗号'],
  ['Simplo, duplo, triplo itu apa?', 'simplo,duplo,triplo,three times,average', '三次,平均'],
  ['Selisih bacaan lebih dari 3 mm, bagaimana?', 'difference,3 mm,warning,yellow,measure again', '相差,警告,黄,重新测量'],
  ['Kenapa tombol Simpan tidak bisa ditekan?', 'cannot save,save button,red,blocked,error', '无法保存,不能保存,红,错误'],
  ['Tinggi meja ukur dan tinggi terkoreksi', 'datum plate,corrected height,datum', '基准板,修正后高度'],
  ['Beda metode Interpolasi dan Fraksi', 'interpolation,fraction,method,fraction table,v1,v2', '插值,小数表,方法'],
  ['Suhu kalibrasi, koefisien muai, faktor koreksi', 'calibration temperature,expansion coefficient,correction factor', '标定温度,膨胀系数,修正系数'],
  ['Density cairan', 'density,mt kl', '密度'],
  ['Bagaimana rumus perhitungannya?', 'formula,calculation,how to calculate,kgm,volume,final result', '公式,怎么算,如何计算,体积'],
  ['Aturan pembulatan', 'rounding,rounded,decimal,decimals,api mpms,standard', '舍入,小数位,标准,四舍五入'],
  ['Density harus pada suhu berapa?', 'density temperature,density 15,in air,in vacuo,laboratory density', '密度温度,实验室密度,空气中,真空'],
  ['Koefisien muai 0,0000348 atau 2α?', 'linear coefficient,ctsh,steel coefficient,0 0000348', '线膨胀,0 0000348'],
  ['Arti tanda *) di BA Pemeriksaan Fisik', 'asterisk,star,footnote', '星号,注释'],
  ['Apa itu Lembar Lanjutan BA?', 'continuation sheet,continuation,second tank', '续页,第二个储罐'],
  ['Cara menyimpan sounding', 'save sounding,how to save,tank data', '保存检尺,如何保存'],
  ['Membuat Laporan BA', 'ba,ba report,create ba,create report,physical inspection,berita acara,peb', 'ba,创建报告,实物查验,ba 报告,创建 ba'],
  ['Tangki kosong di awal atau akhir', 'empty,empty tank,0 mt,zero', '空罐,空'],
  ['Lebih dari satu tangki', 'more than one,several tanks,multiple tanks,add tank', '多个储罐,多于一个,添加储罐'],
  ['Nomor BA otomatis', 'ba number,automatic number,number format,kbc', '编号,自动编号,ba 编号'],
  ['Pengingat data belum sinkron', 'reminder,notification,not synced,not sent', '提醒,通知,未同步,未发送'],
  ['Mencari laporan atau kode cek', 'search,find,check code,verification code', '搜索,查找,核验码'],
  ['Laporan BA dihapus: nomornya bagaimana?', 'deleted number,void number,missing number,reuse number', '作废编号,编号删除,编号丢失'],
  ['Status QR bila data diubah atau dihapus', 'qr status,cancelled,not valid,old qr,latest version', '二维码状态,作废,无效,最新版本'],
  ['Nomor instruksi pemeriksaan', 'instruction,inspection instruction', '查验指令,指令'],
  ['Jumlah contoh barang', 'sample quantity,bottle,ml,milliliter,how many ml', '样品数量,瓶,毫升'],
  ['Form 3D, PEB, atau PIB', 'form 3d,3d,peb,pib,basis document', 'form 3d,3d,peb,pib,依据文件'],
  ['Cara sampling yang representatif', 'sampling,representative,take samples,per 24,cpo', '取样,代表性,如何取样'],
  ['Titik pengambilan contoh di tangki', 'sampling point,sampling points,top middle bottom,5 points,depth', '取样点,几点,深度'],
  ['Barang tidak homogen atau berlapis', 'homogeneous,non homogeneous,layered,layers,stir,heating', '均质,非均质,分层,搅拌,加热'],
  ['Sampling dari pipa atau flexitank', 'pipe,pumping,flexitank,flexibag,isotank,tank truck', '管道,液袋,罐车,集装罐'],
  ['Setelah sampling: arsip, label, segel', 'label,seal,archive,container,laboratory,blbc', '标签,封志,存档,容器,实验室'],
  ['Bagaimana QR verifikasi bekerja?', 'qr,qr code,verification,authentic,genuine,fake,scan', '二维码,核验,真伪,扫描'],
  ['QR tertulis "Belum diverifikasi server"', 'not verified,offline qr,printed offline', '未经核验,离线打印,离线二维码'],
  ['Cetak, unduh, atau kirim PDF', 'print,pdf,download,share,send,whatsapp', '打印,下载,分享,发送'],
  ['PIN', 'pin,change pin,forgot pin,create pin,reset pin', 'pin,忘记 pin,更改 pin'],
  ['Mengubah atau menghapus data', 'edit,change data,delete,duplicate,wrong input', '修改,删除,复制'],
  ['Isian hilang saat pindah halaman?', 'lost,draft,resume,unfinished', '草稿,丢失,继续填写'],
  ['Bisa dipakai offline? Sinkron antar HP?', 'offline,without internet,sync,cloud,other phone', '离线,无网络,同步,云端'],
  ['Login, lupa/ganti password, email verifikasi', 'login,sign in,sign up,password,forgot password,change password,account,verification email', '登录,注册,密码,忘记密码,账户,邮件'],
  ['Keluar dari semua perangkat, HP hilang', 'sign out,logout,all devices,lost phone,stolen,device,session', '退出,所有设备,手机丢失,设备'],
  ['Kunci aplikasi', 'app lock,lock,locked', '应用锁,锁定'],
  ['Memasang aplikasi di HP', 'install,home screen,iphone,android', '安装,主屏幕'],
  ['Tampilan kecil / harus di-zoom', 'small,zoom,desktop site,display', '太小,过小,缩放,桌面版'],
  ['Cadangan data', 'backup,back up,restore,csv,excel,export,new phone', '备份,恢复,导出,换手机'],
  ['Menambah pegawai, perusahaan, tangki', 'master,officer,company,service user,add data,office,witness', '主数据,添加,关员,公司,海关'],
  ['Peraturan rujukan format BA', 'regulation,legal basis,per 11,per 24,pmk,annex', '法规,法律依据,附件'],
  ['Jenis Barang di BA', 'type of goods,goods name,product', '货物种类,货物名称'],
  ['Kesalahan yang sering terjadi', 'mistake,mistakes,common mistakes,wrong result,error in result,avoid', '错误,常见错误,结果错误,避免'],
  ['Keselamatan kerja di atas tangki', 'safety,accident,accidents,hazard,gas,vapour,vapor,static,lightning,fall', '安全,事故,危险,气体,静电,雷'],
  ['Arti ikon awan di kanan atas', 'cloud,cloud icon,status icon,online icon,top right', '云,云图标,状态图标,右上角'],
  ['Mode gelap', 'dark,dark mode,light,theme', '深色,浅色,主题'],
];

const SARAN_AWAL = [
  'Cara memakai aplikasi ini, langkah demi langkah', 'Apa itu sounding?', 'Menghitung draft survey (curah padat)',
  'Beda metode Interpolasi dan Fraksi', 'Membuat Laporan BA', 'Cara sampling yang representatif', 'Bagaimana QR verifikasi bekerja?',
]
  .map((t) => KB.findIndex((e) => e.t === t)).filter((i) => i >= 0);

// kata sehari-hari → bentuk baku, agar "gimana bikin BA" sama dengan "bagaimana buat BA"
const SINONIM = { bikin: 'buat', membuat: 'buat', bikinin: 'buat', gimana: 'bagaimana', gmn: 'bagaimana', gk: 'tidak', gak: 'tidak', nggak: 'tidak',
  ga: 'tidak', tdk: 'tidak', kode: 'kode', qrcode: 'qr', instal: 'install', hp: 'hp', sandi: 'password', densitas: 'density', sampel: 'sampling',
  sample: 'sampling', sampelnya: 'sampling',
  pake: 'pakai', make: 'pakai', gunain: 'menggunakan', gunakan: 'menggunakan', caranya: 'cara', aplikasinya: 'aplikasi', app: 'aplikasi',
  apps: 'aplikasi', apk: 'aplikasi', utk: 'untuk', yg: 'yang', dgn: 'dengan', nyimpen: 'menyimpan', simpen: 'simpan', ngitung: 'hitung',
  menghitung: 'hitung', ngapus: 'hapus', nyetak: 'cetak', print: 'cetak', mencetak: 'cetak', ngeprint: 'cetak', solar: 'bahan bakar',
  minyaknya: 'minyak' };
const norm = (s) => ` ${String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ').trim()
  .split(' ').map((w) => SINONIM[w] || w).join(' ')} `;
const KBN = KB.map((e) => {
  const x = KATA.find((b) => b[0] === e.t) || [e.t, '', ''];
  const daftar = (s) => s.split(',').filter(Boolean).map(norm);
  return { ...e, kn: e.k.map(norm), tn: norm(e.t), en: daftar(x[1]), zh: daftar(x[2]).map((k) => k.trim()) };
});

/** Cari jawaban paling cocok. Mengembalikan [{e, skor}] terurut. */
export function cari(tanya) {
  const q = norm(tanya);
  const kata = q.trim().split(' ').filter((w) => w.length > 2);
  return KBN.map((e) => {
    let skor = 0;
    for (const k of e.kn) {
      if (q.includes(k)) skor += k.trim().includes(' ') ? 3 : 2;
    }
    for (const w of kata) if (e.tn.includes(` ${w} `)) skor += 0.5;
    // bahasa lain: kata kunci Indonesia tetap berlaku. Bahasa Cina tidak memakai spasi, jadi dicocokkan tanpa batas kata.
    if (bahasa() === 'en') {
      for (const k of e.en) if (q.includes(k)) skor += k.trim().includes(' ') ? 3 : 2;
      const judul = norm(tr(e.t));
      for (const w of kata) if (judul.includes(` ${w} `)) skor += 0.5;
    } else if (bahasa() === 'zh') {
      for (const k of e.zh) if (q.includes(k)) skor += k.length > 2 ? 3 : 2;
    }
    return { e, skor };
  }).filter((x) => x.skor >= 2).sort((a, b) => b.skor - a.skor);
}

/** Tidak ada jawaban pasti: topik yang judul atau isinya memuat kata-kata pertanyaan, untuk ditawarkan. */
const ABAI = new Set(
  'yang untuk dengan dari pada atau dan ini itu apa apakah bagaimana kenapa mengapa saya anda bisa tidak cara jelaskan tolong mohon ada the how what can this that with for and please does'.split(' ')
);
function dekat(tanya) {
  const kata = norm(tanya).trim().split(' ').filter((w) => w.length > 2 && !ABAI.has(w));
  if (!kata.length) return [];
  return KB.map((e, i) => {
    const judul = norm(`${e.t} ${tr(e.t)} ${e.k.join(' ')}`);
    const isi = norm(`${e.a} ${tr(e.a)}`.replace(/<[^>]+>/g, ' '));
    return { i, n: kata.reduce((n, w) => n + (judul.includes(w) ? 2 : isi.includes(` ${w}`) ? 1 : 0), 0) };
  }).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 4).map((x) => x.i);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const chip = (i) => `<button type="button" class="ast-chip" data-q="${i}">${esc(KB[i].t)}</button>`;
/** Tiga saran pertama; sisanya dibuka lewat tombol, bukan digeser ke samping (dulu saran yang tersembunyi tidak ketahuan). */
const isiSaran = (l) => l.slice(0, 3).map(chip).join('') + (l.length > 3 ? `<button type="button" class="ast-chip ast-lain" data-lain="${l.slice(3)}">Topik lainnya</button>` : '');

export function htmlAsisten() {
  return `<section class="card ast" id="asisten">
    <div class="ast-head">
      <img src="icons/logo.svg" alt="" class="ast-ava">
      <div><b>Asisten SMARTS</b><div class="tiny muted">Tanya soal sounding, draft survey, dan aplikasi ini · bisa offline</div></div>
      <button type="button" class="icon-btn ast-hapus" id="astHapus" aria-label="Bersihkan percakapan" title="Bersihkan percakapan"
        hidden><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M9 6.5V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path
          d="M6 6.5l.8 12.1A2.5 2.5 0 0 0 9.3 21h5.4a2.5 2.5 0 0 0 2.5-2.4L18 6.5"/></svg></button>
    </div>
    <div class="ast-log" id="astLog" aria-live="polite">
      <div class="ast-msg bot">Halo! Ketik pertanyaan Anda, misalnya <i>"cara pakai aplikasi"</i> atau <i>"QR verifikasi"</i>, atau pilih topik di bawah.</div>
    </div>
    <div class="ast-saran" id="astSaran">${isiSaran(SARAN_AWAL)}</div>
    <form class="ast-form" id="astForm" autocomplete="off">
      <input class="input" id="astIn" placeholder="Tulis pertanyaan…" enterkeyhint="send" aria-label="Pertanyaan untuk asisten">
      <button class="btn" type="submit" aria-label="Kirim"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </form>
  </section>`;
}

export function pasangAsisten(root = document, bukaBagian = () => {}) {
  const log = root.querySelector('#astLog');
  const saran = root.querySelector('#astSaran');
  const form = root.querySelector('#astForm');
  const inp = root.querySelector('#astIn');
  if (!log) return;
  const hapus = root.querySelector('#astHapus');
  const awal = log.innerHTML;
  let putaran = 0; // jawaban yang masih "mengetik" saat percakapan dibersihkan tidak boleh muncul lagi
  hapus.addEventListener('click', () => {
    putaran++;
    log.innerHTML = awal;
    saran.innerHTML = isiSaran(SARAN_AWAL);
    inp.value = '';
    hapus.hidden = true;
  });
  const tambah = (cls, html) => {
    const d = document.createElement('div');
    d.className = `ast-msg ${cls}`;
    d.innerHTML = html;
    log.appendChild(d);
    return d;
  };
  /** Percakapan digulir di dalam kotaknya; jawaban panjang dibaca dari pertanyaannya. Di ujung kotak, gulir berlanjut ke halaman. */
  const kePertanyaan = (tanya) => {
    log.scrollTo({ top: tanya.offsetTop - 8, behavior: 'smooth' });
    form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const jawab = (teks, idx = null) => {
    hapus.hidden = false;
    const ini = putaran;
    const tanya = tambah('user', esc(teks));
    const mengetik = tambah('bot ketik', '<span></span><span></span><span></span>');
    kePertanyaan(tanya);
    const hasil = idx !== null ? [{ e: KBN[idx] }] : cari(teks);
    setTimeout(async () => {
      // istilah baru dimuat bila pertanyaannya tidak terjawab
      const istilah = hasil.length ? [] : await import('./istilah.js').then((m) => m.cariIstilah(teks, 4), () => []);
      if (ini !== putaran) return;
      mengetik.remove();
      if (!hasil.length) {
        const topik = dekat(teks);
        if (istilah.length) {
          tambah('bot', `<span>Saya belum punya jawaban untuk itu, tetapi istilah ini mungkin yang Anda cari:</span><br><span class="ast-ist"
            data-tetap>${istilah.map((x) =>
            `<button type="button" class="ist" data-ist="${x.id}">${esc(x.nama)}</button>`).join('')}</span>`);
        } else {
          tambah('bot', topik.length ? 'Saya belum menemukan jawaban yang pas. Mungkin salah satu topik di bawah ini yang Anda maksud?'
            : 'Maaf, saya belum menemukan jawabannya. Coba kata lain (mis. <i>density</i>, <i>nomor BA</i>, <i>offline</i>), pilih topik di bawah, atau baca bagian Panduan.');
        }
        saran.innerHTML = isiSaran(topik.length ? topik : SARAN_AWAL);
        kePertanyaan(tanya);
        return;
      }
      const e = hasil[0].e;
      tambah('bot', `<b>${esc(e.t)}</b><br><span>${e.a}</span>${e.s
        ? `<br><a href="#pd-${e.s}" class="ast-link" data-buka="${e.s}">Baca selengkapnya di Panduan ›</a>`
        : ''}${e.ke ? `<br><button type="button" class="ke-tombol" data-tuju="${esc(e.ke)}"${e.pegawai ? ' data-pegawai' : ''}>Buka di Setelan ›</button>` : ''}`);
      kePertanyaan(tanya);
      const lain = hasil.slice(1, 4).map((x) => KBN.indexOf(x.e));
      saran.innerHTML = isiSaran(lain.length ? lain : SARAN_AWAL.filter((i) => KBN[i] !== e));
    }, 380);
  };
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const t = inp.value.trim();
    if (!t) return;
    inp.value = '';
    jawab(t);
  });
  saran.addEventListener('click', (ev) => {
    const lagi = ev.target.closest('[data-lain]');
    if (lagi) {
      const n = saran.children.length - 1;
      lagi.outerHTML = lagi.dataset.lain.split(',').map(chip).join('');
      saran.children[n].focus({ preventScroll: true });
      return;
    }
    const b = ev.target.closest('[data-q]');
    if (b) jawab(KB[+b.dataset.q].t, +b.dataset.q);
  });
  log.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-buka]');
    if (!a) return;
    ev.preventDefault();
    bukaBagian(a.dataset.buka, { behavior: 'smooth' });
  });
}
