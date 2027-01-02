// Keadaan aplikasi (S) dan pembantu kecil yang dipakai semua layar.
// Paling dasar: hanya boleh mengimpor seed.js dan util.js, supaya sudah siap sebelum modul lain berjalan.
import { DEFAULT_SETTINGS } from './seed.js';
import { detectTz } from './util.js';

export const S = {
  settings: { ...DEFAULT_SETTINGS },
  kantor: [], pegawai: [], perusahaan: [], penggunaJasa: [], tangki: [], sounding: [], laporan: [], draft: [], survei: [], bacaan: [], // bacaan: Draft Video, diisi fitur-bacaan.js
 
  giliranGo: 0, tab: 'hitung', dataTab: 'sounding', masterTab: 'pegawai', panduanTab: 'panduan', q: '', qMaster: '', saring: { mode: 'semua', dari: '', sampai: '' },
  calc: null, editId: null, view: null, lap: null, installEvt: window.__instal || null, bukaManual: {}, bulatBuka: false,
};

// Jenis Barang disimpan di setelan tersinkron (daftarnya kecil); dibaca seperti data master lain lewat S.jenisBarang.
Object.defineProperty(S, 'jenisBarang', { get: () => [...((!umum() && S.settings?.jenisBarang) || [])].sort((a, b) => a.nama.localeCompare(b.nama)) });

// Kapal (data tetap dan tabel hidrostatik untuk draft survey) disimpan dengan cara yang sama.
Object.defineProperty(S, 'kapal', { get: () => [...((!umum() && S.settings?.kapal) || [])].sort((a, b) => a.nama.localeCompare(b.nama)) });
export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

/** Untuk tombol Simpan: ketukan berikutnya diabaikan sampai proses pertama selesai, agar data tidak tersimpan dua kali. */
export const sekali = (fn) => {
  let sibuk = false;
  return async (...a) => {
    if (sibuk) return;
    sibuk = true;
    try { await fn(...a); } finally { sibuk = false; }
  };
};

export const main = () => $('#main');
export const byId = (list, id) => list.find((x) => x.id === id);

/** Akun Umum (email selain @kemenkeu.go.id): hanya kalkulator & panduan, tanpa data & laporan. Server menegakkan hal yang sama (firestore.rules). */
export const umum = () => !!(S.coba || S.akun?.umum); // S.coba: mode coba tanpa akun (fitur-coba.js)
export const KV_UMUM = 'akunUmum'; // jenis akun terakhir, untuk membuka aplikasi saat offline
export const profil = () => byId(S.pegawai, S.settings.profilId) || S.pegawai[0];
export const kantorProfil = () => byId(S.kantor, profil()?.kantorId) || S.kantor[0];
export const tzDefault = () => (!umum() && kantorProfil()?.tz) || detectTz();

export const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');

/** Layar selebar 1024px ke atas: menu samping, Kalkulator dua kolom, dan daftar berupa tabel (css/laptop.css, fitur-tabel.js). */
export const laptop = () => document.documentElement.classList.contains('min-1024');
export const MAC = /mac/i.test(navigator.platform);
export const KALKULATOR = ['hitung', 'draft'];

/** Kalkulator yang terakhir dipakai: dibuka lebih dulu saat aplikasi dibuka lagi. */
export const kalkAwal = () => (localStorage.getItem('jenisHitung') === 'draft' ? 'draft' : 'hitung');

export const lembarTerbuka = () => $$('#sheet-root > .sheet-backdrop:not(.tertutup)');
export const terkunci = () => document.body.classList.contains('terkunci');

/** Rekaman petugas ini milik pemilik akun dan sudah terkunci? */
export const milikAkun = (r) => !!r && r.id === S.identitas?.id;

/** Dua huruf awal nama untuk lingkaran profil ("Budi Santoso" → "BS"). */
export const inisial = (nama = '') => nama.split(/\s+/).filter((x) => /^\p{L}/u.test(x)).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';
export const bacaJson = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const KUNCI_PERIKSA = 'periksaLapangan'; // centang Persiapan Lapangan di localStorage
