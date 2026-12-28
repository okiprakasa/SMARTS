// Contoh umum jenis barang (minyak sawit dan nabati lain, minyak bumi, kimia cair, curah padat) beserta bentuk fisik yang lazim.
// Hanya contoh awal: pengguna bebas menambah, mengubah, atau mengetik nama lain. Density sengaja tidak dicantumkan
// (kecuali tiga contoh di fitur-master.js), karena nilainya berbeda tiap barang dan harus dari hasil uji.
// Minyak bumi dan bahan kimia ditulis "bau tidak diperiksa (bahan berbahaya)": sebagian beracun, jadi contohnya tidak boleh mendorong petugas menciumnya.
import { esc } from './util.js';
import { I } from './ikon.js';
import { $, S } from './inti.js';
import { sheet } from './lembar.js';
import { cocokCari } from './laporan.js';

export const CONTOH_BARANG = [
  ['Minyak Sawit', [
    ['CPO', 'Cair/semi padat, jingga kemerahan, bau khas'],
    ['Crude Palm Olein', 'Cair, jingga kemerahan, bau khas'],
    ['Crude Palm Stearin', 'Padat/semi padat, jingga, bau khas'],
    ['RBD Palm Oil', 'Cair/semi padat, kuning muda, hampir tidak berbau'],
    ['RBD Palm Olein', 'Cair, kuning jernih, hampir tidak berbau'],
    ['RBD Palm Stearin', 'Padat/semi padat, putih kekuningan'],
  ]],
  ['Minyak Inti Sawit', [
    ['Crude Palm Kernel Oil', 'Cair/semi padat, kuning kecokelatan, bau khas'],
    ['RBD Palm Kernel Oil', 'Cair/semi padat, putih kekuningan, hampir tidak berbau'],
    ['RBD Palm Kernel Olein', 'Cair/semi padat, kuning muda, hampir tidak berbau'],
    ['RBD Palm Kernel Stearin', 'Padat, putih, hampir tidak berbau'],
  ]],
  ['Turunan dan Hasil Samping', [
    ['Palm Fatty Acid Distillate (PFAD)', 'Padat/semi padat, kuning kecokelatan, bau asam lemak'],
    ['Palm Kernel Fatty Acid Distillate (PKFAD)', 'Padat/semi padat, kuning kecokelatan, bau asam lemak'],
    ['Palm Acid Oil', 'Semi padat, cokelat, bau asam lemak'],
    ['Palm Oil Mill Effluent Oil (POME Oil)', 'Cair/semi padat, cokelat kehitaman, bau menyengat'],
    ['Used Cooking Oil', 'Cair, kuning tua sampai cokelat, bau minyak goreng'],
    ['Biodiesel (FAME)', 'Cair, kuning jernih, bau khas ringan'],
    ['Fatty Acid', 'Padat/semi padat, putih kekuningan, bau asam lemak'],
    ['Fatty Alcohol', 'Cair/padat, putih atau tidak berwarna, bau ringan'],
    ['Crude Glycerine', 'Cair kental, kuning kecokelatan'],
    ['Refined Glycerine', 'Cair kental, jernih tidak berwarna, tidak berbau'],
  ]],
  ['Minyak Nabati dan Hewani Lain', [
    ['Crude Coconut Oil', 'Cair/semi padat, kuning muda sampai kecokelatan, bau kelapa'],
    ['RBD Coconut Oil', 'Cair/padat, jernih sampai putih, hampir tidak berbau'],
    ['Crude Soybean Oil', 'Cair, kuning kecokelatan, bau khas'],
    ['Refined Soybean Oil', 'Cair, kuning muda jernih, hampir tidak berbau'],
    ['Sunflower Oil', 'Cair, kuning muda jernih, bau ringan'],
    ['Rapeseed/Canola Oil', 'Cair, kuning jernih, bau ringan'],
    ['Corn Oil', 'Cair, kuning jernih, bau ringan'],
    ['Fish Oil', 'Cair, kuning sampai cokelat kemerahan, bau amis'],
    ['Tallow', 'Padat/semi padat, putih kekuningan, bau lemak'],
  ]],
  ['Minyak Bumi dan BBM', [
    ['Crude Oil (Minyak Mentah)', 'Cair sampai kental, cokelat sampai hitam, bau tidak diperiksa (bahan berbahaya)'],
    ['Kondensat', 'Cair encer, tidak berwarna sampai kuning kecokelatan, bau tidak diperiksa (bahan berbahaya)'],
    ['Naphtha', 'Cair encer, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Bensin (Gasoline)', 'Cair encer, jernih, warna menurut jenisnya, bau tidak diperiksa (bahan berbahaya)'],
    ['Avtur (Jet A-1)', 'Cair encer, jernih tidak berwarna sampai kuning pucat, bau tidak diperiksa (bahan berbahaya)'],
    ['Minyak Tanah (Kerosene)', 'Cair encer, jernih tidak berwarna sampai kuning pucat, bau tidak diperiksa (bahan berbahaya)'],
    ['Minyak Solar (Gas Oil)', 'Cair, kuning sampai kecokelatan, bau tidak diperiksa (bahan berbahaya)'],
    ['Marine Fuel Oil (MFO)', 'Cair kental, hitam, bau tidak diperiksa (bahan berbahaya)'],
    ['Base Oil', 'Cair kental, jernih sampai kuning kecokelatan'],
    ['Aspal Cair (Bitumen)', 'Cair kental saat panas, padat saat dingin, hitam, bau tidak diperiksa (bahan berbahaya)'],
  ]],
  ['Kimia Cair', [
    ['Methanol', 'Cair encer, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Ethanol', 'Cair encer, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Acetic Acid', 'Cair, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Sulphuric Acid', 'Cair kental, tidak berwarna sampai kecokelatan, bau tidak diperiksa (bahan berbahaya)'],
    ['Phosphoric Acid', 'Cair kental, tidak berwarna sampai kehijauan atau kecokelatan, bau tidak diperiksa (bahan berbahaya)'],
    ['Caustic Soda Liquid', 'Cair agak kental, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Monoethylene Glycol (MEG)', 'Cair agak kental, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Benzene', 'Cair encer, tidak berwarna sampai kuning muda, bau tidak diperiksa (bahan berbahaya)'],
    ['Toluene', 'Cair encer, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Paraxylene', 'Cair encer, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
    ['Styrene Monomer', 'Cair encer, jernih tidak berwarna, bau tidak diperiksa (bahan berbahaya)'],
  ]],
  ['Pangan dan Cairan Lain', [
    ['Cane Molasses (Tetes Tebu)', 'Cair sangat kental, cokelat tua sampai hitam, bau manis'],
    ['Glucose Syrup', 'Cair sangat kental, jernih sampai kuning muda, hampir tidak berbau'],
    ['Natural Rubber Latex', 'Cair seperti susu, putih'],
  ]],
  ['Curah Padat', [
    ['Batu Bara', 'Padat, bongkahan dan butiran, hitam'],
    ['Palm Kernel Shell (PKS)', 'Padat, pecahan keras tidak beraturan, cokelat tua'],
    ['Palm Kernel Expeller (PKE)', 'Padat, serbuk kasar atau pelet, cokelat'],
    ['Wood Pellet', 'Padat, pelet silinder kecil, cokelat muda, bau kayu'],
    ['Wood Chips', 'Padat, serpihan kayu, krem sampai cokelat'],
    ['Bijih Nikel (Nickel Ore)', 'Padat, tanah dan bongkahan basah, cokelat kemerahan sampai kehijauan'],
    ['Bauksit', 'Padat, butiran dan bongkahan, cokelat kemerahan'],
    ['Bijih Besi (Iron Ore)', 'Padat, butiran halus atau bongkahan, abu-abu tua sampai cokelat kemerahan'],
    ['Konsentrat Tembaga', 'Padat, serbuk halus lembap, abu-abu tua kehijauan'],
    ['Klinker Semen', 'Padat, butiran bulat keras, abu-abu'],
    ['Pasir Silika', 'Padat, butiran halus, putih sampai krem'],
    ['Urea Curah', 'Padat, butiran, putih'],
    ['Kalium Klorida (MOP)', 'Padat, butiran atau kristal, putih sampai merah bata'],
    ['Gandum', 'Padat, biji lonjong, cokelat keemasan'],
    ['Kedelai', 'Padat, biji bulat, kuning'],
    ['Bungkil Kedelai', 'Padat, serbuk kasar, kuning kecokelatan'],
    ['Jagung', 'Padat, biji pipih, kuning'],
    ['Gula Mentah (Raw Sugar)', 'Padat, kristal, kuning kecokelatan, bau tetes tebu'],
    ['Garam Industri', 'Padat, kristal, putih'],
    ['Belerang (Sulphur)', 'Padat, butiran atau serbuk, kuning'],
    ['Batuan Fosfat', 'Padat, butiran atau serbuk, krem sampai abu-abu kecokelatan'],
    ['Gipsum', 'Padat, butiran atau bongkahan, putih sampai abu-abu'],
    ['Konsentrat Timbal', 'Padat, serbuk halus lembap, abu-abu tua'],
    ['Konsentrat Seng', 'Padat, serbuk halus lembap, abu-abu tua sampai cokelat'],
  ]],
];

const kecil = (s) => String(s || '').trim().toLowerCase();
/** Bentuk fisik yang dikenal untuk nama barang: Data Master dulu, lalu contoh umum. */
export function bentukBarang(nama) {
  const n = kecil(nama);
  if (!n) return '';
  const j = S.jenisBarang.find((x) => kecil(x.nama) === n);
  if (j) return j.bentuk || '';
  for (const [, isi] of CONTOH_BARANG) for (const [a, b] of isi) if (kecil(a) === n) return b;
  return '';
}
/** Teks ini berasal dari pilihan otomatis (bukan diketik sendiri), jadi boleh diganti saat barangnya diganti. */
export const bentukOtomatis = (teks) => {
  const t = kecil(teks);
  return !t || S.jenisBarang.some((j) => kecil(j.bentuk) === t) || CONTOH_BARANG.some(([, isi]) => isi.some(([, b]) => kecil(b) === t));
};

/**
 * Lembar pilihan jenis barang berkelompok dan bisa dicari.
 * tambah = false: ketuk satu untuk memakainya (form BA). tambah = true: ketuk beberapa untuk disimpan ke Data Master.
 */
export function bukaContohBarang({ tambah = false, onPilih }) {
  const ada = () => new Set(S.jenisBarang.map((j) => kecil(j.nama)));
  const baris = ([nama, bentuk], sudah) => `<button type="button" class="cb-baris" data-nama="${esc(nama)}" data-bentuk="${esc(bentuk)}" ${sudah ? 'disabled' : ''}>
      <span class="isi"><b data-tetap>${esc(nama)}</b><small data-tetap>${esc(bentuk)}</small></span><i aria-hidden="true">${sudah ? I.centang : tambah ? I.plus : I.chevron}</i></button>`;
  sheet({
    title: tambah ? 'Tambah dari Contoh' : 'Pilih Jenis Barang',
    body: `<div class="alert info" style="margin:0 0 10px">${I.info}<span>Ini hanya contoh. Ubah seperlunya, dan sesuaikan bentuk fisiknya dengan barang yang diperiksa.</span></div>
      <div class="alert warn" style="margin:0 0 10px">${I.warn}<span>Jangan mencium barang untuk mengisi baunya. Untuk bahan berbahaya, lihat lembar data keselamatan (SDS).</span></div>
      <input class="input search" id="cbCari" type="search" data-sorot="#cbIsi" aria-label="Cari jenis barang" placeholder="Cari jenis barang…">
      <div id="cbIsi"></div>`,
    foot: `<button class="btn${tambah ? '' : ' ghost'}" data-close>${tambah ? 'Selesai' : 'Tutup'}</button>`,
    onMount: (el, close) => {
      const tulis = () => {
        const q = $('#cbCari', el).value.trim().toLowerCase();
        const punya = ada();
        const milik = S.jenisBarang.map((j) => [j.nama, j.bentuk || '']);
        const kelompok = [...(tambah || !milik.length ? [] : [['Data Master Anda', milik]]),
          ...CONTOH_BARANG.map(([j, isi]) => [j, tambah ? isi : isi.filter(([n]) => !punya.has(kecil(n)))])];
        $('#cbIsi', el).innerHTML = kelompok.map(([j, isi]) => {
          const cocok = isi.filter((x) => !q || cocokCari(q, x));
          return cocok.length ? `<h4 class="cb-judul">${j}</h4><div class="cb-kel">${cocok.map((x) => baris(x, tambah && punya.has(kecil(x[0])))).join('')}</div>` : '';
        }).join('') || '<p class="muted" style="text-align:center;padding:20px">Tidak ada di contoh. Tutup, lalu ketik namanya sendiri.</p>';
      };
      $('#cbCari', el).oninput = tulis;
      $('#cbIsi', el).onclick = async (e) => {
        const b = e.target.closest('.cb-baris');
        if (!b || b.disabled) return;
        const x = { nama: b.dataset.nama, bentuk: b.dataset.bentuk };
        if (!tambah) { close(); onPilih(x); return; }
        b.disabled = true;
        await onPilih(x);
        $('i', b).innerHTML = I.centang;
      };
      tulis();
    },
  });
}
