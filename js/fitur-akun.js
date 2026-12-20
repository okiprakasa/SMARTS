// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Dipisah dari app.js agar pembukaan awal lebih ringan.
import { db } from './db.js';
import * as biometrik from './biometrik.js';
import { esc } from './util.js';
import { PANJANG_PIN, cekPinBaru, periksaPin } from './pin.js';
import * as sync from './sync.js';
import { cekPassword } from './sandi.js';
import {
  $, CATATAN_GANTI, KUNCI_WAJIB, S, confirmBox, hanyaAngka, htmlGantiPw, htmlSyarat, isianPassword, isianPin, keluarAkun, lembarTanya, mintaPin, pasangGantiPw, pasangMata, pasangSyarat, pesanLembar, sheet, simpanPin, toast, umum,
} from './app.js';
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
    title: { buat: 'Buat PIN Laporan BA', ganti: 'Ganti PIN', lupa: 'Buat Ulang PIN' }[mode],
    body: `<div id="pbMsg" role="alert"></div>
      ${mode === 'buat' ? `<p class="small muted" style="margin:0 0 12px">${aksi ? `Buat PIN dulu untuk ${esc(aksi)}. ` : ''}PIN ini diminta setiap kali membuat, mengubah, atau menghapus laporan BA, dan berlaku di semua perangkat dengan akun yang sama.</p>` : ''}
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

export function formPerangkat() {
  const email = S.akun.email;
  const pakaiPw = sync.punyaPassword() || !umum(); // akun Umum yang masuk dengan Google dikonfirmasi lewat Google
  sheet({
    title: 'Perangkat & Sesi',
    body: `<div id="psDaftar"><p class="small muted">Memuat daftar perangkat…</p></div>
      <p class="tiny muted" style="margin:8px 2px 14px">Perangkat muncul di sini setelah membuka SMARTS versi 2.13 atau lebih baru.</p>
      <div id="psMsg" role="alert"></div>
      <form id="fPerangkat" class="grid" novalidate>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        ${pakaiPw ? isianPassword('psPw', 'Password Akun', 'current-password') : '<p class="small muted" style="margin:0">Untuk konfirmasi, Anda akan diminta memilih akun Google yang sama.</p>'}
        <label class="switch"><span>Keluar juga dari perangkat ini</span><input type="checkbox" id="psIni" checked><span class="track"></span></label>
      </form>
      <p class="tiny muted" style="margin:10px 2px 0">Butuh internet. Perangkat lain keluar saat tersambung internet dan datanya dihapus dari perangkat itu; perubahan yang belum terkirim disimpan terkunci sampai akun ini masuk lagi di sana. Bila password mungkin diketahui orang lain, <b>ganti password</b> juga.</p>`,
    foot: '<button type="button" class="btn ghost" data-close>Tutup</button><button class="btn danger" type="submit" form="fPerangkat" id="psKirim">Keluar dari semua</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('psMsg'));
      const btn = q('psKirim');
      const tombol = () => { btn.textContent = q('psIni').checked ? 'Keluar dari semua' : 'Keluarkan yang lain'; };
      const muat = () => sync.daftarPerangkat().then((d) => {
        q('psDaftar').innerHTML = d.length ? `<ul class="perangkat">${d.map((x) => `<li><div class="pr-isi"><b>${esc(x.nama)}</b>${x.ini ? ' <span class="ini">perangkat ini</span>' : ''}
          <span class="tiny muted">Terakhir dibuka ${esc(new Date(x.u).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}</span></div>
          ${x.ini ? '' : `<button type="button" class="btn ghost sm pr-keluar" data-id="${esc(x.id)}" data-nama="${esc(x.nama)}">Keluarkan</button>`}</li>`).join('')}</ul>` : '<p class="small muted">Belum ada perangkat tercatat.</p>';
      }).catch((err) => { q('psDaftar').innerHTML = `<p class="small muted">Daftar perangkat tidak dapat dimuat: ${esc(sync.pesanGalat(err))}</p>`; });
      pasangMata(el);
      muat();
      q('psDaftar').onclick = async (e) => {
        const b = e.target.closest('.pr-keluar');
        if (!b || b.disabled) return;
        if (!(await confirmBox(`Keluarkan ${b.dataset.nama} dari akun ini? Perangkat itu keluar dan datanya terhapus saat tersambung internet. Bila perangkatnya hilang atau dicuri, pakai "Keluarkan yang lain" lalu ganti password.`, { ok: 'Keluarkan', danger: true, title: 'Keluarkan perangkat' }))) return;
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
          if (ini) { close(); await keluarAkun({ tanpaTanya: true }); return; }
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

export function formResetPassword(email, selesai = () => {}) {
  sheet({
    title: 'Buat Password Baru',
    body: `<div id="rpMsg" role="alert"></div>
      <form id="fReset" class="grid" novalidate>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        <div>${isianKode('rpKode')}${PETUNJUK_KODE}
          <button type="button" class="link-btn" id="rpUlang">Kirim ulang kode</button></div>
        <div>${isianPassword('rpBaru', 'Password Baru', 'new-password')}${htmlSyarat('rpBaru')}</div>
        ${isianPassword('rpUlangi', 'Ulangi Password Baru', 'new-password')}
      </form>
      <p class="tiny muted" style="margin:10px 2px 0">Butuh internet. Setelah password diganti, semua perangkat lain dengan akun ini otomatis keluar.</p>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fReset" id="rpSimpan">Simpan</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('rpMsg'));
      const salah = (id, t) => { pesan(esc(t)); q(id).focus(); };
      const btn = q('rpSimpan');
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
      pasangIsianKode(q('rpKode'), () => q('rpBaru').focus());
      q('fReset').onsubmit = async (e) => {
        e.preventDefault();
        if (btn.disabled) return;
        const kode = q('rpKode').value;
        const baru = q('rpBaru').value;
        if (kode.length !== 6) return salah('rpKode', 'Masukkan 6 angka kode dari email.');
        const ep = cekPassword(baru, email);
        if (ep) return salah('rpBaru', ep);
        if (baru !== q('rpUlangi').value) return salah('rpUlangi', 'Ulangi password baru tidak sama.');
        if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
        pesan('');
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          const h = await sync.resetPassword(email, kode, baru);
          if (!h.ok) {
            q('rpKode').value = '';
            salah('rpKode', h.sisa > 0 ? `Kode salah. Sisa ${h.sisa} kali percobaan.` : 'Kode salah terlalu sering. Minta kode baru.');
            return;
          }
          localStorage.removeItem(KUNCI_WAJIB);
          btn.textContent = 'Masuk…';
          await sync.masuk(email, baru);
          close();
          toast('Password baru tersimpan. Perangkat lain sudah dikeluarkan.', 'ok');
          selesai();
        } catch (err) {
          if (el.isConnected) pesan(esc(sync.pesanGalat(err))); else toast(sync.pesanGalat(err), 'err');
        } finally { btn.disabled = false; btn.textContent = 'Simpan'; }
      };
      kirimKode();
      setTimeout(() => q('rpKode').focus(), 50);
    },
  });
}
