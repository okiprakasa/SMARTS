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
    + ' · volume L, KL & MT 3 desimal · KGM bilangan bulat · setengah ke atas, satu kali per tahap';
}
const kemasBulat = (o) => (o ? [o.desTinggi ?? 0, o.desSuhu ?? 1, Number.isFinite(o.desFaktor) ? o.desFaktor : null] : null);

function kemas(s, bulat = true) {
  const i = s.input || {};
  const h = s.hasil || {};
  const t = h.tabel || {};
  const p = s.perusahaan || {};
  const g = s.pegawai || {};
  const pj = s.penggunaJasa || {};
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
    ...(bulat && s.opts ? [kemasBulat(s.opts)] : []),
  ];
}

/**
 * Data laporan dalam bentuk JSON ringkas (disimpan di server untuk verifikasi).
 * bulat=false dipakai untuk sidik (deteksi perubahan data) agar sama dengan versi sebelumnya.
 */
export const jsonLaporan = (s, { bulat = false } = {}) => JSON.stringify(kemas(s, bulat));
/** Kebalikan jsonLaporan. */
export const dariJsonLaporan = (json) => bongkar(JSON.parse(json));

/** Ringkasan Laporan BA (BA-PFP & BA-PCB) untuk verifikasi: objek {t:'ba', ...} dalam JSON. */
export function jsonBa(r, { lengkap = false } = {}) {
  const s0 = r.pairs[0]?.awal || r.pairs[0]?.akhir || {};
  const pr = s0.perusahaan || {};
  const pj = s0.penggunaJasa || {};
  const sn = (s) => (s ? { w: s.waktu || '', tz: s.tz || '', mt: s.hasil?.massaMT ?? null } : null);
  const petugas = [s0.pegawai, r.petugas2].filter(Boolean).map((p) => ({ nama: p.nama || '', nip: p.nip || '' }));
  const saksi = [{ nama: pj.nama || '', jabatan: pj.jabatan || '', perusahaan: pr.nama || '' }];
  if (r.saksi2) saksi.push({ nama: r.saksi2.nama || '', jabatan: r.saksi2.jabatan || '', perusahaan: r.saksi2.perusahaan || '' });
  return JSON.stringify({
    t: 'ba', v: 1,
    noPfp: r.noBaPfp || '', tglPfp: r.tglBaPfp || '', noPcb: r.noBaPcb || '', tglPcb: r.tglBaPcb || '',
    form3d: r.form3d || '', instruksi: r.noInstruksi || '', kantor: r.kantor?.kantor || '',
    eksportir: { nama: pr.nama || '', npwp: pr.npwp || '' }, lokasi: s0.lokasi || '', sarkut: r.sarkut || '',
    produk: r.produk || '', jumlahContoh: r.jumlahContoh || '', totalMT: r.totalMT ?? null,
    tangki: r.pairs.map((p) => ({ no: (p.awal || p.akhir)?.noTangki || '', awal: sn(p.awal), akhir: sn(p.akhir), mt: p.hasilMT ?? null })),
    petugas, saksi,
    // setelan pembulatan sounding yang dipakai (tidak ikut sidik)
    ...(lengkap ? { bulat: [...new Set(r.pairs.flatMap((p) => [p.awal, p.akhir]).filter((x) => x?.opts).map((x) => teksPembulatan(x.opts)))] } : {}),
  });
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
export const tautanVerifikasi = (kode, dasar = document.baseURI) => `${new URL('lihat.html', dasar).href}?v=${kode}`;

function bongkar(a) {
  if (!Array.isArray(a) || a[0] !== VERSI) throw new Error('Versi data tidak dikenal');
  const [, noTangki, lokasi, waktu, tz, [pNama, pAlamat, pNpwp], kantor, inp, hs, peg, pj, email, bulat] = a;
  const [metode, t0, t1, t2, s0, s1, s2, suhuKalibrasi, tinggiMeja, muai, v1, v2, vFraksi, density] = inp;
  const [tinggiRata, suhuRata, cmM, nextCmM, sisaMm, hvFraksi, tinggiTerkoreksiM, vApp, faktorKoreksi, vObs, volumeKL, massaMT] = hs;
  return {
    noTangki, lokasi, waktu, tz,
    perusahaan: { nama: pNama, alamat: pAlamat, npwp: pNpwp },
    kantor: { kantor },
    input: {
      metode: metode === 'f' ? 'fraksi' : 'interpolasi',
      tinggi: [t0, t1, t2].map(num), suhu: [s0, s1, s2].map(num),
      suhuKalibrasi: num(suhuKalibrasi), tinggiMeja: num(tinggiMeja), muai: num(muai),
      v1: num(v1), v2: num(v2), vFraksi: num(vFraksi), density: num(density),
    },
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
  };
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
  const json = new TextEncoder().encode(JSON.stringify(kemas(s)));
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
    if (typeof DecompressionStream !== 'function') throw new Error('Browser ini terlalu lama untuk membuka laporan. Perbarui browser Anda.');
    bytes = await alirkan(bytes, new DecompressionStream('deflate-raw'));
  } else if (k[0] !== 'j') throw new Error('Format tautan tidak dikenal');
  return bongkar(JSON.parse(new TextDecoder().decode(bytes)));
}

/** Tautan lengkap ke halaman laporan web. */
export async function tautanLaporan(s, dasar = document.baseURI) {
  return `${new URL('lihat.html', dasar).href}#${await kodeLaporan(s)}`;
}
