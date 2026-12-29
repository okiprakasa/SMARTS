# Temuan dan usulan

Daftar kerja putaran perbaikan. Cara menilai dan memakainya ada di `PUTARAN.md`. Repo ini publik: celah keamanan dan data pengguna tidak ditulis di sini.

Status: `periksa` (belum pasti masalah), `contoh dulu` (gambar rancangannya perlu disetujui), `siap`, `perlu izin`, `PR`, `selesai`. Nilai = manfaat − risiko − besar pekerjaan. Pilihan pemilik didahulukan dari nilai.

## Terbuka

| No | Fokus | Temuan dan bukti | Nilai | Status |
|---|---|---|---|---|
| T8 | tampilan | Di laptop 1366 × 768, SMARTS masih tampilan HP di tengah layar: isi hanya memakai 56% lebar, menu di bawah tanpa tulisan. Buat menu samping bernama, dua kolom di Hitung, dan tabel di Laporan. **Dipilih pemilik untuk putaran pertama.** | 5 − 2 − 3 = 0 | selesai |
| T9 | tampilan | Pintasan keyboard di laptop untuk mengisi, berpindah menu, dan menyimpan. Kerjakan setelah T8. | 3 − 1 − 1 = 1 | selesai |
| T1 | tampilan | Pesan "Selamat datang, …!" menutupi pilihan di atas halaman. Keputusan pemilik: hapus sapaannya (`js/fitur-masuk.js`). | 3 − 1 − 1 = 1 | selesai |
| T3 | tampilan | Menu bawah di HP hanya ikon. Keputusan pemilik: tampilkan tulisan pada menu yang sedang dibuka saja. | 4 − 1 − 1 = 2 | selesai |
| T10 | tampilan | Keluhan: terlalu banyak isian. Hitung dulu ketukan dan isian dari awal sampai laporan jadi, lalu cari yang bisa diisi otomatis dari data tangki sebelumnya. | 5 − 2 − 2 = 1 | selesai |
| T11 | bahasa | Keluhan: istilah membingungkan (interpolasi, fraksi, muai, density). Periksa apakah penjelasannya mudah dibuka tepat di kolomnya. | 4 − 1 − 1 = 2 | selesai |
| T12 | tampilan | Keluhan: sulit mencari fitur. Catat letak fitur yang butuh lebih dari dua ketukan, lalu usulkan pengelompokan atau pencarian. | 4 − 2 − 2 = 0 | selesai |
| T13 | tampilan | Keluhan: daftar dan masuk repot. Kurangi langkah di layar tanpa melemahkan kode email dan PIN. Bila menyentuh `functions/` atau aturan server, minta izin. | 4 − 2 − 2 = 0 | selesai |
| T14 | tampilan | Bentuk dan gerakan mengikuti Android dan iPhone masing-masing. Setiap perubahan perlu diuji di keduanya, jadi mulai dari yang paling terasa (pemilih, dialog, bilah menu). | 3 − 2 − 3 = −2 | selesai |
| T15 | tampilan | Gaya lebih hangat dan ramah di semua layar, dengan kontras yang tetap terbaca di terik matahari. Kerjakan bersama T7. | 3 − 2 − 3 = −2 | selesai |
| T16 | tampilan | Survei kepuasan satu pertanyaan di aplikasi. Butuh tempat menyimpan jawaban di server dan mungkin perubahan Kebijakan Privasi. | 3 − 2 − 2 = −1 | selesai |
| T2 | tampilan | Tombol "Sounding Baru" menutupi isi kartu Laporan di layar 360 × 740. Periksa apakah kartu terakhir tetap bisa digulir sampai bebas dari tombol. | 3 − 1 − 1 = 1 | selesai |
| T4 | tampilan | Sasaran ketuk pendek: "Laporkan" 19 px di Hitung, dan pertanyaan cepat Asisten 35 px di Panduan. | 2 − 1 − 1 = 0 | selesai |
| T5 | performa | `latihan-bahasa.js` (27 KB gzip) ikut terunduh di awal walau Latihan belum dibuka. Cari apa yang memuatnya, dan pastikan Latihan tetap jalan saat offline. | 3 − 1 − 1 = 1 | selesai |
| T6 | performa | `app.js` 69 KB dan `app.css` 34 KB gzip adalah berkas terbesar. Cari bagian yang bisa dimuat saat dibuka, seperti `fitur-*.js` lain. | 3 − 2 − 3 = −2 | selesai |
| T7 | tampilan | Ada 27 ukuran huruf berbeda, termasuk 12,5; 13; 13,5; 14; dan 14,5 px yang hampir sama. Satukan bertahap. | 3 − 2 − 2 = −1 | selesai |
| T17 | tampilan | Tiga tombol di atas Hitung terpotong di HP 360 px, tombol ketiga tidak terbaca. | 3 − 1 − 1 = 1 | selesai |
| T18 | tampilan | Kontras teks peringatan 3,88 : 1 (sasaran 4,5 : 1), dan tombol ubah profil 38 px. | 3 − 1 − 1 = 1 | selesai |
| T19 | performa | Laporan dengan 600 sounding (CPU ÷4): 847 ms dan 31.445 elemen, karena semua kartu digambar sekaligus. | 4 − 1 − 1 = 2 | selesai |
| T20 | performa | Ikon PNG 33 KB terunduh dua kali di awal, padahal versi SVG 1,5 KB sudah ada. | 3 − 1 − 1 = 1 | selesai |
| T21 | bahasa | Asisten menjawab ullage "belum didukung" padahal sudah ada, dan istilah di Draft Survey belum dijelaskan di tempatnya. | 4 − 1 − 1 = 2 | selesai |
| T22 | lainnya | Keluar akun menghapus draft survey tanpa peringatan, dan Hapus Semua Data tidak menghapusnya. | 5 − 1 − 1 = 3 | selesai |
| T23 | lainnya | Isian minyak bumi, VCF, tinggi acuan, dan air bebas terbawa keliru ke pengukuran berikutnya, dan "12.345" di Draft Survey terbaca 12,345 (tinjauan v3.24.0). Salah angka tanpa peringatan. | 5 − 1 − 1 = 3 | selesai |
| T24 | tampilan | Peraturan Rujukan dari Setelan tampil tanpa gaya bila Panduan belum dibuka (sejak v3.24.1). | 4 − 1 − 1 = 2 | selesai |
| T25 | tampilan | Di mode gelap `--warn` dan `--danger` masih memakai warna mode terang: peringatan 2,39 : 1, tombol hapus dan pesan salah 2,90 : 1 (sasaran 4,5 : 1). | 4 − 1 − 1 = 2 | selesai |
| T26 | tampilan | Judul "Kalkulator Draft Survey" dan tombol "Kosongkan" terpotong di HP 360 px; di 320 px juga judul Sounding dan keterangan data contoh. Saat offline, tulisan di lencana koneksi memotong judul sampai layar 412 px. | 3 − 1 − 1 = 1 | selesai |
| T27 | performa | `riwayat.js` (20 KB gzip, bertambah setiap rilis) ikut terunduh di awal walau Riwayat Pembaruan belum dibuka. | 3 − 1 − 1 = 1 | selesai |
| T28 | tampilan | Di HP, baris yang bisa diketuk pada gambar tangki (bacaan, tinggi meja, V1, V2) hanya setinggi 25 px. "Rincian Perhitungan" dan "Rincian Pembulatan" juga dilaporkan `ukur.mjs`, tetapi area ketuknya sebenarnya 55 px (seluruh kepala kartu). | 3 − 1 − 1 = 1 | selesai |
| T29 | tampilan | Panduan di laptop: Asisten mengambang mulai dari kotak cari, kosong di atas dan bawahnya, dan tombol topiknya terpotong (dari pemilik). | 3 − 1 − 1 = 1 | selesai |
| T30 | tampilan | Setelan › Akun di laptop: kolom kiri 692 px, kanan 392 px (dari pemilik). | 3 − 1 − 1 = 1 | selesai |
| T31 | bahasa | Hapus di Data Master hanya bertanya "Hapus tangki ini?" tanpa menyebut data mana dan akibatnya (tabel kalibrasi atau hidrostatik ikut hilang, tangki kehilangan nama perusahaannya). "Hapus semua" di Tabel Kalibrasi juga tidak menyebut akibatnya. Pesan "Perusahaan masih dipakai…" tidak menyebut cara mengatasinya. | 4 − 1 − 1 = 2 | selesai |
| T32 | bahasa | Menu "Laporan" berjudul "Data & Laporan", padahal Panduan, Asisten, dan menunya menyebut "Laporan". | 3 − 1 − 1 = 1 | selesai |
| T33 | bahasa | 13 dari 42 pesan salah isi hanya "… tidak boleh negatif" tanpa cara memperbaiki. Teksnya ada di `calc.js` dan `draft.js`, wilayah rumus, jadi perlu izin walau hanya kalimatnya yang berubah. | 3 − 1 − 1 = 1 | selesai |
| T34 | tampilan | Di HP, tombol tambah di Laporan menutupi nama tangki dan KGM, juga setelah mengecil menjadi "+" (pengamatan T1 di `SKOR.md`). Dipilih pemilik. | 4 − 1 − 1 = 2 | selesai |
| T35 | tampilan | Digulir tepat setelah pindah menu, layar bisa tertarik ke posisi lama: `history.go()` di `gerak.js` membuat browser memulihkan posisi gulir. Terukur dari 3000 px kembali ke 0; dengan `history.scrollRestoration = 'manual'` tetap 3000. | 2 − 1 − 1 = 0 | selesai |
| T36 | tampilan | Belum ada yang bisa dicoba sebelum punya akun: QR dan tautan promosi langsung membuka halaman Masuk. Usul: tombol "Coba dulu" untuk simulasi air, permainan, dan kalkulator dengan data contoh, tanpa menyimpan. Menyentuh alur akun dan persetujuan kebijakan. | 5 − 2 − 3 = 0 | selesai |
| T37 | tampilan | Akun Umum yang baru masuk langsung bertemu kolom Simplo, Duplo, dan Triplo. Kartu "Baru pertama kali?" mengajak belajar mengisi, bukan mencoba. Usul: kartu "Coba ini dulu" berisi simulasi, permainan, dan data contoh. | 4 − 1 − 2 = 1 | contoh dulu |
| T38 | tampilan | Belum ada permainan membaca angka draft di lambung; yang ada baru simulasi dan soal tertulis. Usul: permainan kelima, gambar lambung dan garis air dengan pilihan jawaban. | 4 − 1 − 2 = 1 | contoh dulu |
| T39 | lainnya | Alamat SMARTS selalu membuka halaman depan; hanya `lihat.js` yang membaca isi alamat. Usul: alamat yang langsung membuka simulasi atau permainan. | 3 − 1 − 2 = 0 | contoh dulu |
| T40 | tampilan | Nilai permainan tidak bisa dibagikan. Usul: tombol "Tantang teman" yang membagikan nilai dan alamat SMARTS. | 2 − 1 − 1 = 0 | contoh dulu |
| T41 | tampilan | Arti draft masih gambar diam, dan simulasinya menggerakkan air, bukan kapalnya. Usul: ketuk untuk menambah muatan, lalu kapal turun dan angka draft-nya naik. | 3 − 1 − 2 = 0 | selesai |
| T42 | tampilan | Di simulasi air, rincian bacaan (tepi bawah angka + air di atasnya) hanya ada di kotak bawah gambar. Usul: garis di tepi bawah angkanya, langsung di gambar. | 3 − 1 − 1 = 1 | contoh dulu |
| T43 | tampilan | Baca Pita di layar pendek: pada 360 × 640 pilihan jawaban mulai di 597 px, padahal menu bawah mulai di 581 px, jadi semuanya tertutup sebelum digulir. Pada 360 × 740 baris keduanya terpotong; 390 × 844 aman. | 3 − 1 − 1 = 1 | selesai |
| T44 | tampilan | Tulisan "permukaan air" di simulasi air hanya 9,9 px di layar 360 px. | 2 − 1 − 1 = 0 | selesai |
| T45 | tampilan | Simulasi air sulit ditemukan: di Draft Survey ada di lipatan tertutup "Cara membaca angka draft", sekitar 1.140 px dari atas; di Panduan ada di "Membaca draft kapal". Usul: tampilkan juga di Latihan. | 3 − 1 − 1 = 1 | contoh dulu |
| T46 | tampilan | Pilihan bawaan di tab Daftar adalah Pegawai, jadi pengunjung umum harus menggantinya dulu. Usul: pilih Umum bila datang dari alamat promosi (setelah T39). | 2 − 1 − 1 = 0 | contoh dulu |
| T47 | bahasa | Halaman Masuk tidak menyebut "bukan aplikasi resmi", padahal ada tulisan email @kemenkeu.go.id. Keterangannya baru terbaca setelah Disclaimer dibuka. Usul: satu baris pendek di halaman itu. | 3 − 1 − 1 = 1 | selesai |
| T48 | lainnya | Tinggi yang diketik dalam meter ("12,345") diterima sebagai 12 mm tanpa peringatan, dan Simpan aktif. Pada contoh acuan hasilnya 797 kg lebih kecil, jadi tidak terlihat janggal. Usul: peringatan bila tinggi di bawah 100 mm atau berkoma. Menyentuh `calc.js`. | 5 − 1 − 1 = 3 | selesai |
| T49 | tampilan | Menyimpan sounding pertama mewajibkan pengguna jasa, lalu perusahaan beserta NPWP dan alamat, dalam tiga lembar bertumpuk. Petugas di atas tangki belum tentu membawanya. Usul: boleh menyusul, baru wajib saat membuat Laporan BA. | 5 − 2 − 2 = 1 | selesai |
| T50 | lainnya | Metode interpolasi: V2 tetap wajib walau tinggi tepat di baris tabel (sisa 0 mm), padahal tidak dipakai. Di baris terakhir tabel, V2 memang tidak ada. Metode fraksi sudah benar. Menyentuh `calc.js` dan `tabel.js`. | 3 − 1 − 1 = 1 | selesai |
| T51 | bahasa | Kolomnya "V1 · baris bawah", tetapi penjelasan di atasnya "V2 = baris tepat di bawahnya". Dua arti "bawah" di satu layar. | 3 − 1 − 1 = 1 | selesai |
| T52 | lainnya | Dari `auditor`, belum pasti: API MPMS 12.1.1 membedakan suhu dinding tangki dari suhu cairan untuk tangki tanpa isolasi (sekitar 279 kg pada contoh acuan bila udara 30 °C), dan API MPMS 7 mungkin membulatkan suhu rata-rata ke 0,05 °C. Naskah aslinya belum dibaca. Perlu ahli metrologi; rumus jangan diubah dulu. | 4 − 2 − 1 = 1 | perlu izin |
| T53 | bahasa | Tabel rumus README menulis V app tidak dibulatkan dan "tidak ada pembulatan bertingkat". Kodenya membulatkan V app dan V obs ke 3 desimal liter sebelum KL dan MT. Hitungannya tidak bermasalah; kalimatnya yang perlu dibenahi. | 2 − 1 − 1 = 0 | siap |
| T54 | bahasa | Tombol "Periksa" dikira memeriksa isian, padahal membuka daftar persiapan lapangan. | 2 − 1 − 1 = 0 | selesai |

