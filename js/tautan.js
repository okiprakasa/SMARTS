// Tautan laporan web untuk QR Code Laporan Hitung.
//
// 1. Tautan VERIFIKASI (utama): lihat.html?v=KODE. Saat dicetak, salinan data laporan disimpan di
//    Firestore verifikasi/{KODE} (tidak bisa diubah/dihapus). Halaman lihat.html mengambilnya dari
//    server, sehingga QR/dokumen palsu langsung ketahuan karena kodenya tidak terdaftar.
// 2. Tautan DATA (cadangan bila offline): lihat.html#DATA — seluruh data dimampatkan ke dalam tautan,
//    tanpa server, tetapi tidak membuktikan keaslian.
//
// Format DATA: "z" + base64url(deflate-raw(JSON))  — atau "j" + base64url(JSON) bila browser
// tidak mendukung CompressionStream. JSON berupa array ringkas (lihat kemas/bongkar), versi 1.

import { dasarTautan } from './alamat.js';
import { lengkapiHasil } from './calc.js';
import { samarNip, samarNpwp, samarNitku } from './util.js';

const VERSI = 1;
const n = (x) => (Number.isFinite(x) ? x : null);
const num = (x) => (x === null || x === undefined ? NaN : x);

/**
 * Setelan pembulatan yang dipakai saat menghitung (tersimpan di rekaman sounding).
 * desFaktor tidak ada pada rekaman sebelum v2.8.0 = faktor koreksi tidak dibulatkan.
 */
export function teksPembulatan(o) {
  if (!o) return '';
  const f = Number.isFinite(o.desFaktor) ? `${o.desFaktor} desimal` : 'tidak dibulatkan';
  return `Tinggi ${o.desTinggi === 1 ? '0,1 mm' : '1 mm'} · suhu ${o.desSuhu === 0 ? '1 °C' : '0,1 °C'} · faktor koreksi ${f}`
    + ' · volume L, KL & MT 3 desimal · KGM bilangan bulat · dibulatkan satu kali per tahap, angka 5 ke atas naik';
}
const kemasBulat = (o) => (o ? [o.desTinggi ?? 0, o.desSuhu ?? 1, Number.isFinite(o.desFaktor) ? o.desFaktor : null] : null);

function kemas(s, bulat = true) {
  const i = s.input || {};
  const h = s.hasil || {};
  const t = h.tabel || {};
  const p = s.perusahaan || {};
  const g = s.pegawai || {};
  const pj = s.penggunaJasa || {};
  const kapal = i.objek === 'kapal';
  const lain = 'ullageAcuan' in i || Number.isFinite(i.airBebas) || 'vcf' in i || Number.isFinite(i.atapBerat);
  return [
    VERSI,
    s.noTangki || '', s.lokasi || '', s.waktu || '', s.tz || '',
    [p.nama || '', p.alamat || '', p.npwp || ''],
    s.kantor?.kantor || '',
    [i.metode === 'fraksi' ? 'f' : 'i', ...(i.tinggi || []).map(n), ...(i.suhu || []).map(n),
      n(i.suhuKalibrasi), n(i.tinggiMeja), n(i.muai), n(i.v1), n(i.v2), n(i.vFraksi), n(i.density)],
    [n(h.tinggiRata), n(h.suhuRata), n(t.cmM), n(t.nextCmM), n(t.sisaMm), n(h.vFraksi), n(h.tinggiTerkoreksiM),
      n(h.vApp), n(h.faktorKoreksi), n(h.vObs), n(h.volumeKL), n(h.massaMT)],
    [g.nama || '', g.nip || '', g.pangkat || '', g.gol || '', g.jabatan || ''],
    [pj.nama || '', pj.jabatan || ''],
    s.emailPetugas || '',
    // elemen ke-13 (opsional): setelan pembulatan. Tidak ikut dihitung dalam sidik (lihat jsonLaporan).
    // elemen ke-14 (opsional, sejak v2.21): cuaca & catatan lapangan; hanya ada bila diisi, jadi sidik laporan lama tidak berubah.
    // elemen ke-15 (opsional, sejak v3.12): tangki kapal [nama kapal, isi tangki, koreksi trim/list mm]; hanya ada untuk kapal.
    ...(bulat && s.opts ? [kemasBulat(s.opts)] : s.cuaca || s.catatan || kapal || lain ? [null] : []),
    ...(s.cuaca || s.catatan ? [[s.cuaca || '', s.catatan || '']] : kapal || lain ? [null] : []),
    ...(kapal ? [[s.namaKapal || '', s.isiTangki || '', n(i.koreksiTrim)]] : lain ? [null] : []),
    // elemen ke-16 (opsional, sejak v3.24): [tinggi acuan ullage mm, air bebas L, VCF, BSW %, massa di udara 1/0]; hanya ada bila dipakai.
    // Tangki beratap apung menambah dua angka di ujungnya: berat atap kg, density acuan tabel kg/L.
    ...(lain ? [[n(i.ullageAcuan), n(i.airBebas), n(i.vcf), n(i.bsw), i.udara ? 1 : 0, ...(Number.isFinite(i.atapBerat) ? [i.atapBerat, n(i.atapAcuan)] : [])]] : []),
  ];
}

