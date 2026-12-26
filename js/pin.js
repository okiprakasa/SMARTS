// PIN: diminta saat membuat, mengubah, dan menghapus laporan BA (mencetak tidak perlu PIN).
// Yang disimpan hanya sidik PBKDF2 + garam acak, tidak pernah PIN aslinya: { g, h, i: putaran, u: waktu ubah }.
export const PANJANG_PIN = 6;
const PUTARAN = 600000; // PIN lama tetap memakai jumlah putaran di catatannya (i)

const keHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const dariHex = (s) => new Uint8Array(s.match(/../g).map((x) => parseInt(x, 16)));

async function sidikPin(pin, g, i) {
  const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return keHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: dariHex(g), iterations: i }, kunci, 256));
}

export async function buatPin(pin) {
  const g = keHex(crypto.getRandomValues(new Uint8Array(16)));
  return { g, h: await sidikPin(pin, g, PUTARAN), i: PUTARAN, u: Date.now() };
}
export const cocokPin = async (pin, rec) => (await sidikPin(pin, rec.g, rec.i)) === rec.h;

/** Pesan bila PIN baru tidak layak dipakai; '' bila boleh. */
export function cekPinBaru(pin) {
  if (!new RegExp(`^\\d{${PANJANG_PIN}}$`).test(pin)) return `PIN harus ${PANJANG_PIN} angka.`;
  const beda = [...pin].slice(1).map((d, i) => d - pin[i]);
  if ([0, 1, -1].some((x) => beda.every((b) => b === x))) return 'PIN terlalu mudah ditebak (angka sama semua atau berurutan).';
  return '';
}

// Salah 5 kali berturut-turut: terkunci 5 menit. Disimpan di perangkat agar tidak terhapus dengan memuat ulang aplikasi.
const KUNCI_SALAH = 'pinSalah';
const BATAS = 5;
const JEDA = 5 * 60000;
export const lupakanSalah = () => localStorage.removeItem(KUNCI_SALAH);
/** Periksa PIN dengan batas percobaan. Mengembalikan pesan kesalahan, atau '' bila benar. */
export async function periksaPin(pin, rec) {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KUNCI_SALAH)) || {}; } catch { /* rusak: mulai dari nol */ }
  const sisa = (s.sampai || 0) - Date.now();
  if (sisa > 0) return `Terlalu banyak PIN salah. Coba lagi dalam ${Math.ceil(sisa / 60000)} menit.`;
  if (await cocokPin(pin, rec)) { lupakanSalah(); return ''; }
  const n = (s.n || 0) + 1;
  localStorage.setItem(KUNCI_SALAH, JSON.stringify(n >= BATAS ? { sampai: Date.now() + JEDA } : { n }));
  return n >= BATAS ? `PIN salah ${BATAS} kali. Coba lagi dalam ${JEDA / 60000} menit.` : `PIN salah. Sisa ${BATAS - n} percobaan.`;
}
