// Kerangka layar: bilah atas, tema, menu, perpindahan layar, bahasa, dan tombol Kembali.
import { setBahasa, siapkanBahasa } from './bahasa.js';
import { db } from './db.js';
import { aturPil, pasangGeser, pasangKembali, sinkronKembali, transisi } from './gerak.js';
import { esc } from './util.js';
import { I } from './ikon.js';
import { $, $$, kalkAwal, KALKULATOR, kurangiGerak, laptop, lembarTerbuka, MAC, main, profil, S, terkunci, umum } from './inti.js';
import { saveSettings } from './data.js';
import { renderData, renderDraft, renderHitung, renderList, renderPanduan, renderSetelan, siapkanMenu } from './muat.js';
import { aturInert, toast } from './lembar.js';
import { ambilForm } from './isian.js';
import { tulisDrafLap } from './dokumen.js';
import { KV_PESAN_SESI } from './sesi.js';
import { sambungWaktu } from './waktu.js';

/** Warna bilah status HP. Halaman Masuk berkepala terang (polos), layar lain kembali ke warna semula di index.html. */
let kepalaPolos = false;

function warnaBilah() {
  $$('meta[name=theme-color]').forEach((m) => {
    m.dataset.asal ||= m.content;
    m.content = !kepalaPolos ? m.dataset.asal : document.documentElement.dataset.theme === 'dark' ? '#0b1424' : '#ffffff';
  });
}

export function setTopbar(title, sub, actions = '', { tema = true, polos = false } = {}) {
  kepalaPolos = polos;
  warnaBilah();
  $('#title').textContent = title;
  $('#subtitle').textContent = sub;
  // tombol tema di semua halaman: cepat ke terang (silau matahari di atas tangki) atau gelap (sounding malam)
  $('#topbar-actions').innerHTML = actions + (tema ? '<button class="icon-btn" id="btnTema"></button>' : '');
  // tombol kembali menempati tempat logo, di kiri judul
  $('.brand > #btnBack')?.remove();
  const kembali = $('#topbar-actions #btnBack');
  if (kembali) { kembali.classList.add('tb-kembali'); $('.brand').prepend(kembali); }
  tombolTema();
  $('#btnTema')?.addEventListener('click', gantiTema);
}

function tombolTema() {
  const b = $('#btnTema');
  if (!b) return;
  const gelap = document.documentElement.dataset.theme === 'dark';
  b.innerHTML = gelap ? I.matahari : I.bulan;
  b.title = gelap ? 'Tampilan terang' : 'Tampilan gelap';
  b.setAttribute('aria-label', b.title);
}

async function gantiTema(e) {
  const gelap = document.documentElement.dataset.theme === 'dark';
  await saveSettings({ theme: gelap ? 'light' : 'dark' });
  await transisi(applyTheme, { gaya: 'tema', asal: e?.currentTarget || $('#btnTema') });
  if (S.tab === 'setelan' && !S.view) $$('#segTheme button').forEach((x) => x.classList.toggle('active', x.dataset.v === S.settings.theme));
}

export function applyTheme() {
  const t = S.settings.theme;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  tombolTema();
  warnaBilah();
}

matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

/** Hasil akhir: di atas rincian (kolom kanan) pada laptop, menempel di atas menu bawah pada HP. */
export function tempatHasil() {
  const bar = $('.resultbar');
  const kolom = laptop() && $('.kalk-hasil');
  if (bar && kolom && bar.parentElement !== kolom) kolom.prepend(bar);
  else if (bar && !kolom && bar.parentElement !== document.body) document.body.append(bar);
}

let laptopTadi = laptop();

addEventListener('resize', () => { // jendela dilebarkan/disempitkan: isian yang sedang diketik tidak digambar ulang
  if (laptop() === laptopTadi) return;
  laptopTadi = laptop();
  if (KALKULATOR.includes(S.tab) && $('.kalk')) {
    tempatHasil();
    import('./hitung-langkah.js').then((m) => { m.kelasTampilan(); m.aturBukaIkut(); aturPil(); }); // sudah dimuat bersama kalkulatornya
  }
  if (S.tab === 'data' && !S.view && $('#list')) renderList();
  aturPil();
});

