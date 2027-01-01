// Memasang aplikasi di layar utama: mengenali perangkat dan browsernya, ajakan, langkah per perangkat, dan dialog bawaan browser.
// Lembar petunjuk dan kemajuannya ada di fitur-periksa.js. Dimuat di awal dan saling mengimpor dengan modul layar, jadi kode di luar fungsi tidak boleh memakai isinya.
import { I } from './ikon.js';
import { $, main, S } from './inti.js';
import { bukaPetunjukPasang, fitur } from './muat.js';
import { toast } from './lembar.js';
import { go } from './layar.js';

const UA = navigator.userAgent;
const isAndroid = /android/i.test(UA);
export const isIOS = !isAndroid && (/iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
document.documentElement.classList.toggle('ios', isIOS);
document.documentElement.classList.toggle('android', isAndroid);
// Browser di dalam aplikasi lain (WhatsApp, Instagram, Facebook, dll.) tidak bisa memasang PWA
export const isInApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|MicroMessenger|TikTok|musical_ly|; wv\)|GSA\//i.test(UA);
const modus = (m) => matchMedia(`(display-mode: ${m})`);
let jendelaAplikasi = modus('standalone').matches;
modus('standalone').addEventListener?.('change', (e) => { if (e.matches) jendelaAplikasi = true; });
/**
 * Dibuka sebagai aplikasi terpasang? Saat jendelanya layar penuh (tombol hijau di Mac), browser melapor "fullscreen", bukan "standalone",
 * dan tab browser biasa pun melapor sama. Bedanya: jendela ini pernah standalone, atau Chrome tidak menawarkan pemasangan karena sudah terpasang.
 */
export const isStandalone = () => modus('standalone').matches || navigator.standalone === true
  || (modus('fullscreen').matches && !document.fullscreenElement && (jendelaAplikasi || ('onbeforeinstallprompt' in window && !S.installEvt)));
const ikonBagikan =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const ikonTambah = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const ikonTitik = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/></svg>';
const lk = (ic) => `<span class="lk-ic">${ic}</span>`;

/**
 * Browser Android yang belum tentu bisa memasang atau mengabari hasilnya: namanya, atau '' bila tidak perlu dialihkan.
 * Chrome, Edge, dan Samsung Internet punya dialog pemasangan dan getInstalledRelatedApps sendiri, jadi dilewati.
 */
