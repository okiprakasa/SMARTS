// Halaman Panduan: pengenalan sounding & cara memakai aplikasi.
import { svgTangki } from './viz.js';
import { htmlAsisten } from './asisten.js';

const sec = (id, judul, isi, buka = false) =>
  `<details class="acc" id="pd-${id}" ${buka ? 'open' : ''}><summary>${judul}</summary><div class="acc-body">${isi}</div></details>`;

export function htmlPanduan({ tinggi = null } = {}) {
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
      <li><b>Ukur suhu di 3 titik</b>: atas, tengah, bawah cairan. Turunkan termometer elektronik (atau termometer dalam wadah) lewat lubang ukur ke tiap kedalaman, lalu tunggu angkanya stabil.</li>
      <li><b>Ambil contoh barang</b> bila diperlukan, dengan cara yang representatif (lihat bagian 3), lalu catat jumlah/kemasannya untuk BA Pengambilan Contoh.</li>
      <li>Lakukan sounding <b>awal</b> (sebelum muat) dan <b>akhir</b> (sesudah muat). Jumlah barang = hasil awal − hasil akhir.</li>
    </ol>`)}

  ${sec('sampling', '3. Pengambilan contoh barang (sampling) yang representatif', `
    <p class="small">Dasar: <b>PER-24/BC/2024</b> tentang Petunjuk Teknis Pengambilan Contoh Barang, Lampiran huruf D
      (minyak dan lemak dari tumbuhan dan hewan, termasuk CPO dan turunannya; acuan ISO 5555:2001 dengan modifikasi).
      Contoh barang harus <b>mewakili keseluruhan barang</b> (lot) yang akan diuji.</p>

    <div class="pd-terms">
      <div><b>Empat hal yang wajib diperhatikan</b><span>K3 (alat keselamatan), keterwakilan barang secara menyeluruh, kecukupan jumlah contoh untuk uji laboratorium, serta cuaca dan kondisi lingkungan yang memungkinkan (Pasal 3).</span></div>
      <div><b>Jumlah minimal</b><span>250 mL untuk cairan; 250 gram untuk semi padat dan padatan.</span></div>
      <div><b>Homogen dulu</b><span>Bila barang terdiri dari dua fase (padat &amp; cair) atau berlapis, homogenkan dengan pengadukan dan/atau pemanasan sebelum diambil.</span></div>
    </div>

    <h4 class="pd-sub">Sebelum mengambil</h4>
    <ol class="pd-steps">
      <li>Teliti dokumen pelengkap pabean dan <b>instruksi pemeriksaan</b>; pastikan barang sesuai dokumen.</li>
      <li>Baca label barang dan <b>MSDS</b>; pahami sifatnya (mudah terbakar, panas, dll.).</li>
      <li>Siapkan alat keselamatan, alat sampling (mis. bottle/zone sampler), dan <b>wadah yang bersih dan kering</b>.</li>
      <li>Minta pemilik barang/kuasanya menyiapkan tangki dan <b>menyaksikan</b> pengambilan.</li>
      <li>Kenali titik pengambilan (sampling point) yang berlaku. Ambil di tempat yang terlindung dari debu, hujan, dan perubahan suhu.</li>
    </ol>

    <h4 class="pd-sub">Tangki silinder vertikal (tangki darat atau tangki kapal)</h4>
    <div class="pd-two">
      <div class="pd-box"><b>Barang homogen: 5 titik</b>
        <p>1 titik <b>atas</b> (top), 3 titik <b>tengah</b> (middle), 1 titik <b>bawah</b> (bottom). Ambil berurutan
          <b>atas → tengah → bawah</b>, volume tiap pengambilan <b>sama</b>, lalu kelimanya dicampur menjadi satu contoh.</p></div>
      <div class="pd-box"><b>Barang tidak homogen / berlapis</b>
        <p>Ambil setiap <b>minimal 30 cm</b> dari permukaan cairan sampai dasar. Pada lapisan yang berbeda, ambil setiap
          <b>minimal 10 cm</b>. Volume tiap pengambilan sama, lalu semuanya dicampur menjadi satu contoh.</p></div>
    </div>

    <div class="pd-samp">
      <div class="pd-samp-pic">${svgSampling()}</div>
      <div>
        <label class="field"><span class="label">Tinggi cairan dari dasar (mm)</span>
          <input class="input" id="sampH" inputmode="decimal" placeholder="mis. 12546" value="${tinggi ? Math.round(tinggi) : ''}"></label>
        ${tinggi ? '<p class="tiny muted" style="margin:4px 2px 0">Terisi dari tinggi terkoreksi di Kalkulator.</p>' : ''}
        <div id="sampOut" class="pd-samp-out"></div>
      </div>
    </div>
    <p class="tiny muted">Catatan: teks PER-24 menulis titik <i>top</i> pada "sepersepuluh tinggi cairan dari dasar" dan <i>bottom</i> pada
      "9/10 tinggi cairan dari dasar". Agar sesuai label top/bottom dan acuan ISO 5555, SMARTS menghitung titik atas = 1/10 kedalaman
      di bawah permukaan dan titik bawah = 1/10 tinggi cairan dari dasar. Bila kantor/BLBC Anda menafsirkan lain, ikuti arahan tersebut.</p>

    <h4 class="pd-sub">Tangki mobil, tangki horizontal, dan isotank</h4>
    <p class="small">Caranya sama: barang homogen 5 titik (atas, 3× tengah, bawah), tidak homogen setiap 30 cm (10 cm pada lapisan berbeda).</p>

    <h4 class="pd-sub">Dari pipa penyalur (saat pemompaan)</h4>
    <p class="small">Atur laju alir agar cukup turbulen. Setelah laju dan tekanan konstan, ambil pada interval waktu tertentu dengan volume sama hingga mencapai jumlah minimal:</p>
    <table class="pd-eg">
      <tr><td>Bobot isi tangki ≤ 20 ton</td><td><b>1 L</b></td></tr>
      <tr><td>&gt; 20 s.d. 50 ton</td><td><b>5 L</b></td></tr>
      <tr><td>&gt; 50 s.d. 500 ton</td><td><b>10 L</b></td></tr>
    </table>
    <p class="small">Flexitank: diambil saat pemuatan dengan pipa khusus 30 cm (dripcock &amp; butterfly valve), minimal <b>5 L</b>; atau setelah terisi lewat tutup atas dengan cara 5 titik / tiap 30 cm.</p>

    <h4 class="pd-sub">Setelah mengambil</h4>
    <ol class="pd-steps">
      <li>Contoh dari <b>setiap tangki dibagi dua</b>: satu bagian disimpan petugas sebagai <b>arsip</b>.</li>
      <li>Bagian lainnya dari tangki-tangki yang jenis/karakternya sama (warna, bau, bentuk) <b>dicampur hingga homogen</b>, lalu diambil secukupnya untuk uji laboratorium.</li>
      <li>Tuang ke wadah yang bersih, kering, dan <b>tertutup rapat</b>.</li>
      <li>Beri <b>label</b> dan <b>tanda pengaman (segel)</b>. Label memuat: no. &amp; tgl. permohonan, nama barang, bentuk/warna/bau, nama perusahaan, nama/no./tgl. dokumen, nama pemohon, catatan.</li>
      <li>Simpan terhindar dari cahaya, perubahan suhu, dan kelembapan.</li>
      <li>Catat hasilnya di lembar instruksi pemeriksaan, lalu buat <b>BA Pengambilan Contoh Barang</b> (SMARTS membuatnya otomatis sesuai format PER-24 angka 3.7).</li>
    </ol>`)}

  ${sec('pakai', '4. Cara memakai aplikasi', `
    <p><b>Baru pertama kali?</b> Di tab Hitung, ketuk <b>Isi Data Contoh</b> untuk berlatih. Semua kolom terisi dan hasilnya langsung tampil; data latihan tidak disimpan.
      Ketuk <b>?</b> di samping nama kolom untuk penjelasannya, dan <b>Daftar Periksa</b> sebelum naik ke tangki.</p>
    <ol class="pd-steps">
      <li><b>Isi profil</b> (nama, NIP, golongan, kantor) saat pertama kali membuka aplikasi.</li>
      <li><b>Laporan › Data Master</b> (opsional tapi menghemat waktu): simpan data <b>perusahaan</b>, <b>pengguna jasa</b> (penanda tangan perusahaan) dan <b>tangki</b>
        (suhu kalibrasi, tinggi meja, koefisien muai). Format nomor BA dibentuk otomatis dari kode kantor Anda.</li>
      <li><b>Hitung</b>: pilih metode tabel (Interpolasi/Fraksi), isi tinggi &amp; suhu, data tangki (atau pilih tangki tersimpan),
        lalu nilai dari tabel kalibrasi. Gambar tangki menunjukkan <b>baris tabel mana yang harus dibaca</b>. Hasil langsung muncul di bawah.</li>
      <li>Ketuk <b>Simpan</b>, pilih pengguna jasa, nomor tangki, waktu, dan lokasi. Laporan Hitung (PDF) bisa langsung dibuka atau dibagikan.</li>
      <li id="pd-ba">Setelah sounding awal dan akhir tersimpan, buka <b>Laporan › Laporan BA › Buat Laporan BA</b>. Pilih pasangan awal/akhir untuk setiap tangki
        (pilihan otomatis disaring per tangki). Gunakan <b>Kosong (0)</b> bila tangki kosong saat awal/akhir.</li>
      <li>Isi jenis barang, bentuk fisik, sarana pengangkut, data contoh, nomor &amp; tanggal BA, dan dasar dokumennya (Form 3D, PEB, atau PIB), lalu <b>Simpan</b>.</li>
      <li>Ketuk <b>Cetak PDF BA</b> untuk membuat PDF: BA Pemeriksaan Fisik (dengan lembar lanjutan bila lebih dari satu tangki) dan BA Pengambilan Contoh Barang.
        Bagikan lewat WhatsApp/email atau cetak.</li>
    </ol>`)}

  ${sec('metode', '5. Interpolasi atau fraksi?', `
    <p>Pakai metode yang sesuai dengan tabel kalibrasi tangki:</p>
    <div class="pd-two">
      <div class="pd-box"><b>Interpolasi</b><p>Tabel hanya berisi volume per 1 cm. Volume di antara dua baris dihitung sebanding sisa mm:</p>
        <code>V = V1 + (sisa mm ÷ 10) × (V2 − V1)</code></div>
      <div class="pd-box"><b>Fraksi</b><p>Tabel punya lampiran volume per mm (tabel fraksi). Volume = baris cm + nilai fraksi sisa mm:</p>
        <code>V = V(cm) + V fraksi(mm)</code></div>
    </div>`)}

  ${sec('contoh', '6. Rumus &amp; contoh perhitungan', `
    <h4 class="pd-sub">Urutan rumus</h4>
    <ol class="rumus">
      <li>Tinggi rata-rata = (simplo + duplo + triplo) ÷ 3</li>
      <li>Tinggi terkoreksi = tinggi rata-rata + tinggi meja ukur</li>
      <li>Interpolasi: V app = V1 + (sisa mm ÷ 10) × (V2 − V1). Fraksi: V app = V tabel + V fraksi</li>
      <li>Faktor koreksi = 1 + (suhu cairan − suhu kalibrasi) × koefisien muai, dibulatkan 5 desimal (API MPMS 12.1.1)</li>
      <li>V obs = V app × faktor koreksi; Volume (KL) = V obs ÷ 1.000</li>
      <li>Massa (MT) = Volume (KL) × density (MT/KL); KGM = MT × 1.000</li>
      <li>Hasil per tangki = sounding awal − sounding akhir; Jumlah barang = total seluruh tangki</li>
    </ol>
    <h4 class="pd-sub">Contoh dengan angka</h4>
    <table class="pd-eg">
      <tr><td>Bacaan 12.345 / 12.346 / 12.347 mm</td><td>rata-rata <b>12.346 mm</b></td></tr>
      <tr><td>Suhu 50 / 50 / 49 °C</td><td>rata-rata <b>49,7 °C</b></td></tr>
      <tr><td>+ tinggi meja 200 mm</td><td>terkoreksi <b>12,546 m</b></td></tr>
      <tr><td>Baca tabel 12,54 m &amp; 12,55 m</td><td>V1 3.595.150 · V2 3.598.084 L</td></tr>
      <tr><td>V app = 3.595.150 + 0,6 × 2.934</td><td><b>3.596.910,4 L</b></td></tr>
      <tr><td>Faktor = 1 + (49,7 − 40) × 0,0000348 = 1,00033756</td><td>5 desimal <b>1,00034</b></td></tr>
      <tr><td>V obs = V app × faktor</td><td><b>3.598.133,350 L</b></td></tr>
      <tr><td>Volume ÷ 1.000</td><td><b>3.598,133 KL</b></td></tr>
      <tr><td>× density 0,9046</td><td><b>3.254,871 MT = 3.254.871 KGM</b></td></tr>
    </table>
    <p class="tiny muted">Setiap tahap dibulatkan satu kali (setengah ke atas) dan hasilnya dipakai di tahap berikutnya: tinggi 1 mm, suhu 0,1 °C,
      faktor koreksi 5 desimal (API MPMS 12.1.1), volume liter 3 desimal, KL dan MT 3 desimal, KGM bilangan bulat. Pengaturan ada di Setelan › Pembulatan.</p>
    <div class="pd-terms" style="margin-top:8px">
      <div><b>Density yang dipakai</b><span>Density harus pada <b>suhu cairan saat sounding</b> (PER-11: density cairan pelaksanaan sounding, MT/KL). Bila laboratorium memberi density pada suhu acuan (mis. 15 °C), koreksi dulu ke suhu sounding; untuk minyak nabati koreksinya sekitar 0,00068 kg/L per °C. Bila kontrak memakai berat di udara (<i>in air</i>), pakai density in air (sekitar 0,0011 kg/L lebih kecil dari density in vacuo).</span></div>
      <div><b>Koefisien muai tangki</b><span>Isi sesuai yang tercantum di tabel kalibrasi tangki (umumnya 0,0000348 per °C), karena tabel itulah dokumen tera resminya. Standar API MPMS 12.1.1 memakai 2α (sekitar 0,000023 untuk baja), jadi hasilnya bisa sedikit berbeda dari laporan surveyor yang memakai API.</span></div>
    </div>`)}

  ${sec('faq', '7. Pertanyaan umum', `
    <div class="pd-faq">
      <p><b>Apakah perlu internet?</b><br>Tidak. Setelah dipasang, semua fitur berjalan offline. Data tersimpan di HP Anda.</p>
      <p><b>Bagaimana memasang aplikasi?</b><br>Android (Chrome): ketuk tombol <b>Pasang</b> di aplikasi atau menu ⋮ › <i>Instal aplikasi</i>.
        iPhone (Safari): tombol <b>Bagikan</b> › <i>Tambah ke Layar Utama</i>. Jika dibuka dari WhatsApp/Instagram, buka dulu di Chrome/Safari.</p>
      <p><b>Ganti HP atau takut data hilang?</b><br>Setelan › <b>Cadangkan</b> untuk menyimpan file cadangan, lalu <b>Pulihkan</b> di HP baru.</p>
      <p><b>Kapan PIN diminta?</b><br>Saat membuat, mengubah, dan menghapus laporan BA; mencetak tidak perlu PIN. Ganti PIN atau buat ulang bila lupa di Setelan › <b>PIN Laporan BA</b>.</p>
      <p><b>HP hilang atau pernah masuk di HP orang lain?</b><br>Setelan › <b>Perangkat &amp; sesi</b> › <b>Keluar dari semua</b>, lalu ganti password. Aktifkan juga <b>Kunci aplikasi</b> di Setelan agar aplikasi meminta PIN setelah ditinggalkan.</p>
      <p><b>Hasil berbeda dengan aplikasi lama?</b><br>Versi lama membulatkan suhu ke 1 °C dan membulatkan berulang kali. Suhu 1 °C masih bisa dipilih di Setelan › Pembulatan, tetapi bertanda Non-API.</p>
      <p><b>Hasil BA negatif?</b><br>Sounding akhir lebih besar dari awal — periksa apakah awal/akhir tertukar.</p>
      <p><b>Nomor BA tidak terisi otomatis?</b><br>Format nomor dibentuk otomatis dari kode kantor. Bila kode kantor Anda belum ada di aplikasi, nomor diketik manual sampai kodenya ditambahkan lewat pembaruan aplikasi.</p>
      <p><b>Muncul pengingat "Belum sinkron"?</b><br>Ada data yang belum sampai ke server atau laporan yang belum mendapat nomor BA selama 1, 3, atau 7 hari. Sambungkan internet lalu ketuk <b>Sinkronkan</b>. Jangan menghapus data browser atau mencopot aplikasi sebelum sinkron.</p>
      <p><b>Mengecek keaslian dokumen lain?</b><br>Di halaman hasil pindai QR, ketuk <b>← Cek kode lain</b> lalu ketik kode cek dokumen. Tombol <b>Cetak PDF</b> di halaman itu mencetak laporan seperti aslinya (untuk BA yang QR-nya terbit sejak versi 2.10).</p>
      <p><b>Arti tanda *) di BA Pemeriksaan Fisik?</b><br>Bagian bertanda *) (Data Umum dan Hasil <i>Sounding</i>) diisi bila jumlah barang ditetapkan dengan metode <i>sounding</i> tangki. Bila memakai cara lain (timbangan, flowmeter), bagian itu dikosongkan. Tanda ini sama di halaman pertama dan di Lembar Lanjutan.</p>
      <p><b>Nomor BA dari mana? Kenapa tidak bisa diketik?</b><br>Nomor BA-PFP dan BA-PCB diambil dari register pusat di server (satu urutan per format nomor kantor per tahun), sehingga tidak ada nomor ganda antarpetugas. Nomor terbit saat laporan disimpan. Bila offline, laporan tetap tersimpan dan nomornya terbit otomatis setelah online; PDF yang dicetak sebelum itu belum bernomor dan belum ber-QR. Nomor laporan yang dihapus dicatat BATAL dan tidak dipakai ulang.</p>
      <p><b>QR dokumen yang datanya diubah atau dihapus?</b><br>Saat dipindai, QR lama tampil <b>"Dokumen sudah DIUBAH"</b> (oranye, dengan tautan ke versi terbaru setelah dicetak ulang) atau <b>"Dokumen DIBATALKAN"</b> (merah) beserta tanggalnya. Halaman QR juga menampilkan setelan pembulatan yang dipakai saat menghitung.</p>
      <p><b>Apa itu Lembar Lanjutan?</b><br>Halaman pertama BA hanya memuat satu tangki. Tangki kedua dan seterusnya dicetak di Lembar Lanjutan (2 tangki per halaman), dan Jumlah Barang di halaman pertama adalah total semua tangki.</p>
    </div>`)}

  ${sec('hukum', '8. Dasar hukum &amp; standar', `
    <ul>
      <li><b>PMK 155/PMK.04/2022</b> tentang Ketentuan Kepabeanan di Bidang Ekspor</li>
      <li><b>PER-9/BC/2023</b> tentang Tata Laksana Kepabeanan di Bidang Ekspor</li>
      <li><b>PER-08/BC/2020 s.t.d.d. PER-11/BC/2023</b>: pemeriksaan fisik sebelum PEB untuk kelapa sawit, CPO, dan produk turunannya; format BA Pemeriksaan Fisik dalam bentuk curah (Lampiran II huruf D)</li>
      <li><b>PER-24/BC/2024</b> tentang Petunjuk Teknis Pengambilan Contoh Barang (mencabut PER-22/BC/2016): tata cara sampling minyak dan lemak nabati (Lampiran huruf D) dan format BA Pengambilan Contoh Barang (angka 3.7)</li>
      <li><b>PMK 112/PMK.03/2022 s.t.d.d. PMK 136/2023</b>: NPWP 16 digit dan NITKU</li>
    </ul>
    <p class="small">Peraturan di atas mengatur satuan, tetapi tidak mengatur rumus pembulatan. Untuk itu SMARTS mengacu pada standar internasional pengukuran tangki:</p>
    <ul>
      <li><b>API MPMS 3.1A</b>: pengukuran tinggi cairan manual; 3 pembacaan berturut-turut dalam rentang 3 mm, dirata-rata ke 1 mm</li>
      <li><b>API MPMS 7</b>: pengukuran suhu cairan di tangki (atas, tengah, bawah); resolusi termometer elektronik 0,1 °C</li>
      <li><b>API MPMS 12.1.1</b>: perhitungan volume tangki darat; faktor koreksi dinding tangki (CTSh) dibulatkan 5 desimal</li>
      <li><b>Aturan SMARTS (bukan kutipan API)</b>: setiap tahap dibulatkan sekali, setengah ke atas</li>
    </ul>
    <p class="tiny muted">Selalu cocokkan dengan peraturan terbaru dan tabel kalibrasi tangki yang berlaku.</p>`)}
  `;
}

