// Isian kalkulator Sounding yang menyangkut hitungan: masukan untuk calc.js, hasil terakhir, dan asal angka tabel kalibrasi.
// Dimuat bersama Kalkulator; jangan diimpor modul yang dimuat di awal.
import { koreksiDensity } from './bantuan.js';
import { hitung } from './calc.js';
import { angkaSama } from './samakan.js';
import { bacaTabel, barisKolom, kolomBarisLama, volumeAir } from './tabel.js';
import { fmt, fmtRaw, isNum, parseNum } from './util.js';
import { byId, S } from './inti.js';
import { toast } from './lembar.js';
import { renderHitung } from './muat.js';
import { atapDariTangki, saveDraft } from './isian.js';

/** Bacaan suhu yang minus, misalnya '02' untuk atas dan bawah. Kosong bila tidak ada. */
export const suhuMinus = (c) => c.s.map((v, i) => (parseNum(v) < 0 ? i : '')).join('');
/** c.suhuMinus = bacaan yang sudah dipastikan petugas. Bacaan lain ikut minus: harus dipastikan lagi. */
export const suhuMinusPasti = (c) => suhuMinus(c) !== '' && c.suhuMinus === suhuMinus(c);

export function calcInput(c, opts = S.settings.opts) {
  const i = {
    metode: c.metode,
    tinggi: c.t.map(parseNum), suhu: c.s.map(parseNum),
    suhuKalibrasi: parseNum(c.suhuKalibrasi), tinggiMeja: parseNum(c.tinggiMeja), muai: parseNum(c.muai),
    v1: parseNum(c.v1), v2: parseNum(c.v2), vFraksi: parseNum(c.vFraksi), density: parseNum(c.density),
  };
  // hanya ditulis untuk kapal, agar data & sidik QR tangki darat yang lama tidak berubah
  if (c.objek === 'kapal') Object.assign(i, { objek: 'kapal', suhuKalibrasi: NaN, tinggiMeja: NaN, muai: NaN, koreksiTrim: parseNum(c.koreksiTrim) });
  // isian tambahan juga hanya ditulis bila dipakai
  if (c.ukur === 'ullage') i.ullageAcuan = parseNum(c.ullageAcuan);
  if (String(c.airBebas ?? '').trim()) i.airBebas = parseNum(c.airBebas);
  if (suhuMinusPasti(c)) i.suhuMinus = true;
  const acuan = c.atapTabel === 'sudah'; const terisi = (v) => String(v ?? '').trim() !== '';
  if (c.objek !== 'kapal' && (terisi(c.atapBerat) || (acuan && terisi(c.atapAcuan)))) Object.assign(i, { atapBerat: parseNum(c.atapBerat), ...(acuan ? { atapAcuan: parseNum(c.atapAcuan) } : {}) });
  if (c.cairan === 'minyak') { Object.assign(i, { vcf: parseNum(c.vcf), udara: !!c.udara }); if (String(c.bsw).trim()) i.bsw = parseNum(c.bsw); return i; }
  // density dari suhu lain dikoreksi ke suhu cairan rata-rata yang dipakai perhitungan
  if (c.densAsal === 'lab') i.density = koreksiDensity(parseNum(c.rhoLab), parseNum(c.suhuLab), hitung(i, opts).suhuRata, parseNum(c.koefDens));
  return i;
}

/** Koreksi trim/list boleh kosong (dianggap 0), tetapi bila diisi harus angka. */
export const trimKeliru = (c) => c.objek === 'kapal' && String(c.koreksiTrim).trim() !== '' && !isNum(parseNum(c.koreksiTrim));
/** Hasil hitung terakhir di kalkulator; diisi hitung-hasil.js setiap kali isiannya berubah. */
export let lastCalc = null;
export const catatHasil = (r) => { lastCalc = r; };

export const KOLOM_TABEL = ['v1', 'v2', 'vFraksi'];

/** Catat baris tabel yang sedang ditunjuk sebagai asal angka di kolom k, supaya ketahuan bila tinggi cairannya pindah baris. */
export function catatBaris(c, k, tb = lastCalc?.tabel) {
  c.baris = gantiBaris(c.baris, k, String(c[k] ?? '').trim() ? barisKolom(tb)[k] : undefined);
}

