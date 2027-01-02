// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Layar untuk kunci data akun Pegawai dan cadangan berpassword.
// Cara kerjanya di kunci.js; kapan data dikunci dan alur ke server di sync.js (siapkanKunci).
import { I } from './ikon.js';
import { $, main, S } from './inti.js';
import { renderSetelan } from './muat.js';
import { confirmBox, lembarTanya, pesanLembar, salinTeks, sheet, toast } from './lembar.js';
import { sembunyikanNavigasi, setTopbar } from './layar.js';
import { isianPassword, mintaPin, pasangMata } from './layar-pin.js';
import { keluarAkun } from './sesi.js';
import { STORES, db } from './db.js';
import { bantuKode, bukaBerkas, kodeDariTeks, kunciBerkas } from './kunci.js';
import * as sync from './sync.js';
import { esc, todayIso } from './util.js';

/**
 * Akun ini terkunci dan kuncinya belum ada di perangkat ini. Password diminta dulu; bila password sudah di-reset sehingga tidak membukanya,
 * barulah kode pemulihan. `lanjut` mengulang siapkanKunci() lalu meneruskan masuk.
 */
export function renderKunci(st, lanjut) {
  S.giliranGo++; // layar penuh baru: batalkan layar dari modul yang masih dimuat
  sembunyikanNavigasi();
  if (st === 'gagal') { renderBelumTersambung(lanjut); return; }
  const pakaiKode = st === 'terkunci' && sync.adaSandi();
  const email = S.akun?.email || '';
  setTopbar('Kunci data', '');
  main().innerHTML = `
    <div class="welcome"><img src="icons/logo.svg" alt=""><h2>${pakaiKode ? 'Buka Data Anda' : 'Masukkan Password'}</h2>
      <p>${pakaiKode ? 'Data akun ini terkunci dengan password sebelumnya. Masukkan kode pemulihan untuk membukanya.' : 'Password akun dipakai untuk mengunci dan membuka data Anda.'}</p></div>
    <form class="card auth grid" id="fKunci" novalidate><div id="kcMsg" role="alert"></div>
      ${pakaiKode ? `<div class="field"><label for="kcKode">Kode Pemulihan</label>
        <input class="input" id="kcKode" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="kapal melati sungai …" aria-describedby="kcKet" data-tetap>
        <div class="kode-saran" id="kcSaran" data-tetap></div><p class="kode-asing" id="kcAsing" role="status"></p>
        <span class="hint" id="kcKet">8 kata Indonesia, dipisah spasi. Kode lama (24 huruf dan angka) atau password lama juga bisa dipakai di sini.</span></div>
        <div><button type="button" class="btn secondary block" id="kcPilih">${I.upload} Pilih File Kode</button>
        <input type="file" id="kcFile" accept=".txt,text/plain" class="hidden">
        <p class="j-6-2-0 tiny muted">File <b>kode-pemulihan-smarts.txt</b> yang dulu Anda unduh. File ini hanya dibaca di perangkat ini, tidak dikirim.</p></div>`
    : `<input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>${isianPassword('kcPw', 'Password Akun', 'current-password')}`}
      <button class="btn block" type="submit" id="kcBuka">${pakaiKode ? 'Buka Data' : 'Lanjut'}</button>
      ${pakaiKode ? `<details class="catatan"><summary>Tidak punya kodenya?</summary>
        <p><b>Masih ada HP atau laptop lama?</b> Masuk di sana dengan password baru. Datanya terbuka sendiri, lalu ketuk Coba lagi di sini.</p>
        <button type="button" class="btn secondary sm block" id="kcUlang">Coba lagi</button>
        <p><b>Tidak ada sama sekali?</b> Data di server tidak bisa dibuka siapa pun, termasuk pengembang. Akunnya masih bisa dipakai lagi dari awal.</p>
        <button type="button" class="btn danger-ghost sm block" id="kcKosong">Mulai dari Kosong</button></details>` : ''}
      <button type="button" class="btn ghost sm block" id="kcKeluar">Keluar / ganti akun</button></form>`;
  const f = $('#fKunci');
  const pesan = pesanLembar($('#kcMsg'));
  const btn = $('#kcBuka');
  const isian = $(pakaiKode ? '#kcKode' : '#kcPw');
  const sibuk = (ya) => { btn.disabled = ya; btn.textContent = ya ? 'Memproses…' : pakaiKode ? 'Buka Data' : 'Lanjut'; };
  const jalankan = async (fn) => {
    if (btn.disabled) return;
    if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
    pesan(''); sibuk(true);
    try { await fn(); } catch (e) { if (f.isConnected) { pesan(esc(sync.pesanGalat(e))); sibuk(false); } else toast(sync.pesanGalat(e), 'err'); }
  };
  pasangMata(f);
  isian.focus({ preventScroll: true });
  f.onsubmit = (e) => {
    e.preventDefault();
    const teks = isian.value;
    if (!teks.trim()) { pesan(pakaiKode ? 'Kode pemulihan wajib diisi.' : 'Password akun wajib diisi.'); isian.focus(); return; }
    jalankan(async () => {
      if (!pakaiKode) {
        await sync.cekPasswordAkun(teks, { salah: 'Password akun salah.' });
        sync.ingatSandi(teks);
      } else if (!(await sync.bukaKunci(teks))) throw new Error('Kode tidak cocok. Periksa lagi ejaan dan urutannya.');
      await lanjut();
    });
  };
  const bukaFile = async (file) => {
    const kode = file.size <= 20000 ? kodeDariTeks(await file.text().catch(() => '')) : '';
    if (!kode) { pesan('Tidak ada kode pemulihan di file ini. Pilih file kode-pemulihan-smarts.txt.'); return; }
    isian.value = kode;
    isian.dispatchEvent(new Event('input'));
    await jalankan(async () => {
      if (!(await sync.bukaKunci(kode))) throw new Error('Kode di file ini tidak cocok. Mungkin milik akun lain, atau sudah diganti dengan kode yang lebih baru.');
      await lanjut();
    });
  };
  $('#kcKeluar').onclick = keluar;
  if (!pakaiKode) return;
  pasangBantuKode(isian);
  $('#kcPilih').onclick = () => $('#kcFile').click();
  $('#kcFile').onchange = (e) => { const file = e.target.files[0]; e.target.value = ''; if (file) bukaFile(file); };
  $('#kcUlang').onclick = () => jalankan(lanjut);
  $('#kcKosong').onclick = async () => {
    if (!(await confirmBox('Hapus data di server dan mulai dari kosong?', { ok: 'Hapus dan Mulai', danger: true, title: 'Mulai dari Kosong', ikon: I.trash,
      akibat: [
        ['bahaya', 'Sounding, draft survey, laporan, dan Data Master di server <b>HILANG</b> dan tidak bisa dikembalikan.'],
        ['info', 'Email dan password akun tetap sama. PIN, nama, dan NIP diisi lagi.'],
      ] }))) return;
    const pw = await tanyaSandiAkun();
    if (!pw) return;
    jalankan(async () => {
      await sync.cekPasswordAkun(pw, { salah: 'Password akun salah.', coba: 3 });
      sync.ingatSandi(pw);
      await sync.kosongkanAkun();
      await lanjut();
    });
  };
}
/** Saran kata selagi kode diketik, dan tanda pada kata yang salah eja. */
function pasangBantuKode(isian) {
  const tulis = () => {
    const { saran, asing } = bantuKode(isian.value);
    $('#kcSaran').innerHTML = saran.map((x) => `<button type="button" class="chip" data-kata="${x}">${x}</button>`).join('');
    $('#kcAsing').innerHTML = asing.length ? `<span>Tidak ada di daftar kata:</span> <b data-tetap>${esc(asing.join(', '))}</b>` : '';
  };
  isian.oninput = tulis;
  $('#kcSaran').onclick = (e) => {
    const b = e.target.closest('[data-kata]');
    if (!b) return;
    isian.value = isian.value.replace(/[a-z]+$/i, `${b.dataset.kata} `);
    isian.focus();
    tulis();
  };
}
/** Sinkronisasi belum berjalan di layar ini, jadi isi perangkat yang belum terkirim tidak terhitung: tanyakan dulu. */
async function keluar() {
  let ada = false;
  for (const s of STORES) if (s !== 'kantor' && (await db.all(s)).length) { ada = true; break; }
  if (ada && !(await confirmBox('Keluar dari akun ini?', {
    ok: 'Keluar', danger: true, title: 'Keluar', ikon: I.keluar,
    akibat: [['bahaya', 'Data di perangkat ini yang belum terkirim ke server akan <b>HILANG</b>.']],
  }))) return;
  keluarAkun({ tanpaTanya: true });
}
function renderBelumTersambung(lanjut) {
  setTopbar('Masuk', '');
  main().innerHTML = `<div class="welcome"><img src="icons/logo.svg" alt=""><h2>Belum Tersambung</h2>
      <p>Data akun belum bisa diperiksa. Pastikan internet tersambung, lalu coba lagi.</p></div>
    <div class="card grid"><button type="button" class="btn block" id="kcUlang">Coba lagi</button>
      <button type="button" class="btn ghost sm block" id="kcKeluar">Keluar / ganti akun</button></div>`;
  $('#kcUlang').onclick = (e) => { e.currentTarget.disabled = true; lanjut(); };
  $('#kcKeluar').onclick = keluar;
}
/** Password akun untuk konfirmasi. Resolve null bila dibatalkan. */
function tanyaSandiAkun() {
  let pw = null;
  return lembarTanya({
    title: 'Konfirmasi',
    body: `<div id="tsMsg" role="alert"></div><form id="fTanyaSandi" class="grid" novalidate><input type="email" autocomplete="username"
      value="${esc(S.akun?.email || '')}" readonly hidden>${isianPassword('tsPw', 'Password Akun', 'current-password')}</form>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn danger" type="submit" form="fTanyaSandi">Lanjut</button>',
  }, (el, selesai) => {
    pasangMata(el);
    $('#tsPw', el).focus();
    $('#fTanyaSandi', el).onsubmit = (e) => {
      e.preventDefault();
      pw = $('#tsPw', el).value;
      if (!pw) { pesanLembar($('#tsMsg', el))('Password akun wajib diisi.'); return; }
      selesai();
    };
  }).then((ok) => (ok ? pw : null));
}

// ------------------------------------------------------------------ kode pemulihan
const htmlKode = (kode) => `<div class="kode-pulih" data-tetap translate="no" aria-label="${kode}">${kode.split(' ').map((x) => `<span>${x}</span>`).join('')}</div>
  <p class="small muted kode-urut">Simpan 8 kata ini lengkap dengan urutannya.</p>
  <div class="kode-tombol"><button type="button" class="btn secondary" data-kode="file">${I.download} Unduh</button><button type="button"
    class="btn secondary" data-kode="salin">${I.copy} Salin</button></div>`;
function simpanFileKode(kode) {
  const teks = `KODE PEMULIHAN SMARTS\n\nAkun : ${S.akun?.email || ''}\nKode : ${kode}\nDibuat: ${todayIso()}\n\nKode ini membuka data Anda bila password lupa.\nSimpan di tempat aman dan jangan diberikan kepada siapa pun, termasuk pengembang SMARTS.\n`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([teks], { type: 'text/plain' }));
  a.download = 'kode-pemulihan-smarts.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
/** Tombol simpan/salin; `sudah` dipanggil setelah salah satunya dipakai. */
function pasangKode(el, kode, sudah) {
  el.querySelector('[data-kode=file]').onclick = () => { simpanFileKode(kode); toast('File kode diunduh', 'ok'); sudah(); };
  el.querySelector('[data-kode=salin]').onclick = async () => {
    if (await salinTeks(kode)) { toast('Kode disalin. Tempel di tempat yang aman.', 'ok'); sudah(); } else toast('Kode tidak bisa disalin. Catat atau simpan sebagai file.', 'err');
  };
}

/** Sekali setelah kunci akun baru dibuat, sebelum membuat PIN. */
export function renderKodeAwal(lanjut, kode = sync.lihatKodeAwal()) {
  S.giliranGo++;
  sembunyikanNavigasi();
  setTopbar('Kode pemulihan', '');
  main().innerHTML = `
    <div class="welcome"><div class="bio-ikon" aria-hidden="true">${I.kunci}</div><h2>Simpan Kode Pemulihan</h2>
      <p>Data kerja Anda dikunci di perangkat ini sebelum dikirim. Yang tersimpan di server tidak bisa dibaca orang lain, termasuk pengembang SMARTS.</p></div>
    <div class="card auth grid">${htmlKode(kode)}
      <p class="j-0 small">Kode ini hanya diminta <b>setelah Anda membuat password baru karena lupa</b>, untuk membuka data Anda. Bila password dan kode sama-sama hilang, data tidak bisa dibuka lagi.</p>
      <button type="button" class="btn block" id="kpLanjut" disabled>Sudah Saya Simpan</button>
      <button type="button" class="btn ghost sm block" id="kpNanti">Nanti saja</button></div>`;
  const btn = $('#kpLanjut');
  pasangKode(main(), kode, () => { btn.disabled = false; });
  const selesai = () => { sync.lupakanKodeAwal(); lanjut(); };
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = 'Memproses…';
    // gagal dicatat di server: kodenya tetap berlaku, hanya pengingatnya yang masih muncul
    try { await sync.pasangKodePemulihan(kode); } catch (e) { console.warn('kode pemulihan', e); }
    selesai();
  };
  $('#kpNanti').onclick = selesai;
}

/** Kode baru dari Setelan. Kode lama baru berhenti berlaku setelah yang baru disimpan pengguna. */
export async function formKodeBaru() {
  if (S.pinBa && !(await mintaPin('membuat kode pemulihan'))) return;
  const kode = sync.kodePemulihanBaru();
  sheet({
    title: 'Kode Pemulihan Baru',
    body: `<div id="kbMsg" role="alert"></div><div class="grid">${htmlKode(kode)}
      <p class="j-0 small">Simpan kodenya dulu, lalu ketuk Pakai Kode Ini. Setelah itu kode sebelumnya tidak berlaku lagi.</p></div>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="kbPakai" disabled>Pakai Kode Ini</button>',
    onMount: (el, close) => {
      const btn = $('#kbPakai', el);
      const pesan = pesanLembar($('#kbMsg', el));
      pasangKode(el, kode, () => { btn.disabled = false; });
      btn.onclick = async () => {
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          await sync.pasangKodePemulihan(kode);
          toast('Kode pemulihan baru berlaku', 'ok');
          close();
          if (S.tab === 'setelan' && !S.view) renderSetelan();
        } catch (e) { pesan(esc(sync.pesanGalat(e))); btn.disabled = false; btn.textContent = 'Pakai Kode Ini'; }
      };
    },
  });
}