/**
 * Data laporan dalam bentuk JSON ringkas (disimpan di server untuk verifikasi).
 * bulat=false dipakai untuk sidik (deteksi perubahan data) agar sama dengan versi sebelumnya.
 */
export const jsonLaporan = (s, { bulat = false } = {}) => JSON.stringify(kemas(s, bulat));
/**
 * Salinan data verifikasi (larik laporan hitung atau objek BA) dengan NIP dan NPWP disamarkan. Dipakai sebelum data dikirim ke
 * server atau dimasukkan ke QR, dan sekali lagi di lihat.js untuk dokumen yang terbit sebelum v3.19. Sidik tetap dihitung dari data lengkap.
 */
export function samarkan(data) {
  const d = structuredClone(data);
  if (Array.isArray(d)) {
    if (Array.isArray(d[5])) d[5][2] = samarNpwp(d[5][2]);
    if (Array.isArray(d[9])) d[9][1] = samarNip(d[9][1]);
  } else if (d?.t === 'ds' || d?.t === 'sv') {
    if (d.petugas) d.petugas.nip = samarNip(d.petugas.nip);
  } else if (d?.t === 'ba') {
    if (d.eksportir) d.eksportir.npwp = samarNpwp(d.eksportir.npwp);
    d.petugas?.forEach((p) => { p.nip = samarNip(p.nip); });
    if (d.x) {
      d.x.ni = samarNitku(d.x.ni);
      d.x.tk?.forEach((t) => { if (t.g) t.g[1] = samarNip(t.g[1]); });
    }
  }
  return d;
}
export const samarkanJson = (json) => JSON.stringify(samarkan(JSON.parse(json)));

/** Kebalikan jsonLaporan. */
export const dariJsonLaporan = (json) => bongkar(JSON.parse(json));

/** Rincian yang hanya diperlukan untuk mencetak ulang PDF BA dari halaman verifikasi (lihat dariJsonBa). */
function rincianCetak(r, s0, jenisDiBa) {
  const pr = s0.perusahaan || {};
  const ukur = (s) => (s ? [n(s.hasil?.suhuRata), n(s.hasil?.tinggiRata), n(s.input?.density), n(s.hasil?.vApp), ...(s.input && 'vcf' in s.input ? [n(s.input.vcf)] : [])] : null);
  return {
    al: pr.alamat || '', ni: pr.nitku || '', kw: r.kantor?.kanwil || '', lb: r.lokasiBa || '', bf: r.bentuk || '',
    wa: r.waktuAju || '', tz: r.tzAju || '',
    pg: [s0.pegawai, r.petugas2].filter(Boolean).map((p) => [p.pangkat || '', p.gol || '', p.jabatan || '']),
    tk: r.pairs.map((p) => {
      const s = p.awal || p.akhir || {};
      const beda = s.pegawai && s.pegawai.nip !== s0.pegawai?.nip;
      return { d: [n(s.input?.suhuKalibrasi), n(s.input?.tinggiMeja)], a: ukur(p.awal), b: ukur(p.akhir), ...(beda ? { g: [s.pegawai.nama || '', s.pegawai.nip || ''] } : {}) };
    }),
    ...(jenisDiBa === undefined ? {} : { jb: !!jenisDiBa }),
  };
}