/** Salinan catatan baris dengan asal kolom k diganti; catatan tangki asalnya dihapus. */
export function gantiBaris(baris, k, mm) {
  const { [k]: _, tangki, ...lain } = baris || {};
  const { [k]: __, ...sisa } = tangki || {};
  return { ...lain, ...(mm === undefined ? {} : { [k]: mm }), ...(Object.keys(sisa).length ? { tangki: sisa } : {}) };
}

/**
 * Tangki diganti ke id: angka yang terisi dari tabel tangki sebelumnya dikosongkan. Angka ketikan dibiarkan, tetapi tangki asalnya
 * dicatat supaya ditandai. Yang diketik sebelum ada tangki terpilih dianggap milik tangki yang baru dipilih.
 * Pilihan dikosongkan (id ''): isian masih milik tangki tadi, jadi hanya dicatat.
 */
function lepasTabelTangki(c, id) {
  if (id === c.tangkiId) return;
  const tadi = c.tangkiId && { id: c.tangkiId, nomor: byId(S.tangki, c.tangkiId)?.nomor || c.noTangki };
  const otomatis = {};
  for (const k of KOLOM_TABEL) {
    const asal = String(c[k] ?? '').trim() && (c.baris?.tangki?.[k] || (tadi && { ...tadi, ...(c.otomatis?.[k] ? { oto: true } : {}) }));
    if (!asal) continue;
    const mm = c.baris?.[k];
    if (asal.id === id) { c.baris = gantiBaris(c.baris, k, mm); if (asal.oto) otomatis[k] = true; } // kembali ke tangki asalnya
    else if (id && asal.oto) { c[k] = ''; c.baris = gantiBaris(c.baris, k); } else c.baris = { ...c.baris, tangki: { ...c.baris?.tangki, [k]: asal } };
  }
  c.otomatis = otomatis;
}

/** Angka yang asal barisnya belum tercatat (isian lama, data contoh, atau diketik sebelum tinggi cairan) dianggap dari baris sekarang. */
export function lengkapiBaris(c) {
  const kini = barisKolom(lastCalc?.tabel);
  for (const k of KOLOM_TABEL) if (c.baris?.[k] === undefined && kini[k] !== undefined && String(c[k] ?? '').trim()) c.baris = { ...c.baris, [k]: kini[k] };
}

/** Kolom yang angkanya masih dari baris atau tangki lama; yang nilainya sama dengan tabel tersimpan tangki tidak ditandai. */
export function tandaBaris(c, tb) {
  const lama = kolomBarisLama(c, tb);
  const t = lama.length && !c.contoh && byId(S.tangki, c.tangkiId);
  if (!t) return lama;
  const cm = bacaTabel(t.tabel); const f = bacaTabel(t.fraksi);
  return lama.filter(({ k, kini }) => !angkaSama(k === 'vFraksi' ? f.get(kini) : cm.get(Math.round(kini / 10)), c[k]));
}

export const teksBaris = (k, mm) => (k === 'vFraksi' ? fmtRaw(mm) : fmt(mm / 1000, 2));

/** Angka untuk kolom isian (koma desimal, tanpa pemisah ribuan). */
export const angkaIsian = (v) => String(+v.toFixed(3)).replace('.', ',');

/**
 * Isi V1/V2/fraksi dari tabel kalibrasi tangki terpilih. Hanya kolom yang kosong atau yang sebelumnya diisi otomatis;
 * angka yang diketik petugas tidak pernah ditimpa. Mengembalikan true bila ada yang berubah.
 */