/** Akun lama: kunci data yang sudah ada di server (sync.js kunciAkunLama). */
export function formKunciLama({ potret = false } = {}) {
  if (!potret && !sync.bisaDikunci()) { toast('Data akun ini belum bisa dikunci. Pastikan internet tersambung.', 'err'); return; }
  const kode = sync.kodePemulihanBaru();
  sheet({
    title: 'Kunci Data Anda',
    body: `<div id="klMsg" role="alert"></div><form id="fKunciLama" class="grid" novalidate>
      <p class="j-0 small">Data kerja Anda akan dikunci dengan password akun, sehingga yang tersimpan di server tidak bisa dibaca orang lain, termasuk pengembang SMARTS. Cara pakainya tetap sama. Salinan lama di cadangan server terhapus sendiri paling lama 14 hari.</p>
      <p class="kl-judul">1. Simpan kode pemulihan</p>${htmlKode(kode)}
      <p class="j-0 small muted">Kode ini hanya diminta <b>setelah Anda membuat password baru karena lupa</b>, untuk membuka data Anda. Bila password dan kode sama-sama hilang, data tidak bisa dibuka lagi.</p>
      <p class="kl-judul">2. Masukkan password akun</p>
      <input type="email" autocomplete="username" value="${esc(S.akun?.email || '')}" readonly hidden>${isianPassword('klPw', 'Password Akun', 'current-password')}
      <p class="j-0 small muted">Punya HP atau laptop lain dengan akun ini? Buka SMARTS di sana dulu sampai tertulis <b>Tersinkron</b>. Setelah dikunci, perangkat itu keluar dan perlu masuk lagi.</p></form>`,
    foot: '<button type="button" class="btn ghost" data-close>Nanti saja</button><button type="submit" form="fKunciLama" class="btn" id="klKunci" disabled>Kunci Sekarang</button>',
    onMount: (el, close) => {
      const btn = $('#klKunci', el); const isian = $('#klPw', el);
      const pesan = pesanLembar($('#klMsg', el));
      pasangMata(el);
      pasangKode(el, kode, () => { btn.disabled = false; });
      $('#fKunciLama', el).onsubmit = async (e) => {
        e.preventDefault();
        if (btn.disabled) { if (btn.textContent === 'Kunci Sekarang') pesan('Simpan kode pemulihannya dulu.'); return; }
        if (!isian.value) { pesan('Password akun wajib diisi.'); isian.focus(); return; }
        if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
        pesan('');
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          const hasil = await sync.kunciAkunLama(isian.value, kode, (n, dari) => { btn.textContent = `Mengunci ${n} dari ${dari}…`; });
          if (hasil === 'sudah') {
            sessionStorage.setItem('pesanToast', 'Akun ini sudah dikunci sebelumnya. Kode yang baru saja disimpan tidak berlaku; buat kode baru di Setelan › Akun.');
            location.reload();
            return;
          }
          toast(hasil === 'selesai' ? 'Data Anda di server sudah terkunci' : 'Kunci sudah aktif. Sisa datanya dikunci otomatis saat aplikasi dibuka atau setelah masuk lagi.', 'ok');
          close();
          if (S.tab === 'setelan' && !S.view) renderSetelan();
        } catch (err) { pesan(esc(sync.pesanGalat(err))); btn.disabled = false; btn.textContent = 'Kunci Sekarang'; }
      };
    },
  });
}

