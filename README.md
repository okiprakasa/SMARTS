# SMARTS — Sounding Mobile Apps Report & Sampling (PWA)

**SMARTS – Sounding Mobile Apps Report & Sampling**, dikembangkan oleh Oki Matra Prakasa.
Alamat: <https://okiprakasa.github.io/SMARTS/>
Menghitung barang curah dalam tangki timbun dan langsung menghasilkan:

- **Laporan Hitung Barang Curah** (per sounding, dengan QR verifikasi keaslian: tautan `lihat.html?v=KODE`
  yang dicek ke server dan bisa dibuka siapa saja tanpa akun; lihat FIREBASE.md)
- **BA Pemeriksaan Fisik sebelum Pengajuan PEB dalam Bentuk Curah** (+ lembar lanjutan untuk >1 tangki),
  format PER-11/BC/2023 Lampiran II huruf D
- **BA Pengambilan Contoh Barang**, format PER-24/BC/2024 Lampiran angka 3.7

Panduan memuat **Asisten SMARTS**: tanya-jawab berbasis kata kunci (js/asisten.js) yang bekerja offline,
tanpa layanan AI. Tambah/ubah jawaban di larik `KB` pada berkas itu.

Berjalan 100% offline setelah dibuka sekali, bisa dipasang di Android & iPhone, tanpa server/backend.
Semua data tersimpan di perangkat (IndexedDB); gunakan menu **Setelan → Cadangkan** secara berkala.

Bahasa tampilan (Indonesia, English, 中文) dipilih di halaman login atau **Setelan → Tampilan**; dokumen PDF tetap berbahasa Indonesia.
Masuk bisa dengan email & password atau **akun Google** (aktifkan dulu di Firebase Console, lihat FIREBASE.md). PIN Laporan BA bisa digantikan **sidik jari / Face ID** per perangkat (Setelan → PIN Laporan BA).
**Setelan → Check Update** memeriksa dan memasang versi terbaru aplikasi.

## Hosting (wajib HTTPS)

Service worker & instalasi hanya aktif di HTTPS (atau `localhost`). Cukup unggah isi folder `pwa/`
apa adanya ke hosting statis mana pun — tidak ada proses build:

- **GitHub Pages**: push folder ini ke repo, Settings → Pages → pilih branch/folder.
- **Netlify / Cloudflare Pages**: drag & drop folder `pwa/`.
- Server kantor: salin ke direktori web yang memakai HTTPS.

Uji lokal:

```bash
cd pwa && python3 -m http.server 8080
```

lalu buka http://localhost:8080.

## Login & sinkronisasi (opsional)

Secara bawaan aplikasi berjalan tanpa login dan data hanya ada di HP. Untuk mewajibkan login dan menyinkronkan
data antarperangkat lewat Firebase (Authentication + Cloud Firestore), ikuti [FIREBASE.md](FIREBASE.md) lalu isi
`js/firebase-config.js`. Aturan keamanan database ada di [firestore.rules](firestore.rules).

## Memasang di HP

- **Android (Chrome)**: buka alamat aplikasi → menu ⋮ → *Instal aplikasi* / *Tambahkan ke layar utama*
  (atau tombol **Pasang** di menu Setelan).
- **iPhone/iPad (Safari)**: buka alamat aplikasi → tombol *Bagikan* → *Tambah ke Layar Utama*.

Setelah dipasang, aplikasi terbuka layar penuh dan tetap bisa dipakai tanpa sinyal.

## Memperbarui aplikasi

Setelah mengganti file di hosting, naikkan `VERSION` di `sw.js` dan `APP_VERSION` di `js/app.js` (mis. `v2.0.1`),
lalu **tambahkan entri di paling atas `js/riwayat.js`** berisi apa saja yang berubah atau diperbaiki (tampil di Setelan › Info › Riwayat Pembaruan). Pengguna akan melihat
notifikasi *"Versi baru aplikasi tersedia → Muat ulang"*. Data di perangkat tidak terhapus.

## Rumus

| Tahap | Rumus | Pembulatan |
|---|---|---|
| Tinggi rata-rata | (simplo + duplo + triplo) / n | 1 mm, API MPMS 3.1A (opsi 0,1 mm, non-API) |
| Suhu rata-rata | (atas + tengah + bawah) / n | 0,1 °C, API MPMS 7 (opsi 1 °C, non-API) |
| Tinggi terkoreksi | tinggi rata-rata + tinggi meja | – |
| V app – interpolasi | V1 + (sisa mm / 10) × (V2 − V1) | – |
| V app – fraksi | V(cm) + V fraksi (sisa mm) | – |
| Faktor koreksi | 1 + (T − T kalibrasi) × α | 5 desimal, API MPMS 12.1.1 (opsi tidak dibulatkan, non-API) |
| V obs | V app × faktor | 3 desimal (L) |
| Volume | V obs / 1000 | 3 desimal (KL) |
| Massa | KL × density | 3 desimal (MT) |
| KGM | MT × 1000 | bilangan bulat |
| Hasil per tangki | awal − akhir | – |

Setiap tahap dibulatkan **satu kali**, setengah menjauhi nol, dengan koreksi galat biner
(tidak ada pembulatan bertingkat seperti versi lama).

## Pengujian

Buka `tests/index.html` di browser (melalui server lokal di atas) — semua uji harus *lulus*.

## Struktur

```
index.html            kerangka aplikasi
manifest.webmanifest  manifest PWA
sw.js                 service worker (cache offline)
css/app.css           tampilan (terang/gelap)
js/app.js             antarmuka & alur kerja
js/calc.js            perhitungan sounding
js/util.js            pembulatan, format angka/tanggal, NIP/NPWP, terbilang
js/reports.js         tata letak 3 dokumen PDF
js/pdf.js             penulis PDF minimal (tanpa pustaka luar)
js/qr.js              pembuat kode QR
js/lebar.js           kelas lebar layar (tetap benar pada mode "Situs desktop")
js/db.js              penyimpanan IndexedDB + cadangan
js/seed.js            data tetap 107 kantor DJBC (3 KPU + 104 KPPBC) beserta kode unit untuk nomor BA; ubah di sini lalu rilis versi baru
js/viz.js             ilustrasi tangki di kalkulator & form Laporan BA
js/bantuan.js         data contoh (mode latihan), penjelasan kolom, daftar periksa, koreksi density
js/panduan.js         halaman panduan/tutorial
js/riwayat.js         riwayat pembaruan per versi (wajib ditambah setiap rilis)
js/sync.js            login Firebase & sinkronisasi Firestore
js/sandi.js           syarat password akun
js/awal.js            skrip awal halaman (anti-bingkai, tema, pengaman splash)
js/pin.js             PIN untuk membuat, mengubah, dan menghapus laporan BA
js/bahasa.js          terjemahan tampilan (teks di kode tetap Indonesia)
js/kamus.js           kamus Indonesia – Inggris – Mandarin; teks baru di layar ditambahkan di sini
js/tautan.js          kode verifikasi & tautan QR (cadangan offline: data dimampatkan ke dalam tautan)
lihat.html, js/lihat.js  halaman verifikasi & laporan versi web yang dibuka dari QR
js/firebase-config.js konfigurasi Firebase (null = tanpa login)
firestore.rules       aturan keamanan Firestore
FIREBASE.md           langkah menyiapkan Firebase
tests/index.html      uji otomatis perhitungan
```