/**
 * Ringkasan Laporan BA (BA-PFP & BA-PCB) untuk verifikasi: objek {t:'ba', ...} dalam JSON.
 * lengkap=true menambah rincian cetak ulang (x); dilewati bila datanya terlalu besar untuk aturan server (8.000 huruf).
 */
export function jsonBa(r, { lengkap = false, jenisDiBa, kodeHitung } = {}) {
  const s0 = r.pairs[0]?.awal || r.pairs[0]?.akhir || {};
  const pr = s0.perusahaan || {};
  const pj = s0.penggunaJasa || {};
  const sn = (s) => (s ? { w: s.waktu || '', tz: s.tz || '', mt: s.hasil?.massaMT ?? null } : null);
  const petugas = [s0.pegawai, r.petugas2].filter(Boolean).map((p) => ({ nama: p.nama || '', nip: p.nip || '' }));
  const saksi = [{ nama: pj.nama || '', jabatan: pj.jabatan || '', perusahaan: pr.nama || '' }];
  if (r.saksi2) saksi.push({ nama: r.saksi2.nama || '', jabatan: r.saksi2.jabatan || '', perusahaan: r.saksi2.perusahaan || '' });
  const dasar = {
    t: 'ba', v: 1,
    noPfp: r.noBaPfp || '', tglPfp: r.tglBaPfp || '', noPcb: r.noBaPcb || '', tglPcb: r.tglBaPcb || '',
    form3d: r.form3d || '', ...(r.jenisDok ? { dok: r.jenisDok } : {}), instruksi: r.noInstruksi || '', kantor: r.kantor?.kantor || '',
    eksportir: { nama: pr.nama || '', npwp: pr.npwp || '' }, lokasi: s0.lokasi || '', sarkut: r.sarkut || '',
    produk: r.produk || '', jumlahContoh: r.jumlahContoh || '', totalMT: r.totalMT ?? null,
    tangki: r.pairs.map((p) => ({ no: (p.awal || p.akhir)?.noTangki || '', awal: sn(p.awal), akhir: sn(p.akhir), mt: p.hasilMT ?? null })),
    petugas, saksi,
    // setelan pembulatan sounding yang dipakai (tidak ikut sidik)
    ...(lengkap ? { bulat: [...new Set(r.pairs.flatMap((p) => [p.awal, p.akhir]).filter((x) => x?.opts).map((x) => teksPembulatan(x.opts)))] } : {}),
  };
  // kode cek Laporan Hitung tiap sounding (awal, akhir) bila sudah dicetak; hanya di data terbit, tidak ikut sidik
  if (kodeHitung) {
    const kh = r.pairs.map((p) => [kodeHitung(p.awal), kodeHitung(p.akhir)]);
    if (kh.some((x) => x[0] || x[1])) dasar.kh = kh;
  }
  if (!lengkap) return JSON.stringify(dasar);
  const penuh = JSON.stringify({ ...dasar, x: rincianCetak(r, s0, jenisDiBa) });
  return penuh.length < 7900 ? penuh : JSON.stringify(dasar);
}

