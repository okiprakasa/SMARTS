// Halaman Panduan: sounding, draft survey, dan cara memakai aplikasi.
import { fmt } from './util.js';
import { titikSampling } from './sampling.js';
import { htmlBacaSarat, htmlJarakSarat, htmlTabelHidro, htmlTabelTangkiKapal, svgKapal3d } from './ilustrasi-draft.js';
import { htmlTabelKalibrasi, pasangPutar, svgTangki } from './viz.js';
import { pasangSimAir } from './simulasi-draft.js';
import { htmlKapalMuat, pasangKapalMuat } from './kapal-muat.js';
import { aturPil } from './gerak.js';
import { htmlAsisten } from './asisten.js';
import { htmlPeraturan, pasangPeraturan } from './peraturan.js';
import { htmlVideo, pasangVideo } from './video.js';
import { htmlGeser, htmlLangkah, pasangSimulasiPanduan } from './simulasi-panduan.js';
import { htmlBuku, pasangBuku } from './buku-kapal.js';

const CONTOH_SARAT = { haluanKi: 3.10, haluanKa: 3.30, tengahKi: 3.85, tengahKa: 4.05, buritanKi: 4.60, buritanKa: 4.80 };
const CONTOH_TANGKI = { tinggiRata: 12346, meja: 200, terkoreksi: 12546, suhu: [50, 50, 49] };
const CONTOH_ULLAGE = { ...CONTOH_TANGKI, ullage: { acuan: 15200, rata: 2854 } };
const sec = (id, judul, isi) =>
  `<details class="acc" id="pd-${id}"><summary>${judul}</summary><div class="acc-body">${isi}</div></details>`;

const gb = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
/** Topik Panduan: [judul, isinya, ikon, warna, bagian]. Dua tingkat agar yang tampil pertama hanya empat pilihan. */
const GRUP = [
  [
    'Memakai SMARTS', 'Alur kerja, cara pakai, fitur yang menghemat waktu, akun, pertanyaan umum',
    gb('<rect x="6.5" y="3" width="11" height="18" rx="2.5"/><path d="M10.5 18h3M9.800 10.500l1.700 1.700 3-3.200"/>'), 'k-sounding',
    ['alur', 'pakai', 'hemat', 'perbaikan', 'akun', 'faq'],
  ],
  [
    'Sounding di lapangan', 'Dasar sounding, langkah kerja, contoh barang, kesalahan umum',
    gb('<ellipse cx="12" cy="6" rx="7" ry="2.500"/><path d="M5 6v12c0 1.400 3.100 2.500 7 2.500s7-1.100 7-2.500V6M12 3v11M10.500 14h3L12 16.500z"/>'),
    'k-barang', ['apa', 'lapangan', 'sampling', 'keliru'],
  ],
  [
    'Draft survey di kapal', 'Langkah kerja, membaca draft, density air, tabel, rumus, konstanta',
    gb('<path d="M4 14.500h16l-2 4.500H6zM7 14.500V9h7l3 5.500M9 9V5.500h3V9"/>'), 'k-sampling',
    ['dsapa', 'dslangkah', 'dssarat', 'dsjarak', 'dsdensity', 'dstabel', 'dsmacam', 'dstangki', 'dsrumus', 'dskonstanta', 'dskeliru'],
  ],
  [
    'Rumus dan peraturan', 'Metode tabel, contoh perhitungan, peraturan rujukan',
    gb('<path d="M4.500 6.500h6M7.500 3.500v6M13.500 6.500h6M5.300 14.300l4.400 4.400M9.700 14.300l-4.400 4.400M13.500 16.500h6"/><path d="M16.500 13.500h.01M16.500 19.500h.01"/>'),
    'k-alat', ['metode', 'contoh', 'hukum'],
  ],
];

/** Buka satu bagian beserta topik yang memuatnya. */
export function bukaBagian(id, gulir = {}) {
  const el = document.getElementById(`pd-${id}`);
  if (!el) return;
  const induk = [];
  for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) induk.push(d);
  induk.forEach((d) => { d.classList.add('langsung'); d.open = true; });
  el.scrollIntoView({ block: 'start', ...gulir });
  requestAnimationFrame(() => requestAnimationFrame(() => induk.forEach((d) => d.classList.remove('langsung'))));
}

