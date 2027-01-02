// Draft survey: LBP, lightship, LCF, dan displacement yang sedang diisi dibandingkan dengan yang sudah diketahui tentang kapal yang sama, yaitu tabelnya di Data Master
// dan survei yang tersimpan. Hanya peringatan dengan angka saran: yang keliru bisa yang sekarang, bisa juga yang lama.
import { fmt, fmtRaw, isNum, parseNum, round, waktuPendek } from './util.js';
import { angka, dispMungkin, hasilSurvei, interpolasiTabel, kunciKapal, qmTabel, sahSurvei } from './draft.js';

/** Titik tabel dari satu survei: draft yang dipakai membaca tabel, displacement, dan TPC-nya. null bila belum lengkap. */
function titik(d) {
  const k = angka(d.awal); const kapal = angka(d.kapal); const r = hasilSurvei(d);
  const s = qmTabel(r.sarat, kapal);
  if (![s, k.disp, k.tpc].every(isNum) || !(s > 0) || !(k.disp > 0) || !(k.tpc > 0)) return null;
  return { s, disp: k.disp, tpc: k.tpc, rho: isNum(kapal.rhoTabel) ? kapal.rhoTabel : 1.025 };
}
/** Displacement di titik b bila titik a yang benar: naik sebesar TPC rata-rata keduanya tiap cm. Tabel yang density-nya lain disetarakan dulu. */
const perkiraan = (a, b) => round((a.disp * b.rho) / a.rho + ((a.tpc * b.rho) / a.rho + b.tpc) * 50 * (b.s - a.s), 0);
/** Selisih yang masih wajar: 2 cm draft (pembulatan baca tabel) ditambah 6% dari perubahan draftnya (TPC tidak naik lurus). Sama dengan peringatan dua survei di hitungDraft. */
const cocok = (a, b) => Math.abs(b.disp - perkiraan(a, b)) <= ((a.tpc + b.tpc) / 2) * (2 + 6 * Math.abs(b.s - a.s));

/** Survei sah lain milik kapal yang sama, yang terbaru dulu. */
const sekapal = (d, survei) => survei.filter((x) => x.id !== d.id && !x.contoh && kunciKapal(x.namaKapal) && kunciKapal(x.namaKapal) === kunciKapal(d.namaKapal) && sahSurvei(x))
  .sort((a, b) => String(b.awal.waktu).localeCompare(String(a.awal.waktu))).slice(0, 12);

/** LBP dan lightship tetap selama kapalnya sama, jadi cukup dicocokkan dengan survei sahnya yang terbaru. */
function bedaKapal(d, lalu) {
  const acuan = lalu[0]; if (!acuan) return [];
  const waktu = waktuPendek(acuan.awal.waktu, acuan.tz); const [kini, dulu] = [angka(d.kapal), angka(acuan.kapal)];
  return [['lbp', 'LBP', 'm', 1], ['lightship', 'Lightship', 'MT', 3]].filter(([k]) => kini[k] > 0 && dulu[k] > 0 && Math.abs(kini[k] - dulu[k]) > dulu[k] * 0.01)
    .map(([k, l, u, lk]) => ({ l: lk, k: [k], p: `${l} ${fmtRaw(kini[k])} ${u} berbeda dari survei kapal ini ${waktu}, yaitu ${fmtRaw(dulu[k])} ${u}. Cocokkan dengan buku kapal, karena angka ini seharusnya tetap.` }));
}
/** LCF dari tabel Data Master, atau dari survei lama yang draftnya mirip (beda paling banyak 1 m). Terutama menangkap tanda plus dan minus yang terbalik. */
function bedaLcf(d, lalu, tabel) {
  const [lcf, lbp] = [parseNum(d.awal.lcf), parseNum(d.kapal.lbp)]; const s = qmTabel(hasilSurvei(d).sarat, angka(d.kapal));
  if (![lcf, lbp, s].every(isNum)) return [];
  const buku = interpolasiTabel(tabel, s)?.lcf; const mirip = lalu.find((x) => isNum(parseNum(x.awal.lcf)) && Math.abs(qmTabel(hasilSurvei(x).sarat, angka(x.kapal)) - s) <= 1);
  const acuan = isNum(buku) ? buku : mirip ? parseNum(mirip.awal.lcf) : NaN;
  if (!isNum(acuan) || Math.abs(lcf - acuan) <= Math.max(1, lbp * 0.015)) return [];
  const asal = isNum(buku) ? 'tabel kapal ini di Data Master' : `survei kapal ini ${waktuPendek(mirip.awal.waktu, mirip.tz)}`;
  return [{ l: 3, k: ['lcf'], p: lcf * acuan < 0
    ? `LCF ${fmtRaw(lcf)} m dari tengah kapal tandanya berlawanan dengan ${asal}, yaitu sekitar ${fmtRaw(round(acuan, 2))} m. Periksa tanda plus dan minusnya.`
    : `LCF ${fmtRaw(lcf)} m dari tengah kapal berbeda jauh dari ${asal}, yaitu sekitar ${fmtRaw(round(acuan, 2))} m. Periksa lagi baris tabelnya.` }];
}

