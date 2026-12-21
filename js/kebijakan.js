// Ketentuan Penggunaan, Kebijakan Privasi & Disclaimer: dibuka dari halaman login dan Setelan › Info.
// Bila isinya berubah berarti, naikkan VERSI_KEBIJAKAN dan BERLAKU: persetujuan diminta lagi di halaman login dan
// saat aplikasi dibuka oleh pengguna yang masih masuk (app.js renderSetujuUlang).
// Setiap butir diterjemahkan lewat kamus.js (salin teks butir apa adanya ke kamus bila diubah).
// Isinya harus sesuai kenyataan: bila data yang disimpan atau dibagikan berubah, perbarui PRIVASI.

export const VERSI_KEBIJAKAN = '2026-12-21.2';
const BERLAKU = '21 Desember 2026';
export const EMAIL_PENGEMBANG = 'smarts.noreply@gmail.com';
/** Tujuan Masukan & Lapor Bug (kotak masuk aplikasi; dibaca pengembang). */
export const EMAIL_MASUKAN = 'smarts.noreply@gmail.com';

export const KETENTUAN = [
  '<b>Bukan aplikasi resmi.</b> SMARTS adalah alat bantu yang dikembangkan secara pribadi oleh Oki Matra Prakasa. SMARTS bukan aplikasi resmi Direktorat Jenderal Bea dan Cukai (DJBC), tidak mewakili DJBC, dan tidak menggantikan sistem resminya.',
  '<b>Persetujuan.</b> Dengan mencentang kotak persetujuan, Anda menyatakan sudah membaca dan menyetujui Ketentuan, Kebijakan Privasi, dan Disclaimer. Bila tidak setuju, jangan gunakan SMARTS. Pengguna harus berusia minimal 18 tahun.',
  '<b>Identitas akun.</b> Akun Umum tidak mengisi nama dan NIP. Akun Dinas: isi nama dan NIP Anda sendiri dengan benar. Keduanya terikat ke email akun sejak pertama didaftarkan dan tidak bisa diubah sendiri. Memakai identitas orang lain dilarang. Salah ketik dapat diperbaiki dengan menghubungi pengembang.',
  '<b>Keamanan akun.</b> Akun hanya untuk Anda sendiri. Jaga kerahasiaan password dan PIN. Anda bertanggung jawab atas pemakaian akun Anda. Segera ganti password bila akun diduga dipakai orang lain.',
  '<b>Kewenangan atas data.</b> Masukkan hanya data yang berhak Anda olah, termasuk data petugas lain, saksi, dan perusahaan. Ikuti peraturan perundang-undangan tentang kerahasiaan, keterbukaan informasi, dan pelindungan data pribadi, serta aturan instansi atau kantor Anda sepanjang tidak bertentangan dengannya. Jangan memasukkan informasi yang dikecualikan atau berklasifikasi rahasia.',
  '<b>Larangan.</b> Dilarang memasukkan data palsu, menerbitkan dokumen yang tidak sesuai keadaan sebenarnya, memalsukan dokumen atau QR, membuka data orang lain tanpa hak, serta membobol, membebani, atau mengganggu layanan. Pelanggaran dapat dikenai sanksi menurut hukum yang berlaku.',
  '<b>Tanggung jawab atas dokumen.</b> Periksa data, hasil hitung, dan isi dokumen sebelum menandatangani atau menyerahkannya. Penandatangan bertanggung jawab atas dokumen yang ditandatanganinya.',
  '<b>Layanan.</b> SMARTS disediakan gratis dan apa adanya, tanpa jaminan selalu tersedia atau bebas error. Fitur atau layanan dapat berubah atau dihentikan sewaktu-waktu. Karena itu, buat cadangan data secara berkala di Setelan.',
  '<b>Penghentian akses.</b> Akses dapat dibatasi atau dihentikan bila ada pelanggaran atau risiko keamanan. Anda dapat berhenti kapan saja dan menghapus akun di Setelan › Akun › Hapus akun.',
  '<b>Hak cipta.</b> Hak cipta SMARTS ada pada pengembang, sedangkan data yang Anda masukkan tetap milik Anda atau pihak yang berhak. Nama, logo, dan format dokumen instansi adalah milik instansi masing-masing dan bukan tanda afiliasi atau dukungan. Format Berita Acara mengacu pada PER-11/BC/2023 dan PER-24/BC/2024 dengan penyesuaian tata letak, sehingga tidak dijamin sama persis. Laporan Hitung adalah rancangan SMARTS sendiri. Cocokkan dengan peraturan yang berlaku sebelum dipakai.',
  '<b>Perubahan ketentuan.</b> Bila ada perubahan yang berarti, aplikasi menampilkannya dan meminta persetujuan Anda lagi. Perubahan tidak berlaku surut.',
  '<b>Hukum yang berlaku.</b> Ketentuan ini tunduk pada hukum Republik Indonesia. Perselisihan diselesaikan lebih dulu lewat musyawarah, lalu melalui pengadilan yang berwenang bila tidak tercapai. Bila satu butir tidak sah, butir lain tetap berlaku. Bila terjemahan berbeda, yang berlaku adalah teks bahasa Indonesia.',
];

