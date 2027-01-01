// Sambungan ke server: memulai sinkronisasi, menerima setelan, PIN, dan identitas, server yang menolak, dan lencana Online.
import { tr } from './bahasa.js';
import { db } from './db.js';
import { isIOS } from './pasang.js';
import { lupakanSalah } from './pin.js';
import { DEFAULT_SETTINGS } from './seed.js';
import * as sync from './sync.js';
import { cekNip, debounce, esc, nipSpasi } from './util.js';
import { I } from './ikon.js';
import { $, byId, inisial, kalkAwal, profil, S, terkunci, umum } from './inti.js';
import { draftLokal, kunciIdentitas, KV_IDENTITAS, loadAll } from './data.js';
import { fitur, formMaster, gambarUlangDaftar, renderData, renderDitolak, renderSetelan } from './muat.js';
import { sheet, toast } from './lembar.js';
import { go, renderMemuat } from './layar.js';
import { saveDraft } from './isian.js';
import { prosesServer } from './dokumen.js';
import { renderPengingat } from './tunda.js';
import { perluPin } from './layar-pin.js';
import { bukaAkun, dikeluarkan, lanjutApp, lanjutMasuk } from './sesi.js';

async function terimaSetelan(remote, u, dariServer) {
  const lokalU = S.settings._ubahSinkron || 0;
  if (remote && u > lokalU) {
    // nomor urut BA digabung (ambil yang terbesar) agar tidak dobel antarperangkat
    const counters = { ...(S.settings.counters || {}) };
    for (const [k, v] of Object.entries(remote.counters || {})) counters[k] = Math.max(counters[k] || 0, v || 0);
    S.settings = { ...S.settings, ...remote, counters, opts: { ...DEFAULT_SETTINGS.opts, ...(remote.opts || {}) }, _ubahSinkron: u };
    await db.kvSet('settings', S.settings);
    terapkanRemote();
  } else if (dariServer && lokalU > u && S.settings.profilId && S.setelanUlang !== lokalU) {
    S.setelanUlang = lokalU; // sekali per sambungan: server yang menolak atau belum melihatnya tidak dikirimi terus-menerus
    sync.kirimSetelan(S.settings);
  }
}

/** PIN dari akun: yang terakhir diganti yang berlaku di semua perangkat. */
export async function terimaPin(remote, dariServer) {
  if (dariServer) S.pinDicek = true;
  const lokal = await db.kvGet('pinBa');
  if (remote && remote.u > (lokal?.u || 0)) {
    await db.kvSet('pinBa', remote);
    S.pinBa = remote;
    lupakanSalah();
    terapkanRemote();
  } else if (dariServer && lokal && lokal.u > (remote?.u || 0) && S.pinUlang !== lokal.u) { S.pinUlang = lokal.u; sync.kirimPin(lokal); }
}

