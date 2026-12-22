// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Dipisah dari app.js agar pembukaan awal lebih ringan.
import { aturPil } from './gerak.js';
import { htmlIstilah, pasangIstilah, tandaiIstilah } from './istilah.js';
import { hitung } from './calc.js';
import { bukaBagian, htmlPanduan, pasangPanduan } from './panduan.js';
import { pasangAsisten } from './asisten.js';
import {
  toast,  $, $$, I, S, ambilForm, animasiMasuk, bukaContohLaporan, bukaMasukan, calcInput, go, htmlCatatanKeliru, main, pilihSeg, saveSettings, setTopbar, tulisDrafLap, umum,
} from './app.js';

// ================================================================== PANDUAN
export const SUB_PANDUAN = [['panduan', 'Panduan'], ['istilah', 'Istilah'], ['latihan', 'Latihan']];

export function renderPanduan() {
  setTopbar('Panduan', 'Sounding, draft survey, dan cara memakai aplikasi', S.view === 'panduan' ? `<button class="icon-btn" id="btnBack" aria-label="Kembali">${I.back}</button>` : '');
  main().innerHTML = `<div class="seg" id="segPanduan" role="tablist" aria-label="Bagian panduan" style="margin-bottom:12px">
      ${SUB_PANDUAN.map(([k, l]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${k === S.panduanTab}" class="${k === S.panduanTab ? 'active' : ''}">${l}</button>`).join('')}
    </div><div id="isiPanduan"></div>${htmlCatatanKeliru('Panduan, istilah, dan latihan disusun untuk belajar dan bisa saja keliru atau tertinggal dari peraturan terbaru.')}`;
  $('#btnLaporKeliru').onclick = () => bukaMasukan('bug');
  $('#segPanduan').onclick = (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b || b.dataset.t === S.panduanTab) return;
    S.panduanTab = b.dataset.t;
    const arah = pilihSeg($('#segPanduan'), b);
    renderIsiPanduan();
    window.scrollTo({ top: 0, behavior: 'instant' });
    animasiMasuk($('#isiPanduan'), arah);
  };
  renderIsiPanduan();
  aturPil();
  if (!S.settings.panduanDilihat) saveSettings({ panduanDilihat: true });
}

export function renderIsiPanduan() {
  const el = $('#isiPanduan');
  if (S.panduanTab === 'istilah') { el.innerHTML = htmlIstilah(); pasangIstilah(el); return; }
  if (S.panduanTab === 'latihan') { // soal dan terjemahannya baru dimuat saat tab ini dibuka
    import('./latihan.js').then((m) => { if (el.isConnected && S.panduanTab === 'latihan') m.pasangLatihan(el); })
      .catch(() => toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'));
    return;
  }
  let tinggi = null;
  try { if (!S.calc.contoh) tinggi = hitung(calcInput(S.calc), S.settings.opts).tinggiTerkoreksiMm ?? null; } catch { /* kalkulator kosong */ }
  el.innerHTML = htmlPanduan({ tinggi, contoh: umum() ? '' : `<button type="button" class="card pd-link" id="btnContohLaporan"><i class="ik k-dokumen">${I.doc}</i><span><b>Contoh Laporan Jadi</b><br><span class="small muted">Lihat PDF Laporan Hitung dan BA dari data fiktif</span></span>${I.chevron}</button>` });
  pasangPanduan(el);
  $('#btnContohLaporan', el)?.addEventListener('click', () => bukaContohLaporan());
  tandaiIstilah(el); // bahasa lain: ditandai sesudah teksnya diterjemahkan
  pasangAsisten(el, bukaBagian);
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
