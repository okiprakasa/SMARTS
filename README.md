<p align="center"><img src="icons/smarts-s-192.png" width="96" alt="Logo SMARTS"></p>
<h1 align="center">SMARTS</h1>
<p align="center"><b>Sounding, Measurement And Reporting for Tanks &amp; Ships</b><br>
Hitung barang curah dari sounding tangki dan draft survey kapal, langsung jadi laporan.</p>
<p align="center"><a href="https://okiprakasa.github.io/SMARTS/"><b>Buka SMARTS</b></a> · <a href="#mulai-memakai">Mulai memakai</a> · <a href="#untuk-pengembang">Untuk pengembang</a></p>

| Sounding | Draft survey | Laporan | Belajar |
|:---:|:---:|:---:|:---:|
| <img src=".github/layar/sounding.png" width="200" alt="Kalkulator Sounding dengan data contoh dan hasilnya dalam KGM"> | <img src=".github/layar/draft-survey.png" width="200" alt="Kalkulator Draft Survey dengan isian data kapal"> | <img src=".github/layar/laporan.png" width="200" alt="Daftar hasil sounding dan contoh laporan jadi"> | <img src=".github/layar/panduan.png" width="200" alt="Menu Belajar dengan video tutorial"> |

> **Bukan aplikasi resmi.** SMARTS adalah alat bantu yang dikembangkan mandiri oleh Oki Matra Prakasa dan Felicitas Lady Faustina Dewi dan bukan aplikasi resmi
> instansi mana pun. Periksa kembali data, hasil hitung, dan isi dokumen sebelum ditandatangani.

## Yang bisa dikerjakan

- **Sounding tangki darat dan kapal**: tinggi cairan atau ullage, interpolasi atau fraksi, koreksi suhu, trim dan heel, sampai volume dan massa.
- **Draft survey** muatan curah padat: dua survei kapal yang sama menjadi satu laporan.
- **Dokumen PDF siap cetak**:
  - Laporan Hitung Barang Curah dan Laporan Berat Muatan;
  - BA Pemeriksaan Fisik sebelum Pengajuan PEB dalam Bentuk Curah (mengacu PER-11/BC/2023 Lampiran II huruf D);
  - BA Pengambilan Contoh Barang (mengacu PER-24/BC/2024 Lampiran angka 3.7).
- **QR verifikasi** di dokumen: siapa pun bisa memindainya untuk mengecek keaslian, tanpa akun.
- **Tetap jalan tanpa sinyal** setelah dibuka sekali dan masuk akun; data disinkronkan begitu ada internet.
- **Belajar di tempat**: panduan, video, kamus istilah, latihan soal, dan Asisten SMARTS (tanya-jawab offline, tanpa layanan AI).
- **Rekap bulanan dan ekspor Excel.** Tampilan tersedia dalam bahasa Indonesia, Inggris, dan Mandarin; dokumen PDF berbahasa Indonesia.

## Mulai memakai

1. Buka <https://okiprakasa.github.io/SMARTS/> di HP atau laptop.
2. Daftar, lalu masukkan kode 6 angka yang dikirim ke email.
3. Pasang supaya terbuka seperti aplikasi biasa:
   - **Android (Chrome)**: menu ⋮ → *Instal aplikasi*, atau tombol **Pasang** di menu Setelan.
   - **iPhone/iPad (Safari)**: tombol *Bagikan* → *Tambah ke Layar Utama*.
4. Belum pernah menghitung? Ketuk **Bantuan › Coba Data Contoh** di kalkulator, atau tonton video di menu **Belajar**.

| Jenis akun | Email | Yang bisa dipakai |
|---|---|---|
| **Pegawai** | @kemenkeu.go.id | Semua fitur, termasuk menyimpan, membuat laporan, dan QR |
| **Umum** | email lain, atau masuk dengan Google | Kalkulator, Panduan, Latihan, dan Setelan |
| **Tanpa akun** | ketuk **Coba tanpa daftar** di halaman Masuk | Sama dengan Umum, tetapi isian tidak disimpan |

