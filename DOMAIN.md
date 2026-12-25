# Domain `smarts.run`

Cara tercepat: buka Claude Code di proyek ini, lalu ketik salah satu perintah berikut. Claude mengerjakan bagiannya dan memandu bagian yang harus Anda klik sendiri.

| Perintah | Kapan |
|---|---|
| `/domain-smarts` | Kapan saja: melihat keadaan domain dan langkah berikutnya |
| `/domain-smarts lepas` | Domain **tidak** diperpanjang |
| `/domain-smarts perpanjang` | Domain sudah dibayar lagi di Porkbun |

## Yang perlu diingat

| Alamat | Biaya | Sampai kapan |
|---|---|---|
| `smarts.run` | Berbayar di Porkbun, perkiraan perpanjangan 25,23 USD per tahun | **24 Desember 2027**, perpanjangan otomatis mati |
| `smarts-run.web.app` | Gratis | Seterusnya; QR dokumen selalu memakai alamat ini |
| `okiprakasa.github.io/SMARTS` | Gratis | Seterusnya; **jangan dimatikan**, QR pada BA lama membukanya |

Ketiganya membuka aplikasi dan akun yang sama. Data di perangkat, pemasangan, dan sidik jari terpisah untuk setiap alamat, jadi pindah alamat berarti memasang ulang dan masuk lagi.

`okimatra.smarts.run` dan `matraka.smarts.run` hanya mengarahkan ke `https://smarts.run` (302), tidak membuka aplikasi sendiri. Pengaturannya di Porkbun › `smarts.run` › **URL Forwarding**, dan ikut mati bila domainnya dilepas. Jangan dipakai di QR atau dokumen.

## Jadwal bila tidak diperpanjang

| Waktu | Yang terjadi | Yang Anda lakukan |
|---|---|---|
| Awal September 2027 | Belum ada perubahan | Putuskan: lanjut atau tidak. Jalankan `/domain-smarts` |
| 24 September 2027 | Pengguna `smarts.run` **otomatis** diajak pindah sekali sehari | `/domain-smarts lepas` tahap 1 |
| Oktober–November 2027 | Ajakan tetap muncul | Umumkan di grup pengguna |
| 10 Desember 2027 | Dua minggu terakhir | Ingatkan sekali lagi: sinkronkan data, lalu pindah |
| 24 Desember 2027 | Domain habis | `/domain-smarts lepas` tahap 2, **hari itu juga** |

### Tahap 1: mulai 24 September 2027

1. Pastikan ajakan pindah muncul saat membuka `smarts.run`.
2. Hentikan pengguna baru memakai `smarts.run`: ganti tautannya di README, teks bantuan, dan bahan promosi menjadi `smarts-run.web.app`. Tombol **Bagikan SMARTS** di aplikasi berganti sendiri menurut tanggal di `alamat.json`.
3. Bila pengguna alamat GitHub pernah diajak ke `smarts.run`, arahkan ajakannya ke `smarts-run.web.app` di `alamat.json`.
4. Kirim pengumuman ini:

   > Alamat SMARTS berganti menjadi https://smarts-run.web.app. Alamat smarts.run hanya aktif sampai 24 Desember 2027.
   > 1. Buka aplikasi yang lama saat ada internet, lalu ketuk Sinkronkan.
   > 2. Buka alamat baru dan masuk dengan akun yang sama.
   > 3. Pasang aplikasinya, aktifkan lagi sidik jari, dan periksa datanya.
   > 4. Hapus aplikasi yang lama.

### Tahap 2: saat domain habis

Setelah dilepas, `smarts.run` bisa dibeli orang lain. Karena itu izinnya dicabut supaya alamat itu tidak bisa lagi dipakai untuk masuk ke SMARTS. **Jangan dicabut lebih awal**: pengguna yang belum pindah tidak bisa masuk dan mengirim datanya.

1. Firebase › Authentication › Settings › **Authorized domains**: hapus `smarts.run`.
2. Google Cloud › Credentials › **Browser key** › Websites: hapus `https://smarts.run/*`.
3. Google Cloud › **Fraud Defense** (reCAPTCHA) › kunci SMARTS: hapus `smarts.run`.
4. Firebase › Hosting › `smarts-run`: hapus domain `smarts.run`. **Jangan menghapus situs `smarts-run`.**
5. Minta Claude menghapus `smarts.run` dari kode dan panduan, lalu merilisnya.

Pengguna yang terlambat pindah: data yang sudah tersinkron tetap ada di akunnya. Data yang belum terkirim hanya ada di perangkat itu, jadi jangan menghapus aplikasinya dulu.

## Bila diperpanjang

1. Bayar di Porkbun **sebelum 24 September 2027**, supaya ajakan pindah tidak sempat muncul.
2. Jalankan `/domain-smarts perpanjang`. Claude memundurkan jadwal di `alamat.json` satu tahun dan menayangkannya. Pengguna tidak perlu memperbarui aplikasi.

## Mengubah jadwal dengan tangan

Isi `mulai` dan `akhir` di `alamat.json` (`mulai` kosong = ajakan mati), commit, push, lalu:

```bash
firebase deploy --only hosting
```
