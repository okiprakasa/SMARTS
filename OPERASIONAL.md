# Operasional SMARTS

Langkah untuk menjaga layanan tetap berjalan: pencadangan server, kembali ke versi lama, pemantauan galat, dan admin cadangan.
Perintah `firebase` dijalankan dari folder proyek ini, setelah `firebase login`.

## Status

Perbarui tabel ini setiap kali ada yang dikerjakan.

| Hal | Status |
|---|---|
| Pencadangan Firestore terjadwal | Aktif sejak 22 Desember 2026: mingguan (Minggu), disimpan 14 hari. Cadangan pertama dijadwalkan Minggu, 27 Desember 2026 |
| Cloud Functions | Terpasang 22 Desember 2026: v3.19.0 (`laporGalat`) dan batas per jaringan memakai alamat dari Google |
| Latihan pemulihan | **Belum pernah** |
| Admin cadangan GitHub, Firebase, dan Gmail | Dikelola sendiri oleh pengembang (keputusan 22 Desember 2026) |
| Pengaman akun pengembang (bagian 4) | Diperiksa pengembang 22 Desember 2026; berikutnya Juni 2027 |
| App Check wajib | Belum; masa pantau sejak 21 Desember 2026 (lihat KEAMANAN.md) |

## 1. Pencadangan server

Register nomor BA (`nomorBa`) dan verifikasi QR (`verifikasi`) hanya ada di Firestore. **Setelan › Cadangkan** di HP tidak mencakupnya.

Jadwalnya mingguan, jadi bila database rusak, data server sejak hari Minggu terakhir (paling lama sekitar 7 hari) bisa hilang.

**Mengaktifkan** (sudah dilakukan; ulangi hanya bila jadwalnya dihapus. Butuh paket Blaze; penyimpanan cadangan berbayar menurut ukuran data):

```bash
firebase firestore:backups:schedules:create --recurrence WEEKLY --day-of-week SUNDAY --retention 14d
```

Untuk cadangan harian, ganti `--recurrence WEEKLY --day-of-week SUNDAY` dengan `--recurrence DAILY`.

**Mematikan**: ambil nama lengkap jadwal dari `schedules:list` di bawah, lalu hapus. Cadangan yang sudah ada hilang sendiri setelah 14 hari:

```bash
firebase firestore:backups:schedules:delete NAMA_JADWAL
```

**Memeriksa** jadwal dan hasilnya (cadangan baru muncul setiap hari Minggu):

```bash
firebase firestore:backups:schedules:list
```

```bash
firebase firestore:backups:list
```

**Latihan pemulihan**, setelah cadangan pertama ada lalu setiap 6 bulan. Cadangan selalu dipulihkan ke database baru, jadi data yang
sedang dipakai tidak tersentuh. Ganti `NAMA_CADANGAN` dengan nama lengkap dari `backups:list`:

```bash
firebase firestore:databases:restore --database latihan-pulih --backup NAMA_CADANGAN
```

1. Buka Firebase Console › Firestore, pilih database `latihan-pulih`.
2. Cocokkan `n` di beberapa dokumen `nomorBa` dan buka satu dokumen `verifikasi`.
3. Hapus database `latihan-pulih` agar tidak terus ditagih. Periksa namanya dulu; **jangan** menghapus `(default)`.
4. Catat tanggalnya di tabel Status.

**Bila data benar-benar hilang:**

- *Sebagian rusak atau terhapus*: pulihkan ke database baru seperti di atas, lalu salin dokumen yang hilang ke `(default)`.
  Jangan mengimpor grup koleksi `laporan` sekaligus: nama itu dipakai di `nomorBa/…/laporan` **dan** `users/…/laporan`, sehingga laporan
  pengguna yang lebih baru ikut tertimpa.
- *Seluruh database hilang*: pulihkan dengan `--database "(default)"` (hanya bisa bila database `(default)` sudah tidak ada),
  lalu pasang lagi aturannya: `firebase deploy --only firestore:rules`.
- Setelah pemulihan, nomor BA yang terbit sesudah waktu cadangan tidak tercatat. **Naikkan `n` di `nomorBa/{seri}` ke nomor tertinggi yang
  sudah tercetak** sebelum pengguna menerbitkan nomor lagi, agar tidak ada nomor ganda.

## 2. Rilis dan kembali ke versi lama

Situs ditayangkan oleh job **tayang** di `.github/workflows/uji.yml`, hanya setelah job **uji** dan **uji-server** lolos. Bila uji gagal, versi lama tetap tayang.
Ini bergantung pada **Settings › Pages › Source = GitHub Actions**; bila dikembalikan ke *Deploy from a branch*, situs tayang tanpa menunggu uji.

**Alamat kedua, `https://smarts-run.web.app`** (Firebase Hosting, sejak 24 Desember 2026) tidak ikut tayang lewat push. Setelah versi baru tayang di GitHub Pages, jalankan:

```bash
firebase deploy --only hosting
```

Isinya diambil `tests/siapkan-tayang.mjs` dari commit terakhir di `main`, bukan dari folder kerja. Kembali ke versi lama: Firebase Console › Hosting › `smarts-run` › riwayat rilis › **Rollback**.
### Domain `smarts.run`

Domain berbayar di Porkbun (berlaku sampai 24 Desember 2027), disambungkan ke situs Hosting `smarts-run`. Isinya sama dengan `smarts-run.web.app`, yang gratis dan tetap hidup. QR dokumen selalu memakai `smarts-run.web.app`.
Ajakan pindah diatur di `alamat.json`; perubahannya berlaku setelah push dan `firebase deploy --only hosting`, tanpa menunggu pengguna memperbarui aplikasi:

- **Domain diperpanjang:** majukan `mulai` dan `akhir` milik `smarts.run` satu tahun, **sebelum 24 September 2027**. Bila terlewat, pengguna mulai diajak pindah.
- **Domain tidak diperpanjang:** tidak perlu mengubah apa pun. Mulai 24 September 2027 pengguna `smarts.run` diajak pindah ke `smarts-run.web.app` sekali sehari. Setelah domain habis, cabut `smarts.run` dari Authorized domains, API key, dan reCAPTCHA.
- **Mengajak pengguna alamat GitHub:** isi `mulai` milik `okiprakasa.github.io` dengan tanggal hari itu.

Alamat GitHub jangan dimatikan walau pengguna sudah pindah: QR pada BA yang sudah dicetak membuka `lihat.html` di sana.

**Cepat** (versi lama tayang lagi setelah uji diulang; hanya untuk rilis 30 hari terakhir):
GitHub › **Actions** › **Uji** › buka proses terakhir dari versi yang masih baik › **Re-run all jobs**.

**Permanen** (lakukan juga sesudah cara cepat, karena push berikutnya menayangkan isi `main` lagi):

```bash
git revert --no-edit HASH_COMMIT_YANG_RUSAK
```

Bila ada konflik di berkas versi, pakai nomor versi **baru** yang lebih tinggi di `js/app.js`, `sw.js`, dan ketiga berkas riwayat, lalu commit dan push.

Yang perlu diingat:

- Pengguna menerima versi pengganti saat aplikasi dibuka online dan pembaruannya dipasang. Perangkat offline tetap memakai versi yang rusak.
- Bila rilis itu menaikkan `DB_VER` di `js/db.js`, jangan kembali ke versi lama: browser menolak membuka database yang versinya lebih tinggi. Perbaiki dengan rilis baru.
- Cloud Functions dan `firestore.rules` tidak ikut kembali. Bila keduanya penyebabnya, ambil berkas lamanya
  (`git checkout HASH_LAMA -- functions firestore.rules`), lalu `firebase deploy --only functions,firestore:rules`.

## 3. Pemantauan galat

Galat tak terduga di aplikasi dikirim ke fungsi `laporGalat`: jenis galat, letak di kode, dan versi. Isi pesan, data, dan akun tidak ikut tersimpan.

- Galat yang belum pernah tercatat diberitahukan lewat email ke `smarts.noreply@gmail.com` (paling banyak 5 email per hari). Buat penerusan
  dari kotak masuk itu ke email yang Anda baca setiap hari.
- Jumlah kejadian: Firebase Console › Firestore › koleksi `galat` (`v` versi, `j` jenis, `l` letak, `n` jumlah, `pertama`, `terakhir`).
- Mencari penyebab: buka commit versi itu (`git log --oneline | grep vVERSI`), lalu buka baris `l`. Baris hanya cocok dengan versi yang sama.
- Yang **tidak** tertangkap: galat sebelum masuk akun, galat yang sudah ditangani dengan pesan di layar, galat jaringan Firebase, dan aplikasi yang gagal dimuat sama sekali.
- Galat di server: Google Cloud Console › Logs Explorer, tingkat *Error*.

## 4. Pengaman akun dan admin cadangan

SMARTS dikelola sendiri oleh pengembang. Selama pengembang berhalangan, aplikasi tetap berjalan, tetapi tidak ada yang bisa memperbaiki bug,
mengurus tagihan, atau memulihkan data. Karena itu, jaga agar akun pengelola tidak terkunci. Periksa setiap 6 bulan, lalu catat tanggalnya di tabel Status:

- [ ] Gmail pemilik Firebase dan `smarts.noreply@gmail.com`: nomor HP dan email pemulihan masih aktif.
- [ ] GitHub: kode pemulihan sudah diunduh (Settings › Password and authentication).
- [ ] Kode cadangan 2 langkah ketiga akun disimpan di luar HP (dicetak atau di pengelola password), jangan di repo ini.
- [ ] Google Cloud Billing: kartu masih berlaku dan budget alert terpasang.

### Bila nanti menunjuk admin cadangan

Pertimbangkan lagi bila SMARTS dipakai banyak kantor. Admin cadangan bisa membuka data pengguna, jadi **perbarui dulu Kebijakan Privasi**
(bagian "Siapa yang dapat mengakses" di `js/kebijakan.js`). Pilih satu orang tepercaya, lalu:

1. **GitHub**: repo › Settings › Collaborators › tambahkan akunnya. Repo milik akun pribadi tidak punya peran admin kedua, jadi atur juga
   github.com › Settings › Account › **Successor settings**.
2. **Firebase**: Project settings › Users and permissions › **Add member**, peran *Editor* untuk perawatan sehari-hari. Agar bisa mengatur izin dan penagihan,
   perlu *Owner* dan akses di akun Billing.
3. **Gmail `smarts.noreply@gmail.com`**: isi nomor dan email pemulihan. Simpan password dan kode cadangan 2 langkah di tempat aman yang bisa
   dibuka admin cadangan, jangan di repo ini. Sandi Aplikasi ikut mati bila password diganti; setelah itu ulangi langkah 4–5 di FIREBASE.md.
4. Minta admin cadangan mencoba satu kali: masuk ke ketiganya dan membaca dokumen ini.
5. Kurangi akses bila orangnya berganti, lalu perbarui tabel Status.

Bila SMARTS akan dipakai luas, bahas dulu status aplikasi dan penempatan datanya dengan unit TI DJBC.
