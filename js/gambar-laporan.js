// Gambar keadaan tangki dan kapal menurut isian laporannya. Satu susunan untuk dua keluaran: PDF (diam, kePdf) dan layar (bergerak, keSvg).
// Dipakai reports.js, reports-draft.js, Contoh Laporan Jadi, form Laporan BA, dan Cek Kode, jadi tidak boleh mengimpor app.js.
// Hanya ilustrasi: kemiringan, lapisan air, dan isinya dibesarkan supaya terlihat, bukan menurut skala.
import { bobotTengah } from './draft.js';
import { esc, fmt, fmtRaw, isNum } from './util.js';

const WARNA = {
  keluar: [226, 236, 249], laut: [214, 230, 245], ombak: [104, 156, 208], tanah: [150, 158, 172], dinding: [62, 92, 138], dalam: [246, 249, 253], putih: [255, 255, 255], teks: [34, 40, 52],
  redup: [98, 108, 126], biru: [20, 52, 100], garis: [205, 213, 225], emas: [226, 160, 30], merah: [200, 48, 52], pita: [196, 40, 44], bandul: [40, 44, 54],
  minyak: [236, 200, 116], minyakMuka: [206, 158, 54], bakar: [150, 112, 82], bakarMuka: [104, 72, 48], air: [122, 176, 226], airMuka: [42, 108, 180],
  atap: [128, 138, 156], lambung: [40, 72, 122], dasarKapal: [158, 62, 58], palka: [230, 236, 244], ballast: [122, 176, 226], airTawar: [110, 206, 204],
  bahanBakar: [150, 104, 64], lain: [150, 158, 120], anjungan: [240, 243, 248], jendela: [92, 128, 176],
  curah: [172, 132, 82], batubara: [66, 68, 76], mineral: [168, 88, 56], butiran: [222, 184, 92], semen: [158, 162, 166], pupuk: [226, 222, 206],
};
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const nol = (v) => (isNum(v) ? v : 0);
const RAD = Math.PI / 180;
/** Putar titik layar sebesar sudut derajat; plus = sisi kanan turun. */
const putar = ([x, y], sudut, [cx, cy]) => {
  const c = Math.cos(sudut * RAD); const s = Math.sin(sudut * RAD);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};
/** Bagian bidang yang nilai(titik)-nya tidak minus. */
function potong(titik, nilai) {
  const hasil = [];
  titik.forEach((a, n) => {
    const b = titik[(n + 1) % titik.length]; const va = nilai(a); const vb = nilai(b);
    if (va >= 0) hasil.push(a);
    if (va * vb < 0) { const f = va / (va - vb); hasil.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  });
  return hasil;
}
const kotak = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Titik-titik lengkung dari a ke c dengan penarik b. */
const lengkung = (a, b, c, n = 7) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n; const u = 1 - t;
  return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
});

// Isi adegan: { b: titik, w, g, lw } bidang; { l: [x1, y1, x2, y2], w, lw, putus } garis; { c: [x, y, r], w, g, lw } bulatan; { v, x, y, s, a, f, w, tetap } tulisan;
// { cair: titik wadah, muka, w, g, sudut, pusat } cairan yang permukaannya selalu datar; { laut: [x, y, w, h] }; { grup, sudut, pusat, geser } ikut bergerak bersama.

// ------------------------------------------------------------------ PDF
/** Gambar adegan di halaman PDF, sudut kiri atasnya di (x, y). */
export function kePdf(doc, adegan, x, y) {
  const P = (t) => t.map(([a, b]) => [a + x, b + y]);
  const garis = (x1, y1, x2, y2, lw, w, putus) => {
    if (!putus) { doc.line(x1 + x, y1 + y, x2 + x, y2 + y, lw, WARNA[w]); return; }
    const pj = Math.hypot(x2 - x1, y2 - y1); const n = Math.max(1, Math.round(pj / (putus * 2)));
    for (let k = 0; k < n; k++) {
      const [a, b] = [k / n, (k + 0.55) / n];
      doc.line(x1 + (x2 - x1) * a + x, y1 + (y2 - y1) * a + y, x1 + (x2 - x1) * b + x, y1 + (y2 - y1) * b + y, lw, WARNA[w]);
    }
  };
  const tepi = (t, g, lw) => t.forEach((a, n) => { const b = t[(n + 1) % t.length]; garis(a[0], a[1], b[0], b[1], lw, g); });
  const satu = (o) => {
    if (o.grup) o.grup.forEach(satu);
    else if (o.cair) {
      const t = potong(o.cair, ([, b]) => b - o.muka);
      if (t.length < 3) return;
      doc.bidang(P(t), WARNA[o.w]);
      const xs = t.filter(([, b]) => Math.abs(b - o.muka) < 0.01).map(([a]) => a);
      if (xs.length > 1) garis(Math.min(...xs), o.muka, Math.max(...xs), o.muka, 1.1, o.g);
    } else if (o.laut) {
      const [a, b, w, h] = o.laut;
      doc.kotak(a + x, b + y, w, h, { isi: WARNA.laut, r: 3 }); garis(a, b, a + w, b, 0.9, 'ombak');
    } else if (o.b) { if (o.w) doc.bidang(P(o.b), WARNA[o.w]); if (o.g) tepi(o.b, o.g, o.lw || 0.5); }
    else if (o.l) garis(...o.l, o.lw || 0.5, o.w, o.putus);
    else if (o.c) { const [a, b, r] = o.c; doc.kotak(a - r + x, b - r + y, r * 2, r * 2, { isi: o.w ? WARNA[o.w] : null, garis: o.g ? WARNA[o.g] : null, lw: o.lw || 0.5, r }); }
    else if (o.v) doc.text(o.v, o.x + x, o.y + y, { size: o.s, align: o.a || 'left', font: o.f ? 'bold' : 'normal', warna: WARNA[o.w || 'redup'] });
  };
  adegan.isi.forEach(satu);
}

