// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Koreksi trim dan heel tangki kapal dari tabel koreksi kapal.
import { esc, fmtRaw, isNum, parseNum, round } from './util.js';
import { $, $$, sheet } from './app.js';

/** Nilai di antara dua kolom tabel (interpolasi linier). Kolom kedua boleh kosong bila x tepat pada kolom pertama. */
export function sela(x, x1, y1, x2, y2) {
  if (![x, x1, y1].every(isNum)) return NaN;
  if (x === x1) return y1;
  if (![x2, y2].every(isNum) || x1 === x2) return NaN;
  return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
}
/** Koreksi trim + heel dalam mm bulat, atau NaN bila belum lengkap. Kapal rata (0) tidak memerlukan tabel. */
export function koreksiKapal({ depan, belakang, trim, heel, dataHeel }) {
  const t = round(belakang - depan, 3);
  const kt = t === 0 ? 0 : sela(t, ...trim);
  const kh = !isNum(heel) || heel === 0 ? 0 : sela(heel, ...dataHeel);
  return { t, kt, kh, total: round(kt + kh, 0) };
}

let isian = {}; // tetap terisi untuk tangki berikutnya di kapal yang sama
const kolom = (k, label, unit) => `<div class="field"><label for="tr-${k}">${label}</label><div class="input-unit"><input class="input num" id="tr-${k}" data-tr="${k}" inputmode="text" autocomplete="off" value="${esc(isian[k] || '')}"><span class="unit">${unit}</span></div></div>`;

export function bukaTrim(pakai) {
  sheet({
    title: 'Koreksi Trim dan Heel',
    body: `<div class="grid g2">${kolom('depan', 'Draft haluan', 'm')}${kolom('belakang', 'Draft buritan', 'm')}</div>
      <p class="small" style="margin:12px 2px"><span>Trim</span> <b id="trTrim" data-tetap>–</b></p>
      <p class="small muted" style="margin:0 2px 8px">Dari tabel koreksi trim, salin dua kolom yang mengapit trim ini pada tinggi cairan yang sama. Trim ke buritan bernilai plus, ke haluan minus.</p>
      <div class="grid g2">${kolom('t1', 'Trim kolom 1', 'm')}${kolom('k1', 'Koreksi kolom 1', 'mm')}${kolom('t2', 'Trim kolom 2', 'm')}${kolom('k2', 'Koreksi kolom 2', 'mm')}</div>
      <details class="help" style="margin-top:12px" ${isian.heel ? 'open' : ''}><summary>Kapal miring ke kiri atau kanan (heel/list)</summary>
        <div class="grid g2">${kolom('heel', 'Heel saat ini', '°')}<span></span>${kolom('h1', 'Heel kolom 1', '°')}${kolom('g1', 'Koreksi kolom 1', 'mm')}${kolom('h2', 'Heel kolom 2', '°')}${kolom('g2', 'Koreksi kolom 2', 'mm')}</div>
        <p class="tiny muted">Tanda plus atau minus mengikuti tabel kapal.</p></details>
      <div class="alert warn hidden" id="trLuar" style="margin:12px 0 0"><span>Trim atau heel berada di luar kedua kolom. Pilih dua kolom yang mengapitnya agar koreksinya tepat.</span></div>
      <div class="alert info" style="margin:12px 0 0"><span><span>Koreksi yang dipakai</span>: <b id="trHasil" data-tetap>–</b></span></div>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="trPakai" disabled>Pakai</button>',
    onMount: (el, close) => {
      let h;
      const hitung = () => {
        const v = (k) => parseNum(isian[k]);
        h = koreksiKapal({ depan: v('depan'), belakang: v('belakang'), trim: [v('t1'), v('k1'), v('t2'), v('k2')], heel: v('heel'), dataHeel: [v('h1'), v('g1'), v('h2'), v('g2')] });
        // heel diisi tetapi bukan angka: jangan dianggap nol
        if (String(isian.heel || '').trim() && !isNum(v('heel'))) h.total = NaN;
        $('#trTrim', el).textContent = isNum(h.t) ? `${fmtRaw(h.t)} m` : '–';
        $('#trHasil', el).textContent = isNum(h.total) ? `${fmtRaw(h.total)} mm` : '–';
        const luar = (x, a, b) => [x, a, b].every(isNum) && x !== a && x !== b && (x - a) * (x - b) > 0;
        $('#trLuar', el).classList.toggle('hidden', !((h.t !== 0 && luar(h.t, v('t1'), v('t2'))) || (v('heel') && luar(v('heel'), v('h1'), v('h2')))));
        $('#trPakai', el).disabled = !isNum(h.total);
      };
      $$('[data-tr]', el).forEach((i) => { i.oninput = () => { isian[i.dataset.tr] = i.value; hitung(); }; });
      $('#trPakai', el).onclick = () => { pakai(h.total); close(); };
      hitung();
    },
  });
}
