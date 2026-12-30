// Skor mutu SMARTS per aspek dan rata-rata berbobot, untuk /nilai-smarts. Rubriknya agen/skor/rubrik.json, hasilnya agen/SKOR.md.
//   node tests/skor.mjs ukur --ke=mentah.json [--folder=salinan versi lain]   ukur dengan mesin (±1 menit, butuh Google Chrome)
//   node tests/skor.mjs lembar                                                daftar pertanyaan pengamatan beserta jawaban terakhir
//   node tests/skor.mjs catat --mentah=… --amati=… --uji=a.txt,b.txt [--tanggal=2026-12-22] [--catatan="…"]
//   node tests/skor.mjs laporan                                               hitung ulang semua skor (mis. setelah bobot diubah)
// Yang disimpan di riwayat adalah angka mentah, bukan skornya, jadi perubahan bobot berlaku juga untuk versi lama.
// Rincian butir pengaman hanya tampil di terminal: repo ini publik.
import http from 'node:http';
import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RUBRIK = join(REPO, 'agen/skor/rubrik.json');
const RIWAYAT = join(REPO, 'agen/skor/riwayat.json');
const LAPORAN = join(REPO, 'agen/SKOR.md');
const berhenti = (pesan) => { console.error(pesan); process.exit(2); };
const [perintah, ...sisa] = process.argv.slice(2);
const pilihan = {};
for (const a of sisa) {
  const m = /^--(mentah|amati|uji|ke|folder|tanggal|catatan)=(.+)$/s.exec(a);
  if (!m) berhenti(`Pilihan tidak dikenal: ${a}`);
  pilihan[m[1]] = m[2];
}
const bacaJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const tengah = (d) => [...d].sort((a, b) => a - b)[Math.floor(d.length / 2)];
const persen = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
const versiDi = (akar) => /const VERSION = '(v[\d.]+)'/.exec(readFileSync(join(akar, 'sw.js'), 'utf8'))[1];

// ================================================================== aritmetika acuan (pecahan BigInt, tanpa angka desimal komputer)
const B = (n, d = 1n) => (d < 0n ? { n: -n, d: -d } : { n, d });
const dari = (s) => { const [, m, a, b = ''] = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(s)); return B(BigInt(m + a + b), 10n ** BigInt(b.length)); };
const tambah = (a, b) => B(a.n * b.d + b.n * a.d, a.d * b.d);
const kurang = (a, b) => tambah(a, B(-b.n, b.d));
const kali = (a, b) => B(a.n * b.n, a.d * b.d);
const bagi = (a, b) => B(a.n * b.d, a.d * b.n);
const jumlah = (d) => d.reduce(tambah);
const rata = (d) => bagi(jumlah(d), B(BigInt(d.length)));
/** Dibulatkan ke d desimal, 5 ke atas menjauhi nol. */
function bulat(x, d) {
  const k = 10n ** BigInt(d); const minus = x.n < 0n;
  const q = ((minus ? -x.n : x.n) * k * 2n + x.d) / (x.d * 2n);
  return B(minus ? -q : q, k);
}
/** Pecahan berpenyebut 10^d menjadi Number yang sama dengan menulis angkanya. */
function angka(x) {
  const d = String(x.d).length - 1; const s = String(x.n < 0n ? -x.n : x.n).padStart(d + 1, '0');
  return Number(`${x.n < 0n ? '-' : ''}${s.slice(0, s.length - d)}.${s.slice(s.length - d) || 0}`);
}
function acuanSounding(i) {
  const D = Object.fromEntries(Object.entries(i).filter(([, v]) => typeof v === 'string' && /^-?[\d.]+$/.test(v)).map(([k, v]) => [k, dari(v)]));
  const nol = B(0n); const kapal = i.objek === 'kapal';
  let t = rata(i.tinggi.map(dari));
  if (D.ullageAcuan) t = kurang(D.ullageAcuan, t);
  t = bulat(t, 0);
  const suhu = bulat(rata(i.suhu.map(dari)), 1);
  const h = bulat(tambah(t, kapal ? D.koreksiTrim || nol : D.tinggiMeja), 3);
  const cm = (h.n / (h.d * 10n)) * 10n; const mm = kurang(h, B(cm));
  const vApp = bulat(i.metode === 'fraksi' ? tambah(D.v1, mm.n ? D.vFraksi : nol) : tambah(D.v1, kali(bagi(mm, B(10n)), kurang(D.v2, D.v1))), 3);
  const fk = kapal ? B(1n) : bulat(tambah(B(1n), kali(kurang(suhu, D.suhuKalibrasi), D.muai)), 5);
  const vObs = bulat(kali(D.airBebas ? bulat(kurang(vApp, D.airBebas), 3) : vApp, fk), 3);
  const vol = bulat(bagi(vObs, B(1000n)), 3);
  let massa;
  if (D.vcf) {
    const v15 = bulat(kali(vol, D.vcf), 3);
    const net = D.bsw ? bulat(kali(v15, kurang(B(1n), bagi(D.bsw, B(100n)))), 3) : v15;
    massa = bulat(kali(net, i.udara ? kurang(D.density, dari('0.0011')) : D.density), 3);
  } else massa = bulat(kali(vol, D.density), 3);
  return { tinggiTerkoreksiMm: angka(h), vApp: angka(vApp), vObs: angka(vObs), volumeKL: angka(vol), massaMT: angka(massa), kgm: angka(bulat(kali(massa, B(1000n)), 0)) };
}
function acuanDraft({ arah, kapal, awal, akhir }) {
  const L = dari(kapal.lbp); const [dH, dT, dB] = ['jarakH', 'jarakT', 'jarakB'].map((x) => dari(kapal[x] || '0'));
  const satu = (k) => {
    const dua = (x) => rata([dari(k[`${x}Ki`]), dari(k[`${x}Ka`])]);
    const [H, T, U] = ['haluan', 'tengah', 'buritan'].map(dua);
    const miring = bagi(kurang(U, H), kurang(kurang(L, dH), dB));
    const h = bulat(kurang(H, kali(miring, dH)), 4); const t = bulat(kurang(T, kali(miring, dT)), 4); const b = bulat(tambah(U, kali(miring, dB)), 4);
    const trim = bulat(kurang(b, h), 4);
    const qm = bulat(bagi(jumlah([h, b, kali(B(6n), t)]), B(8n)), 4);
    const k1 = bulat(bagi(jumlah([kali(kali(kali(trim, dari(k.lcf)), dari(k.tpc)), B(100n))]), L), 3);
    const k2 = bulat(bagi(kali(kali(kali(trim, trim), B(50n)), dari(k.dmtc)), L), 3);
    const dispTrim = bulat(jumlah([dari(k.disp), k1, k2]), 3);
    const dispAir = bulat(bagi(kali(dispTrim, dari(k.rho)), dari(kapal.rhoTabel)), 3);
    const bersih = bulat(kurang(dispAir, bulat(jumlah([dari(k.ballast), dari(k.airTawar), dari(k.bahanBakar)]), 3)), 3);
    return { qm, k1, k2, dispAir, bersih };
  };
  const a = satu(awal); const b = satu(akhir);
  return { qmAwal: angka(a.qm), k1Awal: angka(a.k1), k2Awal: angka(a.k2), airAwal: angka(a.dispAir), bersihAwal: angka(a.bersih), bersihAkhir: angka(b.bersih),
    muatan: angka(bulat(arah === 'bongkar' ? kurang(a.bersih, b.bersih) : kurang(b.bersih, a.bersih), 3)) };
}
/** Kasus acak yang selalu sama (benih tetap), termasuk rata-rata yang jatuh tepat di angka 5. */
function buatKasus(ada) {
  let s = 20261223;
  const acak = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const antara = (a, b, d = 0) => (a + acak() * (b - a)).toFixed(d);
  const dasar = () => {
    const n = 1 + Math.floor(acak() * 3); const t0 = +antara(1000, 18000); const v1 = antara(100000, 4000000, acak() < 0.5 ? 0 : 3);
    return { metode: acak() < 0.3 ? 'fraksi' : 'interpolasi', tinggi: Array.from({ length: n }, () => String(t0 + Math.floor(acak() * 3))), suhu: Array.from({ length: n }, () => antara(25, 60, 1)),
      suhuKalibrasi: antara(15, 40), tinggiMeja: antara(0, 400), muai: antara(0.00002, 0.00006, 7), v1, v2: (+v1 + +antara(500, 4000)).toFixed(3), vFraksi: antara(100, 2500, 1), density: antara(0.78, 1.1, acak() < 0.5 ? 1 : 4) };
  };
  const banyak = (n, fn) => Array.from({ length: n }, fn);
  const sounding = banyak(400, dasar);
  if (ada.trim) sounding.push(...banyak(100, () => ({ ...dasar(), objek: 'kapal', koreksiTrim: antara(-90, 90) })));
  if (ada.ullage) sounding.push(...banyak(100, () => { const d = dasar(); return { ...d, ullageAcuan: String(+d.tinggi[0] * 2 + 50), airBebas: antara(0, 5000, 1) }; }));
  if (ada.vcf) sounding.push(...banyak(100, () => ({ ...dasar(), vcf: antara(0.95, 1, 4), bsw: antara(0, 2, 2), udara: acak() < 0.5 })));
  const kondisi = (d) => ({ ...Object.fromEntries(['haluan', 'tengah', 'buritan'].flatMap((x) => ['Ki', 'Ka'].map((y) => [x + y, (d + acak() * 0.4).toFixed(2)]))), disp: antara(d * 4000, d * 4400, 1), tpc: antara(45, 55, 2), lcf: antara(-5, 5, 2), dmtc: antara(0, 30, 1), rho: antara(1, 1.03, 3), ballast: antara(0, 3000, 1), airTawar: antara(0, 300, 1), bahanBakar: antara(0, 900, 1) });
  const draft = ada.draft ? banyak(200, () => { const arah = acak() < 0.5 ? 'muat' : 'bongkar'; const [a, b] = [kondisi(4), kondisi(10)]; return { arah, kapal: { lbp: antara(150, 220, 2), rhoTabel: '1.025', jarakH: antara(-3, 3, 2), jarakT: antara(-1, 1, 2), jarakB: antara(-5, 5, 2) }, awal: arah === 'muat' ? a : b, akhir: arah === 'muat' ? b : a }; }) : [];
  return { sounding, draft };
}
/** Salah isi yang lazim di lapangan. Kunci "ganti" menimpa isian yang benar. */
const DASAR_SOUNDING = { metode: 'interpolasi', tinggi: [12345, 12346, 12345], suhu: [50, 50, 49], suhuKalibrasi: 40, tinggiMeja: 200, muai: 0.0000348, v1: 3595150, v2: 3598084, density: 0.9046 };
const SALAH_SOUNDING = [
  ['tinggi minus', { tinggi: [-12345, 12346, 12345] }], ['satu bacaan tinggi meleset 100 mm', { tinggi: [12345, 12445, 12345] }], ['tinggi hanya diukur sekali', { tinggi: [12345] }],
  ['tinggi diisi dalam cm', { tinggi: [1234.5, 1234.6, 1234.5] }], ['tinggi kelebihan satu digit', { tinggi: [123450, 123460, 123450] }], ['tinggi kosong', { tinggi: [] }],
  ['suhu tanpa koma (505)', { suhu: [505, 505, 495] }], ['satu suhu meleset 20 derajat', { suhu: [50, 70, 49] }], ['suhu kosong', { suhu: [] }], ['suhu kalibrasi 400', { suhuKalibrasi: 400 }],
  ['meja ukur minus', { tinggiMeja: -200 }], ['muai kurang nol', { muai: 0.00348 }], ['muai linier, bukan volume', { muai: 0.0000116 }], ['V1 dan V2 tertukar', { v1: 3598084, v2: 3595150 }],
  ['V2 kelebihan digit', { v2: 35980840 }], ['V1 kurang digit', { v1: 359515 }], ['density dalam kg/m3', { density: 904.6 }], ['density salah koma', { density: 0.09046 }],
];
const DASAR_DRAFT = { arah: 'muat', kapal: { lbp: 182, lightship: 9850, rhoTabel: 1.025 },
  awal: { waktu: '2026-12-20T08:00', haluanKi: 3.5, haluanKa: 3.5, tengahKi: 4, tengahKa: 4, buritanKi: 4.5, buritanKa: 4.5, disp: 15600, tpc: 46, lcf: 2.5, dmtc: 5, rho: 1.025, ballast: 5000, airTawar: 200, bahanBakar: 500 },
  akhir: { waktu: '2026-12-21T08:00', haluanKi: 10.4, haluanKa: 10.4, tengahKi: 10.5, tengahKa: 10.5, buritanKi: 10.6, buritanKa: 10.6, disp: 45500, tpc: 52, lcf: 3, dmtc: 8, rho: 1.025, ballast: 100, airTawar: 150, bahanBakar: 450 } };