// ------------------------------------------------------------------ layar
let nomor = 0;
const diam = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const n1 = (v) => String(Math.round(v * 100) / 100);
const jalur = (t) => `M${t.map(([a, b]) => `${n1(a)} ${n1(b)}`).join('L')}Z`;
const PANJANG = 16; // satu gelombang
/** Bidang cair dengan permukaan beriak, dari y ke bawah. Lebih lebar dari wadahnya supaya bisa bergeser. */
const riak = (x1, x2, y, bawah, tinggi) => {
  let d = `M${n1(x1 - PANJANG)} ${n1(y)}`;
  for (let x = x1 - PANJANG; x < x2 + PANJANG; x += PANJANG) d += `q${PANJANG / 4} ${-tinggi * 2} ${PANJANG / 2} 0t${PANJANG / 2} 0`;
  return { permukaan: d, isi: `${d}V${n1(bawah)}H${n1(x1 - PANJANG)}Z` };
};
/**
 * SVG adegan. Masuknya: kapal atau tangki miring ke kedudukannya dan cairannya naik, lalu bergoyang sebentar dan diam (ulangi lewat putarUlang).
 * Memakai animasi SVG, bukan CSS, karena sudut dan tingginya berbeda di tiap gambar. Dengan "kurangi gerakan" langsung diam.
 */
export function keSvg(adegan, { kelas = '', nama = '' } = {}) {
  const gerak = !diam(); const { w, t } = adegan; const klip = [];
  const putaran = (o, goyang) => (gerak && (o.sudut || o.geser || goyang) ? `<animateTransform attributeName="transform" type="rotate" dur="1.6s" values="${n1(-(o.sudut || 0))} ${
    n1(o.pusat[0])} ${n1(o.pusat[1])};0 ${n1(o.pusat[0])} ${n1(o.pusat[1])}" calcMode="spline" keyTimes="0;1" keySplines=".3 0 .2 1"/><animateTransform attributeName="transform"
    type="rotate" begin="1.6s" dur="3.6s" repeatCount="3" values="${[0, goyang, 0, -goyang, 0].map((v) => `${n1(v)} ${n1(o.pusat[0])} ${n1(o.pusat[1])}`).join(';')}"/>` : '');
  const cat = (o) => `${o.w ? ` class="gw-${o.w}" fill="rgb(${WARNA[o.w].join(' ')})"` : ' fill="none"'}${o.g ? ` stroke="rgb(${WARNA[o.g].join(' ')})" stroke-width="${o.lw || 0.5}"` : ''}`;
  const geserRiak = gerak ? `<animateTransform attributeName="transform" type="translate" values="0;${PANJANG}" dur="2.4s" repeatCount="6"/>` : '';
  const satu = (o) => {
    if (o.grup) {
      const isi = o.grup.map(satu).join('');
      const naik = gerak && o.geser ? `<animateTransform attributeName="transform" type="translate" dur="2.2s" values="0 ${n1(o.geser)};0 ${n1(o.geser)};0 0" keyTimes="0;.2;1"
        calcMode="spline" keySplines="0 0 1 1;.3 0 .2 1"/>` : '';
      return `<g>${naik}<g>${putaran(o, o.goyang ?? (o.sudut ? 0.6 : 0))}${isi}</g></g>`;
    }
    if (o.cair || o.laut) {
      const id = `gbk${++nomor}`; const wadah = o.cair || kotak(o.laut[0], o.laut[1] - 3, o.laut[2], o.laut[3] + 3);
      const X = wadah.map(([a]) => a); const Y = wadah.map(([, b]) => b); const bawah = Math.max(...Y);
      const muka = o.cair ? o.muka : o.laut[1];
      if (bawah - muka < 0.5) return '';
      klip.push(`<clipPath id="${id}"><path d="${jalur(wadah)}">${o.cair && o.pusat ? putaran(o, o.goyang ?? (o.sudut ? 0.6 : 0)) : ''}</path></clipPath>`);
      const r = riak(Math.min(...X) - 6, Math.max(...X) + 6, muka, bawah + 8, o.cair ? 0.7 : 0.9);
      const [isi, tepi] = o.cair ? [o.w, o.g] : ['laut', 'ombak'];
      const naik = gerak && o.cair ? `<animateTransform attributeName="transform" type="translate" dur="1.5s" values="0 ${n1(bawah - muka)};0 0" calcMode="spline" keyTimes="0;1" keySplines=".3 0 .2 1"/>` : '';
      return `<g clip-path="url(#${id})"><g>${naik}<g>${geserRiak}<path class="gw-${isi}" fill="rgb(${WARNA[isi].join(' ')})" d="${r.isi}"/><path fill="none"
        stroke="rgb(${WARNA[tepi].join(' ')})" stroke-width="1.1" d="${r.permukaan}"/></g></g></g>`;
    }
    if (o.b) return `<path d="${jalur(o.b)}"${cat(o)}/>`;
    if (o.l) return `<path class="gg-${o.w}" fill="none" stroke="rgb(${WARNA[o.w].join(' ')})" stroke-width="${o.lw || 0.5}"${o.putus ? ` stroke-dasharray="${o.putus} ${o.putus * 0.8}"` : ''}
      d="M${n1(o.l[0])} ${n1(o.l[1])}L${n1(o.l[2])} ${n1(o.l[3])}"/>`;
    if (o.c) return `<circle cx="${n1(o.c[0])}" cy="${n1(o.c[1])}" r="${n1(o.c[2])}"${cat(o)}/>`;
    return o.v ? `<text class="gt-${o.w || 'redup'}" fill="rgb(${WARNA[o.w || 'redup'].join(' ')})" x="${n1(o.x)}" y="${n1(o.y)}" font-size="${o.s}"${o.f ? ' font-weight="700"' : ''}${
      o.a ? ` text-anchor="${o.a === 'center' ? 'middle' : 'end'}"` : ''}${o.tetap ? ' data-tetap' : ''}>${esc(o.v)}</text>` : '';
  };
  const isi = adegan.isi.map(satu).join('');
  return `<svg class="gbr ${kelas}" viewBox="0 0 ${n1(w)} ${n1(t)}" ${nama ? `role="img" aria-label="${esc(nama)}"` : 'aria-hidden="true"'}><defs>${klip.join('')}</defs>${isi}</svg>`;
}
/** Ulangi gerakannya dari awal, misalnya saat bagian yang tadinya tersembunyi dibuka. */
export const putarUlang = (el) => el.querySelectorAll('svg.gbr').forEach((s) => s.setCurrentTime?.(0));

// ------------------------------------------------------------------ tangki
const jenisCairan = (isi, i) => (/ballast|air/i.test(isi) ? 'air' : /bahan bakar|bunker/i.test(isi) || (!isi && i.density > 0.95 && 'vcf' in i) ? 'bakar' : 'minyak');
const ribu = (v) => fmtRaw(v);
const tanda = (v) => `${v > 0 ? '+' : ''}${fmtRaw(v)}`;
/**
 * Potongan tangki darat atau tangki kapal: tinggi cairan atau ullage, meja ukur, air bebas, BSW, atap apung, suhu, dan koreksi trim.
 * Tangki kapal dengan koreksi trim digambar miring, permukaan cairannya tetap datar: minus = pita di sisi yang lebih dalam, plus = di sisi yang lebih dangkal.
 * @param i input sounding, h hasilnya; opsi: w, t ukuran; s ukuran huruf; label; dua = nama dan nilai dalam dua baris; isi = isiTangki; airTinggi dan semula (mm): tinggi air bebas, dan cairan sebelum barang keluar
 */
