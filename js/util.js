// Utilitas umum: pembulatan desimal yang aman, format angka Indonesia,
// tanggal/waktu, terbilang, NIP, NPWP, golongan/pangkat.

/**
 * Pembulatan biasa: angka 5 ke atas naik, di bawah 5 turun (half away from zero) pada d digit desimal.
 * Menghindari galat floating point (mis. 1.0005 -> 1.001, bukan 1.000) dan
 * TIDAK melakukan pembulatan bertingkat (bug versi Android: 0,4999 -> 1).
 */
export function round(x, d = 0) {
  if (x === null || x === undefined || !Number.isFinite(Number(x))) return NaN;
  x = Number(x);
  if (x === 0) return 0;
  const sign = x < 0 ? -1 : 1;
  // buang "noise" biner dengan 15 digit signifikan, lalu geser eksponen via string
  const clean = Number(Math.abs(x).toPrecision(15));
  const shift = (n, k) => {
    const [m, e] = n.toExponential().split('e');
    return Number(m + 'e' + (Number(e) + k));
  };
  const r = shift(Math.round(shift(clean, d)), -d);
  return sign * r || 0;
}

/** Parse input angka dari pengguna: terima koma atau titik sebagai desimal. */
export function parseNum(v) {
  if (v === null || v === undefined) return NaN;
  if (typeof v === 'number') return v;
  let s = String(v).trim().replace(/\s/g, '');
  if (!s) return NaN;
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    // format "1.234,56" (Indonesia) atau "1,234.56" (Inggris)
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (hasComma) {
    s = s.replace(',', '.');
  } else if (/^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(s)) {
    s = s.replace(/\./g, ''); // "3.595.150": dua titik atau lebih pasti pemisah ribuan
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
  return Number(s);
}

export const isNum = (v) => Number.isFinite(v);

/**
 * Format angka gaya Indonesia: ribuan ".", desimal ",".
 * @param {number} n
 * @param {number} dec jumlah desimal
 * @param {boolean} trim hapus nol di belakang koma
 */
export function fmt(n, dec = 3, trim = false) {
  if (!Number.isFinite(n)) return '-';
  const r = round(n, dec);
  let [i, f = ''] = Math.abs(r).toFixed(dec).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (trim) f = f.replace(/0+$/, '');
  return (r < 0 ? '-' : '') + i + (f ? ',' + f : '');
}

/** Format angka sebagaimana diketik (tanpa pembulatan), titik -> koma. */
export function fmtRaw(n) {
  if (!Number.isFinite(n)) return '-';
  let s = String(Number(n.toPrecision(15)));
  if (/e/i.test(s)) s = n.toFixed(12).replace(/0+$/, '').replace(/\.$/, '');
  const [i, f] = s.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? ',' + f : '');
}

export const kgm = (mt) => fmt(round(mt * 1000, 0), 0);

// ---------------------------------------------------------------- tanggal

export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
  'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** "2026-12-18T14:05" -> {y,m,d,hh,mm,date} tanpa konversi zona waktu */
export function parseLocal(iso) {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso);
  if (!m) return null;
  const [y, mo, d, hh = '00', mi = '00'] = m.slice(1);
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(hh), Number(mi));
  return { y: +y, m: +mo, d: +d, hh, mi, date };
}

export function tglPanjang(iso, withDay = false) {
  const p = parseLocal(iso);
  if (!p) return '';
  const s = `${p.d} ${BULAN[p.m - 1]} ${p.y}`;
  return withDay ? `${HARI[p.date.getDay()]}, ${s}` : s;
}

/** "18 Desember 2026 Pukul 14.05 WITA" (jam ditulis dengan titik sesuai EYD) */
export function waktuPanjang(iso, tz, withDay = false) {
  const p = parseLocal(iso);
  if (!p) return '';
  return `${tglPanjang(iso, withDay)} Pukul ${p.hh}.${p.mi}${tz ? ' ' + tz : ''}`;
}

export function waktuPendek(iso, tz) {
  const p = parseLocal(iso);
  if (!p) return '';
  return `${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}/${p.y} ${p.hh}.${p.mi}${tz ? ' ' + tz : ''}`;
}

