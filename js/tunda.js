// Data yang belum sinkron: tanda di kartu, pengingat 1, 3, dan 7 hari, notifikasi, dan ajakan pindah alamat.
import { cekPindah } from './alamat.js';
import { db } from './db.js';
import * as sync from './sync.js';
import { debounce, nowLocalIso, tglPanjang, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { $, $$, byId, S } from './inti.js';
import { draftLokal } from './data.js';
import { bukaAjakanPindah, bukaRincianTunda } from './muat.js';
import { saklar, toast } from './lembar.js';
import { nomorTertunda, prosesServer } from './dokumen.js';
import { cobaSambungLagi } from './sambungan.js';

const HARI_MS = 864e5;
export const KUNCI_INGAT = 'ingatTunda'; // { id: tingkat terakhir yang sudah diingatkan }
const tingkatTunda = (t) => { const h = (Date.now() - t) / HARI_MS; return h >= 7 ? 7 : h >= 3 ? 3 : h >= 1 ? 1 : 0; };

/** Sounding/draft survey/laporan yang belum sampai ke server, dan laporan yang belum mendapat nomor BA: [{ id, t, label, nomor }]. */
export function dataTertunda() {
  if (!sync.aktif()) return [];
  const m = new Map();
  const cari = (store, id) => byId(S[store], id) || (store === 'draft' && byId(S.survei, id));
  for (const { store, id, t } of sync.belumTerkirim()) if (cari(store, id) && !(store === 'draft' && draftLokal())) m.set(id, { id, t, store });
  for (const r of S.laporan.filter(nomorTertunda)) m.set(r.id, { id: r.id, store: 'laporan', nomor: true, t: Math.min(m.get(r.id)?.t || Infinity, r.createdAt || r.updatedAt || Date.now()) });
  return [...m.values()].sort((a, b) => a.t - b.t).map((x) => {
    const r = cari(x.store, x.id);
    return { ...x, label: x.store === 'laporan'
      ? `${r.noBaPfp || `Laporan BA ${r.produk}`} · ${tglPanjang(r.tglBaPfp)}`
      : x.store === 'draft'
      ? `Draft survey ${r.namaKapal || '-'} · ${waktuPendek(r.akhir?.waktu || r.awal?.waktu, r.tz)}`
      : `Sounding tangki ${r.noTangki} · ${waktuPendek(r.waktu, r.tz)}` };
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

/** Kartu di tab Laporan yang datanya belum sampai ke server: diwarnai dan diberi tanda. */
export function tandaiTunda(semua = dataTertunda()) {
  const ids = new Set(semua.filter((x) => !x.nomor || sync.belumTerkirim().some((b) => b.id === x.id)).map((x) => x.id));
  const nomor = new Set(semua.filter((x) => x.nomor).map((x) => x.id));
  for (const el of $$('#list :is(.item, .dt-baris)[data-id]')) {
    const id = el.dataset.id;
    const tunda = ids.has(id) || nomor.has(id);
    el.classList.toggle('tunda', tunda);
    const t = $('.tunda-tanda', el);
    t.hidden = !tunda;
    if (tunda) $('span', t).textContent = ids.has(id) ? 'Belum sinkron ke server' : 'Belum sinkron: menunggu nomor BA dari server';
  }
}

export function renderPengingat() {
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
    <p>${teksTunda(list)}. ${S.aturanLama
      ? 'Aturan database di Firebase perlu diperbarui oleh admin.'
      : navigator.onLine
      ? 'Biarkan aplikasi terbuka sampai semua terkirim.'
      : 'Sambungkan internet agar data terkirim dan nomor BA terbit.'}</p>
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

export async function sinkronkanSekarang() {
  if (sedangSinkron) return;
  sedangSinkron = true;
  for (const b of $$('[data-sinkron]')) { b.disabled = true; b.textContent = 'Menyinkronkan…'; }
  try { await sinkronkanInti(); } finally { sedangSinkron = false; renderPengingat(); }
}

async function sinkronkanInti() {
  if (!navigator.onLine) { toast('Perangkat masih offline. Sambungkan internet dulu.', 'err'); return; }
  if (!sync.siap()) { location.reload(); return; } // aplikasi dibuka saat offline: muat ulang agar tersambung ke server
  toast('Menyinkronkan…');
  if (!(await cobaSambungLagi())) { toast(S.sebabTanpaServer, 'err'); return; }
  await prosesServer();
  await new Promise((res) => setTimeout(res, 2500));
  renderPengingat();
  const sisa = dataTertunda();
  toast(sisa.length ? `Masih tertunda: ${teksTunda(sisa)}` : 'Semua data sudah sinkron', sisa.length ? 'err' : 'ok');
}

/** Saat aplikasi dibuka: ingatkan sekali untuk setiap tingkat (1, 3, 7 hari) per data. */
export function munculkanPengingat() {
  if (!S.pegawai.length || S.view || $('#sheet-root').children.length) return;
  let sudah = {};
  try { sudah = JSON.parse(localStorage.getItem(KUNCI_INGAT)) || {}; } catch { /* abaikan */ }
  const list = dataTertunda().filter((x) => tingkatTunda(x.t));
  const baru = list.some((x) => tingkatTunda(x.t) > (sudah[x.id] || 0));
  localStorage.setItem(KUNCI_INGAT, JSON.stringify(Object.fromEntries(list.map((x) => [x.id, tingkatTunda(x.t)]))));
  if (baru) bukaRincianTunda(`Belum Sinkron ${Math.floor((Date.now() - list[0].t) / HARI_MS)} Hari`);
}

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.tab) setTimeout(munculkanPengingat, 8000); });
const KUNCI_PINDAH = 'pindahDiingatkan'; // tanggal terakhir ajakan pindah alamat ditampilkan

/** Alamat aplikasi berganti (alamat.json): ajak pindah sekali sehari, tanpa menutupi lembar atau isian yang sedang dibuka. */
export async function ajakPindah(aturan) {
  aturan ||= await cekPindah();
  const hari = nowLocalIso().slice(0, 10);
  if (!aturan || S.view || document.activeElement?.matches('input, textarea, select') || $('#sheet-root').children.length || localStorage.getItem(KUNCI_PINDAH) === hari) return;
  localStorage.setItem(KUNCI_PINDAH, hari);
  bukaAjakanPindah(aturan, !!S.akun || S.pegawai.length > 0);
}

setTimeout(ajakPindah, 5000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(ajakPindah, 5000); });

/** Notifikasi sistem. Pemeriksaan berkala saat aplikasi tertutup hanya didukung Chrome Android pada aplikasi terpasang. */
/** Dimatikan dari Setelan: izin browser tetap ada, tetapi aplikasi & service worker tidak mengirim notifikasi. */
export const KV_NOTIF_MATI = 'notifMati';

export async function aktifkanNotif() {
  if (!('Notification' in window)) { toast('Perangkat ini tidak mendukung notifikasi', 'err'); return; }
  if ((await Notification.requestPermission()) !== 'granted') { toast('Izin notifikasi ditolak. Ubah di pengaturan browser bila diperlukan.', 'err'); return; }
  await db.kvDel(KV_NOTIF_MATI);
  S.notifMati = false;
  await daftarkanCekBerkala();
  toast('Notifikasi pengingat aktif', 'ok');
}

export async function daftarkanCekBerkala() {
  try {
    const reg = await navigator.serviceWorker?.ready;
    await reg?.periodicSync?.register('cek-tunda', { minInterval: 12 * 36e5 });
  } catch { /* tidak didukung / belum terpasang: pengingat tetap muncul saat aplikasi dibuka */ }
}

export async function hentikanCekBerkala() {
  try { await (await navigator.serviceWorker?.ready)?.periodicSync?.unregister('cek-tunda'); } catch { /* tidak didukung */ }
}

export function htmlNotif() {
  if (!('Notification' in window)) return '';
  const st = Notification.permission;
  const ket = 'Diingatkan bila ada data yang belum sinkron selama 1, 3, dan 7 hari.';
  if (st === 'granted') return saklar('swNotif', 'lonceng', 'Notifikasi pengingat', ket, !S.notifMati);
  if (st === 'denied') return '<div class="saklar"><i>' + I.lonceng
    + '</i><span class="sk-isi"><b>Notifikasi pengingat</b><small>Notifikasi diblokir di browser. Pengingat tetap tampil saat aplikasi dibuka.</small></span></div>';
  return `<button type="button" class="baris-tombol" id="btnNotif"><i>${I.lonceng}</i><span>Aktifkan notifikasi pengingat<small>${ket}</small></span>${I.chevron}</button>`;
}
