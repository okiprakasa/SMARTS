// Peraturan & standar rujukan: tampil di Setelan › Info (lembar) dan Panduan.
// Kalimatnya sengaja "rujukan", bukan "dasar hukum": SMARTS alat bantu pribadi, jadi tidak boleh terkesan disahkan atau dijamin sesuai.
// `salinan` = berkas di folder peraturan/ repo ini, diunduh ke HP (dibuka langsung di aplikasi terpasang, penampil PDF Android tampil tanpa bilah dan pencarian).
// `pdf` = naskah di situs resmi, dibuka di browser. `mb` = ukuran salinan dalam MB (dicek tests/index.html).
// Status selalu menurut `laman`. Bila peraturan berubah, ganti juga salinannya.
// Sebelum rilis yang mengubah daftar ini: buka tautannya, pastikan isi PDF-nya nomor yang benar (berkas PMK 9/2026 di BPK ternyata berisi PMK 8/2026), cocokkan statusnya, lalu perbarui DIPERIKSA.
import { esc } from './util.js';

export const DIPERIKSA = '21 Desember 2026';
const JDIH = 'https://jdih.kemenkeu.go.id';
const BPK = 'https://peraturan.bpk.go.id';

/** no, berkas salinan di peraturan/ (boleh tidak ada: tombol Unduh tidak tampil), judul resmi, dipakai untuk apa di SMARTS, status menurut sumber, pdf, laman (halaman status), sumber */
export const PERATURAN = [
  { no: 'PER-8/BC/2020', salinan: 'PER-8-BC-2020.pdf', mb: 0.4, judul: 'Tata Laksana Ekspor Kelapa Sawit, Crude Palm Oil (CPO), dan Produk Turunannya',
    guna: 'Alur pemeriksaan fisik sebelum PEB diajukan.', status: 'Berlaku, diubah dengan PER-11/BC/2023',
    pdf: `${JDIH}/api/download/54e32ffa-fcf2-4f7c-89a3-bea6b3e6ac01/201210-161250-B1_1_1-PER-08-BC-2020.pdf`, laman: `${JDIH}/dok/per-8-bc-2020`, sumber: 'JDIH Kemenkeu' },
  { no: 'PER-11/BC/2023', salinan: 'PER-11-BC-2023.pdf', mb: 0.6, judul: 'Perubahan atas PER-08/BC/2020',
    guna: 'Susunan BA Pemeriksaan Fisik dalam bentuk curah (Lampiran II huruf D).', status: 'Berlaku',
    pdf: `${JDIH}/api/download/3ec9400d-2a63-4629-8a38-9616ba54b720/PER_11_BC2023.pdf`, laman: `${JDIH}/dok/per-11-bc-2023`, sumber: 'JDIH Kemenkeu' },
  { no: 'PMK 22/PMK.04/2019', salinan: 'PMK-22-PMK.04-2019.pdf', mb: 2.5, judul: 'Ketentuan Ekspor Kelapa Sawit, Crude Palm Oil (CPO), dan Produk Turunannya',
    guna: 'Aturan induk PER-8/BC/2020: pemeriksaan fisik sebelum PEB.', status: 'Berlaku',
    pdf: `${BPK}/Download/119006/22~PMK.04~2019Per.pdf`, laman: `${BPK}/Details/128009/pmk-no-22pmk042019`, sumber: 'JDIH BPK' },
  { no: 'PER-24/BC/2024', salinan: 'PER-24-BC-2024.pdf', mb: 2.6, judul: 'Petunjuk Teknis Pengambilan Contoh Barang',
    guna: 'Panduan pengambilan contoh (Lampiran huruf D) dan susunan BA Pengambilan Contoh Barang (angka 3.7).', status: 'Belum ditemukan di JDIH Kemenkeu; cocokkan dengan salinan resmi di kantor',
    laman: 'https://paralegal.id/peraturan/peraturan-direktur-jenderal-bea-dan-cukai-nomor-per-24-bc-2024/', sumber: 'Paralegal.id (bukan situs pemerintah)' },
  { no: 'PER-14/BC/2024', salinan: 'PER-14-BC-2024.pdf', mb: 6.2, judul: 'Pelaksanaan Pengujian Laboratoris dan/atau Identifikasi Barang di Lingkungan Balai Laboratorium Bea dan Cukai',
    guna: 'Pengujian contoh barang di BLBC dan susunan sertifikat hasilnya (SHPIB).', status: 'Belum ditemukan di JDIH Kemenkeu; cocokkan dengan salinan resmi di kantor',
    laman: 'https://perpajakan.ddtc.co.id/sumber-hukum/peraturan-pusat/peraturan-direktur-jenderal-bea-dan-cukai-per-14bc2024', sumber: 'Perpajakan DDTC (bukan situs pemerintah)' },
  { no: 'PER-9/BC/2023', salinan: 'PER-9-BC-2023.pdf', mb: 2.3, judul: 'Tata Laksana Kepabeanan di Bidang Ekspor',
    guna: 'Prosedur ekspor secara umum.', status: 'Dicabut sebagian dengan PER-27/BC/2024 dan PER-8/BC/2025',
    pdf: `${JDIH}/api/download/190002a9-b48e-4666-8190-8731bbef4b29/PER_9_BC_2023.pdf`, laman: `${JDIH}/dok/per-9-bc-2023`, sumber: 'JDIH Kemenkeu' },
  { no: 'PER-27/BC/2024', salinan: 'PER-27-BC-2024.pdf', mb: 0.6, judul: 'Petunjuk Pelaksanaan Angkut Terus atau Angkut Lanjut Barang Ekspor',
    guna: 'Pengganti sebagian isi PER-9/BC/2023.', status: 'Berlaku',
    pdf: `${JDIH}/api/download/0d2432d5-c958-4ce7-967f-a10e9faf3568/PER_27_BC_2024.pdf`, laman: `${JDIH}/dok/per-27-bc-2024`, sumber: 'JDIH Kemenkeu' },
  { no: 'PER-8/BC/2025', salinan: 'PER-8-BC-2025.pdf', mb: 0.7, judul: 'Tata Laksana Ekspor Barang Kiriman',
    guna: 'Pengganti sebagian isi PER-9/BC/2023.', status: 'Berlaku',
    pdf: `${JDIH}/api/download/eb7ea1a8-4366-4fa9-85af-419c4d6ec380/PER-8%20TAHUN%202025%20TATA%20LAKSANA%20EKSPOR%20BARANG%20KIRIMAN.pdf`, laman: `${JDIH}/dok/per-8-bc-2025`, sumber: 'JDIH Kemenkeu' },
  { no: 'PMK 155/PMK.04/2022', salinan: 'PMK-155-PMK.04-2022.pdf', mb: 0.9, judul: 'Ketentuan Kepabeanan di Bidang Ekspor',
    guna: 'Ketentuan PEB dan pemeriksaan ekspor.', status: 'Berlaku',
    pdf: 'https://peraturan.bpk.go.id/Download/247836/155_PMK.04_2022.pdf', laman: 'https://peraturan.bpk.go.id/Details/230762/pmk-no-155pmk042022', sumber: 'JDIH BPK' },
  { no: 'PMK 185/PMK.04/2022', salinan: 'PMK-185-PMK.04-2022.pdf', mb: 0.6, judul: 'Pemeriksaan Pabean di Bidang Impor',
    guna: 'Pemeriksaan fisik barang impor (PIB).', status: 'Berlaku',
    pdf: `${BPK}/Download/285789/185_PMK.04_2022.pdf`, laman: `${BPK}/Details/233932/pmk-no-185pmk042022`, sumber: 'JDIH BPK' },
  { no: 'PMK 38 Tahun 2024', salinan: 'PMK-38-2024.pdf', mb: 1.0, judul: 'Penetapan Barang Ekspor yang Dikenakan Bea Keluar dan Tarif Bea Keluar',
    guna: 'Bea keluar dan harga referensi. SMARTS tidak menghitung bea keluar.', status: 'Berlaku, diubah dengan PMK 68 Tahun 2025',
    pdf: `${BPK}/Download/351878/2024pmkeuangan038.pdf`, laman: `${BPK}/Details/292576/pmk-no-38-tahun-2024`, sumber: 'JDIH BPK' },
  { no: 'PMK 68 Tahun 2025', salinan: 'PMK-68-2025.pdf', mb: 1.7, judul: 'Perubahan atas PMK 38 Tahun 2024',
    guna: 'Perubahan aturan bea keluar.', status: 'Berlaku',
    pdf: `${BPK}/Download/394148/68%20th%202025.pdf`, laman: `${BPK}/Details/332098/pmk-no-68-tahun-2025`, sumber: 'JDIH BPK' },
  { no: 'PMK 69 Tahun 2025', salinan: 'PMK-69-2025.pdf', mb: 1.4, judul: 'Tarif Layanan Badan Layanan Umum Badan Pengelola Dana Perkebunan pada Kementerian Keuangan',
    guna: 'Pungutan ekspor. SMARTS tidak menghitung pungutan ekspor.', status: 'Berlaku, diubah dengan PMK 9 Tahun 2026',
    pdf: `${BPK}/Download/394150/69%20th%202025.pdf`, laman: `${BPK}/Details/332100/pmk-no-69-tahun-2025`, sumber: 'JDIH BPK' },
  { no: 'PMK 9 Tahun 2026', salinan: 'PMK-9-2026.pdf', mb: 1.4, judul: 'Perubahan atas PMK 69 Tahun 2025',
    guna: 'Perubahan tarif pungutan ekspor.', status: 'Berlaku',
    pdf: `${JDIH}/api/download/4c581679-4fec-4854-8b55-3f62f725449d/2026pmkeuangan009.pdf`, laman: `${JDIH}/dok/pmk-9-tahun-2026`, sumber: 'JDIH Kemenkeu' },
  { no: 'PMK 121 Tahun 2024', salinan: 'PMK-121-2024.pdf', mb: 0.6, judul: 'Organisasi dan Tata Kerja Balai Laboratorium Bea dan Cukai',
    guna: 'Nama dan tugas BLBC, tempat contoh barang diuji.', status: 'Berlaku',
    pdf: `${JDIH}/api/download/ae2f34d3-8be4-4b98-9663-6206b3889a6c/2024pmkeuangan121.pdf`, laman: `${JDIH}/dok/pmk-121-tahun-2024`, sumber: 'JDIH Kemenkeu' },
  { no: 'PMK 58 Tahun 2026', salinan: 'PMK-58-2026.pdf', mb: 3.7, judul: 'Organisasi dan Tata Kerja Instansi Vertikal Direktorat Jenderal Bea dan Cukai',
    guna: 'Nama dan susunan kantor yang bisa dipilih.', status: 'Berlaku',
    pdf: 'https://peraturan.bpk.go.id/Download/417629/2026pmkeuangan058.pdf', laman: 'https://peraturan.bpk.go.id/Details/353726/pmk-no-58-tahun-2026', sumber: 'JDIH BPK' },
  { no: 'PMK 112/PMK.03/2022', salinan: 'PMK-112-PMK.03-2022.pdf', mb: 1.2, judul: 'NPWP bagi Wajib Pajak Orang Pribadi, Wajib Pajak Badan, dan Wajib Pajak Instansi Pemerintah',
    guna: 'Penulisan NPWP 16 digit dan NITKU.', status: 'Berlaku, diubah dengan PMK 136 Tahun 2023',
    pdf: `${JDIH}/api/download/b0704e44-4871-4180-a453-ad3246d7a8bd/PMK%20112%202022.pdf`, laman: `${JDIH}/dok/112-pmk-03-2022`, sumber: 'JDIH Kemenkeu' },
  { no: 'PMK 136 Tahun 2023', salinan: 'PMK-136-2023.pdf', mb: 1.7, judul: 'Perubahan atas PMK 112/PMK.03/2022',
    guna: 'Waktu penerapan NPWP 16 digit.', status: 'Berlaku',
    pdf: 'https://peraturan.bpk.go.id/Download/342366/2023pmkeuangan136.pdf', laman: 'https://peraturan.bpk.go.id/Details/283367/pmk-no-136-tahun-2023', sumber: 'JDIH BPK' },
];