export function htmlPanduan({ tinggi = null, contoh = '' } = {}) {
  const bagian = {
  alur: sec('alur', 'Alur kerja SMARTS', htmlAlur()),
  dsapa: sec('dsapa', 'Apa itu draft survey?', `<p>Draft survey menghitung berat muatan dari <b>draft kapal</b>, yaitu bagian lambung yang terbenam. Kapal yang dimuati akan turun, dan selisih beratnya adalah berat muatan.</p>${htmlKapalMuat()}
    <p>Dipakai untuk <b>curah padat</b> di palka, seperti batu bara, pupuk, atau bungkil. Untuk cairan di dalam tangki, pakai sounding.</p>
    <p>Survei dilakukan <b>dua kali</b> pada kapal yang sama: sebelum dan sesudah kegiatan. Jaraknya boleh beberapa hari.</p>`),
  dslangkah: sec('dslangkah', 'Langkah draft survey', `<ol>
    <li>Sebelum muat atau bongkar, baca <b>enam draft</b>: haluan, tengah, dan buritan, masing-masing sisi kiri dan kanan.</li>
    <li>Ukur <b>density air</b> di sekitar kapal dengan hidrometer.</li>
    <li>Catat isi <b>ballast, air tawar, dan bahan bakar</b>.</li>
    <li>Buka menu <b>Draft Survey</b>, lalu isi data kapal dan bacaan draft. Aplikasi menampilkan quarter mean.</li>
    <li>Baca <b>tabel hidrostatik</b> kapal pada quarter mean itu, lalu isi angkanya.</li>
    <li>Ketuk <b>Simpan</b>, lalu isi nama kapal, waktu, dan pilih <b>Awal</b>.</li>
    <li>Setelah kegiatan selesai, ulangi semuanya sebagai survei <b>Akhir</b>.</li>
    <li>Buka <b>Laporan › Draft Survey › Laporan Berat Muatan</b>, ketuk <b>Buat Laporan</b>, pilih kedua survei, lalu pilih Muat atau Bongkar.</li></ol>
    <p class="small muted">Akun Umum hanya memakai kalkulatornya, tanpa menyimpan dan membuat laporan.</p>`),
  dssarat: sec('dssarat', 'Membaca draft kapal', `<p><b>Draft</b> adalah dalamnya badan kapal yang terbenam, dari dasar kapal sampai permukaan air. Angkanya dicat di lambung, di enam tempat: depan (haluan), tengah, dan belakang (buritan), masing-masing sisi kiri dan kanan.</p>${htmlBacaSarat()}
    <p>Cara mengenali depan dan belakang: haluan runcing, sedangkan buritan biasanya tempat anjungan, cerobong, dan baling-baling. Kiri dan kanan dilihat dari dalam kapal dengan menghadap ke depan (haluan).</p>
    <div class="k3"><div id="pdKapal">${svgKapal3d(CONTOH_SARAT, { lbp: 180 })}</div><p
      class="k3-ket"><small>Contoh: kapal miring ke kanan dan buritannya lebih dalam. Geser untuk memutar.</small></p></div>
    <ul><li>Baca sedekat mungkin dengan permukaan air, dari perahu bila perlu.</li><li>Bila berombak, catat air tertinggi dan terendah di beberapa ombak, lalu ambil tengahnya. Coba di simulasi di atas. Di kalkulator, ketuk tombol bergambar ombak di kolom draftnya.</li><li>Kapal hanya bisa miring ke satu sisi. Bila haluan dan buritan lebih dalam di kanan tetapi tengahnya lebih dalam di kiri, ada bacaan yang salah.</li></ul>`),
  dsjarak: sec('dsjarak', 'Jarak angka draft ke FP dan AP', `<p>Rumus memakai draft di titik ukur depan (FP), tengah kapal, dan titik ukur belakang (AP). Angka draft sering dicat sedikit bergeser dari titik itu, jadi bacaannya dikoreksi dengan jaraknya.</p>${htmlJarakSarat()}`),
  dsdensity: sec('dsdensity', 'Mengukur density air', `<p>Density air menentukan berat akhir. Air tawar di sungai lebih ringan dari air laut, jadi kapal yang sama terbenam lebih dalam.</p>${htmlLangkah('hidro')}
    <ul><li>Ambil air di samping kapal, bersamaan dengan membaca draft. Jauhkan dari pipa buangan kapal.</li><li>Bila air tawar dan air laut mungkin bercampur, ambil di beberapa kedalaman dan beberapa tempat, lalu rata-ratakan.</li><li>Baca segera setelah air diambil, sebelum suhunya berubah.</li><li>Isi angkanya di Langkah 4 <b>Draft Survey</b>, bukan 1,025 sebagai perkiraan.</li></ul>${htmlGeser('apung')}`),
  dstabel: sec('dstabel', 'Membaca tabel hidrostatik', `<p>Tabel ini ada di buku stabilitas kapal. Angkanya dibaca pada <b>quarter mean</b>, bukan pada draft rata-rata biasa.</p>${htmlTabelHidro()}
    <ul><li>Bila quarter mean ada di antara dua baris, ketuk <b>Draft ada di antara dua baris?</b>. Angkanya dihitung sendiri.</li><li>Tabel yang sering dipakai bisa disimpan di <b>Data Master › Kapal</b>, lalu terisi dengan satu ketukan.</li></ul>`),
  dsmacam: sec('dsmacam', 'Macam-macam tabel hidrostatik', `<p>Isi dan nama kolom tabel hidrostatik berbeda di setiap galangan. Yang dicari tetap sama: <b>draft, displacement, TPC, MTC, dan LCF</b>. Kolom lain boleh dilewati.</p>${htmlBuku()}
    <h3 class="pd-sub">Nama kolom di buku kapal</h3>
    <div class="pd-terms">
      <div><b><span data-tetap>Displacement</span></b><span>Pakai DISP(E), DIS.(A), atau extreme. Jangan pakai DISP(M), DIS.(N), moulded, atau deadweight.</span></div>
      <div><b><span data-tetap>LCF</span></b><span>Ditulis juga MF atau XF. Jangan tertukar dengan LCB atau MB di sebelahnya.</span></div>
      <div><b><span data-tetap>TPC</span></b><span>Berat per 1 cm draft. Bila hanya ada WPA, TPC kira-kira = WPA × 1,025 ÷ 100.</span></div>
      <div><b><span data-tetap>MTC</span></b><span>Ditulis juga MCT atau MCTC. Yang diisi di SMARTS adalah selisih dua MTC.</span></div>
      <div><b>Boleh dilewati</b><span>LCB, VCB, KB, KMT atau TKM, KML atau LKM, WSA, CB, CM, CP, dan CW. Semuanya untuk stabilitas dan rancangan kapal.</span></div>
    </div>
    <h3 class="pd-sub">Mengisi LCF sesuai buku kapal</h3>
    <p>Arti plus dan minus LCF berbeda di setiap buku kapal. Di Langkah 3, pilih cara ukur yang sama dengan buku kapalnya, lalu ketik angka dan tandanya apa adanya. Jangan membalik tandanya sendiri.</p>
    <ul><li>Dari tengah kapal, plus ke buritan: pilih <b>plus ke belakang</b>.</li>
      <li>Dari tengah kapal, plus ke haluan: pilih <b>plus ke depan</b>.</li>
      <li>Dari AP: pilih <b>Dari AP</b>. Untuk LBP 180, tengah kapal ada di 90 m, jadi LCF 92 berarti 2 m di depan tengah kapal.</li></ul>
    <p><b>Tidak ada keterangan tandanya?</b> Lihat baris draft terkecil. Pada kapal curah, LCF di baris itu umumnya ada di depan tengah kapal. Pastikan lagi ke mualim I.</p>
    <h3 class="pd-sub">Bentuk tabel yang perlu diperhatikan</h3>
    <ul><li><b>Terbagi dua bagian.</b> Displacement dan LCF di halaman depan, TPC dan MTC di halaman lanjutannya. Pastikan baris draft-nya sama.</li>
      <li><b>Memakai draft moulded.</b> Isi tebal pelat dasar di Langkah 3, misalnya 20 mm. SMARTS membaca tabel pada 8,020 − 0,020 = 8,000 m.</li>
      <li><b>Tabel tongkang tanpa MTC dan LCF.</b> Bila trimnya 0, keduanya boleh dikosongkan. Bila ada trim, minta angkanya ke pemilik tongkang.</li>
      <li><b>Terpisah per trim.</b> Displacement-nya sudah dikoreksi trim. Isi LCF dan selisih MTC dengan 0 supaya tidak terhitung dua kali.</li>
      <li><b>Untuk air tawar.</b> Tabel tongkang sungai kadang memakai density 1,000. Isi angka itu di kolom Density tabel.</li>
      <li><b>Satuan Inggris.</b> Draft × 0,3048 (kaki ke meter), displacement × 1,016 (long ton ke MT), dan TPC = TPI × 0,4.</li>
      <li><b>Skala deadweight.</b> Berupa gambar mistar. Pakai untuk memeriksa kewajaran saja.</li></ul>`),
  dstangki: sec('dstangki', 'Membaca tabel tangki kapal', `<p>Ballast, air tawar, dan bahan bakar diukur dengan sounding di tiap tangki kapal, lalu dibaca di tabel tangkinya. Tabel kapal biasanya punya beberapa kolom trim.</p>${htmlGeser('tangki')}
    ${htmlTabelTangkiKapal()}
    <ol><li>Cocokkan nama tangkinya. P berarti kiri, S kanan, dan C tengah.</li>
      <li>Periksa arti tanda trim. Di tabel contoh, minus berarti buritan lebih dalam, <b>kebalikan dari SMARTS</b>.</li>
      <li>Hitung volume pada trim 1,50 m, di tengah kedua kolom. Baris 1,20: (182,4 + 186,8) ÷ 2 = 184,6. Baris 1,30: (198,6 + 203,2) ÷ 2 = 200,9.</li>
      <li>Hitung volume pada sounding 1,23 m: 184,6 + (3 ÷ 10) × 16,3 = <b>189,5 m³</b>.</li>
      <li>Bila kapal miring ke samping, tambahkan koreksi dari tabel heel.</li>
      <li>Kalikan density air ballast yang diukur: 189,5 × 1,025 = <b>194,2 MT</b>. Jumlahkan semua tangki, lalu isi di Draft Survey.</li></ol>
    <h3 class="pd-sub">Tiga bentuk koreksi trim dan heel</h3>
    <ul><li><b>Volume langsung per trim</b>, seperti contoh di atas. Kolom Koreksi Trim / List di menu Sounding dikosongkan.</li>
      <li><b>Koreksi sounding</b> dalam cm atau mm. Ditambahkan ke tinggi cairan sebelum membaca volume. Inilah yang diisi di kolom Koreksi Trim / List, dalam mm.</li>
      <li><b>Koreksi volume</b> dalam m³. Ditambahkan ke volume, bukan ke tinggi.</li></ul>
    <p>Percayai satuan yang tertulis di kepala tabel. Bila halaman penjelasannya menyebut satuan lain, tanyakan ke mualim I.</p>
    <h3 class="pd-sub">Yang sering terlewat</h3>
    <ul><li>Sounding 0 belum tentu kosong. Air bisa tersisa di bawah atau jauh dari pipa sounding.</li>
      <li>Tangki yang disebut penuh tetap dibuktikan: air keluar dari semua pipa udaranya, atau disounding.</li>
      <li>Tabel hanya berlaku sampai batas trimnya. Bila trim kapal lebih besar, minta kapal diratakan dulu.</li>
      <li>Tabelnya tidak punya koreksi? Untuk tangki berbentuk kotak, kurangi sounding dengan trim × jarak pipa di belakang titik tengah tangki ÷ LBP. Ini hanya perkiraan dan tidak berlaku bila tangki hampir kosong atau hampir penuh.</li></ul>`),
  dsrumus: sec('dsrumus', 'Rumus draft survey', `<ol>
    <li><b>Quarter mean</b> = (haluan + buritan + 6 × tengah) ÷ 8. Untuk tongkang kotak: (haluan + buritan + 4 × tengah) ÷ 6</li>
    <li><b>Koreksi trim 1</b> = trim × LCF × TPC × 100 ÷ LBP</li>
    <li><b>Koreksi trim 2</b> = trim² × 50 × selisih MTC ÷ LBP</li>
    <li><b>Koreksi list</b>, bila kapal miring ke samping = 6 × selisih TPC × selisih draft tengah kiri dan kanan. TPC-nya dibaca pada kedua draft itu.</li>
    <li><b>Displacement terkoreksi</b> = (displacement tabel + koreksi trim 1 + koreksi trim 2 + koreksi list) × density air ÷ density tabel</li>
    <li><b>Displacement bersih</b> = displacement terkoreksi − ballast, air tawar, bahan bakar, dan lainnya</li>
    <li><b>Berat muatan</b> = selisih displacement bersih awal dan akhir</li></ol>
    <p class="small muted">Trim = draft buritan − draft haluan. Di rumus ini, LCF plus bila di belakang tengah kapal.</p>${htmlGeser('lengkung')}${htmlGeser('trim')}`),
  dskonstanta: sec('dskonstanta', 'Konstanta kapal, wajarnya berapa?', `<p><b>Konstanta</b> = displacement bersih kapal kosong − lightship. Isinya berat yang tidak tercatat: perlengkapan, cat, lumpur di tangki, dan sisa muatan.</p>
    <ul><li>Umumnya <b>positif dan kecil</b>, puluhan sampai beberapa ratus MT.</li><li><b>Minus</b> berarti ada angka yang keliru: ballast atau bahan bakar kebesaran, displacement salah baris, atau lightship bukan milik kapal itu.</li><li><b>Terlalu besar</b> berarti mungkin masih ada muatan, atau ada ballast yang belum dicatat.</li></ul>
    <p>Aplikasi menolak hasil yang tidak mungkin dan menunjukkan angka mana yang perlu diperiksa.</p>`),
  dskeliru: sec('dskeliru', 'Kesalahan umum draft survey', `<ul>
    <li>Membaca draft saat air bergelombang tanpa mengambil rata-ratanya.</li>
    <li>Memakai density 1,025 tanpa mengukur, padahal air di sungai lebih tawar.</li>
    <li>Tanda LCF terbalik. Periksa di buku kapal dari mana LCF diukur.</li>
    <li>Tanda trim di tabel tangki terbalik. Sebagian buku memakai minus untuk trim ke buritan.</li>
    <li>Mengisi MTC, padahal yang diminta selisih dua MTC.</li>
    <li>Membaca kolom deadweight, padahal yang diminta displacement.</li>
    <li>Isi ballast berubah selama kegiatan, tetapi tidak dicatat ulang.</li>
    <li>Memakai berat hasil salin dari survei sebelumnya tanpa mengeceknya lagi.</li></ul>`),

  perbaikan: sec('perbaikan', 'Alur perbaikan data', htmlPerbaikan()),

  keliru: sec('keliru', 'Kesalahan yang sering terjadi', htmlKeliru()),

  apa: sec('apa', 'Apa itu sounding?', `
    <p><b>Sounding</b> adalah pengukuran tinggi cairan di dalam tangki timbun menggunakan <b>sounding tape</b>, yaitu pita ukur dengan pemberat (bandul) di ujungnya. Pita diturunkan dari <b>lubang ukur</b> (gauge hatch) di atap tangki sampai bandul menyentuh <b>meja ukur</b> (datum plate),
    lalu dibaca batas basahnya.</p>
    <p>Tinggi cairan diubah menjadi volume memakai <b>tabel kalibrasi tangki</b> (tabel tera). Volume itu dikoreksi karena dinding
    tangki memuai saat panas, lalu dikalikan <b>density</b> untuk mendapat berat (MT/KGM).</p>
    <div class="seg" id="segPdUkur" role="group" aria-label="Yang diukur"><button type="button" class="active" aria-pressed="true"
      data-pd="tinggi">Tinggi cairan</button><button type="button" aria-pressed="false" data-pd="ullage">Ullage</button></div>
    <div class="j-b12 k3 k3-tangki"><div id="pdTangki">${svgTangki(CONTOH_TANGKI)}</div><p class="k3-ket"><small>Contoh tangki. Geser untuk memutar.</small></p></div>
    <div class="pd-terms">
      <div><b>Simplo, duplo, triplo</b><span>Tiga kali pembacaan tinggi cairan; yang dipakai rata-ratanya.</span></div>
      <div><b>Ullage</b><span>Jarak dari titik acuan di lubang ukur turun ke permukaan cairan. Tinggi cairan = tinggi acuan − ullage. Pitanya cukup sampai permukaan, tidak sampai meja ukur.</span></div>
      <div><b>Meja ukur</b><span>Pelat acuan di dekat dasar tangki tempat bandul berhenti. Tingginya dari dasar tangki biasanya tercantum pada dokumen tabel kalibrasi.</span></div>
      <div><b>Tinggi terkoreksi</b><span>Bacaan + tinggi meja ukur = tinggi cairan dari dasar tangki, sesuai acuan tabel. Bila angka 0 di tabel dimulai dari meja ukur, bacaannya langsung dipakai dan tinggi meja diisi 0.</span></div>
      <div><b>Suhu kalibrasi</b><span>Suhu dinding tangki saat tabel dibuat. Selisih dengan suhu cairan dikoreksi memakai koefisien muai.</span></div>
      <div><b>Density</b><span>Massa jenis cairan (MT/KL) dari hasil uji, sesuai suhu cairan saat sounding.</span></div>
    </div>
    ${htmlSimulasi()}`),

  lapangan: sec('lapangan', 'Langkah sounding di lapangan', `${htmlLangkah('pita')}
    <ol class="pd-steps">
      <li><b>Siapkan</b> sounding tape (pita ukur), termometer, botol contoh, alat tulis, dan APD. Pastikan tabel kalibrasi tangki yang benar tersedia.</li>
      <li><b>Pastikan cairan sudah diam</b>: pompa mati, valve tertutup, dan permukaannya tidak bergelombang.</li>
      <li><b>Ukur tinggi cairan 3 kali</b> (simplo, duplo, triplo) dalam milimeter. Bila selisihnya lebih dari 3 mm, ulangi pengukuran. Aplikasi akan memberi peringatan. Di Kalkulator, duplo dan triplo boleh dikosongkan.</li>
      <li><b>Ukur suhu di 3 titik</b>: atas, tengah, bawah cairan. Turunkan termometer elektronik (atau termometer dalam wadah) lewat gauge hatch (lubang ukur) ke tiap kedalaman, lalu tunggu angkanya stabil. Di Kalkulator, satu suhu saja sudah cukup.</li>
      <li><b>Ambil contoh barang</b> bila diperlukan, dengan cara yang representatif (lihat bagian Pengambilan contoh barang), lalu catat jumlah/kemasannya untuk BA Pengambilan Contoh.</li>
      <li>Lakukan sounding <b>awal</b> (sebelum muat) dan <b>akhir</b> (sesudah muat). Jumlah barang = hasil awal − hasil akhir.</li>
    </ol>`),

  sampling: sec('sampling', 'Pengambilan contoh barang (sampling)', `
    <p class="small">Rujukan: <b>PER-24/BC/2024</b> tentang Petunjuk Teknis Pengambilan Contoh Barang, Lampiran huruf D
      (minyak dan lemak dari tumbuhan dan hewan, termasuk CPO dan turunannya; acuan ISO 5555:2001 dengan modifikasi).
      Contoh barang harus <b>mewakili keseluruhan barang</b> (lot) yang akan diuji.</p>

    ${htmlLangkah('contoh')}
    <div class="pd-terms">
      <div><b>Empat hal yang perlu diperhatikan</b><span>K3 (alat keselamatan), keterwakilan barang secara menyeluruh, kecukupan jumlah contoh untuk uji laboratorium, serta cuaca dan kondisi lingkungan yang memungkinkan (PER-24/BC/2024 Pasal 3).</span></div>
      <div><b>Jumlah minimal</b><span>250 mL untuk cairan; 250 gram untuk semi padat dan padatan.</span></div>
      <div><b>Homogen dulu</b><span>Bila barang terdiri dari dua fase (padat &amp; cair) atau berlapis, homogenkan dengan pengadukan dan/atau pemanasan sebelum diambil.</span></div>
    </div>

    <h3 class="pd-sub">Sebelum mengambil</h3>
    <ol class="pd-steps">
      <li>Periksa dokumen pelengkap pabean dan <b>instruksi pemeriksaan</b>; pastikan barang sesuai dokumen.</li>
      <li>Baca label barang dan <b>MSDS</b>; pahami sifatnya (mudah terbakar, panas, dll.).</li>
      <li>Siapkan alat keselamatan, alat sampling (mis. bottle/zone sampler), dan <b>wadah yang bersih dan kering</b>.</li>
      <li>Minta pemilik barang/kuasanya menyiapkan tangki dan <b>menyaksikan</b> pengambilan.</li>
      <li>Tentukan sampling point (titik pengambilan contoh). Ambil di tempat yang terlindung dari debu, hujan, dan perubahan suhu.</li>
    </ol>

    <h3 class="pd-sub">Tangki silinder vertikal (tangki darat atau tangki kapal)</h3>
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
          <input class="input" id="sampH" inputmode="decimal" placeholder="12546" value="${tinggi ? Math.round(tinggi) : ''}"></label>
        ${tinggi ? '<p class="j-4-2-0 tiny muted">Terisi dari tinggi terkoreksi di Kalkulator.</p>' : ''}
        <div id="sampOut" class="pd-samp-out"></div>
      </div>
    </div>
    <p class="small">Sounding tangkinya sudah tersimpan? Buka <b>Laporan › Sounding › Laporan Hitung</b>, lalu ketuk <b>Lembar Contoh</b> (ikon labu). Kedalaman dan volume tiap pengambilan sudah dihitung, dan catatannya ikut terisi di Laporan BA.</p>
    <p class="tiny muted">Catatan: teks PER-24 menulis titik <i>top</i> pada "sepersepuluh tinggi cairan dari dasar" dan <i>bottom</i> pada
      "9/10 tinggi cairan dari dasar". Agar sesuai label top/bottom dan acuan ISO 5555, SMARTS menghitung titik atas = 1/10 kedalaman
      di bawah permukaan dan titik bawah = 1/10 tinggi cairan dari dasar. Bila kantor/BLBC Anda menafsirkan lain, ikuti arahan tersebut.</p>

    <h3 class="pd-sub">Tangki mobil, tangki horizontal, dan isotank</h3>
    <p class="small">Caranya sama: barang homogen 5 titik (atas, 3× tengah, bawah), tidak homogen setiap 30 cm (10 cm pada lapisan berbeda).</p>

    <h3 class="pd-sub">Dari pipa (saat dipompa)</h3>
    <p class="small">Atur flow rate agar alirannya cukup deras dan tercampur (turbulen). Setelah flow rate dan tekanan stabil, ambil contoh dengan jeda waktu dan volume yang sama sampai jumlah minimal tercapai:</p>
    <table class="pd-eg">
      <tr><td>Bobot isi tangki ≤ 20 ton</td><td><b>1 L</b></td></tr>
      <tr><td>&gt; 20 s.d. 50 ton</td><td><b>5 L</b></td></tr>
      <tr><td>&gt; 50 s.d. 500 ton</td><td><b>10 L</b></td></tr>
    </table>
    <p class="small">Flexitank: diambil saat pemuatan dengan pipa khusus 30 cm (dripcock &amp; butterfly valve), minimal <b>5 L</b>; atau setelah terisi lewat tutup atas dengan cara 5 titik / tiap 30 cm.</p>

    <h3 class="pd-sub">Setelah mengambil</h3>
    <ol class="pd-steps">
      <li>Contoh dari <b>setiap tangki dibagi dua</b>: satu bagian disimpan petugas sebagai <b>arsip</b>.</li>
      <li>Bagian lainnya dari tangki-tangki yang jenis/karakternya sama (warna, bau, bentuk) <b>dicampur hingga homogen</b>, lalu diambil secukupnya untuk uji laboratorium.</li>
      <li>Tuang ke wadah yang bersih, kering, dan <b>tertutup rapat</b>.</li>
      <li>Beri <b>label</b> dan <b>tanda pengaman (segel)</b>. Label memuat: no. &amp; tgl. permohonan, nama barang, bentuk/warna/bau, nama perusahaan, nama/no./tgl. dokumen, nama pemohon, catatan.</li>
      <li>Simpan di tempat yang terlindung dari cahaya, perubahan suhu, dan lembap.</li>
      <li>Catat hasilnya di lembar instruksi pemeriksaan, lalu buat <b>BA Pengambilan Contoh Barang</b> (SMARTS membuatnya otomatis dengan susunan yang merujuk PER-24/BC/2024 angka 3.7).</li>
    </ol>`),

  pakai: sec('pakai', 'Cara memakai aplikasi', `
    <p><b>Baru pertama kali?</b> Kalkulator <b>Sounding</b> dan <b>Draft Survey</b> di HP tampil ringkas; ketuk <b>Lengkap</b> untuk memunculkan petunjuknya. Untuk mencoba, ketuk <b>Bantuan</b>, lalu <b>Coba Data Contoh</b>. Semua kolom terisi dan hasilnya langsung tampil; data contoh tidak disimpan.
      Ketuk <b>Siapkan</b> sebelum naik ke tangki atau membaca draft kapal.</p>
    <h3 class="pd-sub">Persiapan, cukup sekali</h3>
    <ol class="pd-steps">
      <li><b>Isi profil</b> (nama, NIP, golongan, kantor) saat pertama kali membuka aplikasi.</li>
      <li><b>Laporan › Data Master</b> (opsional tapi menghemat waktu): simpan data <b>perusahaan</b>, <b>pengguna jasa</b> (penanda tangan perusahaan), <b>tangki</b>
        (suhu kalibrasi, tinggi meja, koefisien muai), dan <b>kapal</b> (LBP, lightship, tabel hidrostatik). Format nomor BA dibentuk otomatis dari kode kantor Anda.</li>
    </ol>
    <h3 class="pd-sub">Sounding: cairan di dalam tangki</h3>
    <ol class="pd-steps">
      <li>Buka menu <b>Sounding</b>. Pilih metode tabel (Interpolasi/Fraksi), isi tinggi &amp; suhu, data tangki (atau pilih tangki tersimpan),
        lalu nilai dari tabel kalibrasi. Gambar tangki menunjukkan <b>baris tabel mana yang harus dibaca</b>. Hasil langsung muncul di bawah.</li>
      <li>Ketuk <b>Simpan</b>, isi nomor tangki dan waktu. Lokasi dan pengguna jasa boleh menyusul saat membuat Laporan BA. Laporan Hitung (PDF) bisa langsung dibuka atau dibagikan.</li>
      <li id="pd-ba">Setelah sounding awal dan akhir tersimpan, buka <b>Laporan › Sounding › Laporan BA</b>, lalu ketuk <b>Buat Laporan BA</b>. Pilih pasangan awal/akhir untuk setiap tangki
        (pilihan otomatis disaring per tangki). Gunakan <b>Kosong (0)</b> bila tangki kosong saat awal/akhir.</li>
      <li>Isi jenis barang, bentuk fisik, sarana pengangkut, data contoh, nomor &amp; tanggal BA, dan dasar dokumennya (Form 3D, PEB, atau PIB), lalu <b>Simpan</b>.</li>
      <li>Ketuk <b>Cetak PDF BA</b> untuk membuat PDF: BA Pemeriksaan Fisik (dengan lembar lanjutan bila lebih dari satu tangki) dan BA Pengambilan Contoh Barang.
        Bagikan lewat WhatsApp/email atau cetak.</li>
    </ol>
    <p><b>Tangki yang belum tersimpan</b> bisa ditambahkan langsung di langkah 2 Kalkulator lewat <b>Tangki baru</b>, lalu tinggal dipilih untuk sounding berikutnya.</p>
    <p><b>Tangki kapal</b> (air ballast, bahan bakar, muatan): di langkah 2 pilih <b>Tangki Kapal</b>, lalu isi koreksi trim/list dari tabel kapal. Hasilnya bisa dicetak sebagai Laporan Hitung, tetapi tidak dipakai di Laporan BA.</p>
    <h3 class="pd-sub">Draft survey: curah padat di kapal</h3>
    <ol class="pd-steps">
      <li>Buka menu <b>Draft Survey</b>. Pilih kapal tersimpan atau ketik data kapalnya, lalu isi <b>enam bacaan draft</b>. Aplikasi menampilkan quarter mean.</li>
      <li>Baca <b>tabel hidrostatik</b> pada quarter mean itu, lalu isi angkanya. Bila tabelnya sudah ada di Data Master, ketuk <b>Isi dari tabel kapal</b>.</li>
      <li>Isi density air dan berat selain muatan (ballast, air tawar, bahan bakar). <b>Displacement bersih</b> langsung muncul di bawah.</li>
      <li>Ketuk <b>Simpan</b>, lalu isi nama kapal, waktu, dan pilih <b>Awal</b>.</li>
      <li>Sesudah muat atau bongkar, isi lagi sebagai survei <b>Akhir</b>. Data kapalnya sudah terisi.</li>
      <li>Buka <b>Laporan › Draft Survey › Laporan Berat Muatan</b>, ketuk <b>Buat Laporan</b>, pilih kedua survei, lalu pilih Muat atau Bongkar.</li>
      <li>Ketuk <b>Laporan Berat Muatan</b> di kartunya untuk membuat PDF. Bagikan lewat WhatsApp/email atau cetak.</li>
    </ol>
    <p>Cara membaca draft dan tabelnya ada di topik <b>Draft survey di kapal</b>.</p>
    <h3 class="pd-sub">Sesudah tersimpan</h3>
    <p>Semua hasil ada di menu <b>Laporan</b>, terbagi menjadi <b>Sounding</b> dan <b>Draft Survey</b>. Di sana Anda bisa mencari, mengubah, menghapus, dan membuat rekap bulanan.</p>`),

  metode: sec('metode', 'Interpolasi atau fraksi?', `
    <p>Pakai metode yang sesuai dengan tabel kalibrasi tangki:</p>
    <div class="pd-two">
      <div class="pd-box"><b>Interpolasi</b><p>Tabel hanya berisi volume per 1 cm. Volume di antara dua baris dihitung sebanding sisa mm:</p>
        <code>V = V1 + (sisa mm ÷ 10) × (V2 − V1)</code></div>
      <div class="pd-box"><b>Fraksi</b><p>Tabel punya lampiran volume per mm (tabel fraksi). Volume = baris cm + nilai fraksi sisa mm:</p>
        <code>V = V(cm) + V fraksi(mm)</code></div>
    </div>
    <h3 class="pd-sub">Membaca tabel, metode interpolasi</h3>${htmlGeser('interpolasi')}${htmlTabelKalibrasi('interpolasi', true)}
    <h3 class="pd-sub">Membaca tabel, metode fraksi</h3>${htmlTabelKalibrasi('fraksi', true)}`),

  contoh: sec('contoh', 'Rumus &amp; contoh perhitungan sounding', `
    <p class="small muted">Rumus draft survey ada di topik <b>Draft survey di kapal</b>.</p>
    <h3 class="pd-sub">Urutan rumus</h3>
    <ol class="rumus">
      <li>Tinggi rata-rata = (simplo + duplo + triplo) ÷ 3</li>
      <li>Tinggi terkoreksi = tinggi rata-rata + tinggi meja ukur (tidak ditambah bila tabel dihitung dari meja ukur)</li>
      <li>Interpolasi: V app = V1 + (sisa mm ÷ 10) × (V2 − V1). Fraksi: V app = V tabel + V fraksi</li>
      <li>Faktor koreksi = 1 + (suhu cairan − suhu kalibrasi) × koefisien muai, dibulatkan 5 desimal (API MPMS 12.1.1)</li>
      <li>V obs = V app × faktor koreksi; Volume (KL) = V obs ÷ 1.000</li>
      <li>Massa (MT) = Volume (KL) × density (MT/KL); KGM = MT × 1.000</li>
      <li>Hasil per tangki = sounding awal − sounding akhir; Jumlah barang = total seluruh tangki</li>
    </ol>
    <h3 class="pd-sub">Tambahan, hanya bila isiannya dipakai</h3>
    <ul>
      <li><b>Ullage</b>: tinggi cairan = tinggi acuan − ullage rata-rata</li>
      <li><b>Air bebas</b>: dikurangkan dari V app sebelum dikali faktor koreksi</li>
      <li><b>Atap apung</b>: V obs dikurangi berat atap ÷ density pada suhu cairan. Bila tabelnya sudah memuat koreksi atap, yang dikurangkan hanya selisihnya</li>
      <li><b>Minyak bumi</b>: volume 15 °C = Volume (KL) × VCF, lalu × (1 − BSW ÷ 100). Massa = volume itu × density 15 °C. Untuk massa di udara, density dikurangi 0,0011</li>
    </ul>
    <h3 class="pd-sub">Contoh dengan angka</h3>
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
    <p class="small"><b>Tabel mulai dari meja ukur?</b> Tinggi meja tidak ditambahkan. Pada contoh ini yang dicari di tabel adalah 12,346 m, bukan 12,546 m, dan di Kalkulator tinggi mejanya diisi 0.</p>
    <p class="tiny muted">Setiap tahap dibulatkan satu kali saja (angka 5 ke atas dibulatkan naik, di bawah 5 dibulatkan turun) dan hasilnya dipakai di tahap berikutnya: tinggi 1 mm, suhu 0,1 °C,
      faktor koreksi 5 desimal (API MPMS 12.1.1), volume liter 3 desimal, KL dan MT 3 desimal, KGM bilangan bulat. Pengaturan ada di Setelan › Pembulatan.</p>
    <div class="j-a8 pd-terms">
      <div><b>Density yang dipakai</b><span>Density harus pada <b>suhu cairan saat sounding</b> (PER-11: density cairan pelaksanaan sounding, MT/KL). Bila laboratorium memberi density pada suhu acuan (mis. 15 °C), koreksi dulu ke suhu sounding; untuk minyak nabati koreksinya sekitar 0,00068 kg/L per °C. Bila kontrak memakai berat di udara (<i>in air</i>), pakai density in air (sekitar 0,0011 kg/L lebih kecil dari density in vacuo).</span></div>
      <div><b>Koefisien muai tangki</b><span>Isi sesuai yang tercantum di tabel kalibrasi tangki (umumnya 0,0000348 per °C), karena tabel itulah dokumen tera resminya. Standar API MPMS 12.1.1 memakai 2α (sekitar 0,000023 untuk baja), jadi hasilnya bisa sedikit berbeda dari laporan surveyor yang memakai API. SMARTS memakai suhu cairan sebagai suhu dinding tangki.</span></div>
    </div>`),

  hemat: sec('hemat', 'Fitur yang menghemat waktu', `
    <h3 class="pd-sub">Di Kalkulator Sounding</h3>
    <div class="pd-terms">
      <div><b>Tabel kalibrasi tersimpan</b><span>Di <b>Laporan › Data Master › Tangki</b>, tempel tabelnya dari Excel atau buka berkas CSV. Bila kolom volumenya banyak, pilih dulu kolom yang dipakai.</span></div>
      <div><b>Salin tangki</b><span>Tangki sejenis cukup disalin dengan tombol <b>Salin</b>, lalu ubah nomornya.</span></div>
      <div><b>Persen isi tangki</b><span>Isi kapasitas tangkinya di Data Master. SMARTS memperingatkan bila hasil hitung melebihi kapasitas itu.</span></div>
      <div><b>Koreksi trim tangki kapal</b><span>Tabel koreksinya cukup disimpan sekali per tangki. Sesudah itu koreksinya terisi sendiri sesuai trim dan tinggi cairan.</span></div>
      <div><b>Rekap Tangki Kapal</b><span>Di menu <b>Laporan</b>, buka satu sounding tangki kapal. Semua tangki kapal itu dijumlahkan dalam satu lembar yang bisa dicetak.</span></div>
      <div><b>Bandingkan Jumlah</b><span>Di Laporan BA dan Laporan Berat Muatan, hasil ukur bisa dibandingkan dengan jumlah di dokumen.</span></div>
    </div>
    <h3 class="pd-sub">Di Kalkulator Draft Survey</h3>
    <div class="pd-terms">
      <div><b>Draft saat berombak</b><span>Ketuk tombol bergambar ombak di kolom draft, lalu ketuk angka air tertinggi dan terendah. Rata-ratanya dihitung sendiri.</span></div>
      <div><b>LCF dari AP atau tengah kapal</b><span>Pilih cara bukunya, lalu ketik angkanya apa adanya. Pilihannya diingat untuk kapal itu.</span></div>
      <div><b>Berat selain muatan</b><span>Salin dari survei sebelumnya, atau jumlahkan dari sounding tangki kapal yang sudah tersimpan. Angka yang disalin tetap perlu dicek ulang.</span></div>
      <div><b>Muatan Sementara</b><span>Pilih kondisi <b>Antara</b> untuk survei di tengah muat atau bongkar. Tombol <b>Muatan Sementara</b> menunjukkan muatan sejak survei awal.</span></div>
      <div><b>Perbandingan konstanta</b><span>Saat laporan dibuat, konstanta kapal dibandingkan dengan laporan sebelumnya. Bila bedanya besar, ada peringatan.</span></div>
    </div>
    <h3 class="pd-sub">Memeriksa hasilnya</h3>
    <ul><li>Buka <b>Rincian Perhitungan</b> untuk melihat urutan hitungnya dan pengaruh salah baca, misalnya bila tinggi meleset 1 mm atau draft meleset 1 cm.</li><li>Di Draft Survey, ketuk satu barisnya untuk melihat rumus dan asal angkanya. Tombol <b>Dasar perhitungan</b> menampilkan semua angka sekaligus.</li></ul>`),

  akun: sec('akun', 'Akun, kunci data, dan cadangan', `
    <div class="pd-terms">
      <div><b>Mencoba tanpa daftar</b><span>Di halaman Masuk, ketuk <b>Coba tanpa daftar</b>. Kalkulator, simulasi, dan permainan bisa dipakai, tetapi isiannya tidak disimpan.</span></div>
      <div><b>Data terkunci di server</b><span>Untuk akun Pegawai. Sounding, laporan, dan Data Master dikunci di HP sebelum dikirim, jadi isinya tidak bisa dibaca di server. Akun lama menyalakannya di <b>Setelan › Akun › Kunci data</b>.</span></div>
      <div><b>Kode pemulihan, 8 kata</b><span>Dipakai untuk membuka data bila password lupa, dengan mengetiknya atau memilih file kode yang dulu diunduh. Simpan di tempat aman dan jangan dibagikan. Kode bentuk lama tetap berlaku.</span></div>
      <div><b>File cadangan</b><span>Buat di <b>Setelan › Cadangan Data</b>. File ini bisa dikunci dengan password, yang diminta lagi saat dipulihkan.</span></div>
    </div>
    <p>Password dan kode pemulihan sama-sama hilang? Data yang terkunci di server tidak bisa dibuka oleh siapa pun, termasuk pembuat aplikasi.</p>`),

  faq: sec('faq', 'Pertanyaan umum', `
    <div class="pd-faq">
      <p><b>Pakai Sounding atau Draft Survey?</b><br>Cairan di dalam tangki memakai <b>Sounding</b>. Curah padat di palka kapal, seperti batu bara atau pupuk, memakai <b>Draft Survey</b>.</p>
      <p><b>Apakah perlu internet?</b><br>Tidak. Setelah dipasang, semua fitur berjalan offline. Data tersimpan di HP Anda.</p>
      <p><b>Bagaimana memasang aplikasi?</b><br>Android (Chrome): buka Setelan › <b>Aplikasi</b>, lalu ketuk <b>Pasang</b>, atau pakai menu ⋮ › <i>Instal aplikasi</i>.
        iPhone (Safari): tombol <b>Bagikan</b> › <i>Tambah ke Layar Utama</i>. Jika dibuka dari WhatsApp/Instagram, buka dulu di Chrome/Safari.</p><button type="button"
          class="ke-tombol" data-tuju="Pasang Aplikasi">Buka di Setelan ›</button>
      <p><b>Ganti HP atau takut data hilang?</b><br>Setelan › <b>Cadangkan</b> untuk menyimpan file cadangan, lalu <b>Pulihkan</b> di HP baru.</p><button type="button"
        class="ke-tombol" data-tuju="Cadangan Data" data-pegawai>Buka di Setelan ›</button>
      <p><b>Kapan PIN diminta?</b><br>Saat membuat, mengubah, dan menghapus laporan BA; mencetak tidak perlu PIN. Laporan berat muatan tidak memakai PIN. Ganti PIN atau buat ulang bila lupa di Setelan › <b>PIN</b>.</p><button type="button"
        class="ke-tombol" data-tuju="PIN" data-pegawai>Buka di Setelan ›</button>
      <p><b>HP hilang atau pernah masuk di HP orang lain?</b><br>Setelan › <b>Perangkat &amp; sesi</b> › <b>Keluar dari semua</b>, lalu ganti password. Aktifkan juga <b>Kunci aplikasi</b> di Setelan agar aplikasi meminta PIN setelah ditinggalkan.</p><button type="button"
        class="ke-tombol" data-tuju="Perangkat & sesi">Buka di Setelan ›</button>
      <p><b>Hasil berbeda dengan aplikasi lama?</b><br>Versi lama membulatkan suhu ke 1 °C dan membulatkan berulang kali. Suhu 1 °C masih bisa dipilih di Setelan › Pembulatan, tetapi bertanda Non-API.</p><button type="button"
        class="ke-tombol" data-tuju="Pembulatan">Buka di Setelan ›</button>
      <p><b>Hasil BA negatif?</b><br>Sounding akhir lebih besar dari awal. Periksa apakah awal dan akhirnya tertukar.</p>
      <p><b>Dua survei draft tidak bisa dibuat laporan?</b><br>Nama kapal, data kapal, dan zona waktunya harus sama di kedua survei. Samakan lewat ikon pensil di kartu surveinya.</p>
      <p><b>Hasil draft survey bisa dipakai di Laporan BA?</b><br>Tidak. Laporan BA hanya memakai sounding tangki darat. Draft survey punya laporan sendiri, tanpa nomor BA.</p>
      <p><b>Nomor BA tidak terisi otomatis?</b><br>Format nomor dibentuk otomatis dari kode kantor. Bila kode kantor Anda belum ada di aplikasi, nomor diketik manual sampai kodenya ditambahkan lewat pembaruan aplikasi.</p>
      <p><b>Muncul pengingat "Belum sinkron"?</b><br>Ada data yang belum sampai ke server atau laporan yang belum mendapat nomor BA selama 1, 3, atau 7 hari. Sambungkan internet lalu ketuk <b>Sinkronkan</b>. Jangan menghapus data browser atau meng-uninstall aplikasi sebelum sinkron.</p>
      <p><b>Mengecek kode dokumen lain?</b><br>Di halaman hasil pindai QR, ketuk <b>← Cek kode lain</b> lalu ketik kode cek dokumen. Tombol <b>Cetak PDF</b> di halaman itu mencetak laporan seperti aslinya (untuk BA yang QR-nya terbit sejak versi 2.10).</p>
      <p><b>Arti tanda *) di BA Pemeriksaan Fisik?</b><br>Bagian bertanda *) (Data Umum dan Hasil <i>Sounding</i>) diisi bila jumlah barang ditetapkan dengan metode <i>sounding</i> tangki. Bila memakai cara lain (timbangan, flowmeter), bagian itu dikosongkan. Tanda ini sama di halaman pertama dan di Lembar Lanjutan.</p>
      <p><b>Nomor BA dari mana? Kenapa tidak bisa diketik?</b><br>Nomor BA-PFP dan BA-PCB diambil dari register pusat di server (satu urutan per format nomor kantor per tahun), sehingga tidak ada nomor ganda antarpetugas. Nomor terbit saat laporan disimpan. Bila offline, laporan tetap tersimpan dan nomornya terbit otomatis setelah online; PDF yang dicetak sebelum itu belum bernomor dan belum ber-QR. Nomor laporan yang dihapus dicatat BATAL dan tidak dipakai ulang.</p>
      <p><b>QR dokumen yang datanya diubah atau dihapus?</b><br>Saat dipindai, QR lama tampil <b>"Dokumen sudah DIUBAH"</b> (oranye, dengan tautan ke versi terbaru setelah dicetak ulang) atau <b>"Dokumen DIBATALKAN"</b> (merah) beserta tanggalnya. Halaman QR juga menampilkan setelan pembulatan yang dipakai saat menghitung.</p>
      <p><b>Apa itu Lembar Lanjutan?</b><br>Halaman pertama BA hanya memuat satu tangki. Tangki kedua dan seterusnya dicetak di Lembar Lanjutan (2 tangki per halaman), dan Jumlah Barang di halaman pertama adalah total semua tangki.</p>
    </div>`),

  hukum: sec('hukum', 'Peraturan rujukan &amp; standar', htmlPeraturan()),
  };
  return `<div class="pd-topik">
  ${htmlVideo()}
  ${contoh}
  ${GRUP.map(([judul, ket, ik, warna, isi]) => `<details class="pd-grup"><summary><i class="ik ${warna}">${ik}</i><span><b>${judul}</b><small>${ket}</small></span></summary>
    <div class="pd-grup-isi">${isi.map((k) => bagian[k]).join('')}</div></details>`).join('')}
</div>

  ${htmlAsisten()}
  `;
}

