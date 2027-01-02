// Menyamakan salinan data di Sounding dan Laporan BA dengan Data Master: mencari yang berbeda dan menyusun rencananya.
// Hanya menghitung, tidak menyimpan. Dimuat di awal dan saling mengimpor dengan modul layar, jadi kode di luar fungsi tidak boleh memakai isinya.
import { fmt, isNum, parseNum, waktuPendek } from './util.js';
import { hasilPasangan, hitung, totalHasil } from './calc.js';
import { bacaTabel, barisKolom } from './tabel.js';
import { byId, S } from './inti.js';
import { cariSounding } from './data.js';
import { atapDariTangki, snapKantor, snapPegawai } from './isian.js';
import { angkaIsian, calcInput, gantiBaris } from './isian-hitung.js';

// ------------------------------------------------------------------ data petugas & saksi terbaru dari Data Master
// Petugas 1 & saksi 1 laporan diambil dari sounding, yang menyimpan salinan data saat sounding disimpan.
// Bila golongan, jabatan, dsb. diubah di Data Master sesudahnya, laporan tetap memakai salinan lama sampai diperbarui di sini.
const BEDA_PEG = [['nama', 'nama'], ['nip', 'NIP'], ['gol', 'golongan'], ['jabatan', 'jabatan']];
const BEDA_PJ = [['nama', 'nama'], ['jabatan', 'jabatan']];
const BEDA_PR = [['nama', 'nama'], ['npwp', 'NPWP'], ['nitku', 'NITKU'], ['alamat', 'alamat']];
const segarPegawai = (lama) => { const p = lama?.id && byId(S.pegawai, lama.id); return p ? snapPegawai(p) : lama; };
const segarPJ = (lama) => { const u = lama?.id && byId(S.penggunaJasa, lama.id); return u ? { id: u.id, nama: u.nama, jabatan: u.jabatan } : lama; };
const segarPerusahaan = (lama) => {
  const p = lama?.id && byId(S.perusahaan, lama.id);
  return p ? { id: p.id, nama: p.nama, npwp: p.npwp, nitku: p.nitku || '', alamat: p.alamat } : lama;
};
/** Isian sounding untuk satu pengguna jasa dari Data Master, beserta perusahaannya. */
export const salinPJ = (u) => {
  const p = byId(S.perusahaan, u.perusahaanId);
  return { penggunaJasa: { id: u.id, nama: u.nama, jabatan: u.jabatan }, perusahaan: p ? segarPerusahaan({ id: p.id }) : {} };
};
/** Salinan sounding dengan petugas, pengguna jasa, dan perusahaan dari Data Master (bila datanya masih ada). */
export const soundingSegar = (s) => s && { ...s, pegawai: segarPegawai(s.pegawai), penggunaJasa: segarPJ(s.penggunaJasa), perusahaan: segarPerusahaan(s.perusahaan) };
/** Kolom yang berbeda antara salinan lama dan data master: ["golongan", ...]. */
const bedaKolom = (lama, baru, kolom) => (lama && baru ? kolom.filter(([k]) => String(lama[k] ?? '').trim() !== String(baru[k] ?? '').trim()).map(([, l]) => l) : []);
/** Daftar perbedaan untuk laporan yang sedang diubah: [{ nama, kolom: [...] }]. */
/** Sounding yang diubah setelah laporan disimpan: salinan di laporan (_arsip) berbeda dengan data sounding sekarang. */
export function soundingBerubah(L) {
  const out = [];
  for (const p of L.pairs || []) {
    for (const id of [p.awalId, p.akhirId]) {
      const lama = L._arsip?.[id]; const kini = id && byId(S.sounding, id);
      if (lama && kini && (kini.updatedAt || 0) > (lama.updatedAt || 0) && !out.includes(kini)) out.push(kini);
    }
  }
  return out;
}
export function bedaDataMaster(L) {
  const out = []; const sudah = new Set();
  const catat = (nama, kolom, kunci) => { if (kolom.length && !sudah.has(kunci)) { sudah.add(kunci); out.push({ nama, kolom }); } };
  for (const p of L.pairs || []) {
    for (const id of [p.awalId, p.akhirId]) {
      const s = id && id !== '0' ? cariSounding(id) : null;
      if (!s) continue;
      catat(s.pegawai?.nama, bedaKolom(s.pegawai, segarPegawai(s.pegawai), BEDA_PEG), `g${s.pegawai?.id}`);
      catat(s.penggunaJasa?.nama, bedaKolom(s.penggunaJasa, segarPJ(s.penggunaJasa), BEDA_PJ), `j${s.penggunaJasa?.id}`);
      catat(s.perusahaan?.nama, bedaKolom(s.perusahaan, segarPerusahaan(s.perusahaan), BEDA_PR), `p${s.perusahaan?.id}`);
    }
  }
  // petugas 2 & saksi 2 selalu diambil ulang dari Data Master saat disimpan; tetap diberitahukan agar tidak mengejutkan
  if (L.id && L.petugas2?.id === L.petugas2Id) catat(L.petugas2.nama, bedaKolom(L.petugas2, segarPegawai(L.petugas2), BEDA_PEG), `g${L.petugas2.id}`);
  if (L.id && L.saksi2?.id === L.saksi2Id) catat(L.saksi2.nama, bedaKolom(L.saksi2, segarPJ(L.saksi2), BEDA_PJ), `j${L.saksi2.id}`);
  return out;
}
/** Petugas 2 / saksi 2 laporan yang masih dipilih tetapi sudah dihapus dari Data Master (tetap memakai salinan di laporan). */
// ------------------------------------------------------------------ menyamakan salinan data di Sounding & Laporan BA dengan Data Master
// Sounding dan laporan BA menyimpan salinan data saat disimpan. Sinkronkan mengambil ulang data terkait yang terbaru:
// petugas, pengguna jasa, perusahaan, kantor, data & tabel tangki (hasil dihitung ulang dengan pembulatan sounding itu),
// dan untuk BA juga data sounding yang dipakainya. Semua yang akan berubah ditampilkan dulu untuk dikonfirmasi.
const BEDA_KANTOR = [['kantor', 'kantor'], ['kota', 'kota'], ['kanwil', 'kanwil']];
const BEDA_TANGKI = [['suhuKalibrasi', 'suhu kalibrasi'], ['tinggiMeja', 'tinggi meja'], ['muai', 'koefisien muai']];
const BEDA_ATAP = [['atapBerat', 'berat atap apung'], ['atapAcuan', 'density acuan atap']];
const BEDA_VOLUME = [['v1', 'volume tabel'], ['v2', 'volume tabel berikutnya'], ['vFraksi', 'volume fraksi']];
const teksBanding = (v) => String(v ?? '').trim();
export const angkaSama = (a, b) => { const x = parseNum(a); const y = parseNum(b); return isNum(x) && isNum(y) ? Math.abs(x - y) < 1e-9 : teksBanding(a) === teksBanding(b); };
/** Kolom yang berbeda beserta nilainya: [{ l, lama, baru }]. */
const bedaNilai = (lama, baru, kolom, sama = (a, b) => teksBanding(a) === teksBanding(b)) => (lama && baru
  ? kolom.filter(([k]) => !sama(lama[k], baru[k])).map(([k, l]) => ({ l, lama: teksBanding(lama[k]) || '-', baru: teksBanding(baru[k]) || '-' })) : []);