export function adeganTangki(i, h, { w = 196, t = 118, s = 7, label = true, dua = false, isi = '', airTinggi = NaN, semula = NaN } = {}) {
  const kapal = i.objek === 'kapal'; const ullage = isNum(i.ullageAcuan); const beratap = i.atapBerat > 0 && !kapal;
  const lebar = kapal && label && !dua ? 72 : 84; const x = kapal ? (label && !dua ? 15 : 18) : 9; // di PDF tempatnya sempit
  const atas = kapal ? 19 : beratap ? 15 : 21; const dasar = t - (kapal ? 21 : 9);
  if (!label) w = lebar + x * 2;
  const tinggi = dasar - atas; const o = []; const pusat = [x + lebar / 2, (atas + dasar) / 2];
  const cairan = Math.max(0, nol(h.tinggiRata)); const kosong = !cairan;
  const penuh = ullage ? Math.max(i.ullageAcuan, cairan) : Math.max(kapal ? cairan * 1.6 : 16000, Math.max(cairan, nol(semula)) * 1.12, 2500);
  const trim = kapal ? nol(i.koreksiTrim) : 0;
  const sudut = trim ? Math.sign(trim) * (3.2 + Math.min(3, Math.abs(trim) / 25)) : 0;
  const R = (p) => putar(p, sudut, pusat);
  const meja = !kapal && i.tinggiMeja > 0 ? 5 : 0;
  const alas = dasar - meja; // pita berhenti di meja ukur
  const xP = x + 17; const lokal = kosong ? dasar : Math.min(alas - 9, dasar - tinggi * Math.min(0.97, cairan / penuh));
  const [, muka] = R([xP, lokal]); // permukaan datar setinggi bacaan di pita
  const wadah = kotak(x, atas, lebar, tinggi).map(R); const terendah = Math.max(...wadah.map(([, b]) => b));
  const cair = jenisCairan(isi, i); const warnaMuka = { minyak: 'minyakMuka', bakar: 'bakarMuka', air: 'airMuka' }[cair];
  const ikut = (daftar) => ({ grup: daftar, sudut, pusat });
  const bidang = (titik, warna, lain) => ({ b: titik.map(R), w: warna, ...lain });
  const garis = (a, b, warna, lw, lain) => ({ l: [...R(a), ...R(b)], w: warna, lw, ...lain });

  // latar dan badan tangki
  if (kapal) {
    o.push({ laut: [x - 18, atas + tinggi * 0.42, lebar + 36, t - atas - tinggi * 0.42 - (label ? 9 : 2)] });
    o.push(ikut([
      bidang([[x - 7, atas - 5], [x + lebar + 7, atas - 5], [x + lebar + 7, dasar - 3], ...lengkung([x + lebar + 7, dasar - 3], [x + lebar + 7, dasar + 7], [x + lebar - 3, dasar + 7]),
        ...lengkung([x + 3, dasar + 7], [x - 7, dasar + 7], [x - 7, dasar - 3])], 'lambung'),
      bidang(potong([[x - 7, atas - 5], [x + lebar + 7, atas - 5], [x + lebar + 7, dasar - 3], ...lengkung([x + lebar + 7, dasar - 3], [x + lebar + 7, dasar + 7], [x + lebar - 3, dasar + 7]),
        ...lengkung([x + 3, dasar + 7], [x - 7, dasar + 7], [x - 7, dasar - 3])], ([, b]) => b - atas - tinggi * 0.62), 'dasarKapal'),
      bidang(kotak(x, atas, lebar, tinggi), 'dalam')]));
  } else {
    o.push({ b: kotak(0, dasar + 2, lebar + 18, 3), w: 'tanah' });
    if (!beratap) {
      o.push({ b: [[x - 4, atas + 0.5], [x + lebar / 2, atas - 11], [x + lebar + 4, atas + 0.5]], w: 'dinding' });
      o.push({ b: [[x + lebar / 2, atas - 11], [x + lebar + 4, atas + 0.5], [x + lebar / 2 + 14, atas + 0.5]], w: 'lambung' });
    }
    o.push({ b: kotak(x, atas, lebar, tinggi), w: 'dalam' });
  }
  if (semula > cairan) { // barang yang sudah keluar
    const yy = dasar - tinggi * Math.min(0.97, semula / penuh); const bawah = kosong ? dasar : lokal;
    o.push(ikut([bidang(kotak(x, yy, lebar, bawah - yy), 'keluar'), garis([x + 2, yy], [x + lebar - 2, yy], 'biru', 1.1, { putus: 3 })]));
  }
  // cairan, lapisan air bebas, dan butir air (BSW)
  let yAir = terendah;
  if (!kosong) {
    o.push({ cair: wadah, muka, w: cair, g: warnaMuka, sudut, pusat });
    if (i.airBebas > 0) {
      const bagian = isNum(airTinggi) && airTinggi > 0 ? (airTinggi / penuh) * tinggi : (i.airBebas / Math.max(nol(h.vApp), i.airBebas)) * (dasar - lokal) * 3;
      yAir = terendah - jepit(bagian, 9, Math.max(9, (terendah - muka) * 0.36));
      o.push({ cair: wadah, muka: yAir, w: 'air', g: 'airMuka', sudut, pusat });
    }
    if (i.bsw > 0) {
      const n = Math.round(jepit(7 + i.bsw * 14, 7, 18));
      for (let k = 0, ada = 0; k < 90 && ada < n; k++) {
        const p = [x + 5 + ((k * 0.618) % 1) * (lebar - 10), lokal + ((k * 0.7549 + 0.37) % 1) * (dasar - lokal)]; const q = R(p);
        if (Math.abs(p[0] - xP) < 5 || (p[0] > x + lebar - 32 && p[0] < x + lebar - 4) || q[1] < muka + 5 || q[1] > yAir - 4) continue;
        o.push({ c: [q[0], q[1], k % 3 ? 1.1 : 1.6], w: 'air', g: 'airMuka', lw: 0.4 }); ada++;
      }
    }
  }
  // dinding di depan cairan, atap apung, meja ukur
  const rangka = [garis([x, atas], [x, dasar], 'dinding', 1.8), garis([x + lebar, atas], [x + lebar, dasar], 'dinding', 1.8), garis([x - 0.9, dasar], [x + lebar + 0.9, dasar], 'dinding', 1.8)];
  if (kapal) rangka.push(garis([x - 7, atas - 1], [x + lebar + 7, atas - 1], 'dinding', 2));
  if (beratap) {
    rangka.push({ b: kotak(x - 4, atas - 3, 27, 2), w: 'dinding' }, { b: kotak(x + lebar - 4, atas - 2, 8, 2), w: 'dinding' });
    for (const xx of [x + 32, x + 56, x + 76]) rangka.push({ l: [xx, muka, xx, Math.min(muka + 7, yAir)], w: 'atap', lw: 1.2 }); // kaki atap
    rangka.push({ b: [[x + 1.5, muka - 6], [x + 9, muka - 6], [x + 9, muka - 3], [x + lebar - 9, muka - 3], [x + lebar - 9, muka - 6], [x + lebar - 1.5, muka - 6], [x + lebar - 1.5, muka + 1], [x + 1.5, muka + 1]], w: 'atap', g: 'dinding', lw: 0.5 });
  }
  if (meja) rangka.push({ b: kotak(xP - 8, alas, 16, 1.6), w: 'bandul' }, { l: [xP - 5.5, alas, xP - 5.5, dasar], w: 'bandul', lw: 1 }, { l: [xP + 5.5, alas, xP + 5.5, dasar], w: 'bandul', lw: 1 });
  // lubang ukur, pita, bandul. Ullage: bandulnya berhenti di permukaan
  const ujung = ullage ? lokal + 1 : alas - 0.5; const yLubang = atas - (kapal ? 12 : beratap ? 9 : 12);
  rangka.push(bidang(kotak(xP - 4, yLubang, 8, atas - yLubang - (kapal ? 4 : beratap ? 6 : 3)), 'atap', { g: 'dinding', lw: 0.5 }),
    garis([xP, yLubang], [xP, ujung - 5], 'pita', 1.1), bidang([[xP - 2.2, ujung - 7], [xP + 2.2, ujung - 7], [xP + 2.2, ujung - 3], [xP, ujung], [xP - 2.2, ujung - 3]], 'bandul'));
  // permukaan bila kapalnya rata: sejajar dasar tangki, selisihnya dengan bacaan pita = koreksi trim
  const rata = lokal - Math.sign(trim) * Math.abs(Math.tan(sudut * RAD)) * (x + lebar / 2 - xP);
  if (sudut && !kosong) rangka.push(garis([x + 2, rata], [x + lebar - 2, rata], 'merah', 0.9, { putus: 2.6 }));
  o.push(ikut(rangka));
  // suhu: satu titik tiap bacaan, di sisi kanan tangki
  const suhu = (i.suhu || []).map((v, n) => [v, [0.2, 0.5, 0.8][n]]).filter(([v]) => isNum(v)); const dalam = yAir - muka; const sSuhu = s * 0.86;
  const pakai = dalam > suhu.length * (sSuhu + 1.5) + 4 ? suhu : suhu.length && dalam > sSuhu + 3 ? [[h.suhuRata, 0.5]] : [];
  if (!kosong) for (const [v, f] of pakai) {
    const yy = muka + dalam * f;
    o.push({ c: [x + lebar - 27, yy, 1.7], w: 'putih', g: 'merah', lw: 1 });
    if (label) o.push({ v: `${fmt(v, Number.isInteger(v) ? 0 : 1)}°`, x: x + lebar - 23, y: yy + sSuhu * 0.36, s: sSuhu, w: cair === 'bakar' ? 'putih' : 'teks', f: true, tetap: true });
  }
  if (!label) return { w, t, isi: o };

  // ukuran dan keterangan di kanan tangki
  const xA = x + lebar + (kapal ? 21 : 13); const xL = xA + 9; const yBandul = R([xP, alas])[1]; const ket = [];
  const panah = (y1, y2, warna, lw) => {
    o.push({ l: [xA - 3, y1, xA + 3, y1], w: warna, lw: 0.6 }, { l: [xA - 3, y2, xA + 3, y2], w: warna, lw: 0.6 }, { l: [xA, y1, xA, y2], w: warna, lw });
    const k = Math.min(3.6, (y2 - y1) / 2.2);
    o.push({ b: [[xA, y1], [xA - 1.9, y1 + k], [xA + 1.9, y1 + k]], w: warna }, { b: [[xA, y2], [xA - 1.9, y2 - k], [xA + 1.9, y2 - k]], w: warna });
  };
  const bantu = (x1, yy) => o.push({ l: [x1, yy, xA - 3, yy], w: 'redup', lw: 0.45, putus: 1.5 });
  const des = (v) => `${fmtRaw(v)} mm`;
  if (kosong) ket.push({ y: dasar - 6, dari: [xA - 8, dasar - 4], nama: 'Tangki kosong', nilai: '0 mm', utama: true });
  else {
    bantu(x + lebar + 2, muka); bantu(x + lebar + 2, yBandul);
    panah(muka, yBandul, ullage ? 'redup' : 'biru', ullage ? 0.7 : 1.3);
    if (ullage) {
      const yAcuan = R([xP, yLubang])[1];
      bantu(xP + 5, yAcuan); panah(yAcuan, muka, 'biru', 1.3);
      ket.push({ y: yAcuan + 2, dari: null, nama: 'Tinggi acuan', nilai: des(i.ullageAcuan) }, { y: (yAcuan + muka) / 2, dari: [xA, (yAcuan + muka) / 2], nama: 'Ullage', nilai: des(h.ullageRata), utama: true });
    }
    ket.push({ y: (muka + yBandul) / 2, dari: [xA, (muka + yBandul) / 2], nama: 'Tinggi cairan', nilai: des(h.tinggiRata), utama: !ullage });
    if (beratap) ket.push({ y: muka - 5, dari: [x + lebar - 5, muka - 4], nama: 'Atap apung', nilai: `${ribu(i.atapBerat)} kg` });
    if (trim) ket.push({ y: muka + 4, dari: R([x + lebar - 3, rata]), nama: 'Koreksi trim', nilai: `${tanda(trim)} mm`, warna: 'merah' });
    if (i.bsw > 0) ket.push({ y: muka + dalam * 0.68, dari: [x + lebar - 9, muka + dalam * 0.68], nama: 'BSW', nilai: `${fmtRaw(i.bsw)}%`, titik: true });
    if (i.airBebas > 0) ket.push({ y: (yAir + terendah) / 2 - 1, dari: [x + lebar - 7, (yAir + Math.min(terendah, dasar)) / 2], nama: 'Air bebas', nilai: `${ribu(i.airBebas)} L`, warna: 'airMuka' });
  }
  if (!kapal && isNum(i.tinggiMeja)) ket.push({ y: dasar - 1, dari: meja ? [xP + 8, alas + 1] : null, nama: 'Meja ukur', nilai: des(i.tinggiMeja) });
  susunKet(o, ket, { xL, atas: s + 1, bawah: t - (kapal ? 11 : 2), s, dua });
  return { w, t, isi: o };
}
/** Keterangan dari atas ke bawah tanpa bertumpuk, tiap-tiapnya bergaris ke bagian yang dimaksud. */
function susunKet(o, ket, { xL, atas, bawah, s, dua }) {
  ket.sort((a, b) => a.y - b.y);
  const langkah = Math.min(dua ? s * 2.35 : s * 1.55, (bawah - atas) / Math.max(1, ket.length - (dua ? 0 : 1)));
  let y = atas - langkah;
  for (const k of ket) { y = Math.max(y + langkah, k.y + s * 0.35); k.ty = y; }
  let batas = bawah - (dua ? s * 1.1 : 0);
  for (const k of [...ket].reverse()) { k.ty = Math.min(k.ty, batas); batas = k.ty - langkah; }
  for (const k of ket) {
    const yy = k.ty - s * 0.35;
    if (k.dari) o.push({ l: [...k.dari, xL - 2, yy], w: k.warna || 'redup', lw: 0.5 });
    if (k.dari && (k.warna || k.titik)) o.push({ c: [...k.dari, 1.2], w: k.warna || 'airMuka' });
    const warna = k.warna || (k.utama ? 'biru' : 'teks');
    if (dua) o.push({ v: k.nama, x: xL, y: k.ty, s: s * 0.94, w: 'redup' }, { v: k.nilai, x: xL, y: k.ty + s * 1.1, s: k.utama ? s * 1.16 : s, f: true, w: warna, tetap: true });
    else o.push({ v: k.nama, x: xL, y: k.ty, s: s * 0.94, w: 'redup' }, { v: k.nilai, x: xL + s * 6.1, y: k.ty, s, f: true, w: warna, tetap: true });
  }
}