export const PRIVASI = [
  '<b>Pengelola data.</b> Pengembang, Oki Matra Prakasa, bukan DJBC, adalah pengendali data pribadi yang disimpan di server SMARTS (data akun dan data yang Anda sinkronkan), karena pengembang yang menentukan tujuan dan cara pemrosesannya (UU 27/2022 tentang Pelindungan Data Pribadi, Pasal 1 angka 4). Kebenaran data dan hak untuk memasukkannya, termasuk data orang lain, menjadi tanggung jawab Anda.',
  '<b>Data yang disimpan.</b> Email akun; nama, NIP, golongan, jabatan, dan kantor; data petugas lain, saksi, perusahaan, tangki, sounding, dan laporan yang Anda isi; daftar perangkat (nama browser dan sistem operasi, waktu masuk, terakhir dibuka); versi dan waktu persetujuan kebijakan; serta isi Masukan &amp; Lapor Bug yang Anda kirim, beserta foto, info teknis perangkat, dan catatan galat (tanpa isi data) bila Anda melampirkannya.',
  '<b>Tujuan dan dasar.</b> Data dipakai untuk menjalankan akun, menghitung, menyusun dan memverifikasi dokumen, memberi nomor BA, menyinkronkan perangkat, dan menjaga keamanan. Dasarnya persetujuan Anda dan pelaksanaan layanan yang Anda minta (UU 27/2022 Pasal 20 ayat (2)).',
  '<b>Password, PIN, dan biometrik.</b> Password dikelola Firebase Authentication milik Google dan tidak dapat dilihat pengembang. Bila masuk dengan Google, yang diterima hanya data dasar akun Google Anda, termasuk nama dan email. PIN disimpan sebagai sidik kriptografis, bukan angka aslinya. Sidik jari dan wajah diperiksa HP Anda dan tidak pernah dikirim ke SMARTS.',
  '<b>Tempat penyimpanan.</b> Data disimpan di perangkat Anda dan di Google Firebase sebagai penyedia layanan. Sebagian pemrosesan oleh Google dapat berlangsung di luar Indonesia dengan perlindungan menurut ketentuan Google dan UU 27/2022 Pasal 56.',
  '<b>Siapa yang dapat mengakses.</b> Pengguna lain tidak dapat membuka data akun Anda. Sebagai pengelola server, pengembang secara teknis dapat mengaksesnya, tetapi hanya untuk pemeliharaan, keamanan, memenuhi permintaan Anda, atau kewajiban hukum.',
  '<b>Verifikasi QR bersifat terbuka.</b> Saat dokumen terbit dengan QR, isi ringkasnya disimpan di server verifikasi, termasuk nama dan NIP petugas, nama saksi, nama dan NPWP perusahaan, email penerbit, dan waktu terbit. Siapa pun yang memegang QR atau kodenya dapat membukanya tanpa akun. Bagikan dokumen hanya kepada yang berhak.',
  '<b>Tidak dijual.</b> SMARTS tidak memakai iklan atau pelacak dan tidak menjual data. Data hanya diberikan kepada pihak lain bila diwajibkan oleh hukum, atau bila Anda sendiri yang membagikannya.',
  '<b>Lama penyimpanan.</b> Data akun disimpan sampai Anda menghapusnya. Setelah akun dihapus, catatan verifikasi QR dan register nomor BA tetap disimpan selama layanan verifikasi berjalan, agar dokumen yang sudah terbit tetap bisa dicek dan nomornya tidak terpakai ganda.',
  '<b>Hak Anda.</b> Anda berhak meminta informasi, salinan, perbaikan, pembatasan, dan penghapusan data Anda (UU 27/2022 Pasal 5 sampai dengan Pasal 13). Anda juga berhak menarik persetujuan pemrosesan data yang Anda berikan saat mendaftar (UU 27/2022 Pasal 9). Caranya, hapus akun di Setelan atau hubungi pengembang. Akibatnya akun tidak bisa dipakai lagi, karena SMARTS tidak dapat berjalan tanpa memproses datanya. Dokumen yang sudah terbit tidak menjadi batal. Permintaan lain, termasuk perbaikan nama dan NIP, dikirim ke kontak pengembang. Permintaan salinan, perbaikan, pembatasan, dan penarikan persetujuan dipenuhi paling lambat 3 × 24 jam sejak diterima (UU 27/2022 Pasal 30, Pasal 32, Pasal 40, dan Pasal 41).',
  '<b>Data orang lain.</b> Bila Anda memasukkan data petugas lain, saksi, atau pihak perusahaan, pastikan Anda berhak melakukannya dan mereka mengetahui penggunaannya. Orang yang datanya tercantum juga dapat menghubungi pengembang.',
  '<b>Keamanan dan kebocoran data.</b> Data dikirim lewat koneksi terenkripsi dan dibatasi aturan akses server, tetapi tidak ada sistem yang sepenuhnya aman. Bila pengembang mengetahui terjadi kegagalan pelindungan data pribadi, pengembang memberi tahu pihak terdampak dan lembaga yang berwenang secara tertulis paling lambat 3 × 24 jam sejak mengetahuinya (mengacu pada UU 27/2022 Pasal 46). Bila Anda menemukan tanda kebocoran, segera hubungi pengembang.',
];

