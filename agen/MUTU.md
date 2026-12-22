# Panduan mutu SMARTS

Ukuran "lebih bagus" dan batas kerja untuk putaran perbaikan (`/perbaiki-smarts`). Langkah kerjanya di `PUTARAN.md`, daftar pekerjaannya di `TEMUAN.md`.

Pengguna utama: petugas di lapangan, memakai HP dengan satu tangan, sering di bawah matahari dan sinyal lemah. Hasil hitung yang benar selalu lebih penting daripada tampilan.

## Ukuran

Angka diambil dengan `node tests/ukur.mjs` (layar 360 px, tanpa akun). Angka awal: v3.22.1, 22 Desember 2026, di Mac pengembang. Waktu buka bergantung pada komputernya, jadi bandingkan sebelum dan sesudah di komputer yang sama.

| Tujuan | Ukuran | Awal | Sasaran |
|---|---|---|---|
| Performa | Buka pertama, HP lambat (CPU ÷4, 1,6 Mbps) | 2,5 detik | tidak naik lebih dari 0,3 detik |
| Performa | Unduhan sampai tenang (gzip) | 399 KB | paling banyak 400 KB, lalu turun |
| Tampilan | Isi meluber ke samping | 0 px | 0 px |
| Tampilan | Sasaran ketuk di bawah 40 px: Hitung, Laporan, Panduan, Setelan | 3, 0, 7, 1 | turun; tidak ada yang baru |
| Seragam | Ukuran huruf berbeda di app.css | 27 | turun; jangan menambah |
| Seragam | Sudut membulat berbeda | 22 | turun; jangan menambah |
| Seragam | Warna hex berbeda | 152 | turun; warna baru memakai variabel `:root` |
| Intuitif | Ketukan dari buka aplikasi sampai Laporan Hitung jadi | belum diukur | tidak bertambah |
| Aman | `npm audit` tingkat tinggi dan uji aturan Firestore | diperiksa GitHub Actions | tetap lolos |

Sasaran ketuk yang tercatat belum tentu masalah: bila seluruh barisnya bisa diketuk, ukuran tombol di dalamnya tidak penting. Periksa dulu.

## Yang dinilai dengan melihat

- **Sleek:** satu tombol utama per layar, jarak seragam, tidak ada yang menutupi isi, sama rapinya di mode terang dan gelap.
- **Intuitif:** pengguna baru tahu langkah berikutnya tanpa membuka Panduan.
- **Mudah dipahami:** satu kalimat satu maksud, istilah sama di semua layar, pesan salah menyebut cara memperbaikinya.
- **Menyenangkan:** terasa cepat, ada tanda setiap ketukan diterima, gerakan singkat dan mengikuti pilihan "kurangi gerakan". Penilaian akhirnya dari petugas, bukan agen.

"Lebih modern" saja bukan alasan mengubah tampilan. Tuliskan masalah pengguna yang diselesaikan. Letak tombol yang sudah dihafal petugas hanya dipindah bila manfaatnya jelas.

## Batas

Tanpa persetujuan pemilik di percakapan, putaran perbaikan **tidak mengubah**:

- rumus, pembulatan, dan angka tabel (`calc.js`, `pembulatan.js`, `tabel.js`, dan sejenisnya);
- `firestore.rules`, `functions/`, konfigurasi Firebase, App Check, dan kebijakan CSP;
- `DB_VER` dan susunan data tersimpan (versi lama tidak bisa dibuka lagi);
- isi peraturan, ketentuan, kebijakan privasi, dan format laporan resmi (PDF, QR, nomor BA);
- `.github/workflows/`, panduan ini, dan `CLAUDE.md`.

Temuan di wilayah itu tetap dicatat dengan status `perlu izin`.

Selain itu:

- Uji tidak dihapus atau dilonggarkan supaya lolos. Bila perilaku memang sengaja berubah, sebutkan uji yang ikut berubah beserta alasannya di PR.
- Tidak menambah pustaka luar, layanan baru, atau pelacakan pengguna.
- Tetap berjalan offline dan tetap tersedia dalam tiga bahasa.
- **Repo ini publik.** Celah keamanan yang belum diperbaiki, isi masukan pengguna, dan data pribadi tidak ditulis di repo, commit, atau PR. Lihat `PUTARAN.md`.
