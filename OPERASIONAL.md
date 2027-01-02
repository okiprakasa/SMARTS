# Operasional SMARTS

Langkah untuk menjaga layanan tetap berjalan: pencadangan server, kembali ke versi lama, pemantauan galat, dan admin cadangan.
Perintah `firebase` dijalankan dari folder proyek ini, setelah `firebase login`.

## Status

Perbarui tabel ini setiap kali ada yang dikerjakan.

| Hal | Status |
|---|---|
| Pencadangan Firestore terjadwal | Aktif sejak 22 Desember 2026: mingguan (Minggu), disimpan 14 hari. Cadangan pertama berhasil dibuat Minggu, 27 Desember 2026 |
| Cloud Functions | Terakhir dipasang 29 Desember 2026 (ketujuh fungsi): App Check diwajibkan. Sebelumnya 27 Desember 2026: `cekKodeReset` untuk v5.12.0. Tanggalnya bisa dilihat dengan `firebase functions:log` |
| Latihan pemulihan | Berhasil 2 Januari 2027: cadangan 27 Desember 2026 pulih dalam sekitar 10 menit, 2 dokumen `nomorBa` dan 33 dokumen `verifikasi` sama persis dengan data asli. Berikutnya Juli 2027 |
| Admin cadangan GitHub, Firebase, dan Gmail | Dikelola sendiri oleh pengembang, dengan akun cadangan miliknya sendiri. Aktif sejak 2 Januari 2027: *Owner* di Firebase dan administrator di Google Cloud Billing, dengan Verifikasi 2 Langkah. GitHub dan kedua Gmail tidak punya admin kedua; pengamannya email pemulihan dan kode cadangan (baris Pengaman akun) |
| Masa percobaan Google Cloud | **Habis 21 Maret 2027.** Diperiksa di Console 2 Januari 2027: masih tertulis *Free trial account* dan tombol *Upgrade* masih ada, jadi *upgrade* belum berlaku. Tanpa *upgrade*, layanan yang dibuat selama percobaan dihentikan. Rencana: paling lambat 14 Maret 2027, lalu pastikan tulisan itu hilang |
| Anggaran dan batas biaya Google Cloud | Diperiksa 2 Januari 2027. Batas yang menjeda layanan (*spend cap*): Cloud Run Functions dan Cloud Run, masing-masing Rp50.000 per bulan, terbuka lagi otomatis tiap awal bulan. Bila tercapai, fungsi server berhenti, termasuk kode pendaftaran dan lupa password. Peringatan email untuk seluruh proyek: Rp25.000 per bulan (50%, 90%, 100%), tidak menghentikan layanan |
| Pengaman akun pengembang (bagian 4) | Diperiksa pengembang 2 Januari 2027: email pemulihan dan kode cadangan kedua Gmail, email cadangan dan kode pemulihan GitHub, serta Verifikasi 2 Langkah akun cadangan sudah beres. Berikutnya Juli 2027 |
| App Check wajib | Ya, sejak 29 Desember 2026: Firestore, Cloud Functions, dan Authentication. Lapor Bug dan laporan galat sengaja dikecualikan. Cara memantau dan membatalkannya di KEAMANAN.md |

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

Situs ditayangkan oleh job **tayang** di `.github/workflows/uji.yml`, hanya setelah semua job **uji**, **uji-layar**, dan **uji-server** lolos. Bila uji gagal, versi lama tetap tayang.
Ini bergantung pada **Settings › Pages › Source = GitHub Actions**; bila dikembalikan ke *Deploy from a branch*, situs tayang tanpa menunggu uji.

**Alamat kedua, `https://smarts-run.web.app`** (Firebase Hosting, sejak 24 Desember 2026) tidak ikut tayang lewat push. `tests/tayang.mjs` menayangkannya sesudah uji GitHub Actions lolos. Untuk menayangkan sendiri:

```bash
firebase deploy --only hosting
```

Isinya diambil `tests/siapkan-tayang.mjs` dari commit, bukan dari folder kerja. Commit itu harus yang terbaru di `main`, atau yang sebelumnya bila uji GitHub Actions-nya sudah lolos dan
situs tidak menjadi mundur. Karena itu `smarts.run` dan GitHub Pages bisa berbeda versi beberapa menit. Commit yang sedang tayang tertulis di `https://smarts-run.web.app/tayang.txt`.

Kembali ke versi lama: Firebase Console › Hosting › `smarts-run` › riwayat rilis › **Rollback**. Segera lakukan juga cara permanen di bawah, karena kiriman berikutnya menayangkan isi `main` lagi.

Domain berbayar `smarts.run` memakai situs yang sama; cara memperpanjang atau melepasnya di [DOMAIN.md](DOMAIN.md).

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

## 5. Penerima video DraftVision (smarts.run/kirim)

Halaman `kirim.html` mengirim video langsung dari HP pengirim ke Google Drive pemilik. Perantaranya skrip Google Apps Script "Penerima Video DraftVision", yang menempel di lembar "Kiriman Video DraftVision" di Drive yang sama. Server SMARTS (Firebase) tidak dilewati.

- **Melihat kiriman**: buka lembar "Kiriman Video DraftVision". Tiap baris berisi kode, keadaan, izin tayang, catatan, dan tautan berkasnya. Berkasnya ada di folder "Kiriman Video DraftVision".
- **Menutup penerimaan**: tab "Pengaturan", ganti BUKA menjadi TUTUP. Berlaku seketika, dan pengunjung melihat pesan bahwa kiriman sedang ditutup. Batas ukuran, jumlah per hari, dan sisa ruang Drive diatur di tab yang sama.
- **Izin ditarik**: hentikan pemakaian videonya paling lambat 3 × 24 jam sejak permintaan diterima (UU 27/2022 Pasal 40; dijanjikan di Kebijakan Privasi dan `kirim.html`). Bila yang ditarik hanya izin tayang, ganti kolomnya menjadi "Tidak" dan turunkan cuplikannya.
- **Permintaan hapus**: cari kodenya (`DV-` dan enam huruf) di lembar, hapus berkasnya di Drive sampai dari Sampah, lalu hapus barisnya. Bila videonya sudah disalin ke komputer untuk pengujian, hapus juga salinannya.
- **Baris "Belum selesai"**: pengirim menutup halaman sebelum videonya habis terkirim. Berkasnya tidak ada; barisnya boleh dihapus.
- **Mengubah skrip**: dari lembar itu, Ekstensi › Apps Script. Setelah disimpan, pilih Terapkan › Kelola penerapan › Edit › Versi baru, supaya alamatnya tetap sama. Penerapan baru menghasilkan alamat baru, dan `PENERIMA` di `js/kirim.js` harus ikut diganti.
- **Izin skrip**: hanya berkas yang dibuatnya sendiri dan lembar itu. Mencabutnya lewat halaman keamanan akun Google mematikan penerimaan.
- **Tayangan**: video hanya boleh dipakai di publikasi bila kolom "Boleh ditayangkan" berisi "Ya".