export const DISCLAIMER = [
  '<b>Bukan aplikasi resmi.</b> SMARTS dikembangkan secara pribadi sebagai alat bantu. SMARTS tidak dibuat, diuji, atau disahkan oleh Direktorat Jenderal Bea dan Cukai, dan tidak menggantikan sistem, prosedur, maupun perintah kedinasan.',
  '<b>Hasil adalah alat bantu hitung.</b> Angka bergantung sepenuhnya pada data yang dimasukkan: tinggi cairan, suhu, tabel kalibrasi, koefisien muai, dan density. Kesalahan kecil pada data dapat menghasilkan selisih berat yang besar.',
  '<b>Petugas wajib memeriksa.</b> Sebelum menandatangani atau menyerahkan dokumen, periksa kembali data, hasil, dan isi dokumennya. Tanggung jawab atas dokumen yang ditandatangani ada pada penandatangannya.',
  '<b>Identitas tidak diperiksa.</b> Nama dan NIP diisi sendiri oleh pengguna. SMARTS hanya mengikatnya ke email akun dan tidak mencocokkannya dengan data kepegawaian. Tercantumnya nama di dokumen atau halaman QR bukan bukti kewenangan seseorang.',
  '<b>Tabel dan alat ukur.</b> SMARTS tidak memeriksa keabsahan tabel kalibrasi, masa berlaku tera, maupun ketelitian pita ukur dan termometer. Pastikan semuanya sah dan layak dipakai.',
  '<b>Batas peringatan.</b> Peringatan selisih suhu 5 °C adalah pengingat dari SMARTS, bukan batas dari peraturan. Tidak munculnya peringatan tidak berarti data sudah benar.',
  '<b>Panduan, istilah, dan latihan</b> disusun untuk belajar. Penetapan jenis dan klasifikasi barang mengikuti hasil uji laboratorium dan keputusan pejabat yang berwenang.',
  '<b>Bisa saja keliru.</b> Rumus, pembulatan, penjelasan di Panduan, istilah, dan latihan soal disusun dengan teliti, tetapi tetap mungkin mengandung kesalahan. Bila menemukannya, laporkan lewat Setelan › Info › Masukan &amp; Lapor Bug. Hasil dan penjelasan SMARTS, sebelum maupun sesudah diperbaiki, tidak pernah menjadi dasar yang mengikat: yang berlaku selalu tabel kalibrasi yang sah, peraturan, dan keputusan pejabat yang berwenang.',
  '<b>Peraturan dapat berubah.</b> Format dokumen disusun mengikuti peraturan saat versi ini dibuat dan bisa tertinggal dari perubahan. Selalu ikuti peraturan yang berlaku dan petunjuk kantor Anda.',
  '<b>QR dan kode cek</b> menampilkan isi dokumen yang tercatat saat diterbitkan, agar bisa dibandingkan dengan kertasnya. Bila datanya diubah lalu dicetak ulang, terbit kode baru dan kode lama ditandai tidak berlaku setelah perangkat penerbit online. QR dan kode cek bukan tanda tangan elektronik, bukan pengesahan DJBC, bukan pengganti cap atau stempel, dan bukan bukti bahwa isi dokumen benar. Dokumen baru resmi bila ditandatangani pejabat Bea dan Cukai atau pejabat yang berwenang.',
  '<b>Ketersediaan dan kehilangan data.</b> Layanan dapat terganggu dan data di perangkat dapat hilang. Sinkronkan dan cadangkan data secara berkala, dan siapkan cara hitung manual.',
  '<b>Bukan nasihat hukum.</b> Rujukan peraturan dan penjelasan di SMARTS disusun pengembang untuk membantu memahami. Isinya bukan nasihat hukum, bukan pendapat resmi DJBC, dan bukan keputusan atau penetapan siapa pun, baik pejabat bea dan cukai maupun pengembang.',
  '<b>Batas tanggung jawab.</b> Sejauh diizinkan hukum yang berlaku, pengembang tidak bertanggung jawab atas kerugian, sanksi, atau sengketa yang timbul dari kesalahan data, salah pakai, gangguan layanan, atau perubahan peraturan. Batas ini tidak berlaku untuk kesengajaan, kelalaian berat, atau tanggung jawab yang menurut hukum tidak boleh dikecualikan.',
];

const daftar = (butir) => `<div class="kebijakan"><p class="tiny muted">Berlaku sejak ${BERLAKU}</p><ol>${butir.map((t) => `<li>${t}</li>`).join('')}</ol><p class="small">Kontak pengembang: ${EMAIL_PENGEMBANG}</p></div>`;
export const htmlKetentuan = () => daftar(KETENTUAN);
export const htmlPrivasi = () => daftar(PRIVASI);
export const htmlDisclaimer = () => daftar(DISCLAIMER);
