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

## Nama

- Nama aplikasi, repo, dan alamat web selalu `SMARTS` (kapital semua), walau folder di komputer pemilik bernama `Smarts`.
- Jangan diganti: `sounding-calculator` (nama database di perangkat), `sounding-calculator-pwa` (id proyek Firebase dan penanda berkas cadangan), alamat email, `smarts-*` pada nama paket, ikon, dan skill. Mengganti dua yang pertama membuat data pengguna tidak terbaca.

## Putaran perbaikan

Ukuran mutu dan batasnya di `agen/MUTU.md`, langkahnya di `agen/PUTARAN.md`, daftar temuan di `agen/TEMUAN.md`. Angka mutu: `node tests/ukur.mjs`.

## Uji dan rilis

- Uji semua: `node tests/uji.mjs` (berjalan bersamaan, hanya menampilkan yang gagal). Selagi mengerjakan: `--cepat` tanpa browser, atau `--hanya "Login"` untuk satu uji yang berdiri sendiri.
- Melihat layar: `node tests/intip.mjs hitung "setelan>Info" --lebar=360,1366 --tema=terang,gelap --bahasa=id,en,zh`; `--teks` bila cukup tulisannya. Jangan menulis skrip browser baru untuk ini.
- Uji server: `node tests/uji.mjs --server` (butuh Java 21; port kosong dipilih sendiri, jadi jangan matikan proses orang lain).
- Rilis: begitu perubahan selesai, jalankan skill `/rilis-smarts` sendiri; pengguna tidak perlu mengetiknya. Pengguna bilang jangan dirilis dulu: berhenti sebelum commit. Versi dan ketiga riwayat diisi `node tests/rilis.mjs`, bukan dengan tangan.
- Setelah lolos uji, commit `vX.Y.Z: ringkasan` dan push ke `main` tanpa bertanya. **Kecuali putaran perbaikan** (`/perbaiki-smarts` atau tugas terjadwal): hanya lewat branch `perbaikan/…` dan PR, digabungkan setelah pemilik menyetujui PR itu di percakapan. `.claude/` dan `tests/package-lock.json` tidak ikut, kecuali `.claude/skills/*/SKILL.md`.
- Bila letak fitur berubah, perbarui tabel di README.md supaya sesi berikutnya tidak perlu mencari lagi. `tests/cek-panduan.mjs` (ikut di `uji.mjs`) menolak letak yang salah, berkas kode yang belum tercantum, dan baris tabel di atas 600 huruf; pecah menurut topiknya.
