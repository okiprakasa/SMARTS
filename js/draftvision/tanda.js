// Membantu mengetuk angka draft: garisnya menempel ke tepi bawah angka, dan tanda yang janggal diberitahukan sebelum video dibaca.
// Tidak menghitung draft. Pembacanya (baca.js) tetap memakai letak dan nilai tanda apa adanya.
(() => {
const A = (v) => (Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? v.toFixed(1) : v.toFixed(2)).replace('.', ','), bulat = (v) => Math.round(v * 100) / 100;
const PALING = 30, LAZIM = 25; // m; draft kapal terbesar sekitar 25 m

// Isian angka: { nilai } bila dapat dipakai, { pesan } bila tidak. Kosong: tidak ada pesan. Titik dan koma sama-sama tanda desimal.
// usul: angka yang mungkin dimaksud, menjadi tombol. titik: ditulis dengan titik, jadi pembacaannya diperlihatkan. ragu: dipakai, tetapi tidak lazim untuk angka di lambung.
function baca(teks) {
  const asli = String(teks).trim().replace(/\s*m$/i, ''), s = asli.replace(',', '.'); if (!s) return { nilai: null, pesan: '' };
  if (/^[-\u2212\u2013]/.test(s)) { const u = baca(s.slice(1)); return { nilai: null, pesan: 'Draft tidak bisa minus.', ...(u.nilai ? { usul: u.nilai } : {}) }; }
  if (!/^\d+(\.\d*)?$/.test(s)) return { nilai: null, pesan: 'Tulis angkanya saja, misalnya 15,8.' };
  const v = +s; if (/\.\d{3,}$/.test(s)) return { nilai: null, pesan: 'Paling banyak dua angka di belakang koma.', ...(v >= 0.2 && v <= PALING ? { usul: Math.round(v * 10) / 10 } : {}) };
  if (v > PALING) { const u = Number.isInteger(v) ? [10, 100].map((k) => v / k).find((k) => k <= PALING) : 0; return { nilai: null, pesan: `${s.replace('.', ',')} m terlalu besar untuk draft kapal.`, ...(u ? { usul: bulat(u) } : {}) }; }
  if (v < 0.2) return { nilai: null, pesan: 'Angkanya terlalu kecil. Isi paling sedikit 0,2.' };
  const ragu = Math.abs(v * 10 - Math.round(v * 10)) > 1e-6;
  return { nilai: bulat(v), pesan: '', ...(v > LAZIM ? { dalam: true } : {}), ...(asli.includes('.') ? { titik: true } : {}), ...(ragu ? { ragu: true, usul: Math.round(v * 10) / 10 } : {}) };
}

// Seberapa janggal letak tanda-tanda ini: jarak antarangka boleh berubah perlahan (kamera miring, lambung cembung), tetapi tidak boleh melompat.
// Nilai kecil: wajar. Satuannya kuadrat simpangan, dengan ketukan meleset sekitar 1,5 piksel dan perubahan jarak sekitar LENGKUNG per meter.
const LENGKUNG = 0.12;
function biaya(t) {
  const n = t.length, z = t.map((p) => p.nilai), zr = z.reduce((a, b) => a + b) / n, yr = t.reduce((a, p) => a + p.y, 0) / n, u = z.map((v) => v - zr), y = t.map((p) => p.y - yr), suu = u.reduce((a, v) => a + v * v, 0), m = Math.abs(u.reduce((a, v, i) => a + v * y[i], 0) / suu);
  const s2 = 2.25 + (0.006 * m) ** 2, B = u.map((v) => [1, v, v * v]), M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => B.reduce((a, b) => a + b[i] * b[j], 0) / s2)), R = [0, 1, 2].map((i) => B.reduce((a, b, k) => a + b[i] * y[k], 0) / s2), l = 1 / (m * LENGKUNG / 2) ** 2; M[2][2] += l;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k < 3; k++) M[j][k] -= f * M[i][k]; R[j] -= f * R[i]; } const k = [0, 0, 0]; for (let i = 2; i >= 0; i--) { k[i] = R[i]; for (let j = i + 1; j < 3; j++) k[i] -= M[i][j] * k[j]; k[i] /= M[i][i]; }
  return { b: y.reduce((a, v, i) => a + (v - k[0] - k[1] * u[i] - k[2] * u[i] * u[i]) ** 2, 0) / s2 + k[2] * k[2] * l, k, zr, yr, m };
}
// Tanda yang tidak cocok dengan yang lain. `i` tandanya (-1: tidak pasti yang mana), `usul` angka yang cocok dengan letaknya (bila ada). null: semuanya wajar.
// Angka di lambung biasanya genap (2, 4, 6, 8), jadi usul ganjil diberi beban bila tanda lainnya genap.
const BATAS = 6, GESER = 0.8;
function janggal(titik) {
  const n = titik.length, urut = (t) => { const s = [...t].sort((a, b) => b.nilai - a.nilai); return s.every((p, i) => !i || (p.nilai < s[i - 1].nilai - 1e-6 && p.y > s[i - 1].y)); };
  if (n >= 3) { const b0 = biaya(titik).b; if (b0 > BATAS) { const P = [], kelipatan = (v, k) => Math.abs(v / k - Math.round(v / k)) < 1e-6;
    titik.forEach((p, i) => { for (const d of [0.1, 0.2, 0.3, 0.4, 0.6, 0.8, 1, 2]) for (const a of [-1, 1]) { const v = bulat(p.nilai + a * d); if (v <= 0 || v > PALING) continue; const T = titik.map((q, j) => (j === i ? { ...q, nilai: v } : q)); if (urut(T)) P.push({ i, v, b: biaya(T).b + (!kelipatan(v, 0.2) && titik.every((q, j) => j === i || kelipatan(q.nilai, 0.2)) ? 8 : 0) }); } if (n >= 4) P.push({ i, v: null, b: biaya(titik.filter((_, j) => j !== i)).b + 4 }); });
    P.sort((a, b) => a.b - b.b); const p = P[0]; if (!p || p.b > b0 * 0.6) return { jenis: 'jarak', i: -1, usul: null, b: b0 }; const lain = P.find((q) => q.i !== p.i); return lain && lain.b < p.b + 4 ? { jenis: 'jarak', i: -1, usul: null, b: b0, mungkin: P.filter((q) => q.b < p.b + 4) } : { jenis: 'jarak', i: p.i, usul: p.v, b: b0 }; } }
  // Geseran mendatar: dibandingkan dengan garis lewat dua tanda terdekatnya. Deret angka di haluan memang bisa melengkung, jadi batasnya longgar.
  if (n >= 3) { const s = titik.map((t, i) => ({ ...t, i })).sort((a, b) => a.y - b.y), m = Math.abs((s.at(-1).y - s[0].y) / (s[0].nilai - s.at(-1).nilai)), D = s.map((t, i) => { const [a, b] = s.filter((_, j) => j !== i).sort((p, q) => Math.abs(p.y - t.y) - Math.abs(q.y - t.y)); return { i: t.i, d: Math.abs(t.x - a.x - (b.x - a.x) * (t.y - a.y) / (b.y - a.y || 1e-6)) / m, tengah: i > 0 && i < n - 1 }; }), d = D.filter((q) => q.tengah).sort((a, b) => b.d - a.d)[0], tepi = D.filter((q) => !q.tengah).sort((a, b) => b.d - a.d)[0]; if (d.d > GESER) return { jenis: 'datar', i: n >= 4 ? d.i : -1 }; if (n >= 4 && tepi.d > 2.2 * GESER) return { jenis: 'datar', i: tepi.i }; }
  // Dua tanda: jaraknya dibandingkan dengan besar angkanya sendiri, yang di lambung tingginya sekitar 10 cm.
  if (n === 2) { const t = titik.map((p) => p.tinggi).filter(Boolean), m = Math.abs((titik[0].y - titik[1].y) / (titik[0].nilai - titik[1].nilai)), r = t.length ? m / (10 * Math.min(...t)) : 1; if (r > 3 || r < 0.33) return { jenis: 'besar', i: -1 }; if (Math.abs(titik[0].nilai - titik[1].nilai) > 2 + 1e-6) return { jenis: 'loncat', i: -1 }; }
  if (n === 2 && Math.abs(titik[0].x - titik[1].x) > 1.3 * Math.abs(titik[0].y - titik[1].y)) return { jenis: 'datar', i: -1 };
  return null;
}
// Garis yang menempel: mencari angka di dekat jari, lalu tepi bawah dan miringnya. `g` gambar abu-abu { a, w, h }; X, Y letak jari di gambar itu.
// Angka dikenali sebagai goresan tipis yang lebih terang (atau lebih gelap) dari lambung di sekitarnya. Tidak ada yang cocok: null, garisnya ikut jari.
function saring(a, w, h, r, pilih) { const b = new Float32Array(w * h), c = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = a[y * w + x]; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) v = pilih(v, a[y * w + k]); b[y * w + x] = v; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = b[y * w + x]; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) v = pilih(v, b[k * w + x]); c[y * w + x] = v; } return c; }
function ambangOtsu(d) { const H = new Int32Array(256); let n = 0, jml = 0; for (const v of d) { const k = Math.max(0, Math.min(255, Math.round(v))); H[k]++; n++; jml += k; } let wB = 0, sB = 0, baik = -1, t = 0; for (let k = 0; k < 256; k++) { wB += H[k]; if (!wB || wB === n) continue; sB += k * H[k]; const q = wB * (n - wB) * (sB / wB - (jml - sB) / (n - wB)) ** 2; if (q > baik) { baik = q; t = k; } } return t; }
function gumpalan(m, w, h) { const o = [], L = new Int32Array(w * h), T = []; for (let i = 0; i < m.length; i++) { if (!m[i] || L[i]) continue; const P = []; L[i] = 1; T.push(i); while (T.length) { const q = T.pop(), y = Math.floor(q / w), x = q - y * w; P.push([x, y]); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b, k = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && m[k] && !L[k]) { L[k] = 1; T.push(k); } } }
  let x0 = w, x1 = 0, y0 = h, y1 = 0; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } o.push({ P, x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, tepi: !x0 || !y0 || x1 === w - 1 || y1 === h - 1 }); } return o; }
