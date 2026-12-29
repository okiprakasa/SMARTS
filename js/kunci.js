// Kunci data akun Pegawai: data dikunci di perangkat sebelum dikirim, sehingga server hanya menyimpan teks acak.
//
// Satu kunci data acak (AES-256) per akun. Kunci itu sendiri disimpan di server dalam keadaan terbungkus dua kali:
// dengan password akun dan dengan kode pemulihan. Password, kode, dan kunci aslinya tidak pernah dikirim sebagai data.
//   users/{uid}/meta/kunci = { j: JSON { v: 1, p: [bungkus password, …], r: bungkus kode pemulihan, s: kode sudah disimpan pengguna }, u, k: id kunci }
//   isi `j` rekaman        = "E1.<id kunci>.<base64(iv + isi terkunci)>", terikat ke akun, letak, dan waktu ubahnya (AAD),
//                            (E2 bila dimampatkan), sehingga isi yang dipindah ke rekaman lain atau diputar mundur di server ditolak.
// Berkas ini tidak menyentuh layar, server, atau penyimpanan; dipakai sync.js dan fitur-kunci.js, diuji tests/kunci.mjs.

import { KATA } from './kata-pulih.js';

export const PUTARAN_SANDI = 600000;
const MAKS_PUTARAN = 5000000; // isi dari server/berkas: jangan sampai membuat perangkat macet
export const JUMLAH_KATA = 8; // 88 bit, dan membukanya diperlambat seperti password
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // kode lama (sebelum v4.18.0): 24 dari 32 huruf tanpa I, O, 0, 1
const PANJANG_KODE = 24;

const acak = (n) => crypto.getRandomValues(new Uint8Array(n));
const utf8 = (s) => new TextEncoder().encode(s);
export function keB64(b) {
  const x = new Uint8Array(b); let s = '';
  for (let i = 0; i < x.length; i += 0x8000) s += String.fromCharCode(...x.subarray(i, i + 0x8000));
  return btoa(s);
}
export const dariB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const imporKunci = (mentah) => crypto.subtle.importKey('raw', mentah, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function kunciKan(kunci, isi, aad) {
  const iv = acak(12);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8(aad) }, kunci, isi));
  const b = new Uint8Array(12 + c.length);
  b.set(iv); b.set(c, 12);
  return keB64(b);
}
async function bukaKan(kunci, teks, aad) {
  const b = dariB64(teks);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: utf8(aad) }, kunci, b.subarray(12)));
}
async function dariSandi(sandi, garam, putaran) {
  if (!(putaran >= 1000 && putaran <= MAKS_PUTARAN)) throw new Error('Bungkus kunci tidak dikenali');
  const k = await crypto.subtle.importKey('raw', utf8(sandi.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: putaran }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// ------------------------------------------------------------------ kunci data
/** Kunci siap pakai { id, mentah: base64, kunci: CryptoKey } dari yang tersimpan di perangkat. */
export const siapkan = async ({ id, mentah }) => ({ id, mentah, kunci: await imporKunci(dariB64(mentah)) });
export const kunciBaru = () => siapkan({ id: [...acak(8)].map((x) => x.toString(16).padStart(2, '0')).join(''), mentah: keB64(acak(32)) });

const AAD_BUNGKUS = (id) => `smarts-kunci|${id}`;
/** Bungkus kunci data dengan password atau kode pemulihan: { g: garam, i: putaran, c: isi terkunci }. */
export async function bungkus(k, sandi, putaran = PUTARAN_SANDI) {
  const g = acak(16);
  return { g: keB64(g), i: putaran, c: await kunciKan(await dariSandi(sandi, g, putaran), dariB64(k.mentah), AAD_BUNGKUS(k.id)) };
}
export const bungkusKode = (k, kode) => bungkus(k, rapikanKode(kode));
/** Buka bungkus. Resolve kunci siap pakai, atau null bila password/kodenya salah. */
export async function bukaBungkus(id, b, sandi) {
  if (!b) return null;
  try {
    return await siapkan({ id, mentah: keB64(await bukaKan(await dariSandi(sandi, dariB64(b.g), b.i), b.c, AAD_BUNGKUS(id))) });
  } catch { return null; }
}
/** Coba password pada semua bungkusnya (dua selama ganti password berlangsung). */
export async function bukaDenganSandi(dok, sandi) {
  for (const b of dok.p || []) { const k = await bukaBungkus(dok.id, b, sandi); if (k) return k; }
  return null;
}
export const bukaDenganKode = (dok, kode) => bukaBungkus(dok.id, dok.r, rapikanKode(kode));

// ------------------------------------------------------------------ kode pemulihan
const ADA = new Set(KATA);
/** 8 kata Indonesia acak: "kapal melati sungai …". Sisa bagi 2.048 dari 16 bit acak merata, jadi semua kata berpeluang sama. */
export const kodeBaru = () => [...crypto.getRandomValues(new Uint16Array(JUMLAH_KATA))].map((x) => KATA[x % KATA.length]).join(' ');
const pecahKata = (t) => String(t).toLowerCase().split(/[^a-z]+/).filter(Boolean);
const kodeKata = (t) => { const k = pecahKata(t); return k.length === JUMLAH_KATA && k.every((x) => ADA.has(x)) ? k.join(' ') : ''; };
/** Huruf besar, spasi, dan tanda baca tidak berpengaruh. Kode lama "K7QM-2XRD-…" tetap berlaku. */
export const rapikanKode = (t) => kodeKata(t) || String(t).toUpperCase().replace(/[^A-Z0-9]/g, '');
export const sepertiKode = (t) => { if (kodeKata(t)) return true; const r = rapikanKode(t); return r.length === PANJANG_KODE && [...r].every((h) => HURUF.includes(h)); };
/** Kode pemulihan di dalam isi file yang dulu diunduh (baris "Kode : …"), atau file catatan yang berisi kodenya. '' bila tidak ada. */
export function kodeDariTeks(t) {
  const baris = String(t).split(/[\r\n]+/);
  const berlabel = baris.map((b) => /^\s*kode\s*:(.*)/i.exec(b)?.[1]).filter(Boolean);
  return [...berlabel, ...baris, t].find(sepertiKode)?.trim() || '';
}
/**
 * Bantuan saat kode diketik: { saran: kata yang cocok dengan awalan kata terakhir, asing: kata selesai yang tidak ada di daftar }.
 * Kolomnya juga menerima password lama, jadi kata asing baru ditandai bila sudah ada kata lain yang dikenal.
 */
export function bantuKode(t) {
  if (/[^A-Za-z\s,.-]/.test(t)) return { saran: [], asing: [] };
  const kata = pecahKata(t);
  const akhir = /[a-z]$/i.test(t) ? kata.pop() : '';
  const asing = kata.some((x) => ADA.has(x)) ? kata.filter((x) => !ADA.has(x)) : [];
  return { saran: akhir.length > 1 && !ADA.has(akhir) ? KATA.filter((x) => x.startsWith(akhir)).slice(0, 4) : [], asing };
}

// ------------------------------------------------------------------ isi rekaman
export const terkunci = (j) => typeof j === 'string' && /^E[12]\./.test(j);
export const aadRekaman = (uid, letak, u) => `${uid}|${letak}|${u}`;
/** Teks terkunci sepertiga lebih panjang; yang mendekati batas 900.000 huruf di firestore.rules dimampatkan dulu (E2). */
export const BATAS_MAMPAT = 600000;
const alirkan = async (b, arus) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(arus)).arrayBuffer());
export async function kunciTeks(k, teks, aad, batas = BATAS_MAMPAT) {
  const b = utf8(teks);
  if (b.length < batas || typeof CompressionStream === 'undefined') return `E1.${k.id}.${await kunciKan(k.kunci, b, aad)}`;
  return `E2.${k.id}.${await kunciKan(k.kunci, await alirkan(b, new CompressionStream('gzip')), `${aad}|gzip`)}`;
}
/** Melempar galat bila kuncinya berbeda atau isinya diutak-atik. */
export async function bukaTeks(k, j, aad) {
  const [jenis, id, isi] = j.split('.');
  if (!k || k.id !== id) throw Object.assign(new Error('Kunci data berbeda'), { code: 'kunci/beda' });
  if (jenis === 'E2') return new TextDecoder().decode(await alirkan(await bukaKan(k.kunci, isi, `${aad}|gzip`), new DecompressionStream('gzip')));
  return new TextDecoder().decode(await bukaKan(k.kunci, isi, aad));
}