/** Batas saringan tanggal sebagai [dari, sampai] YYYY-MM-DD ('' = tanpa batas). Tanggal yang tertukar dibalik. */
export function batasTgl({ mode, dari = '', sampai = '' }, kini = todayIso()) {
  if (mode === 'hari') return [kini, kini];
  if (mode === 'bulan') return [`${kini.slice(0, 7)}-01`, `${kini.slice(0, 7)}-31`];
  if (mode === 'pekan') {
    const d = new Date(`${kini}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 6);
    return [d.toISOString().slice(0, 10), kini];
  }
  if (mode === 'rentang') return dari && sampai && dari > sampai ? [sampai, dari] : [dari, sampai];
  return ['', ''];
}

export function nowLocalIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const todayIso = () => nowLocalIso().slice(0, 10);

/** Zona waktu Indonesia berdasarkan offset perangkat. */
export function detectTz() {
  const off = -new Date().getTimezoneOffset() / 60;
  if (off === 7) return 'WIB';
  if (off === 8) return 'WITA';
  if (off === 9) return 'WIT';
  return 'GMT' + (off >= 0 ? '+' : '') + off;
}

// ---------------------------------------------------------------- terbilang

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan',
  'sepuluh', 'sebelas'];

export function terbilang(n) {
  n = Math.floor(Math.abs(n));
  if (n < 12) return n === 0 ? 'nol' : SATUAN[n];
  if (n < 20) return terbilang(n - 10) + ' belas';
  if (n < 100) return (terbilang(Math.floor(n / 10)) + ' puluh ' + (n % 10 ? terbilang(n % 10) : '')).trim();
  if (n < 200) return ('seratus ' + (n % 100 ? terbilang(n % 100) : '')).trim();
  if (n < 1000) return (terbilang(Math.floor(n / 100)) + ' ratus ' + (n % 100 ? terbilang(n % 100) : '')).trim();
  if (n < 2000) return ('seribu ' + (n % 1000 ? terbilang(n % 1000) : '')).trim();
  if (n < 1e6) return (terbilang(Math.floor(n / 1000)) + ' ribu ' + (n % 1000 ? terbilang(n % 1000) : '')).trim();
  if (n < 1e9) return (terbilang(Math.floor(n / 1e6)) + ' juta ' + (n % 1e6 ? terbilang(n % 1e6) : '')).trim();
  return (terbilang(Math.floor(n / 1e9)) + ' miliar ' + (n % 1e9 ? terbilang(n % 1e9) : '')).trim();
}

// ---------------------------------------------------------------- pegawai

export const GOLONGAN = ['I/a', 'I/b', 'I/c', 'I/d', 'II/a', 'II/b', 'II/c', 'II/d',
  'III/a', 'III/b', 'III/c', 'III/d', 'IV/a', 'IV/b', 'IV/c', 'IV/d', 'IV/e'];

// Sesuai PP 99/2000 (urutan Golongan II sempat tertukar di versi Android)
const PANGKAT = {
  'I/a': 'Juru Muda', 'I/b': 'Juru Muda Tingkat I', 'I/c': 'Juru', 'I/d': 'Juru Tingkat I',
  'II/a': 'Pengatur Muda', 'II/b': 'Pengatur Muda Tingkat I', 'II/c': 'Pengatur', 'II/d': 'Pengatur Tingkat I',
  'III/a': 'Penata Muda', 'III/b': 'Penata Muda Tingkat I', 'III/c': 'Penata', 'III/d': 'Penata Tingkat I',
  'IV/a': 'Pembina', 'IV/b': 'Pembina Tingkat I', 'IV/c': 'Pembina Utama Muda', 'IV/d': 'Pembina Utama Madya',
  'IV/e': 'Pembina Utama',
};
export const pangkatDari = (gol) => PANGKAT[gol] || '';

/** "199001012010011001" -> "19900101 201001 1 001" */
export function nipSpasi(nip) {
  const s = String(nip || '').replace(/[^\d*]/g, ''); // * = angka yang disamarkan (samarNip)
  if (s.length !== 18) return nip || '';
  return `${s.slice(0, 8)} ${s.slice(8, 14)} ${s.slice(14, 15)} ${s.slice(15)}`;
}

/** Validasi NIP 18 digit. Mengembalikan pesan error atau '' bila valid. */
export function cekNip(nip) {
  const s = String(nip || '').replace(/\s/g, '');
  if (!/^\d{18}$/.test(s)) return 'NIP harus 18 digit angka';
  const now = new Date();
  const thn = now.getFullYear();
  const lahir = +s.slice(0, 4), bl = +s.slice(4, 6), tg = +s.slice(6, 8);
  const angkat = +s.slice(8, 12), ba = +s.slice(12, 14), jk = +s.slice(14, 15);
  if (lahir < thn - 80 || lahir > thn - 15) return 'Periksa tahun lahir pada NIP (digit 1–4)';
  if (bl < 1 || bl > 12) return 'Periksa bulan lahir pada NIP (digit 5–6)';
  if (tg < 1 || tg > 31) return 'Periksa tanggal lahir pada NIP (digit 7–8)';
  if (angkat < lahir + 15 || angkat > thn) return 'Periksa tahun pengangkatan pada NIP (digit 9–12)';
  if (ba < 1 || ba > 12) return 'Periksa bulan pengangkatan pada NIP (digit 13–14)';
  if (jk !== 1 && jk !== 2) return 'Digit ke-15 NIP (jenis kelamin) harus 1 atau 2';
  return '';
}

/**
 * NPWP: mendukung format lama 15 digit (99.999.999.9-999.999) dan
 * format baru 16 digit (PMK 112/PMK.03/2022, berlaku penuh 2024).
 */
export function formatNpwp(v) {
  const s = String(v || '').replace(/[^\d*]/g, '');
  if (s.length === 15) {
    return `${s.slice(0, 2)}.${s.slice(2, 5)}.${s.slice(5, 8)}.${s.slice(8, 9)}-${s.slice(9, 12)}.${s.slice(12)}`;
  }
  return s;
}
/**
 * Penyamaran untuk halaman QR yang terbuka bagi siapa saja: angka yang tersisa cukup untuk dicocokkan dengan kertasnya.
 * NIP: 4 angka terakhir (tanggal lahir tertutup). NPWP: 3 angka pertama dan terakhir. NITKU: 6 angka terakhir (nomor cabang).
 */
const samar = (v, awal, akhir) => String(v || '').replace(/[^\d*]/g, '').replace(/\d/g, (d, i, s) => (i < awal || i >= s.length - akhir ? d : '*'));
export const samarNip = (v) => samar(v, 0, 4);
export const samarNpwp = (v) => samar(v, 3, 3);
export const samarNitku = (v) => samar(v, 0, 6);
export function cekNpwp(v) {
  const s = String(v || '').replace(/\D/g, '');
  if (s.length === 15 || s.length === 16) return '';
  return 'NPWP harus 15 digit (format lama) atau 16 digit (format baru)';
}

// ---------------------------------------------------------------- lain-lain

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Tinggi meja ukur untuk laporan. 0 diberi keterangan agar tidak dikira lupa diisi. */
export const teksMeja = (mm) => (mm === 0 ? '0 mm (titik nol tabel sama)' : `${fmtRaw(mm)} mm`);

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Kapital huruf pertama tiap kata (untuk nama orang); huruf lain dibiarkan. */
export const namaCase = (s) => String(s || '').trim().replace(/\s+/g, ' ').replace(/(^|[\s.'-])(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase());

export const titleCase = (s) => String(s || '').trim().replace(/^\p{Ll}/u, (c) => c.toUpperCase());

/** Singkat nama kantor: "KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI X" -> "KPPBC X" (juga nama lama "... TIPE MADYA PABEAN C X" -> "KPPBC TMP C X") */
export function singkatKantor(k) {
  return String(k || '').toUpperCase()
    .replace('KANTOR WILAYAH DIREKTORAT JENDERAL BEA DAN CUKAI', 'KANWIL DJBC')
    .replace('BALAI LABORATORIUM BEA DAN CUKAI', 'BLBC')
    .replace(/^LABORATORIUM BEA DAN CUKAI\b/, 'LAB BC')
    .replace('PANGKALAN SARANA OPERASI BEA DAN CUKAI', 'PSO BC')
    .replace('SEKRETARIAT DIREKTORAT JENDERAL BEA DAN CUKAI', 'SEKRETARIAT DJBC')
    .replace('KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI', 'KPPBC')
    .replace('KANTOR PENGAWASAN DAN PELAYANAN BEA CUKAI', 'KPPBC')
    .replace('KANTOR PELAYANAN UTAMA BEA DAN CUKAI', 'KPU BC')
    .replace('TIPE MADYA PABEAN', 'TMP')
    .replace('TIPE MADYA CUKAI', 'TMC');
}
/** Kebalikan singkatKantor, untuk kop surat. */
export function panjangKantor(k) {
  return String(k || '').toUpperCase()
    .replace(/\bKANWIL\b/, 'KANTOR WILAYAH')
    .replace(/\bKPU\b/, 'KANTOR PELAYANAN UTAMA')
    .replace(/\bDJBC\b/, 'DIREKTORAT JENDERAL BEA DAN CUKAI')
    .replace(/\bKPPBC\b/, 'KANTOR PENGAWASAN DAN PELAYANAN BEA DAN CUKAI')
    .replace(/\bBLBC\b/, 'BALAI LABORATORIUM BEA DAN CUKAI')
    .replace(/^LAB BC\b/, 'LABORATORIUM BEA DAN CUKAI')
    .replace(/\bPSO BC\b/, 'PANGKALAN SARANA OPERASI BEA DAN CUKAI')
    .replace(/\bTMP\b/, 'TIPE MADYA PABEAN')
    .replace(/\bTMC\b/, 'TIPE MADYA CUKAI');
}

export function debounce(fn, ms = 300) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/** Perkiraan ditulis kasar (3 angka penting: 48.768 menjadi 48.800), supaya tidak terbaca sebagai angka pasti yang tinggal disalin. */
export const kasar = (v, angkaPenting = 3) => fmt(Number(v.toPrecision(angkaPenting)), 0);

/**
 * Batas bawah dan atas sebuah kisaran, dibulatkan ke luar: tiga angka penting, paling kecil ratusan (puluhan bila kisarannya di bawah seribu).
 * v = angka yang dipersoalkan; ia tidak boleh masuk kisarannya, jadi pembulatannya dihaluskan satu tingkat bila perlu. null bila tetap masuk.
 */
export function rentangKasar(a, b, v = NaN) {
  for (const angka of [3, 4]) {
    const p = 10 ** Math.max(b >= 1000 ? 2 : 1, Math.floor(Math.log10(b)) + 1 - angka);
    const [x, y] = [Math.floor(a / p) * p, Math.ceil(b / p) * p];
    if (x > 0 && !(v >= x && v <= y)) return [x, y];
  }
  return null;
}
/**
 * Kisaran a sampai b sebagai teks, untuk v yang berada di luarnya. Kelipatannya dicoba dari yang terkasar; bila v selalu ikut masuk,
 * ujung di sisi v dimundurkan satu kelipatan. Bawaannya sama dengan rentangKasar, dan dua angka penting di bawah seratus.
 */
export function teksKisaran(a, b, v, langkah) {
  const besar = 10 ** Math.floor(Math.log10(b));
  const coba = langkah || (b >= 1000 ? [Math.max(100, besar / 100), Math.max(100, besar / 1000)] : b >= 100 ? [10] : [besar / 10]);
  const bagi = (x, p) => round(x / p, 6); let x; let y; let p;
  for (p of coba) { x = Math.floor(bagi(a, p)); y = Math.ceil(bagi(b, p)); if (bagi(v, p) < x || bagi(v, p) > y) break; }
  const c = bagi(v, p);
  if (c >= x && c <= y) { if (c > (x + y) / 2) y = Math.ceil(c) - 1; else x = Math.floor(c) + 1; }
  const d = Math.max(0, -Math.round(Math.log10(p)));
  return [Math.max(0, x), y].map((k) => fmt(k * p, d)).join(' sampai ');
}
/** Kalimat kisaran wajar di sekitar perkiraan. Kosong bila selisihnya terlalu kecil untuk ditulis kasar. */
export function kisaranWajar(perkiraan, toleransi, v, satuan = 'L') {
  for (const lebar of [Math.max(toleransi, perkiraan * 0.01), toleransi]) {
    const r = lebar >= 10 && perkiraan > lebar && rentangKasar(perkiraan - lebar, perkiraan + lebar, v);
    if (r) return ` Wajarnya sekitar ${fmt(r[0], 0)} sampai ${fmt(r[1], 0)} ${satuan}.`;
  }
  return '';
}