/** Identitas (nama & NIP) dari akun. Yang di server selalu menang; yang belum sampai ke server dikirim. */
export async function terimaIdentitas(remote, dariServer) {
  if (dariServer) S.identitasDicek = true;
  const lokal = await db.kvGet(KV_IDENTITAS);
  if (remote) {
    if (lokal?.terkirim && ['id', 'nama', 'nip'].every((k) => lokal[k] === remote[k])) return;
    await db.kvSet(KV_IDENTITAS, { ...remote, terkirim: true });
    terapkanRemote();
  } else if (dariServer && lokal?.terkirim) { // dihapus admin untuk perbaikan: tanyakan ulang
    if (await sync.adaIdentitas().catch(() => true)) return; // jawaban pendengar bisa keliru: pastikan dulu, supaya tidak ditanya tanpa perlu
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
export function tanyaIdentitas() {
  clearTimeout(tanyaIdentitas.jeda);
  if (S.identitas || !S.pegawai.length || S.sedangKeluar || S.akunDitolak) return;
  if ((S.akun && !S.identitasDicek) || S.diOnboarding || S.diWajibPin || sync.lihatKodeAwal() || S.view || terkunci() || $('#sheet-root').children.length) {
    tanyaIdentitas.jeda = setTimeout(tanyaIdentitas, 3000);
    return;
  }
  const awal = profil().id;
  sheet({
    title: 'Pastikan Identitas Anda',
    body: `<p class="j-0-0-10 small">Pilih data diri Anda sendiri. Setelah dikunci, nama dan NIP terikat ke akun${S.akun?.email
      ? ` <b>${esc(S.akun.email)}</b>`
      : ' ini'} dan tidak bisa diubah. Petugas lain tetap bisa dipilih saat membuat laporan.</p>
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
    tanganiDitolak().catch((err) => { console.warn('ditolak', err); renderDitolak(); });
  }
}

/**
 * Server menolak. Bila penyebabnya tanda App Check tidak didapat (reCAPTCHA diblokir), aplikasi tetap dipakai dengan data di
 * perangkat dan sinkronisasi dicoba lagi berkala. Sebab lain: sesi dikeluarkan, atau layar "Akses ditolak server".
 */
async function tanganiDitolak() {
  const tanda = await sync.tandaAppCheck();
  if (S.sedangKeluar) return;
  if (tanda === 'gagal') {
    if (!umum() && !(await db.all('pegawai')).length) { renderDitolak('tanda'); return; } // login pertama: belum ada data untuk dipakai
    await bukaTanpaServer();
    updateStatusSinkron();
    toast('Data di perangkat tetap bisa dipakai. Sinkronisasi menunggu karena pemeriksaan reCAPTCHA gagal; coba jaringan lain.', 'err');
    return;
  }
  // tandanya baru didapat setelah permintaan pertama ditolak: ulangi sekali
  if (tanda === 'ada' && Date.now() - (S.ulangTanda || 0) > 60000) {
    S.ulangTanda = Date.now();
    S.giliranMasuk++;
    S.akunDitolak = false;
    if (await mulaiSinkron() && !S.akunDitolak && !S.tanpaServer) await bukaAkun();
    return;
  }
  const dicabut = await sync.sesiDicabut().catch(() => false);
  if (S.sedangKeluar) return;
  if (dicabut) dikeluarkan(); else renderDitolak();
}

/** Buka data di perangkat tanpa server; sambungannya dicoba lagi berkala. */
async function bukaTanpaServer(sebab = TEKS_TANPA_SERVER) {
  S.sebabTanpaServer = sebab;
  S.akunDitolak = false;
  S.tanpaServer = true;
  sync.tanpaServer();
  clearInterval(tanganiDitolak.ulang);
  tanganiDitolak.ulang = setInterval(() => { if (!document.hidden) cobaSambungLagi(); }, 90000);
  await bukaAkun();
}

let sedangSambung = null;

/** Selama S.tanpaServer: coba dapatkan tanda App Check lagi, lalu lanjutkan sinkronisasi. Resolve true bila tersambung. */
export function cobaSambungLagi() {
  if (!S.tanpaServer) return Promise.resolve(true);
  sedangSambung ||= (async () => {
    if (!navigator.onLine || S.sedangKeluar || await sync.tandaAppCheck({ segera: true }) !== 'ada') return false;
    clearInterval(tanganiDitolak.ulang);
    S.tanpaServer = false;
    S.ulangTanda = Date.now();
    if (!(await mulaiSinkron()) || S.tanpaServer || S.akunDitolak) return false;
    updateStatusSinkron();
    terapkanRemote();
    toast('Tersambung lagi ke server. Data disinkronkan.', 'ok');
    setTimeout(prosesServer, 1500);
    return true;
  })().catch((e) => { console.warn('sambung lagi', e); return false; }).finally(() => { sedangSambung = null; });
  return sedangSambung;
}

window.addEventListener('online', () => setTimeout(cobaSambungLagi, 1500));
const TEKS_TANPA_SERVER =
  'Belum tersinkron: pemeriksaan reCAPTCHA gagal. Data tersimpan di perangkat dan dikirim otomatis setelah berhasil. Coba jaringan lain atau matikan pemblokir iklan, lalu buka ulang aplikasi.';
const TEKS_BELUM_TERSAMBUNG = 'Belum tersambung ke server. Data tersimpan di perangkat dan dikirim otomatis setelah tersambung.';

/** Lencana Online/Offline di bilah atas (semua halaman). Saat online dan ada perubahan menunggu: "Mengirim". */
function updateLencanaNet() {
  const b = $('#netStatus');
  if (!b) return;
  const online = navigator.onLine;
  const tunda = S.akun?.uid && sync.aktif() ? sync.statusSinkron().tertunda : 0;
  const kls = !online ? 'off' : tunda || S.tanpaServer ? 'busy' : 'ok';
  const teks = !online ? 'Offline' : S.tanpaServer ? 'Tertahan' : tunda ? 'Mengirim' : 'Online';
  // bentuk ikonnya ikut berubah, jadi artinya tidak bergantung pada warna: awan centang, awan panah, awan seru, sinyal dicoret
  const ikon = !online ? I.luring : S.tanpaServer ? I.awan : tunda ? I.awanKirim : I.awanCek;
  b.hidden = false;
  b.className = 'net-st ' + kls;
  b.innerHTML = `${ikon}<span class="net-teks">${tr(teks)}</span>`;
  b.title = !online ? tr('Offline. Data tersimpan di perangkat dan dikirim otomatis saat online.')
    : S.tanpaServer ? tr(S.sebabTanpaServer) : tunda ? tr('Online. Sedang mengirim perubahan ke server.')
      : S.akun?.uid && sync.aktif() && !umum() && !((S.draft?.length || S.survei?.length) && draftLokal())
        ? tr('Online. Semua data sudah tersimpan di server.')
        : tr('Online. Tersambung ke internet.');
  b.setAttribute('aria-label', b.title);
}

// unduhan peraturan (js/peraturan.js): browser HP sering diam saja, jadi beri tahu di mana berkasnya
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[data-unduh]');
  if (!a) return;
  if (!navigator.onLine) { e.preventDefault(); toast('Mengunduh butuh internet.', 'err'); return; }
  toast(isIOS ? 'Berkas dibuka. Ketuk Bagikan, lalu Simpan ke File.' : `Mengunduh ${a.dataset.unduh}. Berkasnya ada di folder Unduhan (Download).`, 'ok');
});

window.addEventListener('online', updateLencanaNet);
window.addEventListener('offline', updateLencanaNet);
document.addEventListener('DOMContentLoaded', updateLencanaNet);
updateLencanaNet();
$('#netStatus')?.addEventListener('click', (e) => { toast(e.currentTarget.title, navigator.onLine ? '' : 'err'); cobaSambungLagi(); });

export function updateStatusSinkron() {
  updateLencanaNet();
  renderPengingat();
  const el = $('#syncStatus');
  if (!el) return;
  const st = sync.statusSinkron();
  el.className = 'sync-st ' + (!st.online ? 'off' : st.tertunda ? 'busy' : 'ok');
  el.textContent = !st.online ? 'Offline' : st.tertunda ? 'Mengirim…' : 'Tersinkron';
  if (S.tanpaServer && st.online) { el.className = 'sync-st busy'; el.textContent = 'Tertahan'; }
  // rincian hanya bila ada yang perlu diketahui; keadaan normal cukup lencana di sebelah judul
  const rinci = $('#syncRinci');
  if (!rinci) return;
  rinci.classList.toggle('hidden', st.online && !st.tertunda && !S.tanpaServer);
  if (S.tanpaServer && st.online) { rinci.textContent = S.sebabTanpaServer; return; }
  rinci.textContent = st.tertunda ? (st.online ? `${st.tertunda} perubahan sedang dikirim ke cloud.` : `${st.tertunda} perubahan menunggu koneksi.`)
    : st.online ? '' : 'Perubahan akan dikirim saat online.';
}

export const terapkanRemote = debounce(async () => {
  await loadAll();
  if (!S.akunSiap || S.akunDitolak) return;
  if ($('#sheet-root').children.length || S.view) { S.gambarNanti = true; gambarUlangDaftar(); return; }
  if (S.diWajibPin) { if (!(await perluPin())) lanjutApp(); return; }
  if (S.diOnboarding && S.wajibData) return; // isiannya tidak dibuang
  if (S.diOnboarding && S.pegawai.length) { S.diOnboarding = false; go(kalkAwal()); return; }
  if (S.tab === 'data') renderData();
  else if (S.tab === 'setelan') renderSetelan();
}, 400);

/** Resolve false bila kunci data akun ini belum terbuka di perangkat ini: layarnya ditampilkan dan sinkronisasi belum berjalan. */
export async function mulaiSinkron() {
  const st = await sync.siapkanKunci({ lama: S.akunLama });
  if (S.sedangKeluar) return false;
  // belum pasti ke server, tetapi perangkat ini sudah berisi data akunnya: tetap bisa dipakai, pengirimannya menunggu
  if (st === 'gagal' && S.akunLama && (await db.all('pegawai')).length) { await bukaTanpaServer(TEKS_BELUM_TERSAMBUNG); return false; }
  if (st !== 'siap' && st !== 'polos') {
    (await fitur('kunci')).renderKunci(st, async () => {
      if (!S.akunSiap) { renderMemuat('Menyinkronkan data…'); await lanjutMasuk(); return; }
      // aplikasinya sudah terbuka sebelum layar ini: muat ulang untuk kembali ke sana, kecuali layar kunci lain sudah tampil
      const siap = await mulaiSinkron();
      if (siap && sync.lihatKodeAwal()) (await fitur('kunci')).renderKodeAwal(() => location.reload());
      else if (siap || S.tanpaServer) location.reload();
    });
    return false;
  }
  await dengarkanServer();
  return true;
}

const dengarkanServer = () => { S.setelanUlang = S.pinUlang = 0; return sync.mulai(S.akun.uid, {
  terapkan: terapkanRemote, setelan: terimaSetelan, pin: terimaPin, identitas: terimaIdentitas, dicabut: dikeluarkan,
  kunciBeda: async () => { await sync.tandaiTerkunci(); location.reload(); }, galat: galatSinkron, status: updateStatusSinkron,
}); };
