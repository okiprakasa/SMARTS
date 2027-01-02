// Berbagi data ke pengguna lain: menyusun paket (satu data beserta data pengikutnya), memeriksa paket yang datang, dan mencocokkannya
// dengan data yang sudah ada supaya tidak tersimpan dua kali. Tidak menyentuh layar, server, atau penyimpanan; diuji tests/bagi.mjs.
//
// Paket = { app: 'smarts-bagi', v: 1, dari, jenis, id, data: { koleksi: [rekaman] } }. Penerima menyimpan salinannya sendiri, sehingga
// laporan tidak ikut berubah bila pengirim mengubah atau menghapus datanya, dan tetap terbuka saat offline.
import { kunciKapal } from './draft.js';

export const APP_BAGI = 'smarts-bagi';
/** Urutan ini penting: yang dirujuk ditulis sebelum yang merujuk. */
export const URUT_BAGI = ['kantor', 'perusahaan', 'pegawai', 'penggunaJasa', 'tangki', 'kapal', 'jenisBarang', 'sounding', 'draft', 'laporan'];
/** Hasil ukur dan laporan: milik pembuatnya, ditandai asalnya, dan tidak pernah menimpa buatan sendiri. */
export const HASIL_BAGI = ['sounding', 'draft', 'laporan'];
const JENIS = [...URUT_BAGI.filter((x) => x !== 'kantor'), 'survei'];
/** Hasil survei dan laporan berat muatan disimpan di satu koleksi (lihat data.js muatDraft). */
export const koleksi = (jenis) => (jenis === 'survei' ? 'draft' : jenis);
const MAKS_BARIS = 500;

const rapi = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const angka = (s) => String(s ?? '').replace(/\D/g, '');
const salin = (x) => JSON.parse(JSON.stringify(x));

// ------------------------------------------------------------------ menyusun paket
/** Catatan internal penyimpanan, daftar kode lama, dan register nomor BA tetap milik pengirim. */
function bersih(rec) {
  const { verifikasiLama, penomoran, diterima, ...isi } = salin(rec);
  for (const k of Object.keys(isi)) if (k.startsWith('_')) delete isi[k];
  return isi;
}

/**
 * Satu data beserta semua data pengikutnya yang masih tersimpan. D: { perusahaan: [], tangki: [], …, survei: [], draft: [] } (bentuk S).
 * Yang sudah dihapus dari Data Master dilewati; salinannya tetap ada di dalam sounding atau laporannya.
 */
export function susunPaket(D, jenis, rec, { dari = '', email = '' } = {}) {
  const data = {};
  const cari = (k, id) => (id ? (D[k] || []).find((x) => x.id === id) : null);
  const ikut = (k, r) => {
    if (!r) return;
    const daftar = (data[koleksi(k)] ||= []);
    if (daftar.some((x) => x.id === r.id)) return;
    const isi = bersih(r);
    if (k === 'sounding' && !isi.emailPetugas && email) isi.emailPetugas = email; // dipakai sidik QR; tanpa ini kodenya dianggap berubah
    daftar.push(isi);
    PENGIKUT[k]?.(r);
  };
  const kapalDari = (d) => cari('kapal', d.kapalId) || (d.namaKapal && (D.kapal || []).find((k) => kunciKapal(k.nama) === kunciKapal(d.namaKapal)));
  const PENGIKUT = {
    pegawai: (r) => { const k = cari('kantor', r.kantorId); if (k?._ubah > 0) ikut('kantor', k); }, // kantor bawaan sudah ada di semua perangkat
    penggunaJasa: (r) => ikut('perusahaan', cari('perusahaan', r.perusahaanId)),
    tangki: (r) => ikut('perusahaan', cari('perusahaan', r.perusahaanId)),
    sounding: (r) => {
      ikut('perusahaan', cari('perusahaan', r.perusahaan?.id));
      ikut('pegawai', cari('pegawai', r.pegawai?.id));
      ikut('penggunaJasa', cari('penggunaJasa', r.penggunaJasa?.id));
      if (r.input?.objek === 'kapal') ikut('kapal', kapalDari(r)); else ikut('tangki', cari('tangki', r.raw?.tangkiId));
    },
    survei: (r) => ikut('kapal', kapalDari(r)),
    draft: (r) => { ikut('kapal', kapalDari(r)); for (const id of [r.awalId, r.akhirId]) ikut('survei', cari('survei', id)); },
    laporan: (r) => {
      for (const p of r.pairs || []) for (const id of [p.awalId, p.akhirId]) ikut('sounding', cari('sounding', id));
      ikut('pegawai', cari('pegawai', r.petugas2?.id));
      ikut('penggunaJasa', cari('penggunaJasa', r.saksi2?.id));
      ikut('jenisBarang', (D.jenisBarang || []).find((x) => rapi(x.nama) === rapi(r.produk)));
    },
  };
  ikut(jenis, rec);
  return { app: APP_BAGI, v: 1, dari, jenis, id: rec.id, data };
}

