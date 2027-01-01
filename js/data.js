// Membaca dan menulis data di perangkat: semua koleksi, setelan, identitas akun, draft survey bentuk lama, dan isian yang ikut Cadangan.
import { lupakanBeta } from './beta-tanda.js';
import { BAHASA, bahasa } from './bahasa.js';
import { db, STORES, waktuUbah } from './db.js';
import { buatIdentitas, perbaikanProfil } from './identitas.js';
import { lupakanSalah } from './pin.js';
import { DEFAULT_SETTINGS, gabungKantor, KANTOR_AWAL, SEED_VERSI } from './seed.js';
import * as sync from './sync.js';
import { byId, KUNCI_PERIKSA, profil, S, umum } from './inti.js';
import { gantiBahasa } from './layar.js';
import { CALC_KEY, loadDraft } from './isian.js';
import { hapusSemuaDraf, LAP_KEY } from './dokumen.js';
import { KUNCI_INGAT } from './tunda.js';
import { catatAktif, KV_WAJIB_PIN } from './layar-pin.js';

export async function loadAll() {
  await pindahkanDraftLama();
  for (const s of STORES) S[s] = umum() && !['kantor', 'draft'].includes(s) ? [] : await db.all(s); // draft survey akun Umum hanya di perangkat
  await pecahDraftLama();
  S.pinBa = (!umum() && await db.kvGet('pinBa')) || null;
  S.bio = (!umum() && await db.kvGet('biometrik')) || null; // sidik jari / Face ID di perangkat ini
  S.kantor = gabungKantor(S.kantor);
  if (!umum()) await terapkanIdentitas();
  S.sounding.sort((a, b) => (b.waktu || '').localeCompare(a.waktu || '') || b.updatedAt - a.updatedAt);
  S.laporan.sort((a, b) => b.updatedAt - a.updatedAt);
  S.pegawai.sort((a, b) => a.nama.localeCompare(b.nama));
  S.perusahaan.sort((a, b) => a.nama.localeCompare(b.nama));
  S.penggunaJasa.sort((a, b) => a.nama.localeCompare(b.nama));
  S.kantor.sort((a, b) => a.kota.localeCompare(b.kota));
  S.tangki.sort((a, b) => a.nomor.localeCompare(b.nomor));
  // identitas bisa datang dari perangkat lain: bila kantornya juga ada, tidak perlu ditanya lagi
  S.wajibData = !umum() && !!(await db.kvGet(KV_WAJIB_DATA));
  if (S.wajibData && S.pegawai.length && !dataKurang()) { S.wajibData = false; await db.kvDel(KV_WAJIB_DATA); }
}

/** Akun baru yang memulihkan cadangan: nama, NIP, dan kantornya tetap harus dipastikan di layar Data Petugas, juga setelah dimuat ulang. */
export const KV_WAJIB_DATA = 'wajibData';

/** Akun Pegawai yang nama & NIP-nya belum terikat, atau kantornya tidak ada. Tanpa jawaban server belum tentu benar: lihat periksaData (sambungan.js). */
export const dataKurang = () => !umum() && !!S.pegawai.length && !(S.identitas && byId(S.kantor, profil()?.kantorId));

/** Nama & NIP pemilik akun selalu mengikuti identitas yang terikat ke emailnya, dari mana pun perubahannya datang. */
async function terapkanIdentitas() {
  S.identitas = (await db.kvGet(KV_IDENTITAS)) || null;
  const rec = perbaikanProfil(S.identitas, S.pegawai);
  if (rec) {
    // sebelum data awal dari server lengkap: tulis lokal saja dengan waktu ubah lama, agar data server yang lebih baru tetap menang
    if (S.akunSiap) await db.put('pegawai', rec); else await db.putLokal('pegawai', { ...rec, _ubah: (rec._ubah || 0) + 1 });
    S.pegawai = await db.all('pegawai');
  }
  if (S.identitas && S.settings.profilId !== S.identitas.id) await saveSettings({ profilId: S.identitas.id });
}

export const KV_IDENTITAS = 'identitas';

/** Ikat nama & NIP petugas ini ke akun. Bila akun sudah punya identitas di server, yang di server yang berlaku. */
export async function kunciIdentitas(p) {
  const ident = buatIdentitas(p);
  let hasil = ident;
  try {
    const server = await sync.daftarkanIdentitas(ident);
    if (server) hasil = { ...server, terkirim: true };
  } catch (e) { console.warn('identitas', e); } // dikirim lagi saat server menjawab (terimaIdentitas)
  await db.kvSet(KV_IDENTITAS, hasil);
  await loadAll();
}

export async function saveSettings(patch) {
  const bersama = Object.keys(patch).some((k) => sync.KUNCI_SETELAN_SINKRON.includes(k));
  S.settings = { ...S.settings, ...patch, ...(bersama ? { _ubahSinkron: waktuUbah(S.settings._ubahSinkron) } : {}) };
  await db.kvSet('settings', S.settings);
  if (bersama) sync.kirimSetelan(S.settings);
}

/** Draft survey (fitur-draft.js): daftar tersimpan di kv, isian yang belum disimpan di localStorage. */
const KV_DRAFT_LAMA = 'draftSurvey';

