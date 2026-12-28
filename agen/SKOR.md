# Skor mutu SMARTS

Dibuat oleh `node tests/skor.mjs`; jangan diubah dengan tangan. Cara menilai ada di skill `/nilai-smarts`, bobot dan patokannya di `agen/skor/rubrik.json`.

**v5.19.0: 90,4 dari 100.** +16,9 sejak v3.22.1 (2026-12-22), +1,3 sejak v5.17.3.

## Per aspek

| Aspek | Bobot | v3.22.1 | v5.17.3 | v5.19.0 | Sejak awal |
|---|---:|---:|---:|---:|---:|
| Ketepatan hitung | 20% | 85,8 | 97,4 | **97,4** | +11,6 |
| Mudah dipakai | 20% | 65,5 | 86,6 | **90,9** | +25,4 |
| Tampilan dan keterbacaan | 15% | 57,6 | 90,2 | **90,2** | +32,6 |
| Keamanan dan privasi | 15% | 72,3 | 86,1 | **86,1** | +13,8 |
| Mudah dipahami | 10% | 82,6 | 93,0 | **98,0** | +15,4 |
| Kecepatan | 10% | 72,6 | 83,7 | **83,6** | +11,0 |
| Keandalan dan offline | 5% | 100,0 | 100,0 | **100,0** | 0,0 |
| Kerapian kode | 5% | 65,4 | 62,5 | **62,5** | −2,9 |
| **Rata-rata berbobot** | 100% | 73,5 | 89,1 | **90,4** | +16,9 |

## Dari waktu ke waktu

| Versi | Tanggal | Ketepatan hitung | Mudah dipakai | Tampilan dan keterbacaan | Keamanan dan privasi | Mudah dipahami | Kecepatan | Keandalan dan offline | Kerapian kode | Rata-rata |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| v3.22.1 | 2026-12-22 | 85,8 | 65,5 | 57,6 | 72,3 | 82,6 | 72,6 | 100,0 | 65,4 | **73,5** |
| v4.8.4 | 2026-12-23 | 85,6 | 77,2 | 82,5 | 72,3 | 88,2 | 88,8 | 100,0 | 64,1 | **81,7** |
| v5.6.6 | 2026-12-26 | 97,6 | 82,1 | 86,1 | 72,3 | 93,0 | 85,0 | 100,0 | 60,8 | **85,5** |
| v5.17.3 | 2026-12-28 | 97,4 | 86,6 | 90,2 | 86,1 | 93,0 | 83,7 | 100,0 | 62,5 | **89,1** |
| v5.19.0 | 2026-12-28 | 97,4 | 90,9 | 90,2 | 86,1 | 98,0 | 83,6 | 100,0 | 62,5 | **90,4** |

- v3.22.1: versi awal, diukur dengan alat ini pada 23 Desember 2026

## Peluang terbesar

Tambahan poin pada rata-rata bila ukuran itu mencapai patokan penuh.

| Ukuran | Aspek | Sekarang | Patokan penuh | Poin |
|---|---:|---:|---:|---:|
| Butir pengaman yang terpasang (daftar tetap di skor.mjs) | Keamanan dan privasi | 83,3% | 100% | +2,1 |
| Berkas kode terbesar (di luar kamus, soal, istilah, dan riwayat) | Kerapian kode | 235 KB | 50 KB | +1,3 |
| Unduhan pertama sampai tenang (gzip) | Kecepatan | 421 KB | 150 KB | +0,9 |
| Warna hex berbeda di CSS (tanpa laptop.css) | Tampilan dan keterbacaan | 214 | 40 | +0,8 |
| Buka pertama di HP lambat (CPU ÷4, 1,6 Mbps) | Kecepatan | 2,6 detik | 1,5 detik | +0,7 |
| Sasaran ketuk berukuran paling sedikit 40 px di HP | Mudah dipakai | 95,2% | 100% | +0,7 |

## Rincian ukuran

### Ketepatan hitung (97,4)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Kasus acuan yang hasilnya sama persis (dihitung ulang dengan aritmetika pecahan, terpisah dari kode aplikasi) | 45% | 100% | 100% | 100,0 |
| Contoh salah isi yang ditolak atau diperingatkan | 30% | 100% | 96,2% | 92,4 |
| Bagian kode rumus yang tersentuh uji perhitungan | 25% | 71,7% | 99,4% | 98,8 |

