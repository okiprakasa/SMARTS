---
name: rilis-smarts
description: Merilis perubahan SMARTS yang sudah selesai dikerjakan (periksa isi, naikkan versi, tulis riwayat tiga bahasa, uji lengkap, commit, push, pastikan tayang). Pakai saat perubahan aplikasi siap ditayangkan atau pengguna meminta "rilis", "naikkan versi", atau "tayangkan". Bukan untuk putaran perbaikan, yang lewat PR (/perbaiki-smarts).
argument-hint: "[patch|minor|nomor versi]"
---

Rilis perubahan SMARTS yang ada di folder kerja. Kenaikan versi yang diminta: $ARGUMENTS (kosong: `patch` untuk perbaikan, `minor` untuk fitur baru).

1. **Periksa isi.** `git fetch -q; git status -sb; git diff --stat`. Hanya perubahan dari percakapan ini yang dirilis. Bila ada perubahan lain, mungkin milik sesi lain: jangan ikut di-commit, dan kerjakan rilis di `git worktree` terpisah dari `origin/main`. Branch tertinggal dari GitHub: `git pull --rebase` dulu.
   - Teks layar yang baru atau berubah sudah ada di `js/kamus.js`; berkas JS baru sudah ada di `ASSETS` sw.js.
   - Perubahan yang tidak dipakai aplikasi (uji, panduan, skill) tidak menaikkan versi: lewati langkah 2.
2. **Naikkan versi dan tulis riwayat** dengan satu perintah. Kalimatnya untuk petugas: sebut menu dan manfaatnya, tanpa istilah teknis. Tulisan biasa saja: tanpa `<b>`, `&amp;`, atau `**`, karena layar Riwayat menampilkannya apa adanya.

   ```bash
   node tests/rilis.mjs <<'JSON'
   { "naik": "patch", "id": ["…"], "en": ["…"], "zh": ["…"] }
   JSON
   ```

   Bila skrip menulis BATAL, ikuti sebabnya; jangan mengubah versi dengan tangan untuk melewatinya.
3. **Uji lengkap:** `node tests/uji.mjs` di latar belakang. Tambahkan `--server` bila `firestore.rules`, `functions/`, `js/sync.js`, `js/appcheck.js`, `js/lihat.js`, atau alur masuk berubah. Tampilan berubah: lihat juga dengan `node tests/intip.mjs`. Ada yang gagal: perbaiki lalu uji lagi. Jangan merilis selama masih gagal, dan jangan melonggarkan uji.
4. **Commit dan push.** `git add` hanya berkas yang dimaksud, satu per satu. Pesan: `vX.Y.Z: ringkasan` (tanpa kenaikan versi: ringkasannya saja). Lalu `git push origin HEAD:main`. Ditolak karena GitHub lebih baru: `git pull --rebase`; bila nomor versinya bentrok, naikkan lagi, dan ulangi langkah 3. Jangan memakai `--force`.
5. **Pastikan tayang**, di latar belakang: cari proses milik commit itu dengan `gh run list --workflow uji.yml --commit "$(git rev-parse HEAD)" --json databaseId`, lalu `gh run watch <id> --exit-status --interval 30 > /dev/null`. Gagal: baca `gh run view <id> --log-failed | tail -40 | cut -c1-300`; versi lama tetap tayang.
   Setelah berhasil, tayangkan juga di alamat kedua: `firebase deploy --only hosting` (selalu dengan `--only hosting`), lalu cocokkan `VERSION` di `https://smarts-run.web.app/sw.js`. Tidak ada login Firebase (sesi cloud): lewati dan sebutkan ke pengguna.
6. **Laporkan** singkat: versi, isi perubahan, hasil uji, dan sudah tayang atau belum. Bila `functions/` atau `firestore.rules` berubah, sebutkan bahwa keduanya perlu deploy Firebase sendiri.
