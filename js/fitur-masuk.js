// Dimuat saat dibutuhkan (lihat fitur() di muat.js) agar pembukaan awal lebih ringan.
import * as sync from './sync.js';
import { GOLONGAN, cekNip, esc, namaCase, nipSpasi, pangkatDari, titleCase, uid } from './util.js';
import { db } from './db.js';
import { gambarMasuk } from './gambar-masuk.js';
import { DEFAULT_SETTINGS } from './seed.js';
import { BAHASA, bahasa } from './bahasa.js';
import { cekPassword } from './sandi.js';
import { RINGKASAN_WAJIB } from './kebijakan-versi.js';
import { aturPil } from './gerak.js';
import { I } from './ikon.js';
import { $, $$, byId, kalkAwal, kurangiGerak, main, profil, S, tzDefault } from './inti.js';
import { dataKurang, kunciIdentitas, KV_WAJIB_DATA, loadAll, pulihkanTambahan, saveSettings } from './data.js';
import { fitur, formResetPassword } from './muat.js';
import { confirmBox, opt, sheet, toast } from './lembar.js';
import { htmlPilihKantor } from './pilihan.js';
import { applyTheme, gantiBahasa, go, KODE_BAHASA, pilihSeg, pramuatBahasa, sembunyikanNavigasi, setTopbar } from './layar.js';
import { ambilForm, saveDraft } from './isian.js';
import { JABATAN_SARAN } from './dokumen.js';
import { htmlSyarat, KUNCI_WAJIB, KV_WAJIB_PIN, pasangMata, pasangSyarat } from './layar-pin.js';
import { batalSetujuDaftar, bukaKebijakan, setujuTerakhir, sudahCentangDaftar, tandaiSetuju, tandaiSetujuDaftar } from './setuju.js';
import { tanyaIdentitas } from './sambungan.js';
import { bukaKiriman, keluarAkun, KV_PESAN_SESI, lanjutAkun, lanjutApp } from './sesi.js';
import { APP_VERSION } from './app.js';
import { bisaPasang, isInApp, isIOS, isStandalone, pasangHandlerInstall, slotInstall } from './pasang.js';

