// SMARTS (Sounding, Measurement And Reporting for Tanks & Ships) PWA — antarmuka utama.
import { hitung } from './calc.js';
import { db, setPencatat } from './db.js';
import { pantauPemasangan, renderInstallBanner } from './pasang.js';
import { DEFAULT_SETTINGS, KANTOR_AWAL, SEED_VERSI } from './seed.js';
import { pasangSorot } from './sorot.js';
import * as sync from './sync.js';
import { esc, round } from './util.js';
import { byId, main, S, umum } from './inti.js';
import { loadAll, saveSettings } from './data.js';
import { fitur, muatMenu, renderLogin, renderOnboarding, renderSetelan, renderVerifikasi } from './muat.js';
import { applyTheme, go } from './layar.js';
import { loadDraft, newCalc } from './isian.js';
import { ajakPindah, daftarkanCekBerkala, KV_NOTIF_MATI, renderPengingat } from './tunda.js';
import { renderWajibPin, tawarkanBiometrik } from './layar-pin.js';
import { tanyaIdentitas, terimaIdentitas } from './sambungan.js';
import { bootAkun, lanjutApp } from './sesi.js';
import { daftarSW } from './pembaruan.js';
import './pilihan.js'; // pengganti menu pilihan (select) harus aktif sejak layar pertama

export const APP_VERSION = '5.23.1';

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  S.installEvt = e;
  window.dispatchEvent(new Event('instalsiap'));
  if (S.view) return;
  if (S.tab === 'setelan') renderSetelan();
  else renderInstallBanner();
});

window.addEventListener('appinstalled', () => { pantauPemasangan(true); });

export function tutupSplash() {
  const sp = document.getElementById('splash');
  if (!sp) return;
  sp.classList.add('pergi');
  setTimeout(() => sp.remove(), 350);
}

if (sync.aktif()) setPencatat((...a) => { if (a[0] === 'draft' && umum()) return; sync.catatPerubahan(...a); renderPengingat(); });

async function boot() {
  const t0 = Date.now();
  setTimeout(tutupSplash, 4000); // pengaman bila ada yang macet
  try {
    const stored = await db.kvGet('settings');
    if (stored) muatMenu('hitung').catch(() => {}); // pernah dipakai: kalkulatornya disiapkan selagi data dibaca
    // yang sudah memakai aplikasi sebelum Tampilan ringkas jadi bawaan (v3.16) tetap melihat petunjuk seperti biasa
    S.settings = { ...DEFAULT_SETTINGS, ...(stored ? { kalkRingkas: false, ...stored } : {}), opts: { ...DEFAULT_SETTINGS.opts, ...(stored?.opts || {}) } };
    applyTheme();
    await loadAll();
    if ((S.settings.seedVersi || 0) < SEED_VERSI) {
      // Tambahkan kantor bawaan yang belum ada & lengkapi zona waktu, tanpa menimpa data yang sudah diubah pengguna
      const tulis = [];
      const tersimpan = new Map((await db.all('kantor')).map((k) => [k.id, k]));
      for (const awal of KANTOR_AWAL) {
        const k = tersimpan.get(awal.id);
        if (!k || k._ubah === 0) tulis.push(awal); // belum ada, atau belum pernah diubah pengguna
        else if (!k.tz) tulis.push({ ...k, tz: awal.tz });
      }
      await db.isiLokal('kantor', tulis); // satu transaksi: pembukaan pertama tidak menunggu ratusan kali tulis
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
  // modul menu lain dimuat di belakang setelah layar pertama tampil, agar membukanya nanti terasa seketika
  const muatBelakang = () => [...['hitung', 'laporan'].map(muatMenu), ...FITUR_BELAKANG.map(fitur)].forEach((x) => x.catch(() => {}));
  if ('requestIdleCallback' in window) requestIdleCallback(muatBelakang, { timeout: 4000 }); else setTimeout(muatBelakang, 2500);
}

const FITUR_BELAKANG = ['simpan', 'setelan', 'panduan', 'info'];
boot();
pasangSorot();

// dipakai uji otomatis (tests/e2e.mjs, tests/sinkron.mjs); modul aplikasi mengimpor langsung dari berkas asalnya
export { applyTheme, gantiBahasa, go } from './layar.js';
export { calcInput, lastCalc, newCalc } from './isian.js';
export { saveSettings } from './data.js';
export { S } from './inti.js';
export { bukaEkspor, bukaMasukan, bukaRiwayat } from './muat.js';
export { keluarAkun } from './sesi.js';

// untuk pengujian manual dari konsol (hanya di komputer pengembang)
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__app = {
  S, db, ajakPindah, terimaIdentitas, tanyaIdentitas, hitung, round, go, loadAll, lanjutApp, renderLogin, renderVerifikasi, renderSetelan,
  renderOnboarding, renderWajibPin, tawarkanBiometrik,
};