// ------------------------------------------------------------------ peta alur (gambar isometris)
/** Balok isometris: (x, y) = sudut depan bawah, w/d = lebar sisi kiri/kanan, t = tinggi. Tiga nada warna memberi kesan timbul. */
const balok = (x, y, w, d, t, [atas, kiri, kanan]) => {
  const k = 0.5;
  const p = (...v) => v.map((n) => Math.round(n * 10) / 10).join(' ');
  return `<path d="M${p(x, y)} L${p(x - w, y - w * k)} L${p(x - w, y - w * k - t)} L${p(x, y - t)}Z" fill="${kiri}"/>
    <path d="M${p(x, y)} L${p(x + d, y - d * k)} L${p(x + d, y - d * k - t)} L${p(x, y - t)}Z" fill="${kanan}"/>
    <path d="M${p(x, y - t)} L${p(x - w, y - w * k - t)} L${p(x - w + d, y - (w + d) * k - t)} L${p(x + d, y - d * k - t)}Z" fill="${atas}"/>`;
};
const silinder = (cx, atas, bawah, rx, ry, id) => `<path d="M${cx - rx} ${atas}V${bawah}A${rx} ${ry} 0 0 0 ${cx + rx} ${bawah}V${atas}Z" fill="url(#${id})"/>`;
const BIRU = ['#7fb2ea', '#2f6fb5', '#1d4f8a'];
const PUTIH = ['#ffffff', '#c9d6e6', '#aebfd4'];
const HIJAU = ['#7fd3a8', '#2f9d68', '#1f7a4e'];
const EMAS = ['#ffd98a', '#e0a02c', '#b87b14'];
/** Lembar dokumen miring di atas alasnya. */
const lembar = (x, y, warna) => balok(x, y, 26, 20, 3, warna);
/** Kapal dari samping. turun = seberapa dalam lambungnya terbenam, isi = ada muatan di palkanya. */
const kapal = (turun, isi = false) => `<g class="pa-apung"><g transform="translate(0 ${turun})">${isi
  ? '<path d="M34 37q8-13 16 0zM50 37q8-13 16 0z" fill="#4a4f57"/><path d="M34 37q8-13 11-6-5 1-7 6zM50 37q8-13 11-6-5 1-7 6z" fill="#7b828c"/>'
  : ''}
    <path d="M12 38V20h14v18z" fill="#f4f8fc" stroke="#9fb3c9"/><path d="M26 38V20l5 3v15z" fill="#aebfd4"/><path d="M15 24h8M15 29h8"
      stroke="#2f6fb5" stroke-width="2.500"/><path d="M15 20v-7h6v7z" fill="#e0a02c"/>
    <path d="M6 36H92L82 68q-1 3-5 3H18q-5 0-6-4z" fill="url(#paLambung)"/><path d="M6 36H92l-1.300 4H7z" fill="#7fb2ea"/></g></g>
    <path d="M2 62q11-5 23 0t23 0 23 0 23 0V80q-46 12-92 0z" fill="#5fa3e0" opacity=".72"/><path d="M2 62q11-5 23 0t23 0 23 0 23 0" fill="none"
      stroke="#fff" stroke-opacity=".8" stroke-width="1.500"/>`;