/** Penjual resmi menurut api.org/products-and-services/standards/purchase */
const PENJUAL_API = [['API Webstore', 'https://www.apiwebstore.org/Standards'], ['Accuris', 'https://store.accuristech.com/api'], ['Intertek Inform', 'https://www.intertekinform.com/en-us/'],
  ['Daftar penjual resmi', 'https://www.api.org/products-and-services/standards/purchase']];

/** Laman resmi standar selain API */
const STANDAR_LAIN = [['ISO 5555', 'https://www.iso.org/standard/33287.html'], ['ISO 6883', 'https://www.iso.org/standard/71266.html'],
  ['FOSFA', 'https://www.fosfa.org/technical/member-superintendents-scheme/contractual-methods-of-sampling/'], ['OIML R 71', 'https://www.oiml.org/en/publications/recommendations/71/'],
  ['ISO 7507-1', 'https://www.iso.org/standard/37004.html']];

const ikUnduh = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5V15M7 10.5l5 5 5-5M4.5 20.5h15"/></svg>';
const ikLuar = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V15M13.5 4H20v6.5M20 4l-9 9"/></svg>';
const tombol = (url, teks, ikon, utama, no) => `<a class="btn sm ${utama ? '' : 'ghost'}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${`${teks} ${esc(no)}`.trim()}">${ikon} <span>${teks}</span></a>`;

