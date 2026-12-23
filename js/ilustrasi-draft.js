// Ilustrasi draft survey: kapal 3D yang mengikuti bacaan draft (kalkulator), letak angka draft terhadap garis tegak lurus,
// dan contoh tabel hidrostatik. Dipakai fitur-draft.js dan panduan.js. Hanya menggambar; rumusnya di draft.js.
import { fmt, isNum } from './util.js';
import { nomorIsian as no } from './viz.js';
import { htmlSimAir } from './simulasi-draft.js';
export { pasangSimAir } from './simulasi-draft.js';
export { nomorIsian, pasangPutar } from './viz.js';

// ------------------------------------------------------------------ kapal 3D
// Sumbu: x ke haluan, y ke kanan kapal, z ke atas. Penampang dari buritan ke haluan: [x, setengah lebar geladak, setengah lebar dasar, z dasar, z geladak].
const GADING = [[-5, 0.86, 0.4, 0.75, 1.95], [-4.4, 1.02, 0.78, 0.15, 1.9], [-3.3, 1.08, 1, 0, 1.9], [3, 1.08, 1, 0, 1.9], [4, 0.88, 0.66, 0, 1.96], [4.75, 0.42, 0.2, 0.05, 2.08], [5.2, 0.04, 0.03, 0.4, 2.18]];
const TITIK = [['haluan', 4.15, 0.84], ['tengah', 0, 1.08], ['buritan', -4.4, 1.02]];
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
const kotak = (x1, x2, y, z1, z2) => { // rumah geladak dan tutup palka
  const p = (x, s, z) => [x, s * y, z];
  return [[p(x1, -1, z2), p(x2, -1, z2), p(x2, 1, z2), p(x1, 1, z2)], [p(x1, 1, z1), p(x2, 1, z1), p(x2, 1, z2), p(x1, 1, z2)], [p(x1, -1, z1), p(x2, -1, z1), p(x2, -1, z2), p(x1, -1, z2)],
    [p(x1, -1, z1), p(x1, 1, z1), p(x1, 1, z2), p(x1, -1, z2)], [p(x2, -1, z1), p(x2, 1, z1), p(x2, 1, z2), p(x2, -1, z2)]];
};

/**
 * Kapal terapung miring sesuai bacaan. Kemiringannya dilebihkan agar beda beberapa sentimeter terlihat.
 * @param {object} k bacaan draft (angka; boleh ada yang kosong)
 * @param {{ lbp?: number, putar?: number, aktif?: string, patah?: string[] }} o putar = sudut pandang (radian), aktif = isian yang sedang diketik
 */