const SALAH_DRAFT = [
  ['draft tanpa koma', { awal: { haluanKi: 35 } }], ['density air 1025', { awal: { rho: 1025 } }], ['LCF diukur dari AP', { awal: { lcf: 88.5 } }], ['displacement kurang digit', { akhir: { disp: 4550 } }],
  ['draft tengah kiri dan kanan beda 1 m', { akhir: { tengahKa: 11.5 } }], ['waktu survei terbalik', { akhir: { waktu: '2026-12-19T08:00' } }], ['muat dipilih bongkar', { arah: 'bongkar' }], ['ballast kelebihan digit', { awal: { ballast: 50000 } }],
];

// ================================================================== dijalankan di dalam halaman
/** Alat bantu di halaman; dipasang sekali per halaman lewat addInitScript. */
function alatHalaman() {
  const tampak = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  const teksLangsung = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').replace(/\s+/g, ' ').trim();
  const wilayah = () => [...document.querySelectorAll('main *, header *, #tabbar *, .topbar *')].filter((el, i, d) => d.indexOf(el) === i && !el.closest('svg, script, style'));
  const kanvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const warna = (s) => {
    const m = /^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+%?))?\)$/.exec(s);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]];
    kanvas.clearRect(0, 0, 1, 1); kanvas.fillStyle = '#000'; kanvas.fillStyle = s; kanvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = kanvas.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255];
  };
  const tumpuk = (atas, bawah) => [0, 1, 2].map((i) => atas[i] * atas[3] + bawah[i] * (1 - atas[3])).concat(1);
  const terang = (c) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rasio = (a, b) => { const [x, y] = [terang(a), terang(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  /** Semua kemungkinan warna latar (gradasi diwakili setiap warnanya), atau null bila latarnya gambar. */
  function latar(el) {
    const lapis = [];
    for (let e = el; e; e = e.parentElement) {
      const g = getComputedStyle(e);
      if (g.backgroundImage.includes('url(')) return null;
      const grad = g.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]+\)/g);
      if (grad) lapis.push(grad.map(warna));
      const c = warna(g.backgroundColor);
      if (c[3] > 0) lapis.push([c]);
      if (c[3] === 1 || (grad && grad.every((x) => warna(x)[3] === 1))) break;
    }
    let hasil = [[...warna(getComputedStyle(document.documentElement).colorScheme.includes('dark') ? '#121212' : '#ffffff')]];
    for (const l of lapis.reverse()) hasil = l.flatMap((atas) => hasil.map((bawah) => tumpuk(atas, bawah))).slice(0, 64);
    return hasil;
  }
  const ALAT = {
    kontras() {
      const salah = []; let n = 0;
      for (const el of wilayah()) {
        const t = teksLangsung(el);
        if (!/[\p{L}\p{N}]/u.test(t) || !tampak(el) || el.closest(':disabled, [aria-disabled=true]')) continue;
        const bg = latar(el); if (!bg) continue;
        const g = getComputedStyle(el); let pudar = 1;
        for (let e = el; e; e = e.parentElement) pudar *= +getComputedStyle(e).opacity;
        const c = warna(g.color); const px = parseFloat(g.fontSize);
        const batas = px >= 24 || (px >= 18.66 && +g.fontWeight >= 700) ? 3 : 4.5;
        const k = Math.min(...bg.map((b) => rasio(tumpuk([c[0], c[1], c[2], c[3] * pudar], b), b)));
        n++; if (k < batas) salah.push(`${t.slice(0, 30)} (${k.toFixed(2)})`);
      }
      return { n, salah };
    },
    ketuk() {
      // daerah ketuk bisa lebih luas dari kotaknya (mis. ::after seluas kepala kartu), jadi yang tampak kecil diperiksa titik demi titik
      const dalamKalimat = (el) => el.tagName === 'A' && getComputedStyle(el).display === 'inline' && teksLangsung(el.parentElement).length > 0; // dikecualikan WCAG 2.5.8
      const luas = (el) => {
        let r = el.getBoundingClientRect(); if (r.width >= 39.5 && r.height >= 39.5) return [r.width, r.height];
        el.scrollIntoView({ block: 'center' }); r = el.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2;
        const sejauh = (dx, dy) => { let n = 0; while (n < 40 && document.elementFromPoint(x + dx * (n + 1), y + dy * (n + 1))?.closest('button, a, select') === el) n++; return n; };
        return [Math.max(r.width, sejauh(-1, 0) + sejauh(1, 0)), Math.max(r.height, sejauh(0, -1) + sejauh(0, 1))];
      };
      const d = [...document.querySelectorAll('main button, main a[href], main select, #tabbar button')].filter((el) => tampak(el) && !dalamKalimat(el)).map((el) => [el, ...luas(el)]);
      const kecil = d.filter(([, l, t]) => l < 39.5 || t < 39.5).map(([el, l, t]) => `${(el.getAttribute('aria-label') || el.innerText || el.id).trim().replace(/\s+/g, ' ').slice(0, 28)} ${Math.round(l)}×${Math.round(t)}`);
      return { n: d.length, kecil };
    },
    /** Tulisan yang sebagian terlihat dan sebagian tertutup tepi wadahnya, atau keluar dari layar. */
    potong() {
      const salah = new Set();
      const jalan = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = jalan.nextNode(); n; n = jalan.nextNode()) {
        const el = n.parentElement; const t = n.data.replace(/\s+/g, ' ').trim();
        if (!/[\p{L}\p{N}]{2}/u.test(t) || !el.closest('main, header, .topbar, #tabbar') || el.closest('svg, script, style, option, textarea') || !tampak(el)) continue;
        const kisar = document.createRange(); kisar.selectNodeContents(n); const r = kisar.getBoundingClientRect();
        if (r.width < 2) continue;
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
          const g = getComputedStyle(e);
          if (/auto|scroll/.test(g.overflowX) && e !== document.body) break;
          const w = e.getBoundingClientRect(); const batas = e === document.body ? { left: 0, right: innerWidth } : w;
          if ((e === document.body || /hidden|clip/.test(g.overflowX)) && (r.right > batas.right + 1.5 || r.left < batas.left - 1.5) && r.left < batas.right && r.right > batas.left) { salah.add(t.slice(0, 40)); break; }
        }
      }
      return [...salah];
    },
    /** Teks yang masih berbahasa Indonesia saat bahasa lain dipasang, dikenali dari kata tugasnya. Data pengguna (data-tetap) dilewati. */
    terjemah() {
      const kata = /(^|[^\p{L}])(yang|dan|atau|untuk|dengan|dari|belum|tidak|sudah|pada|ini|saat|bila|lebih|adalah|akan|bisa|semua|setiap|sebelum|sesudah|setelah|anda|pilih|simpan|tambah|hapus|cari|buka|isi|ubah|tampilkan|dalam)(?=$|[^\p{L}])/iu;
      const sisa = new Set(); let n = 0;
      const jalan = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let x = jalan.nextNode(); x; x = jalan.nextNode()) {
        const t = x.data.replace(/\s+/g, ' ').trim();
        if (!/\p{L}{2}/u.test(t) || !x.parentElement.closest('main, header, .topbar, #tabbar') || x.parentElement.closest('[data-tetap], svg, script, style')) continue;
        n++; if (kata.test(t)) sisa.add(t.slice(0, 60));
      }
      return { n, sisa: [...sisa] };
    },
    kalimat() {
      const blok = 'p, li, h1, h2, h3, h4, label, button, td, th, small, figcaption, summary, .hint, .muted';
      return [...document.querySelectorAll('main')].flatMap((m) => [...m.querySelectorAll(blok)]).filter((el) => !el.querySelector('p, li, h1, h2, h3, h4, td, figcaption') && !el.closest('svg'))
        .flatMap((el) => el.textContent.replace(/\s+/g, ' ').trim().split(/(?<=[.?!])\s+(?=[\p{Lu}])/u)).filter((k) => k.split(' ').length >= 3);
    },
    bantuan() {
      const d = [...document.querySelectorAll('main .input-unit input, main .field input.input')].filter((x) => x.type !== 'checkbox' && tampak(x));
      const kelompok = { t: 'tinggi', s: 'suhu' }; // tiga bacaan memakai satu penjelasan di judulnya
      const tanpa = d.filter((x) => { const k = (x.dataset.k || '').split('.')[0]; return !x.closest('.field')?.querySelector('[data-bantu]') && !document.querySelector(`main [data-bantu="${kelompok[k] || k}"]`); });
      return { n: d.length, tanpa: tanpa.map((x) => x.dataset.k || x.name || x.id) };
    },
    lebar: () => Math.round((document.querySelector('main').getBoundingClientRect().width / innerWidth) * 100),
  };
  Object.defineProperty(window, '__skor', { value: ALAT });
}
/** Dijalankan di halaman: bandingkan mesin hitung aplikasi dengan jawaban acuan, lalu coba contoh salah isi. */
async function cekHitung({ sounding, draft, dasarS, salahS, dasarD, salahD }) {
  const ang = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(Number) : typeof v === 'string' && /^-?[\d.]+$/.test(v) ? Number(v) : v]));
  const { hitung } = await import('/js/calc.js');
  const beda = []; let benar = 0;
  const cocok = (nama, h, jawab) => { const x = Object.entries(jawab).find(([k, v]) => h[k] !== v); if (x) beda.push(`${nama}: ${x[0]} = ${h[x[0]]}, acuan ${x[1]}`); else benar++; };
  sounding.forEach(([i, jawab], n) => { const h = hitung(ang(i), { desFaktor: 5 }); cocok(`sounding ${n}${h.err.length ? ` (${h.err[0]})` : ''}`, h, jawab); });
  const lolos = []; let kena = 0;
  const tangkap = (nama, ada) => { if (ada) kena++; else lolos.push(nama); };
  const catatan = (h) => [...(h.err || []), ...(h.warn || []), ...(h.tolak || [])].length;
  const d0 = hitung(dasarS, { desFaktor: 5 });
  if (catatan(d0)) throw new Error(`isian sounding yang benar malah diperingatkan: ${[...d0.err, ...d0.warn].join('; ')}`);
  for (const [nama, ganti] of salahS) tangkap(nama, catatan(hitung({ ...dasarS, ...ganti }, { desFaktor: 5 })));
  if (draft.length) {
    const { hitungDraft } = await import('/js/draft.js');
    const semua = (h) => catatan(h) + catatan(h.awal) + catatan(h.akhir);
    draft.forEach(([i, jawab], n) => {
      const h = hitungDraft({ arah: i.arah, kapal: ang(i.kapal), awal: ang(i.awal), akhir: ang(i.akhir) });
      cocok(`draft ${n}`, { qmAwal: h.awal.sarat?.qm, k1Awal: h.awal.koreksi1, k2Awal: h.awal.koreksi2, airAwal: h.awal.dispAir, bersihAwal: h.awal.bersih, bersihAkhir: h.akhir.bersih, muatan: h.muatan }, jawab);
    });
    const b0 = hitungDraft(dasarD);
    if (semua(b0)) throw new Error(`isian draft yang benar malah diperingatkan: ${JSON.stringify([b0.err, b0.tolak, b0.warn, b0.awal.err, b0.awal.tolak, b0.awal.warn, b0.akhir.err, b0.akhir.tolak, b0.akhir.warn])}`);
    for (const [nama, g] of salahD) tangkap(nama, semua(hitungDraft({ arah: g.arah || dasarD.arah, kapal: dasarD.kapal, awal: { ...dasarD.awal, ...g.awal }, akhir: { ...dasarD.akhir, ...g.akhir } })));
  }
  return { benar, beda, kena, lolos };
}