// ------------------------------------------------------------------ hapus akun
/** Hapus akun: ketik ulang email, konfirmasi password (akun Google: pilih ulang akunnya), lalu PIN atau biometrik perangkat. */
// ================================================================== ONBOARDING
/** ketikan: isian yang sudah diketik di layar akun baru sebelum data akunnya datang. */
export function renderOnboarding(ketikan = {}) {
  S.diOnboarding = true;
  const pulih = S.wajibData; // cadangan baru dipulihkan
  const akunLama = !pulih && dataKurang(); // sudah punya data kerja: hanya data petugasnya yang dilengkapi
  const ikat = S.identitas; // nama & NIP sudah terikat: tinggal kantornya
  const lama = ((pulih || akunLama) && byId(S.pegawai, S.settings.profilId)) || (akunLama && S.pegawai.length === 1 && S.pegawai[0]) || {};
  const isi = { ...lama, ...Object.fromEntries(['nama', 'nip', 'jabatan', 'kantorId'].filter((k) => ketikan[k]).map((k) => [k, ketikan[k]])) };
  const gol = GOLONGAN.includes(lama.gol) ? lama.gol : 'III/a';
  sembunyikanNavigasi();
  setTopbar(akunLama ? 'Data Petugas' : 'Selamat datang', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt="">${!akunLama && sync.aktif() && S.pinBa ? '<span class="langkah-ke">Langkah 2 dari 2</span>' : ''}${akunLama ? `<h2>Lengkapi Data Anda</h2>
      <p>Cukup sekali untuk setiap akun Pegawai. Data lain di akun ini tidak berubah.</p></div>` : `<h2>Selamat Datang</h2>
      <p>Hitung muatan barang curah dari sounding tangki atau draft survey, lalu terbitkan laporan dan BA-nya, juga tanpa internet.</p></div>`}
    <div class="j-a16 card">
      ${akunLama ? '' : '<div class="card-title"><h2>Data Petugas (Profil Anda)</h2></div>'}
      <form id="fOn"${akunLama ? ' data-lama="1"' : ''} class="grid" autocomplete="off" novalidate>
        ${pulih ? `<div class="alert info">${I.info}<span>Data cadangan sudah dipulihkan. Periksa dan lengkapi data Anda untuk melanjutkan.</span></div>` : ''}
        <div class="field"><label for="onNama">Nama Lengkap *</label><input class="input" id="onNama" name="nama" value="${esc(ikat?.nama || isi.nama || '')}"${ikat ? ' readonly' : ''} placeholder="Cth: Adam Malik" autocomplete="name"><span class="err-text" id="namaErr" role="alert"></span></div>
        <div class="field"><label for="onNip">NIP (18 digit) *</label><input class="input num" id="onNip" name="nip" inputmode="numeric" maxlength="21"
          value="${esc(ikat?.nip || isi.nip || '')}"${ikat ? ' readonly' : ''} placeholder="199001012010011001"><span class="err-text" id="nipErr" role="alert"></span>
          <span class="hint">Nama dan NIP tidak bisa diubah setelah disimpan.</span></div>
        <div class="grid g2">
          <div class="field"><label for="onGol">Golongan *</label><select class="input" id="onGol" name="gol">${GOLONGAN.map((g) => opt(g, g, gol)).join('')}</select></div>
          <div class="field"><label for="pangkatOn">Pangkat</label><input class="input" id="pangkatOn" readonly value="${esc(pangkatDari(gol))}"></div>
        </div>
        <div class="field"><label for="onJabatan">Jabatan *</label><input class="input" id="onJabatan" name="jabatan" list="dlJab" value="${esc(isi.jabatan || '')}" placeholder="Cth: Pemeriksa Bea dan Cukai">
          <datalist id="dlJab">${JABATAN_SARAN.map((x) => `<option value="${esc(x)}">`).join('')}</datalist><span class="err-text" id="jabatanErr" role="alert"></span></div>
        <div class="field"><span class="label">Kantor *</span>${htmlPilihKantor(isi.kantorId || '')}<span class="err-text" id="kantorIdErr" role="alert"></span></div>
        <button class="btn block" type="submit">${akunLama ? 'Simpan dan Lanjutkan' : 'Mulai Menggunakan'}</button>
        ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="onKeluar">Keluar / ganti akun</button>' : ''}
      </form>
    </div>
    ${akunLama ? '' : `<p class="rata-tengah tiny muted">Punya file cadangan? <label for="fileOn" class="label-tautan">Pulihkan dari cadangan</label></p>
    <input type="file" id="fileOn" accept="application/json,.json,application/zip,.zip" class="hidden">`}`; // memulihkan mengganti semua data: tidak ditawarkan ke akun yang sudah berisi
  slotInstall();
  $('#onKeluar')?.addEventListener('click', () => keluarAkun());
  const f = $('#fOn');
  f.gol.onchange = () => { $('#pangkatOn').value = pangkatDari(f.gol.value); };
  const kotak = (k) => (k === 'kantorId' ? $('[data-kantor]', f) : f[k]);
  const tandai = (k, pesan) => { $(`#${k}Err`).textContent = pesan; kotak(k).classList.toggle('invalid', !!pesan); };
  for (const k of ['nama', 'jabatan', 'kantorId']) f[k].addEventListener('input', () => tandai(k, ''));
  f.nip.oninput = () => { const n = f.nip.value.replace(/\D/g, ''); tandai('nip', n.length >= 18 ? cekNip(n) : ''); };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = ambilForm(f);
    v.nip = v.nip.replace(/\D/g, '');
    const salah = { nama: v.nama ? '' : 'Nama wajib diisi', nip: ikat ? '' : cekNip(v.nip), jabatan: v.jabatan ? '' : 'Jabatan wajib diisi', kantorId: v.kantorId ? '' : 'Kantor wajib dipilih' };
    for (const [k, pesan] of Object.entries(salah)) tandai(k, pesan); // semua yang kurang terlihat sekaligus di kolomnya
    const pertama = Object.keys(salah).find((k) => salah[k]);
    if (pertama) { kotak(pertama).focus({ preventScroll: true }); kotak(pertama).closest('.field').scrollIntoView({ block: 'center', behavior: kurangiGerak.matches ? 'auto' : 'smooth' }); return undefined; }
    const nama = ikat?.nama || namaCase(v.nama);
    if (ikat) v.nip = ikat.nip;
    if (!ikat && !(await confirmBox(
      `${nama}, NIP ${nipSpasi(v.nip)}. Setelah disimpan, nama dan NIP terikat ke akun ini dan tidak bisa diubah. Sudah benar?`,
      { ok: 'Sudah benar', batal: 'Periksa lagi', title: 'Periksa Nama dan NIP' }
    ))) return undefined;
    // orang yang sama dengan di cadangan: rekamannya dipakai lagi, supaya laporannya tetap tersambung dan tidak ada petugas ganda
    const sama = (ikat && byId(S.pegawai, ikat.id)) || S.pegawai.find((p) => p.nip === v.nip) || (lama.id && (!lama.nama || namaCase(lama.nama) === nama) ? lama : null);
    const rec = { ...sama, id: ikat?.id || sama?.id || uid(), nama, nip: v.nip, gol: v.gol, jabatan: titleCase(v.jabatan), kantorId: v.kantorId };
    f.dataset.kirim = '1'; // gambar ulang dari server tidak menyela penyimpanan
    await db.put('pegawai', rec);
    await saveSettings({ profilId: rec.id, onboarded: true });
    await db.kvDel(KV_WAJIB_DATA);
    await kunciIdentitas(rec);
    if (!akunLama) S.calc.tz = tzDefault(); // kalkulator dibuat sebelum kantornya dipilih
    if (!akunLama || !S.editId) S.calc.pegawaiId = profil().id; // sounding lama yang sedang diubah tetap atas nama petugasnya
    if (akunLama) saveDraft();
    if (!akunLama && sync.aktif() && !S.pinBa) await db.kvSet(KV_WAJIB_PIN, true);
    S.diOnboarding = false;
    go(kalkAwal());
    bukaKiriman();
    return undefined;
  };
  if (akunLama) return;
  $('#fileOn').onchange = async (e) => {
    try {
      if (!e.target.files[0]) return;
      const cad = await fitur('setelan').then((m) => m.bacaCadangan(e.target.files[0]));
      if (!cad) { e.target.value = ''; return; }
      const { json } = cad;
      await db.kvSet(KV_WAJIB_DATA, true); // sebelum datanya masuk: tertutup di tengah jalan pun tetap ditanyakan
      const n = await db.importAll(json, { replace: true });
      await pulihkanTambahan(json, true);
      const setelan = await fitur('setelan');
      const bv = await setelan.pulihkanBacaan(json, cad.zip, true, cad.sandi);
      const kabar = () => (bv.gagal || bv.tanpaVideo ? setelan.kabarPulih(n, bv) : toast('Data dipulihkan', 'ok'));
      S.settings = { ...DEFAULT_SETTINGS, ...(await db.kvGet('settings')), onboarded: true };
      await db.kvSet('settings', S.settings);
      await loadAll();
      applyTheme();
      if (S.wajibData) { renderOnboarding(); kabar(); return; }
      await db.kvDel(KV_WAJIB_DATA);
      S.diOnboarding = false;
      go(kalkAwal());
      tanyaIdentitas();
      kabar();
    } catch (err) { toast(err.message || 'File tidak valid', 'err'); }
  };
}

