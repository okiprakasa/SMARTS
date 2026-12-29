// Kode cek laporan contoh: bentuknya sama dengan kode asli (10 huruf dan angka) supaya bisa dicoba di Cek Kode.
// Isinya diambil dari contoh-sounding.js dan contoh-draft.js, tidak pernah dari server, dan selalu tampil dengan peringatan data fiktif.
// Kode yang sudah terbit jangan diganti: PDF contohnya mungkin sudah dicetak. Contoh baru: tambah satu kode berawalan CNTH.
import { dasarTautan } from './alamat.js';
import { kodeTampil, tautanVerifikasi } from './tautan.js';

export const KODE_CONTOH = {
  // Laporan Hitung
  c1: 'CNTHHCJNF9', c2: 'CNTHH67TUC', c3: 'CNTHHJK2ZW', c4: 'CNTHH5SBVQ', c5: 'CNTHHS9MES',
  c6: 'CNTHH3CMHM', c7: 'CNTHHD6PYA', c8: 'CNTHHJFPYT', c9: 'CNTHHPKNT9', c10: 'CNTHHTCZJK',
  c11: 'CNTHHPHYWB', c12: 'CNTHH7VBBZ', c13: 'CNTHH5YREY', c14: 'CNTHHK6EN8', c15: 'CNTHHR4WQD',
  c16: 'CNTHHU8GXB',
  // Laporan BA
  b1: 'CNTHBYLPDT', b2: 'CNTHBVGJHS', b3: 'CNTHBXVEYK', b4: 'CNTHBFP63B',
  // draft survey, dua survei
  muat: 'CNTHD69XLE', bongkar: 'CNTHDLNH5M', tongkang: 'CNTHDEYLKW', lanjutan: 'CNTHDLB733', lain: 'CNTHDGNQH4',
  list: 'CNTHDT5KVA', kotak: 'CNTHDW2ZRE',
  // draft survey, satu survei
  'muat-awal': 'CNTHS3HCNK', 'bongkar-awal': 'CNTHS8BS2K', 'tongkang-akhir': 'CNTHS7AKDD', 'muat-antara': 'CNTHSQ6MFJ',
};
/** id contoh dari kodenya; '' bila bukan kode contoh. */
export const idContoh = (kode) => Object.keys(KODE_CONTOH).find((id) => KODE_CONTOH[id] === kode) || '';
/** Keterangan QR dan kode untuk PDF contoh. */
export function qrContoh(id) {
  const kode = KODE_CONTOH[id];
  return { kode, kodeTampil: kodeTampil(kode), url: tautanVerifikasi(kode), situs: new URL('lihat.html', dasarTautan()).href.replace(/^https?:\/\//, '') };
}
