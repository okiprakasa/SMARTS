// Tab Panduan › Istilah & Latihan. Isinya sengaja ringkas: hanya yang dipakai petugas saat sounding dan mengambil contoh;
// selebihnya diarahkan ke situs Peta Produk Sawit. Teksnya berbahasa Indonesia (data-tetap: tidak lewat kamus.js).
//
// Dalam teks, {id|tulisan} menjadi istilah yang bisa diketuk. Istilah di dalam pop-up membuka pop-up berikutnya (bertingkat).
import { esc, fmt, round } from './util.js';

export const SITUS_CPO = 'https://okiprakasa.github.io/cpo/';

export const KATEGORI = [['sounding', 'Sounding'], ['sampling', 'Sampling'], ['barang', 'Jenis Barang'], ['mutu', 'Mutu'], ['dokumen', 'Dokumen']];

/** id: [kategori, nama, keterangan singkat, arti, kenapa penting bagi petugas, halaman di situs (opsional)] */
export const ISTILAH = {
  // ---------------------------------------------------------------- sounding
  sounding: ['sounding', 'Sounding', 'Mengukur tinggi cairan dalam tangki', 'Pengukuran tinggi cairan di tangki dengan pita berbandul lewat lubang ukur. Tingginya diubah menjadi volume memakai {tabel|tabel kalibrasi}, lalu menjadi berat memakai {density|density}.', 'Salah 1 cm pada tangki besar bisa berarti selisih beberapa ton. Karena itu tinggi dibaca {triplo|tiga kali}.'],
  triplo: ['sounding', 'Simplo, duplo, triplo', 'Bacaan pertama, kedua, ketiga', 'Tiga kali pembacaan tinggi cairan pada titik yang sama. Yang dipakai adalah rata-ratanya.', 'Bila bacaan terbesar dan terkecil berselisih lebih dari 3 mm (rentang API MPMS 3.1A), biasanya cairan belum tenang atau bandul tidak tegak. Ukur ulang, jangan dipaksakan.'],
  ullage: ['sounding', 'Ullage', 'Jarak dari titik acuan atas ke permukaan cairan', 'Ruang kosong di atas cairan, diukur dari {acuan|titik acuan} turun ke permukaan. Kebalikannya adalah tinggi cairan dari {meja|meja ukur} (innage).', 'SMARTS meminta tinggi cairan, bukan ullage. Bila tabelnya tabel ullage, ubah dulu: tinggi cairan = tinggi acuan − ullage.'],
  acuan: ['sounding', 'Titik acuan', 'Tanda tetap di bibir lubang ukur', 'Tanda di lubang ukur tempat pita dibaca. Jaraknya ke {meja|meja ukur} (tinggi acuan) tercantum di {tabel|tabel kalibrasi}.', 'Cocokkan tinggi acuan hasil ukur dengan yang tertulis. Bila lebih pendek, bandul mungkin tertahan {endapan|endapan} di dasar.'],
  meja: ['sounding', 'Meja ukur', 'Pelat tempat bandul berhenti', 'Pelat datar dekat dasar tangki, tepat di bawah lubang ukur. Tingginya dari dasar tangki ditambahkan ke bacaan pita.', 'Salah mengisi tinggi meja menggeser seluruh hasil. Isi 0 hanya bila tabel memang dihitung dari meja ukur.'],
  tabel: ['sounding', 'Tabel kalibrasi', 'Tinggi cairan → volume', 'Tabel resmi hasil tera yang menunjukkan volume tangki pada setiap tinggi cairan. Setiap tangki punya tabel sendiri. Sisa milimeter dihitung dengan {interpolasi|interpolasi} atau {fraksi|tabel fraksi}.', 'Periksa nomor tangki dan masa berlaku teranya sebelum membaca. Tabel tangki sebelah tidak bisa dipinjam walau bentuknya sama.'],
  interpolasi: ['sounding', 'Interpolasi', 'Menghitung nilai di antara dua baris tabel', 'Volume untuk sisa milimeter dihitung sebanding dari dua baris {tabel|tabel} yang mengapitnya: V1 + (sisa mm ÷ 10) × (V2 − V1).', 'V2 harus baris tepat sesudah V1. Salah baris langsung mengubah hasil.'],
  fraksi: ['sounding', 'Tabel fraksi', 'Volume per milimeter', 'Lampiran {tabel|tabel kalibrasi} berisi volume tambahan untuk 1 sampai 9 mm. Nilainya ditambahkan ke baris sentimeter.', 'Bila tabel fraksi dibagi per cincin tangki, pakai bagian yang sesuai tinggi cairan. Jangan tertukar dengan {fraksinasi|fraksinasi}, yaitu proses di pabrik.'],
  suhukal: ['sounding', 'Suhu kalibrasi', 'Suhu dinding tangki saat tabel dibuat', 'Suhu acuan {tabel|tabel kalibrasi}. Selisihnya dengan suhu cairan dikoreksi memakai {muai|koefisien muai}.', 'Nilainya tetap untuk tiap tangki. Jangan diisi suhu cairan hari ini.'],
  muai: ['sounding', 'Koefisien muai', 'Pemuaian tangki per 1 °C', 'Besar bertambahnya kapasitas tangki baja setiap naik 1 °C dari {suhukal|suhu kalibrasi}, umumnya 0,0000348.', 'Hitung jumlah nolnya. Kurang satu nol membuat koreksi sepuluh kali lebih besar.'],
  density: ['sounding', 'Density', 'Berat per volume (MT/KL)', 'Berat cairan untuk setiap volume. Makin panas cairan, makin ringan: minyak sawit turun sekitar 0,00068 MT/KL tiap naik 1 °C. CPO sekitar 0,89 pada 50 °C.', 'Pakai density pada suhu cairan yang baru diukur, bukan angka laboratorium pada suhu lain. Beda 10 °C menggeser berat sekitar 0,75%, atau ±7,5 ton untuk 1.000 ton.'],
  stratifikasi: ['sounding', 'Stratifikasi', 'Suhu atau mutu berlapis dalam tangki', 'Cairan di atas, tengah, dan bawah tidak sama, misalnya bagian bawah lebih dingin karena koil pemanas baru dinyalakan. Pada minyak sawit, lapisan bawah bisa kaya {stearin|stearin}.', 'Inilah alasan suhu diukur di tiga tempat dan {representatif|contoh} diambil dari beberapa kedalaman. Bila bedanya besar, minta isi tangki disirkulasi, tunggu tenang, lalu ukur ulang.'],
  endapan: ['sounding', 'Endapan dan air dasar', 'Lapisan di dasar tangki', 'Air dan kotoran lebih berat dari minyak sehingga mengumpul di dasar. Tinggi air bebas bisa dicek dengan pasta air pada bandul.', 'Air di dasar ikut terhitung sebagai minyak bila tidak dipisahkan. Contoh yang hanya diambil dari dasar juga tidak {representatif|mewakili}.'],
  trim: ['sounding', 'Trim dan list', 'Kemiringan kapal', 'Trim: kapal miring ke depan atau belakang. List: miring ke kiri atau kanan. Keduanya membuat bacaan tangki kapal tidak sama di setiap sisi.', 'Tangki kapal punya tabel koreksi trim dan list sendiri. SMARTS menghitung tangki darat, jadi koreksi itu perlu dilakukan dulu.'],

  // ---------------------------------------------------------------- sampling
  representatif: ['sampling', 'Contoh representatif', 'Contoh yang mewakili seluruh barang', 'Contoh yang susunannya sama dengan isi tangki. Dicapai dengan mengambil dari beberapa kedalaman, volume sama, lalu dicampur ({titik|5 titik} untuk barang {homogen|homogen}).', 'Hasil uji hanya sebaik contohnya. Contoh dari satu titik bisa memberi kesimpulan {hs|klasifikasi} yang salah.'],
  homogen: ['sampling', 'Homogen', 'Seragam di seluruh tangki', 'Susunan dan wujudnya sama dari atas sampai bawah. {cpo|CPO} yang dingin biasanya tidak homogen: ada bagian cair dan bagian padat.', 'PER-24/BC/2024 meminta barang dua fase atau berlapis dihomogenkan dulu dengan pengadukan dan/atau pemanasan. Bila tidak bisa, ambil setiap 30 cm, dirapatkan 10 cm pada lapisan berbeda.'],
  titik: ['sampling', 'Titik atas, tengah, bawah', 'Letak pengambilan contoh', 'Untuk barang {homogen|homogen}: 1 titik atas, 3 titik tengah, 1 titik bawah, volume sama, diambil berurutan dari atas ke bawah.', 'Mulai dari atas agar alat tidak mengaduk lapisan bawah ke atas. Kedalamannya dihitung otomatis di Panduan bagian 3.'],
  semipadat: ['sampling', 'Semi padat', 'Campuran kristal lemak dan minyak cair', 'Wujud {cpo|minyak sawit} pada suhu ruang: {stearin|bagian padat} mengkristal, {olein|bagian cair} tetap cair. Meleleh penuh di atas {leleh|titik leleh}-nya.', 'Jangan mengambil hanya bagian cairnya: contohnya menjadi lebih mirip olein. Minta dipanaskan dan diaduk dulu.'],
  pemanasan: ['sampling', 'Pemanasan tangki', 'Agar minyak cair dan seragam', 'Koil uap atau air panas menjaga minyak tetap cair. Kode praktik Codex CAC/RCP 36 menyebut suhu bongkar muat minyak sawit 50–55 °C dan olein 30–35 °C.', 'Setelah dipanaskan, beri waktu agar suhu merata. Ukur suhu di tiga tempat untuk memastikan tidak ada {stratifikasi|stratifikasi}.'],
  alatcontoh: ['sampling', 'Alat pengambil contoh', 'Bottle sampler, zone sampler', 'Wadah berpemberat yang diturunkan tertutup, dibuka di kedalaman yang dituju, lalu diangkat.', 'Harus bersih dan kering. Sisa minyak lain di alat cukup untuk mengubah {alb|ALB} atau {iod|bilangan iod} contoh.'],
  arsip: ['sampling', 'Contoh arsip', 'Bagian contoh yang disimpan', 'Contoh dari setiap tangki dibagi dua: satu disimpan petugas sebagai arsip, satu lagi untuk diuji.', 'Dipakai bila hasil uji dipersoalkan. Simpan tertutup rapat, bersegel, berlabel, jauh dari cahaya dan panas.'],

  // ---------------------------------------------------------------- barang
  cpo: ['barang', 'CPO', 'Crude Palm Oil · minyak sawit mentah', 'Minyak dari daging buah sawit yang belum dimurnikan. Jingga kemerahan karena {karoten|karoten} dan {semipadat|semi padat} pada suhu ruang. Pos 1511.10 {hs|BTKI}.', 'Warnanya kuning pucat padahal diberitahukan CPO? Kemungkinan sudah dimurnikan ({rbd|RBD}). Catat warna dan wujud apa adanya di BA.', 'bahan'],
  cpko: ['barang', 'CPKO', 'Crude Palm Kernel Oil · minyak inti sawit', 'Minyak dari inti (biji) sawit. Kaya asam laurat, kuning pucat, mirip minyak kelapa. Pos 15.13, bukan 15.11.', 'Mudah dibedakan di laboratorium: {iod|bilangan iod} 16–19, jauh di bawah {cpo|CPO} (50–55).', 'pabrikkcp'],
  rbd: ['barang', 'RBD', 'Refined, Bleached, Deodorised', 'Sebutan minyak yang sudah dimurnikan lengkap lewat {rafinasi|rafinasi}: getah dibuang, dipucatkan, lalu dihilangkan baunya. Contoh: RBDPO, RBD olein, RBD stearin.', 'Cirinya kuning pucat, hampir tidak berbau, dan {alb|ALB} sangat rendah (RBDPO sekitar 0,1% atau kurang).', 'olahan'],
  olein: ['barang', 'Olein', 'Bagian cair minyak sawit', 'Hasil {fraksinasi|fraksinasi} yang tetap cair pada suhu ruang; bahan utama minyak goreng. {iod|Bilangan iod} 56 ke atas, {cloud|titik keruh} paling tinggi 10 °C.', 'Cair dan jernih di cuaca hangat. Bila terlihat mengendap, catat dan homogenkan sebelum mengambil contoh.', 'olahan'],
  stearin: ['barang', 'Stearin', 'Bagian padat minyak sawit', 'Hasil {fraksinasi|fraksinasi} yang padat pada suhu ruang; bahan margarin dan sabun. {iod|Bilangan iod} 48 ke bawah, {leleh|titik leleh} 44 °C ke atas.', 'Perlu suhu lebih tinggi agar cair seluruhnya. Sounding saat permukaannya membeku memberi bacaan yang salah.', 'olahan'],
  pfad: ['barang', 'PFAD', 'Palm Fatty Acid Distillate', 'Hasil samping {rafinasi|deodorisasi} yang berisi terutama {alb|asam lemak bebas} (80–90%). Padat kekuningan pada suhu ruang, berbau tajam.', 'Bukan minyak: klasifikasinya di Bab 38 {hs|BTKI}, bukan Bab 15. Jangan tertukar dengan {stearin|stearin} yang sama-sama padat.', 'pabrikref'],
  uco: ['barang', 'UCO', 'Used Cooking Oil · minyak jelantah', 'Minyak goreng bekas. Gelap, berbau gorengan, {alb|ALB} lebih tinggi; bahan baku biodiesel.', 'Sering bercampur air dan remah, jadi {endapan|endapan dasar} perlu diperiksa.', 'pohon'],
  pome: ['barang', 'POME oil', 'Minyak kutipan limbah cair pabrik', 'Minyak yang dikutip dari limbah cair pabrik kelapa sawit. {alb|ALB} dan {kotoran|kadar air & kotorannya} jauh lebih tinggi dari {cpo|CPO}.', 'Tampilannya bisa mirip CPO gelap. Contoh yang representatif dan uji laboratorium yang membedakannya.', 'residu'],
  rafinasi: ['barang', 'Rafinasi', 'Pemurnian minyak mentah', 'Tiga tahap: degumming (buang getah), bleaching (pucatkan dengan tanah pemucat), deodorisasi (buang {alb|ALB} dan bau dengan uap panas bervakum). Hasilnya {rbd|RBD} dan {pfad|PFAD}.', 'Mengenali tahapnya membantu mencocokkan uraian barang dengan warna, bau, dan wujudnya.', 'pabrikref'],
  fraksinasi: ['barang', 'Fraksinasi', 'Memisahkan bagian cair dan padat', 'Minyak didinginkan perlahan sampai sebagian mengkristal, lalu disaring menjadi {olein|olein} dan {stearin|stearin}.', 'Hal serupa terjadi sendiri di tangki yang dingin, sehingga contoh dari satu lapisan tidak {representatif|mewakili}.', 'pabrikref'],
  trigliserida: ['barang', 'Trigliserida', 'Molekul utama minyak', 'Satu gliserol yang mengikat tiga asam lemak; sekitar 95% isi minyak sawit. Jenis asam lemaknya menentukan cair atau padat. Bila terurai, lepaslah {alb|asam lemak bebas}.', 'Air dan panas mempercepat penguraiannya. Karena itu wadah contoh harus kering dan tertutup rapat.', 'kimia'],

  // ---------------------------------------------------------------- mutu
  alb: ['mutu', 'ALB / FFA', 'Asam lemak bebas', 'Asam lemak yang sudah lepas dari {trigliserida|trigliserida}, tanda minyak mulai rusak. {cpo|CPO} umumnya 3–5% (batas SNI 5%), {rbd|RBDPO} sekitar 0,1%, {pfad|PFAD} 80–90%.', 'Angka ini yang paling cepat membedakan minyak mentah, minyak murni, dan distilat. Contoh yang terkena air atau panas angkanya naik.', 'ujilab'],
  dobi: ['mutu', 'DOBI', 'Kemudahan minyak dipucatkan', 'Perbandingan {karoten|karoten} terhadap hasil oksidasi pada {cpo|CPO}. Nilai 3 ke atas sangat baik, 2,5–3 baik, di bawah 2 buruk.', 'Turun bila minyak lama dipanaskan. Simpan contoh jauh dari cahaya dan panas.', 'ujilab'],
  iod: ['mutu', 'Bilangan iod', 'Tingkat ketidakjenuhan', 'Makin tinggi, makin cair. {cpo|Minyak sawit} 50–55, {olein|olein} 56 ke atas, super olein 60 ke atas, {stearin|stearin} 48 ke bawah, {cpko|minyak inti} 16–19.', 'Penentu utama apakah barang itu olein, stearin, atau minyak sawit utuh. Bila contoh hanya diambil dari bagian cair, angkanya naik dan menyesatkan.', 'ujilab'],
  leleh: ['mutu', 'Titik leleh', 'Slip melting point', 'Suhu saat lemak mulai meleleh dan bergeser di pipa kapiler. {cpo|Minyak sawit} 33–39 °C, {stearin|stearin} 44 °C ke atas, {olein|olein} 24 °C ke bawah.', 'Suhu cairan harus di atas titik leleh sebelum sounding dan {representatif|pengambilan contoh}.', 'ujilab'],
  cloud: ['mutu', 'Titik keruh', 'Cloud point', 'Suhu saat minyak mulai keruh ketika didinginkan. {olein|Olein} paling tinggi 10 °C.', 'Olein yang keruh pada suhu hangat patut dicatat: mungkin bercampur {stearin|stearin} atau air.', 'ujilab'],
  kotoran: ['mutu', 'Kadar air & kotoran', 'Moisture & impurities (M&I)', 'Air dan bahan yang tidak larut dalam minyak. Air mempercepat naiknya {alb|ALB}.', 'Contoh dari dasar tangki saja membuat angkanya terlalu tinggi karena {endapan|endapan}.', 'ujilab'],
  karoten: ['mutu', 'Karoten', 'Pewarna jingga alami', 'Pigmen yang membuat {cpo|CPO} jingga kemerahan. Rusak oleh panas tinggi saat {rafinasi|deodorisasi}, sehingga {rbd|RBD} berwarna pucat.', 'Warna adalah petunjuk pertama di lapangan: jingga berarti mentah, pucat berarti kemungkinan sudah dimurnikan.', 'ujilab'],

  // ---------------------------------------------------------------- dokumen
  peb: ['dokumen', 'PEB', 'Pemberitahuan Ekspor Barang', 'Dokumen pabean untuk barang ekspor. Pemeriksaan fisik sawit curah pada PER-08/BC/2020 s.t.d.d. PER-11/BC/2023 dilakukan sebelum PEB diajukan.', 'Karena itu nomor PEB biasanya belum ada saat contoh diambil, dan dasar dokumennya {form3d|Form 3D}.'],
  pib: ['dokumen', 'PIB', 'Pemberitahuan Impor Barang', 'Dokumen pabean untuk barang impor.', 'Bisa dipilih sebagai dasar BA Pengambilan Contoh bila barangnya impor.'],
  form3d: ['dokumen', 'Form 3D', 'Dasar dokumen yang umum dipakai', 'Salah satu dari tiga dasar dokumen pada format BA Pengambilan Contoh (PER-24/BC/2024 angka 3.7): {pib|PIB}, {peb|PEB}, atau dokumen Form 3D. Dua yang tidak dipakai dicoret.', 'Pilih dasarnya di form Laporan BA bagian 4, lalu salin nomornya lengkap.'],
  bapfp: ['dokumen', 'BA-PFP', 'Berita Acara Pemeriksaan Fisik', 'Berita acara hasil {sounding|sounding}: jumlah dan identifikasi barang.', 'Jumlah barang adalah hasil sounding awal dikurangi sounding akhir.'],
  bapcb: ['dokumen', 'BA-PCB', 'Berita Acara Pengambilan Contoh Barang', 'Berita acara {representatif|pengambilan contoh}: dasar dokumen, petugas, saksi, dan jumlah contoh.', 'Jumlah dan kemasan contoh harus sama dengan yang benar-benar diambil.'],
  hs: ['dokumen', 'Kode HS / BTKI', 'Klasifikasi barang', 'Nomor golongan barang dalam Buku Tarif Kepabeanan Indonesia. Minyak sawit di pos 15.11, minyak inti sawit 15.13, {pfad|PFAD} di Bab 38.', 'Menentukan {beakeluar|bea keluar dan pungutan}. Dasarnya hasil uji, dan hasil uji bergantung pada {representatif|contoh} yang benar.', 'hs'],
  beakeluar: ['dokumen', 'Bea keluar & pungutan', 'Kewajiban ekspor', 'Dikenakan pada {cpo|CPO} dan turunannya menurut {hs|kode HS} dan harga referensi, dihitung dari jumlah barang.', 'Jumlah dari {sounding|sounding} dan jenis dari uji contoh sama-sama memengaruhi nilainya.', 'hs'],
};

