// Pengganti pembaca draft DraftVision untuk uji (tests/sinkron.mjs). Yang asli tidak ada di repo; server hanya memberikannya kepada beta tester aktif.
// Tidak membaca videonya: hasilnya gelombang sinus di bawah angka terbawah yang ditandai. Hanya bentuk keluarannya yang sama, supaya layar hasil bisa diuji.
// Mencoba dengan yang asli di komputer pemilik: PEMBACA_UJI=promosi/contoh-draft-video/baca.js
(function () {
'use strict';
const HZ = 10; const rata = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const pasang = (T, x, y) => [T[0] * x + T[1] * y + T[2], T[3] * x + T[4] * y + T[5]];
function buatSkala(titik) {
  const t = [...titik].sort((a, b) => b.nilai - a.nilai); const a = t[0]; const b = t.at(-1); const m = (b.y - a.y) / (a.nilai - b.nilai);
  return { titik: t, keZ: (y) => b.nilai - (y - b.y) / m, keY: (z) => b.y - (z - b.nilai) * m, keX: () => b.x, pxPerM: m, bawah: b.nilai, atas: a.nilai, c: 0 };
}
function hitungOmbak(ts, z) {
  const tengah = rata(z.filter((v) => v === v)); const naik = [];
  for (let i = 1; i < z.length; i++) if (z[i - 1] < tengah && z[i] >= tengah) naik.push(i);
  const utuh = z.slice(naik[0], naik.at(-1)).filter((v) => v === v);
  return { naik, ombak: naik.length - 1, rataUtuh: rata(utuh), sd: 0.1 };
}
async function bacaDraft(sumber, titik, { maju = () => {} } = {}) {
  const skala = buatSkala(titik); const n = Math.floor((sumber.durasi - 0.05) * HZ); const ts = Array.from({ length: n }, (_, i) => i / HZ);
  const im = await sumber.ambil(0); for (let i = 0; i <= 4; i++) { await sumber.ambil(sumber.durasi * i / 5); maju(i / 4); }
  const z = ts.map((t, i) => (i > 30 && i < 36 ? NaN : skala.bawah - 0.12 + 0.08 * Math.sin(t * 2.4)));
  const ombak = hitungOmbak(ts, z);
  return { terbaca: true, draft: ombak.rataUtuh, galat: 0.15, singkat: true, penyebab: 'Ini hanya perkiraan kasar.', lebar: im.width, tinggi: im.height, hz: HZ, ts, z, yakin: z.map(() => 1), miring: z.map(() => 0), T: z.map(() => [1, 0, 0, 0, 1, 0]), skala, terikuti: 1, bagian: 1, ombak };
}
window.BacaDraft = { bacaDraft, buatSkala, kepekaan: () => 0.01, kemiringan: () => 0, hitungOmbak, pasang, HZ };
})();