const bayang = '<ellipse cx="48" cy="82" rx="34" ry="8" fill="currentColor" opacity=".08"/>';
const GAMBAR = {
  ukur: `<defs><linearGradient id="paTangki"><stop offset="0" stop-color="#8fa6c0"/><stop offset=".35" stop-color="#e8eff7"/><stop offset="1" stop-color="#7389a3"/></linearGradient>
      <linearGradient id="paCair"><stop offset="0" stop-color="#d98f12"/><stop offset=".35" stop-color="#ffcf6b"/><stop offset="1" stop-color="#b87710"/></linearGradient></defs>
    ${silinder(48, 26, 76, 28, 8, 'paTangki')}${silinder(48, 48, 75, 25, 7, 'paCair')}<ellipse cx="48" cy="48" rx="25" ry="7" fill="#ffe1a0"/>
    <ellipse cx="48" cy="26" rx="28" ry="8" fill="#f4f8fc" stroke="#9fb3c9"/><ellipse cx="48" cy="26" rx="6" ry="2" fill="#5c7086"/>
    <g class="pa-turun"><path d="M48 8V72" stroke="#d8432f" stroke-width="2.4"/><path d="M44 70h8l-4 7z" fill="#7c2417"/><circle cx="48" cy="8" r="4" fill="#d8432f"/></g>`,
  hitung: `${balok(44, 82, 24, 26, 6, PUTIH)}${balok(44, 74, 21, 23, 2, BIRU)}
    <g fill="#fff" opacity=".95"><path d="M46 57l8-4 4 2-8 4zM36 62l8-4 4 2-8 4zM46 66l8-4 4 2-8 4zM36 53l8-4 4 2-8 4z"/></g>
    ${balok(70, 34, 8, 8, 14, EMAS)}${balok(52, 32, 8, 8, 8, HIJAU)}`,
  simpan: `${balok(48, 82, 28, 28, 9, BIRU)}${balok(48, 68, 28, 28, 9, HIJAU)}${balok(48, 54, 28, 28, 9, EMAS)}
    <path d="M38 31l7 4 13-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  lagi: `${silinder(48, 26, 76, 28, 8, 'paTangki')}${silinder(48, 66, 75, 25, 7, 'paCair')}<ellipse cx="48" cy="66" rx="25" ry="7" fill="#ffe1a0"/>
    <ellipse cx="48" cy="26" rx="28" ry="8" fill="#f4f8fc" stroke="#9fb3c9"/><path d="M48 36v18M41 48l7 8 7-8" fill="none" stroke="#1d4f8a"
      stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  ba: `${lembar(52, 84, BIRU)}${lembar(48, 74, PUTIH)}${lembar(44, 64, PUTIH)}
    <g stroke="#2f6fb5" stroke-width="2" stroke-linecap="round"><path d="M27 48l14 7M31 45.500l14 7M36 43l14 7"/></g>${balok(68, 40, 7, 7, 14, EMAS)}<ellipse cx="68"
      cy="20" rx="7" ry="6" fill="#b87b14"/>`,
  draft: `<defs><linearGradient id="paLambung" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3f7fc4"/><stop offset=".55"
    stop-color="#1d4f8a"/><stop offset=".56" stop-color="#d8432f"/><stop offset="1" stop-color="#8f2a1c"/></linearGradient></defs>
    ${kapal(0)}<circle cx="70" cy="50" r="13" fill="#fff" fill-opacity=".9" stroke="#e0a02c" stroke-width="3.500"/><path d="M79 60l8 9" stroke="#b87b14" stroke-width="5" stroke-linecap="round"/>
    <g stroke="#1d4f8a" stroke-width="2.200" stroke-linecap="round"><path d="M65 44h10M65 50h6M65 56h10"/></g>`,
  draftLagi: `${kapal(11, true)}<path d="M50 4v14M43 12l7 8 7-8" fill="none" stroke="#e0a02c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  cetak: `${balok(48, 84, 28, 26, 18, PUTIH)}${balok(46, 62, 18, 17, 2, BIRU)}<path d="M30 52l18-9V22l-18 9z" fill="#fff" stroke="#aebfd4"/>
    <g stroke="#2f6fb5" stroke-width="1.8" stroke-linecap="round"><path d="M34 36l10-5M34 41l10-5M34 46l7-3.500"/></g>
    <path d="M62 44l16-22 6 4-16 22-7 3z" fill="#e0a02c"/><path d="M62 44l6 4-7 3z" fill="#3a2a08"/>`,
};
/** Alur kerja, satu per jenis barang: { judul, ket, langkah: [gambar, judul, keterangan][], rumus: [dikurangi, pengurang, hasil], catatan }. */
const ALUR = [
  {
    judul: 'Sounding: cairan di dalam tangki', ket: 'Misalnya CPO, minyak, atau bahan kimia cair di tangki timbun.',
    langkah: [
      ['ukur', 'Ukur', 'Tinggi cairan 3 kali, suhu di 3 titik'],
      ['hitung', 'Hitung', 'Pilih tangki, isi volume tabel dan density'],
      ['simpan', 'Simpan', 'Jadi sounding awal, Laporan Hitung bisa dicetak'],
      ['lagi', 'Ukur lagi', 'Setelah pemuatan selesai: sounding akhir'],
      ['ba', 'Buat Laporan BA', 'Pilih pasangan awal dan akhir, isi data barang'],
      ['cetak', 'Cetak dan tanda tangan', 'Periksa isinya, lalu tanda tangani'],
    ],
    rumus: ['Sounding awal', 'Sounding akhir', 'Jumlah barang'],
    catatan: 'Sounding tangki kapal (ballast, bahan bakar, muatan) selesai di langkah 3. Hasilnya dicetak sebagai Laporan Hitung, bukan Laporan BA.',
  },
  {
    judul: 'Draft survey: curah padat di kapal', ket: 'Misalnya batu bara, pupuk, atau bungkil di palka kapal.',
    langkah: [
      ['draft', 'Baca draft', 'Enam angka di lambung, density air, dan isi ballast'],
      ['hitung', 'Hitung', 'Isi data kapal, draft, dan angka tabel hidrostatik'],
      ['simpan', 'Simpan', 'Jadi survei awal, data kapalnya bisa dipakai lagi'],
      ['draftLagi', 'Baca lagi', 'Setelah muat atau bongkar selesai: survei akhir'],
      ['ba', 'Buat Laporan', 'Pilih kedua survei, lalu Muat atau Bongkar'],
      ['cetak', 'Cetak dan tanda tangan', 'Periksa isinya, lalu tanda tangani'],
    ],
    rumus: ['Survei akhir', 'Survei awal', 'Berat muatan'],
    catatan: 'Yang dikurangkan adalah displacement bersihnya. Untuk bongkar, urutannya dibalik: survei awal − survei akhir.',
  },
];
const htmlAlur = () => `<p>SMARTS punya <b>dua alur kerja</b>. Pilih menurut barangnya.</p>
    ${ALUR.map((a, i) => `<h3 class="pd-sub" id="${i ? 'pd-alur-draft' : 'pd-alur-sounding'}">${a.judul}</h3><p class="small muted">${a.ket}</p>
    <ol class="alur">${a.langkah.map(([g, j, k]) => `<li><svg viewBox="0 0 96 92" aria-hidden="true">${bayang}${GAMBAR[g]}</svg><b>${j}</b><span>${k}</span></li>`).join('')}</ol>
    <div class="alur-rumus"><span>${a.rumus[0]}</span><i>−</i><span>${a.rumus[1]}</span><i>=</i><b>${a.rumus[2]}</b></div>
    <p class="j-10-2-0 tiny muted">${a.catatan}</p>`).join('')}
    <p class="j-14-2-0 tiny muted">Akun Umum memakai langkah 1 dan 2 saja di kedua alur, tanpa menyimpan.</p>`;

/** Gambar tangki dengan 5 titik sampling (barang homogen): silinder tembus pandang agar kedalaman titiknya terlihat. */
function svgSampling() {
  const titik = (y, n, warna, teks) => `<ellipse cx="68" cy="${y}" rx="48" ry="9" fill="${warna}" opacity=".13"/><ellipse cx="68" cy="${y}" rx="48"
    ry="9" fill="none" stroke="${warna}" stroke-width="1" stroke-dasharray="3 3" opacity=".8"/>
    ${Array.from({ length: n }, (_, i) => {
      const x = 68 + (i - (n - 1) / 2) * 24;
      return `<circle cx="${x}" cy="${y}" r="6" fill="${warna}"/><circle cx="${x - 1.8}" cy="${y - 2}" r="1.8" fill="#fff" opacity=".75"/>`;
    }).join('')}
    <line x1="116" y1="${y}" x2="128" y2="${y}" stroke="${warna}" stroke-width="1.5"/><text x="131" y="${y + 4}" font-size="11" fill="currentColor">${teks}</text>`;
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Titik pengambilan contoh pada tangki">
    <defs><linearGradient id="spCair"><stop offset="0" stop-color="#e09a1f" stop-opacity=".62"/><stop offset=".35" stop-color="#ffd98a"
      stop-opacity=".5"/><stop offset="1" stop-color="#c47f10" stop-opacity=".66"/></linearGradient>
      <linearGradient id="spKaca"><stop offset="0" stop-color="#7f97b2" stop-opacity=".45"/><stop offset=".3" stop-color="#fff"
        stop-opacity=".15"/><stop offset="1" stop-color="#7f97b2" stop-opacity=".5"/></linearGradient></defs>
    <path d="M18 34V174A50 11 0 0 0 118 174V34Z" fill="url(#spKaca)"/>
    <path d="M20 62V173A48 10 0 0 0 116 173V62Z" fill="url(#spCair)"/><ellipse cx="68" cy="62" rx="48" ry="10" fill="#ffe3a8" opacity=".85"/>
    <path d="M18 34V174A50 11 0 0 0 118 174V34" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.5"/>
    <ellipse cx="68" cy="34" rx="50" ry="11" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.5"/><ellipse cx="68" cy="34" rx="7" ry="2.4" fill="currentColor" opacity=".45"/>
    <text x="122" y="56" font-size="10" fill="currentColor" opacity=".7">permukaan</text>
    <text x="122" y="188" font-size="10" fill="currentColor" opacity=".7">dasar</text>
    <line x1="68" y1="10" x2="68" y2="160" stroke="#d8432f" stroke-width="1.8" stroke-dasharray="4 3"/>
    ${titik(73, 1, '#0353a4', 'atas · 1×')}
    ${titik(118, 3, '#1a8f5a', 'tengah · 3×')}
    ${titik(162, 1, '#c62845', 'bawah · 1×')}
  </svg>`;
}

