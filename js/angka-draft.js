// Gambar angka draft metrik untuk Latihan (paket.js, permainan.js). Seperti di lapangan, angka di bawah air tidak terlihat:
// yang jadi patokan adalah tanda meter di atas air, yang selalu ikut tampak dan ditulis nilainya,
// dan dengan bantu = true muncul kaca pembesar berisi garis tiap 1 cm di sekitar permukaan air. Semua tinggi dalam cm bulat.
// svgAngkaKaki: gambar yang sama untuk angka kaki, tingginya dalam inci bulat.
import { fmt } from './util.js';
import { bahasa } from './bahasa.js';

const U = {
  air: ['permukaan air', 'waterline', '水面'], zoom: ['tiap garis 1 cm', 'each line 1 cm', '每格 1 cm'],
  // hanya menyebut angka yang tampak: di sisi permukaan air
  atas: [
    'Tanda {0} berarti {1} m, dan angka 2 di atasnya berarti {2} m. Nilainya selalu di tepi bawah angka.',
    'The {0} mark means {1} m, and the 2 above it means {2} m. The value is always at the bottom edge of the figure.',
    '标志 {0} 表示 {1} m，其上方的 2 表示 {2} m。数值始终以数字下缘为准。',
  ],
  bawah: [
    'Tanda {0} berarti {1} m, dan angka 8 di bawahnya berarti {2} m. Nilainya selalu di tepi bawah angka.',
    'The {0} mark means {1} m, and the 8 below it means {2} m. The value is always at the bottom edge of the figure.',
    '标志 {0} 表示 {1} m，其下方的 8 表示 {2} m。数值始终以数字下缘为准。',
  ],
};
U.kaki = ['Tanda {0} berarti {1}. Nilainya selalu di tepi bawah angka.', 'The {0} mark means {1}. The value is always at the bottom edge of the figure.', '标志 {0} 表示 {1}。数值始终以数字下缘为准。'];
const t = (k, ...isi) => isi.reduce((s, x, i) => s.replace(`{${i}}`, x), U[k][{ en: 1, zh: 2 }[bahasa()] || 0]);
const m = (cm) => fmt(cm / 100, 2);
/** Tanda meter (…M) pertama yang seluruhnya di atas air. */
export const meterAtas = (cm) => Math.max(1, Math.ceil(cm / 100)) * 100;
const adaDelapan = (cm) => cm <= meterAtas(cm) - 20; // angka 8 di bawah tanda meter masih utuh di atas air
export const ketAngkaDraft = (cm) => { const M = meterAtas(cm); const d = adaDelapan(cm); return t(d ? 'bawah' : 'atas', `${M / 100}M`, m(M), m(d ? M - 20 : M + 20)); };
/** Tulisan angka di lambung untuk tinggi v (kelipatan 20 cm): 2, 4, 6, 8, atau tanda meternya. */
export const tulisAngka = (v) => (v % 100 ? String((v % 100) / 10) : `${v / 100}M`);
/**
 * Membaca draft dari angka yang masih tampak: bacaan = nilai − turun.
 * Angka yang tertutup sebagian dibaca dari tepi atasnya (turun = bagian yang tampak), selain itu dari tepi bawah angka utuh terendah.
 * Bawaannya angka meter; angka kaki memakai jarak 12 dan tinggi 6 inci. angka = tinggi tepi bawah angka yang dipakai.
 */
export function bacaDariAtas(v, jarak = 20, tinggi = 10) {
  const sisa = v % jarak; const dasar = v - sisa;
  if (!sisa) return { cara: 'tepat', angka: v, nilai: v, turun: 0 };
  if (sisa < tinggi) return { cara: 'sebagian', angka: dasar, nilai: dasar + tinggi, turun: tinggi - sisa };
  return { cara: 'utuh', angka: dasar + jarak, nilai: dasar + jarak, turun: jarak - sisa };
}