**Data Anda** tersimpan di perangkat dan di akun Anda sendiri; pengguna lain tidak bisa membukanya. Salinan tambahan: **Setelan → Cadangkan**.
Versi baru dipasang lewat **Setelan → Info → Periksa Pembaruan**. Baca juga [Kebijakan Privasi dan cara hapus akun](https://okiprakasa.github.io/SMARTS/privasi.html).
Saran atau kesalahan: menu **Setelan → Info → Masukan & Lapor Bug**.

Hak cipta SMARTS ada pada pengembang.

---

# Untuk pengembang

PWA dengan modul ES biasa, tanpa proses build dan tanpa pustaka luar selain Firebase. Dokumen lain:

| Dokumen | Isi |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Aturan kerja untuk sesi Claude Code |
| [FIREBASE.md](FIREBASE.md) | Memasang login, database, dan Cloud Functions |
| [KEAMANAN.md](KEAMANAN.md) | Model keamanan dan batasannya |
| [OPERASIONAL.md](OPERASIONAL.md) | Pencadangan server, kembali ke versi lama, pemantauan galat |
| [DOMAIN.md](DOMAIN.md) | Domain `smarts.run`: jadwal, cara melepas atau memperpanjang (`/domain-smarts`) |
| [agen/](agen/) | Ukuran mutu, langkah putaran perbaikan, temuan, dan skor tiap versi |

## Hosting (wajib HTTPS)

Service worker & instalasi hanya aktif di HTTPS (atau `localhost`). Tidak ada proses build. Situs utamanya memakai GitHub Pages;
isi folder repo ini juga bisa diunggah apa adanya ke hosting statis lain:

- **GitHub Pages**: push folder ini ke repo, Settings → Pages → Source: **GitHub Actions** (job `tayang` di `.github/workflows/uji.yml`).
- **Firebase Hosting** (`smarts.run`, dengan alamat tetap `smarts-run.web.app`): `firebase deploy --only hosting`, lihat OPERASIONAL.md bagian 2 dan DOMAIN.md.
- **Netlify / Cloudflare Pages**: drag & drop folder ini.
- Server kantor: salin ke direktori web yang memakai HTTPS.

Uji lokal:

```bash
python3 -m http.server 8080
```

lalu buka http://localhost:8080.

## Login & sinkronisasi

Situs utama mewajibkan login dan menyinkronkan data antarperangkat lewat Firebase (Authentication + Cloud Firestore).
Konfigurasinya di `js/firebase-config.js`, aturan keamanan database di [firestore.rules](firestore.rules), langkah pemasangan di
[FIREBASE.md](FIREBASE.md). Bila konfigurasinya `null`, aplikasi berjalan tanpa login dan data hanya ada di perangkat.

## Memperbarui aplikasi

Nomor versi dan Riwayat Pembaruan (tiga bahasa) diisi `node tests/rilis.mjs`, bukan dengan tangan; langkahnya di bagian [Merilis](#merilis).
Setelah tayang, pengguna melihat notifikasi *"Versi baru aplikasi tersedia → Muat ulang"*. Data di perangkat tidak terhapus.

## Rumus

| Tahap | Rumus | Pembulatan |
|---|---|---|
| Tinggi rata-rata | (simplo + duplo + triplo) / n | 1 mm, API MPMS 3.1A (opsi 0,1 mm, non-API) |
| Suhu rata-rata | (atas + tengah + bawah) / n | 0,1 °C, API MPMS 7 (opsi 1 °C, non-API) |
| Tinggi terkoreksi | tinggi rata-rata + tinggi meja | – |
| V app – interpolasi | V1 + (sisa mm / 10) × (V2 − V1); sisa 0 mm = V1, V2 boleh kosong | – |
| V app – fraksi | V(cm) + V fraksi (sisa mm) | – |
| Faktor koreksi | 1 + (T − T kalibrasi) × α | 5 desimal, API MPMS 12.1.1 (opsi tidak dibulatkan, non-API) |
| V obs | V app × faktor | 3 desimal (L) |
| Volume | V obs / 1000 | 3 desimal (KL) |
| Massa | KL × density | 3 desimal (MT) |
| KGM | MT × 1000 | bilangan bulat |
| Hasil per tangki | awal − akhir | – |

Setiap tahap dibulatkan **satu kali** (angka 5 ke atas naik, di bawah 5 turun; berlaku sama untuk angka negatif), dengan koreksi galat biner
(tidak ada pembulatan bertingkat seperti versi lama).

## Pengujian

Semua uji berjalan otomatis di GitHub Actions (`.github/workflows/uji.yml`) setiap push ke `main`, terbagi dalam beberapa job yang berjalan bersamaan. Untuk menjalankannya sendiri (butuh Node 22 dan Google Chrome):

```bash
npm --prefix tests install
node tests/uji.mjs
```

- `tests/uji.mjs`: menjalankan uji di bawah ini bersamaan dan hanya menampilkan yang gagal. `--cepat` tanpa browser, `--hanya "nama"` satu uji, `--safari` diulang di mesin Safari, `--server` ditambah aturan dan sinkron.
- `node tests/tayang.mjs --berkas …`: bukan uji, dari perubahan yang sudah jadi sampai tayang (uji, commit, push, GitHub Actions, Firebase Hosting, periksa alamat). `--lanjut` bila commit-nya sudah di GitHub, `--coba` hanya memeriksa.
- `tests/cek-modul.mjs`: setiap impor antarmodul cocok dengan ekspornya, dan setiap berkas JS terdaftar di `ASSETS` sw.js.
- `tests/cek-panduan.mjs`: berkas dan fungsi yang disebut di dokumen masih ada, letaknya di tabel Peta kode benar, dan setiap berkas kode tercantum di README.
- `tests/cek-riwayat.mjs`: versi app.js, sw.js, dan riwayat sama; jumlah poin riwayat ID/EN/ZH sama; poinnya tulisan biasa tanpa tanda HTML atau Markdown.
- `tests/e2e.mjs`: di Chrome tanpa tampilan, menjalankan `tests/index.html` (uji perhitungan), login, simpan sounding, cetak Laporan Hitung, buat dan cetak Laporan BA, Cek Kode, ganti bahasa, dan offline. Terbagi menjadi empat bagian yang tidak saling bergantung (`BAGIAN`, daftarnya di `tests/bagian-e2e.mjs`). `MESIN=webkit` memakai mesin Safari (di GitHub versi Linux, di Mac lewat `uji.mjs --safari`); uji yang tidak bisa berjalan di sana ditulis dengan sebabnya. Satu uji paling lama 4 menit. Bila gagal, isi `SIMPAN_LAYAR=folder` untuk menyimpan tangkapan layar.
- `tests/acak.mjs`: ribuan sounding dan draft survey dengan angka acak dihitung aplikasi dan `tests/acuan.mjs` (hitungan acuan dengan bilangan bulat, ditulis terpisah), dan hasilnya harus sama persis. Angkanya berganti setiap hari; ulangi yang gagal dengan `BENIH=` yang tertulis di keluarannya.
- `npm --prefix tests run aturan` (butuh Java 21): `tests/aturan.mjs` menguji `firestore.rules` di emulator, dan `functions/uji-reset.js` menguji lupa password dengan pengirim email tiruan. `functions/uji-batas.js` menguji batas per IP, cadangan kuota, dan laporan galat.
- `npm --prefix tests run sinkron` (butuh Chrome dan Java 21): `tests/sinkron.mjs` memasukkan akun palsu di dua perangkat lewat emulator (PIN, sinkronisasi, QR, akun Umum, keluar). Server asli tidak dihubungi.
- `functions/uji.js` dan `functions/uji-appcheck.js` (`npm --prefix functions test`): Cloud Functions menolak permintaan yang salah sebelum menyentuh database atau email, dan sakelar App Check bekerja.
- `node tests/ukur.mjs`: bukan uji, hanya melaporkan angka mutu (waktu buka, ukuran unduhan, sasaran ketuk, keseragaman gaya) untuk `agen/MUTU.md`.
- `node tests/skor.mjs ukur --ke=mentah.json`: bukan uji, mengukur mutu untuk skor per aspek (`/nilai-smarts`). `laporan` menghitung ulang `agen/SKOR.md` setelah bobot di `agen/skor/rubrik.json` diubah.
- `node tests/intip.mjs hitung "setelan>Info"`: bukan uji, memotret layar yang disebut, termasuk `masuk`, `daftar`, `setuju`, dan `coba` tanpa akun (pilihan `--lebar`, `--tema`, `--bahasa`, `--teks`, `--penuh`; `Simplo:=12345` mengisi kolom) dan menggabungkannya menjadi satu gambar.

`tests/index.html` juga bisa dibuka langsung di browser melalui server lokal.

## Peta kode

> **Jangan membaca tabel ini dari atas.** `node alat/cari.mjs <kata>` menampilkan baris yang cocok, nomor baris fungsinya, dan teks layarnya;
> lalu baca bagian itu saja (`sed -n 'a,bp'`). Jangan membaca utuh `js/kamus.js` dan `js/riwayat*.js` (ribuan baris).
> Fitur yang jarang dipakai ada di `js/fitur-*.js` dan dimuat saat dibuka pertama kali lewat `fitur(nama)` di muat.js, yang hanya
> menyimpan pembungkus tipis bernama sama (`export function renderSetelan(...a) { return fitur('setelan').then(...) }`).
> Setiap berkas dibuka dengan satu kalimat isinya: `head -1 js/*.js | cut -c1-200`. `js/app.js` hanya menyalakan aplikasi;
> kode baru ditaruh di modul yang isinya paling dekat, bukan di sana.

Tanpa proses build dan tanpa pustaka luar (kecuali Firebase dari gstatic): modul ES biasa. CSP melarang skrip dan gaya (`style=""`, `<style>`) di dalam HTML: pakai kelas CSS, atau `data-css` (js/gaya.js) untuk angka yang berubah-ubah.

### Alur halaman

`boot()` → `bootAkun()` → `renderLogin` / `renderVerifikasi` / `renderWajibPin` / `renderOnboarding` → `lanjutApp()` → `go('hitung')`. Akun Umum melewati PIN dan onboarding.
Keadaan aplikasi ada di objek `S` (`S.tab`, `S.view`, `S.dataTab`, `S.settings`, `S.sounding`, `S.laporan`, `S.lap`, …).
Lima menu di `urutTab()`: **hitung** (Sounding) **· draft · data · panduan · setelan** (akun Umum tanpa `data`), dipindah lewat `go(tab)`. Layar penuh di atas menu memakai `S.view` (`'lap'` = form BA).

| Yang ingin diubah | Letaknya |
|---|---|
| Pasang aplikasi (ajakan, langkah per perangkat, browser selain Chrome, lembar kemajuan sampai selesai) | pasang.js `htmlChipPasang`, `htmlLangkahPasang`, `browserLain`, `tautanChrome`, `pantauPemasangan`; lembarnya fitur-periksa.js `bukaPetunjukPasang`, `bukaBukanChrome`, `bukaKemajuanPasang`; gaya `.ps` di css/data.css |
| Bahasa dan tema awal akun baru (Indonesia, terang; sekali per akun di tiap perangkat) | sesi.js `pasangBawaan`, dipanggil `masukAkun` |
| Kalkulator | hitung.js `renderHitung`; hitung-hasil.js `updateCalc`; lembar simpan di fitur-simpan.js `bukaSimpanSounding`, `simpanSounding`; rumus di calc.js |
| Tangki kapal (ballast, bahan bakar, muatan) | `input.objek === 'kapal'` + `koreksiTrim`; hitung-html.js `htmlDataTangki`; hitung-hasil.js `tulisBacaan`; calc.js; reports.js; tautan.js (unsur ke-15 QR). Tidak ikut Laporan BA: dilewati fitur-ba.js `opsiSounding`, fitur-master.js `barisSoundingTangki`, bantuan.js `cariPasangan` |
| Bacaan duplo-triplo dan suhu tengah-bawah (selalu tampil, boleh kosong) | hitung.js `renderHitung`; kolom berikutnya `kolomBerikut`; bacaan disisihkan saat berpindah tinggi/ullage `bacaanUkur` |
| Tinggi air di dasar tangki menjadi volume | rumus `volumeAir` di tabel.js; pengisian `airDariTabel`, `isiAirBebas`, `adaAir` di isian-hitung.js; keterangan kolom `tulisAir` di hitung-hasil.js. Yang ikut ke laporan dan QR hanya `airBebas` (liter); `airTinggi` dan `airOto` tinggal di `raw` |
| Ullage, air bebas, minyak bumi (density 15 °C, VCF, BSW) | isian `ukur`, `cairan` di isian.js `newCalc`; isian-hitung.js `calcInput`; hitung.js `renderHitung`; rumus calc.js `lengkapiHasil`; tampilan rumus `isianLain`, `tahapLain` (dipakai PDF, Cek Kode, Hitung); tautan.js (unsur ke-16 QR). Kunci input hanya ditulis bila dipakai |
| Tangki beratap apung (berat atap, density acuan tabel) | rumus calc.js `koreksiAtap`, dipakai `lengkapiHasil`; isian `atapBerat`, `atapTabel`, `atapAcuan` di isian.js `newCalc`, `atapDariTangki`, `atapKeTangki`; tampilan hitung-html.js `htmlAtap`, animasinya viz.js `htmlAtapApung`; tahapnya `tahapLain().atap`; tautan.js (dua angka di ujung unsur ke-16 QR); tersimpan juga di Data Master tangki. Koreksi dikurangkan sesudah faktor koreksi, dan hanya untuk tangki darat |
| Koreksi trim dan heel dari tabel kapal | fitur-trim.js `koreksiKapal`, `bukaTrim`, susunannya `htmlIsi`; gambar kapal yang ikut miring `svgSamping`, `svgBelakang`, `miringkan`; garis di antara dua kolom `letakkan`; gaya `.tg-` di data.css; hasilnya mengisi isian calc.js `koreksiTrim` |
| Tabel koreksi trim tersimpan per tangki kapal | rekaman kapal `trimTangki[nomor]` (ikut setelan); tabel.js `bacaTabelTrim`, `pilihTrim`, `kunciTangki`; tampilannya fitur-trim.js `htmlSimpanan`, `pasangSimpanan`. Di luar tabel tidak ditebak; angka ketikan tidak ditimpa (`simpanan.oto`) |
| Tabel kalibrasi tangki: tempel dari Excel, berkas CSV, pilih kolom volume | tabel-ui.js `bukaTabelTangki`; pembacanya tabel.js `selTempel`, `bacaTempel`, `tebakSatuan`, `barisJanggal` |
| Kapasitas, persen isi, letak lubang ukur, dan salin tangki | kolom `kapasitas`, `letakUkur` dan tombol `data-a="salin"` di fitur-master.js; tampil di hitung-hasil.js `tulisPersenIsi`; hitung-html.js `htmlDataTangki`. Sengaja tidak masuk calc.js, `calcInput`, PDF, dan QR |
| Draft survey (curah padat): kalkulator satu survei | rumus, pengaman isian (`periksaKondisi`, `patah`, `janggal`), isi kode cek: draft.js; kalkulator dan lembar simpan fitur-draft.js `renderDraft`, `bukaDiForm`, `surveiKedua`; gambar kapal: ilustrasi-draft.js; bacaan draft `htmlBacaan`; letak angka draft (jarak ke FP/AP, arah plus/minus): `kolomJarak`, `gambarJarak` di fitur-draft.js dan `svgJarakSarat`, `htmlCariJarak` di ilustrasi-draft.js; simulasi air tenang/berombak di angka draft: simulasi-draft.js; Rincian Pembulatan pembulatan.js `htmlRincianDraft`; akun Umum tanpa Simpan |
| Draft survey: cara baca tabel kapal (arah plus LCF, draft moulded, tabel tongkang tiga angka, tiga density air) | `asalLcf`, `ubahLcf`, `lcfTerbalik`, `qmTabel`, `bolehKosong`, `bacaTabelKapal` di draft.js; isian `isiRho`, `tampilRho`, `isiTabel` di fitur-draft.js; Data Master `MASTER.kapal` di fitur-master.js. `kapal.lunas` (mm) hanya ditulis bila terisi dan ikut ke laporan dan QR; `rho3` tidak ikut |
| Draft survey: bantuan mengisi (catat ombak, LCF dari AP, salin berat, sounding tangki kapal) | lembar `bukaOmbak`, `bukaTangki` di alat-draft.js; hitungan `rataOmbak`, `tangkiKapal`, `kolomTangki`, `jumlahTangki`, `balikLcf` di draft.js; sambungannya `isiLcf`, `catatOmbak`, `lepasSalin`, `tandai`, `surveiLalu` di fitur-draft.js; gambar LCF di tombolnya `svgLcf`, `aturLcf` di ilustrasi-draft.js, di lembar Istilah `GAMBAR` di istilah.js. `lcfAsal`, `lcfAp`, `ombak`, `salin` disimpan di luar `awal` dan `kapal`, jadi tidak ikut ke laporan dan QR |
| Draft survey: bentuk lambung (Kapal biasa ÷ 8, Tongkang kotak ÷ 6) | draft.js `LAMBUNG`, `bobotTengah`, `caraRata`; disimpan sebagai `kapal.bobot` = `4` hanya untuk tongkang kotak, selain itu ÷ 8; pilihannya `htmlLambung`, `tampilLambung` di fitur-draft.js dan `bobot` di fitur-master.js; gambarnya `svgLambung` di ilustrasi-draft.js; ujinya uji-rumus.js |
| Draft survey: rumus tiap angka hasil dan Dasar Perhitungan (ketuk baris Rincian Perhitungan) | lembar `bukaDasar` dan daftar `DASAR` di alat-draft.js; rumusnya `htmlRincianDraft` (parameter `hanya`) di pembulatan.js; baris tabel kapal `barisApit` di draft.js; sambungannya `pasang` dan `tulis` di fitur-draft.js |
| Draft survey: koreksi list (kapal miring ke samping) | rumus dan pengamannya `LIST`, `adaList`, `hitungKondisi` di draft.js; kolomnya `#dsList` di Langkah 3, tampil bila draft tengah berbeda 10 cm atau lebih (`tampakList`, `tampilList` di fitur-draft.js); rinciannya pembulatan.js `koreksiList`. Disimpan sebagai `awal.tpcKi` dan `awal.tpcKa` hanya bila diisi, jadi kode QR dan PDF data lama tidak berubah; ujinya uji-rumus.js |
| Pembaca titik dan koma di bawah kolom angka, tombol ± | angka.js `bacakan`, dipanggil layar.js untuk setiap isian ber-`inputmode="decimal"`, jadi kolom baru tidak perlu didaftarkan; tombolnya lembar.js `TOMBOL_TANDA`. Kolom yang boleh minus tetap `decimal`, bukan `text` |
| Gambar tangki dan kapal menurut isian (PDF, Contoh Laporan Jadi, Cek Kode, form Laporan BA, form Draft Survey) | satu susunan di gambar-laporan.js: `adeganTangki` (ullage, meja ukur, air bebas, BSW, atap apung, koreksi trim), `keadaanKapal` dan `adeganKapal` (trim, list, hogging/sagging, ballast, air tawar, bahan bakar, pelat dasar, AP/FP), lalu `kePdf` (diam) atau `keSvg` (bergerak); untuk layar gambar-layar.js `tangkiBesar`, `tangkiKeluar`, `kapalBesar`; gaya `.gbr` di app.css. Hanya ilustrasi, tidak memengaruhi hitungan. Halaman Laporan BA sengaja tanpa gambar |
| Uji peka (bila bacaan meleset 1 mm, 1 °C, atau draft 1 cm) | calc.js `ujiPeka`, tampil di hitung-hasil.js `tulisPeka` (`#peka`); draft.js `pekaDraft`, tampil di fitur-draft.js `tulis` (`#dsPeka`); kotaknya lembar.js `htmlAndai`. Tidak disimpan dan tidak dicetak |
| Draft survey: konstanta dibandingkan dengan laporan sebelumnya | draft.js `konstantaLalu`; tampil di fitur-lapdraft.js `bukaForm` |
| Draft survey: hasil survei dan laporan (dua survei kapal yang sama) | fitur-lapdraft.js `daftar`, `bukaLaporanBaru`, `segarkanLaporan`, `cetakDraft`, `cetakSurvei` (satu survei); PDF reports-draft.js `pdfDraft`, `pdfSurvei`; tabel laptop fitur-tabel.js; rekap fitur-rekap.js `rekapDraft`; ekspor fitur-ekspor.js; halaman QR lihat.js `tampilkanDraft`, `tampilkanSurvei`; isi kode cek draft.js `jsonDraft`, `jsonSurvei` |
| Draft survey: survei antara dan Muatan Sementara (perkembangan di tengah muat atau bongkar, hanya layar) | fitur-antara.js `bukaAntara`, hitungan `rangkaian` (survei satu kegiatan) dan `muatanSementara` (rumus laporan yang sama); penandanya `KONDISI`, `kondisiSurvei` di draft.js; tombolnya `antaraV` di fitur-lapdraft.js dan fitur-tabel.js. Survei antara tidak bisa dipilih untuk laporan (`bisaLaporan`) |
| Draft survey: penyimpanan | koleksi `draft`: laporan, dan survei tunggal bertanda `tunggal: true`; dipisah menjadi `S.draft` dan `S.survei` di data.js `muatDraft`; bentuk lama dipecah `pecahDraftLama`; akun Umum atau aturan server lama hanya di perangkat: data.js `draftLokal`, sync.js `draftDitolak` |
| Data kapal dan tabel hidrostatiknya | Data Master `kapal` (tersimpan di setelan, sync.js `KUNCI_SETELAN_SINKRON`); fitur-master.js; draft.js `bacaTabelKapal`, `interpolasiTabel`, peringatan displacement tidak cocok dengan TPC `tidakCocokTpc` |
| Bagian menu Laporan (Sounding, Draft Survey, Data Master) | laporan.js `BAGIAN`, `renderSubData`; dua baris: `#segData`, `#segSub` |
| Gaya (CSS) | css/app.css dimuat di awal; css/data.css (lembar dan layar fitur-*.js), css/panduan.css, dan css/lihat.css (Cek Kode) dimuat saat dibutuhkan lewat muat.js `gaya`, `GAYA`. Kelas yang juga dipakai layar awal taruh di app.css |
| Contoh laporan (data fiktif, tidak disimpan) | contoh-sounding.js `dataContoh` (satu contoh untuk tiap jenis isian); kode ceknya contoh-kode.js `KODE_CONTOH`; lembar, kartu, dan gambarnya fitur-contoh.js `gambarBesar`; tombolnya di daftar kosong: laporan.js `sisipContoh`; draft survey: contoh-draft.js `LAPORAN_CONTOH`, `SURVEI_CONTOH`, Cek Kode-nya lihat.js `tampilkanContoh`; lembarnya `bukaContohLaporan` (Panduan, dan tombol di bawah hasil kedua kalkulator: muat.js `htmlTombolContoh`); PDF bertanda lewat opsi `contoh` di reports.js |
| Menu bawah HP: ikon dan nama menu | index.html `#tabbar`; gaya `.tabbar` dan `.nav-teks` di css/app.css; huruf nama menu font/jakarta-600.woff2 (hanya huruf Latin, lisensi font/OFL.txt) |
| Tombol tambah di Laporan dan Data Master (Sounding Baru, Buat Laporan BA, Tambah …) | layar.js `pasangFab`; gaya `.fab` di css/app.css (HP: baris di atas menu bawah, hilang saat digulir ke bawah lewat kelas `turun`) dan css/laptop.css (kanan atas) |
| Tampilan Kalkulator: lengkap, ringkas (bawaan HP), polos (tanpa petunjuk dan gambar) | hitung-langkah.js `aturTampilan`, `kelasTampilan`; pilihannya di baris Lengkap / Ringkas / Polos (HP, `htmlAlat` di hitung-html.js), tombol Tampilan (laptop, fitur-periksa.js `bukaTampilan`) dan Setelan; `S.settings.kalkRingkas`, `kalkRingkasLaptop`, `kalkPolos` → kelas `main.ringkas`, `main.polos`; teks petunjuk baru di Kalkulator di hitung-html.js diberi kelas `petunjuk` (atau `hint`), gambar baru `k3`, agar ikut tersembunyi; tombol `.bantu` yang harus selalu tampil diberi kelas `tetap` |
| Kalimat putih di bawah Lengkap / Ringkas / Polos dan baris biru di Ringkas (HP) | hitung-html.js `KET_PILIHAN`, `htmlKetTampil`, `htmlSingkat`; yang tampil diatur kelas `main` di app.css (`.lk-ket`, `.lk-singkat`) |
| Tombol "?" di kolom Kalkulator: penjelasan panjang atau istilah | bantuan.js `BANTUAN`, hitung-html.js `tombolBantu`, `tombolIstilah`, `ISTILAH_KOLOM` (Sounding), fitur-draft.js `BANTU` (Draft Survey); kolom baru yang ada istilahnya didaftarkan di sini |
| Tombol Lipat / Buka di atas Kalkulator (HP) | hitung-langkah.js `tandaiLipat`, hitung.js `lipatSemua`, fitur-draft.js `aturLangkah` |
| Menu samping laptop dikecilkan (tombol di dekat logo, Alt+0) | layar.js `aturMenu`, `lipatMenu`; css/laptop.css kelas `menu-kecil`; diingat di localStorage `menuKecil` |
| Kepanjangan singkatan di Istilah dan tombol "?" | singkatan.js: daftar singkatan, dikenali sendiri dari teksnya (`cariSingkatan`, `htmlSingkatan`) |
| Latihan: gambar angka draft (tanda meter, kaca pembesar per cm) dan penjelasan bergerak di tabel hidrostatik | angka-draft.js `svgAngkaDraft`; alur-tabel.js `langkahAlur`, `pasangAlur`, datanya `alur` di paket-soal.js |
| Kartu & daftar Sounding / Laporan BA | laporan.js `kartuBertahap` (40 kartu sekali gambar), `renderData`, `renderIsiData`, `renderList`, `htmlKode`, `ukurSounding` |
| Tampilan laptop: menu samping, dua kolom, pintasan keyboard | css/laptop.css; inti.js `laptop`; layar.js `tempatHasil`, `tulisNav`. Elemen khusus laptop berkelas `khusus-laptop`. Isian sebaris mulai lebar 1360 (kelas `min-1360`, js/lebar.js); di bawahnya dua kolom agar angkanya tidak terpotong |
| Tampilan laptop: tabel Laporan dan panel rincian | fitur-tabel.js `tulisTabel`, `KOLOM` |
| Tampilan laptop: menu Belajar (Panduan, Istilah, Latihan) | css/laptop.css, css/panduan.css. Asisten jadi panel tetap di kanan (`#isiPanduan` memakai `display: contents`); kotak cari sebaris dengan pilihan Panduan/Istilah/Latihan (`--seg`); menu Latihan empat kolom (`.lat-mode`) |
| Tampilan laptop: Setelan | css/laptop.css; pilihan bagian di atas kolom kiri, kotak cari di atas kolom kanan. Dua kolom kartunya diseimbangkan browser, jadi urutan kartu di fitur-setelan.js menentukan pembagiannya |
| Gambar tangki 3D dan contoh membaca tabel kalibrasi (Sounding) | viz.js `svgTangki` (darat dan kapal; mode tinggi cairan atau ullage lewat `d.ullage`; air bebas, BSW, atap apung, dan tangki kapal yang miring), `htmlTabelKalibrasi`, `panelTabel`, `pasangPutar` (dipakai juga gambar kapal); dipasang di hitung-hasil.js `updateCalc`; gaya `.vz-`, `.il-`, `.k3` di app.css |
| Tanda kuning di hasil pencarian | sorot.js: beri kotak carinya `data-sorot="pemilih hasilnya"` (`data-cara` untuk cara mencocokkan khusus); isian yang cocok tetapi tidak tampil di kartu: laporan.js `barisCocok` |
| Video tutorial di Panduan | video.js (`VIDEO`: judul, durasi, bab, tautan `yt` (satu video atau playlist), ukuran `mb`); kartunya membuka pemutar YouTube di aplikasi (`bukaYoutube`, iframe youtube-nocookie.com, butuh `frame-src` di CSP index.html), versi HP/Laptop mengikuti perangkat (id laptop berakhiran `-web`, `semua`: di keduanya); berkas di `video/` (H.264, HP 1080p, laptop 1440p), sampul di `img/video-*.jpg`; gaya `.pd-video`, `.pd-yt` di panduan.css |
| Simpan video untuk offline dan pemutarnya | video-simpan.js (Cache Storage `smarts-video`, tidak ikut terhapus saat versi baru); tombolnya di pemutar (video.js `tombolSimpan`); pemutar simpanan `bukaSimpanan` (kecepatan `LAJU`; layar penuh sendiri di Android `aturPenuh`, `.pd-layar.penuh`, karena layar penuh Chrome selalu menampilkan pesannya sendiri); gaya `.pd-putar`, `.pd-bab` di panduan.css |
| Kotak cari di Panduan | fitur-panduan.js `htmlCari`, `pasangCari`; istilahnya dari istilah.js `cariKataIstilah` |
| Kotak cari di Setelan | fitur-setelan.js `TUJUAN` (tambah baris bila ada menu baru), `pasangCari` |
| Survei satu pertanyaan | laporan.js `perluSurvei`; fitur-info.js `tawarkanSurvei` |
| Bandingkan Jumlah: hasil ukur dengan jumlah dokumen atau tangki kapal (hanya layar) | fitur-banding.js `bukaBanding`, rumus `selisih`, `bacaJumlah`, `usulTangki`, `muatanTangki`; tombolnya `bandingL` di laporan.js dan `bandingD` di fitur-lapdraft.js, di laptop fitur-tabel.js. Jumlah dokumen di `settings.banding` perangkat ini, tidak masuk rekaman laporan, PDF, atau QR |
| Rekap Tangki Kapal: semua tangki satu kapal dijumlahkan dalam satu lembar, bisa dicetak | fitur-kapal.js `bukaRekapKapal`, hitungan `pilihTangki` (satu per tangki, paling jauh enam jam dari sounding acuan) dan `rekapKapal`; PDF reports-kapal.js `pdfRekapKapal`, tanpa QR dan tidak disimpan; tombolnya `rekapS` di laporan.js dan fitur-tabel.js |
| Rekap bulanan per tangki / perusahaan (tombol di Sounding dan Laporan BA) + Excel | fitur-rekap.js `bukaRekap(jenis)`, `JENIS`; Laporan BA: `rekapBulanan`, menurut `tglBaPfp`; Sounding: `rekapSounding`, massa sengaja tidak dijumlahkan |
| Saringan tanggal di Laporan dan Ekspor ke Excel, kalender rentangnya | laporan.js `SARING`, `htmlSaring`, `pasangSaring`; kalendernya fitur-kalender.js `bukaKalender`, `pilihTgl`; batasnya util.js `batasTgl`; gaya `.saring` di app.css, `.kal-` di data.css. Isian satu waktu (Waktu Sounding, Tanggal BA): waktu.js `sambungWaktu` memasang tombolnya otomatis pada setiap `<input class="input" type="date">` atau `datetime-local`, lembarnya fitur-kalender.js `bukaWaktu` |
| Ekspor ke Excel (pilih data dan tanggal) | fitur-ekspor.js `bukaEkspor`, `lembarEkspor`; penulis .xlsx di xlsx.js `unduhExcel` |
| Data Master (petugas, tangki, perusahaan, pengguna jasa) | fitur-master.js `renderMaster`, `formMaster` (tampil di menu Laporan) |
| Contoh jenis barang & bentuk fisik otomatis | contoh-barang.js `CONTOH_BARANG`, `bukaContohBarang`, `bentukBarang`, `bentukOtomatis` |
| Pengguna jasa/saksi 1 yang menyusul (sounding boleh disimpan tanpa itu, wajib di Laporan BA) | fitur-simpan.js `bukaSimpanSounding`, `dipakaiBa`; fitur-ba.js `soundingTanpaPJ`, `tulisSaksi1`, `simpanLaporan`; samakan.js `salinPJ` |
| Form Laporan BA, draf, dasar dokumen 3D/PEB/PIB, penyamaan salinan data (otomatis bila belum dicetak: `segarkanSalinan`; ditanya dulu bila sudah) | fitur-ba.js `bukaLapForm`, `renderLapForm`, `renderPairs`, `gantiDasarDokumen`, `simpanLaporan`, `sinkronBa`, `sinkronSounding`; perbandingan dan rencananya samakan.js `rencanaSounding`, `rencanaBa`, `bedaDataMaster` |
| Pengambilan Contoh (rencana dan catatan pengambilan contoh, PER-24/BC/2024) | fitur-lembar.js `bukaLembarContoh`; hitungannya sampling.js `rencanaContoh`, `jumlahContohDari`; disimpan di kolom `contoh` rekaman sounding (tanpa mengubah `updatedAt`, tidak ikut PDF dan QR; dilewati samakan.js `ABAI_SINKRON`); tombolnya di kartu sounding, panel laptop, dan fitur-simpan.js `langkahSetelahSimpan`; di form BA: `htmlLembarBa`, fitur-ba.js `isiJumlahContoh` |
| Nomor BA | fitur-ba.js `penomoranBaru`; dokumen.js `nomorBerikut`, `catatNomor`; kode kantor di seed.js |
| PDF & nama file PDF | reports.js `pdfLaporanHitung` (mencoba 4 tingkat kerapatan sampai muat **satu halaman**), `pdfLaporanBa`, `namaBa`, `namaFile`; dibuka lewat cetak.js `cetakSounding`, `cetakLaporan`, `tampilkanPdf` |
| Pratinjau tautan (WhatsApp), nama pembuat | index.html `og:title`, `og:description`, `og:image` (gambar icons/pratinjau.jpg, 1200 × 630; beri nama baru bila diganti karena WhatsApp menyimpannya); nama pembuat di Setelan: fitur-setelan.js `tentang-oleh` |
| Alamat web, ajakan pindah alamat, dasar tautan QR | alamat.json (jadwalnya); alamat.js `ALAMAT_TETAP`, `SITUS`, `aturanPindah`, `dasarTautan`; tunda.js `ajakPindah`; lembarnya fitur-periksa.js `bukaAjakanPindah`. Domain baru juga didaftarkan di Firebase, API key, dan reCAPTCHA (FIREBASE.md) |
| Kode cek, QR, halaman verifikasi | tautan.js (`jsonBa` dkk. menentukan sidik; **kunci baru hanya ditulis bila terisi** agar QR lama tetap sah), lihat.js, cetak.js `siapkanVerifikasi`; NIP/NPWP disamarkan tautan.js `samarkan` sebelum terbit, sidik tetap dari data lengkap |
| Menu Belajar, bagian Panduan (isi dan gambar alur) | fitur-panduan.js `renderPanduan`, `bukaPanduan`; isi di panduan.js: topik dan urutannya di `GRUP`, `bukaBagian` membuka satu bagian, gambar alur `ALUR`, `balok`, alur perbaikan `htmlPerbaikan`, simulasi tangki `htmlSimulasi` |
| Asisten SMARTS (tanya-jawab di Panduan) | asisten.js `KB`, `SINONIM`, `dekat` |
| Istilah | isi di isi-istilah.js (`ISTILAH`, `KATEGORI`: 9 kelompok, antara lain `draft` Draft Survey, `buku` kolom buku kapal, `kapal` bagian kapal; mutu digabung ke `barang`); id dan tautannya harus sama di isi-istilah-en.js dan isi-istilah-zh.js. Tampilan di istilah.js: `TERKAIT`, tandai-istilah.js `tandaiIstilah` = istilah yang bisa diketuk di teks Panduan |
| Latihan: soal dan hitungan sounding | latihan.js (`SOAL_HITUNG`, `HITUNGAN`, `MODE`); soal.js (`SOAL`); terjemahannya latihan-bahasa.js, **urutannya sama** dengan `SOAL` |
| Latihan: draft survey (pilihan Draft Survey dan Campuran) | soal-draft.js `SOAL_DRAFT`, `SOAL_HITUNG_DRAFT`, `HITUNGAN_DRAFT`, `KALIMAT_DRAFT`; tiga bahasa di berkas itu, jawaban hitungan selalu positif |
| Latihan: permainan | permainan.js `PERMAINAN`, `mainkan`; soal draft, ombak, dan hidrometer di main-draft.js; titik sampling di main-titik.js `TITIK`; tabel Buku Kapal dari buku-kapal.js. Tiga bahasa di berkas masing-masing |
| Panduan: peragaan bergerak dan simulasi geser | simulasi-panduan.js `LANGKAH` (`htmlLangkah`), `GESER` (`htmlGeser`); contoh tabel hidrostatik beberapa gaya buku-kapal.js `BUKU`, `KOLOM`; gaya `.sp`, `.gs`, `.bk` di panduan.css |
| Latihan: Paket lengkap (kasus sounding dan draft survey dari awal sampai akhir) | soal di paket-soal.js (`KASUS_SOUNDING`, `KASUS_DRAFT`; opsi tiap kasus dijelaskan di komentar di atas daftarnya; `buatPaket`); tampilan dan penilaian di paket.js (`bukaPaket`, `nilaiUjian`); tiga bahasa di kedua berkas itu |
| Peraturan rujukan (Setelan › Info, Panduan 8) | peraturan.js (`PERATURAN`, `DIPERIKSA`, `pasangPeraturan` = kotak cari): cek tautan & status sebelum mengubahnya; salinan PDF di `peraturan/` |
| Pilih kantor, bilah A–Z | pilihan.js `htmlPilihKantor`, `bukaPilihKantor`; abjad.js |
| Density & keterangan kolom rawan | isian-hitung.js `calcInput`; hitung-hasil.js `tulisBacaan`; bantuan.js `koreksiDensity` |
| Tanda angka tabel masih dari baris lama atau tangki lama (tinggi cairan atau tangki berganti sesudah angkanya diketik) | isian-hitung.js `catatBaris`, `lengkapiBaris`, `lepasTabelTangki`, `tandaBaris`; ditulis hitung-hasil.js `tulisBacaan`, `peringatkanTabelLama`; tabel.js `barisKolom`, `kolomBarisLama`, `barisDariSounding` |
| Kunci data akun lama | fitur-kunci.js `formKunciLama`; sync.js `bisaDikunci`, `kunciAkunLama`, `kunciSisa`, `cekSisa`; ditawarkan sesi.js `tawarkanKunci` dan fitur-setelan.js `btnKunciData`; aturan `terkunci`, `bolehTerbaca` di firestore.rules |
| Kunci data & kode pemulihan (akun Pegawai) | kunci.js (bungkus, `kodeBaru`, `bantuKode`, isi rekaman, file cadangan), daftar katanya kata-pulih.js; sync.js `siapkanKunci`, `buatKunci`, `siapkanBungkusBaru`, `tulisIsi`, `isiBaca`, `kosongkanAkun`; fitur-kunci.js `renderKunci`, `renderKodeAwal`, `formKodeBaru`; sambungan.js `mulaiSinkron`; sesi.js `ingatkanKode`; aturan `meta/kunci` di firestore.rules; batasnya di KEAMANAN.md |
| Keluar akun | sesi.js `keluarAkun`, `bersihkanPerangkat`; data.js `isianBelumDisimpan` (peringatan isian Draft Survey); sync.js `keluar`, `bersihkanCache` |
| Bantuan "?" & Persiapan Lapangan (tombol Siapkan) | bantuan.js `BANTUAN`, `PERIKSA` |
| Setelan, Info, Periksa Pembaruan | fitur-setelan.js `renderSetelan`, `htmlProfil`; pembaruan.js `pasangCekUpdate`, `versiSW` (nomor versi baru), `daftarSW` |
| Bagikan data ke rekan (Data Master, hasil ukur, laporan) dan Terima Data | bagi.js `susunPaket` (data pengikut), `periksaPaket`, `cocokkan` (supaya tidak ganda); layarnya fitur-bagi.js `bukaBagi`, `bukaTerima`; pilihan PDF atau data: cetak.js `pilihBentuk`; kunci kode kunci.js `kunciKode`; server sync.js `simpanKiriman`, `ambilKiriman`, aturan `kiriman` di firestore.rules; tautan `#terima=` sesi.js `bukaKiriman`. Rekaman kiriman bertanda `diterima`, kode ceknya `verifikasi.lain` |
| Bagikan SMARTS (QR, lembar bagikan HP, WhatsApp dll.) | fitur-info.js `bukaBagikan`, `TUJUAN_BAGIKAN`; alamat yang dibagikan: alamat.js `alamatBagikan` |
| Riwayat Pembaruan, Masukan & Lapor Bug | fitur-info.js `bukaRiwayat`, `bukaMasukan` |
| PIN, sidik jari (setelannya diingat per akun saat keluar: data.js `ingatKunci`, `pulihkanKunci`), ganti/reset password, Perangkat & Sesi | fitur-akun.js `formPin`, `aturBiometrik`, `formGantiPassword`, `formResetPassword`, `formPerangkat` |
| Jenis akun Pegawai / Umum | inti.js `umum()` (bagian yang disembunyikan); layar.js `urutTab`; fitur-masuk.js `KARTU_JENIS`, `cekJenis`; penegaknya `pegawai()` di firestore.rules; sync.js `emailDinas`, `mulai` |
| Mode coba tanpa akun (tombol di halaman Masuk, layar pembuka, bilah di atas isi, kartu ajakan) | fitur-coba.js `mulaiCoba`, `renderCoba`, `buka`; sesi.js `KUNCI_COBA`, `buangSisaCoba` (isian percobaan dibuang sebelum akun masuk), `cekBisaCoba` (tidak ditawarkan bila perangkat menyimpan data akun); `S.coba` membuat `umum()` bernilai benar; kartu di Setelan: fitur-setelan.js `htmlProfil`; kartu ajakan daftar: hitung-html.js `htmlHasil`, fitur-draft.js; gaya `.bilah-coba`, `.ajak-pegawai` |
| Gambar kapal yang bisa dimuati (mode coba; Panduan, Apa itu draft survey?) | kapal-muat.js; gaya `.km` di data.css |
| Pemandangan laut di halaman Masuk dan Daftar (kapal, tangki, ombak) | gambar-masuk.js; gaya `.gm` dan `.login-*` di app.css, susunan laptop di laptop.css; warna bilah status HP: layar.js `warnaBilah` |
| Login Google (khusus Umum) | sync.js `masukGoogle` (menolak email dinas), `konfirmasiAkun`; fitur-masuk.js `mulaiGoogle`, `saranGoogle`; butuh `apis.google.com` & `frame-src` di CSP index.html |
| Verifikasi email & lupa password (kode) | fitur-masuk.js `renderVerifikasi`; fitur-akun.js `formResetPassword`; server functions/index.js |
| Kata yang bisa diketuk menuju menu lain (mis. "ganti password" di Perangkat & Sesi) | muat.js `ke`, `bukaTujuan`; tujuannya di fitur-setelan.js `TUJUAN`, `menuju`; tombol "Buka di Setelan ›" memakai atribut `data-tuju` (panduan.js, asisten.js); gaya `[data-tuju]`, `.ke-tombol` |
| Login, persetujuan, onboarding, disclaimer | fitur-masuk.js `renderLogin` (`login-coba`, `login-kaki`), `htmlFormAuth`, `renderSetujuUlang`, `renderOnboarding`; setuju.js `bukaKebijakan`, `cariSetuju`, `catatSetuju`, `kabarKebijakan`; teks di kebijakan.js, versinya di kebijakan-versi.js (naikkan `VERSI_KEBIJAKAN` bila isinya berubah; `VERSI_WAJIB` hanya bila perlu disetujui ulang) |
| Halaman web Kebijakan Privasi & cara hapus akun (umum, tanpa akun; tautan di Setelan › Info) | privasi.html (langkah serta daftar yang dihapus dan yang tetap ada; samakan bila `hapusAkun` di sync.js atau `bersihkanEmailDinas` di functions berubah), privasi.js; kebijakannya dari kebijakan.js |
| Halaman kirim video draft untuk DraftVision (`smarts.run/kirim`, umum, tanpa akun) | kirim.html, css/kirim.css, js/kirim.js `kirimSatu` (unggah per potongan), `SEBAB` (pesan penolakan); kartu ajakannya di bawah Draft Survey: ilustrasi-draft.js `htmlAjakVideo`; alamat pendeknya di firebase.json; penerimanya Apps Script di Google Drive pemilik, lihat OPERASIONAL.md |
| DraftVision Beta: baca draft dari video (`draftvision.html`) | js/draftvision/: layar.js (alur kirim, tandai, hasil), kirim-bacaan.js; gaya css/draftvision.css; kartu di Draft Survey: ilustrasi-draft.js `kartuVideo`; tautan "Baca dari video" di Bacaan Draft dan lembar Catat Ombak: `pintuVideo` (hanya beta tester); dibuka di atas aplikasi lewat lembar.js `bukaLihat`, jadi aplikasinya tidak dimuat ulang; bacaan tersimpan di Laporan › Draft Survey › Draft Video: fitur-bacaan.js, gambar untuk dibagikan beta-bacaan.js. |
| Kode pembaca DraftVision (tidak ada di repo) | server `kodeDraftvision/{sidik}`, hanya untuk beta tester aktif (firestore.rules); diambil sync.js `bacaKodeBaca`, dicocokkan beta.js `SIDIK_BACA`; diunggah `node alat/kode-draftvision.mjs`; tiruannya untuk uji: tests/pembaca-tiruan.js |
| Beta tester DraftVision: gerbang, sambutan, dan kartu ber-QR | beta.js, beta-tanda.js `periksaBeta` (server `betaTester/{email}`), beta-kartu.js `gambarKartu`, lihat.js `tampilkanBeta` (cek QR, `kartuBeta/{kode}`; kode tidak dikenal di versi lama: `versiBaru`); email minta ikut menguji: beta-tanda.js `suratIkutBeta`; menambah atau mencabut penguji: `node alat/beta.mjs`, lihat FIREBASE.md |
| Identitas akun (nama & NIP terkunci) | identitas.js; data.js `terapkanIdentitas`, `kunciIdentitas`; sambungan.js `terimaIdentitas`, `periksaData`, `tanyaIdentitas`; layar Data Petugas fitur-masuk.js `renderOnboarding`; inti.js `milikAkun`; server `meta/identitas` |
| Sinkronisasi & data tertunda | sync.js (versi terbaru menang menurut `_ubah`; waktunya selalu dari `waktuUbah` di db.js, bukan `Date.now()` langsung); dokumen.js `prosesServer`; tunda.js `dataTertunda`, `renderSinkronBar` |
| Nama & kode kantor | seed.js `KANTOR_AWAL`, `namaUnit` (pola: daerah · jenis kantor) |
| Pop-up, pesan singkat | lembar.js `sheet`, `confirmBox`, `toast`; fokus & `inert` di `aturInert` |
| Hapus akun | fitur-setelan.js `formHapusAkun` |
| Cadangan & pemulihan | db.js `exportAll`, `periksaCadangan`, `importAll` (satu transaksi); fitur-setelan.js `buatCadangan`, `unduhCadangan`, `tanyaPulihkan`; Draft Video (angka, Excel, video): cadangan-video.js `pilihanCadangan`, `pulihkanBacaan`; password file: fitur-kunci.js `kunciCadangan`, `bukaCadangan` |
| Galat tak terduga | galat.js `tangkapGalat`, `galatTerakhir`, `kirimGalat`; server `laporGalat` (functions/index.js); ikut di `infoTeknis` (fitur-info.js) |
| Transisi, geser menu, tombol Kembali | gerak.js; layar.js `animasiMasuk`, `pilihSeg`; lembar.js `lembarPergi` |

### Aturan yang mudah terlewat

- **Teks layar baru wajib ditambah ke `js/kamus.js`** (`[Indonesia, Inggris, Mandarin]`, sama persis dengan teks di layar; `&` ditulis `&amp;` hanya pada baris bertag).
  Elemen ber-`data-tetap` tidak lewat kamus: data pengguna tetap apa adanya, sedangkan Istilah dan Latihan punya berkas terjemahan sendiri.
- **Lebar layar memakai kelas** `maks-420`, `min-520`, `tinggi-840`, … pada `<html>` (lebar.js), bukan media query.
- **Tombol Kembali**: kedalaman riwayat = jumlah pop-up + `S.view` + (menu bukan Hitung). Lapisan baru cukup memakai `sheet()` atau `S.view`; `sinkronKembali()` mengurus sisanya.
- **Tinggi layar di CSS**: pakai `var(--tinggi-layar, 100vh)`, jangan `100vh` saja; pada "Situs desktop" satuan `vh` membesar ±2,6 kali dan menyisakan ruang kosong.
- Berkas JS baru harus masuk `ASSETS` di `sw.js`; yang diimpor app.js atau fitur-masuk.js juga masuk `modulepreload` di index.html (keduanya diperiksa `tests/cek-modul.mjs`).
- `hitung*.js` dan `laporan.js` jangan diimpor langsung oleh modul yang dimuat di awal; pakai `renderHitung`, `renderData`, `gambarUlangDaftar` dari muat.js. `isian-hitung.js`, `cetak.js`, dan `kebijakan.js` juga jangan. Bila diimpor langsung, layar Masuk ikut menunggunya.
- Menu lain dimuat di belakang oleh muat.js `siapkanMenu` sesudah pengguna ada di dalam aplikasi, bukan di layar Masuk. Urutan `<head>` index.html (preload, modul, laptop.css, lalu skrip) menentukan cepatnya layar pertama.
- **Label isian**: `<div class="field"><label>Judul</label><input>` disambungkan otomatis (`sambungLabel` di layar.js). Untuk grup radio atau isian dalam pembungkus lain, beri `for`/`aria-label` sendiri.
- **Mengganti gambar ikon aplikasi**: beri nama berkas baru di `icons/` dan di `manifest.webmanifest`, jangan menimpa isinya. Chrome mengenali ikon dari alamatnya; dengan nama yang sama, aplikasi yang sudah dipasang tetap memakai ikon lama.
- Model keamanan dan batasannya ada di `KEAMANAN.md`.

### Menguji

1. `node tests/uji.mjs` (lihat Pengujian), atau `python3 -m http.server 8080` lalu buka `/tests/index.html`.
2. Uji tampilan di ukuran HP (375 × 812), terang dan gelap. Di localhost tersedia `window.__app` untuk melompati login: `__app.lanjutApp()`, `__app.go('data')`, `__app.renderLogin()`, `__app.db.put(…)`.
3. Perubahan tidak tampak? Service worker masih memakai salinan lama: hapus registrasi dan cache-nya, lalu muat ulang.

### Merilis

1. Jalankan `node tests/rilis.mjs` dengan poin dalam tiga bahasa (contohnya di awal berkas itu). Skrip ini menaikkan `APP_VERSION` (js/app.js) dan `VERSION` (sw.js), lalu menambah entri di riwayat.js, riwayat-en.js, dan riwayat-zh.js.
2. Jalankan `node tests/tayang.mjs --berkas <berkas yang berubah>` dengan pesan `vX.Y.Z: ringkasan perubahan` lewat masukan standar. Skrip ini menguji, commit, push ke `main`, menunggu GitHub Actions, lalu menayangkan ke Firebase Hosting.
3. Kembali ke versi lama: lihat OPERASIONAL.md.

## Struktur

```
index.html            kerangka aplikasi
manifest.webmanifest  manifest PWA
sw.js                 service worker (cache offline)
css/app.css           tampilan (terang/gelap)
css/laptop.css        tampilan laptop, 1024px ke atas
js/app.js             menyalakan aplikasi dan nomor versinya; isinya di modul-modul di bawah ini
js/inti.js            keadaan aplikasi (`S`) dan pembantu kecil yang dipakai semua layar
js/ikon.js            ikon garis (SVG)
js/data.js            membaca dan menulis data, setelan, dan identitas di perangkat
js/muat.js            pemuat fitur-*.js dan gayanya, serta menu yang menyusul sesudah layar pertama (`MENU`: hitung.js, laporan.js)
js/layar.js           kerangka layar: bilah atas, menu, tema, perpindahan layar, bahasa
js/lembar.js          lembar bawah, pesan singkat, dan pertanyaan sebelum bertindak
js/pilihan.js         pilihan di formulir: kantor, cuaca, zona waktu, pengganti `select`
js/isian.js           isian kalkulator Sounding: bentuk awal, draf, pilihan orang
js/isian-hitung.js    isian Sounding yang menyangkut hitungan: masukan untuk calc.js, hasil terakhir, asal angka tabel
js/hitung.js          menu Sounding: menggambar dan memasang tombolnya
js/hitung-html.js     menu Sounding: HTML tiap langkah dan kotak hasil
js/hitung-hasil.js    menu Sounding: hitung ulang, keterangan kolom, peringatan, rincian
js/hitung-langkah.js  menu Sounding: langkah yang dilipat, tampilan ringkas, kolom berikutnya
js/fitur-banding.js   Bandingkan Jumlah di Laporan BA dan Laporan Berat Muatan (dimuat saat dibutuhkan)
js/fitur-antara.js    Muatan Sementara dari survei antara (dimuat saat dibutuhkan)
js/fitur-kapal.js     Rekap Tangki Kapal (dimuat saat dibutuhkan)
js/reports-kapal.js   PDF Rekap Tangki Kapal
js/laporan.js         menu Laporan: pencarian, saringan, daftar Sounding dan Laporan BA
js/dokumen.js         nomor BA, draf Laporan BA, antrean status QR
js/cetak.js           pencetakan PDF dan kode cek dokumen
js/waktu.js           tombol isian tanggal dan waktu, pengganti pemilih bawaan perangkat
js/kalender-waktu.js  isi kalender tanggal dan jam, dipakai aplikasi dan halaman DraftVision
js/pilih-nama.js      nama kapal dan perusahaan: diketik, dipilih dari daftar, atau ditambah baru; dipasang `pasangNama` di pilihan.js
js/tunda.js           tanda dan pengingat data yang belum sinkron
js/layar-pin.js       PIN, sidik jari, dan layar terkunci
js/setuju.js          lembar dan catatan persetujuan ketentuan
js/sambungan.js       sambungan ke server dan lencana Online
js/sesi.js            masuk, membuka aplikasi, dan keluar akun
js/pembaruan.js       service worker dan pemeriksaan versi baru
js/galat.js           pencatatan galat tak terduga
js/fitur-*.js         fitur yang dimuat saat dibuka: masuk (login/onboarding), coba (tanpa akun), akun, setelan, info, panduan, master, ba, rekap, ekspor, contoh, tabel, draft (kalkulator), lapdraft (survei dan laporan)
js/calc.js            perhitungan sounding
js/angka.js           pembaca angka di bawah kolom isian (titik ribuan dan koma desimal)
js/tabel.js           tabel kalibrasi tangki: baca, tulis, tempel, dan periksa barisnya
js/tabel-ui.js        lembar Tabel Kalibrasi per tangki di Data Master
js/util.js            pembulatan, format angka/tanggal, NIP/NPWP, terbilang
js/reports.js         tata letak 3 dokumen PDF
js/draft.js           rumus dan pengaman draft survey
js/banding-survei.js  displacement dibandingkan dengan tabel dan survei lain kapal yang sama
js/banding-tangki.js  angka tabel kalibrasi dibandingkan dengan sounding lain di tangki yang sama
js/isian-salah.js     kolom yang dimaksud peringatan ikut berwarna (merah, kuning)
js/ilustrasi-draft.js gambar kapal, cara membaca angka draft, letaknya di lambung, contoh tabel hidrostatik dan tabel tangki kapal
js/gambar-masuk.js    pemandangan laut di halaman Masuk dan Daftar, dan gambar kapalnya
js/kapal-muat.js      kapal yang bisa dimuati: makin berat, makin dalam (Panduan dan mode coba)
js/alat-draft.js      lembar bantu Draft Survey: pencatat ombak, jumlah sounding tangki kapal, dan dasar perhitungan
js/simulasi-draft.js  simulasi tinggi air di angka draft: digeser sendiri atau berombak
js/contoh-draft.js    laporan berat muatan contoh (fiktif) untuk berbagai keadaan di lapangan
js/contoh-sounding.js sounding dan Laporan BA contoh (fiktif), satu untuk tiap jenis isian
js/contoh-kode.js     kode cek 10 huruf dan angka untuk tiap laporan contoh
js/gambar-laporan.js  gambar tangki dan kapal menurut isian, untuk PDF dan layar
js/gambar-layar.js    gambar kecil dan besar di layar (Contoh Laporan Jadi, Cek Kode, form Laporan BA, form Draft Survey)
js/reports-draft.js   tata letak PDF Laporan Berat Muatan dan Laporan Berat Kapal (satu survei)
js/pdf.js             penulis PDF minimal (tanpa pustaka luar)
js/qr.js              pembuat kode QR
js/lebar.js           kelas lebar layar (tetap benar pada mode "Situs desktop")
js/db.js              penyimpanan IndexedDB + cadangan
js/seed.js            data tetap kantor DJBC (PMK 58/2026) beserta kode unit untuk nomor BA; ubah di sini lalu rilis versi baru
js/viz.js             tangki 3D dan contoh tabel kalibrasi di kalkulator, isi tangki di form Laporan BA
js/sorot.js           pola kata pencarian dan penandaannya di hasil
js/bantuan.js         data contoh (mode latihan), penjelasan kolom, daftar periksa, koreksi density
js/panduan.js         halaman panduan/tutorial
js/sampling.js        rencana pengambilan contoh dan ringkasan wadahnya untuk BA
js/fitur-lembar.js    Pengambilan Contoh dan barisnya di form Laporan BA (dimuat saat dibutuhkan)
js/simulasi-panduan.js peragaan bergerak dan simulasi geser di Panduan
js/buku-kapal.js      contoh tabel hidrostatik berbagai gaya buku kapal
js/video.js           video tutorial di Panduan (berkasnya di video/)
js/video-simpan.js    menyimpan video di perangkat untuk ditonton tanpa internet
js/singkatan.js       kepanjangan singkatan
js/angka-draft.js     gambar angka draft di Latihan
js/alur-tabel.js      penjelasan bergerak di tabel hidrostatik Latihan
js/istilah.js         tampilan istilah: kelompok, daftar A–Z, pop-up bertingkat
js/tandai-istilah.js  kata di teks yang bisa diketuk; istilah.js dan isinya baru dimuat saat diketuk
js/isi-istilah.js     isi istilah
js/abjad.js           daftar per huruf dengan bilah A–Z (istilah, pemilih kantor)
js/latihan.js         latihan: pengetahuan, hitungan, draft survey, campuran
js/soal.js            bank soal pengetahuan sounding
js/soal-draft.js      bank soal dan hitungan draft survey (tiga bahasa)
js/permainan.js       permainan singkat di Latihan
js/main-draft.js      soal permainan baca draft, draft berombak, dan hidrometer
js/main-titik.js      soal permainan titik sampling
js/paket.js           Paket lengkap di Latihan: daftar kasus, mode Belajar dan Ujian, penilaian
js/paket-soal.js      pembuat soal Paket lengkap; tambah kasus = tambah baris di `KASUS_SOUNDING` / `KASUS_DRAFT`
js/peraturan.js       peraturan rujukan beserta tautan naskahnya
js/asisten.js         Asisten SMARTS: tanya-jawab kata kunci
js/gerak.js           kapsul segmen, geser layar antar menu, tombol Kembali HP
peraturan/            salinan PDF peraturan rujukan (unduhan cadangan; tidak ikut disimpan offline)
js/identitas.js       nama & NIP pemilik akun yang terikat ke email
js/kebijakan.js       Ketentuan Penggunaan, Kebijakan Privasi, Disclaimer (naskahnya, dimuat saat dibuka)
js/kebijakan-versi.js versi kebijakan, ringkasan, dan kabar perubahannya
js/biometrik.js       sidik jari / Face ID (WebAuthn)
js/riwayat.js         riwayat pembaruan per versi (wajib ditambah setiap rilis)
js/sync.js            login Firebase & sinkronisasi Firestore
js/sandi.js           syarat password akun
js/awal.js            skrip awal halaman (anti-bingkai, tema, pengaman splash)
js/kunci.js           kunci data akun, kode pemulihan, dan file cadangan berpassword
js/kata-pulih.js      2.048 kata untuk kode pemulihan; kata yang sudah tayang tidak boleh dibuang
js/fitur-kunci.js     layar kunci data, kode pemulihan, dan password file cadangan (dimuat saat dibutuhkan)
js/pin.js             PIN untuk membuat, mengubah, dan menghapus laporan BA
js/bahasa.js          terjemahan tampilan (teks di kode tetap Indonesia)
js/kamus.js           kamus Indonesia – Inggris – Mandarin; teks baru di layar ditambahkan di sini
js/bagi.js            paket data yang dibagikan ke rekan: menyusun, memeriksa, mencocokkan
js/fitur-bagi.js      layar Bagikan dan Terima Data (dimuat saat dibutuhkan)
js/tautan.js          kode verifikasi & tautan QR (cadangan offline: data dimampatkan ke dalam tautan)
lihat.html, js/lihat.js  halaman verifikasi & laporan versi web yang dibuka dari QR
js/gaya.js            memasang data-css (lebar bilah, letak titik) karena CSP melarang style="" di HTML
privasi.html, js/privasi.js, css/privasi.css  halaman umum Kebijakan Privasi & cara hapus akun (alamatnya untuk Play Console)
kirim.html, js/kirim.js, css/kirim.css  halaman umum smarts.run/kirim: menerima video draft survey untuk DraftVision
draftvision.html, js/beta.js, js/beta-tanda.js, js/beta-kartu.js, css/draftvision.css  DraftVision Beta: gerbang, tanda keikutsertaan, dan kartu beta tester
js/beta-isian.js      kalender dan daftar nama di halaman DraftVision, dalam `<dialog>`
js/cadangan-video.js  DraftVision di Cadangan Data: angka di JSON, Excel dan video dalam ZIP, serta pemulihannya
js/zip-kunci.js       mengunci Excel dan video di ZIP cadangan dengan password (AES-256 cara WinZip)
js/beta-bacaan.js, js/fitur-bacaan.js  gambar bacaan untuk dibagikan, dan daftar bacaan di Laporan › Draft Survey › Draft Video
js/draftvision/*.js   layar baca draft dari video (skrip biasa, dimuat beta.js sesudah akunnya terbukti terdaftar); pembacanya sendiri dari server
js/appcheck.js        App Check/reCAPTCHA: tanda aplikasi asli (hanya di situs resmi; gagal = tetap jalan tanpa tanda) & versi SDK Firebase
js/alamat.js          alamat resmi, alamat tetap untuk QR, dan ajakan pindah alamat (jadwalnya di alamat.json)
js/firebase-config.js konfigurasi Firebase (null = tanpa login)
firestore.rules       aturan keamanan Firestore
FIREBASE.md           langkah menyiapkan Firebase
tests/index.html      uji otomatis perhitungan
tests/uji-rumus.js    uji rumus tambahan yang dijalankan tests/index.html: batas tiap peringatan dan 800 hitungan acak dengan pecahan BigInt
tests/*.mjs           uji modul, dokumen, riwayat, dan alur utama di Chrome (lihat Pengujian); alat rilis.mjs, tayang.mjs (dari commit sampai tayang), siapkan-tayang.mjs (berkas untuk Firebase Hosting), intip.mjs, ukur.mjs, skor.mjs
agen/                 putaran perbaikan: ukuran mutu dan batas, langkah kerja, daftar temuan, skor mutu tiap versi (tidak ikut tayang)
functions/            Cloud Functions (kode verifikasi email, reset password, Masukan, laporan galat); uji di functions/uji.js
alat/cari.mjs         pencari letak fitur: baris tabel Peta kode, nomor baris fungsi, dan teks di layar
alat/beta.mjs         menambah, mencabut, dan melihat beta tester DraftVision (dari komputer pemilik)
alat/kode-draftvision.mjs  mengunggah dan mencocokkan kode pembaca DraftVision di server (dari komputer pemilik); alat/firestore-pemilik.mjs dipakai bersama beta.mjs
alat/cek-rahasia.mjs  pencari kunci rahasia di berkas dan riwayat git; dijalankan hook .githooks/pre-commit, keamanan.yml, dan sebelum tayang
KEAMANAN.md           model keamanan dan batasannya
DOMAIN.md             domain smarts.run: jadwal, cara melepas atau memperpanjang
OPERASIONAL.md        pencadangan server, kembali ke versi lama, pemantauan galat, admin cadangan
```
