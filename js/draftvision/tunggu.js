// Gambar selama menunggu: potongan video asli di tepi air, disusun dari kiri ke kanan menurut waktunya. Naik turun airnya tergambar sedikit demi sedikit.
// Tidak ada yang dibuat-buat: setiap kolom adalah gambar video pada detik itu, diambil tepat di sebelah deret angka. Tidak dipakai untuk menghitung.
(() => {
const K = 4; // pelacak goyangan memakai gambar seperempat ukuran
function kecil(sumber, w, h, alat) { alat.drawImage(sumber, 0, 0, w, h); const d = alat.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]; return g; }
function mulai(kanvas, S, titik) {
  const sk = BacaDraft.buatSkala(titik); if (sk.galat || !kanvas || !S.kanvas) return { gambar() {} };
  const dpr = Math.min(3, devicePixelRatio || 1), W = (kanvas.width = Math.round(kanvas.clientWidth * dpr)), H = (kanvas.height = Math.round(kanvas.clientHeight * dpr)), x = kanvas.getContext('2d'), m = sk.pxPerM;
  const atas = Math.max(0, sk.keY(Math.min(sk.atas, sk.bawah + 0.7))), bawah = Math.min(S.tinggi, sk.keY(sk.bawah) + 1.9 * m), lebarKolom = W * 0.1 / S.durasi, RUAS = 12, sisi = (sk.keX(sk.keY(sk.bawah)) < S.lebar * 0.7 ? 1 : -1) * Math.max(0.22 * m, 14);
  const w = Math.round(S.lebar / K), h = Math.round(S.tinggi / K), k2 = document.createElement('canvas'); k2.width = w; k2.height = h; const alat = k2.getContext('2d', { willReadFrequently: true });
  // Pola di sekitar angka, di atas air. Dicari lagi di setiap gambar supaya kolomnya mengikuti kapal walau kameranya bergoyang.
  const ya = Math.max(0, sk.keY(sk.atas) - 8), yb = Math.max(ya + 24, sk.keY(sk.bawah) - 2), xs = titik.map((t) => t.x), P = { x0: Math.max(0, Math.floor((Math.min(...xs) - 0.35 * m) / K)), x1: Math.min(w, Math.ceil((Math.max(...xs) + 0.35 * m) / K)), y0: Math.floor(ya / K), y1: Math.min(h, Math.ceil(yb / K)) };
  let acuan = null, asal = [0, 0], geser = [0, 0], dasar = 0, awal = null, lalu = null;
  const beda = (g, a, b) => { let s = 0, n = 0; for (let y = P.y0; y < P.y1; y++) { const Y = y + b, Ya = y + asal[1]; if (Y < 0 || Y >= h || Ya < 0 || Ya >= h) continue; for (let q = P.x0; q < P.x1; q++) { const X = q + a, Xa = q + asal[0]; if (X < 0 || X >= w || Xa < 0 || Xa >= w) continue; s += Math.abs(g[Y * w + X] - acuan[Ya * w + Xa]); n++; } } return n > 40 ? s / n : 1e9; };
  function ikuti(g) {
    let a = Math.round(geser[0]), b = Math.round(geser[1]), baik = beda(g, a, b); for (const r of [4, 2, 1]) for (let lagi = true, n = 0; lagi && n < 6; n++) { lagi = false; for (const [p, q] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) { const v = beda(g, a + p, b + q); if (v < baik) { baik = v; a += p; b += q; lagi = true; break; } } }
    const halus = (p, q) => { const d = p + q - 2 * baik; return d > 1e-6 ? Math.max(-0.5, Math.min(0.5, (p - q) / (2 * d))) : 0; }; geser = [a + halus(beda(g, a - 1, b), beda(g, a + 1, b)), b + halus(beda(g, a, b - 1), beda(g, a, b + 1))];
    if (!dasar) dasar = baik; if (baik > dasar * 1.8 + 3) { acuan = g; asal = [a, b]; dasar = 0; } // rupa kapalnya berubah (mendekat atau berputar): pola diperbarui
  }
  return { gambar(t) {
    const g = kecil(S.kanvas, w, h, alat); if (!acuan) { acuan = awal = g; } else if (lalu !== null && Math.abs(t - lalu) > 0.35) { acuan = awal; asal = [0, 0]; geser = [0, 0]; dasar = 0; ikuti(g); } else ikuti(g); lalu = t;
    const X = Math.floor(t / S.durasi * W), L = Math.ceil(lebarKolom) + 1, [dx, dy] = [geser[0] * K, geser[1] * K];
    for (let i = 0; i < RUAS; i++) { const a = atas + (bawah - atas) * i / RUAS, b = atas + (bawah - atas) * (i + 1) / RUAS, p = sk.keX((a + b) / 2) + sisi + dx; x.drawImage(S.kanvas, Math.max(0, Math.min(S.lebar - 3, p - 1.5)), Math.max(0, a + dy), 3, b - a, X, H * i / RUAS, L, H / RUAS + 1); }
  } }; }
window.Tunggu = { mulai };
})();
