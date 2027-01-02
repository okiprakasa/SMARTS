// Animasi di atas video asli. Biru muda = air sekarang, emas = rata-rata. Semua garis dan angka berasal dari bacaan.
(function () {
'use strict';
const AIR = '90,226,255', EMAS = '255,200,104', PUTIH = '244,250,255', PENUTUP = 5.6;
const HURUF = '"SF Pro Display", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const jepit = (x, a, b) => (x < a ? a : x > b ? b : x), halus = (x) => { x = jepit(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }, keluar = (x) => 1 - (1 - jepit(x, 0, 1)) ** 4;
const angka = (z, d = 2) => z.toFixed(d).replace('.', ','), W4 = (rgb, a) => `rgba(${rgb},${jepit(a, 0, 1).toFixed(3)})`, campur = (a, b, f) => a + (b - a) * f;
const JATUH = 0.44; // m per detik: laju jejak air dan angkanya turun
const LEBAR = 1.35; // garis air digambar sejauh ini (meter) di kiri dan kanan angka

// Angka dengan lebar tiap digit sama, supaya tidak bergeser saat nilainya berubah.
function digit(c, s, x, y, ukuran, tebal, rata = 'left') {
  c.font = `${tebal} ${ukuran}px ${HURUF}`; c.textBaseline = 'alphabetic'; c.textAlign = 'center';
  const l = c.measureText('0').width * 1.02, w = [...s].map((k) => (/\d/.test(k) ? l : c.measureText(k).width * (k === ' ' ? 0.8 : 1.1))), tot = w.reduce((a, b) => a + b, 0);
  let X = rata === 'left' ? x : rata === 'right' ? x - tot : x - tot / 2; for (let i = 0; i < s.length; i++) { c.fillText(s[i], X + w[i] / 2, y); X += w[i]; } return tot;
}
function teks(c, s, x, y, ukuran, tebal = 500, rata = 'left') { s = window.terjemah(s); c.font = `${tebal} ${ukuran}px ${HURUF}`; c.textBaseline = 'alphabetic'; c.textAlign = rata; c.fillText(s, x, y); return c.measureText(s).width; }

// h.pakai: bacaan yang ikut dirata-rata (Bacaan.dipakai), aturan yang sama dengan hasil akhir dan Excel. Yang tidak ikut tetap digambar, tetapi redup dan tidak masuk angka mana pun.
function siapkan(h) { // sekali per video: celah pendek disambung, rata-rata berjalan
  if (h.efek) return h.efek; const z = h.z.slice(), n = z.length; let j = -1;
  for (let i = 0; i < n; i++) if (z[i] === z[i]) { if (j >= 0 && i - j > 1 && i - j <= 9) for (let k = j + 1; k < i; k++) z[k] = campur(z[j], z[i], (k - j) / (i - j)); j = i; }
  const lembut = z.map((v, i) => { if (v !== v) return NaN; let s = 0, w = 0; for (let k = -1; k <= 1; k++) if (z[i + k] === z[i + k] && i + k >= 0 && i + k < n) { const b = k ? 1 : 2; s += b * z[i + k]; w += b; } return s / w; });
  const pakai = h.pakai || h.z.map(() => 1), dipakai = h.z.filter((v, i) => v === v && pakai[i]);
  const jalan = []; let s = 0, m = 0; for (let i = 0; i < n; i++) { if (h.z[i] === h.z[i] && pakai[i]) { s += h.z[i]; m++; } jalan.push(m >= 12 ? s / m : NaN); }
  const ada = h.z.filter((v) => v === v), akhir = h.draft || h.ombak.rataUtuh, kv = document.createElement('canvas'); kv.width = h.lebar; kv.height = h.tinggi;
  let beku = n - 1; while (beku > 0 && !(lembut[beku] === lembut[beku] && h.T[beku])) beku--;
  // Kamera halus: garis air dijaga di atas panel; sisi label dipilih sekali supaya tidak berpindah-pindah.
  const sk = h.skala, tz = ada.slice().sort((a, b) => a - b)[ada.length >> 1], yz = sk.keY(tz), xz = sk.keX(yz), tempat = h.T.map((T) => (T ? BacaDraft.pasang(T, xz, yz) : null)), rapikan = (q, sig) => tempat.map((_, i) => { let s = 0, w = 0; for (let k = 0; k < n; k++) if (tempat[k]) { const b = Math.exp(-(((k - i) / sig) ** 2) / 2) + 1e-9; s += b * tempat[k][q]; w += b; } return s / w; });
  const camY = rapikan(1, 8).map((v) => v / h.tinggi), xt = tempat.filter(Boolean).map((v) => v[0] / h.lebar).sort((a, b) => a - b), kiri = xt[xt.length >> 1] > 0.45;
  const miring = h.z.map((_, i) => { const a = []; for (let k = Math.max(0, i - 15); k <= Math.min(n - 1, i + 15); k++) if (h.z[k] === h.z[k]) a.push(h.miring[k]); a.sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; });
  return (h.efek = { camY, kiri, miring, tJ: -9, z: lembut, jalan, pakai, dipakai, ada, akhir, lo: Math.min(...ada), hi: Math.max(...ada), beku, kv, kx: kv.getContext('2d', { willReadFrequently: true }), T: null, tT: -9, riwayat: [], tR: -9, tL: -9, tTulis: -9, geser: null });
}
const di = (a, f) => { f = jepit(f, 0, a.length - 1); const i = Math.floor(f), j = Math.min(a.length - 1, i + 1), x = a[i], y = a[j]; return x === x && y === y ? x + (y - x) * (f - i) : x === x ? x : y; };
const diT = (T, f) => { const i = Math.floor(f), A = T[i], B = T[Math.min(T.length - 1, i + 1)]; return A && B ? A.map((v, k) => v + (B[k] - v) * (f - i)) : A || B; };

// Bentuk garis air dicari per kolom di sekitar bacaan, supaya garis cahaya memeluk air yang sebenarnya.
function kontur(e, im, h, T, z, mr) {
  const sk = h.skala, m = sk.pxPerM, y0 = sk.keY(z), x0 = sk.keX(y0), n = 61, dx = 2 * LEBAR * m / (n - 1), R = Math.max(6, Math.round(0.17 * m)), D = im.data, w = im.width, tg = im.height;
  const E = [], sah = []; for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * dx, [X, Y] = BacaDraft.pasang(T, x0 + d, y0 + jepit(d * mr, -0.08 * m, 0.08 * m)), xi = Math.round(X), yi = Math.round(Y), C = []; sah.push(xi >= 3 && xi < w - 3 && yi - R - 4 >= 0 && yi + R + 4 < tg);
    for (let r = -R - 3; r <= R + 3; r++) { const o = [0, 0, 0]; if (sah[i]) for (let k = -2; k <= 2; k++) { const p = ((yi + r) * w + xi + k) * 4; for (let q = 0; q < 3; q++) o[q] += D[p + q] / 5; } C.push(o); }
    const rr = (a, b) => { const o = [0, 0, 0]; for (let r = a; r < b; r++) for (let q = 0; q < 3; q++) o[q] += C[r][q] / (b - a); return o; }, L = C.length, atas = rr(0, Math.round(L * 0.26)), bawah = rr(Math.round(L * 0.68), L), jr = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]), pisah = Math.max(12, jr(atas, bawah));
    const f = new Float64Array(L + 1); let s = 0; for (let r = 0; r < L; r++) { s += (jr(C[r], atas) - jr(C[r], bawah)) / pisah; f[r + 1] = s; } E.push(Array.from({ length: 2 * R + 1 }, (_, r) => f[r + 3] + 0.9 * ((r - R) / R) ** 2 * R * 0.5)); }
  let lalu = E[0].slice(); const dari = []; for (let i = 1; i < n; i++) { const kini = [], d = []; for (let r = 0; r <= 2 * R; r++) { let b = Infinity, k = r; for (let q = Math.max(0, r - 2); q <= Math.min(2 * R, r + 2); q++) { const v = lalu[q] + 0.7 * Math.abs(q - r); if (v < b) { b = v; k = q; } } kini.push(b + E[i][r]); d.push(k); } dari.push(d); lalu = kini; }
  let r = lalu.indexOf(Math.min(...lalu)); const o = new Array(n); for (let i = n - 1; i >= 0; i--) { o[i] = (r - R) / m; if (i) r = dari[i - 1][r]; }
  const rapi = o.map((_, i) => { let s = 0, b = 0; for (let k = -3; k <= 3; k++) if (o[i + k] !== undefined) { const g = Math.exp(-k * k / 5); s += g * o[i + k]; b += g; } return s / b; }), tgh = rapi[(n - 1) / 2];
  // Di deret angka garisnya tepat pada bacaan; hanya bentuk di kiri dan kanannya yang mengikuti gambar.
  const baru = rapi.map((v, i) => ((i - (n - 1) / 2) * dx * mr) / m + v - tgh); e.geser = e.geser ? e.geser.map((v, i) => v + (baru[i] - v) * 0.35) : baru; return { g: e.geser.slice(), sah };
}

