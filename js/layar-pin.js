// PIN, sidik jari, password, dan kunci aplikasi: isian, layar wajib, dan layar terkunci.
import * as biometrik from './biometrik.js';
import { db, waktuUbah } from './db.js';
import { buatPin, cekPinBaru, lupakanSalah, PANJANG_PIN, periksaPin } from './pin.js';
import { cekPassword, syaratSandi } from './sandi.js';
import * as sync from './sync.js';
import { esc } from './util.js';
import { I } from './ikon.js';
import { $, $$, main, S, umum } from './inti.js';
import { bukaTujuan, formPin, formResetPassword } from './muat.js';
import { aturInert, lembarTanya, pesanLembar, toast } from './lembar.js';
import { sembunyikanNavigasi, setTopbar } from './layar.js';
import { terimaPin } from './sambungan.js';
import { keluarAkun, lanjutApp, masukAkun } from './sesi.js';

export const isianPassword = (id, label, ac, ph = '') => `<div class="field"><label for="${id}">${label}</label><div class="pw-wrap">
    <input class="input" id="${id}" type="password" autocomplete="${ac}" placeholder="${ph}">
    <button type="button" class="pw-eye" data-eye="${id}" aria-label="Tampilkan password">${I.eye}</button></div></div>`;

export const pasangMata = (el) => $$('[data-eye]', el).forEach((b) => { b.onclick = () => { const i = $('#' + b.dataset.eye, el); i.type = i.type === 'password' ? 'text' : 'password'; }; });

/** Daftar syarat password baru yang tercentang selagi mengetik di isian `id`. */
export const htmlSyarat = (id) => `<ul class="syarat" data-syarat="${id}" aria-label="Syarat password"></ul>`;

export const pasangSyarat = (el) => $$('[data-syarat]', el).forEach((ul) => {
  const i = $('#' + ul.dataset.syarat, el);
  const u = ul.dataset.ulang && $('#' + ul.dataset.ulang, el);
  const isi = () => {
    const s = syaratSandi(i.value);
    if (u) s.push({ t: 'Kedua isian sama', ok: !!i.value && i.value === u.value });
    ul.innerHTML = s.map((x) => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '○'} <span>${x.t}</span></li>`).join('');
  };
  for (const x of [i, u]) x?.addEventListener('input', isi);
  isi();
});

/** Password baru dan ulangannya dalam satu kotak, syaratnya di bawah keduanya. */
export const htmlPwBaru = (id, idUlang) => `<fieldset class="pw-baru"><legend>Password baru</legend>
    ${isianPassword(id, 'Ketik password baru', 'new-password')}
    ${isianPassword(idUlang, 'Ulangi password baru', 'new-password')}
    <ul class="syarat" data-syarat="${id}" data-ulang="${idUlang}" aria-label="Syarat password"></ul></fieldset>`;

// Bukan type="password": agar pengelola password browser tidak menawarkan menyimpan PIN sebagai password akun.
export const isianPin = (id, label) => `<div class="field"><label for="${id}">${label}</label>
    <input class="input pin-in" id="${id}" type="text" inputmode="numeric" maxlength="${PANJANG_PIN}" autocomplete="off" autocorrect="off"
      spellcheck="false" placeholder="${'•'.repeat(PANJANG_PIN)}"></div>`;

export const hanyaAngka = (el) => $$('.pin-in', el).forEach((i) => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, ''); }));

/** Minta PIN sebelum membuat/mengubah/menghapus laporan BA. Bila PIN belum ada, pengguna diminta membuatnya dulu. */
export function mintaPin(aksi) {
  if (!S.pinBa) return formPin('buat', aksi);
  return lembarTanya({
    title: 'Masukkan PIN',
    body: `<div id="pnMsg" role="alert"></div>
      ${S.bio ? `<button type="button" class="btn block" id="pnBio" style="margin-bottom:12px">${I.sidik} Pakai ${biometrik.namaCara()}</button>` : ''}
      <form id="fPin" class="grid" novalidate>${isianPin('pnCek', `PIN untuk ${esc(aksi)}`)}</form>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="pnLupa" style="margin-top:10px">Lupa PIN?</button>' : ''}`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fPin">Lanjut</button>',
  }, (el, selesai) => {
    const f = $('#fPin', el);
    const i = $('#pnCek', el);
    const pesan = pesanLembar($('#pnMsg', el));
    let sibuk = false;
    hanyaAngka(el);
    // sidik jari / Face ID langsung ditawarkan (masih dalam ketukan pengguna); batal = isi PIN
    if (S.bio) { const b = $('#pnBio', el); b.onclick = () => cobaBiometrik(b, selesai); cobaBiometrik(b, selesai); } else i.focus();
    i.addEventListener('input', () => { if (i.value.length === PANJANG_PIN) f.requestSubmit(); });
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (sibuk) return;
      if (i.value.length !== PANJANG_PIN) { pesan(`PIN harus ${PANJANG_PIN} angka.`); i.focus(); return; }
      sibuk = true;
      try {
        const salah = await periksaPin(i.value, S.pinBa);
        if (!salah) { selesai(); return; }
        pesan(esc(salah)); i.value = ''; i.focus();
      } catch (err) { pesan(esc(err.message)); } finally { sibuk = false; }
    };
    $('#pnLupa', el)?.addEventListener('click', async () => { if (await formPin('lupa')) selesai(); });
  });
}