/** Susun kembali laporan BA dari data verifikasi agar PDF-nya bisa dicetak. null bila rinciannya tidak ada (terbit sebelum v2.10). */
export function dariJsonBa(b) {
  const x = b?.x;
  if (!x) return null;
  const orang = b.petugas.map((p, i) => ({ ...p, pangkat: x.pg[i]?.[0], gol: x.pg[i]?.[1], jabatan: x.pg[i]?.[2] }));
  const [sk1 = {}, sk2] = b.saksi;
  const dasar = {
    lokasi: b.lokasi, perusahaan: { ...b.eksportir, alamat: x.al, nitku: x.ni },
    penggunaJasa: { nama: sk1.nama, jabatan: sk1.jabatan },
  };
  const sounding = (r, u, t, i) => (r && u ? {
    ...dasar, noTangki: t.no, waktu: r.w, tz: r.tz, pegawai: i.g ? { nama: i.g[0], nip: i.g[1] } : orang[0],
    input: { suhuKalibrasi: num(i.d[0]), tinggiMeja: num(i.d[1]), density: num(u[2]), ...(u.length > 4 ? { vcf: num(u[4]) } : {}) },
    hasil: { suhuRata: num(u[0]), tinggiRata: num(u[1]), vApp: num(u[3]), massaMT: num(r.mt) },
  } : null);
  return {
    noBaPfp: b.noPfp, tglBaPfp: b.tglPfp, noBaPcb: b.noPcb, tglBaPcb: b.tglPcb, form3d: b.form3d, ...(b.dok ? { jenisDok: b.dok } : {}), noInstruksi: b.instruksi,
    kantor: { kantor: b.kantor, kanwil: x.kw }, lokasiBa: x.lb, sarkut: b.sarkut, produk: b.produk, bentuk: x.bf,
    jumlahContoh: b.jumlahContoh, waktuAju: x.wa, tzAju: x.tz, totalMT: num(b.totalMT),
    petugas2: orang[1] || null, saksi2: sk2 || null, jenisBarangDiBa: !!x.jb,
    pairs: b.tangki.map((t, k) => ({ awal: sounding(t.awal, x.tk[k].a, t, x.tk[k]), akhir: sounding(t.akhir, x.tk[k].b, t, x.tk[k]), hasilMT: num(t.mt) })),
  };
}

