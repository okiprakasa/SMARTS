// Bagian permainan.js: gambar dan soal Baca Draft (air tenang, angka metrik dan kaki), Draft Berombak (airnya bergerak), dan Baca Hidrometer.
// Tinggi dalam cm bulat. Hanya menggambar dan mengacak soal; jalannya permainan di permainan.js.
import { fmt } from './util.js';

const acak = (n) => Math.floor(Math.random() * n);
const kocok = (a) => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = acak(i + 1); [c[i], c[j]] = [c[j], c[i]]; } return c; };
const SKALA = 1.9; const TINGGI = 216; // satuan gambar per cm, dan tinggi gambar
const X = 72; // letak angka: tinggi air di sini yang dibaca
const y = (cm, bawah) => TINGGI - 14 - (cm - bawah) * SKALA;
const INCI = 2.54;

const lambung = (angka, isi) => `<svg class="mn-draft" viewBox="0 0 220 ${TINGGI}" aria-hidden="true"><rect class="mn-lambung" width="150" height="${TINGGI}"/>${angka}${isi}</svg>`;
/** Angka metrik: setiap 20 cm, tinggi angkanya 10 cm, nilainya di tepi bawah. */
const angkaMeter = (bawah) => { let s = ''; for (let v = Math.ceil(bawah / 20) * 20; v < bawah + 105; v += 20) s += `<text x="${X}" y="${y(v, bawah).toFixed(1)}" font-size="26.500">${v % 100 ? (v % 100) / 10 : `${v / 100}M`}</text>`; return s; };
/** Dasar gambar yang memuat satu tanda meter utuh, tidak terpotong tepi atas atau bawah. */
const dasarGambar = (cm, turun) => { let b = cm - turun; const M = Math.ceil(b / 100) * 100; if (M - b > 90) b += M - b - 90; else if (M - b < 3) b -= 3; return b; };
/** Nilai tanda meter di samping lambung. */
const nilaiMeter = (bawah) => { const M = Math.ceil(bawah / 100) * 100; return `<path class="mn-meter" d="M118 ${y(M, bawah).toFixed(1)}H166"/><text class="mn-nilai" x="192" y="${(y(M, bawah) + 5).toFixed(1)}" font-size="14">${fmt(M / 100, 2)} m</text>`; };
/** Angka kaki: setiap 1 kaki, tinggi angkanya 6 inci. */
const angkaKaki = (bawah) => { let s = ''; for (let f = Math.ceil(bawah / (12 * INCI)); f * 12 * INCI < bawah + 100; f++) s += `<text x="${X}" y="${y(f * 12 * INCI, bawah).toFixed(1)}" font-size="40">${f}</text>`; return s; };
const diam = (h) => `<path class="mn-air" d="M0 ${h}H220V${TINGGI}H0Z"/><path class="mn-muka" d="M0 ${h}H220"/>`;

const m = (cm) => `${fmt(cm / 100, 2)} m`;
/** Air tenang, angka meter. dasar = angka terdekat di bawah air. */
export function soalDraftMeter() {
  const cm = 300 + acak(900); const bawah = dasarGambar(cm, 40 + acak(25));
  const dasar = Math.floor(cm / 20) * 20;
  const lain = kocok([cm + 10, cm - 10, cm + 20, cm - 5, cm + 5]).slice(0, 3);
  return { cm, dasar, gambar: lambung(angkaMeter(bawah), diam(y(cm, bawah).toFixed(1)) + nilaiMeter(bawah)), pil: kocok([cm, ...lain]).map((v) => [m(v), v === cm]) };
}
/** Air tenang, angka kaki; jawabannya kelipatan 1 inci. */
export function soalDraftKaki() {
  const inci = 12 * (12 + acak(20)) + acak(12); const cm = inci * INCI; const bawah = cm - 45 - acak(15);
  const tulis = (n) => `${Math.floor(n / 12)}′ ${String(n % 12).padStart(2, '0')}″`;
  const lain = kocok([inci + 6, inci - 6, inci + 12, inci + 3, inci - 3]).slice(0, 3);
  return { kaki: Math.floor(inci / 12), sisa: inci % 12, teks: tulis(inci), gambar: lambung(angkaKaki(bawah), diam(y(cm, bawah).toFixed(1))), pil: kocok([inci, ...lain]).map((v) => [tulis(v), v === inci]) };
}