// Letak angka dihaluskan di setiap gambar dengan tebakan acak, yang di lambung melengkung kadang meleset belasan piksel. Yang dipakai hanya tebakan
// di dekat lacakan utama (h.T, menempel di angka kapal), dan pindahnya dibuat berangsur supaya penggaris dan garis air tidak bergetar.
function tempel(e, h, im, T) {
  const sk = h.skala, Q = (U) => [e.akhir, sk.atas].map((zz) => { const y = sk.keY(zz); return BacaDraft.pasang(U, sk.keX(y), y); }), jauh = (U, V) => { const p = Q(U), q = Q(V); return Math.max(Math.hypot(p[0][0] - q[0][0], p[0][1] - q[0][1]), Math.hypot(p[1][0] - q[1][0], p[1][1] - q[1][1])); }, lalu = e.lepas ? T.map((v, k) => v + e.lepas[k]) : T;
  let U = null, d = 4.5; for (let i = 0; i < 5; i++) { const V = h.segarkan(im, T); if (!V || jauh(V, T) > 4.5) continue; const n = jauh(V, lalu); if (n < d) { U = V; d = n; } if (d < 1) break; }
  const tuju = U || T, n = jauh(tuju, lalu), f = n > 1.2 ? Math.max(0.2, 0.5 / n) : 1, b = lalu.map((v, k) => v + (tuju[k] - v) * f); e.lepas = b.map((v, k) => v - T[k]); return b;
}