const isiIstilah = (s) => s.replace(/\{(\w+)\|([^}]+)\}/g, (_, id, teks) => `<button type="button" class="ist" data-ist="${id}">${teks}</button>`);
const polos = (s) => s.replace(/\{\w+\|([^}]+)\}/g, '$1');
const panahKeluar = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V15M13.5 4H20v6.5M20 4l-9 9"/></svg>';

// ------------------------------------------------------------------ pop-up bertingkat
let tumpukan = []; // [{ id, el, close }] dari yang paling bawah
/** Istilah yang menyebut istilah ini tetapi belum disebut di penjelasannya sendiri, sekelompok lebih dulu. */
function terkait(id) {
  const rujuk = (x) => [...`${x[3]} ${x[4]}`.matchAll(/\{(\w+)\|/g)].map((m) => m[1]);
  const sudah = rujuk(ISTILAH[id]);
  return Object.entries(ISTILAH).filter(([k, x]) => k !== id && !sudah.includes(k) && rujuk(x).includes(id))
    .sort((a, b) => (b[1][0] === ISTILAH[id][0]) - (a[1][0] === ISTILAH[id][0])).slice(0, 4).map(([k]) => k);
}
/** Lembar istilah dan penjelasan "?" yang bertumpuk paling atas; berhenti di form agar isiannya tidak ikut tertutup. */
function lembarIstilah() {
  const hasil = [];
  for (let el = document.querySelector('#sheet-root')?.lastElementChild; el?.matches('.sheet-istilah, .sheet-bantu'); el = el.previousElementSibling) hasil.push(el);
  return hasil;
}
/** Buka arti sebuah istilah. Bila istilahnya sudah terbuka di tingkat bawah, kembali ke sana (tidak berputar-putar). */
export function bukaIstilah(id, alat) {
  const { sheet, toast, salin, ikon } = alat;
  const x = ISTILAH[id];
  if (!x) return;
  tumpukan = tumpukan.filter((t) => t.el.isConnected);
  const ada = tumpukan.findIndex((t) => t.id === id);
  if (ada >= 0) { tumpukan.splice(ada + 1).reverse().forEach((t) => t.close()); return; }
  const [kat, nama, singkat, arti, guna, hal] = x;
  const berlapis = lembarIstilah().length > 0;
  const lain = terkait(id);
  const jejak = tumpukan.map((t, i) => `<button type="button" data-tingkat="${i}">${esc(ISTILAH[t.id][1])}</button><span aria-hidden="true">›</span>`).join('');
  const h = sheet({
    title: nama,
    body: `${jejak ? `<nav class="ist-jejak" data-tetap aria-label="Istilah yang sedang dibuka">${jejak}<b>${esc(nama)}</b></nav>` : ''}
      <div class="ist-isi" data-tetap><span class="ist-label">${KATEGORI.find(([k]) => k === kat)[1]}</span><p class="ist-singkat">${esc(singkat)}</p><p>${isiIstilah(arti)}</p>
        <div class="ist-guna"><b>Di lapangan</b><p>${isiIstilah(guna)}</p></div>
        ${lain.length ? `<span class="ist-label">Terkait</span><div class="ist-chip">${lain.map((k) => `<button type="button" data-ist="${k}">${esc(ISTILAH[k][1])}</button>`).join('')}</div>` : ''}</div>
      ${hal ? `<a class="ist-situs" href="${SITUS_CPO}#${hal}" target="_blank" rel="noopener">${panahKeluar}<span>Selengkapnya di situs Peta Produk Sawit</span></a>` : ''}`,
    foot: berlapis ? '<button class="btn ghost" data-close>Kembali</button><button class="btn" data-tutup-semua>Tutup semua</button>' : '<button class="btn" data-close>Tutup</button>',
    onMount: (el) => {
      el.classList.add('sheet-istilah');
      const tingkat = tumpukan.length + 1;
      el.querySelector('.sheet-head [data-close]').insertAdjacentHTML('beforebegin',
        `<span class="ist-tingkat" data-tetap role="img" aria-label="Tingkat ${tingkat}" title="Tingkat ${tingkat}">L${tingkat}</span><button type="button" class="icon-btn" data-salin-ist aria-label="Salin" title="Salin">${ikon}</button>`);
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tingkat]');
        if (b) bukaIstilah(tumpukan[+b.dataset.tingkat].id, alat);
        if (e.target.closest('[data-salin-ist]')) {
          salin(`${nama} (${singkat})\n${polos(arti)}\n\nDi lapangan: ${polos(guna)}`).then((ok) => toast(ok ? 'Teks disalin' : 'Teks tidak dapat disalin di browser ini.', ok ? 'ok' : 'err'));
        }
        if (e.target.closest('[data-tutup-semua]')) lembarIstilah().forEach((l) => l.querySelector('[data-close]').click());
      });
    },
  });
  tumpukan.push({ id, el: h.el, close: h.close });
}

