// Ketentuan Penggunaan, Kebijakan Privasi & Disclaimer: dibuka dari halaman login dan Setelan › Info.
// Bila isinya berubah berarti, naikkan VERSI_KEBIJAKAN: persetujuan di halaman login diminta lagi.
// Setiap butir diterjemahkan lewat kamus.js (salin teks butir apa adanya ke kamus bila diubah).

export const VERSI_KEBIJAKAN = '2026-12';

export const KETENTUAN = [
  'SMARTS adalah alat bantu hitung sounding dan penyusun dokumen yang dikembangkan secara pribadi. SMARTS bukan aplikasi resmi Direktorat Jenderal Bea dan Cukai dan tidak menggantikan sistem resmi DJBC.',
  'Akun hanya untuk Anda sendiri. Jaga kerahasiaan password dan PIN, dan jangan memberikan akses akun kepada orang lain.',
  'Gunakan SMARTS hanya untuk keperluan tugas yang sah. Dilarang memasukkan data palsu, menerbitkan dokumen yang tidak sesuai keadaan sebenarnya, atau mencoba membobol, membebani, maupun mengganggu layanan.',
  'Hasil perhitungan bergantung pada data yang Anda masukkan. Anda tetap bertanggung jawab memeriksa kebenaran data dan hasil sebelum menandatangani atau menyerahkan dokumen.',
  'Aplikasi disediakan apa adanya, tanpa jaminan selalu tersedia atau bebas galat. Pengembang tidak bertanggung jawab atas kerugian yang timbul dari penggunaan aplikasi. Cadangkan data Anda secara berkala.',
  'Akses akun dapat dihentikan bila ditemukan penyalahgunaan. Ketentuan ini dapat diperbarui bersama pembaruan aplikasi; dengan terus memakai SMARTS, Anda menyetujui ketentuan yang berlaku.',
];

export const PRIVASI = [
  'Data yang disimpan: email akun, data yang Anda isi (kantor, pegawai, perusahaan, tangki, sounding, dan laporan), serta daftar perangkat yang dipakai masuk (nama browser dan sistem operasi, waktu masuk, dan terakhir dibuka).',
  'Password dikelola Firebase Authentication milik Google dan tidak dapat dilihat oleh pengembang. Bila masuk dengan Google, Firebase menerima nama dan email akun Google Anda; password Google tidak pernah sampai ke SMARTS.',
  'PIN disimpan dalam bentuk tersandi dan ikut disinkronkan agar berlaku di semua perangkat. Sidik jari dan wajah diperiksa oleh HP Anda sendiri dan tidak pernah dikirim ke SMARTS.',
  'Data disimpan di perangkat Anda dan disinkronkan ke Google Firebase (Cloud Firestore) agar sama di semua perangkat. Aturan keamanan server membatasi data akun hanya dapat dibaca dan diubah oleh Anda.',
  'Saat dokumen diterbitkan dengan QR, ringkasan dokumen, email penerbit, dan waktu terbit disimpan di server verifikasi. Siapa pun yang memegang kode dokumen dapat membuka ringkasan itu untuk memastikan keasliannya.',
  'SMARTS tidak memakai iklan atau pelacak, dan tidak menjual atau membagikan data kepada pihak lain selain penyedia layanan di atas, kecuali bila diwajibkan oleh hukum.',
  'Anda dapat menghapus data di perangkat lewat Setelan › Hapus Semua Data. Akun beserta seluruh datanya di server dapat Anda hapus sendiri lewat Setelan › Akun › Hapus akun.',
];

export const DISCLAIMER = [
  '<b>Bukan aplikasi resmi.</b> SMARTS dikembangkan secara pribadi sebagai alat bantu. SMARTS tidak dibuat, diuji, atau disahkan oleh Direktorat Jenderal Bea dan Cukai, dan tidak menggantikan sistem, prosedur, maupun perintah kedinasan.',
  '<b>Hasil adalah alat bantu hitung.</b> Angka bergantung sepenuhnya pada data yang dimasukkan: tinggi cairan, suhu, tabel kalibrasi, koefisien muai, dan density. Kesalahan kecil pada data dapat menghasilkan selisih berat yang besar.',
  '<b>Petugas wajib memeriksa.</b> Sebelum menandatangani atau menyerahkan dokumen, periksa kembali data, hasil, dan isi dokumennya. Tanggung jawab atas dokumen yang ditandatangani ada pada penandatangannya.',
  '<b>Tabel dan alat ukur.</b> SMARTS tidak memeriksa keabsahan tabel kalibrasi, masa berlaku tera, maupun ketelitian pita ukur dan termometer. Pastikan semuanya sah dan layak dipakai.',
  '<b>Batas peringatan.</b> Peringatan selisih suhu 5 °C adalah pengingat dari SMARTS, bukan batas dari peraturan. Tidak munculnya peringatan tidak berarti data sudah benar.',
  '<b>Panduan, istilah, dan latihan</b> disusun untuk belajar. Penetapan jenis dan klasifikasi barang mengikuti hasil uji laboratorium dan keputusan pejabat yang berwenang.',
  '<b>Peraturan dapat berubah.</b> Format dokumen mengikuti peraturan saat versi ini dibuat. Bila ada perbedaan, yang berlaku adalah peraturan terbaru dan petunjuk kantor Anda.',
  '<b>QR dan kode cek</b> hanya menunjukkan bahwa data dokumen terdaftar di SMARTS dan belum diubah. Keduanya bukan tanda tangan elektronik dan bukan bukti bahwa isi dokumen benar.',
  '<b>Ketersediaan dan kehilangan data.</b> Layanan dapat terganggu dan data di perangkat dapat hilang. Sinkronkan dan cadangkan data secara berkala, dan siapkan cara hitung manual.',
  '<b>Batas tanggung jawab.</b> Sejauh diizinkan hukum yang berlaku, pengembang tidak bertanggung jawab atas kerugian, sanksi, atau sengketa yang timbul dari kesalahan data, salah pakai, gangguan layanan, atau perubahan peraturan.',
];

const daftar = (butir) => `<div class="kebijakan"><ol>${butir.map((t) => `<li>${t}</li>`).join('')}</ol></div>`;
export const htmlKetentuan = () => daftar(KETENTUAN);
export const htmlPrivasi = () => daftar(PRIVASI);
export const htmlDisclaimer = () => daftar(DISCLAIMER);
