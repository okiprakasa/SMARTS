// Dimuat bersama fitur-draft.js: dua lembar bantu pengisian Draft Survey, yaitu pencatat ombak satu titik draft dan jumlah sounding tangki kapal.
// Hitungannya di draft.js (rataOmbak, tangkiKapal, jumlahTangki); lembar ini hanya mengembalikan hasilnya ke kalkulator.
import { esc, fmt, isNum, parseNum, round, waktuPendek } from './util.js';
import { PENGURANG, jumlahTangki, rataOmbak } from './draft.js';
import { $, $$, I, opt, sheet, toast } from './app.js';

const SISI = [['atas', 'Air tertinggi'], ['bawah', 'Air terendah']];
const JANGKAU = 100; // cm di atas dan di bawah titik tengah
const cm = (v) => Math.round(v * 100);

/**
 * Pencatat ombak: ketuk angka setiap kali air terbaca. Tinggi daftar angka, keping, dan hasilnya tetap,
 * supaya tidak ada angka yang bergeser saat diketuk.
 * angka = draft yang sudah diketik; catatan = { atas: [], bawah: [] } dalam meter; ubah(catatan) tiap ketukan; pakai(draft) saat selesai.
 */
export function bukaOmbak({ label, angka, catatan, ubah, pakai }) {
  const c = { atas: [...(catatan?.atas || [])], bawah: [...(catatan?.bawah || [])] };
  const semua = () => [...c.atas, ...c.bawah];
  sheet({
    title: `Catat Ombak: ${label}`,
    body: '<div class="om" id="omIsi"></div>',
    foot: `<button class="btn ghost" data-close>Tutup</button><button class="btn" id="omPakai" disabled>${I.centang} Pakai Angka</button>`,
    onMount: (el, close) => {
      const isi = $('#omIsi', el);
      const tulis = () => {
        const r = rataOmbak(c); const n = (v) => (isNum(v) ? fmt(v, 3) : '–');
        for (const [s] of SISI) {
          const banyak = {}; for (const v of c[s]) banyak[cm(v)] = (banyak[cm(v)] || 0) + 1;
          for (const b of $$(`.om-angka[data-s=${s}] button`, isi)) { const x = banyak[b.dataset.cm]; b.classList.toggle('ada', !!x); if (x) b.dataset.n = x; else delete b.dataset.n; }
          const k = $(`.om-keping[data-s=${s}]`, isi);
          k.innerHTML = c[s].map((v, i) => `<button type="button" class="chip" data-i="${i}" aria-label="Hapus bacaan ${fmt(v, 2)}"><span data-tetap>${fmt(v, 2)}</span>${I.x}</button>`).join('') || '<span class="small muted">Belum ada</span>';
          k.scrollLeft = k.scrollWidth;
          $(`[data-rata=${s}]`, isi).textContent = n(r[s]);
        }
        $('[data-rata=draft]', isi).textContent = isNum(r.draft) ? `${n(r.draft)} m` : '–';
        const terbalik = r.atas < r.bawah;
        const satu = SISI.find(([s]) => c[s].length === 1);
        $('#omSaran', isi).innerHTML = terbalik ? `<b class="om-salah">Air tertinggi lebih rendah daripada air terendah. Kemungkinan kolomnya tertukar.</b>`
          : !isNum(r.draft) ? 'Setiap ada ombak, ketuk angka tertinggi di kiri dan angka terendah di kanan.'
            : satu ? `${satu[1]} baru satu bacaan. Tambah beberapa lagi supaya hasilnya lebih teliti.` : 'Hasilnya tengah antara kedua rata-rata.';
        $('#omPakai', el).disabled = !isNum(r.draft) || terbalik;
      };
      const mulai = (pusat) => {
        const batas = [cm(pusat) - JANGKAU, cm(pusat) + JANGKAU, ...semua().map(cm)];
        const [dari, sampai] = [Math.max(0, Math.min(...batas)), Math.max(...batas)];
        const angkaCm = Array.from({ length: sampai - dari + 1 }, (_, i) => sampai - i);
        isi.innerHTML = `<div class="om-dua">${SISI.map(([s, l]) => `<div class="om-kolom ${s}"><h4>${l}</h4>
            <div class="om-angka" data-s="${s}" role="group" aria-label="${l}">${angkaCm.map((x) => `<button type="button" data-cm="${x}" tabindex="${x === cm(pusat) ? 0 : -1}" class="num${x % 10 ? '' : ' puluh'}" data-tetap>${fmt(x / 100, 2)}</button>`).join('')}</div>
            <div class="om-keping" data-s="${s}"></div></div>`).join('')}</div>
          <div class="sa-hitung" aria-live="polite"><span><small>Rata-rata tertinggi</small><b data-rata="atas" data-tetap></b></span><span><small>Rata-rata terendah</small><b data-rata="bawah" data-tetap></b></span><span class="jadi"><small>Draft</small><b data-rata="draft" data-tetap></b></span></div>
          <p class="small om-saran" id="omSaran"></p>`;
        for (const [s] of SISI) {
          const d = $(`.om-angka[data-s=${s}]`, isi); const b = $(`[data-cm="${cm(pusat)}"]`, d);
          // titik tengah di bagian bawah kolom tertinggi dan di bagian atas kolom terendah, tempat angkanya biasanya dicari
          d.scrollTop = b.offsetTop - d.clientHeight * (s === 'atas' ? 0.75 : 0.25) + b.offsetHeight / 2;
          d.onclick = (e) => { const x = e.target.closest('[data-cm]'); if (!x) return; c[s].push(+x.dataset.cm / 100); ubah(c); tulis(); };
          d.onkeydown = (e) => {
            const t = { ArrowUp: 'previousElementSibling', ArrowDown: 'nextElementSibling' }[e.key]; const x = t && e.target[t];
            if (x) { e.preventDefault(); e.target.tabIndex = -1; x.tabIndex = 0; x.focus(); }
          };
          $(`.om-keping[data-s=${s}]`, isi).onclick = (e) => { const x = e.target.closest('[data-i]'); if (!x) return; c[s].splice(+x.dataset.i, 1); ubah(c); tulis(); };
        }
        tulis();
      };
      $('#omPakai', el).onclick = () => { const { draft } = rataOmbak(c); close(); pakai(draft); };
      const ada = semua();
      const pusat = isNum(angka) && angka >= 0 && angka <= 25 ? angka : ada.length ? ada.reduce((a, v) => a + v, 0) / ada.length : NaN;
      if (isNum(pusat)) { mulai(pusat); return; }
      isi.innerHTML = `<form id="omTanya" class="grid" autocomplete="off"><div class="field"><label for="omPusat">Kira-kira draftnya berapa?</label><div class="input-unit"><input class="input num" id="omPusat" inputmode="decimal" autocomplete="off" placeholder="6,00"><span class="unit">m</span></div>
        <span class="hint">Daftar angkanya akan dimulai dari sekitar angka ini.</span></div><button class="btn secondary">Mulai Mencatat</button></form>`;
      $('#omTanya', isi).onsubmit = (e) => {
        e.preventDefault(); const v = parseNum($('#omPusat', isi).value);
        if (!isNum(v) || v <= 0 || v > 25) { toast('Isi draft antara 0 dan 25 m', 'err'); return; }
        mulai(v);
      };
      $('#omPusat', isi).focus();
    },
  });
}