/** Gambar tangki dengan 5 titik sampling (barang homogen). */
function svgSampling() {
  const titik = (y, n, warna, teks) => `${Array.from({ length: n }, (_, i) => `<circle cx="${70 + (i - (n - 1) / 2) * 16}" cy="${y}" r="5" fill="${warna}"/>`).join('')}
    <line x1="112" y1="${y}" x2="128" y2="${y}" stroke="${warna}" stroke-width="1.5"/><text x="132" y="${y + 4}" font-size="11" fill="currentColor">${teks}</text>`;
  return `<svg viewBox="0 0 200 190" role="img" aria-label="Titik pengambilan contoh pada tangki">
    <rect x="20" y="40" width="100" height="130" rx="6" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/>
    <rect x="21" y="60" width="98" height="109" rx="5" fill="#f4ab29" opacity=".35"/>
    <line x1="21" y1="60" x2="119" y2="60" stroke="#f4ab29" stroke-width="2"/>
    <text x="22" y="54" font-size="10" fill="currentColor" opacity=".7">permukaan</text>
    <text x="22" y="183" font-size="10" fill="currentColor" opacity=".7">dasar</text>
    <line x1="70" y1="20" x2="70" y2="60" stroke="#ff5a4e" stroke-width="2" stroke-dasharray="3 3"/>
    ${titik(71, 1, '#0353a4', 'atas · 1×')}
    ${titik(114, 3, '#1a8f5a', 'tengah · 3×')}
    ${titik(158, 1, '#c62845', 'bawah · 1×')}
  </svg>`;
}

