// Rumus acuan: sounding dan draft survey dihitung ulang dengan pecahan BigInt, tanpa angka desimal komputer dan tanpa kode dari js/.
// Dipakai acak.mjs (setiap rilis) dan skor.mjs (penilaian mutu). Bukan uji.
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
export function acuanSounding(i) {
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
export function acuanDraft({ arah, kapal, awal, akhir }) {
  const L = dari(kapal.lbp); const [dH, dT, dB] = ['jarakH', 'jarakT', 'jarakB'].map((x) => dari(kapal[x] || '0'));
  const satu = (k) => {
    const dua = (x) => rata([dari(k[`${x}Ki`]), dari(k[`${x}Ka`])]);
    const [H, T, U] = ['haluan', 'tengah', 'buritan'].map(dua);
    const miring = bagi(kurang(U, H), kurang(kurang(L, dH), dB));
    const h = bulat(kurang(H, kali(miring, dH)), 4); const t = bulat(kurang(T, kali(miring, dT)), 4); const b = bulat(tambah(U, kali(miring, dB)), 4);
    const trim = bulat(kurang(b, h), 4);
    const w = kapal.bobot === '4' ? 4n : 6n; // tongkang kotak atau kapal biasa
    const qm = bulat(bagi(jumlah([h, b, kali(B(w), t)]), B(w + 2n)), 4);
    const k1 = bulat(bagi(jumlah([kali(kali(kali(trim, dari(k.lcf)), dari(k.tpc)), B(100n))]), L), 3);
    const k2 = bulat(bagi(kali(kali(kali(trim, trim), B(50n)), dari(k.dmtc)), L), 3);
    const mutlak = (x) => (x.n < 0n ? B(-x.n, x.d) : x);
    const list = k.tpcKi ? bulat(kali(kali(B(6n), mutlak(kurang(dari(k.tpcKi), dari(k.tpcKa)))), mutlak(kurang(dari(k.tengahKi), dari(k.tengahKa)))), 3) : B(0n);
    const dispTrim = bulat(jumlah([dari(k.disp), k1, k2, list]), 3);
    const dispAir = bulat(bagi(kali(dispTrim, dari(k.rho)), dari(kapal.rhoTabel)), 3);
    const bersih = bulat(kurang(dispAir, bulat(jumlah([dari(k.ballast), dari(k.airTawar), dari(k.bahanBakar)]), 3)), 3);
    return { qm, k1, k2, dispAir, bersih };
  };
  const a = satu(awal); const b = satu(akhir);
  return { qmAwal: angka(a.qm), k1Awal: angka(a.k1), k2Awal: angka(a.k2), airAwal: angka(a.dispAir), bersihAwal: angka(a.bersih), bersihAkhir: angka(b.bersih),
    muatan: angka(bulat(arah === 'bongkar' ? kurang(a.bersih, b.bersih) : kurang(b.bersih, a.bersih), 3)) };
}
/** Kasus acak: benih yang sama selalu menghasilkan kasus yang sama (bawaannya tetap, dipakai skor.mjs), termasuk rata-rata yang jatuh tepat di angka 5. */
export function buatKasus(ada, benih = 20261223) {
  let s = benih;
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
  // ditambahkan sesudah semua kasus lama supaya angka kasus lama tidak bergeser (skor.mjs)
  if (ada.tongkang) draft.push(...draft.slice(0, 100).map((d) => ({ ...d, kapal: { ...d.kapal, bobot: '4' } })));
  if (ada.list) draft.push(...draft.slice(0, 100).map((d) => { const sisi = (k) => ({ ...k, tpcKi: antara(45, 55, 2), tpcKa: antara(45, 55, 2) }); return { ...d, awal: sisi(d.awal), akhir: sisi(d.akhir) }; }));
  return { sounding, draft };
}
