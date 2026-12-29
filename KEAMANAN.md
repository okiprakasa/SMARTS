# Model Keamanan SMARTS

Ringkasan apa yang dilindungi, di mana pemeriksaannya dilakukan, dan batasannya. Untuk pemasangan Firebase lihat `FIREBASE.md`.

## Prinsip

- **Server yang memutuskan.** Semua izin baca/tulis data diperiksa `firestore.rules` di server. Pemeriksaan di aplikasi hanya untuk kenyamanan dan tidak dianggap sebagai pengaman.
- **Tidak ada rahasia di aplikasi.** `js/firebase-config.js` memang publik (pengenal proyek, bukan kunci akses). Sandi Gmail pengirim email ada di Secret Manager dan hanya dipakai Cloud Functions.
- **Setiap pengguna hanya melihat datanya sendiri.** Satu-satunya data yang bisa dibaca tanpa login adalah satu dokumen `verifikasi/{kode}` per kode QR, dan daftar semua kode tidak bisa diambil (`list: false`).

## Lapisan

| Lapisan | Yang dijaga | Tempat |
|---|---|---|
| Akun | Email terverifikasi lewat kode 6 angka; akun Pegawai wajib `@kemenkeu.go.id`; batas kirim kode per menit, per hari, per IP, dan kuota harian seluruh aplikasi | `functions/index.js` |
| Sesi | "Keluar dari semua perangkat" dan ganti/reset password memajukan `meta/sesi`; token lama ditolak aturan walau belum kedaluwarsa | `firestore.rules` (`sesiBerlaku`) |
| Data | Hanya pemilik `uid`; koleksi tertentu; kunci dokumen `j/u/h` saja; ukuran dibatasi; nama dokumen `meta` terbatas pada yang dipakai aplikasi; `meta/sesi` dan `meta/identitas` tidak bisa diubah aplikasi | `firestore.rules` |
| Identitas | Nama & NIP ditulis sekali, tidak bisa diubah | `firestore.rules` |
| QR verifikasi | Kode acak 10 huruf; NIP & NPWP disamarkan sebelum terbit (sejak v3.19.0); isi dokumen tidak bisa diubah/dihapus; penerbit hanya bisa menandai `diubah`/`dibatalkan` | `firestore.rules` |
| Data yang dibagikan | `kiriman/{dok}`: isi dikunci di perangkat dengan kunci dari kodenya (12 huruf, 60 bit, PBKDF2-SHA512 600.000 putaran); server tidak menerima kodenya; hanya akun Pegawai (atau email yang disebut) yang bisa membuka, paling lama 7 hari; daftar tidak bisa diambil; pengirim bisa menghentikan. Email penerima, uid pengirim, dan waktunya tidak dikunci. Yang sudah disimpan penerima tidak bisa ditarik | `firestore.rules`, `js/bagi.js` |
| Nomor BA | Nomor hanya naik satu per satu, tercatat penerbitnya, tidak bisa dihapus atau dipakai ulang | `firestore.rules` |
| Halaman | CSP ketat (skrip hanya dari situs sendiri, SDK Firebase, login Google, & reCAPTCHA), tidak bisa dibingkai situs lain, `referrer` dibatasi | `index.html`, `lihat.html`, `js/awal.js` |

## Kunci data (js/kunci.js, akun Pegawai)

- Setiap akun punya satu kunci acak AES-256. Isi rekaman, setelan, sidik PIN, dan identitas dikunci (AES-GCM) di perangkat sebelum dikirim; server hanya menerima `E1.…`/`E2.…`. Isinya terikat ke akun, letak, dan waktu ubahnya, jadi tidak bisa dipindah atau diputar mundur tanpa ketahuan.
- Kuncinya disimpan di `users/{uid}/meta/kunci` dalam keadaan terbungkus dua kali: dengan password akun (PBKDF2-SHA256 600.000 putaran) dan dengan kode pemulihan (putaran yang sama): 8 kata acak dari 2.048 kata Indonesia, 88 bit. Kode lama 24 huruf (120 bit, 10.000 putaran) tetap berlaku sampai diganti. Mengganti password atau kode hanya mengganti bungkusnya.
- **Lupa password**: buka dengan kode pemulihan, atau masuk dulu di perangkat lama (kuncinya masih tersimpan di sana walau sudah dikeluarkan) sehingga dibungkus ulang dengan password baru. Password, kode, dan semua perangkat hilang = data di server tidak bisa dibuka siapa pun; pengguna memilih **Mulai dari Kosong**.
- **Tidak dikunci**: email, `meta/sesi`, `meta/perangkat_*`, `meta/persetujuan`, `h` dan `u` setiap rekaman, jumlah rekaman, register nomor BA, verifikasi QR, masukan, dan galat.
- **Batasnya, jangan dilebih-lebihkan**: pengembang menerbitkan kode aplikasinya, dan password baru pada "Lupa password" lewat fungsi `cekKodeReset`. Jadi yang dijamin adalah isi database (kebocoran, cadangan, orang yang membuka Console), bukan perlindungan dari versi aplikasi yang sengaja diubah. Kekuatan password juga berpengaruh, karena bungkusnya ada di database.
- Data di perangkat tidak dikunci; tetap pakai kunci layar HP.
- **Akun lama** (sudah punya data sebelum fitur ini) dikunci oleh pemiliknya di Setelan › Akun › Kunci data (sync.js `kunciAkunLama`); sebelum itu isinya tetap terbaca di server. Perangkat lain dikeluarkan dulu, lalu setiap isi dicoba dibuka lagi sebelum menggantikan aslinya, dengan waktu ubah yang sama. Bila terputus, sisanya dilanjutkan sendiri (`cekSisa`).
- **Server menolak isi terbaca** untuk akun yang punya `meta/kunci`, sehingga aplikasi versi lama tidak bisa menimpanya. Salinan sebelum dikunci masih ada di pencadangan server sampai 14 hari.
- File cadangan bisa dikunci dengan password sendiri (cara yang sama, `terkunci` di dalam JSON).

