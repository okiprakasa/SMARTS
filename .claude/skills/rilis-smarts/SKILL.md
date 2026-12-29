---
name: rilis-smarts
description: Merilis perubahan SMARTS yang sudah selesai dikerjakan (periksa isi, naikkan versi, tulis riwayat tiga bahasa, uji lengkap, commit, push, pastikan tayang). Pakai saat perubahan aplikasi siap ditayangkan atau pengguna meminta "rilis", "naikkan versi", atau "tayangkan". Bukan untuk putaran perbaikan, yang lewat PR (/perbaiki-smarts).
argument-hint: "[patch|minor|nomor versi]"
---

Rilis perubahan SMARTS yang ada di folder kerja. Kenaikan versi yang diminta: $ARGUMENTS (kosong: `patch` untuk perbaikan, `minor` untuk fitur baru).

1. **Periksa isi.** `git fetch -q; git status -sb; git diff --stat`. Hanya perubahan dari percakapan ini yang dirilis.
   - Ada perubahan milik sesi lain: rilis dari `git worktree add --detach <scratchpad>/rilis origin/main`, sambungkan `tests/node_modules` dengan symlink, dan pindahkan hanya perubahan Anda ke sana. Branch tertinggal dari GitHub: `git pull --rebase` dulu.
   - Teks layar yang baru atau berubah sudah ada di `js/kamus.js`; berkas JS baru sudah ada di `ASSETS` sw.js. Tampilan berubah: sudah dilihat dengan `tests/intip.mjs`.
   - Perubahan yang tidak dipakai aplikasi (uji, panduan, skill) tidak menaikkan versi: lewati langkah 2.
2. **Naikkan versi dan tulis riwayat.** Kalimatnya untuk petugas: sebut menu dan manfaatnya, tanpa istilah teknis. Tulisan biasa saja: tanpa `<b>`, `&amp;`, atau `**`, karena layar Riwayat menampilkannya apa adanya.

   ```bash
   node tests/rilis.mjs <<'JSON'
   { "naik": "patch", "id": ["…"], "en": ["…"], "zh": ["…"] }
   JSON
   ```

3. **Uji sampai tayang** dengan satu perintah di latar belakang (±15 menit). Bisa dijalankan dalam panggilan yang sama dengan langkah 2. Sebutkan semua berkasnya, termasuk `js/app.js`, `sw.js`, dan ketiga riwayat:

   ```bash
   node tests/tayang.mjs --berkas js/a.js js/app.js sw.js js/riwayat.js js/riwayat-en.js js/riwayat-zh.js <<'PESAN'
   vX.Y.Z: ringkasan
   PESAN
   ```

   Skrip ini memeriksa rahasia, menjalankan uji lengkap, commit, push, menunggu GitHub Actions, menayangkan ke Firebase Hosting, lalu mencocokkan versi di ketiga alamat. Tambahkan `--server` (sebelum `--berkas`) bila aturan, server, sinkronisasi, atau alur masuk berubah. Jangan menulis ulang langkahnya sendiri dan jangan memeriksa berkala; tunggu pemberitahuannya. Selama uji berjalan, jangan mengubah berkas di folder itu.
4. **Baca hasilnya.**
   - `TAYANG`: selesai. Sesi lain push sesudahnya tidak masalah: versi ini tetap ditayangkan begitu uji GitHub-nya lolos, dan situs tidak pernah dimundurkan. Nomor yang tayang bisa lebih tinggi.
   - `BATAL`: bereskan sebabnya, lalu jalankan lagi. Commit sudah di GitHub: pakai `node tests/tayang.mjs --lanjut`. Uji gagal: perbaiki, jangan melonggarkan uji. Jangan memakai `--force` atau `--no-verify`.
   - Nomor versi bentrok dengan sesi lain: kembalikan `js/app.js`, `sw.js`, dan ketiga riwayat, `git pull --rebase`, lalu ulangi langkah 2 dan 3.
   - Sesi cloud tanpa login Firebase: sebutkan ke pengguna bahwa `smarts.run` belum diperbarui.
5. **Laporkan** singkat: versi, isi perubahan, hasil uji, dan sudah tayang atau belum. Bila `functions/` atau `firestore.rules` berubah, sebutkan bahwa keduanya perlu deploy Firebase sendiri. Hapus worktree-nya.