// Apakah air pernah setinggi ini di layar sampai labelnya menimpa kalimat di atas? Diputuskan sekali per video supaya labelnya tidak berpindah-pindah.
function dekatAtas(e, h, W, H, k, letak, u) {
  const kunci = W + '/' + H; if (e.kunciAtas === kunci) return e.diBawah; let y = Infinity;
  for (let i = 0; i < h.T.length; i++) if (h.T[i] && e.z[i] === e.z[i]) { const yy = h.skala.keY(e.z[i]); y = Math.min(y, BacaDraft.pasang(h.T[i], h.skala.keX(yy), yy)[1] * k + letak(e.camY[i])); }
  e.kunciAtas = kunci; return (e.diBawah = y < 150 * u);
}

function lintasan(c, P) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); c.lineTo(...P[P.length - 1]); }
function pudar(c, x0, x1, rgb, a) { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, W4(rgb, 0)); g.addColorStop(0.2, W4(rgb, a)); g.addColorStop(0.8, W4(rgb, a)); g.addColorStop(1, W4(rgb, 0)); return g; }

// pilihan.penuh: dipakai layar B. Kanvas boleh lebih pendek atau lebih tinggi daripada videonya (video selebar kanvas, kamera mengikuti air).
// pilihan.rentang dan pilihan.catatan: kalimat tambahan di panel bawah. Tanpa pilihan itu gambarnya sama dengan video yang disimpan dari halaman contoh.
function gambarEfek(c, video, W, H, t, h, pilihan = {}) {
  const e = siapkan(h), u = W / 390, sk = h.skala, k = W / h.lebar, N = h.z.length, tBeku = e.beku / h.hz, dur = tBeku, tv = Math.min(t, dur), s = Math.max(0, t - dur), f = jepit(tv * h.hz, 0, N - 1), M0 = sk.pxPerM * k, HV = pilihan.penuh ? W * h.tinggi / h.lebar : H, angkat = pilihan.catatan ? 24 * u : 0, angkat2 = pilihan.rentang ? 24 * u : 0; let M = M0;
  const SELA = pilihan.penuh ? 0.4 : 0.7; // angka yang turun paling banyak sekitar dua per detik, dan baru muncul bila angka sebelumnya sudah turun sejauh satu baris
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; 
  // Lacakan dan bentuk air untuk gambar ini.
  let T = diT(h.T, f); const z = di(e.z, f), adaAir = z === z && !!T; let im = null; if (T) { e.kx.drawImage(video, 0, 0, h.lebar, h.tinggi); im = e.kx.getImageData(0, 0, h.lebar, h.tinggi); if (s && e.Tb) T = e.Tb; else if (h.segarkan) T = tempel(e, h, im, T); } else e.lepas = null; e.Tb = s ? T : null; // sesudah video berhenti letaknya dikunci
  const dekat2 = s ? halus((s - 0.15) / 1.5) : 0, y00 = di(e.camY, f), letakVideo = (y) => jepit(0.56 * H - y * HV - angkat, Math.min(0, 0.74 * H - HV - angkat), 0); let sc = 1, ox = 0, oy = letakVideo(y00); const oy0 = oy;
  if (T && dekat2) { const yy = sk.keY(e.akhir), p = BacaDraft.pasang(T, sk.keX(yy), yy); sc = campur(1, 1.55, dekat2); ox = jepit(campur(0, 0.5 * W - 1.55 * p[0] * k, dekat2), W - sc * W, 0); oy = campur(oy0, 0.47 * H - angkat - 1.55 * p[1] * k, dekat2); oy = Math.min(oy, 0); }
  c.fillStyle = '#03090f'; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; c.drawImage(video, ox, oy, sc * W, sc * HV); M *= sc;
  if (Math.abs(tv - e.tL) > 0.6) { e.lepas = null; e.riwayat = []; e.geser = null; e.tJ = e.tTulis = -9; e.mk = null; } e.tL = tv; // diulang atau digeser ke detik lain
  const mr = e.miring[Math.round(f)]; let ml = e.mk ?? mr; const K = adaAir ? kontur(e, im, h, T, z, mr) : null; if (K && !s) { // kemiringan garis lurus mengikuti bentuk air yang terlihat
    let xy = 0, xx = 0; K.g.forEach((v, i) => { if (!K.sah[i]) return; const d = (i / (K.g.length - 1) * 2 - 1) * LEBAR; xy += d * v; xx += d * d; }); const b = xx ? xy / xx : mr; e.mk = e.mk == null ? b : e.mk + (b - e.mk) * 0.05; ml = e.mk; }
  if (K && !s && tv - e.tJ > 0.095) { e.tJ = tv; const dulu = tv - e.tTulis, tulis = dulu >= SELA - 0.02 && !(z - (e.zTulis - JATUH * dulu) < 21 * u / M0); if (tulis) { e.tTulis = tv; e.zTulis = z; } e.riwayat.unshift({ t: tv, z, g: K.g, tulis }); e.riwayat.length = Math.min(e.riwayat.length, 30); } if (K || tv < e.tR) e.tR = tv; if (!adaAir) e.geser = null;
  const P = (x, y) => { const p = BacaDraft.pasang(T, x, y); return [p[0] * k * sc + ox, p[1] * k * sc + oy]; }, garisZ = (zz, g, l = LEBAR) => { const y = sk.keY(zz), x = sk.keX(y), n = 60, o = []; for (let i = 0; i <= n; i++) { const d = (i / n * 2 - 1) * l; o.push(P(x + d * sk.pxPerM, y + (g ? di(g, (d / LEBAR + 1) / 2 * (g.length - 1)) : d * ml) * sk.pxPerM)); } return o; };

  // Gelapkan tepi supaya tulisan terbaca, tengahnya tetap jernih.
  const redup = halus(s / 0.9), dg = c.createLinearGradient(0, 0, 0, H); { const tepi = Math.min(oy + sc * HV, 0.8 * H - angkat) / H; dg.addColorStop(0, 'rgba(3,9,16,.6)'); dg.addColorStop(0.13, 'rgba(3,9,16,0)'); dg.addColorStop(tepi - 0.13, 'rgba(3,9,16,0)'); dg.addColorStop(tepi - 0.012, 'rgba(3,9,15,1)'); dg.addColorStop(1, 'rgba(3,9,15,1)'); c.fillStyle = dg; c.fillRect(0, 0, W, H); }
  if (redup) { c.fillStyle = W4('3,9,16', 0.42 * redup); c.fillRect(0, 0, W, H); }

  const pindai = pilihan.diam ? 9 : tv / 1.7, atasZ = sk.atas + 0.12, bawahZ = adaAir ? z : e.lo;
  const batasBawah = Math.min(oy + sc * HV, H - 176 * u - angkat); c.save(); c.beginPath(); c.rect(0, 0, W, batasBawah); c.clip(); // penggaris tidak boleh menimpa panel
  if (T) {
    // 1. Penggaris digital di sepanjang angka, mengikuti lengkung lambung.
    const zPindai = campur(atasZ, bawahZ, halus(pindai)), jx = h.tepi ? 0 : 0.23 * M, xGaris = (y) => (h.tepi ? h.tepi(y) + 0.06 * sk.pxPerM : sk.keX(y)), dasar = adaAir ? z : e.lo; c.lineCap = 'round';
    const tulang = []; for (let zz = atasZ; zz >= Math.max(zPindai, dasar); zz -= 0.05) { const y = sk.keY(zz), p = P(xGaris(y), y); tulang.push([p[0] + jx, p[1]]); }
    if (tulang.length > 2) { c.strokeStyle = W4(PUTIH, 0.55); c.lineWidth = 1 * u; lintasan(c, tulang); c.stroke(); }
    for (let i = Math.floor(atasZ * 50); i / 50 >= Math.max(zPindai, dasar + 0.005); i--) { const zz = i / 50, y = sk.keY(zz), p = P(xGaris(y), y), dekat = adaAir ? Math.exp(-(((zz - z) / 0.42) ** 2)) : 0.3, besar = i % 10 === 0, sedang = i % 5 === 0; if (!sedang && dekat < 0.15) continue;
      const pj = (besar ? 11 : sedang ? 7 : 3.5) * u; c.strokeStyle = W4(PUTIH, (besar ? 0.75 : sedang ? 0.55 : 0.4 * dekat) + 0.2 * dekat); c.lineWidth = (besar ? 1.5 : 1) * u; c.beginPath(); c.moveTo(p[0] + jx, p[1]); c.lineTo(p[0] + jx + pj, p[1]); c.stroke(); if (besar && dekat > 0.12 && Math.abs(zz - z) > 0.07) { c.fillStyle = W4(PUTIH, (0.25 + 0.75 * dekat) * (pilihan.penuh ? 1 - dekat2 : 1)); /* saat penutup tempatnya dipakai tombol putar ulang */ digit(c, angka(zz, 1), p[0] + jx + 16 * u, p[1] + 4 * u, 11.5 * u, 600); } }
    // Cahaya pemindai dan tanda angka yang dikenali.
    if (pindai < 1.12 && !s) { const L = garisZ(zPindai, null, 0.95), a = 1 - halus((pindai - 0.92) / 0.2), y = L[30][1]; c.lineWidth = 3.2 * u; for (let j = 1; j < 26; j++) { c.strokeStyle = pudar(c, L[0][0], L[60][0], AIR, 0.3 * a * (1 - j / 26) ** 2); lintasan(c, L.map(([X, Y]) => [X, Y - j * 3 * u])); c.stroke(); } c.strokeStyle = pudar(c, L[0][0], L[60][0], PUTIH, a); c.lineWidth = 2 * u; lintasan(c, L); c.stroke(); }
    if (!s) for (const p of sk.titik) { const umur = (atasZ - p.nilai) / (atasZ - bawahZ), a = pilihan.diam ? 0 : jepit((pindai - umur) / 0.1, 0, 1) * (1 - halus((tv - 2.4) / 0.8)); if (a <= 0) continue; const [x, y] = P(p.x, p.y), g = 0.10 * M + (1 - keluar((pindai - umur) / 0.25)) * 12 * u, cy = y - 0.05 * M; c.strokeStyle = W4(AIR, a); c.lineWidth = 1.6 * u; const l = 5 * u; for (const [X, Y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.moveTo(x + X * (g - l), cy + Y * g); c.lineTo(x + X * g, cy + Y * g); c.lineTo(x + X * g, cy + Y * (g - l)); c.stroke(); } }

    const hidup = pilihan.diam ? 1 : halus((tv - 1.35) / 0.8), sisa = hidup * (1 - halus(s / 0.7));
    if (adaAir && sisa > 0) {
      // 2. Jejak gelombang: bentuk air sesaat sebelumnya mengalir ke arah kamera, dengan angkanya.
      const R = e.riwayat; for (let i = R.length - 1; i >= 1; i--) { const um = tv - R[i].t, j = um / 2.6; if (j >= 1) continue; const turun = JATUH * um, L = garisZ(R[i].z, R[i].g, LEBAR * (0.93 + 0.12 * j)).map(([x, y]) => [x, y + turun * M]), a = sisa * (1 - j) ** 1.3 * 0.75; c.strokeStyle = pudar(c, L[0][0], L[60][0], AIR, a); c.lineWidth = (1 + 0.5 * j) * u; lintasan(c, L); c.stroke();
        const lepas = pilihan.penuh ? halus(((z - R[i].z + turun) * M - 15 * u) / (9 * u)) * halus((batasBawah - L[e.kiri ? 11 : 49][1]) / (14 * u)) : 1; /* muncul sesudah lepas dari garis air, pudar sebelum terpotong panel */ if (R[i].tulis && turun * M > 18 * u && lepas > 0) { c.fillStyle = W4(PUTIH, sisa * lepas * (pilihan.penuh ? (1 - j) ** 0.5 : (1 - j) ** 1.2) * 0.95); for (const kol of pilihan.penuh ? [e.kiri ? 11 : 49] : [11, 49]) digit(c, angka(R[i].z), L[kol][0], L[kol][1] - 3 * u, ((pilihan.penuh ? 16 : 11.5) + 2 * j) * u, 600, 'center'); } }
      // 3. Garis air sekarang.
      const L = garisZ(z, K.g), a = sisa; c.save(); c.globalCompositeOperation = 'lighter'; for (const [w, o] of [[13, 0.10], [6.5, 0.20]]) { c.strokeStyle = pudar(c, L[0][0], L[60][0], AIR, o * a); c.lineWidth = w * u; lintasan(c, L); c.stroke(); } c.restore();
      c.strokeStyle = pudar(c, L[0][0], L[60][0], '196,245,255', a); c.lineWidth = 2.4 * u; lintasan(c, L); c.stroke();
      const y = sk.keY(z), o = P(sk.keX(y), y), lk = 118 * u, tk = 56 * u, ax = o[0] + (e.kiri ? -0.3 * M : 0.23 * M + 50 * u), kx = jepit(e.kiri ? ax - 22 * u - lk : ax + 18 * u, 8 * u, W - 8 * u - lk), bawahAir = pilihan.penuh && dekatAtas(e, h, W, H, k, letakVideo, u), ky = bawahAir ? o[1] + 40 * u : Math.max(pilihan.waktu === 'atas' ? 76 * u : 0, o[1] - 92 * u, pilihan.penuh ? Math.min(0.26 * H + 37 * u, o[1] - tk - 14 * u) : 0), sx = e.kiri ? kx + lk : kx, ay = di(L.map((v) => v[1]), ((ax - o[0]) / M / LEBAR + 1) * 30);
      c.strokeStyle = W4('196,245,255', 0.9 * a); c.lineWidth = 1.3 * u; c.beginPath(); c.moveTo(ax, ay); c.lineTo(sx, ky + tk * (bawahAir ? 0.2 : 0.8)); c.stroke(); c.fillStyle = W4('196,245,255', a); c.beginPath(); c.arc(ax, ay, 3 * u, 0, 7); c.fill();
      c.fillStyle = W4('5,16,27', 0.74 * a); c.beginPath(); c.roundRect(kx, ky, lk, tk, 10 * u); c.fill(); c.strokeStyle = W4(AIR, 0.5 * a); c.lineWidth = u; c.stroke();
      c.fillStyle = W4(AIR, a); teks(c, 'Air sekarang', kx + 10 * u, ky + 18 * u, 12 * u, 600); c.fillStyle = W4(PUTIH, a); const lw = digit(c, angka(z), kx + 9 * u, ky + 46 * u, 27 * u, 600); teks(c, 'm', kx + 9 * u + lw + 4 * u, ky + 46 * u, 13 * u, 500);
    }
    // 4. Garis rata-rata: diam di lambung sementara air naik turun.
    const rj = di(e.jalan, f), rz = s ? campur(rj === rj ? rj : e.akhir, e.akhir, halus(s / 1.4)) : rj; if (rz === rz && !s && adaAir) { const a = halus((tv - 3) / 0.8) * 0.9; if (a > 0) { const L = garisZ(rz, null, 0.62); c.setLineDash([5 * u, 5 * u]); c.strokeStyle = W4(EMAS, a); c.lineWidth = 1.7 * u; lintasan(c, L); c.stroke(); c.setLineDash([]); } }
    // 5. Penutup: semua bacaan tampil di tingginya masing-masing, lalu merapat menjadi satu garis.
    if (s) { const kumpul = pilihan.diam ? 1 : halus((s - 1.25) / 1.15), tampil = pilihan.diam ? 0 : halus((s - 0.25) / 0.6), hilang = 1 - halus((s - 2.2) / 0.35), jml = Math.min(64, e.dipakai.length); if (hilang > 0 && tampil > 0) for (let i = 0; i < jml; i++) { const v = e.dipakai[Math.floor((i + 0.5) * e.dipakai.length / jml)], muncul = halus((s - 0.25 - 0.55 * i / jml) / 0.3); if (!muncul) continue; const zz = campur(v, e.akhir, kumpul), L = garisZ(zz, null, campur(0.9, 1.15, kumpul) * muncul); c.strokeStyle = pudar(c, L[0][0], L[60][0], kumpul > 0.7 ? EMAS : AIR, 0.34 * muncul * hilang); c.lineWidth = 1.1 * u; lintasan(c, L); c.stroke(); }
      const g = pilihan.diam ? 1 : halus((s - 2.05) / 0.5); if (g > 0 && h.terbaca) { const L = garisZ(e.akhir, null, 1.5 * campur(0.75, 1, g)), kilat = pilihan.diam ? 0 : Math.max(0, 1 - Math.abs(s - 2.35) / 0.55); c.save(); c.globalCompositeOperation = 'lighter'; for (const [w, o] of [[22, 0.07 + 0.2 * kilat], [9, 0.18 + 0.3 * kilat]]) { c.strokeStyle = pudar(c, L[0][0], L[60][0], EMAS, o * g); c.lineWidth = w * u; lintasan(c, L); c.stroke(); } c.restore(); c.strokeStyle = pudar(c, L[0][0], L[60][0], '255,226,168', g); c.lineWidth = 2.6 * u; lintasan(c, L); c.stroke(); } }
  }

  c.restore();

  // Panel bawah: rata-rata dan grafik naik turunnya air.
  const selesai = halus((s - 2.1) / 0.5), x0 = 22 * u, py = H - 168 * u - angkat;
  {
  const x1 = W - 22 * u, gy = H - 84 * u - angkat, gt = 58 * u, muncul = pilihan.diam ? 1 : halus((tv - 1.2) / 0.7), beri = Math.max(0.04, (e.hi - e.lo) * 0.1), X = (i) => x0 + (x1 - x0) * i / Math.max(1, e.beku), Y = (v) => gy + gt * (e.hi + beri - v) / (e.hi - e.lo + 2 * beri); c.globalAlpha = muncul;
  const iKini = Math.floor(f), rj = di(e.jalan, f), nilai = s ? campur(rj === rj ? rj : e.akhir, e.akhir, halus(s / 1.4)) : rj;
  if (selesai < 1) { c.globalAlpha = muncul * (1 - selesai); c.fillStyle = W4(EMAS, 1); teks(c, 'Rata-rata sementara', x0, py + 18 * u, 12.5 * u, 600); if (nilai === nilai) { c.fillStyle = W4(PUTIH, 1); const w = digit(c, angka(nilai), x0 - 1 * u, py + 56 * u, 40 * u, 300); teks(c, 'm', x0 + w + 6 * u, py + 56 * u, 17 * u, 400); } else { c.fillStyle = W4(PUTIH, 0.6); teks(c, 'Mengumpulkan bacaan', x0, py + 50 * u, 17 * u, 400); }
    c.fillStyle = W4(PUTIH, 0.72); teks(c, 'Tertinggi', x1 - 58 * u, py + 34 * u, 12 * u, 500, 'right'); teks(c, 'Terendah', x1 - 58 * u, py + 54 * u, 12 * u, 500, 'right'); const sj = h.z.slice(0, iKini + 1).filter((v, i) => v === v && e.pakai[i]); if (sj.length) { c.fillStyle = W4(PUTIH, 1); digit(c, angka(Math.max(...sj)), x1, py + 34 * u, 14 * u, 600, 'right'); digit(c, angka(Math.min(...sj)), x1, py + 54 * u, 14 * u, 600, 'right'); } }
  c.globalAlpha = muncul; c.strokeStyle = W4(PUTIH, 0.14); c.lineWidth = u; c.beginPath(); c.moveTo(x0, gy + gt); c.lineTo(x1, gy + gt); c.stroke();
  let ruas = []; const semua = [], buka = () => { ruas = []; semua.push(ruas); return ruas; }; for (let i = 0; i <= iKini && i <= e.beku; i++) if (e.z[i] === e.z[i]) { const q = [X(i), Y(e.z[i])], ikut = !!e.pakai[i]; if (!ruas.length) buka().ikut = ikut; else if (ruas.ikut !== ikut) { ruas.push(q); buka().ikut = ikut; } ruas.push(q); } else ruas = []; if (z === z && f > iKini && ruas.length) ruas.push([X(f), Y(z)]);
  c.strokeStyle = W4(AIR, 0.6); c.lineWidth = 1.5 * u; c.setLineDash([4 * u, 3 * u]); for (const r of semua) if (!r.ikut && r.length > 1) { lintasan(c, r); c.stroke(); } c.setLineDash([]); // tidak ikut dirata-rata: putus-putus, tanpa isi
  for (const r of semua) if (r.ikut && r.length > 2) { const g = c.createLinearGradient(0, gy, 0, gy + gt); g.addColorStop(0, W4(AIR, 0.34)); g.addColorStop(1, W4(AIR, 0)); lintasan(c, r); c.lineTo(r[r.length - 1][0], gy + gt); c.lineTo(r[0][0], gy + gt); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = W4(AIR, 1); c.lineWidth = 2 * u; c.lineJoin = 'round'; lintasan(c, r); c.stroke(); }
  if (nilai === nilai && (s ? h.terbaca || selesai < 1 : tv > 3)) { c.setLineDash(selesai > 0.5 ? [] : [4 * u, 4 * u]); c.strokeStyle = W4(EMAS, 0.95); c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(x0, Y(nilai)); c.lineTo(s ? x1 : X(f), Y(nilai)); c.stroke(); c.setLineDash([]); }
  if (z === z && !s) { c.fillStyle = W4(AIR, 0.25); c.beginPath(); c.arc(X(f), Y(z), 8 * u, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(f), Y(z), 3.4 * u, 0, 7); c.fill(); }
  }

  if (pilihan.catatan) { c.globalAlpha = 1; c.fillStyle = W4(PUTIH, 0.82); teks(c, pilihan.catatan, x0, H - 14 * u, 13 * u, 700); }

  // Satu kalimat di atas yang menjelaskan apa yang sedang terjadi.
  const tahap = s ? (s < 1.25 ? (e.dipakai.length < e.ada.length ? 'Bacaan ombak utuh dikumpulkan' : 'Semua bacaan dikumpulkan') : s < 2.2 ? 'Menghitung rata-rata' : h.terbaca ? 'Selesai' : 'Perlu direkam ulang') : pindai < 1 ? 'Mengenali angka draft' : adaAir ? (e.pakai[Math.round(f)] ? 'Mengikuti garis air' : 'Bagian ini tidak dirata-rata') : 'Menunggu garis air terlihat lagi';
  c.globalAlpha = 1; const ag = c.createLinearGradient(0, 0, 0, 84 * u); ag.addColorStop(0, 'rgba(3,9,15,.88)'); ag.addColorStop(0.55, 'rgba(3,9,15,.62)'); ag.addColorStop(1, 'rgba(3,9,15,0)'); c.fillStyle = ag; c.fillRect(0, 0, W, 84 * u);
  c.fillStyle = W4(s > 2.2 ? EMAS : AIR, pilihan.diam || s > 2.2 ? 1 : 0.55 + 0.45 * Math.sin(t * 5) ** 2); c.beginPath(); c.arc(x0 + 4 * u, 34 * u, 4 * u, 0, 7); c.fill(); c.fillStyle = W4(PUTIH, 1); teks(c, tahap, x0 + 16 * u, 39 * u, 15 * u, 600);

  // Waktu yang berjalan. 'atas': di bawah kalimat status. 'grafik': di bawah grafik, mengikuti titik.
  if (pilihan.waktu) { const tot = Math.max(1, Math.round(dur * 100)), kini = s ? tot : Math.min(tot, Math.floor(tv * 100 + 1e-6)), dua = (v) => String(v).padStart(2, '0'), jam = (v) => [Math.floor(v / 6000), Math.floor(v / 100) % 60, v % 100].map(dua).join(':'); // menit:detik:seperseratus. Bukan nomor frame, karena fps video HP berbeda-beda
    if (pilihan.waktu === 'atas') { const a = jam(kini), b = ` / ${jam(tot)}`, xw = x0 + 16 * u, yw = 66 * u; c.font = `600 ${14 * u}px ${HURUF}`; const q = (a + b).replace(/\d/g, ''), l = c.measureText('0').width * 1.02 * (a + b).replace(/\D/g, '').length + c.measureText(q).width + 10 * u; c.fillStyle = W4('5,16,27', 0.74); c.beginPath(); c.roundRect(xw - 9 * u, yw - 17 * u, l + 10 * u, 24 * u, 8 * u); c.fill(); c.fillStyle = W4(PUTIH, 1); const w = digit(c, a, xw, yw, 14 * u, 600); c.fillStyle = W4(PUTIH, 0.8); digit(c, b, xw + w, yw, 14 * u, 500); }
    else { const x1 = W - 22 * u, X = s ? x1 : x0 + (x1 - x0) * f / Math.max(1, e.beku), yw = H - 12 * u - angkat, l = 27 * u; c.fillStyle = W4(PUTIH, 0.72); if (X < x1 - 84 * u) digit(c, jam(tot), x1, yw, 12 * u, 500, 'right'); c.fillStyle = W4(AIR, 1); digit(c, jam(kini), jepit(X, x0 + l, x1 - l), yw, 12.5 * u, 600, 'center'); } }

  // Hasil akhir, besar dan tenang.
  if (s && selesai > 0) { const a = selesai, g = (1 - keluar((s - 2.1) / 0.9)) * 16 * u * (pilihan.diam ? 0 : 1), yy = py + 12 * u + g - (h.terbaca ? angkat2 : 0); c.globalAlpha = a; c.fillStyle = W4(EMAS, 1);
    if (h.terbaca) { teks(c, 'Draft', x0, yy - 34 * u, 15 * u, 600); c.fillStyle = W4(PUTIH, 1); const w = digit(c, angka(e.akhir), x0 - 3 * u, yy + 32 * u, 78 * u, 200); teks(c, 'm', x0 + w + 8 * u, yy + 32 * u, 28 * u, 300); if (h.galat) { c.fillStyle = W4(EMAS, 1); teks(c, `± ${Math.max(1, Math.ceil(h.galat * 100 - 1e-6))} cm`, x0 + w + 8 * u, yy - 6 * u, 19 * u, 600); } c.fillStyle = W4(PUTIH, 0.8); const n = pilihan.rentang ? `${pilihan.rentang[1]}, ${e.dipakai.length} bacaan` : `${e.dipakai.length} bacaan, air naik turun ${Math.round((Math.max(...e.dipakai) - Math.min(...e.dipakai)) * 100)} cm`; if (pilihan.rentang) { c.fillStyle = W4(PUTIH, 1); teks(c, pilihan.rentang[0], x0, yy + 62 * u, 15 * u, 600); c.fillStyle = W4(PUTIH, 0.8); } teks(c, n, x0, yy + 58 * u + angkat2 * 0.95, 13.5 * u, 500); }
    else { teks(c, 'Tidak dapat dipastikan', x0, yy + 4 * u, 27 * u, 600); c.fillStyle = W4(PUTIH, 0.85); teks(c, 'Rekam ulang minimal 60 detik, garis air selalu terlihat', x0, yy + 32 * u, 13.5 * u, 500); } }
  c.restore();
}
window.Efek = { gambarEfek, siapkan, PENUTUP, angka, akhirVideo: (h) => siapkan(h).beku / h.hz };
})();