const tautanKebijakan = (jenis, teks) => `<button type="button" data-kebijakan="${jenis}">${teks}</button>`;
export const htmlSetuju = (centang) =>
  `<label class="setuju"><input type="checkbox" id="cbSetuju" ${centang ? 'checked' : ''}><span>Saya berusia minimal 18 tahun, serta sudah membaca dan menyetujui ${tautanKebijakan(
    'ketentuan', 'Ketentuan Penggunaan'
  )}, ${tautanKebijakan('privasi', 'Kebijakan Privasi')}, dan ${tautanKebijakan('disclaimer', 'Disclaimer')}.</span></label>`;
/** Di halaman Masuk cukup tautannya: persetujuannya sudah tercatat di akun, atau diminta setelah masuk (renderSetujuUlang). */
const htmlKebijakan = () => `<div class="login-kebijakan">${[['ketentuan', 'Ketentuan'], ['privasi', 'Privasi'], ['disclaimer', 'Disclaimer']]
  .map(([k, j]) => tautanKebijakan(k, j))
  .join('<i aria-hidden="true">·</i>')}</div>`;

export const pasangKebijakan = () => $$('[data-kebijakan]').forEach((b) => { b.onclick = (e) => { e.preventDefault(); bukaKebijakan(b.dataset.kebijakan); }; });

/** Hanya untuk akun yang belum pernah mencentang (mis. akun Google baru dari tab Masuk), atau bila kebijakannya berubah berarti. Yang lewat tab Daftar tidak melihatnya. */
export function renderSetujuUlang() {
  sembunyikanNavigasi();
  setTopbar('Ketentuan & Kebijakan', '');
  const pernah = !!setujuTerakhir();
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt=""><h2>${pernah ? 'Ketentuan Diperbarui' : 'Persetujuan'}</h2>
      <p>${pernah ? 'Ketentuan Penggunaan, Kebijakan Privasi, dan Disclaimer diperbarui. Baca dan setujui untuk melanjutkan. Data Anda tidak berubah.'
    : 'Baca dan setujui tiga dokumen di bawah ini untuk mulai memakai SMARTS. Cukup sekali untuk setiap akun.'}</p></div>
    <div class="j-a16 card auth grid">${pernah
      ? `<div class="setuju-ubah"><b>Yang berubah</b><ul>${RINGKASAN_WAJIB.map((t) => `<li>${t}</li>`).join('')}</ul></div>`
      : ''}${htmlSetuju(false)}
      <button class="btn block" id="btnSetuju" disabled>Lanjutkan</button>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="btnTolak">Keluar / ganti akun</button>' : ''}</div>`;
  pasangKebijakan();
  $('#cbSetuju').onchange = (e) => { $('#btnSetuju').disabled = !e.target.checked; };
  $('#btnSetuju').onclick = () => { tandaiSetuju(); lanjutApp(); };
  $('#btnTolak')?.addEventListener('click', () => keluarAkun());
}

/** Pilihan di tab Daftar. Hanya memandu pengisian: jenis akun sebenarnya ditentukan server dari email yang terverifikasi. */
export let jenisDaftar = 'pegawai';

export const KARTU_JENIS = [
  ['pegawai', 'lencana', 'Pegawai', 'Email @kemenkeu.go.id', 'Semua fitur'],
  ['umum', 'orang', 'Umum', 'Email apa saja', 'Kalkulator &amp; Panduan'],
];

export const htmlJenis = () => `<fieldset class="jenis-akun"><legend>Daftar sebagai</legend>${KARTU_JENIS.map(([v, ik, nama, email, fitur]) => `<label>
          <input type="radio" name="jenis" value="${v}"${jenisDaftar === v ? ' checked' : ''}>
          <span class="jk">${I[ik]}<b>${nama}</b><small>${email}</small><small class="jk-fitur">${fitur}</small></span></label>`).join('')}</fieldset>`;

export const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Pesan bila email tidak cocok dengan pilihan jenis akun, atau ''. */
export function cekJenis(email) {
  const dinas = sync.emailDinas(email);
  if (jenisDaftar === 'pegawai' && !dinas) return 'Akun Pegawai harus memakai email @kemenkeu.go.id. Tidak punya? Pilih <b>Umum</b>.';
  if (jenisDaftar === 'umum' && dinas) return 'Email @kemenkeu.go.id didaftarkan sebagai akun <b>Pegawai</b>. Ganti pilihannya di atas.';
  return '';
}

// logo resmi Google "G" (warna asli), untuk tombol Masuk dengan Google
export const LOGO_GOOGLE = '<svg class="logo-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.7 10.8l7.8-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';

export const KUNCI_GOOGLE_IOS = 'googleIosTahu';

/**
 * Tempat login Google sering gagal: aplikasi yang dipasang di layar utama iPhone (jendela Google kadang tidak kembali
 * ke aplikasi) dan browser di dalam aplikasi lain seperti WhatsApp (selalu ditolak Google).
 */
export const risikoGoogle = () => (isInApp ? 'inapp' : isIOS && isStandalone() ? 'ios' : '');