/** Menu samping laptop: lebar, atau kecil (ikon saja). Diingat per perangkat. */
const menuKecil = () => localStorage.getItem('menuKecil') === '1';

function aturMenu(kecil = menuKecil()) {
  document.documentElement.classList.toggle('menu-kecil', kecil);
  const b = $('#navLipat'); const nama = kecil ? 'Lebarkan menu' : 'Kecilkan menu'; // diterjemahkan bahasa.js, supaya ikut berganti saat bahasanya diganti
  b.setAttribute('aria-expanded', !kecil); b.setAttribute('aria-label', nama); b.title = `${nama} (${MAC ? '⌥' : 'Alt+'}0)`;
}

let gerakMenu = 0;
/** Selama .menu-gerak terpasang, lebar menu, ikon, dan tulisannya bergeser bersama (laptop.css); kapsul bilah pilihan mengikuti lebar isinya. */
function lipatMenu() {
  const kecil = !menuKecil();
  try { localStorage.setItem('menuKecil', kecil ? '1' : '0'); } catch { /* penuh */ }
  const kelas = document.documentElement.classList;
  cancelAnimationFrame(gerakMenu);
  kelas.toggle('menu-gerak', !kurangiGerak.matches);
  aturMenu(kecil);
  const mulai = performance.now();
  const ikut = () => {
    const selesai = !kelas.contains('menu-gerak') || performance.now() - mulai > 270;
    if (selesai) kelas.remove('menu-gerak');
    aturPil();
    if (!selesai) gerakMenu = requestAnimationFrame(ikut);
  };
  ikut();
}
$('#navLipat').onclick = lipatMenu;

/** Nama pemilik akun di bawah menu samping, dan pintasan tiap menu. */
function tulisNav() {
  const p = profil();
  const inisial = (p?.nama || '').split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  $('#navProfil').innerHTML = p?.nama ? `<i data-tetap>${esc(inisial)}</i><span data-tetap><b>${esc(p.nama)}</b><small>${esc(p.jabatan || '')}</small></span>` : '';
  $('#navProfil').hidden = !p?.nama;
  urutTab().forEach((t, i) => { $(`#tabbar [data-tab=${t}] .nav-teks`).dataset.pintas = `${MAC ? '⌥' : 'Alt '}${i + 1}`; });
  aturMenu();
}

$('#navProfil').onclick = () => { S.setelanTab = 'akun'; go('setelan'); };

// Pintasan keyboard: Alt+1–5 pindah menu, Alt+0 mengecilkan menu samping, Ctrl/Cmd+S menyimpan sounding, "/" ke kotak cari
document.addEventListener('keydown', (e) => {
  if (!laptop() || terkunci() || $('#tabbar').classList.contains('hidden') || lembarTerbuka().length) return;
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && /^Digit[1-5]$/.test(e.code)) {
    const t = urutTab()[+e.code.slice(5) - 1];
    if (t) { e.preventDefault(); if (t !== S.tab || S.view) go(t); }
  } else if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'Digit0') {
    e.preventDefault(); if (!e.repeat) lipatMenu();
  } else if ((MAC ? e.metaKey : e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 's' && $('#btnSimpan')) {
    e.preventDefault(); // tanpa ini browser menyimpan halamannya
    if (!e.repeat && $('#btnSimpan').offsetParent && !$('#btnSimpan').disabled) $('#btnSimpan').click();
  } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && $('#q') && !e.target.closest('input, textarea, select, [contenteditable]')) {
    e.preventDefault(); $('#q').focus();
  }
});

const urutTab = () => ['hitung', 'draft', 'data', 'panduan', 'setelan'].filter((t) => t !== 'data' || !umum());