/** Istilah yang berkaitan dengan sebuah kolom (kunci BANTUAN), tampil di bawah penjelasan tombol "?". */
const TERKAIT = { tinggi: ['sounding', 'triplo', 'ullage', 'meja'], suhu: ['stratifikasi', 'pemanasan', 'leleh'], metode: ['tabel', 'interpolasi', 'fraksi'],
  suhuKalibrasi: ['suhukal', 'muai'], tinggiMeja: ['meja', 'acuan'], muai: ['muai', 'suhukal'], v1: ['tabel', 'interpolasi'], v2: ['tabel', 'interpolasi'],
  vFraksi: ['fraksi', 'tabel'], density: ['density', 'stratifikasi'], baContoh: ['representatif', 'titik', 'arsip'], baForm3d: ['form3d', 'peb', 'pib'], baSounding: ['bapfp'] };
export const htmlTerkait = (k) => (TERKAIT[k] ? `<p class="ist-terkait" data-tetap>${TERKAIT[k].map((id) => `<button type="button" class="ist" data-ist="${id}">${ISTILAH[id][1]}</button>`).join('')}</p>` : '');
export { TERKAIT };

// ------------------------------------------------------------------ daftar istilah
const st = { q: '', kat: '' };
export function htmlIstilah() {
  return `<p class="small muted pd-antar">Istilah yang sering ditemui saat sounding dan mengambil contoh. Kata bergaris titik di dalam pop-up bisa diketuk lagi.</p>
    <a class="ist-situs atas" href="${SITUS_CPO}" target="_blank" rel="noopener">${panahKeluar}<span>Lebih lengkap di situs Peta Produk Sawit</span></a>
    <input class="input search" id="qIst" type="search" placeholder="Cari istilah…" value="${esc(st.q)}">
    <div class="ist-kat" id="katIst" role="group" aria-label="Kelompok istilah"><button type="button" data-k="">Semua</button>${KATEGORI.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('')}</div>
    <div id="daftarIst"></div>`;
}
export function pasangIstilah(root) {
  const el = root.querySelector('#daftarIst');
  const tulis = () => {
    const q = st.q.trim().toLowerCase();
    root.querySelectorAll('#katIst button').forEach((b) => { const ya = b.dataset.k === st.kat; b.classList.toggle('active', ya); b.setAttribute('aria-pressed', ya); });
    const cocok = Object.entries(ISTILAH).filter(([, x]) => (!st.kat || x[0] === st.kat) && (!q || q.split(/\s+/).every((w) => polos(x.slice(1, 5).join(' ')).toLowerCase().includes(w))))
      .sort((a, b) => a[1][1].localeCompare(b[1][1], 'id', { sensitivity: 'base' }));
    // yang namanya cocok tampil lebih dulu daripada yang hanya disebut di penjelasan
    if (q) cocok.sort((a, b) => `${b[1][1]} ${b[1][2]}`.toLowerCase().includes(q) - `${a[1][1]} ${a[1][2]}`.toLowerCase().includes(q));
    el.innerHTML = cocok.length ? `<div class="card ist-daftar" data-tetap>${cocok.map(([id, x]) => `<button type="button" data-ist="${id}"><b>${esc(x[1])}</b><span>${esc(x[2])}</span></button>`).join('')}</div>`
      : '<div class="empty"><p>Tidak ada hasil pencarian.</p></div>';
  };
  root.querySelector('#qIst').oninput = (e) => { st.q = e.target.value; tulis(); };
  root.querySelector('#katIst').onclick = (e) => { const b = e.target.closest('button'); if (b) { st.kat = b.dataset.k; tulis(); } };
  tulis();
}

