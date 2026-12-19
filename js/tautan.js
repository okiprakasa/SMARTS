// Tautan laporan web untuk QR Code Laporan Hitung.
//
// Seluruh data laporan dimampatkan ke dalam tautan itu sendiri (bagian setelah "#"), sehingga:
//  - halaman lihat.html tidak memerlukan database/server, dan
//  - data tidak pernah dikirim ke server mana pun (bagian "#" tidak ikut dikirim browser).
//
// Format kode: "z" + base64url(deflate-raw(JSON))  — atau "j" + base64url(JSON) bila browser
// tidak mendukung CompressionStream. JSON berupa array ringkas (lihat kemas/bongkar), versi 1.

const VERSI = 1;
const n = (x) => (Number.isFinite(x) ? x : null);
const num = (x) => (x === null || x === undefined ? NaN : x);

function kemas(s) {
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
  ];
}

function bongkar(a) {
  if (!Array.isArray(a) || a[0] !== VERSI) throw new Error('Versi data tidak dikenal');
  const [, noTangki, lokasi, waktu, tz, [pNama, pAlamat, pNpwp], kantor, inp, hs, peg, pj, email] = a;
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
