// Ketentuan, Kebijakan Privasi, dan Disclaimer: lembarnya dan catatan persetujuan akun.
import { KABAR_KEBIJAKAN, VERSI_KEBIJAKAN, VERSI_WAJIB } from './kebijakan-versi.js';
import * as sync from './sync.js';
import { bacaJson, S } from './inti.js';
import { sheet, toast } from './lembar.js';

let memuatNaskah = false;
/** Ketentuan Penggunaan, Kebijakan Privasi, atau Disclaimer dalam lembar bawah (berjalan offline, ikut bahasa tampilan). */
export async function bukaKebijakan(jenis) {
  if (memuatNaskah) return; // ketukan kedua selagi naskahnya masih diunduh
  memuatNaskah = true;
  let m;
  try { m = await import('./kebijakan.js'); } catch (e) { // naskahnya dimuat saat dibuka
    console.warn('kebijakan', e);
    toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err');
    return;
  } finally { memuatNaskah = false; }
  const [title, isi] = {
    ketentuan: ['Ketentuan Penggunaan', m.htmlKetentuan], privasi: ['Kebijakan Privasi', m.htmlPrivasi], disclaimer: ['Disclaimer', m.htmlDisclaimer],
  }[jenis];
  sheet({ title, body: isi(), foot: '<button class="btn block" data-close>Tutup</button>' });
}

/**
 * Persetujuan dicentang sekali per akun (saat daftar) dan dicatat di akun; diminta lagi hanya bila perubahannya berarti (VERSI_WAJIB).
 * Salinan di perangkat { uid, v: versi, t: waktu, kirim: belum sampai di server } milik satu akun, jadi tidak berlaku untuk akun lain.
 */
const KUNCI_SETUJU = 'setujuAkun';
const KUNCI_SETUJU_DAFTAR = 'setujuDaftar'; // { email, v, t }: dicentang saat daftar, menunggu email diverifikasi
const KUNCI_KABAR_KEBIJAKAN = 'kabarKebijakan';
const uidSetuju = () => S.akun?.uid || ''; // '' = aplikasi dijalankan tanpa server
const simpanSetuju = (x) => localStorage.setItem(KUNCI_SETUJU, JSON.stringify({ uid: uidSetuju(), ...x }));

/** Persetujuan terakhir akun ini yang diketahui perangkat, atau null. */
export const setujuTerakhir = () => { const x = bacaJson(KUNCI_SETUJU); return x?.uid === uidSetuju() && x.v ? x : null; };
export const sudahSetuju = () => (setujuTerakhir()?.v || '') >= VERSI_WAJIB;
export const tandaiSetuju = () => simpanSetuju({ v: VERSI_KEBIJAKAN, t: Date.now(), kirim: true });

/** Centang di formulir Daftar. Akun Google: emailnya belum diketahui, jadi cukup diingat selama halaman terbuka. */
export function tandaiSetujuDaftar(email = '') {
  S.setujuDaftar = { email: email.toLowerCase(), v: VERSI_KEBIJAKAN, t: Date.now() };
  if (email) localStorage.setItem(KUNCI_SETUJU_DAFTAR, JSON.stringify(S.setujuDaftar));
}

/** Email ini sudah mencentang persetujuan di perangkat ini saat mendaftar? */
export const sudahCentangDaftar = (email) => { const x = S.setujuDaftar || bacaJson(KUNCI_SETUJU_DAFTAR); return !!x && (!x.email || x.email === String(email).toLowerCase()); };
export const batalSetujuDaftar = () => { S.setujuDaftar = null; localStorage.removeItem(KUNCI_SETUJU_DAFTAR); };

/**
 * Lengkapi salinan di perangkat: dari pendaftaran barusan, dari versi aplikasi sebelumnya, lalu dari catatan di akun.
 * Resolve false bila catatan di akun tidak terbaca (offline, sinyal lemah): belum pasti, jadi jangan diminta lagi; diperiksa saat dibuka berikutnya.
 */
export async function cariSetuju() {
  const daftar = S.setujuDaftar || bacaJson(KUNCI_SETUJU_DAFTAR);
  if (daftar && S.akun?.email && (!daftar.email || daftar.email === S.akun.email.toLowerCase())) {
    simpanSetuju({ v: daftar.v, t: daftar.t, kirim: true });
    batalSetujuDaftar();
  }
  if (sudahSetuju()) return true;
  // sampai v4.11.0: 'uid:versi' yang sudah tercatat di akun
  const [uidLama, vLama] = (localStorage.getItem('setujuKebijakanTercatat') || '').split(':');
  if (vLama && uidLama === uidSetuju() && !setujuTerakhir()) simpanSetuju({ v: vLama, t: Number(localStorage.getItem('setujuKebijakanPada')) || 0 });
  if (sudahSetuju()) return true;
  // persetujuan lama yang tercatat di perangkat sudah pasti perlu diperbarui, juga saat offline
  if (S.akun?.uid && !(navigator.onLine && sync.statusSinkron().aktif)) return !!setujuTerakhir();
  let x = null;
  try { x = await sync.bacaPersetujuan(); } catch (e) { console.warn('persetujuan', e); return !!setujuTerakhir(); }
  if (x && x.v > (setujuTerakhir()?.v || '')) simpanSetuju({ v: x.v, t: x.t });
  return true;
}

/** Bukti persetujuan di akun (UU 27/2022 Pasal 24): versi kebijakan & waktunya. Gagal = dicoba lagi saat aplikasi dibuka. */
export function catatSetuju() {
  const x = setujuTerakhir();
  if (!S.akun?.email || !x?.kirim) return;
  sync.catatPersetujuan(x.v, x.t)
    .then((ok) => { if (ok && setujuTerakhir()?.t === x.t) simpanSetuju({ v: x.v, t: x.t }); }).catch((e) => console.warn('persetujuan', e));
}

/** Perubahan kecil diberitahukan sekali, tanpa meminta persetujuan. */
export function kabarKebijakan() {
  if (!setujuTerakhir() || (setujuTerakhir()?.v || '') >= VERSI_KEBIJAKAN || localStorage.getItem(KUNCI_KABAR_KEBIJAKAN) === VERSI_KEBIJAKAN) return;
  localStorage.setItem(KUNCI_KABAR_KEBIJAKAN, VERSI_KEBIJAKAN);
  toast(KABAR_KEBIJAKAN.teks, '', { label: 'Lihat', fn: () => bukaKebijakan(KABAR_KEBIJAKAN.jenis) });
}
