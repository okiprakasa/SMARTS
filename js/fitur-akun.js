// Dimuat saat dibutuhkan (lihat fitur() di muat.js) agar pembukaan awal lebih ringan.
import { db } from './db.js';
import * as biometrik from './biometrik.js';
import { esc } from './util.js';
import { PANJANG_PIN, cekPinBaru, periksaPin } from './pin.js';
import * as sync from './sync.js';
import { cekPassword } from './sandi.js';
import { I } from './ikon.js';
import { $, S, umum } from './inti.js';
import { draftLokal } from './data.js';
import { ke } from './muat.js';
import { confirmBox, lembarTanya, pesanLembar, saklar, sheet, toast } from './lembar.js';
import {
  CATATAN_GANTI, hanyaAngka, htmlGantiPw, htmlPwBaru, isianPassword, isianPin, KUNCI_WAJIB, mintaPin, pasangGantiPw, pasangMata,
  pasangSyarat, simpanPin,
} from './layar-pin.js';
import { keluarAkun } from './sesi.js';
import { PETUNJUK_KODE, hitungMundurUlang, isianKode, pasangIsianKode } from './fitur-masuk.js';

export async function aturBiometrik(sw) {
  if (!sw.checked) {
    await db.kvDel('biometrik');
    S.bio = null;
    toast(`${biometrik.namaCara()} dimatikan`);
    return;
  }
  let rec;
  try {
    rec = await biometrik.daftarkan({ uid: S.akun?.uid || 'lokal', email: S.akun?.email || '' }); // langsung dari ketukan sakelar
  } catch (err) {
    sw.checked = false;
    if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') toast(`${biometrik.namaCara()} tidak dapat diaktifkan: ${err?.message || err}`, 'err');
    return;
  }
  // hanya pemilik PIN yang boleh menggantikan PIN dengan sidik jarinya sendiri
  if (!(await mintaPin(`mengaktifkan ${biometrik.namaCara()}`))) { sw.checked = false; return; }
  await db.kvSet('biometrik', rec);
  S.bio = rec;
  toast(`${biometrik.namaCara()} aktif di perangkat ini`, 'ok');
}

