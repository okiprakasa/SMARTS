# Skor mutu SMARTS

Dibuat oleh `node tests/skor.mjs`; jangan diubah dengan tangan. Cara menilai ada di skill `/nilai-smarts`, bobot dan patokannya di `agen/skor/rubrik.json`.

**v5.38.15: 97,7 dari 100.** +24,2 sejak v3.22.1 (2026-12-22), +0,1 sejak v5.34.0.

## Per aspek

| Aspek | Bobot | v3.22.1 | v5.34.0 | v5.38.15 | Sejak awal |
|---|---:|---:|---:|---:|---:|
| Ketepatan hitung | 20% | 85,8 | 99,3 | **100,0** | +14,2 |
| Mudah dipakai | 20% | 65,5 | 95,1 | **95,1** | +29,6 |
| Tampilan dan keterbacaan | 15% | 57,6 | 97,6 | **97,5** | +39,9 |
| Keamanan dan privasi | 15% | 72,3 | 100,0 | **100,0** | +27,7 |
| Mudah dipahami | 10% | 82,6 | 97,9 | **98,0** | +15,4 |
| Kecepatan | 10% | 72,6 | 96,8 | **96,8** | +24,2 |
| Keandalan dan offline | 5% | 100,0 | 100,0 | **100,0** | 0,0 |
| Kerapian kode | 5% | 65,4 | 91,8 | **91,7** | +26,3 |
| **Rata-rata berbobot** | 100% | 73,5 | 97,6 | **97,7** | +24,2 |

## Dari waktu ke waktu

| Versi | Tanggal | Ketepatan hitung | Mudah dipakai | Tampilan dan keterbacaan | Keamanan dan privasi | Mudah dipahami | Kecepatan | Keandalan dan offline | Kerapian kode | Rata-rata |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| v3.22.1 | 2026-12-22 | 85,8 | 65,5 | 57,6 | 72,3 | 82,6 | 72,6 | 100,0 | 65,4 | **73,5** |
| v4.8.4 | 2026-12-23 | 85,6 | 77,2 | 82,5 | 72,3 | 88,2 | 88,8 | 100,0 | 64,1 | **81,7** |
| v5.6.6 | 2026-12-26 | 97,6 | 82,1 | 86,1 | 72,3 | 93,0 | 85,0 | 100,0 | 60,8 | **85,5** |
| v5.17.3 | 2026-12-28 | 97,4 | 86,6 | 90,2 | 86,1 | 93,0 | 83,7 | 100,0 | 62,5 | **89,1** |
| v5.19.0 | 2026-12-28 | 97,4 | 90,9 | 90,2 | 86,1 | 98,0 | 83,6 | 100,0 | 62,5 | **90,4** |
| v5.22.2 | 2026-12-28 | 97,4 | 90,8 | 90,1 | 86,1 | 98,0 | 83,2 | 100,0 | 91,9 | **91,8** |
| v5.22.5 | 2026-12-28 | 97,4 | 90,8 | 90,1 | 86,1 | 98,0 | 83,2 | 100,0 | 91,9 | **91,8** |
| v5.23.7 | 2026-12-29 | 97,4 | 90,8 | 89,8 | 86,1 | 98,0 | 96,9 | 100,0 | 91,9 | **93,1** |
| v5.25.1 | 2026-12-29 | 97,4 | 90,7 | 89,8 | 93,1 | 97,9 | 96,9 | 100,0 | 92,0 | **94,1** |
| v5.25.5 | 2026-12-29 | 97,4 | 94,5 | 90,0 | 93,1 | 97,9 | 96,9 | 100,0 | 92,0 | **94,9** |
| v5.26.0 | 2026-12-29 | 97,4 | 95,1 | 97,6 | 93,1 | 97,9 | 96,9 | 100,0 | 92,0 | **96,2** |
| v5.32.0 | 2026-12-29 | 99,3 | 95,1 | 97,6 | 100,0 | 97,9 | 96,8 | 100,0 | 91,8 | **97,6** |
| v5.34.0 | 2026-12-29 | 99,3 | 95,1 | 97,6 | 100,0 | 97,9 | 96,8 | 100,0 | 91,8 | **97,6** |
| v5.38.15 | 2026-12-30 | 100,0 | 95,1 | 97,5 | 100,0 | 98,0 | 96,8 | 100,0 | 91,7 | **97,7** |

- v3.22.1: versi awal, diukur dengan alat ini pada 23 Desember 2026

## Peluang terbesar

Tambahan poin pada rata-rata bila ukuran itu mencapai patokan penuh.

