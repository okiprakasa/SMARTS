// Contoh umum jenis barang (minyak sawit, inti sawit, dan turunannya) beserta bentuk fisik yang lazim.
// Hanya contoh awal: pengguna bebas menambah, mengubah, atau mengetik nama lain. Density sengaja tidak dicantumkan
// (kecuali tiga contoh di fitur-master.js), karena nilainya berbeda tiap barang dan harus dari hasil uji.
import { esc } from './util.js';
import { $, I, S, cocokCari, sheet } from './app.js';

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
    body: `<div class="alert info" style="margin:0 0 10px">${I.info}<span>Ini hanya contoh. Silakan tambah atau ubah sesuai kebutuhan, dan sesuaikan bentuk fisiknya dengan keadaan barang yang diperiksa.</span></div>
      <input class="input search" id="cbCari" type="search" aria-label="Cari jenis barang" placeholder="Cari jenis barang…">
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
