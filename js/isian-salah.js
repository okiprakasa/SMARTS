// Isian yang dimaksud sebuah peringatan ikut berwarna: merah untuk yang mustahil, kuning untuk yang perlu diperiksa.
import { isNum, parseNum } from './util.js';

/** Warnai kolom isian. merah dan kuning: kumpulan id elemen; yang tidak disebut lagi kembali seperti semula. */
export function warnaiIsian(akar, merah, kuning) {
  const mau = new Map([...[...kuning].map((id) => [id, 'ragu']), ...[...merah].map((id) => [id, 'salah'])]);
  for (const el of akar.querySelectorAll('.input.salah, .input.ragu')) {
    if (!mau.has(el.id)) { el.classList.remove('salah', 'ragu'); el.removeAttribute('aria-invalid'); }
  }
  for (const [id, kelas] of mau) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.classList.toggle('salah', kelas === 'salah'); el.classList.toggle('ragu', kelas === 'ragu');
    if (kelas === 'salah') el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
}

const TABEL = (c) => ['v1', c.metode === 'fraksi' ? 'vFraksi' : 'v2'];
const isi = (c, a, pilih = () => true) => c[a].map((v, i) => [`${a}.${i}`, parseNum(v)]).filter(([, v]) => isNum(v) && pilih(v)).map(([k]) => k);
const semuaT = (c) => isi(c, 't');
const densitas = (c) => [c.cairan !== 'minyak' && c.densAsal === 'lab' ? 'rhoLab' : 'density'];
/** Awal pesan hitung() dan hitung-hasil.js -> kunci kolomnya di kalkulator Sounding. Yang pertama cocok yang dipakai. */
const PESAN = [
  [/^Simplo /, () => ['t.0']], [/^Duplo /, () => ['t.1']], [/^Triplo /, () => ['t.2']],
  [/^Tinggi meja ukur/, () => ['tinggiMeja']], [/^Tinggi acuan/, () => ['ullageAcuan']], [/^Tinggi air/, () => ['airTinggi']],
  [/^Ullage lebih besar/, (c) => [...semuaT(c), 'ullageAcuan']],
  [/^(Tinggi cairan|Ullage)\b.*negatif/, (c) => isi(c, 't', (v) => v < 0)],
  [/^(Selisih bacaan tinggi|Tinggi cairan|Ullage|Isi tangki melebihi)/, semuaT],
  [/^Tinggi terkoreksi negatif/, (c) => (c.objek === 'kapal' ? ['koreksiTrim'] : semuaT(c))],
  [/^Koreksi trim/, () => ['koreksiTrim']],
  [/^Suhu cairan tidak boleh negatif/, (c) => isi(c, 's', (v) => v < 0)], [/^Suhu cairan di atas/, (c) => isi(c, 's', (v) => v > 100)],
  [/^Selisih suhu/, (c) => isi(c, 's')],
  [/^Suhu atas bukan/, () => ['s.0']], [/^Suhu tengah bukan/, () => ['s.1']], [/^Suhu bawah bukan/, () => ['s.2']],
  [/^Suhu kalibrasi/, () => ['suhuKalibrasi']], [/^Koefisien muai/, () => ['muai']], [/^Faktor koreksi tangki/, () => ['suhuKalibrasi', 'muai']],
  [/^Density acuan atap/, () => ['atapAcuan']], [/^(Berat atap|Koreksi atap)/, () => ['atapBerat']], [/^Cairannya rendah/, () => ['atapBerat']],
  [/^VCF/, () => ['vcf']], [/^BSW/, () => ['bsw']], [/^Volume air bebas/, () => ['airBebas']],
  [/^(Volume (tabel )?fraksi|Angka tabel fraksi|Tabel fraksi)/, () => ['vFraksi']],
  [/^Volume tabel kalibrasi/, (c) => TABEL(c).filter((k) => parseNum(c[k]) < 0)],
  [/^Tabel kalibrasi berikutnya/, () => ['v2']], [/^Tabel kalibrasi/, () => ['v1']],
  [/^Volume [\d.,]+ L di baris/, () => ['v1']], [/^Volume tabel [\d.,]+ L terlalu/, TABEL], [/^Angka tabel sekarang sejalan/, () => []],
  [/^Density/, densitas],
  [/^(Volume tabel|Selisih dua baris tabel|Angka tabel)/, TABEL],
];
/** Id kolom Sounding yang dimaksud sebuah pesan; kosong bila pesannya tidak menunjuk kolom tertentu. */
export const kolomPesan = (pesan, c) => (PESAN.find(([pola]) => pola.test(pesan))?.[1](c) || []).map((k) => `f-${k}`);
