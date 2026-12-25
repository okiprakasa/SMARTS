// Alamat web SMARTS dan ajakan pindah alamat.
// Aturan pindahnya di alamat.json, yang selalu diambil dari ALAMAT_TETAP: mengubahnya cukup `firebase deploy --only hosting`,
// tanpa menunggu pengguna memasang versi baru, dan tetap bisa dibaca aplikasi yang dipasang dari alamat yang sudah tidak diperpanjang.

/** Alamat gratis yang tidak bisa kedaluwarsa. QR pada dokumen selalu memakainya, supaya tetap terbuka walau domain berbayar dilepas. */
export const ALAMAT_TETAP = 'https://smarts-run.web.app/';
export const ALAMAT_UTAMA = 'https://smarts.run/';
const SITUS = ['okiprakasa.github.io', 'smarts-run.web.app', 'smarts.run'];
const KUNCI_ATURAN = 'alamatAturan'; // salinan terakhir, dipakai bila server tidak terjangkau

export const situsResmi = () => SITUS.includes(location.hostname);
/** Dasar tautan dan QR dokumen. Di luar situs resmi (localhost, server kantor): alamat halaman ini. */
export const dasarTautan = () => (situsResmi() ? ALAMAT_TETAP : document.baseURI);

/**
 * Aturan yang berlaku untuk alamat ini, atau null.
 * Tujuannya hanya boleh alamat SMARTS sendiri: isi alamat.json yang keliru tidak bisa mengarahkan pengguna ke situs lain.
 */
export function aturanPindah(isi, host, kini = Date.now()) {
  const a = Array.isArray(isi?.pindah) ? isi.pindah.find((x) => x?.dari === host) : null;
  if (!a || ![ALAMAT_TETAP, ALAMAT_UTAMA].includes(a.ke) || new URL(a.ke).hostname === host) return null;
  if (!(Date.parse(a.mulai) <= kini)) return null; // belum waktunya, atau tanggalnya kosong
  return { ke: a.ke, akhir: Date.parse(a.akhir) ? a.akhir : '' };
}

const aturanTersimpan = () => { try { return JSON.parse(localStorage.getItem(KUNCI_ATURAN)); } catch { return null; } };
/** Ambil aturan terbaru dari server; saat luring atau gagal, salinan terakhir tetap dipakai. */
async function ambilAturan() {
  try {
    const res = await fetch(`${ALAMAT_TETAP}alamat.json`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout?.(8000) });
    if (res.ok) localStorage.setItem(KUNCI_ATURAN, JSON.stringify(await res.json()));
  } catch { /* pakai salinan terakhir */ }
}

/** Alamat untuk pengguna baru: ALAMAT_UTAMA, lalu berganti sendiri begitu ajakan pindah dari sana dimulai (alamat.json). */
export const alamatPengguna = (isi, kini) => aturanPindah(isi, new URL(ALAMAT_UTAMA).hostname, kini)?.ke || ALAMAT_UTAMA;
/** Alamat yang dibagikan ke orang lain. Di luar situs resmi (localhost, server kantor): alamat aplikasi ini. */
export const alamatBagikan = () => (situsResmi() ? alamatPengguna(aturanTersimpan()) : new URL('./', document.baseURI).href);
/** Sama, setelah aturannya diperiksa ke server. */
export async function segarkanAlamatBagikan() {
  if (situsResmi() && location.protocol === 'https:') await ambilAturan();
  return alamatBagikan();
}

/** Aturan pindah untuk alamat yang sedang dibuka, diperiksa ke server lebih dulu. */
export async function cekPindah() {
  const host = location.hostname;
  if (!situsResmi() || location.protocol !== 'https:' || location.origin === new URL(ALAMAT_TETAP).origin) return null;
  await ambilAturan();
  return aturanPindah(aturanTersimpan(), host);
}