// Miring (tangen) dari garis yang menyentuh bawah semua titik: sisi bawah selubungnya yang terpanjang dan tidak terlalu curam.
function alas(P) { const B = new Map(); for (const [x, y] of P) B.set(x, Math.max(B.get(x) ?? -1, y)); const Q = [...B].sort((a, b) => a[0] - b[0]), H = []; for (const q of Q) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (q[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (q[0] - H.at(-2)[0]) >= 0) H.pop(); H.push(q); } let L = 0, m = 0; for (let i = 1; i < H.length; i++) { const p = H[i][0] - H[i - 1][0], k = (H[i][1] - H[i - 1][1]) / p; if (Math.abs(k) < 0.5 && p > L) { L = p; m = k; } } return { m, panjang: L, lebar: Q.at(-1)[0] - Q[0][0] + 1 }; }
function tempel(g, X, Y, { r = 42, jauh = 12, tebal = 5 } = {}) {
  const x0 = Math.max(0, Math.round(X - r)), y0 = Math.max(0, Math.round(Y - r)), w = Math.min(g.w, Math.round(X + r)) - x0, h = Math.min(g.h, Math.round(Y + r)) - y0; if (w < 20 || h < 20) return null;
  const a = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = g.a[(y + y0) * g.w + x + x0]; let baik = null;
  for (const terang of [true, false]) { const [p, q] = terang ? [Math.min, Math.max] : [Math.max, Math.min], b = saring(saring(a, w, h, tebal, p), w, h, tebal, q), d = a.map((v, i) => Math.abs(v - b[i])), t = ambangOtsu(d); if (t < 9) continue; const m = d.map((v) => (v > t ? 1 : 0)), G = gumpalan(m, w, h).filter((k) => k.h >= 7 && k.h <= r && k.w >= 3 && k.w <= k.h * 2.6 && k.P.length >= 14);
    for (const k of G) { if (k.tepi) continue; const cx = (k.x0 + k.x1) / 2, jarak = Math.hypot((cx - (X - x0)) * 0.6, k.y1 + 0.5 - (Y - y0)); if (jarak > jauh) continue; let kuat = 0, luar = 0, nl = 0; for (const [x, y] of k.P) kuat += d[y * w + x]; kuat /= k.P.length; for (let y = Math.max(0, k.y0 - 4); y <= Math.min(h - 1, k.y1 + 4); y++) for (let x = Math.max(0, k.x0 - 4); x <= Math.min(w - 1, k.x1 + 4); x++) if (!m[y * w + x]) { luar += d[y * w + x]; nl++; } const jelas = kuat / (luar / Math.max(1, nl) + 2); const nilai = jarak - Math.min(12, kuat / 8); if (!baik || nilai < baik.nilai) baik = { nilai, k, G, cx, kuat, jelas }; } }
  if (!baik || baik.jelas < 4.6 || baik.kuat < 45) return null; const { k, G, cx } = baik; // cat pudar, kabut, atau silau: lebih baik tidak menempel daripada menempel di tempat yang salah
  // Miringnya diukur dari alas angka besar yang terdiri dari beberapa huruf sebaris ("16 m"). Angka tunggal terlalu sempit dan sering condong, jadi ia meminjam miring
  // angka besar di dekatnya. Tidak ada angka besar: dianggap mendatar.
  const baris = (q) => { const o = G.filter((p) => p === q || (!p.tepi && Math.abs(p.y1 - q.y1) < 0.4 * q.h && p.h > 0.5 * q.h && p.h < 1.7 * q.h && Math.max(p.x0 - q.x1, q.x0 - p.x1) < 0.9 * q.h)); if (o.length < 2) return null; const s = alas(o.flatMap((p) => p.P)); return s.panjang >= 0.45 * s.lebar && s.lebar >= 16 && Math.abs(s.m) < 0.4 ? s : null; };
  const sendiri = baris(k), pinjam = sendiri || G.filter((q) => !q.tepi && q !== k && q.h >= 1.15 * k.h).map(baris).filter(Boolean).sort((a, b) => b.lebar - a.lebar)[0], m = pinjam ? pinjam.m : 0;
  let turun = -1e9; for (const [x, y] of k.P) turun = Math.max(turun, y - m * (x - cx)); return { x: cx + x0, y: turun + y0 + 0.5, m, miring: !!pinjam, kanan: k.x1 + 1 + x0, tinggi: k.h, kuat: baik.kuat, jelas: baik.jelas };
}
// Menyiapkan satu gambar video untuk dicari angkanya. Dua ukuran: angka yang direkam dekat dicari di gambar yang lebih kecil. Letak masuk dan keluar dalam piksel S.
function siapkan(gambar, S) {
  const buat = (k) => { const w = Math.round(S.lebar * k), h = Math.round(S.tinggi * k), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(gambar, 0, 0, w, h); const D = x.getImageData(0, 0, w, h).data, a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = 0.3 * D[i * 4] + 0.59 * D[i * 4 + 1] + 0.11 * D[i * 4 + 2]; return { a, w, h, k }; };
  const G = [Math.min(1.55, gambar.width / S.lebar), 0.7].map(buat); return (X, Y) => { for (const g of G) { const t = tempel(g, X * g.k, Y * g.k); if (t) return { x: t.x / g.k, y: t.y / g.k, kanan: t.kanan / g.k, m: t.m, miring: t.miring, tinggi: t.tinggi / g.k }; } return null; };
}
// Tepi kanan deret angka di lambung, untuk menempelkan penggaris di layar hasil. Hanya tampilan: pembacanya tetap memakai tanda apa adanya.
// Angka dicari di setiap 0,2 m, lalu dipilih garis yang dilewati paling banyak angka. Kurang dari empat angka yang segaris: null, penggarisnya mengikuti tanda pengguna.
function deret(gambar, S, sk) {
  const cari = siapkan(gambar, S), m = sk.pxPerM, T = [];
  for (let i = Math.ceil((sk.bawah - 0.2) * 5); i / 5 <= sk.atas + 0.25; i++) { const y = sk.keY(i / 5), x = sk.keX(y); if (y < 0 || y > S.tinggi) continue; for (let d = -3; d <= 3; d++) { const t = cari(x + d * 0.11 * m, y); if (t && Math.abs(t.y - y) < 0.05 * m && t.tinggi > 0.05 * m && t.tinggi < 0.2 * m && !T.some((q) => q.i === i && Math.abs(q.x - t.kanan) < 1)) T.push({ i, x: t.kanan, y }); } }
  let baik = []; for (const a of T) for (const b of T) { if (b.i - a.i < 2) continue; const g = (b.x - a.x) / (b.y - a.y); if (Math.abs(g) > 0.8) continue; const J = new Map(); for (const t of T) { const e = Math.abs(t.x - a.x - g * (t.y - a.y)); if (e < 0.05 * m && !(J.get(t.i)?.e <= e)) J.set(t.i, { ...t, e }); } if (J.size > baik.length || (J.size === baik.length && J.size && [...J.values()].reduce((s, t) => s + t.e, 0) < baik.reduce((s, t) => s + t.e, 0))) baik = [...J.values()]; }
  if (baik.length < 4) return null; const P = baik.sort((a, b) => a.y - b.y), dekat = (y) => { let w = 0, wy = 0, wx = 0, yy = 0, yx = 0; for (const t of P) { const b = Math.exp(-(((t.y - y) / (0.5 * m)) ** 2) / 2) + 1e-3, d = t.y - y; w += b; wy += b * d; wx += b * t.x; yy += b * d * d; yx += b * d * t.x; } const q = w * yy - wy * wy; return q > 1e-6 ? (yy * wx - wy * yx) / q : wx / w; };
  return dekat; // garis setempat yang dihaluskan, jadi ikut melengkung bersama deret angkanya
}
window.Tanda = { siapkan, deret, tempel, baca, janggal, biaya, A };
})();
