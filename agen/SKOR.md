# Skor mutu SMARTS

Dibuat oleh `node tests/skor.mjs`; jangan diubah dengan tangan. Cara menilai ada di skill `/nilai-smarts`, bobot dan patokannya di `agen/skor/rubrik.json`.

**v5.6.6: 85,5 dari 100.** +12,0 sejak v3.22.1 (2026-12-22), +3,8 sejak v4.8.4.

## Per aspek

| Aspek | Bobot | v3.22.1 | v4.8.4 | v5.6.6 | Sejak awal |
|---|---:|---:|---:|---:|---:|
| Ketepatan hitung | 20% | 85,8 | 85,6 | **97,6** | +11,8 |
| Mudah dipakai | 20% | 65,5 | 77,2 | **82,1** | +16,6 |
| Tampilan dan keterbacaan | 15% | 57,6 | 82,5 | **86,1** | +28,5 |
| Keamanan dan privasi | 15% | 72,3 | 72,3 | **72,3** | 0,0 |
| Mudah dipahami | 10% | 82,6 | 88,2 | **93,0** | +10,4 |
| Kecepatan | 10% | 72,6 | 88,8 | **85,0** | +12,4 |
| Keandalan dan offline | 5% | 100,0 | 100,0 | **100,0** | 0,0 |
| Kerapian kode | 5% | 65,4 | 64,1 | **60,8** | −4,6 |
| **Rata-rata berbobot** | 100% | 73,5 | 81,7 | **85,5** | +12,0 |

## Dari waktu ke waktu

| Versi | Tanggal | Ketepatan hitung | Mudah dipakai | Tampilan dan keterbacaan | Keamanan dan privasi | Mudah dipahami | Kecepatan | Keandalan dan offline | Kerapian kode | Rata-rata |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| v3.22.1 | 2026-12-22 | 85,8 | 65,5 | 57,6 | 72,3 | 82,6 | 72,6 | 100,0 | 65,4 | **73,5** |
| v4.8.4 | 2026-12-23 | 85,6 | 77,2 | 82,5 | 72,3 | 88,2 | 88,8 | 100,0 | 64,1 | **81,7** |
| v5.6.6 | 2026-12-26 | 97,6 | 82,1 | 86,1 | 72,3 | 93,0 | 85,0 | 100,0 | 60,8 | **85,5** |

- v3.22.1: versi awal, diukur dengan alat ini pada 23 Desember 2026

## Peluang terbesar

Tambahan poin pada rata-rata bila ukuran itu mencapai patokan penuh.

| Ukuran | Aspek | Sekarang | Patokan penuh | Poin |
|---|---:|---:|---:|---:|
| Butir pengaman yang terpasang (daftar tetap di skor.mjs) | Keamanan dan privasi | 66,7% | 100% | +4,2 |
| Berkas kode terbesar (di luar kamus, soal, istilah, dan riwayat) | Kerapian kode | 250 KB | 50 KB | +1,4 |
| Isian dan ketukan sampai sounding pertama tersimpan (data serba baru) | Mudah dipakai | 24 | 12 | +1,3 |
| Pengamatan | Mudah dipakai | 5,5 dari 6 | 6 dari 6 | +0,8 |
| Unduhan pertama sampai tenang (gzip) | Kecepatan | 400 KB | 150 KB | +0,8 |
| Sasaran ketuk berukuran paling sedikit 40 px di HP | Mudah dipakai | 94,7% | 100% | +0,8 |

## Rincian ukuran

### Ketepatan hitung (97,6)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Kasus acuan yang hasilnya sama persis (dihitung ulang dengan aritmetika pecahan, terpisah dari kode aplikasi) | 45% | 100% | 100% | 100,0 |
| Contoh salah isi yang ditolak atau diperingatkan | 30% | 100% | 96,2% | 92,4 |
| Bagian kode rumus yang tersentuh uji perhitungan | 25% | 71,7% | 99,7% | 99,4 |

### Mudah dipakai (82,1)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Isian dan ketukan sampai sounding pertama tersimpan (data serba baru) | 15% | 24 | 24 | 57,1 |
| Isian dan ketukan untuk sounding berikutnya di tangki yang sama | 20% | 10 | 10 | 83,3 |
| Sasaran ketuk berukuran paling sedikit 40 px di HP | 15% | 89,3% | 94,7% | 73,5 |
| Pengamatan | 50% | 4 dari 6 | 5,5 dari 6 | 91,7 |