// ------------------------------------------------------------------ cadangan berpassword
const MIN_CADANGAN = 8;
const MIN_ZIP = 12; // isi ZIP dikunci dengan cara yang lebih cepat ditebak komputer daripada file JSON, jadi passwordnya harus lebih panjang
/** Tanya password untuk file cadangan. video: pilihan Draft Video dari cadangan-video.js, atau null. Resolve { data: isi file (terkunci, atau apa adanya bila pengguna memilih tanpa password), sandi }, atau null bila dibatalkan. */
export async function kunciCadangan(data, video = null) {
  let hasil = null;
  const ok = await lembarTanya({
    title: 'Cadangkan Data',
    body: `<div id="cdMsg" role="alert"></div>
      ${video ? `<div class="cd-kotak cd-tetap"><div class="cd-kepala"><i class="cd-ikon"><img src="icons/logo.svg" alt="" width="30" height="30"></i><span><b>Data SMARTS</b><small>Sounding, Draft Survey, laporan, dan Data Master</small></span><em>${I.centang}<span>Selalu ikut</span></em></div></div>${video.html}
      <div class="cd-kunci">${I.gembok}<p><b>Satu password mengunci semuanya</b><small>File ini memuat nama, NIP, dan NPWP. Dengan password, isinya tidak bisa dibaca orang lain walau filenya terkirim ke mana-mana.</small></p></div>` : '<p class="j-0-0-12 small muted">File ini memuat nama, NIP, dan NPWP. Dengan password, isinya tidak bisa dibaca orang lain walau filenya terkirim ke mana-mana.</p>'}
      <form id="fCadang" class="grid${video ? ' cd-isian' : ''}" novalidate>
        ${isianPassword('cdPw', 'Password File', 'new-password')}${isianPassword('cdUlang', 'Ulangi Password File', 'new-password')}
        <p class="j-0 tiny muted" id="cdMin">Minimal 8 karakter. Catat password ini: tanpa password, filenya tidak bisa dipulihkan.</p>
        <p class="j-0 tiny muted" id="cdKetZip" hidden>Hasilnya satu file ZIP. Excel dan videonya dibuka dengan password yang sama, lewat aplikasi seperti 7-Zip atau WinRAR.</p>
      </form>
      <button type="button" class="j-a10 btn ghost sm block" id="cdTanpa">Simpan tanpa password</button>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fCadang" id="cdSimpan">Cadangkan</button>',
  }, (el, selesai) => {
    const q = (id) => $('#' + id, el);
    const pesan = pesanLembar(q('cdMsg'));
    pasangMata(el);
    const min = () => (video?.zip(el) ? MIN_ZIP : MIN_CADANGAN);
    const segar = () => { const z = video.zip(el); q('cdKetZip').hidden = !z; q('cdMin').textContent = z ? 'Minimal 12 karakter. Catat password ini: tanpa password, filenya tidak bisa dipulihkan.' : 'Minimal 8 karakter. Catat password ini: tanpa password, filenya tidak bisa dipulihkan.'; };
    if (video) video.pasang(el, segar); else q('cdPw').focus(); // ada pilihan di atasnya: jangan ditutupi papan ketik
    const sibuk = (ya) => { q('cdTanpa').disabled = ya; q('cdSimpan').disabled = ya; q('cdSimpan').textContent = ya ? 'Memproses…' : 'Cadangkan'; }; // keduanya sekaligus: jangan sampai diproses dua kali
    const proses = async (f, sandi = '') => { sibuk(true); try { await video?.isi(data, el, !!sandi); hasil = { data: await f(), sandi }; selesai(); } catch (err) { pesan(esc(err?.message || String(err))); sibuk(false); } };
    q('cdTanpa').onclick = () => proses(() => data);
    q('fCadang').onsubmit = async (e) => {
      e.preventDefault();
      if (q('cdSimpan').disabled) return;
      const pw = q('cdPw').value;
      if (pw.length < min()) { pesan(min() === MIN_ZIP ? 'Password file minimal 12 karakter karena Excel atau video ikut.' : 'Password file minimal 8 karakter.'); q('cdPw').focus(); return; }
      if (pw !== q('cdUlang').value) { pesan('Ulangi password file tidak sama.'); q('cdUlang').focus(); return; }
      pesan('');
      await proses(() => kunciBerkas(data, pw), pw);
    };
  });
  return ok ? hasil : null;
}
/** Buka file cadangan berpassword. Resolve { json, sandi }, atau null bila dibatalkan. */
export async function bukaCadangan(json) {
  let hasil = null;
  const ok = await lembarTanya({
    title: 'File Berpassword',
    body: `<div id="bcMsg" role="alert"></div><form id="fBukaCad" class="grid" novalidate>
      <p class="j-0 small muted">Masukkan password yang dibuat saat mencadangkan. Ini bukan password akun.</p>
      ${isianPassword('bcPw', 'Password File', 'off')}</form>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn" type="submit" form="fBukaCad" id="bcBuka">Buka</button>',
  }, (el, selesai) => {
    const q = (id) => $('#' + id, el);
    const pesan = pesanLembar(q('bcMsg'));
    pasangMata(el);
    q('bcPw').focus();
    q('fBukaCad').onsubmit = async (e) => {
      e.preventDefault();
      const btn = q('bcBuka');
      if (btn.disabled) return;
      if (!q('bcPw').value) { pesan('Password file wajib diisi.'); q('bcPw').focus(); return; }
      pesan('');
      btn.disabled = true; btn.textContent = 'Memproses…';
      const sandi = q('bcPw').value; const isi = await bukaBerkas(json, sandi);
      if (isi) { hasil = { json: isi, sandi }; selesai(); return; }
      pesan('Password file salah, atau filenya rusak.');
      btn.disabled = false; btn.textContent = 'Buka';
      q('bcPw').select();
    };
  });
  return ok ? hasil : null;
}
