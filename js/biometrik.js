// Buka dengan sidik jari / Face ID / kunci layar HP (WebAuthn, autentikator bawaan perangkat).
//
// Setara dengan PIN: hanya membuka kunci di perangkat ini, bukan masuk ke akun. Saat diaktifkan, HP membuat
// kunci khusus untuk SMARTS yang tersimpan di chip keamanan HP; setiap kali dibuka, HP meminta sidik jari/wajah
// (atau kunci layar) lalu menandatangani tantangan acak. Tanda tangan diperiksa di sini memakai kunci publiknya,
// dan bit "pengguna terverifikasi" wajib menyala. Tidak ada data sidik jari yang sampai ke aplikasi.
// Berlaku per perangkat (disimpan di IndexedDB kv 'biometrik'); PIN tetap menjadi cadangan.

const acak = (n) => crypto.getRandomValues(new Uint8Array(n));
const keB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dariB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const ES256 = -7;
const RS256 = -257;

/** Perangkat ini punya sidik jari / Face ID / kunci layar yang bisa dipakai? */
export async function tersedia() {
  try {
    return !!window.PublicKeyCredential && isSecureContext
      && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch { return false; }
}

/**
 * Satu nama yang dikenal pengguna di perangkat ini (browser tidak memberi tahu jenis biometriknya, jadi ditebak):
 * iPhone berlayar tinggi (≥ 812 pt, sejak iPhone X) = Face ID, iPhone bertombol Home (SE, 8) = Touch ID;
 * iPad & Mac = Touch ID; Windows = Windows Hello; Android & lainnya = sidik jari (yang paling umum, dan pembuka wajah
 * di kebanyakan HP Android tidak diizinkan untuk keperluan ini).
 */
export function namaCara(ua = navigator.userAgent, layar = Math.max(screen.width, screen.height)) {
  if (/iPhone|iPod/.test(ua)) return layar >= 812 ? 'Face ID' : 'Touch ID';
  if (/iPad|Macintosh/.test(ua)) return 'Touch ID';
  if (/Windows/.test(ua)) return 'Windows Hello';
  return 'sidik jari';
}

/** Daftarkan perangkat ini. Resolve rekaman yang disimpan di kv 'biometrik'. */
export async function daftarkan({ uid, email }) {
  const cred = await navigator.credentials.create({
    publicKey: {
      rp: { name: 'SMARTS', id: location.hostname },
      user: { id: new TextEncoder().encode(uid).slice(0, 64), name: email || 'SMARTS', displayName: email || 'SMARTS' },
      challenge: acak(32),
      pubKeyCredParams: [{ type: 'public-key', alg: ES256 }, { type: 'public-key', alg: RS256 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      attestation: 'none',
      timeout: 60000,
    },
  });
  const r = cred.response;
  const spki = r.getPublicKey?.();
  return { id: keB64(cred.rawId), alg: r.getPublicKeyAlgorithm?.() ?? ES256, kunci: spki ? keB64(spki) : null, dibuat: Date.now() };
}

/** Tanda tangan ECDSA dari WebAuthn berformat DER; WebCrypto butuh r‖s mentah (2 × 32 bita). */
function derKeMentah(der) {
  let i = 2; // 0x30 panjang
  const bagian = [];
  for (let k = 0; k < 2; k++) {
    const n = der[i + 1];
    let v = der.slice(i + 2, i + 2 + n);
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    const isi = new Uint8Array(32);
    isi.set(v, 32 - v.length);
    bagian.push(isi);
    i += 2 + n;
  }
  const out = new Uint8Array(64);
  out.set(bagian[0]); out.set(bagian[1], 32);
  return out;
}

export async function periksaTandaTangan(rec, authData, clientData, sig) {
  if (!rec.kunci) return true; // browser lama tanpa getPublicKey(): cukup bit terverifikasi dari HP
  const ec = rec.alg === ES256;
  const algo = ec ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const kunci = await crypto.subtle.importKey('spki', dariB64(rec.kunci), algo, false, ['verify']);
  const hashKlien = new Uint8Array(await crypto.subtle.digest('SHA-256', clientData));
  const data = new Uint8Array(authData.byteLength + 32);
  data.set(new Uint8Array(authData)); data.set(hashKlien, authData.byteLength);
  return crypto.subtle.verify(ec ? { name: 'ECDSA', hash: 'SHA-256' } : algo, kunci, ec ? derKeMentah(new Uint8Array(sig)) : sig, data);
}

/**
 * Minta sidik jari / Face ID. Resolve true bila berhasil; false bila dibatalkan pengguna atau tidak bisa dipakai.
 * Galat lain (mis. kunci di HP sudah dihapus) juga false: pengguna tetap bisa memakai PIN.
 */
export async function verifikasi(rec) {
  const tantangan = acak(32);
  let cred;
  try {
    cred = await navigator.credentials.get({
      publicKey: {
        challenge: tantangan,
        rpId: location.hostname,
        allowCredentials: [{ type: 'public-key', id: dariB64(rec.id), transports: ['internal'] }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
  } catch (e) { console.warn('biometrik', e?.name, e?.message); return false; }
  if (!cred) return false;
  const r = cred.response;
  const klien = JSON.parse(new TextDecoder().decode(r.clientDataJSON));
  if (klien.type !== 'webauthn.get' || klien.challenge !== keB64(tantangan) || klien.origin !== location.origin) return false;
  const flags = new Uint8Array(r.authenticatorData)[32];
  if (!(flags & 0x01) || !(flags & 0x04)) return false; // pengguna hadir & terverifikasi (sidik jari/wajah/kunci layar)
  try { return await periksaTandaTangan(rec, r.authenticatorData, r.clientDataJSON, r.signature); } catch (e) { console.warn('biometrik', e); return false; }
}
