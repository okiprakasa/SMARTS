// Dokumen resmi: nomor BA, draf Laporan BA, status QR beserta antreannya ke server, dan pencetakan PDF.
import { dasarTautan } from './alamat.js';
import { db } from './db.js';
import * as sync from './sync.js';
import { jsonBa, jsonLaporan, kodeAcak, kodeTampil, samarkanJson, sidik, tautanVerifikasi } from './tautan.js';
import { esc, fmt, uid } from './util.js';
import { I } from './ikon.js';
import { $, byId, kantorProfil, S, umum } from './inti.js';
import { loadAll, saveSettings } from './data.js';
import { sheet, toast } from './lembar.js';
import { gambarUlangDaftar, renderData } from './muat.js';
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

/**
 * Bila isi dokumen (yang sudah punya QR terbit) berubah, tandai QR lama "diubah" di server.
 * Rekaman tetap menyimpan kode lama agar saat dicetak ulang kode baru dicatat sebagai penggantinya.
 */
export async function tandaiBilaBerubah(rec, dSidik, alasan, dSidikLengkap = null) {
  const v = rec.verifikasi;
  if (!v?.kode || v.usang) return;
  if (v.hx && dSidikLengkap ? (await sidik(dSidikLengkap)) === v.hx : (await sidik(dSidik)) === v.h) return;
  rec.verifikasi = { ...v, usang: true };
  antre({ jenis: 'verif', kode: v.kode, status: 'diubah', alasan });
}