## PIN dan sidik jari

Keduanya adalah **kunci tambahan di perangkat**, bukan cara masuk akun:

- PIN disimpan sebagai sidik PBKDF2-SHA256 (600.000 putaran, garam acak 16 bita), tidak pernah PIN aslinya. PIN yang dibuat sebelum v5.6.8 tetap 200.000 putaran sampai diganti pemiliknya. Salah 5 kali berarti terkunci 5 menit.
- Sidik jari/Face ID memakai WebAuthn dengan autentikator bawaan HP (`userVerification: required`). Aplikasi memeriksa tantangan, origin, bit pengguna terverifikasi, dan tanda tangan dengan kunci publiknya. Data biometrik tidak pernah sampai ke aplikasi.
- Saat keluar akun, kunci publik biometrik dan lama Kunci otomatis diingat di perangkat bersama uid akunnya, lalu dipasang lagi hanya bila akun yang sama masuk dengan password. Hapus akun ikut menghapusnya.

**Batasan yang disadari:**
- Batas percobaan PIN disimpan di perangkat, jadi bisa diatur ulang oleh orang yang menguasai perangkat dan menghapus data browser.
- Sidik PIN ikut tersinkron supaya berlaku di semua perangkat. Karena PIN hanya 6 angka, sidik itu bisa ditebak oleh orang yang sudah memegang akun.

Karena itu PIN dan sidik jari hanya mencegah perubahan BA yang tidak sengaja atau oleh orang yang meminjam HP yang sedang terbuka. Perlindungan utama tetap password akun dan aturan server.

## Keluar per perangkat

- **Keluarkan** (satu perangkat) menulis tanda `meta/cabut_{id}`. Perangkat itu keluar dan menghapus datanya begitu tersambung internet. Ini permintaan, bukan pemblokiran server, karena token Firebase tidak terikat ke perangkat.
- **Keluarkan yang lain** + ganti password adalah cara yang **ditegakkan server**. Pakai cara ini untuk HP yang hilang atau dicuri.

## Data dari cloud dan input server

- Data cloud yang rusak atau tidak cocok dengan id dokumennya dilewati tanpa menghentikan sinkronisasi (`bacaJ`, `jaga` di `js/sync.js`).
- Semua fungsi server dibungkus `aman()`:
  - data permintaan harus berupa objek;
  - teks dan foto dibatasi jenis dan panjangnya;
  - galat tak terduga hanya dicatat di log dan dijawab dengan pesan umum.

- Lupa password menjawab sama (isi, penolakan, dan lama menjawab) untuk email terdaftar maupun tidak (`samakanWaktu`, `terkirim` di `functions/index.js`).
- Galat tak terduga dicatat di perangkat hanya berupa jenis, letak di kode, waktu, dan versi (`tangkapGalat` di `js/galat.js`), tanpa isi pesannya. Jenis, letak, dan versi dikirim ke `laporGalat`, yang hanya menerima bentuk itu dan menyimpannya tanpa akun.
- Batas per IP memakai alamat terakhir di `X-Forwarded-For`, yaitu yang ditambahkan server Google, jadi alamat sisipan pengirim diabaikan (sejak 22 Desember 2026). Penyalahguna masih bisa berganti jaringan sungguhan, termasuk alamat IPv6 yang mudah diganti. Penahan utamanya tetap kuota harian: pendaftaran berhenti di 250 email agar lupa password pegawai tetap jalan. Log `App Check` mencatat `hop` (jumlah alamat): 1 untuk permintaan biasa, lebih dari 1 bila pengirim menyisipkan alamat. Bila Cloud Functions kelak dipasang di belakang load balancer atau proxy lain, periksa ulang `alamatPengirim`.