/**
 * Jumlah sounding tangki kapal. tangki = hasil tangkiKapal(); kini = isian pengurang sekarang (teks); pakai({ kolom: MT }).
 * Tangki dikelompokkan menurut isinya, jadi kolom tujuannya cukup dipilih sekali per isi.
 */
export function bukaTangki({ nama, tangki, kini, pakai }) {
  const peta = new Map();
  for (const t of tangki) { const k = t.isi.toLowerCase(); peta.set(k, [...(peta.get(k) || []), t]); }
  const kelompok = [...peta.values()].map((d) => ({ isi: d[0].isi, kolom: d[0].kolom, d })).sort((a, b) => !a.kolom - !b.kolom); // muatan dan isi yang tidak dikenal di bawah, tidak tercentang
  sheet({
    title: 'Ambil dari Sounding Tangki',
    body: `<p class="small" style="margin:0 0 12px"><b data-tetap>${esc(nama)}</b>. <span>Centang tangki yang dijumlahkan, lalu pilih kolom tujuannya.</span></p>
      ${kelompok.map((g, i) => `<section class="tk-isi" data-g="${i}"><div class="field"><label for="tk-${i}"><span data-tetap>${esc(g.isi || '-')}</span></label>
        <select class="input" id="tk-${i}">${[['', 'Tidak dikurangkan'], ...PENGURANG].map(([v, l]) => opt(v, l, g.kolom)).join('')}</select></div>
        ${g.d.map((t, n) => `<label class="tk-baris"><input type="checkbox" data-n="${n}" ${isNum(t.mt) ? (t.sama && g.kolom ? 'checked' : '') : 'disabled'}><span><b data-tetap>${esc(t.no)}</b><small><span data-tetap>${esc(waktuPendek(t.waktu, t.tz))}</span>${t.sama ? '' : '<em>Tanggal lain</em>'}</small></span>
          <b class="num">${isNum(t.mt) ? `<span data-tetap>${fmt(t.mt, 3)} MT</span>` : '<span>Tanpa berat</span>'}</b></label>`).join('')}</section>`).join('')}
      <div class="ds-hasil tk-jumlah" id="tkJumlah" aria-live="polite"></div>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="tkPakai">${I.centang} Pakai Jumlah</button>`,
    onMount: (el, close) => {
      const hitung = () => jumlahTangki(kelompok.flatMap((g, i) => { const s = $(`[data-g="${i}"]`, el); return $$('input:checked', s).map((x) => ({ ...g.d[+x.dataset.n], kolom: $('select', s).value })); }));
      const tulis = () => {
        const j = hitung(); const ada = PENGURANG.filter(([k]) => k in j);
        for (const [i] of kelompok.entries()) { const s = $(`[data-g="${i}"]`, el); s.classList.toggle('lewat', !$('select', s).value); }
        $('#tkJumlah', el).innerHTML = ada.length ? ada.map(([k, l]) => { const lama = parseNum(kini[k]); return `<span><span>${l}</span>: <b data-tetap>${fmt(j[k], 3)} MT</b>${isNum(lama) && round(lama, 3) !== j[k] ? ` <small><span>menggantikan</span> <span data-tetap>${esc(String(kini[k]).trim())} MT</span></small>` : ''}</span>`; }).join('') : '<span>Belum ada tangki yang dijumlahkan.</span>';
        $('#tkPakai', el).disabled = !ada.length;
      };
      $('.sheet-body', el).addEventListener('change', tulis);
      $('#tkPakai', el).onclick = () => { const j = hitung(); close(); pakai(j); };
      tulis();
    },
  });
}