/** Sebelum v3.27.0 semua draft survey ada di satu kunci kv: dipindahkan sekali ke koleksi 'draft' agar ikut tersinkron. */
async function pindahkanDraftLama() {
  const lama = await db.kvGet(KV_DRAFT_LAMA);
  if (!lama) return;
  for (const d of lama) if (d?.id && !(await db.get('draft', d.id))) await db.put('draft', d);
  await db.kvDel(KV_DRAFT_LAMA);
}

const adaIsi = (k) => Object.entries(k || {}).some(([x, v]) => !['waktu', 'rho'].includes(x) && String(v ?? '').trim());

/** Koleksi 'draft' berisi dua macam: satu kali survei (tunggal: true) dan laporan berat muatan yang memakai dua survei. */
export async function muatDraft() {
  const semua = await db.all('draft');
  S.survei = semua.filter((d) => d.tunggal).sort((a, b) => String(b.awal.waktu).localeCompare(String(a.awal.waktu)) || b.dibuat - a.dibuat);
  S.draft = semua.filter((d) => !d.tunggal);
}

/**
 * Sebelum v4 kondisi awal dan akhir diisi dalam satu rekaman. Rekamannya tetap menjadi laporan (kode ceknya tidak berubah), dan isinya
 * disalin menjadi dua survei. Rekaman yang baru terisi satu kondisi menjadi survei itu sendiri. Aman diulang: id surveinya selalu sama.
 */
export async function pecahDraftLama() {
  let sisa = null;
  try { sisa = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); } catch { /* abaikan */ }
  if (sisa?.kapal && !sisa.tunggal) { // isian lama yang belum disimpan
    if ((adaIsi(sisa.awal) || adaIsi(sisa.akhir)) && !(await db.get('draft', sisa.id))) await db.put('draft', sisa);
    localStorage.removeItem(KUNCI_DRAF_SURVEI);
  }
  await muatDraft();
  if (umum() || (sync.aktif() && !S.akunSiap)) return; // data server yang lebih baru belum datang
  const lama = S.draft.filter((d) => !d.awalId && d.kapal && d.awal && d.akhir);
  if (!lama.length) return;
  for (const d of lama) {
    const { verifikasi, verifikasiLama, _ubah, ...isi } = d;
    const survei = (kondisi, id) => ({ ...isi, id, tunggal: true, kondisi, awal: { ...d[kondisi] }, akhir: { waktu: '' } });
    const ada = ['awal', 'akhir'].filter((g) => adaIsi(d[g]));
    if (ada.length < 2 && !verifikasi) await db.put('draft', survei(ada[0] || 'awal', d.id));
    else {
      for (const g of ada) if (!(await db.get('draft', `${d.id}-${g}`))) await db.put('draft', survei(g, `${d.id}-${g}`));
      await db.put('draft', { ...d, awalId: `${d.id}-awal`, akhirId: `${d.id}-akhir` });
    }
  }
  await muatDraft();
}

/** Isian kalkulator Draft Survey yang benar-benar akan hilang: bukan formulir kosong, salinan data kapal, atau survei tersimpan yang tidak diubah. */
export function isianBelumDisimpan(sisa, semua) {
  if (!sisa?.kapal) return false;
  const teks = (v) => String(v ?? '').trim();
  const sama = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].every((k) => teks(a?.[k]) === teks(b?.[k]));
  const asli = semua.find((d) => d.id === sisa.id);
  const ombak = (d) => JSON.stringify(d.ombak || {}); // bacaan ombak yang belum dipakai juga hasil kerja petugas
  if (asli) return !(sama(asli.kapal, sisa.kapal) && ombak(asli) === ombak(sisa) && sama(asli.awal, sisa.awal) && sama(asli.akhir, sisa.akhir)
    && ['namaKapal', 'barang', 'perusahaan', 'lokasi', 'wakil', 'catatan', 'kondisi', 'tz'].every((k) => teks(asli[k]) === teks(sisa[k])));
  if (ombak(sisa) !== '{}' || [sisa.awal, sisa.akhir].some((g) => Object.values(g || {}).some(teks))) return true;
  // hanya data kapal: ditanyakan bila diketik sendiri, tidak bila sama dengan kapal atau survei yang sudah tersimpan
  const kapal = Object.entries(sisa.kapal).filter(([k, v]) => teks(v) && !(k === 'rhoTabel' && teks(v) === '1,025'));
  return kapal.length > 0 && ![...(S.kapal || []), ...semua.map((d) => d.kapal)].some((x) => x && kapal.every(([k, v]) => teks(x[k]) === teks(v)));
}

/** Draft survey hanya ada di perangkat ini: tanpa akun, akun Umum, atau aturan server belum mengizinkannya. */
export const draftLokal = () => !sync.aktif() || umum() || sync.draftDitolak();
export const catatanDraft = () => (draftLokal()
  ? '<p class="tiny muted ds-simpan">Draft survey tersimpan di perangkat ini saja dan hilang bila Anda keluar dari akun. Cetak PDF-nya atau buat Cadangan Data dulu.</p>'
  : '');