/** Minta sidik jari / Face ID; berhasil = selesai(). Gagal atau batal: tidak apa-apa, PIN tetap bisa diisi. */
async function cobaBiometrik(tombol, selesai) {
  if (tombol.disabled) return;
  tombol.disabled = true;
  try { if (await biometrik.verifikasi(S.bio)) selesai(); } finally { tombol.disabled = false; }
}

/** Sakelar Setelan › PIN: daftarkan perangkat ini (lalu buktikan dengan PIN), atau matikan. */
export async function simpanPin(pin) {
  const rec = await buatPin(pin);
  rec.u = waktuUbah(S.pinBa?.u);
  await db.kvSet('pinBa', rec);
  S.pinBa = rec;
  lupakanSalah();
  sync.kirimPin(rec);
}

/** Akun baru (belum punya profil) wajib membuat PIN. Ditandai juga bila profil sempat dibuat saat offline tanpa PIN. */
export const KV_WAJIB_PIN = 'wajibPin';
export const perluPin = async () => !umum() && !!S.akun?.email && !S.pinBa && (!S.pegawai.length || !!(await db.kvGet(KV_WAJIB_PIN)));

export function renderWajibPin() {
  S.giliranGo++; // layar penuh baru: batalkan layar dari modul yang masih dimuat
  S.diWajibPin = true;
  sembunyikanNavigasi();
  setTopbar('Buat PIN', '');
  const akunBaru = !S.pegawai.length;
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt="">${akunBaru ? '<span class="langkah-ke">Langkah 1 dari 2</span>' : ''}<h2>Buat PIN</h2>
      <p>PIN wajib dibuat. PIN ini diminta setiap kali membuat, mengubah, atau menghapus laporan BA, dan berlaku di semua perangkat dengan akun yang sama.</p></div>
    <form class="card auth grid" id="fWajibPin" novalidate><div id="wpMsg" role="alert"></div>
      ${isianPin('wpBaru', `PIN Baru (${PANJANG_PIN} angka)`)}
      ${isianPin('wpUlang', 'Ulangi PIN Baru')}
      <button class="btn block" type="submit" id="wpSimpan">Simpan PIN</button>
      <button type="button" class="btn ghost sm block" id="btnKeluarP">Keluar / ganti akun</button></form>`;
  const f = $('#fWajibPin');
  const pesan = pesanLembar($('#wpMsg'));
  const salah = (id, t) => { pesan(esc(t)); $('#' + id).focus(); };
  hanyaAngka(f);
  $('#wpBaru').focus({ preventScroll: true });
  $('#btnKeluarP').onclick = () => keluarAkun();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#wpSimpan');
    if (btn.disabled) return;
    const baru = $('#wpBaru').value;
    const ep = cekPinBaru(baru);
    if (ep) return salah('wpBaru', ep);
    if (baru !== $('#wpUlang').value) return salah('wpUlang', 'Ulangi PIN baru tidak sama.');
    // tanpa jawaban server, PIN yang mungkin sudah ada di akun ini bisa tertimpa
    btn.disabled = true; btn.textContent = 'Memproses…';
    try {
      if (!S.pinDicek) {
        let ada;
        try { ada = await sync.ambilPin(); } catch (err) {
          if (err?.code === 'permission-denied') throw err;
          console.warn('cek PIN', err);
          throw new Error('Belum tersambung ke server. Periksa koneksi internet, lalu coba lagi.');
        }
        if (!f.isConnected) return; // server keburu menjawab lewat sinkronisasi dan layarnya sudah berganti
        await terimaPin(ada, true);
        if (ada) { toast('Akun ini sudah punya PIN. Pakai PIN yang lama.'); await lanjutApp(); return; }
      }
      await simpanPin(baru);
      toast('PIN dibuat', 'ok');
      if (S.bioBisa && !S.bio) tawarkanBiometrik(); else await lanjutApp();
    } catch (err) { pesan(esc(sync.pesanGalat(err))); btn.disabled = false; btn.textContent = 'Simpan PIN'; }
  };
}

/** Setelah PIN pertama dibuat: tawarkan sidik jari / Face ID (opsional, bisa diatur lagi di Setelan › Akun). */
export function tawarkanBiometrik() {
  const cara = biometrik.namaCara();
  setTopbar(cara.charAt(0).toUpperCase() + cara.slice(1), '');
  main().innerHTML = `
    <div class="welcome"><div class="bio-ikon" aria-hidden="true">${I.sidik}</div><h2>Pakai ${esc(cara)}?</h2>
      <p>Opsional. Buka laporan BA dan kunci aplikasi dengan ${esc(cara)} sebagai pengganti mengetik PIN. Berlaku di perangkat ini saja; PIN tetap bisa dipakai.</p></div>
    <div class="card grid" style="margin-top:16px">
      <button class="btn block" id="bioYa">${I.sidik} Aktifkan ${esc(cara)}</button>
      <button class="btn ghost block" id="bioNanti">Lewati</button>
    </div>`;
  $('#bioNanti').onclick = () => lanjutApp();
  $('#bioYa').onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      // PIN baru saja dibuat oleh pemiliknya, jadi tidak perlu diminta lagi
      const rec = await biometrik.daftarkan({ uid: S.akun?.uid || 'lokal', email: S.akun?.email || '' });
      await db.kvSet('biometrik', rec);
      S.bio = rec;
      toast(`${cara} aktif di perangkat ini`, 'ok');
      await lanjutApp();
    } catch (err) {
      b.disabled = false;
      if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') toast(`${cara} tidak dapat diaktifkan: ${err?.message || err}`, 'err');
    }
  };
}

/** Ditandai saat masuk dengan password lama yang belum memenuhi syarat; dihapus setelah diganti. */
export const KUNCI_WAJIB = 'wajibGantiPw';

export const htmlGantiPw = (email) => `<div id="gpMsg" role="alert"></div>
  <form id="fGantiPw" class="grid" novalidate>
    <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
    ${isianPassword('gpLama', 'Password Saat Ini', 'current-password')}
    ${htmlPwBaru('gpBaru', 'gpUlang')}
  </form>`;

export const CATATAN_GANTI = '<p class="tiny muted" style="margin:10px 2px 0">Butuh internet. Setelah diganti, semua perangkat lain dengan akun ini otomatis keluar.</p>';

/** Pasang perilaku form ganti password di dalam el; selesai() dipanggil setelah password berhasil diganti. */
export function pasangGantiPw(el, email, selesai) {
  const q = (id) => el.querySelector('#' + id);
  const pesan = pesanLembar(q('gpMsg'));
  const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
  const btn = q('gpSimpan');
  pasangMata(el);
  pasangSyarat(el);
  q('fGantiPw').onsubmit = async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    const lama = q('gpLama').value;
    const baru = q('gpBaru').value;
    if (!lama) return salah('gpLama', 'Password saat ini wajib diisi.');
    const ep = cekPassword(baru, email);
    if (ep) return salah('gpBaru', ep);
    if (baru === lama) return salah('gpBaru', 'Password baru harus berbeda dari password saat ini.');
    if (baru !== q('gpUlang').value) return salah('gpUlang', 'Ulangi password baru tidak sama.');
    pesan('');
    btn.disabled = true; btn.textContent = 'Memproses…';
    try {
      const h = await sync.gantiPassword(lama, baru);
      localStorage.removeItem(KUNCI_WAJIB);
      selesai();
      toast(!h.lain ? 'Password diganti, tetapi perangkat lain belum dikeluarkan. Ulangi lewat Setelan › Perangkat & sesi.'
        : h.sesi
          ? 'Password diganti. Perangkat lain sudah dikeluarkan.'
          : 'Password berhasil diganti. Bila nanti diminta masuk lagi, pakai password baru.', h.lain ? 'ok' : 'err', h.lain
          ? undefined
          : { label: 'Buka', fn: () => bukaTujuan('Perangkat & sesi') });
    } catch (err) {
      // lembar sudah ditutup saat proses berjalan: hasilnya tetap harus terlihat
      if (el.isConnected) pesan(esc(sync.pesanGalat(err))); else toast(sync.pesanGalat(err), 'err');
      btn.disabled = false; btn.textContent = 'Simpan';
    }
  };
  q('gpLupa').onclick = () => {
    if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
    formResetPassword(email, selesai);
  };
}

/** Akun lama dengan password lemah: harus diganti dulu sebelum memakai aplikasi. */
export function renderWajibGanti(user) {
  S.giliranGo++; // layar penuh baru: batalkan layar dari modul yang masih dimuat
  sembunyikanNavigasi();
  setTopbar('Perbarui password', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt=""><h2>Perbarui Password</h2>
      <p>Password akun <b>${esc(user.email)}</b> belum memenuhi syarat keamanan terbaru. Buat password baru untuk melanjutkan; data Anda tidak berubah.</p></div>
    <div class="card auth" id="kartuGanti">${htmlGantiPw(user.email)}
      <button class="btn block" type="submit" form="fGantiPw" id="gpSimpan" style="margin-top:14px">Simpan</button>
      <button type="button" class="btn ghost sm block" id="gpLupa" style="margin-top:10px">Lupa password saat ini?</button>
      <button type="button" class="btn ghost sm block" id="btnKeluarW" style="margin-top:8px">Keluar / ganti akun</button>${CATATAN_GANTI}</div>`;
  pasangGantiPw($('#kartuGanti'), user.email, () => masukAkun(user));
  $('#btnKeluarW').onclick = () => keluarAkun();
}