/** Data dihapus: semua QR yang pernah terbit untuk data ini dibatalkan. */
export function batalkanDokumen(rec, alasan) {
  for (const kode of [rec?.verifikasi?.kode, ...(rec?.verifikasiLama || [])].filter(Boolean)) {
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

/** Kode cek Laporan Hitung yang masih berlaku untuk sounding (dari data terbaru di perangkat), '' bila belum dicetak. */
const kodeHitung = (s) => {
  const v = (s && byId(S.sounding, s.id))?.verifikasi;
  return v?.kode && !v.usang ? v.kode : '';
};

/**
 * Terbitkan kode verifikasi untuk QR Laporan Hitung (butuh login & internet).
 * Kode disimpan di rekaman sounding sehingga cetak ulang memakai kode yang sama selama datanya tidak berubah.
 * dSidikLengkap (BA sejak v2.10): isi PDF selengkapnya, karena PDF-nya bisa dicetak ulang dari halaman verifikasi.
 * Mengembalikan null bila tidak bisa (QR lalu memakai tautan berisi data, tanpa verifikasi server).
 */
export async function siapkanVerifikasi(s, store, d, dSidik, dSidikLengkap = null) {
  if (!sync.aktif() || !S.akun || umum()) return null; // akun Umum tidak boleh menerbitkan kode (firestore.rules)
  try {
    const h = await sidik(dSidik);
    const hx = dSidikLengkap ? await sidik(dSidikLengkap) : null;
    const v0 = s.verifikasi;
    const sama = v0?.hx && hx ? v0.hx === hx : v0?.h === h; // QR BA sebelum v2.10 hanya punya h
    let kode = sama && !v0.usang ? v0.kode : null;
    if (!kode) {
      toast('Mendaftarkan kode verifikasi dokumen…');
      kode = kodeAcak();
      if (!(await sync.terbitkanVerifikasi(kode, samarkanJson(d)))) {
        toast(['draft', 'survei'].includes(store) ? 'Kode cek belum bisa didaftarkan (periksa internet). PDF dibuat tanpa QR; cetak ulang saat online.'
          : 'Kode verifikasi belum bisa didaftarkan (periksa internet). QR berisi data tanpa verifikasi; cetak ulang saat online.', 'err');
        return null;
      }
      const rec = byId(S[store], s.id);
      const lama = s.verifikasi?.kode;
      if (lama && lama !== kode) antre({ jenis: 'verif', kode: lama, status: 'diubah', pengganti: kode, alasan: 'Data diubah dan dicetak ulang' });
      if (rec) {
        const verifikasiLama = lama && lama !== kode ? [...(rec.verifikasiLama || []), lama] : rec.verifikasiLama;
        const baru = { ...rec, verifikasi: { kode, h, ...(hx ? { hx } : {}) }, ...(verifikasiLama ? { verifikasiLama } : {}) };
        await db.put(store === 'survei' ? 'draft' : store, baru); // satu koleksi, lihat muatDraft()
        await loadAll();
        gambarUlangDaftar(); // kode lama yang dicoret langsung berganti kode baru di kartu, tanpa memuat ulang aplikasi
      }
    }
    const url = tautanVerifikasi(kode);
    return { kode, url, kodeTampil: kodeTampil(kode), situs: new URL('lihat.html', dasarTautan()).href.replace(/^https?:\/\//, '') };
  } catch (e) { console.warn('verifikasi', e); return null; }
}

/** Data sounding untuk QR: email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas. */
export const dataSounding = (s) => ({ ...s, emailPetugas: s.emailPetugas || S.akun?.email || '' });
const sedangCetak = new Set();

/** Ketukan kedua saat laporan yang sama masih disiapkan diabaikan: tanpa ini terbit dua kode cek, dan yang pertama tidak tercatat. */
export async function cetakSekali(kunci, kerja) {
  if (sedangCetak.has(kunci)) return;
  sedangCetak.add(kunci);
  try { await kerja(); } catch (e) { console.error(e); toast('Gagal membuat PDF: ' + e.message, 'err'); } finally { sedangCetak.delete(kunci); }
}

export const cetakSounding = (id) => cetakSekali(id, async () => {
  const s = byId(S.sounding, id);
  if (!s) return;
  // email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas
  const data = dataSounding(s);
  const verifikasi = await siapkanVerifikasi(data, 'sounding', jsonLaporan(data, { bulat: true }), jsonLaporan(data));
  const { pdfLaporanHitung, namaFile } = await import('./reports.js'); // pembuat PDF dimuat saat pertama mencetak
  const doc = await pdfLaporanHitung(data, { verifikasi });
  tampilkanPdf(doc.output(), namaFile('Laporan Hitung', `Tangki ${s.noTangki}`, verifikasi?.kodeTampil), `Laporan Hitung Tangki ${s.noTangki}`);
});

export const cetakLaporan = (id) => cetakSekali(id, async () => {
  let r = byId(S.laporan, id);
  if (!r) return;
  if (nomorTertunda(r)) { await prosesServer(); r = byId(S.laporan, id) || r; }
  const tunda = nomorTertunda(r);
  // nomor belum terbit: PDF tanpa nomor & tanpa QR (cetak ulang setelah online)
  const verifikasi = tunda ? null : await siapkanVerifikasi(r, 'laporan', jsonBa(r, { lengkap: true, jenisDiBa: S.settings.jenisBarangDiBa, kodeHitung }), jsonBa(r), jsonBa(r, { lengkap: true }));
  const TITIK = '....................................';
  const cetak = tunda ? { ...r, noBaPfp: r.noBaPfp || TITIK, noBaPcb: r.noBaPcb || TITIK } : r;
  if (tunda) toast(S.aturanLama ? 'Nomor BA belum terbit: aturan database di Firebase perlu diperbarui. PDF dibuat tanpa nomor dan QR.'
    : 'Nomor BA belum terbit (perangkat offline). PDF dibuat tanpa nomor dan QR; cetak ulang setelah online.', 'err');
  const { pdfLaporanBa, namaBa } = await import('./reports.js');
  const doc = await pdfLaporanBa(cetak, { jenisBarangDiBa: S.settings.jenisBarangDiBa, verifikasi });
  tampilkanPdf(doc.output(), namaBa(r.noBaPfp, verifikasi?.kodeTampil), `BA ${r.noBaPfp || '(menunggu nomor)'}`);
});

export function tampilkanPdf(bytes, filename, title) {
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

export const JABATAN_SARAN = ['Pemeriksa Bea dan Cukai Ahli Pertama', 'Pemeriksa Bea dan Cukai Ahli Muda', 'Pemeriksa Bea dan Cukai Ahli Madya',
  'Pemeriksa Bea dan Cukai Terampil', 'Pemeriksa Bea dan Cukai Mahir', 'Pemeriksa Bea dan Cukai Penyelia', 'Pelaksana Pemeriksa'];
