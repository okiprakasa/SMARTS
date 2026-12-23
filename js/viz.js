// Ilustrasi sounding: tangki 3D yang mengikuti isian kalkulator dan bisa diputar (tangki darat atau tangki kapal),
// baris tabel kalibrasi yang harus dibaca, contoh cara membaca tabelnya, dan isi tangki awal/akhir di Laporan BA.
import { fmt, fmtRaw, isNum } from './util.js';

const n0 = (v) => (isNum(v) ? fmt(v, 0) : '–');
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));

/** Gambar bisa diputar dengan digeser mendatar. gambarUlang(putar) dipanggil tiap sudutnya berubah. Dipakai juga gambar kapal. */
export function pasangPutar(el, gambarUlang, awal = 0.5) {
  let mulai = null;
  let putar = awal;
  el.addEventListener('pointerdown', (e) => { mulai = { x: e.clientX, putar }; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (mulai) { putar = mulai.putar - (e.clientX - mulai.x) * 0.012; gambarUlang(putar); } });
  for (const x of ['pointerup', 'pointercancel']) el.addEventListener(x, () => { mulai = null; });
  el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); // geser di sini memutar gambar, bukan pindah menu
}

// ------------------------------------------------------------------ tangki 3D
const CX = 112; const DASAR = 224; const TINGGI = 156; // sumbu tangki, garis dasar, dan tinggi dinding di layar
const [CE, SE] = [Math.cos(0.3), Math.sin(0.3)]; // mata sedikit di atas
/** Denah tangki dilihat dari atas: lingkaran (tangki darat) atau persegi panjang (tangki kapal), dalam piksel. */
const DENAH = {
  darat: Array.from({ length: 40 }, (_, i) => [Math.sin((i / 40) * 2 * Math.PI) * 76, Math.cos((i / 40) * 2 * Math.PI) * 76]),
  kapal: [[-74, -40], [74, -40], [74, 40], [-74, 40]],
};

/**
 * @param {object} d { tinggiRata, meja, koreksi, terkoreksi (mm), suhu: [atas, tengah, bawah], kapal }
 * @param {number} putar sudut pandang (radian)
 */