/** arah: 1 = isi baru datang dari kanan, -1 = dari kiri; bila tidak diisi, dihitung dari urutan menu. */
/** Laporan › Draft Survey › Draft Video, dari tombol Bacaan tersimpan di DraftVision. Lembar di bawahnya (Catat Ombak) ditutup dulu; catatannya sudah disimpan tiap ketukan. */
export function keDraftVideo() {
  for (const l of [...$('#sheet-root').children].reverse()) $('[data-close]', l)?.click();
  Object.assign(S, { dataTab: 'bacaan', q: '' }); S.saring.mode = 'semua';
  return go('data');
}
document.addEventListener('smarts:keDraftVideo', keDraftVideo);

export function go(tab, { keepView = false, arah } = {}) {
  if (!urutTab().includes(tab)) { tab = 'hitung'; keepView = false; } // menu Laporan khusus pegawai
  // pindah tab saat mengisi BA: simpan isian terakhir agar bisa dilanjutkan
  if (S.view === 'lap' && !keepView && $('#fLap')) { Object.assign(S.lap, ambilForm($('#fLap'))); tulisDrafLap(true); }
  const geser = arah ?? Math.sign(urutTab().indexOf(tab) - urutTab().indexOf(S.tab));
  S.tab = tab;
  if (KALKULATOR.includes(tab)) try { localStorage.setItem('jenisHitung', tab === 'draft' ? 'draft' : 'sounding'); } catch { /* penuh */ }
  if (!keepView) S.view = null;
  $$('#tabbar button').forEach((b) => { const ya = b.dataset.tab === tab; b.classList.toggle('active', ya); if (ya) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#tabbar').classList.remove('hidden');
  $('#tabbar').classList.toggle('umum', umum());
  $('#tabbar').style.setProperty('--tab', urutTab().indexOf(tab));
  tulisNav();
  const gaya = ['with-result', 'ringkas', 'polos'].filter((k) => main().classList.contains(k));
  main().classList.remove(...gaya);
  $$('.fab, .resultbar').forEach((e) => e.remove());
  const giliran = ++S.giliranGo;
  const lanjut = () => {
    if (giliran !== S.giliranGo) return; // sudah pindah menu lagi sebelum modulnya selesai dimuat
    if (!KALKULATOR.includes(tab)) main().classList.remove(...gaya); // kalkulator mengatur kelasnya sendiri
    animasiMasuk(main(), geser);
    window.scrollTo({ top: 0, behavior: 'instant' });
    sinkronKembali();
    siapkanMenu();
  };
  const r = ({ hitung: renderHitung, draft: renderDraft, data: renderData, panduan: renderPanduan, setelan: renderSetelan })[tab]();
  if (!r?.then) return lanjut();
  main().classList.add(...gaya); // selagi modulnya dimuat layar lama masih terlihat: jangan sampai petunjuknya muncul dan isinya bergeser
  return r.then(lanjut, (e) => { console.error('memuat menu', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
}

$('#tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  if (b.dataset.tab !== S.tab) navigator.vibrate?.(8);
  else if (!S.view) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; } // menu yang sama: cukup kembali ke atas
  go(b.dataset.tab);
});

/** Isi baru masuk dari arah perpindahannya (arah 0: naik perlahan), sehingga terasa bersambung. */
export function animasiMasuk(el = main(), arah = 0) {
  el.classList.remove('masuk', 'dari-kanan', 'dari-kiri');
  void el.offsetWidth;
  el.classList.add(arah > 0 ? 'dari-kanan' : arah < 0 ? 'dari-kiri' : 'masuk');
  clearTimeout(el._masuk);
  el._masuk = setTimeout(() => el.classList.remove('masuk', 'dari-kanan', 'dari-kiri'), 400);
  aturPil();
}

/** Pindah pilihan di bilah segmen tanpa menggambar ulang bilahnya: kapsulnya bergeser ke pilihan baru. */
export function pilihSeg(seg, btn) {
  const semua = $$('button', seg);
  const arah = Math.sign(semua.indexOf(btn) - semua.findIndex((x) => x.classList.contains('active')));
  semua.forEach((x) => { x.classList.toggle('active', x === btn); if (x.hasAttribute('aria-selected')) x.setAttribute('aria-selected', x === btn); });
  aturPil();
  return arah;
}

// tombol Kembali HP: tutup lembar teratas, keluar dari form, lalu ke kalkulator; baru sesudah itu keluar aplikasi
pasangKembali({
  kedalaman: () => lembarTerbuka().length + ($('#sheet-root .pd-layar.penuh') ? 1 : 0)
    + (S.coba && S.view !== 'coba' ? 2 : 0) // mode coba: Masuk, layar pembuka, lalu menunya
    + (S.view ? 1 : 0) + (KALKULATOR.includes(S.tab) ? 0 : 1),
  mundur: () => {
    if (terkunci()) return false;
    const video = $('#sheet-root .pd-layar.penuh .pd-penuh'); // video layar penuh di atas lembarnya
    if (video) { video.click(); return true; }
    const atas = lembarTerbuka().pop();
    if (atas) { const x = $('[data-close]', atas); x?.click(); return !atas.isConnected; }
    if (S.view && $('#btnBack')) { $('#btnBack').click(); return true; }
    if (!KALKULATOR.includes(S.tab)) { go(kalkAwal()); return true; }
    const pilihan = S.coba && $('#bilahCoba [data-coba=pilihan]');
    if (pilihan) { pilihan.click(); return true; }
    return false;
  },
});

new MutationObserver(() => { aturInert(); sinkronKembali(); }).observe($('#sheet-root'), { childList: true });

// Pembaca layar: label "<div class=field><label>Nama</label><input>" disambungkan ke isiannya (for/id), sekaligus
// mengetuk label memfokuskan isian. Hanya bila field berisi tepat satu isian teks/pilihan (bukan grup radio).
let nomorLabel = 0;

function sambungLabel() {
  for (const lab of document.querySelectorAll('.field > label:not([for]):not(.switch)')) {
    const isian = lab.parentElement.querySelectorAll(':scope > :is(input, select, textarea), :scope > .pw-wrap > input, :scope > .input-wrap > :is(input, select)');
    if (isian.length !== 1 || /^(radio|checkbox|hidden)$/.test(isian[0].type) || lab.querySelector('input, select, textarea')) continue;
    const el = isian[0];
    if (!el.id) el.id = `isian-${++nomorLabel}`;
    lab.htmlFor = el.id;
  }
}

let antreLabel = false;

// isian angka di menu dan lembar mana pun: titik dan koma dibacakan ulang di bawah kolomnya (angka.js, dimuat saat pertama diperlukan)
document.addEventListener('focusin', (e) => {
  if (e.target.matches('input[inputmode="decimal"]')) import('./angka.js').then((m) => m.bacakan(e.target)).catch(() => {});
});
// tombol ± (TOMBOL_TANDA): papan ketik angka iPhone tidak punya minus
document.addEventListener('pointerdown', (e) => { if (e.target.closest('.isi-tanda')) e.preventDefault(); }); // papan ketik tetap terbuka
document.addEventListener('click', (e) => {
  const inp = e.target.closest('.isi-tanda')?.parentElement.querySelector('input');
  if (!inp) return;
  const v = inp.value.trim();
  inp.value = /^[-−]/.test(v) ? v.slice(1) : `-${v.replace(/^\+/, '')}`;
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.focus();
});

new MutationObserver(() => { if (!antreLabel) { antreLabel = true; queueMicrotask(() => { antreLabel = false; sambungLabel(); sambungWaktu(); }); } })
  .observe(document.body, { childList: true, subtree: true });

pasangGeser(main(), {
  boleh: () => !S.view && !$('#tabbar').classList.contains('hidden') && !terkunci() && !$('#sheet-root').children.length,
  tetangga: (arah) => urutTab()[urutTab().indexOf(S.tab) + arah] || null,
  pindah: (tab, arah) => { navigator.vibrate?.(8); go(tab, { arah }); },
});

document.addEventListener('click', (e) => {
  const x = e.target.closest('[data-tutup-alert]');
  if (!x) return;
  x.closest('.alert').remove();
  if (x.dataset.tutupAlert === 'sesi') db.kvSet(KV_PESAN_SESI, true); // tidak muncul lagi sampai masuk dan berakhir lagi
});

/** Satu tombol tambah per layar: yang lama selalu dibuang dulu agar tidak menumpuk saat digambar ulang.
 *  Di HP berupa baris penuh yang menempel di atas menu bawah; di laptop di kanan atas (laptop.css). */
export function pasangFab(html, fn) {
  $$('.fab').forEach((e) => e.remove());
  const fab = document.createElement('div');
  fab.className = 'fab';
  fab.innerHTML = `<button type="button" class="btn">${html}</button>`;
  fab.firstChild.onclick = fn;
  document.body.appendChild(fab);
  yFab = scrollY;
}

// menggulir ke bawah: barisnya hilang supaya kartu terbaca penuh; menggulir ke atas atau sampai ujung daftar: muncul lagi.
// Satu pemantau untuk semua tombol: bila dipasang per tombol, pemantau tombol yang sudah dibuang menumpuk setiap pindah menu.
let yFab = 0;

addEventListener('scroll', () => {
  const fab = $('.fab');
  const d = scrollY - yFab;
  if (!fab || Math.abs(d) < 8) return;
  fab.classList.toggle('turun', d > 0 && scrollY > 40 && scrollY + innerHeight < document.documentElement.scrollHeight - 40);
  yFab = scrollY;
}, { passive: true });

// kamus dimuat dulu, baru layar dipudarkan: transisinya tidak tertahan menunggu berkas
export const gantiBahasa = async (v, sekalian) => { await siapkanBahasa(v); await transisi(async () => { await setBahasa(v); sekalian?.(); aturPil(); }); await db.kvSet('bahasa', v); };

// kamus dimuat sejak jari menyentuh pilihan bahasa (sebelum klik), jadi transisinya langsung jalan tanpa jeda
export const pramuatBahasa = (el) => el?.addEventListener('pointerdown', (e) => {
  const v = e.target.closest('[data-v]')?.dataset.v ?? (e.target.tagName === 'SELECT' ? 'en' : null);
  if (v && v !== 'id') siapkanBahasa(v).catch(() => {});
}, { passive: true });

export function sembunyikanNavigasi() {
  $('#tabbar').classList.add('hidden');
  $$('.fab, .resultbar').forEach((e) => e.remove());
  main().classList.remove('with-result', 'ringkas', 'polos');
}

/** Empat potong logo yang berganti bentuk (kapal, ikan, kincir, paus, dan seterusnya); gerakannya di css/app.css (.lg). Tidak menunjukkan kemajuan, karena kemajuannya memang tidak diukur. */
const LOGO_MUAT = `<svg class="lg" viewBox="-100 -100 200 200" aria-hidden="true"><g class="lg-ayun"><g class="lg-putar"><g class="lg-kepak">${[1, 2, 3, 4].map((n) => `<path class="lg-${n}" d="M0 0H64A64 64 0 0 1 0 64z"/>`).join('')}<circle class="lg-mata" r="5"/></g></g></g></svg>`;
export function renderMemuat(teks) {
  S.giliranGo++; // layar penuh baru: batalkan layar dari modul yang masih dimuat
  sembunyikanNavigasi();
  setTopbar('Sounding, Measurement And Reporting for Tanks & Ships', '', '', { tema: false }); // tulisannya cukup sekali, di bawah gambar
  main().innerHTML = `<div class="muat" role="status">${LOGO_MUAT}<p>${esc(teks)}</p></div>`;
}

export const KODE_BAHASA = { id: 'ID', en: 'EN', zh: '中文' };