## Klaim promosi yang belum bisa dipakai

Dari pembuatan video story (v4.8.11). Periksa sebelum membuat materi promosi, dan perbarui bila fiturnya sudah jadi.

| Klaim | Kenapa belum bisa | Boleh dipakai bila |
|---|---|---|
| "Main kuis baca angka lambung di aplikasinya" | Permainannya belum ada | T38 selesai |
| "Akurat" atau "pasti benar" | Kasus acuan di `SKOR.md` hanya menguji ketelitian hitung; belum ada pembanding dari luar di repo | Ada hasil banding dengan hitungan surveyor yang boleh ditunjukkan |
| "Resmi" atau "dipakai Bea Cukai" | Proyek mandiri, tidak dibuat, diuji, atau disahkan DJBC | Ada pernyataan tertulis dari yang berwenang |
| "Dipakai banyak orang" | Tidak ada angka pengguna atau ulasan yang bisa ditunjukkan | Ada angkanya, atau ulasan yang diizinkan penulisnya |
| "Bisa simpan dan cetak laporan" | Hanya untuk akun Pegawai | Materinya memang untuk pegawai |
| "Foto lambungnya, angkanya terbaca sendiri" | Angka dibaca mata, lalu diketik | Fiturnya ada dan sudah diuji dengan foto sungguhan |

