# Temuan dan usulan

Daftar kerja putaran perbaikan. Cara menilai dan memakainya ada di `PUTARAN.md`. Repo ini publik: celah keamanan dan data pengguna tidak ditulis di sini.

Status: `periksa` (belum pasti masalah), `contoh dulu` (gambar rancangannya perlu disetujui), `siap`, `perlu izin`, `PR`, `selesai`. Nilai = manfaat − risiko − besar pekerjaan. Pilihan pemilik didahulukan dari nilai.

## Terbuka

| No | Fokus | Temuan dan bukti | Nilai | Status |
|---|---|---|---|---|
| T8 | tampilan | Di laptop 1366 × 768, SMARTS masih tampilan HP di tengah layar: isi hanya memakai 56% lebar, menu di bawah tanpa tulisan. Buat menu samping bernama, dua kolom di Hitung, dan tabel di Laporan. **Dipilih pemilik untuk putaran pertama.** | 5 − 2 − 3 = 0 | contoh dulu |
| T9 | tampilan | Pintasan keyboard di laptop untuk mengisi, berpindah menu, dan menyimpan. Kerjakan setelah T8. | 3 − 1 − 1 = 1 | siap |
| T1 | tampilan | Pesan "Selamat datang, …!" menutupi pilihan di atas halaman. Keputusan pemilik: hapus sapaannya (`js/fitur-masuk.js`). | 3 − 1 − 1 = 1 | siap |
| T3 | tampilan | Menu bawah di HP hanya ikon. Keputusan pemilik: tampilkan tulisan pada menu yang sedang dibuka saja. | 4 − 1 − 1 = 2 | siap |
| T10 | tampilan | Keluhan: terlalu banyak isian. Hitung dulu ketukan dan isian dari awal sampai laporan jadi, lalu cari yang bisa diisi otomatis dari data tangki sebelumnya. | 5 − 2 − 2 = 1 | periksa |
| T11 | bahasa | Keluhan: istilah membingungkan (interpolasi, fraksi, muai, density). Periksa apakah penjelasannya mudah dibuka tepat di kolomnya. | 4 − 1 − 1 = 2 | periksa |
| T12 | tampilan | Keluhan: sulit mencari fitur. Catat letak fitur yang butuh lebih dari dua ketukan, lalu usulkan pengelompokan atau pencarian. | 4 − 2 − 2 = 0 | periksa |
| T13 | tampilan | Keluhan: daftar dan masuk repot. Kurangi langkah di layar tanpa melemahkan kode email dan PIN. Bila menyentuh `functions/` atau aturan server, minta izin. | 4 − 2 − 2 = 0 | periksa |
| T14 | tampilan | Bentuk dan gerakan mengikuti Android dan iPhone masing-masing. Setiap perubahan perlu diuji di keduanya, jadi mulai dari yang paling terasa (pemilih, dialog, bilah menu). | 3 − 2 − 3 = −2 | contoh dulu |
| T15 | tampilan | Gaya lebih hangat dan ramah di semua layar, dengan kontras yang tetap terbaca di terik matahari. Kerjakan bersama T7. | 3 − 2 − 3 = −2 | contoh dulu |
| T16 | tampilan | Survei kepuasan satu pertanyaan di aplikasi. Butuh tempat menyimpan jawaban di server dan mungkin perubahan Kebijakan Privasi. | 3 − 2 − 2 = −1 | perlu izin |
| T2 | tampilan | Tombol "Sounding Baru" menutupi isi kartu Laporan di layar 360 × 740. Periksa apakah kartu terakhir tetap bisa digulir sampai bebas dari tombol. | 3 − 1 − 1 = 1 | periksa |
| T4 | tampilan | Sasaran ketuk pendek: "Laporkan" 19 px di Hitung, dan pertanyaan cepat Asisten 35 px di Panduan. | 2 − 1 − 1 = 0 | periksa |
| T5 | performa | `latihan-bahasa.js` (27 KB gzip) ikut terunduh di awal walau Latihan belum dibuka. Cari apa yang memuatnya, dan pastikan Latihan tetap jalan saat offline. | 3 − 1 − 1 = 1 | periksa |
| T6 | performa | `app.js` 69 KB dan `app.css` 34 KB gzip adalah berkas terbesar. Cari bagian yang bisa dimuat saat dibuka, seperti `fitur-*.js` lain. | 3 − 2 − 3 = −2 | periksa |
| T7 | tampilan | Ada 27 ukuran huruf berbeda, termasuk 12,5; 13; 13,5; 14; dan 14,5 px yang hampir sama. Satukan bertahap. | 3 − 2 − 2 = −1 | siap |

## Ditolak

Jangan diajukan lagi tanpa bukti baru.

| Tanggal | Usulan | Alasan pemilik |
|---|---|---|

## Catatan putaran

| Tanggal | Fokus | Hasil |
|---|---|---|
| 2026-12-22 | persiapan | Panduan, alat ukur, dan angka awal dibuat. Belum ada putaran. |
| 2026-12-22 | wawancara | Arah dari pemilik ditulis di `MUTU.md`; T1 dan T3 diputuskan, T8–T16 ditambahkan. |