// ================================================================== ukur
async function ukur() {
  const { chromium } = await import('playwright-core');
  const AKAR = resolve(pilihan.folder || REPO);
  if (!pilihan.ke) berhenti('Sebutkan tempat hasilnya: --ke=mentah.json');
  if (!existsSync(join(AKAR, 'sw.js'))) berhenti(`${AKAR} bukan folder SMARTS`);
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
  let muatan = [];
  const server = http.createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    if (p.includes('..')) { r.writeHead(400); r.end(); return; }
    try {
      // tanpa login: aplikasi langsung berjalan dan server asli tidak dihubungi
      let b = p === '/js/firebase-config.js' ? Buffer.from('export const FIREBASE_CONFIG = null;') : await readFile(join(AKAR, p));
      const e = extname(p); const kepala = { 'content-type': MIME[e] || 'application/octet-stream', 'cache-control': 'no-store' };
      if (['.html', '.js', '.css', '.webmanifest', '.svg'].includes(e)) { b = gzipSync(b); kepala['content-encoding'] = 'gzip'; }
      muatan.push(b.length); r.writeHead(200, kepala); r.end(b);
    } catch { r.writeHead(404); r.end(); }
  }).listen(0, '127.0.0.1');
  await new Promise((ok) => server.once('listening', ok));
  const DASAR = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });
  const hasil = {}; const rinci = {}; const galat = [];
  const halaman = async ({ lebar = 360, tinggi = lebar < 768 ? 740 : 768, tema = 'light', sw = 'block' } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: lebar, height: tinggi }, colorScheme: tema, locale: 'id-ID', timezoneId: 'Asia/Jakarta', serviceWorkers: sw });
    await ctx.addInitScript(alatHalaman);
    const pg = await ctx.newPage(); pg.setDefaultTimeout(20000); pg.on('pageerror', (e) => galat.push(e.message));
    return { ctx, pg };
  };
  const lambat = async (ctx, pg, { jaringan = true } = {}) => {
    const cdp = await ctx.newCDPSession(pg);
    if (jaringan) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    return cdp;
  };
  const masuk = async (pg) => {
    await pg.goto(DASAR);
    await pg.locator('main input[type=checkbox]').check();
    await pg.click('#btnSetuju');
    await pg.fill('[name=nama]', 'andi uji coba'); await pg.fill('[name=nip]', '199001012010011001');
    await pg.selectOption('[name=gol]', 'III/c'); await pg.fill('[name=jabatan]', 'Pemeriksa Bea dan Cukai');
    await pg.getByRole('button', { name: 'Pilih kantor Anda' }).click();
    await pg.locator('#sheet-root .kt-baris').first().click();
    await pg.getByRole('button', { name: 'Mulai Menggunakan' }).click();
    await pg.locator('#sheet-root [data-ok]').last().click();
    await pg.locator('#btnSimpan').waitFor();
  };
  const daftarMenu = (pg) => pg.evaluate(() => [...document.querySelectorAll('#tabbar button[data-tab]')].map((b) => b.dataset.tab));
  const buka = async (pg, m) => { await pg.evaluate((x) => window.__app.go(x), m); await pg.waitForTimeout(700); };
  /** Datangi setiap menu, ditambah bagian di dalam Laporan, Panduan, dan Setelan. */
  const keliling = async (pg, fn) => {
    for (const m of await daftarMenu(pg)) {
      await buka(pg, m); await fn(m);
      if (['hitung', 'draft'].includes(m)) continue;
      const seg = pg.locator('main .seg').first(); const n = await seg.count() ? await seg.locator('button').count() : 0;
      for (let i = 1; i < n; i++) { await seg.locator('button').nth(i).click(); await pg.waitForTimeout(600); await fn(`${m}${i + 1}`); }
    }
  };
  try {
    // ---------------------------------------------------------------- 1. waktu: satu per satu, tanpa pekerjaan lain
    const waktu = [];
    for (let i = 0; i < 3; i++) {
      const { ctx, pg } = await halaman(); await lambat(ctx, pg); muatan = [];
      const t0 = Date.now(); await pg.goto(DASAR); await pg.locator('#btnSetuju').waitFor(); waktu.push(Date.now() - t0);
      if (i === 2) { await pg.waitForLoadState('networkidle'); await pg.waitForTimeout(3000); hasil.unduh = Math.round(muatan.reduce((a, b) => a + b, 0) / 1024); }
      await ctx.close();
    }
    hasil.buka = Math.round(tengah(waktu) / 100) / 10;
    {
      const { ctx, pg } = await halaman({ sw: 'allow' }); await masuk(pg);
      await pg.evaluate(() => navigator.serviceWorker.ready);
      await pg.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('sounding-')), null, { timeout: 30000 });
      await pg.waitForTimeout(1500);
      const ulang = [];
      for (let i = 0; i < 3; i++) { const p2 = await ctx.newPage(); await lambat(ctx, p2); const t0 = Date.now(); await p2.goto(DASAR); await p2.locator('#btnSimpan').waitFor(); ulang.push(Date.now() - t0); await p2.close(); }
      hasil.bukaUlang = Math.round(tengah(ulang) / 100) / 10;
      await ctx.close();
    }
    {
      const { ctx, pg } = await halaman(); await masuk(pg);
      const menu = await daftarMenu(pg);
      for (const m of menu) await buka(pg, m); // bagian yang dimuat saat pertama dibuka tidak ikut dihitung
      await lambat(ctx, pg, { jaringan: false });
      const catat = (m) => pg.evaluate(async (x) => { const t0 = performance.now(); await window.__app.go(x); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); return performance.now() - t0; }, m);
      const lama = {};
      for (let i = 0; i < 3; i++) for (const m of menu) { (lama[m] ||= []).push(await catat(m)); await pg.waitForTimeout(250); }
      hasil.pindah = Math.round(tengah(Object.values(lama).flat()));
      rinci.pindah = Object.entries(lama).map(([m, d]) => `${m} ${Math.round(tengah(d))} ms`).join(', ');
      await pg.evaluate(async () => {
        const { db, loadAll, S } = window.__app; const { dataContoh } = await import('/js/fitur-contoh.js'); const s = dataContoh().sounding[0];
        for (let i = 0; i < 600; i++) await db.putLokal('sounding', { ...s, id: `skor${i}`, noTangki: `UJI-${i}` });
        await loadAll(); S.dataTab = 'sounding';
      });
      const banyak = [];
      for (let i = 0; i < 3; i++) { await buka(pg, 'hitung'); banyak.push(await catat('data')); if (!await pg.locator('#list > .item').count()) throw new Error('daftar 600 sounding tidak tampil'); }
      hasil.banyak = Math.round(tengah(banyak));
      await ctx.close();
    }
    // ---------------------------------------------------------------- 2. sisanya bersamaan
    const kontras = { n: 0, salah: [] }; const potong = new Set(); const terjemah = { n: 0, sisa: [] };
    const tugas = {
      async terang() {
        const { ctx, pg } = await halaman(); await masuk(pg);
        const ketuk = { n: 0, kecil: new Set() }; const kalimat = new Set();
        await buka(pg, 'hitung'); // tunggu animasi masuk selesai
        const b = await pg.evaluate(() => window.__skor.bantuan()); hasil.bantuan = persen(b.n - b.tanpa.length, b.n); rinci.bantuan = `tanpa penjelasan: ${b.tanpa.join(', ') || '-'}`;
        await keliling(pg, async (m) => {
          const [k, t, kal] = await pg.evaluate(() => [window.__skor.kontras(), window.__skor.ketuk(), window.__skor.kalimat()]);
          kontras.n += k.n; kontras.salah.push(...k.salah.map((x) => `${m}: ${x}`)); ketuk.n += t.n; t.kecil.forEach((x) => ketuk.kecil.add(`${m}: ${x}`)); kal.forEach((x) => kalimat.add(x));
        });
        hasil.ketuk = persen(ketuk.n - ketuk.kecil.size, ketuk.n); rinci.ketuk = [...ketuk.kecil];
        const panjang = [...kalimat].filter((x) => x.split(' ').length > 20); hasil.kalimat = persen(kalimat.size - panjang.length, kalimat.size); rinci.kalimat = panjang.map((x) => x.slice(0, 110));
        await ctx.close();
      },
      async gelap() {
        const { ctx, pg } = await halaman({ tema: 'dark' }); await masuk(pg);
        await keliling(pg, async (m) => { const k = await pg.evaluate(() => window.__skor.kontras()); kontras.n += k.n; kontras.salah.push(...k.salah.map((x) => `${m} gelap: ${x}`)); });
        await ctx.close();
      },
      ...Object.fromEntries([320, 360].flatMap((lebar) => ['id', 'en', 'zh'].map((b) => [`sempit ${lebar} ${b}`, async () => {
        const { ctx, pg } = await halaman({ lebar }); await masuk(pg);
        if (b !== 'id') { await pg.waitForTimeout(700); /* history.go() dari lembar yang baru ditutup membatalkan goto */ await pg.evaluate((x) => import('/js/bahasa.js').then((m) => m.setBahasa(x)), b); await pg.goto('about:blank'); await pg.goto(DASAR); await pg.locator('#btnSimpan').waitFor(); }
        await keliling(pg, async (m) => {
          (await pg.evaluate(() => window.__skor.potong())).forEach((x) => potong.add(`${lebar} ${b} ${m}: ${x}`));
          if (b !== 'id' && lebar === 360) { const t = await pg.evaluate(() => window.__skor.terjemah()); terjemah.n += t.n; terjemah.sisa.push(...t.sisa.map((x) => `${b} ${m}: ${x}`)); }
        });
        await ctx.close();
      }]))),
      async laptop() {
        const { ctx, pg } = await halaman({ lebar: 1366 }); await masuk(pg); const d = [];
        for (const m of ['hitung', 'data']) { await buka(pg, m); d.push(await pg.evaluate(() => window.__skor.lebar())); }
        hasil.lebarLaptop = Math.round((d[0] + d[1]) / 2); rinci.lebarLaptop = `Hitung ${d[0]}%, Laporan ${d[1]}%`;
        await ctx.close();
      },
      async isian() {
        const { ctx, pg } = await halaman({ lebar: 390, tinggi: 844 }); await masuk(pg);
        let n = 0; const lembar = () => pg.locator('#sheet-root .sheet-backdrop:not(.tertutup)').last();
        // hanya kolom yang masih kosong yang diisi dan dihitung, jadi isian otomatis yang baru langsung terlihat di angkanya
        const isi = async (l, v) => { if (!(await l.inputValue()).trim()) { await l.fill(v); n++; } };
        const tekan = async (l) => { await l.click(); n++; };
        const ukurSekali = async ({ t, s, v1, v2 }) => {
          for (let i = 0; i < 3; i++) { await isi(pg.locator(`[id="f-t.${i}"]`), t[i]); await isi(pg.locator(`[id="f-s.${i}"]`), s[i]); }
          for (const [k, v] of [['suhuKalibrasi', '40'], ['tinggiMeja', '200'], ['muai', '0,0000348'], ['v1', v1], ['v2', v2], ['density', '0,9046']]) await isi(pg.locator(`#f-${k}`), v);
          await tekan(pg.locator('#btnSimpan:not([disabled])'));
          await isi(lembar().locator('[name=noTangki]'), 'R17-A'); await isi(lembar().locator('[name=waktu]'), '2026-12-20T08:00');
          if (await lembar().locator('.field', { has: pg.locator('#btnTambahPJ') }).locator('.opsional').count()) { /* sejak v5.19.0 boleh menyusul: tidak perlu diisi untuk menyimpan */ } else if (!await lembar().locator('select[name=penggunaJasaId]').count()) {
            await tekan(lembar().locator('#btnTambahPJ')); await isi(lembar().locator('[name=nama]'), 'Bagus Suhardja'); await isi(lembar().locator('[name=jabatan]'), 'Kepala Gudang');
            await tekan(lembar().locator('#btnAddPr')); await isi(lembar().locator('[name=nama]'), 'PT Maju Jaya Uji'); await isi(lembar().locator('[name=npwp]'), '0012345678901000'); await isi(lembar().locator('[name=alamat]'), 'Jl. Pelabuhan No. 1, Dumai');
            await tekan(lembar().locator('#btnMSave')); await pg.locator('#sheet-root [name=npwp]').waitFor({ state: 'detached' });
            await tekan(lembar().locator('#btnMSave')); await pg.locator('#sheet-root #fMaster').waitFor({ state: 'detached' });
          } else if (!await lembar().locator('select[name=penggunaJasaId]').inputValue()) { await lembar().locator('select[name=penggunaJasaId]').selectOption({ index: 1 }); n++; }
          // lokasi sejak v5.26.0 boleh menyusul: tidak perlu diisi untuk menyimpan
          if (!await lembar().locator('.field', { has: pg.locator('[name=lokasi]') }).locator('.opsional').count()) await isi(lembar().locator('[name=lokasi]'), 'Tangki Timbun PT Maju Jaya Uji');
          await tekan(lembar().locator('#btnDoSave')); await pg.waitForFunction(() => !document.querySelector('#sheet-root [name=noTangki]'));
          await pg.waitForTimeout(800);
        };
        await ukurSekali({ t: ['12345', '12346', '12345'], s: ['50', '50', '49'], v1: '3595150', v2: '3598084' }); hasil.isianPertama = n;
        if (await lembar().count()) await lembar().locator('[data-close]').first().click();
        if (await pg.evaluate(() => window.__app.S.sounding.length) !== 1) throw new Error('sounding pertama tidak tersimpan');
        n = 0; await buka(pg, 'hitung');
        // sounding berikutnya sungguhan dilakukan beberapa jam kemudian; di sini jam yang pertama dimundurkan supaya tidak dianggap data ganda
        await pg.evaluate(async () => { const { S, db, loadAll } = window.__app; await db.putLokal('sounding', { ...S.sounding[0], waktu: '2026-12-20T08:00' }); await loadAll(); });
        await ukurSekali({ t: ['6451', '6452', '6452'], s: ['40', '40,2', '40,2'], v1: '1745243', v2: '1747867' }); hasil.isianKedua = n;
        if (await pg.evaluate(() => window.__app.S.sounding.length) !== 2) throw new Error('sounding kedua tidak tersimpan');
        await ctx.close();
      },
      async offline() {
        const { ctx, pg } = await halaman({ sw: 'allow' }); await masuk(pg);
        await pg.evaluate(() => navigator.serviceWorker.ready);
        await pg.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('sounding-')), null, { timeout: 30000 });
        await pg.reload(); await pg.locator('#btnSimpan').waitFor(); await ctx.setOffline(true); await pg.reload(); await pg.locator('#btnSimpan').waitFor(); // bukan #tabbar: menunya sudah ada di HTML sebelum aplikasi siap
        const menu = await daftarMenu(pg); const mati = [];
        for (const m of menu) { try { await buka(pg, m); const n = (await pg.locator('main').innerText()).trim().length; if (n < 80) mati.push(`${m} (hanya ${n} huruf)`); } catch (e) { mati.push(`${m} (${e.message.split('\n')[0]})`); } }
        hasil.offline = persen(menu.length - mati.length, menu.length); rinci.offline = mati; await ctx.close();
      },
      async hitung() {
        const calc = readFileSync(join(AKAR, 'js/calc.js'), 'utf8');
        const ada = { trim: calc.includes('koreksiTrim'), ullage: calc.includes('ullageAcuan'), vcf: calc.includes("'vcf'"), draft: existsSync(join(AKAR, 'js/draft.js')) };
        const k = buatKasus(ada); const { ctx, pg } = await halaman(); await pg.goto(DASAR);
        const h = await pg.evaluate(cekHitung, { sounding: k.sounding.map((i) => [i, acuanSounding(i)]), draft: k.draft.map((i) => [i, acuanDraft(i)]), dasarS: DASAR_SOUNDING, salahS: SALAH_SOUNDING, dasarD: DASAR_DRAFT, salahD: ada.draft ? SALAH_DRAFT : [] });
        hasil.acuan = persen(h.benar, h.benar + h.beda.length); hasil.salahIsi = persen(h.kena, h.kena + h.lolos.length);
        rinci.acuan = [`${h.benar + h.beda.length} kasus (${Object.entries(ada).filter(([, v]) => v).map(([x]) => x).join(', ')})`, ...h.beda.slice(0, 5)]; rinci.salahIsi = [`${h.kena + h.lolos.length} contoh, tidak tertangkap:`, ...h.lolos];
        await ctx.close();
      },
      async cakupan() {
        const { ctx, pg } = await halaman(); await pg.coverage.startJSCoverage(); await pg.goto(`${DASAR}tests/index.html`);
        await pg.waitForFunction(() => /\d+ lulus, \d+ gagal/.test(document.body.innerText), null, { timeout: 40000 }); await pg.waitForTimeout(1500);
        let kena = 0; let semua = 0; const per = [];
        const sisa = new Set(['calc', 'pembulatan', 'tabel', 'draft'].filter((x) => existsSync(join(AKAR, `js/${x}.js`))));
        for (const f of await pg.coverage.stopJSCoverage()) {
          const nama = /\/js\/(\w+)\.js$/.exec(f.url)?.[1]; if (!sisa.delete(nama)) continue;
          const peta = new Uint8Array(f.source.length).fill(1);
          for (const fn of f.functions) for (const r of fn.ranges) peta.fill(r.count ? 1 : 0, r.startOffset, r.endOffset); // rentang dalam selalu sesudah rentang luarnya
          const n = peta.reduce((a, b) => a + b, 0); kena += n; semua += peta.length; per.push(`${nama} ${persen(n, peta.length)}%`);
        }
        for (const x of sisa) { semua += readFileSync(join(AKAR, `js/${x}.js`), 'utf8').length; per.push(`${x} 0% (tidak dimuat halaman uji)`); }
        hasil.cakupanRumus = persen(kena, semua); rinci.cakupanRumus = per.join(', '); await ctx.close();
      },
      audit: () => new Promise((ok) => execFile('npm', ['audit', '--package-lock-only', '--omit=dev', '--json'], { cwd: join(AKAR, 'functions'), timeout: 60000 }, (_, keluar) => {
        try { const v = JSON.parse(keluar).metadata.vulnerabilities; hasil.audit = v.high + v.critical; rinci.audit = `kritis ${v.critical}, tinggi ${v.high}, sedang ${v.moderate}, rendah ${v.low}`; } catch { hasil.audit = null; rinci.audit = 'npm audit tidak bisa dijalankan (tanpa internet?)'; }
        ok();
      })),
      async statis() { await ukurStatis(AKAR, hasil, rinci); },
    };
    const gagal = [];
    await Promise.all(Object.entries(tugas).map(([nama, fn]) => fn().catch((e) => gagal.push(`${nama}: ${e.message.split('\n')[0]}`))));
    hasil.kontras = persen(kontras.n - kontras.salah.length, kontras.n); rinci.kontras = [...new Set(kontras.salah)];
    hasil.terpotong = potong.size; rinci.terpotong = [...potong];
    hasil.terjemah = persen(terjemah.n - terjemah.sisa.length, terjemah.n); rinci.terjemah = terjemah.sisa;
    hasil.galat = galat.length; rinci.galat = [...new Set(galat)];
    if (gagal.length) { console.error(`UKURAN GAGAL, hasil tidak disimpan:\n  ${gagal.join('\n  ')}`); process.exitCode = 1; return; }
  } finally { await browser.close(); server.close(); }
  writeFileSync(pilihan.ke, `${JSON.stringify({ versi: versiDi(AKAR), ukur: hasil, rinci }, null, 1)}\n`);
  console.log(`${versiDi(AKAR)} → ${pilihan.ke}`);
  for (const a of bacaJson(RUBRIK).aspek) for (const i of a.indikator) if (i.id in hasil) {
    const r = rinci[i.id]; console.log(`  ${i.id.padEnd(15)} ${String(hasil[i.id] ?? 'tidak terukur').padStart(6)} ${i.satuan}${r?.length ? `  | ${(Array.isArray(r) ? `${r.slice(0, 6).join('; ')}${r.length > 6 ? `; … (${r.length})` : ''}` : r).slice(0, 420)}` : ''}`);
  }
}