export const browserLain = (() => {
  if (!isAndroid || isInApp) return '';
  const merek = (navigator.userAgentData?.brands || []).map((b) => b.brand).join('|');
  if (/SamsungBrowser|EdgA?\//i.test(UA)) return '';
  if (navigator.brave || /Brave/i.test(merek)) return 'Brave';
  for (const [pola, nama] of [
    [/OPR\/|OPT\//i, 'Opera'], [/Firefox|FxiOS/i, 'Firefox'], [/DuckDuckGo/i, 'DuckDuckGo'], [/Vivaldi/i, 'Vivaldi'], [/UCBrowser/i, 'UC Browser'],
    [/MiuiBrowser/i, 'Mi Browser'],
  ]) if (pola.test(UA)) return nama;
  if (merek && !/Google Chrome/i.test(merek) && !/HeadlessChrome/i.test(merek)) return 'browser ini';
  return '';
})();
/** Edge di Android punya dialog sendiri, tetapi umumnya hanya membuat pintasan yang tidak ditemukan getInstalledRelatedApps. */
export const diEdge = isAndroid && /EdgA?\//i.test(UA);
/** iPhone/iPad di luar Safari: tombol Bagikan ada di tempat lain. */
const iosBukanSafari = isIOS && (!!navigator.brave || /CriOS|EdgiOS|FxiOS|OPiOS|OPT\/|OPR\/|DuckDuckGo|Ddg\/|Brave/i.test(UA));
/** Tautan yang membuka halaman ini di Chrome Android. Bila Chrome tidak ada, browser yang sekarang tetap di halaman ini. */
export function tautanChrome() {
  const u = new URL(location.pathname, location.origin);
  return `intent://${u.host}${u.pathname}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
}

/** Bisa ditawarkan pemasangan di perangkat ini? */
export const bisaPasang = () => !isStandalone() && !S.memasang && !!(S.installEvt || isIOS || isAndroid || isInApp);

/** Langkah pemasangan sesuai perangkat (dipakai di lembar petunjuk & Setelan). */
export function htmlLangkahPasang() {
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
      `Ketuk tombol <b>Bagikan</b> ${lk(ikonBagikan)} ${iosBukanSafari ? 'di browser ini, biasanya di kolom alamat atau di dalam menunya.' : 'di bilah Safari (bawah layar di iPhone, atas di iPad).'}`,
      `Gulir ke bawah, lalu pilih <b>Tambah ke Layar Utama</b> ${lk(ikonTambah)}.${iosBukanSafari ? ' <span>Pilihan itu tidak ada? Buka SMARTS di Safari.</span>' : ''}`,
      `Ketuk <b>Tambah</b> di kanan atas.`,
    ];
  } else if (isAndroid) {
    langkah = [
      browserLain ? `Buka menu browser ini, biasanya ${lk(ikonTitik)} atau <b>☰</b>.` : `Ketuk menu ${lk(ikonTitik)} ${/SamsungBrowser|EdgA?\//i.test(UA) ? 'browser ini' : 'di kanan atas Chrome'}.`,
      `Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.`,
      `Ketuk <b>Instal</b>.`,
    ];
  } else {
    langkah = [
      `Klik ikon instal ${lk(I.download)} di ujung kanan kolom alamat Chrome/Edge, lalu <b>Instal</b>.`,
      `Atau buka alamat ini di HP dan pasang dari sana.`,
    ];
  }
  return `<ol class="lk-pasang">${langkah.map((t, i) => `<li><span class="lk-no">${i + 1}</span><div>${t}</div></li>`).join('')}</ol>`;
}

/** Baris ringkas ajakan memasang. denganTutup = tampilkan tombol × (kalkulator). */
function htmlChipPasang(denganTutup) {
  return `<div class="inst-chip-wrap"><button class="inst-chip" data-inst="buka">
      <img class="inst-chip-logo" src="icons/logo.svg" alt="">
      <span class="inst-chip-tx"><b>Pasang di layar utama</b><small>${browserLain ? 'Paling lancar lewat Chrome' : 'Bisa dipakai tanpa internet'}</small></span>
      <span class="inst-chip-cta">${adaDialogPasang() ? 'Pasang' : 'Caranya'}</span>
    </button>${denganTutup ? `<button class="inst-chip-x" data-inst="tutup" aria-label="Sembunyikan">${I.x}</button>` : ''}</div>`;
}

/** lengkap=true untuk kartu di Setelan (langkah langsung terlihat). */
export function htmlInstall(lengkap = false) {
  if (isStandalone()) return '';
  if (lengkap) {
    if (S.memasang) return '<div class="j-0 alert ok">Buka SMARTS dari ikonnya di layar utama setelah pemasangan selesai.</div>';
    if (adaDialogPasang()) return htmlChipPasang(false);
    return `${htmlLangkahPasang()}${isInApp ? '<button class="j-a12 btn sm ghost" data-inst="salin">Salin alamat</button>' : ''}`;
  }
  return bisaPasang() ? htmlChipPasang(true) : '';
}


/** Browser ini punya dialog pemasangan sendiri (Chrome, Edge, Samsung Internet); iPhone dan browser di dalam aplikasi lain tidak. */
export const adaDialogPasang = () => !!S.installEvt || (!isInApp && 'onbeforeinstallprompt' in window);
/** Dialog pemasangan bisa baru siap beberapa detik setelah halaman dibuka: tunggu sebentar. Di bawah 5 detik agar ketukan pengguna masih berlaku. */
function tungguDialogPasang(ms = 3000) {
  if (S.installEvt || !adaDialogPasang()) return Promise.resolve();
  return new Promise((res) => {
    const selesai = () => { clearTimeout(t); window.removeEventListener('instalsiap', selesai); res(); };
    const t = setTimeout(selesai, ms);
    window.addEventListener('instalsiap', selesai);
  });
}
/** Chrome tidak menawarkan dialog bila aplikasinya sudah terpasang (perlu related_applications di manifest). */
async function sudahTerpasang() {
  try { return (await navigator.getInstalledRelatedApps?.() || []).length > 0; } catch { return false; }
}
/**
 * Kabar pemasangan, masing-masing sekali. Di Android, 'appinstalled' datang begitu pengguna setuju, padahal ikonnya baru
 * muncul belasan detik kemudian; jadi "terpasang" baru dikatakan setelah aplikasinya benar-benar ditemukan di perangkat.
 */
export async function pantauPemasangan(selesai = false) {
  const mulai = !S.memasang;
  S.memasang = true;
  S.installEvt = null;
  if (mulai) renderInstallBanner();
  if (!isAndroid) { if (selesai) toast('Aplikasi terpasang di layar utama', 'ok'); return; }
  if (!mulai) return;
  const lembar = await fitur('periksa').then((m) => m.bukaKemajuanPasang()).catch(() => null);
  const kabari = (hasil) => {
    if (lembar?.terbuka()) lembar[hasil]();
    else if (hasil === 'selesai') toast('Aplikasi terpasang di layar utama', 'ok');
  };
  if (!lembar) toast('Aplikasi sedang dipasang. Tunggu sampai ikon SMARTS muncul di layar utama.');
  // browser yang tidak pernah mengabari: jangan dibiarkan menunggu tanpa ujung; pemeriksaannya tetap berjalan
  const sabar = navigator.getInstalledRelatedApps && !browserLain && !diEdge ? 30 : 10;
  for (let n = 1; n <= 45; n++) {
    await new Promise((r) => setTimeout(r, 2000));
    if (await sudahTerpasang()) { kabari('selesai'); return; }
    if (n === sabar) kabari('periksaSendiri');
  }
}
/** Buka dialog pemasangan bawaan browser. false = dialognya tidak bisa dibuka. */
export async function mintaPasang() {
  const evt = S.installEvt;
  if (!evt) return false;
  // satu izin hanya untuk satu dialog; dikosongkan dulu karena setelah dibatalkan Chrome bisa langsung mengirim izin baru
  S.installEvt = null;
  try {
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    if (outcome === 'accepted') pantauPemasangan();
    return true;
  } catch { return false; }
}

export function pasangHandlerInstall(root, sesudah) {
  root.querySelectorAll('[data-inst]').forEach((b) => {
    b.onclick = async () => {
      const a = b.dataset.inst;
      if (a === 'buka') {
        if (b.getAttribute('aria-busy') === 'true') return;
        if (browserLain && !('sini' in b.dataset)) { (await fitur('periksa')).bukaBukanChrome(sesudah); return; }
        b.setAttribute('aria-busy', 'true');
        const info = setTimeout(() => toast('Menyiapkan pemasangan…'), 400);
        const terpasang = !S.installEvt && await Promise.race([sudahTerpasang(), new Promise((r) => setTimeout(r, 1000, false))]);
        if (!terpasang) await tungguDialogPasang();
        clearTimeout(info);
        const terbuka = !terpasang && await mintaPasang();
        b.removeAttribute('aria-busy');
        if (!terbuka) { if (b.isConnected) bukaPetunjukPasang(terpasang); return; }
      } else if (a === 'tutup') {
        localStorage.setItem('installTutup', String(Date.now()));
        toast('Aplikasi bisa dipasang kapan saja lewat Setelan › Aplikasi.', '', { label: 'Buka', fn: () => { S.setelanTab = 'aplikasi'; go('setelan'); } });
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
export function slotInstall() {
  if (!$('#installSlot')) main().insertAdjacentHTML('beforeend', '<div id="installSlot" class="inst-bawah" data-bawah="1"></div>');
  renderInstallBanner();
}

export function renderInstallBanner() {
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