// ------------------------------------------------------------------ kapal dan tongkang
/** Warna tumpukan curah menurut nama barangnya. */
const jenisCurah = (b) => [['batubara', /batu ?bara|coal|arang|kokas|coke/i], ['mineral', /nikel|bauksit|besi|ore|bijih|tembaga|mangan|tanah/i], ['butiran', /kedelai|jagung|gandum|bungkil|beras|palm|sawit|cangkang|pelet/i],
  ['semen', /semen|klinker|gips|gypsum|batu|abu/i], ['pupuk', /pupuk|urea|garam|gula|silika|kapur|npk|kcl/i]].find(([, x]) => x.test(b || ''))?.[0] || 'curah';
/**
 * Seberapa dalam dan seberapa penuh kapalnya, untuk gambar saja (tidak dicetak sebagai angka). Ukuran lengkapnya tidak ada di data,
 * jadi draft saat penuh dan tinggi lambungnya diperkirakan dari LBP. Isi penuhnya dari displacement kapal itu sendiri pada draft penuh.
 * dalam = bagian lambung yang terendam; isi = 0 (kosong) sampai 1 (penuh); miring = trim terhadap tinggi lambung.
 */
export function keadaanKapal(r, kp, k, { nama = '', barang = '' } = {}) {
  const kotakKah = bobotTengah(kp) === 4;
  const tongkang = kotakKah || /\b(tk|bg|tongkang|barge|ponton)\b/i.test(nama); // tongkang berujung lancip memakai rumus kapal biasa, dikenali dari namanya ("TB. Melati / BG. Mawar")
  const { qm, trim, h, t, b } = r.sarat;
  const penuh = Math.max(kp.lbp / (tongkang ? 18 : 14.5), qm);
  const tinggi = penuh / (tongkang ? 0.84 : 0.78);
  const total = r.dispAir * (penuh / qm); // displacement bila draftnya penuh, termasuk air dan bahan bakar
  const ringan = kp.lightship > 0 ? kp.lightship : total * 0.17;
  const isi = jepit((r.bersih - ringan) / Math.max(total - ringan, 1), 0, 1);
  const bagian = (v, penuhnya) => (v > 0 ? jepit(v / (total * penuhnya), 0.18, 1) : 0);
  const beda = (nol(k.haluanKa) - nol(k.haluanKi) + nol(k.tengahKa) - nol(k.tengahKi) + nol(k.buritanKa) - nol(k.buritanKi)) / 3;
  return {
    tongkang, kotak: kotakKah, dalam: jepit(qm / tinggi, 0.12, 0.88), isi: isi < 0.02 ? 0 : isi, miring: jepit(trim / tinggi, -0.3, 0.3), // di bawah 2% biasanya hanya konstanta
    list: Math.abs(beda) < 0.01 ? 0 : Math.sign(beda) * jepit((Math.abs(beda) / (kp.lbp / 6)) * 57 * 9, 2, 9), lengkung: t - (h + b) / 2, trim, beda, rho: k.rho, curah: jenisCurah(barang),
    ballast: bagian(k.ballast, 0.16), airTawar: bagian(k.airTawar, 0.008), bahanBakar: bagian(k.bahanBakar, 0.03), lain: bagian(k.lain, 0.004),
    berat: { ballast: nol(k.ballast), airTawar: nol(k.airTawar), bahanBakar: nol(k.bahanBakar), lain: nol(k.lain) },
    draft: [(k.buritanKi + k.buritanKa) / 2, (k.tengahKi + k.tengahKa) / 2, (k.haluanKi + k.haluanKa) / 2],
    jarak: [nol(kp.jarakB), nol(kp.jarakH)], lunas: nol(kp.lunas),
  };
}
/** Tumpukan curah selebar w dengan kaki di (x, 0): makin terisi makin lebar dan tinggi. Titik [x, tinggi] dari kiri ke kanan. */
function tumpukan(x, w, isi, tinggi) {
  const lebar = w * Math.min(1, 0.5 + isi * 1.6);
  const sisi = jepit((isi - 0.3) / 0.7, 0, 1) * tinggi * 0.84; // baru menyentuh dinding setelah alasnya penuh
  const gunduk = tinggi * (isi < 0.3 ? 0.14 + isi * 0.9 : 0.41 - (isi - 0.3) * 0.22);
  const x0 = x + (w - lebar) / 2;
  return [[x0, 0], ...Array.from({ length: 13 }, (_, n) => [x0 + (lebar * n) / 12, sisi + gunduk * Math.sin((Math.PI * n) / 12) ** 1.3]), [x0 + lebar, 0]];
}
/**
 * Kapal atau tongkang dari samping, buritan di kiri seperti gambar di kalkulator. Garis airnya datar;
 * kapalnya yang miring menurut trim dan list, dan lambungnya melengkung bila draft tengahnya berbeda (hogging, sagging).
 * @param k hasil keadaanKapal; xs: letak angka buritan, tengah, haluan; z = pengecil; angka = tulis draft rata-rata di bawah kapal;
 * dari = keadaan sebelumnya: di layar kapalnya bergerak dari draft itu
 */
