// Firebase App Check (reCAPTCHA Enterprise): menandai permintaan ke server sebagai berasal dari SMARTS yang asli.
// Tidak pernah menghalangi aplikasi: bila reCAPTCHA diblokir, lambat, atau gagal, permintaan tetap dikirim tanpa tanda.
// Server baru menolak permintaan tanpa tanda bila App Check diwajibkan (Enforce), lihat KEAMANAN.md.
import { FIREBASE_CONFIG } from './firebase-config.js';

export const VERSI_SDK = '13.5.1';
export const CDN = `https://www.gstatic.com/firebasejs/${VERSI_SDK}/`;
/** Site key reCAPTCHA Enterprise. Memang publik; hanya berlaku di SITUS. */
const SITE_KEY = '6LebPE0uAAAAANYodrqs32coCDs5AK1cgmem58Pl';
const SITUS = ['okiprakasa.github.io', 'smarts-run.web.app'];
const situsResmi = () => SITUS.includes(location.hostname);
const BATAS_MS = 8000;   // bawaan SDK 60 detik: terlalu lama bila jaringan kantor menahan reCAPTCHA
const JEDA_MS = 60000;   // setelah gagal, jangan menahan setiap permintaan berikutnya

let ac = null;           // { modul, layanan }
let aplikasi = null;     // FirebaseApp, untuk mencoba memasang lagi bila modulnya gagal dimuat
let gagalPada = -Infinity;

/** Panggil segera setelah initializeApp, sebelum layanan Firebase lain dipakai. Di luar situs resmi (mis. localhost) dilewati. */
export async function pasangAppCheck(app) {
  aplikasi = app;
  if (ac || !situsResmi()) return;
  try {
    const modul = await import(CDN + 'firebase-app-check.js');
    const provider = new modul.ReCaptchaEnterpriseProvider(SITE_KEY);
    const asli = provider.getToken.bind(provider);
    provider.getToken = async (...a) => {
      if (performance.now() - gagalPada < JEDA_MS) throw new Error('App Check: menunggu sebelum mencoba lagi');
      let t;
      try {
        return await Promise.race([asli(...a), new Promise((_, no) => { t = setTimeout(() => no(new Error('App Check: reCAPTCHA tidak menjawab')), BATAS_MS); })]);
      } catch (e) { gagalPada = performance.now(); throw e; } finally { clearTimeout(t); }
    };
    ac = { modul, layanan: modul.initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true }) };
  } catch (e) { console.warn('App Check tidak aktif', e); }
}

/** Kepala HTTP untuk permintaan REST yang tidak lewat SDK; {} bila tandanya tidak tersedia. */
export async function kepalaAppCheck() {
  if (!ac) return {};
  try { return { 'X-Firebase-AppCheck': (await ac.modul.getToken(ac.layanan)).token }; } catch { return {}; }
}

/**
 * Apakah tanda App Check bisa didapat? 'tidak' = tidak dipakai di situs ini, 'ada', atau 'gagal' (reCAPTCHA diblokir/tidak terjangkau).
 * segera: jangan menunggu jeda setelah kegagalan terakhir.
 */
export async function tandaAppCheck({ segera = false } = {}) {
  if (!situsResmi()) return 'tidak';
  if (segera) gagalPada = -Infinity;
  if (!ac && aplikasi) await pasangAppCheck(aplikasi);
  return (await kepalaAppCheck())['X-Firebase-AppCheck'] ? 'ada' : 'gagal';
}

/** Halaman tanpa SDK Firebase lain (lihat.html): nyalakan App Check saja, lalu beri kepalanya. */
export async function kepalaMandiri() {
  if (!situsResmi()) return {};
  if (!ac) {
    try { await pasangAppCheck((await import(CDN + 'firebase-app.js')).initializeApp(FIREBASE_CONFIG)); } catch { return {}; }
  }
  return kepalaAppCheck();
}

/** Pemberitahuan yang diminta Google sebagai ganti lencana reCAPTCHA. */
export const htmlRecaptcha = () => `<p class="tiny muted info-recaptcha">Dilindungi reCAPTCHA Google: <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privasi</a> · <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Ketentuan</a></p>`;