const TINGGI = 250;
/** Lambung di bawah air digambar ulang di atas angkanya, jadi angkanya hilang di bawah permukaan air. */
const tutup = (y) => `<path class="il-lambung" d="M84 ${y}H196V${TINGGI}H84Z"/>`;
export function svgAngkaDraft(cm, bantu = false) {
  const M = meterAtas(cm); const atas = M + (adaDelapan(cm) ? 14 : 32); const bawah = Math.min(cm - 16, atas - 70);
  const skala = TINGGI / (atas - bawah); const y = (v) => +(TINGGI - (v - bawah) * skala).toFixed(1);
  let angka = '';
  for (let v = Math.ceil(bawah / 20) * 20; v < atas; v += 20) if (v > 0) angka += `<text class="il-cat" data-css="font-size:${(skala * 14).toFixed(1)}px" x="140" y="${y(v)}">${tulisAngka(v)}</text>`;
  const meter = `<path class="ad-meter" d="M84 ${y(M)}H196"/><text class="ad-nilai" x="78" y="${y(M) - 5}">${m(M)} m</text><path class="ad-meter" d="M10 ${y(M)}H84"/>`;
  return `<svg viewBox="0 0 340 ${TINGGI}" role="img" aria-label="${ketAngkaDraft(cm)}"><path class="il-lambung" d="M84 0H196V${TINGGI}H84Z"/>${angka}${tutup(y(cm))}
    <path class="il-air" d="M0 ${y(cm)}H${bantu ? 196 : 340}V${TINGGI}H0Z"/>${meter}<path class="sa-muka" d="M0 ${y(cm)}H${bantu ? 196 : 340}"/>${bantu
      ? kaca(cm, y)
      : `<text class="il-ket" x="204" y="${y(cm) - 7}">${t('air')}</text>`}</svg>`;
}
export const tulisKaki = (inci) => `${Math.floor(inci / 12)}′ ${String(inci % 12).padStart(2, '0')}″`;
/** Angka kaki: tinggi angka 6 inci. Yang ditulis nilainya angka di atas air, supaya jawabannya tidak terbaca saat air tepat di tepi angka. */
export function svgAngkaKaki(inci) {
  const kaki = Math.floor(inci / 12); const bawah = Math.min(inci - 7, kaki * 12 - 3); const atas = kaki * 12 + 20;
  const skala = TINGGI / (atas - bawah); const y = (v) => +(TINGGI - (v - bawah) * skala).toFixed(1); const M = (kaki + 1) * 12;
  const angka = [kaki, kaki + 1].map((f) => `<text class="il-cat" data-css="font-size:${(skala * 8.4).toFixed(1)}px" x="140" y="${y(f * 12)}">${f}</text>`).join('');
  return `<svg viewBox="0 0 340 ${TINGGI}" role="img" aria-label="${t('kaki', kaki + 1, tulisKaki(M))}"><path class="il-lambung" d="M84 0H196V${TINGGI}H84Z"/>${angka}${tutup(y(inci))}
    <path class="il-air" d="M0 ${y(inci)}H340V${TINGGI}H0Z"/><path class="ad-meter" d="M10 ${y(M)}H196"/><text class="ad-nilai" x="78"
      y="${y(M) - 5}">${tulisKaki(M)}</text><path class="sa-muka" d="M0 ${y(inci)}H340"/><text class="il-ket" x="204" y="${y(inci) - 7}">${t('air')}</text></svg>`;
}
/** Kaca pembesar: 10 cm yang memuat permukaan air (dari tepi ke tepi angka), ditambah 1 cm di atas dan di bawahnya. */
function kaca(cm, y) {
  const dasar = Math.floor((cm - 1) / 10) * 10; const Y = (v) => 226 - (v - dasar + 1) * 16.5; let garis = '';
  for (let v = dasar - 1; v <= dasar + 11; v++) {
    const besar = v % 5 === 0; const urut = v - dasar + 1;
    garis += `<g class="ad-garis${besar ? ' besar' : ''}" data-css="animation-delay:${urut * 70}ms"><path d="M236 ${Y(v)}h${besar ? 34 : 22}"/><text x="332" y="${Y(v) + 4}">${m(v)}</text></g>`;
  }
  const [a, b] = [y(dasar + 10), y(dasar)];
  let kecil = ''; for (let v = dasar; v <= dasar + 10; v++) kecil += `M196 ${y(v)}h-${v % 5 ? 6 : 11}`;
  return `<path class="ad-corong" d="M196 ${a}L236 ${Y(dasar + 10)}V${Y(dasar)}L196 ${b}Z"/><path class="ad-kecil" d="${kecil}"/><rect class="ad-kaca" x="236" y="12" width="102" height="222" rx="8"/>
    <path class="il-air" d="M236 ${Y(cm)}H338V234H236Z"/>${garis}<path class="sa-muka ad-muka" d="M230 ${Y(cm)}H294"/><text class="ad-ket" x="287" y="247">${t('zoom')}</text>`;
}