/** Kejadian kecil yang akibatnya besar: [yang terjadi, akibatnya, yang benar]. Angkanya dihitung untuk tangki berdiameter 20 m berisi CPO (density sekitar 0,9). */
const KELIRU = [
  ['Hasil hitung salah', 'ukur', [
    ['Bacaan pita meleset 1 cm', 'Pada tangki berdiameter 20 m, selisihnya sekitar 3 KL atau hampir 3 ton.', 'Baca tiga kali di batas basah yang jelas. Ulangi bila selisihnya lebih dari 3 mm.'],
    [
      'Bandul tidak sampai ke meja ukur', 'Bandul tertahan endapan atau pita miring, sehingga tinggi terbaca keliru.',
      'Turunkan pita tegak lurus sampai terasa menyentuh pelat. Bandingkan dengan tinggi acuan (reference height) tangki.',
    ],
    [
      'Tinggi meja ukur terlewat atau dihitung dua kali', 'Meja 200 mm pada tangki yang sama setara sekitar 56 ton.',
      'Cek di dokumen tabel: tinggi dihitung dari meja ukur atau dari dasar tangki. Bila sudah dari meja ukur, isi 0.',
    ],
    ['Tabel kalibrasi milik tangki lain', 'Tangki yang tampak kembar tetap punya tabel berbeda.', 'Cocokkan nomor tangki dan masa berlaku tabel sebelum naik.'],
    [
      'Density 15 °C dipakai untuk cairan 50 °C', 'Berat CPO menjadi sekitar 2,6% terlalu besar, atau 26 ton untuk setiap 1.000 ton.',
      'Pakai density pada suhu cairan, atau pilih <b>Suhu lain</b> di Langkah 4 agar dikoreksi otomatis.',
    ],
    ['Suhu diukur di satu titik saja', 'Cairan di dekat pemanas bisa jauh lebih panas daripada di atasnya.', 'Ukur di atas, tengah, dan bawah, lalu tunggu angkanya diam.'],
    ['Diukur saat cairan masih bergerak atau berbusa', 'Permukaan bergelombang membuat tiga bacaan sama-sama salah.', 'Pastikan pompa mati dan valve tertutup, lalu tunggu permukaannya tenang.'],
    [
      'Isi pipa dan air di dasar tangki tidak diperiksa',
      'Pipa yang kosong saat sounding awal lalu penuh saat sounding akhir ikut terhitung sebagai muatan.',
      'Samakan keadaan pipa pada kedua sounding, dan catat bila ada air bebas di dasar.',
    ],
  ]],
  ['Dokumen bermasalah', 'dok', [
    ['Angka dicatat dari ingatan', 'Satu digit tertukar baru ketahuan setelah kapal berangkat.', 'Tulis di tempat, lalu bacakan ulang di depan saksi.'],
    ['Sounding awal dan akhir tertukar', 'Jumlah barang menjadi negatif atau berasal dari tangki lain.', 'Cocokkan nomor tangki dan jam pada kedua sounding sebelum membuat BA.'],
    ['Data diubah setelah dokumen ditandatangani', 'QR pada cetakan lama menampilkan "Dokumen sudah DIUBAH".', 'Cetak ulang, tanda tangani lagi, lalu tarik cetakan lama.'],
  ]],
  ['Kecelakaan kerja', 'aman', [
    ['Wajah tepat di atas lubang ukur saat dibuka', 'Uap dan gas yang terkumpul bisa membuat pusing atau pingsan di ketinggian.', 'Berdiri membelakangi angin, buka perlahan, lalu mundur sebentar.'],
    [
      'Masuk ke tangki untuk mengambil alat yang jatuh',
      'Tangki bisa kekurangan oksigen atau berisi gas beracun. Penolong yang menyusul tanpa alat sering ikut menjadi korban.',
      'Jangan masuk tanpa izin kerja ruang terbatas. Panggil petugas K3.',
    ],
    ['HP atau senter biasa di area mudah terbakar', 'Peralatan yang tidak kedap ledakan bisa menjadi sumber percikan.', 'Catat di kertas, lalu isi SMARTS setelah turun.'],
    [
      'Alat ukur diturunkan segera setelah pompa berhenti', 'Listrik statis pada cairan mudah terbakar belum hilang.',
      'Tunggu selama waktu yang ditentukan terminal, dan pastikan alat ukur tersambung ke badan tangki.',
    ],
    [
      'Naik tangga sambil memegang alat', 'Tangga dan atap yang licin oleh minyak atau hujan mudah membuat jatuh.',
      'Masukkan alat ke tas dan pegang pagar dengan kedua tangan. Jangan menginjak atap yang berkarat.',
    ],
    ['Cairan panas dianggap biasa', 'CPO umumnya dipanaskan sekitar 50 °C atau lebih. Percikannya bisa melukai mata dan kulit.', 'Pakai sarung tangan dan kacamata, terutama saat mengambil contoh.'],
    ['Tetap naik saat hujan atau petir', 'Tangki adalah titik tinggi dari logam.', 'Tunda sampai aman, dan catat alasannya. Jangan naik sendirian.'],
  ]],
];
const htmlKeliru = () => `<p class="small">Hal-hal berikut sering dianggap sepele. Contoh angkanya untuk tangki berdiameter 20 m berisi CPO.</p>
    ${KELIRU.map(([judul, kelas, isi]) => `<h3 class="pd-sub">${judul}</h3>
    <ul class="keliru ${kelas}">${isi.map(([apa, akibat, benar]) => `<li><b>${apa}</b><p>${akibat}</p><p class="benar">${benar}</p></li>`).join('')}</ul>`).join('')}
    <p class="tiny muted">Bagian keselamatan ini pengingat umum. Yang berlaku adalah prosedur K3 dan arahan petugas di terminal Anda.</p>`;

