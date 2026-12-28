// Galat tak terduga: dicatat di perangkat tanpa isi pesannya, lalu dikirim ke server.
import * as sync from './sync.js';
import { S } from './inti.js';
import { bukaMasukan } from './muat.js';
import { toast } from './lembar.js';
import { sudahSetuju } from './setuju.js';
import { APP_VERSION } from './app.js';

// Dicatat di perangkat tanpa isi pesannya (pesan galat bisa memuat potongan data): jenis, letak di kode, waktu, versi.
// Dikirim ke server sekali per galat per hari (kirimGalat); ikut juga di Lapor Bug bila "Sertakan info perangkat" tercentang.
const KUNCI_GALAT = 'galatTerakhir';
export const galatTerakhir = () => { try { const g = JSON.parse(localStorage.getItem(KUNCI_GALAT)); return Array.isArray(g) ? g : []; } catch { return []; } };
const simpanGalat = (l) => { try { localStorage.setItem(KUNCI_GALAT, JSON.stringify(l)); } catch { /* penyimpanan penuh */ } };
const samaGalat = (a, b) => a.v === b.v && a.j === b.j && a.l === b.l;
let galatDikirim = false;

/** Kirim galat yang belum terkirim (jenis, letak, versi saja). Gagal = dicoba lagi saat aplikasi dibuka atau galat berikutnya. */
export async function kirimGalat() {
  if (galatDikirim || !S.akun || !sudahSetuju() || !navigator.onLine) return;
  const antrean = galatTerakhir().filter((g) => !g.s && g.v && g.j);
  if (!antrean.length) return;
  galatDikirim = true;
  try {
    await sync.laporGalat(antrean.map(({ v, j, l }) => ({ v, j, l: l || '' })));
    simpanGalat(galatTerakhir().map((g) => (antrean.some((x) => samaGalat(x, g)) ? { ...g, s: 1 } : g)));
  } catch { /* tidak boleh mengganggu pengguna */ } finally { galatDikirim = false; }
}

let galatTampil = 0;

/** Catat dan kirim tanpa memberi tahu pengguna. Hasilnya true bila galat Firebase. */
export function catatGalat(e) {
  const letak = /([\w-]+\.js):(\d+):\d+/.exec(e?.stack || '');
  const jenis = String(e?.name || 'Error').replace(/[^\w]/g, '').slice(0, 40);
  const g = { t: Date.now(), v: APP_VERSION, j: jenis, l: letak ? `${letak[1]}:${letak[2]}` : '' };
  const firebase = typeof e?.code === 'string'; // galat Firebase di belakang layar sudah punya penanganannya sendiri
  // s = tidak perlu dikirim: sudah terkirim hari ini, atau galat jaringan Firebase
  if (firebase || galatTerakhir().some((x) => x.s && samaGalat(x, g) && g.t - x.t < 864e5)) g.s = 1;
  simpanGalat([g, ...galatTerakhir()].slice(0, 5));
  kirimGalat();
  return firebase;
}

function tangkapGalat(e) {
  if (!e || e.name === 'AbortError' || /ResizeObserver loop/.test(e.message || '')) return;
  if (catatGalat(e)) return;
  if (Date.now() - galatTampil < 30000) return;
  galatTampil = Date.now();
  if (e.name === 'QuotaExceededError') { toast('Penyimpanan perangkat penuh, data terakhir belum tersimpan. Kosongkan ruang lalu simpan lagi.', 'err'); return; }
  toast('Terjadi gangguan. Bila berulang, muat ulang aplikasi atau laporkan.', 'err', { label: 'Laporkan', fn: () => bukaMasukan('bug') });
}

window.addEventListener('error', (e) => tangkapGalat(e.error));
window.addEventListener('unhandledrejection', (e) => tangkapGalat(e.reason));
