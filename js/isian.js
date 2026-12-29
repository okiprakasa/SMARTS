// Isian kalkulator Sounding: bentuk awalnya, draf di perangkat, dan pilihan orangnya. Bagian yang menghitung ada di isian-hitung.js,
// supaya rumus dan pembaca tabel tidak ikut diunduh untuk layar Masuk.
import { debounce, esc, nowLocalIso, pangkatDari } from './util.js';
import { byId, S, tzDefault } from './inti.js';
import { opt } from './lembar.js';
import { samaNama } from './dokumen.js';

export const CALC_KEY = 'calcDraft';

export function newCalc(keep = {}) {
  return {
    metode: 'interpolasi', t: ['', '', ''], s: ['', '', ''],
    suhuKalibrasi: '', tinggiMeja: '', muai: '', v1: '', v2: '', vFraksi: '', density: '',
    densAsal: 'cairan', rhoLab: '', suhuLab: '', koefDens: '0,00068', // 'lab': density dihitung dari suhu lain
    ukur: 'tinggi', ullageAcuan: '', airBebas: '', airTinggi: '', airOto: false, cairan: 'umum', vcf: '', bsw: '', udara: false, // ullage, air di dasar tangki, dan minyak bumi
    atapBerat: '', atapTabel: '', atapAcuan: '', // tangki beratap apung; atapTabel 'sudah': tabelnya sudah memuat koreksi atap pada atapAcuan
    objek: 'darat', koreksiTrim: '', namaKapal: '', isiTangki: '', // objek 'kapal': tangki ballast/bahan bakar/muatan kapal
    tangkiId: '', noTangki: '', lokasi: '', waktu: nowLocalIso(), tz: tzDefault(),
    pegawaiId: S.settings.profilId || '', penggunaJasaId: '', cuaca: '', catatan: '',
    ...keep,
  };
}

const isiAda = (v) => String(v ?? '').trim() !== '';
/** Data atap apung dari tangki tersimpan ke isian Kalkulator, dan sebaliknya. Density acuan terisi = tabelnya sudah memuat koreksi atap. */
export const atapDariTangki = (t) => ({ atapBerat: t.atapBerat ?? '', atapTabel: isiAda(t.atapAcuan) ? 'sudah' : '', atapAcuan: t.atapAcuan ?? '' });
export const atapKeTangki = (c) => (isiAda(c.atapBerat) ? { atapBerat: c.atapBerat, atapAcuan: c.atapTabel === 'sudah' ? c.atapAcuan : '' } : {});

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