const kunciVolume = (metode) => (metode === 'fraksi' ? ['v1', 'vFraksi'] : ['v1', 'v2']);
const tampilVolume = (v) => (isNum(parseNum(v)) ? fmt(parseNum(v), 3, true) : '-');
/** Semua perbedaan antara dua versi data sounding, dikelompokkan per data: [{ kunci, jenis, nama, isi }]. */
function bedaSounding(a, b, label = '') {
  const out = [];
  const tambah = (kunci, jenis, nama, isi) => { if (isi.length) out.push({ kunci, jenis, nama, isi }); };
  tambah(`g${a.pegawai?.id}`, 'Petugas', a.pegawai?.nama, bedaNilai(a.pegawai, b.pegawai, BEDA_PEG));
  tambah(`j${a.penggunaJasa?.id}`, 'Pengguna jasa', a.penggunaJasa?.nama, bedaNilai(a.penggunaJasa, b.penggunaJasa, BEDA_PJ));
  tambah(`p${a.perusahaan?.id}`, 'Perusahaan', a.perusahaan?.nama, bedaNilai(a.perusahaan, b.perusahaan, BEDA_PR));
  tambah(`k${a.kantor?.id}`, 'Kantor', a.kantor?.kantor, bedaNilai(a.kantor, b.kantor, BEDA_KANTOR));
  const ra = a.raw || {}; const rb = b.raw || {};
  tambah(`t${a.id}`, 'Tangki', a.noTangki, [
    ...(a.noTangki !== b.noTangki ? [{ l: 'nomor tangki', lama: a.noTangki, baru: b.noTangki }] : []),
    ...bedaNilai(ra, rb, [...BEDA_TANGKI, ...BEDA_ATAP], angkaSama),
    ...BEDA_VOLUME.filter(([k]) => kunciVolume(rb.metode).includes(k) && !angkaSama(ra[k], rb[k])).map(([k, l]) => ({ l, lama: tampilVolume(ra[k]), baru: tampilVolume(rb[k]) })),
  ]);
  const ha = a.hasil || {}; const hb = b.hasil || {}; const o = b.opts || S.settings.opts;
  const isi = [];
  if (a.waktu !== b.waktu) isi.push({ l: 'waktu sounding', lama: waktuPendek(a.waktu, a.tz), baru: waktuPendek(b.waktu, b.tz) });
  if (teksBanding(a.lokasi) !== teksBanding(b.lokasi)) isi.push({ l: 'lokasi', lama: a.lokasi || '-', baru: b.lokasi || '-' });
  if (!angkaSama(ha.tinggiRata, hb.tinggiRata)) isi.push({ l: 'tinggi cairan', lama: `${fmt(ha.tinggiRata, o.desTinggi)} mm`, baru: `${fmt(hb.tinggiRata, o.desTinggi)} mm` });
  if (!angkaSama(ha.suhuRata, hb.suhuRata)) isi.push({ l: 'suhu cairan', lama: `${fmt(ha.suhuRata, o.desSuhu)} °C`, baru: `${fmt(hb.suhuRata, o.desSuhu)} °C` });
  if (!angkaSama(a.input?.density, b.input?.density)) isi.push({ l: 'density', lama: fmt(a.input?.density, 4), baru: fmt(b.input?.density, 4) });
  if (!angkaSama(ha.massaMT, hb.massaMT)) isi.push({ l: 'hasil', lama: `${fmt(ha.massaMT, 3)} MT`, baru: `${fmt(hb.massaMT, 3)} MT` });
  if (teksBanding(a.catatan) !== teksBanding(b.catatan)) isi.push({ l: 'catatan', lama: a.catatan || '-', baru: b.catatan || '-' });
  tambah(`s${a.id}`, 'Sounding', `${b.noTangki} · ${waktuPendek(b.waktu, b.tz)}`, isi);
  return label ? out.map((x) => (x.jenis === 'Sounding' ? { ...x, label } : x)) : out;
}
/** Isi sounding yang dibandingkan (tanpa Pengambilan Contoh, status QR, waktu simpan, dsb.). */
const ABAI_SINKRON = new Set(['contoh', 'verifikasi', 'verifikasiLama', 'updatedAt', 'createdAt', 'emailPetugas', 'diterima']);
// _ubah dsb.: catatan internal penyimpanan; raw.baris: catatan asal angka tabel
const isiSounding = (s) => JSON.stringify(Object.entries(s || {}).filter(([k]) => !ABAI_SINKRON.has(k) && !k.startsWith('_')), (k, v) => (k === 'baris' ? undefined : v));