export function adeganKapal(k, { w = 515, xs = [80, 232, 384], z = 1, s = 7, angka = false, label = true, dari = null } = {}) {
  const { tongkang, dalam, isi, miring } = k; const o = [];
  const H = (tongkang ? 27 : 31) * z; const air = (tongkang ? 46 : 52) * z; const tAir = 33 * z + (angka ? s + 2 : 0) + (angka && label && (k.jarak[0] || k.jarak[1]) ? s * 0.7 : 0);
  const [kiri, tengah, kanan] = xs; const a = kiri - 34 * Math.min(1, z * 1.1); const b = kanan + 21 * Math.min(1, z * 1.1);
  const bengkok = Math.abs(k.lengkung) < 0.005 ? 0 : Math.sign(k.lengkung) * jepit(Math.abs(k.lengkung) * 14, 0.8, 2.6) * z;
  // titik di kapal: t = tinggi dari lunas; seluruh kapal miring menurut trimnya, tengahnya turun atau naik bila melengkung
  const p = ([x, t]) => { const f = (x - tengah) / (b - tengah); return [x, air + H * dalam - t - (miring * H * (x - tengah)) / (kanan - kiri) + bengkok * (1 - f * f)]; };
  const rapat = (titik) => titik.flatMap((q, n) => { // sisi panjang dipecah supaya ikut melengkung
    const r = titik[(n + 1) % titik.length]; const m = Math.max(1, Math.ceil(Math.abs(r[0] - q[0]) / 24));
    return Array.from({ length: m }, (_, i) => [q[0] + ((r[0] - q[0]) * i) / m, q[1] + ((r[1] - q[1]) * i) / m]);
  });
  const badan = []; const bidang = (titik, warna, lain) => badan.push({ b: (bengkok ? rapat(titik) : titik).map(p), w: warna, ...lain });
  const petak = (x, t, l, h, warna, lain) => bidang([[x, t], [x + l, t], [x + l, t + h], [x, t + h]], warna, lain);
  o.push({ laut: [0, air, w, tAir] });
  const dasar = 0.58 * H; // cat dasar lambung
  const lambung = (titik) => { bidang(titik, 'lambung'); bidang(potong(titik, ([, t]) => dasar - t), 'dasarKapal'); };
  if (tongkang) { // muatan di atas geladak, di dalam dinding rendah
    const n = 6; const x0 = a + 20; const l = (b - a - 40) / n; const lancip = k.kotak ? 3 : 18;
    if (isi) for (let i = 0; i < n; i++) bidang(tumpukan(x0 + i * l - l * 0.08, l * 1.16, isi, 21 * z).map(([x, t]) => [x, t + H]), k.curah);
    lambung([[a + lancip, 0], [b - lancip, 0], [b + 4, H * 0.55], [b + 4, H], [a - 4, H], [a - 4, H * 0.55]]);
    if (k.ballast) petak(a + 24, 2 * z, b - a - 48, (H - 8 * z) * k.ballast, 'ballast');
    petak(x0 - 4, H, b - a - 32, 4 * z, 'atap');
    for (const x of [a + 2, b - 6]) petak(x, H, 4, 5 * z, 'atap'); // tonggak tambat
  } else {
    const L = 30 * Math.min(1, z * 1.15); const m = a + 7;
    petak(m + L * 0.3, H + 15 * z, L * 0.3, 6 * z, 'emas'); petak(m + L * 0.3, H + 19 * z, L * 0.3, 2 * z, 'lambung'); // cerobong
    petak(m, H, L, 15 * z, 'anjungan', { g: 'atap', lw: 0.5 }); petak(m + L * 0.62, H + 15 * z, L * 0.38, 4 * z, 'anjungan', { g: 'atap', lw: 0.5 });
    for (const t of [4, 9]) for (let n = 0; n < 4; n++) petak(m + L * (0.1 + n * 0.22), H + t * z, L * 0.12, 2.6 * z, 'jendela');
    lambung([[a, H], ...lengkung([a + 1, H * 0.5], [a + 3, H * 0.14], [a + 16, H * 0.1]), [a + 22, 0], [b - 10, 0], ...lengkung([b - 8, 0], [b + 9, 0], [b + 6, H * 0.24]),
      ...lengkung([b + 2, H * 0.34], [b + 2, H * 0.7], [b + 13, H + 4 * z]), [b - 12, H + 4 * z], [b - 15, H]]);
    badan.push({ l: [...p([b + 4, H + 4 * z]), ...p([b + 4, H + 13 * z])], w: 'atap', lw: 1 * z });
    // ruang muat; di bawahnya tangki ballast, di buritan tangki bahan bakar dan air tawar
    const alas = 7.5 * z; const tPalka = H - alas; const l = (tengah - kiri - 34) / 2; const ruang = [kiri + 13, tengah + 13].flatMap((x) => [x, x + l + 8]);
    for (const x of ruang) {
      petak(x, alas, l, tPalka + 1, 'palka'); petak(x - 1, H, l + 2, 3 * z, 'atap');
      if (isi) bidang(tumpukan(x, l, isi, tPalka).map(([q, t]) => [q, t + alas]), k.curah);
      if (k.lain && x === ruang[0]) petak(x, alas, l * 0.5, 2.6 * z, 'lain');
      petak(x, 1.6 * z, l, 4.4 * z, 'dalam'); if (k.ballast) petak(x, 1.6 * z, l, 4.4 * z * jepit(k.ballast, 0.3, 1), 'ballast');
    }
    if (k.ballast > 0.5) bidang([[b - 9, 2 * z], [b - 2, 2 * z], [b - 3, H * 0.55], [b - 9, H * 0.55]], 'ballast'); // tangki haluan
    for (const [x, jenis] of [[a + 20, 'bahanBakar'], [a + 29, 'airTawar']]) {
      const lt = 7 * Math.min(1, z * 1.1); petak(x, 5 * z, lt, H * 0.62, 'dalam'); if (k[jenis]) petak(x, 5 * z, lt, H * 0.62 * k[jenis], jenis);
    }
  }
  if (k.lunas > 0) badan.push({ l: [...p([a + 22, 0]), ...p([b - 10, 0])], w: 'emas', lw: 1.4 * z }); // pelat dasar
  // angka draft: garis putih di lambung, kuning setinggi garis air
  for (const x of xs) {
    badan.push({ l: [...p([x, H - 1.5]), ...p([x, 1.5])], w: 'putih', lw: 1.3 });
    for (let t = H * 0.14; t < H - 2; t += H * 0.14) badan.push({ l: [...p([x, t]), p([x, t])[0] + 3, p([x, t])[1]], w: 'putih', lw: 0.6 });
  }
  const miringKah = Math.abs(k.trim) >= 0.01;
  if (label && miringKah) { // garis air bila kapal rata: sejajar geladak
    const lurus = (x) => air - (miring * H * (x - tengah)) / (kanan - kiri);
    badan.push({ l: [a - 8, lurus(a - 8), b + 14, lurus(b + 14)], w: 'merah', lw: 0.9, putus: 3 });
  }
  if (label) k.jarak.forEach((j, n) => { // garis tegak lurus (AP, FP) bila angka draftnya tidak tepat di sana
    if (!j) return;
    const x = n ? xs[2] + Math.sign(j) * 11 : xs[0] - Math.sign(j) * 11; const [, y1] = p([x, H + 7 * z]); const [, y2] = p([x, -4 * z]);
    badan.push({ l: [x, y1, x, y2], w: 'merah', lw: 0.8, putus: 1.6 }, { v: n ? 'FP' : 'AP', x: x + (angka ? (n ? 9 : -9) : 0), y: y2 + s * 0.8, s: s * 0.86, a: 'center', w: 'merah', f: true, tetap: true });
  });
  const derajat = Math.atan((-miring * H) / (kanan - kiri)) / RAD; // haluan naik = sudut minus
  const geser = dari ? H * (dari.dalam - dalam) * -1 : 0;
  o.push({ grup: badan, sudut: derajat, pusat: [tengah, air], geser: -geser, goyang: 0.35 });
  for (const x of xs) o.push({ l: [x - 5, air, x + 5, air], w: 'emas', lw: 2 });
  if (angka) xs.forEach((x, n) => o.push({ v: `${fmt(k.draft[n], 2)} m`, x, y: air + tAir - 3, s, a: 'center', w: 'biru', f: true, tetap: true }));
  return { w, t: air + tAir, air, isi: o };
}
/** Lambung dilihat dari belakang, selebar l dan setinggi H dengan tengah di c: { grup, sudut, pusat } dan dalamnya sisi kiri dan kanan. Kemiringannya dibesarkan supaya terlihat. */
function lambungBelakang(k, { c, air, l, H }) {
  const sudut = Math.sign(k.list) * jepit(Math.abs(k.list) * 1.3, 4.5, 10); const pusat = [c, air]; const R = (q) => putar(q, sudut, pusat);
  const lunas = air + H * k.dalam; const geladak = lunas - H; const s = l / 2; const r = H * 0.2; const g = [];
  const bidang = (titik, w, lain) => g.push({ b: titik.map(R), w, ...lain }); const petak = (x, y, a, b, w, lain) => bidang(kotak(c + x, geladak - y - b, a, b), w, lain);
  if (k.tongkang) {
    if (k.isi) bidang(tumpukan(c - s * 0.86, l * 0.86, k.isi, H * 0.42).map(([x, t]) => [x, geladak - t]), k.curah);
    petak(-s * 0.92, 0, s * 1.84, H * 0.07, 'atap');
  } else {
    petak(-s * 0.16, H * 0.34, s * 0.32, H * 0.14, 'emas'); // cerobong
    petak(-s * 0.72, 0, s * 1.44, H * 0.24, 'anjungan', { g: 'atap', lw: 0.5 }); petak(-s * 0.94, H * 0.24, s * 1.88, H * 0.12, 'anjungan', { g: 'atap', lw: 0.5 });
    for (let n = 0; n < 5; n++) { petak(s * (-0.56 + n * 0.25), H * 0.08, s * 0.14, H * 0.08, 'jendela'); petak(s * (-0.7 + n * 0.3), H * 0.275, s * 0.2, H * 0.05, 'jendela'); }
  }
  const u = [[c - s, geladak], ...lengkung([c - s, lunas - r], [c - s, lunas], [c - s + r, lunas]), ...lengkung([c + s - r, lunas], [c + s, lunas], [c + s, lunas - r]), [c + s, geladak]];
  bidang(u, 'lambung'); bidang(potong(u, ([, y]) => y - (lunas - 0.58 * H)), 'dasarKapal');
  for (const x of [-1, 1]) for (let t = 0.14; t < 0.95; t += 0.14) { // angka draft di kedua sisi
    const y = lunas - t * H; const x1 = c + x * s * 0.94; g.push({ l: [...R([x1, y]), ...R([x1 - x * l * 0.06, y])], w: 'putih', lw: 0.9 });
  }
  return { gambar: { grup: g, sudut, pusat, goyang: 0.6 }, sisi: [-1, 1].map((x) => R([c + x * s, lunas])) };
}
/** Salinan isi adegan kapal dengan setiap titiknya dipindah oleh t([x, y]). Ukuran hurufnya tetap. */
const pindahkan = (isi, t) => isi.map((o) => {
  if (o.grup) return { ...o, grup: pindahkan(o.grup, t), pusat: t(o.pusat) };
  if (o.b) return { ...o, b: o.b.map(t) };
  if (o.l) return { ...o, l: [...t([o.l[0], o.l[1]]), ...t([o.l[2], o.l[3]])] };
  if (o.laut) { const [x, y, l, h] = o.laut; const [x1, y1] = t([x, y]); const [x2, y2] = t([x + l, y + h]); return { ...o, laut: [x1, y1, x2 - x1, y2 - y1] }; }
  const [x, y] = t([o.x, o.y]); return { ...o, x, y };
});
/** Gambar yang sama, hanya dirampingkan ke samping supaya ada tempat di sebelahnya. */
export const rampingkan = (adegan, w) => ({ ...adegan, w, isi: pindahkan(adegan.isi, ([x, y]) => [x * w / adegan.w, y]) });
/** Dua adegan kapal menjadi satu gambar; b digeser sejauh dx dan dy. Satu gambar berarti satu jam gerak, jadi ayunannya tidak terulang saat isian berubah. */
export const satukan = (a, b, dx, dy) => ({ w: Math.max(a.w, b.w + dx), t: Math.max(a.t, b.t + dy), isi: [...a.isi, ...pindahkan(b.isi, ([x, y]) => [x + dx, y + dy])] });
/**
 * Kapal dilihat dari belakang, di sebelah gambar sampingnya: tinggi gambar dan garis airnya sama. Panah dan bedanya di sisi yang lebih dalam.
 * null bila kiri dan kanannya sama. s = ukuran huruf.
 */