/** Memperbaiki data yang sudah tersimpan; tombol dan urutannya sama dengan kartu di menu Laporan. */
const htmlPerbaikan = () => `<div class="pd-two">
      <div class="pd-box"><b>Angka sounding keliru</b>
        <ol class="pd-steps ringkas-langkah">
          <li>Buka <b>Laporan › Sounding › Laporan Hitung</b>, lalu ketuk ikon pensil di kartunya.</li>
          <li>Perbaiki angkanya, lalu ketuk <b>Simpan Perubahan</b>.</li>
          <li>Laporan BA yang belum dicetak ikut berubah sendiri. Bila BA sudah dicetak, ketuk <b>Perbarui</b> pada pesan yang muncul, lalu masukkan PIN.</li>
          <li>Cetak ulang Laporan Hitung dan BA-nya.</li>
        </ol></div>
      <div class="pd-box"><b>Isi Laporan BA keliru</b>
        <ol class="pd-steps ringkas-langkah">
          <li>Buka <b>Laporan › Sounding › Laporan BA</b>, lalu ketuk ikon pensil di kartunya.</li>
          <li>Perbaiki isinya, ketuk <b>Simpan Perubahan</b>, lalu masukkan PIN.</li>
          <li>Cetak ulang dan tanda tangani kembali. Nomor BA tidak berubah.</li>
        </ol></div>
      <div class="pd-box"><b>Angka draft survey keliru</b>
        <ol class="pd-steps ringkas-langkah">
          <li>Buka <b>Laporan › Draft Survey › Laporan Berat Kapal</b>, lalu ketuk ikon pensil di kartunya.</li>
          <li>Perbaiki angkanya, lalu ketuk <b>Simpan Perubahan</b>.</li>
          <li>Laporan yang memakai survei itu ikut berubah sendiri. Bila sudah dicetak, ketuk <b>Perbarui</b> pada pesan yang muncul.</li>
          <li>Cetak ulang Laporan Berat Muatan-nya.</li>
        </ol></div>
      <div class="pd-box"><b>Isi Laporan Berat Muatan keliru</b>
        <ol class="pd-steps ringkas-langkah">
          <li>Buka <b>Laporan › Draft Survey › Laporan Berat Muatan</b>, lalu ketuk ikon pensil di kartunya.</li>
          <li>Perbaiki pilihan survei, kegiatan, atau keterangannya, lalu ketuk <b>Simpan</b>. PIN tidak diminta.</li>
          <li>Cetak ulang dan tanda tangani kembali.</li>
        </ol></div>
    </div>
    <p class="j-10-2-0 tiny muted">QR di cetakan lama menampilkan "Dokumen sudah DIUBAH", jadi pakai cetakan yang baru.</p>
    <p class="j-4-2-0 tiny muted">Nama perusahaan atau data tangki berubah? Perbaiki di Data Master. Nama dan identitas di dokumen yang belum dicetak ikut berubah sendiri; untuk data tangki atau dokumen yang sudah dicetak, ketuk ikon pensil di kartunya.</p>
    <p class="j-4-2-0 tiny muted">Data kapal di Data Master berubah? Survei yang sudah tersimpan tidak ikut berubah. Perbaiki lewat ikon pensil di kartu surveinya.</p>`;

