// Peraturan & standar rujukan: tampil di Setelan › Info (lembar) dan Panduan bagian 8.
// Kalimatnya sengaja "rujukan", bukan "dasar hukum": SMARTS alat bantu pribadi, jadi tidak boleh terkesan disahkan atau dijamin sesuai.
// Tautan menuju salinan di situs resmi (bukan berkas di repo) agar yang dibuka selalu dokumen aslinya beserta status terbarunya.
// Sebelum rilis yang mengubah daftar ini: buka tautannya, cocokkan statusnya, lalu perbarui DIPERIKSA.
import { esc } from './util.js';

export const DIPERIKSA = '19 Desember 2026';
const JDIH = 'https://jdih.kemenkeu.go.id';

/** no, judul resmi, dipakai untuk apa di SMARTS, status menurut sumber, pdf, laman (halaman status), sumber */
export const PERATURAN = [
  { no: 'PER-8/BC/2020', judul: 'Tata Laksana Ekspor Kelapa Sawit, Crude Palm Oil (CPO), dan Produk Turunannya',
    guna: 'Alur pemeriksaan fisik sebelum PEB diajukan.', status: 'Berlaku, diubah dengan PER-11/BC/2023',
    pdf: `${JDIH}/api/download/54e32ffa-fcf2-4f7c-89a3-bea6b3e6ac01/201210-161250-B1_1_1-PER-08-BC-2020.pdf`, laman: `${JDIH}/dok/per-8-bc-2020`, sumber: 'JDIH Kemenkeu' },
  { no: 'PER-11/BC/2023', judul: 'Perubahan atas PER-08/BC/2020',
    guna: 'Susunan BA Pemeriksaan Fisik dalam bentuk curah (Lampiran II huruf D).', status: 'Berlaku',
    pdf: `${JDIH}/api/download/3ec9400d-2a63-4629-8a38-9616ba54b720/PER_11_BC2023.pdf`, laman: `${JDIH}/dok/per-11-bc-2023`, sumber: 'JDIH Kemenkeu' },
  { no: 'PER-24/BC/2024', judul: 'Petunjuk Teknis Pengambilan Contoh Barang',
    guna: 'Panduan pengambilan contoh (Lampiran huruf D) dan susunan BA Pengambilan Contoh Barang (angka 3.7).', status: 'Belum ditemukan di JDIH Kemenkeu; cocokkan dengan salinan resmi di kantor',
    laman: 'https://paralegal.id/peraturan/peraturan-direktur-jenderal-bea-dan-cukai-nomor-per-24-bc-2024/', sumber: 'Paralegal.id (bukan situs pemerintah)' },
  { no: 'PER-9/BC/2023', judul: 'Tata Laksana Kepabeanan di Bidang Ekspor',
    guna: 'Latar prosedur ekspor secara umum.', status: 'Dicabut sebagian dengan PER-27/BC/2024 dan PER-8/BC/2025',
    pdf: `${JDIH}/api/download/190002a9-b48e-4666-8190-8731bbef4b29/PER_9_BC_2023.pdf`, laman: `${JDIH}/dok/per-9-bc-2023`, sumber: 'JDIH Kemenkeu' },
  { no: 'PMK 155/PMK.04/2022', judul: 'Ketentuan Kepabeanan di Bidang Ekspor',
    guna: 'Latar ketentuan PEB dan pemeriksaan ekspor.', status: 'Berlaku',
    pdf: 'https://peraturan.bpk.go.id/Download/247836/155_PMK.04_2022.pdf', laman: 'https://peraturan.bpk.go.id/Details/230762/pmk-no-155pmk042022', sumber: 'JDIH BPK' },
  { no: 'PMK 58 Tahun 2026', judul: 'Organisasi dan Tata Kerja Instansi Vertikal Direktorat Jenderal Bea dan Cukai',
    guna: 'Nama dan susunan kantor yang bisa dipilih.', status: 'Berlaku',
    pdf: 'https://peraturan.bpk.go.id/Download/417629/2026pmkeuangan058.pdf', laman: 'https://peraturan.bpk.go.id/Details/353726/pmk-no-58-tahun-2026', sumber: 'JDIH BPK' },
  { no: 'PMK 112/PMK.03/2022', judul: 'NPWP bagi Wajib Pajak Orang Pribadi, Wajib Pajak Badan, dan Wajib Pajak Instansi Pemerintah',
    guna: 'Penulisan NPWP 16 digit dan NITKU.', status: 'Berlaku, diubah dengan PMK 136 Tahun 2023',
    pdf: `${JDIH}/api/download/b0704e44-4871-4180-a453-ad3246d7a8bd/PMK%20112%202022.pdf`, laman: `${JDIH}/dok/112-pmk-03-2022`, sumber: 'JDIH Kemenkeu' },
  { no: 'PMK 136 Tahun 2023', judul: 'Perubahan atas PMK 112/PMK.03/2022',
    guna: 'Waktu penerapan NPWP 16 digit.', status: 'Berlaku',
    pdf: 'https://peraturan.bpk.go.id/Download/342366/2023pmkeuangan136.pdf', laman: 'https://peraturan.bpk.go.id/Details/283367/pmk-no-136-tahun-2023', sumber: 'JDIH BPK' },
];