export function adeganBelakang(k, { w = 92, t = 96, air = 52, s = 9, angka = true, sisi: nama = ['Ki', 'Ka'] } = {}) {
  if (!k.list) return null;
  const H = Math.min((t - air - s - 3) / 0.98, air * 0.62, (air - 2) / (1.62 - k.dalam)); const l = Math.min(H * 1.7, w * 0.62); const c = w / 2; const { gambar, sisi } = lambungBelakang(k, { c, air, l, H });
  const o = [{ laut: [0, air, w, t - air] }, gambar];
  sisi.forEach(([, bawah], n) => {
    const arah = n ? 1 : -1; const x = c + arah * (l / 2 + w * 0.09); const dalam = (k.list > 0) === !!n; const p = 3;
    const beda = `${fmt(Math.abs(k.beda), 3)} m`; const lebar = (teks) => teks.length * s * 0.58; const isi = angka && dalam; const [x1, x2] = n ? [isi ? w - 7 - lebar(beda) : w - 2, w - 2] : [2, 7 + lebar(nama[0])];
    o.push({ v: nama[n], x: x1, y: t - 3, s, ...(n ? { a: 'right' } : {}), w: dalam ? 'biru' : 'redup', f: true });
    if (isi) o.push({ v: beda, x: x2, y: t - 3, s, ...(n ? { a: 'right' } : {}), w: 'biru', f: true, tetap: true });
    if (!dalam) return;
    const y = Math.min(Math.max(bawah, air + 12), t - s - 6); o.push({ l: [x, air + 2, x, y], w: 'biru', lw: 1.8 }, { l: [x - p, y - p * 1.2, x, y], w: 'biru', lw: 1.8 }, { l: [x + p, y - p * 1.2, x, y], w: 'biru', lw: 1.8 });
  });
  return { w, t, isi: o };
}
/**
 * Yang besar, untuk layar, di bawah gambar sampingnya: ukuran dalamnya ada di kedua sisi, dan sisi yang lebih dalam diberi panah dan bedanya.
 * null bila kiri dan kanannya sama. t = tinggi gambar; s = ukuran huruf.
 */
