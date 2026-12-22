# Temuan dan usulan

Daftar kerja putaran perbaikan. Cara menilai dan memakainya ada di `PUTARAN.md`. Repo ini publik: celah keamanan dan data pengguna tidak ditulis di sini.

Status: `periksa` (belum pasti masalah), `siap`, `perlu izin`, `PR`, `selesai`. Nilai = manfaat − risiko − besar pekerjaan.

## Terbuka

| No | Fokus | Temuan dan bukti | Nilai | Status |
|---|---|---|---|---|
| T1 | tampilan | Pesan "Selamat datang" menutupi baris pilihan di atas halaman (Hitung, Laporan, Panduan) selama pesannya tampil. Terlihat di layar 360 px, terang dan gelap. | 3 − 1 − 1 = 1 | siap |
| T2 | tampilan | Tombol "Sounding Baru" menutupi isi kartu Laporan di layar 360 × 740. Periksa apakah kartu terakhir tetap bisa digulir sampai bebas dari tombol. | 3 − 1 − 1 = 1 | periksa |
| T3 | tampilan | Menu bawah hanya ikon tanpa tulisan. Pengguna baru mungkin tidak tahu arti ikonnya; tanyakan ke petugas sebelum mengubah, karena mengurangi ruang isi. | 4 − 2 − 1 = 1 | perlu izin |
| T4 | tampilan | Sasaran ketuk pendek: "Laporkan" 19 px di Hitung, dan pertanyaan cepat Asisten 35 px di Panduan. | 2 − 1 − 1 = 0 | periksa |
| T5 | performa | `latihan-bahasa.js` (27 KB gzip) ikut terunduh di awal walau Latihan belum dibuka. Cari apa yang memuatnya, dan pastikan Latihan tetap jalan saat offline. | 3 − 1 − 1 = 1 | periksa |
| T6 | performa | `app.js` 69 KB dan `app.css` 34 KB gzip adalah berkas terbesar. Cari bagian yang bisa dimuat saat dibuka, seperti `fitur-*.js` lain. | 3 − 2 − 3 = −2 | periksa |
| T7 | tampilan | Ada 27 ukuran huruf berbeda, termasuk 12,5; 13; 13,5; 14; dan 14,5 px yang hampir sama. Satukan bertahap, satu layar per putaran. | 3 − 2 − 2 = −1 | siap |

## Ditolak

Jangan diajukan lagi tanpa bukti baru.

| Tanggal | Usulan | Alasan pemilik |
|---|---|---|

## Catatan putaran

| Tanggal | Fokus | Hasil |
|---|---|---|
| 2026-12-22 | persiapan | Panduan, alat ukur, dan angka awal dibuat. Belum ada putaran. |
