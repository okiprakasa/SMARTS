// Dokumen resmi: nomor BA, draf Laporan BA, dan antrean status QR ke server. Pencetakan PDF dan kode cek ada di cetak.js.
import { db } from './db.js';
import * as sync from './sync.js';
import { uid } from './util.js';
import { kantorProfil, S } from './inti.js';
import { loadAll, saveSettings } from './data.js';
import { toast } from './lembar.js';
import { cetakLaporan, renderData } from './muat.js';
import { renderPengingat } from './tunda.js';

/**
 * Mode nomor pusat: bila Firebase aktif dan format nomor kantor profil lengkap, nomor BA-PFP & BA-PCB
 * diambil dari register pusat (Firestore nomorBa/) saat laporan disimpan, tidak bisa diketik/diubah.
 * Offline: laporan tersimpan tanpa nomor dan nomornya terbit otomatis setelah online (seperti QR).
 */
export const modePusat = () => sync.aktif() && !!kantorProfil()?.formatBaSounding && !!kantorProfil()?.formatBaSampling;
export const nomorTertunda = (r) => r?.penomoran?.mode === 'pusat' && (!r.noBaPfp || !r.noBaPcb);
export const tahunDari = (tgl) => Number(String(tgl || '').slice(0, 4)) || new Date().getFullYear();

function nomorDari(format, n, year) {
  const f = format || '';
  return (f.includes('X') ? f.replace('X', String(n)) : f) + year;
}

export function nomorBerikut(type) {
  const k = kantorProfil();
  const year = new Date().getFullYear();
  const format = type === 'pfp' ? k?.formatBaSounding : k?.formatBaSampling;
  if (!format) return '';
  const n = (S.settings.counters?.[`${type}-${k.id}-${year}`] || 0) + 1;
  return nomorDari(format, n, year);
}

export async function catatNomor(type, nomor) {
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

/** Hapus semua draf isian (dipanggil saat data perangkat dihapus/keluar akun). */
export function hapusSemuaDraf() {
  Object.keys(localStorage).filter((k) => k === 'lapDraft' || /^draf(Master|Contoh):/.test(k)).forEach((k) => localStorage.removeItem(k));
}

// Draf BA: isian yang belum disimpan disimpan di perangkat agar tidak hilang saat pindah halaman/menutup aplikasi.
export const LAP_KEY = 'lapDraft';
export function bacaDrafLap() { try { return JSON.parse(localStorage.getItem(LAP_KEY)); } catch { return null; } }

export function tulisDrafLap(terbuka) {
  if (!S.lap) return;
  try { localStorage.setItem(LAP_KEY, JSON.stringify({ lap: S.lap, t: Date.now(), terbuka })); } catch { /* penuh */ }
}

export const buangDrafLap = () => localStorage.removeItem(LAP_KEY);

export function lanjutkanDrafLap() {
  const d = bacaDrafLap();
  if (!d?.lap) return false;
  S.lap = d.lap;
  S.view = 'lap';
  return true;
}

/** Petugas & saksi pertama laporan = petugas & pengguna jasa pada sounding tangki pertama. */
export const samaNama = (a, b) => !!a && !!b && String(a).trim().toLowerCase().replace(/\s+/g, ' ') === String(b).trim().toLowerCase().replace(/\s+/g, ' ');

/** Dasar dokumen BA-PCB: Form 3D (pemeriksaan sebelum PEB), PEB, atau PIB. Nomornya tetap di kolom form3d. */
export const JENIS_DOK = { '3d': 'Form 3D', peb: 'PEB', pib: 'PIB' };
export const jenisDok = (r) => (JENIS_DOK[r?.jenisDok] ? r.jenisDok : '3d');

/** Data dihapus: semua QR yang pernah terbit untuk data ini dibatalkan. */
export function batalkanDokumen(rec, alasan) {
  for (const kode of [!rec?.verifikasi?.lain && rec?.verifikasi?.kode, ...(rec?.verifikasiLama || [])].filter(Boolean)) {
    antre({ jenis: 'verif', kode, status: 'dibatalkan', alasan });
  }
}

// Perubahan status di server dikerjakan lewat antrean (tersimpan di perangkat) agar tetap jalan saat offline.
const KUNCI_ANTRE = 'antreanServer';
function bacaAntre() { try { return JSON.parse(localStorage.getItem(KUNCI_ANTRE)) || []; } catch { return []; } }
function tulisAntre(a) { try { localStorage.setItem(KUNCI_ANTRE, JSON.stringify(a)); } catch { /* penuh */ } }

export function antre(op) {
  if (!sync.aktif() || !S.akun?.uid) return;
  tulisAntre([...bacaAntre(), { ...op, id: uid(), uid: S.akun.uid }]);
  prosesServer();
}

let prosesBerjalan = null;

/** Kirim antrean status & ambil nomor BA yang tertunda. Aman dipanggil berkali-kali. */
export function prosesServer() {
  if (!sync.aktif() || !sync.siap() || !S.akun?.uid || !navigator.onLine || S.tanpaServer) return Promise.resolve();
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

export const JABATAN_SARAN = ['Pemeriksa Bea dan Cukai Ahli Pertama', 'Pemeriksa Bea dan Cukai Ahli Muda', 'Pemeriksa Bea dan Cukai Ahli Madya',
  'Pemeriksa Bea dan Cukai Terampil', 'Pemeriksa Bea dan Cukai Mahir', 'Pemeriksa Bea dan Cukai Penyelia', 'Pelaksana Pemeriksa'];