/**
 * Rencana sinkron sounding: { baru (null bila sudah sesuai), beda, catatan }.
 * otomatis: hanya nama dan identitas; dokumen yang sudah dicetak, data tangki, dan hasil hitungnya tidak pernah diubah diam-diam.
 */
export function rencanaSounding(s, otomatis = false) {
  if (otomatis && s.verifikasi?.kode) return { baru: null, beda: [], catatan: [] };
  const catatan = [];
  const baru = { ...s, pegawai: segarPegawai(s.pegawai), penggunaJasa: segarPJ(s.penggunaJasa), perusahaan: segarPerusahaan(s.perusahaan) };
  if (s.pegawai?.id && !byId(S.pegawai, s.pegawai.id)) catatan.push(`Petugas ${s.pegawai.nama} sudah dihapus dari Data Master; datanya di sounding dipertahankan.`);
  if (s.penggunaJasa?.id && !byId(S.penggunaJasa, s.penggunaJasa.id)) catatan.push(`Pengguna jasa ${s.penggunaJasa.nama} sudah dihapus dari Data Master; datanya di sounding dipertahankan.`);
  const k = s.kantor && baru.pegawai?.kantorId && byId(S.kantor, baru.pegawai.kantorId);
  if (k && (!otomatis || k.id === s.kantor.id)) baru.kantor = snapKantor(k);
  // data tangki & tabel kalibrasinya; hasil dihitung ulang dengan pembulatan yang dipakai sounding ini
  const t = !otomatis && s.raw?.tangkiId && byId(S.tangki, s.raw.tangkiId);
  if (t) {
    const o = s.opts || S.settings.opts;
    const raw = { ...s.raw };
    if (t.nomor) raw.noTangki = t.nomor;
    for (const [kk] of BEDA_TANGKI) if (teksBanding(t[kk]) && !angkaSama(raw[kk], t[kk])) raw[kk] = t[kk];
    // sounding tanpa berat atap dibiarkan: atapnya bisa saja sedang berdiri di kakinya
    if (teksBanding(raw.atapBerat) && teksBanding(t.atapBerat)) Object.assign(raw, atapDariTangki(t));
    const r0 = hitung(calcInput(raw, o), o);
    let bisa = true;
    if (r0.tabel && (t.tabel || t.fraksi)) {
      const m = bacaTabel(t.tabel); const f = bacaTabel(t.fraksi); const baris = Math.round(r0.tabel.cmMm / 10);
      const mau = { v1: m.get(baris), v2: m.get(baris + 1), vFraksi: r0.tabel.sisaMm > 0 ? f.get(r0.tabel.sisaMm) : null };
      const pindah = s.hasil?.tabel && (s.hasil.tabel.cmMm !== r0.tabel.cmMm || s.hasil.tabel.sisaMm !== r0.tabel.sisaMm);
      for (const key of kunciVolume(raw.metode)) {
        if (mau[key] === null) continue; // fraksi 0 mm: tidak dibaca
        if (key === 'v2' && r0.tabel.sisaMm === 0) { // V2 tidak dipakai: yang kosong dibiarkan, yang dari baris lama dikosongkan
          if (!teksBanding(raw.v2)) continue;
          if (mau.v2 === undefined) {
            if (s.hasil?.tabel && s.hasil.tabel.cmMm !== r0.tabel.cmMm) { raw.v2 = ''; if (raw.baris) raw.baris = gantiBaris(raw.baris, 'v2'); }
            continue;
          }
        }
        if (mau[key] === undefined) { if (pindah) bisa = false; continue; }
        if (angkaSama(raw[key], mau[key])) continue;
        raw[key] = angkaIsian(mau[key]);
        if (raw.baris) raw.baris = gantiBaris(raw.baris, key, barisKolom(r0.tabel)[key]);
      }
    } else if (r0.tabel && s.hasil?.tabel && s.hasil.tabel.cmMm !== r0.tabel.cmMm) bisa = false;
    if (!bisa) {
      catatan.push(`Data Tangki ${t.nomor} berubah, tetapi tabel kalibrasinya belum memuat baris untuk tinggi barunya. Perbarui lewat Edit.`);
    } else if (isiSounding({ raw }) !== isiSounding({ raw: s.raw })) {
      const r = hitung(calcInput(raw, o), o);
      if (!r.ok) catatan.push(`Data Tangki ${t.nomor} berubah, tetapi tidak bisa dihitung: ${(r.err[0] || '').replace(/\.$/, '')}. Perbarui lewat Edit.`);
      else {
        const { err, warn, ok, ...hasil } = r; void err; void warn; void ok;
        Object.assign(baru, { raw, input: calcInput(raw, o), hasil, noTangki: String(raw.noTangki || s.noTangki).trim().toUpperCase() });
      }
    }
  }
  const beda = bedaSounding(s, baru);
  return { baru: beda.length ? baru : null, beda, catatan };
}