/** Simulasi: geser tinggi dan suhu, lihat volume, density, dan beratnya berubah. Tangki silinder contoh bergaris tengah 20 m. */
const SIM = { d: 20, tinggiMaks: 12, suhuKal: 30, muai: 0.0000348, rho15: 0.9226, koef: 0.00068 };
const htmlSimulasi = () => `<div class="simulasi" id="simTangki">
      <h3 class="pd-sub">Coba sendiri</h3>
      <p class="small">Geser tinggi dan suhu cairan, lalu lihat pengaruhnya pada berat.</p>
      <div class="sim-isi">
        <svg viewBox="0 0 120 150" aria-hidden="true"><defs><linearGradient id="simCair"><stop offset="0" stop-color="#d98f12"/><stop offset=".35"
          stop-color="#ffcf6b"/><stop offset="1" stop-color="#b87710"/></linearGradient><clipPath id="simKlip"><path
            d="M12 8V132A48 11 0 0 0 108 132V8Z"/></clipPath></defs>
          <path d="M12 20V132A48 11 0 0 0 108 132V20" fill="var(--card)" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5"/>
          <g clip-path="url(#simKlip)"><g id="simBadan"><path d="M14 0V132A46 10 0 0 0 106 132V0Z" fill="url(#simCair)"/><ellipse cx="60" cy="0" rx="46" ry="9" fill="#ffe1a0"/></g></g>
          <ellipse cx="60" cy="20" rx="48" ry="10" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5"/>
          <path d="M60 4V128" stroke="#d8432f" stroke-width="2"/><path d="M56 126h8l-4 8z" fill="#7c2417"/></svg>
        <div class="sim-atur">
          <label for="simH">Tinggi cairan<b id="simHv" data-tetap></b></label><input type="range" id="simH" min="1" max="${SIM.tinggiMaks}" step="0.1" value="8">
          <label for="simT">Suhu cairan<b id="simTv" data-tetap></b></label><input type="range" id="simT" min="25" max="70" step="1" value="50">
        </div>
      </div>
      <dl class="sim-hasil" aria-live="polite"><div><dt>Volume</dt><dd id="simV" data-tetap></dd></div><div><dt>Density</dt><dd id="simD"
        data-tetap></dd></div><div class="utama"><dt>Berat</dt><dd id="simB" data-tetap></dd></div></dl>
      <p class="j-8-2-0 tiny muted">Pada tinggi yang sama, cairan yang lebih panas lebih ringan karena density-nya turun. Angkanya contoh: tangki berdiameter 20 m berisi CPO.</p>
    </div>`;