### Mudah dipakai (90,9)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Isian dan ketukan sampai sounding pertama tersimpan (data serba baru) | 15% | 24 | 16 | 85,7 |
| Isian dan ketukan untuk sounding berikutnya di tangki yang sama | 20% | 10 | 10 | 83,3 |
| Sasaran ketuk berukuran paling sedikit 40 px di HP | 15% | 89,3% | 95,2% | 76,0 |
| Pengamatan | 50% | 4 dari 6 | 6 dari 6 | 100,0 |

### Tampilan dan keterbacaan (90,2)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Teks yang kontrasnya memenuhi WCAG AA, tema terang dan gelap | 25% | 98,4% | 100% | 100,0 |
| Teks terpotong atau meluber di 320 dan 360 px, tiga bahasa | 15% | 1 | 0 | 100,0 |
| Lebar isi di layar 1366 px (rata-rata Hitung dan Laporan) | 10% | 56% | 84% | 100,0 |
| Ukuran huruf berbeda di CSS (tanpa laptop.css) | 5% | 27 | 29 | 4,5 |
| Warna hex berbeda di CSS (tanpa laptop.css) | 5% | 152 | 214 | 0,0 |
| Pengamatan | 40% | 2 dari 5 | 5 dari 5 | 100,0 |

### Keamanan dan privasi (86,1)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Butir pengaman yang terpasang (daftar tetap di skor.mjs) | 50% | 66,7% | 83,3% | 72,2 |
| Celah tingkat tinggi atau kritis di pustaka server (npm audit) | 25% | 0 | 0 | 100,0 |
| Uji aturan Firestore lolos | 25% | 100% | 100% | 100,0 |

### Mudah dipahami (98,0)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Teks yang sudah diterjemahkan saat memakai Inggris dan Mandarin | 25% | 100% | 100% | 100,0 |
| Kalimat di layar yang paling panjang 20 kata | 20% | 95,2% | 96,1% | 90,2 |
| Kolom isian Hitung yang punya tombol penjelasan | 15% | 100% | 100% | 100,0 |
| Pengamatan | 40% | 2,5 dari 4 | 4 dari 4 | 100,0 |

### Kecepatan (83,6)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Buka pertama di HP lambat (CPU ÷4, 1,6 Mbps) | 30% | 2,4 detik | 2,6 detik | 75,6 |
| Buka berikutnya di HP lambat | 20% | 0,3 detik | 0,4 detik | 100,0 |
| Pindah menu (CPU ÷4) | 20% | 31 ms | 33 ms | 100,0 |
| Membuka Laporan berisi 600 sounding (CPU ÷4) | 15% | 888 ms | 72 ms | 100,0 |
| Unduhan pertama sampai tenang (gzip) | 15% | 399 KB | 421 KB | 39,8 |

### Keandalan dan offline (100,0)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Uji otomatis yang lolos | 40% | 100% | 100% | 100,0 |
| Menu yang tetap terbuka tanpa internet | 40% | 100% | 100% | 100,0 |
| Galat JavaScript selama pengukuran | 20% | 0 | 0 | 100,0 |

### Kerapian kode (62,5)

| Ukuran | Bobot | v3.22.1 | v5.19.0 | Skor |
|---|---:|---:|---:|---:|
| Berkas kode terbesar (di luar kamus, soal, istilah, dan riwayat) | 35% | 223 KB | 235 KB | 26,0 |
| Fungsi yang lebih dari 60 baris | 35% | 1,6% | 1,2% | 88,0 |
| Baris kode yang lebih dari 200 huruf | 30% | 3,2% | 4,9% | 75,5 |

## Pengamatan v5.19.0

Ya = 1, sebagian = 0,5, tidak = 0.