### Tampilan dan keterbacaan (86,1)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Teks yang kontrasnya memenuhi WCAG AA, tema terang dan gelap | 25% | 98,4% | 99,9% | 99,3 |
| Teks terpotong atau meluber di 320 dan 360 px, tiga bahasa | 15% | 1 | 0 | 100,0 |
| Lebar isi di layar 1366 px (rata-rata Hitung dan Laporan) | 10% | 56% | 84% | 100,0 |
| Ukuran huruf berbeda di CSS (tanpa laptop.css) | 5% | 27 | 29 | 4,5 |
| Warna hex berbeda di CSS (tanpa laptop.css) | 5% | 152 | 212 | 0,0 |
| Pengamatan | 40% | 2 dari 5 | 4,5 dari 5 | 90,0 |

### Keamanan dan privasi (72,3)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Butir pengaman yang terpasang (daftar tetap di skor.mjs) | 50% | 66,7% | 66,7% | 44,5 |
| Celah tingkat tinggi atau kritis di pustaka server (npm audit) | 25% | 0 | 0 | 100,0 |
| Uji aturan Firestore lolos | 25% | 100% | 100% | 100,0 |

### Mudah dipahami (93,0)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Teks yang sudah diterjemahkan saat memakai Inggris dan Mandarin | 25% | 100% | 100% | 100,0 |
| Kalimat di layar yang paling panjang 20 kata | 20% | 95,2% | 96,1% | 90,2 |
| Kolom isian Hitung yang punya tombol penjelasan | 15% | 100% | 100% | 100,0 |
| Pengamatan | 40% | 2,5 dari 4 | 3,5 dari 4 | 87,5 |

### Kecepatan (85,0)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Buka pertama di HP lambat (CPU ÷4, 1,6 Mbps) | 30% | 2,4 detik | 2,5 detik | 77,8 |
| Buka berikutnya di HP lambat | 20% | 0,3 detik | 0,3 detik | 100,0 |
| Pindah menu (CPU ÷4) | 20% | 31 ms | 31 ms | 100,0 |
| Membuka Laporan berisi 600 sounding (CPU ÷4) | 15% | 888 ms | 69 ms | 100,0 |
| Unduhan pertama sampai tenang (gzip) | 15% | 399 KB | 400 KB | 44,4 |

### Keandalan dan offline (100,0)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Uji otomatis yang lolos | 40% | 100% | 100% | 100,0 |
| Menu yang tetap terbuka tanpa internet | 40% | 100% | 100% | 100,0 |
| Galat JavaScript selama pengukuran | 20% | 0 | 0 | 100,0 |

### Kerapian kode (60,8)

| Ukuran | Bobot | v3.22.1 | v5.6.6 | Skor |
|---|---:|---:|---:|---:|
| Berkas kode terbesar (di luar kamus, soal, istilah, dan riwayat) | 35% | 223 KB | 250 KB | 20,0 |
| Fungsi yang lebih dari 60 baris | 35% | 1,6% | 1,2% | 88,0 |
| Baris kode yang lebih dari 200 huruf | 30% | 3,2% | 4,7% | 76,5 |

## Pengamatan v5.6.6

Ya = 1, sebagian = 0,5, tidak = 0.