/** Data pribadi yang ikut terkirim, untuk diberitahukan sebelum dibagikan. */
export function dataPribadi({ data }) {
  const ada = (...k) => k.some((x) => data[x]?.length);
  return [
    ada('pegawai', ...HASIL_BAGI) && 'Nama dan NIP petugas',
    ada('penggunaJasa', 'sounding', 'laporan') && 'Nama dan jabatan pengguna jasa',
    ada('perusahaan', 'sounding', 'laporan') && 'NPWP dan alamat perusahaan',
  ].filter(Boolean);
}

// ------------------------------------------------------------------ memeriksa paket yang datang
const idAman = (id) => typeof id === 'string' && !!id && id.length <= 128 && !/[<>"'&\s/]/.test(id);
const objek = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const teks = (x) => typeof x === 'string' && !!x.trim();
const soundingSah = (s) => objek(s) && objek(s.input) && objek(s.hasil) && Number.isFinite(s.hasil.massaMT) && teks(s.noTangki) && teks(s.waktu);
const SAH = {
  kantor: (r) => teks(r.kantor) && teks(r.kota),
  perusahaan: (r) => teks(r.nama),
  pegawai: (r) => teks(r.nama) && teks(r.nip),
  penggunaJasa: (r) => teks(r.nama),
  tangki: (r) => teks(r.nomor),
  kapal: (r) => teks(r.nama),
  jenisBarang: (r) => teks(r.nama),
  sounding: soundingSah,
  draft: (r) => objek(r.kapal) && objek(r.awal) && objek(r.akhir),
  laporan: (r) => Array.isArray(r.pairs) && r.pairs.length > 0 && Number.isFinite(r.totalMT)
    && r.pairs.every((p) => objek(p) && (p.awal || p.akhir) && [p.awal, p.akhir].every((s) => !s || (soundingSah(s) && idAman(s.id)))),
};
/** id dipakai di atribut HTML dan alamat server: yang tidak wajar dikosongkan, di kedalaman mana pun. */
function amankan(x, dalam = 0) {
  if (dalam > 12) throw new Error('Isi data tidak dikenali');
  if (Array.isArray(x)) return x.map((v) => amankan(v, dalam + 1));
  if (!objek(x)) return x;
  const out = {};
  for (const [k, v] of Object.entries(x)) {
    if (k.startsWith('_')) continue;
    if (/^id$|Id$/.test(k)) out[k] = v === '0' || idAman(v) ? v : '';
    else if (k === 'verifikasi') { if (objek(v) && /^[A-HJ-NP-Z2-9]{10}$/.test(v.kode) && !v.usang) out[k] = { kode: v.kode, h: String(v.h || ''), ...(v.hx ? { hx: String(v.hx) } : {}), lain: true }; } else out[k] = amankan(v, dalam + 1);
  }
  return out;
}

/** Periksa paket dari orang lain sebelum ada data yang disentuh. Melempar galat bila bukan paket SMARTS atau data utamanya tidak utuh. */
export function periksaPaket(json) {
  if (!objek(json) || json.app !== APP_BAGI || !objek(json.data)) throw new Error('Isinya bukan data SMARTS');
  if (json.v !== 1) throw new Error('Data ini dibuat versi SMARTS yang lebih baru. Perbarui aplikasi Anda dulu.');
  if (!JENIS.includes(json.jenis)) throw new Error('Isi data tidak dikenali');
  const data = {};
  for (const k of URUT_BAGI) {
    const baris = Array.isArray(json.data[k]) ? json.data[k] : [];
    if (baris.length > MAKS_BARIS) throw new Error('Isi data terlalu banyak');
    data[k] = baris.filter((r) => objek(r) && idAman(r.id) && SAH[k](r)).map((r) => { const { verifikasiLama, penomoran, diterima, ...isi } = amankan(r); return isi; });
  }
  if (!data[koleksi(json.jenis)].some((r) => r.id === json.id)) throw new Error('Isi data tidak lengkap');
  return { app: APP_BAGI, v: 1, dari: String(json.dari || '').slice(0, 100), jenis: json.jenis, id: json.id, data };
}

// ------------------------------------------------------------------ mencocokkan dengan data yang sudah ada
/** Data yang sama dikenali dari nomor atau namanya, bukan hanya id, karena tiap orang bisa mengetiknya sendiri. */
const KUNCI = {
  kantor: (r) => `${rapi(r.kantor)}|${rapi(r.kota)}`,
  perusahaan: (r) => angka(r.npwp),
  pegawai: (r) => angka(r.nip),
  penggunaJasa: (r) => `${rapi(r.nama)}|${r.perusahaanId || ''}`,
  tangki: (r) => `${rapi(r.nomor)}|${r.perusahaanId || ''}`,
  kapal: (r) => kunciKapal(r.nama),
  jenisBarang: (r) => rapi(r.nama),
};
const ABAI = new Set(['id', 'diterima', 'createdAt', 'updatedAt', 'verifikasi', 'verifikasiLama', 'emailPetugas', 'penomoran', 'contoh']);
const isiBanding = (r) => JSON.stringify(Object.entries(r)
  .filter(([k, v]) => !ABAI.has(k) && !k.startsWith('_') && v !== null && v !== undefined && String(v).trim() !== '')
  .map(([k, v]) => [k, typeof v === 'object' ? v : String(v).trim()]).sort(([a], [b]) => (a < b ? -1 : 1)));

/** Rujukan ke data lain diarahkan ke data milik penerima. */
function arahkan(k, r, peta) {
  const p = (jenis, id) => peta[jenis]?.get(id) ?? id;
  const sounding = (s) => {
    if (!s) return s;
    const raw = s.raw && { ...s.raw };
    if (raw) for (const [kolom, jenis] of [['tangkiId', 'tangki'], ['pegawaiId', 'pegawai'], ['penggunaJasaId', 'penggunaJasa']]) if (raw[kolom]) raw[kolom] = p(jenis, raw[kolom]);
    const isi = { ...s, ...(raw ? { raw } : {}) };
    for (const jenis of ['pegawai', 'penggunaJasa', 'perusahaan']) if (isi[jenis]?.id) isi[jenis] = { ...isi[jenis], id: p(jenis, isi[jenis].id) };
    return isi;
  };
  if (k === 'pegawai' && r.kantorId) return { ...r, kantorId: p('kantor', r.kantorId) };
  if (['penggunaJasa', 'tangki'].includes(k) && r.perusahaanId) return { ...r, perusahaanId: p('perusahaan', r.perusahaanId) };
  if (k === 'sounding') return sounding(r);
  if (k === 'draft' && r.kapalId) return { ...r, kapalId: p('kapal', r.kapalId) };
  if (k === 'laporan') {
    return {
      ...r, pairs: r.pairs.map((x) => ({ ...x, awal: sounding(x.awal), akhir: sounding(x.akhir) })),
      ...(r.petugas2?.id ? { petugas2: { ...r.petugas2, id: p('pegawai', r.petugas2.id) } } : {}),
      ...(r.saksi2?.id ? { saksi2: { ...r.saksi2, id: p('penggunaJasa', r.saksi2.id) } } : {}),
    };
  }
  return r;
}

/**
 * Bandingkan paket (sudah lewat periksaPaket) dengan data penerima D: { koleksi: [rekaman] }; D.draft memuat survei dan laporannya.
 * Resolve [{ jenis, rec, ada, utama, status }], status:
 *   'baru'  belum ada; 'sama' sudah ada dan isinya sama; 'beda' sudah ada dengan isi lain (penerima yang memilih);
 *   'tetap' tidak boleh diganti: profil sendiri, kantor, serta hasil ukur dan laporan buatan sendiri.
 */
export function cocokkan(D, paket, { profilId = '' } = {}) {
  const peta = {}; const out = [];
  for (const k of URUT_BAGI) {
    peta[k] = new Map();
    const punya = [...(D[k] || [])];
    for (const r0 of paket.data[k] || []) {
      const r = arahkan(k, r0, peta);
      const kunci = KUNCI[k]?.(r);
      const ada = (kunci && punya.find((x) => KUNCI[k](x) === kunci)) || punya.find((x) => x.id === r.id) || null;
      const rec = ada ? { ...r, id: ada.id } : r;
      peta[k].set(r0.id, rec.id);
      const hasil = ada && HASIL_BAGI.includes(k); const milikSendiri = hasil && !ada.diterima;
      // kiriman yang baru dicetak atau diberi Pengambilan Contoh oleh pembuatnya: isinya sama, tetapi kode cek atau lembarnya perlu ikut
      const samaIsi = ada && isiBanding(ada) === isiBanding(rec)
        && (!hasil || milikSendiri || ((ada.verifikasi?.kode || '') === (rec.verifikasi?.kode || '') && !(rec.contoh && !ada.contoh)));
      const status = !ada ? 'baru' : samaIsi ? 'sama' : k === 'kantor' || milikSendiri || (k === 'pegawai' && ada.id === profilId) ? 'tetap' : 'beda';
      out.push({ jenis: k, rec, ada, status, utama: k === koleksi(paket.jenis) && r0.id === paket.id });
      if (!ada) punya.push(rec); // dua baris yang sama di dalam paket tidak menjadi dua data
    }
  }
  return out;
}

// ------------------------------------------------------------------ kode data
// 12 huruf (60 bit), tampil 4-4-4 supaya tidak tertukar dengan kode cek dokumen (10 huruf, 5-5).
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const kodeBagiBaru = () => [...crypto.getRandomValues(new Uint8Array(12))].map((x) => HURUF[x % 32]).join('');
export const kodeBagiTampil = (k) => k.replace(/(.{4})(?=.)/g, '$1-');
/** Kode dari ketikan, atau dari tautan yang ditempel. '' bila bukan kode data. */
export function bacaKodeBagi(t) {
  const isi = /[#&]terima=([^&\s]+)/i.exec(String(t))?.[1] || String(t || '');
  const k = isi.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-HJ-NP-Z2-9]{12}$/.test(k) ? k : '';
}