// ------------------------------------------------------------------ berombak
const PUNCAK = [-2, 2, 0, 1, -1]; const LEMBAH = [1, -1, 2, 0, -2]; // beda tiap ombak dari rata-ratanya, jumlahnya nol
const N = PUNCAK.length; const LAMA = 2600; // satu ombak, milidetik
/** Tinggi air terhadap air tenang pada titik balik ke-k: genap = lembah, ganjil = puncak. */
const balik = (k, a) => { const i = ((k % (2 * N)) + 2 * N) % (2 * N); return i % 2 ? a + PUNCAK[(i - 1) / 2] : -a - LEMBAH[(i / 2 + N - 1) % N]; };
const ayun = (t, a) => { const p = (t / LAMA) * 2; const k = Math.floor(p); const f = (1 - Math.cos((p - k) * Math.PI)) / 2; return balik(k, a) + (balik(k + 1, a) - balik(k, a)) * f; };

export function soalOmbak() {
  const cm = 300 + acak(900); const a = 9 + acak(8); const bawah = dasarGambar(cm, 50 + acak(8)); // a = tinggi puncak dari tengahnya
  const pil = [cm, cm + a, cm - a, cm + (acak(2) ? 2 : -2) * a];
  return { cm, a, bawah, tinggi: cm + a, rendah: cm - a, gambar: lambung(angkaMeter(bawah), '<path class="mn-air"/><path class="mn-muka"/><g class="mn-jejak"></g>' + nilaiMeter(bawah)), pil: kocok(pil).map((v) => [m(v), v === cm]) };
}
export const tulisDraft = m;
/** Gerakkan airnya sampai gambarnya diganti. Titik tertinggi dan terendah tiap ombak meninggalkan garis. */
export function jalankanOmbak(svg, { cm, a, bawah }) {
  const [air, muka, jejak] = ['.mn-air', '.mn-muka', '.mn-jejak'].map((s) => svg.querySelector(s));
  let t = 0; let lalu = 0; let dicatat = -1;
  const gambar = () => {
    const p = [];
    for (let x = 0; x <= 220; x += 10) p.push(`${x} ${y(cm + ayun(t - ((x - X) / 260) * LAMA, a), bawah).toFixed(1)}`);
    muka.setAttribute('d', `M${p.join('L')}`); air.setAttribute('d', `M${p.join('L')}V${TINGGI}H0Z`);
    const n = Math.min(2 * N, Math.floor((t / LAMA) * 2));
    if (n === dicatat) return;
    dicatat = n; let g = '';
    for (let k = 1; k <= n; k++) { const h = y(cm + balik(k, a), bawah).toFixed(1); g += `<path class="${k % 2 ? 'atas' : 'bawah'}" d="M100 ${h}H128"/>`; }
    jejak.innerHTML = g;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { t = N * LAMA; gambar(); return; }
  const maju = (kini) => {
    if (!svg.isConnected) return;
    t += Math.min(100, lalu ? kini - lalu : 0); lalu = kini;
    gambar(); requestAnimationFrame(maju);
  };
  requestAnimationFrame(maju);
}

// ------------------------------------------------------------------ hidrometer
/** Batang hidrometer: angkanya bertambah ke bawah. v = density × 1000. */
export function soalHidro() {
  const v = 998 + acak(29); const atas = v - 8 - acak(4); // angka paling atas yang tampak
  const h = (n) => 16 + (n - atas) * 10;
  let g = '';
  for (let n = atas; n <= atas + 19; n++) { const l = n % 5 ? (22) : 40; g += `<path d="M82 ${h(n)}h${l}" stroke-width="${n % 5 ? 1.200 : 2.200}"/>`; if (n % 5 === 0) g += `<text x="128" y="${h(n) + 5}">${fmt(n / 1000, 3)}</text>`; }
  const dekat = Math.round(v / 5) * 5; const cermin = 2 * dekat - v; // salah arah: menghitung garis ke atas
  const lain = kocok([...new Set([cermin, v + 5, v - 5, v + 2, v - 3])].filter((x) => x !== v));
  const salah = [...(cermin !== v ? [cermin] : []), ...lain.filter((x) => x !== cermin)].slice(0, 3);
  return { v, atas: Math.floor(v / 5) * 5, gambar: `<svg class="mn-draft mn-hidro" viewBox="0 0 220 ${TINGGI}" aria-hidden="true"><path class="mn-air" d="M0 ${h(v)}H220V${TINGGI}H0Z"/><path class="mn-batang" d="M78 -4H186V220H78Z"/><g stroke="#26364a" fill="#26364a" class="mn-skala">${g.replaceAll('<text', '<text stroke="none"')}</g>
    <path class="mn-air tipis" d="M0 ${h(v)}H220V${TINGGI}H0Z"/><path class="mn-muka" d="M0 ${h(v)}H220"/></svg>`, pil: kocok([v, ...salah]).map((x) => [fmt(x / 1000, 3), x === v]) };
}
