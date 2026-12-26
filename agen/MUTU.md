# Panduan mutu SMARTS

Ukuran "lebih bagus" dan batas kerja untuk putaran perbaikan (`/perbaiki-smarts`). Langkah kerjanya di `PUTARAN.md`, daftar pekerjaannya di `TEMUAN.md`.

Hasil hitung yang benar selalu lebih penting daripada tampilan.

## Arah dari pemilik

Hasil wawancara 22 Desember 2026. Bila jawabannya berubah, perbarui bagian ini.

**Pengguna:** petugas lapangan, petugas di kantor, dan akun Umum yang memakainya untuk belajar. Ketiganya penting.

**Keadaan pakai:** di bawah terik matahari, saat sinyal lemah, dan di laptop kantor.

**Prioritas:** mudah dan intuitif lebih dulu. Modern, cepat, dan aman mengikuti, tetapi tidak boleh memburuk. Semua bagian perlu dibenahi: Hitung, Laporan, Panduan & Latihan, Masuk & Setelan.

**Terasa asli di setiap perangkat:**

- **Laptop:** terasa seperti web, bukan aplikasi HP yang dilebarkan. Menu di samping kiri dengan namanya, dua kolom (isian di kiri, hasil di kanan), Laporan berupa tabel yang bisa diurutkan dan disaring, dan pintasan keyboard.
- **HP** (dibuka di browser maupun dipasang): terasa seperti aplikasi HP dan mengikuti kebiasaan masing-masing, Android seperti Android dan iPhone seperti iPhone. Yang dibedakan hanya bentuk dan gerakan; isi, urutan langkah, dan nama tombol tetap sama supaya satu Panduan berlaku untuk semua.

**Gaya:** hangat dan ramah. Ilustrasi dan warna boleh lebih hidup, tetapi angka dan tombol tetap terbaca di terik matahari. Bila keduanya bertentangan, keterbacaan yang menang.

**Bahasa:** sederhana dan sopan, memakai "Anda". Istilah teknis diberi penjelasan di tempatnya.

**Keberanian:** boleh merancang ulang beberapa layar sekaligus, dengan contoh gambar yang disetujui pemilik sebelum dikerjakan.

**Rilis:** setiap PR yang disetujui langsung tayang. Perubahan kecil golongan A dan B tidak perlu ditanyakan; syaratnya di "Siapa yang memutuskan", `PUTARAN.md`.

**Bukti dari pengguna:** pertanyaan langsung ke petugas, menu Masukan, penilaian pemilik, dan nanti survei singkat di aplikasi.

**Keluhan yang sudah diketahui:** terlalu banyak isian, istilah membingungkan, sulit mencari fitur, serta daftar dan masuk yang repot.

## Ukuran

Angka diambil dengan `node tests/ukur.mjs` (HP, 360 px) dan `LEBAR=1366 TINGGI=768 node tests/ukur.mjs` (laptop), keduanya tanpa akun. Angka awal: v3.22.1, 22 Desember 2026, di Mac pengembang. Waktu buka bergantung pada komputernya, jadi bandingkan sebelum dan sesudah di komputer yang sama.

| Tujuan | Ukuran | Awal | Sasaran |
|---|---|---|---|
| Performa | Buka pertama, HP lambat (CPU ÷4, 1,6 Mbps) | 2,5 detik | tidak naik lebih dari 0,3 detik |
| Performa | Unduhan sampai tenang (gzip) | 399 KB | paling banyak 420 KB (ruang untuk tampilan laptop), lalu turun |
| Tampilan | Isi meluber ke samping | 0 px | 0 px |
| Tampilan | Sasaran ketuk di bawah 40 px: Hitung, Laporan, Panduan, Setelan | 3, 0, 7, 1 | turun; tidak ada yang baru |
| Laptop | Lebar isi di layar 1366 px | 56% | paling sedikit 75% di Hitung dan Laporan (sisanya menu samping) |
| Terbaca | Kontras teks dan angka terhadap latarnya | belum diukur | paling sedikit 4,5 : 1; angka hasil 7 : 1 |
| Seragam | Ukuran huruf berbeda di app.css | 27 | turun; jangan menambah |
| Seragam | Sudut membulat berbeda | 22 | turun; jangan menambah |
| Seragam | Warna hex berbeda | 152 | turun; warna baru memakai variabel `:root` |
| Intuitif | Ketukan dan isian dari buka aplikasi sampai Laporan Hitung jadi | belum diukur | turun |
| Intuitif | Langkah dari Daftar sampai bisa menghitung | belum diukur | turun, tanpa melemahkan pemeriksaan email dan PIN |
| Aman | `npm audit` tingkat tinggi dan uji aturan Firestore | diperiksa GitHub Actions | tetap lolos |

Sasaran ketuk yang tercatat belum tentu masalah: bila seluruh barisnya bisa diketuk, ukuran tombol di dalamnya tidak penting. Periksa dulu.

## Yang dinilai dengan melihat

- **Sleek:** satu tombol utama per layar, jarak seragam, tidak ada yang menutupi isi, sama rapinya di mode terang dan gelap.
- **Intuitif:** pengguna baru tahu langkah berikutnya tanpa membuka Panduan.
- **Mudah dipahami:** satu kalimat satu maksud, istilah sama di semua layar, pesan salah menyebut cara memperbaikinya.
- **Menyenangkan:** terasa cepat, ada tanda setiap ketukan diterima, gerakan singkat dan mengikuti pilihan "kurangi gerakan". Penilaian akhirnya dari petugas, bukan agen.

Setiap perubahan menyebut masalah pengguna yang diselesaikan. Bila letak tombol penting berpindah, tulis di Riwayat Pembaruan supaya petugas tidak kebingungan.

## Batas

Tanpa persetujuan pemilik di percakapan, putaran perbaikan **tidak mengubah**:

- rumus, pembulatan, dan angka tabel (`calc.js`, `pembulatan.js`, `tabel.js`, dan sejenisnya), kecuali perubahan golongan B yang terbukti tidak mengubah hasil;
- `firestore.rules`, `functions/`, konfigurasi Firebase, App Check, dan kebijakan CSP;
- `DB_VER` dan susunan data tersimpan (versi lama tidak bisa dibuka lagi);
- isi peraturan, ketentuan, kebijakan privasi, dan format laporan resmi (PDF, QR, nomor BA);
- fitur yang sudah ada: tidak dihapus dan tidak disembunyikan. Memindahkannya boleh asal tetap mudah ditemukan;
- `.github/workflows/`, panduan ini, dan `CLAUDE.md`.

Temuan di wilayah itu tetap dicatat dengan status `perlu izin`.

Selain itu:

- Uji tidak dihapus atau dilonggarkan supaya lolos. Bila perilaku memang sengaja berubah, sebutkan uji yang ikut berubah beserta alasannya di PR.
- Tidak menambah pustaka luar, layanan baru, atau pelacakan pengguna.
- Tetap berjalan offline dan tetap tersedia dalam tiga bahasa.
- **Repo ini publik.** Celah keamanan yang belum diperbaiki, isi masukan pengguna, dan data pribadi tidak ditulis di repo, commit, atau PR. Lihat `PUTARAN.md`.