function pasangSimulasi(root) {
  const kotak = root.querySelector('#simTangki');
  if (!kotak) return;
  const q = (id) => kotak.querySelector(`#${id}`);
  const tulis = () => {
    const h = +q('simH').value; const t = +q('simT').value;
    const kl = (Math.PI / 4) * SIM.d ** 2 * h * (1 + (t - SIM.suhuKal) * SIM.muai);
    const rho = SIM.rho15 - SIM.koef * (t - 15);
    q('simHv').textContent = `${fmt(h, 1)} m`; q('simTv').textContent = `${t} °C`;
    q('simV').textContent = `${fmt(kl, 0)} KL`; q('simD').textContent = fmt(rho, 4); q('simB').textContent = `${fmt(kl * rho, 0)} MT`;
    q('simBadan').style.transform = `translateY(${132 - (h / SIM.tinggiMaks) * 108}px)`;
  };
  kotak.addEventListener('input', tulis);
  tulis();
}

const fmtMm = (v) => Math.round(v).toLocaleString('id-ID');

export function pasangPanduan(root = document) {
  pasangPeraturan(root);
  pasangSimulasi(root);
  pasangSimAir(root);
  pasangKapalMuat(root);
  pasangSimulasiPanduan(root);
  pasangBuku(root);
  pasangVideo(root);
  for (const [id, gambar] of [['#pdKapal', (x) => svgKapal3d(CONTOH_SARAT, { lbp: 180, putar: x })]]) {
    const el = root.querySelector(id);
    if (el) pasangPutar(el, (x) => { el.innerHTML = gambar(x); });
  }
  const tangki = root.querySelector('#pdTangki');
  if (tangki) {
    let contoh = CONTOH_TANGKI; let sudut = 0.5;
    const gambar = () => { tangki.innerHTML = svgTangki(contoh, sudut); };
    pasangPutar(tangki, (x) => { sudut = x; gambar(); });
    root.querySelector('#segPdUkur').onclick = (e) => {
      const b = e.target.closest('[data-pd]'); if (!b) return;
      contoh = b.dataset.pd === 'ullage' ? CONTOH_ULLAGE : CONTOH_TANGKI;
      for (const x of b.parentElement.children) { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); }
      gambar(); aturPil();
    };
  }
  const inp = root.querySelector('#sampH');
  const out = root.querySelector('#sampOut');
  if (!inp || !out) return;
  const tulis = () => {
    const h = parseFloat(String(inp.value).replace(/\./g, '').replace(',', '.'));
    const t = titikSampling(h);
    if (!t) { out.innerHTML = '<p class="tiny muted">Isi tinggi cairan untuk melihat kedalaman tiap titik.</p>'; return; }
    const baris = (nama, x, w) => `<tr><td><span class="pd-dot" data-css="background:${w}"></span>${nama}</td><td><b>${fmtMm(x.dariDasar)}</b> mm</td><td>${fmtMm(x.dariPermukaan)} mm</td></tr>`;
    out.innerHTML = `<table class="pd-eg pd-samp-tab">
      <tr><th>Titik</th><th>Dari dasar</th><th>Di bawah permukaan</th></tr>
      ${baris('Atas (1×)', t.atas, '#0353a4')}${baris('Tengah (3×)', t.tengah, '#1a8f5a')}${baris('Bawah (1×)', t.bawah, '#c62845')}
    </table>
    <p class="j-6-2-0 tiny muted">Bila tidak homogen: minimal <b>${t.titik30} titik</b> (tiap 30 cm dari permukaan sampai dasar), lebih rapat (tiap 10 cm) pada lapisan yang berbeda.</p>`;
  };
  inp.addEventListener('input', tulis);
  tulis();
}
