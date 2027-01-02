// Mengunci dan membuka isi ZIP dengan password memakai AES-256 cara WinZip (AE-2), supaya Excel dan video di file cadangan juga bisa dibuka di 7-Zip,
// WinRAR, atau Keka dengan password yang sama. Penghitung AES-nya ditulis dari byte terkecil, yang tidak disediakan WebCrypto, jadi AES dan HMAC-SHA1
// dihitung di sini sepotong demi sepotong; video besar tidak dimuat ke memori sekaligus. Turunan kuncinya tetap dari WebCrypto.
const POTONG = 4 << 20;
const S = new Uint8Array(256); const T = [0, 1, 2, 3].map(() => new Uint32Array(256));
for (let p = 1, q = 1, i = 0; i < 255; i++) {
  p ^= (p << 1) ^ (p & 128 ? 0x11b : 0); q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9;
  S[p] = (q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4) ^ 99) & 255;
}
S[0] = 99;
for (let i = 0; i < 256; i++) {
  const s = S[i]; const d = (s << 1) ^ (s & 128 ? 0x11b : 0); const v = ((d << 24) | (s << 16) | (s << 8) | (d ^ s)) >>> 0;
  for (let k = 0; k < 4; k++) T[k][i] = k ? (v >>> (8 * k)) | (v << (32 - 8 * k)) : v;
}
const subKata = (w) => ((S[w >>> 24] << 24) | (S[(w >>> 16) & 255] << 16) | (S[(w >>> 8) & 255] << 8) | S[w & 255]) >>> 0;
function jabarkan(kunci) {
  const n = kunci.length / 4; const d = new DataView(kunci.buffer, kunci.byteOffset, kunci.length); const w = new Uint32Array(4 * (n + 7));
  for (let i = 0, r = 1; i < w.length; i++) {
    if (i < n) { w[i] = d.getUint32(4 * i); continue; }
    let t = w[i - 1];
    if (i % n === 0) { t = subKata((t << 8) | (t >>> 24)) ^ (r << 24); r = (r << 1) ^ (r & 128 ? 0x11b : 0); } else if (n > 6 && i % n === 4) t = subKata(t);
    w[i] = w[i - n] ^ t;
  }
  return w;
}
/** Mengacak atau membuka acakan b di tempat. Urutan potongan dijaga pemanggil; setiap potongan kecuali yang terakhir kelipatan 16 byte. */
function aliranAes(kunci) {
  const w = jabarkan(kunci); const akhir = w.length - 4; const [T0, T1, T2, T3] = T; let blok = 1; const balik = (v) => ((v << 24) | ((v & 0xff00) << 8) | ((v >>> 8) & 0xff00) | (v >>> 24)) >>> 0;
  const arus = new Uint8Array(16); const x = new DataView(arus.buffer);
  return (b) => {
    const d = new DataView(b.buffer, b.byteOffset, b.length);
    for (let p = 0; p < b.length; p += 16, blok++) {
      let a0 = balik(blok >>> 0) ^ w[0]; let a1 = balik(Math.floor(blok / 4294967296)) ^ w[1]; let a2 = w[2]; let a3 = w[3];
      for (let i = 4; i < akhir; i += 4) {
        const c0 = T0[a0 >>> 24] ^ T1[(a1 >>> 16) & 255] ^ T2[(a2 >>> 8) & 255] ^ T3[a3 & 255] ^ w[i];
        const c1 = T0[a1 >>> 24] ^ T1[(a2 >>> 16) & 255] ^ T2[(a3 >>> 8) & 255] ^ T3[a0 & 255] ^ w[i + 1];
        const c2 = T0[a2 >>> 24] ^ T1[(a3 >>> 16) & 255] ^ T2[(a0 >>> 8) & 255] ^ T3[a1 & 255] ^ w[i + 2];
        a3 = T0[a3 >>> 24] ^ T1[(a0 >>> 16) & 255] ^ T2[(a1 >>> 8) & 255] ^ T3[a2 & 255] ^ w[i + 3]; a0 = c0; a1 = c1; a2 = c2;
      }
      const o = (e, f, g, h, k) => ((S[e >>> 24] << 24) | (S[(f >>> 16) & 255] << 16) | (S[(g >>> 8) & 255] << 8) | S[h & 255]) ^ k;
      const r0 = o(a0, a1, a2, a3, w[akhir]); const r1 = o(a1, a2, a3, a0, w[akhir + 1]); const r2 = o(a2, a3, a0, a1, w[akhir + 2]); const r3 = o(a3, a0, a1, a2, w[akhir + 3]);
      if (p + 16 <= b.length) {
        d.setInt32(p, d.getInt32(p) ^ r0); d.setInt32(p + 4, d.getInt32(p + 4) ^ r1); d.setInt32(p + 8, d.getInt32(p + 8) ^ r2); d.setInt32(p + 12, d.getInt32(p + 12) ^ r3);
      } else { x.setInt32(0, r0); x.setInt32(4, r1); x.setInt32(8, r2); x.setInt32(12, r3); for (let i = p; i < b.length; i++) b[i] ^= arus[i - p]; }
    }
  };
}
function sha1() {
  const h = new Int32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]); const w = new Int32Array(80); const sisa = new Uint8Array(64); let n = 0; let total = 0;
  const blok = (d, p) => {
    for (let i = 0; i < 16; i++) w[i] = d.getInt32(p + 4 * i);
    for (let i = 16; i < 80; i++) { const v = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (v << 1) | (v >>> 31); }
    let a = h[0]; let b = h[1]; let c = h[2]; let e = h[3]; let f = h[4];
    for (let i = 0; i < 80; i++) {
      const g = i < 20 ? ((b & c) | (~b & e)) + 0x5a827999 : i < 40 ? (b ^ c ^ e) + 0x6ed9eba1 : i < 60 ? ((b & c) | (b & e) | (c & e)) + 0x8f1bbcdc : (b ^ c ^ e) + 0xca62c1d6;
      const t = (((a << 5) | (a >>> 27)) + g + f + w[i]) | 0; f = e; e = c; c = (b << 30) | (b >>> 2); b = a; a = t;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += e; h[4] += f;
  };
  const tambah = (b) => {
    total += b.length; let p = 0;
    if (n) { const k = Math.min(64 - n, b.length); sisa.set(b.subarray(0, k), n); n += k; p = k; if (n < 64) return; blok(new DataView(sisa.buffer), 0); n = 0; }
    const d = new DataView(b.buffer, b.byteOffset, b.length);
    for (; p + 64 <= b.length; p += 64) blok(d, p);
    sisa.set(b.subarray(p)); n = b.length - p;
  };
  return {
    tambah,
    selesai: () => {
      const bit = total * 8; const u = new Uint8Array((n < 56 ? 64 : 128) - n); u[0] = 128; const d = new DataView(u.buffer);
      d.setUint32(u.length - 8, Math.floor(bit / 4294967296)); d.setUint32(u.length - 4, bit >>> 0); tambah(u);
      const r = new DataView(new ArrayBuffer(20)); h.forEach((v, i) => r.setInt32(4 * i, v)); return new Uint8Array(r.buffer);
    },
  };
}
function hmac(kunci) {
  const isi = (v) => { const b = new Uint8Array(64).fill(v); kunci.forEach((k, i) => { b[i] ^= k; }); return b; }; // kuncinya paling panjang 32 byte
  const d = sha1(); d.tambah(isi(0x36));
  return { tambah: d.tambah, selesai: () => { const l = sha1(); l.tambah(isi(0x5c)); l.tambah(d.selesai()); return l.selesai().subarray(0, 10); } };
}
async function turunkan(sandi, garam, n) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-1', salt: garam, iterations: 1000 }, k, (2 * n + 2) * 8)); // 1000 putaran: ketentuan formatnya
  return { aes: b.slice(0, n), sah: b.slice(n, 2 * n), uji: b.slice(2 * n) };
}
const sama = (a, b) => a.length === b.length && a.reduce((s, v, i) => s | (v ^ b[i]), 0) === 0;
/** Keterangan tambahan di kepala ZIP untuk isi yang dikunci. */
export const TAMBAHAN_KUNCI = new Uint8Array([1, 0x99, 7, 0, 2, 0, 65, 69, 3, 0, 0]);
/** Blob terkunci: garam, pemeriksa password, isi yang diacak, lalu pengesahnya. */
export async function kunciIsi(b, sandi) {
  const garam = crypto.getRandomValues(new Uint8Array(16)); const k = await turunkan(sandi, garam, 32); const acak = aliranAes(k.aes); const sah = hmac(k.sah); const bagian = [garam, k.uji];
  for (let i = 0; i < b.size; i += POTONG) { const c = new Uint8Array(await b.slice(i, i + POTONG).arrayBuffer()); acak(c); sah.tambah(c); bagian.push(new Blob([c])); }
  return new Blob([...bagian, sah.selesai()]);
}
/** Kebalikan kunciIsi. tambahan: keterangan di kepala ZIP. Resolve { b, cara, crc } atau null bila passwordnya salah atau isinya berubah. crc: sidik CRC-nya perlu diperiksa. */
export async function bukaIsi(b, tambahan, sandi) {
  let i = 0; while (i + 11 <= tambahan.length && tambahan[i] + 256 * tambahan[i + 1] !== 0x9901) i += 4 + tambahan[i + 2] + 256 * tambahan[i + 3];
  const kuat = tambahan[i + 8]; if (!sandi || i + 11 > tambahan.length || !(kuat >= 1 && kuat <= 3)) return null;
  const n = 8 + 8 * kuat; const awal = n / 2 + 2; if (b.size < awal + 10) return null;
  const kepala = new Uint8Array(await b.slice(0, awal).arrayBuffer()); const k = await turunkan(sandi, kepala.slice(0, n / 2), n); if (!sama(k.uji, kepala.subarray(n / 2))) return null;
  const buka = aliranAes(k.aes); const sah = hmac(k.sah); const bagian = []; const akhir = b.size - 10;
  for (let p = awal; p < akhir; p += POTONG) { const c = new Uint8Array(await b.slice(p, Math.min(akhir, p + POTONG)).arrayBuffer()); sah.tambah(c); buka(c); bagian.push(new Blob([c])); }
  if (!sama(sah.selesai(), new Uint8Array(await b.slice(akhir).arrayBuffer()))) return null;
  return { b: new Blob(bagian, { type: b.type }), cara: tambahan[i + 9] + 256 * tambahan[i + 10], crc: tambahan[i + 4] === 1 };
}
