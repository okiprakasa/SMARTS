# SMARTS

PWA hitung sounding tangki untuk petugas Bea Cukai. Modul ES biasa tanpa build, data di IndexedDB + Firebase, tayang di `smarts.run` (Firebase Hosting) dan GitHub Pages dari `main`.
Teks layar dan jawaban ke pengguna berbahasa Indonesia yang sederhana.

## Mulai dari sini

1. `node alat/cari.mjs <kata>` menampilkan baris Peta kode yang cocok, nomor baris fungsinya, dan teks layarnya. Pakai kata menu, teks di layar, atau nama fungsi. Jangan menelusuri kode atau README dari awal.
2. Buka hanya bagian itu: `sed -n 'a,bp' js/berkas.js | cut -c1-300`. Potong juga keluaran `grep` dan `git diff`, karena banyak baris sangat panjang.

Jangan dibaca utuh: `README.md`, `js/kamus.js`, `js/riwayat*.js`, `css/app.css`, `js/asisten.js`, `js/latihan-bahasa.js`, `js/isi-istilah*.js`, `tests/e2e.mjs`. Contoh entri: `tail -4 js/kamus.js`.

## Hemat giliran

Setiap giliran mengirim ulang seluruh percakapan, jadi yang mahal adalah banyaknya giliran, bukan panjang perintahnya.

- Satukan langkah yang sudah pasti dalam satu panggilan: cari beberapa kata sekaligus; ubah, uji terkait, lalu potret.
- Pekerjaan lama (uji lengkap, `tests/tayang.mjs`) cukup sekali di latar belakang. Tunggu pemberitahuannya, jangan memeriksa berkala.
- Gambar tetap di percakapan sampai akhir: buka satu `gabungan.png`, bukan satu per satu.
- Permintaan baru yang tidak berkaitan di sesi yang sudah panjang: sarankan sesi baru dalam satu kalimat.

## Wajib di setiap perubahan

- Teks layar baru atau berubah: tambah/ubah barisnya di `js/kamus.js` `[Indonesia, Inggris, Mandarin]`, sama persis dengan teks di layar (`&` ditulis `&amp;` hanya pada baris bertag). Kunci tidak boleh ganda. Data pengguna diberi `data-tetap`.
- Berkas JS baru didaftarkan di `ASSETS` sw.js.
- Letak fitur berubah: perbarui tabel di README.md (diperiksa `tests/cek-panduan.mjs`).
- `functions/` dan `firestore.rules` tidak ikut tayang lewat push; perlu deploy Firebase sendiri. Sebutkan ke pengguna bila diubah.
- Jebakan lain: `sed -n '/^### Aturan yang mudah/,/^### Menguji/p' README.md`.

## Integritas angka

Syarat dari pemilik: hasil SMARTS dan DraftVision harus bisa dipercaya dan dipertanggungjawabkan saat diperiksa.

- Hasil bacaan dan hasil hitung tidak boleh bisa diketik ulang, dihapus sebagian, atau diperhalus supaya terlihat bagus. Yang boleh diubah pengguna hanya isian dan keterangannya sendiri (nama kapal, catatan); tombolnya jangan bernama "Ubah data".
- Angka di layar, efek video, grafik, gambar, PDF, dan Excel memakai aturan yang sama. Di DraftVision satu-satunya aturan adalah `Bacaan.dipakai`.
- Bacaan yang tidak ikut dihitung tetap ditampilkan dan diberi keterangan kenapa, bukan disembunyikan.
- Yang tidak bisa dihitung ditulis tidak bisa beserta sebabnya, tanpa angka karangan.

## Nama

- Nama aplikasi, repo, dan alamat web selalu `SMARTS` (kapital semua), walau folder di komputer pemilik bernama `Smarts`.
- Jangan diganti: `sounding-calculator` (nama database di perangkat), `sounding-calculator-pwa` (id proyek Firebase dan penanda berkas cadangan), alamat email, `smarts-*` pada nama paket, ikon, dan skill. Mengganti dua yang pertama membuat data pengguna tidak terbaca.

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
- Agennya tidak ada (sesi cloud): `/code-review medium`.

## Tampilan

- Memotret: `node tests/intip.mjs hitung "setelan>Info" --lebar=360,1366 --tema=terang,gelap`; tambah `--bahasa=id,en,zh` bila teksnya berubah, atau `--teks` bila cukup tulisannya. Potret hanya layar yang berubah, dan jangan menulis skrip browser baru. Ukuran dan batasnya di `agen/MUTU.md`.
- Perubahan kecil: kerjakan dan potret sendiri, tanpa agen. Agen `penata-tampilan` hanya untuk merombak satu layar atas permintaan pengguna (sebutkan cara kerja `rombak`). Pilihan yang disetujui dilanjutkan ke agen yang sama.
- Soal selera (ikon, warna, letak menu): tunjukkan 2 pilihan gambar dan tunggu jawaban sebelum merilis. Ini pengecualian dari "push tanpa bertanya". Pengguna sudah menyebut pilihannya dengan jelas: langsung kerjakan.

## Keamanan

- Rahasia hanya di Secret Manager (Cloud Functions). Jangan menaruhnya di kode, `js/`, log, uji, dokumen, atau commit, dan jangan menampilkannya di chat. Tanpa build, semua isi `js/` terbaca pengunjung.
- API berbayar hanya dipanggil dari server, dengan login, kuota, dan batas panjang masukan.
- Koleksi Firestore baru: tutup dulu, buka seperlunya, lalu uji sebagai pengguna lain di `tests/aturan.mjs`.
- Data dari pengguna, server, atau file cadangan selalu lewat `esc()` sebelum masuk ke HTML, termasuk `id` dan nama kelas.
- Tidak ada data kantor atau data pribadi di repo, termasuk di data contoh dan tangkapan layar.
- Salinan repo baru atau sesi cloud: `git config core.hooksPath .githooks`. Jangan memakai `--no-verify`.
- Jangan tayang bila `node alat/cek-rahasia.mjs` menulis RAHASIA atau BELUM LENGKAP (ikut dijalankan `tests/tayang.mjs`).
- Fitur yang hanya bisa jalan dengan membuka rahasia di browser: berhenti dan tanya.

## Uji dan rilis

- Selagi mengerjakan: `node tests/uji.mjs --cepat` (tanpa browser) atau `--hanya "Login"` (satu uji yang berdiri sendiri). Uji lengkap `node tests/uji.mjs`, ditambah `--safari` untuk mengulangnya di mesin Safari; uji server ditambah `--server` (butuh Java 21; jangan matikan proses orang lain).
- Begitu perubahan selesai, jalankan skill `/rilis-smarts` sendiri, tanpa bertanya. Pengguna bilang jangan dirilis dulu: berhenti sebelum commit. Versi dan ketiga riwayat diisi `node tests/rilis.mjs`, bukan dengan tangan.
- **Kecuali putaran perbaikan** (`/perbaiki-smarts` atau tugas terjadwal): hanya lewat branch `perbaikan/…` dan PR. Golongan A dan B boleh digabungkan tanpa bertanya, golongan C menunggu persetujuan pemilik di percakapan, dan tugas terjadwal selalu berhenti di PR. Langkah dan golongannya di `agen/PUTARAN.md`.
- Agen `orang-awam` (mencoba dari layar) dan `auditor` (menghitung ulang dan mencocokkan sumber) dipakai sebelum rilis besar atau saat pengguna memintanya, bukan di setiap perubahan.
- `.claude/` dan `tests/package-lock.json` tidak ikut di-commit, kecuali `.claude/skills/*/SKILL.md`.
