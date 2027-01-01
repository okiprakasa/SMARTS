// Saran ketukan sesudah satu kali pembacaan: saat air paling rendah, dan angka mana yang paling baik diketuk di saat itu.
// Angkanya hanya disebut bila sudah ada tiga ketukan. Dari dua ketukan kemiringan kamera belum diketahui: di video contoh detiknya umumnya tetap kena, tetapi angkanya bisa meleset 0,2 sampai 0,4 m (uji 1 Januari 2027).
// Hanya menghitung dari hasil pembaca (baca.js); tidak mengubah hasilnya. Sebelum pembacaan pertama tinggi airnya belum diketahui, jadi belum bisa disarankan.
'use strict';
(() => {
  const L = 0.2, JELAS = 0.04, bulat = (v) => Math.round(v * 100) / 100, kelipatan = (v) => Math.abs(v / L - Math.round(v / L)) < 0.02;
  const med = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1];
  // h: hasil pembaca (z, hz, T, skala, lebar, tinggi). Mengembalikan null bila datanya tidak cukup.
  function ketuk(h) {
    if (!h || !h.z || !h.T || !h.skala || !h.skala.titik) return null; const t = h.skala.titik, hz = h.hz || 10; if (!t.every((p) => kelipatan(p.nilai))) return null; // jarak antarangkanya bukan 0,2 m: tidak menebak
    const atas = Math.max(...t.map((p) => p.nilai)), letak = (T, v) => { const y = h.skala.keY(v); return BacaDraft.pasang(T, h.skala.keX(y), y); }, tampak = (T, v) => { const [x, y] = letak(T, v); return x > 4 && x < h.lebar - 4 && y > 4 && y < h.tinggi - 4; };
    let pilih = null; for (let i = 2; i < h.z.length - 2; i++) { const d = h.z.slice(i - 2, i + 3).filter((v) => v === v && v !== null); if (d.length < 4 || !h.T[i]) continue; const z = med(d), bawah = bulat(Math.ceil((z + JELAS) / L) * L), puncak = Math.max(atas, bulat(bawah + 2 * L)); if (!tampak(h.T[i], bawah) || !tampak(h.T[i], puncak)) continue; if (!pilih || z < pilih.z - 1e-6) pilih = { i, z, bawah, puncak }; }
    if (!pilih) return null; let tengah = bulat(Math.round((pilih.puncak + pilih.bawah) / 2 / L) * L); const angka = [pilih.puncak, tengah, pilih.bawah], T = h.T[pilih.i], bayang = angka.map((v) => { const [x, y] = letak(T, v); return { nilai: v, x, y }; });
    const ada = h.z.filter((v) => v === v && v !== null), rata = h.draft ?? ada.reduce((a, b) => a + b, 0) / ada.length;
    const yakin = t.length > 2 && BacaDraft.kepekaan(t, rata) <= 0.04;
    return { detik: Math.round(pilih.i / hz * 10) / 10, rendah: pilih.z, angka: yakin ? angka : null, atas, bayang, rata, peka: BacaDraft.kepekaan(bayang, rata), pekaKini: BacaDraft.kepekaan(t, rata), terbawah: Math.min(...t.map((p) => p.nilai)) };
  }
  // Mengetuk ulang hanya disarankan bila memang dapat memperkecil plus minusnya. Pada video singkat, plus minusnya besar karena lamanya, bukan karena ketukannya.
  const perlu = (h, s) => !h.singkat && h.galat >= 0.06 && (h.skala.titik.length < 3 || s.peka < 0.7 * s.pekaKini);
  window.Saran = { ketuk, perlu };
})();