## Saran pengaturan di Console (sekali saja)

1. **API key web** (Google Cloud Console › APIs & Services › Credentials): hanya untuk referrer `https://okiprakasa.github.io/*`, `https://smarts-run.web.app/*`, `https://smarts.run/*`, dan `https://sounding-calculator-pwa.firebaseapp.com/*`. Sudah berlaku untuk Authentication sejak 21 Desember 2026. SMARTS tidak memakai Google Maps; jangan tambahkan API Maps ke key ini.
2. **App Check (reCAPTCHA Enterprise):** dipasang di aplikasi sejak v3.14.0 (`js/appcheck.js`). **Firestore, Cloud Functions, dan Authentication diwajibkan sejak 29 Desember 2026.** Sebelum mewajibkan layanan lain:
   - pantau Firebase Console › App Check › APIs beberapa hari sampai hampir semua permintaan *verified* (versi lama aplikasi dan jaringan yang memblokir reCAPTCHA tercatat *unverified*);
   - Firestore dan Authentication diwajibkan lewat Console, setelah semua permintaan dalam 24 jam terakhir *verified*. Membatalkan: App Check › APIs › menu titik tiga di baris layanannya. Bila tandanya gagal, pengguna yang sudah masuk tidak dikeluarkan, tetapi masuk dan daftar baru ditolak.
   - Browser otomatis (Playwright, Lighthouse) dijawab 403 `App attestation failed` karena dinilai robot, sedangkan Chrome biasa di komputer yang sama berhasil. Galat itu di Lighthouse tidak perlu diperbaiki.
   - Cloud Functions diwajibkan lewat `WAJIB_APP_CHECK = true` di `functions/index.js`, berlaku setelah `firebase deploy --only functions`. Bila `false`, fungsi hanya mencatat. Pantau di Logs Explorer dengan `jsonPayload.message="App Check"`; tambahkan `jsonPayload.tanda="tidak"` untuk melihat yang tanpa tanda sah. Permintaan yang ditolak tidak sampai ke catatan ini. Membatalkan: kembalikan ke `false`, sesuaikan `functions/uji-appcheck.js`, dan deploy lagi.
   - `kirimMasukan` (Lapor Bug) dan `laporGalat` sengaja tidak pernah diwajibkan, agar gangguan di perangkat yang reCAPTCHA-nya gagal tetap terlaporkan.
   Pengguna yang reCAPTCHA-nya diblokir tetap bisa memakai data di perangkat (status **Tertahan**, sejak v3.15.0); versi lama menampilkan "Akses ditolak server".
   reCAPTCHA memberi nilai: pengguna asli pun kadang ditolak ("App attestation failed"), dan SDK baru mencoba lagi setelah aplikasi dibuka ulang. Browser otomatis (headless) wajar ditolak.
   Bila banyak pengguna gagal sinkron setelahnya, batalkan *Enforce* (berlaku dalam beberapa menit).
3. **Budget Alert** di Google Cloud Billing, sebagai pengaman biaya di samping kuota harian di `functions/index.js`.

## Uji otomatis

`tests/aturan.mjs` menguji `firestore.rules` di emulator (siapa boleh membaca dan menulis apa) dan `functions/uji-reset.js` menguji lupa password, `functions/uji-batas.js` menguji batas kirim kode dan laporan galat. `tests/sinkron.mjs` memasukkan akun palsu di dua perangkat lewat emulator: PIN, sinkronisasi, QR, akun Umum, dan keluar. Semuanya, bersama `tests/cek-modul.mjs`, `tests/cek-riwayat.mjs`, dan `tests/e2e.mjs`, dijalankan GitHub Actions (`.github/workflows/uji.yml`) di setiap push ke `main`.

## Pencegah kunci bocor

`alat/cek-rahasia.mjs` mencari kunci rahasia di berkas dan seluruh riwayat git, tanpa pernah menampilkan isinya. Dijalankan oleh hook `.githooks/pre-commit` (commit ditolak), `.github/workflows/keamanan.yml` di setiap push, dan sebelum situs tayang di GitHub Pages maupun Firebase Hosting. Kunci web di `js/firebase-config.js` dilaporkan sebagai "perlu ditinjau"; itu wajar selama pembatasannya di atas tetap berlaku. Kunci lama yang sudah dicabut dicatat di `alat/cek-rahasia.abaikan`.