const KUNCI_AKTIF = 'terakhirAktif';
export const catatAktif = () => localStorage.setItem(KUNCI_AKTIF, String(Date.now()));

/** Tutup layar dengan PIN bila aplikasi ditinggalkan lebih lama dari setelan. Hanya mengunci tampilan, bukan mengenkripsi data. */
export function kunciBilaPerlu() {
  const menit = S.settings.kunciApp;
  if (!menit || !S.pinBa || $('#kunci')) return;
  const lama = Date.now() - Number(localStorage.getItem(KUNCI_AKTIF) || 0);
  if (lama >= 0 && lama < menit * 60000) return;
  const el = document.createElement('div');
  el.id = 'kunci';
  el.innerHTML = `<div class="welcome"><img src="icons/logo.svg" alt=""><h2>Aplikasi Terkunci</h2><p>Masukkan PIN untuk melanjutkan.</p></div>
    <form class="card auth grid" id="fKunci" novalidate><div id="kcMsg" role="alert"></div>
      ${S.bio ? `<button type="button" class="btn block" id="kcBio">${I.sidik} Buka dengan ${biometrik.namaCara()}</button>` : ''}${isianPin('kcPin', 'PIN')}
      <button class="btn block" type="submit">Buka</button>
      ${S.akun?.email ? '<button type="button" class="btn ghost sm block" id="kcLupa">Lupa PIN?</button>' : ''}</form>`;
  // lembar yang sedang terbuka ikut disembunyikan (isinya tidak hilang); lembar "Lupa PIN" yang dibuka sesudahnya tetap tampil
  [...$('#sheet-root').children].forEach((x) => x.classList.add('tertutup'));
  document.body.classList.add('terkunci');
  document.body.insertBefore(el, $('#sheet-root'));
  aturInert();
  const i = $('#kcPin', el);
  const pesan = pesanLembar($('#kcMsg', el));
  const buka = () => {
    catatAktif();
    el.remove();
    document.body.classList.remove('terkunci');
    $$('#sheet-root > .tertutup').forEach((x) => x.classList.remove('tertutup'));
    aturInert();
  };
  let sibuk = false;
  hanyaAngka(el);
  // Safari baru mengizinkan sidik jari / Face ID setelah ketukan: bila percobaan otomatis ditolak, tombolnya tetap ada
  if (S.bio) { const b = $('#kcBio', el); b.onclick = () => cobaBiometrik(b, buka); cobaBiometrik(b, buka); } else i.focus();
  i.addEventListener('input', () => { if (i.value.length === PANJANG_PIN) $('#fKunci', el).requestSubmit(); });
  $('#fKunci', el).onsubmit = async (e) => {
    e.preventDefault();
    if (sibuk) return;
    if (i.value.length !== PANJANG_PIN) { pesan(`PIN harus ${PANJANG_PIN} angka.`); return; }
    sibuk = true;
    try {
      const salah = await periksaPin(i.value, S.pinBa);
      if (!salah) { buka(); return; }
      pesan(esc(salah)); i.value = ''; i.focus();
    } catch (err) { pesan(esc(err.message)); } finally { sibuk = false; }
  };
  $('#kcLupa', el)?.addEventListener('click', async () => { if (await formPin('lupa')) buka(); });
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (!$('#kunci')) catatAktif(); } else if (S.tab && !S.sedangKeluar) kunciBilaPerlu();
});
