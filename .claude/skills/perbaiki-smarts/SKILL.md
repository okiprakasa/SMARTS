---
name: perbaiki-smarts
description: Menjalankan putaran perbaikan SMARTS (amati, catat temuan, kerjakan 1-3 perbaikan per fokus, uji, tinjau, buat PR). Pakai saat pengguna meminta putaran perbaikan, "perbaiki SMARTS", mencari hal yang bisa ditingkatkan, atau saat tugas terjadwal memanggilnya. Argumen opsional - tampilan, performa, keamanan, bahasa, lainnya, beberapa sekaligus, atau semua.
argument-hint: "[tampilan|performa|keamanan|bahasa|lainnya|semua]"
---

Jalankan putaran perbaikan SMARTS. Fokus yang diminta: $ARGUMENTS (kosong berarti pilih sesuai PUTARAN.md).

1. Folder kerja pemilik bisa tertinggal dari GitHub, jadi baca panduan dari `origin/main`:

   ```bash
   git fetch -q && git show origin/main:agen/MUTU.md && git show origin/main:agen/PUTARAN.md | sed '/^## 7\./,$d' && git show origin/main:agen/TEMUAN.md | grep -v '| selesai |$'
   ```

2. Ikuti `agen/PUTARAN.md` langkah 1 sampai 6, termasuk bagian "Hemat token". Langkah 7 dibaca dan dijalankan hanya setelah pengguna menyetujui PR itu. Menjalankan skill ini berarti pengguna meminta satu subagen peninjau di langkah 5.
3. Hasil akhirnya PR, bukan push ke `main`. Gabungkan hanya setelah pengguna menyetujuinya di percakapan.
4. Tutup dengan laporan singkat berbahasa Indonesia: masalah yang diselesaikan, angka sebelum/sesudah, tautan PR, dan hal yang perlu diputuskan pengguna.
