---
name: domain-smarts
description: Mengurus domain smarts.run - melihat tanggal habis dan jadwal ajakan pindah, melepas domain yang tidak diperpanjang, atau memundurkan jadwal setelah diperpanjang. Pakai saat pengguna menyebut domain smarts.run, Porkbun, perpanjangan domain, domain habis, atau pindah alamat aplikasi.
argument-hint: "[cek|lepas|perpanjang]"
---

Urus domain `smarts.run`. Yang diminta: $ARGUMENTS (kosong: `cek`). Latar belakang dan jadwalnya di `DOMAIN.md`; baca dulu.

Aturan untuk semua pilihan:

- Alamat GitHub Pages, situs Hosting `smarts-run`, dan `ALAMAT_TETAP` di `js/alamat.js` tidak boleh dihapus atau diganti: QR pada dokumen tercetak memakainya.
- Pembayaran, DNS Porkbun, Authorized domains, API key, dan reCAPTCHA dikerjakan pengguna. Beri tautan dan isian yang tinggal disalin, satu langkah setiap kali, lalu periksa hasilnya.
- `alamat.json` baru berlaku setelah push **dan** `firebase deploy --only hosting`. Perubahan `alamat.json` atau panduan saja tidak menaikkan versi; perubahan `js/` dirilis lewat `/rilis-smarts`.

## cek

```bash
date +%F; curl -sL -m 15 https://rdap.org/domain/smarts.run | tr -d '\n ' | grep -oE '"expiration","eventDate":"[^"]*'; curl -s -m 10 https://smarts-run.web.app/alamat.json | grep '"dari"'; for u in https://smarts.run https://smarts-run.web.app https://okiprakasa.github.io/SMARTS; do echo "$u $(curl -s -m 10 $u/sw.js | grep -o "VERSION = '[^']*'")"; done
```

Laporkan: tanggal habis, sisa hari, jadwal ajakan, apakah ketiga alamat hidup dengan versi yang sama, dan **satu** langkah berikutnya menurut jadwal. Tanggal habis di registri lebih jauh daripada `akhir` di `alamat.json`: domain sudah diperpanjang, tawarkan `perpanjang`.

## lepas

Jalankan `cek`, lalu pastikan pengguna memang tidak memperpanjang. Kerjakan tahap yang sesuai tanggalnya.

**Tahap 1, sebelum domain habis:**

1. Pastikan aturan `smarts.run` di `alamat.json` memakai `mulai` paling lambat hari ini dan `akhir` sama dengan tanggal habis. Tanggalnya belum tiba dan pengguna ingin lebih awal: ganti `mulai`.
2. `ke` milik `okiprakasa.github.io` masih `https://smarts.run/`: ganti menjadi `https://smarts-run.web.app/`, supaya tidak ada yang diajak ke alamat yang akan mati.
3. Ganti tautan `smarts.run` yang dibaca pengguna menjadi `smarts-run.web.app`: `grep -rn "smarts\.run" README.md js promosi | cut -c1-200`. Biarkan `js/alamat.js`.
4. Push, deploy, lalu beri pengguna teks pengumuman dari `DOMAIN.md`.

Jangan mencabut izin apa pun di tahap ini: pengguna yang belum pindah jadi tidak bisa masuk dan mengirim datanya.

**Tahap 2, pada hari domain habis atau sesudahnya:**

1. Pandu pengguna mencabut `smarts.run` dari Authorized domains, API key, dan reCAPTCHA, lalu melepasnya dari Hosting. Tegaskan yang dihapus hanya domainnya, bukan situs `smarts-run`.
2. Hapus dari kode: `ALAMAT_UTAMA` dan `SITUS` di `js/alamat.js`, `related_applications` di `manifest.webmanifest`, aturannya di `alamat.json`, dan uji "Pindah alamat" di `tests/e2e.mjs`.
3. Perbarui `DOMAIN.md`, `README.md`, `FIREBASE.md`, dan `KEAMANAN.md`, lalu `/rilis-smarts`.
4. Periksa: API key menolak `Referer: https://smarts.run/`, dan kedua alamat gratis tetap hidup.

## perpanjang

1. Jalankan `cek`. Tanggal habis di registri belum bertambah: pembayarannya belum masuk, berhenti dan sampaikan.
2. Di `alamat.json`, aturan `smarts.run`: `akhir` = tanggal habis yang baru, `mulai` = tiga bulan sebelumnya.
3. Sesuaikan tanggal di `DOMAIN.md`, lalu commit, push, dan deploy.
4. Cocokkan `https://smarts-run.web.app/alamat.json` dengan isi yang baru.