/** Rencana sinkron laporan BA: { rec (null bila sudah sesuai), beda, catatan, sounding: [sounding yang ikut diperbarui] }. */
export function rencanaBa(r, otomatis = false) {
  const beda = []; const catatan = []; const sounding = new Map(); const sudah = new Set();
  const tambah = (list) => { for (const b of list) { const k = `${b.kunci}|${b.isi.map((x) => x.l + x.baru).join()}`; if (!sudah.has(k)) { sudah.add(k); beda.push(b); } } };
  const pairs = r.pairs.map((p) => {
    const q = { ...p };
    for (const [k, idk, label] of [['awal', 'awalId', 'awal'], ['akhir', 'akhirId', 'akhir']]) {
      const salin = p[k];
      if (!salin) continue;
      const kini = byId(S.sounding, p[idk]);
      if (!kini) { catatan.push(`Sounding ${label} Tangki ${salin.noTangki} sudah dihapus; laporan tetap memakai salinannya.`); continue; }
      const rs = sounding.has(kini.id) ? { baru: sounding.get(kini.id), catatan: [] } : rencanaSounding(kini, otomatis);
      if (rs.baru) sounding.set(kini.id, rs.baru);
      for (const c of rs.catatan) if (!catatan.includes(c)) catatan.push(c);
      let target = rs.baru || kini;
      // pengguna jasa dan lokasi boleh menyusul di sounding, tetapi yang sudah tercantum di laporan tidak pernah terhapus
      if (!target.penggunaJasa?.nama && salin.penggunaJasa?.nama) target = { ...target, penggunaJasa: salin.penggunaJasa, perusahaan: salin.perusahaan };
      if (!teksBanding(target.lokasi) && teksBanding(salin.lokasi)) target = { ...target, lokasi: salin.lokasi };
      if (isiSounding(target) === isiSounding(salin)) continue;
      const d = bedaSounding(salin, target, label);
      tambah(d.length ? d : [{
        kunci: `s${salin.id}`, jenis: 'Sounding', nama: `${salin.noTangki} · ${waktuPendek(salin.waktu, salin.tz)}`, label,
        isi: [{ l: 'data lainnya', lama: '-', baru: '✓' }],
      }]);
      q[k] = JSON.parse(JSON.stringify(target));
    }
    q.hasilMT = hasilPasangan(q.awal?.hasil.massaMT, q.akhir?.hasil.massaMT);
    return q;
  });
  const p2 = r.petugas2?.id && byId(S.pegawai, r.petugas2.id);
  const petugas2 = p2 ? snapPegawai(p2) : r.petugas2 || null;
  tambah(r.petugas2 ? [{ kunci: `g2${r.petugas2.id}`, jenis: 'Petugas 2', nama: r.petugas2.nama, isi: bedaNilai(r.petugas2, petugas2, BEDA_PEG) }].filter((b) => b.isi.length) : []);
  const s2 = r.saksi2?.id && byId(S.penggunaJasa, r.saksi2.id);
  const saksi2 = s2 ? { id: s2.id, nama: s2.nama, jabatan: s2.jabatan, perusahaan: byId(S.perusahaan, s2.perusahaanId)?.nama || '' } : r.saksi2 || null;
  tambah(r.saksi2 ? [
    { kunci: `j2${r.saksi2.id}`, jenis: 'Saksi 2', nama: r.saksi2.nama, isi: bedaNilai(r.saksi2, saksi2, [...BEDA_PJ, ['perusahaan', 'perusahaan']]) },
  ].filter((b) => b.isi.length) : []);
  const totalMT = totalHasil(pairs.map((p) => p.hasilMT));
  if (!angkaSama(totalMT, r.totalMT)) beda.push({
    kunci: 'total', jenis: 'Laporan BA', nama: r.noBaPfp || '',
    isi: [{ l: 'jumlah barang', lama: `${fmt(r.totalMT, 3)} MT`, baru: `${fmt(totalMT, 3)} MT` }],
  });
  if (!beda.length) return { rec: null, beda, catatan, sounding: [] };
  const ref = pairs[0].awal || pairs[0].akhir;
  return { rec: { ...r, pairs, totalMT, petugas2, saksi2, kantor: ref?.kantor || r.kantor }, beda, catatan, sounding: [...sounding.values()] };
}