// ------------------------------------------------------------ kode verifikasi
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa I, O, 0, 1 agar tidak tertukar saat diketik
export const POLA_KODE = /^[A-HJ-NP-Z2-9]{10}$/;
export function kodeAcak() {
  const b = crypto.getRandomValues(new Uint8Array(10));
  return [...b].map((x) => HURUF[x & 31]).join('');
}
/** "K7Q2M9XAB3" → "K7Q2M-9XAB3" */
export const kodeTampil = (k) => `${k.slice(0, 5)}-${k.slice(5)}`;
/** Bersihkan kode ketikan pengguna ("k7q2m 9xab3" → "K7Q2M9XAB3"). */
export const kodeBersih = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export async function sidik(teks) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks)));
  return [...h.slice(0, 12)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export const tautanVerifikasi = (kode, dasar = dasarTautan()) => `${new URL('lihat.html', dasar).href}?v=${kode}`;

function bongkar(a) {
  if (!Array.isArray(a) || a[0] !== VERSI) throw new Error('Versi data tidak dikenal');
  const [, noTangki, lokasi, waktu, tz, [pNama, pAlamat, pNpwp], kantor, inp, hs, peg, pj, email, bulat, ket, kapal, lain] = a;
  const [metode, t0, t1, t2, s0, s1, s2, suhuKalibrasi, tinggiMeja, muai, v1, v2, vFraksi, density] = inp;
  const [tinggiRata, suhuRata, cmM, nextCmM, sisaMm, hvFraksi, tinggiTerkoreksiM, vApp, faktorKoreksi, vObs, volumeKL, massaMT] = hs;
  const s = {
    noTangki, lokasi, waktu, tz,
    perusahaan: { nama: pNama, alamat: pAlamat, npwp: pNpwp },
    kantor: { kantor },
    input: {
      metode: metode === 'f' ? 'fraksi' : 'interpolasi',
      tinggi: [t0, t1, t2].map(num), suhu: [s0, s1, s2].map(num), ...([s0, s1, s2].some((x) => x !== null && num(x) < 0) ? { suhuMinus: true } : {}), // sudah dipastikan saat disimpan
      suhuKalibrasi: num(suhuKalibrasi), tinggiMeja: num(tinggiMeja), muai: num(muai),
      v1: num(v1), v2: num(v2), vFraksi: num(vFraksi), density: num(density),
      ...(Array.isArray(kapal) ? { objek: 'kapal', koreksiTrim: num(kapal[2]) } : {}),
      ...(Array.isArray(lain) ? {
        ...(lain[0] === null ? {} : { ullageAcuan: num(lain[0]) }), ...(lain[1] === null ? {} : { airBebas: num(lain[1]) }),
        ...(lain[2] === null ? {} : { vcf: num(lain[2]), bsw: num(lain[3]), udara: !!lain[4] }),
        ...(Number.isFinite(lain[5]) ? { atapBerat: lain[5], ...(Number.isFinite(lain[6]) ? { atapAcuan: lain[6] } : {}) } : {}),
      } : {}),
    },
    ...(Array.isArray(kapal) ? { namaKapal: kapal[0] || '', isiTangki: kapal[1] || '' } : {}),
    hasil: {
      tinggiRata: num(tinggiRata), suhuRata: num(suhuRata),
      tabel: { cmM: num(cmM), nextCmM: num(nextCmM), sisaMm: num(sisaMm) },
      vFraksi: num(hvFraksi), tinggiTerkoreksiM: num(tinggiTerkoreksiM), vApp: num(vApp),
      faktorKoreksi: num(faktorKoreksi), vObs: num(vObs), volumeKL: num(volumeKL), massaMT: num(massaMT),
    },
    pegawai: { nama: peg[0], nip: peg[1], pangkat: peg[2], gol: peg[3], jabatan: peg[4] },
    penggunaJasa: { nama: pj[0], jabatan: pj[1] },
    emailPetugas: email,
    opts: Array.isArray(bulat) ? { desTinggi: bulat[0], desSuhu: bulat[1], desFaktor: bulat[2] } : null,
    cuaca: Array.isArray(ket) ? ket[0] || '' : '',
    catatan: Array.isArray(ket) ? ket[1] || '' : '',
  };
  lengkapiHasil(s.input, s.hasil);
  return s;
}

// ------------------------------------------------------------ base64url & kompresi
function keB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function dariB64(str) {
  const b = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}
async function alirkan(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

/** Kode ringkas untuk satu sounding (dipakai di belakang "#"). */
export async function kodeLaporan(s) {
  const json = new TextEncoder().encode(JSON.stringify(samarkan(kemas(s))));
  if (typeof CompressionStream === 'function') {
    try { return 'z' + keB64(await alirkan(json, new CompressionStream('deflate-raw'))); } catch { /* jatuh ke tanpa kompresi */ }
  }
  return 'j' + keB64(json);
}

/** Kebalikan kodeLaporan: objek mirip rekaman sounding. */
export async function bacaKode(kode) {
  const k = String(kode || '').trim().replace(/^#/, '');
  if (!k) throw new Error('Tautan tidak berisi data laporan');
  let bytes = dariB64(k.slice(1));
  if (k[0] === 'z') {
    if (typeof DecompressionStream !== 'function') throw new Error('Versi browser ini sudah lama dan tidak bisa membuka laporan. Perbarui browser Anda.');
    bytes = await alirkan(bytes, new DecompressionStream('deflate-raw'));
  } else if (k[0] !== 'j') throw new Error('Format tautan tidak dikenal');
  return bongkar(samarkan(JSON.parse(new TextDecoder().decode(bytes))));
}

/** Tautan lengkap ke halaman laporan web. */
export async function tautanLaporan(s, dasar = dasarTautan()) {
  return `${new URL('lihat.html', dasar).href}#${await kodeLaporan(s)}`;
}
