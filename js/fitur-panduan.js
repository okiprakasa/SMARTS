// Dimuat saat dibutuhkan (lihat fitur() di muat.js) agar pembukaan awal lebih ringan.
import { aturPil } from './gerak.js';
import { tandaiIstilah } from './tandai-istilah.js';
import { hitung } from './calc.js';
import { bukaBagian, htmlPanduan, pasangPanduan } from './panduan.js';
import { pasangAsisten } from './asisten.js';
import { cuplikan, kena, polaCari } from './sorot.js';
import { esc } from './util.js';
import { I } from './ikon.js';
import { $, $$, main, S, umum } from './inti.js';
import { saveSettings } from './data.js';
import { bukaContohLaporan, bukaMasukan } from './muat.js';
import { htmlCatatanKeliru, toast } from './lembar.js';
import { animasiMasuk, go, pilihSeg, setTopbar } from './layar.js';
import { ambilForm } from './isian.js';
import { calcInput } from './isian-hitung.js';
import { tulisDrafLap } from './dokumen.js';

// ================================================================== PANDUAN
export const SUB_PANDUAN = [['panduan', 'Panduan'], ['istilah', 'Istilah'], ['latihan', 'Latihan']];

export function renderPanduan() {
  const tab = S.panduanTab;
  if (perluMuat(tab)) { // isinya dimuat dulu, baru layarnya diganti: animasinya tidak menggeser layar kosong
    const giliran = S.giliranGo;
    return MODUL[tab]().catch(() => { gagalMuat[tab] = true; }).then(() => {
      if (giliran === S.giliranGo && S.tab === 'panduan') return renderPanduan();
    }).finally(() => { delete gagalMuat[tab]; });
  }
  setTopbar('Belajar', 'Sounding, draft survey, dan cara memakai aplikasi', S.view === 'panduan' ? `<button class="icon-btn" id="btnBack" aria-label="Kembali">${I.back}</button>` : '');
  main().innerHTML = `<div class="j-b12 seg" id="segPanduan" role="tablist" aria-label="Bagian panduan">
      ${SUB_PANDUAN.map(([k, l]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === S.panduanTab}" class="${k === S.panduanTab ? 'active' : ''}">${l}</button>`).join('')}
    </div><div id="isiPanduan"></div>${htmlCatatanKeliru('Panduan, istilah, dan latihan disusun untuk belajar dan bisa saja keliru atau tertinggal dari peraturan terbaru.')}`;
  $('#btnLaporKeliru').onclick = () => bukaMasukan('bug');
  $('#segPanduan').onclick = (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b || b.dataset.t === S.panduanTab) return;
    const tab = S.panduanTab = b.dataset.t;
    const arah = pilihSeg($('#segPanduan'), b);
    const el = $('#isiPanduan');
    const tampil = () => {
      if (!el.isConnected || S.panduanTab !== tab) return; // sudah pindah lagi sebelum isinya selesai dimuat
      renderIsiPanduan();
      window.scrollTo({ top: 0, behavior: 'instant' });
      animasiMasuk(el, arah);
    };
    // isi lama tetap diam sampai isi barunya siap, supaya tidak berganti di tengah animasi
    if (perluMuat(tab)) MODUL[tab]().then(tampil).catch(kabarGagal); else tampil();
  };
  $('#segPanduan').addEventListener('pointerdown', (e) => { // dimuat sejak jari menyentuh, sebelum klik
    const tab = e.target.closest('button[data-t]')?.dataset.t;
    if (perluMuat(tab)) MODUL[tab]().catch(() => {});
  }, { passive: true });
  renderIsiPanduan();
  aturPil();
  if (!S.settings.panduanDilihat) saveSettings({ panduanDilihat: true });
}

let istilah = null; // modul istilah.js setelah dimuat
const muatIstilah = async () => { istilah = await import('./istilah.js'); return istilah; };
let latihan = null;
/** Istilah, soal, dan terjemahannya baru dimuat saat tabnya dibuka. Sesudah dimuat, isinya digambar langsung tanpa jeda. */
const MODUL = { istilah: muatIstilah, latihan: async () => { latihan = await import('./latihan.js'); } };
const gagalMuat = {};
const perluMuat = (tab) => !!MODUL[tab] && !(tab === 'istilah' ? istilah : latihan) && !gagalMuat[tab];
const kabarGagal = () => toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err');

export function renderIsiPanduan() {
  const el = $('#isiPanduan');
  const tab = S.panduanTab;
  if (gagalMuat[tab]) { kabarGagal(); return; }
  if (tab === 'latihan') { latihan.pasangLatihan(el); return; }
  if (tab === 'istilah') { el.innerHTML = istilah.htmlIstilah(); istilah.pasangIstilah(el); return; }
  let tinggi = null;
  try { if (!S.calc.contoh) tinggi = hitung(calcInput(S.calc), S.settings.opts).tinggiTerkoreksiMm ?? null; } catch { /* kalkulator kosong */ }
  el.innerHTML = htmlCari() + htmlPanduan({
    tinggi,
    contoh: umum() ? '' : `<button type="button" class="card pd-link"
      id="btnContohLaporan"><i class="ik k-dokumen">${I.doc}</i><span><b>Contoh Laporan Jadi</b><br><span
        class="small muted">Lihat PDF Laporan Hitung, BA, Berat Kapal, dan Berat Muatan dari data fiktif</span></span>${I.chevron}</button>`,
  });
  pasangPanduan(el);
  $('#btnContohLaporan', el)?.addEventListener('click', () => bukaContohLaporan());
  tandaiIstilah(el); // bahasa lain: ditandai sesudah teksnya diterjemahkan
  pasangAsisten(el, bukaBagian);
  pasangCari(el);
}

// ------------------------------------------------------------------ kotak cari di Panduan
const htmlCari = () => `<input class="input search cari-setelan" id="cariPanduan" type="search" data-sorot="#hasilPanduan, .pd-topik"
  placeholder="Cari di panduan…" aria-label="Cari di panduan…" value="${esc(S.qPanduan || '')}">
    <div id="hasilPanduan" role="status"></div>`;
const BLOK = 'summary, p, li, h3, h4, tr, dt, dd, figcaption, caption, code, .pd-terms > div > *';
/** Isi satu bagian per paragraf atau baris: [{ el, teks }], menurut bahasa yang sedang tampil. */
function bacaBagian(sec) {
  const blok = new Map();
  const jalan = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
  while (jalan.nextNode()) {
    const n = jalan.currentNode; const p = n.parentElement;
    if (!n.data.trim() || p.closest('svg, #sampOut')) continue;
    const el = p.closest(BLOK) || p; const sel = p.closest('td, th');
    const lalu = blok.get(el);
    blok.set(el, { sel, teks: lalu ? lalu.teks + (sel !== lalu.sel ? ' ' : '') + n.data : n.data });
  }
  return [...blok].map(([el, x]) => ({ el, teks: x.teks.replace(/\s+/g, ' ').trim() }));
}
/** Semua kata harus ada di bagian itu; yang judulnya cocok tampil lebih dulu. Istilah yang cocok ditawarkan di bawahnya. */
function pasangCari(root) {
  const inp = $('#cariPanduan', root); const hasil = $('#hasilPanduan', root);
  let temu = []; let istilahGagal = false;
  /** Istilah dimuat saat kotak cari dipakai; hasilnya ditulis ulang begitu siap. */
  const siapkanIstilah = () => muatIstilah().catch(() => { istilahGagal = true; })
    .then(() => { if (inp.isConnected && inp.value && (istilah || !hasil.firstChild)) tulis(); });
  const tulis = () => {
    S.qPanduan = inp.value;
    const pola = polaCari(inp.value);
    if (!pola.length) { temu = []; hasil.innerHTML = ''; return; }
    const frasa = new RegExp(pola.map((re) => `(?:${re.source})`).join('\\s+'), 'giu');
    temu = $$('.pd-grup .acc', root).map((sec) => {
      const blok = bacaBagian(sec); const judul = blok[0]?.teks || '';
      if (!pola.every((re) => blok.some((b) => kena(re, b.teks)))) return null;
      const jml = (b) => pola.filter((re) => kena(re, b.teks)).length + (kena(frasa, b.teks) ? 0.5 : 0); // kata yang berurutan persis lebih diutamakan
      const isi = blok.slice(1).reduce((a, b) => (jml(b) > (a ? jml(a) : 0) ? b : a), null); // paragraf yang memuat kata terbanyak
      return { id: sec.id.slice(3), judul, isi, grup: $('summary b', sec.closest('.pd-grup')).textContent, nilai: jml(blok[0]) * 10 + (isi ? jml(isi) : 0) };
    }).filter(Boolean).sort((a, b) => b.nilai - a.nilai).slice(0, 8);
    const ist = istilah?.cariKataIstilah(inp.value).slice(0, 4) || [];
    if (!istilah && !istilahGagal) siapkanIstilah();
    if (!istilah && !istilahGagal && !temu.length) { hasil.innerHTML = ''; return; } // belum tentu tidak ditemukan
    hasil.innerHTML = temu.length || ist.length ? `<div class="card cari-hasil">${temu.map((t, i) =>
      `<button type="button" class="pd-link" data-i="${i}"><span data-tetap><b>${esc(t.judul)}</b><small>${esc(t.grup)}</small>${t.isi
        ? `<small class="cari-cuplik">${esc(cuplikan(t.isi.teks, kena(frasa, t.isi.teks) ? [frasa] : pola))}</small>`
        : ''}</span>${I.chevron}</button>`).join('')}
      ${ist.map((x) => `<button type="button" class="pd-link"
        data-ist="${x.id}"><span><b data-tetap>${esc(x.nama)}</b><small>Istilah</small><small class="cari-cuplik"
          data-tetap>${esc(x.singkat)}</small></span>${I.chevron}</button>`).join('')}</div>`
      : '<p class="j-0-4-12 small muted">Tidak ditemukan. Coba kata lain.</p>';
  };
  inp.oninput = tulis;
  inp.onfocus = () => { if (!istilah) muatIstilah().catch(() => {}); if (inp.value && !hasil.firstChild) tulis(); }; // hasilnya tertutup setelah dipilih; katanya tetap ditandai di isi panduan
  hasil.onclick = (e) => {
    const t = temu[e.target.closest('[data-i]')?.dataset.i];
    if (!t) return;
    hasil.innerHTML = '';
    bukaBagian(t.id);
    if (!t.isi) return;
    for (let d = t.isi.el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    t.isi.el.scrollIntoView({ block: 'center' });
  };
  if (inp.value) setTimeout(() => { if (inp.isConnected) tulis(); }, 0); // sesudah teksnya diterjemahkan
}

export function bukaPanduan(bagian = '') {
  S.panduanTab = 'panduan';
  const dariLap = S.view === 'lap';
  const gulir = window.scrollY;
  if (dariLap) {
    Object.assign(S.lap, ambilForm($('#fLap'))); tulisDrafLap(true);
    S.view = 'panduan';
    $$('.fab, .resultbar').forEach((e) => e.remove());
    renderPanduan();
    animasiMasuk(main(), 1);
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('#btnBack').onclick = () => {
      S.view = 'lap';
      go('data', { keepView: true, arah: -1 });
      window.scrollTo({ top: gulir, behavior: 'instant' });
    };
  }
  const keBagian = () => {
    if (bagian) bukaBagian(bagian);
  };
  if (dariLap) keBagian(); else Promise.resolve(go('panduan')).then(keBagian);
}