export function isiDariTabel(c, tb) {
  const t = !c.contoh && byId(S.tangki, c.tangkiId);
  c.otomatis ||= {};
  if (!t || (!t.tabel && !t.fraksi)) { if (Object.keys(c.otomatis).length) c.otomatis = {}; return false; }
  const m = bacaTabel(t.tabel); const f = bacaTabel(t.fraksi);
  const k = tb ? Math.round(tb.cmMm / 10) : null;
  const mau = { v1: tb ? m.get(k) : undefined, v2: tb ? m.get(k + 1) : undefined, vFraksi: tb && Number.isInteger(tb.sisaMm) && tb.sisaMm > 0 ? f.get(tb.sisaMm) : undefined };
  let ubah = false;
  for (const key of ['v1', 'v2', 'vFraksi']) {
    const kini = String(c[key] ?? '').trim();
    if (kini && !c.otomatis[key]) continue;
    const baru = mau[key] !== undefined ? angkaIsian(mau[key]) : '';
    if (baru !== kini) {
      c[key] = baru; ubah = true;
      const inp = document.getElementById(`f-${key}`);
      if (inp && document.activeElement !== inp) { inp.value = baru; inp.classList.remove('invalid'); }
    }
    if (baru) c.otomatis[key] = true; else delete c.otomatis[key];
    if (baru) catatBaris(c, key, tb);
  }
  return ubah;
}

/** Tinggi air di dasar tangki darat sudah diketik. */
export const adaAir = (c) => c.objek !== 'kapal' && parseNum(c.airTinggi) > 0;
/** Air di dasar tangki darat dari tinggi yang diketik (mm): letak barisnya dan volumenya menurut tabel tersimpan; null bila tingginya tidak dipakai. */
export const airDariTabel = (c) => (c.objek === 'kapal' ? null
  : volumeAir(bacaTabel(!c.contoh && byId(S.tangki, c.tangkiId)?.tabel), parseNum(c.airTinggi), parseNum(c.tinggiMeja)));
/** Isi Volume Air Bebas dari tinggi airnya. Angka yang diketik petugas tidak ditimpa; yang terisi otomatis dikosongkan bila tidak ada barisnya. */
export function isiAirBebas(c) {
  const kini = String(c.airBebas ?? '').trim();
  if (kini && !c.airOto) return false;
  if (c.contoh || !byId(S.tangki, c.tangkiId)?.tabel) { c.airOto = false; return false; } // tangki atau tabelnya sudah dihapus: angka yang tersimpan dibiarkan
  const v = airDariTabel(c)?.liter; const baru = isNum(v) ? angkaIsian(v) : '';
  c.airOto = !!baru;
  if (baru === kini) return false;
  c.airBebas = baru;
  const inp = document.getElementById('f-airBebas');
  if (inp && document.activeElement !== inp) { inp.value = baru; inp.classList.remove('invalid'); }
  return true;
}

export function isiDariTangki(id, { baru = false } = {}) {
  const t = byId(S.tangki, id);
  // tinggi acuan, air di dasar, dan berat atap milik tangki sebelumnya; tangki yang baru dibuat dari isian ini tetap memakainya
  if (id !== S.calc.tangkiId && !(baru && !S.calc.tangkiId)) Object.assign(S.calc, { ullageAcuan: '', airBebas: '', airTinggi: '', airOto: false, atapBerat: '', atapTabel: '', atapAcuan: '' });
  // begitu juga lokasinya: tangki tanpa lokasi tidak boleh mewarisi lokasi tangki sebelumnya, karena ikut tersimpan ke Data Master
  const lokasi = t?.lokasi || (id === S.calc.tangkiId || (baru && !S.calc.tangkiId) ? S.calc.lokasi : '');
  lepasTabelTangki(S.calc, id);
  S.calc.tangkiId = id;
  if (t) {
    Object.assign(S.calc, {
      suhuKalibrasi: t.suhuKalibrasi ?? '', tinggiMeja: t.tinggiMeja ?? '', muai: t.muai ?? '', ...atapDariTangki(t),
      noTangki: t.nomor, lokasi, metode: t.metode || S.calc.metode,
    });
    const pj = S.penggunaJasa.find((p) => p.perusahaanId === t.perusahaanId);
    if (pj && byId(S.penggunaJasa, S.calc.penggunaJasaId)?.perusahaanId !== t.perusahaanId) S.calc.penggunaJasaId = pj.id;
    saveDraft();
    renderHitung();
    toast(`Data tangki ${t.nomor} dimuat`, 'ok');
  } else { saveDraft(); renderHitung(); } // tinggi acuan dan air bebas sudah dikosongkan: layar harus ikut
}