export function svgTangki(d, putar = 0.5) {
  const ada = isNum(d.terkoreksi) && d.terkoreksi > 0;
  // Tinggi tangki tidak diketahui: anggap 16 m (umum untuk tangki timbun CPO; tangki kapal 8 m), atau lebih bila cairannya lebih tinggi
  const hTangki = Math.max(d.kapal ? 8000 : 16000, (ada ? d.terkoreksi : 0) * 1.12);
  const isi = (ada ? Math.min(0.94, d.terkoreksi / hTangki) : 0.62) * TINGGI;
  const meja = d.kapal ? 0 : jepit(((isNum(d.meja) ? d.meja : 200) / hTangki) * TINGGI, 9, 24);
  const [cp, sp] = [Math.cos(putar), Math.sin(putar)];
  /** Titik denah [x, y] setinggi h → layar. y ke arah mata. */
  const T = ([x, y], h) => [CX + x * cp - y * sp, DASAR - h * CE + (x * sp + y * cp) * SE];
  const tulis = (p) => p.map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join('L');
  const bidang = (p, kelas, x = '') => `<path class="${kelas}" d="M${tulis(p)}Z"${x}/>`;
  const garis = (p, kelas) => `<path class="${kelas}" d="M${tulis(p)}"/>`;
  const datar = (denah, h, skala = 1) => denah.map(([x, y]) => T([x * skala, y * skala], h));

  // dinding: tiap ruas denah; dekat = menghadap mata, terang = menghadap cahaya dari kiri depan
  const denah = DENAH[d.kapal ? 'kapal' : 'darat'];
  const ruas = denah.map((a, i) => {
    const b = denah[(i + 1) % denah.length];
    const pj = Math.hypot(b[0] - a[0], b[1] - a[1]); let [nx, ny] = [(b[1] - a[1]) / pj, -(b[0] - a[0]) / pj];
    if (nx * (a[0] + b[0]) + ny * (a[1] + b[1]) < 0) { nx = -nx; ny = -ny; }
    const kanan = nx * cp - ny * sp; const muka = nx * sp + ny * cp;
    return { a, b, dekat: muka > 0, t: Math.round(jepit(0.5 + muka * 0.3 - kanan * 0.45, 0, 1) * 100) };
  });
  const dinding = (r, h1, h2, kelas) => bidang([T(r.a, h1), T(r.b, h1), T(r.b, h2), T(r.a, h2)], kelas, ` style="--t:${r.t}%"`);
  const depan = ruas.filter((r) => r.dekat); const belakang = ruas.filter((r) => !r.dekat);
  const sabuk = (h) => depan.map((r) => garis([T(r.a, h), T(r.b, h)], 'vz-ring')).join('');
  // sambungan pelat tegak berselang-seling, supaya putarannya terlihat
  const tegak = d.kapal ? depan.flatMap((r) => [0.25, 0.5, 0.75].map((f) => { const p = [r.a[0] + (r.b[0] - r.a[0]) * f, r.a[1] + (r.b[1] - r.a[1]) * f]; return garis([T(p, 0), T(p, TINGGI)], 'vz-ring'); })).join('')
    : ruas.map((r, i) => (r.dekat && i % 5 === 0 ? [0, 1, 2, 3].filter((n) => (n + i / 5) % 2 === 0).map((n) => garis([T(r.a, (n * TINGGI) / 4), T(r.a, ((n + 1) * TINGGI) / 4)], 'vz-ring')).join('') : '')).join('');

  // lubang ukur, pita ukur, dan titik suhu ikut berputar bersama tangkinya
  const lubang = d.kapal ? [46, 0] : [34, 26]; const termo = d.kapal ? [-34, 0] : [-32, 8];
  const atap = d.kapal ? 0 : 17; // atap kerucut; geladak kapal rata
  const hLubang = TINGGI + (d.kapal ? 0 : atap * (1 - Math.hypot(...lubang) / 76));
  const P = (h) => T(lubang, h); const [px] = P(0);
  const titikSuhu = [0.85, 0.5, 0.15].map((f, i) => { const [x, y] = T(termo, isi * f); const v = d.suhu?.[i]; return `<g class="vz-temp"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"/><text x="${(x + 6).toFixed(1)}" y="${(y + 4).toFixed(1)}"${isNum(v) ? ' data-tetap' : ''}>${isNum(v) ? `${fmtRaw(v)}°` : ['atas', 'tengah', 'bawah'][i]}</text></g>`; }).join('');

  const pucuk = T([0, 0], TINGGI + atap);
  const htmlAtap = d.kapal ? bidang(datar(denah, TINGGI), 'vz-atap', ' style="--t:70%"')
    : ruas.map((r) => bidang([T(r.a, TINGGI), T(r.b, TINGGI), pucuk], 'vz-atap', ` style="--t:${r.t}%"`)).join('') + ruas.filter((_, i) => i % 5 === 0).map((r) => garis([T(r.a, TINGGI), pucuk], 'vz-ring')).join('');
  const pagar = (l) => l.map((r, i) => garis([T(r.a, TINGGI + 9), T(r.b, TINGGI + 9)], 'vz-pagar') + (i % 2 ? '' : garis([T(r.a, TINGGI), T(r.a, TINGGI + 9)], 'vz-pagar'))).join('');
  // tangga melingkar di luar dinding; bagian di balik tangki tidak digambar
  let tangga = '';
  if (!d.kapal) {
    const L = 26; const di = (i, r, h) => { const s = -1.2 + (i / L) * 1.15; return { p: T([Math.sin(s) * r, Math.cos(s) * r], (i / L) * TINGGI + h), dekat: Math.sin(s) * sp + Math.cos(s) * cp > -0.12 }; };
    for (let i = 0; i < L; i++) {
      const [a, b, c, e] = [di(i, 77, 0), di(i + 1, 77, 0), di(i, 86, 0), di(i + 1, 86, 0)];
      if (a.dekat && b.dekat) tangga += bidang([a.p, b.p, e.p, c.p], 'vz-anak') + garis([di(i, 86, 9).p, di(i + 1, 86, 9).p], 'vz-pagar') + (i % 3 ? '' : garis([c.p, di(i, 86, 9).p], 'vz-pagar'));
    }
  }
  const mulut = [0, 7].map((h) => Array.from({ length: 12 }, (_, i) => T([lubang[0] + Math.sin(i * 0.5236) * 8, lubang[1] + Math.cos(i * 0.5236) * 8], hLubang + h)));

  // garis ukur di kanan gambar, setinggi titik-titik pada pita ukurnya
  const [yAtas, yMeja, yDasar] = [isi, meja, 0].map((h) => P(h)[1]);
  const bantu = (y, x2) => `<path class="vz-guide" d="M${(px + 6).toFixed(1)} ${y.toFixed(1)}H${x2}"/>`;
  const ukur = (x, y1, y2, k) => `<path class="vz-dim vz-dim-${k}" d="M${x} ${y1.toFixed(1)}V${y2.toFixed(1)}M${x - 4} ${y1.toFixed(1)}h8M${x - 4} ${y2.toFixed(1)}h8"/>`;
  const label = (x, y, k, nama, nilai, jangkar = 'start') => `<text class="vz-lbl vz-lbl-${k}" x="${x}" y="${y.toFixed(1)}" text-anchor="${jangkar}">${nama}</text>${nilai ? `<text class="vz-lbl vz-angka vz-lbl-${k}" x="${x}" y="${(y + 14).toFixed(1)}" text-anchor="${jangkar}" data-tetap>${nilai}</text>` : ''}`;
  const tengah = (yAtas + yMeja) / 2;
  const nilai = (v, satuan, des = 0) => (isNum(v) ? `${fmt(v, des)} ${satuan}` : '');

  return `<svg class="viz-tank" viewBox="0 22 320 256" role="img" aria-label="Gambar tangki mengikuti isian">
  ${bidang(datar(denah, -4, 1.13), 'vz-alas')}
  ${belakang.map((r) => dinding(r, 0, TINGGI, 'vz-dalam')).join('')}${bidang(datar(denah, 0), 'vz-lantai')}
  ${depan.map((r) => dinding(r, 0, isi, 'vz-cair')).join('')}${bidang(datar(denah, isi), 'vz-muka')}
  ${depan.map((r) => dinding(r, isi, TINGGI, 'vz-kaca')).join('')}${sabuk(0)}${[1, 2, 3].map((n) => sabuk((n * TINGGI) / 4)).join('')}${tegak}
  ${d.kapal ? '' : `<rect class="vz-plate" x="${(px - 15).toFixed(1)}" y="${yMeja.toFixed(1)}" width="30" height="4" rx="1"/><path class="vz-leg" d="M${px - 11} ${yMeja + 4}V${yDasar}M${px + 11} ${yMeja + 4}V${yDasar}"/>`}
  ${titikSuhu}
  ${pagar(belakang)}${htmlAtap}${pagar(depan)}${tangga}
  <path class="vz-tape" d="M${px} ${P(hLubang + 7)[1]}V${yMeja - 6}"/><path class="vz-basah" d="M${px} ${yAtas}V${yMeja - 6}"/><path class="vz-bob" d="M${px - 4} ${yMeja - 9}h8l-4 9z"/>
  ${bidang(mulut[0], 'vz-hatch')}${bidang(mulut[1], 'vz-hatch atas')}<path class="vz-cut" d="M${px - 9} ${yAtas}h18"/>
  ${bantu(yAtas, 308)}${meja ? bantu(yMeja, 222) : ''}${bantu(yDasar, 308)}
  ${ukur(216, yAtas, yMeja, 'a')}${meja ? ukur(216, yMeja, yDasar, 'b') : ''}${ukur(304, yAtas, yDasar, 'c')}
  ${label(224, tengah - 2, 'a', 'Bacaan', nilai(d.tinggiRata, 'mm'))}
  ${meja ? label(224, yDasar + 15, 'b', 'Meja ukur', nilai(d.meja, 'mm')) : ''}${d.kapal && d.koreksi ? label(224, tengah + 30, 'b', 'Koreksi trim', nilai(d.koreksi, 'mm')) : ''}
  ${label(308, yAtas - 20, 'c', 'Tinggi terkoreksi', ada ? nilai(d.terkoreksi / 1000, 'm', 3) : '', 'end')}
</svg>`;
}