// ------------------------------------------------------------------ latihan soal
/** [soal, [jawaban benar, pengecoh…], pembahasan] */
export const SOAL = [
  ['Tiga bacaan tinggi cairan: 8.240, 8.241, dan 8.249 mm. Apa yang sebaiknya dilakukan?', ['Ukur ulang, karena selisihnya lebih dari 3 mm', 'Langsung dirata-rata', 'Pakai bacaan terbesar', 'Buang 8.249 lalu rata-rata dua sisanya'], 'Selisihnya 9 mm. Rentang tiga bacaan yang wajar 3 mm ({triplo|simplo, duplo, triplo}); lebih dari itu biasanya cairan belum tenang atau bandul tidak tegak.'],
  ['Suhu atas 52 °C, tengah 51 °C, bawah 43 °C. Apa artinya?', ['Suhu berlapis; minta disirkulasi lalu ukur ulang', 'Termometer pasti rusak', 'Pakai suhu atas saja', 'Wajar, langsung simpan'], 'Beda 9 °C menandakan {stratifikasi|stratifikasi}. Rata-rata tiga titik bisa tidak mewakili isi tangki, dan contohnya pun bisa berlapis.'],
  ['Laboratorium memberi density pada 25 °C, sedangkan suhu cairan 50 °C. Apa yang diisi?', ['Density yang sudah dikoreksi ke 50 °C', 'Density 25 °C apa adanya', 'Rata-rata density kedua suhu', 'Angka 1,000'], 'Cairan panas lebih ringan. Memakai {density|density} 25 °C untuk cairan 50 °C membuat berat terlalu besar sekitar 1,9%.'],
  ['Tangki R17 dan R18 bentuknya sama. Tabel R18 tidak ada. Bolehkah memakai tabel R17?', ['Tidak, setiap tangki punya tabel sendiri', 'Boleh, bentuknya sama', 'Boleh bila tinggi cairannya sama', 'Boleh bila isinya sama-sama CPO'], '{tabel|Tabel kalibrasi} dibuat dari pengukuran satu tangki tertentu. Meminjam tabel tangki lain tidak sah dan hasilnya bisa meleset.'],
  ['Kapan sounding sebaiknya dilakukan?', ['Saat pompa berhenti dan cairan tenang', 'Saat pompa baru dinyalakan', 'Saat kerangan terbuka penuh', 'Kapan saja, hasilnya sama'], 'Permukaan yang bergerak membuat tiga bacaan sulit masuk rentang 3 mm.'],
  ['Barang homogen di tangki silinder tegak diambil di berapa titik?', ['5 titik: 1 atas, 3 tengah, 1 bawah', '1 titik di tengah', '2 titik: atas dan bawah', '3 titik: masing-masing 1'], 'Sesuai PER-24/BC/2024 Lampiran huruf D. Volumenya sama, lalu dicampur menjadi satu ({titik|titik pengambilan}).'],
  ['Urutan pengambilan contoh dari tangki yang benar adalah…', ['Atas, tengah, bawah', 'Bawah, tengah, atas', 'Tengah, atas, bawah', 'Bebas'], 'Dimulai dari atas agar alat tidak mengaduk lapisan bawah ke atas.'],
  ['CPO di tangki tampak sebagian membeku. Sebelum mengambil contoh…', ['Minta dipanaskan dan diaduk sampai seragam', 'Ambil bagian cairnya saja', 'Ambil bagian padatnya saja', 'Tambahkan air panas'], 'Bagian cair kaya {olein|olein}, bagian padat kaya {stearin|stearin}. Mengambil salah satunya membuat contoh tidak {representatif|mewakili}.'],
  ['Berapa jumlah minimal contoh minyak cair menurut PER-24/BC/2024?', ['250 mL', '50 mL', '100 mL', '5 L'], 'Minimal 250 mL untuk cairan dan 250 gram untuk semi padat atau padatan.'],
  ['Barang tidak homogen dan tidak bisa diaduk. Contoh diambil setiap…', ['30 cm, dirapatkan 10 cm pada lapisan berbeda', '1 meter', '5 titik saja', '50 cm hanya di bagian atas'], 'Aturan untuk barang berlapis pada PER-24/BC/2024 Lampiran huruf D. Lihat {homogen|homogen}.'],
  ['Cairan kuning pucat, hampir tidak berbau, diberitahukan sebagai CPO. Apa yang patut dicurigai?', ['Barang sudah dimurnikan (RBD)', 'CPO yang sangat segar', 'CPO yang terlalu panas', 'Tidak ada'], '{cpo|CPO} jingga kemerahan karena {karoten|karoten}. Warna pucat adalah ciri {rbd|RBD}. Catat apa adanya dan ambil contoh untuk diuji.'],
  ['Hasil uji: bilangan iod 17. Barang ini kemungkinan…', ['Minyak inti sawit', 'Minyak sawit', 'Olein', 'Super olein'], '{iod|Bilangan iod} minyak inti sawit 16–19, sedangkan minyak sawit 50–55.'],
  ['Hasil uji: ALB 85%. Barang ini kemungkinan…', ['PFAD', 'CPO', 'RBDPO', 'Olein'], '{pfad|PFAD} berisi 80–90% {alb|asam lemak bebas}. CPO hanya 3–5%.'],
  ['Barang cair jernih dengan bilangan iod 58 dan titik keruh 8 °C adalah…', ['Olein', 'Stearin', 'CPKO', 'PFAD'], '{olein|Olein}: bilangan iod 56 ke atas dan {cloud|titik keruh} paling tinggi 10 °C.'],
  ['Mengapa wadah contoh harus kering?', ['Air menaikkan ALB dan mengubah hasil uji', 'Agar labelnya menempel', 'Agar contohnya lebih ringan', 'Agar cepat dingin'], 'Air mengurai {trigliserida|trigliserida} menjadi {alb|asam lemak bebas}.'],
  ['Bandul terasa berhenti lebih tinggi dari biasanya. Kemungkinan penyebabnya…', ['Ada endapan di atas meja ukur', 'Cairan terlalu panas', 'Pita terlalu pendek', 'Tangki terlalu penuh'], 'Cocokkan dengan tinggi {acuan|titik acuan} di tabel. {endapan|Endapan} membuat bacaan tinggi cairan terlalu kecil.'],
  ['Tabel yang tersedia berisi ullage. Apa yang diisi sebagai tinggi cairan di SMARTS?', ['Tinggi acuan dikurangi ullage', 'Ullage apa adanya', 'Ullage ditambah tinggi meja', 'Setengah dari ullage'], '{ullage|Ullage} adalah ruang kosong di atas cairan, jadi harus diubah dulu menjadi tinggi cairan.'],
  ['Hasil BA negatif. Penyebab paling umum adalah…', ['Sounding awal dan akhir tertukar', 'Density terlalu kecil', 'Suhu terlalu tinggi', 'PIN salah'], 'Jumlah barang = awal − akhir. Barang yang keluar tidak mungkin membuat isi tangki bertambah.'],
  ['Koefisien muai 0,0000348 terketik 0,000348. Akibatnya…', ['Koreksi suhu menjadi sepuluh kali lebih besar', 'Tidak ada, aplikasi membetulkannya', 'Hasil menjadi nol', 'Koreksi suhu menjadi lebih kecil'], 'Hitung jumlah nolnya saat mengisi {muai|koefisien muai}.'],
  ['Contoh dari setiap tangki dibagi dua. Untuk apa bagian yang disimpan?', ['Arsip bila hasil uji dipersoalkan', 'Diberikan ke sopir', 'Dikembalikan ke tangki', 'Dibuang setelah BA dibuat'], '{arsip|Contoh arsip} disimpan petugas, tertutup rapat, berlabel, dan bersegel.'],
  ['Pemeriksaan dilakukan sebelum PEB diajukan. Dasar dokumen di BA-PCB umumnya…', ['Form 3D', 'PEB', 'PIB', 'Tidak perlu diisi'], 'Nomor {peb|PEB} belum ada pada tahap itu, jadi dipakai {form3d|Form 3D}; PIB dan PEB dicoret.'],
  ['Ukur suhu cairan sebaiknya di…', ['Atas, tengah, dan bawah cairan', 'Permukaan saja', 'Udara di atas lubang ukur', 'Dinding luar tangki'], 'Termometer elektronik diturunkan lewat lubang ukur ke tiga kedalaman lalu ditunggu sampai angkanya stabil.'],
];