/** Unduhan sungguhan ke HP; sambungan.js memberi tahu tempat menyimpannya (lihat [data-unduh]). */
const unduh = (p) => `<a class="btn sm" href="peraturan/${esc(p.salinan)}" download="${esc(p.salinan)}" data-unduh="${esc(p.salinan)}" aria-label="Unduh PDF ${esc(p.no)}">${ikUnduh} <span>Unduh PDF</span> <small data-tetap>${String(p.mb.toFixed(1)).replace('.', ',')} MB</small></a>`;
/** Warna status mengikuti kata awalnya: berlaku, dicabut sebagian, atau belum ditemukan. */
const kelasStatus = (st) => (/^Berlaku/.test(st) ? 'ya' : 'awas');

const kataCari = (s) => String(s).toLowerCase().replace(/(\d)(?=\p{L})|(\p{L})(?=\d)/gu, '$& ').split(/[^\p{L}\p{N}]+/u).map((x) => x.replace(/^0+(?=\d)/, '')).filter(Boolean);
/** Tiap kata harus menjadi awal salah satu kata peraturan; "per08", "PER-8", dan "per 8" dianggap sama. Teks Cina tidak berspasi, jadi cukup termuat. */
export function cocokPeraturan(q, teks) {
  const ada = kataCari(teks);
  return kataCari(q).every((k) => ada.some((x) => x.startsWith(k) || (/\p{Script=Han}/u.test(k) && x.includes(k))));
}
/** Hidupkan kotak carinya. Teks layar (bahasa aktif) dan teks Indonesia sama-sama bisa dicari. */
export function pasangPeraturan(root) {
  const cari = root.querySelector('.per-cari');
  if (!cari) return;
  const daftar = [...root.querySelectorAll('.per-daftar .per')];
  cari.oninput = () => {
    let n = 0;
    for (const el of daftar) {
      const p = PERATURAN[+el.dataset.i];
      const layar = [...el.querySelectorAll('.per-status, .per-guna')].map((x) => x.textContent).join(' ');
      el.hidden = !cocokPeraturan(cari.value, `${p.no} ${p.judul} ${p.guna} ${p.status} ${layar}`);
      if (!el.hidden) n++;
    }
    root.querySelector('.per-kosong').hidden = n > 0;
  };
}

