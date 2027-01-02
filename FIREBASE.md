# Menyiapkan Login & Database (Firebase)

> Situs utama sudah terpasang. Panduan ini dipakai untuk memasang ulang di project baru atau memeriksa pengaturannya.

Sebelum langkah ini selesai, aplikasi berjalan **tanpa login** (data hanya di HP). Setelah konfigurasi
diisi, setiap pengguna wajib masuk dan datanya tersinkron di semua perangkat — tetap bisa dipakai offline.

Butuh akun Google. Langkah 1–4 memakai paket gratis (Spark; kuota harian Firestore: 50.000 baca, 20.000 tulis, penyimpanan 1 GiB).
Pendaftaran akun dan lupa password butuh paket **Blaze**: lihat [Kode verifikasi email & lupa password](#kode-verifikasi-email--lupa-password-sejak-v360-butuh-paket-blaze).

> Menu Firebase Console sekarang dikelompokkan per kategori di sisi kiri: **Project Overview**, **Settings**,
> lalu *Product categories*: **Databases & Storage**, **Security**, **AI services**, **Hosting & Serverless**,
> **DevOps & Engagement**, **Analytics**. Ketuk kategori (tanda ›) untuk membuka isinya. Di HP, menu ini
> terbuka lewat ikon ☰ di kiri atas. Jika ada nama menu yang sedikit berbeda, gunakan kotak
> **Search for products** di atas menu dan ketik nama produknya (mis. `Authentication`, `Firestore`).

## 1. Buat project

1. Buka <https://console.firebase.google.com> → **Create a project** / **Get started with a Firebase project**.
2. Nama, mis. `sounding-calculator` → setujui ketentuan → **Continue**.
3. Gemini dan Google Analytics boleh dimatikan → **Create project** → tunggu selesai → **Continue**.
4. Pastikan paket di kiri bawah menu tertulis **Spark — No-cost ($0/month)**. *Upgrade* ke Blaze dilakukan nanti, di bagian kode verifikasi.

## 2. Aktifkan login Email/Password

1. Menu **Security › Authentication** → **Get started**.
2. Tab **Sign-in method** → **Email/Password** → aktifkan sakelar **Email/Password**
   (biarkan *Email link (passwordless sign-in)* mati) → **Save**.
3. Tab **Settings** → **Authorized domains** → **Add domain** → ketik `okiprakasa.github.io` → **Add**; ulangi untuk `smarts-run.web.app` dan `smarts.run`.
   (`localhost` dan domain `…firebaseapp.com` sudah ada dari awal, biarkan saja.)
4. (Wajib sejak v2.13.0) Tab **Settings** → **Password policy** → pilih *Require enforcement*, minimal **8** karakter, centang
   **uppercase**, **lowercase**, **numeric**, dan **special character** → **Save**. Tanpa ini syarat password hanya diperiksa
   aplikasi; halaman "lupa password" dari Firebase tidak ikut memeriksanya. *Force upgrade on sign-in* biarkan mati:
   aplikasi sendiri yang meminta pengguna lama mengganti password lemah saat masuk.
5. Tab **Settings** → **User actions** → pastikan **Email enumeration protection** aktif (agar orang lain tidak bisa
   mengecek email mana yang terdaftar).

### 2a. Login Google untuk akun Umum (sejak v3.7.1)

Akun Umum boleh daftar dan masuk dengan Google; akun Pegawai tetap email dinas dan password (email dinas lewat Google ditolak aplikasi).
**Security › Authentication** → tab **Sign-in method** → **Google** → pastikan sakelar **Enable** menyala → **Save**.

## 3. Buat database Firestore

1. Menu **Databases & Storage › Firestore** → **Create database**.
2. Bila diminta memilih edisi, pilih **Standard edition** → **Next**.
3. **Database ID** biarkan `(default)`. **Location**: **asia-southeast2 (Jakarta)** — tidak dapat diubah kemudian → **Next**.
4. Pilih **Start in production mode** → **Create**.
5. Setelah database jadi, buka tab **Rules** → hapus semua isinya, tempel seluruh isi file
   [`firestore.rules`](firestore.rules) → **Publish**.

## 4. Daftarkan aplikasi web & ambil konfigurasi

1. Menu **Settings** (ikon roda gigi) → **Project settings** → tab **General** → gulir ke bagian **Your apps**
   → ketuk ikon **Web** (`</>`). (Bisa juga dari **Project Overview** → **+ Add app** → **Web**.)
2. App nickname: `SMARTS`. **Jangan** centang *Also set up Firebase Hosting* → **Register app**.
3. Pada langkah *Add Firebase SDK* pilih **Use a `<script>` tag** atau **npm** (sama saja), lalu salin bagian
   `const firebaseConfig = { apiKey: …, authDomain: …, projectId: …, storageBucket: …, messagingSenderId: …, appId: … };`
   → **Continue to console**.
   Konfigurasi ini bisa dilihat lagi kapan saja di **Project settings › General › Your apps › SDK setup and configuration › Config**.
4. Tempel ke [`js/firebase-config.js`](js/firebase-config.js) menggantikan `null`, lalu commit & push
   (atau kirimkan ke pengembang untuk dipasang). Nilai ini **bukan rahasia**; keamanan diatur oleh aturan Firestore.

## 5. Siapa yang boleh memakai

- Sejak v3.7.0 ada dua jenis akun, ditentukan dari **email yang sudah diverifikasi** (bukan dari pilihan di layar Daftar):
  | Jenis | Email | Yang bisa dipakai |
  |---|---|---|
  | **Pegawai** | @kemenkeu.go.id | Semua fitur; wajib membuat PIN serta mengisi nama dan NIP |
  | **Umum** | email lain | Kalkulator, Panduan, Latihan, Setelan; tanpa NIP dan PIN |

  Akun Umum tidak bisa membuka data sounding, Laporan BA, data master, nomor BA, maupun menerbitkan QR: menunya disembunyikan
  aplikasi dan aksesnya ditolak `firestore.rules` (fungsi `pegawai()`). Setiap pengguna tetap hanya bisa melihat datanya sendiri.
- Verifikasi email dan lupa password memakai **kode 6 angka** dari Cloud Functions (lihat bagian di bawah), bukan tautan
  bawaan Firebase: email bertautan dari Firebase ditahan karantina email Kemenkeu sehingga tidak pernah sampai.
- Email dinas sudah dipakai orang lain yang belum memverifikasinya: pemilik asli cukup ketuk **Lupa password?**. Kode dikirim
  ke email dinasnya, password diganti, dan akun itu menjadi miliknya (akun yang belum terverifikasi tidak bisa membuka data).
- Mencabut akses seseorang: **Security › Authentication** → tab **Users** → menu ⋮ di baris pengguna → **Disable account**.
- Koleksi `izin` dari versi sebelumnya tidak dipakai lagi dan boleh dihapus.

## Cara kerja

- Setiap pengguna hanya bisa membaca/mengubah datanya sendiri (`users/{uid}/…`).
- Data tetap disimpan di HP sehingga aplikasi cepat dan bisa offline; perubahan dikirim ke cloud
  begitu ada sinyal. Bila data yang sama diubah di dua HP, perubahan **terakhir** yang dipakai.
- Data lama di HP (sebelum fitur login) otomatis diunggah ke akun saat pertama kali masuk.
- **Keluar** menghapus data dari HP tersebut (tetap aman di cloud). Bila masih ada perubahan yang belum
  terkirim karena offline, aplikasi memperingatkan terlebih dahulu.
- Di Firebase Console, isi setiap rekaman tersimpan sebagai teks JSON pada field `j`.

## Verifikasi keaslian dokumen (QR Laporan Hitung)

- Saat Laporan Hitung dicetak (perlu login & internet), aplikasi menyimpan salinan datanya di koleksi
  `verifikasi/{KODE}` bersama email akun penerbit dan waktu terbit. QR berisi tautan pendek
  `…/SMARTS/lihat.html?v=KODE`, dan kodenya juga tercetak di bawah QR.
- Siapa pun (tanpa akun) yang memindai QR melihat **"Dokumen asli — terdaftar di SMARTS"** beserta isi laporan
  dari server. Kode yang tidak terdaftar menampilkan **"Dokumen TIDAK terdaftar"**.
- Aturan mengizinkan membaca satu kode tanpa login, tetapi tidak mengizinkan mendaftar semua kode;
  dokumen yang sudah terbit tidak bisa diubah atau dihapus dari aplikasi.
- Bila data diubah, kode lama ditandai **DIUBAH** (dengan tanggal); setelah dicetak ulang, kode baru diterbitkan
  dan halaman kode lama menautkan ke versi terbaru. Bila data dihapus, semua kodenya ditandai **DIBATALKAN**.
  Isi dokumen (`d`) tetap tidak bisa diubah; hanya kolom status yang boleh diisi oleh penerbitnya.
- Halaman QR menampilkan setelan pembulatan yang dipakai saat menghitung.
- Bila dicetak saat offline, QR berisi data laporan langsung (tanpa server) dan halaman menandainya
  **"Belum diverifikasi server"**. Cetak ulang saat online untuk mendapatkan QR verifikasi.
- Laporan BA juga diberi QR verifikasi kecil di pojok kanan bawah halaman BA-PFP dan BA-PCB
  (isi: nomor BA, eksportir, hasil per tangki, petugas, saksi).
- Sejak v3.19.0 NIP, NPWP, dan NITKU disamarkan sebagian sebelum disimpan. Dokumen yang terbit sebelumnya tetap tersimpan lengkap dan
  hanya disamarkan saat ditampilkan; pemegang kodenya masih bisa membaca data lengkapnya langsung dari server.
- Mencabut satu dokumen: hapus dokumennya di Firebase Console › Firestore › `verifikasi`.

## Register nomor BA terpusat (sejak v2.9.0)

- Koleksi `nomorBa/{tahun}_{format}`: `n` = nomor terakhir. Aturan hanya mengizinkan naik tepat satu.
- `nomorBa/{seri}/terbit/{n}`: siapa yang menerbitkan, untuk laporan apa, kapan; `status: 'batal'` bila laporannya dihapus.
- Nomor awal suatu seri diambil dari nomor terakhir yang pernah dipakai petugas pertama di perangkatnya.
  Untuk mengoreksi nomor awal, ubah `n` di Console (hanya admin).
- Tanpa aturan `firestore.rules` versi terbaru, nomor BA tidak bisa terbit (laporan tetap tersimpan tanpa nomor).
- **Setiap kali `firestore.rules` berubah**, pasang lagi dengan `firebase deploy --only firestore:rules` (atau salin seluruh isinya ke Console › Rules lalu **Publish**).

## Keamanan akun (sejak v2.13.0)

- **Password**: minimal 8 karakter dengan huruf besar, huruf kecil, angka, dan simbol (`js/sandi.js`). Pengguna yang masuk
  dengan password lama yang lemah diminta menggantinya dulu. Sesi yang sudah masuk tidak terganggu sampai masuk berikutnya.
- **Keluar dari semua perangkat** (Setelan › Perangkat & sesi): setelah password diperiksa, waktu login terbaru ditulis ke
  `users/{uid}/meta/sesi` (`u`, detik). Aplikasi di perangkat lain langsung keluar, dan `firestore.rules` menolak setiap sesi yang
  login sebelum waktu itu. **Penolakan oleh server baru berlaku setelah `firestore.rules` versi ini di-Publish**; sebelum itu
  hanya aplikasinya yang keluar. Ganti password juga mengeluarkan perangkat lain.
- Perangkat yang sedang offline baru keluar saat tersambung internet. Datanya dihapus; bila ada perubahan yang belum terkirim,
  datanya disimpan tetapi tidak dibuka sampai akun yang sama masuk lagi.
- `users/{uid}/meta/perangkat_{id}`: daftar perangkat (nama browser/OS, waktu login, terakhir dibuka).
- **Kunci aplikasi** (Setelan): meminta PIN bila aplikasi ditinggalkan 1/5/15 menit. Mengunci tampilan, tidak mengenkripsi
  data di perangkat; tetap pakai kunci layar HP.
- **Sidik jari / Face ID** (Setelan › PIN, sejak v2.19.0): pengganti PIN di satu perangkat, memakai WebAuthn
  (kunci di chip keamanan HP, `js/biometrik.js`). Tidak ada yang dikirim ke server; dicabut otomatis saat keluar dari akun.
- **Content-Security-Policy** di `index.html` & `lihat.html` hanya mengizinkan kode aplikasi sendiri dan SDK Firebase; `index.html`
  juga mengizinkan alamat Cloud Functions (`asia-southeast2-sounding-calculator-pwa.cloudfunctions.net`) untuk kode verifikasi.
  Alamat reCAPTCHA dan App Check juga diizinkan di keduanya. Bila menambah layanan lain, alamatnya harus ditambahkan di sana.
- Setiap akses Firestore sekarang membaca `meta/sesi` (dihitung 1 baca per permintaan dari kuota 50.000/hari).

## Kunci data (sejak v4.13.0)

- `users/{uid}/meta/kunci`: kunci data akun yang terbungkus password dan kode pemulihan (`j`), id kuncinya (`k`). Isi `j` semua koleksi akun itu berbentuk `E1.…` dan tidak bisa dibaca dari Console. Cara kerja dan batasnya: [KEAMANAN.md](KEAMANAN.md).
- Aturannya terpasang sejak 26 Desember 2026. **Penguncian akun lama (v4.14.0) butuh `firestore.rules` versi 4.14.0 atau lebih baru**: pasang aturannya dulu, baru aplikasinya.
- **Jangan menghapus `meta/kunci` dari Console**: data akun itu tidak akan bisa dibuka di perangkat baru. Memperbaiki identitas (di bawah) tetap aman.

## Identitas akun (sejak v3.3.0)

- `users/{uid}/meta/identitas`: nama & NIP pemilik akun, ditulis sekali saat profil pertama dibuat (pengguna lama: setelah
  memastikan datanya). Aplikasi mengembalikan nama & NIP profil ke isi dokumen ini bila diubah dari mana pun.
  **Server baru menolak perubahan setelah `firestore.rules` versi ini di-Publish**; sebelum itu hanya aplikasinya yang mengunci.
- **Memperbaiki salah ketik / ganti nama**: pastikan dulu identitas pemohon, cari uid-nya di **Authentication › Users**, lalu hapus
  dokumen `users/{uid}/meta/identitas` di Firestore. Saat online, aplikasi pengguna meminta memastikan ulang; ia ketuk
  **Perbaiki data**, memperbaiki, lalu mengunci lagi.
- Nama & NIP diisi sendiri oleh pengguna dan tidak dicocokkan dengan data kepegawaian. NIP yang sama di dua akun tidak ditolak.
- `users/{uid}/meta/persetujuan`: versi kebijakan yang disetujui dan waktunya (bukti persetujuan, UU 27/2022 Pasal 24).

## Opsional (keamanan tambahan)

- **Batasi API key**: Google Cloud Console › APIs & Services › Credentials › kunci "Browser key" →
  *Application restrictions* › *Websites* → `https://okiprakasa.github.io/*` `https://smarts-run.web.app/*`, dan `https://smarts.run/*`.
- **Email template**: Security › Authentication › tab **Templates** — sesuaikan nama pengirim/teks email verifikasi & reset password.

## Kode verifikasi email & lupa password (sejak v3.6.0, butuh paket Blaze)

Email bertautan dari Firebase ditahan karantina Microsoft Defender Kemenkeu (dianggap *Phish*). Karena itu email akun
diverifikasi dengan **kode 6 angka tanpa tautan**, dikirim oleh Cloud Functions (`functions/index.js`) dari Gmail khusus
aplikasi `smarts.noreply@gmail.com`. Sejak v3.7.0 kode dipakai semua akun baru (Pegawai dan Umum) dan lupa password.
**Tanpa fungsi ini tidak ada yang bisa mendaftar atau membuat password baru**, jadi sandi aplikasi Gmail pengirim harus tetap berlaku.

**Biaya.** Blaze adalah paket bayar sesuai pemakaian dengan kuota gratis yang sama seperti Spark; untuk skala SMARTS
pemakaian Cloud Functions jauh di bawah kuota gratis. Biaya kecil yang mungkin muncul: penyimpanan berkas fungsi di
Artifact Registry bila lebih dari kuota gratis (lihat langkah 6). Wajib pasang *budget alert* (langkah 2).

1. **Upgrade ke Blaze**: Firebase Console › kiri bawah **Spark** › **Upgrade** › pilih/buat akun billing (perlu kartu).
2. **Budget alert**: console.cloud.google.com › **Billing** › **Budgets & alerts** › **Create budget**: proyek
   `sounding-calculator-pwa`, jumlah mis. Rp15.000/bulan, peringatan 50%, 90%, 100% ke email Anda.
   Ini hanya peringatan, tidak menghentikan tagihan.
3. **Pasang Firebase CLI** di komputer (sekali saja; butuh Node.js 22 dari nodejs.org):
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
4. **Simpan Sandi Aplikasi Gmail sebagai rahasia** (dari folder proyek ini). Saat diminta, tempel Sandi Aplikasi 16 huruf
   akun `smarts.noreply@gmail.com`; sandi tersimpan di Secret Manager Google, tidak di kode:
   ```bash
   firebase functions:secrets:set GMAIL_SANDI_APLIKASI
   ```
5. **Pasang fungsi dan aturan Firestore**:
   ```bash
   cd functions && npm install && cd ..
   firebase deploy --only functions,firestore:rules
   ```
   Bila ditanya hapus fungsi lain atau aktifkan API (Cloud Functions, Cloud Build, Artifact Registry, Secret Manager),
   jawab **Yes** untuk mengaktifkan API.
6. **Bersihkan berkas fungsi lama otomatis** (agar Artifact Registry tetap dalam kuota gratis):
   ```bash
   firebase functions:artifacts:setpolicy --location asia-southeast2
   ```
   Bila perintah ini tidak dikenal (Firebase CLI lama), perbarui dulu dengan `npm install -g firebase-tools`.
   Sejak v3.8.0 ada fungsi **kirimMasukan** (Masukan & Lapor Bug dengan foto): email dikirim ke `smarts.noreply@gmail.com`
   dengan Reply-To email pengguna, paling banyak 3 foto, 10 masukan per akun dan 100 per hari untuk seluruh aplikasi
   (batas di `masukanHarian/`). Sebelum fungsi ini dipasang, tombol **Kirim** menyarankan **Kirim lewat Email**.
   Pengirimnya mendapat email terima kasih, satu per akun per hari dan 50 per hari untuk seluruh aplikasi (`MAKS_TERIMA_KASIH`).
   Sudah dipasang 20 Desember 2026, diperbarui 22 Desember 2026 (`firebase deploy --only functions:kirimMasukan`).
7. **Tes**: aplikasi › **Daftar** sebagai Pegawai (alamat @kemenkeu.go.id) atau Umum (email lain) › masukkan kode dari email. Lalu keluar, isi email di layar
   Masuk › **Lupa password?** › masukkan kode dan password baru.

Data di Firestore (semuanya ditulis server; aplikasi hanya boleh membaca `statusDinas` miliknya sendiri):
`kodeDinas/{uid}` kode verifikasi akun baru yang berlaku (tersimpan sebagai sidik SHA-256, 15 menit, maks 5 salah),
`kodeReset/{sidik email}` kode lupa password (sama, ditambah batas 20 permintaan per IP per hari di `kirimIpHarian`, yang juga berlaku untuk verifikasi akun Umum;
jawaban tidak membedakan email terdaftar atau tidak; setelah berhasil semua perangkat dikeluarkan), `statusDinas/{uid}`
email dinas terverifikasi, `emailDinasTerpakai/{email}` agar satu email dinas hanya untuk satu akun,
`kirimDinasHarian/{tanggal}` batas 300 email per hari seluruh aplikasi; email Umum berhenti di 200 agar pegawai tetap kebagian, dan pendaftaran Pegawai berhenti di 250 agar lupa password tetap terkirim (per akun: 5 per hari, jeda 1 menit).
Pendaftaran Pegawai dibatasi 100 kode per IP per hari (`kirimIpHarian/{tanggal}_{sidik}_dinas`, terpisah dari batas 20 di atas).
`betaTester/{email}` dan `kartuBeta/{kode}` untuk DraftVision Beta ditulis hanya dari komputer pemilik lewat `node alat/beta.mjs` (memakai login Firebase CLI):
`daftar`, `tambah <email dinas> "<nama di kartu>"`, atau `cabut <email dinas>`. Nomor urut dan kode kartunya dibuat otomatis. Pegawai hanya bisa membaca
keikutsertaannya sendiri; kartunya (nama, nomor, bulan bergabung, masih berlaku atau tidak) terbaca siapa saja yang punya kodenya. Email penguji jangan ditulis di repo.
`galat` dan `galatHarian` diisi fungsi **laporGalat** (sejak v3.19.0). Pencadangan database dan pemantauan galat: lihat [OPERASIONAL.md](OPERASIONAL.md).

Saat akun dihapus (dari aplikasi atau Console), `bersihkanEmailDinas` juga menghapus isi `users/{uid}` kecuali `meta/sesi`.
Akun yang dihapus otomatis melepas email dinasnya.

`kodeDraftvision/{sidik}` berisi kode pembaca DraftVision, yang sengaja tidak ada di repo dan di situs. Hanya beta tester aktif yang bisa mengambilnya. Dipasang 2 Januari 2027.
Pembacanya berubah: ganti `SIDIK_BACA` di `js/beta.js`, jalankan `node alat/kode-draftvision.mjs unggah`, baru rilis. Mencocokkan saja: `node alat/kode-draftvision.mjs periksa`.
