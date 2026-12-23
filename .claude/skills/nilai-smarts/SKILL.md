---
name: nilai-smarts
description: Menilai mutu SMARTS dengan skor 0-100 per aspek dan rata-rata berbobot, lalu membandingkannya dengan penilaian sebelumnya dan versi awal. Pakai saat pengguna meminta skor, nilai, rapor, atau perkembangan aplikasi, "seberapa jauh improve-nya", penilaian berkala, atau menilai versi lama. Hanya menilai; memperbaiki lewat /perbaiki-smarts.
argument-hint: "[versi lama yang ikut dinilai, mis. v4.0.0]"
---

Nilai mutu SMARTS versi yang ada di folder kerja. Versi lama yang ikut dinilai: $ARGUMENTS (kosong: hanya versi sekarang).

Bobot, patokan, dan pertanyaannya di `agen/skor/rubrik.json`, angka mentahnya di `agen/skor/riwayat.json`, hasilnya di `agen/SKOR.md`. Alatnya `tests/skor.mjs`; jangan menghitung skor dengan tangan.

1. **Siapkan.** `git fetch -q; git status -sb; head -12 agen/SKOR.md`. Tertinggal dari GitHub: `git pull --rebase` dulu. Versinya sama dengan penilaian terakhir dan pengguna tidak meminta diulang: tunjukkan hasil itu dan berhenti.
2. **Ukur** (±1 menit). Jangan menjalankan hal lain bersamaan, karena bagian awalnya mengukur waktu:

   ```bash
   node tests/skor.mjs ukur --ke=<scratchpad>/mentah.json
   ```

   "UKURAN GAGAL": perbaiki alat ukurnya bila layar memang berubah. Jangan mengisi angkanya sendiri.
3. **Uji dan amati bersamaan.** Jalankan `node tests/uji.mjs --server > <scratchpad>/uji.txt 2>&1` di latar belakang. Sambil menunggu, `node tests/skor.mjs lembar` menampilkan pertanyaan pengamatan beserta jawaban dan bukti terakhir. Lihat layarnya dengan `tests/intip.mjs` (`#btnContoh` selalu paling akhir, karena mode contoh menyembunyikan tombol Simpan), lalu tulis `<scratchpad>/amati.json`: `{ "M1": { "n": 1, "b": "bukti" }, … }`.
   - `n`: 1 ya, 0.5 sebagian, 0 tidak. Ragu di antara dua nilai: pilih yang lebih rendah.
   - `b`: apa yang terlihat di versi ini, bukan maksud pembuatnya. Yang bisa dihitung, dihitung.
   - Nilai hanya berubah dari sebelumnya bila buktinya berubah. Buka layarnya lagi walau jawabannya tampak akan sama.
4. **Catat** setelah uji selesai. Skor dihitung dan `agen/SKOR.md` ditulis ulang:

   ```bash
   node tests/skor.mjs catat --mentah=<scratchpad>/mentah.json --amati=<scratchpad>/amati.json --uji=<scratchpad>/uji.txt
   ```

5. **Laporkan** singkat, dalam bahasa sederhana: skor rata-rata dan selisihnya sejak awal dan sejak penilaian terakhir, tabel per aspek, aspek yang turun beserta sebabnya, dan tiga peluang terbesar. Baris "PERLU SEGERA" disebut paling dulu, berapa pun skornya. Selisih di bawah 1 poin dianggap tetap. Rincian butir pengaman cukup di percakapan, tidak ditulis di repo.
6. **Simpan.** Commit `agen/SKOR.md` dan `agen/skor/riwayat.json` dengan pesan `Skor mutu vX.Y.Z: 81,7`, tanpa menaikkan versi, lalu push ke `main`. Tugas terjadwal: lewat branch `perbaikan/skor-<tanggal>` dan PR.

**Versi lama.** Pakai salinan, bukan `git checkout`: `git archive <commit> | tar -x -C <scratchpad>/lama`, sambungkan `tests/node_modules` dan `functions/node_modules` dengan symlink, salin `tests/intip.mjs`, lalu `ukur --folder=<scratchpad>/lama`. Jalankan uji milik versi itu; keluaran `e2e.mjs`, `aturan`, dan `sinkron` boleh dipisah koma di `--uji`. Catat dengan `--tanggal=<tanggal rilisnya>`.

**Mengubah rubrik** hanya bila pengguna memintanya, dan tidak untuk menaikkan skor. Bobot dan patokan: ubah `rubrik.json`, lalu `node tests/skor.mjs laporan`; semua versi ikut dihitung ulang. Ukuran, pertanyaan, atau butir pengaman baru: naikkan `versi` rubrik dan nilai ulang paling sedikit versi awal, supaya tetap bisa dibandingkan.