/** Lembar saran: pakai email & password, buka di Safari/Chrome, atau (iPhone) tetap coba login Google. */
export function saranGoogle(jenis, lanjut, gagal = false) {
  const ios = jenis === 'ios';
  const alamat = location.origin + location.pathname;
  sheet({
    title: ios ? 'Login Google di iPhone' : 'Buka di Chrome atau Safari',
    body: ios ? `<p>${gagal
      ? 'Login Google tidak berhasil di aplikasi yang dipasang di layar utama iPhone.'
      : 'Di aplikasi yang dipasang di layar utama iPhone, login Google kadang tidak kembali ke aplikasi.'}</p>
      <p>${gagal ? 'Pilih salah satu:' : 'Bila itu terjadi, pilih salah satu:'}</p>
      <ol class="saran-google"><li><b>Masuk dengan email dan password</b> di halaman ini.</li>
        <li>Buka SMARTS di <b>Safari</b>, lalu login Google di sana. Data Anda tetap sama karena tersinkron.</li></ol>`
      : `<p>Google tidak mengizinkan login dari browser di dalam aplikasi lain (mis. WhatsApp atau Instagram).</p>
      <p>Salin alamat lalu buka di <b>Chrome</b> atau <b>Safari</b>, atau masuk dengan email dan password.</p>`,
    foot: `<button type="button" class="btn ghost" data-saran="email">Pakai email &amp; password</button>
      ${ios && !gagal ? '<button type="button" class="btn" data-saran="google">Lanjut login Google</button>' : '<button type="button" class="btn" data-saran="salin">Salin alamat</button>'}`,
    onMount: (el, close) => {
      if (ios && !gagal) $('.sheet-body', el).insertAdjacentHTML(
        'beforeend', '<button type="button" class="j-a12 btn ghost sm block" data-saran="salin">Salin alamat untuk Safari</button>'
      );
      el.addEventListener('click', async (e) => {
        const a = e.target.closest('[data-saran]')?.dataset.saran;
        if (a === 'email') { close(); $('#aEmail')?.focus(); }
        if (a === 'google') { localStorage.setItem(KUNCI_GOOGLE_IOS, '1'); close(); lanjut(); } // masih dalam ketukan: jendela Google tidak diblokir
        if (a === 'salin') {
          try { await navigator.clipboard.writeText(alamat); toast(ios ? 'Alamat disalin, tempel di Safari' : 'Alamat disalin, tempel di Chrome/Safari', 'ok'); } catch { toast(alamat); }
        }
      });
    },
  });
}

/** Bagian yang berbeda antara Masuk dan Daftar; kepala, label, dan tautan di sekitarnya tidak ikut berubah. */
export const htmlFormAuth = (daftar, centang = false) => `<form id="fAuth" class="grid" novalidate>
        ${daftar ? htmlJenis() : ''}
        <div class="field"><label for="aEmail">Email</label><input class="input" id="aEmail" name="email" type="email" inputmode="email"
          autocomplete="username" autocapitalize="none" placeholder="nama@email.com">${daftar
          ? ''
          : '<span class="hint jenis-ingat">Akun Pegawai memakai email @kemenkeu.go.id.</span>'}</div>
        <div class="field"><label for="aPw">Password</label><div class="pw-wrap"><input class="input" id="aPw" name="pw" type="password"
          autocomplete="${daftar ? 'new-password' : 'current-password'}" placeholder="${daftar ? 'Buat password' : 'Password'}">
          <button type="button" class="pw-eye" data-eye="aPw" aria-label="Tampilkan password">${I.eye}</button></div>${daftar
            ? htmlSyarat('aPw')
            : '<button type="button" class="lupa-pw" id="btnLupa">Lupa password?</button>'}</div>
        ${daftar ? htmlSetuju(centang) : ''}
        <button class="btn block" type="submit" id="btnAuth">${daftar ? 'Daftar' : 'Masuk'}</button>
      </form>
      <div id="opsiGoogle"${daftar && jenisDaftar === 'pegawai' ? ' hidden' : ''}><div class="atau"><span>${daftar ? 'atau' : 'atau, khusus akun Umum'}</span></div>
        <button type="button" class="btn ghost block btn-google" id="btnGoogle">${LOGO_GOOGLE}<span>${daftar ? 'Daftar dengan Google' : 'Masuk dengan Google'}</span></button></div>`;

/** Isian kode 6 angka dari email (angka terlihat, diisi otomatis dari SMS/email bila didukung). */
export const isianKode = (id) => `<div class="field"><label for="${id}">Kode verifikasi</label>
    <input class="input kode-in" id="${id}" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••"></div>`;

export const PETUNJUK_KODE = '<p class="tiny muted isian-catatan">Pengirim <b>smarts.noreply@gmail.com</b>. Cek kotak masuk termasuk tab Lainnya (Other) dan folder Junk. Kode berlaku 15 menit.</p>';

/** Tombol kirim ulang kode dengan hitung mundur 60 detik (batas server). */
export function hitungMundurUlang(b) {
  let s = 60;
  clearInterval(b._jeda);
  const tulis = () => { b.textContent = s > 0 ? `Kirim ulang kode (${s} dtk)` : 'Kirim ulang kode'; b.disabled = s > 0; };
  tulis();
  b._jeda = setInterval(() => { s -= 1; tulis(); if (s <= 0 || !b.isConnected) clearInterval(b._jeda); }, 1000);
}

/** Isian kode: hanya angka, dan otomatis dikirim saat 6 angka lengkap. */
export function pasangIsianKode(i, kirim) {
  i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 6); if (i.value.length === 6) kirim(); });
}