const fmtMm = (v) => Math.round(v).toLocaleString('id-ID');

/** Hitung titik sampling dari tinggi cairan (mm, diukur dari dasar). */
export function titikSampling(h) {
  if (!(h > 0)) return null;
  const n30 = Math.floor(h / 300) + 1;
  return {
    atas: { dariDasar: h * 0.9, dariPermukaan: h * 0.1 },
    tengah: { dariDasar: h * 0.5, dariPermukaan: h * 0.5 },
    bawah: { dariDasar: h * 0.1, dariPermukaan: h * 0.9 },
    titik30: n30,
  };
}

export function pasangPanduan(root = document) {
  const inp = root.querySelector('#sampH');
  const out = root.querySelector('#sampOut');
  if (!inp || !out) return;
  const tulis = () => {
    const h = parseFloat(String(inp.value).replace(/\./g, '').replace(',', '.'));
    const t = titikSampling(h);
    if (!t) { out.innerHTML = '<p class="tiny muted">Isi tinggi cairan untuk melihat kedalaman tiap titik.</p>'; return; }
    const baris = (nama, x, w) => `<tr><td><span class="pd-dot" style="background:${w}"></span>${nama}</td><td><b>${fmtMm(x.dariDasar)}</b> mm</td><td>${fmtMm(x.dariPermukaan)} mm</td></tr>`;
    out.innerHTML = `<table class="pd-eg pd-samp-tab">
      <tr><th>Titik</th><th>Dari dasar</th><th>Di bawah permukaan</th></tr>
      ${baris('Atas (1×)', t.atas, '#0353a4')}${baris('Tengah (3×)', t.tengah, '#1a8f5a')}${baris('Bawah (1×)', t.bawah, '#c62845')}
    </table>
    <p class="tiny muted" style="margin:6px 2px 0">Bila tidak homogen: minimal <b>${t.titik30} titik</b> (tiap 30 cm dari permukaan sampai dasar), dirapatkan tiap 10 cm pada lapisan yang berbeda.</p>`;
  };
  inp.addEventListener('input', tulis);
  tulis();
}