export function adeganBelakangBesar(k, { w = 276, t = 112, s = 9 } = {}) {
  if (!k.list) return null;
  const air = t * 0.48; const H = Math.min(t * 0.43, (air - 3) / (1.66 - k.dalam)); const l = H * 2.1; const c = w / 2; const { gambar, sisi } = lambungBelakang(k, { c, air, l, H });
  const o = [{ laut: [0, air, w, t - air] }, gambar, { v: 'Dilihat dari belakang', x: s * 0.6, y: t - s * 0.6, s, w: 'redup' }];
  sisi.forEach(([, bawah], n) => {
    const arah = n ? 1 : -1; const x = c + arah * (l / 2 + t * 0.09); const xt = c + arah * (l / 2 + t * 0.15 + s * 3.1); const dalam = (k.list > 0) === !!n; const w1 = dalam ? 'biru' : 'redup'; const p = t * 0.035;
    o.push({ l: [x - p, air, x + p, air], w: w1, lw: dalam ? 1.6 : 1 }, { l: [x, air, x, bawah], w: w1, lw: dalam ? 1.8 : 1 });
    if (dalam) o.push({ l: [x - p, bawah - p * 1.3, x, bawah], w: w1, lw: 1.8 }, { l: [x + p, bawah - p * 1.3, x, bawah], w: w1, lw: 1.8 });
    else o.push({ l: [x - p, bawah, x + p, bawah], w: w1, lw: 1 });
    o.push({ v: n ? 'Kanan' : 'Kiri', x: xt, y: air - s * 0.7, s: s * 1.2, a: 'center', w: w1, f: true });
    if (dalam) o.push({ v: 'lebih dalam', x: xt, y: air + s * 1.7, s, a: 'center', w: 'biru' }, { v: `${fmt(Math.abs(k.beda), 3)} m`, x: xt, y: air + s * 3.2, s: s * 1.3, a: 'center', w: 'biru', f: true, tetap: true });
  });
  return { w, t, isi: o };
}
/** Keadaan kapal dalam kata: trim, miring, lengkungan, density. Tiap isi [nama, nilai] supaya bisa diterjemahkan. */
export function ketKapal(k) {
  const m = (v) => `${fmt(Math.abs(v), 3)} m`; const ada = (v) => Math.abs(v) >= 0.005;
  return [
    ada(k.trim) ? [k.trim > 0 ? 'Trim ke buritan' : 'Trim ke haluan', m(k.trim)] : ['Kapal rata', ''],
    ...(ada(k.beda) ? [[k.beda > 0 ? 'Miring ke kanan' : 'Miring ke kiri', m(k.beda)]] : []),
    ...(ada(k.lengkung) ? [[k.lengkung > 0 ? 'Sagging (tengah turun)' : 'Hogging (tengah naik)', m(k.lengkung)]] : []),
    ...(isNum(k.rho) ? [['Density air', `${fmt(k.rho, 3)} t/m³`]] : []),
  ];
}
/** Arti warna di gambar kapal: [warna, nama, berat]. */
export const legendaKapal = (k) => [
  ...(k.isi ? [[k.curah, 'Muatan', '']] : []),
  ...[['ballast', 'Air ballast'], ['airTawar', 'Air tawar'], ['bahanBakar', 'Bahan bakar'], ['lain', 'Lainnya']].filter(([x]) => k.berat[x] > 0).map(([x, l]) => [x, l, `${fmt(k.berat[x], 0)} MT`]),
  ...(k.lunas > 0 ? [['emas', 'Pelat dasar', `${fmtRaw(k.lunas)} mm`]] : []),
];
export const warnaGambar = (nama) => WARNA[nama];