/**
 * Lupa password: kode 6 angka dikirim ke email akun (tanpa tautan), lalu password baru dibuat di sini dan langsung masuk.
 * Semua perangkat lain otomatis keluar. selesai() dipanggil setelah masuk dengan password baru.
 */
export const LAMA_PESAN_SESI = 4000;

/** Pemberitahuan "sesi berakhir" menutup sendiri setelah 4 detik terlihat, dan tidak muncul lagi sampai sesi berikutnya berakhir. */
export function hilangkanPesanSesi(el) {
  if (document.hidden) { document.addEventListener('visibilitychange', () => hilangkanPesanSesi(el), { once: true }); return; }
  setTimeout(async () => {
    if (!el.isConnected) return;
    db.kvSet(KV_PESAN_SESI, true);
    if (!kurangiGerak.matches && el.animate) {
      const g = getComputedStyle(el);
      const akhir = { height: 0, opacity: 0, marginTop: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 };
      el.style.overflow = 'hidden';
      await el.animate([{ height: `${el.offsetHeight}px`, opacity: 1, marginTop: g.marginTop, marginBottom: g.marginBottom, paddingTop: g.paddingTop, paddingBottom: g.paddingBottom }, akhir],
        { duration: 260, easing: 'ease-out' }).finished.catch(() => {});
    }
    el.remove();
  }, LAMA_PESAN_SESI);
}

/** Galat masuk yang sebabnya bisa jaringan: Google tidak terjangkau, atau App Check ditolak. */
const galatJaringan = (e) => e?.code === 'auth/network-request-failed' || (e?.code?.startsWith('auth/') && e.code.includes('app-check'));

/**
 * Internet ada tetapi layanan Google (SDK atau reCAPTCHA) tidak terjangkau, mis. diblokir jaringan kantor: dijelaskan di halaman Masuk
 * sebelum pengguna mencoba, agar tidak dikira akun atau aplikasinya yang rusak. Tombolnya memuat ulang halaman, karena skrip reCAPTCHA
 * yang gagal dimuat tidak dicoba lagi oleh SDK. Resolve true bila keterangannya tampil.
 */
async function periksaJaringan(el) {
  const terjangkau = await sync.muat().then(() => sync.tandaAppCheck(), () => 'gagal') !== 'gagal';
  if (terjangkau || !navigator.onLine || !el?.isConnected) return false;
  // situs SMARTS sendiri harus terjangkau; HEAD tidak dijawab dari simpanan service worker
  const adaInternet = await fetch('./', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout?.(8000) }).then((r) => r.ok, () => false);
  if (!adaInternet || !el.isConnected) return false;
  $('.auth [data-luring]')?.remove(); // internetnya ada, hanya Google yang tidak terjangkau
  el.innerHTML = `<div class="alert warn">${I.warn}<span><b class="blok">Jaringan ini mungkin memblokir proses masuk</b><span
    class="blok">Layanan keamanan Google (reCAPTCHA) tidak terjangkau. Ini bisa terjadi di internet kantor, jadi belum tentu akun atau aplikasinya yang bermasalah.</span><span
    class="blok">Coba pakai internet HP (data seluler), atau matikan VPN.</span><button type="button" class="ke-tombol" id="muatUlang">Muat ulang halaman</button></span></div>`;
  $('#muatUlang').onclick = () => location.reload();
  return true;
}