- **M1 ya** · Layar pertama sesudah mengisi profil menunjukkan langkah pertama tanpa membuka Panduan. Kartu "Baru pertama kali?" di atas dengan tiga pilihan, Data Lapangan langsung terbuka, bilah hasil menulis "Berikutnya: tinggi simplo"
- **M2 sebagian** · Setiap menu utama paling banyak punya satu tombol yang paling menonjol, dan itu memang tindakan utamanya. Laporan (Sounding Baru), Panduan, dan Setelan rapi. Di Sounding untuk pengguna baru, "Tampilkan Petunjuk" masih biru pekat sedangkan Simpan pucat karena belum aktif, jadi yang menonjol bukan tindakan utamanya
- **M3 ya** · Saat Simpan belum bisa ditekan, layar menyebut isian mana yang kurang dan bisa langsung menuju ke sana. Sounding: "Berikutnya: tinggi simplo", Draft Survey: "Isi dulu: LBP". Mengetuk bilah di Sounding menggulir dan menyorot kolom Simplo
- **M4 ya** · Lima tugas ini selesai dicapai paling banyak 3 ketukan dari menu: rekap bulanan, ganti bahasa, cadangkan data, buka tabel tangki, periksa pembaruan. Ketukan sesudah menu: rekap 2 (Laporan BA, Rekap), bahasa 2 (Aplikasi, English), cadangkan 2, tabel tangki 3 (Data Master, Tangki, Tabel kalibrasi), periksa pembaruan 2 (Info, Periksa Pembaruan)
- **M5 ya** · Kosongkan, Hapus, dan Keluar akun meminta konfirmasi yang menyebut akibatnya. Hapus di Data Master kini menyebut datanya, jumlah baris tabel yang ikut terhapus, dan bahwa laporan tersimpan tidak berubah (akibatHapus di fitur-master.js). Hapus semua data, sounding, BA, dan keluar akun juga menyebut akibatnya
- **M6 ya** · Fitur bisa dicari dari dalam aplikasi (menu dan setelan, bukan hanya isi panduan). Kotak "Cari menu atau setelan" di atas halaman Setelan, isinya termasuk Rekap Bulanan dan Cadangan Data
- **T1 ya** · Di HP 360 px tidak ada tombol mengambang atau pesan yang menutupi isi yang sedang dibaca. Tombol tambah di Laporan dan Data Master kini baris tetap di atas menu bawah, tidak lagi mengambang di atas kartu, dan hilang saat digulir ke bawah. Tidak ada pesan yang menutupi isi di lima menu
- **T2 sebagian** · Jarak, sudut, dan perataan kartu seragam di semua menu. Jarak dan sudut kartu seragam di lima menu, tetapi tab aktif di Setelan masih berlatar biru muda sedangkan di Laporan dan Panduan putih; di 1366 px tab Laporan bergaris bawah, jadi ada tiga gaya tab
- **T3 ya** · Mode gelap serapi mode terang: tidak ada bagian yang hilang, menyilaukan, atau tertinggal warna terang. Lima menu, Istilah, dan Latihan di mode gelap terbaca dan tidak ada bagian yang tertinggal warna terang; 99,9% teks memenuhi kontras AA
- **T4 ya** · Di laptop terasa seperti web: menu samping bernama, isian dan hasil berdampingan, Laporan berupa tabel. Di 1366 px ada menu samping bernama dengan pintasan, isian di kiri dan hasil di kanan. Laporan berupa tabel dengan panel rincian bila ada data (uji "Laptop: menu samping, tabel, panel rincian" lolos)
- **T5 ya** · Hasil hitung (KGM/MT) menjadi angka yang paling menonjol dan selalu terlihat saat mengisi. Dengan data contoh, 3.254.871 KGM menjadi angka terbesar di bilah hasil HP dan di panel kanan laptop, dan tetap terlihat saat digulir
- **B1 ya** · Pesan salah menyebut apa yang keliru dan cara memperbaikinya. Dari 42 pesan di calc.js dan draft.js, tinggal 2 yang samar ("Hasil perhitungan negatif" dan "Displacement bersih tidak lebih dari 0", keduanya hanya "Periksa lagi datanya"). 13 pesan "tidak boleh negatif" kini menyebut cara memperbaikinya
- **B2 sebagian** · Satu hal memakai satu nama di semua layar. Judul halaman Laporan sudah sama dengan nama menunya. Sisanya: mode "Data contoh" ditutup dengan pesan "Latihan selesai" (app.js:1326), padahal Latihan adalah nama tab lain di Panduan
- **B3 ya** · Istilah teknis di Hitung dijelaskan di tempatnya, dalam kalimat sederhana. Tombol ? pada Tinggi Cairan dan Koefisien Muai dibuka: arti, asal angka, dan kesalahan umum dalam kalimat pendek. Penjelasan LCF di Draft Survey selalu tampil walau petunjuk disembunyikan
- **B4 ya** · Pengguna baru punya jalan belajar bertingkat: contoh, panduan, latihan, dan video. Data contoh, tiga video per versi HP dan laptop, panduan bertopik, Istilah berkelompok, Latihan empat jenis dan paket lengkap, serta contoh laporan jadi

## Batas skor ini

- Skor mengukur jarak ke patokan di rubrik, bukan kepuasan petugas. Pendapat petugas (survei di aplikasi, Masukan) dibaca terpisah.
- Bagian "Pengamatan" dinilai oleh agen. Jawabannya hanya boleh berubah bila buktinya berubah.
- Waktu buka dan pindah menu bergantung pada komputer yang mengukur. Bandingkan di komputer yang sama.
- Kasus acuan memakai urutan rumus yang sama dengan aplikasi, dengan aritmetika terpisah. Yang diuji ketelitian hitungnya, bukan apakah rumusnya sesuai peraturan.
