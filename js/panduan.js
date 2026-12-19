// Halaman Panduan: pengenalan sounding & cara memakai aplikasi.
import { svgTangki } from './viz.js';
import { htmlAsisten } from './asisten.js';

const sec = (id, judul, isi, buka = false) =>
  `<details class="acc" id="pd-${id}" ${buka ? 'open' : ''}><summary>${judul}</summary><div class="acc-body">${isi}</div></details>`;

export function htmlPanduan() {
  const demo = svgTangki({ tinggiRata: 12346, meja: 200, terkoreksi: 12546, suhu: [50, 50, 49] });
  return `
  <div class="card pd-hero">
    <div class="pd-hero-pic">${demo}</div>
    <div>
      <h2>Panduan SMARTS</h2>
      <p class="small muted">Pelajari dasar sounding tangki timbun dan cara membuat Laporan Hitung serta BA langsung dari HP. Ketuk setiap judul untuk membuka.</p>
    </div>
  </div>

  ${htmlAsisten()}

  ${sec('apa', '1. Apa itu sounding?', `
    <p><b>Sounding</b> adalah pengukuran tinggi cairan di dalam tangki timbun menggunakan <b>pita ukur</b> (sounding tape) berbandul.
    Pita diturunkan dari <b>lubang ukur</b> (gauge hatch) di atap tangki sampai bandul menyentuh <b>meja ukur</b> (datum plate),
    lalu dibaca batas basahnya.</p>
    <p>Tinggi cairan diubah menjadi volume memakai <b>tabel kalibrasi tangki</b> (tabel tera). Volume itu dikoreksi karena dinding
    tangki memuai saat panas, lalu dikalikan <b>density</b> untuk mendapat berat (MT/KGM).</p>
    <div class="pd-terms">
      <div><b>Simplo, duplo, triplo</b><span>Tiga kali pembacaan tinggi cairan; yang dipakai rata-ratanya.</span></div>
      <div><b>Meja ukur</b><span>Pelat acuan di dekat dasar tangki tempat bandul berhenti. Tingginya dari dasar tangki biasanya tercantum pada dokumen tabel kalibrasi.</span></div>
      <div><b>Tinggi terkoreksi</b><span>Bacaan + tinggi meja ukur = tinggi cairan dari dasar tangki, sesuai acuan tabel.</span></div>
      <div><b>Suhu kalibrasi</b><span>Suhu dinding tangki saat tabel dibuat. Selisih dengan suhu cairan dikoreksi memakai koefisien muai.</span></div>
      <div><b>Density</b><span>Massa jenis cairan (MT/KL) dari hasil uji, sesuai suhu cairan saat sounding.</span></div>
    </div>`, true)}

  ${sec('lapangan', '2. Langkah sounding di lapangan', `
    <ol class="pd-steps">
      <li><b>Siapkan</b> pita ukur berbandul, termometer, botol contoh, alat tulis, dan APD. Pastikan tabel kalibrasi tangki yang benar tersedia.</li>
      <li><b>Pastikan cairan tenang</b>: tidak sedang dipompa masuk/keluar, kerangan (valve) tertutup.</li>
      <li><b>Ukur tinggi cairan 3 kali</b> (simplo, duplo, triplo) dalam milimeter. Bila selisihnya lebih dari 3 mm, ulangi pengukuran — aplikasi akan memberi peringatan.</li>
      <li><b>Ukur suhu di 3 titik</b>: atas, tengah, bawah cairan.</li>
      <li><b>Ambil contoh barang</b> bila diperlukan dan catat jumlah/kemasannya untuk BA Pengambilan Contoh.</li>
      <li>Lakukan sounding <b>awal</b> (sebelum muat) dan <b>akhir</b> (sesudah muat). Jumlah barang = hasil awal − hasil akhir.</li>
    </ol>`)}

  ${sec('pakai', '3. Cara memakai aplikasi', `
    <ol class="pd-steps">
      <li><b>Isi profil</b> (nama, NIP, golongan, kantor) saat pertama kali membuka aplikasi.</li>
      <li><b>Master</b> (opsional tapi menghemat waktu): simpan data <b>perusahaan</b>, <b>pengguna jasa</b> (penanda tangan perusahaan) dan <b>tangki</b>
        (suhu kalibrasi, tinggi meja, koefisien muai). Lengkapi juga <b>format nomor BA</b> kantor Anda di Master › Kantor.</li>
      <li><b>Hitung</b>: pilih metode tabel (Interpolasi/Fraksi), isi tinggi &amp; suhu, data tangki (atau pilih tangki tersimpan),
        lalu nilai dari tabel kalibrasi. Gambar tangki menunjukkan <b>baris tabel mana yang harus dibaca</b>. Hasil langsung muncul di bawah.</li>
      <li>Ketuk <b>Simpan</b>, pilih pengguna jasa, nomor tangki, waktu, dan lokasi. Laporan Hitung (PDF) bisa langsung dibuka atau dibagikan.</li>
      <li>Setelah sounding awal dan akhir tersimpan, buka <b>Laporan › Laporan BA › Buat Laporan BA</b>. Pilih pasangan awal/akhir untuk setiap tangki
        (pilihan otomatis disaring per tangki). Gunakan <b>Kosong (0)</b> bila tangki kosong saat awal/akhir.</li>
      <li>Isi jenis barang, bentuk fisik, sarana pengangkut, data contoh, nomor &amp; tanggal BA, dan nomor Form 3D, lalu <b>Simpan Laporan</b>.</li>
      <li>Ketuk <b>BA PFP + BA Contoh</b> untuk membuat PDF: BA Pemeriksaan Fisik (dengan lembar lanjutan bila lebih dari satu tangki) dan BA Pengambilan Contoh Barang.
        Bagikan lewat WhatsApp/email atau cetak.</li>
    </ol>`)}

  ${sec('metode', '4. Interpolasi atau fraksi?', `
    <p>Pakai metode yang sesuai dengan tabel kalibrasi tangki:</p>
    <div class="pd-two">
      <div class="pd-box"><b>Interpolasi</b><p>Tabel hanya berisi volume per 1 cm. Volume di antara dua baris dihitung sebanding sisa mm:</p>
        <code>V = V1 + (sisa mm ÷ 10) × (V2 − V1)</code></div>
      <div class="pd-box"><b>Fraksi</b><p>Tabel punya lampiran volume per mm (tabel fraksi). Volume = baris cm + nilai fraksi sisa mm:</p>
        <code>V = V(cm) + V fraksi(mm)</code></div>
    </div>`)}

  ${sec('contoh', '5. Contoh perhitungan', `
    <table class="pd-eg">
      <tr><td>Bacaan 12.345 / 12.346 / 12.347 mm</td><td>rata-rata <b>12.346 mm</b></td></tr>
      <tr><td>Suhu 50 / 50 / 49 °C</td><td>rata-rata <b>49,7 °C</b></td></tr>
      <tr><td>+ tinggi meja 200 mm</td><td>terkoreksi <b>12,546 m</b></td></tr>
      <tr><td>Baca tabel 12,54 m &amp; 12,55 m</td><td>V1 3.595.150 · V2 3.598.084 L</td></tr>
      <tr><td>V app = 3.595.150 + 0,6 × 2.934</td><td><b>3.596.910,4 L</b></td></tr>
      <tr><td>Faktor = 1 + (49,7 − 40) × 0,0000348</td><td><b>1,00033756</b></td></tr>
      <tr><td>V obs = V app × faktor</td><td><b>3.598.124,573 L</b></td></tr>
      <tr><td>Volume ÷ 1.000</td><td><b>3.598,125 KL</b></td></tr>
      <tr><td>× density 0,9046</td><td><b>3.254,864 MT = 3.254.864 KGM</b></td></tr>
    </table>
    <p class="tiny muted">Setiap tahap dibulatkan satu kali (setengah ke atas): tinggi 1 mm, suhu 0,1 °C, volume 3 desimal, massa 3 desimal, KGM bilangan bulat. Pengaturan ada di Setelan.</p>`)}

  ${sec('faq', '6. Pertanyaan umum', `
    <div class="pd-faq">
      <p><b>Apakah perlu internet?</b><br>Tidak. Setelah dipasang, semua fitur berjalan offline. Data tersimpan di HP Anda.</p>
      <p><b>Bagaimana memasang aplikasi?</b><br>Android (Chrome): ketuk tombol <b>Pasang</b> di aplikasi atau menu ⋮ › <i>Instal aplikasi</i>.
        iPhone (Safari): tombol <b>Bagikan</b> › <i>Tambah ke Layar Utama</i>. Jika dibuka dari WhatsApp/Instagram, buka dulu di Chrome/Safari.</p>
      <p><b>Ganti HP atau takut data hilang?</b><br>Setelan › <b>Cadangkan</b> untuk menyimpan file cadangan, lalu <b>Pulihkan</b> di HP baru.</p>
      <p><b>Hasil berbeda dengan aplikasi lama?</b><br>Versi lama membulatkan suhu ke 1 °C dan membulatkan berulang kali. Cara lama masih bisa dipilih di Setelan › Pembulatan.</p>
      <p><b>Hasil BA negatif?</b><br>Sounding akhir lebih besar dari awal — periksa apakah awal/akhir tertukar.</p>
      <p><b>Nomor BA tidak terisi otomatis?</b><br>Isi format nomor BA kantor Anda di Master › Kantor, contoh <code>BA-PFP-X/KBC.150504/</code> (X = nomor urut).</p>
    </div>`)}
  `;
}