export function renderLogin(mode = 'masuk', pesan = '', { sesi = false, luring = false } = {}) {
  sembunyikanNavigasi();
  let daftar = mode === 'daftar';
  // bahasa di bilah atas: tombol berbingkai (ikon bola dunia, kode bahasa, panah) agar jelas bisa diketuk
  setTopbar('Sounding, Measurement And Reporting for Tanks & Ships', '', `<label class="pilih-bahasa"
    title="Bahasa / Language">${I.globe}<span id="kodeBahasa">${KODE_BAHASA[bahasa()]}</span><span class="panah" aria-hidden="true">▾</span>
    <select id="pilihBahasa" aria-label="Bahasa / Language">${BAHASA.map(([v, l]) => `<option value="${v}" lang="${v}"${bahasa() === v ? ' selected' : ''}>${l}</option>`)
      .join('')}</select></label>`, { tema: false, polos: true });
  $('#title').innerHTML = 'Sounding, Measurement And<br>Reporting for Tanks &amp; Ships'; // dua baris tetap, tidak patah sembarang
  main().innerHTML = `
    <p class="login-slogan">Ukur tangki dan kapal, langsung jadi laporan.</p>
    <div class="login-isi"><div class="card auth">
      <div class="seg" id="segAuth"><button data-m="masuk" class="${daftar ? '' : 'active'}">Masuk</button><button data-m="daftar" class="${daftar ? 'active' : ''}">Daftar</button></div>
      ${pesan ? `<div class="alert ${sesi ? 'info' : 'err'}"${luring ? ' data-luring' : ''}>${sesi ? I.info : I.warn}<span>${esc(pesan)}</span><button type="button" class="alert-x"
        data-tutup-alert="${sesi ? 'sesi' : ''}" aria-label="Tutup">${I.x}</button></div>` : ''}
      <div id="jaringanMsg" role="status"></div>
      <div id="authMsg"></div>
      <div id="isiAuth">${htmlFormAuth(daftar)}</div>
    </div>
      ${S.bisaCoba ? `<button type="button" class="login-coba" id="btnCoba"><span>Mau lihat-lihat dulu?</span> <span class="ke"><b>Coba tanpa daftar</b>${I.chevron}</span></button>`
    : `<div class="login-fitur"><span>${I.awanCek}Tersimpan di cloud</span><span>${I.luring}Bisa dipakai offline</span></div>`}</div>
    <div class="login-laut">${gambarMasuk()}</div>
    <footer class="login-kaki"><nav class="login-cek" aria-label="Lainnya">
      <a class="pd-link" href="lihat.html">${I.perisai}<b>Cek Kode Dokumen</b></a>${bisaPasang()
      ? `<button type="button" class="pd-link" data-inst="buka">${I.download}<b>Pasang Aplikasi</b></button>` : ''}</nav>
      ${htmlKebijakan()}
      <div class="login-resmi"><span>Aplikasi mandiri, bukan aplikasi resmi</span><span class="login-versi">Versi ${APP_VERSION}</span></div>
      <div class="login-recaptcha"><span>Dilindungi reCAPTCHA:</span> <a href="https://policies.google.com/privacy" target="_blank"
        rel="noopener noreferrer">Privasi Google</a> · <a href="https://policies.google.com/terms" target="_blank"
          rel="noopener noreferrer">Ketentuan Google</a></div></footer>`;
  // Pasang hilang bila tak bisa dipasang
  pasangHandlerInstall($('.login-cek'), () => { if (!bisaPasang()) $('.login-cek [data-inst]')?.remove(); });
  $('#btnCoba')?.addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try { await (await fitur('coba')).mulaiCoba(); } catch (err) { console.warn('coba', err); b.disabled = false; toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); }
  });
  pramuatBahasa($('#pilihBahasa'));
  $('#pilihBahasa').onchange = async (e) => {
    const v = e.target.value;
    await gantiBahasa(v, () => { $('#kodeBahasa').textContent = KODE_BAHASA[v]; }); // isian email & password tidak hilang
  };
  const pesanForm = (t, jenis = 'err') => {
    $('#authMsg').innerHTML = t
      ? `<div class="alert ${jenis}">${/err|warn/.test(jenis) ? I.warn : I.info}<span>${t}</span><button type="button" class="alert-x"
        data-tutup-alert aria-label="Tutup">${I.x}</button></div>`
      : '';
  };
  let centang = false; // diingat selama berpindah antara Masuk dan Daftar
  const setuju = () => {
    if (!daftar || centang) return true;
    pesanForm('Centang dulu kotak persetujuan di atas tombol.');
    $('.setuju').classList.remove('kurang'); void $('.setuju').offsetWidth; $('.setuju').classList.add('kurang');
    return false;
  };
  const jaringan = $('#jaringanMsg');
  const pesanGagal = (err) => esc(jaringan.firstChild && galatJaringan(err) ? 'Belum berhasil dari jaringan ini. Lihat keterangan di atas.' : sync.pesanGalat(err));
  const gerakAuth = [];
  $('#segAuth').onclick = (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b || (b.dataset.m === 'daftar') === daftar) return;
    daftar = b.dataset.m === 'daftar';
    S.setujuDaftar = null; // sisa jendela Google yang tidak kembali: tidak boleh berlaku untuk akun lain yang lalu masuk
    pilihSeg($('#segAuth'), b);
    const isian = { email: $('#aEmail').value, pw: $('#aPw').value };
    pesanForm('');
    const kotak = $('#isiAuth');
    const letak = (el) => el.getBoundingClientRect().top - kotak.getBoundingClientRect().top;
    const tinggiLama = kotak.offsetHeight;
    const tombolLama = letak($('#btnAuth'));
    gerakAuth.splice(0).forEach((a) => a.cancel()); // diketuk lagi sebelum selesai: lanjut dari keadaan sekarang
    kotak.innerHTML = htmlFormAuth(daftar, centang);
    $('#aEmail').value = isian.email; $('#aPw').value = isian.pw; // yang sudah diketik tidak hilang
    pasangFormAuth();
    if (kurangiGerak.matches || !kotak.animate) return;
    // kotak memanjang/memendek, tombol utama ikut turun/naik, kolom yang baru muncul menyusul
    const opsi = { duration: 260, easing: 'cubic-bezier(.3, .7, .2, 1)' };
    const baru = daftar ? [$('.jenis-akun'), $('.syarat', kotak), $('.setuju', kotak)] : [$('#btnLupa')];
    gerakAuth.push(
      kotak.animate([{ height: `${tinggiLama}px`, overflow: 'hidden' }, { height: `${kotak.offsetHeight}px`, overflow: 'hidden' }], opsi),
      $('#btnAuth').animate([{ transform: `translateY(${tombolLama - letak($('#btnAuth'))}px)` }, { transform: 'none' }], opsi),
      ...baru.filter(Boolean).map((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 110, easing: 'ease-out', fill: 'backwards' })));
  };
  // akun Google: email sudah terverifikasi Google, tanpa password; lanjutannya ditangani pantauAkun()
  const mulaiGoogle = async () => {
    const b = $('#btnGoogle');
    if (b.disabled || !setuju()) return;
    pesanForm('');
    localStorage.removeItem(KUNCI_WAJIB);
    if (daftar) tandaiSetujuDaftar(); else batalSetujuDaftar();
    try {
      const proses = sync.masukGoogle(); // dipanggil langsung dari ketukan agar jendela Google tidak diblokir
      b.disabled = true;
      await proses;
    } catch (err) {
      b.disabled = false;
      batalSetujuDaftar();
      if (sync.dibatalkan(err)) return;
      pesanForm(pesanGagal(err));
      if (risikoGoogle()) saranGoogle(risikoGoogle(), mulaiGoogle, true);
    }
  };
  const pasangFormAuth = () => {
    const f = $('#fAuth');
    pasangMata(main());
    pasangSyarat(main());
    pasangKebijakan();
    $('#cbSetuju')?.addEventListener('change', (e) => { centang = e.target.checked; if (centang) { pesanForm(''); $('.setuju').classList.remove('kurang'); } });
    const aturJenis = () => {
      f.email.placeholder = !daftar ? 'nama@email.com' : jenisDaftar === 'pegawai' ? 'nama@kemenkeu.go.id' : 'nama@gmail.com';
      $('#opsiGoogle').hidden = daftar && jenisDaftar === 'pegawai'; // Google hanya untuk akun Umum
    };
    $('.jenis-akun')?.addEventListener('change', (e) => { jenisDaftar = e.target.value; pesanForm(''); aturJenis(); });
    // email dinas selalu akun Pegawai: pilihannya ikut sendiri
    f.email.addEventListener('input', () => {
      if (!daftar || jenisDaftar === 'pegawai' || !sync.emailDinas(f.email.value.trim())) return;
      jenisDaftar = 'pegawai'; $('.jenis-akun [value=pegawai]').checked = true; pesanForm(''); aturJenis();
    });
    aturJenis();
    $('#btnGoogle').onclick = () => {
      if (!setuju()) return;
      const r = risikoGoogle();
      // iPhone terpasang: dijelaskan sekali sebelum mencoba; browser dalam aplikasi lain: Google selalu menolak
      if (r === 'inapp' || (r === 'ios' && !localStorage.getItem(KUNCI_GOOGLE_IOS))) saranGoogle(r, mulaiGoogle);
      else mulaiGoogle();
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const email = f.email.value.trim();
      const pw = f.pw.value;
      if (!POLA_EMAIL.test(email)) return pesanForm('Format email tidak valid.');
      if (daftar) {
        const ej = cekJenis(email);
        if (ej) return pesanForm(ej);
        const ep = cekPassword(pw, email);
        if (ep) return pesanForm(esc(ep));
      } else if (!pw) return pesanForm('Password wajib diisi.');
      if (!setuju()) return undefined;
      const btn = $('#btnAuth');
      btn.disabled = true; btn.textContent = 'Memproses…';
      // ditandai sebelum masuk: pantauAkun() bisa berjalan lebih dulu daripada baris setelah masuk()
      if (cekPassword(pw, email)) localStorage.setItem(KUNCI_WAJIB, '1'); else localStorage.removeItem(KUNCI_WAJIB);
      try {
        await sync.muat(); // formulir bisa tampil sebelum SDK selesai dimuat
        if (daftar) { S.kodeDikirim = Date.now(); tandaiSetujuDaftar(email); await sync.daftar(email, pw); } else await sync.masuk(email, pw);
        // lanjutan ditangani pantauAkun()
      } catch (err) {
        localStorage.removeItem(KUNCI_WAJIB);
        if (daftar) batalSetujuDaftar();
        pesanForm(pesanGagal(err));
        if (daftar && err?.code === 'auth/email-already-in-use') { // tombolnya langsung di pesannya
          $('#authMsg .alert span').insertAdjacentHTML('beforeend', ' <button type="button" class="ke-tombol" id="keMasuk">Buka tab Masuk ›</button>');
          $('#keMasuk').onclick = () => $('#segAuth [data-m=masuk]').click();
        }
        btn.disabled = false; btn.textContent = daftar ? 'Daftar' : 'Masuk';
      }
    };
    $('#btnLupa')?.addEventListener('click', () => {
      const email = f.email.value.trim().toLowerCase();
      if (!email) { pesanForm('Isi email Anda terlebih dahulu, lalu ketuk "Lupa password?" lagi.'); f.email.focus(); return; }
      if (!POLA_EMAIL.test(email)) { pesanForm('Format email tidak valid.'); f.email.focus(); return; }
      pesanForm('');
      formResetPassword(email); // setelah masuk, lanjutannya ditangani pantauAkun()
    });
  };
  pasangFormAuth();
  aturPil();
  periksaJaringan(jaringan).catch((e) => console.warn('periksa jaringan', e));
  if (pesan && sesi) hilangkanPesanSesi($('[data-tutup-alert="sesi"]').closest('.alert'));
}