## Ditolak

Jangan diajukan lagi tanpa bukti baru.

| Tanggal | Usulan | Alasan pemilik |
|---|---|---|
| 2026-12-22 | Tulisan pada menu bawah HP (T3, v3.23.0) | Pemilik lebih suka ikon saja karena nama halaman sudah ada di atas. Dikembalikan di v3.25.1; menu samping laptop tetap bertulisan. **Dibatalkan pemilik 2026-12-24:** tulisan kecil di bawah ikon diminta kembali; jangan dihapus lagi. |
| 2026-12-22 | Latar krem (`#f8f5ee`, v3.23.0) | Pemilik lebih suka latar kebiruan yang lama (`#f3f5f9`). Dikembalikan di v3.25.0. |

## Catatan putaran

| Tanggal | Fokus | Hasil |
|---|---|---|
| 2026-12-22 | persiapan | Panduan, alat ukur, dan angka awal dibuat. Belum ada putaran. |
| 2026-12-22 | wawancara | Arah dari pemilik ditulis di `MUTU.md`; T1 dan T3 diputuskan, T8–T16 ditambahkan. |
| 2026-12-22 | laptop dan semua temuan | v3.23.0. Isi laptop 56% menjadi lebih dari 80% lebar, ukuran huruf 27 menjadi 19, unduhan awal 399 menjadi 355 KB. T2: kartu terakhir sudah bisa digulir bebas dari tombol. T11: tiap kolom sudah punya tombol `?`. T6 dikerjakan di v3.24.1. |
| 2026-12-22 | T6 | v3.24.1. app.js 75 menjadi 69 KB, app.css 36 menjadi 27 KB (gzip); sisanya dimuat sesudah layar pertama. Gaya setiap elemen dibandingkan di 37 layar: tidak ada yang berubah. Ke-16 temuan selesai. |
| 2026-12-22 | tampilan, performa, keamanan, bahasa, lainnya | v3.25.0 (T17–T24). Laporan 600 sounding (CPU ÷4) 847 menjadi 93 ms. Isian Minyak bumi yang terbawa keliru sejak v3.24.0 diperbaiki. |
| 2026-12-23 | tampilan, performa, keamanan, bahasa, lainnya | v4.4.2 (T25–T27). Kontras peringatan mode gelap 2,39 menjadi 7,92 : 1, unduhan awal 334 menjadi 314 KB. Bahasa: tidak ada teks yang belum diterjemahkan di menu utama. Keamanan: `npm audit` bersih. |
| 2026-12-23 | tampilan | v4.5.1 (T28–T30), pilihan pemilik. Baris gambar tangki 25 menjadi 44 px di HP; Asisten menjadi panel setinggi layar; kolom Setelan › Akun hampir sama tinggi. |
| 2026-12-24 | bahasa | v4.8.7 (T31–T32). Konfirmasi hapus di Data Master menyebut datanya dan akibatnya; judul halaman sama dengan nama menunya. T33 menunggu izin pemilik. |
| 2026-12-24 | bahasa | v4.8.8 (T33), diizinkan pemilik. 13 pesan "tidak boleh negatif" menyebut cara memperbaikinya. Hasil hitung kode lama dan baru dibandingkan pada 40.000 isian acak sounding dan 40.000 draft survey: tidak ada yang berubah. |
| 2026-12-24 | tampilan | v4.8.10 (T34), pilihan pemilik. Tombol tambah menjadi baris di atas menu bawah dan hilang saat digulir ke bawah. Uji tombol yang dulu mengecil disesuaikan dengan perilaku baru ini. |
| 2026-12-24 | video promosi | T36–T47 dan daftar klaim ditambahkan dari pembuatan video story, disetujui pemilik untuk dicatat. Belum ada yang dikerjakan. |
| 2026-12-26 | tampilan, bahasa | v4.16.1 (T35, T43, T44, T47), pilihan pemilik. Gulir sesudah pindah menu tidak lagi ditarik ke atas; pilihan Baca Pita di 360 × 640 selesai di 498 px (menu mulai 581 px); "permukaan air" 9,9 menjadi 12,4 px. T36 dan T41 sudah jadi di v4.12.0. |
| 2026-12-27 | percobaan agen | Agen `orang-awam` dan `auditor` dicoba sekali pada sounding tangki darat dengan interpolasi. T48–T54 dicatat, T48 dan T50 dipastikan ulang di kode. Hitungan `auditor` dengan pecahan tepat sama dengan aplikasi. Belum ada yang dikerjakan. |
| 2026-12-28 | lainnya, bahasa | v5.17.1 (T48, T50, T51), diizinkan pemilik. Tinggi di bawah 100 mm atau berkoma dan ullage berkoma diperingatkan di kolomnya tanpa menghalangi Simpan; V2 boleh kosong bila sisa 0 mm; V1 disebut baris cm dan V2 baris berikutnya. Uji baru mencocokkan angka PDF Laporan Hitung dan Laporan BA dengan layar. T49 dan T54 menunggu pilihan pemilik. |
| 2026-12-28 | kerapian, tampilan | v5.17.3, permintaan pemilik untuk aspek yang nilainya rendah. Dua bagian utuh `app.js` dipindah ke `pasang.js` dan `samakan.js` tanpa mengubah logikanya; latar huruf inisial di Data Master digelapkan (2,72 menjadi paling sedikit 4,5 : 1). |
| 2026-12-28 | tampilan, bahasa | v5.19.0 (T49, T54), rancangan dan nama disetujui pemilik. Sounding tersimpan tanpa pengguna jasa; kolomnya wajib di Laporan BA dan ikut tersimpan ke soundingnya. Tombol "Periksa" menjadi "Siapkan". Lima temuan `peninjau` (tangki bernomor sama, pilihan terbawa, tangki ganda, pengguna jasa tertimpa salinan lama) diperbaiki. `skor.mjs` tidak lagi mengisi pengguna jasa saat menghitung isian pertama, karena tidak diwajibkan. |
| 2026-12-28 | kerapian, performa | v5.22.2, permintaan pemilik. `app.js` 235 menjadi 5 KB: isinya dipecah ke 22 modul menurut tugasnya, tiga fungsi terpanjang (`renderHitung`, `updateCalc`, `renderList`) dipecah, dan baris panjang dilipat (4,9 menjadi 0,9%). Kalkulator, menu Laporan, dan isi istilah dimuat sesudah layar pertama; unduhan awal 426 menjadi 413 KB. Isi layar versi lama dan baru sama di 76 keadaan. Alat ukur `skor.mjs`: butir pengaman yang mencari `samarkanJson` ikut membaca `dokumen.js` (kodenya pindah ke sana), dan uji luring menunggu aplikasinya siap; rubrik tidak berubah. |
| 2026-12-29 | performa | v5.23.7, permintaan pemilik. Layar pertama (CPU ÷4, 1,6 Mbps) 2,6 menjadi 1,8 detik, gambar pertama 2,0 menjadi 0,7 detik, unduhan awal 415 menjadi 182 KB. Hitungan, pencetakan PDF, dan naskah kebijakan dipisah ke `isian-hitung.js`, `cetak.js`, `kebijakan-versi.js` tanpa mengubah isinya; menu lain dimuat sesudah masuk (`siapkanMenu`). 32 potret layar sama titik demi titik. Penjaganya di `cek-modul.mjs`. |