/**
 * Catatan untuk isian yang melenceng dari yang sudah diketahui tentang kapalnya, berbentuk sama dengan catatan periksaKondisi: { l, p, k }.
 * @param tabel baris tabel kapal di Data Master (kosong bila tidak ada)
 */
export function bandingkanKapal(d, { survei = [], tabel = [] } = {}) {
  const lalu = sekapal(d, survei);
  return [...bedaKapal(d, lalu), ...bedaLcf(d, lalu, tabel), ...bedaDisplacement(d, lalu, tabel)];
}
function bedaDisplacement(d, survei, tabel) {
  const kini = titik(d);
  if (!kini) return [];
  const mt = (v) => fmt(v, 0); const catat = (p) => [{ l: 3, p, k: ['disp'] }];
  const buku = interpolasiTabel(tabel, kini.s);
  if (buku?.disp > 0) {
    return Math.abs(buku.disp - kini.disp) > Math.max(2 * kini.tpc, buku.disp * 0.005)
      ? catat(`Displacement ${mt(kini.disp)} MT berbeda dari tabel kapal ini di Data Master. Pada draft ${fmt(kini.s, 2)} m, tabelnya menunjukkan sekitar ${mt(buku.disp)} MT.`) : [];
  }
  const lalu = survei.map((x) => ({ x, t: titik(x) })).filter((y) => y.t);
  const beda = lalu.filter((y) => !cocok(y.t, kini));
  if (!beda.length) return [];
  const waktu = (y) => waktuPendek(y.x.awal.waktu, y.x.tz);
  const sama = lalu.filter((y) => cocok(y.t, kini));
  const dukung = (y) => lalu.filter((z) => z !== y && cocok(z.t, y.t)).length; // survei lama lain yang sejalan dengan y
  const y = beda.sort((a, b) => dukung(b) - dukung(a))[0];
  const kosong = parseNum(d.kapal.lightship); const mungkin = (t, disp) => dispMungkin(disp, t.tpc, t.s, kosong);
  const [iniBila, ituBila] = [perkiraan(y.t, kini), perkiraan(kini, y.t)]; const [iniSeharusnya, ituSeharusnya] = [mt(iniBila), mt(ituBila)];
  if (sama.length > dukung(y)) return [{ l: 3, k: [], p: `Displacement sekarang sejalan dengan survei kapal ini yang lain, tetapi tidak dengan survei ${waktu(y)}. Kemungkinan survei lama itu yang keliru: displacement-nya ${mt(y.t.disp)} MT, seharusnya sekitar ${ituSeharusnya} MT.` }];
  const awal = `Displacement ${mt(kini.disp)} MT tidak sejalan dengan survei ${waktu(y)}.`;
  if (dukung(y) > sama.length) return catat(`Displacement ${mt(kini.disp)} MT tidak sejalan dengan ${dukung(y) + 1} survei kapal ini yang tersimpan. Dari survei ${waktu(y)}, seharusnya sekitar ${iniSeharusnya} MT. Periksa lagi baris tabelnya.`);
  if (!mungkin(kini, iniBila) && !mungkin(y.t, ituBila)) return catat(`${awal} Periksa lagi draft, displacement, dan TPC-nya.`);
  if (!mungkin(y.t, ituBila)) return catat(`${awal} Displacement sekarang seharusnya sekitar ${iniSeharusnya} MT.`);
  return catat(`${awal} Bila survei itu benar, displacement sekarang seharusnya sekitar ${iniSeharusnya} MT. Bila angka sekarang benar, displacement survei itu seharusnya sekitar ${ituSeharusnya} MT.`);
}
