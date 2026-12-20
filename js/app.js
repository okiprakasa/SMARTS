// SMARTS (Sounding Mobile Apps Report & Sampling) PWA — antarmuka utama.
import { db, mintaPersisten, STORES, setPencatat } from './db.js';
import { KANTOR_AWAL, DEFAULT_SETTINGS, SEED_VERSI, gabungKantor, namaUnit } from './seed.js';
import { svgTangki, panelTabel, tandaViz, catatanViz, vizAwalAkhir } from './viz.js';
import { htmlPanduan, pasangPanduan } from './panduan.js';
import { pasangAsisten } from './asisten.js';
import { pasangPembacaAngka } from './angka.js';
import { bacaTabel, ringkasTabel, barisDariSounding, pelajari } from './tabel.js';
import { bukaTabelTangki } from './tabel-ui.js';
import { bukaIstilah, htmlTerkait, htmlIstilah, pasangIstilah, tandaiIstilah } from './istilah.js';
import { pasangLatihan } from './latihan.js';
import { htmlAbjad, pasangAbjad } from './abjad.js';
import { htmlPeraturan } from './peraturan.js';
import { aturPil, pasangKembali, sinkronKembali, pasangGeser, transisi } from './gerak.js';
import { htmlKetentuan, htmlPrivasi, htmlDisclaimer, VERSI_KEBIJAKAN, EMAIL_MASUKAN } from './kebijakan.js';
import { buatIdentitas, perbaikanProfil } from './identitas.js';
import { RIWAYAT } from './riwayat.js';
import * as biometrik from './biometrik.js';
import { BAHASA, bahasa, setBahasa, siapkanBahasa, tr } from './bahasa.js';
import * as sync from './sync.js';
import { CONTOH, BANTUAN, PERIKSA, koreksiDensity, tampakRibuan, cariPasangan } from './bantuan.js';
import { PANJANG_PIN, buatPin, cekPinBaru, periksaPin, lupakanSalah } from './pin.js';
import { cekPassword, syaratSandi } from './sandi.js';
import { hitung, hasilPasangan, totalHasil } from './calc.js';
import { pdfLaporanHitung, pdfLaporanBa, namaFile, namaBa } from './reports.js';
import { htmlRincianBulat, PENGANTAR_BULAT } from './pembulatan.js';
import { jsonLaporan, jsonBa, sidik, kodeAcak, kodeTampil, tautanVerifikasi } from './tautan.js';
import {
  parseNum, fmt, fmtRaw, kgm, esc, uid, round, isNum, debounce, titleCase,
  namaCase, waktuPendek, tglPanjang, nowLocalIso, todayIso, detectTz, parseLocal,
  GOLONGAN, pangkatDari, cekNip, nipSpasi, cekNpwp, formatNpwp,
} from './util.js';

export const APP_VERSION = '3.10.0';

// ------------------------------------------------------------------ ikon
const svg = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  kartuId: svg('<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.5 1.8-2.3 3.2-2.3s2.6.8 3.2 2.3M14.5 10h4M14.5 13.5h3"/>'),
  bintang: svg('<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>'),
  peta: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  koin: svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.2h3.7a1.8 1.8 0 0 1 0 3.6H10.6a1.8 1.8 0 0 0 0 3.6h3.9M12 7.5v1.7M12 16.4v1.6"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  pdf: svg('<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><path d="M9 12.5h6M9 16.5h3.5"/>'),
  edit: svg('<path d="M4 20l1-4.5L15.8 4.7a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="M13.5 7l3.5 3.5"/>'),
  keluar: svg('<path d="M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>'),
  trash: svg('<path d="M4 6.5h16M9 6.5V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M6 6.5l.8 12.1A2.5 2.5 0 0 0 9.3 21h5.4a2.5 2.5 0 0 0 2.5-2.4L18 6.5M10 11v5.5M14 11v5.5"/>'),
  copy: svg('<rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 5.5a2 2 0 0 0-2-2h-7a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  segar: svg('<path d="M20 11.5A8 8 0 0 0 5.6 7.2L4 9"/><path d="M4 4.5V9h4.5"/><path d="M4 12.5a8 8 0 0 0 14.4 4.3L20 15"/><path d="M20 19.5V15h-4.5"/>'),
  reset: svg('<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5"/><path d="M4 4v4.5h4.5"/>'),
  share: svg('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>'),
  download: svg('<path d="M12 3.5V15M7 10.5l5 5 5-5M4.5 20.5h15"/>'),
  eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  save: svg('<path d="M6 3.5h9.5l5 5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5z"/><path d="M8 3.5V8h6M7.5 20.5V15A1.5 1.5 0 0 1 9 13.5h6a1.5 1.5 0 0 1 1.5 1.5v5.5"/>'),
  doc: svg('<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/>'),
  tank: svg('<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  chevron: svg('<path d="M9 6l6 6-6 6"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.7v.4M12 17v.5"/>'),
  phone: svg('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'),
  book: svg('<path d="M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13c-3.5 0-6.5.5-8.5 2zM12 6.5v13"/>'),
  docPlus: svg('<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19"/><path d="M12 11.5v6M9 14.5h6"/>'),
  upload: svg('<path d="M12 15.5V4M7 8.5l5-5 5 5M4.5 20.5h15"/>'),
  warn: svg('<path d="M10.3 4.5L2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.5a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/>'),
  check: svg('<path d="M9 4.5H7.5A2.5 2.5 0 0 0 5 7v11.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V7a2.5 2.5 0 0 0-2.5-2.5H15"/><rect x="9" y="3" width="6" height="3.5" rx="1.2"/><path d="M9 13.5l2.2 2.2 4-4.2"/>'),
  table: svg('<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M3.5 14.75h17M10 9.5V20"/>'),
  globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5s1.2-6.2 3.6-8.5z"/>'),
  sidik: svg('<path d="M7.5 5.2A8 8 0 0 1 20 11.5v1M4 9a8 8 0 0 1 1.6-2.4M4 13.5v-1.8"/><path d="M8 18.5c.9-1.6 1.3-3.6 1.3-6a2.7 2.7 0 0 1 5.4 0c0 3-.5 5.6-1.6 7.8"/><path d="M12 12.5c0 3.4-.8 6.2-2.3 8.3M17.6 15.5c-.2 1.7-.6 3.3-1.2 4.7M5.2 17c.8-1.3 1.1-2.8 1.1-4.5"/>'),
  perisai: svg('<path d="M12 3l7.5 2.8v5.7c0 4.5-3.1 7.9-7.5 9.5-4.4-1.6-7.5-5-7.5-9.5V5.8z"/><path d="M8.8 12l2.3 2.3 4.2-4.4"/>'),
  pesan: svg('<path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-6.5L6 20v-4h0a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M8.5 8.5h7M8.5 11.5h4.5"/>'),
  riwayat: svg('<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 2"/>'),
  awanCek: svg('<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18.5z"/><path d="M9.5 14l1.8 1.8 3.4-3.5"/>'),
  luring: svg('<path d="M2.5 8.5a15 15 0 0 1 3.8-2.4M10 5.1a15 15 0 0 1 11.5 3.4M5.5 12a10 10 0 0 1 3.2-1.9M15.8 10.3A10 10 0 0 1 18.5 12M8.8 15.6a5 5 0 0 1 6.4 0M12 19h.01M3.5 3.5l17 17"/>'),
  awan: svg('<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18.5z"/><path d="M12 11v3.5M12 17h.01"/>'),
  matahari: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
  bulan: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  orang: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>'),
  jam: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  kalender: svg('<rect x="4" y="5" width="16" height="15.5" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>'),
  suhu: svg('<path d="M14 13.5V6a2.5 2.5 0 0 0-5 0v7.5a4.5 4.5 0 1 0 5 0z"/><path d="M11.5 10v6"/>'),
  tinggi: svg('<path d="M12 4v16M8.5 7.5L12 4l3.5 3.5M8.5 16.5L12 20l3.5-3.5"/>'),
  kapal: svg('<path d="M4 14.5h16l-2 4.5H6zM7 14.5V9h7l3 5.5M10 9V5.5"/>'),
  kotak: svg('<path d="M12 3l8 4.3v9.4L12 21l-8-4.3V7.3z"/><path d="M4 7.3l8 4.4 8-4.4M12 11.7V21"/>'),
  lencana: svg('<rect x="4" y="6" width="16" height="14.500" rx="3"/><path d="M10 6V3.500h4V6M14.500 11.500H17M14.500 15H17"/><circle cx="9.200" cy="11.800" r="1.800"/><path d="M6.500 17a2.800 2.800 0 0 1 5.400 0"/>'),
  gedung: svg('<path d="M4 20.5h16M5.5 20.500V10M18.500 20.500V10M9.800 20.500V10M14.200 20.500V10M3.500 10L12 4l8.500 6z"/>'),
  centang: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  flask: svg('<path d="M9 3h6M10 3v6.5L4.9 18a2 2 0 0 0 1.7 3h10.8a2 2 0 0 0 1.7-3L14 9.5V3M7.6 14.5h8.8"/>'),
};

// ------------------------------------------------------------------ state
const S = {
  settings: { ...DEFAULT_SETTINGS },
  kantor: [], pegawai: [], perusahaan: [], penggunaJasa: [], tangki: [], sounding: [], laporan: [],
  tab: 'hitung', dataTab: 'sounding', masterTab: 'pegawai', panduanTab: 'panduan', q: '', qMaster: '',
  calc: null, editId: null, view: null, lap: null, installEvt: null, bukaManual: {}, bulatBuka: false,
};
// Jenis Barang disimpan di setelan tersinkron (daftarnya kecil); dibaca seperti data master lain lewat S.jenisBarang.
Object.defineProperty(S, 'jenisBarang', { get: () => [...((!umum() && S.settings?.jenisBarang) || [])].sort((a, b) => a.nama.localeCompare(b.nama)) });
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const main = () => $('#main');
const byId = (list, id) => list.find((x) => x.id === id);

/** Akun Umum (email selain @kemenkeu.go.id): hanya kalkulator & panduan, tanpa data & laporan. Server menegakkan hal yang sama (firestore.rules). */
const umum = () => !!S.akun?.umum;
const KV_UMUM = 'akunUmum'; // jenis akun terakhir, untuk membuka aplikasi saat offline

async function loadAll() {
  for (const s of STORES) S[s] = umum() && s !== 'kantor' ? [] : await db.all(s);
  S.pinBa = (!umum() && await db.kvGet('pinBa')) || null;
  S.bio = (!umum() && await db.kvGet('biometrik')) || null; // sidik jari / Face ID di perangkat ini
  S.kantor = gabungKantor(S.kantor);
  if (!umum()) await terapkanIdentitas();
  S.sounding.sort((a, b) => (b.waktu || '').localeCompare(a.waktu || '') || b.updatedAt - a.updatedAt);
  S.laporan.sort((a, b) => b.updatedAt - a.updatedAt);
  S.pegawai.sort((a, b) => a.nama.localeCompare(b.nama));
  S.perusahaan.sort((a, b) => a.nama.localeCompare(b.nama));
  S.penggunaJasa.sort((a, b) => a.nama.localeCompare(b.nama));
  S.kantor.sort((a, b) => a.kota.localeCompare(b.kota));
  S.tangki.sort((a, b) => a.nomor.localeCompare(b.nomor));
}
/** Nama & NIP pemilik akun selalu mengikuti identitas yang terikat ke emailnya, dari mana pun perubahannya datang. */
async function terapkanIdentitas() {
  S.identitas = (await db.kvGet(KV_IDENTITAS)) || null;
  const rec = perbaikanProfil(S.identitas, S.pegawai);
  if (rec) {
    // sebelum data awal dari server lengkap: tulis lokal saja dengan waktu ubah lama, agar data server yang lebih baru tetap menang
    if (S.akunSiap) await db.put('pegawai', rec); else await db.putLokal('pegawai', { ...rec, _ubah: (rec._ubah || 0) + 1 });
    S.pegawai = await db.all('pegawai');
  }
  if (S.identitas && S.settings.profilId !== S.identitas.id) await saveSettings({ profilId: S.identitas.id });
}
const KV_IDENTITAS = 'identitas';
/** Ikat nama & NIP petugas ini ke akun. Bila akun sudah punya identitas di server, yang di server yang berlaku. */
async function kunciIdentitas(p) {
  const ident = buatIdentitas(p);
  let hasil = ident;
  try {
    const server = await sync.daftarkanIdentitas(ident);
    if (server) hasil = { ...server, terkirim: true };
  } catch (e) { console.warn('identitas', e); } // dikirim lagi saat server menjawab (terimaIdentitas)
  await db.kvSet(KV_IDENTITAS, hasil);
  await loadAll();
}
async function saveSettings(patch) {
  const bersama = Object.keys(patch).some((k) => sync.KUNCI_SETELAN_SINKRON.includes(k));
  S.settings = { ...S.settings, ...patch, ...(bersama ? { _ubahSinkron: Date.now() } : {}) };
  await db.kvSet('settings', S.settings);
  if (bersama) sync.kirimSetelan(S.settings);
}
const profil = () => byId(S.pegawai, S.settings.profilId) || S.pegawai[0];
const kantorProfil = () => byId(S.kantor, profil()?.kantorId) || S.kantor[0];
const tzDefault = () => (!umum() && kantorProfil()?.tz) || detectTz();

// ------------------------------------------------------------------ UI kecil
function toast(msg, type = '', action) {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button data-aksi>${esc(action.label)}</button>` : ''}<button class="toast-x" aria-label="Tutup">${I.x}</button>`;
  const tutup = () => { if (el.classList.contains('pergi')) return; el.classList.add('pergi'); setTimeout(() => el.remove(), 220); };
  el.querySelector('.toast-x').onclick = tutup;
  if (action) el.querySelector('[data-aksi]').onclick = () => { tutup(); action.fn(); };
  $('#toast-root').appendChild(el);
  setTimeout(tutup, action ? 6000 : 2800);
}

function sheet({ title, body, foot = '', onMount }) {
  const root = $('#sheet-root');
  const el = document.createElement('div');
  el.className = 'sheet-backdrop';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sheet-grip"></div>
    <div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Tutup">${I.x}</button></div>
    <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
  root.appendChild(el);
  document.body.style.overflow = 'hidden';
  const close = () => {
    if (!el.isConnected) return;
    lembarPergi(el);
    el.remove();
    if (!root.children.length) {
      document.body.style.overflow = '';
      // pembaruan dari server yang tertahan selama lembar terbuka
      if (S.gambarNanti) { S.gambarNanti = false; setTimeout(() => terapkanRemote(), 0); }
    }
  };
  el.addEventListener('mousedown', (e) => { el._down = e.target; });
  el.addEventListener('click', (e) => {
    if ((e.target === el && el._down === el) || e.target.closest('[data-close]')) close();
  });
  onMount?.(el, close);
  return { el, close };
}

/** Lembar yang ditutup langsung dilepas dari halaman; yang terlihat turun perlahan hanyalah salinannya. */
const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
function lembarPergi(el) {
  if (kurangiGerak.matches || document.hidden || el.classList.contains('tertutup')) return;
  const g = el.cloneNode(true);
  g.classList.add('pergi');
  g.setAttribute('aria-hidden', 'true');
  g.inert = true;
  for (const x of g.querySelectorAll('[id], [name], [for]')) { x.removeAttribute('id'); x.removeAttribute('name'); x.removeAttribute('for'); }
  document.body.appendChild(g);
  g.querySelector('.sheet-body').scrollTop = el.querySelector('.sheet-body').scrollTop;
  setTimeout(() => g.remove(), 200);
}

function confirmBox(msg, { ok = 'Ya', batal = 'Batal', danger = false, title = 'Konfirmasi' } = {}) {
  return new Promise((res) => {
    let done = false;
    const { close } = sheet({
      title,
      body: `<p style="margin:4px 0 8px">${esc(msg)}</p>`,
      foot: `<button class="btn ghost" data-close>${esc(batal)}</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${esc(ok)}</button>`,
      onMount: (el, cl) => {
        el.querySelector('[data-ok]').onclick = () => { done = true; cl(); res(true); };
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); if (!done) res(false); } });
        obs.observe($('#sheet-root'), { childList: true });
      },
    });
    void close;
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const last = $('#sheet-root').lastElementChild;
    if (last && !last.classList.contains('tertutup')) last.querySelector('[data-close]')?.click();
  }
});

const opt = (v, label, sel) => `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(label)}</option>`;
/**
 * Satu pola untuk semua unit: nama daerah dulu, baru jenis kantornya. "Banjarmasin · KPPBC Madya", "Aceh · Kanwil",
 * "Medan · BLBC", "Gresik · Lab BC (Satpel BLBC Surabaya)", "Sorong · PSO", "Jakarta · Direktorat Audit …".
 * Hanya tampilan; kop PDF tetap memakai nama resmi (k.kantor).
 */
const labelKantor = (k) => (k ? namaUnit(k) : '-');
/** Hasil dalam dua baris: MT di atas, KGM di bawah. */
const duaBaris = (mt) => `<b class="mtkgm"><span>${fmt(mt, 3)} MT</span><span>${kgm(mt)} KGM</span></b>`;
/** Cuaca saat sounding (opsional): memengaruhi pembacaan, mis. angin & hujan membuat permukaan cairan bergelombang. */
const CUACA = ['Cerah', 'Berawan', 'Mendung', 'Hujan'];
const MAKS_CATATAN = 200;
const segCuaca = (nilai) => `<div class="seg zona" role="radiogroup" aria-label="Cuaca">${CUACA
  .map((z) => `<label><input type="radio" name="cuaca" value="${z}" ${z === nilai ? 'checked' : ''}><span>${z}</span></label>`).join('')}</div>`;
/** Pilihan zona waktu sebagai tombol sebaris (radio), terbaca oleh ambilForm. */
const segZona = (name, nilai) => `<div class="seg zona" role="radiogroup" aria-label="Zona waktu">${['WIB', 'WITA', 'WIT'].concat(nilai && !['WIB', 'WITA', 'WIT'].includes(nilai) ? [nilai] : [])
  .map((z) => `<label><input type="radio" name="${name}" value="${esc(z)}" ${z === nilai ? 'checked' : ''}><span>${esc(z)}</span></label>`).join('')}</div>`;
/** Kolom kantor: tombol yang membuka daftar berabjad dengan pencarian; nilainya di input tersembunyi (terbaca ambilForm). */
const htmlPilihKantor = (sel) => {
  const k = byId(S.kantor, sel);
  return `<input type="hidden" name="kantorId" value="${k ? esc(k.id) : ''}"><button type="button" class="input pilih-kantor${k ? '' : ' kosong'}" data-kantor>${I.gedung}<span>${k ? esc(labelKantor(k)) : 'Pilih kantor Anda'}</span>${I.chevron}</button>`;
};
function bukaPilihKantor(tombol) {
  const nilai = tombol.parentElement.querySelector('input[name="kantorId"]');
  const semua = S.kantor.map((k) => { const [daerah, ...jenis] = labelKantor(k).split(' · '); return { k, daerah, jenis: jenis.join(' · ') }; })
    .sort((a, b) => a.daerah.localeCompare(b.daerah, 'id', { sensitivity: 'base' }) || a.jenis.localeCompare(b.jenis, 'id'));
  const baris = ({ k, daerah, jenis }) => `<button type="button" class="kt-baris${k.id === nilai.value ? ' dipilih' : ''}" data-id="${esc(k.id)}"><span><b>${esc(daerah)}</b><small>${esc(jenis)}</small></span>${k.id === nilai.value ? I.check : ''}</button>`;
  sheet({
    title: 'Pilih Kantor',
    body: '<div class="cari-tetap"><input class="input search" id="qKt" type="search" autocomplete="off" placeholder="Cari kota, KPPBC, Kanwil, BLBC…"></div><div id="ktIsi"></div>',
    onMount: (el, close) => {
      el.classList.add('sheet-kantor');
      const isi = $('#ktIsi', el);
      const tulis = (q) => {
        const kata = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const cocok = semua.filter((x) => { const t = `${x.daerah} ${x.jenis} ${x.k.kantor} ${x.k.kanwil} ${x.k.lokasiBa || ''} ${x.k.kodeUnit || ''}`.toLowerCase(); return kata.every((w) => t.includes(w)); });
        // nama daerah yang diawali kata pencarian tampil lebih dulu
        if (kata.length) cocok.sort((a, b) => b.daerah.toLowerCase().startsWith(kata[0]) - a.daerah.toLowerCase().startsWith(kata[0]));
        isi.innerHTML = !cocok.length ? '<div class="empty"><p>Tidak ada hasil pencarian.</p></div>'
          : kata.length ? `<div class="abj-baris" data-tetap>${cocok.map(baris).join('')}</div>` : htmlAbjad(cocok, (x) => x.daerah, baris);
        if (!kata.length) pasangAbjad(isi);
      };
      tulis('');
      $('#qKt', el).oninput = (e) => { tulis(e.target.value); $('.sheet-body', el).scrollTop = 0; };
      requestAnimationFrame(() => $('.dipilih', isi)?.scrollIntoView({ block: 'center' }));
      isi.addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]');
        if (!b) return;
        nilai.value = b.dataset.id;
        $('span', tombol).textContent = labelKantor(byId(S.kantor, b.dataset.id));
        tombol.classList.remove('kosong');
        for (const t of ['input', 'change']) nilai.dispatchEvent(new Event(t, { bubbles: true })); // draf ikut tersimpan
        close();
      });
    },
  });
}

function setTopbar(title, sub, actions = '', { tema = true } = {}) {
  $('#title').textContent = title;
  $('#subtitle').textContent = sub;
  // tombol tema di semua halaman: cepat ke terang (silau matahari di atas tangki) atau gelap (sounding malam)
  $('#topbar-actions').innerHTML = actions + (tema ? '<button class="icon-btn" id="btnTema"></button>' : '');
  tombolTema();
  $('#btnTema')?.addEventListener('click', gantiTema);
}
function tombolTema() {
  const b = $('#btnTema');
  if (!b) return;
  const gelap = document.documentElement.dataset.theme === 'dark';
  b.innerHTML = gelap ? I.matahari : I.bulan;
  b.title = gelap ? 'Tampilan terang' : 'Tampilan gelap';
  b.setAttribute('aria-label', b.title);
}
async function gantiTema(e) {
  const gelap = document.documentElement.dataset.theme === 'dark';
  await saveSettings({ theme: gelap ? 'light' : 'dark' });
  await transisi(applyTheme, { gaya: 'tema', asal: e?.currentTarget || $('#btnTema') });
  if (S.tab === 'setelan' && !S.view) $$('#segTheme button').forEach((x) => x.classList.toggle('active', x.dataset.v === S.settings.theme));
}

// ------------------------------------------------------------------ tema
function applyTheme() {
  const t = S.settings.theme;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  tombolTema();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// ------------------------------------------------------------------ navigasi
const urutTab = () => ['hitung', 'data', 'panduan', 'setelan'].filter((t) => t !== 'data' || !umum());
/** arah: 1 = isi baru datang dari kanan, -1 = dari kiri; bila tidak diisi, dihitung dari urutan menu. */
function go(tab, { keepView = false, arah } = {}) {
  if (!urutTab().includes(tab)) { tab = 'hitung'; keepView = false; } // menu Laporan khusus pegawai
  // pindah tab saat mengisi BA: simpan isian terakhir agar bisa dilanjutkan
  if (S.view === 'lap' && !keepView && $('#fLap')) { Object.assign(S.lap, ambilForm($('#fLap'))); tulisDrafLap(true); }
  const geser = arah ?? Math.sign(urutTab().indexOf(tab) - urutTab().indexOf(S.tab));
  S.tab = tab;
  if (!keepView) S.view = null;
  $$('#tabbar button').forEach((b) => { const ya = b.dataset.tab === tab; b.classList.toggle('active', ya); if (ya) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#tabbar').classList.remove('hidden');
  $('#tabbar').classList.toggle('umum', umum());
  $('#tabbar').style.setProperty('--tab', urutTab().indexOf(tab));
  main().classList.remove('with-result', 'ringkas');
  $$('.fab, .resultbar').forEach((e) => e.remove());
  ({ hitung: renderHitung, data: renderData, panduan: renderPanduan, setelan: renderSetelan })[tab]();
  animasiMasuk(main(), geser);
  window.scrollTo({ top: 0, behavior: 'instant' });
  sinkronKembali();
}
$('#tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  if (b.dataset.tab !== S.tab) navigator.vibrate?.(8);
  else if (!S.view) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; } // menu yang sama: cukup kembali ke atas
  go(b.dataset.tab);
});
/** Isi baru masuk dari arah perpindahannya (arah 0: naik perlahan), sehingga terasa bersambung. */
function animasiMasuk(el = main(), arah = 0) {
  el.classList.remove('masuk', 'dari-kanan', 'dari-kiri');
  void el.offsetWidth;
  el.classList.add(arah > 0 ? 'dari-kanan' : arah < 0 ? 'dari-kiri' : 'masuk');
  clearTimeout(el._masuk);
  el._masuk = setTimeout(() => el.classList.remove('masuk', 'dari-kanan', 'dari-kiri'), 400);
  aturPil();
}
/** Pindah pilihan di bilah segmen tanpa menggambar ulang bilahnya: kapsulnya bergeser ke pilihan baru. */
function pilihSeg(seg, btn) {
  const semua = $$('button', seg);
  const arah = Math.sign(semua.indexOf(btn) - semua.findIndex((x) => x.classList.contains('active')));
  semua.forEach((x) => { x.classList.toggle('active', x === btn); if (x.hasAttribute('aria-selected')) x.setAttribute('aria-selected', x === btn); });
  aturPil();
  return arah;
}

// tombol Kembali HP: tutup lembar teratas, keluar dari form, lalu ke Hitung; baru sesudah itu keluar aplikasi
const lembarTerbuka = () => $$('#sheet-root > .sheet-backdrop:not(.tertutup)');
const terkunci = () => document.body.classList.contains('terkunci');
pasangKembali({
  kedalaman: () => lembarTerbuka().length + (S.view ? 1 : 0) + (S.tab !== 'hitung' ? 1 : 0),
  mundur: () => {
    if (terkunci()) return false;
    const atas = lembarTerbuka().pop();
    if (atas) { const x = $('[data-close]', atas); x?.click(); return !atas.isConnected; }
    if (S.view && $('#btnBack')) { $('#btnBack').click(); return true; }
    if (S.tab !== 'hitung') { go('hitung'); return true; }
    return false;
  },
});
new MutationObserver(sinkronKembali).observe($('#sheet-root'), { childList: true });
pasangGeser(main(), {
  boleh: () => !S.view && !$('#tabbar').classList.contains('hidden') && !terkunci() && !$('#sheet-root').children.length,
  tetangga: (arah) => urutTab()[urutTab().indexOf(S.tab) + arah] || null,
  pindah: (tab, arah) => { navigator.vibrate?.(8); go(tab, { arah }); },
});
document.addEventListener('click', (e) => {
  const x = e.target.closest('[data-tutup-alert]');
  if (!x) return;
  x.closest('.alert').remove();
  if (x.dataset.tutupAlert === 'sesi') db.kvSet(KV_PESAN_SESI, true); // tidak muncul lagi sampai masuk dan berakhir lagi
});
document.addEventListener('click', (e) => { const b = e.target.closest('[data-kantor]'); if (b) bukaPilihKantor(b); });
// ------------------------------------------------------------------ pilihan (select)
// Daftar pilihan bawaan HP diganti lembar pilihan seperti Pilih Kantor: baris besar, tanda terpilih, dan kolom cari
// bila pilihannya banyak. <select> aslinya tetap ada (nilai, form, dan event change tidak berubah).
const pilihAsli = (sel) => sel.multiple || sel.size > 1 || sel.disabled || !!sel.closest('[data-pilih-asli]');
function judulPilihan(sel) {
  const f = sel.closest('.field');
  const l = (sel.id && $(`label[for="${CSS.escape(sel.id)}"]`)) || f?.querySelector(':scope > label, :scope > .label');
  return (l?.textContent || sel.getAttribute('aria-label') || 'Pilih').replace(/\s*\*\s*$/, '').trim();
}
function bukaPilihan(sel) {
  if ($('#sheet-root .sheet-pilih')) return;
  const opsi = [...sel.options];
  const kosong = (o) => o.value === '' || /^—.*—$/.test(o.text.trim());
  const baris = (o) => {
    const i = opsi.indexOf(o);
    const dipilih = i === sel.selectedIndex;
    const m = /^(.*?)\s*(\([^()]*\))$/.exec(o.text.trim()); // keterangan dalam kurung jadi baris kecil
    const utama = m && o.disabled ? m[1] : o.text.trim();
    return `<button type="button" class="kt-baris pl-baris${dipilih ? ' dipilih' : ''}${kosong(o) ? ' pl-kosong' : ''}" data-i="${i}"${o.disabled ? ' disabled' : ''}
      role="option" aria-selected="${dipilih}"><span><b>${esc(utama)}</b>${m && o.disabled ? `<small>${esc(m[2].slice(1, -1))}</small>` : ''}</span><i class="pl-tanda" aria-hidden="true">${dipilih ? I.centang : ''}</i></button>`;
  };
  const grup = (daftar) => daftar.map((x) => (x.tagName === 'OPTGROUP'
    ? `<div class="pl-grup">${esc(x.label)}</div>${[...x.children].map(baris).join('')}` : baris(x))).join('');
  const anak = [...sel.children];
  const banyak = opsi.length > 9;
  sheet({
    title: judulPilihan(sel),
    body: `${banyak ? '<div class="cari-tetap"><input class="input search" id="qPilih" type="search" autocomplete="off" placeholder="Cari…"></div>' : ''}<div class="pl-daftar" role="listbox">${grup(anak)}</div>`,
    onMount: (el, close) => {
      el.classList.add('sheet-pilih');
      const isi = $('.pl-daftar', el);
      if (banyak) {
        $('#qPilih', el).oninput = (e) => {
          const kata = e.target.value.trim().toLowerCase();
          $$('.pl-baris', isi).forEach((b) => { b.hidden = !!kata && !b.textContent.toLowerCase().includes(kata); });
          $$('.pl-grup', isi).forEach((g) => { let n = g.nextElementSibling; let ada = false; while (n && !n.classList.contains('pl-grup')) { if (!n.hidden) ada = true; n = n.nextElementSibling; } g.hidden = !ada; });
        };
      }
      requestAnimationFrame(() => $('.dipilih', isi)?.scrollIntoView({ block: 'center' }));
      isi.addEventListener('click', (e) => {
        const b = e.target.closest('[data-i]');
        if (!b || b.disabled) return;
        const i = +b.dataset.i;
        close();
        if (i === sel.selectedIndex) return;
        sel.selectedIndex = i;
        for (const t of ['input', 'change']) sel.dispatchEvent(new Event(t, { bubbles: true }));
      });
    },
  });
}
let sentuhPilih = null;
document.addEventListener('touchstart', (e) => {
  const s = e.target.closest?.('select');
  const t = e.touches[0];
  sentuhPilih = s && !pilihAsli(s) && e.touches.length === 1 ? { s, x: t.clientX, y: t.clientY } : null;
}, { capture: true, passive: true });
document.addEventListener('touchend', (e) => {
  const g = sentuhPilih;
  sentuhPilih = null;
  if (!g) return;
  const t = e.changedTouches[0];
  if (Math.hypot(t.clientX - g.x, t.clientY - g.y) > 10 || e.target.closest?.('select') !== g.s) return; // menggulir, bukan mengetuk
  e.preventDefault(); // daftar bawaan HP tidak terbuka
  g.s.focus({ preventScroll: true });
  g.s.dispatchEvent(new Event('pointerdown', { bubbles: true })); // mis. pramuat bahasa
  bukaPilihan(g.s);
}, { capture: true, passive: false });
document.addEventListener('mousedown', (e) => {
  const s = e.target.closest?.('select');
  if (!s || pilihAsli(s) || e.button !== 0) return;
  e.preventDefault();
  s.focus({ preventScroll: true });
  bukaPilihan(s);
}, true);
document.addEventListener('keydown', (e) => {
  const s = e.target;
  if (s.tagName !== 'SELECT' || pilihAsli(s)) return;
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'F4' || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); bukaPilihan(s); }
}, true);

// Cek Kode Dokumen dibuka dalam bingkai di atas aplikasi: Kembali menutupnya tanpa memuat ulang aplikasi.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="lihat.html"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') return;
  e.preventDefault();
  bukaLihat(a.getAttribute('href'));
});
function bukaLihat(href) {
  const el = document.createElement('div');
  el.className = 'sheet-backdrop lihat-lapis';
  el.innerHTML = `<button type="button" data-close hidden></button><iframe title="Verifikasi Dokumen" src="${esc(href)}"></iframe>`;
  const tutup = () => {
    if (!el.isConnected) return;
    el.remove();
    removeEventListener('message', pesan);
    if (!$('#sheet-root').children.length) document.body.style.overflow = '';
  };
  const pesan = (e) => { if (e.origin === location.origin && e.data === 'smarts:tutupLihat') tutup(); };
  $('[data-close]', el).onclick = tutup;
  addEventListener('message', pesan);
  $('#sheet-root').appendChild(el);
  document.body.style.overflow = 'hidden';
  $('iframe', el).focus();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ist]'); if (b) bukaIstilah(b.dataset.ist, { sheet, toast, salin: salinTeks, ikon: I.copy }); });

// ================================================================== HITUNG
const CALC_KEY = 'calcDraft';
function newCalc(keep = {}) {
  return {
    metode: 'interpolasi', t: ['', '', ''], s: ['', '', ''],
    suhuKalibrasi: '', tinggiMeja: '', muai: '', v1: '', v2: '', vFraksi: '', density: '',
    densAsal: 'cairan', rhoLab: '', suhuLab: '', koefDens: '0,00068', // 'lab': density dihitung dari suhu lain
    tangkiId: '', noTangki: '', lokasi: '', waktu: nowLocalIso(), tz: tzDefault(),
    pegawaiId: S.settings.profilId || '', penggunaJasaId: '', cuaca: '', catatan: '',
    ...keep,
  };
}
const saveDraft = debounce(() => {
  try { localStorage.setItem(CALC_KEY, JSON.stringify({ calc: S.calc, editId: S.editId })); } catch { /* penuh */ }
}, 250);
function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(CALC_KEY));
    if (d?.calc) { S.editId = d.editId || null; return { ...newCalc(), ...d.calc }; }
  } catch { /* abaikan */ }
  return null;
}

function calcInput(c, opts = S.settings.opts) {
  const i = {
    metode: c.metode,
    tinggi: c.t.map(parseNum), suhu: c.s.map(parseNum),
    suhuKalibrasi: parseNum(c.suhuKalibrasi), tinggiMeja: parseNum(c.tinggiMeja), muai: parseNum(c.muai),
    v1: parseNum(c.v1), v2: parseNum(c.v2), vFraksi: parseNum(c.vFraksi), density: parseNum(c.density),
  };
  // density dari suhu lain dikoreksi ke suhu cairan rata-rata yang dipakai perhitungan
  if (c.densAsal === 'lab') i.density = koreksiDensity(parseNum(c.rhoLab), parseNum(c.suhuLab), hitung(i, opts).suhuRata, parseNum(c.koefDens));
  return i;
}

/** Tombol "?" yang membuka penjelasan kolom (isi di js/bantuan.js). */
const tombolBantu = (k) => `<button type="button" class="bantu" data-bantu="${k}" aria-label="Penjelasan ${esc(BANTUAN[k].j)}">?</button>`;

function numField(label, k, val, unit, { ph = '', hint = '', mode = 'decimal', ket = false, baca = false } = {}) {
  const bantu = BANTUAN[k] ? tombolBantu(k) : '';
  return `<div class="field ${bantu ? 'ada-bantu' : ''}"><label for="f-${k}"><span>${label}${ket ? `<small class="lbl-ket" id="ket-${k}"></small>` : ''}</span></label>
    <div class="input-unit"><input id="f-${k}" class="input num" inputmode="${mode}" autocomplete="off" enterkeyhint="next"
      data-k="${k}" value="${esc(val)}" placeholder="${esc(ph)}">${unit ? `<span class="unit">${unit}</span>` : ''}</div>
    ${hint || baca ? `<span class="hint${baca ? ' baca' : ''}" id="hint-${k}">${hint}</span>` : ''}${bantu}</div>`;
}

function renderHitung() {
  const c = S.calc;
  // bilah atas cukup status & tema (sama dengan menu lain) agar judul tidak terpotong; Panduan & Kosongkan ada di baris Tampilan ringkas
  setTopbar(S.editId ? 'Edit Sounding' : 'Kalkulator Sounding', 'Hitung barang curah dalam tangki');
  const tangkiOpts = S.tangki.map((t) => opt(t.id, `${t.nomor} — ${byId(S.perusahaan, t.perusahaanId)?.nama || 'tanpa perusahaan'}`, c.tangkiId)).join('');
  const editing = S.editId ? byId(S.sounding, S.editId) : null;
  main().innerHTML = `
    <div id="installSlot"></div><div id="ingatSlot"></div>
    ${!S.settings.panduanDilihat && !editing ? `<div class="card pd-ajak"><div class="pd-ajak-ic">${I.book}</div><div><b>Baru pertama kali?</b><br><span class="small muted">Pelajari apa itu sounding dan cara mengisi aplikasi ini dalam 3 menit.</span>
      <div class="pd-ajak-btn"><button class="btn sm" id="btnPanduanAjak">Buka Panduan</button><button class="btn sm ghost" id="btnPanduanTutup">Nanti saja</button></div></div></div>` : ''}
    ${editing ? `<div class="banner-edit"><span>Mengedit sounding Tangki ${esc(editing.noTangki)} · ${esc(waktuPendek(editing.waktu, editing.tz))}</span>
      <button class="btn sm ghost" id="btnBatalEdit">Batal</button></div>` : ''}
    ${c.contoh ? `<div class="latihan" role="status"><div><b>Mode latihan</b><p>Angka di bawah adalah contoh dan tidak bisa disimpan. Coba ubah angkanya, atau ketuk <b>?</b> untuk penjelasan kolom.</p></div>
      <button class="btn sm" id="btnContohSelesai">Selesai</button></div>` : ''}
    <div class="alat">
      <button type="button" class="btn sm ghost" id="btnPeriksa">${I.check} Daftar Periksa</button>
      ${c.contoh || editing ? '' : `<button type="button" class="btn sm ghost" id="btnContoh">${I.flask} Isi Data Contoh</button>`}
    </div>
    <div class="atur-ringkas">
      <div class="ringkas-baris"><label class="switch"><span>Tampilan ringkas</span><input type="checkbox" role="switch" id="swRingkas" ${S.settings.kalkRingkas ? 'checked' : ''}><span class="track"></span></label>
        <span class="ringkas-pisah" aria-hidden="true"></span>
        <button type="button" class="icon-btn alat-ik" id="btnHelp" aria-label="Panduan" title="Panduan">${I.help}</button>
        <button type="button" class="icon-btn alat-ik" id="btnReset" aria-label="Kosongkan form" title="Kosongkan form">${I.reset}</button></div>
      <p class="petunjuk">Di semua kotak angka, <b>koma</b> untuk desimal dan <b>titik</b> untuk ribuan. Contoh: <b>12.345,67</b></p>
    </div>

    <div class="card k-dokumen">
      <div class="card-title"><h3><i class="ik">${I.table}</i>Metode Tabel</h3>${tombolBantu('metode')}</div>
      <div class="seg" id="segMetode">
        <button data-m="interpolasi" class="${c.metode === 'interpolasi' ? 'active' : ''}">Interpolasi</button>
        <button data-m="fraksi" class="${c.metode === 'fraksi' ? 'active' : ''}">Fraksi</button>
      </div>
      <p class="tiny muted petunjuk" style="margin:8px 2px 0" id="metodeHint"></p>
    </div>

    <div class="card k-sounding langkah" data-l="1">
      <div class="card-title lk-kepala" role="button" tabindex="0" aria-expanded="true"><h3><i class="ik">${I.check}</i><span class="judul-langkah"><small>Langkah 1 dari 4</small><span>Data Lapangan</span><em class="lk-ringkas" id="lkRingkas1" data-tetap></em></span></h3><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div class="lap">
        <div class="lap-kol">
          <div class="lap-judul">${I.tinggi}Tinggi Cairan${tombolBantu('tinggi')}</div>
          ${numField('Simplo', 't.0', c.t[0], 'mm', { ph: CONTOH.t[0] })}
          ${numField('Duplo', 't.1', c.t[1], 'mm', { ph: CONTOH.t[1] })}
          ${numField('Triplo', 't.2', c.t[2], 'mm', { ph: CONTOH.t[2] })}
          <div class="avg-chip v"><span>Rata-rata</span><b id="avgT">–</b></div>
        </div>
        <div class="lap-kol k-mutu">
          <div class="lap-judul">${I.suhu}Suhu Cairan${tombolBantu('suhu')}</div>
          ${numField('Atas', 's.0', c.s[0], '°C', { ph: CONTOH.s[0] })}
          ${numField('Tengah', 's.1', c.s[1], '°C', { ph: CONTOH.s[1] })}
          ${numField('Bawah', 's.2', c.s[2], '°C', { ph: CONTOH.s[2] })}
          <div class="avg-chip v"><span>Rata-rata</span><b id="avgS">–</b></div>
        </div>
      </div>
    </div>

    <div class="card k-alat langkah" data-l="2">
      <div class="card-title lk-kepala" role="button" tabindex="0" aria-expanded="true"><h3><i class="ik">${I.tank}</i><span class="judul-langkah"><small>Langkah 2 dari 4</small><span>Data Tangki</span><em class="lk-ringkas" id="lkRingkas2" data-tetap></em></span></h3><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      ${S.tangki.length && !c.contoh ? `<div class="field" style="margin-bottom:12px"><label for="selTangki">Isi dari tangki tersimpan</label>
        <select id="selTangki" class="input"><option value="">— Pilih tangki (opsional) —</option>${tangkiOpts}</select></div>` : ''}
      <div class="grid g2 sejajar">
        ${numField('Suhu Kalibrasi', 'suhuKalibrasi', c.suhuKalibrasi, '°C', { ph: CONTOH.suhuKalibrasi, baca: true })}
        ${numField('Tinggi Meja Ukur', 'tinggiMeja', c.tinggiMeja, 'mm', { ph: CONTOH.tinggiMeja, baca: true })}
      </div>
      <div class="grid" style="margin-top:12px">
        ${numField('Koefisien Muai Tangki', 'muai', c.muai, 'per °C', { ph: CONTOH.muai, baca: true })}
      </div>
    </div>

    <div class="card k-barang langkah" data-l="3">
      <div class="card-title lk-kepala" role="button" tabindex="0" aria-expanded="true"><h3><i class="ik">${I.tinggi}</i><span class="judul-langkah"><small>Langkah 3 dari 4</small><span>Data Tabel Kalibrasi</span><em class="lk-ringkas" id="lkRingkas3" data-tetap></em></span></h3><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <details class="viz-lipat" id="vizLipat" ${localStorage.getItem('vizBuka') === '1' ? 'open' : ''}><summary>${I.tinggi}<span>Baris mana yang dibaca di tabel?</span><b class="num" id="vizRingkas" data-tetap></b></summary>
      <div class="viz" id="viz"><div class="viz-tanda" id="vizTanda"></div><div class="viz-pic" id="vizSvg"></div><div class="viz-side" id="vizSide"></div></div>
      <p class="viz-cap petunjuk">${catatanViz}</p></details>
      <div class="grid g2 sejajar">
        ${numField('Tabel Kalibrasi', 'v1', c.v1, 'L', { ph: CONTOH.v1, ket: true, baca: true })}
        <div id="wrapV2">${numField('Tabel Kalibrasi', 'v2', c.v2, 'L', { ph: CONTOH.v2, ket: true, baca: true })}</div>
        <div id="wrapVf">${numField('Tabel Fraksi', 'vFraksi', c.vFraksi, 'L', { ph: CONTOH.vFraksi, ket: true, baca: true })}</div>
      </div>
    </div>

    <div class="card dens k-sampling langkah" data-l="4">
      <div class="card-title lk-kepala" role="button" tabindex="0" aria-expanded="true"><h3><i class="ik">${I.flask}</i><span class="judul-langkah"><small>Langkah 4 dari 4</small><span>Density Cairan</span><em class="lk-ringkas" id="lkRingkas4" data-tetap></em></span></h3>${tombolBantu('density')}<i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <p class="dens-tanya petunjuk" id="densTanya">Density yang Anda punya diukur pada suhu berapa?</p>
      <div class="dens-pilih" id="densPilih" role="radiogroup" aria-labelledby="densTanya">
        <button type="button" role="radio" data-d="cairan"><b>Suhu cairan</b><span id="densSuhu" class="petunjuk"></span></button>
        <button type="button" role="radio" data-d="lab"><b>Suhu lain</b><span class="petunjuk">Misalnya 15 °C dari laboratorium</span></button>
      </div>
      <div id="densCairan">${numField('Density pada suhu cairan', 'density', c.density, 'MT/KL', { ph: CONTOH.density, baca: true }).replace(tombolBantu('density'), '').replace('ada-bantu', '')}</div>
      <div id="densLab">
        <div class="grid g2">
          ${numField('Density laboratorium', 'rhoLab', c.rhoLab, 'MT/KL', { ph: '0,9200' })}
          ${numField('Diukur pada suhu', 'suhuLab', c.suhuLab, '°C', { ph: '15' })}
        </div>
        <details class="help dens-koef" id="koefLipat" ${bukaIkut('koef') ? 'open' : ''}><summary>Perubahan density per °C</summary>
          <p class="dens-jelas">Cairan memuai saat panas, jadi density-nya turun bila suhu naik. Density dari suhu lain dikoreksi ke suhu cairan:</p>
          <p class="dens-rumus"><b>density suhu cairan = density lab − koefisien × (suhu cairan − suhu lab)</b></p>
          ${numField('Koefisien', 'koefDens', c.koefDens, 'per °C', { ph: '0,00068', hint: 'Nilai umum minyak nabati. Ganti bila barangnya lain.' })}</details>
        <div class="dens-alur" id="densAlur" aria-live="polite"></div>
      </div>
      ${S.jenisBarang.some((j) => isNum(parseNum(j.densMin))) ? `<div class="dens-banding" id="densBanding">
        <div class="db-kepala"><b>Bandingkan dengan</b><span class="tiny muted petunjuk">hanya pembanding, tidak mengubah hitungan</span></div>
        <div class="db-pilih" role="radiogroup">${S.jenisBarang.filter((j) => isNum(parseNum(j.densMin))).map((j) => `<button type="button" role="radio" data-j="${j.id}" data-tetap>${esc(j.nama)}</button>`).join('')}</div>
        <div class="db-hasil" id="densBandingHasil" aria-live="polite"></div></div>` : ''}
    </div>

    <div class="card k-mutu">
      <div class="card-title"><h3><i class="ik">${I.doc}</i>Rincian Perhitungan</h3>
        <button class="btn sm ghost" id="btnDetail" aria-expanded="${bukaIkut('detail')}">${bukaIkut('detail') ? 'Sembunyikan' : 'Tampilkan'}</button></div>
      <div id="detailWrap" class="${bukaIkut('detail') ? '' : 'hidden'}"><table class="detail" id="detail"></table></div>
      <div id="alerts"></div>
    </div>

    <div class="card k-dokumen rincian-bulat">
      <div class="card-title"><h3><i class="ik">${I.table}</i>Rincian Pembulatan</h3>
        <button class="btn sm ghost" id="btnBulat" aria-expanded="${!!S.bulatBuka}">${S.bulatBuka ? 'Sembunyikan' : 'Tampilkan'}</button></div>
      <div id="bulatWrap" class="${S.bulatBuka ? '' : 'hidden'}">${PENGANTAR_BULAT}<div id="rincianBulat"></div>
        <p class="tiny muted" style="margin:10px 2px 0">Pilihan pembulatan diubah di Setelan › Aplikasi › Pembulatan. Contoh tiap pilihan juga ada di sana.</p></div>
    </div>
    ${htmlCatatanKeliru('Hasil kalkulator adalah alat bantu. Periksa kembali sebelum dipakai di dokumen resmi.')}`;

  main().classList.add('with-result');
  main().classList.toggle('ringkas', !!S.settings.kalkRingkas);
  $$('.resultbar').forEach((e) => e.remove());
  const bar = document.createElement('div');
  bar.className = 'resultbar';
  bar.innerHTML = `<div class="resultbar-inner">
      <div class="r-main" id="rMain" role="group" aria-label="Hasil akhir"><div class="r-value num" id="rVal">0 KGM</div><div class="r-sub num" id="rSub">0,000 MT</div></div>
      <button class="btn${umum() ? ' hidden' : ''}" id="btnSimpan">${I.save}<span>${S.editId ? 'Perbarui' : 'Simpan'}</span></button></div>`;
  document.body.appendChild(bar);

  // event
  main().oninput = (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const [a, b] = k.split('.');
    // waktu sounding = saat bacaan pertama diketik, bukan saat sounding sebelumnya disimpan
    if (a === 't' && !S.editId && !S.calc.t.some((x) => String(x).trim())) S.calc.waktu = nowLocalIso();
    if (b !== undefined) S.calc[a][+b] = e.target.value; else S.calc[a] = e.target.value;
    if (S.calc.otomatis?.[a]) delete S.calc.otomatis[a]; // diketik sendiri: tidak lagi mengikuti tabel tersimpan
    e.target.classList.toggle('invalid', e.target.value.trim() !== '' && !isNum(parseNum(e.target.value)));
    saveDraft();
    updateCalc();
  };
  main().onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.dataset.k) {
      e.preventDefault();
      const inputs = $$('input[data-k]', main()).filter((x) => !x.disabled && x.offsetParent);
      const i = inputs.indexOf(e.target);
      const lanjut = inputs[i + 1];
      // kolom terakhir di langkah ini: pindah ke kolom kosong berikutnya, langkahnya ikut terbuka
      if (lanjut && lanjut.closest('.langkah') === e.target.closest('.langkah')) lanjut.focus();
      else { const l = kolomBerikut(); if (l) keKolom(l.k); else e.target.blur(); }
    }
  };
  const ketukKepala = (e) => {
    const h = e.target.closest('.lk-kepala');
    if (!h || e.target.closest('.bantu-btn, button')) return;
    const n = +h.closest('.langkah').dataset.l;
    const buka = !langkahTerbuka(n);
    aturLangkah(n, buka);
    if (buka) h.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  $$('.lk-kepala', main()).forEach((h) => {
    h.addEventListener('click', ketukKepala);
    h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ketukKepala(e); } });
  });
  $('#vizLipat').addEventListener('toggle', (e) => localStorage.setItem('vizBuka', e.target.open ? '1' : '0'));
  // semua langkah terbuka (petugas biasa menggulir ke atas untuk mengecek isian tadi);
  // langkah yang diciutkan sendiri tetap ciut selama masih sounding yang sama
  if (S.langkahJejak !== S.editId || !S.langkahTutup) S.langkahTutup = new Set();
  S.langkahJejak = S.editId;
  $$('.langkah', main()).forEach((el) => aturLangkah(+el.dataset.l, !S.langkahTutup.has(+el.dataset.l), false));
  $('#segMetode').onclick = (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b) return;
    S.calc.metode = b.dataset.m;
    pilihSeg($('#segMetode'), b);
    saveDraft();
    updateCalc();
  };
  $('#densPilih').onclick = (e) => {
    const b = e.target.closest('button[data-d]');
    if (!b || b.dataset.d === S.calc.densAsal) return;
    S.calc.densAsal = b.dataset.d;
    saveDraft();
    updateCalc();
    animasiMasuk($(b.dataset.d === 'lab' ? '#densLab' : '#densCairan'), b.dataset.d === 'lab' ? 1 : -1);
  };
  $('#selTangki')?.addEventListener('change', (e) => isiDariTangki(e.target.value));
  $('#densBanding')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-j]');
    if (!b) return;
    S.calc.jenisId = S.calc.jenisId === b.dataset.j ? '' : b.dataset.j; // ketuk lagi untuk melepas
    saveDraft(); updateCalc();
  });
  $('#viz').onclick = (e) => {
    const b = e.target.closest('[data-go]');
    if (b) keKolom(b.dataset.go);
  };
  // Rincian Perhitungan & koefisien density: terbuka, kecuali Tampilan ringkas aktif. Bisa dibuka/tutup sendiri tanpa mengubah sakelar.
  $('#btnDetail').onclick = () => { S.bukaManual.detail = !bukaIkut('detail'); aturBukaIkut(); };
  $('#koefLipat').addEventListener('toggle', (e) => { if (e.target.open !== bukaIkut('koef')) S.bukaManual.koef = e.target.open; });
  // Rincian Pembulatan: tertutup sampai dibuka sendiri
  $('#btnLaporKeliru').onclick = () => bukaMasukan('bug');
  $('#btnBulat').onclick = () => {
    S.bulatBuka = !S.bulatBuka;
    $('#bulatWrap').classList.toggle('hidden', !S.bulatBuka);
    $('#btnBulat').textContent = S.bulatBuka ? 'Sembunyikan' : 'Tampilkan';
    $('#btnBulat').setAttribute('aria-expanded', S.bulatBuka);
    if (S.bulatBuka) tulisRincianBulat();
  };
  $('#btnSimpan').onclick = bukaSimpanSounding;
  $('#rMain').onclick = () => { const l = kolomBerikut(); if (l) keKolom(l.k); };
  $$('[data-bantu]', main()).forEach((b) => { b.onclick = () => bukaBantuan(b.dataset.bantu); });
  $('#btnContoh')?.addEventListener('click', isiContoh);
  tandaiIstilah(main(), '.viz-cap');
  pasangPembacaAngka(main(), () => S.tab === 'hitung' && !S.view);
  $('#btnContohSelesai')?.addEventListener('click', selesaiContoh);
  $('#btnPeriksa').onclick = bukaPeriksa;
  // petunjuk disembunyikan lewat CSS (main.ringkas), jadi isian dan langkah yang diciutkan tidak berubah
  $('#swRingkas').onchange = (e) => {
    const ya = e.target.checked;
    S.settings.kalkRingkas = ya;
    S.bukaManual = {}; // sakelar diubah: kotak yang ikut ringkas kembali mengikuti sakelar
    transisi(() => { main().classList.toggle('ringkas', ya); aturBukaIkut(); });
    saveSettings({ kalkRingkas: ya });
  };
  $('#btnReset').onclick = async () => {
    if (S.calc.contoh) { selesaiContoh(); return; }
    if (await confirmBox('Kosongkan semua isian kalkulator?', { ok: 'Kosongkan' })) {
      S.calc = newCalc(); S.editId = null; saveDraft(); renderHitung();
    }
  };
  $('#btnHelp').onclick = () => bukaPanduan();
  $('#btnPanduanAjak')?.addEventListener('click', () => bukaPanduan());
  $('#btnPanduanTutup')?.addEventListener('click', async () => { await saveSettings({ panduanDilihat: true }); renderHitung(); });
  renderInstallBanner();
  renderPengingat();
  $('#btnBatalEdit')?.addEventListener('click', () => { S.calc = newCalc(); S.editId = null; saveDraft(); renderHitung(); });
  updateCalc();
}

/**
 * Contoh di Setelan › Pembulatan: pengaruh tiap pilihan pada data contoh, lalu semua tahap dengan setelan yang sedang dipakai.
 * Bacaan tinggi dibuat tidak bulat (12.345, 12.346, 12.348) agar pembulatannya terlihat.
 */
function htmlContohBulat(o) {
  const inp = {
    metode: 'interpolasi', tinggi: [12345, 12346, 12348], suhu: [50, 50, 49],
    suhuKalibrasi: parseNum(CONTOH.suhuKalibrasi), tinggiMeja: parseNum(CONTOH.tinggiMeja), muai: parseNum(CONTOH.muai),
    v1: parseNum(CONTOH.v1), v2: parseNum(CONTOH.v2), vFraksi: NaN, density: parseNum(CONTOH.density),
  };
  const api = hitung(inp, { ...o, desTinggi: 0, desSuhu: 1, desFaktor: 5 });
  const non = hitung(inp, { ...o, desTinggi: 1, desSuhu: 0, desFaktor: null });
  const kini = hitung(inp, o);
  const baris = (judul, a, b) => `<tr><td>${judul}</td><td class="num" data-tetap>${a}</td><td class="num" data-tetap>${b}</td></tr>`;
  return `<p>Data contoh: tinggi <b>12.345 · 12.346 · 12.348 mm</b>, suhu <b>50 · 50 · 49 °C</b>, data tangki, tabel, dan density seperti tombol <b>Isi Data Contoh</b> di Kalkulator.</p>
    <div class="tabel-geser"><table class="detail banding-bulat"><thead><tr><th>Tahap</th><th>API</th><th>Non-API</th></tr></thead><tbody>
      ${baris('Tinggi cairan rata-rata', `${fmt(api.tinggiRata, 0)} mm`, `${fmt(non.tinggiRata, 1)} mm`)}
      ${baris('Suhu cairan rata-rata', `${fmt(api.suhuRata, 1)} °C`, `${fmt(non.suhuRata, 0)} °C`)}
      ${baris('Faktor koreksi tangki', fmtRaw(api.faktorKoreksi), fmtRaw(Number(non.faktorKoreksi.toPrecision(12))))}
      ${baris('Hasil akhir', `${fmt(api.kgm, 0)} KGM`, `${fmt(non.kgm, 0)} KGM`)}
    </tbody></table></div>
    <p>Selisih karena pilihan pembulatan pada contoh ini: <b>${fmt(Math.abs(api.kgm - non.kgm), 0)} KGM</b>. Volume L, KL, dan massa MT selalu 3 desimal, KGM bilangan bulat.</p>
    <p><b>Semua tahap dengan setelan yang sedang dipakai:</b></p>
    ${PENGANTAR_BULAT}${htmlRincianBulat(inp, kini, o)}`;
}

/** Kotak yang ikut Tampilan ringkas: terbuka bila ringkas mati, kecuali dibuka/ditutup sendiri (S.bukaManual). */
const bukaIkut = (k) => S.bukaManual?.[k] ?? !S.settings.kalkRingkas;
function aturBukaIkut() {
  const d = bukaIkut('detail');
  $('#detailWrap')?.classList.toggle('hidden', !d);
  const b = $('#btnDetail');
  if (b) { b.textContent = d ? 'Sembunyikan' : 'Tampilkan'; b.setAttribute('aria-expanded', d); }
  const k = $('#koefLipat');
  if (k && k.open !== bukaIkut('koef')) k.open = bukaIkut('koef');
}
function tulisRincianBulat(r = lastCalc) {
  const box = $('#rincianBulat');
  if (!box || !S.bulatBuka || !r) return;
  const c = S.calc;
  const lab = c.densAsal === 'lab' ? { rho: parseNum(c.rhoLab), suhu: parseNum(c.suhuLab), koef: parseNum(c.koefDens) } : null;
  box.innerHTML = htmlRincianBulat(calcInput(c), r, S.settings.opts, lab);
}

// ------------------------------------------------------------------ bantuan petugas baru
/** Langkah (1–4) tempat sebuah kolom Kalkulator berada. */
const langkahKolom = (k) => (/^[ts]\./.test(k) ? 1 : ['suhuKalibrasi', 'tinggiMeja', 'muai'].includes(k) ? 2 : ['v1', 'v2', 'vFraksi'].includes(k) ? 3 : 4);
/** Semua langkah terbuka sejak awal; petugas boleh menciutkan langkah mana saja jadi satu baris ringkasan. */
const langkahTerbuka = (n) => !S.langkahTutup?.has(n);
function aturLangkah(n, buka, animasi = true) {
  const el = $(`.langkah[data-l="${n}"]`, main());
  if (!el) return;
  S.langkahTutup ||= new Set();
  if (buka) S.langkahTutup.delete(n); else S.langkahTutup.add(n);
  const tadi = !el.classList.contains('tutup');
  el.classList.toggle('tutup', !buka);
  $('.lk-kepala', el).setAttribute('aria-expanded', buka);
  if (buka && !tadi && animasi) animasiMasuk(el, 1);
}
function keKolom(k) {
  const l = langkahKolom(k);
  if (!langkahTerbuka(l)) aturLangkah(l, true);
  const inp = document.getElementById(`f-${k}`);
  inp?.focus({ preventScroll: true });
  inp?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
/** Kolom pertama yang masih kosong atau bukan angka, sesuai urutan kerja di lapangan. */
function kolomBerikut(semua = false) {
  const c = S.calc;
  const tb = lastCalc?.tabel;
  const fraksi = c.metode === 'fraksi';
  const urut = [['t.0', 'tinggi simplo'], ['t.1', 'tinggi duplo'], ['t.2', 'tinggi triplo'], ['s.0', 'suhu atas'], ['s.1', 'suhu tengah'], ['s.2', 'suhu bawah'],
    ['suhuKalibrasi', 'suhu kalibrasi'], ['tinggiMeja', 'tinggi meja ukur'], ['muai', 'koefisien muai'],
    ['v1', tb ? `tabel baris ${fmt(tb.cmM, 2)} m` : 'tabel kalibrasi'],
    ...(fraksi ? (tb?.sisaMm === 0 ? [] : [['vFraksi', tb ? `tabel fraksi ${fmtRaw(tb.sisaMm)} mm` : 'tabel fraksi']]) : [['v2', tb ? `tabel baris ${fmt(tb.nextCmM, 2)} m` : 'tabel berikutnya']]),
    ...(c.densAsal === 'lab' ? [['rhoLab', 'density laboratorium'], ['suhuLab', 'suhu pengujian'], ['koefDens', 'perubahan density per °C']] : [['density', 'density']])];
  const kosong = urut.filter(([k]) => { const [a, b] = k.split('.'); return !isNum(parseNum(b === undefined ? c[a] : c[a][+b])); });
  if (semua) return kosong.map(([k]) => k);
  const x = kosong[0];
  return x ? { k: x[0], label: x[1] } : null;
}

/** Mode latihan: isi semua kolom dengan contoh. Isian yang sedang dikerjakan dititipkan dan kembali saat latihan selesai. */
function isiContoh() {
  const c = S.calc;
  const adaIsi = [...c.t, ...c.s, c.suhuKalibrasi, c.tinggiMeja, c.muai, c.v1, c.v2, c.vFraksi, c.density, c.rhoLab, c.suhuLab].some((v) => String(v).trim());
  S.calc = { ...newCalc({ metode: c.metode }), ...CONTOH, t: [...CONTOH.t], s: [...CONTOH.s], contoh: true, asli: adaIsi ? c : null };
  saveDraft();
  renderHitung();
  toast(adaIsi ? 'Data contoh terisi. Isian Anda kembali setelah latihan selesai.' : 'Data contoh terisi. Hasilnya ada di bawah.', 'ok');
}
function selesaiContoh() {
  const { asli } = S.calc;
  S.calc = asli || newCalc();
  saveDraft();
  renderHitung();
  window.scrollTo({ top: 0 });
  toast(asli ? 'Latihan selesai. Isian Anda sebelumnya dikembalikan.' : 'Latihan selesai. Silakan isi data sebenarnya.', 'ok');
}

function bukaBantuan(k) {
  const b = BANTUAN[k];
  sheet({
    title: b.j,
    body: `<div class="bantu-isi"><p>${b.apa}</p><h4>${b.h || 'Dari mana angkanya?'}</h4><p>${b.cari}</p>
      ${b.awas ? `<div class="alert warn">${I.warn}<span>${b.awas}</span></div>` : ''}</div>
      ${htmlTerkait(k)}`,
    foot: '<button class="btn" data-close>Mengerti</button>',
    onMount: (el) => { el.classList.add('sheet-bantu'); tandaiIstilah(el, '.bantu-isi'); }, // ikut tertutup oleh "Tutup semua" di pop-up istilah
  });
}

const KUNCI_PERIKSA = 'periksaLapangan';
function bukaPeriksa() {
  let cek = {};
  try { cek = JSON.parse(localStorage.getItem(KUNCI_PERIKSA)) || {}; } catch { /* abaikan */ }
  const total = PERIKSA.reduce((n, [, l]) => n + l.length, 0);
  sheet({
    title: 'Daftar Periksa Lapangan',
    body: `<p class="small muted" id="pkJml" style="margin:0 0 4px"></p>${PERIKSA.map(([judul, list]) => `<h4 class="pk-judul">${judul}</h4>
      ${list.map(([id, teks]) => `<label class="pk"><input type="checkbox" data-pk="${id}" ${cek[id] ? 'checked' : ''}><span>${teks}</span></label>`).join('')}`).join('')}`,
    foot: '<button class="btn ghost" id="pkUlang">Mulai ulang</button><button class="btn" data-close>Tutup</button>',
    onMount: (el) => {
      const tulis = () => {
        cek = Object.fromEntries($$('[data-pk]', el).filter((x) => x.checked).map((x) => [x.dataset.pk, 1]));
        try { localStorage.setItem(KUNCI_PERIKSA, JSON.stringify(cek)); } catch { /* penuh */ }
        $('#pkJml', el).textContent = `${Object.keys(cek).length} dari ${total} selesai. Centang tersimpan di HP ini dan tidak ikut tercetak.`;
      };
      tulis();
      el.addEventListener('change', tulis);
      $('#pkUlang', el).onclick = () => { $$('[data-pk]', el).forEach((x) => { x.checked = false; }); tulis(); };
    },
  });
}

/** Setelah sounding tersimpan: tunjukkan langkah berikutnya (bisa dimatikan di Setelan). */
function langkahSetelahSimpan(rec) {
  const awal = cariPasangan(rec, S.sounding, S.laporan);
  sheet({
    title: 'Sounding Tersimpan',
    body: `<div class="alert ok" style="margin:0 0 12px"><span>Tangki <b>${esc(rec.noTangki)}</b>: <b>${kgm(rec.hasil.massaMT)} KGM</b></span></div>
      ${awal ? `<p style="margin:0 0 6px">Sounding sebelumnya pada tangki ini (${esc(waktuPendek(awal.waktu, awal.tz))}) berisi ${kgm(awal.hasil.massaMT)} KGM.</p>
        <p style="margin:0">Bila itu <b>sounding awal</b> dan yang baru ini <b>sounding akhir</b>, barang yang keluar <b>${kgm(hasilPasangan(awal.hasil.massaMT, rec.hasil.massaMT))} KGM</b>. Anda bisa langsung membuat Laporan BA.</p>`
        : `<p style="margin:0 0 6px"><b>Langkah berikutnya</b></p><ol class="pd-steps"><li>Cetak atau bagikan Laporan Hitung bila diperlukan.</li>
          <li>Setelah pemuatan selesai, ukur lagi tangki ini sebagai <b>sounding akhir</b>. Data tangkinya sudah terisi di tab Hitung.</li><li>Buat Laporan BA dari pasangan sounding awal dan akhir.</li></ol>`}
      <p class="tiny muted" style="margin:12px 0 0">Petunjuk ini bisa dimatikan di Setelan › Tampilan.</p>`,
    foot: `<button class="btn ghost" id="lsPdf">${I.pdf} Laporan Hitung</button>${awal ? `<button class="btn" id="lsBa">${I.docPlus} Buat BA</button>` : '<button class="btn" data-close>Lanjut</button>'}`,
    onMount: (el, close) => {
      $('#lsPdf', el).onclick = () => { close(); cetakSounding(rec.id); };
      $('#lsBa', el)?.addEventListener('click', () => { close(); S.dataTab = 'laporan'; bukaLapForm(null, false, [{ awalId: awal.id, akhirId: rec.id }]); });
    },
  });
}

/** Ringkasan satu baris di kepala tiap langkah + tanda selesai. */
function tulisRingkasLangkah(c, r, inp) {
  const kosong = new Set(kolomBerikut(true).map(langkahKolom));
  const tk = !c.contoh && byId(S.tangki, c.tangkiId);
  const ada = (v) => isNum(v);
  const teks = {
    1: [ada(r.tinggiRata) ? `${fmt(r.tinggiRata, 0)} mm` : '', ada(r.suhuRata) ? `${fmtRaw(round(r.suhuRata, 2))} °C` : ''],
    2: [tk ? tr(`Tangki ${tk.nomor}`) : '', ada(inp.suhuKalibrasi) ? `${fmtRaw(inp.suhuKalibrasi)} °C` : '', ada(inp.tinggiMeja) ? tr(`meja ${fmtRaw(inp.tinggiMeja)} mm`) : ''],
    3: [ada(inp.v1) ? `${fmt(inp.v1, 0, true)} L` : '', c.metode === 'fraksi' ? (ada(r.vFraksi) ? `+ ${fmt(r.vFraksi, 1, true)} L` : '') : (ada(inp.v2) ? `${fmt(inp.v2, 0, true)} L` : '')],
    4: [inp.density > 0 ? `${fmt(inp.density, 4)} MT/KL` : ''],
  };
  for (const n of [1, 2, 3, 4]) {
    const el = $(`.langkah[data-l="${n}"]`, main());
    if (!el) continue;
    const isi = teks[n].filter(Boolean);
    const selesai = !kosong.has(n);
    el.classList.toggle('selesai', selesai);
    $(`#lkRingkas${n}`).textContent = isi.length ? isi.join(n === 3 && c.metode !== 'fraksi' ? ' → ' : ' · ') : tr('Belum diisi');
  }
  const tb = r.tabel;
  const vr = $('#vizRingkas');
  if (vr) vr.textContent = tb ? `${fmt(tb.cmM, 2)} m${c.metode === 'fraksi' ? ` + ${fmtRaw(tb.sisaMm)} mm` : ` & ${fmt(tb.nextCmM, 2)} m`}` : '';
}
/** Density pembanding dari data master Jenis Barang: rentang wajar pada suhu cairan. Tidak pernah dipakai menghitung. */
function tulisBanding(c, r, inp) {
  const box = $('#densBanding');
  if (!box) return;
  const j = byId(S.jenisBarang, c.jenisId);
  $$('button[data-j]', box).forEach((b) => { const ya = b.dataset.j === j?.id; b.classList.toggle('active', ya); b.setAttribute('aria-checked', ya); });
  const out = $('#densBandingHasil');
  if (!j) { out.innerHTML = ''; out.className = 'db-hasil'; return; }
  const g = rentangDensity(j, r.suhuRata, parseNum(c.koefDens) || 0.00068);
  if (!g) { out.className = 'db-hasil'; out.innerHTML = '<span class="small muted">Isi suhu cairan dulu untuk melihat rentang wajarnya.</span>'; return; }
  const d = inp.density; const ada = isNum(d) && d > 0;
  const pas = ada && d >= g.min - 0.0005 && d <= g.max + 0.0005;
  out.className = `db-hasil ${ada ? (pas ? 'pas' : 'jauh') : ''}`;
  out.innerHTML = `<div class="db-rentang"><span>Umumnya ${esc(j.nama)} pada ${fmtRaw(round(r.suhuRata, 2))} °C</span><b class="num" data-tetap>${fmt(g.min, 4)} – ${fmt(g.max, 4)}</b></div>
    ${ada ? `<p>${pas ? `${I.check}<span>Density yang dipakai (${fmt(d, 4)}) dalam rentang wajar.</span>` : `${I.info}<span>Density yang dipakai (${fmt(d, 4)}) di luar rentang wajar. Tidak selalu salah, tapi periksa lagi suhu ukurnya dan angkanya.</span>`}</p>` : ''}`;
}
/** Angka untuk kolom isian (koma desimal, tanpa pemisah ribuan). */
const angkaIsian = (v) => String(+v.toFixed(3)).replace('.', ',');
/**
 * Isi V1/V2/fraksi dari tabel kalibrasi tangki terpilih. Hanya kolom yang kosong atau yang sebelumnya diisi otomatis;
 * angka yang diketik petugas tidak pernah ditimpa. Mengembalikan true bila ada yang berubah.
 */
function isiDariTabel(c, tb) {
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
  }
  return ubah;
}
function isiDariTangki(id) {
  const t = byId(S.tangki, id);
  S.calc.tangkiId = id;
  S.calc.otomatis = {};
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
  }
}

let lastCalc = null;
/** Keterangan di bawah kolom yang rawan salah arti: sebelum diisi menjelaskan maksudnya, sesudahnya membacakan ulang angkanya. */
function tulisBacaan(c, inp, r) {
  const tulis = (k, teks, awas = false) => { const el = document.getElementById(`hint-${k}`); el.textContent = teks; el.classList.toggle('awas', awas); };
  const suhu = isNum(r.suhuRata) ? `${fmt(r.suhuRata, S.settings.opts.desSuhu)} °C` : '';
  const sk = inp.suhuKalibrasi;
  if (isNum(sk) && sk === r.suhuRata) tulis('suhuKalibrasi', 'Sama dengan suhu cairan. Pastikan diambil dari dokumen tabel.', true);
  else tulis('suhuKalibrasi', 'Dari dokumen tabel, bukan suhu cairan');
  const mj = inp.tinggiMeja;
  if (!isNum(mj)) tulis('tinggiMeja', 'Dalam mm: 20 cm ditulis 200');
  else tulis('tinggiMeja', `= ${fmtRaw(round(mj / 10, 2))} cm${mj > 0 && mj < 5 ? '. Pastikan satuannya mm.' : ''}`, mj > 0 && mj < 5);
  if (!isNum(inp.muai)) tulis('muai', 'Salin dari dokumen tabel, hitung jumlah nolnya');
  else if (isNum(r.faktorKoreksiRaw)) { const p = round((r.faktorKoreksiRaw - 1) * 100, 3); tulis('muai', `Volume dikoreksi ${p > 0 ? '+' : ''}${fmt(p, 3)}%`, Math.abs(p) > 0.5); } else tulis('muai', '');
  const tk = !c.contoh && byId(S.tangki, c.tangkiId);
  const tb = r.tabel;
  const simpan = tk && tb ? { v1: bacaTabel(tk.tabel).get(Math.round(tb.cmMm / 10)), v2: bacaTabel(tk.tabel).get(Math.round(tb.cmMm / 10) + 1), vFraksi: bacaTabel(tk.fraksi).get(tb.sisaMm) } : {};
  for (const k of ['v1', 'v2', 'vFraksi']) {
    const liter = isNum(inp[k]) && inp[k] >= 1000 ? `${fmt(inp[k], 1, true)} liter` : '';
    if (c.otomatis?.[k]) tulis(k, `Dari tabel Tangki ${tk.nomor}${liter ? ` · ${liter}` : ''}`);
    else if (isNum(simpan[k]) && isNum(inp[k]) && Math.abs(simpan[k] - inp[k]) > 0.0005) tulis(k, `Berbeda dengan tabel tersimpan (${fmt(simpan[k], 3, true)} L). Periksa lagi.`, true);
    else tulis(k, liter);
  }

  const lab = c.densAsal === 'lab';
  $$('#densPilih button').forEach((b) => { const ya = (b.dataset.d === 'lab') === lab; b.classList.toggle('active', ya); b.setAttribute('aria-checked', ya); });
  $('#densCairan').classList.toggle('hidden', lab);
  $('#densLab').classList.toggle('hidden', !lab);
  $('#densSuhu').textContent = suhu ? `${suhu}, langsung dipakai` : 'Sama dengan suhu di langkah 1';
  // salah memakai density 15 °C adalah kekeliruan paling umum: tunjukkan besarnya (koefisien minyak nabati)
  const lebih = isNum(r.suhuRata) && inp.density > 0 ? round((0.00068 * (r.suhuRata - 15)) / inp.density * 100, 1) : NaN;
  if (!lab) tulis('density', lebih >= 0.5 ? `Pastikan angkanya pada ${suhu}. Bila ternyata pada 15 °C, beratnya kelebihan sekitar ${fmt(lebih, 1)}%.` : suhu ? `Harus density pada ${suhu}, bukan pada 15 °C` : 'Harus density pada suhu cairan, bukan pada 15 °C');
  tulisBanding(c, r, inp);
  tulisRingkasLangkah(c, r, inp);
  const titik = (nilai, ket, kelas = '') => `<div class="${kelas}"><b class="num" data-tetap>${nilai}</b><span>${ket}</span></div>`;
  const rho = parseNum(c.rhoLab); const sl = parseNum(c.suhuLab);
  $('#densAlur').innerHTML = `${titik(isNum(rho) ? fmt(rho, 4) : '–', isNum(sl) ? `pada ${fmtRaw(sl)} °C` : 'pada suhu uji')}<i aria-hidden="true">${I.chevron}</i>${titik(isNum(inp.density) ? fmt(inp.density, 4) : '–', suhu ? `pada ${suhu}, dipakai menghitung` : 'isi suhu cairan dulu', 'jadi')}`;
}
function updateCalc() {
  const c = S.calc;
  const inp = calcInput(c);
  let r = hitung(inp, S.settings.opts);
  if (isiDariTabel(c, r.tabel)) { saveDraft(); return updateCalc(); } // V1/V2/fraksi baru terisi dari tabel tangki: hitung ulang
  lastCalc = r;
  for (const [k, v, u] of [...c.t.map((x, i) => [['Simplo', 'Duplo', 'Triplo'][i], x, 'mm']), ['Tinggi meja ukur', c.tinggiMeja, 'mm'], ['Tabel kalibrasi', c.v1, 'L'],
    ...(c.metode === 'fraksi' ? [['Tabel fraksi', c.vFraksi, 'L']] : [['Tabel kalibrasi berikutnya', c.v2, 'L']])]) {
    if (tampakRibuan(v)) r.warn.unshift(`${k} "${String(v).trim()}" terbaca ${fmtRaw(parseNum(v))} ${u}. Bila titiknya pemisah ribuan, ketik ${String(v).trim().replace('.', '')} tanpa titik.`);
  }
  const fraksi = c.metode === 'fraksi';
  const mh = $('#metodeHint');
  if (mh.dataset.m !== c.metode) { // ditulis ulang hanya saat metode berganti, agar istilah yang bisa diketuk tidak hilang saat mengetik
    mh.dataset.m = c.metode;
    mh.textContent = fraksi
      ? 'V app = V tabel kalibrasi (level cm) + V tabel fraksi (sisa mm).'
      : 'V app = V1 + (sisa mm ÷ 10) × (V2 − V1) — interpolasi linier antar baris cm.';
    tandaiIstilah(mh, '#metodeHint');
  }
  $('#wrapV2').classList.toggle('hidden', fraksi);
  $('#wrapVf').classList.toggle('hidden', !fraksi);

  $('#avgT').textContent = isNum(r.tinggiRata) ? `${fmt(r.tinggiRata, S.settings.opts.desTinggi)} mm` : '–';
  $('#avgS').textContent = isNum(r.suhuRata) ? `${fmt(r.suhuRata, S.settings.opts.desSuhu)} °C` : '–';

  const tb = r.tabel;
  tulisBacaan(c, inp, r);
  // keterangan baris tabel selalu di baris kedua label agar kedua kolom sejajar
  $('#ket-v1').textContent = tb ? `${fraksi ? '' : 'V1 · '}${fmt(tb.cmM, 2)} m` : fraksi ? 'baris cm' : 'V1 · baris bawah';
  $('#ket-v2').textContent = tb ? `V2 · ${fmt(tb.nextCmM, 2)} m` : 'V2 · baris berikutnya';
  $('#ket-vFraksi').textContent = tb ? `${fmtRaw(tb.sisaMm)} mm` : 'sisa mm';
  const fVf = $('#f-vFraksi');
  if (tb) {
    const nol = fraksi && tb.sisaMm === 0;
    fVf.disabled = nol;
    if (nol) fVf.placeholder = '0 (tidak perlu)'; else fVf.placeholder = CONTOH.vFraksi;
  } else {
    fVf.disabled = false;
  }

  const vz = {
    tinggiRata: r.tinggiRata, meja: parseNum(c.tinggiMeja), terkoreksi: isNum(r.tinggiTerkoreksiM) ? r.tinggiTerkoreksiM * 1000 : NaN,
    suhu: c.s.map(parseNum), tabel: tb, metode: c.metode, v1: parseNum(c.v1), v2: parseNum(c.v2), vf: parseNum(c.vFraksi),
    desTinggi: S.settings.opts.desTinggi,
  };
  $('#vizSvg').innerHTML = svgTangki(vz);
  $('#vizSide').innerHTML = panelTabel(vz);
  $('#vizTanda').innerHTML = tandaViz(vz);

  const row = (l, v, f = '') => `<tr><td>${l}${f ? `<span class="formula">${f}</span>` : ''}</td><td>${v}</td></tr>`;
  const n = (v, d = 3, t = false) => (isNum(v) ? fmt(v, d, t) : '–');
  $('#detail').innerHTML = [
    row('Tinggi terkoreksi', isNum(r.tinggiTerkoreksiM) ? `${n(r.tinggiTerkoreksiM)} m` : '–', 'tinggi rata-rata + tinggi meja'),
    fraksi
      ? row('Volume app', isNum(r.vApp) ? `${n(r.vApp, 3, true)} L` : '–', 'V tabel + V fraksi')
      : row('Volume app', isNum(r.vApp) ? `${n(r.vApp, 3, true)} L` : '–', isNum(r.fraksiInterpolasi) ? `V1 + ${fmtRaw(r.fraksiInterpolasi)} × (V2 − V1)` : 'interpolasi'),
    row('Faktor koreksi tangki', isNum(r.faktorKoreksi) ? fmtRaw(Number(r.faktorKoreksi.toPrecision(12))) : '–', `1 + (suhu − suhu kalibrasi) × koef. muai${isNum(S.settings.opts.desFaktor) ? `, ${S.settings.opts.desFaktor} desimal` : ''}`),
    row('Volume obs', isNum(r.vObs) ? `${n(r.vObs, 3, true)} L` : '–', 'V app × faktor koreksi'),
    row('Volume', isNum(r.volumeKL) ? `${n(r.volumeKL)} KL` : '–', 'V obs ÷ 1.000'),
    row('Massa', isNum(r.massaMT) ? `${n(r.massaMT)} MT` : '–', 'Volume × density'),
    `<tr class="total"><td>Hasil akhir</td><td>${isNum(r.kgm) ? `${fmt(r.kgm, 0)} KGM` : '–'}</td></tr>`,
  ].join('');

  const anyInput = [...c.t, ...c.s, c.v1, c.density, c.rhoLab].some((v) => String(v).trim());
  let al = '';
  if (r.warn.length) al += `<div class="alert warn">${I.warn}<ul>${r.warn.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
  // yang belum diisi bukan kesalahan: tampil tenang; merah hanya untuk nilai yang mustahil
  const kurang = r.err.filter((w) => w.endsWith('belum diisi'));
  const keliru = r.err.filter((w) => !w.endsWith('belum diisi'));
  if (anyInput && keliru.length) al += `<div class="alert err">${I.warn}<ul>${keliru.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
  if (anyInput && kurang.length) al += `<div class="alert info">${I.info}<ul>${kurang.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
  $('#alerts').innerHTML = al;
  tulisRincianBulat(r);

  const salah = isNum(r.kgm) && r.err.length > 0; // ada data yang tidak masuk akal: jangan tampilkan angka
  $('#rVal').textContent = salah ? '– KGM' : isNum(r.kgm) ? `${fmt(r.kgm, 0)} KGM` : '0 KGM';
  $('#rSub').textContent = salah ? 'Perbaiki data bertanda merah' : isNum(r.massaMT) ? `${fmt(r.massaMT, 3)} MT · ${fmt(r.volumeKL, 3)} KL` : `Berikutnya: ${kolomBerikut()?.label || 'lengkapi data'} ›`;
  $('#btnSimpan').disabled = !(r.ok && r.massaMT >= 0);
}

/** Nama saja agar pilihan muat satu baris; jabatan ditampilkan di bawah kolom (infoPJ). Jabatan disertakan bila namanya kembar. */
const namaPJ = (u) => (S.penggunaJasa.some((x) => x.id !== u.id && x.perusahaanId === u.perusahaanId && samaNama(x.nama, u.nama)) ? `${u.nama} (${u.jabatan || '-'})` : u.nama);
function infoPJ(id) {
  const u = byId(S.penggunaJasa, id);
  return u ? [u.jabatan, byId(S.perusahaan, u.perusahaanId)?.nama].filter(Boolean).join(' · ') : '';
}
function opsiPenggunaJasa(sel, kecuali = null) {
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

function bukaSimpanSounding() {
  if (umum()) return;
  const r = lastCalc;
  if (!r?.ok) return;
  const c = S.calc;
  if (c.contoh) {
    sheet({
      title: 'Latihan Selesai',
      body: `<div class="alert ok" style="margin:0 0 12px"><span>Hasil latihan: <b>${fmt(r.kgm, 0)} KGM</b> (${fmt(r.massaMT, 3)} MT)</span></div>
        <p style="margin:0 0 8px">Pada sounding sebenarnya, tombol ini meminta nomor tangki, waktu, saksi, dan lokasi, lalu menyimpan datanya untuk Laporan Hitung dan Laporan BA.</p>
        <p style="margin:0">Data contoh tidak disimpan agar tidak tercampur dengan data resmi.</p>`,
      foot: '<button class="btn ghost" data-close>Lanjut latihan</button><button class="btn" id="btnMulaiAsli">Mulai sebenarnya</button>',
      onMount: (el, close) => { $('#btnMulaiAsli', el).onclick = () => { close(); selesaiContoh(); }; },
    });
    return;
  }
  const editRec = S.editId ? byId(S.sounding, S.editId) : null;
  // petugas di sounding yang diubah sudah dihapus dari Data Master: jangan diam-diam diganti petugas pertama di daftar
  const pegTiada = !!c.pegawaiId && !byId(S.pegawai, c.pegawaiId);
  const pegHilang = pegTiada ? (editRec?.pegawai?.nama || '') : '';
  if (pegTiada) c.pegawaiId = '';
  const pjHilang = c.penggunaJasaId && !byId(S.penggunaJasa, c.penggunaJasaId) ? (editRec?.penggunaJasa?.nama || '') : '';
  if (c.penggunaJasaId && !byId(S.penggunaJasa, c.penggunaJasaId)) c.penggunaJasaId = '';
  if (!c.pegawaiId && !pegHilang) c.pegawaiId = profil()?.id || '';
  const pegOpts = `${pegHilang ? '<option value="">— Pilih —</option>' : ''}${S.pegawai.map((p) => opt(p.id, p.nama, c.pegawaiId)).join('')}`;
  const tanpaPJ = !S.penggunaJasa.length;
  const fromTank = !!byId(S.tangki, c.tangkiId);
  sheet({
    title: S.editId ? 'Perbarui Data Sounding' : 'Simpan Data Sounding',
    body: `
      <div class="alert ok" style="margin:0 0 14px"><span>Hasil: <b>${fmt(r.kgm, 0)} KGM</b> (${fmt(r.massaMT, 3)} MT)</span></div>
      ${r.warn.length ? `<div class="alert warn" style="margin:0 0 14px">${I.warn}<div><b>Periksa dulu sebelum menyimpan</b><ul>${r.warn.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div></div>` : ''}
      <form id="fSimpan" class="grid" autocomplete="off">
          <div class="field"><label>Nomor Tangki *</label><input class="input" name="noTangki" list="dlTangki" value="${esc(c.noTangki)}" placeholder="Cth: R17-A" autocapitalize="characters" required>
            <datalist id="dlTangki">${[...new Set([...S.tangki.map((t) => t.nomor), ...S.sounding.map((s) => s.noTangki)])].map((n) => `<option value="${esc(n)}">`).join('')}</datalist></div>
        <div class="field"><label>Waktu Sounding *</label><input class="input" type="datetime-local" name="waktu" value="${esc(c.waktu)}" required>
          <button type="button" class="btn sm ghost" id="btnSekarang" style="align-self:flex-start;margin-top:4px">Pakai waktu sekarang</button></div>
        <div class="field"><span class="label">Zona Waktu</span>${segZona('tz', c.tz)}</div>
        <div class="field"><label>Pengguna Jasa / Saksi *</label>
          ${tanpaPJ ? `<div class="alert warn" style="margin:0">Belum ada data pengguna jasa.</div>` : `<select class="input" name="penggunaJasaId" required><option value="">— Pilih —</option>${opsiPenggunaJasa(c.penggunaJasaId)}</select><span class="hint" id="infoPj">${esc(infoPJ(c.penggunaJasaId))}</span>`}
          ${pjHilang ? `<span class="hint awas"><span>Pengguna jasa sebelumnya sudah dihapus dari Data Master:</span> <b data-tetap>${esc(pjHilang)}</b></span>` : ''}
          <button type="button" class="btn sm ghost" id="btnTambahPJ" style="align-self:flex-start;margin-top:4px">${I.plus} Tambah pengguna jasa</button></div>
        <div class="field"><label>Lokasi Sounding *</label><input class="input" name="lokasi" value="${esc(c.lokasi)}" placeholder="Cth: Tangki Timbun PT Maju Jaya"></div>
        <div class="field"><label>Petugas Sounding *</label><select class="input" name="pegawaiId" required>${pegOpts}</select>
          ${pegHilang ? `<span class="hint awas"><span>Petugas sebelumnya sudah dihapus dari Data Master:</span> <b data-tetap>${esc(pegHilang)}</b></span>` : ''}</div>
        <div class="field"><span class="label">Cuaca <small class="opsional">opsional</small></span>${segCuaca(c.cuaca)}</div>
        <div class="field"><label for="fCatatan">Catatan Lapangan <small class="opsional">opsional</small></label>
          <textarea class="input" id="fCatatan" name="catatan" rows="2" maxlength="${MAKS_CATATAN}" placeholder="Cth: angin kencang, permukaan cairan diam, pompa mati saat diukur">${esc(c.catatan || '')}</textarea>
          <span class="hint">Ikut tercetak di Laporan Hitung. Tulis yang memengaruhi pengukuran atau pengambilan contoh.</span></div>
        ${fromTank ? '' : `<label class="switch"><span>Simpan data tangki ini untuk dipakai lagi<br><span class="tiny muted">Nomor, suhu kalibrasi, tinggi meja, koefisien muai</span></span><input type="checkbox" name="simpanTangki" ${S.editId ? '' : 'checked'}><span class="track"></span></label>`}
      </form>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="btnDoSave">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      const f = $('#fSimpan', el);
      const pjSel = f.penggunaJasaId;
      $('#btnSekarang', el).onclick = () => { f.waktu.value = nowLocalIso(); };
      // cuaca boleh dikosongkan lagi: ketuk pilihan yang sedang aktif
      let cuacaTadi = c.cuaca || '';
      $$('input[name="cuaca"]', f).forEach((x) => x.addEventListener('click', () => {
        if (x.value === cuacaTadi) { x.checked = false; cuacaTadi = ''; } else cuacaTadi = x.value;
      }));
      const isiLokasi = () => {
        const pj = byId(S.penggunaJasa, pjSel?.value);
        const pr = byId(S.perusahaan, pj?.perusahaanId);
        if (pr && !f.lokasi.value.trim()) f.lokasi.value = `Tangki Timbun ${pr.nama}`;
      };
      pjSel?.addEventListener('change', () => { isiLokasi(); $('#infoPj', el).textContent = infoPJ(pjSel.value); });
      isiLokasi();
      $('#btnTambahPJ', el).onclick = () => formMaster('penggunaJasa', null, (row) => {
        S.calc.penggunaJasaId = row.id;
        Object.assign(S.calc, ambilForm(f));
        close();
        bukaSimpanSounding();
      });
      $('#btnDoSave', el).onclick = async () => {
        const v = ambilForm(f);
        Object.assign(S.calc, { noTangki: v.noTangki, waktu: v.waktu, tz: v.tz, lokasi: v.lokasi, pegawaiId: v.pegawaiId, penggunaJasaId: v.penggunaJasaId || '', cuaca: v.cuaca || '', catatan: (v.catatan || '').slice(0, MAKS_CATATAN) });
        saveDraft();
        const ok = await simpanSounding(v.simpanTangki === 'on');
        if (ok) close();
      };
    },
  });
}

function ambilForm(f) {
  const o = {};
  for (const el of f.elements) {
    if (!el.name) continue;
    if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else if (el.type === 'checkbox') o[el.name] = el.checked ? 'on' : '';
    else o[el.name] = el.value.trim();
  }
  return o;
}

const snapPegawai = (p) => p && ({
  id: p.id, nama: p.nama, nip: p.nip, gol: p.gol, pangkat: pangkatDari(p.gol), jabatan: p.jabatan, kantorId: p.kantorId,
});
const snapKantor = (k) => k && ({ id: k.id, kota: k.kota, kantor: k.kantor, kanwil: k.kanwil });

async function simpanSounding(simpanTangki) {
  const c = S.calc;
  if (c.contoh) return false; // data latihan tidak pernah disimpan
  const r = hitung(calcInput(c), S.settings.opts);
  const noTangki = c.noTangki.trim().toUpperCase();
  const peg = byId(S.pegawai, c.pegawaiId);
  const pj = byId(S.penggunaJasa, c.penggunaJasaId);
  const pr = byId(S.perusahaan, pj?.perusahaanId);
  const miss = [];
  if (!noTangki) miss.push('Nomor tangki');
  if (!c.waktu) miss.push('Waktu sounding');
  if (!pj) miss.push('Pengguna jasa');
  if (!c.lokasi.trim()) miss.push('Lokasi sounding');
  if (!peg) miss.push('Petugas');
  if (miss.length) { toast(`${miss.join(', ')} belum diisi`, 'err'); return false; }
  if (!r.ok) { toast(r.err[0] || 'Data perhitungan belum lengkap', 'err'); return false; }
  const dup = S.sounding.find((s) => s.id !== S.editId && s.noTangki === noTangki && s.waktu === c.waktu);
  if (dup) { toast(`Sounding tangki ${noTangki} pada waktu yang sama sudah ada`, 'err'); return false; }

  const prev = S.editId ? byId(S.sounding, S.editId) : null;
  const { err, warn, ok, ...hasil } = r;
  const rec = {
    id: S.editId || uid(),
    createdAt: prev?.createdAt || Date.now(),
    updatedAt: Date.now(),
    input: calcInput(c),
    raw: { ...c },
    hasil,
    opts: { ...S.settings.opts },
    noTangki,
    lokasi: titleCase(c.lokasi),
    waktu: c.waktu,
    tz: c.tz,
    cuaca: c.cuaca || '',
    catatan: (c.catatan || '').replace(/\s+/g, ' ').trim(),
    pegawai: snapPegawai(peg),
    emailPetugas: S.akun?.email || prev?.emailPetugas || '',
    penggunaJasa: { id: pj.id, nama: pj.nama, jabatan: pj.jabatan },
    perusahaan: pr ? { id: pr.id, nama: pr.nama, npwp: pr.npwp, nitku: pr.nitku || '', alamat: pr.alamat } : {},
    kantor: snapKantor(byId(S.kantor, peg.kantorId)),
  };
  if (prev?.verifikasi) rec.verifikasi = prev.verifikasi;
  if (prev?.verifikasiLama) rec.verifikasiLama = prev.verifikasiLama;
  await tandaiBilaBerubah(rec, jsonLaporan(dataSounding(rec)), 'Data sounding diubah oleh petugas');
  await db.put('sounding', rec);
  // baris tabel kalibrasi yang dipakai sounding ini dicatat ke tangkinya (baris yang sudah ada tidak ditimpa)
  const baris = barisDariSounding(r.tabel, c.metode, parseNum(c.v1), parseNum(c.v2), parseNum(c.vFraksi));
  const tk = byId(S.tangki, c.tangkiId);
  if (tk) { const baru = pelajari(tk, baris); if (baru) await db.put('tangki', baru); }
  if (simpanTangki && !S.tangki.some((t) => t.nomor === noTangki && t.perusahaanId === pr?.id)) {
    const t0 = {
      id: uid(), nomor: noTangki, perusahaanId: pr?.id || '', lokasi: rec.lokasi,
      suhuKalibrasi: c.suhuKalibrasi, tinggiMeja: c.tinggiMeja, muai: c.muai, metode: c.metode,
    };
    await db.put('tangki', pelajari({ ...t0, tabel: '', fraksi: '' }, baris) || t0);
    c.tangkiId = t0.id; // sounding berikutnya (mis. sounding akhir) langsung memakai tabel tangki ini
  }
  await loadAll();
  const wasEdit = !!S.editId;
  // pertahankan data tangki & pengguna jasa untuk sounding berikutnya (mis. sounding akhir)
  S.calc = newCalc({
    metode: c.metode, suhuKalibrasi: c.suhuKalibrasi, tinggiMeja: c.tinggiMeja, muai: c.muai, density: c.density, densAsal: c.densAsal, rhoLab: c.rhoLab, suhuLab: c.suhuLab, koefDens: c.koefDens,
    tangkiId: c.tangkiId, noTangki: c.noTangki, lokasi: c.lokasi, tz: c.tz, pegawaiId: c.pegawaiId, penggunaJasaId: c.penggunaJasaId,
  });
  S.editId = null;
  saveDraft();
  if (wasEdit) {
    go('data');
    // laporan BA menyimpan salinan sounding: beri tahu agar BA ikut diperbarui (bukan diam-diam tetap memakai angka lama)
    const ba = S.laporan.filter((x) => x.pairs.some((p) => p.awalId === rec.id || p.akhirId === rec.id));
    if (ba.length) toast(`Data sounding diperbarui. Laporan BA ${ba[0].noBaPfp || ''} masih memakai data lama: ketuk Sinkronkan agar ikut berubah.`.replace('BA  ', 'BA '), 'ok', { label: 'Sinkronkan', fn: () => sinkronBa(ba[0].id) });
    else toast('Data sounding diperbarui', 'ok');
  } else {
    renderHitung();
    if (S.settings.pemandu) langkahSetelahSimpan(rec);
    else toast(`Tersimpan: Tangki ${noTangki} · ${fmt(r.kgm, 0)} KGM`, 'ok', { label: 'PDF', fn: () => cetakSounding(rec.id) });
  }
  return true;
}

// ================================================================== DATA / LAPORAN
const EMPTY_ICON = I.doc;

const SUB_DATA = ['sounding', 'laporan', 'master'];
/** Angka total hanya bila diminta di Setelan › Aplikasi. */
const jumlah = (k) => (S.settings.tampilJumlah ? ` (${S[k].length})` : '');
const labelData = () => ({ sounding: `Sounding${jumlah('sounding')}`, laporan: `Laporan BA${jumlah('laporan')}`, master: 'Data Master' });

function renderData() {
  if (S.view !== 'lap' && bacaDrafLap()?.terbuka && lanjutkanDrafLap()) S.dataTab = 'laporan'; // kembali ke BA yang sedang diisi
  if (S.view === 'lap') return renderLapForm();
  setTopbar('Data & Laporan', '');
  const l = labelData();
  main().innerHTML = `<div id="ingatSlot"></div><div id="sinkronBar"></div>
    <div class="seg seg-data" id="segData" role="tablist" aria-label="Bagian data">
      ${SUB_DATA.map((k) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === S.dataTab}" class="${k === S.dataTab ? 'active' : ''}">${l[k]}</button>`).join('')}
    </div>
    <div id="isiData"></div>`;
  $('#segData').onclick = (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b || b.dataset.t === S.dataTab) return;
    S.dataTab = b.dataset.t;
    const arah = pilihSeg($('#segData'), b);
    renderIsiData();
    animasiMasuk($('#isiData'), arah);
  };
  renderIsiData();
  renderPengingat();
  aturPil();
}
/** Isi di bawah pilihan Sounding / Laporan BA / Data Master. */
function renderIsiData() {
  if (S.dataTab === 'master') { renderMaster(); return; }
  const isS = S.dataTab === 'sounding';
  const draf = isS ? null : bacaDrafLap();
  $('#isiData').innerHTML = `
    ${draf?.lap ? `<div class="alert info draf-bar" style="margin:0 0 12px">${I.info}<span style="flex:1">Ada Laporan BA yang belum selesai diisi${draf.lap.noBaPfp ? ` (<b>${esc(draf.lap.noBaPfp)}</b>)` : ''}, terakhir diubah ${esc(new Date(draf.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}.</span>
      <button class="btn sm" id="btnDrafLanjut">Lanjutkan</button><button class="btn sm ghost" id="btnDrafBuang">Buang</button></div>` : ''}
    <input class="input search" id="q" type="search" placeholder="Cari tangki, nomor BA, kode cek…" value="${esc(S.q)}">
    <div id="list"></div>`;
  $('#btnDrafLanjut')?.addEventListener('click', () => { lanjutkanDrafLap(); go('data', { keepView: true, arah: 1 }); });
  $('#btnDrafBuang')?.addEventListener('click', async () => {
    if (!(await confirmBox('Buang isian Laporan BA yang belum disimpan?', { ok: 'Buang', danger: true }))) return;
    buangDrafLap(); renderData();
  });
  $('#q').oninput = (e) => { S.q = e.target.value; renderList(); };
  renderList();
  tandaiTunda();
  pasangFab(isS ? `${I.plus} Sounding Baru` : `${I.plus} Buat Laporan BA`, () => (isS ? go('hitung') : bukaLapForm()));
}

/** Kode cek dokumen (QR) di kartu daftar: satu baris sendiri di bawah kartu agar tidak berebut tempat dengan isi lain.
 *  Bila datanya sudah berubah sejak dicetak, baris itu sendiri jadi tombol "cetak ulang" (oranye) yang langsung membuat PDF baru,
 *  jadi petugas tidak perlu menebak harus menekan tombol yang mana. aksi: 'pdfS' (sounding) atau 'pdfL' (laporan BA). */
function htmlKode(v, aksi, id) {
  if (!v?.kode) return '';
  const kode = esc(kodeTampil(v.kode));
  if (v.usang) {
    return `<button type="button" class="item-kode usang cetak-ulang" data-a="${aksi}" data-id="${id}">${I.warn}<span class="ik-lbl">Data diubah. Ketuk untuk cetak ulang</span><span class="salin-ic">${I.chevron}</span></button>`;
  }
  const isi = `<span class="ik-lbl">Kode cek</span><b class="ik-kode">${kode}</b>`;
  // Setelan "Salin kode cek sekali ketuk": baris jadi tombol; bila mati, teksnya bisa dipilih manual seperti biasa
  return S.settings.salinKode
    ? `<button type="button" class="item-kode bisa-salin" data-a="salinKode" data-kode="${kode}" title="Ketuk untuk menyalin">${isi}<span class="salin-ic">${I.copy}</span></button>`
    : `<div class="item-kode">${isi}</div>`;
}
/** Salin teks ke clipboard; cadangan execCommand untuk browser lama / browser di dalam aplikasi. */
async function salinTeks(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { /* coba cara lama */ }
  const ta = document.createElement('textarea');
  ta.value = teks; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, teks.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}
/** Semua yang tampil di kartu bisa dicari; tiap kata harus ada, tanda baca boleh diabaikan ("8um99wj3ud", "3264121"). */
function cocokCari(q, isian) {
  const teks = isian.flat().filter(Boolean).join(' ').toLowerCase();
  const polos = teks.replace(/[^a-z0-9]+/g, '');
  return q.split(/\s+/).every((kata) => {
    const p = kata.replace(/[^a-z0-9]+/g, '');
    return teks.includes(kata) || (p.length > 2 && polos.includes(p));
  });
}
const cariMassa = (mt) => [`${kgm(mt)} KGM`, `${fmt(mt, 3)} MT`];
/** Baris rincian kartu: ikon kecil + teks. */
const barisMeta = (ikon, isi, kelas = '') => (isi ? `<div class="it-meta ${kelas}">${ikon}<span>${isi}</span></div>` : '');
/** Lencana tanggal di kiri kartu: nama hari, tanggal, bulan (bahasa aktif). Hari lebih mudah diingat daripada tanggal. */
function lencanaTgl(iso) {
  const d = iso && new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  if (!d || Number.isNaN(+d)) return '';
  const loc = { en: 'en-GB', zh: 'zh-CN' }[bahasa()] || 'id-ID';
  const hari = d.toLocaleDateString(loc, { weekday: 'short' }).replace('.', '');
  const bln = d.toLocaleDateString(loc, { month: 'short' }).replace('.', '');
  const libur = d.getDay() === 0 ? ' minggu' : '';
  return `<div class="it-tgl${libur}" data-tetap title="${esc(d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}"><small>${esc(hari)}</small><b>${d.getDate()}</b><small>${esc(bln)}</small></div>`;
}
/** Jam, tinggi & suhu cairan di kartu sounding: membedakan sounding awal/akhir tangki yang sama sekilas.
 *  Tanggal tidak diulang (sudah di lencana kiri); metode hitung tidak ditampilkan (ada di Laporan Hitung, tetap bisa dicari). */
function ukurSounding(s) {
  const h = s.hasil || {};
  const p = parseLocal(s.waktu);
  const isi = [p ? `<span class="jam" title="${esc(waktuPendek(s.waktu, s.tz))}">${I.jam}${p.hh}.${p.mi}</span>` : '', isNum(h.tinggiRata) ? `<span>${I.tinggi}${fmt(h.tinggiRata, S.settings.opts.desTinggi)} mm</span>` : '', isNum(h.suhuRata) ? `<span>${I.suhu}${fmt(h.suhuRata, S.settings.opts.desSuhu)} °C</span>` : ''].filter(Boolean);
  return `<div class="it-ukur">${isi.join('')}</div>`;
}
const cariKode = (v) => (v?.kode ? [kodeTampil(v.kode), v.kode] : []);

function renderList() {
  const q = S.q.trim().toLowerCase();
  const el = $('#list');
  if (S.dataTab === 'sounding') {
    const list = S.sounding.filter((s) => !q || cocokCari(q, ['Tangki', tr('Tangki'), s.noTangki, s.input.metode, s.perusahaan?.nama, s.lokasi, s.pegawai?.nama, s.penggunaJasa?.nama, waktuPendek(s.waktu, s.tz), tglPanjang(s.waktu), cariMassa(s.hasil.massaMT), cariKode(s.verifikasi)]));
    if (!list.length) {
      el.innerHTML = `<div class="empty">${EMPTY_ICON}<p>${S.sounding.length ? 'Tidak ada hasil pencarian.' : 'Belum ada data sounding.<br>Hitung dan simpan dari tab <b>Hitung</b>.'}</p></div>`;
      return;
    }
    el.innerHTML = list.map((s) => `
      <div class="item" data-id="${s.id}"><div class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></div>
        <div class="item-head ada-tgl">${lencanaTgl(s.waktu)}
          <div><div class="item-title">Tangki ${esc(s.noTangki)}</div>
            <div class="it-pt">${esc(s.perusahaan?.nama || '-')}</div></div>
          <div class="item-value">${kgm(s.hasil.massaMT)} KGM<small>${fmt(s.hasil.massaMT, 3)} MT</small></div>
        </div>
        ${ukurSounding(s)}
        ${htmlKode(s.verifikasi, 'pdfS', s.id)}
        <div class="item-actions">
          <button class="btn sm secondary" data-a="pdfS" data-id="${s.id}">${I.pdf} ${s.verifikasi?.usang ? 'Cetak Ulang' : 'Laporan Hitung'}</button>
          ${tombolSinkron('syncS', s.id, !!rencanaSounding(s).baru)}
          <button class="icon-btn" data-a="editS" data-id="${s.id}" title="Edit" aria-label="Edit">${I.edit}</button>
          <button class="icon-btn" data-a="dupS" data-id="${s.id}" title="Duplikat ke kalkulator" aria-label="Duplikat">${I.copy}</button>
          <button class="icon-btn danger" data-a="delS" data-id="${s.id}" title="Hapus" aria-label="Hapus">${I.trash}</button>
        </div>
      </div>`).join('');
  } else {
    const list = S.laporan.filter((r) => !q || cocokCari(q, [r.noBaPfp || `Menunggu nomor BA ${tr('Menunggu nomor BA')}`, tr('Tangki'), tr(tglPanjang(r.tglBaPfp)), r.noBaPcb, r.form3d, jenisDok(r) === '3d' ? '' : JENIS_DOK[jenisDok(r)], r.produk, r.sarkut, 'Tangki', r.pairs.map((p) => (p.awal || p.akhir)?.noTangki), (r.pairs[0].awal || r.pairs[0].akhir)?.perusahaan?.nama, tglPanjang(r.tglBaPfp), waktuPendek(r.tglBaPfp).slice(0, 10), cariMassa(r.totalMT), cariKode(r.verifikasi)]));
    if (!list.length) {
      el.innerHTML = `<div class="empty">${EMPTY_ICON}<p>${S.laporan.length ? 'Tidak ada hasil pencarian.' : 'Belum ada laporan BA.<br>Buat dari minimal satu pasangan sounding awal & akhir.'}</p></div>`;
      return;
    }
    el.innerHTML = list.map((r) => {
      const s0 = r.pairs[0].awal || r.pairs[0].akhir;
      const semua = [...new Set(r.pairs.map((p) => (p.awal || p.akhir)?.noTangki).filter(Boolean))];
      const tangki = semua.slice(0, 3).join(', ') + (semua.length > 3 ? ` +${semua.length - 3}` : '');
      return `<div class="item" data-id="${r.id}"><div class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></div>
        <div class="item-title item-nomor">${r.noBaPfp ? esc(r.noBaPfp).replace(/-/g, '\u2011').replace('/', '/<wbr>') : '<span class="badge badge-tunggu">Menunggu nomor BA</span>'}</div>
        <div class="item-head ada-tgl">${lencanaTgl(r.tglBaPfp)}
          <div><div class="it-pt">${esc(s0?.perusahaan?.nama || '-')}</div></div>
          <div class="item-value">${kgm(r.totalMT)} KGM<small>${fmt(r.totalMT, 3)} MT</small></div>
        </div>
        <div class="it-rinci">${barisMeta(I.tank, `Tangki ${esc(tangki)}`)}${barisMeta(I.kotak, esc(r.produk || ''), 'kuat')}${barisMeta(I.kapal, esc(r.sarkut || ''), 'kapal')}</div>
        ${htmlKode(r.verifikasi, 'pdfL', r.id)}
        <div class="item-actions">
          <button class="btn sm secondary" data-a="pdfL" data-id="${r.id}">${I.pdf} ${r.verifikasi?.usang ? 'Cetak Ulang' : 'Cetak PDF BA'}</button>
          ${tombolSinkron('syncL', r.id, !!rencanaBa(r).rec)}
          <button class="icon-btn" data-a="editL" data-id="${r.id}" title="Edit" aria-label="Edit">${I.edit}</button>
          <button class="icon-btn" data-a="dupL" data-id="${r.id}" title="Duplikat" aria-label="Duplikat">${I.copy}</button>
          <button class="icon-btn danger" data-a="delL" data-id="${r.id}" title="Hapus" aria-label="Hapus">${I.trash}</button>
        </div></div>`;
    }).join('');
  }
  tandaiTunda();
  el.onclick = async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const id = b.dataset.id;
    const act = b.dataset.a;
    if (act === 'salinKode') {
      const ok = await salinTeks(b.dataset.kode);
      toast(ok ? `Kode cek ${b.dataset.kode} disalin` : 'Kode tidak dapat disalin di browser ini.', ok ? 'ok' : 'err');
      return;
    }
    if (act === 'pdfS') cetakSounding(id);
    if (act === 'editS' || act === 'dupS') {
      const s = byId(S.sounding, id);
      S.calc = { ...newCalc(), ...(s.raw || {}) };
      S.editId = act === 'editS' ? id : null;
      if (act === 'dupS') { S.calc.waktu = nowLocalIso(); S.calc.catatan = ''; S.calc.t = ['', '', '']; S.calc.s = ['', '', '']; S.calc.v1 = ''; S.calc.v2 = ''; S.calc.vFraksi = ''; }
      saveDraft();
      go('hitung');
      toast(act === 'editS' ? 'Silakan ubah data lalu tekan Perbarui' : 'Data tangki disalin. Isi pengukuran baru.');
    }
    if (act === 'delS') {
      const s = byId(S.sounding, id);
      const dipakai = S.laporan.some((r) => r.pairs.some((p) => p.awalId === id || p.akhirId === id));
      const qr = s.verifikasi?.kode ? ' QR Laporan Hitung yang sudah dicetak akan berstatus DIBATALKAN sejak saat ini.' : '';
      if (await confirmBox(`Hapus sounding Tangki ${s.noTangki} (${waktuPendek(s.waktu, s.tz)})?${dipakai ? ' Data ini dipakai di laporan BA; laporan tetap menyimpan salinannya.' : ''}${qr}`, { ok: 'Hapus', danger: true })) {
        batalkanDokumen(s, 'Data sounding dihapus oleh petugas');
        await db.del('sounding', id); await loadAll(); renderData(); toast('Data dihapus');
      }
    }
    if (act === 'syncS') sinkronSounding(id);
    if (act === 'syncL') sinkronBa(id);
    if (act === 'pdfL') cetakLaporan(id);
    if (act === 'editL') bukaLapForm(byId(S.laporan, id));
    if (act === 'dupL') bukaLapForm(byId(S.laporan, id), true);
    if (act === 'delL') {
      const r = byId(S.laporan, id);
      const pusat = r.penomoran?.mode === 'pusat' && (r.noBaPfp || r.noBaPcb);
      const catatan = [pusat ? 'Nomor BA ini tercatat BATAL di register pusat dan tidak dipakai lagi.' : '',
        r.verifikasi?.kode ? 'QR BA yang sudah dicetak akan berstatus DIBATALKAN sejak saat ini.' : ''].filter(Boolean).join(' ');
      if (await confirmBox(`Hapus laporan ${r.noBaPfp || '(belum bernomor)'}? ${catatan}`, { ok: 'Hapus', danger: true }) && await mintaPin('menghapus laporan BA')) {
        batalkanDokumen(r, 'Laporan BA dihapus oleh petugas');
        if (pusat) for (const j of ['pfp', 'pcb']) if (r.penomoran[j]?.n) antre({ jenis: 'nomor', seri: r.penomoran[j].seri, n: r.penomoran[j].n, alasan: 'Laporan BA dihapus oleh petugas' });
        await db.del('laporan', id); await loadAll(); renderData(); toast('Laporan dihapus');
      }
    }
  };
}

// ------------------------------------------------------------------ penomoran BA
/**
 * Mode nomor pusat: bila Firebase aktif dan format nomor kantor profil lengkap, nomor BA-PFP & BA-PCB
 * diambil dari register pusat (Firestore nomorBa/) saat laporan disimpan, tidak bisa diketik/diubah.
 * Offline: laporan tersimpan tanpa nomor dan nomornya terbit otomatis setelah online (seperti QR).
 */
const modePusat = () => sync.aktif() && !!kantorProfil()?.formatBaSounding && !!kantorProfil()?.formatBaSampling;
const nomorTertunda = (r) => r?.penomoran?.mode === 'pusat' && (!r.noBaPfp || !r.noBaPcb);
const tahunDari = (tgl) => Number(String(tgl || '').slice(0, 4)) || new Date().getFullYear();

function nomorDari(format, n, year) {
  const f = format || '';
  return (f.includes('X') ? f.replace('X', String(n)) : f) + year;
}
function nomorBerikut(type) {
  const k = kantorProfil();
  const year = new Date().getFullYear();
  const format = type === 'pfp' ? k?.formatBaSounding : k?.formatBaSampling;
  if (!format) return '';
  const n = (S.settings.counters?.[`${type}-${k.id}-${year}`] || 0) + 1;
  return nomorDari(format, n, year);
}
async function catatNomor(type, nomor) {
  const k = kantorProfil();
  const format = type === 'pfp' ? k?.formatBaSounding : k?.formatBaSampling;
  if (!format || !format.includes('X')) return;
  const [pre, post] = format.split('X');
  const esc2 = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp('^' + esc2(pre) + '(\\d+)' + esc2(post) + '(\\d{4})$').exec(nomor);
  if (!m) return;
  const key = `${type}-${k.id}-${m[2]}`;
  const counters = { ...(S.settings.counters || {}) };
  counters[key] = Math.max(counters[key] || 0, Number(m[1]));
  await saveSettings({ counters });
}

// ------------------------------------------------------------------ form laporan
/** Hapus semua draf isian (dipanggil saat data perangkat dihapus/keluar akun). */
function hapusSemuaDraf() {
  Object.keys(localStorage).filter((k) => k === 'lapDraft' || k.startsWith('drafMaster:')).forEach((k) => localStorage.removeItem(k));
}
// Draf BA: isian yang belum disimpan disimpan di perangkat agar tidak hilang saat pindah halaman/menutup aplikasi.
const LAP_KEY = 'lapDraft';
function bacaDrafLap() { try { return JSON.parse(localStorage.getItem(LAP_KEY)); } catch { return null; } }
function tulisDrafLap(terbuka) {
  if (!S.lap) return;
  try { localStorage.setItem(LAP_KEY, JSON.stringify({ lap: S.lap, t: Date.now(), terbuka })); } catch { /* penuh */ }
}
// hanya selama form BA masih terbuka (setelah Simpan/Batal/Kembali tidak menulis lagi)
const simpanDrafLap = debounce(() => { if (S.view === 'lap') tulisDrafLap(true); }, 300);
const buangDrafLap = () => localStorage.removeItem(LAP_KEY);
function lanjutkanDrafLap() {
  const d = bacaDrafLap();
  if (!d?.lap) return false;
  S.lap = d.lap;
  S.view = 'lap';
  return true;
}

async function bukaLapForm(r = null, duplikat = false, pairs = null) {
  if (umum()) return;
  if (bacaDrafLap()?.lap) {
    const lanjut = await confirmBox('Masih ada Laporan BA yang belum selesai diisi. Lanjutkan isian tersebut?', { ok: 'Lanjutkan Draf', batal: 'Buang & Buat Baru' });
    if (lanjut) { lanjutkanDrafLap(); go('data', { keepView: true, arah: 1 }); return; }
    buangDrafLap();
  }
  const k = kantorProfil();
  const year = new Date().getFullYear();
  if (r) {
    S.lap = JSON.parse(JSON.stringify(r));
    S.lap._arsip = {};
    r.pairs.forEach((p) => {
      if (p.awal) S.lap._arsip[p.awalId] = p.awal;
      if (p.akhir) S.lap._arsip[p.akhirId] = p.akhir;
    });
    S.lap.pairs = r.pairs.map((p) => ({ awalId: p.awalId, akhirId: p.akhirId }));
    S.lap.petugas2Id = r.petugas2?.id || '';
    S.lap.saksi2Id = r.saksi2?.id || '';
    if (duplikat) {
      for (const k2 of ['id', 'penomoran', 'verifikasi', 'verifikasiLama', 'createdAt']) delete S.lap[k2];
      const pusat = modePusat();
      Object.assign(S.lap, { noBaPfp: pusat ? '' : nomorBerikut('pfp'), noBaPcb: pusat ? '' : nomorBerikut('pcb'), tglBaPfp: todayIso(), tglBaPcb: todayIso(), pairs: [{ awalId: '', akhirId: '' }] });
    }
  } else {
    S.lap = {
      pairs: pairs || [{ awalId: '', akhirId: '' }], produk: '', bentuk: '', sarkut: '', jumlahContoh: '1 botol @ 1.000 ml',
      waktuAju: nowLocalIso(), tzAju: tzDefault(), noBaPfp: modePusat() ? '' : nomorBerikut('pfp'), tglBaPfp: todayIso(),
      lokasiBa: k?.lokasiBa || '', noBaPcb: modePusat() ? '' : nomorBerikut('pcb'), tglBaPcb: todayIso(),
      form3d: k?.format3d ? k.format3d + year : '', petugas2Id: '', saksi2Id: '', _arsip: {},
    };
  }
  S.view = 'lap';
  go('data', { keepView: true, arah: 1 });
}

const cariSounding = (id) => byId(S.sounding, id) || S.lap?._arsip?.[id] || null;
const labelSounding = (s) => `${s.noTangki} · ${waktuPendek(s.waktu).replace(/\/\d\d(\d\d) /, '/$1 ')}`; // zona & hasil tampil di bawah kolom agar tidak terpotong
const infoSounding = (s) => (s ? `<span class="hint num">${esc(s.tz)} · ${fmt(s.hasil.massaMT, 3)} MT · ${kgm(s.hasil.massaMT)} KGM</span>` : '');

function opsiSounding(selId, filterFn) {
  const list = S.sounding.filter(filterFn);
  const arsip = selId && selId !== '0' && !byId(S.sounding, selId) && S.lap._arsip?.[selId];
  return (arsip ? opt(selId, `[arsip] ${labelSounding(arsip)}`, selId) : '') + list.map((s) => opt(s.id, labelSounding(s), selId)).join('');
}

/** Petugas & saksi pertama laporan = petugas & pengguna jasa pada sounding tangki pertama. */
function orangPertama(L) {
  const p = L.pairs?.[0];
  const s = p ? (p.awalId && p.awalId !== '0' ? cariSounding(p.awalId) : null) || (p.akhirId && p.akhirId !== '0' ? cariSounding(p.akhirId) : null) : null;
  return { peg: s?.pegawai || null, pj: s?.penggunaJasa || null };
}
const samaNama = (a, b) => !!a && !!b && String(a).trim().toLowerCase().replace(/\s+/g, ' ') === String(b).trim().toLowerCase().replace(/\s+/g, ' ');

function hitungPair(p) {
  const a = p.awalId === '0' ? null : cariSounding(p.awalId);
  const b = p.akhirId === '0' ? null : cariSounding(p.akhirId);
  const valid = (p.awalId === '0' || a) && (p.akhirId === '0' || b) && !(p.awalId === '0' && p.akhirId === '0');
  return { a, b, valid, hasilMT: valid ? hasilPasangan(a?.hasil.massaMT, b?.hasil.massaMT) : NaN };
}

function renderPairs() {
  const el = $('#pairs');
  const L = S.lap;
  el.innerHTML = L.pairs.map((p, i) => {
    const { a, b, valid, hasilMT } = hitungPair(p);
    // sounding yang sudah dipakai di pasangan lain pada laporan ini tidak ditawarkan lagi
    const dipakaiLain = new Set(L.pairs.flatMap((q, j) => (j === i ? [] : [q.awalId, q.akhirId])).filter((x) => x && x !== '0'));
    const akhirFilter = (s) => s.id !== p.awalId && !dipakaiLain.has(s.id) && (!a || s.noTangki.toLowerCase() === a.noTangki.toLowerCase());
    const awalFilter = (s) => s.id !== p.akhirId && !dipakaiLain.has(s.id) && (!b || s.noTangki.toLowerCase() === b.noTangki.toLowerCase());
    let peringatan = '';
    if (a && b && (a.waktu || '') > (b.waktu || '')) peringatan = '<div class="alert err">Waktu sounding akhir lebih awal dari sounding awal. Tukar pilihan awal/akhir.</div>';
    if (valid && hasilMT < 0) peringatan += '<div class="alert err">Hasil negatif: sounding akhir lebih besar dari sounding awal. Tidak mungkin untuk barang yang dikeluarkan dari tangki; periksa urutan awal/akhir.</div>';
    else if (valid && hasilMT === 0) peringatan += '<div class="alert warn">Hasil 0 MT: tidak ada barang yang keluar dari tangki ini.</div>';
    // gambar: selalu ada di tangki pertama (sebagai contoh), di tangki lain setelah ada yang dipilih
    const mt = (id, s) => (id === '0' ? 0 : s ? s.hasil.massaMT : null);
    const gambar = i === 0 || p.awalId || p.akhirId
      ? vizAwalAkhir({ awal: mt(p.awalId, a), akhir: mt(p.akhirId, b), tertukar: (valid && hasilMT < 0) || !!(a && b && (a.waktu || '') > (b.waktu || '')) }) : '';
    return `<div class="pair" data-i="${i}">
      <div class="pair-head"><span>Tangki ${i + 1}${a || b ? ` · ${esc((a || b).noTangki)}` : ''}</span>
        ${L.pairs.length > 1 ? `<button class="icon-btn danger" data-del="${i}" aria-label="Hapus pasangan">${I.trash}</button>` : ''}</div>
      <div class="grid">
        <div class="field"><label>Sounding Awal</label><select class="input" data-p="awalId">
          <option value="">— Pilih sounding awal —</option>${opt('0', 'Kosong (0 MT)', p.awalId)}${opsiSounding(p.awalId, awalFilter)}</select>${infoSounding(a)}</div>
        <div class="field"><label>Sounding Akhir</label><select class="input" data-p="akhirId">
          <option value="">— Pilih sounding akhir —</option>${opt('0', 'Kosong (0 MT)', p.akhirId)}${opsiSounding(p.akhirId, akhirFilter)}</select>${infoSounding(b)}</div>
      </div>
      ${gambar}
      <div class="pair-result"><span>Hasil sounding<br><small class="muted">awal − akhir</small></span>${valid ? duaBaris(hasilMT) : '<b>–</b>'}</div>
      ${peringatan}</div>`;
  }).join('');
  const tot = totalHasil(L.pairs.map((p) => hitungPair(p).hasilMT));
  $('#lapTotal').innerHTML = `<span>Jumlah Barang</span>${duaBaris(tot)}`;
  kunciOrang2();
}

/** Petugas/saksi yang sudah jadi orang pertama (dari sounding tangki 1) tidak bisa dipilih lagi sebagai orang kedua. */
function kunciOrang2() {
  const satu = orangPertama(S.lap);
  const atur = (sel, kecuali, label) => {
    if (!sel) return;
    for (const o of sel.options) {
      if (!o.value) continue;
      const rec = (sel.name === 'petugas2Id' ? S.pegawai : S.penggunaJasa).find((x) => x.id === o.value);
      const sama = !!kecuali && (o.value === kecuali.id || samaNama(rec?.nama, kecuali.nama));
      o.disabled = sama;
      o.textContent = sel.name === 'petugas2Id' ? `${rec?.nama || ''}${sama ? label : ''}` : `${rec ? (sama ? rec.nama : namaPJ(rec)) : ''}${sama ? label : ''}`;
      if (sama && o.selected) { sel.value = ''; S.lap[sel.name] = ''; }
    }
  };
  atur(document.querySelector('select[name=petugas2Id]'), satu.peg, ' (sudah petugas 1)');
  atur(document.querySelector('select[name=saksi2Id]'), satu.pj, ' (sudah saksi 1)');
  const info = $('#infoSaksi2');
  if (info) info.textContent = infoPJ($('select[name=saksi2Id]')?.value);
}

/** Isian dari laporan sebelumnya (terbaru dulu), untuk ditawarkan lagi. Ikut tersinkron karena diambil dari laporan. */
function pernahDipakai(k, maks = 30) {
  const ada = new Map();
  // nama dan bentuk dari data master Jenis Barang didahulukan
  if (k === 'produk' || k === 'bentuk') for (const j of S.jenisBarang) { const v = String(j[k === 'produk' ? 'nama' : 'bentuk'] || '').trim(); if (v && !ada.has(v.toLowerCase())) ada.set(v.toLowerCase(), v); }
  for (const r of S.laporan) { const v = String(r[k] || '').trim(); if (v && !ada.has(v.toLowerCase())) ada.set(v.toLowerCase(), v); }
  return [...ada.values()].slice(0, maks);
}

function renderLapForm() {
  const L = S.lap;
  $$('.fab').forEach((e) => e.remove()); // tombol "Buat Laporan BA" dari daftar tidak boleh menutupi form
  setTopbar(L.id ? 'Edit Laporan BA' : 'Laporan BA Baru', 'BA Pemeriksaan Fisik & BA Pengambilan Contoh',
    `<button class="icon-btn" id="btnBack" aria-label="Kembali">${I.back}</button><button class="icon-btn" id="btnHelp" aria-label="Panduan" title="Panduan">${I.help}</button>`);
  const satu = orangPertama(L);
  const pegOpts = S.pegawai.map((p) => {
    const sama = p.id === satu.peg?.id || samaNama(p.nama, satu.peg?.nama);
    return `<option value="${esc(p.id)}" ${p.id === L.petugas2Id ? 'selected' : ''} ${sama ? 'disabled' : ''}>${esc(p.nama)}${sama ? ' (sudah petugas 1)' : ''}</option>`;
  }).join('') + (arsipOrang(L, 'petugas2') ? `<option value="${esc(L.petugas2Id)}" selected>[arsip] ${esc(L.petugas2.nama)}</option>` : '');
  const saksiArsip = arsipOrang(L, 'saksi2') ? `<option value="${esc(L.saksi2Id)}" selected>[arsip] ${esc(L.saksi2.nama)}</option>` : '';
  // k = kunci BANTUAN (tombol ?), bawah = keterangan di bawah kolom
  const f = (label, name, val, extra = '', k = '', bawah = '') => `<div class="field ${k ? 'ada-bantu' : ''}"><label>${label}</label><input class="input" name="${name}" value="${esc(val ?? '')}" ${extra}>${bawah}${k ? tombolBantu(k) : ''}</div>`;
  // kolom dengan saran dari laporan sebelumnya: ketuk untuk mengisi
  const fSaran = (label, name, val, ph) => {
    const daftar = pernahDipakai(name);
    return `<div class="field"><label>${label}</label><input class="input" name="${name}" value="${esc(val ?? '')}" placeholder="${ph}" list="dl-${name}">
      <datalist id="dl-${name}">${daftar.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>
      <div class="saran">${daftar.filter((v) => v !== val).slice(0, 3).map((v) => `<button type="button" data-isi="${name}" data-nilai="${esc(v)}">${esc(v)}</button>`).join('')}</div></div>`;
  };
  const terkunci = nomorTerkunci(L);
  const fNomor = (name) => (!terkunci ? f('Nomor BA *', name, L[name], 'autocapitalize="characters" style="font-size:16px"', 'baNomorManual')
    : `<div class="field ada-bantu"><label>Nomor BA <span class="badge gray">otomatis</span></label>
        <input class="input panjang" value="${esc(L[name] || '')}" placeholder="Terbit saat disimpan" readonly tabindex="-1" aria-readonly="true" style="opacity:.8">
        <span class="tiny muted">${L[name] ? 'Nomor dari register pusat kantor; tidak dapat diubah.' : 'Nomor urut diambil dari register pusat kantor saat laporan disimpan. Bila offline, nomor terbit otomatis setelah online.'}</span>${tombolBantu('baNomor')}</div>`);
  main().innerHTML = `
    ${!S.sounding.length && !L.id ? `<div class="alert warn" style="margin:0 0 12px">Belum ada data sounding. Simpan sounding awal &amp; akhir dari tab Hitung terlebih dahulu.</div>` : ''}
    <div class="card">
      <div class="card-title"><h3><span class="step">1</span>Hasil Sounding per Tangki</h3>${tombolBantu('baSounding')}</div>
      <div id="pairs"></div>
      <button class="btn ghost block" id="btnAddPair">${I.plus} Tambah Tangki</button>
      <div class="total-box" id="lapTotal" style="margin-top:12px"></div>
    </div>
    <form id="fLap" autocomplete="off">
      <div class="card">
        <div class="card-title"><h3><span class="step">2</span>Data Barang & Sarana Pengangkut</h3></div>
        <div class="grid">
          ${fSaran('Jenis Barang / Produk *', 'produk', L.produk, 'Cth: RBD Palm Olein')}
          ${fSaran('Bentuk Fisik / Warna / Bau *', 'bentuk', L.bentuk, 'Cth: Cair, kuning jernih')}
          ${fSaran('Nama Sarana Pengangkut *', 'sarkut', L.sarkut, 'Cth: MT. MESON V.01/11')}
          ${f('Jumlah Contoh Barang (ml) *', 'jumlahContoh', L.jumlahContoh, 'placeholder="Cth: 1 botol @ 1.000 ml"', 'baContoh')}
          <div class="field ada-bantu"><label>Waktu Pengajuan Contoh *</label><input class="input" type="datetime-local" name="waktuAju" value="${esc(L.waktuAju)}">${tombolBantu('baWaktu')}</div>
          <div class="field"><span class="label">Zona Waktu</span>${segZona('tzAju', L.tzAju)}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3><span class="step">3</span>BA Pemeriksaan Fisik (BA-PFP)</h3></div>
        ${terkunci || kantorProfil()?.formatBaSounding ? '' : `<div class="alert info" style="margin:0 0 12px">${I.info}<span>Kode unit kantor ${esc(kantorProfil()?.kota || '')} belum diketahui, jadi nomor diketik manual. Kodenya ditambahkan lewat pembaruan aplikasi.</span></div>`}
        <div class="grid">
          ${fNomor('noBaPfp')}
          <div class="field"><label>Tanggal BA *</label><input class="input" type="date" name="tglBaPfp" value="${esc(L.tglBaPfp)}"></div>
          ${f('Tempat Penandatanganan *', 'lokasiBa', L.lokasiBa)}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3><span class="step">4</span>BA Pengambilan Contoh (BA‑PCB)</h3></div>
        <div class="grid">
          ${fNomor('noBaPcb')}
          <div class="field"><label>Tanggal BA *</label><input class="input" type="date" name="tglBaPcb" value="${esc(L.tglBaPcb)}"></div>
          <div class="field ada-bantu"><span class="label">Dasar Dokumen *</span><div class="seg zona" role="radiogroup" aria-label="Dasar Dokumen">${Object.entries(JENIS_DOK)
    .map(([v, l]) => `<label><input type="radio" name="jenisDok" value="${v}" ${v === jenisDok(L) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>${tombolBantu('baForm3d')}</div>
          ${f(`<span id="lblDok">Nomor ${JENIS_DOK[jenisDok(L)]} *</span>`, 'form3d', L.form3d, 'autocapitalize="characters" spellcheck="false" style="font-size:16px"', '', '<span class="hint" id="hintForm3d"></span>')}
          <div class="field"><label>Nomor Instruksi Pemeriksaan <span class="badge gray">opsional</span></label>
            <input class="input" name="noInstruksi" value="${esc(L.noInstruksi ?? '')}" autocapitalize="characters" placeholder="Kosongkan bila tidak ada"></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>Petugas & Saksi Tambahan <span class="badge gray">opsional</span></h3>${tombolBantu('baOrang')}</div>
        <div class="grid">
          <div class="field"><label>Petugas Pengambil Contoh 2</label><select class="input" name="petugas2Id"><option value="">— Tidak ada —</option>${pegOpts}</select>
            <button type="button" class="btn sm ghost" id="btnTambahPeg2" style="align-self:flex-start;margin-top:4px">${I.plus} Tambah petugas</button></div>
          <div class="field"><label>Saksi 2</label><select class="input" name="saksi2Id"><option value="">— Tidak ada —</option>${opsiPenggunaJasa(L.saksi2Id, satu.pj)}${saksiArsip}</select><span class="hint" id="infoSaksi2"></span>
            <button type="button" class="btn sm ghost" id="btnTambahSaksi2" style="align-self:flex-start;margin-top:4px">${I.plus} Tambah saksi</button></div>
        </div>
      </div>
      <div id="slotSegar"></div>
    </form>
    <div class="btn-row" style="margin-bottom:12px">
      <button class="btn ghost" id="btnLapBatal">Batal</button>
      <button class="btn" id="btnLapSimpan">${I.save} Simpan</button>
    </div>`;
  renderPairs();
  hitungForm3d();

  simpanDrafLap();
  $$('[data-bantu]', main()).forEach((b) => { b.onclick = () => bukaBantuan(b.dataset.bantu); });
  $('#btnHelp').onclick = () => bukaPanduan('ba');
  // Kembali: draf tetap disimpan (bisa dilanjutkan dari daftar). Batal: draf dibuang.
  $('#btnBack').onclick = () => { Object.assign(L, ambilForm($('#fLap'))); tulisDrafLap(false); S.view = null; go('data', { arah: -1 }); };
  $('#btnLapBatal').onclick = async () => {
    if (!(await confirmBox('Buang isian Laporan BA ini? Isian yang belum disimpan akan hilang.', { ok: 'Buang', danger: true }))) return;
    buangDrafLap(); S.view = null; go('data', { arah: -1 });
  };
  $('#btnAddPair').onclick = () => { L.pairs.push({ awalId: '', akhirId: '' }); renderPairs(); simpanDrafLap(); };
  $('#pairs').onchange = (e) => {
    const sel = e.target.closest('[data-p]');
    if (!sel) return;
    const i = +sel.closest('.pair').dataset.i;
    L.pairs[i][sel.dataset.p] = sel.value;
    renderPairs();
    tulisSegar();
    simpanDrafLap();
  };
  $('#pairs').onclick = (e) => {
    const b = e.target.closest('[data-del]');
    if (b) { L.pairs.splice(+b.dataset.del, 1); renderPairs(); tulisSegar(); simpanDrafLap(); }
  };
  $('#fLap').oninput = () => { Object.assign(L, ambilForm($('#fLap'))); hitungForm3d(); simpanDrafLap(); };
  $('#fLap').onchange = (e) => {
    if (e.target.name === 'jenisDok') gantiDasarDokumen(L, e.target.value);
    Object.assign(L, ambilForm($('#fLap'))); $('#infoSaksi2').textContent = infoPJ(L.saksi2Id); hitungForm3d();
    if (e.target.name === 'petugas2Id' || e.target.name === 'saksi2Id') tulisSegar();
    simpanDrafLap();
  };
  $('#fLap').onclick = (e) => {
    const b = e.target.closest('[data-isi]');
    if (!b) return;
    const f = $('#fLap').elements;
    f[b.dataset.isi].value = b.dataset.nilai;
    // memilih jenis barang dari data master: bentuk fisiknya ikut terisi bila masih kosong
    const j = b.dataset.isi === 'produk' && S.jenisBarang.find((x) => x.nama.toLowerCase() === b.dataset.nilai.toLowerCase());
    if (j?.bentuk && f.bentuk && !f.bentuk.value.trim()) f.bentuk.value = j.bentuk;
    Object.assign(L, ambilForm($('#fLap')));
    simpanDrafLap();
  };
  // petugas/saksi baru langsung dari form: tersimpan di Data Master lalu terpilih di kolomnya
  const tambahOrang = (type, kolom) => formMaster(type, null, (row) => {
    Object.assign(L, ambilForm($('#fLap')), { [kolom]: row.id });
    tulisDrafLap(true);
    const y = scrollY;
    renderLapForm();
    scrollTo(0, y);
  });
  $('#btnTambahPeg2').onclick = () => tambahOrang('pegawai', 'petugas2Id');
  $('#btnTambahSaksi2').onclick = () => tambahOrang('penggunaJasa', 'saksi2Id');
  tulisSegar();
  $('#btnLapSimpan').onclick = simpanLaporan;
}

// ------------------------------------------------------------------ data petugas & saksi terbaru dari Data Master
// Petugas 1 & saksi 1 laporan diambil dari sounding, yang menyimpan salinan data saat sounding disimpan.
// Bila golongan, jabatan, dsb. diubah di Data Master sesudahnya, laporan tetap memakai salinan lama sampai diperbarui di sini.
const BEDA_PEG = [['nama', 'nama'], ['nip', 'NIP'], ['gol', 'golongan'], ['jabatan', 'jabatan']];
const BEDA_PJ = [['nama', 'nama'], ['jabatan', 'jabatan']];
const BEDA_PR = [['nama', 'nama'], ['npwp', 'NPWP'], ['nitku', 'NITKU'], ['alamat', 'alamat']];
const segarPegawai = (lama) => { const p = lama?.id && byId(S.pegawai, lama.id); return p ? snapPegawai(p) : lama; };
const segarPJ = (lama) => { const u = lama?.id && byId(S.penggunaJasa, lama.id); return u ? { id: u.id, nama: u.nama, jabatan: u.jabatan } : lama; };
const segarPerusahaan = (lama) => {
  const p = lama?.id && byId(S.perusahaan, lama.id);
  return p ? { id: p.id, nama: p.nama, npwp: p.npwp, nitku: p.nitku || '', alamat: p.alamat } : lama;
};
/** Salinan sounding dengan petugas, pengguna jasa, dan perusahaan dari Data Master (bila datanya masih ada). */
const soundingSegar = (s) => s && { ...s, pegawai: segarPegawai(s.pegawai), penggunaJasa: segarPJ(s.penggunaJasa), perusahaan: segarPerusahaan(s.perusahaan) };
/** Kolom yang berbeda antara salinan lama dan data master: ["golongan", ...]. */
const bedaKolom = (lama, baru, kolom) => (lama && baru ? kolom.filter(([k]) => String(lama[k] ?? '').trim() !== String(baru[k] ?? '').trim()).map(([, l]) => l) : []);
/** Daftar perbedaan untuk laporan yang sedang diubah: [{ nama, kolom: [...] }]. */
/** Sounding yang diubah setelah laporan disimpan: salinan di laporan (_arsip) berbeda dengan data sounding sekarang. */
function soundingBerubah(L) {
  const out = [];
  for (const p of L.pairs || []) {
    for (const id of [p.awalId, p.akhirId]) {
      const lama = L._arsip?.[id]; const kini = id && byId(S.sounding, id);
      if (lama && kini && (kini.updatedAt || 0) > (lama.updatedAt || 0) && !out.includes(kini)) out.push(kini);
    }
  }
  return out;
}
function bedaDataMaster(L) {
  const out = []; const sudah = new Set();
  const catat = (nama, kolom, kunci) => { if (kolom.length && !sudah.has(kunci)) { sudah.add(kunci); out.push({ nama, kolom }); } };
  for (const p of L.pairs || []) {
    for (const id of [p.awalId, p.akhirId]) {
      const s = id && id !== '0' ? cariSounding(id) : null;
      if (!s) continue;
      catat(s.pegawai?.nama, bedaKolom(s.pegawai, segarPegawai(s.pegawai), BEDA_PEG), `g${s.pegawai?.id}`);
      catat(s.penggunaJasa?.nama, bedaKolom(s.penggunaJasa, segarPJ(s.penggunaJasa), BEDA_PJ), `j${s.penggunaJasa?.id}`);
      catat(s.perusahaan?.nama, bedaKolom(s.perusahaan, segarPerusahaan(s.perusahaan), BEDA_PR), `p${s.perusahaan?.id}`);
    }
  }
  // petugas 2 & saksi 2 selalu diambil ulang dari Data Master saat disimpan; tetap diberitahukan agar tidak mengejutkan
  if (L.id && L.petugas2?.id === L.petugas2Id) catat(L.petugas2.nama, bedaKolom(L.petugas2, segarPegawai(L.petugas2), BEDA_PEG), `g${L.petugas2.id}`);
  if (L.id && L.saksi2?.id === L.saksi2Id) catat(L.saksi2.nama, bedaKolom(L.saksi2, segarPJ(L.saksi2), BEDA_PJ), `j${L.saksi2.id}`);
  return out;
}
function tulisSegar() {
  const slot = $('#slotSegar');
  if (!slot) return;
  const L = S.lap;
  const beda = bedaDataMaster(L);
  const ubah = L.id ? soundingBerubah(L) : [];
  const htmlUbah = ubah.length ? `<div class="alert info" style="margin:0 0 12px">${I.info}<span><span>Sounding berikut diubah setelah laporan ini disimpan. Menyimpan laporan akan memakai data terbarunya:</span>
    ${ubah.map((x) => `<b data-tetap>${esc(x.noTangki)} · ${esc(waktuPendek(x.waktu, x.tz))} · ${fmt(x.hasil.massaMT, 3)} MT</b>`).join('<br>')}</span></div>` : '';
  if (!beda.length) { slot.innerHTML = htmlUbah; return; }
  slot.innerHTML = `${htmlUbah}<div class="card segar${L._segarkan ? ' aktif' : ''}">
    <div class="card-title"><h3><i class="ik">${I.reset}</i>Data Master Sudah Berubah</h3></div>
    <p class="small muted" style="margin:0 0 8px">Laporan ini masih memakai data saat sounding disimpan. Yang berbeda dengan Data Master:</p>
    <ul class="small segar-daftar">${beda.map((b) => `<li><b data-tetap>${esc(b.nama || '-')}</b>: ${b.kolom.map((k) => `<span>${k}</span>`).join(', ')}</li>`).join('')}</ul>
    <label class="switch" style="margin-top:10px"><span>Pakai data terbaru dari Data Master<br><span class="tiny muted">Diterapkan saat laporan disimpan, termasuk ke data sounding tangki yang dipakai.</span></span>
      <input type="checkbox" id="swSegar" ${L._segarkan ? 'checked' : ''}><span class="track"></span></label></div>`;
  $('#swSegar').onchange = (e) => { L._segarkan = e.target.checked; slot.firstElementChild.classList.toggle('aktif', L._segarkan); simpanDrafLap(); };
}

/** Petugas 2 / saksi 2 laporan yang masih dipilih tetapi sudah dihapus dari Data Master (tetap memakai salinan di laporan). */
const arsipOrang = (L, k) => {
  const id = L[`${k}Id`];
  return !!id && L[k]?.id === id && !byId(k === 'petugas2' ? S.pegawai : S.penggunaJasa, id);
};

// ------------------------------------------------------------------ Sinkronkan (tombol di kartu Sounding & Laporan BA)
// Sounding dan laporan BA menyimpan salinan data saat disimpan. Sinkronkan mengambil ulang data terkait yang terbaru:
// petugas, pengguna jasa, perusahaan, kantor, data & tabel tangki (hasil dihitung ulang dengan pembulatan sounding itu),
// dan untuk BA juga data sounding yang dipakainya. Semua yang akan berubah ditampilkan dulu untuk dikonfirmasi.
const BEDA_KANTOR = [['kantor', 'kantor'], ['kota', 'kota'], ['kanwil', 'kanwil']];
const BEDA_TANGKI = [['suhuKalibrasi', 'suhu kalibrasi'], ['tinggiMeja', 'tinggi meja'], ['muai', 'koefisien muai']];
const BEDA_VOLUME = [['v1', 'volume tabel'], ['v2', 'volume tabel berikutnya'], ['vFraksi', 'volume fraksi']];
const teksBanding = (v) => String(v ?? '').trim();
const angkaSama = (a, b) => { const x = parseNum(a); const y = parseNum(b); return isNum(x) && isNum(y) ? Math.abs(x - y) < 1e-9 : teksBanding(a) === teksBanding(b); };
/** Kolom yang berbeda beserta nilainya: [{ l, lama, baru }]. */
const bedaNilai = (lama, baru, kolom, sama = (a, b) => teksBanding(a) === teksBanding(b)) => (lama && baru
  ? kolom.filter(([k]) => !sama(lama[k], baru[k])).map(([k, l]) => ({ l, lama: teksBanding(lama[k]) || '-', baru: teksBanding(baru[k]) || '-' })) : []);
const kunciVolume = (metode) => (metode === 'fraksi' ? ['v1', 'vFraksi'] : ['v1', 'v2']);
const tampilVolume = (v) => (isNum(parseNum(v)) ? fmt(parseNum(v), 3, true) : '-');
/** Semua perbedaan antara dua versi data sounding, dikelompokkan per data: [{ kunci, jenis, nama, isi }]. */
function bedaSounding(a, b, label = '') {
  const out = [];
  const tambah = (kunci, jenis, nama, isi) => { if (isi.length) out.push({ kunci, jenis, nama, isi }); };
  tambah(`g${a.pegawai?.id}`, 'Petugas', a.pegawai?.nama, bedaNilai(a.pegawai, b.pegawai, BEDA_PEG));
  tambah(`j${a.penggunaJasa?.id}`, 'Pengguna jasa', a.penggunaJasa?.nama, bedaNilai(a.penggunaJasa, b.penggunaJasa, BEDA_PJ));
  tambah(`p${a.perusahaan?.id}`, 'Perusahaan', a.perusahaan?.nama, bedaNilai(a.perusahaan, b.perusahaan, BEDA_PR));
  tambah(`k${a.kantor?.id}`, 'Kantor', a.kantor?.kantor, bedaNilai(a.kantor, b.kantor, BEDA_KANTOR));
  const ra = a.raw || {}; const rb = b.raw || {};
  tambah(`t${a.id}`, 'Tangki', a.noTangki, [
    ...(a.noTangki !== b.noTangki ? [{ l: 'nomor tangki', lama: a.noTangki, baru: b.noTangki }] : []),
    ...bedaNilai(ra, rb, BEDA_TANGKI, angkaSama),
    ...BEDA_VOLUME.filter(([k]) => kunciVolume(rb.metode).includes(k) && !angkaSama(ra[k], rb[k])).map(([k, l]) => ({ l, lama: tampilVolume(ra[k]), baru: tampilVolume(rb[k]) })),
  ]);
  const ha = a.hasil || {}; const hb = b.hasil || {}; const o = b.opts || S.settings.opts;
  const isi = [];
  if (a.waktu !== b.waktu) isi.push({ l: 'waktu sounding', lama: waktuPendek(a.waktu, a.tz), baru: waktuPendek(b.waktu, b.tz) });
  if (teksBanding(a.lokasi) !== teksBanding(b.lokasi)) isi.push({ l: 'lokasi', lama: a.lokasi || '-', baru: b.lokasi || '-' });
  if (!angkaSama(ha.tinggiRata, hb.tinggiRata)) isi.push({ l: 'tinggi cairan', lama: `${fmt(ha.tinggiRata, o.desTinggi)} mm`, baru: `${fmt(hb.tinggiRata, o.desTinggi)} mm` });
  if (!angkaSama(ha.suhuRata, hb.suhuRata)) isi.push({ l: 'suhu cairan', lama: `${fmt(ha.suhuRata, o.desSuhu)} °C`, baru: `${fmt(hb.suhuRata, o.desSuhu)} °C` });
  if (!angkaSama(a.input?.density, b.input?.density)) isi.push({ l: 'density', lama: fmt(a.input?.density, 4), baru: fmt(b.input?.density, 4) });
  if (!angkaSama(ha.massaMT, hb.massaMT)) isi.push({ l: 'hasil', lama: `${fmt(ha.massaMT, 3)} MT`, baru: `${fmt(hb.massaMT, 3)} MT` });
  if (teksBanding(a.catatan) !== teksBanding(b.catatan)) isi.push({ l: 'catatan', lama: a.catatan || '-', baru: b.catatan || '-' });
  tambah(`s${a.id}`, 'Sounding', `${b.noTangki} · ${waktuPendek(b.waktu, b.tz)}`, isi);
  return label ? out.map((x) => (x.jenis === 'Sounding' ? { ...x, label } : x)) : out;
}
/** Isi sounding yang dibandingkan (tanpa status QR, waktu simpan, dsb.). */
const ABAI_SINKRON = new Set(['verifikasi', 'verifikasiLama', 'updatedAt', 'createdAt', 'emailPetugas']);
const isiSounding = (s) => JSON.stringify(Object.entries(s || {}).filter(([k]) => !ABAI_SINKRON.has(k) && !k.startsWith('_'))); // _ubah dsb.: catatan internal penyimpanan

/** Rencana sinkron sounding: { baru (null bila sudah sesuai), beda, catatan }. */
function rencanaSounding(s) {
  const catatan = [];
  const baru = { ...s, pegawai: segarPegawai(s.pegawai), penggunaJasa: segarPJ(s.penggunaJasa), perusahaan: segarPerusahaan(s.perusahaan) };
  if (s.pegawai?.id && !byId(S.pegawai, s.pegawai.id)) catatan.push(`Petugas ${s.pegawai.nama} sudah dihapus dari Data Master; datanya di sounding dipertahankan.`);
  if (s.penggunaJasa?.id && !byId(S.penggunaJasa, s.penggunaJasa.id)) catatan.push(`Pengguna jasa ${s.penggunaJasa.nama} sudah dihapus dari Data Master; datanya di sounding dipertahankan.`);
  const k = s.kantor && baru.pegawai?.kantorId && byId(S.kantor, baru.pegawai.kantorId);
  if (k) baru.kantor = snapKantor(k);
  // data tangki & tabel kalibrasinya; hasil dihitung ulang dengan pembulatan yang dipakai sounding ini
  const t = s.raw?.tangkiId && byId(S.tangki, s.raw.tangkiId);
  if (t) {
    const o = s.opts || S.settings.opts;
    const raw = { ...s.raw };
    if (t.nomor) raw.noTangki = t.nomor;
    for (const [kk] of BEDA_TANGKI) if (teksBanding(t[kk]) && !angkaSama(raw[kk], t[kk])) raw[kk] = t[kk];
    const r0 = hitung(calcInput(raw, o), o);
    let bisa = true;
    if (r0.tabel && (t.tabel || t.fraksi)) {
      const m = bacaTabel(t.tabel); const f = bacaTabel(t.fraksi); const baris = Math.round(r0.tabel.cmMm / 10);
      const mau = { v1: m.get(baris), v2: m.get(baris + 1), vFraksi: r0.tabel.sisaMm > 0 ? f.get(r0.tabel.sisaMm) : null };
      const pindah = s.hasil?.tabel && (s.hasil.tabel.cmMm !== r0.tabel.cmMm || s.hasil.tabel.sisaMm !== r0.tabel.sisaMm);
      for (const key of kunciVolume(raw.metode)) {
        if (mau[key] === null) continue; // fraksi 0 mm: tidak dibaca
        if (mau[key] === undefined) { if (pindah) bisa = false; continue; }
        if (!angkaSama(raw[key], mau[key])) raw[key] = angkaIsian(mau[key]);
      }
    } else if (r0.tabel && s.hasil?.tabel && s.hasil.tabel.cmMm !== r0.tabel.cmMm) bisa = false;
    if (!bisa) {
      catatan.push(`Data Tangki ${t.nomor} berubah, tetapi tabel kalibrasinya belum memuat baris untuk tinggi barunya. Perbarui lewat Edit.`);
    } else if (isiSounding({ raw }) !== isiSounding({ raw: s.raw })) {
      const r = hitung(calcInput(raw, o), o);
      if (!r.ok) catatan.push(`Data Tangki ${t.nomor} berubah, tetapi tidak bisa dihitung: ${r.err[0] || ''}. Perbarui lewat Edit.`);
      else {
        const { err, warn, ok, ...hasil } = r; void err; void warn; void ok;
        Object.assign(baru, { raw, input: calcInput(raw, o), hasil, noTangki: String(raw.noTangki || s.noTangki).trim().toUpperCase() });
      }
    }
  }
  const beda = bedaSounding(s, baru);
  return { baru: beda.length ? baru : null, beda, catatan };
}

/** Rencana sinkron laporan BA: { rec (null bila sudah sesuai), beda, catatan, sounding: [sounding yang ikut diperbarui] }. */
function rencanaBa(r) {
  const beda = []; const catatan = []; const sounding = new Map(); const sudah = new Set();
  const tambah = (list) => { for (const b of list) { const k = `${b.kunci}|${b.isi.map((x) => x.l + x.baru).join()}`; if (!sudah.has(k)) { sudah.add(k); beda.push(b); } } };
  const pairs = r.pairs.map((p) => {
    const q = { ...p };
    for (const [k, idk, label] of [['awal', 'awalId', 'awal'], ['akhir', 'akhirId', 'akhir']]) {
      const salin = p[k];
      if (!salin) continue;
      const kini = byId(S.sounding, p[idk]);
      if (!kini) { catatan.push(`Sounding ${label} Tangki ${salin.noTangki} sudah dihapus; laporan tetap memakai salinannya.`); continue; }
      const rs = sounding.has(kini.id) ? { baru: sounding.get(kini.id), catatan: [] } : rencanaSounding(kini);
      if (rs.baru) sounding.set(kini.id, rs.baru);
      for (const c of rs.catatan) if (!catatan.includes(c)) catatan.push(c);
      const target = rs.baru || kini;
      if (isiSounding(target) === isiSounding(salin)) continue;
      const d = bedaSounding(salin, target, label);
      tambah(d.length ? d : [{ kunci: `s${salin.id}`, jenis: 'Sounding', nama: `${salin.noTangki} · ${waktuPendek(salin.waktu, salin.tz)}`, label, isi: [{ l: 'data lainnya', lama: '-', baru: '✓' }] }]);
      q[k] = JSON.parse(JSON.stringify(target));
    }
    q.hasilMT = hasilPasangan(q.awal?.hasil.massaMT, q.akhir?.hasil.massaMT);
    return q;
  });
  const p2 = r.petugas2?.id && byId(S.pegawai, r.petugas2.id);
  const petugas2 = p2 ? snapPegawai(p2) : r.petugas2 || null;
  tambah(r.petugas2 ? [{ kunci: `g2${r.petugas2.id}`, jenis: 'Petugas 2', nama: r.petugas2.nama, isi: bedaNilai(r.petugas2, petugas2, BEDA_PEG) }].filter((b) => b.isi.length) : []);
  const s2 = r.saksi2?.id && byId(S.penggunaJasa, r.saksi2.id);
  const saksi2 = s2 ? { id: s2.id, nama: s2.nama, jabatan: s2.jabatan, perusahaan: byId(S.perusahaan, s2.perusahaanId)?.nama || '' } : r.saksi2 || null;
  tambah(r.saksi2 ? [{ kunci: `j2${r.saksi2.id}`, jenis: 'Saksi 2', nama: r.saksi2.nama, isi: bedaNilai(r.saksi2, saksi2, [...BEDA_PJ, ['perusahaan', 'perusahaan']]) }].filter((b) => b.isi.length) : []);
  const totalMT = totalHasil(pairs.map((p) => p.hasilMT));
  if (!angkaSama(totalMT, r.totalMT)) beda.push({ kunci: 'total', jenis: 'Laporan BA', nama: r.noBaPfp || '', isi: [{ l: 'jumlah barang', lama: `${fmt(r.totalMT, 3)} MT`, baru: `${fmt(totalMT, 3)} MT` }] });
  if (!beda.length) return { rec: null, beda, catatan, sounding: [] };
  const ref = pairs[0].awal || pairs[0].akhir;
  return { rec: { ...r, pairs, totalMT, petugas2, saksi2, kantor: ref?.kantor || r.kantor }, beda, catatan, sounding: [...sounding.values()] };
}

const tombolSinkron = (a, id, ada) => `<button class="icon-btn sinkron${ada ? ' ada' : ''}" data-a="${a}" data-id="${id}" title="${ada ? 'Ada data terbaru. Sinkronkan' : 'Sinkronkan'}" aria-label="${ada ? 'Ada data terbaru. Sinkronkan' : 'Sinkronkan'}">${I.segar}</button>`;
function htmlBeda(beda) {
  return `<ul class="sinkron-daftar">${beda.map((b) => `<li><div class="sd-judul"><span class="sd-jenis">${b.jenis}</span><b data-tetap>${esc(b.nama || '-')}</b>${b.label ? `<span class="sd-label">${b.label}</span>` : ''}</div>
    ${b.isi.map((x) => `<div class="sd-baris"><span class="sd-kolom">${x.l}</span><span class="sd-nilai" data-tetap><s>${esc(x.lama)}</s><i aria-hidden="true">→</i><b>${esc(x.baru)}</b></span></div>`).join('')}</li>`).join('')}</ul>`;
}
const htmlCatatanSinkron = (c) => (c.length ? `<div class="alert warn" style="margin:12px 0 0">${I.warn}<span>${c.map((x) => `<span class="blok">${esc(x)}</span>`).join('')}</span></div>` : '');
/** Lembar konfirmasi; selesai dengan { idSakelar: true/false } bila disetujui, atau null bila dibatalkan. */
function tanyaLembar({ title, body, ok }) {
  return new Promise((res) => {
    let done = false;
    sheet({
      title, body,
      foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" data-ok>${I.segar} ${esc(ok)}</button>`,
      onMount: (el, cl) => {
        el.querySelector('[data-ok]').onclick = () => {
          done = true;
          const pilihan = Object.fromEntries([...el.querySelectorAll('input[type=checkbox][id]')].map((i) => [i.id, i.checked]));
          cl(); res(pilihan);
        };
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); if (!done) res(null); } });
        obs.observe($('#sheet-root'), { childList: true });
      },
    });
  });
}
const laporanPemakai = (id) => S.laporan.filter((r) => r.pairs.some((p) => p.awalId === id || p.akhirId === id));
/** Simpan hasil sinkron: sounding yang berubah dulu, lalu laporan BA (salinannya ikut bertanda waktu sama). */
async function simpanSinkron(soundingBaru, recBa = null) {
  const kini = Date.now();
  for (const s of soundingBaru) {
    const b = { ...s, updatedAt: kini };
    await tandaiBilaBerubah(b, jsonLaporan(dataSounding(b)), 'Data sounding disinkronkan dengan data terbaru');
    await db.put('sounding', b);
  }
  if (recBa) {
    const ubah = new Set(soundingBaru.map((s) => s.id));
    const rec = { ...recBa, updatedAt: kini, pairs: recBa.pairs.map((p) => ({ ...p, awal: p.awal && ubah.has(p.awal.id) ? { ...p.awal, updatedAt: kini } : p.awal, akhir: p.akhir && ubah.has(p.akhir.id) ? { ...p.akhir, updatedAt: kini } : p.akhir })) };
    await tandaiBilaBerubah(rec, jsonBa(rec), 'Data laporan BA disinkronkan dengan data terbaru', jsonBa(rec, { lengkap: true }));
    await db.put('laporan', rec);
  }
}
async function sinkronSounding(id) {
  const s = byId(S.sounding, id);
  if (!s) return;
  const rs = rencanaSounding(s);
  const ba = laporanPemakai(id).map((r) => ({ r, p: rencanaBa(r) })).filter((x) => x.p.rec);
  if (!rs.baru && !ba.length) { toast(rs.catatan[0] || 'Sounding ini sudah sesuai data terbaru', rs.catatan.length ? 'err' : 'ok'); return; }
  const body = `<p class="small muted" style="margin:0 0 10px">${rs.baru ? 'Data berikut akan diperbarui dari Data Master:' : 'Sounding ini sudah sesuai Data Master, tetapi Laporan BA yang memakainya belum.'}</p>
    ${rs.baru ? htmlBeda(rs.beda) : ''}${htmlCatatanSinkron(rs.catatan)}
    ${ba.length ? `<div class="card sinkron-ba"><label class="switch"><span>Perbarui juga Laporan BA yang memakai sounding ini<br><span class="tiny muted" data-tetap>${ba.map((x) => esc(x.r.noBaPfp || tr('Menunggu nomor BA'))).join(', ')}</span></span>
      <input type="checkbox" id="swSinkronBa" checked><span class="track"></span></label></div>` : ''}
    ${s.verifikasi?.kode ? '<p class="tiny muted" style="margin:10px 2px 0">Laporan Hitung yang sudah dicetak akan bertanda "diubah"; cetak ulang agar QR-nya sesuai.</p>' : ''}`;
  const jawab = await tanyaLembar({ title: `Sinkronkan Tangki ${s.noTangki}`, body, ok: 'Sinkronkan' });
  if (!jawab) return;
  const ikutBa = ba.length > 0 && jawab.swSinkronBa !== false;
  if (ikutBa && !(await mintaPin('menyinkronkan laporan BA'))) return;
  if (rs.baru) await simpanSinkron([rs.baru]);
  await loadAll();
  let n = 0;
  if (ikutBa) {
    for (const { r } of ba) { const p = rencanaBa(byId(S.laporan, r.id)); if (p.rec) { await simpanSinkron(p.sounding, p.rec); n++; } }
    await loadAll();
  }
  renderData();
  toast(n ? `Sounding dan ${n} Laporan BA disinkronkan` : 'Sounding disinkronkan', 'ok');
}
async function sinkronBa(id) {
  const r = byId(S.laporan, id);
  if (!r) return;
  const p = rencanaBa(r);
  if (!p.rec) { toast(p.catatan[0] || 'Laporan BA ini sudah sesuai data terbaru', p.catatan.length ? 'err' : 'ok'); return; }
  const body = `<p class="small muted" style="margin:0 0 10px">Data berikut akan diperbarui dari Data Master dan data sounding terbaru:</p>
    ${htmlBeda(p.beda)}${htmlCatatanSinkron(p.catatan)}
    ${p.sounding.length ? `<p class="tiny muted" style="margin:10px 2px 0"><span class="blok">Data sounding yang dipakai ikut diperbarui agar Laporan Hitung sama dengan BA:</span>
      <span class="blok" data-tetap>${p.sounding.map((x) => esc(`${x.noTangki} · ${waktuPendek(x.waktu, x.tz)}`)).join('<br>')}</span></p>` : ''}
    ${r.verifikasi?.kode ? '<p class="tiny muted" style="margin:6px 2px 0">BA yang sudah dicetak akan bertanda "diubah"; cetak ulang agar QR-nya sesuai.</p>' : ''}`;
  if (!(await tanyaLembar({ title: `Sinkronkan ${r.noBaPfp || 'Laporan BA'}`, body, ok: 'Sinkronkan' }))) return;
  if (!(await mintaPin('menyinkronkan laporan BA'))) return;
  await simpanSinkron(p.sounding, p.rec);
  await loadAll();
  renderData();
  toast('Laporan BA disinkronkan', 'ok', { label: 'Buat PDF', fn: () => cetakLaporan(id) });
}

/** Nomor Form 3D yang lengkap paling sedikit sekian karakter (tanpa spasi). */
const MIN_FORM3D = 23;
const panjangForm3d = (v) => String(v || '').replace(/\s/g, '').length;
/** Dasar dokumen BA-PCB: Form 3D (pemeriksaan sebelum PEB), PEB, atau PIB. Nomornya tetap di kolom form3d. */
const JENIS_DOK = { '3d': 'Form 3D', peb: 'PEB', pib: 'PIB' };
const CONTOH_NO_DOK = 'Cth: 123456 tanggal 18-12-2026';
const jenisDok = (r) => (JENIS_DOK[r?.jenisDok] ? r.jenisDok : '3d');
/** Tiap jenis dokumen punya isian sendiri selama form terbuka: pindah lalu kembali tidak menghapus yang sudah diketik. */
function gantiDasarDokumen(L, baru) {
  const kolom = $('#fLap').elements.form3d;
  const k = kantorProfil();
  L._noDok = { ...(L._noDok || {}), [jenisDok(L)]: kolom.value };
  kolom.value = L._noDok[baru] ?? (baru === '3d' && k?.format3d ? k.format3d + new Date().getFullYear() : '');
  L.jenisDok = baru;
  $('#lblDok').textContent = `Nomor ${JENIS_DOK[baru]} *`;
  hitungForm3d();
}
function hitungForm3d() {
  const el = $('#hintForm3d');
  if (!el) return;
  const n = panjangForm3d(S.lap.form3d);
  const kolom = $('#fLap')?.elements.form3d;
  if (jenisDok(S.lap) !== '3d') {
    // PEB/PIB: nomor pendaftaran 6 angka beserta tanggal daftarnya (salin dari dokumen; bukan nomor aju)
    if (kolom) kolom.placeholder = CONTOH_NO_DOK;
    el.textContent = n ? `${n} karakter · nomor pendaftaran 6 angka beserta tanggalnya` : 'Nomor pendaftaran 6 angka beserta tanggalnya, salin dari dokumen';
    return;
  }
  if (kolom) kolom.placeholder = '';
  el.textContent = n >= MIN_FORM3D ? `${n} karakter` : `${n} dari minimal ${MIN_FORM3D} karakter`;
}

/** Nomor BA di form tidak bisa diketik: laporan bernomor pusat, atau laporan baru saat mode pusat aktif. */
const nomorTerkunci = (L) => L.penomoran?.mode === 'pusat' || (!L.id && modePusat());

async function simpanLaporan() {
  const L = S.lap;
  Object.assign(L, ambilForm($('#fLap')));
  const pairs = L.pairs.map((p) => ({ ...p, ...hitungPair(p) }));
  const err = [];
  if (pairs.some((p) => !p.valid)) err.push('Lengkapi pilihan sounding awal & akhir setiap tangki (keduanya tidak boleh kosong).');
  const terkunci = nomorTerkunci(L);
  const wajib = { produk: 'Jenis barang', bentuk: 'Bentuk fisik', sarkut: 'Nama sarana pengangkut', jumlahContoh: 'Jumlah contoh', waktuAju: 'Waktu pengajuan contoh', noBaPfp: 'Nomor BA-PFP', tglBaPfp: 'Tanggal BA-PFP', lokasiBa: 'Tempat penandatanganan', noBaPcb: 'Nomor BA-PCB', tglBaPcb: 'Tanggal BA-PCB', form3d: `Nomor ${JENIS_DOK[jenisDok(L)]}` };
  if (terkunci) { delete wajib.noBaPfp; delete wajib.noBaPcb; }
  const kosong = Object.entries(wajib).filter(([k]) => !String(L[k] || '').trim()).map(([, v]) => v);
  if (kosong.length) err.push(`${kosong.join(', ')} belum diisi.`);
  if (!terkunci && (/X\//.test(L.noBaPfp) || /X\//.test(L.noBaPcb))) err.push('Nomor BA masih mengandung "X". Ganti dengan nomor urut.');
  {
    const satu = orangPertama(L);
    const p2 = byId(S.pegawai, L.petugas2Id);
    const s2 = byId(S.penggunaJasa, L.saksi2Id);
    if (p2 && (p2.id === satu.peg?.id || samaNama(p2.nama, satu.peg?.nama))) err.push(`Petugas Pengambil Contoh 2 (${p2.nama}) sama dengan petugas pertama. Pilih petugas lain atau "Tidak ada".`);
    if (s2 && (s2.id === satu.pj?.id || samaNama(s2.nama, satu.pj?.nama))) err.push(`Saksi 2 (${s2.nama}) sama dengan saksi pertama. Pilih saksi lain atau "Tidak ada".`);
  }
  pairs.forEach((p, i) => {
    if (!p.valid) return;
    if (p.a && p.b && (p.a.waktu || '') > (p.b.waktu || '')) err.push(`Tangki ${i + 1}: waktu sounding akhir lebih awal dari sounding awal.`);
    if (p.hasilMT < 0) err.push(`Tangki ${i + 1}: hasil negatif (sounding akhir lebih besar dari awal).`);
  });
  if (!err.length && pairs.every((p) => p.hasilMT === 0)) err.push('Jumlah barang 0 MT. Tidak ada barang yang diperiksa.');
  if (err.length) {
    sheet({ title: 'Data belum lengkap', body: `<div class="alert err" style="margin:0"><ul>${err.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`, foot: '<button class="btn" data-close>OK</button>' });
    return;
  }
  const warn = [];
  if (pairs.some((p) => p.hasilMT === 0)) warn.push('Ada tangki dengan hasil 0 MT.');
  if (jenisDok(L) === '3d' && panjangForm3d(L.form3d) < MIN_FORM3D) warn.push(`Nomor Form 3D tampaknya belum lengkap (kurang dari ${MIN_FORM3D} karakter).`);
  const dup = !terkunci && S.laporan.find((r) => r.id !== L.id && r.noBaPfp && r.noBaPfp.toUpperCase() === L.noBaPfp.toUpperCase());
  if (dup) warn.push(`Nomor BA-PFP ${L.noBaPfp} sudah dipakai laporan lain.`);
  if (warn.length && !(await confirmBox(`${warn.join(' ')} Tetap simpan?`, { ok: 'Tetap Simpan' }))) return;
  if (!(await mintaPin(L.id ? 'menyimpan perubahan laporan BA' : 'membuat laporan BA'))) return;
  // petugas/saksi/perusahaan terbaru dari Data Master: sounding tangki ikut diperbarui agar Laporan Hitung sama dengan BA
  if (L._segarkan) {
    for (const p of pairs) {
      for (const k of ['a', 'b']) {
        if (!p[k]) continue;
        const baru = soundingSegar(p[k]);
        if (JSON.stringify(baru) === JSON.stringify(p[k])) continue;
        if (byId(S.sounding, baru.id)) {
          baru.updatedAt = Date.now();
          await tandaiBilaBerubah(baru, jsonLaporan(dataSounding(baru)), 'Data petugas atau saksi diperbarui dari Data Master');
          await db.put('sounding', baru);
        }
        p[k] = baru;
      }
    }
  }

  const prev = L.id ? byId(S.laporan, L.id) : null;
  const ref = pairs[0].a || pairs[0].b;
  const p2 = byId(S.pegawai, L.petugas2Id);
  const sk2 = byId(S.penggunaJasa, L.saksi2Id);
  // sudah dihapus dari Data Master tetapi masih dipilih: pakai salinan lama, jangan hilang diam-diam
  const p2Snap = p2 ? snapPegawai(p2) : arsipOrang(L, 'petugas2') ? L.petugas2 : null;
  const sk2Snap = sk2 ? { id: sk2.id, nama: sk2.nama, jabatan: sk2.jabatan, perusahaan: byId(S.perusahaan, sk2.perusahaanId)?.nama || '' } : arsipOrang(L, 'saksi2') ? L.saksi2 : null;
  const rec = {
    id: L.id || uid(),
    createdAt: prev?.createdAt || Date.now(),
    updatedAt: Date.now(),
    pairs: pairs.map((p) => ({
      awalId: p.awalId, akhirId: p.akhirId,
      awal: p.a ? JSON.parse(JSON.stringify(p.a)) : null,
      akhir: p.b ? JSON.parse(JSON.stringify(p.b)) : null,
      hasilMT: p.hasilMT,
    })),
    totalMT: totalHasil(pairs.map((p) => p.hasilMT)),
    produk: titleCase(L.produk), bentuk: L.bentuk, sarkut: L.sarkut, jumlahContoh: L.jumlahContoh,
    waktuAju: L.waktuAju, tzAju: L.tzAju,
    noBaPfp: terkunci ? (prev?.noBaPfp || '') : L.noBaPfp.toUpperCase(), tglBaPfp: L.tglBaPfp, lokasiBa: titleCase(L.lokasiBa),
    noBaPcb: terkunci ? (prev?.noBaPcb || '') : L.noBaPcb.toUpperCase(), tglBaPcb: L.tglBaPcb, form3d: L.form3d.trim().toUpperCase(),
    ...(jenisDok(L) === '3d' ? {} : { jenisDok: jenisDok(L) }),
    noInstruksi: String(L.noInstruksi || '').trim().toUpperCase(),
    petugas2: p2Snap,
    saksi2: sk2Snap,
    kantor: ref?.kantor || snapKantor(kantorProfil()),
  };
  if (terkunci) rec.penomoran = penomoranBaru(prev?.penomoran, rec);
  // QR yang sudah terbit: pertahankan kodenya; bila isinya berubah, QR lama ditandai "diubah"
  if (prev?.verifikasi) rec.verifikasi = prev.verifikasi;
  if (prev?.verifikasiLama) rec.verifikasiLama = prev.verifikasiLama;
  await tandaiBilaBerubah(rec, jsonBa(rec), 'Data laporan BA diubah oleh petugas', jsonBa(rec, { lengkap: true }));
  await db.put('laporan', rec);
  buangDrafLap();
  if (!terkunci) {
    await catatNomor('pfp', rec.noBaPfp);
    await catatNomor('pcb', rec.noBaPcb);
  }
  await loadAll();
  S.view = null;
  S.dataTab = 'laporan';
  go('data');
  if (nomorTertunda(rec)) {
    toast(navigator.onLine && sync.siap() && S.akun?.uid ? 'Laporan tersimpan. Mengambil nomor BA dari server…' : 'Laporan tersimpan. Nomor BA terbit otomatis setelah perangkat online.', navigator.onLine ? '' : 'err');
    prosesServer();
  } else toast('Laporan BA tersimpan', 'ok', { label: 'Buat PDF', fn: () => cetakLaporan(rec.id) });
}

/** Data penomoran pusat sebuah laporan: format & tahun per jenis; n & seri terisi setelah nomor terbit. */
function penomoranBaru(lama, rec) {
  const k = kantorProfil();
  const p = lama ? JSON.parse(JSON.stringify(lama)) : { mode: 'pusat', kantorId: k?.id || '' };
  const isi = (j, format, tgl) => {
    if (p[j]?.n) return; // sudah terbit: tidak berubah
    p[j] = { format: p[j]?.format || format, tahun: tahunDari(tgl) };
  };
  isi('pfp', k?.formatBaSounding, rec.tglBaPfp);
  isi('pcb', k?.formatBaSampling, rec.tglBaPcb);
  return p;
}

// ------------------------------------------------------------------ status QR & antrean server
/**
 * Bila isi dokumen (yang sudah punya QR terbit) berubah, tandai QR lama "diubah" di server.
 * Rekaman tetap menyimpan kode lama agar saat dicetak ulang kode baru dicatat sebagai penggantinya.
 */
async function tandaiBilaBerubah(rec, dSidik, alasan, dSidikLengkap = null) {
  const v = rec.verifikasi;
  if (!v?.kode || v.usang) return;
  if (v.hx && dSidikLengkap ? (await sidik(dSidikLengkap)) === v.hx : (await sidik(dSidik)) === v.h) return;
  rec.verifikasi = { ...v, usang: true };
  antre({ jenis: 'verif', kode: v.kode, status: 'diubah', alasan });
}
/** Data dihapus: semua QR yang pernah terbit untuk data ini dibatalkan. */
function batalkanDokumen(rec, alasan) {
  for (const kode of [rec?.verifikasi?.kode, ...(rec?.verifikasiLama || [])].filter(Boolean)) {
    antre({ jenis: 'verif', kode, status: 'dibatalkan', alasan });
  }
}

// Perubahan status di server dikerjakan lewat antrean (tersimpan di perangkat) agar tetap jalan saat offline.
const KUNCI_ANTRE = 'antreanServer';
function bacaAntre() { try { return JSON.parse(localStorage.getItem(KUNCI_ANTRE)) || []; } catch { return []; } }
function tulisAntre(a) { try { localStorage.setItem(KUNCI_ANTRE, JSON.stringify(a)); } catch { /* penuh */ } }
function antre(op) {
  if (!sync.aktif() || !S.akun?.uid) return;
  tulisAntre([...bacaAntre(), { ...op, id: uid(), uid: S.akun.uid }]);
  prosesServer();
}

let prosesBerjalan = null;
/** Kirim antrean status & ambil nomor BA yang tertunda. Aman dipanggil berkali-kali. */
function prosesServer() {
  if (!sync.aktif() || !sync.siap() || !S.akun?.uid || !navigator.onLine) return Promise.resolve();
  prosesBerjalan ||= jalankanServer().finally(() => { prosesBerjalan = null; });
  return prosesBerjalan;
}
async function jalankanServer() {
  const tolak = (e) => {
    if (e?.code === 'permission-denied') {
      if (!S.aturanLama) toast('Server menolak: aturan database (firestore.rules) perlu diperbarui di Firebase Console. Nomor BA & status QR menunggu sampai aturan dipasang.', 'err');
      S.aturanLama = true;
    } else console.warn('server', e);
  };
  // baca ulang antrean setiap putaran: operasi yang ditambahkan selama proses ikut dikerjakan
  for (let op; (op = bacaAntre().find((x) => x.uid === S.akun.uid));) {
    try {
      if (op.jenis === 'verif') await sync.ubahStatusVerifikasi(op);
      else if (op.jenis === 'nomor') await sync.batalkanNomor(op);
      tulisAntre(bacaAntre().filter((x) => x.id !== op.id));
    } catch (e) { tolak(e); return; }
  }
  const terbit = [];
  for (const r0 of S.laporan.filter(nomorTertunda)) {
    try {
      const p = JSON.parse(JSON.stringify(r0.penomoran));
      const nomor = { pfp: r0.noBaPfp, pcb: r0.noBaPcb };
      for (const j of ['pfp', 'pcb']) {
        if (nomor[j] || !p[j]?.format) continue;
        const { format, tahun } = p[j];
        const awal = (S.settings.counters?.[`${j}-${p.kantorId}-${tahun}`] || 0) + 1;
        const { n, seri } = await sync.ambilNomor({ format, tahun, kunci: `${r0.id}_${j}`, awal, nomorDari: (x) => nomorDari(format, x, tahun) });
        p[j] = { ...p[j], n, seri };
        nomor[j] = nomorDari(format, n, tahun);
      }
      const kini = await db.get('laporan', r0.id);
      if (!kini) { // dihapus selagi nomor diambil: nomor langsung dibatalkan
        for (const j of ['pfp', 'pcb']) if (p[j]?.n) await sync.batalkanNomor({ seri: p[j].seri, n: p[j].n, alasan: 'Laporan BA dihapus sebelum nomor tercatat' }).catch(() => {});
        continue;
      }
      await db.put('laporan', { ...kini, noBaPfp: nomor.pfp, noBaPcb: nomor.pcb, penomoran: p });
      terbit.push(nomor.pfp);
    } catch (e) { tolak(e); break; }
  }
  if (terbit.length) {
    S.aturanLama = false;
    await loadAll();
    if (S.tab === 'data' && !S.view) renderData(); else renderPengingat();
    toast(`Nomor BA terbit: ${terbit.join(', ')}`, 'ok', terbit.length === 1 ? { label: 'Buat PDF', fn: () => cetakLaporan(S.laporan.find((r) => r.noBaPfp === terbit[0])?.id) } : undefined);
  }
}
window.addEventListener('online', () => setTimeout(prosesServer, 1500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') prosesServer(); });

// ------------------------------------------------------------------ pengingat data belum sinkron (1, 3, 7 hari)
const HARI_MS = 864e5;
const KUNCI_INGAT = 'ingatTunda'; // { id: tingkat terakhir yang sudah diingatkan }
const tingkatTunda = (t) => { const h = (Date.now() - t) / HARI_MS; return h >= 7 ? 7 : h >= 3 ? 3 : h >= 1 ? 1 : 0; };

/** Sounding/laporan yang belum sampai ke server, dan laporan yang belum mendapat nomor BA: [{ id, t, label, nomor }]. */
function dataTertunda() {
  if (!sync.aktif()) return [];
  const m = new Map();
  for (const { store, id, t } of sync.belumTerkirim()) if (byId(S[store], id)) m.set(id, { id, t, store });
  for (const r of S.laporan.filter(nomorTertunda)) m.set(r.id, { id: r.id, store: 'laporan', nomor: true, t: Math.min(m.get(r.id)?.t || Infinity, r.createdAt || r.updatedAt || Date.now()) });
  return [...m.values()].sort((a, b) => a.t - b.t).map((x) => {
    const r = byId(S[x.store], x.id);
    return { ...x, label: x.store === 'laporan' ? `${r.noBaPfp || `Laporan BA ${r.produk}`} · ${tglPanjang(r.tglBaPfp)}` : `Sounding tangki ${r.noTangki} · ${waktuPendek(r.waktu, r.tz)}` };
  });
}
function teksTunda(list) {
  const nomor = list.filter((x) => x.nomor).length;
  const kirim = list.length - nomor;
  return [nomor ? `${nomor} laporan BA belum mendapat nomor` : '', kirim ? `${kirim} data belum terkirim ke server` : ''].filter(Boolean).join(' dan ');
}

/** Simpan ringkasannya untuk service worker (notifikasi saat aplikasi tertutup) & angka di ikon aplikasi. */
const titipkanTunda = debounce(async (list) => {
  await db.kvSet('tunda', list.map(({ id, t, nomor }) => ({ id, t, nomor: !!nomor })));
  if (navigator.setAppBadge) (list.length ? navigator.setAppBadge(list.length) : navigator.clearAppBadge()).catch(() => {});
  if (list.length && !navigator.onLine && !S.notifMati && 'Notification' in window && Notification.permission === 'granted') {
    navigator.serviceWorker?.ready.then((reg) => reg.sync?.register('tunda-online')).catch(() => {});
  }
}, 800);

/** Kotak pengingat di tab Hitung & Laporan; tampil selama ada data yang tertunda 1 hari atau lebih. */
/** Kartu di tab Laporan yang datanya belum sampai ke server: diwarnai dan diberi tanda. */
function tandaiTunda(semua = dataTertunda()) {
  const ids = new Set(semua.filter((x) => !x.nomor || sync.belumTerkirim().some((b) => b.id === x.id)).map((x) => x.id));
  const nomor = new Set(semua.filter((x) => x.nomor).map((x) => x.id));
  for (const el of $$('#list .item[data-id]')) {
    const id = el.dataset.id;
    const tunda = ids.has(id) || nomor.has(id);
    el.classList.toggle('tunda', tunda);
    const t = $('.tunda-tanda', el);
    t.hidden = !tunda;
    if (tunda) $('span', t).textContent = ids.has(id) ? 'Belum sinkron ke server' : 'Belum sinkron: menunggu nomor BA dari server';
  }
}

function renderPengingat() {
  const semua = dataTertunda();
  if (sync.aktif()) titipkanTunda(semua);
  tandaiTunda(semua);
  renderSinkronBar(semua);
  const el = $('#ingatSlot');
  if (!el) return;
  const list = semua.filter((x) => tingkatTunda(x.t));
  if (!list.length) { el.innerHTML = ''; return; }
  const tk = tingkatTunda(list[0].t);
  const hari = Math.floor((Date.now() - list[0].t) / HARI_MS);
  el.innerHTML = `<div class="ingat t${tk}" role="status"><b>Belum sinkron selama ${hari} hari</b>
    <p>${teksTunda(list)}. ${S.aturanLama ? 'Aturan database di Firebase perlu diperbarui oleh admin.' : navigator.onLine ? 'Biarkan aplikasi terbuka sampai selesai terkirim.' : 'Sambungkan internet agar data terkirim dan nomor BA terbit.'}</p>
    <div class="ingat-btn"><button class="btn sm" data-sinkron>Sinkronkan</button><button class="btn sm ghost" data-rinci>Lihat rincian</button></div></div>`;
  $('[data-sinkron]', el).onclick = sinkronkanSekarang;
  $('[data-rinci]', el).onclick = () => bukaRincianTunda();
}
/** Tab Laporan: satu tombol untuk menyinkronkan semua sounding & laporan BA yang belum sampai ke server.
 *  Tidak tampil bila kotak pengingat (tertunda >= 1 hari) sudah ada, karena kotak itu punya tombol yang sama. */
function renderSinkronBar(semua) {
  const el = $('#sinkronBar');
  if (!el) return;
  if (!semua.length || semua.some((x) => tingkatTunda(x.t))) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="sinkron-bar" role="status">${I.awan}<span>${semua.length} data belum sinkron ke server</span>
    <button class="btn sm" data-sinkron>Sinkronkan semua</button></div>`;
  $('[data-sinkron]', el).onclick = sinkronkanSekarang;
}
let sedangSinkron = false;
async function sinkronkanSekarang() {
  if (sedangSinkron) return;
  sedangSinkron = true;
  for (const b of $$('[data-sinkron]')) { b.disabled = true; b.textContent = 'Menyinkronkan…'; }
  try { await sinkronkanInti(); } finally { sedangSinkron = false; renderPengingat(); }
}
async function sinkronkanInti() {
  if (!navigator.onLine) { toast('Perangkat masih offline. Sambungkan internet dulu.', 'err'); return; }
  if (!sync.siap()) { location.reload(); return; } // aplikasi dibuka saat offline: muat ulang agar tersambung ke server
  toast('Menyinkronkan…');
  await prosesServer();
  await new Promise((res) => setTimeout(res, 2500));
  renderPengingat();
  const sisa = dataTertunda();
  toast(sisa.length ? `Masih tertunda: ${teksTunda(sisa)}` : 'Semua data sudah sinkron', sisa.length ? 'err' : 'ok');
}
function bukaRincianTunda(judul = 'Data Belum Sinkron') {
  const list = dataTertunda();
  const bisaNotif = 'Notification' in window && Notification.permission === 'default';
  sheet({
    title: judul,
    body: `<p class="small muted" style="margin:0 0 4px">Data aman di perangkat ini, tetapi belum ada di server. Jangan hapus data browser atau meng-uninstall aplikasi sebelum sinkron.</p>
      ${list.map((x) => `<div class="list-row"><div><b>${esc(x.label)}</b><div class="tiny muted">${x.nomor ? 'Belum mendapat nomor BA' : 'Belum terkirim'} · sejak ${esc(new Date(x.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}</div></div></div>`).join('')}
      ${bisaNotif ? '<button class="btn secondary block" id="btnNotifR" style="margin-top:12px">Aktifkan notifikasi pengingat</button>' : ''}`,
    foot: '<button class="btn ghost" data-close>Nanti</button><button class="btn" id="btnSinkronR">Sinkronkan</button>',
    onMount: (el, close) => {
      $('#btnSinkronR', el).onclick = () => { close(); sinkronkanSekarang(); };
      $('#btnNotifR', el)?.addEventListener('click', async (e) => { const b = e.currentTarget; await aktifkanNotif(); b.remove(); });
    },
  });
}
/** Saat aplikasi dibuka: ingatkan sekali untuk setiap tingkat (1, 3, 7 hari) per data. */
function munculkanPengingat() {
  if (!S.pegawai.length || S.view || $('#sheet-root').children.length) return;
  let sudah = {};
  try { sudah = JSON.parse(localStorage.getItem(KUNCI_INGAT)) || {}; } catch { /* abaikan */ }
  const list = dataTertunda().filter((x) => tingkatTunda(x.t));
  const baru = list.some((x) => tingkatTunda(x.t) > (sudah[x.id] || 0));
  localStorage.setItem(KUNCI_INGAT, JSON.stringify(Object.fromEntries(list.map((x) => [x.id, tingkatTunda(x.t)]))));
  if (baru) bukaRincianTunda(`Belum Sinkron ${Math.floor((Date.now() - list[0].t) / HARI_MS)} Hari`);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.tab) setTimeout(munculkanPengingat, 8000); });

/** Notifikasi sistem. Pemeriksaan berkala saat aplikasi tertutup hanya didukung Chrome Android pada aplikasi terpasang. */
/** Dimatikan dari Setelan: izin browser tetap ada, tetapi aplikasi & service worker tidak mengirim notifikasi. */
const KV_NOTIF_MATI = 'notifMati';
async function aktifkanNotif() {
  if (!('Notification' in window)) { toast('Perangkat ini tidak mendukung notifikasi', 'err'); return; }
  if ((await Notification.requestPermission()) !== 'granted') { toast('Izin notifikasi ditolak. Ubah di pengaturan browser bila diperlukan.', 'err'); return; }
  await db.kvDel(KV_NOTIF_MATI);
  S.notifMati = false;
  await daftarkanCekBerkala();
  toast('Notifikasi pengingat aktif', 'ok');
}
async function daftarkanCekBerkala() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    await reg?.periodicSync?.register('cek-tunda', { minInterval: 12 * 36e5 });
  } catch { /* tidak didukung / belum terpasang: pengingat tetap muncul saat aplikasi dibuka */ }
}
async function hentikanCekBerkala() {
  try { await (await navigator.serviceWorker?.ready)?.periodicSync?.unregister('cek-tunda'); } catch { /* tidak didukung */ }
}
function htmlNotif() {
  if (!('Notification' in window)) return '';
  const st = Notification.permission;
  const ket = 'Diingatkan bila ada data yang belum sinkron selama 1, 3, dan 7 hari.';
  if (st === 'granted') return `<label class="switch" style="margin-top:12px"><span>Notifikasi pengingat<br><span class="tiny muted">${ket}</span></span>
    <input type="checkbox" id="swNotif"${S.notifMati ? '' : ' checked'}><span class="track"></span></label>`;
  if (st === 'denied') return `<p class="tiny muted" style="margin:10px 2px 0">Notifikasi diblokir di browser. Pengingat tetap tampil saat aplikasi dibuka.</p>`;
  return `<button class="btn secondary block" id="btnNotif" style="margin-top:10px">Aktifkan notifikasi pengingat</button><p class="tiny muted" style="margin:6px 2px 0">${ket}</p>`;
}

// ------------------------------------------------------------------ PDF
/**
 * Terbitkan kode verifikasi untuk QR Laporan Hitung (butuh login & internet).
 * Kode disimpan di rekaman sounding sehingga cetak ulang memakai kode yang sama selama datanya tidak berubah.
 * dSidikLengkap (BA sejak v2.10): isi PDF selengkapnya, karena PDF-nya bisa dicetak ulang dari halaman verifikasi.
 * Mengembalikan null bila tidak bisa (QR lalu memakai tautan berisi data, tanpa verifikasi server).
 */
/** Kode cek Laporan Hitung yang masih berlaku untuk sounding (dari data terbaru di perangkat), '' bila belum dicetak. */
const kodeHitung = (s) => {
  const v = (s && byId(S.sounding, s.id))?.verifikasi;
  return v?.kode && !v.usang ? v.kode : '';
};
async function siapkanVerifikasi(s, store, d, dSidik, dSidikLengkap = null) {
  if (!sync.aktif() || !S.akun) return null;
  try {
    const h = await sidik(dSidik);
    const hx = dSidikLengkap ? await sidik(dSidikLengkap) : null;
    const v0 = s.verifikasi;
    const sama = v0?.hx && hx ? v0.hx === hx : v0?.h === h; // QR BA sebelum v2.10 hanya punya h
    let kode = sama && !v0.usang ? v0.kode : null;
    if (!kode) {
      toast('Mendaftarkan kode verifikasi dokumen…');
      kode = kodeAcak();
      if (!(await sync.terbitkanVerifikasi(kode, d))) {
        toast('Kode verifikasi belum bisa didaftarkan (periksa internet). QR berisi data tanpa verifikasi; cetak ulang saat online.', 'err');
        return null;
      }
      const rec = byId(store === 'laporan' ? S.laporan : S.sounding, s.id);
      const lama = s.verifikasi?.kode;
      if (lama && lama !== kode) antre({ jenis: 'verif', kode: lama, status: 'diubah', pengganti: kode, alasan: 'Data diubah dan dicetak ulang' });
      if (rec) {
        const verifikasiLama = lama && lama !== kode ? [...(rec.verifikasiLama || []), lama] : rec.verifikasiLama;
        await db.put(store, { ...rec, verifikasi: { kode, h, ...(hx ? { hx } : {}) }, ...(verifikasiLama ? { verifikasiLama } : {}) });
        await loadAll();
        gambarUlangDaftar(); // kode lama yang dicoret langsung berganti kode baru di kartu, tanpa memuat ulang aplikasi
      }
    }
    const url = tautanVerifikasi(kode);
    return { kode, url, kodeTampil: kodeTampil(kode), situs: new URL('lihat.html', document.baseURI).href.replace(/^https?:\/\//, '') };
  } catch (e) { console.warn('verifikasi', e); return null; }
}

/** Data sounding untuk QR: email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas. */
const dataSounding = (s) => ({ ...s, emailPetugas: s.emailPetugas || S.akun?.email || '' });

async function cetakSounding(id) {
  const s = byId(S.sounding, id);
  if (!s) return;
  try {
    // email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas
    const data = dataSounding(s);
    const verifikasi = await siapkanVerifikasi(data, 'sounding', jsonLaporan(data, { bulat: true }), jsonLaporan(data));
    const doc = await pdfLaporanHitung(data, { verifikasi });
    tampilkanPdf(doc.output(), namaFile('Laporan Hitung', `Tangki ${s.noTangki}`, verifikasi?.kodeTampil), `Laporan Hitung Tangki ${s.noTangki}`);
  } catch (e) { console.error(e); toast('Gagal membuat PDF: ' + e.message, 'err'); }
}
async function cetakLaporan(id) {
  let r = byId(S.laporan, id);
  if (!r) return;
  try {
    if (nomorTertunda(r)) { await prosesServer(); r = byId(S.laporan, id) || r; }
    const tunda = nomorTertunda(r);
    // nomor belum terbit: PDF tanpa nomor & tanpa QR (cetak ulang setelah online)
    const verifikasi = tunda ? null : await siapkanVerifikasi(r, 'laporan', jsonBa(r, { lengkap: true, jenisDiBa: S.settings.jenisBarangDiBa, kodeHitung }), jsonBa(r), jsonBa(r, { lengkap: true }));
    const TITIK = '....................................';
    const cetak = tunda ? { ...r, noBaPfp: r.noBaPfp || TITIK, noBaPcb: r.noBaPcb || TITIK } : r;
    if (tunda) toast(S.aturanLama ? 'Nomor BA belum terbit: aturan database di Firebase perlu diperbarui. PDF dibuat tanpa nomor dan QR.'
      : 'Nomor BA belum terbit (perangkat offline). PDF dibuat tanpa nomor dan QR; cetak ulang setelah online.', 'err');
    const doc = await pdfLaporanBa(cetak, { jenisBarangDiBa: S.settings.jenisBarangDiBa, verifikasi });
    tampilkanPdf(doc.output(), namaBa(r.noBaPfp, verifikasi?.kodeTampil), `BA ${r.noBaPfp || '(menunggu nomor)'}`);
  } catch (e) { console.error(e); toast('Gagal membuat PDF: ' + e.message, 'err'); }
}

function tampilkanPdf(bytes, filename, title) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const file = new File([blob], filename, { type: 'application/pdf' });
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  sheet({
    title: 'PDF siap',
    body: `<div class="list-row"><div><b>${esc(title)}</b><div class="tiny muted">${esc(filename)} · ${fmt(bytes.length / 1024, 0)} KB</div></div>${I.pdf}</div>
      <div class="grid" style="margin-top:12px">
        <a class="btn" href="${url}" target="_blank" rel="noopener">${I.eye} Buka</a>
        ${canShare ? `<button class="btn secondary" id="btnShare">${I.share} Bagikan</button>` : ''}
        <a class="btn ghost" href="${url}" download="${esc(filename)}">${I.download} Unduh</a>
      </div>`,
    onMount: (el, close) => {
      $('#btnShare', el)?.addEventListener('click', async () => {
        try { await navigator.share({ files: [file], title }); close(); } catch (e) { if (e.name !== 'AbortError') toast('Gagal membagikan', 'err'); }
      });
      const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); setTimeout(() => URL.revokeObjectURL(url), 60000); } });
      obs.observe($('#sheet-root'), { childList: true });
    },
  });
}

// ================================================================== MASTER
const JABATAN_SARAN = ['Pemeriksa Bea dan Cukai Ahli Pertama', 'Pemeriksa Bea dan Cukai Ahli Muda', 'Pemeriksa Bea dan Cukai Ahli Madya',
  'Pemeriksa Bea dan Cukai Terampil', 'Pemeriksa Bea dan Cukai Mahir', 'Pemeriksa Bea dan Cukai Penyelia', 'Pelaksana Pemeriksa'];

/** Rekaman petugas ini milik pemilik akun dan sudah terkunci? */
const milikAkun = (r) => !!r && r.id === S.identitas?.id;

const MASTER = {
  pegawai: {
    label: 'Petugas BC', single: 'Petugas',
    fields: () => [
      { k: 'nama', l: 'Nama Lengkap', req: true, ph: 'Cth: Adam Malik', kunci: milikAkun },
      { k: 'nip', l: 'NIP (18 digit)', req: true, mode: 'numeric', ph: '199001012010011001', kunci: milikAkun,
        hint: (r) => (milikAkun(r) ? 'Nama dan NIP terikat ke akun dan tidak bisa diubah. Salah ketik? Hubungi pengembang lewat Setelan › Info › Masukan & Lapor Bug.' : '') },
      { k: 'gol', l: 'Golongan', type: 'select', options: GOLONGAN.map((g) => [g, `${g} — ${pangkatDari(g)}`]), req: true },
      { k: 'jabatan', l: 'Jabatan', req: true, list: JABATAN_SARAN, ph: 'Cth: Pemeriksa Bea dan Cukai Ahli Pertama' },
      { k: 'kantorId', l: 'Kantor', type: 'select', options: S.kantor.map((k) => [k.id, labelKantor(k)]), req: true },
    ],
    title: (r) => r.nama + (r.id === S.settings.profilId ? ' <span class="badge">Profil saya</span>' : ''),
    sub: (r) => `NIP ${esc(nipSpasi(r.nip))} · ${esc(r.gol)} (${esc(pangkatDari(r.gol))})<br>${esc(r.jabatan)} · ${esc(labelKantor(byId(S.kantor, r.kantorId)))}`,
    validate: (v) => cekNip(v.nip),
    clean: (v, row) => ({ ...v, ...(milikAkun(row) ? { nama: row.nama, nip: row.nip } : { nama: namaCase(v.nama), nip: v.nip.replace(/\D/g, '') }) }),
    canDelete: (r) => (r.id === profil()?.id ? 'Profil Anda tidak bisa dihapus.' : ''),
  },
  perusahaan: {
    label: 'Perusahaan', single: 'Perusahaan',
    fields: () => [
      { k: 'nama', l: 'Nama Perusahaan', req: true, ph: 'Cth: PT Maju Jaya' },
      { k: 'npwp', l: 'NPWP (15 atau 16 digit)', req: true, mode: 'numeric', ph: '0012345678901000', hint: 'Sejak 2024 NPWP badan memakai format 16 digit.' },
      { k: 'nitku', l: 'NITKU (opsional, 22 digit)', mode: 'numeric', ph: '0012345678901000000000' },
      { k: 'alamat', l: 'Alamat', req: true, type: 'textarea', ph: 'Cth: Jl. A No. 1, Kotabaru' },
    ],
    title: (r) => esc(r.nama),
    sub: (r) => `NPWP ${esc(formatNpwp(r.npwp))}<br>${esc(r.alamat)}`,
    validate: (v) => cekNpwp(v.npwp) || (v.nitku && v.nitku.replace(/\D/g, '').length !== 22 ? 'NITKU harus 22 digit' : ''),
    clean: (v) => ({ ...v, npwp: v.npwp.replace(/\D/g, ''), nitku: (v.nitku || '').replace(/\D/g, '') }),
    canDelete: (r) => (S.penggunaJasa.some((p) => p.perusahaanId === r.id) ? 'Perusahaan masih dipakai oleh data pengguna jasa.' : ''),
  },
  penggunaJasa: {
    label: 'Pengguna Jasa', single: 'Pengguna Jasa',
    fields: () => [
      { k: 'nama', l: 'Nama', req: true, ph: 'Cth: Bagus Suhardja' },
      { k: 'jabatan', l: 'Jabatan', req: true, ph: 'Cth: Kepala Gudang' },
      { k: 'perusahaanId', l: 'Perusahaan', type: 'select', options: S.perusahaan.map((p) => [p.id, p.nama]), req: true, addPerusahaan: true },
    ],
    title: (r) => esc(r.nama),
    sub: (r) => `${esc(r.jabatan)} · ${esc(byId(S.perusahaan, r.perusahaanId)?.nama || '-')}`,
    clean: (v) => ({ ...v, nama: namaCase(v.nama), jabatan: titleCase(v.jabatan) }),
  },
  tangki: {
    label: 'Tangki', single: 'Tangki',
    fields: () => [
      { k: 'nomor', l: 'Nomor Tangki', req: true, ph: 'Cth: R17-A' },
      { k: 'perusahaanId', l: 'Perusahaan', type: 'select', options: S.perusahaan.map((p) => [p.id, p.nama]), req: true },
      { k: 'lokasi', l: 'Lokasi', ph: 'Cth: Tangki Timbun PT Maju Jaya' },
      { k: 'suhuKalibrasi', l: 'Suhu Kalibrasi (°C)', mode: 'decimal', req: true, num: true },
      { k: 'tinggiMeja', l: 'Tinggi Meja (mm)', mode: 'decimal', req: true, num: true },
      { k: 'muai', l: 'Koefisien Muai (/°C)', mode: 'decimal', req: true, num: true, ph: '0,0000348' },
      { k: 'metode', l: 'Metode Tabel', type: 'select', options: [['interpolasi', 'Interpolasi'], ['fraksi', 'Fraksi']] },
    ],
    title: (r) => `Tangki ${esc(r.nomor)}`,
    sub: (r) => `${esc(byId(S.perusahaan, r.perusahaanId)?.nama || '-')}<br>Suhu kal. ${esc(r.suhuKalibrasi)} °C · Meja ${esc(r.tinggiMeja)} mm · Muai ${esc(r.muai)}`,
    clean: (v) => ({ ...v, nomor: v.nomor.toUpperCase() }),
  },
};
MASTER.jenisBarang = {
  label: 'Jenis Barang', single: 'Jenis Barang',
  fields: () => [
    { k: 'nama', l: 'Nama Barang', req: true, ph: 'Cth: RBD Palm Olein' },
    { k: 'bentuk', l: 'Bentuk Fisik / Warna / Bau', ph: 'Cth: Cair, kuning jernih', hint: 'Muncul sebagai saran saat mengisi Laporan BA.' },
    { k: 'densMin', l: 'Density terendah (MT/KL)', mode: 'decimal', ph: '0,8960' },
    { k: 'densMax', l: 'Density tertinggi (MT/KL)', mode: 'decimal', ph: '0,8975' },
    { k: 'suhuRef', l: 'Pada suhu (°C)', mode: 'decimal', ph: '40',
      hint: 'Opsional. Hanya pembanding di Kalkulator: density yang dipakai menghitung tetap yang Anda isi, karena density setiap barang bisa berbeda.' },
  ],
  validate: (v) => {
    const isi = ['densMin', 'densMax', 'suhuRef'].filter((k) => String(v[k] || '').trim());
    if (!isi.length) return '';
    if (isi.length < 3) return 'Isi density terendah, tertinggi, dan suhunya sekaligus, atau kosongkan ketiganya.';
    const [a, b, t] = ['densMin', 'densMax', 'suhuRef'].map((k) => parseNum(v[k]));
    if (![a, b, t].every(isNum)) return 'Density dan suhu harus berupa angka.';
    if (a > b) return 'Density terendah tidak boleh lebih besar dari yang tertinggi.';
    if (a < 0.5 || b > 1.5) return 'Density dalam MT/KL, umumnya sekitar 0,8–1,0.';
    return '';
  },
  clean: (v) => ({ ...v, nama: v.nama.trim().replace(/\s+/g, ' '), bentuk: (v.bentuk || '').trim() }),
};
/** Contoh awal (angka perkiraan umum, tetap bisa diubah): apparent density sawit pada suhu acuannya. */
const CONTOH_JENIS = [
  { nama: 'CPO', bentuk: 'Cair/semi padat, jingga kemerahan, bau khas', densMin: '0,8889', densMax: '0,8896', suhuRef: '50' },
  { nama: 'RBD Palm Olein', bentuk: 'Cair, kuning jernih, hampir tidak berbau', densMin: '0,8960', densMax: '0,8975', suhuRef: '40' },
  { nama: 'RBD Palm Stearin', bentuk: 'Padat/semi padat, putih kekuningan', densMin: '0,8813', densMax: '0,8844', suhuRef: '60' },
];
/** Data master yang disimpan di setelan tersinkron, bukan di tabel database sendiri. */
async function putMaster(type, rec) {
  if (type !== 'jenisBarang') return db.put(type, rec);
  await saveSettings({ jenisBarang: [...(S.settings.jenisBarang || []).filter((x) => x.id !== rec.id), rec] });
}
async function delMaster(type, id) {
  if (type !== 'jenisBarang') return db.del(type, id);
  await saveSettings({ jenisBarang: (S.settings.jenisBarang || []).filter((x) => x.id !== id) });
}
/** Rentang density pembanding pada suhu cairan: density turun ±0,00068 MT/KL per °C (minyak nabati). */
function rentangDensity(j, suhu, koef = 0.00068) {
  const [a, b, t] = [j?.densMin, j?.densMax, j?.suhuRef].map(parseNum);
  if (![a, b, t].every(isNum) || !isNum(suhu)) return null;
  const geser = koef * (suhu - t);
  return { min: a - geser, max: b - geser };
}
const MASTER_ORDER = ['pegawai', 'tangki', 'perusahaan', 'penggunaJasa', 'jenisBarang'];
/** Profil petugas sendiri selalu paling atas. */
const urutMaster = (t, list) => (t === 'pegawai' ? [...list].sort((a, b) => (b.id === profil()?.id) - (a.id === profil()?.id)) : list);
/** Warna lingkaran inisial: tetap untuk nama yang sama. */
const warnaNama = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 6;
const infoMk = (ikon, isi, kelas = '') => (isi ? `<span class="mk-i ${kelas}">${ikon}<span>${isi}</span></span>` : '');
/** Tombol Tabel Kalibrasi di kartu tangki, dengan jumlah baris tersimpan. */
function tombolTabel(r) {
  const n = ringkasTabel(r);
  return `<button class="btn sm ghost mk-tabel" data-a="tabel" data-id="${r.id}">${I.table} Tabel kalibrasi${n.baris || n.fraksi ? ` <span class="badge">${n.baris + n.fraksi}</span>` : ''}</button>`;
}
/** Baris tabel yang pernah dipakai sounding tersimpan untuk tangki ini (yang terbaru menang). */
function barisSoundingTangki(t) {
  const cm = {}; const fraksi = {};
  for (const s of S.sounding) {
    if (s.noTangki !== t.nomor || (t.perusahaanId && s.perusahaan?.id && s.perusahaan.id !== t.perusahaanId)) continue;
    const b = barisDariSounding(s.hasil?.tabel, s.input?.metode, s.input?.v1, s.input?.v2, s.input?.vFraksi);
    for (const [k, v] of Object.entries(b.cm)) cm[k] ??= v;
    for (const [k, v] of Object.entries(b.fraksi)) fraksi[k] ??= v;
  }
  return { cm, fraksi };
}
/** Kartu Data Master: kepala (lingkaran inisial/ikon, nama, keterangan), baris info berikon, tombol Ubah & Hapus. */
function kartuMaster(t, r) {
  const saya = t === 'pegawai' && r.id === profil()?.id;
  const per = (id) => esc(byId(S.perusahaan, id)?.nama || '-');
  const koma = (v) => esc(isNum(v) ? fmtRaw(v) : String(v ?? '').replace('.', ','));
  const av = (nama) => `<span class="mk-av w${warnaNama(nama)}" aria-hidden="true">${esc(inisial(nama))}</span>`;
  const ik = (ikon) => `<span class="mk-av mk-ik" aria-hidden="true">${ikon}</span>`;
  const k = {
    pegawai: () => [av(r.nama), esc(r.nama), esc(r.jabatan), [infoMk(I.kartuId, `NIP ${esc(nipSpasi(r.nip))}`, 'num'), infoMk(I.bintang, `${esc(pangkatDari(r.gol))} (${esc(r.gol)})`), infoMk(I.gedung, esc(labelKantor(byId(S.kantor, r.kantorId))))]],
    perusahaan: () => [ik(I.gedung), esc(r.nama), `NPWP <span class="num">${esc(formatNpwp(r.npwp))}</span>`, [infoMk(I.peta, esc(r.alamat)), r.nitku ? infoMk(I.kartuId, `NITKU ${esc(r.nitku)}`, 'num') : '', infoMk(I.orang, `${S.penggunaJasa.filter((p) => p.perusahaanId === r.id).length} pengguna jasa`)]],
    penggunaJasa: () => [av(r.nama), esc(r.nama), esc(r.jabatan), [infoMk(I.gedung, per(r.perusahaanId))]],
    jenisBarang: () => [ik(I.kotak), esc(r.nama), esc(r.bentuk || ''), [isNum(parseNum(r.densMin))
      ? infoMk(I.flask, `Density pembanding <b class="num">${fmt(parseNum(r.densMin), 4)} – ${fmt(parseNum(r.densMax), 4)}</b> MT/KL pada ${koma(parseNum(r.suhuRef))} °C`)
      : infoMk(I.flask, 'Tanpa density pembanding', 'redup')]],
    tangki: () => [ik(I.tank), `Tangki ${esc(r.nomor)}`, per(r.perusahaanId), [infoMk(I.peta, esc(r.lokasi || '')),
      `<span class="mk-angka"><span>${I.suhu}<b class="num">${koma(r.suhuKalibrasi)} °C</b><small>Suhu kalibrasi</small></span><span>${I.tinggi}<b class="num">${koma(r.tinggiMeja)} mm</b><small>Tinggi meja</small></span><span>${I.table}<b class="num">${koma(r.muai)}</b><small>Muai /°C</small></span></span>`,
      infoMk(I.table, r.metode === 'fraksi' ? 'Metode Fraksi' : 'Metode Interpolasi')]],
  }[t]();
  const [ava, nama, ket, info] = k;
  return `<div class="item mk mk-${t}${saya ? ' mk-saya' : ''}" data-id="${r.id}">
    <div class="mk-kepala">${ava}<div class="mk-nama"><b>${nama}</b><span>${ket}</span></div>${saya ? `<span class="mk-lencana">${I.check}Profil saya</span>` : ''}</div>
    <div class="mk-info">${info.join('')}</div>
    <div class="item-actions">
      <button class="btn sm secondary" data-a="edit" data-id="${r.id}">${I.edit} Ubah</button>
      ${t === 'tangki' ? tombolTabel(r) : ''}
      ${saya ? '<span class="tiny muted mk-kunci">Profil tidak bisa dihapus</span>' : `<button class="icon-btn danger" data-a="del" data-id="${r.id}" aria-label="Hapus">${I.trash}</button>`}
    </div></div>`;
}
const MASTER_IKON = { pegawai: I.lencana, tangki: I.tank, perusahaan: I.gedung, penggunaJasa: I.orang, jenisBarang: I.kotak };

function renderMaster() {
  const t = S.masterTab;
  const m = MASTER[t];
  const list = S[t];
  $('#isiData').innerHTML = `
    <div class="subtab" id="segMaster" role="tablist" aria-label="Jenis data master">
      ${MASTER_ORDER.map((k) => `<button type="button" role="tab" aria-selected="${k === t}" data-t="${k}" class="${k === t ? 'active' : ''}"><i>${MASTER_IKON[k]}</i><span>${MASTER[k].label}</span>${S.settings.tampilJumlah ? `<small data-tetap>${S[k].length}</small>` : ''}</button>`).join('')}
    </div>
    ${t === 'tangki' ? '<p class="small muted" style="margin:0 4px 10px">Simpan data tetap tangki (suhu kalibrasi, tinggi meja, koefisien muai) agar tidak perlu diketik ulang.</p>' : ''}
    ${list.length > 8 ? `<input class="input search" id="qM" type="search" placeholder="Cari ${m.label.toLowerCase()}…" value="${esc(S.qMaster)}">` : ''}
    <div id="mList">${list.length ? urutMaster(t, list).map((r) => kartuMaster(t, r)).join('') : `<div class="empty">${EMPTY_ICON}<p>Belum ada data ${m.label.toLowerCase()}.</p>${t === 'jenisBarang' ? '<button type="button" class="btn secondary" data-a="contoh">Isi contoh: CPO, Olein, Stearin</button>' : ''}</div>`}</div>`;
  $('#segMaster').onclick = (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b || b.dataset.t === S.masterTab) return;
    S.masterTab = b.dataset.t; S.qMaster = '';
    const arah = Math.sign(MASTER_ORDER.indexOf(b.dataset.t) - MASTER_ORDER.indexOf(t));
    renderMaster();
    animasiMasuk($('#mList'), arah);
  };
  if ($('#qM')) {
    const saring = () => {
      const q = S.qMaster.trim().toLowerCase();
      let n = 0;
      $$('#mList .item').forEach((e) => { const ok = !q || cocokCari(q, [$('.mk-kepala', e).textContent, $('.mk-info', e).textContent]); e.classList.toggle('hidden', !ok); n += ok; });
      $('#mKosong')?.remove();
      if (!n) $('#mList').insertAdjacentHTML('beforeend', '<p class="muted" id="mKosong" style="text-align:center;padding:24px">Tidak ada hasil pencarian.</p>');
    };
    $('#qM').oninput = (e) => { S.qMaster = e.target.value; saring(); };
    if (S.qMaster) saring();
  } else S.qMaster = '';
  $('#mList').onclick = async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    if (b.dataset.a === 'contoh') {
      await saveSettings({ jenisBarang: CONTOH_JENIS.map((j) => ({ ...j, id: uid() })) });
      renderMaster(); toast('Contoh ditambahkan. Sesuaikan angkanya dengan data Anda.', 'ok');
      return;
    }
    const r = byId(list, b.dataset.id);
    if (b.dataset.a === 'edit') formMaster(t, r);
    if (b.dataset.a === 'tabel') {
      bukaTabelTangki(r, {
        sheet, toast, konfirmasi: confirmBox, dariSounding: barisSoundingTangki(r),
        simpan: async (rek) => { await db.put('tangki', rek); await loadAll(); renderMaster(); },
      });
    }
    if (b.dataset.a === 'del') {
      const why = m.canDelete?.(r);
      if (why) { toast(why, 'err'); return; }
      if (await confirmBox(`Hapus ${m.single.toLowerCase()} ini?`, { ok: 'Hapus', danger: true })) {
        await delMaster(t, r.id);
        await loadAll(); renderMaster(); toast('Data dihapus');
      }
    }
  };
  pasangFab(`${I.plus} Tambah ${m.single}`, () => formMaster(t, null));
  aturPil();
}

/** Satu tombol mengambang per layar: yang lama selalu dibuang dulu agar tidak menumpuk saat digambar ulang. */
function pasangFab(html, fn) {
  $$('.fab').forEach((e) => e.remove());
  const fab = document.createElement('button');
  fab.className = 'btn fab';
  fab.innerHTML = html;
  fab.dataset.untuk = S.tab;
  fab.onclick = fn;
  document.body.appendChild(fab);
}

function formMaster(type, row, onSaved) {
  const m = MASTER[type];
  if ((type === 'penggunaJasa' || type === 'tangki') && !S.perusahaan.length && type === 'tangki') {
    toast('Tambahkan data perusahaan terlebih dahulu', 'err');
    return;
  }
  const fields = m.fields();
  // isian yang belum disimpan dipulihkan bila form yang sama dibuka lagi
  const drafKey = `drafMaster:${type}:${row?.id || 'baru'}`;
  let draf = null;
  try { draf = JSON.parse(localStorage.getItem(drafKey)); } catch { /* abaikan */ }
  const val = (k) => draf?.[k] ?? row?.[k] ?? '';
  const body = `<form id="fMaster" class="grid" autocomplete="off">${fields.map((fd) => {
    let input;
    if (fd.k === 'kantorId') input = htmlPilihKantor(val(fd.k) || kantorProfil()?.id);
    else if (fd.type === 'select') {
      input = `<select class="input" name="${fd.k}">${fd.req ? '' : '<option value="">—</option>'}${fd.options.map(([v, l]) => opt(v, l, val(fd.k))).join('')}</select>`;
      if (fd.addPerusahaan) input += `<button type="button" class="btn sm ghost" id="btnAddPr" style="align-self:flex-start;margin-top:4px">${I.plus} Perusahaan baru</button>`;
    } else if (fd.type === 'textarea') {
      input = `<textarea class="input" name="${fd.k}" placeholder="${esc(fd.ph || '')}" rows="3">${esc(val(fd.k))}</textarea>`;
    } else {
      const kunci = fd.kunci?.(row);
      input = `<input class="input" name="${fd.k}" value="${esc(kunci ? row[fd.k] : val(fd.k))}" ${kunci ? 'readonly tabindex="-1" style="opacity:.8"' : ''} placeholder="${esc(fd.ph || '')}" ${fd.mode ? `inputmode="${fd.mode}"` : ''} ${fd.list ? `list="dl-${fd.k}"` : ''}>`;
      if (fd.list) input += `<datalist id="dl-${fd.k}">${fd.list.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
    }
    return `<div class="field"><label>${esc(fd.l)}${fd.req ? ' *' : ''}</label>${input}${fd.hint ? `<span class="hint">${esc(typeof fd.hint === 'function' ? fd.hint(row) : fd.hint)}</span>` : ''}</div>`;
  }).join('')}</form>`;

  sheet({
    title: `${row ? 'Ubah' : 'Tambah'} ${m.single}`,
    body,
    foot: `<button class="btn ghost" data-close id="btnMBatal">Batal</button><button class="btn" id="btnMSave">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      if (draf) {
        $('.sheet-body', el).insertAdjacentHTML('afterbegin', `<div class="alert info draf-lanjut" style="margin:0 0 10px">${I.info}<span>Melanjutkan isian yang belum disimpan.</span>
          <button type="button" class="btn sm ghost" id="btnMKosong">${I.reset} ${row ? 'Kembalikan' : 'Kosongkan'}</button></div>`);
        // draf dibuang: form dibuka ulang dengan isian awal (kosong, atau data tersimpan bila sedang mengubah)
        $('#btnMKosong', el).onclick = () => { localStorage.removeItem(drafKey); close(); formMaster(type, row, onSaved); };
      }
      const simpanDraf = debounce(() => {
        try { localStorage.setItem(drafKey, JSON.stringify(ambilForm($('#fMaster', el)))); } catch { /* penuh */ }
      }, 300);
      $('#fMaster', el).addEventListener('input', simpanDraf);
      $('#fMaster', el).addEventListener('change', simpanDraf);
      $('#btnMBatal', el).addEventListener('click', () => localStorage.removeItem(drafKey));
      if (type === 'penggunaJasa' && !S.perusahaan.length) {
        $('.sheet-body', el).insertAdjacentHTML('afterbegin', '<div class="alert warn" style="margin:0 0 10px">Belum ada perusahaan. Tambahkan perusahaan terlebih dahulu.</div>');
      }
      $('#btnAddPr', el)?.addEventListener('click', () => formMaster('perusahaan', null, (pr) => {
        const sel = $('select[name="perusahaanId"]', el);
        sel.insertAdjacentHTML('beforeend', opt(pr.id, pr.nama, pr.id));
        sel.value = pr.id;
        $('.alert.warn', el)?.remove();
      }));
      $('#btnMSave', el).onclick = async () => {
        const v = ambilForm($('#fMaster', el));
        const kurang = fields.filter((fd) => fd.req && !String(v[fd.k] || '').trim()).map((fd) => fd.l);
        if (kurang.length) { toast(`${kurang.join(', ')} wajib diisi`, 'err'); return; }
        const bad = fields.filter((fd) => fd.num && !isNum(parseNum(v[fd.k]))).map((fd) => fd.l);
        if (bad.length) { toast(`${bad.join(', ')} harus berupa angka`, 'err'); return; }
        const msg = m.validate?.(v);
        if (msg) { toast(msg, 'err'); return; }
        const rec = { ...(row || {}), ...(m.clean ? m.clean(v, row) : v), id: row?.id || uid() };
        await putMaster(type, rec);
        localStorage.removeItem(drafKey);
        if (type === 'pegawai' && !S.settings.profilId) await saveSettings({ profilId: rec.id });
        await loadAll();
        close();
        toast(`${m.single} tersimpan`, 'ok');
        if (onSaved) onSaved(rec);
        else if (S.tab === 'data' && S.dataTab === 'master' && !S.view) renderMaster();
      };
    },
  });
}

/** Tautan ke halaman verifikasi (lihat.html), yang bisa dipakai tanpa akun. */
const htmlCekKeaslian = (ket) => `<a class="card pd-link pd-utama" href="lihat.html"><i class="ik">${I.perisai}</i><span><b>Cek Kode Dokumen</b><br><span class="small muted">${ket}</span></span>${I.chevron}</a>`;
const htmlPilihBahasa = () => `<div class="seg" id="segBahasa" role="group" aria-label="Bahasa">${BAHASA.map(([v, l]) => `<button type="button" data-v="${v}" lang="${v}" class="${bahasa() === v ? 'active' : ''}">${l}</button>`).join('')}</div>`;
// kamus dimuat dulu, baru layar dipudarkan: transisinya tidak tertahan menunggu berkas
const gantiBahasa = async (v, sekalian) => { await siapkanBahasa(v); await transisi(async () => { await setBahasa(v); sekalian?.(); aturPil(); }); await db.kvSet('bahasa', v); };
// kamus dimuat sejak jari menyentuh pilihan bahasa (sebelum klik), jadi transisinya langsung jalan tanpa jeda
const pramuatBahasa = (el) => el?.addEventListener('pointerdown', (e) => {
  const v = e.target.closest('[data-v]')?.dataset.v ?? (e.target.tagName === 'SELECT' ? 'en' : null);
  if (v && v !== 'id') siapkanBahasa(v).catch(() => {});
}, { passive: true });

// ------------------------------------------------------------------ cadangan
// Selain data utama (db.exportAll): isian yang belum disimpan & kebiasaan di perangkat ini.
// Sengaja TIDAK ikut: PIN (file cadangan bisa dibagikan; PIN 6 angka mudah ditebak dari sidiknya), sidik jari/Face ID
// (terikat perangkat), identitas akun & antrean server (dipulihkan dari akun saat login).
const kunciLokalCadangan = () => [CALC_KEY, LAP_KEY, KUNCI_PERIKSA, 'latihanTerbaik', 'latihanTerbaik-teori', 'latihanTerbaik-hitungan', 'installTutup',
  ...Object.keys(localStorage).filter((k) => k.startsWith('drafMaster:'))];
async function buatCadangan() {
  const data = await db.exportAll();
  data.versi = 2;
  data.lokal = {};
  for (const k of kunciLokalCadangan()) { const v = localStorage.getItem(k); if (v !== null) data.lokal[k] = v; }
  data.bahasa = bahasa();
  data.jumlah = Object.fromEntries(Object.entries(data.data).map(([k, v]) => [k, v.length])); // untuk dibaca manusia
  return data;
}
/** Ganti semua: isian lokal ikut diganti. Gabung: hanya mengisi yang belum ada di perangkat ini. */
async function pulihkanTambahan(json, ganti) {
  const lokal = json?.lokal && typeof json.lokal === 'object' ? json.lokal : {};
  const boleh = (k) => [CALC_KEY, LAP_KEY, KUNCI_PERIKSA, 'installTutup'].includes(k) || /^latihanTerbaik(-teori|-hitungan)?$/.test(k) || /^drafMaster:\w+:[\w-]+$/.test(k);
  for (const [k, v] of Object.entries(lokal)) {
    if (!boleh(k) || typeof v !== 'string') continue;
    if (/^latihanTerbaik/.test(k)) { if (+v > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, v); continue; } // nilai terbaik: ambil yang tertinggi
    if (ganti || localStorage.getItem(k) === null) try { localStorage.setItem(k, v); } catch { /* penuh */ }
  }
  if (lokal[CALC_KEY] && ganti) S.calc = loadDraft() || S.calc;
  if (ganti && BAHASA.some(([b]) => b === json.bahasa) && json.bahasa !== bahasa()) await gantiBahasa(json.bahasa);
}

// ================================================================== SETELAN
/** Dua huruf awal nama untuk lingkaran profil ("Budi Santoso" → "BS"). */
const inisial = (nama = '') => nama.split(/\s+/).filter((x) => /^\p{L}/u.test(x)).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';

function htmlProfil(p, k) {
  if (umum()) return `<div class="card profil">
    <div class="profil-kepala">
      <div class="profil-avatar" aria-hidden="true">${esc(inisial(S.akun.email || 'Umum'))}</div>
      <div class="profil-nama"><span class="profil-label">Jenis Akun</span><b>Umum</b><span>Kalkulator, Panduan, dan Latihan</span></div>
    </div>
    ${S.akun?.email ? `<dl class="profil-info"><div><dt>Email</dt><dd class="profil-email">${esc(S.akun.email)}</dd></div></dl>` : ''}
    <p class="tiny muted" style="margin:10px 2px 0">Data sounding, Laporan BA, dan Data Master khusus pegawai yang mendaftar dengan email dinas @kemenkeu.go.id.</p>
  </div>`;
  if (!p) return `<div class="card profil"><p class="muted" style="margin:0 0 10px">Belum ada profil petugas.</p><button class="btn block" id="btnTambahProfil">${I.plus} Isi profil</button></div>`;
  const info = [['NIP', nipSpasi(p.nip)], ['Pangkat', `${pangkatDari(p.gol)} (${p.gol})`], ['Kantor', labelKantor(k)],
    ...(k?.kodeUnit ? [['Kode nomor BA', `${k.kodeUnit}/${new Date().getFullYear()}`]] : []),
    ...(S.akun?.email && milikAkun(p) ? [['Email', S.akun.email]] : [])];
  return `<div class="card profil">
    <div class="profil-kepala">
      <div class="profil-avatar" aria-hidden="true">${esc(inisial(p.nama))}</div>
      <div class="profil-nama"><span class="profil-label">Profil Saya</span><b>${esc(p.nama)}</b><span>${esc(p.jabatan)}</span></div>
      <button class="icon-btn" id="btnEditProfil" aria-label="Ubah data profil" title="Ubah data profil">${I.edit}</button>
    </div>
    <dl class="profil-info">${info.map(([l, v]) => `<div><dt>${l}</dt><dd${l === 'Email' ? ' class="profil-email"' : ''}>${esc(v)}</dd></div>`).join('')}</dl>
    ${milikAkun(p) ? '<p class="tiny muted" style="margin:10px 2px 0">Nama dan NIP terikat ke akun ini. Golongan, jabatan, dan kantor bisa diubah.</p>' : ''}
  </div>`;
}

function renderSetelan() {
  setTopbar('Setelan', `Versi ${APP_VERSION} `);
  const st = S.settings;
  S.setelanTab ||= 'akun';
  const p = profil();
  const k = kantorProfil();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const grup = S.setelanTab || 'akun';
  const kp = umum() ? ' hidden' : ''; // bagian khusus pegawai
  main().innerHTML = `
    <div class="seg set-tab" id="segSetelan" role="tablist" aria-label="Bagian setelan">
      ${[['akun', 'Akun'], ['aplikasi', 'Aplikasi'], ['info', 'Info']].map(([v, l]) => `<button type="button" role="tab" data-g="${v}" aria-selected="${grup === v}" class="${grup === v ? 'active' : ''}">${l}</button>`).join('')}
    </div>

    <div class="set-grup${grup === 'akun' ? '' : ' hidden'}" data-grup="akun">
    ${htmlProfil(p, k)}

    ${sync.aktif() ? `<div class="card">
      <div class="card-title"><h3>Akun &amp; Sinkronisasi</h3></div>
      ${S.akun?.email ? `${profil() && milikAkun(profil()) || umum() ? '' : `<dl class="kv-mini"><dt>Email</dt><dd>${esc(S.akun.email)}</dd></dl>`}
        <p id="syncStatus" class="sync-st"></p>
        ${umum() ? '' : htmlNotif()}
        ${umum() && !sync.punyaPassword() ? '' : '<button class="btn ghost block" id="btnGantiPw" style="margin-top:10px">Ganti password</button>'}
        <button class="btn ghost block" id="btnPerangkat" style="margin-top:10px">Perangkat &amp; sesi</button>
        <button class="btn secondary block" id="btnKeluar" style="margin-top:10px">${I.keluar} Keluar dari akun</button>`
        : '<p class="small muted" style="margin:0">Offline — belum tersambung ke server. Sinkronisasi berjalan setelah aplikasi dibuka saat online.</p>'}
    </div>` : ''}

    <div class="card${kp}">
      <div class="card-title"><h3>PIN Laporan BA</h3></div>
      <p class="small muted" style="margin:0 0 10px">${S.pinBa ? 'Diminta saat membuat, mengubah, dan menghapus laporan BA. Mencetak tidak perlu PIN.' : 'Belum dibuat. PIN akan diminta saat membuat, mengubah, dan menghapus laporan BA. Mencetak tidak perlu PIN.'}</p>
      <button class="btn ghost block" id="btnPin">${S.pinBa ? 'Ganti PIN' : 'Buat PIN'}</button>
      ${S.pinBa && S.akun?.email ? '<button type="button" class="link-btn" id="btnLupaPin">Lupa PIN?</button>' : ''}
      ${S.pinBa && S.bioBisa ? `<label class="switch" style="margin-top:14px"><span>Buka dengan ${biometrik.namaCara()}</span><input type="checkbox" id="swBio"${S.bio ? ' checked' : ''}><span class="track"></span></label>
      <p class="tiny muted" style="margin:4px 2px 0">Pengganti PIN di perangkat ini, untuk laporan BA dan membuka kunci aplikasi. PIN tetap bisa dipakai.</p>` : ''}
      ${sync.aktif() ? `<div class="field" style="margin-top:14px"><label>Kunci aplikasi bila ditinggalkan</label>
        <div class="seg" id="segKunci">${[[0, 'Mati'], [1, '1 mnt'], [5, '5 mnt'], [15, '15 mnt']].map(([v, l]) => `<button data-v="${v}" class="${(st.kunciApp || 0) === v ? 'active' : ''}">${l}</button>`).join('')}</div></div>
      <p class="tiny muted" style="margin:8px 2px 0">Bila aktif, PIN yang sama diminta untuk membuka aplikasi. Berlaku di perangkat ini saja.</p>` : ''}
    </div>

    ${sync.aktif() && S.akun?.email ? `<div class="hapus-akun"><button type="button" class="link-btn danger-teks" id="btnHapusAkun">Hapus akun</button>
      <p>Menghapus akun dan datanya secara permanen. Bukan untuk keluar.</p></div>` : ''}
    </div>

    <div class="set-grup${grup === 'aplikasi' ? '' : ' hidden'}" data-grup="aplikasi">
    <div class="card">
      <div class="card-title"><h3>Tampilan</h3></div>
      <div class="field"><span class="label">Tema</span>
      <div class="seg" id="segTheme">
        ${[['auto', 'Otomatis'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, l]) => `<button data-v="${v}" class="${st.theme === v ? 'active' : ''}">${l}</button>`).join('')}
      </div></div>
      <div class="field" style="margin-top:12px"><label>Bahasa</label>
        ${htmlPilihBahasa()}</div>
      <p class="tiny muted" style="margin:8px 2px 0">Bahasa hanya mengubah tampilan aplikasi di perangkat ini. Dokumen PDF tetap berbahasa Indonesia sesuai format peraturan, dan angka tetap ditulis gaya Indonesia (1.234,56).</p>
      <label class="switch${kp}" style="margin-top:12px"><span>Petunjuk langkah berikutnya<br><span class="tiny muted">Tampil setelah sounding disimpan. Cocok untuk petugas baru.</span></span>
        <input type="checkbox" id="swPemandu" ${st.pemandu ? 'checked' : ''}><span class="track"></span></label>
      <label class="switch${kp}" style="margin-top:12px"><span>Salin kode cek sekali ketuk<br><span class="tiny muted">Ketuk kode cek di kartu sounding atau laporan BA, kodenya langsung tersalin.</span></span>
        <input type="checkbox" id="swSalinKode" ${st.salinKode ? 'checked' : ''}><span class="track"></span></label>
      <label class="switch${kp}" style="margin-top:12px"><span>Tampilkan jumlah data<br><span class="tiny muted">Menampilkan jumlah data di tab Sounding, Laporan BA, dan Data Master.</span></span>
        <input type="checkbox" id="swJumlah" ${st.tampilJumlah ? 'checked' : ''}><span class="track"></span></label>
    </div>

    <div class="card">
      <div class="card-title"><h3>Pembulatan</h3></div>
      <div class="field"><label>Tinggi cairan rata-rata</label>
        <div class="seg" id="segDT"><button data-v="0" class="${st.opts.desTinggi === 0 ? 'active' : ''}">1 mm <small class="dasar api">API MPMS 3.1A</small></button><button data-v="1" class="${st.opts.desTinggi === 1 ? 'active' : ''}">0,1 mm <small class="dasar">Non-API</small></button></div></div>
      <div class="field" style="margin-top:12px"><label>Suhu cairan rata-rata</label>
        <div class="seg" id="segDS"><button data-v="1" class="${st.opts.desSuhu === 1 ? 'active' : ''}">0,1 °C <small class="dasar api">API MPMS 7</small></button><button data-v="0" class="${st.opts.desSuhu === 0 ? 'active' : ''}">1 °C <small class="dasar">Non-API</small></button></div></div>
      <div class="field" style="margin-top:12px"><label>Faktor koreksi tangki</label>
        <div class="seg" id="segDF"><button data-v="5" class="${st.opts.desFaktor === 5 ? 'active' : ''}">5 desimal <small class="dasar api">API MPMS 12.1.1</small></button><button data-v="-1" class="${st.opts.desFaktor == null ? 'active' : ''}">Tidak dibulatkan <small class="dasar">Non-API</small></button></div></div>
      <details class="help" style="margin-top:12px"><summary>Dasar tiap pilihan</summary>
        <ul>
          <li><b>1 mm</b>: API MPMS 3.1A, tiga bacaan dalam rentang 3 mm dirata-rata ke 1 mm terdekat.</li>
          <li><b>0,1 °C</b>: mengikuti resolusi termometer elektronik pada API MPMS 7 (0,1 °C atau lebih halus).</li>
          <li><b>5 desimal</b>: faktor koreksi dinding tangki (CTSh) pada API MPMS 12.1.1.</li>
          <li><b>Non-API</b> (0,1 mm, 1 °C, tidak dibulatkan): belum ditemukan dasarnya di API MPMS. Pilih hanya bila kantor atau kontrak memintanya.</li>
        </ul></details>
      <details class="help" style="margin-top:4px"><summary>Contoh pembulatan tahap demi tahap</summary><div id="isiContohBulat">${htmlContohBulat(st.opts)}</div></details>
      <p class="tiny muted" style="margin:10px 2px 0">Tinggi dibaca 1 mm dan suhu 0,1 °C. Faktor koreksi tangki 5 desimal (CTSh, API MPMS 12.1.1). Volume liter 3 desimal, volume KL dan massa MT 3 desimal (= 1 liter dan 1 kg), KGM bilangan bulat. Setiap tahap dibulatkan satu kali saja (angka 5 ke atas dibulatkan naik, di bawah 5 dibulatkan turun), lalu nilai yang sudah dibulatkan dipakai di tahap berikutnya. Perubahan hanya berlaku untuk perhitungan baru; sounding yang sudah tersimpan tidak berubah.</p>
    </div>

    <div class="card${kp}">
      <div class="card-title"><h3>Format Laporan</h3></div>
      <label class="switch"><span>Cantumkan <b>Jenis Barang</b> pada BA Pemeriksaan Fisik<br><span class="tiny muted">PER-11/BC/2023: hasil pemeriksaan fisik meliputi jumlah dan identifikasi barang.</span></span>
        <input type="checkbox" id="swJenis" ${st.jenisBarangDiBa ? 'checked' : ''}><span class="track"></span></label>
    </div>

    <div class="card">
      <div class="card-title"><h3>Aplikasi Offline</h3></div>
      ${standalone ? '<div class="alert ok" style="margin:0">Aplikasi sudah terpasang dan dapat dipakai tanpa internet.</div>' : htmlInstall(true)}
      <p class="tiny muted" id="swStatus" style="margin:10px 2px 0"></p>
    </div>

    <div class="card${kp}">
      <div class="card-title"><h3>Cadangan Data</h3></div>
      <p class="small muted" style="margin:0 0 10px">${S.akun?.email ? 'Data sudah tersimpan di cloud akun Anda. Cadangan berguna sebagai salinan tambahan.' : 'Data hanya tersimpan di perangkat ini. Buat cadangan secara berkala, atau untuk memindahkan data ke HP lain.'}</p>
      <p class="tiny muted" style="margin:0 0 10px">Berisi sounding, laporan BA, data master, setelan, bahasa, isian yang belum disimpan (kalkulator, draf BA & data master), centang Daftar Periksa, dan nilai Latihan. PIN dan sidik jari tidak ikut demi keamanan.</p>
      <div class="grid g2">
        <button class="btn secondary" id="btnBackup">${I.download} Cadangkan</button>
        <label class="btn ghost" for="fileRestore">${I.upload} Pulihkan</label>
      </div>
      <input type="file" id="fileRestore" accept="application/json,.json" class="hidden">
      <button class="btn ghost block" id="btnCsv" style="margin-top:10px">${I.table} Ekspor ke Excel</button>
      <p class="tiny muted" style="margin:6px 2px 0">Satu file .xlsx berisi lembar Sounding, Laporan BA, dan Rincian Tangki BA.</p>
      ${S.akun?.email ? '<p class="tiny muted" style="margin:10px 2px 0">Saat login, data tersimpan di cloud. Untuk menghapus data dari perangkat ini, gunakan <b>Keluar dari akun</b>.</p>'
        : `<button class="btn danger-ghost block" id="btnWipe" style="margin-top:10px">${I.trash} Hapus Semua Data</button>`}
    </div>

    </div>

    <div class="set-grup${grup === 'info' ? '' : ' hidden'}" data-grup="info">
    <div class="card tentang">
      <img src="icons/logo.svg" alt="" class="tentang-logo">
      <div class="tentang-nama">SMARTS</div>
      <p class="tentang-sub">Sounding Mobile Apps Report &amp; Sampling</p>
      <div class="tentang-baris"><span class="tentang-versi">Versi ${APP_VERSION}</span><button type="button" id="btnCekUpdate">${I.reset} <span>Cek Update</span></button></div>
      <p class="tiny muted" id="updStatus" role="status"></p>
      <p class="tentang-ket">Alat bantu hitung sounding barang curah dan penyusun Laporan Hitung, BA Pemeriksaan Fisik, serta BA Pengambilan Contoh Barang.</p>
      <div class="tentang-oleh"><span>Dikembangkan oleh</span><b data-tetap>© 2026 Oki Matra Prakasa</b></div>
    </div>

    ${htmlCekKeaslian('Ketik kode di bawah QR Code pada laporan atau berita acara')}
    <button class="card pd-link" id="btnMasukan"><i class="ik k-barang">${I.pesan}</i><span><b>Masukan &amp; Lapor Bug</b><br><span class="small muted">Kirim saran, pertanyaan, atau laporan masalah ke pengembang</span></span>${I.chevron}</button>
    <button class="card pd-link" id="btnRiwayat"><i class="ik k-alat">${I.riwayat}</i><span><b>Riwayat Pembaruan</b><br><span class="small muted">Apa saja yang baru dan diperbaiki di setiap versi</span></span>${I.chevron}</button>

    <button class="card pd-link" id="btnPeraturan"><i class="ik k-dokumen">${I.book}</i><span><b>Peraturan Rujukan</b><br><span class="small muted">Naskah peraturan yang bisa dibuka atau diunduh, beserta statusnya</span></span>${I.chevron}</button>

    <div class="card">
      <div class="card-title"><h3>Ketentuan &amp; Kebijakan</h3></div>
      <details class="help"><summary>Ketentuan Penggunaan</summary>${htmlKetentuan()}</details>
      <details class="help"><summary>Kebijakan Privasi</summary>${htmlPrivasi()}</details>
      <details class="help"><summary>Disclaimer</summary>${htmlDisclaimer()}</details>
    </div>
    </div>`;

  $('#segSetelan').onclick = (e) => {
    const b = e.target.closest('button[data-g]');
    if (!b) return;
    if (b.dataset.g === S.setelanTab) return;
    S.setelanTab = b.dataset.g;
    const arah = pilihSeg($('#segSetelan'), b);
    $$('.set-grup').forEach((g) => g.classList.toggle('hidden', g.dataset.grup !== S.setelanTab));
    window.scrollTo({ top: 0, behavior: 'instant' });
    animasiMasuk($('.set-grup:not(.hidden)'), arah);
  };
  $('#btnMasukan').onclick = () => bukaMasukan();
  $('#btnRiwayat').onclick = () => bukaRiwayat();
  $('#btnHapusAkun')?.addEventListener('click', () => formHapusAkun());
  $('#btnTambahProfil')?.addEventListener('click', () => formMaster('pegawai', null, () => renderSetelan()));
  $('#btnEditProfil')?.addEventListener('click', () => formMaster('pegawai', p, () => renderSetelan()));
  const segVal = (id, fn) => {
    $(id).onclick = async (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      pilihSeg(e.currentTarget, b);
      await fn(b.dataset.v);
      aturPil();
    };
  };
  segVal('#segDT', async (v) => { await saveSettings({ opts: { ...S.settings.opts, desTinggi: +v } }); $('#isiContohBulat').innerHTML = htmlContohBulat(S.settings.opts); });
  segVal('#segDS', async (v) => { await saveSettings({ opts: { ...S.settings.opts, desSuhu: +v } }); $('#isiContohBulat').innerHTML = htmlContohBulat(S.settings.opts); });
  segVal('#segDF', async (v) => { await saveSettings({ opts: { ...S.settings.opts, desFaktor: +v < 0 ? null : +v } }); $('#isiContohBulat').innerHTML = htmlContohBulat(S.settings.opts); });
  segVal('#segTheme', async (v) => { await saveSettings({ theme: v }); await transisi(applyTheme, { gaya: 'tema', asal: $(`#segTheme [data-v="${v}"]`) }); });
  segVal('#segBahasa', gantiBahasa);
  pramuatBahasa($('#segBahasa'));
  pasangCekUpdate();
  $('#swJenis').onchange = (e) => saveSettings({ jenisBarangDiBa: e.target.checked });
  $('#swPemandu').onchange = (e) => saveSettings({ pemandu: e.target.checked });
  $('#swSalinKode').onchange = (e) => saveSettings({ salinKode: e.target.checked });
  $('#swJumlah').onchange = (e) => saveSettings({ tampilJumlah: e.target.checked });
  $('#btnPeraturan').onclick = () => sheet({ title: 'Peraturan Rujukan', body: htmlPeraturan(), foot: '<button class="btn" data-close>Tutup</button>' });
  pasangHandlerInstall(main(), () => renderSetelan());
  navigator.serviceWorker?.getRegistration().then((r) => {
    const el = $('#swStatus');
    if (el) el.textContent = r?.active ? '✓ Siap dipakai offline (file aplikasi sudah tersimpan di perangkat).' : 'Mode offline aktif setelah aplikasi dibuka melalui HTTPS.';
  });

  $('#btnBackup').onclick = async () => {
    const data = await buatCadangan();
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const name = `cadangan-smarts-${todayIso()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
      try { await navigator.share({ files: [file], title: 'Cadangan SMARTS' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $('#fileRestore').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      const replace = await confirmBox('Ganti semua data di perangkat ini dengan isi cadangan? Pilih "Batal" untuk menggabungkan.', { ok: 'Ganti Semua' });
      const n = await db.importAll(json, { replace });
      await pulihkanTambahan(json, replace);
      if (replace) S.settings = { ...DEFAULT_SETTINGS, ...(await db.kvGet('settings')) };
      await loadAll();
      applyTheme();
      renderSetelan();
      tanyaIdentitas();
      toast(`${n} data dipulihkan`, 'ok');
    } catch (err) { toast(err.message || 'File tidak valid', 'err'); }
    e.target.value = '';
  };
  $('#btnCsv').onclick = async () => {
    const { buatXlsx } = await import('./xlsx.js');
    const n = (v) => (isNum(v) ? v : '');
    const w = (iso) => String(iso || '').replace('T', ' ');
    const sounding = {
      nama: 'Sounding',
      kolom: ['Nomor Tangki', 'Perusahaan', 'Waktu', 'Zona', 'Lokasi', 'Metode', 'Tinggi Rata (mm)', 'Suhu Rata (C)', 'Suhu Kalibrasi (C)', 'Tinggi Meja (mm)', 'Koef Muai', 'V Tabel 1 (L)', 'V Tabel 2 (L)', 'V Fraksi (L)', 'Density (MT/KL)', 'Tinggi Terkoreksi (m)', 'V App (L)', 'V Obs (L)', 'Volume (KL)', 'Massa (MT)', 'KGM', 'Petugas', 'NIP', 'Pengguna Jasa', 'Cuaca', 'Catatan Lapangan', 'Kode Cek'],
      baris: S.sounding.map((s) => [s.noTangki, s.perusahaan?.nama, w(s.waktu), s.tz, s.lokasi, s.input.metode,
        n(s.hasil.tinggiRata), n(s.hasil.suhuRata), n(s.input.suhuKalibrasi), n(s.input.tinggiMeja), n(s.input.muai), n(s.input.v1), n(s.input.v2), n(s.hasil.vFraksi), n(s.input.density),
        n(s.hasil.tinggiTerkoreksiM), n(s.hasil.vApp), n(s.hasil.vObs), n(s.hasil.volumeKL), n(s.hasil.massaMT), isNum(s.hasil.massaMT) ? round(s.hasil.massaMT * 1000, 0) : '',
        s.pegawai?.nama, s.pegawai?.nip, s.penggunaJasa?.nama, s.cuaca, s.catatan, s.verifikasi?.kode ? kodeTampil(s.verifikasi.kode) : '']),
    };
    const ref = (r) => r.pairs[0]?.awal || r.pairs[0]?.akhir || {};
    const laporan = {
      nama: 'Laporan BA',
      kolom: ['Nomor BA-PFP', 'Tanggal BA-PFP', 'Nomor BA-PCB', 'Tanggal BA-PCB', 'Dasar Dokumen', 'Nomor Dokumen', 'Instruksi Pemeriksaan', 'Eksportir', 'NPWP', 'Lokasi', 'Sarana Pengangkut', 'Jenis Barang', 'Bentuk Fisik/Warna/Bau', 'Jumlah Contoh', 'Waktu Pengajuan Contoh', 'Jumlah Tangki', 'Nomor Tangki', 'Jumlah Barang (MT)', 'KGM', 'Petugas 1', 'NIP Petugas 1', 'Petugas 2', 'NIP Petugas 2', 'Saksi 1', 'Saksi 2', 'Tempat BA', 'Kode Cek'],
      baris: S.laporan.map((r) => [r.noBaPfp || 'Menunggu nomor', r.tglBaPfp, r.noBaPcb || 'Menunggu nomor', r.tglBaPcb, JENIS_DOK[jenisDok(r)], r.form3d, r.noInstruksi,
        ref(r).perusahaan?.nama, ref(r).perusahaan?.npwp, ref(r).lokasi, r.sarkut, r.produk, r.bentuk, r.jumlahContoh, `${w(r.waktuAju)}${r.tzAju ? ` ${r.tzAju}` : ''}`,
        r.pairs.length, r.pairs.map((p) => (p.awal || p.akhir)?.noTangki).filter(Boolean).join(', '), n(r.totalMT), isNum(r.totalMT) ? round(r.totalMT * 1000, 0) : '',
        ref(r).pegawai?.nama, ref(r).pegawai?.nip, r.petugas2?.nama, r.petugas2?.nip, ref(r).penggunaJasa?.nama, r.saksi2?.nama, r.lokasiBa, r.verifikasi?.kode ? kodeTampil(r.verifikasi.kode) : '']),
    };
    const rincian = {
      nama: 'Rincian Tangki BA',
      kolom: ['Nomor BA-PFP', 'Tangki ke', 'Nomor Tangki', 'Waktu Sounding Awal', 'Sounding Awal (MT)', 'Waktu Sounding Akhir', 'Sounding Akhir (MT)', 'Hasil Sounding (MT)', 'KGM'],
      baris: S.laporan.flatMap((r) => r.pairs.map((p, i) => [r.noBaPfp || 'Menunggu nomor', i + 1, (p.awal || p.akhir)?.noTangki,
        p.awal ? `${w(p.awal.waktu)} ${p.awal.tz || ''}`.trim() : 'Kosong', p.awal ? n(p.awal.hasil?.massaMT) : 0,
        p.akhir ? `${w(p.akhir.waktu)} ${p.akhir.tz || ''}`.trim() : 'Kosong', p.akhir ? n(p.akhir.hasil?.massaMT) : 0,
        n(p.hasilMT), isNum(p.hasilMT) ? round(p.hasilMT * 1000, 0) : ''])),
    };
    const blob = new Blob([buatXlsx([sounding, laporan, rincian])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `SMARTS ${todayIso()}.xlsx`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  const aturPin = async (mode) => { if (await formPin(mode)) renderSetelan(); };
  $('#btnPin').onclick = () => aturPin(S.pinBa ? 'ganti' : 'buat');
  $('#btnLupaPin')?.addEventListener('click', () => aturPin('lupa'));
  if ($('#segKunci')) segVal('#segKunci', async (v) => {
    if (+v === (st.kunciApp || 0) || !(await mintaPin('mengubah kunci aplikasi'))) return;
    await saveSettings({ kunciApp: +v });
  });
  $('#swBio')?.addEventListener('change', (e) => aturBiometrik(e.target));
  $('#btnGantiPw')?.addEventListener('click', () => formGantiPassword());
  $('#btnPerangkat')?.addEventListener('click', () => formPerangkat());
  $('#btnKeluar')?.addEventListener('click', () => keluarAkun());
  $('#btnNotif')?.addEventListener('click', async () => { await aktifkanNotif(); renderSetelan(); });
  $('#swNotif')?.addEventListener('change', async (e) => {
    if (e.target.checked) { await db.kvDel(KV_NOTIF_MATI); S.notifMati = false; await daftarkanCekBerkala(); toast('Notifikasi pengingat aktif', 'ok'); }
    else { await db.kvSet(KV_NOTIF_MATI, true); S.notifMati = true; await hentikanCekBerkala(); toast('Notifikasi pengingat dimatikan'); }
  });
  updateStatusSinkron();
  if (!$('#btnWipe')) return;
  $('#btnWipe').onclick = async () => {
    if (!(await confirmBox('Hapus SEMUA data (sounding, laporan, master, setelan) dari perangkat ini? Tindakan ini tidak dapat dibatalkan. Buat cadangan terlebih dahulu bila perlu.', { ok: 'Hapus Semua', danger: true }))) return;
    for (const s of STORES) await db.clear(s);
    await db.kvSet('settings', { ...DEFAULT_SETTINGS });
    await db.kvDel('pinBa');
    await db.kvDel(KV_IDENTITAS);
    lupakanSalah();
    localStorage.removeItem(CALC_KEY);
    hapusSemuaDraf();
    location.reload();
  };
}

// ------------------------------------------------------------------ riwayat pembaruan
async function bukaRiwayat() {
  const tgl = (t) => tr(tglPanjang(t));
  // terjemahan riwayat ada di file terpisah dan baru dimuat saat dibutuhkan; versi yang belum diterjemahkan tampil dalam Bahasa Indonesia
  const b = bahasa();
  let terj = {};
  try {
    if (b === 'en') terj = (await import('./riwayat-en.js')).RIWAYAT_EN;
    else if (b === 'zh') terj = (await import('./riwayat-zh.js')).RIWAYAT_ZH;
  } catch { /* offline & belum tersimpan: tampil Bahasa Indonesia */ }
  const poin = (r) => (terj[r.v]?.length === r.poin.length ? terj[r.v] : r.poin);
  sheet({
    title: 'Riwayat Pembaruan',
    body: `<p class="small muted" style="margin:0 0 6px">Perubahan, fitur baru, dan perbaikan di setiap versi SMARTS, terbaru di atas.</p>
      <div class="riwayat" data-tetap>${RIWAYAT.map((r, i) => `<section class="rw${i === 0 ? ' baru' : ''}">
        <div class="rw-head"><b>${esc(tr('Versi {0}').replace('{0}', r.v))}</b>${r.v === APP_VERSION ? `<span class="badge">${esc(tr('Terpasang'))}</span>` : ''}<span class="tiny muted">${esc(tgl(r.tgl))}</span></div>
        <ul>${poin(r).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}</div>`,
    foot: '<button class="btn" data-close>Tutup</button>',
  });
}

// ------------------------------------------------------------------ masukan & lapor bug
const REPO_GITHUB = 'https://github.com/okiprakasa/SMARTS';
const JENIS_MASUKAN = [['saran', 'Saran'], ['bug', 'Lapor Bug'], ['tanya', 'Pertanyaan']];
function infoTeknis() {
  return [`Versi SMARTS: ${APP_VERSION}`, `Perangkat: ${sync.namaPerangkat()}`, `Terpasang: ${isStandalone() ? 'ya' : 'tidak (browser)'}`,
    `Layar: ${innerWidth}×${innerHeight}`, `Bahasa: ${bahasa()}`, `Online: ${navigator.onLine ? 'ya' : 'tidak'}`].join('\n');
}
/**
 * Perkecil foto untuk lampiran: JPEG, sisi terpanjang paling banyak 1600 px (diturunkan lagi bila masih besar).
 * Mengembalikan { nama, data: base64 tanpa awalan, url: pratinjau }.
 */
async function kecilkanFoto(file) {
  let gbr;
  try { gbr = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    gbr = await new Promise((ok, gagal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = gagal; im.src = URL.createObjectURL(file); });
  }
  const w0 = gbr.width; const h0 = gbr.height;
  for (const [maks, mutu] of [[1600, 0.8], [1280, 0.7], [1024, 0.6]]) {
    const k = Math.min(1, maks / Math.max(w0, h0));
    const cv = document.createElement('canvas');
    cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k);
    cv.getContext('2d').drawImage(gbr, 0, 0, cv.width, cv.height);
    const url = cv.toDataURL('image/jpeg', mutu);
    const data = url.slice(url.indexOf(',') + 1);
    if (data.length < 1.3e6 || maks === 1024) return { nama: file.name || 'foto.jpg', data, url };
  }
  return null;
}
const MAKS_FOTO_MASUKAN = 3;
/** Catatan kecil di Kalkulator & Panduan: kemungkinan keliru dan jalan melaporkannya. */
const htmlCatatanKeliru = (awal) => `<p class="catatan-keliru">${I.info}<span><span>${awal}</span> <span>Menemukan rumus, pembulatan, atau penjelasan yang salah?</span>
  <button type="button" class="link-btn" id="btnLaporKeliru">Laporkan</button></span></p>`;

function bukaMasukan(awal = 'saran') {
  let jenis = JENIS_MASUKAN.some(([v]) => v === awal) ? awal : 'saran';
  const foto = [];
  const bisaServer = sync.aktif() && !!S.akun?.uid;
  sheet({
    title: 'Masukan & Lapor Bug',
    body: `<div id="mkMsg" role="alert"></div>
      <div class="seg" id="segMasukan" role="group" aria-label="Jenis masukan">${JENIS_MASUKAN.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === jenis ? 'active' : ''}">${l}</button>`).join('')}</div>
      <div class="field" style="margin-top:12px"><label for="mkJudul">Judul singkat</label><input class="input" id="mkJudul" maxlength="120" placeholder="Cth: Tombol simpan tidak bisa diketuk"></div>
      <div class="field" style="margin-top:10px"><label for="mkIsi">Isi</label><textarea class="input" id="mkIsi" rows="6" maxlength="4000" placeholder="Ceritakan saran Anda, atau langkah sampai masalah muncul."></textarea></div>
      <div class="field" style="margin-top:10px"><span class="label">Foto atau tangkapan layar <small class="opsional">opsional, maks. 3</small></span>
        <div class="mk-foto" id="mkFoto"></div>
        <label class="btn sm ghost" for="mkFile" id="mkTambahFoto" style="align-self:flex-start">${I.plus} Lampirkan foto</label>
        <input type="file" id="mkFile" accept="image/*" multiple class="hidden"></div>
      <label class="switch" style="margin-top:12px"><span>Sertakan info perangkat<br><span class="tiny muted">Versi aplikasi, jenis HP dan browser, ukuran layar. Membantu menelusuri bug.</span></span>
        <input type="checkbox" id="mkInfo" checked><span class="track"></span></label>
      <div class="grid" style="margin-top:14px">
        ${bisaServer ? `<button type="button" class="btn" id="mkKirim">${I.pesan} Kirim</button>` : ''}
        <button type="button" class="btn${bisaServer ? ' ghost' : ''}" id="mkEmail">${I.pesan} Kirim lewat Email</button>
        <button type="button" class="btn ghost" id="mkGithub">${I.share} Kirim ke GitHub</button>
        <button type="button" class="btn ghost sm" id="mkSalin">${I.copy} Salin teks</button>
      </div>
      <p class="tiny muted" style="margin:10px 2px 0">${bisaServer ? '<b>Kirim</b> mengirim pesan beserta fotonya langsung ke pengembang (butuh internet); balasan dikirim ke email akun Anda. ' : ''}<b>Email</b> membuka aplikasi email Anda dengan pesan siap kirim ke ${EMAIL_MASUKAN}; foto dilampirkan sendiri di aplikasi email. <b>GitHub</b> membutuhkan akun GitHub dan laporannya terlihat publik, jadi jangan tulis data pribadi atau data perusahaan. Bila semuanya tidak bisa, salin teksnya lalu kirim lewat aplikasi lain.</p>`,
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('mkMsg'));
      aturPil();
      if (jenis === 'bug') q('mkIsi').placeholder = 'Langkah sampai masalah muncul, apa yang terjadi, dan apa yang seharusnya terjadi.';
      const tulisFoto = () => {
        q('mkFoto').innerHTML = foto.map((f, i) => `<figure><img src="${f.url}" alt="Foto ${i + 1}"><button type="button" class="mk-hapus" data-hapus="${i}" aria-label="Hapus foto ${i + 1}">${I.x}</button></figure>`).join('');
        q('mkTambahFoto').classList.toggle('hidden', foto.length >= MAKS_FOTO_MASUKAN);
      };
      q('mkFoto').onclick = (e) => { const b = e.target.closest('[data-hapus]'); if (b) { foto.splice(+b.dataset.hapus, 1); tulisFoto(); } };
      q('mkFile').onchange = async (e) => {
        const daftar = [...e.target.files].filter((f) => f.type.startsWith('image/'));
        e.target.value = '';
        if (foto.length + daftar.length > MAKS_FOTO_MASUKAN) pesan(`Paling banyak ${MAKS_FOTO_MASUKAN} foto.`);
        for (const f of daftar.slice(0, MAKS_FOTO_MASUKAN - foto.length)) {
          try { const k = await kecilkanFoto(f); if (k) foto.push(k); } catch { pesan('Foto tidak dapat dibaca. Pilih foto lain.'); }
        }
        tulisFoto();
      };
      q('segMasukan').onclick = (e) => {
        const b = e.target.closest('button[data-v]');
        if (!b) return;
        jenis = b.dataset.v;
        pilihSeg(q('segMasukan'), b);
        q('mkIsi').placeholder = jenis === 'bug' ? 'Langkah sampai masalah muncul, apa yang terjadi, dan apa yang seharusnya terjadi.'
          : jenis === 'tanya' ? 'Tulis pertanyaan Anda.' : 'Ceritakan saran Anda, atau langkah sampai masalah muncul.';
      };
      const label = () => JENIS_MASUKAN.find(([v]) => v === jenis)[1];
      const siapkan = () => {
        const judul = q('mkJudul').value.trim();
        const isi = q('mkIsi').value.trim();
        if (!isi) { pesan('Isi masukan wajib diisi.'); q('mkIsi').focus(); return null; }
        pesan('');
        return { judul: `[${label()}] ${judul || isi.split('\n')[0].slice(0, 60)}`, judulAsli: judul, isi, info: q('mkInfo').checked ? infoTeknis() : '' };
      };
      q('mkKirim')?.addEventListener('click', async () => {
        const m = siapkan();
        if (!m) return;
        if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
        const b = q('mkKirim');
        b.disabled = true; b.textContent = tr('Mengirim…');
        try {
          await sync.kirimMasukan({ jenis, judul: m.judulAsli, isi: m.isi, info: m.info, foto: foto.map(({ nama, data }) => ({ nama, data })) });
          close();
          toast('Terima kasih, masukan terkirim', 'ok');
        } catch (e) {
          console.warn(e);
          const kode = String(e?.code || '').replace('functions/', '');
          pesan(['resource-exhausted', 'invalid-argument', 'failed-precondition'].includes(kode) && e.message ? e.message
            : 'Belum bisa mengirim langsung. Pakai Kirim lewat Email, lalu lampirkan fotonya di aplikasi email.');
          b.disabled = false; b.innerHTML = `${I.pesan} ${tr('Kirim')}`;
        }
      });
      q('mkEmail').onclick = () => {
        const m = siapkan();
        if (!m) return;
        const badan = `${m.isi}\n\n${foto.length ? `(${foto.length} foto saya lampirkan)\n\n` : ''}${m.info ? `---\n${m.info}\n` : ''}${S.akun?.email ? `Akun: ${S.akun.email}\n` : ''}`;
        if (foto.length) toast('Lampirkan fotonya di aplikasi email sebelum mengirim');
        location.href = `mailto:${EMAIL_MASUKAN}?subject=${encodeURIComponent(`SMARTS ${m.judul}`)}&body=${encodeURIComponent(badan)}`;
      };
      q('mkGithub').onclick = () => {
        const m = siapkan();
        if (!m) return;
        const badan = `${m.isi}\n\n${m.info ? `<details><summary>Info perangkat</summary>\n\n\`\`\`\n${m.info}\n\`\`\`\n</details>\n` : ''}`;
        const lbl = { bug: 'bug', saran: 'enhancement', tanya: 'question' }[jenis];
        window.open(`${REPO_GITHUB}/issues/new?title=${encodeURIComponent(m.judul)}&labels=${lbl}&body=${encodeURIComponent(badan)}`, '_blank', 'noopener');
      };
      q('mkSalin').onclick = async () => {
        const m = siapkan();
        if (!m) return;
        try {
          await navigator.clipboard.writeText(`Kepada: ${EMAIL_MASUKAN}\n${m.judul}\n\n${m.isi}${m.info ? `\n\n---\n${m.info}` : ''}`);
          toast('Teks disalin', 'ok');
        } catch { pesan('Teks tidak dapat disalin di browser ini.'); }
      };
    },
  });
}

// ------------------------------------------------------------------ hapus akun
/** Hapus akun: ketik ulang email, konfirmasi password (akun Google: pilih ulang akunnya), lalu PIN atau biometrik perangkat. */
function formHapusAkun() {
  const email = S.akun.email;
  const pakaiPw = sync.punyaPassword() || !umum(); // akun Umum yang masuk dengan Google dikonfirmasi lewat Google
  sheet({
    title: 'Hapus Akun',
    body: `<div class="alert err" style="margin:0 0 12px">${I.warn}<span>Tindakan ini permanen dan tidak dapat dibatalkan.</span></div>
      <p class="small" style="margin:0 0 6px"><b>Yang dihapus:</b></p>
      <ul class="small muted hapus-daftar">
        <li>Akun login <b>${esc(email)}</b></li>
        ${umum() ? '<li>Setelan akun di server</li>' : '<li>Semua data di server: sounding, laporan BA, master data, setelan, dan PIN</li>'}
        <li>Semua data di perangkat ini; perangkat lain otomatis keluar</li>
      </ul>
      ${umum() ? '<div style="height:12px"></div>' : `<p class="small" style="margin:10px 0 6px"><b>Yang tetap ada:</b></p>
      <ul class="small muted hapus-daftar">
        <li>Catatan verifikasi QR dokumen yang sudah dicetak, agar keasliannya tetap bisa dicek</li>
        <li>Nomor BA yang sudah terbit di register nomor kantor, beserta email penerbitnya</li>
      </ul>
      <p class="tiny muted" style="margin:8px 2px 12px">Butuh salinan? Batalkan dulu, lalu buat cadangan di Setelan › Aplikasi › Cadangan Data.</p>`}
      <div id="haMsg" role="alert"></div>
      <form id="fHapusAkun" class="grid" novalidate>
        <div class="field"><label for="haEmail">Ketik <b>${esc(email)}</b> untuk konfirmasi</label>
          <input class="input" id="haEmail" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        ${pakaiPw ? isianPassword('haPw', 'Password Akun', 'current-password') : '<p class="small muted" style="margin:0">Untuk konfirmasi, Anda akan diminta memilih akun Google yang sama.</p>'}
      </form>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn danger" type="submit" form="fHapusAkun" id="haKirim" disabled>Hapus akun saya</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('haMsg'));
      const btn = q('haKirim');
      const cocok = () => q('haEmail').value.trim().toLowerCase() === email.toLowerCase();
      pasangMata(el);
      q('haEmail').addEventListener('input', () => { btn.disabled = !cocok(); });
      q('fHapusAkun').onsubmit = async (e) => {
        e.preventDefault();
        if (btn.disabled || !cocok()) return;
        if (!navigator.onLine) { pesan('Menghapus akun butuh internet.'); return; }
        if (pakaiPw && !q('haPw').value) { pesan('Password akun wajib diisi.'); q('haPw').focus(); return; }
        pesan('');
        btn.disabled = true; btn.textContent = 'Memeriksa…';
        try {
          await sync.konfirmasiAkun(q('haPw')?.value, { salah: 'Password akun salah.', coba: 3 });
          if (!umum() && !(await mintaPin('menghapus akun'))) { btn.disabled = false; btn.textContent = 'Hapus akun saya'; return; }
          btn.textContent = 'Menghapus…';
          S.sedangKeluar = true;
          renderMemuat('Menghapus akun…');
          close();
          await sync.hapusAkun();
          await hapusDataLokal();
          await db.kvDel('akunUid');
          await db.kvDel(KV_UMUM);
          localStorage.removeItem(KUNCI_WAJIB);
          sessionStorage.setItem('pesanLogin', 'Akun Anda dan seluruh datanya sudah dihapus.');
          location.reload();
        } catch (err) {
          S.sedangKeluar = false;
          if (sync.dibatalkan(err)) { btn.disabled = false; btn.textContent = 'Hapus akun saya'; return; }
          const teks = `Akun belum terhapus: ${sync.pesanGalat(err)}`;
          if (el.isConnected) { pesan(esc(teks)); btn.disabled = false; btn.textContent = 'Hapus akun saya'; } else { toast(teks, 'err'); go('setelan'); }
        }
      };
    },
  });
}

// ================================================================== ONBOARDING
function renderOnboarding() {
  S.diOnboarding = true;
  $('#tabbar').classList.add('hidden');
  setTopbar('Selamat datang', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/icon-192.png" alt="">${sync.aktif() && S.pinBa ? '<span class="langkah-ke">Langkah 2 dari 2</span>' : ''}<h2>Selamat Datang</h2>
      <p>Hitung muatan barang curah dari hasil sounding tangki dan terbitkan Laporan Hitung, BA Pemeriksaan Fisik, serta BA Pengambilan Contoh — tanpa internet.</p></div>
    <div class="card" style="margin-top:16px">
      <div class="card-title"><h3>Data Petugas (Profil Anda)</h3></div>
      <form id="fOn" class="grid" autocomplete="off">
        <div class="field"><label>Nama Lengkap *</label><input class="input" name="nama" placeholder="Cth: Adam Malik" autocomplete="name"></div>
        <div class="field"><label>NIP (18 digit) *</label><input class="input num" name="nip" inputmode="numeric" maxlength="21" placeholder="199001012010011001"><span class="err-text" id="nipErr"></span></div>
        <div class="grid g2">
          <div class="field"><label>Golongan *</label><select class="input" name="gol">${GOLONGAN.map((g) => opt(g, g, 'III/a')).join('')}</select></div>
          <div class="field"><label>Pangkat</label><input class="input" id="pangkatOn" readonly value="${esc(pangkatDari('III/a'))}"></div>
        </div>
        <div class="field"><label>Jabatan *</label><input class="input" name="jabatan" list="dlJab" placeholder="Cth: Pemeriksa Bea dan Cukai Ahli Pertama">
          <datalist id="dlJab">${JABATAN_SARAN.map((x) => `<option value="${esc(x)}">`).join('')}</datalist></div>
        <div class="field"><label>Kantor *</label>${htmlPilihKantor('')}
          <span class="hint">Data kantor diperbarui lewat pembaruan aplikasi.</span></div>
        <button class="btn block" type="submit">Mulai Menggunakan</button>
      </form>
    </div>
    <p class="tiny muted" style="text-align:center">Punya file cadangan? <label for="fileOn" style="color:var(--primary);font-weight:700;cursor:pointer">Pulihkan dari cadangan</label></p>
    <input type="file" id="fileOn" accept="application/json,.json" class="hidden">`;
  slotInstall();
  const f = $('#fOn');
  f.gol.onchange = () => { $('#pangkatOn').value = pangkatDari(f.gol.value); };
  f.nip.oninput = () => { $('#nipErr').textContent = f.nip.value.replace(/\D/g, '').length >= 18 ? cekNip(f.nip.value.replace(/\D/g, '')) : ''; };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = ambilForm(f);
    if (!v.nama) return toast('Nama wajib diisi', 'err');
    v.nip = v.nip.replace(/\D/g, '');
    const nipErr = cekNip(v.nip);
    if (nipErr) { $('#nipErr').textContent = nipErr; return toast(nipErr, 'err'); }
    if (!v.jabatan) return toast('Jabatan wajib diisi', 'err');
    if (!v.kantorId) return toast('Kantor wajib dipilih', 'err');
    const nama = namaCase(v.nama);
    if (!(await confirmBox(`${nama}, NIP ${nipSpasi(v.nip)}. Setelah disimpan, nama dan NIP terikat ke akun ini dan tidak bisa diubah. Sudah benar?`, { ok: 'Sudah benar', batal: 'Periksa lagi', title: 'Periksa Nama dan NIP' }))) return undefined;
    const rec = { id: uid(), nama, nip: v.nip, gol: v.gol, jabatan: titleCase(v.jabatan), kantorId: v.kantorId };
    await db.put('pegawai', rec);
    await saveSettings({ profilId: rec.id, onboarded: true });
    await kunciIdentitas(rec);
    S.calc.pegawaiId = profil().id;
    if (sync.aktif() && !S.pinBa) await db.kvSet(KV_WAJIB_PIN, true);
    S.diOnboarding = false;
    go('hitung');
    toast(`Selamat datang, ${profil().nama}!`, 'ok');
    return undefined;
  };
  $('#fileOn').onchange = async (e) => {
    try {
      const json = JSON.parse(await e.target.files[0].text());
      await db.importAll(json, { replace: true });
      await pulihkanTambahan(json, true);
      S.settings = { ...DEFAULT_SETTINGS, ...(await db.kvGet('settings')), onboarded: true };
      await db.kvSet('settings', S.settings);
      await loadAll();
      applyTheme();
      S.diOnboarding = false;
      go('hitung');
      tanyaIdentitas();
      toast('Data dipulihkan', 'ok');
    } catch (err) { toast(err.message || 'File tidak valid', 'err'); }
  };
}

// ================================================================== PANDUAN
const SUB_PANDUAN = [['panduan', 'Panduan'], ['istilah', 'Istilah'], ['latihan', 'Latihan']];
/** Menu Panduan: cara memakai, istilah (pop-up bertingkat), dan latihan soal. */
function renderPanduan() {
  setTopbar('Panduan', 'Sounding & cara memakai aplikasi', S.view === 'panduan' ? `<button class="icon-btn" id="btnBack" aria-label="Kembali">${I.back}</button>` : '');
  main().innerHTML = `<div class="seg" id="segPanduan" role="tablist" aria-label="Bagian panduan" style="margin-bottom:12px">
      ${SUB_PANDUAN.map(([k, l]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === S.panduanTab}" class="${k === S.panduanTab ? 'active' : ''}">${l}</button>`).join('')}
    </div><div id="isiPanduan"></div>${htmlCatatanKeliru('Panduan, istilah, dan latihan disusun untuk belajar dan bisa saja keliru atau tertinggal dari peraturan terbaru.')}`;
  $('#btnLaporKeliru').onclick = () => bukaMasukan('bug');
  $('#segPanduan').onclick = (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b || b.dataset.t === S.panduanTab) return;
    S.panduanTab = b.dataset.t;
    const arah = pilihSeg($('#segPanduan'), b);
    renderIsiPanduan();
    window.scrollTo({ top: 0, behavior: 'instant' });
    animasiMasuk($('#isiPanduan'), arah);
  };
  renderIsiPanduan();
  aturPil();
  if (!S.settings.panduanDilihat) saveSettings({ panduanDilihat: true });
}
function renderIsiPanduan() {
  const el = $('#isiPanduan');
  if (S.panduanTab === 'istilah') { el.innerHTML = htmlIstilah(); pasangIstilah(el); return; }
  if (S.panduanTab === 'latihan') { pasangLatihan(el); return; }
  let tinggi = null;
  try { if (!S.calc.contoh) tinggi = hitung(calcInput(S.calc), S.settings.opts).tinggiTerkoreksiMm ?? null; } catch { /* kalkulator kosong */ }
  el.innerHTML = htmlPanduan({ tinggi });
  pasangPanduan(el);
  tandaiIstilah(el); // bahasa lain: ditandai sesudah teksnya diterjemahkan
  pasangAsisten(el);
}
/**
 * Panduan dari tombol "?" di halaman lain. bagian = id di halaman Panduan (tanpa "pd-") yang langsung dibuka.
 * Dari form BA: isian disimpan dan Kembali membuka form lagi.
 */
function bukaPanduan(bagian = '') {
  S.panduanTab = 'panduan';
  const dariLap = S.view === 'lap';
  const gulir = window.scrollY;
  if (dariLap) {
    Object.assign(S.lap, ambilForm($('#fLap'))); tulisDrafLap(true);
    S.view = 'panduan';
    $$('.fab, .resultbar').forEach((e) => e.remove());
    renderPanduan();
    animasiMasuk(main(), 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('#btnBack').onclick = () => {
      S.view = 'lap';
      go('data', { keepView: true, arah: -1 });
      window.scrollTo({ top: gulir, behavior: 'instant' });
    };
  } else go('panduan');
  const tuju = bagian && document.getElementById(`pd-${bagian}`);
  if (tuju) { tuju.closest('details').open = true; tuju.scrollIntoView({ block: 'start' }); }
}

// ================================================================== INSTAL
const UA = navigator.userAgent;
const isAndroid = /android/i.test(UA);
const isIOS = !isAndroid && (/iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
// Browser di dalam aplikasi lain (WhatsApp, Instagram, Facebook, dll.) tidak bisa memasang PWA
const isInApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|MicroMessenger|TikTok|musical_ly|; wv\)|GSA\//i.test(UA);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ikonBagikan = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const ikonTambah = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const ikonTitik = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/></svg>';
const lk = (ic) => `<span class="lk-ic">${ic}</span>`;

/** Bisa ditawarkan pemasangan di perangkat ini? */
const bisaPasang = () => !isStandalone() && !!(S.installEvt || isIOS || isAndroid || isInApp);

/** Langkah pemasangan sesuai perangkat (dipakai di lembar petunjuk & Setelan). */
function htmlLangkahPasang() {
  let langkah;
  if (isInApp) {
    const br = isIOS ? 'Safari' : 'Chrome';
    langkah = [
      `Halaman ini terbuka di dalam aplikasi lain (mis. WhatsApp), yang tidak bisa memasang aplikasi.`,
      `Ketuk menu ${lk(ikonTitik)} atau <b>…</b> di pojok layar, lalu pilih <b>Buka di ${br}</b> / <b>Buka di browser</b>.`,
      `Di ${br}, ikuti petunjuk pemasangan yang muncul.`,
    ];
  } else if (isIOS) {
    langkah = [
      `Ketuk tombol <b>Bagikan</b> ${lk(ikonBagikan)} di bilah Safari (bawah layar di iPhone, atas di iPad).`,
      `Gulir ke bawah, lalu pilih <b>Tambah ke Layar Utama</b> ${lk(ikonTambah)}.`,
      `Ketuk <b>Tambah</b> di kanan atas.`,
    ];
  } else if (isAndroid) {
    langkah = [
      `Ketuk menu ${lk(ikonTitik)} di kanan atas Chrome.`,
      `Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.`,
      `Ketuk <b>Instal</b>.`,
    ];
  } else {
    langkah = [
      `Klik ikon instal ${lk(I.download)} di ujung kanan kolom alamat Chrome/Edge, lalu <b>Instal</b>.`,
      `Atau buka alamat ini di HP dan pasang dari sana.`,
    ];
  }
  return `<ol class="langkah">${langkah.map((t, i) => `<li><span class="lk-no">${i + 1}</span><div>${t}</div></li>`).join('')}</ol>`;
}

/** Baris ringkas ajakan memasang. denganTutup = tampilkan tombol × (tab Hitung). */
function htmlChipPasang(denganTutup) {
  return `<div class="inst-chip-wrap"><button class="inst-chip" data-inst="buka">
      <img class="inst-chip-logo" src="icons/icon-192.png" alt="">
      <span class="inst-chip-tx"><b>Pasang di layar utama</b><small>Bisa dipakai tanpa internet</small></span>
      <span class="inst-chip-cta">${S.installEvt ? 'Pasang' : 'Caranya'}</span>
    </button>${denganTutup ? `<button class="inst-chip-x" data-inst="tutup" aria-label="Sembunyikan">${I.x}</button>` : ''}</div>`;
}

/** lengkap=true untuk kartu di Setelan (langkah langsung terlihat). */
function htmlInstall(lengkap = false) {
  if (isStandalone()) return '';
  if (lengkap) {
    if (S.installEvt) return htmlChipPasang(false);
    return `${htmlLangkahPasang()}${isInApp ? '<button class="btn sm ghost" data-inst="salin" style="margin-top:12px">Salin alamat</button>' : ''}`;
  }
  return bisaPasang() ? htmlChipPasang(true) : '';
}

function bukaPetunjukPasang() {
  sheet({
    title: 'Pasang Aplikasi',
    body: `<div class="lk-hero"><img src="icons/icon-192.png" alt=""><div><b>SMARTS</b><span>Sounding Mobile Apps Report &amp; Sampling</span></div></div>
      ${htmlLangkahPasang()}
      <p class="tiny muted" style="margin:16px 2px 0">Setelah terpasang, buka aplikasi dari ikon <b>SMARTS</b> di layar utama.</p>`,
    foot: isInApp ? '<button class="btn block" data-inst="salin">Salin alamat aplikasi</button>' : '<button class="btn block" data-close>Mengerti</button>',
    onMount: (el) => pasangHandlerInstall(el, () => {}),
  });
}

function pasangHandlerInstall(root, sesudah) {
  root.querySelectorAll('[data-inst]').forEach((b) => {
    b.onclick = async () => {
      const a = b.dataset.inst;
      if ((a === 'pasang' || a === 'buka') && S.installEvt) {
        S.installEvt.prompt();
        const { outcome } = await S.installEvt.userChoice;
        S.installEvt = null;
        if (outcome === 'accepted') toast('Aplikasi sedang dipasang', 'ok');
      } else if (a === 'buka') {
        bukaPetunjukPasang();
        return;
      } else if (a === 'tutup') {
        localStorage.setItem('installTutup', String(Date.now()));
      } else if (a === 'salin') {
        const url = location.href.split('?')[0];
        try { await navigator.clipboard.writeText(url); toast('Alamat disalin, tempel di Chrome/Safari', 'ok'); } catch { toast(url); }
        return;
      }
      sesudah();
    };
  });
}

/** Slot ajakan memasang di bagian bawah halaman login, verifikasi & perkenalan. */
function slotInstall() {
  if (!$('#installSlot')) main().insertAdjacentHTML('beforeend', '<div id="installSlot" class="inst-bawah" data-bawah="1"></div>');
  renderInstallBanner();
}

function renderInstallBanner() {
  const slot = $('#installSlot');
  if (!slot) return;
  if (slot.dataset.bawah) {
    slot.innerHTML = bisaPasang() ? htmlChipPasang(false) : '';
  } else {
    const tutup = +localStorage.getItem('installTutup') || 0;
    const sembunyi = Date.now() - tutup < 3 * 864e5;
    slot.innerHTML = sembunyi ? '' : htmlInstall(false);
  }
  pasangHandlerInstall(slot, renderInstallBanner);
}

// ================================================================== AKUN (Firebase)
function sembunyikanNavigasi() {
  $('#tabbar').classList.add('hidden');
  $$('.fab, .resultbar').forEach((e) => e.remove());
  main().classList.remove('with-result', 'ringkas');
}

function renderMemuat(teks) {
  sembunyikanNavigasi();
  setTopbar(teks, '', '', { tema: false });
  main().innerHTML = `<div class="loading"><div class="spinner"></div><p>${esc(teks)}</p></div>`;
}

const isianPassword = (id, label, ac, ph = '') => `<div class="field"><label for="${id}">${label}</label><div class="pw-wrap">
    <input class="input" id="${id}" type="password" autocomplete="${ac}" placeholder="${ph}">
    <button type="button" class="pw-eye" data-eye="${id}" aria-label="Tampilkan password">${I.eye}</button></div></div>`;
const pasangMata = (el) => $$('[data-eye]', el).forEach((b) => { b.onclick = () => { const i = $('#' + b.dataset.eye, el); i.type = i.type === 'password' ? 'text' : 'password'; }; });
/** Daftar syarat password baru yang tercentang selagi mengetik di isian `id`. */
const htmlSyarat = (id) => `<ul class="syarat" data-syarat="${id}" aria-label="Syarat password"></ul>`;
const pasangSyarat = (el) => $$('[data-syarat]', el).forEach((ul) => {
  const i = $('#' + ul.dataset.syarat, el);
  const isi = () => { ul.innerHTML = syaratSandi(i.value).map((x) => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '○'} ${x.t}</li>`).join(''); };
  i.addEventListener('input', isi);
  isi();
});
const pesanLembar = (wadah) => (t, jenis = 'err') => {
  wadah.innerHTML = t ? `<div class="alert ${jenis}" style="margin:0 0 12px">${/err|warn/.test(jenis) ? I.warn : I.info}<span>${t}</span></div>` : '';
  if (t) wadah.scrollIntoView({ block: 'nearest' });
};

// ------------------------------------------------------------------ PIN Laporan BA
// Bukan type="password": agar pengelola password browser tidak menawarkan menyimpan PIN sebagai password akun.
const isianPin = (id, label) => `<div class="field"><label for="${id}">${label}</label>
    <input class="input pin-in" id="${id}" type="text" inputmode="numeric" maxlength="${PANJANG_PIN}" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${'•'.repeat(PANJANG_PIN)}"></div>`;
const hanyaAngka = (el) => $$('.pin-in', el).forEach((i) => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); }));

/** Lembar yang menghasilkan true/false: isi(el, selesai) memanggil selesai() bila berhasil; ditutup = false. */
function lembarTanya(opsi, isi) {
  return new Promise((res) => {
    let ok = false;
    sheet({
      ...opsi,
      onMount: (el, close) => {
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); res(ok); } });
        obs.observe($('#sheet-root'), { childList: true });
        isi(el, () => { if (el.isConnected) { ok = true; close(); } });
      },
    });
  });
}

/** Minta PIN sebelum membuat/mengubah/menghapus laporan BA. Bila PIN belum ada, pengguna diminta membuatnya dulu. */
function mintaPin(aksi) {
  if (!S.pinBa) return formPin('buat', aksi);
  return lembarTanya({
    title: 'Masukkan PIN',
    body: `<div id="pnMsg" role="alert"></div>
      ${S.bio ? `<button type="button" class="btn block" id="pnBio" style="margin-bottom:12px">${I.sidik} Pakai ${biometrik.namaCara()}</button>` : ''}
      <form id="fPin" class="grid" novalidate>${isianPin('pnCek', `PIN untuk ${esc(aksi)}`)}</form>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="pnLupa" style="margin-top:10px">Lupa PIN?</button>' : ''}`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fPin">Lanjut</button>',
  }, (el, selesai) => {
    const f = $('#fPin', el);
    const i = $('#pnCek', el);
    const pesan = pesanLembar($('#pnMsg', el));
    let sibuk = false;
    hanyaAngka(el);
    // sidik jari / Face ID langsung ditawarkan (masih dalam ketukan pengguna); batal = isi PIN
    if (S.bio) { const b = $('#pnBio', el); b.onclick = () => cobaBiometrik(b, selesai); cobaBiometrik(b, selesai); } else i.focus();
    i.addEventListener('input', () => { if (i.value.length === PANJANG_PIN) f.requestSubmit(); });
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (sibuk) return;
      if (i.value.length !== PANJANG_PIN) { pesan(`PIN harus ${PANJANG_PIN} angka.`); i.focus(); return; }
      sibuk = true;
      try {
        const salah = await periksaPin(i.value, S.pinBa);
        if (!salah) { selesai(); return; }
        pesan(esc(salah)); i.value = ''; i.focus();
      } catch (err) { pesan(esc(err.message)); } finally { sibuk = false; }
    };
    $('#pnLupa', el)?.addEventListener('click', async () => { if (await formPin('lupa')) selesai(); });
  });
}

/** Minta sidik jari / Face ID; berhasil = selesai(). Gagal atau batal: tidak apa-apa, PIN tetap bisa diisi. */
async function cobaBiometrik(tombol, selesai) {
  if (tombol.disabled) return;
  tombol.disabled = true;
  try { if (await biometrik.verifikasi(S.bio)) selesai(); } finally { tombol.disabled = false; }
}

/** Sakelar Setelan › PIN: daftarkan perangkat ini (lalu buktikan dengan PIN), atau matikan. */
async function aturBiometrik(sw) {
  if (!sw.checked) {
    await db.kvDel('biometrik');
    S.bio = null;
    toast(`${biometrik.namaCara()} dimatikan`);
    return;
  }
  let rec;
  try {
    rec = await biometrik.daftarkan({ uid: S.akun?.uid || 'lokal', email: S.akun?.email || '' }); // langsung dari ketukan sakelar
  } catch (err) {
    sw.checked = false;
    if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') toast(`${biometrik.namaCara()} tidak dapat diaktifkan: ${err?.message || err}`, 'err');
    return;
  }
  // hanya pemilik PIN yang boleh menggantikan PIN dengan sidik jarinya sendiri
  if (!(await mintaPin(`mengaktifkan ${biometrik.namaCara()}`))) { sw.checked = false; return; }
  await db.kvSet('biometrik', rec);
  S.bio = rec;
  toast(`${biometrik.namaCara()} aktif di perangkat ini`, 'ok');
}

async function simpanPin(pin) {
  const rec = await buatPin(pin);
  await db.kvSet('pinBa', rec);
  S.pinBa = rec;
  lupakanSalah();
  sync.kirimPin(rec);
}

/** Akun baru (belum punya profil) wajib membuat PIN. Ditandai juga bila profil sempat dibuat saat offline tanpa PIN. */
const KV_WAJIB_PIN = 'wajibPin';
const perluPin = async () => !umum() && !!S.akun?.email && !S.pinBa && (!S.pegawai.length || !!(await db.kvGet(KV_WAJIB_PIN)));

function renderWajibPin() {
  S.diWajibPin = true;
  sembunyikanNavigasi();
  setTopbar('Buat PIN', '');
  const akunBaru = !S.pegawai.length;
  main().innerHTML = `
    <div class="welcome"><img src="icons/icon-192.png" alt="">${akunBaru ? '<span class="langkah-ke">Langkah 1 dari 2</span>' : ''}<h2>Buat PIN</h2>
      <p>PIN wajib dibuat. PIN ini diminta setiap kali membuat, mengubah, atau menghapus laporan BA, dan berlaku di semua perangkat dengan akun yang sama.</p></div>
    <form class="card auth grid" id="fWajibPin" novalidate><div id="wpMsg" role="alert"></div>
      ${isianPin('wpBaru', `PIN Baru (${PANJANG_PIN} angka)`)}
      ${isianPin('wpUlang', 'Ulangi PIN Baru')}
      <button class="btn block" type="submit" id="wpSimpan">Simpan PIN</button>
      <button type="button" class="btn ghost sm block" id="btnKeluarP">Keluar / ganti akun</button></form>`;
  const f = $('#fWajibPin');
  const pesan = pesanLembar($('#wpMsg'));
  const salah = (id, t) => { pesan(esc(t)); $('#' + id).focus(); };
  hanyaAngka(f);
  $('#wpBaru').focus({ preventScroll: true });
  $('#btnKeluarP').onclick = () => keluarAkun();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#wpSimpan');
    if (btn.disabled) return;
    const baru = $('#wpBaru').value;
    const ep = cekPinBaru(baru);
    if (ep) return salah('wpBaru', ep);
    if (baru !== $('#wpUlang').value) return salah('wpUlang', 'Ulangi PIN baru tidak sama.');
    // tanpa jawaban server, PIN yang mungkin sudah ada di akun ini bisa tertimpa
    btn.disabled = true; btn.textContent = 'Memproses…';
    try {
      if (!S.pinDicek) {
        let ada;
        try { ada = await sync.ambilPin(); } catch (err) {
          if (err?.code === 'permission-denied') throw err;
          console.warn('cek PIN', err);
          throw new Error('Belum tersambung ke server. Periksa koneksi internet, lalu coba lagi.');
        }
        if (!f.isConnected) return; // server keburu menjawab lewat sinkronisasi dan layarnya sudah berganti
        await terimaPin(ada, true);
        if (ada) { toast('Akun ini sudah punya PIN. Pakai PIN yang lama.'); await lanjutApp(); return; }
      }
      await simpanPin(baru);
      toast('PIN dibuat', 'ok');
      if (S.bioBisa && !S.bio) tawarkanBiometrik(); else await lanjutApp();
    } catch (err) { pesan(esc(sync.pesanGalat(err))); btn.disabled = false; btn.textContent = 'Simpan PIN'; }
  };
}

/** Setelah PIN pertama dibuat: tawarkan sidik jari / Face ID (opsional, bisa diatur lagi di Setelan › Akun). */
function tawarkanBiometrik() {
  const cara = biometrik.namaCara();
  setTopbar(cara.charAt(0).toUpperCase() + cara.slice(1), '');
  main().innerHTML = `
    <div class="welcome"><div class="bio-ikon" aria-hidden="true">${I.sidik}</div><h2>Pakai ${esc(cara)}?</h2>
      <p>Opsional. Buka laporan BA dan kunci aplikasi dengan ${esc(cara)} sebagai pengganti mengetik PIN. Berlaku di perangkat ini saja; PIN tetap bisa dipakai.</p></div>
    <div class="card grid" style="margin-top:16px">
      <button class="btn block" id="bioYa">${I.sidik} Aktifkan ${esc(cara)}</button>
      <button class="btn ghost block" id="bioNanti">Lewati</button>
    </div>`;
  $('#bioNanti').onclick = () => lanjutApp();
  $('#bioYa').onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      // PIN baru saja dibuat oleh pemiliknya, jadi tidak perlu diminta lagi
      const rec = await biometrik.daftarkan({ uid: S.akun?.uid || 'lokal', email: S.akun?.email || '' });
      await db.kvSet('biometrik', rec);
      S.bio = rec;
      toast(`${cara} aktif di perangkat ini`, 'ok');
      await lanjutApp();
    } catch (err) {
      b.disabled = false;
      if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') toast(`${cara} tidak dapat diaktifkan: ${err?.message || err}`, 'err');
    }
  };
}

/** Buat, ganti (dengan PIN lama), atau buat ulang PIN yang lupa (dengan password akun). Resolve true bila tersimpan. */
function formPin(mode, aksi = '') {
  const email = S.akun?.email;
  return lembarTanya({
    title: { buat: 'Buat PIN Laporan BA', ganti: 'Ganti PIN', lupa: 'Buat Ulang PIN' }[mode],
    body: `<div id="pbMsg" role="alert"></div>
      ${mode === 'buat' ? `<p class="small muted" style="margin:0 0 12px">${aksi ? `Buat PIN dulu untuk ${esc(aksi)}. ` : ''}PIN ini diminta setiap kali membuat, mengubah, atau menghapus laporan BA, dan berlaku di semua perangkat dengan akun yang sama.</p>` : ''}
      ${mode === 'lupa' ? `<p class="small muted" style="margin:0 0 12px">Masukkan password akun <b>${esc(email)}</b> untuk membuat PIN baru. Butuh internet.</p>` : ''}
      <form id="fPinBaru" class="grid" novalidate>
        ${mode === 'lupa' ? `<input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>${isianPassword('pbPw', 'Password Akun', 'current-password')}` : ''}
        ${mode === 'ganti' ? isianPin('pbLama', 'PIN Saat Ini') : ''}
        ${isianPin('pbBaru', `PIN Baru (${PANJANG_PIN} angka)`)}
        ${isianPin('pbUlang', 'Ulangi PIN Baru')}
      </form>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fPinBaru" id="pbSimpan">Simpan PIN</button>',
  }, (el, selesai) => {
    const q = (id) => $('#' + id, el);
    const pesan = pesanLembar(q('pbMsg'));
    const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
    hanyaAngka(el);
    pasangMata(el);
    $('form input:not([hidden])', el).focus();
    q('fPinBaru').onsubmit = async (e) => {
      e.preventDefault();
      const btn = q('pbSimpan');
      if (btn.disabled) return;
      const baru = q('pbBaru').value;
      if (mode === 'lupa' && !q('pbPw').value) return salah('pbPw', 'Password akun wajib diisi.');
      if (mode === 'ganti' && q('pbLama').value.length !== PANJANG_PIN) return salah('pbLama', 'PIN saat ini belum lengkap.');
      const ep = cekPinBaru(baru);
      if (ep) return salah('pbBaru', ep);
      if (baru !== q('pbUlang').value) return salah('pbUlang', 'Ulangi PIN baru tidak sama.');
      pesan('');
      btn.disabled = true; btn.textContent = 'Memproses…';
      try {
        if (mode === 'lupa') await sync.konfirmasiAkun(q('pbPw').value, { salah: 'Password akun salah.' });
        if (mode === 'ganti') {
          const ps = await periksaPin(q('pbLama').value, S.pinBa);
          if (ps) { q('pbLama').value = ''; salah('pbLama', ps); return; }
        }
        if (!el.isConnected) return; // dibatalkan selagi memproses
        await simpanPin(baru);
        toast(mode === 'buat' ? 'PIN dibuat' : 'PIN berhasil diganti', 'ok');
        selesai();
      } catch (err) { pesan(esc(sync.pesanGalat(err))); } finally { btn.disabled = false; btn.textContent = 'Simpan PIN'; }
    };
  });
}

/** Ditandai saat masuk dengan password lama yang belum memenuhi syarat; dihapus setelah diganti. */
const KUNCI_WAJIB = 'wajibGantiPw';

const htmlGantiPw = (email) => `<div id="gpMsg" role="alert"></div>
  <form id="fGantiPw" class="grid" novalidate>
    <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
    ${isianPassword('gpLama', 'Password Saat Ini', 'current-password')}
    <div>${isianPassword('gpBaru', 'Password Baru', 'new-password')}${htmlSyarat('gpBaru')}</div>
    ${isianPassword('gpUlang', 'Ulangi Password Baru', 'new-password')}
  </form>`;
const CATATAN_GANTI = '<p class="tiny muted" style="margin:10px 2px 0">Butuh internet. Setelah diganti, semua perangkat lain dengan akun ini otomatis keluar dan harus masuk lagi memakai password baru.</p>';

/** Pasang perilaku form ganti password di dalam el; selesai() dipanggil setelah password berhasil diganti. */
function pasangGantiPw(el, email, selesai) {
  const q = (id) => el.querySelector('#' + id);
  const pesan = pesanLembar(q('gpMsg'));
  const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
  const btn = q('gpSimpan');
  pasangMata(el);
  pasangSyarat(el);
  q('fGantiPw').onsubmit = async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    const lama = q('gpLama').value;
    const baru = q('gpBaru').value;
    if (!lama) return salah('gpLama', 'Password saat ini wajib diisi.');
    const ep = cekPassword(baru, email);
    if (ep) return salah('gpBaru', ep);
    if (baru === lama) return salah('gpBaru', 'Password baru harus berbeda dari password saat ini.');
    if (baru !== q('gpUlang').value) return salah('gpUlang', 'Ulangi password baru tidak sama.');
    pesan('');
    btn.disabled = true; btn.textContent = 'Memproses…';
    try {
      const h = await sync.gantiPassword(lama, baru);
      localStorage.removeItem(KUNCI_WAJIB);
      selesai();
      toast(!h.lain ? 'Password diganti, tetapi perangkat lain belum dikeluarkan. Ulangi lewat Setelan › Perangkat & sesi.'
        : h.sesi ? 'Password diganti. Perangkat lain sudah dikeluarkan.' : 'Password berhasil diganti. Bila nanti diminta masuk lagi, pakai password baru.', h.lain ? 'ok' : 'err');
    } catch (err) {
      // lembar sudah ditutup saat proses berjalan: hasilnya tetap harus terlihat
      if (el.isConnected) pesan(esc(sync.pesanGalat(err))); else toast(sync.pesanGalat(err), 'err');
      btn.disabled = false; btn.textContent = 'Simpan';
    }
  };
  q('gpLupa').onclick = () => {
    if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
    formResetPassword(email, selesai);
  };
}

/** Lembar ganti password (Setelan › Akun & Sinkronisasi). */
function formGantiPassword() {
  const email = S.akun.email;
  sheet({
    title: 'Ganti Password',
    body: `${htmlGantiPw(email)}
      <button type="button" class="btn ghost sm block" id="gpLupa" style="margin-top:10px">Lupa password saat ini?</button>${CATATAN_GANTI}`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fGantiPw" id="gpSimpan">Simpan</button>',
    onMount: (el, close) => pasangGantiPw(el, email, close),
  });
}

/** Akun lama dengan password lemah: harus diganti dulu sebelum memakai aplikasi. */
function renderWajibGanti(user) {
  sembunyikanNavigasi();
  setTopbar('Perbarui password', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/icon-192.png" alt=""><h2>Perbarui Password</h2>
      <p>Password akun <b>${esc(user.email)}</b> belum memenuhi syarat keamanan terbaru. Buat password baru untuk melanjutkan; data Anda tidak berubah.</p></div>
    <div class="card auth" id="kartuGanti">${htmlGantiPw(user.email)}
      <button class="btn block" type="submit" form="fGantiPw" id="gpSimpan" style="margin-top:14px">Simpan</button>
      <button type="button" class="btn ghost sm block" id="gpLupa" style="margin-top:10px">Lupa password saat ini?</button>
      <button type="button" class="btn ghost sm block" id="btnKeluarW" style="margin-top:8px">Keluar / ganti akun</button>${CATATAN_GANTI}</div>`;
  pasangGantiPw($('#kartuGanti'), user.email, () => masukAkun(user));
  $('#btnKeluarW').onclick = () => keluarAkun();
}

// ------------------------------------------------------------------ perangkat & sesi
/** Lembar daftar perangkat yang masuk + keluar dari semua perangkat. */
function formPerangkat() {
  const email = S.akun.email;
  const pakaiPw = sync.punyaPassword() || !umum(); // akun Umum yang masuk dengan Google dikonfirmasi lewat Google
  sheet({
    title: 'Perangkat & Sesi',
    body: `<div id="psDaftar"><p class="small muted">Memuat daftar perangkat…</p></div>
      <p class="tiny muted" style="margin:8px 2px 14px">Perangkat muncul di sini setelah membuka SMARTS versi 2.13 atau lebih baru.</p>
      <div id="psMsg" role="alert"></div>
      <form id="fPerangkat" class="grid" novalidate>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        ${pakaiPw ? isianPassword('psPw', 'Password Akun', 'current-password') : '<p class="small muted" style="margin:0">Untuk konfirmasi, Anda akan diminta memilih akun Google yang sama.</p>'}
        <label class="switch"><span>Keluar juga dari perangkat ini</span><input type="checkbox" id="psIni" checked><span class="track"></span></label>
      </form>
      <p class="tiny muted" style="margin:10px 2px 0">Butuh internet. Perangkat lain keluar saat tersambung internet dan datanya dihapus dari perangkat itu; perubahan yang belum terkirim disimpan terkunci sampai akun ini masuk lagi di sana. Bila password mungkin diketahui orang lain, <b>ganti password</b> juga.</p>`,
    foot: '<button type="button" class="btn ghost" data-close>Tutup</button><button class="btn danger" type="submit" form="fPerangkat" id="psKirim">Keluar dari semua</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('psMsg'));
      const btn = q('psKirim');
      const tombol = () => { btn.textContent = q('psIni').checked ? 'Keluar dari semua' : 'Keluarkan yang lain'; };
      const muat = () => sync.daftarPerangkat().then((d) => {
        q('psDaftar').innerHTML = d.length ? `<ul class="perangkat">${d.map((x) => `<li><div class="pr-isi"><b>${esc(x.nama)}</b>${x.ini ? ' <span class="ini">perangkat ini</span>' : ''}
          <span class="tiny muted">Terakhir dibuka ${esc(new Date(x.u).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}</span></div>
          ${x.ini ? '' : `<button type="button" class="btn ghost sm pr-keluar" data-id="${esc(x.id)}" data-nama="${esc(x.nama)}">Keluarkan</button>`}</li>`).join('')}</ul>` : '<p class="small muted">Belum ada perangkat tercatat.</p>';
      }).catch((err) => { q('psDaftar').innerHTML = `<p class="small muted">Daftar perangkat tidak dapat dimuat: ${esc(sync.pesanGalat(err))}</p>`; });
      pasangMata(el);
      muat();
      q('psDaftar').onclick = async (e) => {
        const b = e.target.closest('.pr-keluar');
        if (!b || b.disabled) return;
        if (!(await confirmBox(`Keluarkan ${b.dataset.nama} dari akun ini? Perangkat itu keluar dan datanya terhapus saat tersambung internet. Bila perangkatnya hilang atau dicuri, pakai "Keluarkan yang lain" lalu ganti password.`, { ok: 'Keluarkan', danger: true, title: 'Keluarkan perangkat' }))) return;
        b.disabled = true; b.textContent = 'Memproses…';
        try {
          await sync.keluarkanSatuPerangkat(b.dataset.id);
          pesan(`${esc(b.dataset.nama)} sudah dikeluarkan.`, 'ok');
          muat();
        } catch (err) { pesan(esc(sync.pesanGalat(err))); b.disabled = false; b.textContent = 'Keluarkan'; }
      };
      q('psIni').onchange = tombol;
      q('fPerangkat').onsubmit = async (e) => {
        e.preventDefault();
        if (btn.disabled) return;
        if (pakaiPw && !q('psPw').value) { pesan('Password akun wajib diisi.'); q('psPw').focus(); return; }
        const ini = q('psIni').checked;
        pesan('');
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          await sync.konfirmasiAkun(q('psPw')?.value, { salah: 'Password akun salah.', coba: 3 });
          await sync.keluarkanPerangkatLain();
          if (ini) { close(); await keluarAkun({ tanpaTanya: true }); return; }
          if (q('psPw')) q('psPw').value = '';
          pesan('Semua perangkat lain sudah dikeluarkan.', 'ok');
          muat();
        } catch (err) {
          if (sync.dibatalkan(err)) { /* jendela Google ditutup */ } else if (el.isConnected) pesan(esc(sync.pesanGalat(err))); else toast(sync.pesanGalat(err), 'err');
        }
        btn.disabled = false; tombol();
      };
    },
  });
}

/**
 * Sesi ini dikeluarkan dari perangkat lain. Data di perangkat dihapus; bila masih ada perubahan yang belum terkirim,
 * datanya disimpan tetapi tidak bisa dibuka sampai akun yang sama masuk lagi (lihat KV_TERKUNCI).
 */
async function dikeluarkan() {
  if (S.sedangKeluar) return;
  S.sedangKeluar = true;
  renderMemuat('Sesi dihentikan dari perangkat lain…');
  $('#sheet-root').replaceChildren();
  await db.kvSet(KV_TERKUNCI, true);
  const simpan = sync.statusSinkron().tertunda > 0 || sync.belumTerkirim().length > 0;
  await sync.keluar({ paksa: true });
  if (!simpan) { await hapusDataLokal(); await db.kvDel('akunUid'); await db.kvDel(KV_TERKUNCI); }
  sessionStorage.setItem('pesanLogin', `Anda dikeluarkan dari perangkat lain atau password telah diganti. Silakan masuk lagi.${simpan ? ' Perubahan yang belum terkirim masih tersimpan dan akan dikirim setelah akun yang sama masuk.' : ''}`);
  location.reload();
}
/** Sesi berakhir tanpa tombol Keluar: data lokal tidak boleh dibuka sebelum masuk lagi. */
const KV_TERKUNCI = 'terkunci';
const KV_PESAN_SESI = 'pesanSesiDitutup';
/** Ditandai selama proses Keluar: bila halaman terlanjur dimuat ulang di tengah jalan, boot menyelesaikannya. */
const KUNCI_KELUAR = 'sedangKeluar';

// ------------------------------------------------------------------ kunci aplikasi
const KUNCI_AKTIF = 'terakhirAktif';
const catatAktif = () => localStorage.setItem(KUNCI_AKTIF, String(Date.now()));
/** Tutup layar dengan PIN bila aplikasi ditinggalkan lebih lama dari setelan. Hanya mengunci tampilan, bukan mengenkripsi data. */
function kunciBilaPerlu() {
  const menit = S.settings.kunciApp;
  if (!menit || !S.pinBa || $('#kunci')) return;
  const lama = Date.now() - Number(localStorage.getItem(KUNCI_AKTIF) || 0);
  if (lama >= 0 && lama < menit * 60000) return;
  const el = document.createElement('div');
  el.id = 'kunci';
  el.innerHTML = `<div class="welcome"><img src="icons/icon-192.png" alt=""><h2>Aplikasi Terkunci</h2><p>Masukkan PIN Laporan BA untuk melanjutkan.</p></div>
    <form class="card auth grid" id="fKunci" novalidate><div id="kcMsg" role="alert"></div>
      ${S.bio ? `<button type="button" class="btn block" id="kcBio">${I.sidik} Buka dengan ${biometrik.namaCara()}</button>` : ''}${isianPin('kcPin', 'PIN')}
      <button class="btn block" type="submit">Buka</button>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="kcLupa">Lupa PIN?</button>' : ''}</form>`;
  // lembar yang sedang terbuka ikut disembunyikan (isinya tidak hilang); lembar "Lupa PIN" yang dibuka sesudahnya tetap tampil
  [...$('#sheet-root').children].forEach((x) => x.classList.add('tertutup'));
  document.body.classList.add('terkunci');
  document.body.insertBefore(el, $('#sheet-root'));
  const i = $('#kcPin', el);
  const pesan = pesanLembar($('#kcMsg', el));
  const buka = () => {
    catatAktif();
    el.remove();
    document.body.classList.remove('terkunci');
    $$('#sheet-root > .tertutup').forEach((x) => x.classList.remove('tertutup'));
  };
  let sibuk = false;
  hanyaAngka(el);
  // Safari baru mengizinkan sidik jari / Face ID setelah ketukan: bila percobaan otomatis ditolak, tombolnya tetap ada
  if (S.bio) { const b = $('#kcBio', el); b.onclick = () => cobaBiometrik(b, buka); cobaBiometrik(b, buka); } else i.focus();
  i.addEventListener('input', () => { if (i.value.length === PANJANG_PIN) $('#fKunci', el).requestSubmit(); });
  $('#fKunci', el).onsubmit = async (e) => {
    e.preventDefault();
    if (sibuk) return;
    if (i.value.length !== PANJANG_PIN) { pesan(`PIN harus ${PANJANG_PIN} angka.`); return; }
    sibuk = true;
    try {
      const salah = await periksaPin(i.value, S.pinBa);
      if (!salah) { buka(); return; }
      pesan(esc(salah)); i.value = ''; i.focus();
    } catch (err) { pesan(esc(err.message)); } finally { sibuk = false; }
  };
  $('#kcLupa', el)?.addEventListener('click', async () => { if (await formPin('lupa')) buka(); });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (!$('#kunci')) catatAktif(); } else if (S.tab && !S.sedangKeluar) kunciBilaPerlu();
});

const KODE_BAHASA = { id: 'ID', en: 'EN', zh: '中文' };
/** Ketentuan Penggunaan, Kebijakan Privasi, atau Disclaimer dalam lembar bawah (berjalan offline, ikut bahasa tampilan). */
function bukaKebijakan(jenis) {
  const [title, isi] = { ketentuan: ['Ketentuan Penggunaan', htmlKetentuan], privasi: ['Kebijakan Privasi', htmlPrivasi], disclaimer: ['Disclaimer', htmlDisclaimer] }[jenis];
  sheet({ title, body: isi(), foot: '<button class="btn block" data-close>Tutup</button>' });
}
/** Persetujuan dicentang sekali di tiap perangkat; diminta lagi bila isi kebijakan berubah (VERSI_KEBIJAKAN). */
const KUNCI_SETUJU = 'setujuKebijakan';
const sudahSetuju = () => localStorage.getItem(KUNCI_SETUJU) === VERSI_KEBIJAKAN;
const tandaiSetuju = () => { localStorage.setItem(KUNCI_SETUJU, VERSI_KEBIJAKAN); localStorage.setItem(`${KUNCI_SETUJU}Pada`, Date.now()); };
/** Bukti persetujuan di akun (UU 27/2022 Pasal 24): versi kebijakan & waktunya, sekali per akun dan versi. */
function catatSetuju() {
  const kunci = `${S.akun?.uid}:${VERSI_KEBIJAKAN}`;
  if (!S.akun?.email || localStorage.getItem(`${KUNCI_SETUJU}Tercatat`) === kunci) return;
  sync.catatPersetujuan(VERSI_KEBIJAKAN, Number(localStorage.getItem(`${KUNCI_SETUJU}Pada`)) || Date.now())
    .then((ok) => { if (ok) localStorage.setItem(`${KUNCI_SETUJU}Tercatat`, kunci); }).catch((e) => console.warn('persetujuan', e));
}
const htmlSetuju = (centang) => `<label class="setuju"><input type="checkbox" id="cbSetuju" ${centang ? 'checked' : ''}><span>Saya menyetujui <button type="button" data-kebijakan="ketentuan">Ketentuan</button>, <button type="button" data-kebijakan="privasi">Privasi</button> &amp; <button type="button" data-kebijakan="disclaimer">Disclaimer</button></span></label>`;
const pasangKebijakan = () => $$('[data-kebijakan]').forEach((b) => { b.onclick = (e) => { e.preventDefault(); bukaKebijakan(b.dataset.kebijakan); }; });
/** Yang masih masuk sejak sebelum kebijakan berubah tidak melewati halaman login, jadi persetujuannya diminta di sini. */
function renderSetujuUlang() {
  sembunyikanNavigasi();
  setTopbar('Ketentuan & Kebijakan', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/icon-192.png" alt=""><h2>Ketentuan Diperbarui</h2>
      <p>Ketentuan Penggunaan, Kebijakan Privasi, dan Disclaimer diperbarui. Baca dan setujui untuk melanjutkan. Data Anda tidak berubah.</p></div>
    <div class="card auth grid" style="margin-top:16px">${htmlSetuju(false)}
      <button class="btn block" id="btnSetuju" disabled>Lanjutkan</button>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="btnTolak">Keluar / ganti akun</button>' : ''}</div>`;
  pasangKebijakan();
  $('#cbSetuju').onchange = (e) => { $('#btnSetuju').disabled = !e.target.checked; };
  $('#btnSetuju').onclick = () => { tandaiSetuju(); lanjutApp(); };
  $('#btnTolak')?.addEventListener('click', () => keluarAkun());
}

/** Pilihan di tab Daftar. Hanya memandu pengisian: jenis akun sebenarnya ditentukan server dari email yang terverifikasi. */
let jenisDaftar = 'pegawai';
const KARTU_JENIS = [
  ['pegawai', 'lencana', 'Dinas', 'Email @kemenkeu.go.id', 'Semua fitur'],
  ['umum', 'orang', 'Umum', 'Email apa saja', 'Kalkulator &amp; Panduan'],
];
const htmlJenis = () => `<fieldset class="jenis-akun"><legend>Daftar sebagai</legend>${KARTU_JENIS.map(([v, ik, nama, email, fitur]) => `<label>
          <input type="radio" name="jenis" value="${v}"${jenisDaftar === v ? ' checked' : ''}>
          <span class="jk">${I[ik]}<b>${nama}</b><small>${email}</small><small class="jk-fitur">${fitur}</small></span></label>`).join('')}</fieldset>`;
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Pesan bila email tidak cocok dengan pilihan jenis akun, atau ''. */
function cekJenis(email) {
  const dinas = sync.emailDinas(email);
  if (jenisDaftar === 'pegawai' && !dinas) return 'Akun Dinas harus memakai email @kemenkeu.go.id. Tidak punya? Pilih <b>Umum</b>.';
  if (jenisDaftar === 'umum' && dinas) return 'Email @kemenkeu.go.id didaftarkan sebagai akun <b>Dinas</b>. Ganti pilihannya di atas.';
  return '';
}
// logo resmi Google "G" (warna asli), untuk tombol Masuk dengan Google
const LOGO_GOOGLE = '<svg class="logo-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';

const KUNCI_GOOGLE_IOS = 'googleIosTahu';
/**
 * Tempat login Google sering gagal: aplikasi yang dipasang di layar utama iPhone (jendela Google kadang tidak kembali
 * ke aplikasi) dan browser di dalam aplikasi lain seperti WhatsApp (selalu ditolak Google).
 */
const risikoGoogle = () => (isInApp ? 'inapp' : isIOS && isStandalone() ? 'ios' : '');

/** Lembar saran: pakai email & password, buka di Safari/Chrome, atau (iPhone) tetap coba login Google. */
function saranGoogle(jenis, lanjut, gagal = false) {
  const ios = jenis === 'ios';
  const alamat = location.origin + location.pathname;
  sheet({
    title: ios ? 'Login Google di iPhone' : 'Buka di Chrome atau Safari',
    body: ios ? `<p>${gagal ? 'Login Google tidak berhasil di aplikasi yang dipasang di layar utama iPhone.' : 'Di aplikasi yang dipasang di layar utama iPhone, login Google kadang tidak kembali ke aplikasi.'}</p>
      <p>${gagal ? 'Pilih salah satu:' : 'Bila itu terjadi, pilih salah satu:'}</p>
      <ol class="saran-google"><li><b>Masuk dengan email dan password</b> di halaman ini.</li>
        <li>Buka SMARTS di <b>Safari</b>, lalu login Google di sana. Data Anda tetap sama karena tersinkron.</li></ol>`
      : `<p>Google tidak mengizinkan login dari browser di dalam aplikasi lain (mis. WhatsApp atau Instagram).</p>
      <p>Salin alamat lalu buka di <b>Chrome</b> atau <b>Safari</b>, atau masuk dengan email dan password.</p>`,
    foot: `<button type="button" class="btn ghost" data-saran="email">Pakai email &amp; password</button>
      ${ios && !gagal ? '<button type="button" class="btn" data-saran="google">Lanjut login Google</button>' : '<button type="button" class="btn" data-saran="salin">Salin alamat</button>'}`,
    onMount: (el, close) => {
      if (ios && !gagal) $('.sheet-body', el).insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost sm block" data-saran="salin" style="margin-top:12px">Salin alamat untuk Safari</button>');
      el.addEventListener('click', async (e) => {
        const a = e.target.closest('[data-saran]')?.dataset.saran;
        if (a === 'email') { close(); $('#aEmail')?.focus(); }
        if (a === 'google') { localStorage.setItem(KUNCI_GOOGLE_IOS, '1'); close(); lanjut(); } // masih dalam ketukan: jendela Google tidak diblokir
        if (a === 'salin') {
          try { await navigator.clipboard.writeText(alamat); toast(ios ? 'Alamat disalin, tempel di Safari' : 'Alamat disalin, tempel di Chrome/Safari', 'ok'); } catch { toast(alamat); }
        }
      });
    },
  });
}

/** Bagian yang berbeda antara Masuk dan Daftar; kepala, label, dan tautan di sekitarnya tidak ikut berubah. */
const htmlFormAuth = (daftar) => `<form id="fAuth" class="grid" novalidate>
        ${daftar ? htmlJenis() : ''}
        <div class="field"><label for="aEmail">Email</label><input class="input" id="aEmail" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" placeholder="nama@email.com">${daftar ? '' : '<span class="hint jenis-ingat">Akun Dinas memakai email @kemenkeu.go.id. Akun Umum boleh email apa saja.</span>'}</div>
        <div class="field"><label for="aPw">Password</label><div class="pw-wrap"><input class="input" id="aPw" name="pw" type="password" autocomplete="${daftar ? 'new-password' : 'current-password'}" placeholder="${daftar ? 'Buat password' : 'Password'}">
          <button type="button" class="pw-eye" data-eye="aPw" aria-label="Tampilkan password">${I.eye}</button></div>${daftar ? htmlSyarat('aPw') : ''}</div>
        ${daftar ? `<div class="field"><label for="aPw2">Ulangi Password</label><div class="pw-wrap"><input class="input" id="aPw2" name="pw2" type="password" autocomplete="new-password" placeholder="Ketik ulang password">
          <button type="button" class="pw-eye" data-eye="aPw2" aria-label="Tampilkan password">${I.eye}</button></div></div>` : ''}
        <button class="btn block" type="submit" id="btnAuth">${daftar ? 'Daftar' : 'Masuk'}</button>
      </form>
      ${daftar ? '' : '<button class="btn ghost sm block" id="btnLupa" style="margin-top:8px">Lupa password?</button>'}
      <div id="opsiGoogle"${daftar && jenisDaftar === 'pegawai' ? ' hidden' : ''}><div class="atau"><span>${daftar ? 'atau' : 'atau, khusus akun Umum'}</span></div>
        <button type="button" class="btn ghost block btn-google" id="btnGoogle">${LOGO_GOOGLE}<span>${daftar ? 'Daftar dengan Google' : 'Masuk dengan Google'}</span></button></div>`;

/** Isian kode 6 angka dari email (angka terlihat, diisi otomatis dari SMS/email bila didukung). */
const isianKode = (id) => `<div class="field"><label for="${id}">Kode verifikasi</label>
    <input class="input kode-in" id="${id}" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••"></div>`;
const PETUNJUK_KODE = '<p class="tiny muted isian-catatan">Pengirim <b>smarts.noreply@gmail.com</b>. Cek kotak masuk termasuk tab Lainnya (Other) dan folder Junk. Kode berlaku 15 menit.</p>';
/** Tombol kirim ulang kode dengan hitung mundur 60 detik (batas server). */
function hitungMundurUlang(b) {
  let s = 60;
  clearInterval(b._jeda);
  const tulis = () => { b.textContent = s > 0 ? `Kirim ulang kode (${s} dtk)` : 'Kirim ulang kode'; b.disabled = s > 0; };
  tulis();
  b._jeda = setInterval(() => { s -= 1; tulis(); if (s <= 0 || !b.isConnected) clearInterval(b._jeda); }, 1000);
}
/** Isian kode: hanya angka, dan otomatis dikirim saat 6 angka lengkap. */
function pasangIsianKode(i, kirim) {
  i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 6); if (i.value.length === 6) kirim(); });
}

/**
 * Lupa password: kode 6 angka dikirim ke email akun (tanpa tautan), lalu password baru dibuat di sini dan langsung masuk.
 * Semua perangkat lain otomatis keluar. selesai() dipanggil setelah masuk dengan password baru.
 */
function formResetPassword(email, selesai = () => {}) {
  sheet({
    title: 'Buat Password Baru',
    body: `<div id="rpMsg" role="alert"></div>
      <form id="fReset" class="grid" novalidate>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        <div>${isianKode('rpKode')}${PETUNJUK_KODE}
          <button type="button" class="link-btn" id="rpUlang">Kirim ulang kode</button></div>
        <div>${isianPassword('rpBaru', 'Password Baru', 'new-password')}${htmlSyarat('rpBaru')}</div>
        ${isianPassword('rpUlangi', 'Ulangi Password Baru', 'new-password')}
      </form>
      <p class="tiny muted" style="margin:10px 2px 0">Butuh internet. Setelah password diganti, semua perangkat lain dengan akun ini otomatis keluar.</p>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fReset" id="rpSimpan">Simpan</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('rpMsg'));
      const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
      const btn = q('rpSimpan');
      pasangMata(el);
      pasangSyarat(el);
      const kirimKode = async () => {
        hitungMundurUlang(q('rpUlang'));
        pesan('Mengirim kode…', 'info');
        try {
          await sync.lupaPassword(email);
          pesan(`Bila <b>${esc(email)}</b> terdaftar, kode 6 angka sudah dikirim ke email tersebut.`, 'info');
        } catch (err) { pesan(esc(sync.pesanGalat(err))); }
      };
      q('rpUlang').onclick = () => { q('rpKode').value = ''; kirimKode(); };
      pasangIsianKode(q('rpKode'), () => q('rpBaru').focus());
      q('fReset').onsubmit = async (e) => {
        e.preventDefault();
        if (btn.disabled) return;
        const kode = q('rpKode').value;
        const baru = q('rpBaru').value;
        if (kode.length !== 6) return salah('rpKode', 'Masukkan 6 angka kode dari email.');
        const ep = cekPassword(baru, email);
        if (ep) return salah('rpBaru', ep);
        if (baru !== q('rpUlangi').value) return salah('rpUlangi', 'Ulangi password baru tidak sama.');
        if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
        pesan('');
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          const h = await sync.resetPassword(email, kode, baru);
          if (!h.ok) {
            q('rpKode').value = '';
            salah('rpKode', h.sisa > 0 ? `Kode salah. Sisa ${h.sisa} kali percobaan.` : 'Kode salah terlalu sering. Minta kode baru.');
            return;
          }
          localStorage.removeItem(KUNCI_WAJIB);
          btn.textContent = 'Masuk…';
          await sync.masuk(email, baru);
          close();
          toast('Password baru tersimpan. Perangkat lain sudah dikeluarkan.', 'ok');
          selesai();
        } catch (err) {
          if (el.isConnected) pesan(esc(sync.pesanGalat(err))); else toast(sync.pesanGalat(err), 'err');
        } finally { btn.disabled = false; btn.textContent = 'Simpan'; }
      };
      kirimKode();
      setTimeout(() => q('rpKode').focus(), 50);
    },
  });
}

const LAMA_PESAN_SESI = 4000;
/** Pemberitahuan "sesi berakhir" menutup sendiri setelah 4 detik terlihat, dan tidak muncul lagi sampai sesi berikutnya berakhir. */
function hilangkanPesanSesi(el) {
  if (document.hidden) { document.addEventListener('visibilitychange', () => hilangkanPesanSesi(el), { once: true }); return; }
  setTimeout(async () => {
    if (!el.isConnected) return;
    db.kvSet(KV_PESAN_SESI, true);
    if (!kurangiGerak.matches && el.animate) {
      const g = getComputedStyle(el);
      const akhir = { height: 0, opacity: 0, marginTop: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 };
      el.style.overflow = 'hidden';
      await el.animate([{ height: `${el.offsetHeight}px`, opacity: 1, marginTop: g.marginTop, marginBottom: g.marginBottom, paddingTop: g.paddingTop, paddingBottom: g.paddingBottom }, akhir],
        { duration: 260, easing: 'ease-out' }).finished.catch(() => {});
    }
    el.remove();
  }, LAMA_PESAN_SESI);
}

function renderLogin(mode = 'masuk', pesan = '', { sesi = false } = {}) {
  sembunyikanNavigasi();
  let daftar = mode === 'daftar';
  // bahasa di bilah atas: tombol berbingkai (ikon bola dunia, kode bahasa, panah) agar jelas bisa diketuk
  setTopbar('Sounding Mobile Apps Report & Sampling', '', `<label class="pilih-bahasa" title="Bahasa / Language">${I.globe}<span id="kodeBahasa">${KODE_BAHASA[bahasa()]}</span><span class="panah" aria-hidden="true">▾</span>
    <select id="pilihBahasa" aria-label="Bahasa / Language">${BAHASA.map(([v, l]) => `<option value="${v}" lang="${v}"${bahasa() === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`, { tema: false });
  $('#title').innerHTML = 'Sounding Mobile Apps<br>Report &amp; Sampling'; // dua baris tetap, tidak patah sembarang
  main().innerHTML = `
    <div class="welcome"><img src="icons/icon-192.png" alt=""><h2>${daftar ? 'Buat Akun' : 'Masuk'}</h2>
      <div class="login-fitur"><span>${I.awanCek}Tersinkron di cloud</span><span>${I.luring}Tetap jalan offline</span></div></div>
    <div class="card auth">
      <div class="seg" id="segAuth"><button data-m="masuk" class="${daftar ? '' : 'active'}">Masuk</button><button data-m="daftar" class="${daftar ? 'active' : ''}">Daftar</button></div>
      ${pesan ? `<div class="alert ${sesi ? 'info' : 'err'}">${sesi ? I.info : I.warn}<span>${esc(pesan)}</span><button type="button" class="alert-x" data-tutup-alert="${sesi ? 'sesi' : ''}" aria-label="Tutup">${I.x}</button></div>` : ''}
      <div id="authMsg"></div>
      <div id="isiAuth">${htmlFormAuth(daftar)}</div>
      ${htmlSetuju(sudahSetuju())}
    </div>
    <nav class="card login-cek" aria-label="Lainnya">
      <a class="pd-link" href="lihat.html">${I.perisai}<span><b>Cek Kode Dokumen</b><span class="small muted">Tanpa akun, cukup kode dokumen</span></span>${I.chevron}</a>${bisaPasang()
      ? `<button type="button" class="pd-link" data-inst="buka">${I.download}<span><b>Pasang Aplikasi</b><span class="small muted">Di layar utama, bisa offline</span></span>${I.chevron}</button>` : ''}</nav>`;
  // satu kartu, baris atas-bawah: label utuh tanpa terpotong; baris Pasang hilang bila tak bisa dipasang
  pasangHandlerInstall($('.login-cek'), () => { if (!bisaPasang()) $('.login-cek [data-inst]')?.remove(); });
  main().insertAdjacentHTML('beforeend', `<footer class="login-kaki">
      <span>Versi ${APP_VERSION}</span></footer>`);
  pramuatBahasa($('#pilihBahasa'));
  $('#pilihBahasa').onchange = async (e) => {
    const v = e.target.value;
    await gantiBahasa(v, () => { $('#kodeBahasa').textContent = KODE_BAHASA[v]; }); // isian email & password tidak hilang
  };
  pasangKebijakan();
  const pesanForm = (t, jenis = 'err') => { $('#authMsg').innerHTML = t ? `<div class="alert ${jenis}">${/err|warn/.test(jenis) ? I.warn : I.info}<span>${t}</span><button type="button" class="alert-x" data-tutup-alert aria-label="Tutup">${I.x}</button></div>` : ''; };
  $('#cbSetuju').onchange = (e) => {
    if (e.target.checked) { tandaiSetuju(); pesanForm(''); $('.setuju').classList.remove('kurang'); } else localStorage.removeItem(KUNCI_SETUJU);
  };
  const setuju = () => {
    if ($('#cbSetuju').checked) return true;
    pesanForm('Centang dulu kotak persetujuan di bawah formulir.');
    $('.setuju').classList.remove('kurang'); void $('.setuju').offsetWidth; $('.setuju').classList.add('kurang');
    return false;
  };
  const gerakAuth = [];
  $('#segAuth').onclick = (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b || (b.dataset.m === 'daftar') === daftar) return;
    daftar = b.dataset.m === 'daftar';
    pilihSeg($('#segAuth'), b);
    const isian = { email: $('#aEmail').value, pw: $('#aPw').value };
    pesanForm('');
    $('.welcome h2').textContent = daftar ? 'Buat Akun' : 'Masuk';
    const kotak = $('#isiAuth');
    const letak = (el) => el.getBoundingClientRect().top - kotak.getBoundingClientRect().top;
    const tinggiLama = kotak.offsetHeight;
    const tombolLama = letak($('#btnAuth'));
    gerakAuth.splice(0).forEach((a) => a.cancel()); // diketuk lagi sebelum selesai: lanjut dari keadaan sekarang
    kotak.innerHTML = htmlFormAuth(daftar);
    $('#aEmail').value = isian.email; $('#aPw').value = isian.pw; // yang sudah diketik tidak hilang
    pasangFormAuth();
    if (kurangiGerak.matches || !kotak.animate) return;
    // kotak memanjang/memendek, tombol utama ikut turun/naik, kolom yang baru muncul menyusul
    const opsi = { duration: 260, easing: 'cubic-bezier(.3, .7, .2, 1)' };
    const baru = daftar ? [$('.jenis-akun'), $('.syarat', kotak), $('#aPw2').closest('.field')] : [$('#btnLupa')];
    gerakAuth.push(
      kotak.animate([{ height: `${tinggiLama}px`, overflow: 'hidden' }, { height: `${kotak.offsetHeight}px`, overflow: 'hidden' }], opsi),
      $('#btnAuth').animate([{ transform: `translateY(${tombolLama - letak($('#btnAuth'))}px)` }, { transform: 'none' }], opsi),
      ...baru.filter(Boolean).map((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 110, easing: 'ease-out', fill: 'backwards' })));
  };
  // akun Google: email sudah terverifikasi Google, tanpa password; lanjutannya ditangani pantauAkun()
  const mulaiGoogle = async () => {
    const b = $('#btnGoogle');
    if (b.disabled || !setuju()) return;
    pesanForm('');
    localStorage.removeItem(KUNCI_WAJIB);
    try {
      const proses = sync.masukGoogle(); // dipanggil langsung dari ketukan agar jendela Google tidak diblokir
      b.disabled = true;
      await proses;
    } catch (err) {
      b.disabled = false;
      if (sync.dibatalkan(err)) return;
      pesanForm(esc(sync.pesanGalat(err)));
      if (risikoGoogle()) saranGoogle(risikoGoogle(), mulaiGoogle, true);
    }
  };
  const pasangFormAuth = () => {
    const f = $('#fAuth');
    pasangMata(main());
    pasangSyarat(main());
    const aturJenis = () => {
      f.email.placeholder = !daftar ? 'nama@email.com' : jenisDaftar === 'pegawai' ? 'nama@kemenkeu.go.id' : 'nama@gmail.com';
      $('#opsiGoogle').hidden = daftar && jenisDaftar === 'pegawai'; // Google hanya untuk akun Umum
    };
    $('.jenis-akun')?.addEventListener('change', (e) => { jenisDaftar = e.target.value; pesanForm(''); aturJenis(); });
    aturJenis();
    $('#btnGoogle').onclick = () => {
      if (!setuju()) return;
      const r = risikoGoogle();
      // iPhone terpasang: dijelaskan sekali sebelum mencoba; browser dalam aplikasi lain: Google selalu menolak
      if (r === 'inapp' || (r === 'ios' && !localStorage.getItem(KUNCI_GOOGLE_IOS))) saranGoogle(r, mulaiGoogle);
      else mulaiGoogle();
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const email = f.email.value.trim();
      const pw = f.pw.value;
      if (!POLA_EMAIL.test(email)) return pesanForm('Format email tidak valid.');
      if (daftar) {
        const ej = cekJenis(email);
        if (ej) return pesanForm(ej);
        const ep = cekPassword(pw, email);
        if (ep) return pesanForm(esc(ep));
        if (pw !== f.pw2.value) return pesanForm('Ulangi password tidak sama.');
      } else if (!pw) return pesanForm('Password wajib diisi.');
      if (!setuju()) return undefined;
      const btn = $('#btnAuth');
      btn.disabled = true; btn.textContent = 'Memproses…';
      // ditandai sebelum masuk: pantauAkun() bisa berjalan lebih dulu daripada baris setelah masuk()
      if (cekPassword(pw, email)) localStorage.setItem(KUNCI_WAJIB, '1'); else localStorage.removeItem(KUNCI_WAJIB);
      try {
        if (daftar) { S.kodeDikirim = Date.now(); await sync.daftar(email, pw); } else await sync.masuk(email, pw);
        // lanjutan ditangani pantauAkun()
      } catch (err) {
        localStorage.removeItem(KUNCI_WAJIB);
        pesanForm(esc(sync.pesanGalat(err)));
        btn.disabled = false; btn.textContent = daftar ? 'Daftar' : 'Masuk';
      }
    };
    $('#btnLupa')?.addEventListener('click', () => {
      const email = f.email.value.trim().toLowerCase();
      if (!email) { pesanForm('Isi email Anda terlebih dahulu, lalu ketuk "Lupa password?" lagi.'); f.email.focus(); return; }
      if (!POLA_EMAIL.test(email)) { pesanForm('Format email tidak valid.'); f.email.focus(); return; }
      pesanForm('');
      formResetPassword(email); // setelah masuk, lanjutannya ditangani pantauAkun()
    });
  };
  pasangFormAuth();
  aturPil();
  if (pesan && sesi) hilangkanPesanSesi($('[data-tutup-alert="sesi"]').closest('.alert'));
}

/** Akun baru: masukkan kode 6 angka yang dikirim ke emailnya (tanpa tautan). */
function renderVerifikasi(user) {
  sembunyikanNavigasi();
  setTopbar('Verifikasi email', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/icon-192.png" alt=""><h2>Verifikasi Email</h2>
      <p>Masukkan kode 6 angka yang kami kirim ke <b>${esc(user.email)}</b>.</p></div>
    <div class="card auth">
      <div id="authMsg"></div>
      <form id="fVerif" class="grid" novalidate>${isianKode('vKode')}${PETUNJUK_KODE}
        <button class="btn block" type="submit" id="btnVerif">Verifikasi</button></form>
      <button type="button" class="link-btn" id="btnUlang">Kirim ulang kode</button>
      <button class="btn ghost sm block" id="btnKeluarV" style="margin-top:12px">Keluar / ganti akun</button>
    </div>`;
  slotInstall();
  const msg = (t, j = 'err') => { $('#authMsg').innerHTML = t ? `<div class="alert ${j}">${/err|warn/.test(j) ? I.warn : I.info}<span>${t}</span></div>` : ''; };
  if (sync.galatVerifikasi) msg(`Kode verifikasi gagal dikirim: ${esc(sync.pesanGalat(sync.galatVerifikasi))} Ketuk "Kirim ulang kode".`);
  else msg('Belum menerima kode atau sudah lewat 15 menit? Ketuk "Kirim ulang kode".', 'info');
  const btn = $('#btnVerif');
  const cek = async () => {
    const kode = $('#vKode').value;
    if (btn.disabled) return;
    if (kode.length !== 6) { msg('Masukkan 6 angka kode dari email.'); $('#vKode').focus(); return; }
    btn.disabled = true; btn.textContent = 'Memeriksa…';
    try {
      const h = await sync.cekKodeVerifikasi(kode);
      if (h.ok) { lanjutAkun(sync.pengguna()); return; }
      $('#vKode').value = '';
      msg(h.sisa > 0 ? `Kode salah. Sisa ${h.sisa} kali percobaan.` : 'Kode salah terlalu sering. Minta kode baru.');
      $('#vKode').focus();
    } catch (err) { msg(esc(sync.pesanGalat(err))); }
    btn.disabled = false; btn.textContent = 'Verifikasi';
  };
  $('#fVerif').onsubmit = (e) => { e.preventDefault(); cek(); };
  pasangIsianKode($('#vKode'), cek);
  if (!sync.galatVerifikasi && Date.now() - (S.kodeDikirim || 0) < 60000) hitungMundurUlang($('#btnUlang'));
  $('#btnUlang').onclick = async () => {
    hitungMundurUlang($('#btnUlang'));
    msg('Mengirim kode…', 'info');
    try {
      await sync.kirimUlangVerifikasi();
      S.kodeDikirim = Date.now();
      msg(`Kode baru dikirim ke <b>${esc(user.email)}</b>. Kode sebelumnya tidak berlaku lagi.`, 'ok');
    } catch (err) { msg(esc(sync.pesanGalat(err))); }
  };
  $('#btnKeluarV').onclick = () => keluarAkun();
  setTimeout(() => $('#vKode')?.focus(), 50);
}

function renderDitolak() {
  sembunyikanNavigasi();
  setTopbar('Akses ditolak server', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/icon-192.png" alt=""><h2 id="dtJudul">Memeriksa Akses…</h2>
      <p id="dtTeks">Akun <b>${esc(S.akun?.email || '')}</b> ditolak saat mengakses database. Sedang mencari penyebabnya…</p></div>
    <div class="card auth grid">
      <div id="dtDetail"></div>
      <button class="btn block" id="btnCobaLagi">Coba lagi</button>
      <button class="btn ghost block" id="btnKeluarD">Keluar / ganti akun</button>
    </div>`;
  slotInstall();
  $('#btnCobaLagi').onclick = () => location.reload();
  $('#btnKeluarD').onclick = () => keluarAkun({ tanpaTanya: true });
  const isi = (judul, teks, detail = '') => {
    $('#dtJudul').textContent = judul;
    $('#dtTeks').innerHTML = teks;
    $('#dtDetail').innerHTML = detail ? `<div class="alert warn" style="margin:0">${I.warn}<span>${detail}</span></div>` : '';
  };
  const email = `<b>${esc(S.akun?.email || '')}</b>`;
  const ATURAN = 'Untuk admin: buka Firebase Console › <b>Databases &amp; Storage › Firestore</b> › tab <b>Rules</b>, hapus isinya, tempel seluruh isi file <b>firestore.rules</b>, lalu klik <b>Publish</b>. Tunggu ±1 menit, lalu ketuk Coba lagi.';
  sync.diagnosaIzin().then((d) => {
    if (!d) return;
    if (!d.verifikasi) {
      isi('Email Belum Terverifikasi', `Server belum menerima verifikasi email ${email}.`,
        'Ketuk Keluar lalu masuk kembali, kemudian masukkan kode 6 angka dari email Anda.');
    } else if (d.izin === 'aturan') {
      isi('Aturan Database Belum Sesuai', `Akun ${email} sudah terverifikasi, tetapi aturan keamanan database yang terpasang belum versi terbaru, sehingga akses ditolak.`, ATURAN);
    } else if (d.izin === 'ok') {
      isi('Akses Sudah Terbuka', `Akun ${email} sekarang sudah bisa mengakses database.`, 'Ketuk <b>Coba lagi</b> untuk melanjutkan.');
    } else {
      isi('Tidak Dapat Memeriksa Akses', `Pemeriksaan akses untuk ${email} gagal.`, esc(sync.pesanGalat({ code: d.galat })));
    }
  }).catch((e) => isi('Tidak Dapat Memeriksa Akses', `Pemeriksaan akses gagal.`, esc(sync.pesanGalat(e))));
}

/** Rekaman lokal dari sebelum login diberi _ubah agar ikut terkirim ke akun (kecuali kantor bawaan). */
async function adopsiDataLokal() {
  const samaSeed = (r) => {
    const a = KANTOR_AWAL.find((x) => x.id === r.id);
    return a && Object.keys(a).every((k) => a[k] === r[k]);
  };
  for (const s of STORES) {
    for (const r of await db.all(s)) {
      if (r._ubah) continue;
      if (s === 'kantor' && samaSeed(r)) continue;
      await db.putLokal(s, { ...r, _ubah: r.updatedAt || 1 });
    }
  }
  // setelan lama dianggap paling tua: bila akun sudah punya setelan di cloud, setelan cloud yang dipakai
  if (!S.settings._ubahSinkron && S.settings.profilId) await db.kvSet('settings', (S.settings = { ...S.settings, _ubahSinkron: 1 }));
}

async function hapusDataLokal() {
  for (const s of STORES) await db.clear(s);
  localStorage.removeItem(CALC_KEY);
  localStorage.removeItem(KUNCI_PERIKSA);
  sync.kosongkanCatatan();
  localStorage.removeItem(KUNCI_INGAT);
  await db.kvDel('pinBa');
  await db.kvDel(KV_IDENTITAS);
  S.identitasDicek = false;
  await db.kvDel('biometrik');
  S.bio = null;
  await db.kvDel(KV_WAJIB_PIN);
  lupakanSalah();
  await db.kvDel('tunda');
  await db.kvDel('tundaNotif');
  hapusSemuaDraf();
  S.settings = { ...DEFAULT_SETTINGS, seedVersi: SEED_VERSI, theme: S.settings.theme, panduanDilihat: S.settings.panduanDilihat, kalkRingkas: S.settings.kalkRingkas };
  await db.kvSet('settings', S.settings);
  for (const k of KANTOR_AWAL) await db.put('kantor', k, { sentuh: false });
  await loadAll();
}

async function terimaSetelan(remote, u, dariServer) {
  const lokalU = S.settings._ubahSinkron || 0;
  if (remote && u > lokalU) {
    // nomor urut BA digabung (ambil yang terbesar) agar tidak dobel antarperangkat
    const counters = { ...(S.settings.counters || {}) };
    for (const [k, v] of Object.entries(remote.counters || {})) counters[k] = Math.max(counters[k] || 0, v || 0);
    S.settings = { ...S.settings, ...remote, counters, opts: { ...DEFAULT_SETTINGS.opts, ...(remote.opts || {}) }, _ubahSinkron: u };
    await db.kvSet('settings', S.settings);
    terapkanRemote();
  } else if (dariServer && lokalU > u && S.settings.profilId) {
    sync.kirimSetelan(S.settings);
  }
}

/** PIN dari akun: yang terakhir diganti yang berlaku di semua perangkat. */
async function terimaPin(remote, dariServer) {
  if (dariServer) S.pinDicek = true;
  const lokal = await db.kvGet('pinBa');
  if (remote && remote.u > (lokal?.u || 0)) {
    await db.kvSet('pinBa', remote);
    S.pinBa = remote;
    lupakanSalah();
    terapkanRemote();
  } else if (dariServer && lokal && lokal.u > (remote?.u || 0)) sync.kirimPin(lokal);
}

/** Identitas (nama & NIP) dari akun. Yang di server selalu menang; yang belum sampai ke server dikirim. */
async function terimaIdentitas(remote, dariServer) {
  if (dariServer) S.identitasDicek = true;
  const lokal = await db.kvGet(KV_IDENTITAS);
  if (remote) {
    if (lokal?.terkirim && ['id', 'nama', 'nip'].every((k) => lokal[k] === remote[k])) return;
    await db.kvSet(KV_IDENTITAS, { ...remote, terkirim: true });
    terapkanRemote();
  } else if (dariServer && lokal?.terkirim) { // dihapus admin untuk perbaikan: tanyakan ulang
    await db.kvDel(KV_IDENTITAS);
    S.identitas = null;
    tanyaIdentitas();
  } else if (dariServer && lokal) {
    const { terkirim, ...ident } = lokal;
    sync.daftarkanIdentitas(ident).catch((e) => console.warn('identitas', e)); // hasilnya kembali lewat fungsi ini
  }
}

/**
 * Akun lama yang belum punya identitas: pastikan sekali mana petugas pemilik akun ini, lalu kunci.
 * Ditutup tanpa memilih: ditanyakan lagi saat aplikasi dibuka berikutnya. Ditunda selama ada layar lain di atasnya atau server belum menjawab (mungkin sudah dikunci dari perangkat lain).
 */
function tanyaIdentitas() {
  clearTimeout(tanyaIdentitas.jeda);
  if (S.identitas || !S.pegawai.length || S.sedangKeluar || S.akunDitolak) return;
  if ((S.akun && !S.identitasDicek) || S.diOnboarding || S.diWajibPin || S.view || terkunci() || $('#sheet-root').children.length) {
    tanyaIdentitas.jeda = setTimeout(tanyaIdentitas, 3000);
    return;
  }
  const awal = profil().id;
  sheet({
    title: 'Pastikan Identitas Anda',
    body: `<p class="small" style="margin:0 0 10px">Pilih data diri Anda sendiri. Setelah dikunci, nama dan NIP terikat ke akun${S.akun?.email ? ` <b>${esc(S.akun.email)}</b>` : ' ini'} dan tidak bisa diubah. Petugas lain tetap bisa dipilih saat membuat laporan.</p>
      <div class="pilih-petugas" role="radiogroup">${S.pegawai.map((x) => `<label>
        <input type="radio" name="pp" value="${x.id}"${x.id === awal ? ' checked' : ''}>
        <span class="profil-avatar kecil" aria-hidden="true">${esc(inisial(x.nama))}</span>
        <span class="pp-teks"><b>${esc(x.nama)}</b><span class="tiny muted">NIP ${esc(nipSpasi(x.nip))}</span></span></label>`).join('')}</div>`,
    foot: '<button class="btn ghost" id="idUbah">Perbaiki data</button><button class="btn" id="idKunci">Ya, ini saya</button>',
    onMount: (el, close) => {
      const pilihan = () => byId(S.pegawai, $('input[name="pp"]:checked', el).value);
      $('#idUbah', el).onclick = () => { const p = pilihan(); close(); formMaster('pegawai', p); tanyaIdentitas(); };
      $('#idKunci', el).onclick = async (e) => {
        const p = pilihan();
        const err = cekNip(p.nip);
        if (err) { toast(err, 'err'); return; }
        e.currentTarget.disabled = true;
        await kunciIdentitas(p);
        S.calc.pegawaiId = S.identitas.id;
        saveDraft();
        close();
        if (S.tab === 'setelan') renderSetelan(); else if (S.tab === 'data') renderData();
        toast('Nama dan NIP sudah terikat ke akun ini', 'ok');
      };
    },
  });
}

function galatSinkron(e) {
  console.warn('sinkron', e);
  if (e?.code === 'permission-denied' && !S.akunDitolak) {
    S.akunDitolak = true;
    sync.berhenti();
    // server juga menolak sesi yang sudah dikeluarkan dari perangkat lain
    sync.sesiDicabut().catch(() => false).then((dicabut) => {
      if (S.sedangKeluar) return;
      if (dicabut) dikeluarkan(); else renderDitolak();
    });
  }
}

/** Lencana Online/Offline di bilah atas (semua halaman). Saat online dan ada perubahan menunggu: "Mengirim". */
function updateLencanaNet() {
  const b = $('#netStatus');
  if (!b) return;
  const online = navigator.onLine;
  const tunda = S.akun?.uid && sync.aktif() ? sync.statusSinkron().tertunda : 0;
  const kls = !online ? 'off' : tunda ? 'busy' : 'ok';
  const teks = !online ? 'Offline' : tunda ? 'Mengirim' : 'Online';
  b.hidden = false;
  b.className = 'net-st ' + kls;
  b.innerHTML = `<span class="titik" aria-hidden="true"></span><span class="net-teks">${tr(teks)}</span>`;
  b.title = !online ? tr('Offline — data tersimpan di perangkat dan dikirim otomatis saat online.')
    : tunda ? tr('Online — sedang mengirim perubahan ke server.') : tr('Online — tersambung ke internet.');
  b.setAttribute('aria-label', b.title);
}
window.addEventListener('online', updateLencanaNet);
window.addEventListener('offline', updateLencanaNet);
document.addEventListener('DOMContentLoaded', updateLencanaNet);
updateLencanaNet();
$('#netStatus')?.addEventListener('click', (e) => toast(e.currentTarget.title, navigator.onLine ? '' : 'err'));

function updateStatusSinkron() {
  updateLencanaNet();
  renderPengingat();
  const el = $('#syncStatus');
  if (!el) return;
  const st = sync.statusSinkron();
  el.className = 'sync-st ' + (!st.online ? 'off' : st.tertunda ? 'busy' : 'ok');
  el.textContent = !st.online ? `Offline${st.tertunda ? ` — ${st.tertunda} perubahan menunggu koneksi` : ' — perubahan akan dikirim saat online'}`
    : st.tertunda ? `Mengirim ${st.tertunda} perubahan…` : 'Tersinkron dengan cloud';
}

/** Kartu di tab Laporan digambar ulang di tempat (juga saat ada lembar terbuka di atasnya); posisi gulir tetap. */
function gambarUlangDaftar() {
  if (S.tab !== 'data' || S.view || !$('#list') || !['sounding', 'laporan'].includes(S.dataTab)) return;
  const y = scrollY;
  renderList();
  window.scrollTo({ top: y, behavior: 'instant' });
}
const terapkanRemote = debounce(async () => {
  await loadAll();
  if (!S.akunSiap || S.akunDitolak) return;
  if ($('#sheet-root').children.length || S.view) { S.gambarNanti = true; gambarUlangDaftar(); return; }
  if (S.diWajibPin) { if (!(await perluPin())) lanjutApp(); return; }
  if (S.diOnboarding && S.pegawai.length) { S.diOnboarding = false; go('hitung'); return; }
  if (S.tab === 'data') renderData();
  else if (S.tab === 'setelan') renderSetelan();
}, 400);

/** Pengguna terverifikasi: ganti password lemah dulu (bila online), lalu masuk. */
function lanjutAkun(user) {
  if (localStorage.getItem(KUNCI_WAJIB) && navigator.onLine && !S.akunSiap) renderWajibGanti(user);
  else masukAkun(user);
}

async function masukAkun(user) {
  if (S.akunSiap && S.akun?.uid === user.uid) return;
  renderMemuat('Menyinkronkan data…');
  const prev = await db.kvGet('akunUid');
  if (prev && prev !== user.uid) await hapusDataLokal();
  else if (!prev && sync.emailDinas(user.email)) await adopsiDataLokal();
  await db.kvSet('akunUid', user.uid);
  await db.kvDel(KV_TERKUNCI);
  await db.kvDel(KV_PESAN_SESI);
  S.akun = { uid: user.uid, email: user.email, umum: !sync.emailDinas(user.email) };
  await db.kvSet(KV_UMUM, S.akun.umum);
  S.akunDitolak = false;
  await sync.mulai(user.uid, { terapkan: terapkanRemote, setelan: terimaSetelan, pin: terimaPin, identitas: terimaIdentitas, dicabut: dikeluarkan, galat: galatSinkron, status: updateStatusSinkron });
  if (S.akunDitolak) return;
  await loadAll();
  S.akunSiap = true;
  S.calc = loadDraft() || newCalc();
  if (S.editId && !byId(S.sounding, S.editId)) S.editId = null;
  await lanjutApp();
  setTimeout(prosesServer, 1500);
}

async function keluarAkun({ tanpaTanya = false } = {}) {
  if (!tanpaTanya && !(await confirmBox('Keluar dari akun? Demi keamanan, data di perangkat ini akan dihapus. Data Anda tetap aman di cloud dan muncul kembali saat masuk lagi.', { ok: 'Keluar' }))) return;
  S.sedangKeluar = true; // jangan memuat ulang (pantauAkun) sebelum data perangkat selesai dihapus
  renderMemuat('Mengeluarkan akun…'); // langsung terlihat: mengirim perubahan terakhir bisa butuh beberapa detik
  try {
    await selesaikanKeluar(); // dibatalkan pun dimuat ulang: kembali ke layar semula (termasuk layar PIN)
  } catch (e) {
    console.warn('keluar', e);
    localStorage.removeItem(KUNCI_KELUAR);
    sessionStorage.setItem('pesanToast', 'Belum berhasil keluar. Coba lagi.');
  }
  location.reload();
}
async function selesaikanKeluar() {
  localStorage.setItem(KUNCI_KELUAR, '1');
  if (!(await sync.keluar())) {
    const n = sync.statusSinkron().tertunda;
    if (!(await confirmBox(`Masih ada ${n} perubahan yang belum terkirim karena perangkat offline. Jika keluar sekarang, perubahan tersebut HILANG. Sebaiknya sambungkan internet dulu.`, { ok: 'Tetap keluar', danger: true }))) { localStorage.removeItem(KUNCI_KELUAR); return; }
    await sync.keluar({ paksa: true });
  }
  await bersihkanPerangkat();
}
async function bersihkanPerangkat() {
  await hapusDataLokal();
  await db.kvDel('akunUid');
  await db.kvDel(KV_UMUM);
  await db.kvDel(KV_TERKUNCI);
  await db.kvDel(KV_PESAN_SESI);
  localStorage.removeItem(KUNCI_WAJIB);
  localStorage.removeItem(KUNCI_KELUAR);
}

async function bootAkun() {
  renderMemuat('Menyiapkan akun…');
  try {
    await sync.muat();
  } catch (e) {
    console.warn(e);
    // SDK gagal dimuat (offline & belum pernah di-cache). Bila perangkat ini sudah pernah login, pakai data lokal.
    if (await db.kvGet('akunUid') && !(await db.kvGet(KV_TERKUNCI))) {
      S.akun = { offline: true, uid: await db.kvGet('akunUid'), umum: !!(await db.kvGet(KV_UMUM)) }; // uid: agar antrean status QR tetap tercatat
      if (umum()) { await loadAll(); S.calc = loadDraft() || newCalc(); S.editId = null; }
      await lanjutApp();
      toast('Offline: memakai data di perangkat. Sinkronisasi berjalan setelah aplikasi dibuka saat online.');
      return;
    }
    renderLogin('masuk', 'Butuh koneksi internet untuk masuk pertama kali.');
    return;
  }
  sync.pantauAkun(async (user) => {
    if (S.sedangKeluar) return;
    if (localStorage.getItem(KUNCI_KELUAR)) { // halaman dimuat ulang saat proses Keluar berjalan
      if (user) localStorage.removeItem(KUNCI_KELUAR); else await bersihkanPerangkat();
    }
    if (!user) {
      const berakhir = !!(await db.kvGet('akunUid')); // pernah masuk & tidak lewat tombol Keluar (mis. password diganti)
      if (berakhir) await db.kvSet(KV_TERKUNCI, true);
      if (S.akunSiap) { location.reload(); return; }
      const pesan = sessionStorage.getItem('pesanLogin');
      sessionStorage.removeItem('pesanLogin');
      const sesi = !pesan && berakhir && !(await db.kvGet(KV_PESAN_SESI));
      renderLogin('masuk', pesan || (sesi ? 'Sesi Anda sudah berakhir. Silakan masuk lagi.' : ''), { sesi });
      return;
    }
    if (!user.emailVerified) { renderVerifikasi(user); return; }
    lanjutAkun(user);
  });
}

async function lanjutApp() {
  if (!sudahSetuju()) { renderSetujuUlang(); return; }
  catatSetuju();
  S.bioBisa = await biometrik.tersedia();
  if (await perluPin()) { renderWajibPin(); return; }
  S.diWajibPin = false;
  if (S.pinBa) await db.kvDel(KV_WAJIB_PIN);
  kunciBilaPerlu();
  if (umum()) go('hitung'); // tanpa PIN, nama, dan NIP
  else if (!S.pegawai.length) renderOnboarding(); else { go('hitung'); tanyaIdentitas(); }
  mintaPersisten();
  const pesanToast = sessionStorage.getItem('pesanToast');
  if (pesanToast) { sessionStorage.removeItem('pesanToast'); toast(pesanToast, 'err'); }
  // beri waktu sinkronisasi awal dulu: yang masih tertunda sesudahnya baru diingatkan
  setTimeout(munculkanPengingat, navigator.onLine ? 12000 : 2500);
}

// ================================================================== BOOT
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  S.installEvt = e;
  if (S.view) return;
  if (S.tab === 'setelan') renderSetelan();
  else renderInstallBanner();
});
window.addEventListener('appinstalled', () => {
  S.installEvt = null;
  toast('Aplikasi terpasang di layar utama', 'ok');
  renderInstallBanner();
});


/** Tunggu service worker baru selesai mengunduh; mengembalikan false bila gagal. */
function tungguTerunduh(w) {
  return new Promise((res) => {
    const cek = () => { if (w.state === 'redundant') res(false); else if (w.state !== 'installing') res(true); };
    w.addEventListener('statechange', cek);
    cek();
  });
}
/** Tombol "Check Update" di Setelan: tanya server, unduh, lalu tombolnya berubah menjadi "Pasang Pembaruan". */
function pasangCekUpdate() {
  const btn = $('#btnCekUpdate');
  const label = $('span', btn);
  const ket = (t) => { $('#updStatus').textContent = t; };
  const tampil = (el) => el.isConnected; // Setelan bisa digambar ulang selagi menunggu
  const siapPasang = (reg) => {
    label.textContent = 'Pasang Pembaruan';
    btn.classList.add('siap');
    btn.disabled = false;
    ket('Pembaruan siap dipasang. Isian yang belum disimpan tetap ada sebagai draf.');
    btn.onclick = () => { btn.disabled = true; if (reg.waiting) reg.waiting.postMessage('skipWaiting'); else location.reload(); };
  };
  const cek = async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!tampil(btn)) return;
    if (!reg) { ket('Pembaruan tidak tersedia di browser ini. Muat ulang halaman untuk memakai versi terbaru.'); return; }
    if (!reg.waiting && !navigator.onLine) { ket('Perangkat sedang offline. Sambungkan internet untuk memeriksa pembaruan.'); return; }
    btn.disabled = true;
    ket('Memeriksa pembaruan…');
    try {
      if (navigator.onLine) await reg.update();
      const w = reg.installing;
      if (w) {
        if (tampil(btn)) ket('Mengunduh pembaruan…');
        if (!(await tungguTerunduh(w))) throw new Error('unduhan gagal');
      }
      if (!tampil(btn)) return;
      if (reg.waiting) { siapPasang(reg); return; }
      ket('Aplikasi sudah versi terbaru.');
    } catch {
      if (!tampil(btn)) return;
      if (reg.waiting) { siapPasang(reg); return; }
      ket('Tidak bisa memeriksa pembaruan. Periksa internet, lalu coba lagi.');
    }
    btn.disabled = false;
  };
  btn.onclick = cek;
  navigator.serviceWorker?.getRegistration().then((reg) => { if (reg?.waiting && navigator.serviceWorker.controller && tampil(btn)) siapPasang(reg); });
}

function daftarSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const tawarkan = (w) => toast('Versi baru aplikasi tersedia', '', { label: 'Muat ulang', fn: () => w.postMessage('skipWaiting') });
    if (reg.waiting && navigator.serviceWorker.controller) tawarkan(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) tawarkan(w);
      });
    });
    // Aplikasi terpasang jarang ditutup penuh: cek pembaruan setiap kali kembali ke layar (paling sering 1×/10 menit)
    let terakhirCek = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine && Date.now() - terakhirCek > 10 * 60 * 1000) {
        terakhirCek = Date.now();
        reg.update().catch(() => {});
      }
    });
  }).catch(() => {});
  // Muat ulang hanya saat pembaruan (sudah ada SW sebelumnya), bukan pada kunjungan pertama
  let reloaded = !navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) { reloaded = false; return; }
    reloaded = true;
    location.reload();
  });
}

function tutupSplash() {
  const sp = document.getElementById('splash');
  if (!sp) return;
  sp.classList.add('pergi');
  setTimeout(() => sp.remove(), 350);
}

if (sync.aktif()) setPencatat((...a) => { sync.catatPerubahan(...a); renderPengingat(); });

async function boot() {
  const t0 = Date.now();
  setTimeout(tutupSplash, 4000); // pengaman bila ada yang macet
  try {
    const stored = await db.kvGet('settings');
    S.settings = { ...DEFAULT_SETTINGS, ...(stored || {}), opts: { ...DEFAULT_SETTINGS.opts, ...(stored?.opts || {}) } };
    applyTheme();
    await loadAll();
    if ((S.settings.seedVersi || 0) < SEED_VERSI) {
      // Tambahkan kantor bawaan yang belum ada & lengkapi zona waktu, tanpa menimpa data yang sudah diubah pengguna
      for (const awal of KANTOR_AWAL) {
        const k = byId(S.kantor, awal.id);
        if (!k) await db.put('kantor', awal, { sentuh: false });
        else if (k._ubah === 0) await db.put('kantor', awal, { sentuh: false }); // belum pernah diubah pengguna
        else if (!k.tz) await db.put('kantor', { ...k, tz: awal.tz }, { sentuh: false });
      }
      await saveSettings({ seedVersi: SEED_VERSI });
      await loadAll();
    }
    S.calc = loadDraft() || newCalc();
    if (S.editId && !byId(S.sounding, S.editId)) S.editId = null;
    if (sync.aktif()) await bootAkun();
    else await lanjutApp();
    setTimeout(tutupSplash, Math.max(0, 600 - (Date.now() - t0)));
  } catch (e) {
    tutupSplash();
    console.error(e);
    main().innerHTML = `<div class="alert err">Gagal memuat penyimpanan lokal: ${esc(e.message)}. Pastikan browser tidak dalam mode privat.</div>`;
  }
  daftarSW();
  S.notifMati = !!(await db.kvGet(KV_NOTIF_MATI).catch(() => false));
  if ('Notification' in window && Notification.permission === 'granted' && !S.notifMati) daftarkanCekBerkala();
}

boot();

// untuk pengujian manual dari konsol (hanya di komputer pengembang)
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__app = { S, db, terimaIdentitas, tanyaIdentitas, hitung, round, go, loadAll, lanjutApp, renderLogin, renderVerifikasi, renderSetelan, renderOnboarding, renderWajibPin, tawarkanBiometrik };
void parseLocal; void formatNpwp;
