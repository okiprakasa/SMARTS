# Menyiapkan Login & Database (Firebase)

Sebelum langkah ini selesai, aplikasi berjalan **tanpa login** (data hanya di HP). Setelah konfigurasi
diisi, setiap pengguna wajib masuk dan datanya tersinkron di semua perangkat — tetap bisa dipakai offline.

Waktu: ±15 menit. Butuh akun Google. Paket gratis (Spark) cukup untuk pemakaian kantor
(kuota harian Firestore: 50.000 baca, 20.000 tulis, penyimpanan 1 GiB).

## 1. Buat project

1. Buka <https://console.firebase.google.com> → **Create a project** (Buat project).
2. Nama, mis. `sounding-calculator`. Google Analytics boleh dimatikan.

## 2. Aktifkan login Email/Password

1. Menu **Build › Authentication** → **Get started**.
2. Tab **Sign-in method** → **Email/Password** → aktifkan **Email/Password** (bukan "Email link") → **Save**.
3. Tab **Settings › Authorized domains** → **Add domain** → `okiprakasa.github.io`.
4. (Disarankan) **Settings › Password policy**: wajibkan minimal 8 karakter, huruf & angka.

## 3. Buat database Firestore

1. Menu **Build › Firestore Database** → **Create database**.
2. Lokasi: **asia-southeast2 (Jakarta)** — tidak dapat diubah kemudian.
3. Pilih **Start in production mode**.
4. Tab **Rules** → hapus isinya, tempel seluruh isi file [`firestore.rules`](firestore.rules) → **Publish**.

## 4. Daftarkan aplikasi web & ambil konfigurasi

1. Ikon roda gigi → **Project settings** → bagian **Your apps** → ikon **Web** (`</>`).
2. Nickname: `Sounding Calculator PWA`. **Jangan** centang Firebase Hosting → **Register app**.
3. Salin objek `firebaseConfig` yang ditampilkan (apiKey, authDomain, projectId, …).
4. Tempel ke [`js/firebase-config.js`](js/firebase-config.js) menggantikan `null`, lalu commit & push
   (atau kirimkan ke pengembang untuk dipasang). Nilai ini **bukan rahasia**; keamanan diatur oleh aturan Firestore.

## 5. Siapa yang boleh memakai

- Email **@kemenkeu.go.id** otomatis diizinkan setelah emailnya diverifikasi.
- Email lain: buka **Firestore Database › Data** → **Start collection** `izin` → **Document ID** = alamat email
  (huruf kecil, mis. `nama@gmail.com`) → tambahkan field `aktif` (boolean) `true` → **Save**.
- Mencabut akses: hapus dokumen izinnya, atau **Authentication › Users** → menu ⋮ → **Disable account**.
- Mengganti domain resmi: ubah di `firestore.rules` **dan** `DOMAIN_DIIZINKAN` di `js/firebase-config.js`.

## Cara kerja

- Setiap pengguna hanya bisa membaca/mengubah datanya sendiri (`users/{uid}/…`).
- Data tetap disimpan di HP sehingga aplikasi cepat dan bisa offline; perubahan dikirim ke cloud
  begitu ada sinyal. Bila data yang sama diubah di dua HP, perubahan **terakhir** yang dipakai.
- Data lama di HP (sebelum fitur login) otomatis diunggah ke akun saat pertama kali masuk.
- **Keluar** menghapus data dari HP tersebut (tetap aman di cloud). Bila masih ada perubahan yang belum
  terkirim karena offline, aplikasi memperingatkan terlebih dahulu.
- Di Firebase Console, isi setiap rekaman tersimpan sebagai teks JSON pada field `j`.

## Opsional (keamanan tambahan)

- **Batasi API key**: Google Cloud Console › APIs & Services › Credentials › kunci "Browser key" →
  *Application restrictions* › *Websites* → `https://okiprakasa.github.io/*`.
- **Email template**: Authentication › Templates — sesuaikan nama pengirim/teks email verifikasi & reset password.