export const htmlPeraturan = () => `
  <div class="per-catatan"><b>Rujukan, bukan jaminan</b>
    <p>SMARTS disusun dengan merujuk peraturan di bawah, tetapi tidak disahkan, diuji, atau dijamin sesuai dengannya. Bila ada perbedaan, ikuti naskah resmi dan petunjuk kantor Anda.</p></div>
  <input class="input search per-cari" type="search" data-sorot=".per-daftar" data-cara="awal" aria-label="Cari nomor, judul, atau kegunaan peraturan" placeholder="Cari nomor, judul, atau kegunaan…">
  <p class="muted per-kosong" role="status" hidden>Tidak ada hasil pencarian.</p>
  <div class="per-daftar">${PERATURAN.map((p, i) => `<article class="per" data-i="${i}">
      <div data-tetap><h4>${esc(p.no)}</h4><p>${esc(p.judul)}</p></div>
      <p class="per-status ${kelasStatus(p.status)}">${esc(p.status)}</p>
      <p class="per-guna">${esc(p.guna)}</p>
      <div class="per-aksi">${p.salinan ? unduh(p) : ''}${tombol(p.pdf || p.laman, p.pdf ? 'Naskah resmi' : 'Halaman sumber', ikLuar, false, p.no)}</div>
      <p class="per-sumber"><span>Sumber dan status:</span> <a href="${esc(p.laman)}" target="_blank" rel="noopener noreferrer">${esc(p.sumber)}</a></p>
    </article>`).join('')}</div>
  <ul class="tiny muted per-kaki">
    <li><b>Unduh PDF</b> menyimpan salinan ke HP. Salinan ini bisa tertinggal dari naskah terbaru, jadi cek statusnya di sumbernya.</li>
    <li><b>Naskah resmi</b> membuka situs penerbitnya di browser.</li>
    <li>Ingin mencari kata di dalam isi peraturan? Unduh dulu, lalu buka di aplikasi PDF. Beberapa naskah berupa hasil pindai, sehingga katanya tidak bisa dicari.</li>
  </ul>
  <p class="tiny muted">Status diperiksa pada ${DIPERIKSA} dan dapat berubah sesudahnya. Membuka tautan memerlukan internet.</p>
  <h3 class="pd-sub">Standar teknis</h3>
  <p class="small">Peraturan di atas mengatur satuan, tetapi tidak mengatur rumus pembulatan. Untuk itu SMARTS mengacu pada standar API berikut:</p>
  <ul class="small">
    <li><b>API MPMS 3.1A</b>: pengukuran tinggi cairan manual; 3 pembacaan berturut-turut dalam rentang 3 mm, dirata-rata ke 1 mm</li>
    <li><b>API MPMS 7</b>: pengukuran suhu cairan di tangki (atas, tengah, bawah); resolusi termometer elektronik 0,1 °C</li>
    <li><b>API MPMS 12.1.1</b>: perhitungan volume tangki darat; faktor koreksi dinding tangki (CTSh) dibulatkan 5 desimal</li>
    <li><b>Aturan SMARTS (bukan kutipan API)</b>: setiap tahap dibulatkan satu kali saja; angka 5 ke atas dibulatkan naik, di bawah 5 dibulatkan turun</li>
  </ul>
  <h3 class="pd-sub">Standar lain untuk CPO dan turunannya</h3>
  <p class="small">API bukan satu-satunya standar. API disusun untuk minyak bumi. Yang dipakai SMARTS hanya cara mengukur tinggi, suhu, dan koreksi dinding tangki; tabel volumenya tidak, karena bukan untuk CPO. Standar lain yang perlu dilihat:</p>
  <ul class="small">
    <li><b>ISO 5555:2001 (khusus minyak nabati dan hewani)</b>: pengambilan contoh, termasuk dari tangki; ada perubahan tahun 2014 untuk flexitank</li>
    <li><b>ISO 6883:2017 (khusus minyak nabati dan hewani)</b>: penentuan berat per volume di udara (litre weight in air), untuk mengubah volume menjadi berat</li>
    <li><b>Codex CXC 36-1987 (khusus minyak dan lemak pangan)</b>: penyimpanan dan pengangkutan curah, termasuk suhu pemanasan</li>
    <li><b>FOSFA (khusus perdagangan minyak nabati)</b>: cara pengambilan contoh dan ketentuan superintendent menurut kontrak</li>
    <li><b>OIML R 71:2008 (umum)</b>: persyaratan tangki ukur tetap</li>
    <li><b>ISO 4512:2000 dan ISO 7507-1:2003 (minyak bumi)</b>: alat ukur tinggi cairan manual dan kalibrasi tangki silinder tegak</li>
  </ul>
  <p class="tiny muted">Daftar ini bahan bacaan. Rumus SMARTS tidak disusun dari standar tersebut dan belum dicocokkan dengan naskah lengkapnya.</p>
  <div class="per-aksi">${STANDAR_LAIN.map(([nama, url]) => tombol(url, nama, ikLuar, false, '')).join('')}</div>
  <h3 class="pd-sub">Membeli naskah standar API</h3>
  <p class="small">Standar API berhak cipta dan dijual oleh penerbitnya, jadi salinannya tidak disediakan di sini. Cari nomor babnya (3.1A, 7, atau 12.1.1) di penjual resmi berikut:</p>
  <div class="per-aksi">${PENJUAL_API.map(([nama, url], i) => tombol(url, nama, ikLuar, !i, 'API MPMS')).join('')}</div>
  <p class="tiny muted">Daftar penjual mengikuti laman resmi API, diperiksa pada ${DIPERIKSA}. Di daftar itu belum ada penjual di Indonesia.</p>`;
