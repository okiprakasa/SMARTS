// Riwayat pembaruan (Setelan › Info › Riwayat Pembaruan), terbaru di atas.
// WAJIB: setiap rilis (naik versi di app.js & sw.js) tambahkan satu entri di paling atas, berisi apa saja yang
// berubah, ditambahkan, atau bug yang diperbaiki, dengan bahasa yang mudah dipahami petugas.
// Teks riwayat tidak diterjemahkan (tetap Bahasa Indonesia) agar tidak perlu menambah kamus setiap rilis.

export const RIWAYAT = [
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
    'Tentang: keterangan bahwa aplikasi dibuat dengan bantuan Claude (AI).',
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
