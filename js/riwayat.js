// Riwayat pembaruan (Setelan › Info › Riwayat Pembaruan), terbaru di atas.
// WAJIB: setiap rilis (naik versi di app.js & sw.js) tambahkan satu entri di paling atas, berisi apa saja yang
// berubah, ditambahkan, atau bug yang diperbaiki, dengan bahasa yang mudah dipahami petugas.
// Terjemahannya di riwayat-en.js dan riwayat-zh.js (kunci = nomor versi, jumlah poin harus sama). Tambahkan juga di sana
// setiap rilis; versi yang belum diterjemahkan tampil dalam Bahasa Indonesia.

export const RIWAYAT = [
  { v: '5.48.2', tgl: '2027-01-02', poin: [
    "Video \"Belajar draft survey dari nol\" di menu Belajar › Panduan sekarang terdiri dari lima bagian (46 menit) yang diputar berurutan, jadi bisa dipelajari sedikit demi sedikit.",
  ] },
  { v: '5.48.1', tgl: '2027-01-02', poin: [
    "DraftVision: tanda yang salah bisa langsung dipilih dengan menyentuh labelnya di gambar, lalu dihapus, tanpa menghapus tanda lain yang dibuat sesudahnya.",
  ] },
  { v: '5.48.0', tgl: '2027-01-02', poin: [
    "Cadangkan Data: pilihannya dibuat lebih jelas, dan bagian DraftVision dipisah. Bila diberi password, Excel dan video ikut terkunci dengan password yang sama (paling sedikit 12 karakter). Di Windows, file ZIP yang terkunci mungkin perlu dibuka dengan 7-Zip atau WinRAR.",
    "Sounding dan Draft Survey: peringatan angka yang janggal sekarang menyebut kisaran wajarnya dari berapa sampai berapa, dibulatkan kasar. Petugas tetap perlu membaca ulang tabelnya.",
    "Menyinkronkan data: gambar baru, empat potong logo SMARTS berganti bentuk menjadi kapal, ikan, paus, dan lainnya selama menunggu.",
    "DraftVision: layar pertama muat satu halaman di kebanyakan HP, dan ada petunjuk bergerak untuk menandai angka di gambar.",
    "DraftVision: video hasil bisa digeser ke detik mana pun, angka bacaannya lebih sering muncul, dan garisnya mengikuti lengkung angka di lambung.",
    "DraftVision: bacaan yang tidak ikut dihitung sekarang juga tidak masuk rata-rata di video hasil, jadi angkanya sama dengan hasil akhir dan Excel. Bila videonya terlalu singkat, sebabnya ditulis di tingkat kepercayaan.",
  ] },
  { v: '5.47.2', tgl: '2027-01-02', poin: [
    "Sounding: peringatan volume tabel yang tidak sejalan dengan sounding lama sekarang menyebut kisaran wajarnya, misalnya sekitar 792.000 sampai 808.000 L, bukan satu angka yang pasti.",
  ] },
  { v: '5.47.1', tgl: '2027-01-02', poin: [
    "Sounding: peringatan volume tabel yang tidak sejalan dengan sounding lama tidak lagi menyebut volume yang seharusnya, supaya petugas membaca ulang tabelnya.",
    "Sounding: perkiraan di peringatan volume fraksi, selisih dua baris tabel, dan berat atap apung sekarang dibulatkan.",
  ] },
  { v: '5.47.0', tgl: '2027-01-02', poin: [
    "Sounding: suhu cairan minus sekarang bisa diisi, misalnya untuk LPG atau amonia dingin. Petugas harus mencentang dulu bahwa suhunya memang minus; sebelum itu hasilnya belum bisa disimpan. Di iPhone dan iPad ada tombol ± di kolom suhunya.",
    "Draft Survey: peringatan displacement tidak lagi muncul dua kali dengan angka yang berbeda. Kisaran wajarnya dibulatkan, dan SMARTS tidak lagi menyebut angka yang seharusnya dari survei lain, supaya petugas membaca ulang tabel kapalnya.",
    "Laporan Berat Muatan: peringatan konstanta kapal yang besar sekarang menyebut asal angkanya, yaitu displacement bersih dikurangi lightship.",
    "Draft Survey: petunjuk draft moulded dan koreksi list dibuat lebih pendek dan jelas.",
  ] },
  { v: '5.46.0', tgl: '2027-01-02', poin: [
    "Gambar Kapal: bila kapal miring, kapal juga digambar besar dari belakang, lengkap dengan sisi kiri dan kanan, panah, dan beda dalamnya. Di PDF Draft Survey juga ada.",
    "Bandingkan Jumlah: tampilan baru dengan batang untuk kedua angka dan selisihnya di tengah, serta pilihan MT dan KGM di sebelah isian.",
    "Seandainya salah baca sedikit: tiap kemungkinan punya kotaknya sendiri, jadi lebih mudah dibaca di HP.",
    "DraftVision: gambar garis air saat akun diperiksa, dan kartu beta tester kini terlihat di atas tombolnya.",
  ] },
  { v: '5.45.0', tgl: '2027-01-02', poin: [
    "Draft Survey: displacement, TPC, LCF, LBP, dan lightship yang janggal diperingatkan sejak diisi, lengkap dengan angka wajarnya. Bila kapalnya pernah disurvei, peringatannya menyebut survei mana yang berbeda.",
    "Laporan Berat Muatan: bila displacement kedua survei tidak cocok, SMARTS memberi dua saran, yaitu angka akhir bila yang awal benar dan angka awal bila yang akhir benar.",
    "Sounding dan Draft Survey: kolom yang perlu diperiksa berwarna kuning, dan yang tidak mungkin berwarna merah.",
    "Sounding: pemeriksaan baru untuk tinggi, volume tabel, density, suhu, atap apung, dan air bebas, juga dibandingkan dengan sounding sebelumnya di tangki yang sama.",
    "Laporan: tombol mata untuk melihat laporan, dan tombol Buat Laporan langsung di kartu sounding. Batal saat mengubah data kini kembali ke Laporan.",
    "Lembar Contoh berganti nama menjadi Pengambilan Contoh, dan kalimat di Bandingkan Jumlah lebih jelas.",
    "Perbaikan: gambar kapal tidak lagi tampak tenggelam, tombol MT dan KGM bergeser dengan benar, dan Catat Ombak tidak terbuka sendiri saat titik diganti koma.",
  ] },
  { v: '5.44.0', tgl: '2027-01-02', poin: [
    "Draft Survey: gambar kapal yang sama dengan di laporan kini tampil di bawah Langkah 4 begitu isiannya cukup. Trim, miring, ballast, air tawar, dan bahan bakar ikut digambar. Hitungannya tidak berubah.",
    "Cek Kode: kode laporan contoh yang belum dikenal versi SMARTS di perangkat kini diberi pesan untuk memperbarui SMARTS, bukan disebut kemungkinan palsu.",
  ] },
  { v: '5.43.0', tgl: '2027-01-02', poin: [
    "Setelan: Cadangkan kini juga bisa memuat Draft Video, yaitu angka, file Excel, dan videonya. Bila Excel atau video ikut, hasilnya satu file ZIP yang bisa dipulihkan lewat Pulihkan. Password hanya mengunci data SMARTS dan angkanya, bukan Excel dan video.",
    "Setelan: di HP, bila file cadangan perlu waktu lama untuk disiapkan, muncul tombol Simpan File supaya tetap bisa disimpan.",
    "Nama kapal dan perusahaan kini diketik atau dipilih dari daftar yang sama di Sounding, Draft Survey, dan DraftVision.",
    "DraftVision (beta tester): layar pertama lebih rapi, dengan langkah 1 sampai 3, syarat video yang jelas, dan satu tombol ke bacaan tersimpan di Laporan. Layar hasil kini menampilkan waktu video yang berjalan.",
    "DraftVision (beta tester): waktu pengambilan memakai kalender SMARTS, dan angka yang minus, terlalu besar, terlalu kecil, atau salah titik dan koma langsung diberi tahu.",
    "DraftVision (beta tester): bila garis air tidak jelas, layar menyebut di detik berapa garis airnya hilang dan, bila bisa, angka mana yang sebaiknya ditandai.",
  ] },
  { v: '5.42.0', tgl: '2027-01-02', poin: [
    "Gambar tangki dan kapal di laporan kini mengikuti semua isian. Tangki menampilkan air bebas di dasar, BSW, atap apung, ullage, dan koreksi trim. Kapal menampilkan trim, miring, lengkung badan kapal, ballast, air tawar, dan bahan bakar. Berlaku di PDF Laporan Hitung, Laporan Berat Kapal, Laporan Berat Muatan, dan Cek Kode.",
    "Gambar tangki di kalkulator Sounding ikut menampilkan air bebas, BSW, atap apung, dan tangki kapal yang miring begitu kolomnya diisi.",
    "Contoh Laporan Jadi lebih lengkap: 38 contoh, masing-masing dengan gambar bergerak yang bisa dibuka tanpa membuka PDF.",
    "Form Laporan BA menggambar isi tangki awal dan akhir sesuai sounding yang dipilih.",
  ] },
  { v: '5.41.3', tgl: '2027-01-02', poin: [
    "Menu Laporan: pilihan jenis laporan di Sounding dan Draft Survey kini berupa kotak berikon dengan ukuran yang sama seperti di Data Master.",
    "Di Laporan › Draft Survey, Lap. Berat Kapal dan Lap. Berat Muatan sekarang bernama Berat Kapal dan Berat Muatan. Isi laporannya tidak berubah.",
  ] },
  { v: '5.41.2', tgl: '2027-01-02', poin: [
    "Draft Survey: beta tester DraftVision kini bisa mengetuk Baca dari video langsung di bawah isian draft dan di Catat Ombak. Catatan ombak dan isian tetap ada setelah DraftVision ditutup, dan hasilnya tetap diketik sendiri.",
  ] },
  { v: '5.41.1', tgl: '2027-01-02', poin: [
    "Halaman Masuk dan Daftar sekarang memberi tahu bila jaringan yang dipakai, misalnya internet kantor, mungkin memblokir proses masuk, lengkap dengan saran memakai data seluler.",
    "Bila hanya layanan Google yang terblokir, aplikasi tidak lagi menulis bahwa internet Anda mati.",
    "Saran saat pemeriksaan reCAPTCHA gagal dibuat lebih sederhana: coba jaringan lain, misalnya data seluler.",
  ] },
  { v: '5.41.0', tgl: '2027-01-02', poin: [
    "Semua kolom angka sekarang membacakan ulang titik dan koma di bawah kolomnya, termasuk jarak angka draft, koreksi trim, dan Data Master.",
    "LCF, trim, heel, dan jarak angka draft memakai papan ketik angka, dengan tombol ± untuk nilai minus.",
    "Tanggal dan jam dipilih lewat kalender SMARTS sendiri, dengan tombol Sekarang dan jam 24 jam.",
    "Rincian Perhitungan: Lightship punya penjelasan sendiri, dan pengaruh salah baca tampil di kotak terpisah supaya tidak dikira hasil atau kesalahan.",
    "PDF Laporan Berat Kapal: gambarnya mengikuti survei. Tongkang berbeda dari kapal biasa, dan makin banyak muatannya, makin dalam kapalnya di air.",
    "PDF Laporan Hitung: ada gambar tangki darat atau tangki kapal dengan tinggi isinya, termasuk bila diukur dengan ullage.",
    "Kartu Laporan Berat Kapal dan Berat Muatan menampilkan nama perusahaan dulu, baru barangnya.",
  ] },
  { v: '5.40.0', tgl: '2027-01-02', poin: [
    "DraftVision Beta: semua bacaan draft dari video kini ada di Laporan, Draft Survey, Draft Video. Kartunya memuat tanggal, kapal, perusahaan, hasil bacaan, letak draft, dan lama video, lengkap dengan tombol lihat, bagikan, unduh, ubah, dan hapus.",
    "DraftVision Beta: nama kapal, perusahaan, dan waktu pengambilan bisa dicatat di setiap bacaan. Kapal bisa dipilih dari data yang sudah ada, waktunya terisi sendiri dan bisa diubah. Ketiganya hanya tersimpan di perangkat dan tidak dikirim ke pengembang.",
    "DraftVision Beta: satu tombol unduh dengan pilihan Video atau Excel, sambutan muat dalam satu layar, grafik dan rinciannya lebih rapi, dan kembali ke aplikasi tanpa memuat ulang.",
    "Kartu di Laporan lebih ringkas, ruang kosong di atas nama perusahaan dihilangkan, dan judul tab Laporan disingkat menjadi Lap.",
  ] },
  { v: '5.39.2', tgl: '2027-01-01', poin: [
    "Letak draft di DraftVision dipilih dengan menyentuh titik di gambar kapal, di sisi kiri atau kanan haluan, tengah, dan buritan.",
    "Kartu DraftVision di Draft Survey menampilkan contoh hasil, dengan tombol Kirim video dan Ikut menguji.",
    "Petunjuk tombol pengecil menu di laptop langsung ikut berganti saat bahasa diganti.",
  ] },
  { v: '5.39.1', tgl: '2027-01-01', poin: [
    "DraftVision terbuka di dalam aplikasi, tidak lagi di tab baru, dan tombol Kembali pulang ke halaman sebelumnya.",
    "Bacaan DraftVision yang disimpan kini terlihat di Laporan, Data Master, Draft dari Video.",
    "Layar kirim dan tandai DraftVision lebih ringkas. Draft menurut pengirim tidak lagi ditanyakan, karena hasilnya hanya dari video.",
    "Angka tinggi air sebelumnya terlihat lagi turun di garis air, cukup satu angka.",
    "Cek Kode Dokumen menawarkan pembaruan bila SMARTS di perangkat masih versi lama, dan ada tombol email untuk yang ingin ikut menguji DraftVision.",
  ] },
  { v: '5.39.0', tgl: '2027-01-01', poin: [
    "DraftVision Beta: membaca draft dari video, sementara dibuka untuk beberapa akun Pegawai yang menjadi beta tester. Video dikirim dulu, angkanya ditandai, lalu hasilnya terbuka. Hasilnya masih diuji, jadi draft yang dipakai tetap bacaan petugas.",
    "Beta tester mendapat kartu bernomor yang bisa dibagikan. QR di kartunya membuka halaman Cek Kode untuk memeriksa kartu itu asli dan masih berlaku.",
    "Kebijakan Privasi ditambah penjelasan tentang data beta tester DraftVision.",
  ] },
  { v: '5.38.27', tgl: '2027-01-01', poin: [
    "Kirim Video Draft dan Kebijakan Privasi: penjelasan pemakaian video lebih singkat. Videonya hanya dipakai untuk mengembangkan dan menguji DraftVision.",
  ] },
  { v: '5.38.26', tgl: '2027-01-01', poin: [
    "Kirim Video Draft: kalimat persetujuan lebih singkat dan jelas.",
  ] },
  { v: '5.38.25', tgl: '2027-01-01', poin: [
    "Kirim Video Draft: penjelasan tentang pemakaian video lebih singkat.",
  ] },
  { v: '5.38.24', tgl: '2027-01-01', poin: [
    "Semua akun Pegawai wajib melengkapi nama, NIP, dan kantor sebelum memakai aplikasi, di perangkat mana pun. Akun lama yang datanya belum lengkap ditanya sekali, dan data lainnya tidak berubah.",
    "Halaman Data Petugas lebih ringkas di HP dan laptop. Kolom yang belum benar langsung ditandai merah, dan ada tombol Keluar / ganti akun bila salah masuk akun.",
  ] },
  { v: '5.38.23', tgl: '2027-01-01', poin: [
    "Akun Pegawai baru yang memulihkan file cadangan tetap diminta melengkapi nama, NIP, jabatan, dan kantor sebelum memakai aplikasi. Isian dari cadangan sudah terisi, jadi cukup diperiksa dan dilengkapi.",
  ] },
  { v: '5.38.22', tgl: '2027-01-01', poin: [
    "Tombol nyala dan mati di Setelan, form simpan, dan Laporan BA tampil lebih rapi, dengan bentuk yang sama di Android, iPhone, dan laptop.",
  ] },
  { v: '5.38.21', tgl: '2027-01-01', poin: [
    "Di laptop, tombol Tampilan di Kalkulator Sounding dan Draft Survey kini juga punya pilihan Ringkas: gambar tetap ada, petunjuk disembunyikan. Pilihan di laptop tidak mengubah pilihan di HP.",
    "Aplikasi yang sudah terpasang di laptop tidak lagi diminta memasang saat jendelanya layar penuh.",
    "Mengetuk nama Anda di menu samping selalu membuka Setelan bagian Akun.",
    "Setelan › Info di laptop: tautan versi web Kebijakan Privasi kini di tengah halaman.",
  ] },
  { v: '5.38.20', tgl: '2027-01-01', poin: [
    "Halaman Kirim Video: kalimat persetujuan lebih singkat. Penjelasan pemakaian videonya sekarang tampil di atas kotak centang.",
  ] },
  { v: '5.38.19', tgl: '2026-12-31', poin: [
    "Kalkulator Sounding dan Draft Survey di HP: di bawah pilihan Lengkap, Ringkas, dan Polos kini ada satu kalimat yang menjelaskan apa yang tampil, jadi bedanya langsung terlihat.",
    "Tampilan Ringkas memuat satu baris biru dengan tautan Alur laporan. Tampilan Polos tetap tanpa kotak biru.",
  ] },
  { v: '5.38.18', tgl: '2026-12-31', poin: [
    "Di HP, pilihan Lengkap, Ringkas, dan Polos sekarang langsung terlihat di atas Kalkulator Sounding dan Draft Survey, jadi mudah berganti dan kembali.",
    "Di tampilan Lengkap, kotak biru di atas kalkulator menjelaskan bahwa isian itu untuk satu kali ukur, dan laporan perlu diisi sebelum dan sesudah muat atau bongkar. Ada tautan ke alurnya.",
    "Tombol Lipat di atas kalkulator (HP) melipat semua langkah sekaligus, lalu berubah menjadi Buka.",
    "Tombol tanda tanya ditambahkan di LBP, Lightship, Density tabel, LCF, Density air, air ballast, bahan bakar, dan kolom lain yang ada istilahnya, di Draft Survey dan Sounding.",
    "Kepanjangan SMARTS di Setelan, Info sekarang terbagi rapi menjadi dua baris.",
  ] },
  { v: '5.38.17', tgl: '2026-12-31', poin: [
    "Bagian atas Kalkulator Sounding dan Draft Survey di HP sekarang seragam dan lebih rapi. Petunjuk dinyalakan atau dimatikan lewat sakelar Petunjuk pengisian yang selalu ada di tempat yang sama, juga saat memakai tampilan Polos.",
    "Saat petunjuk menyala, Langkah 1 memuat penjelasan singkat cara mulai dan tautan Lihat alur sampai laporan, kini juga di Sounding.",
    "Kolom suhu di Sounding tidak lagi keluar dari kartunya di HP berlayar kecil dengan bahasa Inggris.",
  ] },
  { v: '5.38.16', tgl: '2026-12-30', poin: [
    "Di menu Laporan pada HP, tombol di setiap kartu (Laporan Hitung, contoh barang, ubah, dan hapus) sedikit lebih besar supaya tidak mudah salah ketuk. Tombol status koneksi dan tema di kanan atas juga lebih mudah disentuh.",
    "Saat memasang SMARTS lewat Chrome di Android, jendela pemasangannya bisa menampilkan empat gambar isi aplikasi: sounding tangki, draft survey, laporan, dan latihan.",
  ] },
  { v: '5.38.15', tgl: '2026-12-30', poin: [
    "Menu Belajar: berpindah ke Istilah dan Latihan kini mulus, tidak lagi bergetar saat pertama kali dibuka. Data Master di menu Laporan juga.",
  ] },
  { v: '5.38.14', tgl: '2026-12-30', poin: [
    "Halaman Kirim Video Draft: bila videonya lebih dari satu, tiap video diberi urutan dan jumlahnya, misalnya Video 1 dari 2.",
  ] },
  { v: '5.38.13', tgl: '2026-12-30', poin: [
    "Kirim Video: ukuran satu video kini paling besar 500 MB. Video yang lebih besar diberi saran untuk dipotong sampai sekitar 60 detik.",
  ] },
  { v: '5.38.12', tgl: '2026-12-30', poin: [
    "Kirim Video: draft yang diketik dibacakan ulang di bawah kolomnya dalam meter dan sentimeter. Bila tampaknya sentimeter, milimeter, atau salah titik, pilihan angka yang benar tinggal diketuk.",
    "Kirim Video: video yang terlalu besar atau sudah ada di daftar kini diberi alasan tepat di bawah tombol Tambah video.",
  ] },
  { v: '5.38.11', tgl: '2026-12-30', poin: [
    "Halaman Kirim Video: isian draft cukup diisi angkanya karena satuan meter sudah tertulis di kanan, keterangannya lebih singkat, dan tautan Buka SMARTS ada di baris sendiri.",
  ] },
  { v: '5.38.10', tgl: '2026-12-30', poin: [
    "Menu Panduan di bagian bawah kini bernama Belajar, isinya tetap Panduan, Istilah, dan Latihan.",
    "Penjelasan aplikasi di Setelan bagian Info dibuat lebih singkat dan mencakup semua laporan dan berita acara.",
  ] },
  { v: '5.38.9', tgl: '2026-12-29', poin: [
    "Halaman Kirim Video Draft: tiap video kini bisa disertai draft yang terbaca dan dari mana angkanya dibaca. Tidak wajib, dan hanya dipakai sebagai pembanding saat menguji DraftVision.",
  ] },
  { v: '5.38.8', tgl: '2026-12-29', poin: [
    "Draft Survey, Langkah 4: kolom density air kini bernama Permukaan, Setengah draft, dan Dasar kapal, supaya jelas sedalam apa airnya diambil. Dasar kapal berarti sedalam draft, bukan dasar laut.",
  ] },
  { v: '5.38.7', tgl: '2026-12-29', poin: [
    "Latihan dan Istilah dalam bahasa Inggris dan Mandarin: istilah dan ejaannya kini sama dengan yang tertulis di layar, misalnya sebutan meja ukur, tinggi acuan, dan tinggi terkoreksi.",
  ] },
  { v: '5.38.6', tgl: '2026-12-29', poin: [
    "Titik ukur di tengah lambung kini ditulis Tengah kapal di Draft Survey, supaya tidak tertukar dengan titik tengah cairan di Sounding. Bahasa Inggrisnya Midship.",
    "Istilah bahasa Mandarin diseragamkan untuk akun, kode cek dokumen, kode dari email, dan tabel tangki.",
    "Angka di soal latihan, istilah, dan contoh buku kapal berbahasa Inggris dan Mandarin kini memakai koma desimal seperti di kalkulator.",
  ] },
  { v: '5.38.5', tgl: '2026-12-29', poin: [
    "Bantuan Suhu Cairan kini lebih jelas: yang tidak boleh berselisih lebih dari 5 °C adalah bacaan atas, tengah, dan bawah.",
    "Bahasa Inggris dan Mandarin: istilah dan ejaan di teks bantuan diseragamkan, misalnya sebutan tabel kalibrasi, lubang ukur, dan bandul.",
  ] },
  { v: '5.38.4', tgl: '2026-12-29', poin: [
    "Penjelasan LCF di Draft Survey tidak lagi membingungkan. Pilih arah plus yang sama dengan buku kapal, lalu ketik angka dan tandanya apa adanya. Letaknya kini ditulis dengan kata, misalnya 4 m di depan tengah kapal.",
    "Panduan, istilah, contoh tabel kapal, dan soal latihan tidak lagi menyuruh membalik tanda LCF, karena SMARTS sudah menyesuaikannya sendiri.",
    "Istilah: 13 istilah baru dari isian Sounding dan Draft Survey, misalnya V1 dan V2, sisa mm, letak angka draft, dan pengurang.",
    "Istilah: 12 penjelasan diperjelas, antara lain koreksi tangki, tabel per trim, dan density.",
  ] },
  { v: '5.38.3', tgl: '2026-12-29', poin: [
    "Sounding tangki kapal: tombol pilihan Isi Tangki kini menyimpan kata yang sama di semua bahasa, dan Draft Survey mengenali isi tangki berbahasa Mandarin, jadi ballast dan bahan bakar masuk ke kolom pengurangnya.",
  ] },
  { v: '5.38.2', tgl: '2026-12-29', poin: [
    "Bahasa Inggris dan Mandarin: penanda survei Awal dan Akhir di Draft Survey kini sama dengan sebutan di tombol dan Panduan.",
    "Bahasa Inggris dan Mandarin: semua angka ditulis dengan format yang sama seperti di layar, misalnya 1.000 untuk seribu dan 0,0011 untuk desimal.",
    "Bahasa Inggris dan Mandarin: pesan kolom yang belum diisi saat menyimpan sounding kini menyebut nama kolomnya dengan benar.",
    "Laporan BA: gambar tangki di form kini bertulisan Sounding awal dan Sounding akhir, dan kedua tangkinya sejajar.",
    "Bahasa Inggris dan Mandarin: jumlah laporan di Rekap Muatan dan beberapa teks lain yang masih berbahasa Indonesia kini diterjemahkan.",
  ] },
  { v: '5.38.1', tgl: '2026-12-29', poin: [
    "Bahasa Inggris dan Mandarin: contoh di kotak isian dirapikan. Contoh untuk isian yang tercetak di BA tetap berbahasa Indonesia.",
  ] },
  { v: '5.38.0', tgl: '2026-12-29', poin: [
    "Sounding: ada peringatan bila density tampaknya diketik dalam kg/m³, atau tinggi di tabel tangki tampaknya dalam cm, lengkap dengan angka yang seharusnya.",
    "Simpan Sounding: kolom yang masih kosong ditandai merah dan layar langsung menuju ke sana.",
    "Rekap Tangki Kapal bisa dibuka langsung setelah menyimpan sounding tangki kapal, dan dari Rekap Sounding. Bila isi tangkinya beberapa macam, PDF-nya menonjolkan jumlah muatan.",
    "Laporan Hitung minyak bumi menampilkan volume bersih pada 15 °C di kotak hasil.",
    "Muatan Sementara: bila displacement dua survei tidak sejalan, aplikasi menunjukkan survei yang perlu diperiksa dan tombolnya langsung menuju kolom Displacement.",
    "Bandingkan Jumlah memberi tahu bila satuan KGM dan MT mungkin tertukar.",
    "Peringatan konstanta kapal besar kini menjelaskan arti konstanta dan survei mana yang perlu diperiksa.",
    "Laporan Berat Kapal: tombol cetaknya kini bertulisan PDF, dan draft rata-rata ditulis empat angka di belakang koma di semua tempat.",
    "Petunjuk tongkang kotak tanpa LCF dan MTC lebih jelas, dan gambar tangki di form Laporan BA kini bertulisan sebelum dan sesudah barang keluar.",
  ] },
  { v: '5.37.2', tgl: '2026-12-29', poin: [
    "Laporan BA, Lembar Contoh, dan Koreksi Trim dan Heel: kotak isian yang tadinya kosong kini punya contoh atau petunjuk singkat, sama seperti form lainnya.",
  ] },
  { v: '5.37.1', tgl: '2026-12-29', poin: [
    "Data Master: contoh angka di form Tangki dan Kapal kini seragam dengan Sounding dan Draft Survey. Suhu Kalibrasi dan Tinggi Meja sekarang punya contoh, dan jarak angka draft menampilkan 0 karena bila dikosongkan dihitung 0.",
  ] },
  { v: '5.37.0', tgl: '2026-12-29', poin: [
    "Ekspor ke Excel: lembar draft survey kini memuat trim, tebal pelat dasar, draft moulded, koreksi trim, dan displacement terkoreksi. Kolom baru ada di paling kanan, jadi letak kolom lama tetap.",
    "Laporan draft survey menyebut LCF diukur dari tengah kapal, plus ke buritan. Laporan sounding minyak bumi menyebut density pada 15 °C.",
    "Rekap Tangki Kapal menyebut dasar massanya, dan memberi tahu bila sebagian tangki dihitung di udara dan sebagian di ruang hampa.",
    "Muatan Sementara menjelaskan survei mana yang belum lengkap, dengan tombol Ubah Survei bila ada yang perlu diperiksa.",
    "Laporan Hitung mencetak tinggi air dari pasta air di samping volume air bebasnya. Form Laporan BA mengingatkan untuk melampirkan Laporan Hitung bila ada koreksi yang tidak dirinci di BA.",
    "Sounding: hasil akhir di Rincian Perhitungan ditahan selama masih ada isian yang kurang atau salah, sama seperti di bawah layar.",
    "Draft Survey: ada petunjuk untuk tongkang kotak yang tabelnya tidak memuat LCF dan MTC.",
    "Daftar sounding memakai pembulatan saat datanya disimpan, bukan setelan yang sekarang.",
    "Contoh Laporan Jadi bertambah lima: dua tangki beratap apung, kapal miring, tongkang kotak, dan survei antara. Panduan memuat rumus ullage, air bebas, atap apung, dan minyak bumi.",
  ] },
  { v: '5.36.1', tgl: '2026-12-29', poin: [
    "Cek Kode Dokumen: halaman tidak lagi bergeser saat laporan muncul.",
    "Latihan: label jenis soal lebih mudah dibaca di tema terang.",
    "Siapkan dan Peraturan Rujukan: urutan judul dirapikan untuk pembaca layar.",
    "Alamat smarts.run kini menutup akses kamera, mikrofon, dan lokasi, karena SMARTS tidak memerlukannya.",
  ] },
  { v: '5.36.0', tgl: '2026-12-29', poin: [
    "Survei antara di Draft Survey: saat menyimpan, pilih Antara untuk pembacaan di tengah muat atau bongkar.",
    "Tombol Muatan Sementara di kartu survei antara menampilkan muatan sejak survei awal dan tambahannya sejak survei sebelumnya, sampai survei akhir.",
    "Survei antara hanya catatan perkembangan. Berat muatan di laporan tetap dihitung dari survei awal dan akhir.",
  ] },
  { v: '5.35.0', tgl: '2026-12-29', poin: [
    "Sounding: bagian Atap tangkinya mengapung? kini punya animasi yang menunjukkan beda atap tetap dan atap apung, beserta cairan yang biasa memakainya.",
    "Contoh angka di kotak isian kini seragam di Sounding dan Draft Survey. Kolom ukur dan data tabel berisi contoh angka, termasuk enam bacaan draft dan tiga density air. Angka 0 berarti kolomnya boleh dikosongkan dan dihitung 0.",
  ] },
  { v: '5.34.0', tgl: '2026-12-29', poin: [
    "Panduan › Latihan: Paket Sounding bertambah dua kasus tangki beratap apung, menjadi 17.",
    "Tangki beratap apung: metanol, tabelnya belum memuat koreksi atap, jadi volume yang didesak atap dikurangkan.",
    "Atap apung, tabel sudah dikoreksi: minyak mentah, hanya selisih dengan density acuannya yang dihitung. Koreksinya bisa plus atau minus.",
    "Kedua kasus juga melatih cara memeriksa zona kritis. Soal lain yang belum selesai tetap bisa dilanjutkan.",
  ] },
  { v: '5.33.0', tgl: '2026-12-29', poin: [
    "Fitur baru Rekap Tangki Kapal di menu Laporan, bagian Sounding: tekan tombol bergambar kapal pada sounding tangki kapal, lalu semua tangki kapal itu dijumlahkan per isi dalam satu lembar.",
    "Yang tercentang lebih dulu adalah sounding di sekitar waktu yang sama, satu untuk tiap tangki. Centangnya bisa diubah, dan tangki yang dicentang dua kali tidak dijumlahkan.",
    "Rekapnya bisa dicetak ke PDF dengan tinggi, suhu, volume, density, dan massa tiap tangki. Rekap ini tanpa kode QR; Laporan Hitung tiap tangki tetap seperti biasa.",
  ] },
  { v: '5.32.0', tgl: '2026-12-29', poin: [
    "Kalkulator Sounding: koreksi atap apung untuk tangki darat yang atapnya mengapung. Di Langkah 3, buka Atap tangkinya mengapung? lalu isi berat atap dari dokumen tabel kalibrasi. Boleh dikosongkan.",
    "Bila tabelnya sudah memuat koreksi atap, pilih Sudah termasuk dan isi density acuannya, supaya hanya selisihnya yang dihitung.",
    "Berat atap bisa disimpan di Data Master, jadi terisi sendiri saat tangkinya dipilih. Koreksinya tercantum di Rincian Perhitungan, Laporan Hitung, dan file Excel.",
    "SMARTS mengingatkan bila cairannya rendah, karena atapnya mungkin masih berdiri di kakinya dan koreksinya tidak berlaku.",
    "Laporan Hitung yang isinya panjang dan dicetak saat offline: kode QR tidak lagi bisa menimpa nama penanda tangan.",
    "Hasil, laporan, dan kode QR yang sudah dibuat tidak berubah.",
  ] },
  { v: '5.31.0', tgl: '2026-12-29', poin: [
    "Di laptop dan komputer, isi layar tidak lagi bergeser saat jendela seperti Tampilan, Siapkan, atau Bantuan dibuka, dan saat berpindah menu.",
    "Menu kiri di laptop dibuka dan ditutup lebih halus. Ikonnya tetap di tempat, sedangkan tulisannya memudar.",
    "Kalkulator Draft Survey: koreksi list untuk kapal yang miring ke samping. Kolom TPC sisi kiri dan kanan muncul di Langkah 3 bila draft tengah kiri dan kanan berbeda 10 cm atau lebih. Boleh dikosongkan, dan hasil survei lama tidak berubah.",
    "Bila tabel hidrostatik kapal sudah tersimpan, TPC kedua sisi ikut terisi lewat tombol Isi dari tabel kapal, juga untuk tabel draft moulded.",
    "Koreksi list ikut tercantum di Rincian Perhitungan, Laporan Berat Kapal, Laporan Berat Muatan, Cek Kode, dan file Excel.",
  ] },
  { v: '5.30.1', tgl: '2026-12-29', poin: [
    "Sounding: bila tinggi cairan atau ullage baru diukur sekali, aplikasi mengingatkan untuk mengukur sekali lagi dan mengisinya di Duplo, supaya salah baca ketahuan. Pengingat muncul setelah isian lengkap, dan data tetap bisa disimpan.",
  ] },
  { v: '5.30.0', tgl: '2026-12-29', poin: [
    "Fitur baru Bandingkan Jumlah di Laporan BA dan Laporan Berat Muatan (tombol bergambar timbangan): ketik jumlah di dokumen dalam MT atau KGM, lalu selisih dan persennya langsung tampil.",
    "Laporan BA juga bisa dibandingkan dengan sounding tangki kapal sebelum dan sesudah muat. Pilihan soundingnya diisi menurut waktu dan bisa diubah.",
    "Selisihnya hanya tampil di layar. Laporan, PDF, dan kode QR tidak berubah.",
  ] },
  { v: '5.29.0', tgl: '2026-12-29', poin: [
    "Draft Survey: LCF bisa diketik seperti di buku kapal yang memakai plus ke depan. SMARTS membalik tandanya sendiri, dan mengingatkan bila arahnya tampak terbalik.",
    "Tabel tongkang yang hanya berisi draft, displacement, dan TPC sekarang bisa dipakai. LCF dan selisih MTC baru wajib diisi bila ada trim.",
    "Tabel kapal yang memakai draft moulded: isi tebal pelat dasar di Langkah 3 atau di Data Master, lalu SMARTS menunjukkan draft yang harus dibaca di tabel.",
    "Density air bisa diisi di tiga kedalaman, dan rata-ratanya dihitung otomatis.",
    "Sounding: air di dasar tangki cukup diisi tingginya dalam mm. Volumenya diambil dari tabel tangki yang tersimpan.",
    "Laporan dan kode QR yang sudah dibuat tetap berlaku dan angkanya tidak berubah.",
  ] },
  { v: '5.28.0', tgl: '2026-12-29', poin: [
    "Panduan › Latihan: Paket Sounding bertambah tiga kasus, menjadi 15. Yang baru: pipa kosong lalu penuh, minyak mentah berair, dan kapal tanker yang trim sekaligus miring.",
    "Panduan › Latihan: Paket Draft Survey bertambah empat kasus, menjadi 19. Yang baru: ballast di banyak tangki, angka tengah tidak terbaca (dicari dari freeboard), tabel yang memakai draft moulded, dan kapal miring ke samping.",
    "Paket Draft Survey: kasus Tongkang di sungai kini memakai rumus tongkang kotak (÷ 6), sama seperti pilihan Bentuk lambung di Data Kapal.",
    "Paket lengkap: muat ke tangki kapal kini dicocokkan dengan PEB, bukan PIB, dan bahan bakar serta air tawar di survei akhir berkurang sewajarnya. Soal yang belum selesai dimulai dari awal lagi; nilai terbaik tetap tersimpan.",
  ] },
  { v: '5.27.2', tgl: '2026-12-29', poin: [
    "Keamanan: semua halaman SMARTS kini menolak gaya tampilan yang disisipkan dari luar, sehingga layar lebih sulit dipalsukan. Tampilan dan cara memakainya tidak berubah.",
  ] },
  { v: '5.27.1', tgl: '2026-12-29', poin: [
    "Bagikan data: sekarang ada pertanyaan Siapa yang boleh membuka?, yaitu semua Pegawai yang punya kodenya atau hanya email tertentu. Kolom email baru muncul bila dipilih.",
    "Kode Data yang dibatasi email mengingatkan bahwa SMARTS tidak mengirim email, jadi kodenya tetap perlu Anda kirimkan ke penerima.",
    "Kirim sebagai file sekarang menjadi cara cadangan saat tidak ada internet, dengan peringatan bahwa file tidak terkunci dan tidak bisa ditarik kembali.",
    "File data yang dikirim sekarang berakhiran .txt supaya bisa dibagikan langsung dari HP. File .json yang lama tetap bisa dibuka di Terima Data.",
  ] },
  { v: '5.27.0', tgl: '2026-12-29', poin: [
    "Laporan dan Ekspor ke Excel: memilih rentang tanggal kini di satu kalender. Ketuk tanggal awal, lalu tanggal akhir.",
    "Titik kuning di kalender menandai tanggal yang ada datanya, dan di Laporan tombolnya langsung menyebut berapa data yang akan tampil.",
    "Kalendernya mengikuti bahasa aplikasi, dan minggunya dimulai hari Senin.",
  ] },
  { v: '5.26.1', tgl: '2026-12-29', poin: [
    "Urutan di Panduan › Latihan mengikuti urutan belajar: Pengetahuan, Hitungan, Draft Survey, lalu Campuran.",
    "Permainan Titik Sampling kini berada di sebelah Baca Pita, karena keduanya paling banyak tentang tangki. Skor yang sudah ada tidak berubah.",
  ] },
  { v: '5.26.0', tgl: '2026-12-29', poin: [
    "Sounding: lokasi sekarang boleh menyusul, sama seperti pengguna jasa. Laporan BA akan memintanya, mengusulkan isinya dari perusahaan pengguna jasa, lalu menyimpannya ke sounding awal dan akhir. Untuk tangki kapal, lokasi tetap wajib.",
    "Tulisan kecil diperbesar supaya lebih mudah dibaca di lapangan, terutama nama menu di bawah layar HP.",
    "Laporan: di HP, nama perusahaan tidak lagi terjepit di samping angka berat, dan nomor tangki tetap satu baris.",
    "Ukuran huruf dan warna yang hampir sama disatukan, sehingga semua menu tampak lebih seragam di mode terang dan gelap.",
  ] },
  { v: '5.25.6', tgl: '2026-12-29', poin: [
    "Draft Survey: pilihan Kapal biasa kini juga menampilkan rumus draft rata-ratanya, sama seperti pilihan Tongkang kotak.",
  ] },
  { v: '5.25.5', tgl: '2026-12-29', poin: [
    "Pindah menu lebih halus di HP: isi kalkulator tidak lagi bergeser sekejap sebelum Draft Survey terbuka.",
    "Mode gelap: tulisan pada pilihan yang aktif, misalnya Depan dan Belakang di Draft Survey, lebih jelas terbaca.",
    "Panduan dan Latihan: urutan judulnya dirapikan, sehingga lebih mudah diikuti dengan pembaca layar.",
    "Halaman Kebijakan Privasi memakai huruf yang sama dengan aplikasi.",
  ] },
  { v: '5.25.4', tgl: '2026-12-29', poin: [
    "Bahasa Mandarin: tulisan tombol Buat Kode di layar Bagikan data diperbaiki, sebelumnya terbaca sebagai kode pemulihan.",
  ] },
  { v: '5.25.3', tgl: '2026-12-29', poin: [
    "Panduan › Istilah: huruf A–Z di HP lebih besar dan mudah diketuk. Geser barisnya ke samping untuk melihat huruf berikutnya.",
    "Tombol ikon seperti ubah, bagikan, dan hapus di menu Laporan sedikit lebih besar.",
  ] },
  { v: '5.25.2', tgl: '2026-12-29', poin: [
    "Layar Bagikan data lebih rapi: data utama dan data terkait yang ikut terkirim menyatu dalam satu kartu. Ketuk kartunya untuk melihat nama kantor, perusahaan, petugas, dan data lain yang ikut dikirim.",
  ] },
  { v: '5.25.1', tgl: '2026-12-29', poin: [
    "Masuk dan Daftar: bila server menolak karena pemeriksaan reCAPTCHA gagal, aplikasi kini menjelaskan sebabnya dan cara mengatasinya, bukan pesan berbahasa Inggris.",
  ] },
  { v: '5.25.0', tgl: '2026-12-29', poin: [
    "Laporan: setelah mencetak, tombol Bagikan bisa mengirim PDF atau Data SMARTS. Data SMARTS berisi laporan beserta data terkaitnya, jadi rekan Anda tidak perlu mengetik ulang.",
    "Data Master: setiap petugas, tangki, kapal, perusahaan, pengguna jasa, dan jenis barang bisa dibagikan lewat ikon di sebelah Ubah.",
    "Kirim lewat kode 12 huruf, tautan, QR, atau file. Kode berlaku 7 hari, bisa dibatasi untuk email tertentu, dan bisa dihentikan.",
    "Terima Data di menu Laporan, Data Master: isinya ditampilkan dulu sebelum disimpan, dan data yang sudah ada tidak menjadi ganda.",
  ] },
  { v: '5.24.0', tgl: '2026-12-29', poin: [
    "Draft Survey: di Data Kapal ada pilihan Bentuk lambung. Pilih Tongkang kotak bila lebarnya sama dari ujung ke ujung, draft rata-ratanya dihitung (haluan + buritan + 4 × tengah) ÷ 6. Kapal biasa tetap ÷ 8, dan hasil data lama tidak berubah.",
    "Bentuk lambung ikut tersimpan di Data Master › Kapal. Dua survei dengan bentuk lambung berbeda tidak bisa dijadikan satu laporan.",
    "Laporan draft survey, halaman cek kode, dan ekspor Excel menyebut rumus draft rata-rata yang dipakai.",
  ] },
  { v: '5.23.9', tgl: '2026-12-29', poin: [
    "Setelan › Info: Cek Kode Dokumen sekarang paling atas, disusul Peraturan Rujukan, supaya yang dipakai untuk bekerja lebih cepat ditemukan.",
  ] },
  { v: '5.23.8', tgl: '2026-12-29', poin: [
    "Draft Survey: ajakan mengirim video diberi garis pemisah dan tulisan Di luar perhitungan, letaknya di bawah catatan hasil kalkulator.",
    "Halaman Kirim Video Draft menjelaskan apa itu DraftVision.",
  ] },
  { v: '5.23.7', tgl: '2026-12-29', poin: [
    "Halaman pertama tampil lebih cepat saat sinyal lemah, dan data internet yang dipakai sebelum masuk lebih sedikit. Menu lain disiapkan sesudah Anda masuk.",
  ] },
  { v: '5.23.6', tgl: '2026-12-29', poin: [
    "Halaman Kirim Video Draft lebih ringkas. Lama video 60 detik kini ditulis sebagai saran, karena video yang lebih pendek juga boleh dikirim.",
  ] },
  { v: '5.23.5', tgl: '2026-12-29', poin: [
    "Di Riwayat Pembaruan, tulisan versi 5.23.4 tidak lagi memuat tanda kode yang tidak seharusnya terlihat.",
  ] },
  { v: '5.23.4', tgl: '2026-12-29', poin: [
    "Halaman Kirim Video Draft lebih singkat: cukup pilih videonya dulu, pertanyaan lain baru muncul sesudahnya.",
    "Kalimat izin di halaman itu lebih mudah dipahami. Catatan dan kontak dilipat, dan boleh dikosongkan.",
  ] },
  { v: '5.23.3', tgl: '2026-12-29', poin: [
    "Halaman kirim video DraftVision dan Kebijakan Privasi menjelaskan lebih lengkap untuk apa video Anda dipakai: pengembangan, pengujian, pendaftaran hak kekayaan intelektual, dan keperluan komersial DraftVision kelak. Hak atas video tidak berpindah, dan videonya tidak dijual.",
  ] },
  { v: '5.23.2', tgl: '2026-12-29', poin: [
    "Di Draft Survey, gambar letak angka draft lebih mirip kapal sungguhan. Garis draft di depan FP dan di belakang AP kini penuh dari dasar kapal sampai atas, dan bergeser saat Belakang atau Depan dipilih.",
  ] },
  { v: '5.23.1', tgl: '2026-12-28', poin: [
    "Halaman kirim video DraftVision (smarts.run/kirim): rekam minimal 60 detik, supaya sedikitnya dua ombak utuh ikut terekam. Video yang lebih pendek tetap boleh dikirim.",
  ] },
  { v: '5.23.0', tgl: '2026-12-28', poin: [
    "Di bagian bawah Kalkulator Draft Survey ada kartu Kirim video. Punya video draft survey? Kirim untuk membantu pengembangan DraftVision, fitur baca draft dari video yang masih dikembangkan. Isian draft Anda tidak hilang.",
    "Kebijakan Privasi dan halaman Kirim Video Draft kini menjelaskan data yang dicatat, siapa yang mengolahnya, lama penyimpanan, dan cara menarik izin atau meminta videonya dihapus.",
  ] },
  { v: '5.22.6', tgl: '2026-12-28', poin: [
    "Menu Laporan: nama jenis laporan kini sama dengan di Contoh Laporan Jadi. Hasil Sounding menjadi Laporan Hitung, dan Hasil Survei menjadi Laporan Berat Kapal. Label 1× ukur dan 2× ukur dihapus dari menu ini supaya lebih ringkas.",
  ] },
  { v: '5.22.5', tgl: '2026-12-28', poin: [
    "Halaman kirim video DraftVision (smarts.run/kirim): rekamannya kini cukup 15 sampai 20 detik, atau 30 detik bila ombaknya tinggi.",
  ] },
  { v: '5.22.4', tgl: '2026-12-28', poin: [
    "Di menu Sounding, jarak di bawah pilihan Tangki Darat dan Tangki Kapal kini sama dengan kartu lainnya di HP, tidak lagi terlalu mepet.",
  ] },
  { v: '5.22.3', tgl: '2026-12-28', poin: [
    "Di laptop, kolom terakhir tabel Laporan tidak lagi terpotong. Bila ruangnya sempit, kolom yang juga ada di panel rincian (seperti Metode, Tinggi, dan Suhu) tidak ditampilkan di tabel.",
    "Pesan \"Terjadi gangguan\" tidak lagi muncul bila jendela diubah ukurannya saat bahasa atau tema sedang berganti.",
  ] },
  { v: '5.22.2', tgl: '2026-12-28', poin: [
    "Unduhan saat pertama membuka aplikasi sedikit lebih kecil, sehingga halaman Masuk tampil lebih cepat di sinyal lemah.",
    "Susunan kode dirapikan agar perbaikan berikutnya lebih mudah dan aman. Tampilan, cara menghitung, dan data Anda tidak berubah.",
  ] },
  { v: '5.22.1', tgl: '2026-12-28', poin: [
    "Halaman smarts.run/kirim: pembaca draft dari video sekarang bernama DraftVision. Cara mengirim videonya tetap sama.",
  ] },
  { v: '5.22.0', tgl: '2026-12-28', poin: [
    "Halaman baru smarts.run/kirim: siapa pun dapat mengirim video draft survey langsung dari HP, tanpa akun, untuk membantu pengembangan DraftVision, pembaca draft dari video. DraftVision masih dikembangkan dan belum ada di SMARTS.",
    "Bila sinyal terputus saat mengirim, unggahan dilanjutkan dari bagian terakhir, tidak mulai dari awal.",
  ] },
  { v: '5.21.0', tgl: '2026-12-28', poin: [
    "Sounding, Tangki Kapal: lembar Koreksi Trim dan Heel kini bergambar kapal yang ikut miring saat draft diisi, sehingga terlihat mengapa hasil ukur perlu dikoreksi.",
    "Draft buritan kini di kiri dan draft haluan di kanan, sesuai gambar kapalnya. Dua kolom koreksi disusun seperti tabel di buku kapal, dan hasilnya selalu terlihat di atas tombol Pakai.",
    "Data Tangki lebih rapi: ukuran kotak dan tombol seragam, dan pilihan tangki tidak terpotong lagi.",
  ] },
  { v: '5.20.3', tgl: '2026-12-28', poin: [
    "Menu Laporan: Hasil Sounding dan Hasil Survei diberi label 1× ukur, Laporan BA dan Laporan Berat Muatan diberi label 2× ukur, sama seperti di Contoh Laporan Jadi.",
  ] },
  { v: '5.20.2', tgl: '2026-12-28', poin: [
    "Contoh Laporan Jadi: keempat jenis laporan kini bergambar dan dikelompokkan menurut barangnya, yaitu cairan di tangki atau curah padat di kapal. Di kiri laporan dari satu kali ukur, di kanan laporan dari dua kali ukur yang dihitung selisihnya.",
  ] },
  { v: '5.20.1', tgl: '2026-12-28', poin: [
    "Gambar angka draft kini seperti di lapangan: angka di bawah air tidak terlihat, dan muncul saat ombak turun. Berlaku di latihan Baca Draft, Draft Berombak, Paket Draft Survey, dan simulasi di Cara membaca angka draft.",
    "Tanda meter yang jadi patokan selalu di atas air, dan pembahasannya menghitung dari angka yang masih tampak.",
  ] },
  { v: '5.20.0', tgl: '2026-12-28', poin: [
    "Kalkulator Draft Survey: letak angka draft dan bacaan draft kini berupa tabel, satu baris untuk haluan, tengah, dan buritan. Tombol catat ombak pindah ke dalam kotak bacaannya.",
    "Kalkulator Sounding: kotak rata-rata menunjukkan berapa bacaan yang sudah terisi. Minimal satu, dan sebaiknya ketiganya.",
    "Nama laporan draft survey diperjelas. Laporan dari satu survei bernama Laporan Berat Kapal, dan laporan dari dua survei (dulu Laporan Draft Survey) bernama Laporan Berat Muatan. Isinya sama, dan laporan lama tetap bisa dicek.",
    "Contoh Laporan Jadi: setiap contoh punya kode 10 huruf dan angka yang bisa dicoba di Cek Kode Dokumen, dan Laporan Berat Kapal tampil sebelum Laporan Berat Muatan.",
  ] },
  { v: '5.19.3', tgl: '2026-12-28', poin: [
    "Contoh Laporan Jadi bertambah: Laporan Hitung dan Laporan BA untuk tangki yang tabelnya mulai dari meja ukur, dengan tinggi meja diisi 0.",
  ] },
  { v: '5.19.2', tgl: '2026-12-28', poin: [
    "Tabel kalibrasi yang angka 0-nya dimulai dari meja ukur kini dijelaskan di Kalkulator, Data Tangki, Panduan, dan tanya jawab: tinggi meja tidak ditambahkan lagi, cukup diisi 0.",
    "Latihan: kasus baru \"Tabel mulai dari meja ukur\" di Paket Sounding dan soal singkat tentang hal yang sama. Soal sounding yang memakai tinggi meja kini menyebut titik nol tabelnya.",
    "Laporan memberi keterangan bila tinggi meja ukur diisi 0, supaya tidak dikira lupa diisi.",
  ] },
  { v: '5.19.1', tgl: '2026-12-28', poin: [
    "Tombol di atas Kalkulator Sounding dan Draft Survey diringkas dari enam menjadi empat: Siapkan, Tampilan, Bantuan, dan Kosongkan.",
    "Data contoh kini dibuka dari Bantuan, lalu Coba Data Contoh.",
    "Melipat atau membuka semua langkah di HP kini ada di Tampilan.",
  ] },
  { v: '5.19.0', tgl: '2026-12-28', poin: [
    "Sounding boleh disimpan tanpa pengguna jasa. Cukup nomor tangki, waktu, lokasi, dan petugas; pengguna jasa menyusul.",
    "Pengguna jasa dipilih saat membuat Laporan BA bila belum ada, lalu ikut tersimpan di sounding awal dan akhirnya.",
    "Tombol Periksa di Sounding dan Draft Survey kini bernama Siapkan, dan daftarnya bernama Persiapan Lapangan.",
  ] },
  { v: '5.18.0', tgl: '2026-12-28', poin: [
    "Panduan: video tutorial kini diputar langsung di dalam aplikasi, lengkap dengan daftar bab yang bisa diketuk. Videonya tetap berasal dari YouTube.",
    "Tombol Simpan untuk offline pindah ke dalam pemutar video, sehingga daftar videonya lebih ringkas.",
    "Perbaikan: menyimpan video di smarts.run selalu gagal dengan pesan periksa internet, padahal internetnya baik.",
    "Kebijakan Privasi menjelaskan video YouTube yang diputar di dalam aplikasi.",
  ] },
  { v: '5.17.3', tgl: '2026-12-28', poin: [
    "Huruf inisial di kartu Data Master lebih mudah dibaca karena warna latarnya sedikit digelapkan.",
    "Mode Data contoh tidak lagi disebut latihan, supaya tidak tertukar dengan menu Latihan di Panduan.",
    "Kode aplikasi dirapikan: bagian pemasangan aplikasi dan penyamaan data dengan Data Master dipisah ke berkas sendiri. Cara kerjanya tidak berubah.",
  ] },
  { v: '5.17.2', tgl: '2026-12-28', poin: [
    "Istilah meja ukur, ullage, simplo-duplo-triplo, volume per cm, dan berat di udara dijelaskan lebih lengkap, termasuk alasannya dan asal angkanya.",
    "Angka 0,00068 untuk koreksi density kini disertai sumbernya, ISO 6883, dan batas pemakaiannya: beda suhu paling banyak 5 °C.",
    "Kata yang kurang umum diganti: garis tengah menjadi diameter, diseka menjadi dilap.",
    "Setelan › Info mencantumkan Felicitas Lady Faustina Dewi sebagai pengembang bersama Oki Matra Prakasa.",
  ] },
  { v: '5.17.1', tgl: '2026-12-28', poin: [
    "Tinggi cairan yang tampaknya diketik dalam meter, misalnya 12,345, kini diberi peringatan di kolomnya. Berlaku untuk tinggi di bawah 100 mm atau berkoma, dan untuk ullage yang berkoma. Data tetap bisa disimpan bila angkanya memang benar.",
    "Pada metode interpolasi, V2 boleh dikosongkan bila tinggi cairan tepat di baris tabel (sisa 0 mm), karena V2 tidak dipakai. Ini membantu di baris terakhir tabel.",
    "Istilah kolom volume disamakan di semua layar: V1 adalah baris cm, V2 adalah baris berikutnya.",
  ] },
  { v: '5.17.0', tgl: '2026-12-27', poin: [
    "Lembar Contoh baru untuk pengambilan contoh barang. Di Laporan › Sounding › Hasil Sounding, ketuk ikon labu pada kartu tangki. Kedalaman tiap titik dan volumenya sudah dihitung menurut PER-24/BC/2024, untuk barang homogen maupun tidak homogen.",
    "Lembar Contoh juga mencatat waktu pengambilan, wadah, nomor segel untuk uji lab dan arsip petugas, serta tempat simpan arsipnya.",
    "Di form Laporan BA, Lembar Contoh tampil di bagian BA Pengambilan Contoh dan Jumlah Contoh Barang ikut terisi. Kolom Jumlah Contoh Barang pindah ke bagian itu dan tetap bisa diubah.",
  ] },
  { v: '5.16.0', tgl: '2026-12-27', poin: [
    "Video tutorial di menu Panduan kini terbuka di YouTube.",
    "Ketuk Simpan pada video tutorial untuk menontonnya di aplikasi tanpa internet. Simpanannya bisa dihapus kapan saja.",
  ] },
  { v: '5.15.2', tgl: '2026-12-27', poin: [
    "Tombol cetak yang terketuk dua kali tidak lagi menerbitkan dua kode cek atau membuka dua lembar PDF. Berlaku untuk Laporan Hitung, Laporan BA, Laporan Draft Survey, dan Laporan Hasil Survei.",
  ] },
  { v: '5.15.1', tgl: '2026-12-27', poin: [
    "Video \"Belajar draft survey dari nol\" di menu Panduan sekarang langsung terbuka di YouTube, supaya aplikasi lebih ringan.",
  ] },
  { v: '5.15.0', tgl: '2026-12-27', poin: [
    "Panduan › Contoh Laporan Jadi dirapikan: pilih dulu jenis laporannya, lalu ketuk contohnya. PDF-nya langsung dibuka, dan judul tiap contoh menyebut barang serta keadaannya.",
    "Contoh laporan bertambah: minyak solar dan minyak mentah dengan air bebas, methanol dan muatan kapal yang diukur dari atas (ullage), Laporan BA minyak solar, serta draft survey kapal yang agak miring.",
    "Di menu Laporan yang masih kosong, contoh laporan kini dibuka lewat satu tombol yang sama di semua tab.",
  ] },
  { v: '5.14.1', tgl: '2026-12-27', poin: [
    "Video \"Belajar draft survey dari nol\" di menu Panduan kini punya tombol \"Tonton di YouTube\", lengkap dengan teks ucapannya di layar.",
  ] },
  { v: '5.14.0', tgl: '2026-12-27', poin: [
    "Panduan: video \"Belajar draft survey dari nol\" hadir lagi, sekarang dengan suara narator asli (27 menit). Isinya menjelaskan untuk apa setiap rumus utama, dari mana asalnya, dan mengapa bentuknya begitu, dibagi 14 bab yang bisa dipilih.",
  ] },
  { v: '5.13.0', tgl: '2026-12-27', poin: [
    "Contoh Laporan Draft Survey dan Laporan Hasil Survei kini punya QR yang bisa dicoba dipindai. Halaman yang terbuka menampilkan isi laporannya, dengan pemberitahuan bahwa semua datanya fiktif.",
    "Contoh laporan bertambah: empat Laporan Draft Survey dan tiga Laporan Hasil Survei dengan keadaan lapangan yang berbeda, misalnya muat, bongkar di air payau, dan tongkang. Lihat di Panduan › Contoh Laporan Jadi.",
    "Laporan Hasil Survei yang Anda cetak kini juga punya QR dan kode cek, seperti laporan lainnya. Bila surveinya diubah setelah dicetak, muncul tanda untuk mencetak ulang.",
  ] },
  { v: '5.12.0', tgl: '2026-12-27', poin: [
    "Lupa password: kode 6 angka dari email kini diperiksa dulu. Isian password baru muncul setelah kodenya benar.",
    "Buka Data Anda: ketuk Pilih File Kode untuk memakai file kode pemulihan yang dulu diunduh, jadi 8 katanya tidak perlu diketik ulang.",
    "Laporan › Draft Survey › Hasil Survei: setiap survei kini bisa dicetak sendiri sebagai Laporan Hasil Survei, lengkap dengan gambar kapal dan urutan hitungnya.",
    "Tombol Lihat Contoh Laporan di Hasil Survei kini membuka contoh Laporan Hasil Survei, bukan lagi contoh Laporan Draft Survey.",
  ] },
  { v: '5.11.1', tgl: '2026-12-27', poin: [
    "Draft Survey, Langkah 3: tombol ? ditambahkan di Displacement, TPC, dan Selisih MTC untuk melihat artinya.",
    "Contoh jenis barang: minyak bumi, BBM, dan bahan kimia cair kini tertulis bau tidak diperiksa (bahan berbahaya), jadi kolom baunya tidak kosong di BA.",
  ] },
  { v: '5.11.0', tgl: '2026-12-27', poin: [
    "Draft Survey, simulasi Berombak: pilih Titik tengah atau Dua pertiga untuk melihat titik mana yang diambil. Penjelasan panduan UK P&I Club juga diperbaiki: dua pertiga adalah cara yang biasa mereka sebut, sedangkan SMARTS memakai titik tengah.",
    "Kalkulator Sounding dan Draft Survey: istilah di teks penjelasan bisa diketuk untuk melihat artinya. P&I Club ditambahkan ke Istilah.",
    "Contoh jenis barang bertambah dari 20 menjadi 77: minyak nabati lain, minyak bumi dan BBM, kimia cair, pangan cair, dan curah padat.",
    "Video di Panduan: ada pilihan kecepatan 0,75× sampai 2×. Di Android, menu titik tiga yang miring dan terpotong saat layar penuh diganti tombol kecepatan.",
    "Video Belajar draft survey dari nol ditarik sementara untuk diperbaiki.",
    "Ubah Petugas: keterangan nama dan NIP lebih pendek, dan hanya Masukan & Lapor Bug yang menjadi tautan.",
  ] },
  { v: '5.10.1', tgl: '2026-12-27', poin: [
    "Pasang Aplikasi di Edge (Android): bila ikon SMARTS belum terdeteksi, cara memeriksanya muncul lebih cepat, lengkap dengan tombol Buka di Chrome.",
    "Pasang Aplikasi di iPhone: petunjuknya menyesuaikan browser yang dipakai, tidak hanya Safari.",
  ] },
  { v: '5.10.0', tgl: '2026-12-27', poin: [
    "Tombol baru Tampilan di atas Kalkulator Sounding dan Draft Survey: pilih Lengkap, Ringkas (di HP), atau Polos, masing-masing dengan penjelasan singkat. Sebelumnya pilihan ini ada di dalam Bantuan.",
  ] },
  { v: '5.9.1', tgl: '2026-12-27', poin: [
    "Latihan Baca Draft: gambar angka draft sekarang selebar kartu, untuk angka meter dan kaki, sehingga angka dan garis air lebih mudah dibaca di HP.",
  ] },
  { v: '5.9.0', tgl: '2026-12-27', poin: [
    "Panduan: ada video baru \"Belajar draft survey dari nol\" (23 menit, dengan narasi suara). Isinya menjelaskan untuk apa setiap rumus utama, dari mana asalnya, dan mengapa bentuknya begitu, lengkap dengan satu kapal contoh yang dihitung dari awal sampai berat muatannya.",
    "Video itu tampil di pilihan HP dan Laptop, dan daftar babnya bisa diketuk untuk langsung ke bagian yang dicari.",
  ] },
  { v: '5.8.0', tgl: '2026-12-27', poin: [
    "Pasang Aplikasi di Android: selama memasang, tampil lembar dengan bilah kemajuan sampai aplikasinya benar-benar terpasang. Bila browsernya tidak mengabari, Anda diberi tahu cara memeriksanya.",
    "Pasang Aplikasi di Brave, Firefox, dan sejenisnya: sejak awal dijelaskan bahwa Chrome lebih lancar, dengan tombol untuk membukanya di Chrome.",
    "Draft Survey dan Sounding: tombol Lihat Contoh Laporan Jadi di bawah hasil hitungan, juga untuk akun Umum.",
    "Bantuan di Kalkulator: pilihan Alur kerja sampai laporan. Di Draft Survey, petunjuk pembukanya sekarang sesuai jenis akun.",
  ] },
  { v: '5.7.2', tgl: '2026-12-27', poin: [
    "Di laptop, baris gulir di samping kolom hasil Sounding dan Draft Survey tidak lagi muncul bila isinya sudah muat di layar.",
  ] },
  { v: '5.7.1', tgl: '2026-12-27', poin: [
    "Latihan Buku Kapal: ada ajakan menggeser tabel bila kolomnya tidak muat di layar. Saat salah kolom, arti kolom yang dicari ikut dijelaskan, termasuk bila tabel itu memakai nama lain seperti MCT untuk MTC.",
    "Latihan Draft Survey, penjelasan di tabel: garis merah dan tulisan drafnya tidak lagi menutupi angka. Letak yang masih ditanyakan tidak ikut terbaca, dan angka TPC serta LCF sekarang selalu sama dengan jawabannya.",
    "Istilah: LBP serta FP dan AP pindah ke kelompok Draft Survey. Kepanjangan HFO, MFO, MDO, MGO, dan F.S.M. ditambahkan.",
    "Tampilan Polos tidak lagi memuat kartu \"Baru pertama kali?\".",
    "Di laptop, tombol \"?\" di samping Suhu Cairan tidak lagi tertutup kolom isian pada Bahasa Inggris.",
  ] },
  { v: '5.7.0', tgl: '2026-12-27', poin: [
    "Tampilan Polos untuk yang sudah terbiasa: di Sounding dan Draft Survey hanya isian, hasil, dan peringatan yang tampil, tanpa gambar dan petunjuk. Pilih lewat Bantuan di atas kalkulator, atau di Setelan › Aplikasi.",
    "Di laptop, menu samping bisa dikecilkan menjadi ikon saja lewat tombol di dekat logo atau Alt+0. Pilihannya diingat.",
    "Latihan Draft Survey, Baca angka draft: nilai tanda meter terdekat sekarang tertulis di gambar. Ketuk Petunjuk untuk melihat garis tiap 1 cm di sekitar permukaan air.",
    "Latihan Draft Survey, Selisih MTC: ketuk Petunjuk untuk melihat langkah demi langkah di tabel, baris mana yang dipakai dan alasannya. Pembahasannya juga menyebut barisnya.",
    "Kepanjangan singkatan seperti BSW, VCF, dan TPC ditulis di Istilah dan di penjelasan tombol \"?\".",
    "Tombol layar penuh video tutorial di HP Android sekarang ada di dalam videonya.",
  ] },
  { v: '5.6.11', tgl: '2026-12-27', poin: [
    "Video tutorial di Panduan sekarang punya tombol \"Tonton di YouTube\", untuk keenam video (HP dan laptop). Cocok bila ingin membagikan videonya ke rekan.",
  ] },
  { v: '5.6.10', tgl: '2026-12-26', poin: [
    "Akun baru selalu mulai dengan Bahasa Indonesia dan tampilan terang. Keduanya tetap bisa diganti di Setelan.",
  ] },
  { v: '5.6.9', tgl: '2026-12-26', poin: [
    "Sounding: kartu \"Baru pertama kali?\" lebih pendek, jadi kolom isian lebih cepat terlihat. Tutup dengan tanda ✕.",
    "Tab di Setelan, Laporan, dan Panduan kini bergaya sama, di HP dan di laptop.",
    "Tautan \"Tampilkan petunjuk\" di Draft Survey dan tautan Kebijakan Privasi di Setelan › Info lebih mudah diketuk.",
  ] },
  { v: '5.6.8', tgl: '2026-12-26', poin: [
    "PIN baru disimpan dengan pengaman yang lebih kuat. PIN lama tetap berlaku; ganti PIN di Setelan agar ikut lebih kuat.",
    "Sounding: pesan setelah menutup Data contoh kini berbunyi \"Contoh selesai\", supaya tidak tertukar dengan Latihan di Panduan.",
  ] },
  { v: '5.6.7', tgl: '2026-12-26', poin: [
    "Halaman Masuk dan Daftar: jarak antara tab dan isian lebih lega, serta garis kotak isian dan contoh isiannya lebih jelas di bawah terik matahari.",
  ] },
  { v: '5.6.6', tgl: '2026-12-26', poin: [
    "Kalkulator Draft Survey, Langkah 3: tanda ? di sebelah LCF kini selalu tampil, juga saat petunjuk disembunyikan.",
  ] },
  { v: '5.6.5', tgl: '2026-12-26', poin: [
    "Panduan › Video tutorial: video Kenalan (HP dan laptop) kini mengikuti SMARTS versi 5.",
  ] },
  { v: '5.6.4', tgl: '2026-12-26', poin: [
    "Nomor versi SMARTS kini 5 karena banyak tampilan berubah. Pembaruan sejak 4.15.0 ikut diberi nomor baru di daftar ini, misalnya 4.15.0 menjadi 5.0.0 dan 4.21.3 menjadi 5.6.3. Data, akun, dan cara menghitung tidak berubah.",
  ] },
  { v: '5.6.3', tgl: '2026-12-26', poin: [
    "Panduan › Video tutorial: video draft survey (HP dan laptop) kini memperlihatkan garis LBP dan cara mengecek letak LCF di gambar kapal. Video Kenalan mengikuti halaman Masuk dan Istilah yang baru.",
  ] },
  { v: '5.6.2', tgl: '2026-12-26', poin: [
    "Halaman Masuk dan Daftar di HP dan tablet: nama SMARTS kini lebih besar dan jelas, dan pilihan Masuk/Daftar memakai garis bawah sehingga tidak lagi mirip tombol Masuk.",
  ] },
  { v: '5.6.1', tgl: '2026-12-26', poin: [
    "Kalimat sambutan untuk akun baru lebih singkat dan kini menyebut draft survey.",
  ] },
  { v: '5.6.0', tgl: '2026-12-26', poin: [
    "Kalkulator Draft Survey, Langkah 1: LBP kini ditandai di gambar kapal, dari AP sampai FP, dan angkanya mengikuti yang diketik.",
    "Kalkulator Draft Survey, Langkah 3: pilihan Dari tengah kapal dan Dari AP kini bergambar. Segitiga kuning menunjukkan letak LCF dan bergeser mengikuti angkanya, jadi salah plus atau minus lebih cepat terlihat.",
    "Ketuk tanda ? di sebelah LCF untuk melihat artinya dengan gambar kapal yang mengayun di titik tumpunya.",
  ] },
  { v: '5.5.9', tgl: '2026-12-26', poin: [
    "Keterangan aplikasi di Setelan › Info kini juga menyebut draft survey dan Laporan Draft Survey.",
  ] },
  { v: '5.5.8', tgl: '2026-12-26', poin: [
    "Asisten SMARTS: jawaban cara memasang aplikasi kini menyebut alamat smarts.run.",
  ] },
  { v: '5.5.7', tgl: '2026-12-26', poin: [
    "Halaman Cek Kode Dokumen lebih ringkas: gambar kecil menunjukkan letak kode di samping QR pada dokumen.",
  ] },
  { v: '5.5.6', tgl: '2026-12-26', poin: [
    "Panduan › Istilah kini lebih lega: kotak kelompok dan ikonnya diperkecil sehingga lebih banyak istilah langsung terlihat, tombol istilah acak pindah ke dalam kotak cari, dan daftar berganti dengan halus saat kelompok dipilih.",
  ] },
  { v: '5.5.5', tgl: '2026-12-26', poin: [
    "Halaman Cek Kode Dokumen kini menyebut lengkap dokumen yang kodenya bisa dicek: Laporan Hitung, Laporan Draft Survey, BA Pemeriksaan Fisik, dan BA Pengambilan Contoh.",
  ] },
  { v: '5.5.4', tgl: '2026-12-26', poin: [
    "Bila proses Keluar sempat gagal, penghapusan data di perangkat kini dilanjutkan otomatis.",
    "Pesan \"Belum berhasil keluar\" tidak lagi muncul setelah Anda berhasil masuk.",
  ] },
  { v: '5.5.3', tgl: '2026-12-26', poin: [
    "Pertanyaan \"Pastikan Identitas Anda\" tidak muncul lagi bila identitas akun sudah tersimpan di server.",
  ] },
  { v: '5.5.2', tgl: '2026-12-26', poin: [
    "Panduan: semua tautan ke situs Peta Produk Sawit dihapus, yaitu di dalam istilah sawit dan kartu Latihan lanjutan. Isi istilah dan soal latihan di aplikasi tidak berubah.",
  ] },
  { v: '5.5.1', tgl: '2026-12-26', poin: [
    "Panduan › Video tutorial: keenam video untuk HP dan laptop direkam ulang dengan tampilan SMARTS yang sekarang, termasuk halaman Masuk dan Daftar yang baru.",
    "Video Kenalan kini menunjukkan cara mencoba tanpa daftar dan menyimpan kode pemulihan. Video draft survey menunjukkan cara mencatat ombak dan melihat rumus di balik tiap angka.",
  ] },
  { v: '5.5.0', tgl: '2026-12-26', poin: [
    "Halaman Masuk dan Daftar berwajah baru: formulir langsung di atas, dengan gambar kapal dan tangki yang bergerak pelan. Ajakan mencoba menjadi tautan kecil \"Mau lihat-lihat dulu? Coba tanpa daftar\".",
    "Persetujuan ketentuan cukup dicentang sekali saat mendaftar, di atas tombol Daftar. Layar Persetujuan hanya muncul bila akun dibuat tanpa lewat halaman Daftar.",
    "Keterangan yang menyebut menu lain kini bisa diketuk dan langsung menuju tombolnya, misalnya \"ganti password\" di Perangkat & Sesi. Beberapa jawaban di Panduan juga punya tombol Buka di Setelan.",
    "Layar kode pemulihan menjelaskan kapan kodenya diminta: setelah membuat password baru karena lupa.",
    "Saat akun lama dikunci, setelan selalu ikut terkunci di server.",
  ] },
  { v: '5.4.1', tgl: '2026-12-26', poin: [
    "Panduan › Istilah: tautan umum ke situs Peta Produk Sawit dihapus karena situs itu hanya membahas sawit. Tautannya tetap ada di dalam istilah yang memang dibahas di sana, misalnya CPO dan olein.",
  ] },
  { v: '5.4.0', tgl: '2026-12-26', poin: [
    "Panduan: peragaan bergerak untuk mengukur tinggi cairan, mengambil contoh, dan mengukur density air, serta simulasi geser untuk interpolasi, trim, lengkungan kapal, dan tangki kapal yang miring.",
    "Panduan: contoh tabel hidrostatik dari enam gaya buku kapal. Ketuk judul kolomnya untuk tahu artinya dan apakah kolom itu dipakai.",
    "Panduan: bagian baru Mengukur density air, Fitur yang menghemat waktu, serta Akun, kunci data, dan cadangan. Asisten SMARTS juga bisa menjawab soal ini.",
    "Istilah bertambah 57 menjadi 243, terutama sounding, draft survey, dan nama kolom buku kapal. Kelompoknya kini sembilan.",
    "Latihan: permainan singkat kini delapan. Yang baru: baca draft di air tenang dan saat berombak, baca hidrometer, dan mencari angka di buku kapal. Baca Pita ditambah soal ullage dan air di dasar tangki, dan Titik Sampling kini punya enam keadaan.",
  ] },
  { v: '5.3.0', tgl: '2026-12-26', poin: [
    "Kode pemulihan akun Pegawai yang baru dibuat sekarang berupa 8 kata Indonesia, sehingga lebih mudah dicatat dan diketik ulang.",
    "Saat kode diketik, muncul saran kata, dan kata yang salah eja langsung ditandai.",
    "Kode pemulihan lama tetap berlaku. Untuk menggantinya dengan 8 kata, buka Setelan › Akun › Kode pemulihan.",
  ] },
  { v: '5.2.6', tgl: '2026-12-26', poin: [
    "Halaman Masuk dan Coba SMARTS: tulisan di bagian bawah lebih singkat dan rapi. Ketentuan, Privasi, dan Disclaimer ada dalam satu baris.",
    "Kartu Rincian Perhitungan dan Rincian Pembulatan sekarang bisa dibuka dengan mengetuk panahnya, dan ruang kosong di bawah judulnya dihilangkan.",
  ] },
  { v: '5.2.5', tgl: '2026-12-26', poin: [
    "File cadangan yang isinya diubah orang lain tidak bisa lagi menyisipkan tulisan atau tombol palsu ke daftar Draft Survey dan Data Master.",
  ] },
  { v: '5.2.4', tgl: '2026-12-26', poin: [
    "Ajakan mendaftar di Kalkulator Sounding dan Draft Survey saat mode coba kini memakai kalimat yang lebih umum, tidak lagi menyebut satu instansi.",
  ] },
  { v: '5.2.3', tgl: '2026-12-26', poin: [
    "Ajakan mendaftar untuk pegawai Kemenkeu saat mencoba SMARTS tanpa daftar kini juga ada di Draft Survey.",
  ] },
  { v: '5.2.2', tgl: '2026-12-26', poin: [
    "Saat mencoba SMARTS tanpa daftar, di bawah isian Kalkulator Sounding ada ajakan mendaftar untuk pegawai Kemenkeu, supaya hitungan bisa disimpan dan laporan BA bisa dibuat.",
  ] },
  { v: '5.2.1', tgl: '2026-12-26', poin: [
    "Halaman Coba SMARTS tidak lagi menyisakan ruang kosong yang panjang di bawah.",
    "Di halaman Coba SMARTS ada tombol kembali ke halaman Masuk di kiri atas. Tombol Kembali HP juga berfungsi di sana.",
    "Keterangan di halaman Masuk, halaman coba, Cek Kode Dokumen, dan kaki laporan tidak lagi menyebut satu instansi, karena SMARTS bisa dipakai siapa saja, termasuk surveyor.",
    "Istilah RBDPO dan RBDPKO kini dijelaskan sebagai minyak yang sudah dimurnikan, supaya tidak tertukar dengan minyak yang masih asli.",
  ] },
  { v: '5.2.0', tgl: '2026-12-26', poin: [
    "Kalkulator Draft Survey: ketuk baris di Rincian Perhitungan untuk melihat rumusnya, angka yang dipakai, dan asal angkanya.",
    "Tombol Dasar perhitungan di Kalkulator Draft Survey menampilkan semua angka, dipisah antara yang dari buku kapal dan yang dibaca di lapangan.",
    "Rincian Perhitungan sekarang menyebut pengaruh salah baca: tinggi meleset 1 mm, suhu meleset 1 °C, atau draft meleset 1 cm.",
  ] },
  { v: '5.1.1', tgl: '2026-12-26', poin: [
    "Latihan: di HP berlayar pendek, pilihan jawaban Baca Pita kini di samping pitanya, jadi tidak lagi tertutup menu bawah.",
    "Layar tidak lagi melompat ke atas bila digulir tepat setelah pindah menu.",
    "Tulisan \"permukaan air\" di simulasi angka draft lebih besar, dan halaman Masuk menyebut bahwa SMARTS bukan aplikasi resmi DJBC.",
  ] },
  { v: '5.1.0', tgl: '2026-12-26', poin: [
    "Tabel kalibrasi dengan banyak kolom, misalnya satu kolom per trim, sekarang meminta Anda memilih kolom volumenya dulu. Baris yang dilewati dan yang volumenya janggal ditunjukkan sebelum disimpan. Berkas CSV juga bisa dibuka langsung.",
    "Tabel koreksi trim tangki kapal cukup disimpan sekali. Di Koreksi Trim dan Heel, pilih kapal dan nomor tangkinya, lalu koreksinya terisi sendiri sesuai trim dan tinggi cairan.",
    "Laporan › Data Master › Tangki: tombol Salin untuk tangki sejenis, serta kolom kapasitas dan letak lubang ukur. Kalkulator Sounding menampilkan persen isi tangki dan memperingatkan bila isinya melebihi kapasitas.",
  ] },
  { v: '5.0.0', tgl: '2026-12-26', poin: [
    "Draft Survey: LCF bisa diketik apa adanya dari buku kapal. Pilih Dari tengah kapal atau Dari AP di Langkah 3, dan pilihannya diingat untuk kapal itu.",
    "Draft Survey: saat berombak, ketuk tombol bergambar ombak di kolom draft, lalu ketuk angka air tertinggi dan terendah. Rata-ratanya dihitung otomatis.",
    "Draft Survey: berat ballast, air tawar, bahan bakar, dan lainnya bisa disalin dari survei sebelumnya. Kolom yang disalin diberi tanda sampai angkanya diubah.",
    "Draft Survey: sounding tangki kapal yang sudah tersimpan bisa langsung dijumlahkan ke kolom ballast, air tawar, bahan bakar, atau lainnya.",
    "Buat Laporan Draft Survey: konstanta kapal dibandingkan dengan laporan sebelumnya, dan ada peringatan bila bedanya besar.",
  ] },
  { v: '4.14.0', tgl: '2026-12-26', poin: [
    "Akun Pegawai yang sudah lama dipakai kini bisa mengunci datanya di server lewat Setelan › Akun › Kunci data. Simpan kode pemulihan, masukkan password akun, lalu ketuk Kunci Sekarang. Isi dan cara pakainya tetap sama.",
    "Perubahan Data Master dan setelan yang belum terkirim tidak lagi hilang saat akun dikeluarkan dari perangkat lain.",
  ] },
  { v: '4.13.0', tgl: '2026-12-26', poin: [
    "Akun Pegawai baru bisa mendapat kode pemulihan. Pada akun yang memilikinya, sounding, laporan, dan Data Master dikunci di HP sebelum dikirim, sehingga isinya tidak bisa dibaca di server. Kodenya bisa dibuat ulang di Setelan › Akun › Kode pemulihan.",
    "File cadangan bisa dikunci dengan password. Saat dipulihkan, password itu diminta lagi. Cadangan lama tetap bisa dipulihkan seperti biasa.",
  ] },
  { v: '4.12.0', tgl: '2026-12-26', poin: [
    "Pengunjung baru bisa mencoba SMARTS tanpa daftar. Ketuk \"Baru di sini? Coba tanpa daftar\" di halaman Masuk untuk membuka kalkulator dengan data contoh, simulasi, dan permainan. Isiannya tidak disimpan dan tidak masuk ke akun mana pun.",
    "Gambar kapal yang bisa dimuati: tambah muatannya dan lihat kapalnya turun. Ada di mode coba dan di Panduan, bagian Apa itu draft survey?",
  ] },
  { v: '4.11.1', tgl: '2026-12-26', poin: [
    "Persetujuan Ketentuan, Kebijakan Privasi, dan Disclaimer cukup sekali saat mendaftar. Halaman Masuk tidak lagi meminta centang, juga di HP atau browser baru.",
    "Persetujuan baru diminta lagi bila ada perubahan yang berarti, lengkap dengan ringkasan yang berubah. Perubahan kecil cukup diberitahukan sekali.",
    "Kalimat persetujuan saat mendaftar lebih jelas dan menyebut syarat usia minimal 18 tahun.",
  ] },
  { v: '4.11.0', tgl: '2026-12-25', poin: [
    "Tombol baru Bagikan SMARTS di Setelan › Info. Kirim aplikasi ini ke rekan lewat WhatsApp, Telegram, Facebook, X, LINE, Email, atau aplikasi lain di HP.",
    "Rekan yang ada di dekat Anda cukup memindai kode QR di layar. Tautannya juga bisa disalin.",
  ] },
  { v: '4.10.9', tgl: '2026-12-25', poin: [
    "Info: tahun hak cipta di dekat nama pengembang kini mengikuti tahun berjalan secara otomatis, misalnya menjadi © 2026–2027 mulai tahun depan.",
  ] },
  { v: '4.10.8', tgl: '2026-12-25', poin: [
    "Saat tangki diganti di Kalkulator Sounding, angka tabel kalibrasi dari tangki sebelumnya tidak lagi terpakai diam-diam. Yang terisi otomatis diganti dengan tabel tangki yang baru, atau dikosongkan bila tabelnya belum ada.",
    "Angka tabel yang Anda ketik sendiri tidak dihapus saat tangki diganti, tetapi diberi tanda agar dibaca ulang.",
  ] },
  { v: '4.10.7', tgl: '2026-12-25', poin: [
    "Bagian bawah halaman masuk lebih rapi: nama pengembang dan versi aplikasi kini satu baris, sedangkan keterangan reCAPTCHA di baris sendiri dengan huruf lebih kecil.",
  ] },
  { v: '4.10.6', tgl: '2026-12-25', poin: [
    "Disclaimer kini menjelaskan bahwa hasil bisa sedikit berbeda dari hitungan manual, aplikasi lain, atau laporan surveyor karena aturan pembulatannya berbeda, beserta tempat memeriksa dan mengaturnya. Karena isinya berubah, persetujuan diminta sekali lagi saat aplikasi dibuka. Data Anda tidak berubah.",
  ] },
  { v: '4.10.5', tgl: '2026-12-25', poin: [
    "SMARTS kini singkatan dari Sounding, Measurement And Reporting for Tanks & Ships. Singkatan ini tampil di halaman masuk, menu Setelan bagian Info, dan keterangan saat tautan SMARTS dibagikan.",
  ] },
  { v: '4.10.4', tgl: '2026-12-25', poin: [
    "Kalkulator Sounding memberi tanda bila tinggi cairan diganti tetapi angka tabel kalibrasinya masih dari baris yang lama. Baca lagi tabelnya, atau ketuk Sudah sesuai bila angkanya memang benar.",
    "Angka yang masih bertanda tidak ikut dicatat ke tabel tangki, supaya tidak terpakai lagi di sounding berikutnya.",
  ] },
  { v: '4.10.3', tgl: '2026-12-25', poin: [
    "Tautan SMARTS yang dibagikan, misalnya lewat WhatsApp, kini disiapkan dengan gambar, keterangan singkat, dan nama pengembang.",
    "Halaman masuk: nama pengembang kini tampil di bagian bawah.",
  ] },
  { v: '4.10.2', tgl: '2026-12-25', poin: [
    "Setelan: saat keluar dari akun, isian Draft Survey yang belum disimpan kini disebut dengan jelas dan bisa langsung dibuka lewat tombol Buka Isian. Formulir yang kosong tidak lagi diperingatkan.",
  ] },
  { v: '4.10.1', tgl: '2026-12-24', poin: [
    "Sounding dan Panduan: contoh tabel metode fraksi kini pas di layar HP, tidak lagi keluar dari kotaknya.",
  ] },
  { v: '4.10.0', tgl: '2026-12-24', poin: [
    "QR pada laporan dan BA yang baru dicetak memakai alamat tetap, sehingga tetap bisa dibuka walau alamat SMARTS berganti.",
    "Bila alamat SMARTS berganti, aplikasi memberi tahu dan memandu mengamankan data sebelum pindah.",
  ] },
  { v: '4.9.3', tgl: '2026-12-24', poin: [
    "Sounding: contoh membaca tabel kalibrasi kini menegaskan bahwa Anda cukup mengisi volume dari tabel tangki, sisanya dihitung otomatis. Rumus lengkapnya tetap ada di Panduan.",
  ] },
  { v: '4.9.2', tgl: '2026-12-24', poin: [
    "SMARTS disiapkan agar juga bisa dibuka dari alamat baru. Alamat yang sekarang tetap dipakai seperti biasa dan data tidak berubah.",
  ] },
  { v: '4.9.1', tgl: '2026-12-24', poin: [
    "Kalkulator Sounding: kolom duplo, triplo, serta suhu tengah dan bawah kembali selalu tampil. Satu bacaan tinggi dan satu suhu tetap sudah cukup, sisanya boleh kosong.",
    "Edit sounding: mengubah atau mengosongkan bacaan lalu menekan Batal tidak lagi menghilangkan duplo dan triplo dari data yang tersimpan.",
    "Berpindah ke Ullage lalu kembali ke Tinggi cairan tidak lagi menghapus bacaan yang sudah diisi.",
  ] },
  { v: '4.9.0', tgl: '2026-12-24', poin: [
    "Kalkulator Sounding: duplo, triplo, serta suhu tengah dan bawah kini opsional. Yang tampil cukup satu isian tinggi dan satu isian suhu; bacaan lainnya dibuka lewat tombol \"Duplo, triplo\" dan \"Tengah, bawah\", dan pilihan itu diingat di perangkat.",
    "Peringatan \"diukur kurang dari 3 kali\" dihapus. Peringatan selisih bacaan lebih dari 3 mm atau 5 °C tetap ada.",
  ] },
  { v: '4.8.14', tgl: '2026-12-24', poin: [
    "Menu bawah di HP: garis penanda menu yang sedang dibuka kini berwarna kuning, senada dengan logo SMARTS.",
  ] },
  { v: '4.8.13', tgl: '2026-12-24', poin: [
    "Menu bawah di HP: menu yang sedang dibuka kini ditandai garis biru pendek di atas ikonnya, menggantikan latar biru yang terlalu sempit untuk tulisannya.",
  ] },
  { v: '4.8.12', tgl: '2026-12-24', poin: [
    "Ikon menu Draft Survey kembali berbentuk kapal, dan di HP nama menu kini tertulis kecil di bawah setiap ikon.",
  ] },
  { v: '4.8.11', tgl: '2026-12-24', poin: [
    "Menu bawah di HP dan menu samping di laptop: tinggi kelima ikonnya disamakan supaya terlihat sebaris. Letak dan isi menunya tidak berubah.",
  ] },
  { v: '4.8.10', tgl: '2026-12-24', poin: [
    "Laporan dan Data Master di HP: tombol Sounding Baru, Buat Laporan BA, dan Tambah tidak lagi menutupi nama tangki dan KGM. Tombolnya kini baris penuh di atas menu bawah, hilang saat daftar digulir ke bawah, dan muncul lagi saat digulir ke atas.",
  ] },
  { v: '4.8.9', tgl: '2026-12-24', poin: [
    "Menu Draft Survey: ikonnya diganti menjadi jangkar supaya lebih sederhana dan serasi dengan ikon menu lain. Letak dan isi menunya tidak berubah.",
  ] },
  { v: '4.8.8', tgl: '2026-12-24', poin: [
    "Kalkulator Sounding dan Draft Survey: pesan “tidak boleh negatif” sekarang menyebut cara memperbaikinya, misalnya menghapus tanda minus atau menyalin lagi angkanya dari tabel kalibrasi. Cara menghitungnya tidak berubah.",
  ] },
  { v: '4.8.7', tgl: '2026-12-24', poin: [
    "Laporan, Data Master: sebelum menghapus, SMARTS kini menyebut data yang akan dihapus dan akibatnya, misalnya tabel kalibrasi tangki yang ikut terhapus. Hasil dan laporan yang sudah tersimpan tidak berubah.",
    "Judul halaman Data & Laporan kini Laporan, sama dengan nama menunya. Isi dan letaknya tidak berubah.",
  ] },
  { v: '4.8.6', tgl: '2026-12-24', poin: [
    "Panduan, Latihan: angka pada gambar pita ukur kini ditulis dalam milimeter, misalnya 11.750, sama dengan soal dan jawabannya. Sebelumnya gambar memakai meter (11,75) sehingga membingungkan.",
    "Petunjuk dan pembahasan membaca pita ukur ditulis ulang: cari angka terdekat di bawah batas basah, lalu tambah jumlah garis kecilnya.",
  ] },
  { v: '4.8.5', tgl: '2026-12-24', poin: [
    "Kalkulator Sounding: di HP berlayar sempit, tombol Suhu cairan dan Suhu lain pada Density Cairan tidak lagi keluar dari kartunya saat memakai bahasa Inggris.",
  ] },
  { v: '4.8.4', tgl: '2026-12-23', poin: [
    "Judul isian di semua menu kini lebih gelap dan tebal, sehingga mudah dibedakan dari keterangan di bawahnya dan dari contoh angka di dalam kotak.",
  ] },
  { v: '4.8.3', tgl: '2026-12-23', poin: [
    "Data Master Kapal dan Hitung dari Dua Baris di Kalkulator Draft Survey: bila kenaikan displacement antarbaris tidak cocok dengan TPC-nya, muncul peringatan yang menyebut barisnya. Anda bisa memeriksa lagi atau tetap melanjutkan.",
  ] },
  { v: '4.8.2', tgl: '2026-12-23', poin: [
    "Kalkulator Draft Survey: angka kuning penanda isian kini di depan tulisannya, jadi letaknya sebaris dan lebih mudah dicocokkan dengan gambar dan tabel contoh.",
  ] },
  { v: '4.8.1', tgl: '2026-12-23', poin: [
    "Kalkulator Draft Survey, Letak angka draft: tampilannya lebih rapi. Tombol pilihan letak kini satu baris dan sama tinggi, dan isiannya lebih dekat ke gambarnya.",
    "Kalkulator Draft Survey: Sembunyikan petunjuk kini juga menyembunyikan keterangan gambar, memendekkan catatan jarak kosong, dan menutup kotak bantuan. Kotak bantuan tetap bisa dibuka dengan diketuk.",
  ] },
  { v: '4.8.0', tgl: '2026-12-23', poin: [
    "Panduan › Draft survey di kapal: ada topik baru Macam-macam tabel hidrostatik (nama kolom di buku kapal, cara mengubah tanda LCF, draft moulded, tabel per trim, satuan Inggris) dan Membaca tabel tangki kapal, lengkap dengan contoh hitungan ballast.",
    "Panduan › Istilah: 12 istilah baru di sekitar tabel kapal, misalnya draft moulded, LCB, KM, skala deadweight, pipa sounding, koreksi heel, dan TPI.",
    "Panduan › Latihan › Draft Survey: 14 soal dan 5 jenis hitungan baru tentang tabel hidrostatik dan tabel tangki kapal.",
  ] },
  { v: '4.7.1', tgl: '2026-12-23', poin: [
    "Kalkulator Draft Survey: tombol Sembunyikan petunjuk kini juga menyembunyikan penjelasan arti draft di Bacaan Draft.",
  ] },
  { v: '4.7.0', tgl: '2026-12-23', poin: [
    "Panduan › Istilah: ada kelompok baru Kapal & Draft berisi 31 istilah, misalnya quarter mean, displacement, TPC, konstanta kapal, dan ballast. Jenis Barang dan Mutu digabung menjadi Barang & Mutu.",
    "Istilah lain ditambah: VCF, BSW, density 15 °C, air bebas, minyak bumi, dan curah padat. Istilahnya juga bisa diketuk langsung di teks Panduan dan di penjelasan tombol tanda tanya.",
    "Semua istilah dicek ulang. Penjelasan ullage, trim, dan draft survey disesuaikan dengan menu yang ada sekarang, serta suhu bongkar muat olein dan edisi SNI CPO diperbarui.",
  ] },
  { v: '4.6.7', tgl: '2026-12-23', poin: [
    "Video tutorial di HP Android: layar penuh tidak lagi memunculkan pesan bawaan Chrome, dan kini ada tombol X untuk keluar. Tombol Kembali juga bisa dipakai.",
  ] },
  { v: '4.6.6', tgl: '2026-12-23', poin: [
    "Ikon SMARTS saat dipasang di laptop dan HP diarahkan ke logo terbaru. Bila ikon lama masih tampil, perbarui atau pasang ulang aplikasinya dari browser.",
  ] },
  { v: '4.6.5', tgl: '2026-12-23', poin: [
    "Panduan › Video tutorial di laptop: tekan panah kiri atau kanan di keyboard untuk mundur atau maju 5 detik. Langsung bisa dipakai begitu video dibuka, berguna bila tulisannya belum selesai dibaca.",
  ] },
  { v: '4.6.4', tgl: '2026-12-23', poin: [
    "Panduan › Latihan di laptop lebih ringkas: jenis soal tampil empat kolom dan Paket lengkap dua kolom, jadi semua pilihan lebih mudah terlihat sekaligus.",
    "Panduan › Istilah di laptop: kotak cari kini sebaris dengan pilihan Panduan, Istilah, dan Latihan. Tautan ke situs Peta Produk Sawit pindah ke bawah daftar.",
  ] },
  { v: '4.6.3', tgl: '2026-12-23', poin: [
    "Video tutorial di Panduan kini lebih tajam, tidak pecah lagi saat layar berganti, terutama di laptop.",
    "Keenam video dipersingkat dari sekitar 3,5–4 menit menjadi sekitar 2,5–3 menit: bagian yang diam dipangkas dan pengisian yang berulang dipercepat. Daftar bagiannya mengikuti waktu yang baru.",
    "Musik videonya diganti dengan yang lebih bersemangat.",
  ] },
  { v: '4.6.2', tgl: '2026-12-23', poin: [
    "Periksa Pembaruan kini menyebut nomor versi baru yang siap dipasang. Pemberitahuan versi baru juga menampilkan nomornya.",
    "Sebutan \"PIN Laporan BA\" diganti menjadi \"PIN\" saja, karena PIN yang sama juga dipakai untuk membuka aplikasi yang terkunci.",
  ] },
  { v: '4.6.1', tgl: '2026-12-23', poin: [
    "Setelan di laptop: pilihan Akun, Aplikasi, dan Info kini sebaris dengan kotak cari, masing-masing lurus dengan kolom kartu di bawahnya.",
  ] },
  { v: '4.6.0', tgl: '2026-12-23', poin: [
    "Panduan › Latihan: ada pilihan baru Draft Survey, berisi 49 soal pengetahuan dan 21 jenis hitungan khusus curah di kapal. Hitungannya diketik sendiri, angkanya baru setiap kali, dan langkahnya dibahas.",
    "Paket Draft Survey bertambah 4 kasus menjadi 15: lambung melengkung (hogging dan sagging), density air berlapis di muara, bongkar sebagian muatan, dan kapal yang sudah berisi muatan lain.",
    "Soal sounding bertambah 10 soal pengetahuan dan 6 jenis hitungan, antara lain air bebas, tabel ullage, koreksi trim tangki kapal, volume 15 °C, BSW, dan berat di udara.",
    "Latihan Campuran kini memuat sounding dan draft survey. Permainan Urutkan Langkah punya urutan baru: draft survey saat kapal muat.",
  ] },
  { v: '4.5.3', tgl: '2026-12-23', poin: [
    "Panduan di laptop: kotak cari kini sebaris dengan pilihan Panduan, Istilah, dan Latihan, dan lebarnya lurus dengan isi di bawahnya.",
  ] },
  { v: '4.5.2', tgl: '2026-12-23', poin: [
    "Kebijakan Privasi dilengkapi: masukan, laporan bug, dan catatan teknis tetap tersimpan setelah akun dihapus, dan alamat IP dicatat dalam bentuk sidik saat Anda meminta kode lewat email. Cara SMARTS menyimpan data tidak berubah. Persetujuan diminta satu kali lagi karena isinya berubah.",
  ] },
  { v: '4.5.1', tgl: '2026-12-23', poin: [
    "Kalkulator Sounding di HP: baris pada gambar tangki (bacaan, tinggi meja, V1, V2) lebih tinggi sehingga mudah diketuk.",
    "Panduan di laptop: Asisten SMARTS menjadi panel tetap di sisi kanan setinggi layar, tidak lagi mengambang di tengah halaman.",
    "Setelan › Akun: Akun & Sinkronisasi kini tepat di bawah profil, dan PIN Laporan BA sesudahnya. Di laptop kedua kolomnya jadi seimbang.",
  ] },
  { v: '4.5.0', tgl: '2026-12-23', poin: [
    "Baru di Panduan › Latihan: Paket lengkap. Ada 11 kasus sounding dan 11 kasus draft survey, masing-masing dikerjakan langkah demi langkah dari awal sampai akhir dengan mengisi jawaban sendiri. Angkanya baru setiap kali dimulai.",
    "Kasusnya berbeda-beda: tangki tegak, tangki rebah, dan tangki kapal; tabel per cm, fraksi, cincin, dan ullage; air bebas dan minyak bumi; tongkang sampai Panamax; angka draft di luar FP dan AP; LCF dengan acuan dan tanda berbeda; serta konstanta minus.",
    "Ada dua cara mengerjakan. Belajar memberi petunjuk, dua kali kesempatan, dan pembahasan di setiap bagian. Ujian tanpa petunjuk, dengan waktu berjalan, dan dinilai di akhir. Yang belum selesai bisa dilanjutkan nanti di perangkat yang sama.",
  ] },
  { v: '4.4.7', tgl: '2026-12-23', poin: [
    "Kebijakan Privasi dan cara menghapus akun sekarang punya halaman web sendiri yang bisa dibuka tanpa masuk akun. Tautannya ada di Setelan › Info, paling bawah.",
  ] },
  { v: '4.4.6', tgl: '2026-12-23', poin: [
    "Memuat ulang aplikasi tepat setelah menutup pop-up tidak lagi batal.",
  ] },
  { v: '4.4.5', tgl: '2026-12-23', poin: [
    "Panduan di HP: ketiga video tutorial sekarang tersusun ke bawah dan langsung terlihat semua, tidak perlu digeser ke samping.",
    "Asisten SMARTS: saran pertanyaan tidak lagi terpotong. Ketuk Topik lainnya untuk melihat saran selebihnya.",
  ] },
  { v: '4.4.4', tgl: '2026-12-23', poin: [
    "Angka di bulatan kuning, misalnya di Kalkulator Draft Survey, sekarang tepat di tengah.",
  ] },
  { v: '4.4.3', tgl: '2026-12-23', poin: [
    "Data Master di HP: keenam jenis data, termasuk Jenis Barang, sekarang langsung terlihat dalam dua baris. Tidak perlu digeser ke samping lagi.",
  ] },
  { v: '4.4.2', tgl: '2026-12-23', poin: [
    "Mode gelap: tulisan peringatan, pesan salah, dan tombol hapus sekarang jelas terbaca.",
    "Judul halaman dan tombol Kosongkan tidak lagi terpotong di HP, juga saat offline. Tanda koneksi di HP kini berupa ikon saja.",
    "Aplikasi lebih hemat data saat pertama dibuka.",
  ] },
  { v: '4.4.1', tgl: '2026-12-23', poin: [
    "Pemakaian memori tidak lagi bertambah sedikit demi sedikit setiap kali menu Laporan atau daftar A–Z (Istilah dan Pilih Kantor) dibuka.",
  ] },
  { v: '4.4.0', tgl: '2026-12-23', poin: [
    "Video tutorial di Panduan sekarang ada versi laptop. Di laptop versi itu langsung tampil, dan Anda bisa memilih HP atau Laptop.",
    "Musik di semua video tutorial diganti dengan yang lebih ceria.",
    "Video draft survey menjelaskan cara mengisi letak angka draft.",
    "Di laptop, hasil pencarian Panduan tampil di kolom kiri, tidak lagi menyisakan ruang kosong, dan petunjuk di Rincian Perhitungan tidak terpotong.",
  ] },
  { v: '4.3.0', tgl: '2026-12-23', poin: [
    "Letak angka draft terhadap FP, tengah kapal, dan AP sekarang langsung tampil di Data Kapal, tidak perlu dibuka dulu. Bila jarak haluan atau buritan kosong, ada pengingatnya.",
    "Letaknya cukup dipilih, di depan atau di belakang titik ukur. Tanda plus atau minus dibuat otomatis, dan gambar kapalnya mengikuti pilihan Anda.",
    "Ada penjelasan cara mengenali FP, AP, dan tengah kapal, serta arti aft dan fwd di buku stabilitas.",
    "PDF Laporan Draft Survey menulis letak angka draft dengan kata, misalnya di belakang FP. Bila jaraknya kosong, tertulis Tidak diisi, bukan lagi dianggap tepat.",
  ] },
  { v: '4.2.2', tgl: '2026-12-23', poin: [
    "Video tutorial draft survey dan kenalan dengan SMARTS disesuaikan dengan gambar cara membaca angka draft yang baru.",
  ] },
  { v: '4.2.1', tgl: '2026-12-23', poin: [
    "Cara membaca angka draft lebih ringkas: gambar angka yang membingungkan dihapus, cukup gambar arti draft dan simulasinya.",
    "Air di simulasi draft lebih mudah ditarik di HP: bisa dipegang di sekitar garis air, atau ketuk di mana saja pada gambar.",
  ] },
  { v: '4.2.0', tgl: '2026-12-23', poin: [
    "Baru: tiga video tutorial di awal menu Panduan, yaitu kenalan dengan SMARTS, sounding sampai jadi Laporan BA, dan draft survey sampai jadi laporan.",
    "Ketuk judul bab di bawah video untuk langsung ke bagian yang dicari. Penjelasannya tertulis di layar, tanpa suara narasi.",
    "Perbaikan: zona waktu sounding pada akun yang baru dibuat langsung mengikuti kantor yang dipilih, tidak lagi terisi WIT.",
  ] },
  { v: '4.1.6', tgl: '2026-12-23', poin: [
    "Gambar tangki 3D di mode Ullage kini sesuai cara ukurnya: pita berhenti di permukaan cairan, dan ullage, tinggi acuan, serta tinggi cairan digambar terpisah. Berlaku untuk tangki darat dan tangki kapal.",
    "Di Panduan › Apa itu sounding?, gambar tangki bisa dipilih antara Tinggi cairan dan Ullage.",
    "Contoh angka dan petunjuk kolom berikutnya di mode Ullage kini memakai angka ullage, bukan tinggi cairan.",
    "Gambar tangki yang hampir kosong lebih mudah dibaca: tulisan dan titik suhunya tidak lagi bertumpuk.",
    "Titik pengambilan contoh bagian atas di Panduan digambar pada kedalaman yang benar, yaitu sepersepuluh dari permukaan.",
  ] },
  { v: '4.1.5', tgl: '2026-12-23', poin: [
    "Cara membaca angka draft kini punya simulasi: tinggi air bisa digeser sendiri, dan bacaannya langsung dijelaskan.",
    "Pilih Berombak untuk melihat air naik turun. Air tertinggi dan terendah dicatat di lima ombak, lalu dirata-rata menjadi bacaan draft. Ada di kalkulator Draft Survey dan di Panduan.",
  ] },
  { v: '4.1.4', tgl: '2026-12-23', poin: [
    "Panduan › Memakai SMARTS: alur kerja, cara pakai, perbaikan data, dan pertanyaan umum kini menjelaskan Sounding dan Draft Survey, tidak lagi hanya Sounding.",
    "Asisten SMARTS ikut menjelaskan alur Draft Survey, dan tautan \"Baca selengkapnya\" untuk metode tabel sudah membuka bagian yang benar.",
    "Contoh Laporan Jadi di Panduan kini memuat Laporan Draft Survey.",
    "Sidik jari / Face ID dan Kunci otomatis tidak perlu diatur ulang setelah keluar akun: setelannya kembali sendiri saat akun yang sama masuk lagi di perangkat itu.",
    "Ikon Sounding di menu diganti menjadi gambar tangki berisi cairan, dan garis semua ikon menu dibuat lebih tipis.",
    "Di laptop berlayar kecil, tombol Simpan dan rincian di kolom kanan Kalkulator tidak lagi terpotong.",
  ] },
  { v: '4.1.3', tgl: '2026-12-23', poin: [
    "Nama akun \"Dinas\" diganti menjadi \"Pegawai\". Email, password, data, dan fiturnya tetap sama, jadi tidak perlu mendaftar ulang.",
    "Laporan Hitung dan Laporan Draft Survey (PDF): logo instansi di kop dihapus. Isi dan hasil hitungnya tidak berubah.",
  ] },
  { v: '4.1.2', tgl: '2026-12-23', poin: [
    "Draft Survey: istilah \"sarat\" diganti menjadi \"draft\" di semua layar, panduan, dan laporan PDF, sesuai istilah yang biasa dipakai di lapangan. Rumus dan hasil hitungnya tidak berubah.",
  ] },
  { v: '4.1.1', tgl: '2026-12-23', poin: [
    "Laptop berlayar kecil: angka di kolom Sounding dan Draft Survey tidak lagi terpotong. Sebelumnya, misalnya, tinggi 12345 hanya terlihat 123. Hasil hitungnya sejak awal tetap benar.",
  ] },
  { v: '4.1.0', tgl: '2026-12-23', poin: [
    "Sounding: gambar tangki kini 3D dan bisa diputar. Tinggi cairan, meja ukur, dan suhunya mengikuti isian Anda. Tangki kapal juga punya gambarnya sendiri.",
    "Sounding: ada contoh cara mengambil angka dari tabel kalibrasi, untuk metode interpolasi dan fraksi, tepat di atas kolom isiannya.",
    "Draft Survey: gambar kapal diberi tulisan DEPAN (haluan) dan BELAKANG (buritan). Haluannya berwarna merah, dan panah di air menunjukkan arah depan kapal.",
    "Draft Survey: arti sarat dan cara membaca angkanya di lambung dijelaskan dengan gambar. Setiap kolom diberi keterangan singkat, dan terjemahan Inggris dan Mandarinnya diperbaiki.",
    "Pencarian: kata yang cocok ditandai kuning, termasuk di Riwayat Pembaruan, Peraturan Rujukan, Laporan, Istilah, dan Data Master. Bila yang cocok tidak tampil di kartu, misalnya nama petugas, isiannya ikut ditulis.",
    "Panduan: ada kotak cari. Ketuk hasilnya untuk langsung membuka bagian yang memuat kata itu.",
  ] },
  { v: '4.0.2', tgl: '2026-12-23', poin: [
    "Laporan sounding hanya menampilkan bacaan yang diisi. Bila tinggi atau suhu diukur sekali, kolom duplo, triplo, titik suhu lain, dan rata-rata tidak ikut tercetak. Halaman hasil pindai QR dan rincian pembulatan mengikuti.",
    "Batas tanggung jawab di Disclaimer disederhanakan: pembulatan atau logika perhitungan yang ternyata kurang tepat tetap tercakup. Persetujuan diminta sekali lagi.",
  ] },
  { v: '4.0.1', tgl: '2026-12-23', poin: [
    "Petunjuk di setiap kolom kini bisa ditampilkan dan disembunyikan langsung dari tulisannya di atas kalkulator, baik Sounding maupun Draft Survey. Tidak perlu lagi lewat tombol Bantuan.",
    "Ikon menu Sounding diganti menjadi gambar tangki, dan penanda menu yang aktif tepat di tengah ikonnya.",
    "Contoh angka di kotak isian kini seragam: angkanya saja. Beberapa teks yang belum diterjemahkan, seperti di Hitung dari Dua Baris, sudah tersedia dalam bahasa Inggris dan Mandarin.",
    "SMARTS kini singkatan dari Survey & Measurement App for Reports, Tanks & Ships.",
    "Batas tanggung jawab di Disclaimer diperjelas, termasuk untuk kesalahan rumus, pembulatan, dan logika aplikasi. Karena isinya berubah, persetujuan diminta sekali lagi.",
  ] },
  { v: '4.0.0', tgl: '2026-12-23', poin: [
    "Menu Hitung kini menjadi dua menu di bawah: Sounding dan Draft Survey. Tombol di atas kalkulator dirapikan menjadi satu baris saja, dan keduanya punya Contoh, Periksa, Lipat, Bantuan, dan Kosongkan.",
    "Draft survey diisi seperti sounding: angkanya dulu untuk satu kali baca, baru nama kapal, waktu, dan keterangan lain saat disimpan. Survei kedua boleh beda hari, lalu laporannya dibuat dengan memilih survei awal dan akhir dari kapal yang sama. Laporan lama tetap ada.",
    "Pengaman pengisian draft survey: bacaan yang terpuntir, displacement salah baris, density keliru, atau kapal yang lebih ringan daripada kapal kosong ditolak, disertai kemungkinan penyebabnya.",
    "Gambar kapal tiga dimensi mengikuti bacaan sarat: panah menunjukkan sisi yang lebih dalam, dan gambarnya bisa diputar. Letak angka sarat dan cara membaca tabel hidrostatik kini punya contoh bergambar.",
    "Rincian Pembulatan kini ada juga di draft survey, dari sarat rata-rata sampai displacement bersih.",
    "Data Master menyimpan kapal beserta tabel hidrostatiknya. Angka tabelnya lalu terisi dengan satu ketukan, termasuk bila saratnya ada di antara dua baris.",
    "Menu Laporan dikelompokkan menjadi Sounding, Draft Survey, dan Data Master, sehingga tidak berderet panjang. Kode cek kini berbentuk tombol dengan ikon salin.",
    "Pembaca angka saat mengetik kini melayang di bawah kolom, jadi kolom di sebelahnya tidak bergeser. Panduan draft survey juga dilengkapi: membaca sarat, membaca tabel, dan arti konstanta kapal.",
  ] },
  { v: '3.27.0', tgl: '2026-12-23', poin: [
    "Draft survey kini tersimpan di akun Dinas dan muncul di semua perangkat Anda, seperti sounding. Yang sudah ada di perangkat ini ikut dikirim otomatis.",
    "Draft survey yang belum sampai ke server diberi tanda di menu Laporan. Peringatan saat keluar hanya muncul bila masih ada yang belum terkirim.",
    "Kebijakan Privasi diperbarui: draft survey termasuk data yang disimpan di server, sehingga persetujuan diminta sekali lagi.",
  ] },
  { v: '3.26.1', tgl: '2026-12-22', poin: [
    "Logo diganti lagi: empat seperempat lingkaran yang membentuk huruf S.",
  ] },
  { v: '3.26.0', tgl: '2026-12-22', poin: [
    "Draft Survey kini setara dengan Sounding: dipilih langsung di atas menu Hitung, diisi dalam empat langkah dengan gambar kapal, dan punya daftar, rekap, serta ekspor Excel sendiri di menu Laporan.",
    "Laporan Draft Survey memakai tata letak yang sama rapi dengan Laporan Hitung, lengkap dengan QR dan kode cek yang bisa diperiksa di halaman Cek Kode.",
    "Logo baru: atap tangki dan lambung kapal di satu garis air, karena SMARTS menghitung keduanya.",
    "Kartu di menu Laporan lebih ringkas: beratnya dalam KGM saja, dengan kode cek tepat di bawahnya. Tombol sinkron dan salin dihapus.",
    "Data menyesuaikan sendiri: bila nama di Data Master atau angka sounding berubah, dokumen yang belum dicetak ikut berubah. Dokumen yang sudah dicetak baru berubah setelah Anda setujui.",
    "Panduan: kotak bergambar tangki di bagian atas dihapus, dan ada topik baru Draft survey di kapal.",
    "Laptop: Panduan dan Setelan memakai seluruh lebar layar, tanpa ruang kosong di kanan.",
  ] },
  { v: '3.25.1', tgl: '2026-12-22', poin: [
    "Menu bawah di HP kembali hanya ikon, karena nama halamannya sudah ada di bagian atas.",
  ] },
  { v: '3.25.0', tgl: '2026-12-22', poin: [
    "Perbaikan angka: setelah menyimpan sounding Minyak bumi, isian berikutnya tetap Minyak bumi. Sebelumnya kembali ke Barang umum dengan density 15 °C, sehingga hasilnya bisa keliru. Periksa lagi sounding setelah versi 3.24.0.",
    "Isian lama tidak lagi terbawa: VCF dan BSW dikosongkan saat menyalin sounding, tinggi acuan dan air bebas saat berganti tangki. Angka seperti 12.345 di Draft Survey kini ditahan sampai penulisannya jelas.",
    "Hitung di HP: Daftar Periksa, Draft Survey, dan Coba Data Contoh kini terlihat utuh. Teks peringatan lebih gelap agar terbaca di bawah matahari.",
    "Laporan terbuka lebih cepat bila datanya ratusan: kartu berikutnya muncul saat Anda menggulir.",
    "Asisten bisa menjawab tentang ullage, air di dasar tangki, minyak bumi, dan draft survey. Formulir Draft Survey dilengkapi arti istilahnya.",
    "Sebelum keluar akun, SMARTS mengingatkan bila ada draft survey yang akan hilang. Hapus Semua Data kini juga menghapus draft survey.",
    "Warna latar kembali kebiruan seperti sebelum versi 3.23.0.",
  ] },
  { v: '3.24.1', tgl: '2026-12-22', poin: [
    "Layar pertama lebih ringan: bagian yang jarang dipakai baru dimuat sesudahnya. Tampilan dan cara pakainya tidak berubah.",
  ] },
  { v: '3.24.0', tgl: '2026-12-22', poin: [
    "Hitung: bila yang diukur ruang kosong, pilih Ullage di Langkah 1. Tinggi cairan dihitung dari tinggi acuan.",
    "Hitung: air di dasar tangki bisa dikurangkan lewat isian Volume Air Bebas di Langkah 3.",
    "Hitung: untuk minyak bumi, isi density 15 °C, VCF dari tabel ASTM 54, dan BSW. Massanya bisa di ruang hampa atau di udara.",
    "Tangki kapal: koreksi trim dan heel bisa dihitung dari draft kapal dan dua kolom tabel kapal.",
    "Baru: Draft Survey untuk curah padat seperti batu bara dan pupuk, lengkap dengan laporan PDF. Datanya tersimpan di perangkat ini dan ikut Cadangan Data.",
  ] },
  { v: '3.23.0', tgl: '2026-12-22', poin: [
    "Tampilan laptop baru: menu di samping, Hitung dua kolom dengan hasil yang selalu terlihat, dan daftar Laporan berupa tabel yang bisa diurutkan. Fitur Ringkas dan Lipat semua tetap ada di HP.",
    "Pintasan keyboard di laptop: Alt + 1 sampai 4 untuk pindah menu, Ctrl + S untuk menyimpan sounding (Option dan Command di Mac), dan garis miring untuk mencari.",
    "HP: menu yang sedang dibuka kini bertulisan, warna latar lebih hangat, huruf kecil sedikit diperbesar, dan bentuk sakelar mengikuti Android atau iPhone.",
    "Setelan: ada kotak cari untuk menemukan menu dan setelan di seluruh aplikasi.",
    "Hitung: density terakhir tangki yang dipilih ditawarkan, sehingga cukup satu ketukan bila barangnya sama.",
    "Daftar akun: password cukup diketik satu kali, dan email dinas otomatis dipilihkan sebagai akun Dinas. Sapaan yang menutupi layar dihapus.",
    "Survei singkat satu pertanyaan muncul di Laporan, paling sering sekali dalam 90 hari di perangkat yang sama, dan boleh dilewati.",
  ] },
  { v: '3.22.1', tgl: '2026-12-22', poin: [
    "Masukan & Lapor Bug: pengirim mendapat email terima kasih sebagai tanda terima, paling banyak satu kali sehari.",
    "Cek Kode Dokumen: Laporan Hitung yang dibuka dari Laporan BA kini kembali ke Laporan BA itu dulu, termasuk lewat tombol Kembali HP.",
  ] },
  { v: '3.22.0', tgl: '2026-12-22', poin: [
    "Peraturan Rujukan: ada kotak pencarian untuk nomor, judul, kegunaan, dan status peraturan.",
    "Sounding: ada tombol Rekap seperti di Laporan BA. Isinya jumlah sounding dan hasil terakhir tiap tangki per bulan, dan bisa diekspor ke Excel.",
    "Ekspor ke Excel di Setelan: pilih data yang diperlukan (Sounding, Laporan BA, Rincian Tangki BA) dan tanggalnya. Tanpa memilih apa pun, semua data ikut.",
    "Asisten SMARTS: percakapan kini digulir di dalam kotaknya sendiri, dan pertanyaan sebelumnya tetap terlihat tanpa harus mengetuk tombol.",
    "Hapus Akun: ada tombol Unduh Cadangan Data, dan email acuan tidak lagi terlihat seperti kolom isian.",
    "Daftar Sounding dan Laporan BA yang masih kosong memberi tahu bahwa contoh laporan ada di menu Panduan. Bila contohnya disembunyikan, ada tombol untuk membukanya lagi.",
    "Masukan & Lapor Bug: setelah terkirim, ada keterangan bahwa masukan sudah sampai ke email pengembang.",
  ] },
  { v: '3.21.1', tgl: '2026-12-22', poin: [
    "Kalkulator: Rincian Perhitungan menampilkan angka asal tiap hasil, sama dengan halaman Cek Kode. Rincian Perhitungan dan Pembulatan dibuka dengan mengetuk judulnya, seperti Langkah 1–4.",
    "Data contoh: tombol Simpan disembunyikan karena data contoh memang tidak bisa disimpan.",
    "Pemberitahuan tidak lagi menumpuk dan menutupi layar.",
    "Laporan BA: tombolnya menjadi Simpan Perubahan saat mengedit, dan Jumlah Barang baru tampil setelah soundingnya dipilih.",
    "Layar sempit: angka tabel kalibrasi 7 digit tidak lagi terpotong.",
    "Daftar Periksa: ada garis kemajuan. Pilihan saringan tanggal kini muat di satu layar.",
  ] },
  { v: '3.21.0', tgl: '2026-12-22', poin: [
    "Kalkulator dan Laporan BA: saat mengedit data atau memakai data contoh, ada bilah berwarna yang tetap terlihat walau digulir. Tombolnya menjadi Simpan Perubahan, dan Batal bertanya dulu bila ada yang sudah diubah.",
    "Cek Kode Dokumen: halaman hasil dirancang ulang. Setiap isian ditulis di bawah labelnya, dan perhitungan disusun berurutan lengkap dengan angka asalnya.",
    "Cek Kode Dokumen: penjelasan hasil diperjelas. Data yang tampil adalah isi dokumen saat dicetak dari SMARTS, untuk dicocokkan dengan dokumen fisik.",
    "Panduan: sebelas bagian dikelompokkan menjadi tiga topik (Memakai SMARTS, Sounding di lapangan, Rumus dan peraturan) tanpa nomor, sehingga halamannya lebih ringkas.",
    "Tombol kembali kini menempati tempat logo di kiri atas, sehingga judul tidak bergeser.",
    "Masukan & Lapor Bug: tombol Kirim ke GitHub dihapus. Keterangan panjang di sini, Perangkat & Sesi, Pembulatan, dan Cadangan Data diringkas; rinciannya bisa dibuka bila perlu.",
  ] },
  { v: '3.20.0', tgl: '2026-12-22', poin: [
    "Data & Laporan: daftar Sounding dan Laporan BA bisa disaring menurut tanggal (hari ini, 7 hari, bulan ini, atau rentang pilihan sendiri).",
    "Panduan: bagian baru Kesalahan yang sering terjadi, berisi hal kecil yang membuat hasil salah, dokumen bermasalah, atau petugas celaka, beserta cara menghindarinya.",
    "Kalkulator: ada pembatas antara langkah yang diisi sendiri dan rincian yang dihitung otomatis. Lipat semua kini ikut melipat kedua rincian. Tombol Isi Data Contoh berganti nama menjadi Coba Data Contoh.",
    "Cek Kode Dokumen: formulir dan halaman hasil dirancang ulang, lebih pendek, dan setiap hasil hitung disertai asal rumusnya.",
    "Peraturan Rujukan: PDF kini benar-benar terunduh ke HP dengan keterangan ukuran dan tempat menyimpannya, sehingga bisa dibuka di aplikasi PDF yang punya pencarian. Status tiap peraturan lebih mudah dilihat.",
    "Tampilan baru untuk konfirmasi hapus, Ganti Password, Perangkat & Sesi, Hapus Akun, PIN Laporan BA, dan Contoh Laporan Jadi. Pilihan petunjuk, salin kode, dan jumlah data pindah ke kartu Kemudahan di Setelan › Aplikasi.",
    "Tanda koneksi di kanan atas kini berupa ikon yang bentuknya berbeda untuk online, mengirim, tertahan, dan offline, jadi tidak hanya mengandalkan warna.",
    "Lapor Bug: info perangkat ikut disertakan sejak awal agar masalah lebih cepat ditelusuri. Untuk Saran dan Pertanyaan tetap mati, dan pilihannya selalu bisa diubah.",
    "Halaman Panduan tidak lagi tersangkut saat digulir dari kotak Asisten SMARTS.",
    "Banyak kalimat diperpendek dan dibuat lebih jelas. PDF contoh kini bertanda CONTOH - DATA FIKTIF, JANGAN DIPAKAI.",
  ] },
  { v: '3.19.1', tgl: '2026-12-22', poin: [
    "Data di server kini dicadangkan setiap minggu, agar bisa dipulihkan bila server rusak.",
    "Kebijakan Privasi: ditambah keterangan bahwa data yang sudah dihapus masih dapat tersimpan di cadangan server paling lama 14 hari. Karena itu, persetujuan diminta sekali lagi.",
  ] },
  { v: '3.19.0', tgl: '2026-12-22', poin: [
    "Halaman Cek Kode dan QR: sebagian angka NIP dan NPWP kini disamarkan, karena halaman itu bisa dibuka siapa saja yang memegang QR. PDF yang Anda cetak dari aplikasi tetap menampilkan nomor lengkap.",
    "Bila aplikasi mengalami gangguan, jenis dan letak gangguannya dikirim otomatis ke pengembang agar cepat diperbaiki. Isi data, nama, dan akun tidak disertakan.",
    "Pendaftaran akun Dinas dibatasi per jaringan, dan sebagian kuota email harian dicadangkan untuk Lupa password, agar pendaftaran palsu tidak mengganggu pengguna lain.",
    "Kebijakan Privasi diperbarui sesuai perubahan di atas, jadi persetujuan diminta sekali lagi.",
    "Tulisan label Contoh lebih mudah dibaca di tema terang dan gelap.",
  ] },
  { v: '3.18.1', tgl: '2026-12-22', poin: [
    "Sinkronisasi: perubahan atau penghapusan data tidak lagi hilang bila jam di salah satu perangkat terlalu maju.",
  ] },
  { v: '3.18.0', tgl: '2026-12-22', poin: [
    "Laporan › Laporan BA: tombol Rekap baru menampilkan jumlah barang per bulan, per tangki atau per perusahaan, dan bisa diekspor ke Excel. Rekap dihitung dari Laporan BA menurut tanggal BA-PFP.",
  ] },
  { v: '3.17.2', tgl: '2026-12-21', poin: [
    "Peraturan Rujukan: ditambah PER-14/BC/2024 tentang pengujian contoh barang di BLBC, dengan Salinan GitHub.",
  ] },
  { v: '3.17.1', tgl: '2026-12-21', poin: [
    "Peraturan Rujukan: tujuh PMK yang baru ditambahkan kini punya Salinan GitHub. Tautan Situs Resmi PMK 9 Tahun 2026 diperbaiki karena berkas di situs sebelumnya berisi peraturan lain.",
  ] },
  { v: '3.17.0', tgl: '2026-12-21', poin: [
    "Latihan: empat permainan singkat baru (Baca Pita, Titik Sampling, Urutkan Langkah, Tebak Istilah), 20 soal pengetahuan baru, dan tiga jenis hitungan baru. Istilah bertambah 14, dan kelompoknya kini urut abjad.",
    "Panduan: simulasi tangki yang bisa digeser untuk melihat pengaruh tinggi dan suhu pada berat, serta alur perbaikan data bila angka sounding atau isi Laporan BA keliru.",
    "Peraturan Rujukan: ditambah tujuh peraturan tentang pemeriksaan fisik impor, bea keluar, pungutan ekspor, dan BLBC. Kata \"dasar\" untuk peraturan di Panduan diganti \"rujukan\".",
    "Kalkulator: Ringkas, Lipat semua, Bantuan, dan Kosongkan kini menjadi satu baris tombol ikon.",
    "Setelan › Akun disusun ulang: PIN di atas, sinkronisasi di bawahnya, lalu Keluar dan Hapus akun di paling bawah. Nama dan NIP yang terikat ke akun tampil sebagai teks bergembok, bukan kolom isian.",
    "Perbaikan: pilihan waktu Kunci otomatis tidak lagi bergeser bila PIN dibatalkan. Halaman login muat satu layar tanpa digulir. Setelah ajakan pasang ditutup, aplikasi menunjukkan tempat memasangnya nanti: Setelan › Aplikasi.",
    "Kalimat yang kaku di tampilan Indonesia dan Inggris dirapikan.",
  ] },
  { v: '3.16.0', tgl: '2026-12-21', poin: [
    "Contoh laporan jadi untuk akun Dinas: selama daftar Sounding atau Laporan BA masih kosong, tampil contoh dari tangki darat dan tangki kapal, metode interpolasi dan fraksi. PDF-nya bisa dibuka dan bertanda CONTOH di setiap halaman. Datanya fiktif, tidak tersimpan, dan selalu bisa dilihat lagi dari menu Panduan.",
    "Kalkulator untuk pengguna baru kini dimulai dengan Tampilan ringkas, dengan ajakan menampilkan petunjuk bila perlu. Tombol Isi Data Contoh selalu tampil. Pengguna lama tidak berubah.",
    "Tombol ? di atas Kalkulator kini menawarkan tiga pilihan: petunjuk di setiap kolom, data contoh, atau Panduan.",
    "Pasang Aplikasi: pesan \"terpasang\" di Android baru muncul setelah aplikasinya benar-benar ada di perangkat, dan hanya sekali. Sebelumnya muncul bersamaan dengan pesan \"sedang dipasang\".",
    "Tampilan: Ketentuan, Kebijakan Privasi, dan Disclaimer di Setelan kini berupa kartu lipat dengan panah kecil, bukan segitiga. Catatan pada hasil Cek Kode disusun ulang agar mudah dibaca. Pilihan jenis tangki ditulis Tangki Darat dan Tangki Kapal.",
  ] },
  { v: '3.15.1', tgl: '2026-12-21', poin: [
    "Kode verifikasi dan lupa password: bila server menolak karena pemeriksaan reCAPTCHA gagal, aplikasi kini menjelaskan sebabnya dan cara mengatasinya. Lapor Bug tetap bisa dikirim dalam keadaan itu.",
  ] },
  { v: '3.15.0', tgl: '2026-12-21', poin: [
    "Bila server menolak karena pemeriksaan reCAPTCHA gagal (misalnya diblokir jaringan), aplikasi tetap bisa dipakai dengan data di perangkat. Status sinkronisasi menjadi Tertahan, dan semua perubahan dikirim otomatis setelah pemeriksaan berhasil.",
  ] },
  { v: '3.14.2', tgl: '2026-12-21', poin: [
    "Pasang Aplikasi: tombolnya kini menunggu browser siap sebentar, lalu langsung membuka dialog pemasangan. Sebelumnya petunjuk manual bisa muncul terlalu cepat, atau muncul setelah pemasangan dibatalkan.",
    "Bila aplikasi sudah terpasang, tombolnya memberi tahu. Petunjuk manual, yang hanya tampil bila browser tidak bisa memasang otomatis, lebih mudah dibaca.",
  ] },
  { v: '3.14.1', tgl: '2026-12-21', poin: [
    "Perbaikan bug: mengetuk Simpan dua kali dengan cepat bisa menyimpan Data Master atau sounding yang sama dua kali. Sekarang ketukan kedua diabaikan sampai penyimpanan selesai.",
  ] },
  { v: '3.14.0', tgl: '2026-12-21', poin: [
    "Pemeriksaan keaslian aplikasi: permintaan ke server kini diberi tanda bahwa asalnya dari SMARTS yang asli, lewat Firebase App Check dan reCAPTCHA milik Google. Tujuannya mencegah bot dan penyalahgunaan server. Tidak ada yang perlu Anda lakukan, dan aplikasi tetap berjalan bila jaringan memblokir reCAPTCHA.",
    "Kebijakan Privasi: ditambah penjelasan reCAPTCHA dan data yang dapat diproses Google. Persetujuan diminta satu kali lagi karena isinya berubah.",
  ] },
  { v: '3.13.0', tgl: '2026-12-21', poin: [
    "Pulihkan cadangan lebih aman: isi file diperiksa dan diringkas dulu, lalu Anda memilih Gabungkan, Ganti semua, atau menutupnya tanpa perubahan. Sebelumnya tombol Batal justru menggabungkan data. Menggabungkan tidak lagi menimpa data yang lebih baru, dan bila pemulihan gagal di tengah jalan, data lama tetap utuh.",
    "Halaman login lebih cepat tampil: formulir langsung bisa diisi selagi layanan akun dimuat di belakangnya.",
    "Lebih tahan gangguan: sambungan ke penyimpanan perangkat yang terputus dibuka lagi otomatis. Bila terjadi galat tak terduga atau penyimpanan penuh, aplikasi memberi tahu dan menyediakan tombol Laporkan.",
    "Lupa password: jawaban dan lama prosesnya kini sama untuk email yang terdaftar maupun tidak, sehingga tidak bisa dipakai menebak siapa yang punya akun.",
    "Aturan server: catatan akun dibatasi pada jenis dan ukuran yang dipakai aplikasi. Aturan akses data kini diuji otomatis di setiap pembaruan.",
    "Aksesibilitas: pop-up bisa dipakai penuh dengan keyboard dan pembaca layar, tombol ? di langkah Density bisa dibuka lewat keyboard, urutan judul dirapikan, dan kontras beberapa teks dinaikkan. Pesan panjang tampil lebih lama agar sempat dibaca.",
    "Kebijakan Privasi: ditambah batas waktu 3 × 24 jam untuk memenuhi permintaan atas data pribadi (UU 27/2022) dan penjelasan catatan galat di laporan bug. Persetujuan diminta satu kali lagi karena isinya berubah.",
  ] },
  { v: '3.12.0', tgl: '2026-12-21', poin: [
    "Kalkulator: langkah 2 kini punya pilihan Tangki kapal untuk air ballast, bahan bakar, dan muatan kapal, lengkap dengan koreksi trim/list. Hasilnya bisa disimpan dan dicetak sebagai Laporan Hitung, tetapi tidak dipakai di Laporan BA.",
    "Laporan Hitung dirancang ulang agar lebih jelas dan rapi: hasil akhir, data pengukuran, tahap hitung, dan catatan batasan dalam satu halaman. Dipakai untuk tangki darat maupun tangki kapal.",
    "Tangki: cukup dipilih di langkah 2, nomornya tidak perlu diketik lagi saat menyimpan. Tangki dan perusahaan baru bisa ditambahkan langsung dari Kalkulator.",
    "Laporan BA: memilih jenis barang ikut mengisi bentuk fisiknya. Ada 20 contoh umum minyak sawit, inti sawit, dan turunannya yang bisa dicari, diubah, atau disimpan ke Data Master. Nama lain tetap bisa diketik sendiri.",
    "Asisten SMARTS: bisa menjelaskan cara memakai aplikasi langkah demi langkah, mengenali lebih banyak kata sehari-hari, menawarkan topik terdekat bila belum punya jawaban, dan percakapannya bisa dibersihkan.",
    "Panduan: bagian baru Alur SMARTS sekali lihat dengan gambar timbul, dan gambar titik pengambilan contoh kini tiga dimensi.",
    "Tampilan: judul huruf di Istilah dan Pilih Kantor tidak lagi menutupi kartu, status sinkronisasi menjadi lencana di samping judul, kartu Cek Kode Dokumen tidak lagi menyerupai kepala halaman, dan tombol tambah mengecil menjadi + saat digulir ke bawah.",
    "Riwayat Pembaruan menampilkan lima versi terbaru dulu dan bisa dicari dengan nomor versi atau kata. Kotak cari di Data Master muncul mulai dari lima data.",
    "Ketentuan Penggunaan, Kebijakan Privasi, dan Disclaimer diperjelas, antara lain format dokumen, pengelola data, penarikan persetujuan, kebocoran data, dan arti QR. Ketiganya kini juga bisa dibaca di halaman Cek Kode. Persetujuan diminta satu kali lagi karena isinya berubah.",
  ] },
  { v: '3.11.1', tgl: '2026-12-20', poin: [
    "Laporan BA: kolom Bentuk Fisik / Warna / Bau kini punya petunjuk untuk mencatat keadaan saat contoh diambil. Untuk barang yang membeku di suhu ruang (mis. RBD Palm Stearin), sebutkan suhunya, misalnya \"Cair pada suhu ±55 °C, putih kekuningan, bau khas\".",
  ] },
  { v: '3.11.0', tgl: '2026-12-20', poin: [
    "Kalkulator: pilihan Metode Tabel (Interpolasi/Fraksi) pindah ke langkah 3 Data Tabel Kalibrasi, tepat di atas kolom yang dipengaruhinya. Saat metode diganti, kolom yang berganti (Tabel Kalibrasi berikutnya atau Tabel Fraksi) disorot sebentar agar perubahannya terlihat.",
    "Aplikasi lebih ringan saat dibuka: menu yang jarang dipakai (Data Master, Laporan BA, Panduan, Setelan, akun, login) kini dimuat terpisah saat dibuka pertama kali. Kode yang dimuat di awal turun dari sekitar 800 KB menjadi 420 KB. Semua menu tetap bisa dipakai offline.",
    "Aksesibilitas: setiap judul kolom isian kini tersambung ke kolomnya, sehingga pembaca layar menyebut nama kolom dan mengetuk judul langsung memfokuskan kolomnya. Kotak cari di menu Data punya label, dan pilihan metode diumumkan sebagai pilihan.",
    "Kontras warna dinaikkan agar mudah dibaca di bawah terik matahari: pemberitahuan hijau, teks keterangan abu-abu, dan warna hijau tema gelap kini memenuhi standar keterbacaan WCAG AA.",
    "Keamanan server: pustaka Cloud Functions diperbarui ke versi terbaru, dan pustaka pengirim email diperbarui untuk menutup beberapa celah yang sudah diumumkan.",
    "Uji otomatis: setiap pembaruan kini diuji otomatis di Chrome, mulai dari 160 uji perhitungan, login, simpan sounding, cetak Laporan Hitung, buat dan cetak Laporan BA, Cek Kode, ganti bahasa, sampai offline, ditambah uji penolakan isian salah di server.",
  ] },
  { v: '3.10.0', tgl: '2026-12-20', poin: [
    "Setelan › Perangkat & Sesi: setiap perangkat lain kini punya tombol Keluarkan, jadi bisa mengeluarkan satu perangkat saja tanpa harus keluar dari semuanya. Perangkat itu keluar dan datanya terhapus saat tersambung internet. Untuk HP yang hilang atau dicuri, tetap pakai Keluarkan yang lain lalu ganti password.",
    "Cek Keaslian Dokumen berganti nama menjadi Cek Kode Dokumen, dan hasilnya kini berbunyi \"Terdaftar di SMARTS — data cocok\". Di bawah hasil selalu ada catatan: QR dan kode cek hanya memastikan dokumen dibuat dengan SMARTS dan isinya belum diubah; dokumen baru resmi bila ditandatangani pejabat Bea dan Cukai atau pejabat yang berwenang, dan QR bukan pengganti tanda tangan, cap, maupun stempel. Keterangan di samping QR pada PDF dan kaki Laporan Hitung ikut disesuaikan.",
    "Halaman Cek Kode Laporan Hitung: kartu Pembulatan yang Dipakai kini bisa dibuka untuk melihat rincian pembulatan tahap demi tahap, dihitung ulang dari data server.",
    "Halaman Cek Kode Laporan BA: setiap sounding awal/akhir menampilkan tautan ke Laporan Hitung-nya (bila Laporan Hitung sudah dicetak sebelum BA dicetak).",
    "Laporan Hitung PDF: jarak sebelum Mengetahui dan ruang tanda tangan kini menyesuaikan sisa halaman, jadi bagian bawah tidak lagi terlihat banyak kosong.",
    "Ketentuan Penggunaan diperjelas soal QR dan kode cek (bukan pengganti cap atau stempel); persetujuan diminta sekali lagi.",
    "Keandalan: data cloud yang rusak dilewati tanpa menghentikan sinkronisasi data lain; layanan server memeriksa isian lebih ketat dan tidak menampilkan rincian galat internal.",
    "Info: tanda © 2026 kini menyatu dengan nama pengembang, tidak lagi menjadi baris terpisah.",
  ] },
  { v: '3.9.0', tgl: '2026-12-20', poin: [
    "Kalkulator: tombol Panduan dan Kosongkan pindah ke baris Tampilan ringkas, jadi bilah atas cukup berisi status online dan tombol tema (sama dengan menu lain) dan judul Kalkulator Sounding tidak lagi terpotong.",
    "Daftar pilihan (petugas, saksi, sounding awal/akhir, tangki, bahasa, dan lainnya) kini terbuka sebagai lembar pilihan seperti Pilih Kantor: baris besar, tanda terpilih yang jelas, keterangan seperti \"sudah petugas 1\" di baris kecil, dan kolom cari bila pilihannya banyak. Tetap ringan di HP.",
    "Rincian Pembulatan lebih rapi: aturan pembulatan tampil di bawah judul tanpa ruang kosong, dan kalimatnya kini \"Angka penentu 6 ≥ 5, dibulatkan naik menjadi 49,7 °C\".",
    "Cek Keaslian Dokumen kini terbuka di dalam aplikasi. Tombol kembali (atau tombol Kembali HP) langsung menutupnya tanpa memuat ulang aplikasi. Tampilan hasil verifikasi diperbarui: kartu berikon warna, dan bacaan simplo/duplo/triplo serta atas/tengah/bawah tampil dalam kotak sejajar.",
    "PDF: QR verifikasi kini di pojok kanan atas Laporan Hitung, BA Pemeriksaan Fisik, dan BA Pengambilan Contoh, sejajar kop dan tidak lagi di tengah isi atau dekat tanda tangan. Laporan Hitung juga mencantumkan cara cek manual di kaki halaman. Baris Kondisi Lapangan selalu tampil, berisi \"-\" bila tidak diisi.",
    "Ekspor ke Excel: satu file .xlsx berisi lembar Sounding, Laporan BA, dan Rincian Tangki BA (menggantikan CSV khusus sounding). Angka tersimpan sebagai angka sehingga bisa langsung dijumlah.",
    "Login: di bawah kolom email kini ada keterangan akun Dinas (email @kemenkeu.go.id) dan Umum (email apa saja). Jenis akun \"Pegawai\" berganti nama menjadi \"Dinas\". Di Setelan, email akun pindah ke kartu Profil.",
    "Latihan: 17 soal baru tentang sounding, pengambilan contoh, dan CPO.",
    "Ketentuan, Kebijakan Privasi, dan Disclaimer diperjelas: hasil dan penjelasan SMARTS tidak pernah menjadi dasar yang mengikat, QR bukan pengesahan DJBC, penyebutan nama dan format instansi bukan tanda afiliasi, dan isi Masukan & Lapor Bug kini tercantum di Privasi. Persetujuan diminta sekali lagi.",
    "Pesan saat kuota harian pendaftaran dan pengiriman kode habis kini lebih jelas, dan Info aplikasi mencantumkan hak cipta.",
  ] },
  { v: '3.8.2', tgl: '2026-12-20', poin: [
    "Baru: tombol Sinkronkan (ikon dua panah melingkar) di setiap kartu Sounding dan Laporan BA. Tombol ini mengambil data terbaru dari Data Master: petugas, pengguna jasa, perusahaan, kantor, serta data dan tabel tangki (hasilnya dihitung ulang dengan pembulatan sounding itu). Untuk Laporan BA, data sounding terbaru yang dipakainya juga ikut diambil. Sebelum disimpan, muncul daftar semua yang akan berubah (nilai lama → baru) untuk dikonfirmasi. Titik oranye di tombol menandakan ada data yang lebih baru.",
    "Sinkronkan sounding yang dipakai di Laporan BA bisa sekalian memperbarui BA-nya. Setelah mengubah sounding yang sudah masuk BA, pemberitahuannya kini berisi tombol Sinkronkan.",
    "Ganti bahasa kini memakai crossfade sejati: tampilan baru muncul di atas tampilan lama tanpa layar sempat kosong atau berkedip, dan tanpa blur seluruh layar yang berat di HP. Kapsul pilihan bahasa dan tema tetap bergeser mulus selama transisi, dan kamus mulai dimuat saat jari menyentuh pilihan bahasa.",
    "Kirim Masukan & Lapor Bug beserta foto kini aktif langsung dari aplikasi. Semua alamat email aplikasi diseragamkan menjadi smarts.noreply@gmail.com, termasuk kontak pengembang di Ketentuan dan Privasi.",
  ] },
  { v: '3.8.1', tgl: '2026-12-20', poin: [
    "Lebih ringan: kamus terjemahan (sekitar 300 KB) dan isi Istilah Inggris/Cina kini hanya dimuat bila bahasa itu dipakai, jadi aplikasi berbahasa Indonesia terbuka lebih cepat. Ganti bahasa tetap mulus: kamus dimuat dulu, baru layar memudar.",
    "Perbaikan: bila sounding diubah setelah dipakai di Laporan BA, kini muncul pemberitahuan dengan tombol Buka BA, dan form BA menunjukkan sounding mana yang berubah. Sebelumnya BA diam-diam tetap memakai angka lama sampai laporannya disimpan ulang.",
  ] },
  { v: '3.8.0', tgl: '2026-12-20', poin: [
    "Baru: kotak Rincian Pembulatan di Kalkulator (ketuk Tampilkan). Setiap tahap ditampilkan berurutan: rumus, angka sebelum dibulatkan, angka penentu, naik atau turun, dan hasilnya, sehingga surveyor dan pemilik barang bisa mengikuti asal setiap angka.",
    "Setelan › Aplikasi › Pembulatan kini punya Contoh pembulatan tahap demi tahap: perbandingan pilihan API dan Non-API pada data contoh beserta selisih KGM-nya.",
    "Rincian Perhitungan dan penjelasan Perubahan density per °C kini terbuka sejak awal. Saat Tampilan ringkas aktif keduanya ikut tertutup, tetapi tetap bisa dibuka sendiri tanpa mematikan sakelar.",
    "Laporan BA: bila data petugas atau saksi di Data Master berubah (misalnya golongan atau jabatan), form BA menampilkan perbedaannya dan sakelar Pakai data terbaru dari Data Master. Saat disimpan, laporan dan data sounding tangkinya ikut diperbarui.",
    "Laporan BA: tombol Tambah petugas dan Tambah saksi untuk membuat Petugas Pengambil Contoh 2 dan Saksi 2 baru langsung dari form.",
    "Laporan BA: kolom nomor PEB/PIB kini berisi contoh isian dan keterangan nomor pendaftaran 6 angka beserta tanggalnya.",
    "Masukan & Lapor Bug: bisa melampirkan sampai 3 foto atau tangkapan layar, dan dikirim langsung ke pengembang lewat tombol Kirim. Alamat email tujuan kini smarts.noreply@gmail.com.",
    "Cek Keaslian Dokumen: tombol Tempel kode. Tautan dari QR atau teks yang berisi kode juga bisa ditempel langsung ke kolom kode.",
    "Form Data Master yang melanjutkan isian belum disimpan kini punya tombol Kosongkan (atau Kembalikan saat mengubah data).",
    "Disclaimer ditambah butir \"Bisa saja keliru\" untuk rumus, pembulatan, panduan, istilah, dan latihan soal, beserta cara melaporkannya. Kalkulator dan Panduan menampilkan catatan singkat dengan tombol Laporkan. Persetujuan diminta sekali lagi.",
    "Transisi lebih halus: ganti bahasa dan Tampilan ringkas memudar lembut, ganti tema terang/gelap menyebar dari tombolnya, pesan singkat menghilang pelan, dan lipatan membuka dengan mulus.",
    "Perbaikan: mengubah laporan BA yang Petugas 2 atau Saksi 2-nya sudah dihapus dari Data Master tidak lagi menghapus orang tersebut dari laporan. Mengubah sounding yang petugas atau pengguna jasanya sudah dihapus tidak lagi diam-diam mengganti ke orang lain.",
  ] },
  { v: '3.7.3', tgl: '2026-12-20', poin: [
    'Setelan › Akun: tombol Keluar dari akun kini berwarna dan berikon. Hapus akun dipindah ke paling bawah halaman sebagai teks kecil dengan penjelasan, agar tidak dikira tombol keluar.',
  ] },
  { v: '3.7.2', tgl: '2026-12-20', poin: [
    'Baru: sakelar Tampilan ringkas di Kalkulator, untuk yang sudah terbiasa. Teks petunjuk dan tombol ? disembunyikan; peringatan dan hasil tetap tampil. Pilihannya diingat di perangkat ini.',
    'Aturan titik dan koma kini cukup satu kalimat di atas Kalkulator yang berlaku untuk semua kotak angka, tidak lagi muncul di setiap kotak.',
    'Rincian Perhitungan di Kalkulator kini tertutup sejak awal. Ketuk Tampilkan untuk melihatnya.',
    'Perbaikan: di layar lebar (komputer atau tablet), isi kartu langkah di Kalkulator tidak lagi menempel ke pinggir kartu.',
  ] },
  { v: '3.7.1', tgl: '2026-12-20', poin: [
    'Akun Umum kini bisa mendaftar dan masuk dengan Google, tanpa password dan tanpa kode verifikasi. Akun Pegawai tetap memakai email dinas dan password.',
    'Halaman Daftar: pilihan Pegawai dan Umum kini berupa dua kartu berikon yang langsung menjelaskan syarat email dan fiturnya, sehingga tidak lagi mirip tombol Masuk dan Daftar.',
    'Pesan "Sesi Anda sudah berakhir" hilang sendiri setelah 4 detik.',
    'Kolom Ulangi Password di halaman Daftar kini punya teks petunjuk.',
  ] },
  { v: '3.7.0', tgl: '2026-12-20', poin: [
    'Baru: dua jenis akun, Pegawai dan Umum. Pegawai mendaftar dengan email dinas @kemenkeu.go.id dan memakai semua fitur. Umum mendaftar dengan email apa saja dan langsung masuk tanpa membuat PIN atau mengisi nama dan NIP.',
    'Akun Umum berisi Kalkulator, Panduan, Latihan, dan Setelan. Data sounding, Laporan BA, dan Data Master hanya untuk akun Pegawai.',
    'Verifikasi email saat mendaftar kini memakai kode 6 angka yang diketik di aplikasi, bukan tautan. Emailnya tidak lagi ditahan karantina email Kemenkeu.',
    'Lupa password juga memakai kode 6 angka: password baru dibuat langsung di aplikasi, dan perangkat lain otomatis keluar.',
    'Masuk dengan Google dihapus. Akun lama bisa membuat password lewat "Lupa password?" di layar Masuk. Akun dengan email selain @kemenkeu.go.id menjadi akun Umum.',
  ] },
  { v: '3.6.0', tgl: '2026-12-20', poin: [
    'Baru: verifikasi email dinas di Setelan › Akun. Masukkan alamat @kemenkeu.go.id, lalu ketik kode 6 angka yang dikirim ke email itu. Emailnya tanpa tautan, sehingga tidak ditahan karantina email Kemenkeu. Email login akun tidak berubah.',
    'Email dinas yang sudah terverifikasi tampil di kartu Akun dengan lencana hijau "terverifikasi". Satu email dinas hanya bisa dipakai satu akun.',
  ] },
  { v: '3.5.3', tgl: '2026-12-20', poin: [
    'Kalkulator: keempat langkah kini langsung terbuka, jadi isian sebelumnya bisa dicek cukup dengan menggulir ke atas. Langkah mana pun tetap bisa diciutkan dengan mengetuk judulnya.',
    'Ikon di tiap kartu Kalkulator kembali berwarna lembut (biru, ungu, kuning tua, hijau tosca) agar langkah mudah dibedakan tanpa mengganggu.',
    'Bilah huruf A–Z di Istilah dan pemilih kantor lebih rapi: hanya huruf yang ada isinya yang tampil, hurufnya lebih lega, dan huruf aktif ditandai garis bawah kecil yang tidak lagi menutupi huruf di sebelahnya.',
    'Bilah huruf kini menempel tepat di bawah bilah judul tanpa celah, dengan peralihan lembut ke daftar di bawahnya.',
    'Daftar dengan email: kolom Ulangi Password kini juga punya tombol mata untuk menampilkan password yang diketik.',
  ] },
  { v: '3.5.2', tgl: '2026-12-20', poin: [
    'Kalkulator lebih tenang dan mudah diikuti: kartu langkah tidak lagi menempel satu sama lain, dan warna-warni di tiap langkah diganti satu warna yang sama. Langkah yang sudah selesai cukup ditandai centang hijau.',
    'Kotak Rata-rata tinggi dan suhu cairan kini abu-abu polos, tidak lagi biru dan merah muda.',
    'Lencana tanggal kembali bergaya kalender: pita hari di atas, tanggal besar, dan bulan di bawah.',
    'Sounding atau Laporan BA yang datanya sudah diubah kini jelas cara memperbaikinya: baris oranye bertuliskan "Data diubah. Ketuk untuk cetak ulang" langsung membuat PDF baru, dan tombol PDF-nya berganti nama jadi "Cetak Ulang".',
  ] },
  { v: '3.5.1', tgl: '2026-12-20', poin: [
    "Kartu Sounding lebih rapi: tanggal tidak lagi diulang (sudah ada di lencana kiri), jam pengukuran pindah ke deretan bersama tinggi dan suhu cairan, sehingga tidak lagi bertabrakan dengan kode cek. Tulisan metode (Interpolasi/Fraksi) dihapus dari kartu; tetap ada di Laporan Hitung dan tetap bisa dicari.",
    "Kode cek kini satu baris sendiri di bawah kartu Sounding dan Laporan BA, mudah dibaca dan diketuk untuk disalin. Kode yang sudah tidak berlaku tidak lagi dicoret: barisnya berwarna oranye bertuliskan \"Perlu cetak ulang\" (ketuk untuk menyalin kode lamanya).",
    "Kartu Laporan BA: baris tanggal yang sama dengan lencana dihapus agar kartu lebih ringkas.",
    "Lencana tanggal lebih lembut (tanpa pita gelap di atas) sehingga bagian atas kartu tidak terasa kaku.",
  ] },
  { v: '3.5.0', tgl: '2026-12-20', poin: [
    'Baru: data master Jenis Barang (Data Master › Jenis Barang): nama, bentuk fisik, serta rentang density dan suhunya. Sekali ketuk untuk mengisi contoh CPO, Olein, dan Stearin.',
    'Kalkulator: pilih jenis barang di bawah Density untuk melihat rentang density yang wajar pada suhu cairan. Hanya pembanding: density yang dipakai menghitung tetap yang Anda isi.',
    'Laporan BA: nama dan bentuk fisik dari data master muncul sebagai saran; memilih jenis barang mengisi bentuk fisiknya bila kolom itu masih kosong.',
    'Kalkulator lebih tenang: hanya langkah yang sedang diisi yang terbuka; langkah yang selesai menciut jadi satu baris ringkas berwarna dengan tanda centang. Penjelasan, gambar tabel, dan rincian perhitungan baru muncul bila diketuk.',
    'Nomor langkah tidak lagi berupa lingkaran angka kecil di ikon (yang terkesan seperti notifikasi), diganti tulisan kecil "Langkah 1 dari 4" di atas judul.',
    'Riwayat Pembaruan kini mengikuti bahasa pilihan (Indonesia, English, 中文).',
  ] },
  { v: '3.4.0', tgl: '2026-12-20', poin: [
    'Baru: Tabel Kalibrasi per tangki (Data Master › Tangki › Tabel kalibrasi). Tidak perlu mengetik seluruh tabel: setiap sounding yang disimpan dengan tangki terpilih otomatis mencatat baris V1, V2, atau fraksi yang dipakai.',
    'Baris tabel bisa juga ditempel dari Excel (kolom tinggi dalam cm, meter, atau mm, ditebak otomatis), atau diambil sekaligus dari sounding lama.',
    'Kalkulator: setelah tangki dipilih dan tinggi cairan diketik, V1, V2, dan fraksi terisi sendiri bila barisnya ada di tabel. Angka yang Anda ketik sendiri tidak pernah ditimpa; bila berbeda dari tabel, muncul peringatan.',
    'Baris yang volumenya tidak naik dari baris sebelumnya diberi tanda merah agar salah ketik mudah ditemukan.',
  ] },
  { v: '3.3.2', tgl: '2026-12-20', poin: [
    'Istilah kini mengikuti bahasa pilihan (Indonesia, English, 中文): isi pop-up bertingkat, daftar Istilah, dan kata yang bisa diketuk di Panduan, penjelasan "?" dan Kalkulator.',
    'Latihan kini tersedia dalam bahasa Inggris dan Mandarin, termasuk pembahasannya.',
    'Latihan: tombol Sebelumnya untuk melihat ulang soal yang sudah dijawab, titik kemajuan (hijau benar, merah salah) yang bisa diketuk, dan tombol Menu latihan untuk kembali ke pilihan jenis latihan.',
    'Navigasi abjad Istilah dan pemilih kantor dirancang ulang: bilah A–Z mendatar yang menempel di atas daftar, bisa diketuk atau digeser dengan jari, dengan huruf besar yang muncul di atas jari. Bahasa Mandarin dikelompokkan menurut pinyin.',
    'Kalkulator: pembaca angka di bawah kolom yang sedang diisi membacakan ulang angka Anda (ribuan dan desimal dibedakan warnanya). Bila ketikan meragukan seperti 12.345, tinggal pilih "ribuan" atau "desimal".',
    'Kolom Tinggi Cairan dan Suhu Cairan kini sejajar walaupun judulnya turun ke dua baris.',
    'Perbaikan: kode cek yang tercoret ("Kode lama, cetak ulang") langsung berganti kode baru setelah dicetak ulang, tanpa perlu menarik layar untuk memuat ulang. Data dari server yang masuk saat lembar terbuka juga langsung tampil begitu lembarnya ditutup.',
    'Kartu Sounding dan Laporan BA punya lencana tanggal di kiri dengan nama hari, karena hari sering lebih mudah diingat daripada tanggal.',
    'Data Master dirancang ulang: kartu berwarna dengan inisial atau ikon, baris keterangan berikon, dan data tangki dalam kotak angka. Profil Anda selalu paling atas dan diberi warna berbeda.',
    'Cadangan Data kini juga menyimpan bahasa, isian kalkulator yang belum disimpan, draf Laporan BA dan Data Master, centang Daftar Periksa, dan nilai Latihan. PIN dan sidik jari sengaja tidak ikut demi keamanan.',
    'Kolom pencarian lebih ringan: tulisan petunjuknya lebih kecil dan ada ikon kaca pembesar.',
  ] },
  { v: '3.3.1', tgl: '2026-12-19', poin: [
    'Perbaikan: PIN tidak bisa dibuat dan muncul "Belum tersambung ke server" padahal HP sedang online.',
    'Halaman Buat PIN kini muat satu layar, tidak perlu digulir.',
    'Email pengembang untuk Masukan & Lapor Bug diganti.',
  ] },
  { v: '3.3.0', tgl: '2026-12-19', poin: [
    'Nama dan NIP yang pertama didaftarkan kini terikat ke email akun dan tidak bisa diubah. Golongan, jabatan, dan kantor tetap bisa diubah.',
    'Profil Anda tidak bisa dihapus dari Data Master atau diganti ke petugas lain. Data petugas lain tetap bisa ditambah, diubah, dan dihapus.',
    'Pengguna lama diminta memastikan nama dan NIP-nya satu kali sebelum dikunci.',
    'Ketentuan Penggunaan, Kebijakan Privasi, dan Disclaimer diperkuat: hak Anda atas data pribadi, siapa yang dapat mengakses data, lama penyimpanan, dan batas tanggung jawab. Persetujuan diminta lagi satu kali.',
    'Perbaikan: kotak pilihan Interpolasi/Fraksi kini bergeser ke pilihan yang diketuk. Hal yang sama diperbaiki di Masukan & Lapor Bug.',
    'Peraturan Rujukan: setiap naskah punya dua pilihan unduhan, situs resmi dan salinan GitHub. PER-27/BC/2024 dan PER-8/BC/2025 ditambahkan, juga tautan penjual resmi standar API.',
    'Peraturan Rujukan: daftar standar selain API yang lebih dekat dengan CPO, antara lain ISO 5555, ISO 6883, dan FOSFA.',
    'Info: Cek Keaslian Dokumen kini menonjol sendiri, dan ikon menu lain dibedakan warnanya. Tautan situs Peta Produk Sawit pindah ke atas kotak pencarian istilah.',
    'Kalkulator lebih berwarna: setiap bagian punya ikon dan warna sendiri, kolom tinggi dan suhu cairan juga dibedakan.',
    'Halaman login: kotaknya memanjang dan memendek dengan halus saat berpindah antara Masuk dan Daftar.',
    'Panduan: istilah di dalam teks bisa diketuk dan membuka pop-up bertingkat, sama seperti di menu Istilah.',
    'Kalimat aturan pembulatan diperjelas: dibulatkan satu kali per tahap, angka 5 ke atas naik, di bawah 5 turun.',
    'Tombol "Buka / Cetak" pada PDF menjadi "Buka". PDF tetap bisa dicetak setelah dibuka.',
  ] },
  { v: '3.2.0', tgl: '2026-12-19', poin: [
    'Isian density dirancang ulang: pilih dulu density-nya diukur pada suhu berapa. Bila dari laboratorium pada suhu lain, aplikasi langsung mengoreksinya ke suhu cairan.',
    'Kolom yang rawan salah arti (suhu kalibrasi, tinggi meja, koefisien muai, tabel kalibrasi) kini punya keterangan singkat yang membacakan ulang angka Anda.',
    'Perbaikan: Keluar dari akun kini langsung kembali ke halaman login, tidak perlu memuat ulang dulu.',
    'Halaman login: persetujuan dipindah ke bawah formulir dan diringkas sehingga muat satu layar lagi. Pesan "Sesi Anda sudah berakhir" bisa ditutup.',
    'Dasar Hukum menjadi Peraturan Rujukan: naskahnya bisa dibuka atau diunduh, lengkap dengan statusnya, dan ditegaskan bahwa ini rujukan, bukan jaminan.',
    'Istilah: tampilan baru dengan kelompok berwarna, indeks A–Z, tombol istilah acak, dan banyak istilah tambahan.',
    'Latihan: bank soal jauh lebih banyak, dan ada jenis baru Hitungan (ketik jawaban sendiri, dengan petunjuk dan langkah penyelesaian).',
    'Memilih kantor kini lewat daftar dengan pencarian dan indeks A–Z.',
    'Data Master: pilihan Petugas BC, Tangki, Perusahaan, dan Pengguna Jasa memakai ikon agar berbeda dari tab utama.',
    'Angka total di tab disembunyikan. Bisa ditampilkan lagi di Setelan › Aplikasi › Tampilkan jumlah data.',
    'Kalimat yang kaku diperbaiki di seluruh aplikasi; istilah yang lebih lazim dalam bahasa Inggris ditulis dalam bahasa Inggris, mis. valve, gauge hatch, dan sounding tape.',
    'Tombol Panduan & Tutorial di Setelan dihapus karena sudah ada menu Panduan.',
  ] },
  { v: '3.1.0', tgl: '2026-12-19', poin: [
    'Perbaikan: ruang kosong panjang di bawah halaman yang isinya pendek, mis. Setelan › Akun, pada HP yang memakai mode "Situs desktop".',
    'Pop-up Istilah: ada tanda tingkat (L1, L2, …), tombol Salin, kelompok istilah, dan istilah terkait. Tombol "Tutup semua" lebih menonjol dan langsung kembali ke halaman.',
    'Daftar Istilah kini urut abjad, dan tautan situs Peta Produk Sawit pindah ke atas kotak pencarian.',
    'Rumus Perhitungan pindah dari Setelan › Info ke Panduan bagian 6, menjadi satu dengan contoh perhitungannya.',
    'Nomor versi dan Cek Update di Setelan › Info kini menyatu dalam satu kapsul.',
  ] },
  { v: '3.0.0', tgl: '2026-12-19', poin: [
    'Menu baru: Panduan, berisi cara memakai aplikasi, Istilah (arti istilah sounding, sampling, sawit, mutu, dan dokumen dalam pop-up bertingkat), serta Latihan soal dengan pembahasan.',
    'Data Master kini berada di menu Laporan, bersama Sounding dan Laporan BA.',
    'Geser layar ke kiri atau kanan untuk berpindah menu. Perpindahan antar menu, antar bagian, dan pop-up kini lebih halus.',
    'Perbaikan: tombol Kembali di HP tidak lagi langsung keluar aplikasi. Kembali menutup pop-up, lalu form, lalu ke Hitung; baru sesudah itu keluar.',
    'Kartu sounding dan laporan BA ditata ulang agar lebih mudah dibaca.',
    'BA Pengambilan Contoh: dasar dokumennya bisa Form 3D, PEB, atau PIB; dua yang tidak dipakai dicoret otomatis.',
    'Nama file PDF BA kini nomor BA dan kode cek saja, tanpa waktu. Laporan Hitung yang ber-kode cek juga tanpa waktu.',
    'Nama kantor memakai satu pola: daerah dulu, lalu jenis kantornya, mis. "Banjarmasin · KPPBC Madya" dan "Aceh · Kanwil".',
    'Halaman login: persetujuan kini mencakup Disclaimer yang diperkuat. Pindah Masuk dan Daftar tidak lagi mengubah seluruh halaman, dan isian tidak hilang.',
    'Tombol Cek Update pindah ke samping nomor versi di Setelan › Info.',
    'Daftar Periksa: ditambah pengingat selisih suhu lebih dari 5 °C, dan penjelasan density diperjelas.',
  ] },
  { v: '2.26.0', tgl: '2026-12-19', poin: [
    'Baru: tombol "Sinkronkan semua" di atas daftar tab Laporan, muncul bila ada sounding atau laporan BA yang belum sinkron ke server. Satu ketukan mengirim semuanya sekaligus, tidak perlu satu per satu.',
    'Bila data sudah tertunda 1 hari atau lebih, tombol yang sama ada di kotak pengingat, sehingga tidak muncul dua kali.',
    'Saat sinkron berjalan tombolnya bertuliskan "Menyinkronkan…" dan tidak bisa diketuk ulang.',
  ] },
  { v: '2.25.0', tgl: '2026-12-19', poin: [
    'Lencana koneksi di bilah atas lebih ringkas: saat Online cukup titik hijau tanpa tulisan, sehingga judul halaman (mis. Kalkulator Sounding) tidak terpotong. Tulisan "Offline" atau "Mengirim" tetap muncul karena perlu diperhatikan. Ketuk titiknya untuk keterangan.',
    'Kartu sounding kini menampilkan tinggi dan suhu cairan (mis. 8.245 mm · 31,5 °C), memudahkan membedakan sounding awal dan akhir tangki yang sama.',
    'Kartu Laporan BA kini selalu menampilkan jenis barang dan sarana pengangkut, sebelumnya hanya saat mencari.',
  ] },
  { v: '2.24.0', tgl: '2026-12-19', poin: [
    'Baru: lencana status koneksi di bilah atas semua halaman. Hijau "Online", merah "Offline", kuning berkedip "Mengirim" saat ada perubahan yang sedang dikirim ke server. Ketuk lencananya untuk keterangan. Di layar sempit hanya tampil titik warnanya.',
    'Baru: kode cek di kartu sounding dan laporan BA (tab Laporan) cukup diketuk sekali, kodenya langsung tersalin, tanpa perlu memilih teks lalu salin manual.',
    'Pilihan ini bisa dimatikan di Setelan › Aplikasi › Tampilan › "Salin kode cek sekali ketuk"; bila dimatikan, kode bisa dipilih dan disalin manual seperti sebelumnya.',
  ] },
  { v: '2.23.0', tgl: '2026-12-19', poin: [
    'Daftar kantor kini mengikuti PMK 58/2026: 22 Kantor Wilayah dengan nama baru (mis. Kanwil Riau dan Sumatera Barat, Kanwil Kalimantan Tengah dan Selatan), 3 KPU, dan 108 KPPBC kelas Madya atau Pratama, mis. "Belawan · KPPBC Madya".',
    'Kantor baru: KPPBC Selat Panjang, Serang, Pekalongan, dan Mamuju, serta Kanwil Daerah Istimewa Yogyakarta dan Jawa Tengah II dan Kanwil Nusa Tenggara Timur.',
    'Kantor yang berganti: Teluk Bayur menjadi Padang, Sidoarjo menjadi Surabaya, Sintete menjadi Singkawang, Pantoloan menjadi Palu. Profil petugas di kantor tersebut otomatis pindah ke kantor penggantinya; Surabaya, Singkawang, dan Palu meneruskan kode nomor BA kantor lamanya.',
    'Ejaan nama kantor disesuaikan: Kualanamu, Tanjungpinang, Pangkalpinang, Palangka Raya.',
    'Baru: 27 satuan pelayanan Balai Laboratorium Bea dan Cukai (Laboratorium Bea dan Cukai), mis. "Lab BC Gresik · Satpel BLBC Surabaya". Kop suratnya mencantumkan BLBC induknya.',
    'Laporan yang sudah dibuat tetap memakai nama kantor saat laporan dibuat.',
    'Halaman login lebih ringkas: keterangan panjang di atas diganti dua label kecil "Tersinkron di cloud" dan "Tetap jalan offline"; Cek Keaslian Dokumen dan Pasang Aplikasi kini satu kartu bersusun atas-bawah sehingga labelnya tidak terpotong.',
  ] },
  { v: '2.22.0', tgl: '2026-12-19', poin: [
    'Daftar kantor dilengkapi dengan unit DJBC selain KPU dan KPPBC: 20 Kantor Wilayah, 3 Balai Laboratorium Bea dan Cukai (Jakarta, Medan, Surabaya), 6 Pangkalan Sarana Operasi, serta Sekretariat Direktorat Jenderal dan 12 Direktorat di Kantor Pusat.',
    'Kop surat untuk unit tersebut langsung di bawah Direktorat Jenderal Bea dan Cukai. Nomor BA-nya diketik manual karena belum ada kode unit.',
    'Di daftar pilihan kantor, unit ini tampil dengan namanya saja, mis. "Kanwil Jawa Timur I", "BLBC Jakarta", "Direktorat Teknis Kepabeanan".',
  ] },
  { v: '2.21.0', tgl: '2026-12-19', poin: [
    'Akun baru: setelah PIN wajib dibuat, aplikasi menawarkan sidik jari / Face ID (boleh dilewati). Halaman PIN dan isi profil diberi tanda Langkah 1 dan 2.',
    'Baru: Cuaca dan Catatan Lapangan (opsional) saat menyimpan sounding, mis. angin kencang atau tidak ada pemompaan. Ikut tercetak di Laporan Hitung sebagai Kondisi Lapangan dan tampil di halaman cek keaslian.',
    'Profil Saya ditata ulang: lingkaran inisial, nama dan jabatan di atas, data NIP, pangkat, kantor dalam daftar rapi. Ganti petugas utama lewat daftar pilihan, bukan kotak pilihan besar.',
    'Tombol tema terang/gelap kini ada di bilah atas semua halaman, untuk cepat berganti saat silau di atas tangki atau sounding malam.',
    'Notifikasi pengingat bisa dimatikan lagi dari Setelan › Akun (sebelumnya setelah aktif tidak bisa dimatikan).',
    'Kartu sounding di tab Laporan tidak lagi menampilkan nama petugas; tanggal sejajar dengan kode cek.',
    'Rumus Perhitungan langsung tampil tanpa perlu dibuka, tulisan "Aktif" pada PIN Laporan BA dihapus (PIN memang wajib), dan pilihan Tema diberi label.',
    'Halaman login: tombol Pasang Aplikasi kini selalu terlihat di samping Cek Keaslian Dokumen, juga di HP berlayar pendek.',
  ] },
  { v: '2.20.0', tgl: '2026-12-19', poin: [
    'Kartu sounding dan laporan BA yang belum tersinkron ke server kini berwarna kuning dengan tanda "Belum sinkron", dan kembali normal setelah terkirim.',
    'Setelan dibagi tiga bagian: Akun, Aplikasi, dan Info, agar tidak perlu menggulir panjang.',
    'Baru: Riwayat Pembaruan (halaman ini) berisi perubahan setiap versi sejak awal.',
    'Baru: Masukan & Lapor Bug, dikirim lewat email ke pengembang atau sebagai issue di GitHub.',
    'Baru: Hapus akun, dengan mengetik ulang email akun, password atau akun Google, lalu PIN atau biometrik perangkat.',
    'Tentang SMARTS ditata ulang dan dipisah dari Dasar Hukum; Ketentuan, Privasi, dan Disclaimer dikelompokkan sendiri.',
    'Tombol Daftar Periksa dan Isi Data Contoh di tab Hitung kini bergaya sama, sehingga tidak terlihat seperti salah satunya sedang aktif.',
    '"Lupa PIN?" di Setelan kini berupa tautan kecil di bawah tombol Ganti PIN, tidak lagi tombol bertumpuk.',
    'Nama biometrik ditampilkan satu saja sesuai perangkat: Face ID atau Touch ID di iPhone, sidik jari di Android, Windows Hello di Windows.',
  ] },
  { v: '2.19.1', tgl: '2026-12-19', poin: [
    'Panduan login Google di iPhone (aplikasi yang dipasang di layar utama) dan di browser dalam aplikasi lain (WhatsApp, Instagram, dsb.): pakai email & password atau buka di Safari/Chrome.',
  ] },
  { v: '2.19.0', tgl: '2026-12-19', poin: [
    'Masuk dengan akun Google.',
    'Biometrik perangkat (sidik jari, Face ID, atau Touch ID) sebagai pengganti PIN Laporan BA dan kunci aplikasi, diatur per perangkat.',
    'Tombol bahasa berbingkai di bilah atas; halaman login tetap muat satu layar.',
  ] },
  { v: '2.18.1', tgl: '2026-12-19', poin: [
    'Halaman login pas satu layar juga saat "Situs desktop" aktif.',
    'Pilihan bahasa di samping nomor versi; keterangan offline kembali tampil.',
    'Persetujuan Ketentuan Penggunaan dan Kebijakan Privasi saat masuk.',
  ] },
  { v: '2.18.0', tgl: '2026-12-19', poin: [
    'Form Laporan BA dilengkapi tombol bantuan (?) di setiap kolom.',
    'Gambar isi tangki sebelum dan sesudah muat, hitungan karakter Form 3D, dan tombol Panduan.',
  ] },
  { v: '2.17.2', tgl: '2026-12-19', poin: ['Pilihan bahasa di halaman login pindah ke bilah atas, selalu terlihat tanpa gulir.'] },
  { v: '2.17.1', tgl: '2026-12-19', poin: [
    'Halaman login lebih ringkas; pilihan bahasa dan versi jadi teks kecil di dasar layar.',
    'Tab Daftar muat satu layar.',
  ] },
  { v: '2.17.0', tgl: '2026-12-19', poin: [
    'Bilah hasil di kalkulator lebih ringkas.',
    'Login satu layar dengan pilihan bahasa dan versi.',
    'Tombol Cek Keaslian Dokumen.',
    'Akun baru wajib membuat PIN.',
  ] },
  { v: '2.16.1', tgl: '2026-12-19', poin: [
    'Kartu di tab Laporan dirapikan: nama pegawai di baris sendiri, nomor BA satu baris penuh.',
    'Jenis barang dan sarana pengangkut tampil saat mencari.',
  ] },
  { v: '2.16.0', tgl: '2026-12-19', poin: [
    'Label tabel kalibrasi sejajar; tombol silang di semua notifikasi.',
    'Penanda pada ilustrasi tangki interaktif.',
    'Navigasi bawah hanya ikon; kepala halaman lebih besar.',
    'Data kantor DJBC dibuat tetap (diperbarui lewat pembaruan aplikasi).',
  ] },
  { v: '2.15.0', tgl: '2026-12-19', poin: [
    'Tombol Check Update di Setelan.',
    'Pilihan bahasa tampilan: Indonesia, Inggris, dan Cina (dokumen PDF tetap berbahasa Indonesia).',
  ] },
  { v: '2.14.2', tgl: '2026-12-19', poin: ['Daftar Periksa jadi tombol di kiri tab Hitung; huruf kapital tiap kata pada Daftar Periksa dan Isi Data Contoh.'] },
  { v: '2.14.1', tgl: '2026-12-19', poin: ['Ikon dirapikan (Hitung, Laporan, Master, Setelan, dan tombol), ikon khusus untuk peringatan, daftar periksa, data contoh, ekspor CSV, dan pulihkan.'] },
  { v: '2.14.0', tgl: '2026-12-19', poin: [
    'Mode latihan dengan data contoh.',
    'Penjelasan setiap kolom isian (tombol ?).',
    'Daftar periksa lapangan dan koreksi density ke suhu cairan.',
    'Petunjuk langkah berikutnya setelah sounding disimpan.',
    'Peringatan salah baca tabel kalibrasi dan salah ketik titik ribuan.',
  ] },
  { v: '2.13.0', tgl: '2026-12-19', poin: [
    'Password minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol.',
    'Perangkat & sesi: keluar dari semua perangkat; ganti password juga mengeluarkan perangkat lain.',
    'Kunci aplikasi dengan PIN setelah ditinggalkan 1, 5, atau 15 menit.',
    'Pilihan pembulatan diberi tanda API MPMS atau Non-API beserta dasarnya.',
    'Pengamanan tambahan: Content-Security-Policy dan pemeriksaan isi file cadangan.',
  ] },
  { v: '2.12.0', tgl: '2026-12-19', poin: [
    'PIN 6 angka saat membuat, mengubah, dan menghapus laporan BA (mencetak tidak perlu PIN).',
    'Buat/ganti PIN di Setelan; buat ulang dengan password akun bila lupa; salah 5 kali terkunci 5 menit.',
    'PIN berlaku di semua perangkat dengan akun yang sama.',
    'Perbaikan: ganti password dan masuk tidak gagal lagi saat penyimpanan HP lambat (DB_TIMEOUT).',
  ] },
  { v: '2.11.0', tgl: '2026-12-19', poin: [
    'Ganti password di Setelan, dengan tautan reset lewat email bila lupa password saat ini.',
    'Asisten Panduan menjawab cara ganti password.',
  ] },
  { v: '2.10.0', tgl: '2026-12-19', poin: [
    'Tampilan HP dirapikan: MT di atas KGM, zona waktu, petugas/saksi 2, Form 3D, dan tab Master ditata ulang.',
    'Saran isian sarana pengangkut, jenis barang, dan bentuk fisik dari laporan sebelumnya.',
    'Halaman verifikasi: tombol Cek kode lain dan Cetak PDF.',
    'Kode cek tampil di kartu dan bisa dicari.',
    'Nomor BA otomatis sesuai kode unit KBC/KPU tiap kantor.',
    'Pengingat data belum sinkron pada hari ke-1, 3, dan 7.',
    'Perbaikan: kontras tombol mode gelap dan tombol yang menutupi form BA.',
  ] },
  { v: '2.9.0', tgl: '2026-12-19', poin: [
    'Nomor BA terpusat di server agar tidak ada nomor ganda.',
    'Status QR "diubah" atau "dibatalkan" bila laporan diubah atau dihapus.',
    'Aturan pembulatan tampil di halaman QR; disclaimer ditambahkan.',
    'Perbaikan: tombol yang bisa terketuk dua kali.',
  ] },
  { v: '2.8.0', tgl: '2026-12-19', poin: [
    'BA Pengambilan Contoh: NIP di bawah nama petugas, jabatan di bawah nama saksi, ruang tanda tangan lebih besar.',
    'Petugas 2 / Saksi 2 tidak boleh sama dengan yang pertama.',
    'QR BA Pemeriksaan Fisik di halaman 1.',
    'Faktor koreksi tangki dibulatkan 5 desimal (API MPMS 12.1.1).',
    'Panduan: dasar hukum & standar, arti tanda *) dan Lembar Lanjutan.',
  ] },
  { v: '2.7.1', tgl: '2026-12-19', poin: [
    'Panduan tata cara pengambilan contoh minyak & lemak nabati sesuai PER-24/BC/2024, dengan kalkulator kedalaman titik sampling.',
    'PER-24/BC/2024 ditambahkan ke dasar hukum; 5 topik sampling baru di Asisten.',
  ] },
  { v: '2.7.0', tgl: '2026-12-19', poin: [
    'Logo dan layar pembuka SMARTS, transisi halaman, navigasi bergaya kapsul.',
    'Asisten tanya-jawab offline di Panduan.',
    'BA Pengambilan Contoh mengikuti format PER-24/BC/2024 angka 3.7.',
    'Perbaikan: tampilan mengecil saat Chrome memakai "Situs desktop".',
  ] },
  { v: '2.6.0', tgl: '2026-12-19', poin: [
    'BA Pemeriksaan Fisik sesuai Lampiran II huruf D PER-11/BC/2023.',
    'QR verifikasi keaslian pada kedua BA.',
    'Draf Laporan BA dan form Master tersimpan otomatis.',
    'Perbaikan: tombol tambah yang menambah dua kali.',
  ] },
  { v: '2.5.1', tgl: '2026-12-19', poin: [
    'Data yang tidak masuk akal diblokir (volume tabel terbalik, nilai negatif, hasil negatif).',
    'Peringatan bila selisih tinggi > 3 mm, selisih suhu > 5 °C, atau nilai tidak lazim.',
  ] },
  { v: '2.5.0', tgl: '2026-12-19', poin: [
    'QR verifikasi keaslian Laporan Hitung: kode dicek ke server dan bisa dibuka siapa saja tanpa akun.',
    'Cadangan offline: bila belum tersambung, QR berisi data dan ditandai belum diverifikasi.',
  ] },
  { v: '2.4.0', tgl: '2026-12-19', poin: ['QR Laporan Hitung berisi tautan ke laporan versi web lengkap.'] },
  { v: '2.3.0', tgl: '2026-12-19', poin: ['Nama aplikasi menjadi SMARTS (Sounding Mobile Apps Report & Sampling).'] },
  { v: '2.2.9', tgl: '2026-12-19', poin: ['Tulisan lebih besar; Data Lapangan dua kolom.'] },
  { v: '2.2.8', tgl: '2026-12-19', poin: ['Email petugas tercantum di QR; semua email terverifikasi boleh masuk.'] },
  { v: '2.2.7', tgl: '2026-12-19', poin: ['Perbaikan: tombol tutup ajakan pasang aplikasi selalu berfungsi.'] },
  { v: '2.2.6', tgl: '2026-12-19', poin: ['Ajakan pasang aplikasi dirancang ulang.'] },
  { v: '2.2.5', tgl: '2026-12-19', poin: ['Pilihan kantor diurutkan abjad tanpa pengelompokan Kanwil.'] },
  { v: '2.2.4', tgl: '2026-12-19', poin: ['Tombol pasang aplikasi di layar login dan perkenalan.'] },
  { v: '2.2.3', tgl: '2026-12-19', poin: ['Diagnosa penyebab bila akses ke server ditolak.'] },
  { v: '2.2.2', tgl: '2026-12-19', poin: ['Galat pengiriman email verifikasi ditampilkan.'] },
  { v: '2.2.1', tgl: '2026-12-19', poin: ['Login dan sinkronisasi antarperangkat aktif.'] },
  { v: '2.2.0', tgl: '2026-12-18', poin: ['Login akun dan sinkronisasi data ke cloud (Firebase).'] },
  { v: '2.1.0', tgl: '2026-12-18', poin: [
    'Ilustrasi tangki 3D di kalkulator.',
    'Data kantor DJBC, halaman Panduan, dan petunjuk memasang aplikasi.',
  ] },
  { v: '2.0.0', tgl: '2026-12-18', poin: [
    'Rilis pertama aplikasi web (PWA): kalkulator sounding offline.',
    'Laporan Hitung, BA Pemeriksaan Fisik, dan BA Pengambilan Contoh dalam PDF.',
  ] },
];