const ikPdf = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5V15M7 10.5l5 5 5-5M4.5 20.5h15"/></svg>';
const ikLuar = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V15M13.5 4H20v6.5M20 4l-9 9"/></svg>';
const tombol = (url, teks, ikon, utama, no) => `<a class="btn sm ${utama ? '' : 'ghost'}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${teks} ${esc(no)}">${ikon} <span>${teks}</span></a>`;

export const htmlPeraturan = () => `
  <div class="per-catatan"><b>Rujukan, bukan jaminan</b>
    <p>Peraturan di bawah menjadi bahan rujukan saat SMARTS disusun. Pencantumannya tidak berarti SMARTS disahkan, diuji, atau dijamin sesuai dengan peraturan tersebut. Bila ada perbedaan, yang berlaku adalah naskah resmi peraturan dan petunjuk kantor Anda.</p></div>
  <div class="per-daftar">${PERATURAN.map((p) => `<article class="per">
      <div data-tetap><h4>${esc(p.no)}</h4><p>${esc(p.judul)}</p></div>
      <dl><dt>Dipakai untuk</dt><dd>${esc(p.guna)}</dd><dt>Status</dt><dd>${esc(p.status)}</dd><dt>Sumber</dt><dd>${esc(p.sumber)}</dd></dl>
      <div class="per-aksi">${p.pdf ? tombol(p.pdf, 'Unduh PDF', ikPdf, true, p.no) : ''}${tombol(p.laman, 'Buka laman', ikLuar, false, p.no)}</div>
    </article>`).join('')}</div>
  <p class="tiny muted">Status diperiksa pada ${DIPERIKSA} dan dapat berubah sesudahnya. Membuka tautan memerlukan internet.</p>
  <h4 class="pd-sub">Standar teknis</h4>
  <p class="small">Peraturan di atas mengatur satuan, tetapi tidak mengatur rumus pembulatan. Untuk itu SMARTS mengacu pada standar internasional pengukuran tangki:</p>
  <ul class="small">
    <li><b>API MPMS 3.1A</b>: pengukuran tinggi cairan manual; 3 pembacaan berturut-turut dalam rentang 3 mm, dirata-rata ke 1 mm</li>
    <li><b>API MPMS 7</b>: pengukuran suhu cairan di tangki (atas, tengah, bawah); resolusi termometer elektronik 0,1 °C</li>
    <li><b>API MPMS 12.1.1</b>: perhitungan volume tangki darat; faktor koreksi dinding tangki (CTSh) dibulatkan 5 desimal</li>
    <li><b>Aturan SMARTS (bukan kutipan API)</b>: setiap tahap dibulatkan sekali, setengah ke atas</li>
  </ul>
  <p class="tiny muted">Naskah standar API dijual oleh penerbitnya, jadi tidak disediakan tautan unduhnya.</p>`;