export function svgKapal3d(k, { lbp, putar = 0.5, aktif = '', patah = [] } = {}) {
  const L = lbp > 0 ? lbp : 180;
  const rata = (x) => { const v = [k[`${x}Ki`], k[`${x}Ka`]].filter(isNum); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
  const [h, t, b] = ['haluan', 'tengah', 'buritan'].map(rata);
  const semua = [h, t, b].filter(isNum);
  const f = semua.length ? jepit(semua.reduce((a, x) => a + x, 0) / semua.length / (L * 0.075), 0.16, 0.86) : 0.45;
  const zAir = f * 1.9;
  const bedaSisi = ['haluan', 'tengah', 'buritan'].map((x) => k[`${x}Ka`] - k[`${x}Ki`]).filter(isNum);
  const oleng = patah.length || !bedaSisi.length ? 0 : jepit((bedaSisi.reduce((a, x) => a + x, 0) / bedaSisi.length / (L / 6.5)) * 9, -0.24, 0.24);
  const anggukan = isNum(h) && isNum(b) ? jepit(((b - h) / L) * 7, -0.1, 0.1) : 0;
  const [co, so, ca, sa, cp, sp] = [Math.cos(oleng), Math.sin(oleng), Math.cos(anggukan), Math.sin(anggukan), Math.cos(putar), Math.sin(putar)];
  const E = 0.42; const [ce, se] = [Math.cos(E), Math.sin(E)];
  /** Titik kapal → ruang laut: [kanan layar, mendekat ke mata, tinggi dari permukaan air]. */
  const laut = ([x, y, z]) => [x * cp - y * sp, x * sp + y * cp, z];
  const ruang = ([x, y, z0]) => {
    const z = z0 - zAir;
    const y1 = y * co + z * so; const z1 = z * co - y * so;
    return laut([x * ca - z1 * sa, y1, z1 * ca + x * sa]);
  };
  const S = 29; const X = (p) => 180 + p[0] * S; const Y = (p) => 122 - (p[2] * ce - p[1] * se) * S;
  const jalur = (p) => `M${p.map((v) => `${X(v).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}Z`;
  const potong = (p, atas) => { // bagian di atas atau di bawah permukaan air
    const out = [];
    p.forEach((a, i) => {
      const c = p[(i + 1) % p.length]; const da = atas ? a[2] : -a[2]; const dc = atas ? c[2] : -c[2];
      if (da >= 0) out.push(a);
      if (da * dc < 0) { const s = da / (da - dc); out.push(a.map((v, n) => v + (c[n] - v) * s)); }
    });
    return out;
  };
  const pusat = (p) => p[0].map((_, n) => p.reduce((a, v) => a + v[n], 0) / p.length);
  const tampak = (p, inti) => { // bidang yang menghadap mata; terang = seberapa menghadap cahaya
    const [u, v] = [1, p.length - 1].map((i) => p[i].map((x, n) => x - p[0][n]));
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const c = pusat(p);
    if (m.reduce((a, x, n) => a + x * (c[n] - inti[n]), 0) < 0) m = m.map((x) => -x);
    const pj = Math.hypot(...m) || 1;
    return { ya: m[1] * ce + m[2] * se > 0, terang: jepit((m[2] * 0.75 + m[1] * 0.45 - m[0] * 0.3) / pj, 0, 1) };
  };

  // lambung: sisi kanan, sisi kiri, dan buritan
  const sisi = [];
  for (const s of [1, -1]) for (let i = 0; i < GADING.length - 1; i++) {
    const [a, c] = [GADING[i], GADING[i + 1]];
    sisi.push(Object.assign([[a[0], s * a[1], a[4]], [c[0], s * c[1], c[4]], [c[0], s * c[2], c[3]], [a[0], s * a[2], a[3]]].map(ruang), { depan: i >= GADING.length - 3 }));
  }
  const e0 = GADING[0];
  sisi.push([[e0[0], -e0[1], e0[4]], [e0[0], e0[1], e0[4]], [e0[0], e0[2], e0[3]], [e0[0], -e0[2], e0[3]]].map(ruang));
  const inti = ruang([0, 0, 0.95]);
  const lihat = sisi.map((p) => ({ p, depan: p.depan, ...tampak(p, inti) })).filter((x) => x.ya);
  const gambar = (x, atas) => { const p = potong(x.p, atas); return p.length > 2 ? `<path class="${atas ? `k3-atas${x.depan ? ' depan' : ''}` : 'k3-bawah'}" d="${jalur(p)}"${atas ? ` style="--t:${Math.round(x.terang * 55)}%"` : ''}/>` : ''; };
  const garis = lihat.map((x) => { const p = potong(x.p, false).filter((v) => Math.abs(v[2]) < 1e-6); return p.length === 2 ? `<path class="k3-garis" d="M${p.map((v) => `${X(v).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}"/>` : ''; }).join('');
  const geladak = [...GADING.map((g) => ruang([g[0], g[1], g[4]])), ...[...GADING].reverse().map((g) => ruang([g[0], -g[1], g[4]]))];
  const bangunan = [[...Array(5).keys()].map((i) => kotak(-2.95 + i * 1.32, -1.9 + i * 1.32, 0.68, 1.9, 2.08)), [kotak(-4.55, -3.55, 0.82, 1.9, 2.85), kotak(-4.3, -3.75, 0.95, 2.85, 3.1), kotak(-4.95, -4.6, 0.24, 1.9, 3.55)]].flat()
    .map((b0) => { const b1 = b0.map((p) => p.map(ruang)); const c = pusat(b1.flat()); return { b1, c }; }).sort((x, y) => x.c[1] - y.c[1]);
  const htmlBangunan = bangunan.map(({ b1, c }) => b1.map((p) => ({ p, ...tampak(p, c) })).filter((x) => x.ya).map((x) => `<path class="k3-geladak-isi" d="${jalur(x.p)}" style="--t:${Math.round(x.terang * 60)}%"/>`).join('')).join('');
  const airLaut = [[-6.4, -3.3, 0], [6.4, -3.3, 0], [6.4, 3.3, 0], [-6.4, 3.3, 0]].map(laut);

  // enam angka draft: sisi yang dekat mata ditulis di bawah gambar, sisi jauh di atasnya
  const dekat = cp >= 0 ? 'Ka' : 'Ki';
  const label = ['Ka', 'Ki'].map((sisi2) => {
    const s = sisi2 === 'Ka' ? 1 : -1; const bawah = sisi2 === dekat;
    const list = TITIK.map(([n, x, w]) => { const p = ruang([x, s * w, bawah ? zAir : 1.95]); return { n, x: X(p), y: Y(p) }; }).sort((a, c) => a.x - c.x);
    list.forEach((o, i) => { o.lx = jepit(180 + (i - 1) * 118, 0, 360); });
    return list.map(({ n, x, y, lx }) => {
      const id = n + sisi2; const v = k[id]; const lawan = k[n + (sisi2 === 'Ka' ? 'Ki' : 'Ka')];
      const kelas = [aktif === id && 'aktif', patah.includes(n) && 'salah', isNum(v) && isNum(lawan) && v - lawan > 0.0049 && 'dalam'].filter(Boolean).join(' ');
      const ly = bawah ? 214 : -48;
      return `<g class="k3-label ${kelas}"><path d="M${x.toFixed(1)} ${y.toFixed(1)}L${lx} ${bawah ? ly - 12 : ly + 22}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"/>
        <text x="${lx}" y="${ly}">${n[0].toUpperCase()}${n.slice(1)} ${sisi2 === 'Ka' ? 'kanan' : 'kiri'}</text><text class="k3-nilai" x="${lx}" y="${ly + 16}" data-tetap>${kelas.includes('dalam') ? '▼ ' : ''}${isNum(v) ? `${fmt(v, 2)} m` : '–'}</text></g>`;
    }).join('');
  }).join('');
  // satu panah besar di ujung yang lebih dalam; sisi yang lebih dalam cukup diberi ▼ di angkanya
  let panah = '';
  if (isNum(h) && isNum(b) && Math.abs(b - h) >= 0.005) {
    const p = ruang([b > h ? -5 : 5.2, 0, 1.95]); const px = jepit(X(p) + (X(p) < 180 ? -20 : 20), 14, 346); const py = Y(p);
    panah = `<path class="k3-panah" d="M${px - 4} ${py + 2}h8v26h7l-11 14l-11 -14h7z"/>`;
  }
  // penanda arah: panah di permukaan air di kedua ujung, tulisan DEPAN dan BELAKANG, haluan berwarna merah, cerobong dan anjungan di buritan
  const rataAir = (l) => jalur(l.map(([x, y]) => laut([x, y, 0])));
  const arah = `<path class="k3-arah" d="${rataAir([[5.35, -0.25], [5.85, -0.25], [5.85, -0.6], [6.35, 0], [5.85, 0.6], [5.85, 0.25], [5.35, 0.25]])}"/>`;
  const papan = [[5.2, 2.18, 'DEPAN', 'haluan', 'depan'], [-4.7, 3.7, 'BELAKANG', 'buritan', 'belakang']].map(([x, z, besar, kecil, kelas]) => {
    const p = ruang([x, 0, z]); const px = jepit(X(p), 38, 322); const py = Math.max(6, Y(p) - 13);
    return `<g class="k3-papan ${kelas}"><path d="M${X(p).toFixed(1)} ${Y(p).toFixed(1)}V${(py - 4).toFixed(1)}"/><rect x="${(px - 36).toFixed(1)}" y="${(py - 26).toFixed(1)}" width="72" height="28" rx="8"/><text x="${px.toFixed(1)}" y="${(py - 14).toFixed(1)}">${besar}</text><text class="k3-kecil" x="${px.toFixed(1)}" y="${(py - 3).toFixed(1)}">${kecil}</text></g>`;
  }).join('');
  return `<svg viewBox="0 -64 360 304" role="img" aria-label="Gambar kapal mengikuti bacaan draft"><path class="k3-laut" d="${jalur(airLaut)}"/>${arah}${lihat.map((x) => gambar(x, false)).join('')}<path class="k3-laut tipis" d="${jalur(airLaut)}"/>
    ${lihat.map((x) => gambar(x, true)).join('')}${garis}<path class="k3-geladak" d="${jalur(geladak)}"/>${htmlBangunan}${panah}${papan}${label}</svg>`;
}

/** Kalimat di bawah gambar: miring ke sisi mana dan ujung mana yang lebih dalam. */
export function ketMiring(k) {
  const beda = ['haluan', 'tengah', 'buritan'].map((x) => k[`${x}Ka`] - k[`${x}Ki`]);
  if (!beda.every(isNum)) return [];
  const s = beda.reduce((a, x) => a + x, 0) / 3; const cm = Math.round(Math.abs(s) * 100);
  const trim = (k.buritanKi + k.buritanKa - k.haluanKi - k.haluanKa) / 2;
  return [cm ? `▼ Kapal miring ke ${s > 0 ? 'kanan' : 'kiri'} ${cm} cm` : 'Kiri dan kanan rata', Math.abs(trim) < 0.005 ? 'Haluan (depan) dan buritan (belakang) sama dalam' : `▼ ${trim > 0 ? 'Buritan (belakang)' : 'Haluan (depan)'} lebih dalam ${fmt(Math.abs(trim), 2)} m`];
}

// ------------------------------------------------------------------ arti draft dan cara membaca angkanya
/** Kiri: draft = dari dasar kapal sampai permukaan air. Kanan: angka di lambung dari dekat, permukaan air di 3,45 m. */
export const htmlBacaSarat = () => {
  const y = (v) => 118 - (v - 3.45) * 230; // 10 cm = 23 satuan, setinggi satu angka
  const angka = [[3.2, '2'], [3.4, '4'], [3.6, '6'], [3.8, '8']].map(([v, t]) => `<text class="il-cat" x="172" y="${y(v).toFixed(1)}">${t}</text>`).join('');
  const tunjuk = (v, teks, nilai, kelas = '') => `<path class="il-tunjuk ${kelas}" d="M186 ${y(v).toFixed(1)}H222"/><text class="il-ket ${kelas}" x="226" y="${(y(v) - 2).toFixed(1)}">${teks}</text><text class="il-ket nilai ${kelas}" x="226" y="${(y(v) + 13).toFixed(1)}" data-tetap>${nilai}</text>`;
  return `<figure class="il"><svg viewBox="0 0 340 214" role="img" aria-label="Arti draft dan cara membaca angkanya di lambung"><path class="il-lambung" d="M22 46H110V128Q110 146 92 146H40Q22 146 22 128Z"/><path class="il-lambung il-dek" d="M44 28H88V46H44Z"/><path class="il-air" d="M0 88H132V166H0Z"/>
    <path class="il-sarat" d="M66 90V144M60 98l6-8 6 8M60 136l6 8 6-8"/><text class="il-ket putih" x="74" y="122">draft</text><text x="66" y="162">dasar kapal</text><text x="66" y="207">Kapal dilihat dari depan</text>
    <path class="il-lambung" d="M146 8H200V190H146Z"/>${angka}<path class="il-air" d="M140 118q8-5 16 0t16 0 16 0 16 0V190H140Z"/><path class="il-permukaan" d="M140 118q8-5 16 0t16 0 16 0 16 0"/>
    ${tunjuk(3.6, 'bawah angka 6', '3,60 m')}${tunjuk(3.45, 'permukaan air', '3,45 m', 'kena')}${tunjuk(3.2, 'bawah angka 2', '3,20 m')}<text x="236" y="207">Angka di lambung, dari dekat</text></svg>
    <figcaption>Tepi <b>bawah</b> tiap angka menunjukkan nilainya, dan tinggi satu angka 10 cm. Di contoh ini air tepat di tengah angka 4 pada meter ke-3, jadi draft kapalnya <b>3,45 m</b>.</figcaption></figure>${htmlSimAir()}`;
};

// ------------------------------------------------------------------ angka draft dan garis tegak lurus
/** Angka draft haluan, tengah, dan buritan terhadap FP, tengah kapal, dan AP, beserta contoh barisnya di buku stabilitas. */
export const htmlJarakSarat = () => {
  const ukur = (n, tegak, angka) => `<path class="il-ukur" d="M${tegak} 104H${angka}"/><circle class="il-bulat" cx="${(tegak + angka) / 2}" cy="104" r="8.500"/><text class="il-nomor" x="${(tegak + angka) / 2}" y="108" data-tetap>${n}</text>`;
  const tegak = (x, l) => `<path class="il-tegak" d="M${x} 14V122"/><text x="${x}" y="11" data-tetap>${l}</text>`;
  const sarat = (x) => `<path class="il-angka" d="M${x} 50V84M${x - 4} 54h8M${x - 4} 62h8M${x - 4} 70h8M${x - 4} 78h8"/>`;
  return `<figure class="il"><svg viewBox="0 0 340 138" role="img" aria-label="Jarak angka draft ke titik ukur kapal"><path class="il-lambung" d="M14 40h26V22h30v18h232l20 0q-4 26-20 46H46q-6-14-24-18z"/><path class="il-air" d="M0 60H340V94H0z"/>
    ${tegak(30, 'AP')}${tegak(168, 'Midship')}${tegak(306, 'FP')}${sarat(76)}${sarat(142)}${sarat(270)}${ukur(3, 30, 76)}${ukur(2, 168, 142)}${ukur(1, 306, 270)}
    <text x="58" y="134">Buritan (belakang)</text><text x="160" y="134">Tengah</text><text x="284" y="134">Haluan (depan)</text></svg>
    <figcaption>Garis putus-putus = titik ukur kapal (AP, tengah, FP). Garis merah = tempat angka draft dicat. Isi jarak di antara keduanya.</figcaption></figure>
  <figure class="il"><div class="tabel-geser"><table class="il-tabel"><caption>Contoh di buku stabilitas, biasanya di halaman "Draft marks"</caption><thead data-tetap><tr><th>Draft marks</th><th>Distance</th><th></th></tr></thead>
    <tbody data-tetap><tr><td>Fore</td><td class="ambil">1.20 m aft of FP</td><td>${no(1)}</td></tr><tr><td>Midship</td><td class="ambil">0.50 m aft of midship</td><td>${no(2)}</td></tr><tr><td>Aft</td><td class="ambil">6.80 m fwd of AP</td><td>${no(3)}</td></tr></tbody></table></div>
    <figcaption>Dari contoh ini, isi haluan 1,20, tengah 0,50, dan buritan 6,80. Bila halamannya tidak ada, biarkan kosong.</figcaption></figure>`;
};

// ------------------------------------------------------------------ tabel hidrostatik
/** Contoh tabel dengan angka tetap; qm = quarter mean pengguna, disebut di kalimatnya bila sudah ada. */
export const htmlTabelHidro = (qm) => {
  const br = (s, d, t, mtc, l, x = '') => `<tr${x === 'baca' ? ' class="baca"' : ''}><td>${s}</td><td${x === 'baca' ? ' class="ambil"' : ''}>${d}${x === 'baca' ? no(1) : ''}</td><td${x === 'baca' ? ' class="ambil"' : ''}>${t}${x === 'baca' ? no(2) : ''}</td><td${x === 'mtc' ? ' class="ambil dua"' : ''}>${mtc}${x === 'mtc' ? no(4) : ''}</td><td${x === 'baca' ? ' class="ambil"' : ''}>${l}${x === 'baca' ? no(3) : ''}</td></tr>`;
  const titik = '<tr class="lewat"><td>⋮</td><td></td><td></td><td></td><td></td></tr>';
  return `<figure class="il"><div class="tabel-geser"><table class="il-tabel"><caption>Contoh bila quarter mean 4,00 m</caption><thead data-tetap><tr><th>Draft<small>m</small></th><th>Displ.<small>t</small></th><th>TPC<small>t/cm</small></th><th>MTC<small>t·m</small></th><th>LCF<small>m</small></th></tr></thead>
    <tbody data-tetap>${br('3,50', '16.120', '47,9', '431,2', '-4,2', 'mtc')}${titik}${br('4,00', '18.540', '48,3', '436,0', '-4,0', 'baca')}${titik}${br('4,50', '20.980', '48,8', '440,7', '-3,7', 'mtc')}</tbody></table></div>
    <figcaption>${isNum(qm) ? `<b>Quarter mean Anda <span data-tetap>${fmt(qm, 2)} m</span>.</b> <span>Displacement, TPC, dan LCF dibaca di baris <b data-tetap>${fmt(qm, 2)}</b>.</span> <span>MTC dibaca di baris <b data-tetap>${fmt(qm + 0.5, 2)}</b> dan <b data-tetap>${fmt(qm - 0.5, 2)}</b>, lalu dikurangkan.</span>`
    : 'Displacement, TPC, dan LCF dibaca di baris quarter mean. MTC dibaca 50 cm di atas dan 50 cm di bawahnya, lalu dikurangkan.'}
      <span class="il-hitung"><span>Selisih MTC di contoh</span>: <b data-tetap>440,7 − 431,2 = 9,5</b></span></figcaption></figure>`;
};
