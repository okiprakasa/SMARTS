// Ketentuan Penggunaan & Kebijakan Privasi: dibuka dari halaman login dan Setelan › Tentang.
// Setiap butir diterjemahkan lewat kamus.js (salin teks butir apa adanya ke kamus bila diubah).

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

const daftar = (butir) => `<div class="kebijakan"><ol>${butir.map((t) => `<li>${t}</li>`).join('')}</ol></div>`;
export const htmlKetentuan = () => daftar(KETENTUAN);
export const htmlPrivasi = () => daftar(PRIVASI);