/** Yang cukup dibaca dari berkasnya: gaya, susunan kode, dan butir pengaman. */
async function ukurStatis(akar, hasil, rinci) {
  const baca = (p) => (existsSync(join(akar, p)) ? readFileSync(join(akar, p), 'utf8') : '');
  const css = ['app', 'data', 'panduan', 'lihat'].map((n) => baca(`css/${n}.css`)) /* sama dengan ukur.mjs: tanpa laptop.css */.join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const beda = (re) => new Set([...css.matchAll(re)].map((m) => m[1].toLowerCase().trim())).size;
  hasil.ukuranHuruf = beda(/font-size:\s*([^;}]+)/g); hasil.warna = beda(/(#[0-9a-f]{3,8})\b(?=[^{}]*[;}])/gi);
  const { parse } = await import('acorn');
  const ISI = /^(kamus|isi-istilah.*|riwayat.*|soal.*|paket-soal|latihan-bahasa|kebijakan|peraturan|seed|contoh-barang|ilustrasi.*|firebase-config)\.js$/; // isi, bukan kode
  const kode = readdirSync(join(akar, 'js')).filter((f) => f.endsWith('.js') && !ISI.test(f)).map((f) => [f, baca(`js/${f}`)]);
  let fungsi = 0; const panjang = []; let baris = 0; let lebar = 0;
  for (const [f, s] of kode) {
    const b = s.split('\n').filter((x) => x.trim()); baris += b.length; lebar += b.filter((x) => x.length > 200).length;
    const telusur = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(telusur); return; }
      if (/Function/.test(n.type || '')) { fungsi++; const p = n.loc.end.line - n.loc.start.line + 1; if (p > 60) panjang.push(`${f}:${n.loc.start.line} ${p} baris`); }
      for (const [k, v] of Object.entries(n)) if (k !== 'loc') telusur(v);
    };
    telusur(parse(s, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowAwaitOutsideFunction: true }));
  }
  const besar = kode.map(([f, s]) => [f, Buffer.byteLength(s)]).sort((a, b) => b[1] - a[1]);
  hasil.berkasTerbesar = Math.round(besar[0][1] / 1024); rinci.berkasTerbesar = besar.slice(0, 3).map(([f, n]) => `${f} ${Math.round(n / 1024)} KB`).join(', ');
  hasil.fungsiPanjang = persen(panjang.length, fungsi); rinci.fungsiPanjang = panjang.sort((a, b) => +b.split(' ')[1] - +a.split(' ')[1]);
  hasil.barisPanjang = persen(lebar, baris);
  // daftar tetap; menambah atau mengubah butir berarti menaikkan "versi" di rubrik dan mengukur ulang versi awal
  const csp = ['index.html', 'lihat.html'].map((f) => /Content-Security-Policy" content="([^"]+)"/.exec(baca(f))?.[1] || '');
  const arah = (c, d) => new RegExp(`${d} ([^;]+)`).exec(c)?.[1] || ''; const aturan = baca('firestore.rules'); const alur = baca('.github/workflows/uji.yml');
  const butir = {
    'CSP: skrip tanpa unsafe-inline dan unsafe-eval': csp.every((c) => arah(c, 'script-src') && !/unsafe/.test(arah(c, 'script-src'))),
    'CSP: gaya tanpa unsafe-inline': csp.every((c) => arah(c, 'style-src') && !/unsafe/.test(arah(c, 'style-src'))),
    'CSP: base-uri dan form-action dibatasi': csp.every((c) => arah(c, 'base-uri') && arah(c, 'form-action')),
    'Alamat halaman tidak dibocorkan ke situs lain (referrer)': ['index.html', 'lihat.html'].every((f) => /name="referrer" content="(strict-origin|no-referrer|same-origin)/.test(baca(f))),
    'Tidak bisa dibingkai situs lain': /window\.top !== window\.self/.test(baca('js/awal.js')),
    'App Check diwajibkan di fungsi server': /WAJIB_APP_CHECK = true/.test(baca('functions/index.js')),
    'PIN disimpan sebagai sidik PBKDF2 paling sedikit 600.000 putaran': /PBKDF2/.test(baca('js/pin.js')) && +(/PUTARAN = ([\d_]+)/.exec(baca('js/pin.js'))?.[1] || '0').replace(/_/g, '') >= 600000,
    'Kode QR tidak bisa didaftar satu per satu': /match \/verifikasi\/[\s\S]{0,400}?allow list: if false/.test(aturan),
    'NIP dan NPWP disamarkan sebelum terbit': /samarkanJson\(/.test(['app', 'dokumen', 'cetak', 'fitur-ba'].map((f) => baca(`js/${f}.js`)).join('')),
    'Sesi lama bisa dicabut server': /sesiBerlaku/.test(aturan),
    'Pustaka server diperiksa setiap push': /npm audit/.test(alur),
    'Langkah GitHub Actions dikunci ke commit tertentu': [...alur.matchAll(/uses:\s*\S+@(\S+)/g)].every((m) => /^[0-9a-f]{40}$/.test(m[1])),
  };
  const kurangnya = Object.entries(butir).filter(([, v]) => !v).map(([k]) => k);
  hasil.pengaman = persen(Object.keys(butir).length - kurangnya.length, Object.keys(butir).length); rinci.pengaman = [`${Object.keys(butir).length} butir, belum terpasang:`, ...kurangnya];
}

// ================================================================== hitung skor
const skorIndikator = (i, e) => {
  if (i.butir) { const d = i.butir.map((b) => e.amati?.[b.id]?.n); return d.some((x) => typeof x !== 'number') ? null : (d.reduce((a, b) => a + b, 0) / d.length) * 100; }
  const v = e.ukur?.[i.id];
  return typeof v === 'number' ? Math.max(0, Math.min(1, (v - i.nol) / (i.penuh - i.nol))) * 100 : null;
};
/** Skor 0-100. Ukuran yang kosong tidak dihitung; bobotnya dibagi ke ukuran lain di aspek yang sama dan namanya dilaporkan. */
function skor(rubrik, e) {
  const kosong = [];
  const aspek = rubrik.aspek.map((a) => {
    const d = a.indikator.map((i) => ({ ...i, skor: skorIndikator(i, e) })); d.filter((i) => i.skor === null).forEach((i) => kosong.push(i.id));
    const ada = d.filter((i) => i.skor !== null); const w = ada.reduce((s, i) => s + i.bobot, 0);
    return { id: a.id, nama: a.nama, bobot: a.bobot, indikator: d, skor: w ? ada.reduce((s, i) => s + i.skor * i.bobot, 0) / w : null };
  });
  const ada = aspek.filter((a) => a.skor !== null);
  return { aspek, kosong, total: ada.reduce((s, a) => s + a.skor * a.bobot, 0) / ada.reduce((s, a) => s + a.bobot, 0) };
}
const f1 = (x) => (x === null ? '–' : x.toFixed(1).replace('.', ','));
/** Selisih dari angka yang sudah dibulatkan, supaya cocok bila dihitung sendiri dari tabelnya. */
const selisih = (a, b) => { if (a === null || b === null) return '–'; const d = Math.round(+a.toFixed(1) * 10 - +b.toFixed(1) * 10); return `${d > 0 ? '+' : d < 0 ? '−' : ''}${(Math.abs(d) / 10).toFixed(1).replace('.', ',')}`; };
const nilaiMentah = (i, e) => (i.butir ? `${i.butir.reduce((s, b) => s + (e.amati?.[b.id]?.n ?? 0), 0).toString().replace('.', ',')} dari ${i.butir.length}` : e.ukur?.[i.id] === null || e.ukur?.[i.id] === undefined ? 'tidak terukur' : `${String(e.ukur[i.id]).replace('.', ',')}${i.satuan === '%' ? '%' : i.satuan ? ` ${i.satuan}` : ''}`);

function laporan() {
  const rubrik = bacaJson(RUBRIK); const riwayat = bacaJson(RIWAYAT);
  if (!riwayat.length) berhenti('Belum ada penilaian. Jalankan ukur lalu catat.');
  const semua = riwayat.map((e) => ({ e, s: skor(rubrik, e) }));
  const awal = semua[0]; const kini = semua.at(-1); const lalu = semua.at(-2) || kini;
  const peluang = kini.s.aspek.flatMap((a) => { const w = a.indikator.filter((i) => i.skor !== null).reduce((s, i) => s + i.bobot, 0); return a.indikator.filter((i) => i.skor !== null).map((i) => ({ a, i, poin: ((a.bobot / 100) * i.bobot * (100 - i.skor)) / w })); }).sort((x, y) => y.poin - x.poin).slice(0, 6);
  const darurat = kini.s.aspek.flatMap((a) => a.indikator).filter((i) => ['acuan', 'uji', 'aturan'].includes(i.id) && i.skor !== null && i.skor < 100);
  const tabel = (kepala, baris) => [`| ${kepala.join(' | ')} |`, `|${kepala.map((_, n) => (n ? '---:' : '---')).join('|')}|`, ...baris.map((b) => `| ${b.join(' | ')} |`)].join('\n');
  const teks = `# Skor mutu SMARTS

Dibuat oleh \`node tests/skor.mjs\`; jangan diubah dengan tangan. Cara menilai ada di skill \`/nilai-smarts\`, bobot dan patokannya di \`agen/skor/rubrik.json\`.

**${kini.e.versi}: ${f1(kini.s.total)} dari 100.** ${semua.length > 1 ? `${selisih(kini.s.total, awal.s.total)} sejak ${awal.e.versi} (${awal.e.tanggal})${lalu !== awal ? `, ${selisih(kini.s.total, lalu.s.total)} sejak ${lalu.e.versi}` : ''}.` : 'Penilaian pertama.'}
${darurat.length ? `\n**Perlu segera diperbaiki, berapa pun skor akhirnya:** ${darurat.map((i) => `${i.nama} (${nilaiMentah(i, kini.e)})`).join('; ')}.\n` : ''}
## Per aspek

${tabel(['Aspek', 'Bobot', awal.e.versi, ...(lalu !== awal && lalu !== kini ? [lalu.e.versi] : []), kini.e.versi, 'Sejak awal'], [...kini.s.aspek.map((a, n) => [a.nama, `${a.bobot}%`, f1(awal.s.aspek[n].skor), ...(lalu !== awal && lalu !== kini ? [f1(lalu.s.aspek[n].skor)] : []), `**${f1(a.skor)}**`, selisih(a.skor, awal.s.aspek[n].skor)]), ['**Rata-rata berbobot**', '100%', f1(awal.s.total), ...(lalu !== awal && lalu !== kini ? [f1(lalu.s.total)] : []), `**${f1(kini.s.total)}**`, selisih(kini.s.total, awal.s.total)]])}

## Dari waktu ke waktu

${tabel(['Versi', 'Tanggal', ...rubrik.aspek.map((a) => a.nama), 'Rata-rata'], semua.map(({ e, s }) => [e.versi, e.tanggal, ...s.aspek.map((a) => f1(a.skor)), `**${f1(s.total)}**`]))}
${semua.filter(({ e }) => e.catatan).map(({ e }) => `\n- ${e.versi}: ${e.catatan}`).join('')}

## Peluang terbesar

Tambahan poin pada rata-rata bila ukuran itu mencapai patokan penuh.

${tabel(['Ukuran', 'Aspek', 'Sekarang', 'Patokan penuh', 'Poin'], peluang.map(({ a, i, poin }) => [i.nama, a.nama, nilaiMentah(i, kini.e), i.butir ? `${i.butir.length} dari ${i.butir.length}` : `${String(i.penuh).replace('.', ',')}${i.satuan === '%' ? '%' : i.satuan ? ` ${i.satuan}` : ''}`, `+${f1(poin)}`]))}

## Rincian ukuran

${kini.s.aspek.map((a, n) => `### ${a.nama} (${f1(a.skor)})\n\n${tabel(['Ukuran', 'Bobot', awal.e.versi, kini.e.versi, 'Skor'], a.indikator.map((i, m) => [i.nama, `${i.bobot}%`, nilaiMentah(awal.s.aspek[n].indikator[m], awal.e), nilaiMentah(i, kini.e), f1(i.skor)]))}`).join('\n\n')}

## Pengamatan ${kini.e.versi}

Ya = 1, sebagian = 0,5, tidak = 0.

${rubrik.aspek.flatMap((a) => a.indikator.filter((i) => i.butir).flatMap((i) => i.butir)).map((b) => `- **${b.id} ${{ 1: 'ya', 0.5: 'sebagian', 0: 'tidak' }[kini.e.amati?.[b.id]?.n] ?? 'belum dinilai'}** · ${b.tanya}. ${kini.e.amati?.[b.id]?.b || ''}`).join('\n')}

## Batas skor ini

- Skor mengukur jarak ke patokan di rubrik, bukan kepuasan petugas. Pendapat petugas (survei di aplikasi, Masukan) dibaca terpisah.
- Bagian "Pengamatan" dinilai oleh agen. Jawabannya hanya boleh berubah bila buktinya berubah.
- Waktu buka dan pindah menu bergantung pada komputer yang mengukur. Bandingkan di komputer yang sama.
- Kasus acuan memakai urutan rumus yang sama dengan aplikasi, dengan aritmetika terpisah. Yang diuji ketelitian hitungnya, bukan apakah rumusnya sesuai peraturan.${kini.s.kosong.length ? `\n- Tidak terukur kali ini: ${kini.s.kosong.join(', ')}. Bobotnya dibagi ke ukuran lain di aspek yang sama.` : ''}
`;
  writeFileSync(LAPORAN, teks);
  console.log(`${kini.e.versi}: ${f1(kini.s.total)} (${awal.e.versi}: ${f1(awal.s.total)}, ${selisih(kini.s.total, awal.s.total)}${lalu !== awal && lalu !== kini ? `; ${lalu.e.versi}: ${f1(lalu.s.total)}, ${selisih(kini.s.total, lalu.s.total)}` : ''})`);
  for (const [n, a] of kini.s.aspek.entries()) console.log(`  ${a.nama.padEnd(26)} ${String(a.bobot).padStart(3)}%  ${f1(awal.s.aspek[n].skor).padStart(5)} → ${f1(a.skor).padStart(5)}  ${selisih(a.skor, awal.s.aspek[n].skor)}`);
  console.log(`Peluang terbesar:\n${peluang.map(({ a, i, poin }) => `  +${f1(poin)}  ${a.nama} · ${i.nama}: ${nilaiMentah(i, kini.e)}`).join('\n')}`);
  if (darurat.length) console.log(`PERLU SEGERA: ${darurat.map((i) => i.id).join(', ')}`);
  for (const x of [awal, lalu]) { const b = kini.s.kosong.filter((k) => !x.s.kosong.includes(k)).concat(x.s.kosong.filter((k) => !kini.s.kosong.includes(k))); if (b.length) console.log(`Hati-hati membandingkan dengan ${x.e.versi}: ${b.join(', ')} hanya terukur di salah satunya.`); }
}

/** Jumlah uji lolos dan gagal dari keluaran uji.mjs (atau e2e.mjs, aturan.mjs, dan sinkron.mjs untuk versi lama). */
function bacaUji(berkas) {
  let lolos = 0; let gagal = 0; let aturan = null;
  for (const b of berkas) {
    let t = readFileSync(b, 'utf8'); const folder = /Keluaran lengkap: (\S+)/.exec(t)?.[1];
    if (folder) t = readdirSync(folder).filter((f) => f.endsWith('.txt')).map((f) => readFileSync(join(folder, f), 'utf8')).join('\n');
    const ringkas = /Semua lolos \((\d+) uji/.exec(t);
    if (ringkas) { lolos += +ringkas[1]; if (/^✓ aturan/m.test(t)) aturan = 100; continue; }
    if (!/uji (lulus|GAGAL)|uji [\w& ]+ (lulus|GAGAL)|GAGAL/.test(t)) berhenti(`${b} belum selesai atau bukan keluaran uji`);
    lolos += (t.match(/^\s*✓ /gm) || []).length; gagal += (t.match(/^\s*✗ /gm) || []).length;
    const m = /Semua \d+ uji aturan lulus/.test(t) ? 100 : /uji aturan GAGAL/.test(t) ? 0 : null; if (m !== null) aturan = m;
  }
  return { uji: persen(lolos, lolos + gagal), aturan, lolos, gagal };
}
function catat() {
  if (!pilihan.mentah || !pilihan.amati || !pilihan.uji) berhenti('Perlu --mentah, --amati, dan --uji');
  const rubrik = bacaJson(RUBRIK); const riwayat = existsSync(RIWAYAT) ? bacaJson(RIWAYAT) : [];
  const m = bacaJson(pilihan.mentah); const amati = bacaJson(pilihan.amati); const u = bacaUji(pilihan.uji.split(','));
  const lalu = riwayat.filter((e) => e.versi !== m.versi).at(-1);
  for (const b of rubrik.aspek.flatMap((a) => a.indikator).flatMap((i) => i.butir || [])) {
    const x = amati[b.id];
    if (!x || ![0, 0.5, 1].includes(x.n) || String(x.b || '').trim().length < 15) berhenti(`${b.id}: perlu n (0, 0.5, atau 1) dan bukti di b`);
    if (lalu?.amati?.[b.id] && lalu.amati[b.id].n !== x.n && lalu.amati[b.id].b === x.b) berhenti(`${b.id}: nilainya berubah tetapi buktinya sama dengan ${lalu.versi}`);
  }
  const hariIni = new Date(Date.now() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 10);
  const e = { versi: m.versi, tanggal: pilihan.tanggal || hariIni, dinilai: hariIni, rubrik: rubrik.versi, ukur: { ...m.ukur, uji: u.uji, aturan: u.aturan }, amati, ...(pilihan.catatan ? { catatan: pilihan.catatan } : {}) };
  const urut = (v) => v.versi.slice(1).split('.').reduce((a, x) => a * 1000 + +x, 0);
  const baru = [...riwayat.filter((x) => x.versi !== m.versi), e].sort((a, b) => urut(a) - urut(b)); // versi yang sama dinilai ulang: menggantikan yang lama
  writeFileSync(RIWAYAT, `${JSON.stringify(baru, null, 1)}\n`);
  console.log(`Uji: ${u.lolos} lolos, ${u.gagal} gagal; aturan Firestore: ${u.aturan === null ? 'tidak dijalankan' : u.aturan ? 'lolos' : 'GAGAL'}`);
  laporan();
}
function lembar() {
  const lalu = existsSync(RIWAYAT) ? bacaJson(RIWAYAT).at(-1) : null;
  for (const a of bacaJson(RUBRIK).aspek) for (const i of a.indikator) for (const b of i.butir || []) console.log(`${b.id} [${a.nama}] ${b.tanya}\n   cara: ${b.cara}${lalu ? `\n   ${lalu.versi}: ${lalu.amati[b.id].n} · ${lalu.amati[b.id].b}` : ''}`);
}

const aksi = { ukur, lembar, catat, laporan }[perintah];
if (!aksi) berhenti('Pakai: node tests/skor.mjs ukur | lembar | catat | laporan (contohnya di awal berkas)');
await aksi();