// ------------------------------------------------------------------ data yang dibagikan dengan kode
/**
 * Dari kode data: { dok: nama dokumen di server, k: kunci siap pakai }. Keduanya diturunkan dengan lambat dari kode yang sama, jadi server
 * tidak pernah menerima kodenya dan nama dokumennya tidak bisa dipakai menebak kode dengan cepat. Garamnya tetap karena penerima hanya punya kode.
 */
export async function kunciKode(kode) {
  const k = await crypto.subtle.importKey('raw', utf8(kode), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: utf8('smarts-bagi|1'), iterations: PUTARAN_SANDI }, k, 384));
  const dok = [...b.subarray(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join('');
  return { dok, k: await siapkan({ id: dok.slice(0, 16), mentah: keB64(b.subarray(16)) }) };
}
const AAD_BAGI = (dok) => `smarts-bagi|${dok}`;
/** Dimampatkan sejak 300 huruf: sounding dan laporan banyak berulang, jadi yang tersimpan di server tinggal sebagian kecilnya. */
export const kunciPaket = ({ dok, k }, json) => kunciTeks(k, JSON.stringify(json), AAD_BAGI(dok), 300);
export const bukaPaket = async ({ dok, k }, d) => JSON.parse(await bukaTeks(k, d, AAD_BAGI(dok)));

// ------------------------------------------------------------------ file cadangan berpassword
const AAD_BERKAS = 'smarts-cadangan|1';
export async function kunciBerkas(json, sandi) {
  const g = acak(16);
  const d = await kunciKan(await dariSandi(sandi, g, PUTARAN_SANDI), utf8(JSON.stringify(json)), AAD_BERKAS);
  return { app: json.app, versi: 3, dibuat: json.dibuat, terkunci: { g: keB64(g), i: PUTARAN_SANDI, d } };
}
/** Resolve isi cadangan, atau null bila passwordnya salah (atau berkasnya rusak). */
export async function bukaBerkas({ terkunci: t }, sandi) {
  try { return JSON.parse(new TextDecoder().decode(await bukaKan(await dariSandi(sandi, dariB64(t.g), t.i), t.d, AAD_BERKAS))); } catch { return null; }
}
