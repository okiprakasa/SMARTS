// Syarat password akun. Samakan dengan Password policy di Firebase Console (lihat FIREBASE.md) dan cekPassword di
// functions/index.js (lupa password lewat kode) agar server juga menolaknya.
export const MIN_SANDI = 8;
// Hanya simbol yang diakui Firebase; tanda seperti - + = boleh dipakai tetapi tidak dihitung sebagai simbol.
const SIMBOL = /[\^$*.[\]{}()?"!@#%&/\\,><':;|_~]/;
const UMUM = ['password', 'passwort', 'katasandi', 'sandi', 'rahasia', 'admin', 'qwerty', 'qwertyuiop', 'smarts', 'sounding', 'beacukai', 'bismillah', 'indonesia', 'kemenkeu', 'abc', 'abcd'];

/** Daftar syarat untuk ditampilkan langsung saat mengetik: [{ t: teks, ok }]. */
export const syaratSandi = (pw) => [
  { t: `Minimal ${MIN_SANDI} karakter`, ok: pw.length >= MIN_SANDI },
  { t: 'Huruf besar (A–Z)', ok: /[A-Z]/.test(pw) },
  { t: 'Huruf kecil (a–z)', ok: /[a-z]/.test(pw) },
  { t: 'Angka (0–9)', ok: /\d/.test(pw) },
  { t: 'Simbol (mis. ! @ # % _ .)', ok: SIMBOL.test(pw) },
];

/** Pesan bila password tidak memenuhi syarat; '' bila boleh dipakai. */
export function cekPassword(pw, email = '') {
  const kurang = syaratSandi(pw).filter((x) => !x.ok).map((x) => x.t.toLowerCase());
  if (kurang.length) return `Password belum memenuhi syarat: ${kurang.join(', ')}.`;
  const kecil = pw.toLowerCase();
  const nama = email.split('@')[0].toLowerCase();
  if (nama.length >= 4 && kecil.includes(nama)) return 'Password tidak boleh memuat nama email Anda.';
  if (UMUM.includes(kecil.replace(/[^a-z]/g, ''))) return 'Password terlalu umum dan mudah ditebak. Pakai kata lain.';
  return '';
}