- **M1 ya** · Layar pertama sesudah mengisi profil menunjukkan langkah pertama tanpa membuka Panduan. Kartu "Baru pertama kali?" di atas, Data Lapangan langsung terbuka, bilah hasil menulis "Berikutnya: tinggi simplo"
- **M2 ya** · Setiap menu utama paling banyak punya satu tombol yang paling menonjol, dan itu memang tindakan utamanya. "Tampilkan Petunjuk" di Sounding kini tautan bergaris bawah, bukan tombol biru pekat. Yang menonjol tinggal bilah Simpan (Sounding, Draft Survey) dan Sounding Baru (Laporan); Panduan dan Setelan tidak punya tombol pekat
- **M3 ya** · Saat Simpan belum bisa ditekan, layar menyebut isian mana yang kurang dan bisa langsung menuju ke sana. Sounding: "Berikutnya: tinggi simplo", Draft Survey: "Isi dulu: LBP", keduanya di bilah hasil
- **M4 ya** · Lima tugas ini selesai dicapai paling banyak 3 ketukan dari menu: rekap bulanan, ganti bahasa, cadangkan data, buka tabel tangki, periksa pembaruan. Ketukan sesudah menu: rekap 1-2 (Rekap di Hasil Sounding atau Laporan BA), bahasa 2 (Aplikasi, English), cadangkan 2, tabel tangki 3, periksa pembaruan 2 (Info, Periksa Pembaruan)
- **M5 ya** · Kosongkan, Hapus, dan Keluar akun meminta konfirmasi yang menyebut akibatnya. Konfirmasi hapus sounding dan BA menyebut datanya dan akibatnya; uji "Data Master: hapus menyebut datanya dan akibatnya" dan "Hapus Akun" lolos
- **M6 ya** · Fitur bisa dicari dari dalam aplikasi (menu dan setelan, bukan hanya isi panduan). Kotak "Cari menu atau setelan" di atas halaman Setelan; uji "Setelan: cari menu lalu langsung menuju letaknya" lolos
- **T1 ya** · Di HP 360 px tidak ada tombol mengambang atau pesan yang menutupi isi yang sedang dibaca. Tombol tambah berupa baris tetap di atas menu bawah. Tidak ada pesan atau tombol mengambang yang menutupi isi di lima menu
- **T2 ya** · Jarak, sudut, dan perataan kartu seragam di semua menu. Tab aktif di Laporan, Panduan, dan Setelan kini sama-sama putih di dalam bingkai, di 360 dan 1366 px; garis bawah hanya untuk tab tingkat kedua. Jarak dan sudut kartu seragam
- **T3 ya** · Mode gelap serapi mode terang: tidak ada bagian yang hilang, menyilaukan, atau tertinggal warna terang. Lima menu, Istilah, Latihan, dan Data Master di mode gelap terbaca, tidak ada bagian yang tertinggal warna terang
- **T4 ya** · Di laptop terasa seperti web: menu samping bernama, isian dan hasil berdampingan, Laporan berupa tabel. Di 1366 px: menu samping bernama dengan pintasan, isian di kiri dan hasil di kanan, Laporan berupa tabel dengan panel rincian
- **T5 ya** · Hasil hitung (KGM/MT) menjadi angka yang paling menonjol dan selalu terlihat saat mengisi. Dengan data contoh, 3.254.871 KGM menjadi angka terbesar di bilah hasil yang tetap terlihat
- **B1 ya** · Pesan salah menyebut apa yang keliru dan cara memperbaikinya. Dari 42 pesan di calc.js dan draft.js, 4 hanya menulis "Periksa lagi datanya"; 38 (90%) menyebut cara memperbaikinya
- **B2 ya** · Satu hal memakai satu nama di semua layar. Tombol "Siapkan" membuka "Persiapan Lapangan" di Sounding dan Draft Survey; data contoh tidak disebut latihan; V1 dan V2 bernama sama di semua layar
- **B3 ya** · Istilah teknis di Hitung dijelaskan di tempatnya, dalam kalimat sederhana. Tombol ? pada Tinggi Cairan, Koefisien Muai, dan V1 dibuka: arti, asal angka, dan kesalahan umum dalam kalimat pendek. Di tampilan ringkas muncul setelah Tampilkan Petunjuk
- **B4 ya** · Pengguna baru punya jalan belajar bertingkat: contoh, panduan, latihan, dan video. Data contoh, empat video, panduan bertopik, Istilah berkelompok, Latihan empat jenis dan paket lengkap, serta contoh laporan jadi

## Batas skor ini

- Skor mengukur jarak ke patokan di rubrik, bukan kepuasan petugas. Pendapat petugas (survei di aplikasi, Masukan) dibaca terpisah.
- Bagian "Pengamatan" dinilai oleh agen. Jawabannya hanya boleh berubah bila buktinya berubah.
- Waktu buka dan pindah menu bergantung pada komputer yang mengukur. Bandingkan di komputer yang sama.
- Kasus acuan memakai urutan rumus yang sama dengan aplikasi, dengan aritmetika terpisah. Yang diuji ketelitian hitungnya, bukan apakah rumusnya sesuai peraturan.