| Ukuran | Aspek | Sekarang | Patokan penuh | Poin |
|---|---:|---:|---:|---:|
| Isian dan ketukan untuk sounding berikutnya di tangki yang sama | Mudah dipakai | 10 | 8 | +0,7 |
| Isian dan ketukan sampai sounding pertama tersimpan (data serba baru) | Mudah dipakai | 15 | 12 | +0,3 |
| Warna hex berbeda di CSS (tanpa laptop.css) | Tampilan dan keterbacaan | 77 | 40 | +0,2 |
| Fungsi yang lebih dari 60 baris | Kerapian kode | 1,3% | 0% | +0,2 |
| Kalimat di layar yang paling panjang 20 kata | Mudah dipahami | 95,9% | 100% | +0,2 |
| Buka pertama di HP lambat (CPU ÷4, 1,6 Mbps) | Kecepatan | 1,8 detik | 1,5 detik | +0,2 |

## Rincian ukuran

### Ketepatan hitung (100,0)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Kasus acuan yang hasilnya sama persis (dihitung ulang dengan aritmetika pecahan, terpisah dari kode aplikasi) | 45% | 100% | 100% | 100,0 |
| Contoh salah isi yang ditolak atau diperingatkan | 30% | 100% | 100% | 100,0 |
| Bagian kode rumus yang tersentuh uji perhitungan | 25% | 71,7% | 99,9% | 99,8 |

### Mudah dipakai (95,1)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Isian dan ketukan sampai sounding pertama tersimpan (data serba baru) | 15% | 24 | 15 | 89,3 |
| Isian dan ketukan untuk sounding berikutnya di tangki yang sama | 20% | 10 | 10 | 83,3 |
| Sasaran ketuk berukuran paling sedikit 40 px di HP | 15% | 89,3% | 100% | 100,0 |
| Pengamatan | 50% | 4 dari 6 | 6 dari 6 | 100,0 |

### Tampilan dan keterbacaan (97,5)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Teks yang kontrasnya memenuhi WCAG AA, tema terang dan gelap | 25% | 98,4% | 100% | 100,0 |
| Teks terpotong atau meluber di 320 dan 360 px, tiga bahasa | 15% | 1 | 0 | 100,0 |
| Lebar isi di layar 1366 px (rata-rata Hitung dan Laporan) | 10% | 56% | 84% | 100,0 |
| Ukuran huruf berbeda di CSS (tanpa laptop.css) | 5% | 27 | 12 | 81,8 |
| Warna hex berbeda di CSS (tanpa laptop.css) | 5% | 152 | 77 | 69,2 |
| Pengamatan | 40% | 2 dari 5 | 5 dari 5 | 100,0 |

### Keamanan dan privasi (100,0)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Butir pengaman yang terpasang (daftar tetap di skor.mjs) | 50% | 66,7% | 100% | 100,0 |
| Celah tingkat tinggi atau kritis di pustaka server (npm audit) | 25% | 0 | 0 | 100,0 |
| Uji aturan Firestore lolos | 25% | 100% | 100% | 100,0 |

### Mudah dipahami (98,0)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Teks yang sudah diterjemahkan saat memakai Inggris dan Mandarin | 25% | 100% | 100% | 100,0 |
| Kalimat di layar yang paling panjang 20 kata | 20% | 95,2% | 95,9% | 89,8 |
| Kolom isian Hitung yang punya tombol penjelasan | 15% | 100% | 100% | 100,0 |
| Pengamatan | 40% | 2,5 dari 4 | 4 dari 4 | 100,0 |

### Kecepatan (96,8)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Buka pertama di HP lambat (CPU ÷4, 1,6 Mbps) | 30% | 2,4 detik | 1,8 detik | 93,3 |
| Buka berikutnya di HP lambat | 20% | 0,3 detik | 0,4 detik | 100,0 |
| Pindah menu (CPU ÷4) | 20% | 31 ms | 37 ms | 100,0 |
| Membuka Laporan berisi 600 sounding (CPU ÷4) | 15% | 888 ms | 76 ms | 100,0 |
| Unduhan pertama sampai tenang (gzip) | 15% | 399 KB | 187 KB | 91,8 |

### Keandalan dan offline (100,0)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Uji otomatis yang lolos | 40% | 100% | 100% | 100,0 |
| Menu yang tetap terbuka tanpa internet | 40% | 100% | 100% | 100,0 |
| Galat JavaScript selama pengukuran | 20% | 0 | 0 | 100,0 |

### Kerapian kode (91,7)

| Ukuran | Bobot | v3.22.1 | v5.38.15 | Skor |
|---|---:|---:|---:|---:|
| Berkas kode terbesar (di luar kamus, soal, istilah, dan riwayat) | 35% | 223 KB | 65 KB | 94,0 |
| Fungsi yang lebih dari 60 baris | 35% | 1,6% | 1,3% | 87,0 |
| Baris kode yang lebih dari 200 huruf | 30% | 3,2% | 1,1% | 94,5 |

## Pengamatan v5.38.15

Ya = 1, sebagian = 0,5, tidak = 0.

