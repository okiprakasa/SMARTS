// Ilustrasi tangki 3D (SVG) yang mengikuti isian kalkulator:
// tinggi bacaan + meja ukur = tinggi terkoreksi, posisi suhu atas/tengah/bawah,
// dan baris tabel kalibrasi yang harus dibaca.
import { fmt, fmtRaw, isNum } from './util.js';

// Geometri tangki di viewBox 0 0 228 262
const CX = 92, RX = 66, RY = 15, TOP = 58, BOT = 232;
const L = CX - RX, R = CX + RX, TINGGI = BOT - TOP;
const DIP_X = 128;

const n0 = (v) => (isNum(v) ? fmt(v, 0) : '–');

/**
 * @param {object} d { tinggiRata, meja, terkoreksi (mm), suhu: [atas, tengah, bawah], suhuRata }
 */
export function svgTangki(d) {
  const ada = isNum(d.terkoreksi) && d.terkoreksi > 0;
  // Tinggi tangki tidak diketahui: anggap 16 m (umum untuk tangki timbun CPO), atau lebih bila cairan lebih tinggi
  const hTangki = Math.max(16000, (ada ? d.terkoreksi : 0) * 1.12);
  const frac = ada ? Math.min(0.94, d.terkoreksi / hTangki) : 0.62;
  const yCair = BOT - frac * TINGGI;
  const mejaPx = Math.max(8, Math.min(22, ((isNum(d.meja) ? d.meja : 200) / hTangki) * TINGGI));
  const yMeja = BOT - mejaPx;

  // titik suhu: atas (dekat permukaan), tengah, bawah (dekat dasar)
  const dalam = BOT - yCair;
  const titikSuhu = [0.15, 0.5, 0.85].map((f, i) => ({ y: yCair + dalam * f, v: d.suhu?.[i], label: ['atas', 'tengah', 'bawah'][i] }));

  const panah = (x, y1, y2, k) => (Math.abs(y2 - y1) < 3 ? '' : `
    <line class="vz-dim vz-dim-${k}" x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" marker-start="url(#vz-ar-${k})" marker-end="url(#vz-ar-${k})"/>`);

  return `<svg class="viz-tank" viewBox="0 0 228 262" role="img" aria-label="Ilustrasi tangki: tinggi cairan ${n0(d.terkoreksi)} mm">
  <defs>
    <linearGradient id="vz-shell" x1="0" x2="1">
      <stop offset="0" class="vz-s1"/><stop offset=".32" class="vz-s2"/><stop offset=".55" class="vz-s3"/><stop offset="1" class="vz-s1"/>
    </linearGradient>
    <linearGradient id="vz-inner" x1="0" x2="1">
      <stop offset="0" class="vz-i1"/><stop offset=".5" class="vz-i2"/><stop offset="1" class="vz-i1"/>
    </linearGradient>
    <linearGradient id="vz-liq" x1="0" x2="1">
      <stop offset="0" stop-color="#b9780c"/><stop offset=".35" stop-color="#f0bb3c"/><stop offset=".6" stop-color="#e3a422"/><stop offset="1" stop-color="#a86a08"/>
    </linearGradient>
    <radialGradient id="vz-surf" cx=".4" cy=".4" r=".7">
      <stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#e9ad2e"/>
    </radialGradient>
    <linearGradient id="vz-roof" x1="0" x2="1">
      <stop offset="0" class="vz-r1"/><stop offset=".4" class="vz-r2"/><stop offset="1" class="vz-r1"/>
    </linearGradient>
    <clipPath id="vz-clip">
      <ellipse cx="${CX}" cy="${TOP}" rx="${RX}" ry="${RY}"/>
      <rect x="${L}" y="${TOP}" width="${RX * 2}" height="${TINGGI}"/>
      <ellipse cx="${CX}" cy="${BOT}" rx="${RX}" ry="${RY}"/>
    </clipPath>
    ${['a', 'b', 'c'].map((k) => `<marker id="vz-ar-${k}" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M0 0L6 3L0 6z" class="vz-ah-${k}"/></marker>`).join('')}
  </defs>

  <ellipse cx="${CX}" cy="${BOT + 12}" rx="${RX + 16}" ry="${RY - 2}" class="vz-shadow"/>
  <path d="M${L - 6} ${BOT} v8 a${RX + 6} ${RY + 2} 0 0 0 ${2 * RX + 12} 0 v-8 a${RX + 6} ${RY + 2} 0 0 1 ${-(2 * RX + 12)} 0z" class="vz-base"/>

  <!-- bagian dalam (belakang) -->
  <g clip-path="url(#vz-clip)">
    <rect x="${L}" y="${TOP - RY}" width="${RX * 2}" height="${TINGGI + 2 * RY}" fill="url(#vz-inner)"/>
    <!-- cairan -->
    <rect x="${L}" y="${yCair}" width="${RX * 2}" height="${BOT - yCair + RY}" fill="url(#vz-liq)"/>
    <ellipse cx="${CX}" cy="${yCair}" rx="${RX}" ry="${RY}" fill="url(#vz-surf)" class="vz-surface"/>
    <!-- meja ukur (datum plate) -->
    <rect x="${DIP_X - 13}" y="${yMeja}" width="26" height="3" rx="1" class="vz-plate"/>
    <line x1="${DIP_X - 10}" y1="${yMeja + 3}" x2="${DIP_X - 10}" y2="${BOT + 4}" class="vz-leg"/>
    <line x1="${DIP_X + 10}" y1="${yMeja + 3}" x2="${DIP_X + 10}" y2="${BOT + 4}" class="vz-leg"/>
    <!-- titik suhu -->
    ${ada ? titikSuhu.map((t) => `<g class="vz-temp"><circle cx="${CX - 34}" cy="${t.y}" r="3.2"/>
      <text x="${CX - 28}" y="${t.y + 3.5}">${isNum(t.v) ? fmtRaw(t.v) + '°' : t.label}</text></g>`).join('') : ''}
  </g>

  <!-- dinding depan (kaca/tembus pandang) -->
  <path d="M${L} ${TOP} V${BOT} A${RX} ${RY} 0 0 0 ${R} ${BOT} V${TOP}" fill="url(#vz-shell)" class="vz-glass"/>
  <path d="M${L} ${TOP} V${BOT} A${RX} ${RY} 0 0 0 ${R} ${BOT} V${TOP}" class="vz-outline"/>
  ${[0.25, 0.5, 0.75].map((f) => `<path d="M${L} ${TOP + TINGGI * f} A${RX} ${RY} 0 0 0 ${R} ${TOP + TINGGI * f}" class="vz-ring"/>`).join('')}

  <!-- atap kubah -->
  <path d="M${L} ${TOP} C${L + 10} ${TOP - 34} ${R - 10} ${TOP - 34} ${R} ${TOP} A${RX} ${RY} 0 0 1 ${L} ${TOP}z" fill="url(#vz-roof)" class="vz-outline"/>
  <rect x="${DIP_X - 7}" y="${TOP - 27}" width="14" height="9" rx="2" class="vz-hatch"/>
  <!-- tangga -->
  <path d="M${L - 2} ${BOT} L${L - 2} ${TOP + 4} M${L - 9} ${BOT} L${L - 9} ${TOP + 8}" class="vz-ladder"/>
  ${Array.from({ length: 11 }, (_, i) => `<line x1="${L - 9}" x2="${L - 2}" y1="${BOT - 6 - i * 15}" y2="${BOT - 6 - i * 15}" class="vz-ladder"/>`).join('')}

  <!-- pita ukur (dipstick) dari lubang ukur ke meja ukur -->
  <line x1="${DIP_X}" y1="${TOP - 26}" x2="${DIP_X}" y2="${yMeja}" class="vz-tape"/>
  <path d="M${DIP_X - 3} ${yMeja - 7} h6 l-3 7z" class="vz-bob"/>
  <line x1="${DIP_X - 8}" x2="${DIP_X + 8}" y1="${yCair}" y2="${yCair}" class="vz-cut"/>

  <!-- garis ukur -->
  <line x1="${DIP_X + 8}" x2="${R + 32}" y1="${yCair}" y2="${yCair}" class="vz-guide"/>
  <line x1="${DIP_X + 14}" x2="${R + 32}" y1="${yMeja}" y2="${yMeja}" class="vz-guide"/>
  <line x1="${R}" x2="${R + 32}" y1="${BOT}" y2="${BOT}" class="vz-guide"/>
  ${panah(R + 12, yMeja, yCair, 'a')}
  ${panah(R + 12, BOT, yMeja, 'b')}
  ${panah(R + 28, BOT, yCair, 'c')}
  <text class="vz-lbl vz-lbl-a" transform="translate(${R + 9} ${(yMeja + yCair) / 2}) rotate(-90)" text-anchor="middle">bacaan</text>
  <text class="vz-lbl vz-lbl-c" transform="translate(${R + 25} ${(BOT + yCair) / 2 + 30}) rotate(-90)" text-anchor="middle">terkoreksi</text>
  <text class="vz-lbl vz-lbl-b" x="${R + 34}" y="${BOT - mejaPx / 2 + 3}">meja</text>
</svg>`;
}

/**
 * Panel penjelasan di samping gambar.
 * @param {object} d { tinggiRata, meja, terkoreksi, tabel, metode, v1, v2, vf, desTinggi }
 */
export function panelTabel(d) {
  const tb = d.tabel;
  const fraksi = d.metode === 'fraksi';
  const vol = (v) => (isNum(v) ? `${fmt(v, 3, true)} L` : '<i>isi di bawah</i>');
  const eq = `<div class="vz-eq">
      <button type="button" class="vz-row vz-a" data-go="t.0"><span>Bacaan rata-rata</span><b>${isNum(d.tinggiRata) ? fmt(d.tinggiRata, d.desTinggi || 0) : '–'} mm</b></button>
      ${d.kapal ? `<button type="button" class="vz-row vz-b" data-go="koreksiTrim"><span>+ Koreksi trim/list</span><b>${fmtRaw(d.koreksi)} mm</b></button>`
    : `<button type="button" class="vz-row vz-b" data-go="tinggiMeja"><span>+ Tinggi meja ukur</span><b>${n0(d.meja)} mm</b></button>`}
      <div class="vz-row vz-c"><span>= Tinggi terkoreksi</span><b>${isNum(d.terkoreksi) ? fmt(d.terkoreksi / 1000, 3) : '–'} m</b></div>
    </div>`;
  if (!tb) {
    return d.kapal ? `${eq}<p class="vz-note">Isi <b>tinggi cairan</b> untuk melihat baris tabel sounding kapal yang harus dibaca.</p>` : `${eq}<p class="vz-note">Isi <b>tinggi cairan</b> dan <b>tinggi meja</b> untuk melihat baris tabel kalibrasi yang harus dibaca.</p>`;
  }
  const rows = fraksi
    ? `<button type="button" class="vz-trow" data-go="v1"><span>Tabel cm · <b>${fmt(tb.cmM, 2)} m</b></span><span>${vol(d.v1)}</span></button>
       <div class="vz-plus">+</div>
       <button type="button" class="vz-trow" data-go="vFraksi" ${tb.sisaMm === 0 ? 'disabled' : ''}><span>Tabel fraksi · <b>${fmtRaw(tb.sisaMm)} mm</b></span><span>${tb.sisaMm === 0 ? '0 L' : vol(d.vf)}</span></button>`
    : `<button type="button" class="vz-trow" data-go="v1"><span>V1 · <b>${fmt(tb.cmM, 2)} m</b></span><span>${vol(d.v1)}</span></button>
       <div class="vz-here" style="--pos:${Math.max(6, Math.min(94, tb.sisaMm * 10))}%"><span>▶ ${fmt(d.terkoreksi / 1000, 3)} m</span><small>${tb.sisaMm === 0 ? 'tepat di baris V1' : `${fmtRaw(tb.sisaMm)} mm di atas V1 → ${fmtRaw(tb.sisaMm / 10)} × (V2 − V1)`}</small></div>
       <button type="button" class="vz-trow" data-go="v2"><span>V2 · <b>${fmt(tb.nextCmM, 2)} m</b></span><span>${vol(d.v2)}</span></button>`;
  return `${eq}
    <div class="vz-tab"><div class="vz-tab-h">Baca di tabel kalibrasi</div>${rows}</div>`;
}

/** Penanda di atas gambar: gambar ini hidup, dan apakah yang tampil masih contoh atau sudah sesuai isian. */
export function tandaViz(d) {
  return isNum(d.terkoreksi) && d.terkoreksi > 0
    ? '<span class="vz-live ada">Gambar interaktif</span><span>Sesuai isian Anda</span>'
    : '<span class="vz-live">Gambar interaktif</span><button type="button" data-go="t.0">Isi tinggi cairan, gambar ikut berubah</button>';
}

export const catatanViz = 'Pita ukur dibaca dari <b>meja ukur</b> (datum plate), sedangkan tabel kalibrasi dihitung dari <b>dasar tangki</b>; karena itu tinggi meja ditambahkan. Suhu diukur di 3 titik: atas, tengah, bawah.';

export const catatanVizKapal = 'Tabel kapal biasanya memuat volume dalam <b>m³</b>. Ubah dulu ke liter: 1 m³ = 1.000 L. Bila jarak antarbaris tabelnya bukan 1 cm, hitung dulu volume untuk baris cm yang diminta.';

// ------------------------------------------------------------------ sounding awal & akhir (form Laporan BA)
/** Tangki kecil: isi & semula = bagian tangki yang terisi (0–1); di antaranya digambar putus-putus sebagai barang yang keluar. */
function tangkiMini(isi, semula, samar) {
  const X = 8, W = 84, RY2 = 8, ATAS = 20, DASAR = 100;
  const y = (f) => DASAR - f * (DASAR - ATAS);
  const badan = (y1, y2) => `M${X} ${y1} V${y2} A${W / 2} ${RY2} 0 0 0 ${X + W} ${y2} V${y1} A${W / 2} ${RY2} 0 0 1 ${X} ${y1}z`;
  const tutup = (yy, k) => `<ellipse cx="${X + W / 2}" cy="${yy}" rx="${W / 2}" ry="${RY2}" class="${k}"/>`;
  return `<svg viewBox="0 0 100 112" aria-hidden="true">
    <path d="${badan(ATAS, DASAR)}" class="vb-dinding"/>
    ${semula > isi ? `<path d="${badan(y(semula), y(isi))}" class="vb-keluar"/>${tutup(y(semula), 'vb-keluar')}` : ''}
    ${isi > 0 ? `<g class="${samar ? 'vb-samar' : ''}"><path d="${badan(y(isi), DASAR)}" class="vb-cair"/>${tutup(y(isi), 'vb-muka')}</g>` : ''}
    <path d="M${X} ${ATAS} V${DASAR} A${W / 2} ${RY2} 0 0 0 ${X + W} ${DASAR} V${ATAS}" class="vb-garis"/>${tutup(ATAS, 'vb-garis')}
  </svg>`;
}

/**
 * Isi tangki sebelum & sesudah muat, sebanding dengan berat hasil sounding.
 * @param {number|null} awal, akhir: MT; null = belum dipilih (digambar samar sebagai contoh)
 */
export function isiAwalAkhir(awal, akhir) {
  const a = isNum(awal), b = isNum(akhir);
  if (a && b) {
    const maks = Math.max(awal, akhir);
    return maks > 0 ? [0.85 * awal / maks, 0.85 * akhir / maks] : [0, 0];
  }
  return [a && awal <= 0 ? 0 : 0.85, b && akhir <= 0 ? 0 : 0.25];
}
export function vizAwalAkhir({ awal, akhir, tertukar = false }) {
  const a = isNum(awal), b = isNum(akhir);
  const [fa, fb] = isiAwalAkhir(awal, akhir);
  const nilai = (ada, v) => (ada ? `<b class="num">${fmt(v, 3)} MT</b>` : '<b class="muted">Belum dipilih</b>');
  return `<div class="vb ${tertukar ? 'salah' : ''}" role="group" aria-label="Ilustrasi isi tangki sebelum dan sesudah muat">
    <div class="vb-t">${tangkiMini(fa, 0, !a)}<span>Awal</span><small>sebelum muat</small>${nilai(a, awal)}</div>
    <svg class="vb-panah" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
    <div class="vb-t">${tangkiMini(fb, fa, !b)}<span>Akhir</span><small>sesudah muat</small>${nilai(b, akhir)}</div>
  </div>${tertukar ? '' : '<p class="vb-ket"><i class="vb-kotak"></i><span>Putus-putus = barang yang keluar</span></p>'}`;
}
