// Gambar tangki dan kapal untuk layar: gambar kecil (label: false) dan gambar besar berketerangan. Susunannya dari gambar-laporan.js, sama dengan di PDF.
// Dipakai Contoh Laporan Jadi, Cek Kode, form Laporan BA, dan form Draft Survey, jadi tidak boleh mengimpor app.js.
import { adeganBelakangBesar, adeganKapal, adeganTangki, keSvg, keadaanKapal, ketKapal, legendaKapal, satukan } from './gambar-laporan.js';
import { angka } from './draft.js';
import { esc, isNum, parseNum } from './util.js';

const KOSONG = (i) => ({ i: { objek: i?.objek, tinggiMeja: i?.tinggiMeja, atapBerat: i?.atapBerat, suhu: [], density: i?.density }, h: { tinggiRata: 0 } });
/** Satu tangki kecil tanpa tulisan. s = sounding, atau null = tangki kosong (bentuknya ikut `seperti`); semula = tinggi cairan sebelumnya (mm). */
export function tangkiKecil(s, { seperti = null, semula = NaN } = {}) {
  const { i, h } = s ? { i: s.input, h: s.hasil } : KOSONG(seperti?.input);
  return keSvg(adeganTangki(i, h, { t: 112, label: false, semula, isi: (s || seperti)?.isiTangki || '', airTinggi: parseNum(s?.raw?.airTinggi) }), { kelas: 'gbr-kecil' });
}
/** Satu tangki dengan keterangan ukurannya. */
export const tangkiBesar = (s) => `<div class="gbr-wadah">${keSvg(
  adeganTangki(s.input, s.hasil, { w: 190, t: 146, s: 8, dua: true, isi: s.isiTangki || '', airTinggi: parseNum(s.raw?.airTinggi) }), { kelas: 'gbr-besar', nama: 'Gambar tangki' }
)}</div><p class="gbr-kaki">Ilustrasi, tidak menurut skala</p>`;

/** Isi tangki sebelum dan sesudah barang keluar. semula digambar putus-putus di tangki kedua. */
export const tangkiKeluar = (awal, akhir) => ({
  awal: tangkiKecil(awal, { seperti: akhir }), akhir: tangkiKecil(akhir, { seperti: awal, semula: awal?.hasil.tinggiRata }),
});

const XS = [40, 108, 176];
const keadaan = (d, g, h) => keadaanKapal(h, angka(d.kapal), angka(d[g]), { nama: d.namaKapal, barang: d.barang });
const siap = (h) => isNum(h?.sarat?.qm) && isNum(h.dispAir) && isNum(h.bersih);
export const kapalKecil = (d, g, h) => (siap(h) ? keSvg(adeganKapal(keadaan(d, g, h), { w: 184, xs: [37, 92, 147], z: 0.9, label: false }), { kelas: 'gbr-kecil' }) : '');
function satuKapal(k, judul, dari) {
  const ket = ketKapal(k).map(([n, v]) => `<span><span>${n}</span>${v ? ` <b data-tetap>${esc(v)}</b>` : ''}</span>`).join('');
  const warna = legendaKapal(k).map(([w, n, v]) => `<span><i class="gw gw-${w}"></i><span>${n}</span>${v ? ` <b data-tetap>${esc(v)}</b>` : ''}</span>`).join('');
  const utuh = adeganKapal(k, { w: 276, xs: XS, z: 1, s: 9, angka: true, dari }); const belakang = adeganBelakangBesar(k);
  const gambar = belakang ? satukan(utuh, belakang, 0, utuh.t + 10) : utuh; // di bawahnya: kapal dari belakang
  return `<div class="gbr-wadah">${judul ? `<h4>${judul}</h4>` : ''}${keSvg(gambar, { kelas: 'gbr-besar lebar', nama: 'Gambar kapal' })}
    <div class="gbr-ket">${ket}</div><div class="gbr-ket warna">${warna}</div></div>`;
}
/** Kapal di satu survei, atau di survei awal dan akhir. r = hasilSurvei(d) bila d.tunggal, selain itu hasil(d). Data yang tidak lengkap tidak digambar. */
export function kapalBesar(d, r) {
  const kaki = '<p class="gbr-kaki">Garis merah putus-putus = garis air bila kapal rata. Ilustrasi, tidak menurut skala.</p>';
  if (d.tunggal) return siap(r) ? satuKapal(keadaan(d, 'awal', r), '') + kaki : '';
  if (!siap(r.awal) || !siap(r.akhir)) return '';
  const a = keadaan(d, 'awal', r.awal); const b = keadaan(d, 'akhir', r.akhir);
  return `<div class="gbr-dua">${satuKapal(a, 'Survei awal')}${satuKapal(b, 'Survei akhir', a)}</div>${kaki}`;
}