/** Kalimat di bawah gambar tangki. */
export const ketTangki = (d) => `<small>${isNum(d.terkoreksi) && d.terkoreksi > 0 ? 'Gambar sesuai isian Anda. Geser untuk memutar.' : 'Gambar contoh. Isi tinggi cairan, gambarnya ikut berubah. Geser untuk memutar.'}</small>`;

// ------------------------------------------------------------------ contoh membaca tabel kalibrasi
export const nomorIsian = (n) => `<i class="il-no" data-tetap>${n}</i>`;
/**
 * Contoh tabel dengan angka tetap (tinggi terkoreksi 12,546 m, sama dengan contoh perhitungan di Panduan).
 * @param {string} metode 'interpolasi' | 'fraksi'
 */
export function htmlTabelKalibrasi(metode) {
  const fraksi = metode === 'fraksi'; const no = nomorIsian;
  const br = (kiri, kanan, n) => `<tr${n ? ' class="baca"' : ''}><td>${kiri}</td><td${n ? ' class="ambil"' : ''}>${kanan}${n ? no(n) : ''}</td></tr>`;
  const titik = '<tr class="lewat"><td>⋮</td><td></td></tr>';
  const tabel = (judul, k1, s1, baris) => `<table class="il-tabel"><caption>${judul}</caption><thead><tr><th><span>${k1}</span><small data-tetap>${s1}</small></th><th><span>Volume</span><small data-tetap>L</small></th></tr></thead><tbody data-tetap>${titik}${baris}${titik}</tbody></table>`;
  const cm = tabel('Tabel kalibrasi', 'Tinggi', 'm', br('12,53', '3.592.216') + br('12,54', '3.595.150', 1) + br('12,55', '3.598.084', fraksi ? 0 : 2) + br('12,56', '3.601.018'));
  const mm = fraksi ? tabel('Tabel fraksi', 'Sisa', 'mm', br('5', '1.467') + br('6', '1.760', 2) + br('7', '2.054') + br('8', '2.347')) : '';
  return `<figure class="il il-kal"><figcaption class="il-atas">Contoh bila tinggi terkoreksi 12,546 m</figcaption>
    <div class="il-pecah" aria-hidden="true"><b data-tetap>12,54<em>6</em> m</b><i>→</i><span><small>baris cm</small><b data-tetap>12,54 m</b></span><i>+</i><span class="sisa"><small>sisa mm</small><b data-tetap>6 mm</b></span></div>
    <div class="il-dua${fraksi ? '' : ' satu'}">${cm}${mm}</div>
    <figcaption>${fraksi ? `<span>${no(1)} Volume di baris 12,54 m, ditambah ${no(2)} volume 6 mm dari tabel fraksi.</span><span class="il-hitung" data-tetap><b>3.595.150 + 1.760 = 3.596.910 L</b></span>`
    : `<span>${no(1)} V1 = baris 12,54 m. ${no(2)} V2 = baris tepat di bawahnya, 12,55 m.</span> <span>Sisa 6 mm dihitung di antara keduanya.</span><span class="il-hitung" data-tetap><b>3.595.150 + 6/10 × (3.598.084 − 3.595.150) = 3.596.910,4 L</b></span>`}</figcaption></figure>`;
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
