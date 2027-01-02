// Ilustrasi draft survey: kapal 3D yang mengikuti bacaan draft (kalkulator), letak angka draft terhadap garis tegak lurus,
// dan contoh tabel hidrostatik. Dipakai fitur-draft.js dan panduan.js. Hanya menggambar; rumusnya di draft.js.
import { fmt, isNum } from './util.js';
import { nomorIsian as no } from './viz.js';
import { htmlSimAir } from './simulasi-draft.js';
import { I } from './ikon.js';
import { suratIkutBeta } from './beta-tanda.js';
import { EMAIL_MASUKAN } from './kebijakan.js';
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
  // tinggi lambung diperkirakan dari panjangnya, sama seperti gambar di laporan (keadaanKapal di gambar-laporan.js)
  const f = semua.length ? jepit(semua.reduce((a, x) => a + x, 0) / semua.length / (L * 0.0885), 0.16, 0.8) : 0.45;
  const zAir = f * 1.9;
  const bedaSisi = ['haluan', 'tengah', 'buritan'].map((x) => k[`${x}Ka`] - k[`${x}Ki`]).filter(isNum);
  const oleng0 = patah.length || !bedaSisi.length ? 0 : jepit((bedaSisi.reduce((a, x) => a + x, 0) / bedaSisi.length / (L / 6.5)) * 9, -0.24, 0.24);
  const anggukan0 = isNum(h) && isNum(b) ? jepit(((b - h) / L) * 7, -0.1, 0.1) : 0;
  // kemiringannya dilebihkan, jadi dibatasi sisa lambung di atas air: geladak tidak boleh tampak tenggelam padahal draftnya wajar
  const muat = Math.min(1, (1.9 - zAir - 0.16) / (Math.abs(anggukan0) * 5 + Math.abs(oleng0) * 1.08 || 1));
  const [oleng, anggukan] = [oleng0 * muat, anggukan0 * muat];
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
  const gambar = (x, atas) => { const p = potong(x.p, atas); return p.length > 2 ? `<path class="${atas ? `k3-atas${x.depan ? ' depan' : ''}` : 'k3-bawah'}" d="${jalur(p)}"${atas ? ` data-css="--t:${Math.round(x.terang * 55)}%"` : ''}/>` : ''; };
  const garis = lihat.map((x) => { const p = potong(x.p, false).filter((v) => Math.abs(v[2]) < 1e-6); return p.length === 2 ? `<path class="k3-garis" d="M${p.map((v) => `${X(v).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}"/>` : ''; }).join('');
  const geladak = [...GADING.map((g) => ruang([g[0], g[1], g[4]])), ...[...GADING].reverse().map((g) => ruang([g[0], -g[1], g[4]]))];
  const bangunan = [[...Array(5).keys()].map((i) => kotak(-2.95 + i * 1.32, -1.9 + i * 1.32, 0.68, 1.9, 2.08)), [kotak(-4.55, -3.55, 0.82, 1.9, 2.85), kotak(-4.3, -3.75, 0.95, 2.85, 3.1), kotak(-4.95, -4.6, 0.24, 1.9, 3.55)]].flat()
    .map((b0) => { const b1 = b0.map((p) => p.map(ruang)); const c = pusat(b1.flat()); return { b1, c }; }).sort((x, y) => x.c[1] - y.c[1]);
  const htmlBangunan = bangunan.map(({ b1, c }) => b1.map((p) => ({ p, ...tampak(p, c) })).filter((x) => x.ya).map((x) => `<path class="k3-geladak-isi" d="${jalur(x.p)}" data-css="--t:${Math.round(x.terang * 60)}%"/>`).join('')).join('');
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
/** Arti draft: dari dasar kapal sampai permukaan air. Cara membaca angkanya ada di simulasi di bawahnya. */
export const htmlBacaSarat = () => `<figure class="il"><svg viewBox="0 0 340 164" role="img" aria-label="Arti draft: dari dasar kapal sampai permukaan air"><path class="il-lambung" d="M96 34H184V116Q184 134 166 134H114Q96 134 96 116Z"/><path class="il-lambung il-dek" d="M118 14H162V34H118Z"/><path class="il-air" d="M30 76H218V164H30Z"/>
    <path class="il-sarat" d="M140 78V132M134 86l6-8 6 8M134 124l6 8 6-8"/><text class="il-ket putih" x="148" y="110">draft</text>
    <path class="il-tunjuk" d="M184 76H232M168 134H232"/><text class="il-ket" x="237" y="80">permukaan air</text><text class="il-ket" x="237" y="138">dasar kapal</text></svg>
    <figcaption>Angkanya dicat di lambung. Tepi <b>bawah</b> tiap angka menunjukkan nilainya, dan tinggi satu angka 10 cm. Angka di bawah air tidak terlihat, jadi yang dibaca angka di atasnya.</figcaption></figure>${htmlSimAir()}`;

// ------------------------------------------------------------------ angka draft dan garis tegak lurus
/**
 * Letak angka draft terhadap FP, tengah kapal, dan AP. v = { jarakH, jarakT, jarakB }: { n: jarak (boleh kosong), minus } dengan tanda seperti di rumus:
 * plus = haluan di belakang FP, tengah di belakang tengah kapal, buritan di depan AP. Buritan digambar di kiri, haluan di kanan.
 * v.lbp (boleh kosong) ditulis di garis ukur AP sampai FP.
 */
export const svgJarakSarat = (v) => {
  const satu = (no, k, tegak, geserPlus, geserMinus, nama, xNama) => {
    const { n, minus } = v[k]; const pas = n === 0;
    const geser = pas ? 0 : minus ? geserMinus : geserPlus; const x = tegak + geser;
    const pendek = Math.abs(geser) < 20; // jarak sempit di ujung lambung: nomornya di sisi dalam
    const xNo = pas ? tegak : pendek ? tegak + (tegak < 168 ? 19 : -19) : tegak + geser / 2;
    const garis = [];
    for (let y = 52; y < 112; y += 8) garis.push(`M${x - 5} ${y}h10`);
    return `<g data-pindah="${k}" data-x="${x}"><path class="il-angka" d="M${x} 48V112${garis.join('')}"/>${pas ? '' : `<path class="il-ukur" d="M${x} 120v10"/>`}</g>
      ${pas ? '' : `<path class="il-ukur" data-ulur="${k}" data-tegak="${tegak}" data-x="${geser}" d="M${tegak} 125H${x}"/>`}<g data-pindah="${k}No" data-x="${xNo}"><circle class="il-bulat" cx="${xNo}" cy="125" r="8.500"/><text class="il-nomor" x="${xNo}" y="129" data-tetap>${no}</text></g>
      <text x="${xNama}" y="155">${nama}</text>${isNum(n) ? `<text class="il-jarak" x="${xNama}" y="171" data-tetap>${pas ? '' : minus ? '−' : '+'}${fmt(n, 2)} m</text>` : ''}`;
  };
  const tegak = (x, l) => `<path class="il-tegak" d="M${x} 14V143"/><text x="${x}" y="11"${l === 'Tengah kapal' ? '' : ' data-tetap'}>${l}</text>`;
  // kemudi sampai ke dasar, dan FP digambar sedikit di belakang ujung haluan: angka draft di kedua sisi AP dan FP selalu di badan kapal yang penuh
  return `<svg viewBox="0 0 360 178" role="img" aria-label="Jarak angka draft ke titik ukur kapal"><path class="il-kemudi" d="M20 76h26v36H20zM50 90h4v18h-4z"/><path class="il-lambung il-dek" d="M50 30h30v14H50z"/><path class="il-lambung" d="M8 44H350L317 70Q313 74 317 76C328 71 345 78 345 94C345 107 330 112 312 112H60Q60 92 50 85L12 77z"/><path class="il-air" d="M0 70H360V116H0z"/>
    <path class="il-plimsoll" d="M160 70h16M162 70a6 6 0 1 0 12 0a6 6 0 1 0-12 0"/>${tegak(40, 'AP')}${tegak(168, 'Tengah kapal')}${tegak(296, 'FP')}
    ${satu(3, 'jarakB', 40, 44, -13, 'Buritan (belakang)', 58)}${satu(2, 'jarakT', 168, -30, 30, 'Tengah kapal', 168)}${satu(1, 'jarakH', 296, -46, 13, 'Haluan (depan)', 294)}${garisLbp(v.lbp)}</svg>`;
};
/** Gambar ulang di wadah; garis draft, garis ukur, dan nomornya bergeser dari letak sebelumnya bila arahnya berganti. */
export function tampilJarak(wadah, v) {
  const dulu = new Map([...wadah.querySelectorAll('[data-pindah], [data-ulur]')].map((e) => [e.dataset.pindah || `ulur-${e.dataset.ulur}`, +e.dataset.x]));
  wadah.innerHTML = svgJarakSarat(v);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const opsi = { duration: 380, easing: 'cubic-bezier(.3, .7, .2, 1)' };
  for (const e of wadah.querySelectorAll('[data-pindah], [data-ulur]')) {
    const { pindah, ulur, tegak } = e.dataset; const x = +e.dataset.x; const lama = dulu.get(pindah || `ulur-${ulur}`) ?? (ulur && dulu.size ? 0 : x);
    if (lama === x) continue;
    e.animate([{ transform: ulur ? `translateX(${tegak}px) scaleX(${lama / x}) translateX(${-tegak}px)` : `translateX(${lama - x}px)` },
      { transform: ulur ? `translateX(${tegak}px) scaleX(1) translateX(${-tegak}px)` : 'translateX(0)' }], opsi);
  }
}
const garisLbp = (n) => {
  const ada = n > 0; const w = ada ? 56 : 19; // setengah lebar tulisannya
  return `<path class="il-ukur" d="M44 22H${230 - w}M${230 + w} 22H292"/><path class="il-panah" d="M41 22l9-5v10zM295 22l-9-5v10z"/><text class="il-lbp" x="230" y="27" data-tetap>LBP${ada ? ` ${fmt(n, 2)} m` : ''}</text>`;
};
export const KET_JARAK = '<figcaption>Garis putus-putus = titik ukur kapal (AP, tengah, FP). Garis merah = tempat angka draft dicat. Isi jarak di antara keduanya.</figcaption>';
/** Kapal kecil di tombol pilihan LCF (asal = asalLcf di draft.js): garis ukur dari tengah kapal atau dari AP sampai segitiga LCF, dan arah plusnya. Segitiganya digeser aturLcf. */
export const svgLcf = (asal) => `<svg class="lcf" data-asal="${asal}" viewBox="0 0 144 41" aria-hidden="true"><path class="il-air" d="M0 15H144V41H0z"/><path class="il-lambung" d="M1 8h10V1h11v7h121l-12 18H13Q5 26 3 20z"/>
  ${asal === 'ap' ? '<text x="72" y="21">+ ke depan</text>' : asal === 'haluan' ? '<text x="37" y="21">− belakang</text><text x="102" y="21">+ depan</text>'
    : '<text x="37" y="21">+ belakang</text><text x="102" y="21">− depan</text>'}
  <path class="il-tegak" d="M${asal === 'ap' ? 10 : 72} 0V40"/><rect class="lcf-garis" x="0" y="35" width="1" height="3"/><path class="lcf-tumpu" d="M0 26.500l-8 13h16z"/></svg>`;
/** Bidang air dilihat dari atas, untuk pilihan bentuk lambung (haluan di kanan). */
export const svgLambung = (kotak) => `<svg class="lcf" viewBox="0 0 144 41" aria-hidden="true"><path class="il-air" d="M0 0H144V41H0z"/>
  <path class="il-lambung" d="${kotak ? 'M8 7H136V34H8z' : 'M14 11Q24 7 40 7H100Q122 8 137 20.500Q122 33 100 34H40Q24 34 14 30Q8 20.500 14 11z'}"/><path class="il-tegak" d="M72 2V39"/></svg>`;
/** Geser segitiga LCF; n = LCF dari tengah kapal (plus ke buritan = ke kiri). Tidak berskala. Belum ada angkanya: contoh yang samar, seperti angka contoh di kolomnya. */
export function aturLcf(wadah, n) {
  const v = isNum(n) ? n : -4; const x = 72 - (v ? Math.max(-46, Math.min(46, Math.sign(v) * (12 + Math.abs(v) * 4))) : 0);
  wadah.querySelectorAll('.lcf').forEach((s) => {
    const dari = s.dataset.asal === 'ap' ? 10 : 72;
    s.classList.toggle('contoh', !isNum(n));
    s.querySelector('.lcf-tumpu').style.transform = `translateX(${x}px)`;
    s.querySelector('.lcf-garis').style.transform = `translateX(${dari}px) scaleX(${x - dari})`;
  });
}
/** Cara mengenali titik ukur, dan contoh barisnya di buku stabilitas. */
export const htmlCariJarak = () => `<ul class="small ds-arti"><li><b>FP</b> (Forward Perpendicular): garis tegak di ujung depan kapal, tepat di garis air saat muatan penuh.</li><li><b>AP</b> (After Perpendicular): garis tegak di poros daun kemudi, di belakang kapal.</li><li><b>Tengah (midship)</b>: tepat di antara FP dan AP. Di lambung biasanya dekat lingkaran bergaris (tanda Plimsoll).</li></ul>
  <p class="small muted">FP dan AP tidak dicat di lambung, jadi jaraknya tidak bisa dikira-kira dari dermaga. Ambil dari buku stabilitas atau gambar kapal, atau tanyakan ke mualim.</p>
  <figure class="il"><div class="tabel-geser"><table class="il-tabel"><caption>Contoh di buku stabilitas, biasanya di halaman "Draft marks"</caption><thead><tr><th data-tetap>Draft marks</th><th data-tetap>Distance</th><th>Artinya</th></tr></thead>
    <tbody>${[['Fore', '1.20 m aft of FP', 'Di belakang FP'], ['Midship', '0.50 m aft of midship', 'Di belakang tengah'], ['Aft', '6.80 m fwd of AP', 'Di depan AP']].map(([x, d, arti], i) => `<tr><td class="no-dulu" data-tetap>${no(i + 1)}${x}</td><td class="ambil" data-tetap>${d}</td><td class="arti">${arti}</td></tr>`).join('')}</tbody></table></div>
    <figcaption><b>Aft</b> berarti ke arah belakang, <b>fwd</b> atau <b>forward</b> berarti ke arah depan. Bila di buku hanya ada tanda plus atau minus, baca keterangan di halaman itu, karena artinya bisa berbeda di tiap kapal.</figcaption></figure>`;
/** Untuk Panduan: gambar dengan angka contoh, lalu cara mencarinya. */
export const htmlJarakSarat = () => `<figure class="il">${svgJarakSarat({ jarakH: { n: 1.2 }, jarakT: { n: 0.5 }, jarakB: { n: 6.8 } })}${KET_JARAK}</figure>${htmlCariJarak()}`;

// ------------------------------------------------------------------ tabel hidrostatik
/** Contoh tabel dengan angka tetap; qm = draft rata-rata pengguna dan namanya (caraRata), disebut di kalimatnya bila sudah ada. */
export const htmlTabelHidro = (qm, nama = 'Quarter mean') => {
  const br = (s, d, t, mtc, l, x = '') => `<tr${x === 'baca' ? ' class="baca"' : ''}><td>${s}</td><td${x === 'baca' ? ' class="ambil"' : ''}>${d}${x === 'baca' ? no(1) : ''}</td><td${x === 'baca' ? ' class="ambil"' : ''}>${t}${x === 'baca' ? no(2) : ''}</td><td${x === 'mtc' ? ' class="ambil dua"' : ''}>${mtc}${x === 'mtc' ? no(4) : ''}</td><td${x === 'baca' ? ' class="ambil"' : ''}>${l}${x === 'baca' ? no(3) : ''}</td></tr>`;
  const titik = '<tr class="lewat"><td>⋮</td><td></td><td></td><td></td><td></td></tr>';
  return `<figure class="il"><div class="tabel-geser"><table class="il-tabel"><caption>Contoh bila ${nama.toLowerCase()} 4,00 m</caption><thead data-tetap><tr><th>Draft<small>m</small></th><th>Displ.<small>t</small></th><th>TPC<small>t/cm</small></th><th>MTC<small>t·m</small></th><th>LCF<small>m</small></th></tr></thead>
    <tbody data-tetap>${br('3,50', '16.120', '47,9', '431,2', '-4,2', 'mtc')}${titik}${br('4,00', '18.540', '48,3', '436,0', '-4,0', 'baca')}${titik}${br('4,50', '20.980', '48,8', '440,7', '-3,7', 'mtc')}</tbody></table></div>
    <figcaption>${isNum(qm) ? `<b>${nama} Anda <span data-tetap>${fmt(qm, 2)} m</span>.</b> <span>Displacement, TPC, dan LCF dibaca di baris <b data-tetap>${fmt(qm, 2)}</b>.</span> <span>MTC dibaca di baris <b data-tetap>${fmt(qm + 0.5, 2)}</b> dan <b data-tetap>${fmt(qm - 0.5, 2)}</b>, lalu dikurangkan.</span>`
    : `Displacement, TPC, dan LCF dibaca di baris ${nama.toLowerCase()}. MTC dibaca 50 cm di atas dan 50 cm di bawahnya, lalu dikurangkan.`}
      <span class="il-hitung"><span>Selisih MTC di contoh</span>: <b data-tetap>440,7 − 431,2 = 9,5</b></span></figcaption></figure>`;
};

// ------------------------------------------------------------------ tabel tangki kapal (angka rekaan)
/** Dua baris dan dua kolom trim yang mengapit bacaan disorot; hitungannya dijelaskan di Panduan, bagian Membaca tabel tangki kapal. */
export const htmlTabelTangkiKapal = () => {
  const br = (s, v, baca) => `<tr${baca ? ' class="baca"' : ''}><td>${s}</td>${v.map((x, i) => `<td${baca && i < 2 ? ' class="ambil"' : ''}>${x}</td>`).join('')}</tr>`;
  return `<figure class="il"><div class="tabel-geser"><table class="il-tabel"><caption>Contoh: sounding 1,23 m, trim 1,50 m ke buritan</caption><thead data-tetap><tr><th>Sounding<small>m</small></th><th>Trim −2,00<small>m³</small></th><th>Trim −1,00<small>m³</small></th><th>Trim 0,00<small>m³</small></th></tr></thead>
    <tbody data-tetap>${br('1,10', ['166,3', '170,5', '174,9'])}${br('1,20', ['182,4', '186,8', '191,3'], 1)}${br('1,30', ['198,6', '203,2', '207,7'], 1)}${br('1,40', ['215,0', '219,7', '224,3'])}</tbody></table></div>
    <figcaption>Angka yang dipakai ada di empat kotak berwarna: dua baris yang mengapit sounding dan dua kolom yang mengapit trim.</figcaption></figure>`;
};

/** Pintu ke DraftVision di dekat isian draft, hanya untuk beta tester. Hasilnya tidak mengisi draft. */
export const pintuVideo = (beta) => (beta ? `<a class="pintu-video" href="draftvision.html">${I.video}<b>Baca dari video</b><small
  data-tetap>DraftVision</small><em data-tetap>Beta</em><i aria-hidden="true">${I.chevron}</i></a>` : '');

/** Garis pemisah lalu kartu ajakan di bawah kalkulator (bukan bagian perhitungan): HP merekam angka draft, garis airnya naik turun. Isian yang belum disimpan tetap ada sebagai draf (fitur-draft.js titip), kecuali di mode coba: di sana dibuka di tab baru, karena memuat ulang membuang isian percobaan (sesi.js buangSisaCoba). */
export const htmlAjakVideo = (beta, tabBaru) => `<p class="batas-luar"><span>Di luar perhitungan</span></p>${kartuVideo(beta, tabBaru)}`;
/** Kartu penguji (beta): membuka halaman bacanya. Akun lain: gambar diam contoh hasil dari video buatan, lalu kirim video atau minta ikut menguji. */
export const kartuVideo = (beta, tabBaru) => (beta ? `<a class="card ajak-video" data-beta="1" href="draftvision.html">
  <svg viewBox="60 0 240 124" aria-hidden="true">
    <defs><linearGradient id="avLambung" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#0d4a94"/><stop offset=".5" stop-color="#b8433f"/></linearGradient></defs>
    <g><rect x="-660" width="1680" height="124" fill="url(#avLambung)"/>
      <g class="av-angka" data-tetap><text x="172" y="36">8</text><text x="172" y="57">6</text><text x="172" y="78">4</text><text x="172" y="99">2</text></g>
      <g class="av-ombak"><path fill="#0b4654" d="M-720 86q30-7 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0V170H-720z"/><path class="av-garis" d="M-720 86q30-7 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0"/></g></g>
    <path class="av-redup" fill-rule="evenodd" d="M-660 0h1680v124H-660zM109 14h142a9 9 0 0 1 9 9v78a9 9 0 0 1-9 9H109a9 9 0 0 1-9-9V23a9 9 0 0 1 9-9z"/>
    <rect class="av-hp" x="92" y="8" width="176" height="108" rx="15"/>
    <circle class="av-rekam" cx="246" cy="28" r="5"/>
  </svg>
  <span class="av-isi"><span><b data-tetap>DraftVision</b><small>Baca draft dari video, khusus beta tester</small></span><span class="btn sm">Buka</span></span></a>`
  : `<div class="card ajak-video">
  <div class="av-contoh" role="img" aria-label="Contoh hasil DraftVision dari video buatan"><b>Contoh hasil</b>
    <div class="av-layar"><img src="img/draftvision-contoh.jpg" width="390" height="318" alt="">
      <div class="av-hasil"><span>Draft</span><div data-tetap><i>12,33</i> m <em>± 5 cm</em></div><small>Rentang 12,28 sampai 12,38 m</small>
        <svg viewBox="0 0 180 34" aria-hidden="true"><path class="av-rata" d="M0 17H180"/><path class="av-gelombang" d="M0 24C7 32 9 26 15 15S36 4 42 12 54 31 62 27 74 17 80 14 90 0 96 12 106 24 114 20 128 3 138 6 148 20 156 20 170 32 180 8"/></svg></div></div></div>
  <div class="av-isi av-tegak"><span><b data-tetap>DraftVision</b><small>Baca draft dari video, masih dikembangkan. Saat ini hanya dibuka untuk beta tester.</small></span>
    <div class="av-tombol"><a class="btn primary" href="kirim.html"${tabBaru ? ' target="_blank" rel="noopener"' : ''}>Kirim video</a><a class="btn secondary" href="${suratIkutBeta(EMAIL_MASUKAN)}">Ikut menguji</a></div></div></div>`);