/** Akun baru: masukkan kode 6 angka yang dikirim ke emailnya (tanpa tautan). */
export function renderVerifikasi(user) {
  sembunyikanNavigasi();
  setTopbar('Verifikasi email', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt=""><h2>Verifikasi Email</h2>
      <p>Masukkan kode 6 angka yang kami kirim ke <b>${esc(user.email)}</b>.</p></div>
    <div class="card auth">
      <div id="authMsg"></div>
      <form id="fVerif" class="grid" novalidate>${isianKode('vKode')}${PETUNJUK_KODE}${sudahCentangDaftar(user.email) ? '' : htmlSetuju(false)}
        <button class="btn block" type="submit" id="btnVerif">Verifikasi</button></form>
      <button type="button" class="link-btn" id="btnUlang">Kirim ulang kode</button>
      <button class="j-a12 btn ghost sm block" id="btnKeluarV">Keluar / ganti akun</button>
    </div>`;
  slotInstall();
  const msg = (t, j = 'err') => { $('#authMsg').innerHTML = t ? `<div class="alert ${j}">${/err|warn/.test(j) ? I.warn : I.info}<span>${t}</span></div>` : ''; };
  if (sync.galatVerifikasi) msg(`Kode verifikasi gagal dikirim: ${esc(sync.pesanGalat(sync.galatVerifikasi))} Ketuk "Kirim ulang kode".`);
  else msg('Belum menerima kode atau sudah lewat 15 menit? Ketuk "Kirim ulang kode".', 'info');
  const btn = $('#btnVerif');
  const cb = $('#cbSetuju'); // pendaftarannya dimulai di perangkat lain, atau sempat keluar sebelum memasukkan kode
  const cek = async () => {
    const kode = $('#vKode').value;
    if (btn.disabled) return;
    if (cb && !cb.checked) { msg('Centang dulu kotak persetujuan di atas tombol.'); return; }
    if (kode.length !== 6) { msg('Masukkan 6 angka kode dari email.'); $('#vKode').focus(); return; }
    btn.disabled = true; btn.textContent = 'Memeriksa…';
    try {
      const h = await sync.cekKodeVerifikasi(kode);
      if (h.ok) { lanjutAkun(sync.pengguna()); return; }
      $('#vKode').value = '';
      msg(h.sisa > 0 ? `Kode salah. Sisa ${h.sisa} kali percobaan.` : 'Kode salah terlalu sering. Minta kode baru.');
      $('#vKode').focus();
    } catch (err) { msg(esc(sync.pesanGalat(err))); }
    btn.disabled = false; btn.textContent = 'Verifikasi';
  };
  $('#fVerif').onsubmit = (e) => { e.preventDefault(); cek(); };
  pasangIsianKode($('#vKode'), cek);
  pasangKebijakan();
  if (cb) cb.onchange = () => {
    if (!cb.checked) { batalSetujuDaftar(); return; }
    tandaiSetujuDaftar(user.email);
    msg('');
    if ($('#vKode').value.length === 6) cek();
  };
  if (!sync.galatVerifikasi && Date.now() - (S.kodeDikirim || 0) < 60000) hitungMundurUlang($('#btnUlang'));
  $('#btnUlang').onclick = async () => {
    hitungMundurUlang($('#btnUlang'));
    msg('Mengirim kode…', 'info');
    try {
      await sync.kirimUlangVerifikasi();
      S.kodeDikirim = Date.now();
      msg(`Kode baru dikirim ke <b>${esc(user.email)}</b>. Kode sebelumnya tidak berlaku lagi.`, 'ok');
    } catch (err) { msg(esc(sync.pesanGalat(err))); }
  };
  $('#btnKeluarV').onclick = () => keluarAkun();
  setTimeout(() => $('#vKode')?.focus(), 50);
}

export function renderDitolak(sebab) {
  sembunyikanNavigasi();
  setTopbar('Akses ditolak server', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt=""><h2 id="dtJudul">Memeriksa Akses…</h2>
      <p id="dtTeks">Akun <b>${esc(S.akun?.email || '')}</b> ditolak saat mengakses database. Sedang mencari penyebabnya…</p></div>
    <div class="card auth grid">
      <div id="dtDetail"></div>
      <button class="btn block" id="btnCobaLagi">Coba lagi</button>
      <button class="btn ghost block" id="btnKeluarD">Keluar / ganti akun</button>
    </div>`;
  slotInstall();
  $('#btnCobaLagi').onclick = () => location.reload();
  $('#btnKeluarD').onclick = () => keluarAkun({ tanpaTanya: true });
  const isi = (judul, teks, detail = '') => {
    $('#dtJudul').textContent = judul;
    $('#dtTeks').innerHTML = teks;
    $('#dtDetail').innerHTML = detail ? `<div class="j-0 alert warn">${I.warn}<span>${detail}</span></div>` : '';
  };
  const email = `<b>${esc(S.akun?.email || '')}</b>`;
  const ATURAN = 'Untuk admin: buka Firebase Console › <b>Databases &amp; Storage › Firestore</b> › tab <b>Rules</b>, hapus isinya, tempel seluruh isi file <b>firestore.rules</b>, lalu klik <b>Publish</b>. Tunggu ±1 menit, lalu ketuk Coba lagi.';
  if (sebab === 'tanda') {
    isi('Pemeriksaan reCAPTCHA Gagal', 'Server belum bisa memastikan aplikasi ini asli karena reCAPTCHA Google tidak dapat dijangkau.',
      'Coba jaringan lain, misalnya data seluler, atau matikan VPN. Lalu ketuk Coba lagi.');
    return;
  }
  sync.diagnosaIzin().then((d) => {
    if (!d) return;
    if (!d.verifikasi) {
      isi('Email Belum Terverifikasi', `Server belum menerima verifikasi email ${email}.`,
        'Ketuk Keluar lalu masuk kembali, kemudian masukkan kode 6 angka dari email Anda.');
    } else if (d.izin === 'aturan') {
      isi('Aturan Database Belum Sesuai', `Akun ${email} sudah terverifikasi, tetapi aturan keamanan database yang terpasang belum versi terbaru, sehingga akses ditolak.`, ATURAN);
    } else if (d.izin === 'ok') {
      isi('Akses Sudah Bisa', `Akun ${email} sekarang sudah bisa mengakses database.`, 'Ketuk <b>Coba lagi</b> untuk melanjutkan.');
    } else {
      isi('Tidak Dapat Memeriksa Akses', `Pemeriksaan akses untuk ${email} gagal.`, esc(sync.pesanGalat({ code: d.galat })));
    }
  }).catch((e) => isi('Tidak Dapat Memeriksa Akses', `Pemeriksaan akses gagal.`, esc(sync.pesanGalat(e))));
}