export const KUNCI_DRAF_SURVEI = 'drafSurvei';
export const cariSounding = (id) => byId(S.sounding, id) || S.lap?._arsip?.[id] || null;

/** Ganti semua: isian lokal ikut diganti. Gabung: hanya mengisi yang belum ada di perangkat ini. */
export async function pulihkanTambahan(json, ganti) {
  const lokal = json?.lokal && typeof json.lokal === 'object' ? json.lokal : {};
  const boleh = (k) => [CALC_KEY, LAP_KEY, KUNCI_PERIKSA, 'installTutup'].includes(k) || /^latihanTerbaik(-[a-z]+)?$/.test(k) || /^draf(Master:\w+|Contoh):[\w-]+$/.test(k);
  for (const [k, v] of Object.entries(lokal)) {
    if (!boleh(k) || typeof v !== 'string') continue;
    if (/^latihanTerbaik/.test(k)) { if (+v > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, v); continue; } // nilai terbaik: ambil yang tertinggi
    if (ganti || localStorage.getItem(k) === null) try { localStorage.setItem(k, v); } catch { /* penuh */ }
  }
  if (lokal[CALC_KEY] && ganti) S.calc = loadDraft() || S.calc;
  if (ganti && BAHASA.some(([b]) => b === json.bahasa) && json.bahasa !== bahasa()) await gantiBahasa(json.bahasa);
}

export const samaSeed = (r) => {
  const a = KANTOR_AWAL.find((x) => x.id === r.id);
  return a && Object.keys(a).every((k) => a[k] === r[k]);
};

/** Rekaman lokal dari sebelum login diberi _ubah agar ikut terkirim ke akun (kecuali kantor bawaan). */
export async function adopsiDataLokal() {
  for (const s of STORES) {
    for (const r of await db.all(s)) {
      if (r._ubah) continue;
      if (s === 'kantor' && samaSeed(r)) continue;
      await db.putLokal(s, { ...r, _ubah: r.updatedAt || 1 });
    }
  }
  // setelan lama dianggap paling tua: bila akun sudah punya setelan di cloud, setelan cloud yang dipakai
  if (!S.settings._ubahSinkron && S.settings.profilId) await db.kvSet('settings', (S.settings = { ...S.settings, _ubahSinkron: 1 }));
}

/**
 * Setelan kunci di perangkat ini (sidik jari / Face ID dan Kunci otomatis) diingat per akun saat keluar, lalu dipasang lagi bila akun
 * yang sama masuk. Isinya hanya kunci publik dan lama kunci; PIN tidak ikut dan datang lagi dari server.
 */
export const KV_KUNCI_AKUN = 'kunciAkun'; // { uid, bio, kunciApp }

async function ingatKunci() {
  const uid = S.akun?.uid || await db.kvGet('akunUid');
  const bio = (await db.kvGet('biometrik')) || null;
  const kunciApp = S.settings.kunciApp || 0;
  if (uid && (bio || kunciApp)) await db.kvSet(KV_KUNCI_AKUN, { uid, bio, kunciApp });
}

export async function pulihkanKunci(uid) {
  const x = await db.kvGet(KV_KUNCI_AKUN);
  if (x?.uid !== uid) return;
  if (x.bio && !(await db.kvGet('biometrik'))) await db.kvSet('biometrik', x.bio);
  if (x.kunciApp && !S.settings.kunciApp) await saveSettings({ kunciApp: x.kunciApp });
  await db.kvDel(KV_KUNCI_AKUN); // dipakai sekali: setelan yang dimatikan sesudah ini tidak menyala lagi sendiri
  catatAktif(); // baru saja memasukkan password: jangan langsung terkunci
}

export async function hapusDataLokal() {
  await ingatKunci();
  for (const s of STORES) await db.clear(s);
  localStorage.removeItem(CALC_KEY);
  localStorage.removeItem(KUNCI_PERIKSA);
  localStorage.removeItem(KUNCI_DRAF_SURVEI);
  await db.kvDel(KV_DRAFT_LAMA);
  lupakanBeta();
  sync.kosongkanCatatan();
  localStorage.removeItem(KUNCI_INGAT);
  await db.kvDel('pinBa');
  await db.kvDel(KV_IDENTITAS);
  S.identitasDicek = false;
  await db.kvDel('biometrik');
  S.bio = null;
  await db.kvDel(KV_WAJIB_PIN);
  await db.kvDel(KV_WAJIB_DATA);
  S.wajibData = false;
  lupakanSalah();
  await db.kvDel('bagiAktif');
  await db.kvDel('tunda');
  await db.kvDel('tundaNotif');
  hapusSemuaDraf();
  S.settings = { ...DEFAULT_SETTINGS, seedVersi: SEED_VERSI, theme: S.settings.theme, panduanDilihat: S.settings.panduanDilihat, kalkRingkas: S.settings.kalkRingkas, kalkRingkasLaptop: S.settings.kalkRingkasLaptop, kalkPolos: S.settings.kalkPolos };
  await db.kvSet('settings', S.settings);
  await db.isiLokal('kantor', KANTOR_AWAL);
  await loadAll();
}
