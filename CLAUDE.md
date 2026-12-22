# SMARTS

PWA hitung sounding tangki untuk petugas Bea Cukai. Modul ES biasa tanpa build, data di IndexedDB + Firebase, tayang dari GitHub Pages (`main`).
Teks layar dan jawaban ke pengguna berbahasa Indonesia yang sederhana.

## Mulai dari sini (hemat token)

1. Cari letak fiturnya di tabel "Yang ingin diubah" pada README.md, jangan menelusuri kode dari awal:
   `grep -n -i "kata kunci" README.md | cut -c1-600`
2. Buka hanya fungsinya: `grep -n "function nama" js/berkas.js`, lalu `sed -n 'a,bp'`.
3. Untuk teks yang terlihat di layar: `grep -n "teksnya" js/*.js --exclude="kamus.js" --exclude="riwayat*" | cut -c1-200`.
4. Selalu potong keluaran grep dengan `cut -c1-200`; banyak baris sangat panjang.

Jangan dibaca utuh: `js/app.js`, `js/kamus.js`, `js/riwayat*.js`, `css/app.css`, `js/asisten.js`, `js/latihan-bahasa.js`, `js/isi-istilah*.js`, `tests/e2e.mjs`.
Untuk menambah entri, cukup lihat `head -12 js/riwayat.js` dan `tail -4 js/kamus.js`.
Jangan membuka `.claude/launch.json` untuk mencari cara uji; pakai perintah di bawah.

## Wajib di setiap perubahan

- Teks layar baru atau berubah: tambah/ubah barisnya di `js/kamus.js` `[Indonesia, Inggris, Mandarin]`, sama persis dengan teks di layar (`&` ditulis `&amp;` hanya pada baris bertag). Kunci tidak boleh ganda. Data pengguna diberi `data-tetap`.
- Berkas JS baru didaftarkan di `ASSETS` sw.js.
- Cloud Functions (`functions/`) dan `firestore.rules` tidak ikut tayang lewat push; perlu deploy Firebase sendiri. Sebutkan ke pengguna bila diubah.
- Jebakan lain: README.md bagian "Aturan yang mudah terlewat".

## Putaran perbaikan

Ukuran mutu dan batasnya di `agen/MUTU.md`, langkahnya di `agen/PUTARAN.md`, daftar temuan di `agen/TEMUAN.md`. Angka mutu: `node tests/ukur.mjs`.

## Uji dan rilis

- Uji semua, bersamaan agar cepat: `node tests/cek-modul.mjs && node tests/cek-riwayat.mjs`, `BAGIAN=awal node tests/e2e.mjs`, dan `BAGIAN=utama node tests/e2e.mjs`. Tangkapan layar: `SIMPAN_LAYAR=folder`. Satu uji yang berdiri sendiri: `HANYA="Cek Kode" node tests/e2e.mjs`.
- Uji server (`npm --prefix tests run aturan`) butuh Java 21: `PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH`. Bila port 8085/9099 terpakai, pakai salinan sementara firebase.json dengan port lain lewat `--config`; jangan matikan proses orang lain.
- Rilis: naikkan `APP_VERSION` (js/app.js) dan `VERSION` (sw.js), lalu tambah entri paling atas di riwayat.js, riwayat-en.js, dan riwayat-zh.js dengan jumlah poin yang sama.
- Setelah lolos uji, commit `vX.Y.Z: ringkasan` dan push ke `main` tanpa bertanya. **Kecuali putaran perbaikan** (`/perbaiki-smarts` atau tugas terjadwal): hanya lewat branch `perbaikan/…` dan PR, digabungkan setelah pemilik menyetujui PR itu di percakapan. `.claude/` dan `tests/package-lock.json` tidak ikut, kecuali `.claude/skills/perbaiki-smarts/SKILL.md`.
- Bila letak fitur berubah, perbarui tabel di README.md supaya sesi berikutnya tidak perlu mencari lagi.