- **M1 ya** · Layar pertama sesudah mengisi profil menunjukkan langkah pertama tanpa membuka Panduan. Dibuka di 360 dan 1366 px: kartu "Baru pertama kali?" di atas, Data Lapangan langsung terbuka, bilah hasil menulis "Berikutnya: tinggi simplo"
- **M2 ya** · Setiap menu utama paling banyak punya satu tombol yang paling menonjol, dan itu memang tindakan utamanya. Lima menu di 360 px: yang pekat hanya Simpan di Sounding dan Draft Survey serta Sounding Baru di Laporan; Belajar dan Setelan tanpa tombol pekat
- **M3 ya** · Saat Simpan belum bisa ditekan, layar menyebut isian mana yang kurang dan bisa langsung menuju ke sana. Bilah hasil menulis "Berikutnya: tinggi simplo" di Sounding dan "Isi dulu: LBP" di Draft Survey
- **M4 ya** · Lima tugas ini selesai dicapai paling banyak 3 ketukan dari menu: rekap bulanan, ganti bahasa, cadangkan data, buka tabel tangki, periksa pembaruan. Dihitung dari menu: rekap 1 ketukan, bahasa 2 (Aplikasi, English), cadangkan 2 (Aplikasi, Cadangkan), periksa pembaruan 2 (Info, Periksa Pembaruan), tabel tangki 3 (Data Master, Tangki, tangkinya)
- **M5 ya** · Kosongkan, Hapus, dan Keluar akun meminta konfirmasi yang menyebut akibatnya. Dibuka: Kosongkan di kedua kalkulator menanyakan "Kosongkan semua isian", Hapus Semua Data menulis "HILANG dan tidak bisa dikembalikan" beserta saran mencadangkan; Keluar akun tidak dibuka karena intip memakai mode tanpa akun
- **M6 ya** · Fitur bisa dicari dari dalam aplikasi (menu dan setelan, bukan hanya isi panduan). Kotak "Cari menu atau setelan" ada di halaman Setelan, di 360 dan 1366 px
- **T1 ya** · Di HP 360 px tidak ada tombol mengambang atau pesan yang menutupi isi yang sedang dibaca. Lima menu di 360 px, terang dan gelap: bilah hasil dan Sounding Baru menetap tepat di atas menu bawah, tidak ada tombol atau pesan mengambang
- **T2 ya** · Jarak, sudut, dan perataan kartu seragam di semua menu. Kartu, tab, dan kotak cari seragam di lima menu, 360 dan 1366 px
- **T3 ya** · Mode gelap serapi mode terang: tidak ada bagian yang hilang, menyilaukan, atau tertinggal warna terang. Lima menu di mode gelap, 360 dan 1366 px, ditambah data contoh di 1366 px: semua terbaca, tidak ada bagian yang tertinggal warna terang
- **T4 ya** · Di laptop terasa seperti web: menu samping bernama, isian dan hasil berdampingan, Laporan berupa tabel. Di 1366 px: menu samping bernama dengan pintasan, isian di kiri dan hasil di kanan, Laporan berupa tabel dengan panel rincian
- **T5 ya** · Hasil hitung (KGM/MT) menjadi angka yang paling menonjol dan selalu terlihat saat mengisi. Dengan data contoh, 3.254.871 KGM di Sounding dan 10.282,397 MT di Draft Survey menjadi angka terbesar di bilah hasil HP; di laptop di panel hasil
- **B1 ya** · Pesan salah menyebut apa yang keliru dan cara memperbaikinya. Pesan salah di calc.js dan draft.js dibandingkan dengan v5.34.0, isinya sama: yang belum diisi menyebut kolomnya, yang keliru menyebut cara memperbaikinya
- **B2 ya** · Satu hal memakai satu nama di semua layar. Menu Panduan kini bernama Belajar di menu bawah, menu samping, judul halaman, dan penunjuk di asisten; Panduan tetap nama tab di dalamnya. Siapkan, Tampilan, Bantuan, dan Kosongkan sama di kedua kalkulator
- **B3 ya** · Istilah teknis di Hitung dijelaskan di tempatnya, dalam kalimat sederhana. Tombol ? pada Tinggi Cairan dibuka di 1366 px: penjelasannya muncul di tempatnya dalam kalimat pendek
- **B4 ya** · Pengguna baru punya jalan belajar bertingkat: contoh, panduan, latihan, dan video. Coba Data Contoh di Bantuan, empat video, panduan bertopik, Istilah berkelompok, Latihan empat jenis, paket 17 dan 19 kasus, serta contoh laporan jadi

## Batas skor ini

- Skor mengukur jarak ke patokan di rubrik, bukan kepuasan petugas. Pendapat petugas (survei di aplikasi, Masukan) dibaca terpisah.
- Bagian "Pengamatan" dinilai oleh agen. Jawabannya hanya boleh berubah bila buktinya berubah.
- Waktu buka dan pindah menu bergantung pada komputer yang mengukur. Bandingkan di komputer yang sama.
- Kasus acuan memakai urutan rumus yang sama dengan aplikasi, dengan aritmetika terpisah. Yang diuji ketelitian hitungnya, bukan apakah rumusnya sesuai peraturan.