const acak = (n) => Math.floor(Math.random() * n);
const kocok = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = acak(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/** Soal hitungan dengan angka acak, rumusnya sama dengan Kalkulator. */
export const SOAL_HITUNG = [
  () => {
    const t = 5000 + acak(6000); const m = 10 * (5 + acak(30));
    const j = t + m;
    return [`Tinggi cairan rata-rata ${fmt(t, 0)} mm dan tinggi meja ukur ${m} mm. Berapa tinggi terkoreksinya?`, [`${fmt(j, 0)} mm`, `${fmt(t - m, 0)} mm`, `${fmt(t, 0)} mm`, `${fmt(t + m * 10, 0)} mm`], `Tinggi terkoreksi = ${fmt(t, 0)} + ${m} = ${fmt(j, 0)} mm, dihitung dari dasar tangki ({meja|meja ukur}).`];
  },
  () => {
    const v1 = 1000000 + acak(900) * 1000; const d = 2000 + acak(10) * 100; const s = 2 + acak(3);
    const j = v1 + (s / 10) * d;
    return [`V1 = ${fmt(v1, 0)} L, V2 = ${fmt(v1 + d, 0)} L, sisa ${s} mm. Berapa volumenya dengan interpolasi?`, [`${fmt(j, 0)} L`, `${fmt(v1 + s * d, 0)} L`, `${fmt(v1 + d / 2, 0)} L`, `${fmt(v1 + d, 0)} L`], `${fmt(v1, 0)} + (${s} ÷ 10) × ${fmt(d, 0)} = ${fmt(j, 0)} L ({interpolasi|interpolasi}).`];
  },
  () => {
    const v = 500 + acak(50) * 10; const r = round(0.88 + acak(20) / 1000, 3);
    const j = round(v * r, 3);
    return [`Volume ${fmt(v, 0)} KL dengan density ${fmt(r, 3)} MT/KL. Berapa beratnya?`, [`${fmt(j, 3)} MT`, `${fmt(v / r, 3)} MT`, `${fmt(j * 10, 3)} MT`, `${fmt(v + r, 3)} MT`], `Berat = ${fmt(v, 0)} × ${fmt(r, 3)} = ${fmt(j, 3)} MT ({density|density}).`];
  },
];
export const JUMLAH_SOAL = 10;
const KUNCI_SKOR = 'latihanTerbaik';
let sesi = null; // { soal, i, jawab: [indeks pilihan] }; tetap ada saat pindah menu

const bacaSkor = () => { try { return Number(localStorage.getItem(KUNCI_SKOR)) || 0; } catch { return 0; } };
export function buatSesi() {
  const teori = kocok(SOAL).slice(0, JUMLAH_SOAL - 2);
  const soal = kocok([...teori, ...kocok(SOAL_HITUNG).slice(0, 2).map((f) => f())]);
  return { soal: soal.map(([tanya, pil, bahas]) => ({ tanya, bahas, pil: kocok(pil.map((teks, k) => ({ teks, benar: k === 0 }))) })), i: 0, jawab: [] };
}

export function pasangLatihan(el) {
  const gambar = () => {
    if (!sesi) {
      const terbaik = bacaSkor();
      el.innerHTML = `<div class="card lat-awal"><h3>Latihan Soal</h3>
        <p class="small muted">${JUMLAH_SOAL} soal acak tentang sounding, pengambilan contoh, dan mengenali barang, termasuk hitungan singkat. Pembahasan muncul setelah setiap jawaban.</p>
        ${terbaik ? `<p class="lat-skor">Nilai terbaik Anda: <b>${terbaik}</b></p>` : ''}
        <button class="btn block" id="latMulai">Mulai Latihan</button></div>
        <a class="card pd-link" href="${SITUS_CPO}#latihan" target="_blank" rel="noopener">${panahKeluar}<span><b>Latihan lanjutan</b><br><span class="small muted">Soal klasifikasi dan proses di situs Peta Produk Sawit (perlu internet)</span></span></a>`;
      el.querySelector('#latMulai').onclick = () => { sesi = buatSesi(); gambar(); };
      return;
    }
    const n = sesi.soal.length;
    if (sesi.i >= n) { hasil(); return; }
    const s = sesi.soal[sesi.i];
    const j = sesi.jawab[sesi.i];
    const sudah = j !== undefined;
    el.innerHTML = `<div class="card lat">
      <div class="lat-atas"><span>Soal ${sesi.i + 1} dari ${n}</span><button type="button" class="link-btn" id="latUdahan">Akhiri</button></div>
      <div class="lat-bar"><i style="width:${((sesi.i + (sudah ? 1 : 0)) / n) * 100}%"></i></div>
      <p class="lat-tanya" data-tetap>${esc(s.tanya)}</p>
      <div class="lat-pil" data-tetap>${s.pil.map((p, k) => `<button type="button" data-p="${k}" ${sudah ? 'disabled' : ''} class="${!sudah ? '' : p.benar ? 'benar' : k === j ? 'salah' : 'redup'}"><span>${'ABCD'[k]}</span>${esc(p.teks)}</button>`).join('')}</div>
      ${sudah ? `<div class="lat-bahas ${s.pil[j].benar ? 'ok' : 'no'}" role="status"><b>${s.pil[j].benar ? 'Benar' : 'Belum tepat'}</b><p data-tetap>${isiIstilah(s.bahas)}</p></div>
        <button class="btn block" id="latLanjut">${sesi.i + 1 < n ? 'Soal berikutnya' : 'Lihat hasil'}</button>` : ''}</div>`;
    el.querySelector('#latUdahan').onclick = () => { sesi = null; gambar(); };
    el.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { sesi.jawab[sesi.i] = +b.dataset.p; gambar(); el.querySelector('#latLanjut')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; });
    el.querySelector('#latLanjut')?.addEventListener('click', () => { sesi.i++; gambar(); window.scrollTo({ top: 0 }); });
  };
  const hasil = () => {
    const salah = sesi.soal.filter((s, i) => !s.pil[sesi.jawab[i]].benar);
    const nilai = Math.round(((sesi.soal.length - salah.length) / sesi.soal.length) * 100);
    const lama = bacaSkor();
    if (nilai > lama) try { localStorage.setItem(KUNCI_SKOR, nilai); } catch { /* penuh */ }
    el.innerHTML = `<div class="card lat-awal"><p class="lat-nilai">${nilai}</p>
        <p>${sesi.soal.length - salah.length} dari ${sesi.soal.length} jawaban benar</p>
        ${nilai > lama && lama ? '<p class="small muted">Nilai terbaik baru.</p>' : ''}
        <button class="btn block" id="latMulai">Latihan Lagi</button></div>
      ${salah.length ? `<div class="card"><div class="card-title"><h3>Perlu dipelajari lagi</h3></div><div data-tetap>${salah.map((s) => `<div class="lat-ulas"><p>${esc(s.tanya)}</p><b>${esc(s.pil.find((p) => p.benar).teks)}</b><p class="small muted">${isiIstilah(s.bahas)}</p></div>`).join('')}</div></div>` : ''}`;
    el.querySelector('#latMulai').onclick = () => { sesi = buatSesi(); gambar(); window.scrollTo({ top: 0 }); };
  };
  gambar();
}
