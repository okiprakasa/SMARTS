---
name: perbaiki-smarts
description: Menjalankan putaran perbaikan SMARTS (amati, catat temuan, kerjakan 1-3 perbaikan per fokus, uji, tinjau, buat PR). Pakai saat pengguna meminta putaran perbaikan, "perbaiki SMARTS", mencari hal yang bisa ditingkatkan, atau saat tugas terjadwal memanggilnya. Argumen opsional - tampilan, performa, keamanan, bahasa, lainnya, beberapa sekaligus, atau semua.
argument-hint: "[tampilan|performa|keamanan|bahasa|lainnya|semua]"
---

Jalankan putaran perbaikan SMARTS. Fokus yang diminta: $ARGUMENTS (kosong berarti pilih sesuai PUTARAN.md).

1. Folder kerja pemilik bisa tertinggal dari GitHub, jadi baca panduan dari `origin/main`:

   ```bash
   git fetch -q && git show origin/main:agen/MUTU.md && git show origin/main:agen/PUTARAN.md | sed '/^## 7\./,$d' && git show origin/main:agen/TEMUAN.md | grep -v '| selesai |$' | sed '/^## Catatan putaran/,$ s/^\(.\{110\}\).*/\1…/'
   ```

2. Ikuti `agen/PUTARAN.md` langkah 1 sampai 6, termasuk bagian "Hemat token". Menjalankan skill ini berarti pengguna meminta satu subagen peninjau di langkah 5, dan boleh memakai `orang-awam` atau `auditor` bila fokusnya cocok.
3. Hasil akhirnya PR, bukan push ke `main`. Golongan A dan B ("Siapa yang memutuskan") digabungkan setelah syaratnya terpenuhi; golongan C menunggu persetujuan pengguna di percakapan. Langkah 7 baru dibaca saat akan menggabungkan: `git show origin/main:agen/PUTARAN.md | sed -n '/^## 7\./,$p'`. Tugas terjadwal berhenti di PR.
4. Tutup dengan laporan singkat berbahasa Indonesia: masalah yang diselesaikan, angka sebelum/sesudah, tautan PR, dan hal yang perlu diputuskan pengguna.