export function formPin(mode, aksi = '') {
  const email = S.akun?.email;
  return lembarTanya({
    title: { buat: 'Buat PIN', ganti: 'Ganti PIN', lupa: 'Buat Ulang PIN' }[mode],
    body: `<div id="pbMsg" role="alert"></div>
      ${mode === 'buat'
        ? `<p class="small muted" style="margin:0 0 12px">${aksi
          ? `Buat PIN dulu untuk ${esc(aksi)}. `
          : ''}PIN ini diminta setiap kali membuat, mengubah, atau menghapus laporan BA, dan berlaku di semua perangkat dengan akun yang sama.</p>`
        : ''}
      ${mode === 'lupa' ? `<p class="small muted" style="margin:0 0 12px">Masukkan password akun <b>${esc(email)}</b> untuk membuat PIN baru. Butuh internet.</p>` : ''}
      <form id="fPinBaru" class="grid" novalidate>
        ${mode === 'lupa' ? `<input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>${isianPassword('pbPw', 'Password Akun', 'current-password')}` : ''}
        ${mode === 'ganti' ? isianPin('pbLama', 'PIN Saat Ini') : ''}
        ${isianPin('pbBaru', `PIN Baru (${PANJANG_PIN} angka)`)}
        ${isianPin('pbUlang', 'Ulangi PIN Baru')}
      </form>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fPinBaru" id="pbSimpan">Simpan PIN</button>',
  }, (el, selesai) => {
    const q = (id) => $('#' + id, el);
    const pesan = pesanLembar(q('pbMsg'));
    const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
    hanyaAngka(el);
    pasangMata(el);
    $('form input:not([hidden])', el).focus();
    q('fPinBaru').onsubmit = async (e) => {
      e.preventDefault();
      const btn = q('pbSimpan');
      if (btn.disabled) return;
      const baru = q('pbBaru').value;
      if (mode === 'lupa' && !q('pbPw').value) return salah('pbPw', 'Password akun wajib diisi.');
      if (mode === 'ganti' && q('pbLama').value.length !== PANJANG_PIN) return salah('pbLama', 'PIN saat ini belum lengkap.');
      const ep = cekPinBaru(baru);
      if (ep) return salah('pbBaru', ep);
      if (baru !== q('pbUlang').value) return salah('pbUlang', 'Ulangi PIN baru tidak sama.');
      pesan('');
      btn.disabled = true; btn.textContent = 'Memproses…';
      try {
        if (mode === 'lupa') await sync.konfirmasiAkun(q('pbPw').value, { salah: 'Password akun salah.' });
        if (mode === 'ganti') {
          const ps = await periksaPin(q('pbLama').value, S.pinBa);
          if (ps) { q('pbLama').value = ''; salah('pbLama', ps); return; }
        }
        if (!el.isConnected) return; // dibatalkan selagi memproses
        await simpanPin(baru);
        toast(mode === 'buat' ? 'PIN dibuat' : 'PIN berhasil diganti', 'ok');
        selesai();
      } catch (err) { pesan(esc(sync.pesanGalat(err))); } finally { btn.disabled = false; btn.textContent = 'Simpan PIN'; }
    };
  });
}

export function formGantiPassword() {
  const email = S.akun.email;
  sheet({
    title: 'Ganti Password',
    body: `${htmlGantiPw(email)}
      <button type="button" class="btn ghost sm block" id="gpLupa" style="margin-top:10px">Lupa password saat ini?</button>${CATATAN_GANTI}`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fGantiPw" id="gpSimpan">Simpan</button>',
    onMount: (el, close) => pasangGantiPw(el, email, close),
  });
}

/** Nama tercatat berbentuk "Android · Chrome" (sync.namaPerangkat). Logo untuk Android dan Apple, bentuk alatnya untuk yang lain. */
const LOGO = {
  android: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3.500 17.500a8.500 8.500 0 0 1 17 0z"/><path stroke="currentColor" stroke-width="1.600" stroke-linecap="round" d="M7.600 10.600L5.800 7.400M16.400 10.600l1.800-3.200"/><circle cx="8.300" cy="14" r="1.050" fill="var(--card)"/><circle cx="15.700" cy="14" r="1.050" fill="var(--card)"/></svg>',
  apple: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.900 12.700c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.8-3-.8c-1.500 0-2.900.9-3.700 2.300-1.600 2.800-.4 6.900 1.100 9.100.8 1.100 1.700 2.300 2.900 2.300s1.600-.8 3-.8 1.800.8 3 .7c1.300 0 2-1.100 2.800-2.200.9-1.300 1.200-2.500 1.200-2.600 0 0-2.400-.9-2.400-3.600zM14.600 5.900c.6-.8 1.100-1.900 1-2.900-.9 0-2.100.6-2.700 1.400-.6.7-1.100 1.800-1 2.800 1 .1 2.100-.5 2.700-1.300z"/></svg>',
};
function rupaPerangkat(nama) {
  const [os, browser = ''] = String(nama || '').split(' · ');
  if (/android/i.test(os)) return { os, browser, ikon: LOGO.android, kelas: 'android' };
  if (/iphone|ipad|mac/i.test(os)) return { os, browser, ikon: LOGO.apple, kelas: 'apple' };
  if (/windows|linux/i.test(os)) return { os, browser, ikon: I.laptop, kelas: 'laptop' };
  return { os, browser, ikon: I.globe, kelas: '' };
}

export function formPerangkat() {
  const email = S.akun.email;
  const pakaiPw = sync.punyaPassword() || !umum(); // akun Umum yang masuk dengan Google dikonfirmasi lewat Google
  sheet({
    title: 'Perangkat & Sesi',
    body: `<div id="psMsg" role="alert"></div>
      <div id="psDaftar"><p class="small muted">Memuat daftar perangkat…</p></div>
      <h3 class="pr-judul">Keluarkan semua sekaligus</h3>
      <form id="fPerangkat" class="grid" novalidate>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        ${pakaiPw ? isianPassword('psPw', 'Password Akun', 'current-password') : '<p class="small muted" style="margin:0">Untuk konfirmasi, Anda akan diminta memilih akun Google yang sama.</p>'}
        ${saklar('psIni', '', 'Keluar juga dari perangkat ini', '', true, ' lepas')}
      </form>
      <p class="tiny muted" style="margin:10px 2px 0"${pakaiPw ? ke('Ganti password') : ''}>Butuh internet. Bila password mungkin diketahui orang lain, <b>ganti password</b> juga.</p>
      <details class="catatan"><summary>Apa yang terjadi di perangkat lain?</summary><p>Perangkat itu keluar dan datanya terhapus begitu tersambung internet. Perubahan yang belum terkirim disimpan terkunci sampai akun ini masuk lagi di sana.</p></details>`,
    foot: '<button type="button" class="btn ghost" data-close>Tutup</button><button class="btn danger" type="submit" form="fPerangkat" id="psKirim">Keluar dari semua</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('psMsg'));
      const btn = q('psKirim');
      const tombol = () => { btn.textContent = q('psIni').checked ? 'Keluar dari semua' : 'Keluarkan yang lain'; };
      const muat = () => sync.daftarPerangkat().then((d) => {
        const urut = [...d].sort((a, b) => !!b.ini - !!a.ini); // perangkat yang sedang dipakai paling atas
        q('psDaftar').innerHTML = d.length ? `<ul class="perangkat">${urut.map((x) => {
          const { os, browser, ikon, kelas } = rupaPerangkat(x.nama);
          const kapan = esc(new Date(x.u).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }));
          return `<li${x.ini ? ' class="pr-ini"' : ''}><i class="pr-ik ${kelas}" aria-hidden="true">${ikon}</i><div class="pr-isi"><b>${esc(os)}</b>
          <span class="tiny muted" data-tetap>${esc(browser)}</span>
          <span class="tiny${x.ini ? ' ini' : ' muted'}">${x.ini ? 'Perangkat ini' : `Terakhir dibuka ${kapan}`}</span></div>
          ${x.ini ? '' : `<button type="button" class="btn ghost sm pr-keluar" data-id="${esc(x.id)}" data-nama="${esc(x.nama)}">Keluarkan</button>`}</li>`;
        }).join('')}</ul>` : '<p class="small muted">Belum ada perangkat tercatat.</p>';
      }).catch((err) => { q('psDaftar').innerHTML = `<p class="small muted">Daftar perangkat tidak dapat dimuat: ${esc(sync.pesanGalat(err))}</p>`; });
      pasangMata(el);
      muat();
      q('psDaftar').onclick = async (e) => {
        const b = e.target.closest('.pr-keluar');
        if (!b || b.disabled) return;
        if (!(await confirmBox('Keluarkan perangkat berikut dari akun Anda?', {
          ok: 'Keluarkan', danger: true, title: 'Keluarkan Perangkat', ikon: I.keluar, objek: [b.dataset.nama],
          akibat: [
            ['bahaya', 'Perangkat itu keluar dan datanya <b>TERHAPUS</b> begitu tersambung internet'],
            ...(draftLokal() ? [['bahaya', 'Draft survey di perangkat itu ikut <b>HILANG</b> karena tidak tersimpan di server']] : []),
            ['info', 'HP hilang atau dicuri? Pakai <b>Keluarkan yang lain</b>, lalu ganti password'],
          ],
        }))) return;
        b.disabled = true; b.textContent = 'Memproses…';
        try {
          await sync.keluarkanSatuPerangkat(b.dataset.id);
          pesan(`${esc(b.dataset.nama)} sudah dikeluarkan.`, 'ok');
          muat();
        } catch (err) { pesan(esc(sync.pesanGalat(err))); b.disabled = false; b.textContent = 'Keluarkan'; }
      };
      q('psIni').onchange = tombol;
      q('fPerangkat').onsubmit = async (e) => {
        e.preventDefault();
        if (btn.disabled) return;
        if (pakaiPw && !q('psPw').value) { pesan('Password akun wajib diisi.'); q('psPw').focus(); return; }
        const ini = q('psIni').checked;
        pesan('');
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          await sync.konfirmasiAkun(q('psPw')?.value, { salah: 'Password akun salah.', coba: 3 });
          await sync.keluarkanPerangkatLain();
          if (ini) { close(); await keluarAkun({ tanpaTanya: true, bisaBuka: true }); return; }
          if (q('psPw')) q('psPw').value = '';
          pesan('Semua perangkat lain sudah dikeluarkan.', 'ok');
          muat();
        } catch (err) {
          if (sync.dibatalkan(err)) { /* jendela Google ditutup */ } else if (el.isConnected) pesan(esc(sync.pesanGalat(err))); else toast(sync.pesanGalat(err), 'err');
        }
        btn.disabled = false; tombol();
      };
    },
  });
}

/** Dua langkah: kode dari email diperiksa server dulu, baru password baru diketik. Server memeriksa kodenya lagi saat disimpan. */
export function formResetPassword(email, selesai = () => {}) {
  sheet({
    title: 'Buat Password Baru',
    body: `<div id="rpMsg" role="alert"></div>
      <form id="fReset" class="grid" novalidate>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        <div id="rpLangkah1">${isianKode('rpKode')}${PETUNJUK_KODE}
          <button type="button" class="link-btn" id="rpUlang">Kirim ulang kode</button></div>
        <div id="rpLangkah2" class="hidden">${htmlPwBaru('rpBaru', 'rpUlangi')}</div>
      </form>
      <p class="tiny muted hidden" id="rpKet" style="margin:10px 2px 0">Butuh internet. Setelah password diganti, semua perangkat lain dengan akun ini otomatis keluar.</p>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fReset" id="rpSimpan">Lanjut</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('rpMsg'));
      const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
      const btn = q('rpSimpan');
      let buatPw = false; // langkah 2: kodenya sudah dinyatakan benar
      const tombol = () => { btn.disabled = false; btn.textContent = buatPw ? 'Simpan' : 'Lanjut'; };
      const langkah = (dua) => {
        buatPw = dua;
        q('rpLangkah1').classList.toggle('hidden', dua);
        for (const id of ['rpLangkah2', 'rpKet']) q(id).classList.toggle('hidden', !dua);
        tombol();
      };
      const kodeSalah = (h) => {
        langkah(false);
        q('rpKode').value = '';
        salah('rpKode', h.sisa > 0 ? `Kode salah. Sisa ${h.sisa} kali percobaan.` : 'Kode salah terlalu sering. Minta kode baru.');
      };
      const gagal = (err) => {
        if (!el.isConnected) { toast(sync.pesanGalat(err), 'err'); return; }
        if (/Minta kode baru/.test(err?.message)) { langkah(false); q('rpKode').value = ''; } // kedaluwarsa, sudah dipakai, atau jatah habis
        pesan(esc(sync.pesanGalat(err)));
      };
      pasangMata(el);
      pasangSyarat(el);
      const kirimKode = async () => {
        hitungMundurUlang(q('rpUlang'));
        pesan('Mengirim kode…', 'info');
        try {
          await sync.lupaPassword(email);
          pesan(`Bila <b>${esc(email)}</b> terdaftar, kode 6 angka sudah dikirim ke email tersebut.`, 'info');
        } catch (err) { pesan(esc(sync.pesanGalat(err))); }
      };
      q('rpUlang').onclick = () => { q('rpKode').value = ''; kirimKode(); };
      const cekKode = async () => {
        if (btn.disabled) return;
        const kode = q('rpKode').value;
        if (kode.length !== 6) { salah('rpKode', 'Masukkan 6 angka kode dari email.'); return; }
        if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
        pesan('');
        btn.disabled = true; btn.textContent = 'Memeriksa…';
        try {
          const h = await sync.cekKodeReset(email, kode);
          if (!el.isConnected || q('rpKode').value !== kode) return; // lembar ditutup, atau kodenya diganti selagi diperiksa
          if (!h.ok) { kodeSalah(h); return; }
          langkah(true);
          pesan('Kode benar. Sekarang buat password barunya.', 'ok');
          q('rpBaru').focus();
        } catch (err) { gagal(err); } finally { tombol(); }
      };
      pasangIsianKode(q('rpKode'), cekKode);
      q('fReset').onsubmit = async (e) => {
        e.preventDefault();
        if (!buatPw) { cekKode(); return; }
        if (btn.disabled) return;
        const kode = q('rpKode').value;
        const baru = q('rpBaru').value;
        const ep = cekPassword(baru, email);
        if (ep) return salah('rpBaru', ep);
        if (baru !== q('rpUlangi').value) return salah('rpUlangi', 'Ulangi password baru tidak sama.');
        if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
        pesan('');
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          const h = await sync.resetPassword(email, kode, baru);
          if (!h.ok) { kodeSalah(h); return; }
          localStorage.removeItem(KUNCI_WAJIB);
          btn.textContent = 'Masuk…';
          await sync.masuk(email, baru);
          close();
          toast('Password baru tersimpan. Perangkat lain sudah dikeluarkan.', 'ok');
          selesai();
        } catch (err) { gagal(err); } finally { tombol(); }
      };
      kirimKode();
      setTimeout(() => q('rpKode').focus(), 50);
    },
  });
}
