// Bacaan DraftVision yang tersimpan di perangkat ini: gambar untuk dibagikan, dipakai di halaman DraftVision (beta.js) dan di Laporan (fitur-bacaan.js).
// Angkanya dari Bacaan (draftvision/excel-bacaan.js); di sini hanya digambar.
import { bahasa, tr } from './bahasa.js';
import { bagikanGambar, HURUF, logo } from './beta-kartu.js';

const skrip = {};
const muat = (n) => (skrip[n] ||= new Promise((ok, gagal) => {
  const s = Object.assign(document.createElement('script'), { src: `js/draftvision/${n}.js`, onload: ok });
  s.onerror = () => { s.remove(); delete skrip[n]; gagal(new Error(n)); };
  document.head.append(s);
}));
/** window.Bacaan dan window.SimpanBacaan, tanpa pembaca videonya. */
export const muatBacaan = async () => { if (!window.Bacaan) await muat('excel-bacaan'); if (!window.SimpanBacaan) await muat('simpan-bacaan'); };

const angka = (v, n = 2) => v.toFixed(n).replace('.', bahasa() === 'id' ? ',' : '.');
/** Tanggal dan jam menurut bahasanya. */
const waktuTeks = (w) => new Date(w).toLocaleString({ en: 'en-GB', zh: 'zh-CN' }[bahasa()] || 'id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const L = 540; const T = 675; const SKALA = 2; const TEPI = 32; // 4:5, muat utuh di obrolan HP
export function gambarBacaan(c, r) {
  const B = window.Bacaan; const b = B.rentang(r);
  c.width = L * SKALA; c.height = T * SKALA;
  const x = c.getContext('2d'); x.scale(SKALA, SKALA);
  const tulis = (s, px, y, ukuran, tebal, warna, rata = 'left', lebar = L - 2 * TEPI) => {
    x.textAlign = rata; x.fillStyle = warna;
    do x.font = `${tebal} ${ukuran}px ${HURUF}`; while (x.measureText(s).width > lebar && (ukuran -= 0.5) > 9);
    if (x.measureText(s).width > lebar) { while (s.length > 1 && x.measureText(`${s}…`).width > lebar) s = s.slice(0, -1); s += '…'; }
    x.fillText(s, px, y); return x.measureText(s).width;
  };
  x.fillStyle = '#fff'; x.fillRect(0, 0, L, T);
  x.fillStyle = '#062b46'; x.fillRect(0, 0, L, 68);
  const w = tulis('Draft', TEPI, 42, 20, 800, '#fff'); tulis('Vision', TEPI + w, 42, 20, 800, '#ffb92e');
  const s = tulis('SMARTS', L - TEPI, 41, 17, 700, '#fff', 'right'); logo(x, L - TEPI - s - 36, 21, 27);

  let y = 104;
  if (r.kapal) { tulis(r.kapal, TEPI, y, 25, 750, '#13213a'); y += 26; }
  if (r.perusahaan) { tulis(r.perusahaan, TEPI, y, 16, 500, '#525d76'); y += 24; }
  tulis([r.letak && tr(B.LETAK[r.letak]), r.ke && `${tr('Pembacaan')} ${r.ke}`, waktuTeks(B.waktuAmbil(r))].filter(Boolean).join(' · '), TEPI, y, 16, 500, '#525d76');
  const a = tulis(angka(r.draft), TEPI - 3, y + 88, 84, 800, '#023e7d'); tulis(`m  ± ${b.pm} cm`, TEPI + a + 8, y + 88, 28, 700, '#13213a');
  tulis(`${tr('Rentang')} ${angka(b.bawah)} – ${angka(b.atas)} m`, TEPI, y + 120, 17, 600, '#13213a');
  const sebab = r.singkat ? 'Video terlalu singkat untuk menghitung tingkat kepercayaan' : r.penyebab;
  if (sebab) { tulis(tr(sebab), TEPI, y + 143, 14, 600, '#8f5400'); y += 20; }

  // grafiknya: bidang yang sama lebar kiri kanannya, seperti di layar
  const z = r.z.map((v) => (v === null ? NaN : v / 1e4)); const ada = z.filter((v) => v === v); const lo = Math.min(b.bawah, ...ada); const hi = Math.max(b.atas, ...ada);
  const langkah = [0.05, 0.1, 0.2, 0.5, 1].find((l) => (hi - lo) / l <= 4.5) || 2; const y0 = Math.floor((lo - 0.005) / langkah) * langkah; const y1 = Math.ceil((hi + 0.005) / langkah) * langkah;
  const ki = TEPI + 42; const ka = L - TEPI - 42; const ga = y + 150; const gb = T - 92; const akhir = (z.length - 1) / r.hz;
  const X = (t) => ki + t / akhir * (ka - ki); const Y = (v) => ga + (y1 - v) / (y1 - y0) * (gb - ga);
  x.fillStyle = '#fbe9c8'; x.fillRect(ki, Y(b.atas), ka - ki, Y(b.bawah) - Y(b.atas));
  x.strokeStyle = '#dfe4ee'; x.lineWidth = 1;
  for (let v = y0; v < y1 + 1e-6; v += langkah) { x.beginPath(); x.moveTo(ki, Y(v)); x.lineTo(ka, Y(v)); x.stroke(); tulis(angka(v, langkah < 0.1 ? 2 : 1), ki - 7, Y(v) + 5, 13, 500, '#525d76', 'right'); }
  x.strokeStyle = '#023e7d'; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath();
  const pakai = B.dipakai(r); // yang tidak ikut dirata-rata tetap digambar, putus-putus
  for (const ikut of [1, 0]) {
    x.setLineDash(ikut ? [] : [2, 4]); x.beginPath();
    for (let i = 1; i < z.length; i++) if (z[i] === z[i] && z[i - 1] === z[i - 1] && (pakai[i] && pakai[i - 1] ? 1 : 0) === ikut) { x.moveTo(X((i - 1) / r.hz), Y(z[i - 1])); x.lineTo(X(i / r.hz), Y(z[i])); }
    x.stroke();
  }
  x.strokeStyle = '#b96d00'; x.lineWidth = 2; x.setLineDash([7, 5]); x.beginPath(); x.moveTo(ki, Y(r.draft)); x.lineTo(ka, Y(r.draft)); x.stroke(); x.setLineDash([]);
  tulis(angka(r.draft), ka + 7, Y(r.draft) + 5, 13, 700, '#8f5400');
  tulis(`0 – ${Math.round(akhir)} ${tr('detik')}`, L / 2, gb + 20, 13, 500, '#525d76', 'center');

  x.fillStyle = '#fff4de'; x.fillRect(0, T - 52, L, 52);
  tulis(tr('Masih diuji, hanya alat bantu. Draft ditetapkan petugas.'), L / 2, T - 20, 16, 650, '#7a4700', 'center');
}
/** Resolve 'bagi' | 'unduh' | '' (dibatalkan). */
export async function bagikanBacaan(r) {
  await muatBacaan();
  const c = document.createElement('canvas'); gambarBacaan(c, r);
  return bagikanGambar(c, `Draft ${[r.kapal, angka(r.draft), window.Bacaan.waktuAmbil(r).replace('T', ' ').replace(':', '.')].filter(Boolean).join(' ').replace(/[^\p{L}\p{N} .,-]+/gu, ' ').replace(/ +/g, ' ').trim()}.png`);
}
