# SMARTS

PWA hitung sounding tangki untuk petugas Bea Cukai. Modul ES biasa tanpa build, data di IndexedDB + Firebase, tayang dari GitHub Pages (`main`).
Teks layar dan jawaban ke pengguna berbahasa Indonesia yang sederhana.

## Mulai dari sini (hemat token)

1. Cari letak fiturnya di tabel "Yang ingin diubah" pada README.md, jangan menelusuri kode dari awal:
   `grep -n -i "kata kunci" README.md | cut -c1-600`
2. Buka hanya fungsinya: `grep -n "function nama" js/berkas.js`, lalu `sed -n 'a,bp'`.
3. Untuk teks yang terlihat di layar: `grep -n "teksnya" js/*.js --exclude="kamus.js" --exclude="riwayat*" | cut -c1-200`.
4. Selalu potong keluaran grep dengan `cut -c1-200`; banyak baris sangat panjang.

Jangan dibaca utuh: `js/kamus.js`, `js/riwayat*.js`, `css/app.css`, `js/asisten.js`, `js/latihan-bahasa.js`, `js/isi-istilah*.js`, `tests/e2e.mjs`.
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

Apa yang boleh langsung digabung dan apa yang harus ditanyakan: "Siapa yang memutuskan" di `agen/PUTARAN.md`. Agen `orang-awam` (mencoba dari layar) dan `auditor` (menghitung ulang dan mencocokkan sumber) dipakai sebelum rilis besar atau saat pengguna memintanya, bukan di setiap perubahan.

## Wajib ditinjau

Sebelum `/rilis-smarts`, panggil agen `peninjau` satu kali bila salah satu ini berubah:

- `js/calc.js`, `js/tabel.js`, `js/pembulatan.js`, `js/draft.js`, `js/db.js`, `js/sync.js`;
- `js/fitur-simpan.js`, `js/fitur-trim.js`, serta `round` dan `parseNum` di `js/util.js`;
- `js/isian.js`, `js/isian-hitung.js`, `js/data.js`, dan di `js/hitung.js` hanya bagian isian (`pasangIsian`, `pasangPilihan`, `pasangTangki`, `batalEdit`);
- `sw.js`, bila yang berubah lebih dari `VERSION` dan `ASSETS`.

Urutan periksa: hasil hitung salah, isian lama terbawa, data hilang, gagal saat luring.

- Beri agen perintah `git diff` khusus berkas itu dan maksud perubahannya dalam 1–2 kalimat. Jangan menempelkan isi diff atau meminta seluruh repo dibaca.
- Pastikan sendiri temuannya sebelum memperbaiki. Tinjau ulang hanya bila perbaikannya mengubah hitungan atau penyimpanan, dengan mengirim pesan ke agen yang sama, bukan memanggil agen baru.
- Tidak perlu ditinjau: komentar, teks layar, riwayat, dan nomor versi.
- Agen yang sama dipakai di langkah 5 `agen/PUTARAN.md`. Agennya tidak ada (sesi cloud): `/code-review medium`.

## Tampilan

- Memotret: `node tests/intip.mjs hitung "setelan>Info" --lebar=360,1366 --tema=terang,gelap`; tambah `--bahasa=id,en,zh` bila teksnya berubah, atau `--teks` bila cukup tulisannya. Potret hanya layar yang berubah, dan jangan menulis skrip browser baru. Ukuran dan batasnya di `agen/MUTU.md`.
- Perubahan kecil: kerjakan dan potret sendiri, tanpa agen. Perbaikan berkala: `/perbaiki-smarts tampilan`.
- Agen `penata-tampilan` hanya untuk merombak satu layar atas permintaan pengguna (sebutkan cara kerja `rombak`). Pilihan yang disetujui dilanjutkan ke agen yang sama.
- Soal selera (ikon, warna, letak menu): tunjukkan 2 pilihan gambar dan tunggu jawaban sebelum merilis. Ini pengecualian dari "push tanpa bertanya". Pengguna sudah menyebut pilihannya dengan jelas: langsung kerjakan.

## Keamanan

- Rahasia hanya di Secret Manager (Cloud Functions). Jangan menaruhnya di kode, `js/`, log, uji, dokumen, atau commit, dan jangan menampilkannya di chat. Tanpa build, semua isi `js/` terbaca pengunjung.
- API berbayar hanya dipanggil dari server, dengan login, kuota, dan batas panjang masukan.
- Koleksi Firestore baru: tutup dulu, buka seperlunya, lalu uji sebagai pengguna lain di `tests/aturan.mjs`.
- Data dari pengguna, server, atau file cadangan selalu lewat `esc()` sebelum masuk ke HTML, termasuk `id` dan nama kelas.
- Tidak ada data kantor atau data pribadi di repo, termasuk di data contoh dan tangkapan layar.
- Di awal sesi, pastikan `git config core.hooksPath` berisi `.githooks` (bila kosong, isi dengan `git config core.hooksPath .githooks`). Jangan memakai `--no-verify`.
- Sebelum tayang: `node alat/cek-rahasia.mjs`. Jangan tayang bila ada RAHASIA atau BELUM LENGKAP.
- Fitur yang hanya bisa jalan dengan membuka rahasia di browser: berhenti dan tanya.

## Uji dan rilis

- Uji semua: `node tests/uji.mjs` (berjalan bersamaan, hanya menampilkan yang gagal). Selagi mengerjakan: `--cepat` tanpa browser, atau `--hanya "Login"` untuk satu uji yang berdiri sendiri.
- Uji server: `node tests/uji.mjs --server` (butuh Java 21; port kosong dipilih sendiri, jadi jangan matikan proses orang lain).
- Rilis: begitu perubahan selesai, jalankan skill `/rilis-smarts` sendiri; pengguna tidak perlu mengetiknya. Pengguna bilang jangan dirilis dulu: berhenti sebelum commit. Versi dan ketiga riwayat diisi `node tests/rilis.mjs`, bukan dengan tangan.
- Setelah lolos uji, commit `vX.Y.Z: ringkasan` dan push ke `main` tanpa bertanya. **Kecuali putaran perbaikan** (`/perbaiki-smarts` atau tugas terjadwal): hanya lewat branch `perbaikan/…` dan PR. Golongan A dan B boleh digabungkan tanpa bertanya, golongan C menunggu persetujuan pemilik di percakapan, dan tugas terjadwal selalu berhenti di PR. `.claude/` dan `tests/package-lock.json` tidak ikut, kecuali `.claude/skills/*/SKILL.md`.
- Bila letak fitur berubah, perbarui tabel di README.md supaya sesi berikutnya tidak perlu mencari lagi. `tests/cek-panduan.mjs` (ikut di `uji.mjs`) menolak letak yang salah, berkas kode yang belum tercantum, dan baris tabel di atas 600 huruf; pecah menurut topiknya.
