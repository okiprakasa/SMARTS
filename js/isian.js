// Isian kalkulator Sounding: bentuk awalnya, draf di perangkat, masukan untuk calc.js, dan asal angka tabel kalibrasi.
import { koreksiDensity } from './bantuan.js';
import { hitung } from './calc.js';
import { angkaSama } from './samakan.js';
import { bacaTabel, barisKolom, kolomBarisLama } from './tabel.js';
import { debounce, esc, fmt, fmtRaw, isNum, nowLocalIso, pangkatDari, parseNum } from './util.js';
import { byId, S, tzDefault } from './inti.js';
import { opt, toast } from './lembar.js';
import { renderHitung } from './muat.js';
import { samaNama } from './dokumen.js';

export const CALC_KEY = 'calcDraft';

export function newCalc(keep = {}) {
  return {
    metode: 'interpolasi', t: ['', '', ''], s: ['', '', ''],
    suhuKalibrasi: '', tinggiMeja: '', muai: '', v1: '', v2: '', vFraksi: '', density: '',
    densAsal: 'cairan', rhoLab: '', suhuLab: '', koefDens: '0,00068', // 'lab': density dihitung dari suhu lain
    ukur: 'tinggi', ullageAcuan: '', airBebas: '', cairan: 'umum', vcf: '', bsw: '', udara: false, // ullage, air di dasar tangki, dan minyak bumi
    objek: 'darat', koreksiTrim: '', namaKapal: '', isiTangki: '', // objek 'kapal': tangki ballast/bahan bakar/muatan kapal
    tangkiId: '', noTangki: '', lokasi: '', waktu: nowLocalIso(), tz: tzDefault(),
    pegawaiId: S.settings.profilId || '', penggunaJasaId: '', cuaca: '', catatan: '',
    ...keep,
  };
}

export const saveDraft = debounce(() => {
  try { localStorage.setItem(CALC_KEY, JSON.stringify({ calc: S.calc, editId: S.editId })); } catch { /* penuh */ }
}, 250);

export function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(CALC_KEY));
    if (d?.calc) { S.editId = d.editId || null; return { ...newCalc(), ...d.calc }; }
  } catch { /* abaikan */ }
  return null;
}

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

export function isiDariTangki(id, { baru = false } = {}) {
  const t = byId(S.tangki, id);
  // tinggi acuan dan air di dasar milik tangki sebelumnya; tangki yang baru dibuat dari isian ini tetap memakainya
  if (id !== S.calc.tangkiId && !(baru && !S.calc.tangkiId)) Object.assign(S.calc, { ullageAcuan: '', airBebas: '' });
  lepasTabelTangki(S.calc, id);
  S.calc.tangkiId = id;
  if (t) {
    Object.assign(S.calc, {
      suhuKalibrasi: t.suhuKalibrasi ?? '', tinggiMeja: t.tinggiMeja ?? '', muai: t.muai ?? '',
      noTangki: t.nomor, lokasi: t.lokasi || S.calc.lokasi, metode: t.metode || S.calc.metode,
    });
    const pj = S.penggunaJasa.find((p) => p.perusahaanId === t.perusahaanId);
    if (pj && byId(S.penggunaJasa, S.calc.penggunaJasaId)?.perusahaanId !== t.perusahaanId) S.calc.penggunaJasaId = pj.id;
    saveDraft();
    renderHitung();
    toast(`Data tangki ${t.nomor} dimuat`, 'ok');
  } else { saveDraft(); renderHitung(); } // tinggi acuan dan air bebas sudah dikosongkan: layar harus ikut
}

/** Nama saja agar pilihan muat satu baris; jabatan ditampilkan di bawah kolom (infoPJ). Jabatan disertakan bila namanya kembar. */
export const namaPJ = (u) => (S.penggunaJasa.some((x) => x.id !== u.id && x.perusahaanId === u.perusahaanId && samaNama(x.nama, u.nama)) ? `${u.nama} (${u.jabatan || '-'})` : u.nama);

export function infoPJ(id) {
  const u = byId(S.penggunaJasa, id);
  return u ? [u.jabatan, byId(S.perusahaan, u.perusahaanId)?.nama].filter(Boolean).join(' · ') : '';
}

export function opsiPenggunaJasa(sel, kecuali = null) {
  const groups = S.perusahaan.map((p) => {
    const list = S.penggunaJasa.filter((u) => u.perusahaanId === p.id);
    if (!list.length) return '';
    return `<optgroup label="${esc(p.nama)}">${list.map((u) => {
      const sama = kecuali && (u.id === kecuali.id || samaNama(u.nama, kecuali.nama));
      return sama
        ? `<option value="${esc(u.id)}" disabled>${esc(u.nama)} (sudah saksi 1)</option>`
        : opt(u.id, namaPJ(u), sel);
    }).join('')}</optgroup>`;
  }).join('');
  return groups;
}

export const ISI_KAPAL = ['Air ballast', 'Bahan bakar', 'Muatan'];

export function ambilForm(f) {
  const o = {};
  for (const el of f.elements) {
    if (!el.name) continue;
    if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else if (el.type === 'checkbox') o[el.name] = el.checked ? 'on' : '';
    else o[el.name] = el.value.trim();
  }
  return o;
}

export const snapPegawai = (p) => p && ({
  id: p.id, nama: p.nama, nip: p.nip, gol: p.gol, pangkat: pangkatDari(p.gol), jabatan: p.jabatan, kantorId: p.kantorId,
});

export const snapKantor = (k) => k && ({ id: k.id, kota: k.kota, kantor: k.kantor, kanwil: k.kanwil });
