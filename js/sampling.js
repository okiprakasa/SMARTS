// Rencana pengambilan contoh dari tangki silinder tegak dan ringkasan wadahnya untuk Laporan BA. Tanpa tampilan (diuji di tests/uji-rumus.js).
// Rujukan: PER-24/BC/2024 Lampiran huruf C (cairan selain minyak dan lemak nabati/hewani) dan huruf D (minyak dan lemak nabati/hewani).

/** Titik untuk barang homogen dari tinggi cairan (mm, diukur dari dasar). Label atas/bawah mengikuti ISO 5555, lihat catatan di Panduan. */
export function titikSampling(h) {
  if (!(h > 0)) return null;
  return {
    atas: { dariDasar: h * 0.9, dariPermukaan: h * 0.1 },
    tengah: { dariDasar: h * 0.5, dariPermukaan: h * 0.5 },
    bawah: { dariDasar: h * 0.1, dariPermukaan: h * 0.9 },
    titik30: Math.floor(h / 300) + 1,
  };
}

export const MAKS_ML = 100000;
/**
 * Volume dalam mL (bilangan bulat). Titik selalu pemisah ribuan, juga saat letaknya tidak pas karena angkanya baru diubah
 * ("1.00" dari "1.000" yang dihapus satu nol = 100). Koma hanya diterima sebagai pemisah ribuan ("1,000").
 */
export function bacaMl(v) {
  const s = String(v ?? '').replace(/\s/g, '');
  return /^\d[\d.]*$/.test(s) || /^\d{1,3}(,\d{3})+$/.test(s) ? Number(s.replace(/\D/g, '')) : NaN;
}

/**
 * Rencana satu tangki: { titik: [{ nama, kali, dalam }], n, per, total, diminta }. dalam = mm di bawah permukaan cairan.
 * Volume tiap pengambilan sama dan dibulatkan ke atas ke kelipatan 10 mL, supaya jumlahnya tidak kurang dari yang diminta.
 */
export function rencanaContoh({ tinggi, kelompok = 'minyak', homogen = true, lab, arsip }) {
  const t = titikSampling(tinggi);
  if (!t) return null;
  let titik;
  if (homogen) titik = [['Atas', 1, t.atas], ['Tengah', 3, t.tengah], ['Bawah', 1, t.bawah]].map(([nama, kali, x]) => ({ nama, kali, dalam: Math.round(x.dariPermukaan) }));
  else {
    // huruf D mengukur jarak 30 cm dari permukaan, huruf C dari dasar; keduanya ditulis dari atas ke bawah
    const mulai = kelompok === 'lain' ? tinggi - (t.titik30 - 1) * 300 : 0;
    titik = Array.from({ length: t.titik30 }, (_, i) => ({ nama: '', kali: 1, dalam: Math.round(mulai + i * 300) }));
  }
  const n = titik.reduce((a, x) => a + x.kali, 0);
  const diminta = (lab || 0) + (arsip || 0);
  const per = Math.ceil(diminta / n / 10) * 10;
  return { titik, n, per, total: per * n, diminta };
}

const ribu = (n) => Math.round(n).toLocaleString('id-ID');
export const kunciSegel = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');
/**
 * Isi "Jumlah Contoh Barang" dari wadah uji lab, mis. "1 botol @ 1.000 ml". Beberapa tangki dengan nomor segel uji lab yang sama
 * berarti contohnya sudah dicampur dalam satu wadah: wadahnya dihitung sekali dan volumenya dijumlahkan. '' = belum ada catatan.
 */
export function jumlahContohDari(daftar) {
  const kelompok = new Map();
  daftar.filter((c) => c?.waktu && c.lab > 0).forEach((c, i) => {
    const k = kunciSegel(c.segelLab) || `#${i}`;
    // ukuran yang ikut ditulis di kolom Wadah ("250 ml botol", "2 botol @ 500 ml") bukan jumlah wadah; isinya sudah dari volume
    const wadah = String(c.wadahLab || '').replace(/[@x]?\s*\d[\d.,]*\s*(ml|l|liter)(?!\p{L})/giu, ' ').replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').trim();
    const [, jumlah, nama] = /^(\d*)\s*(.*)$/.exec(wadah);
    const g = kelompok.get(k) || { n: Math.max(1, +jumlah), nama: nama || 'wadah', ml: 0 };
    g.ml += c.lab;
    kelompok.set(k, g);
  });
  const jenis = new Map();
  for (const { n, nama, ml } of kelompok.values()) {
    const isi = `${nama} @ ${ribu(ml / n)} ml`;
    jenis.set(isi, (jenis.get(isi) || 0) + n);
  }
  return [...jenis].map(([isi, n]) => `${n} ${isi}`).join(' dan ');
}
