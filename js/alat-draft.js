// Dimuat bersama fitur-draft.js: lembar bantu Draft Survey, yaitu pencatat ombak satu titik draft, jumlah sounding tangki kapal, dan dasar perhitungan.
// Hitungannya di draft.js (rataOmbak, tangkiKapal, jumlahTangki, barisApit) dan rumusnya di pembulatan.js; lembar ini tidak menghitung sendiri.
import { esc, fmt, fmtRaw, isNum, parseNum, round, waktuPendek } from './util.js';
import { BACAAN, HIDRO, KAPAL, LIST, PENGURANG, adaList, barisApit, bobotTengah, caraRata, interpolasiTabel, jumlahTangki, qmTabel, rataOmbak, ubahLcf } from './draft.js';
import { htmlRincianDraft } from './pembulatan.js';
import { betaTersimpan } from './beta-tanda.js';
import { pintuVideo } from './ilustrasi-draft.js';
import { I } from './ikon.js';
import { $, $$ } from './inti.js';
import { opt, sheet, toast } from './lembar.js';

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
    body: `<div class="om" id="omIsi"></div>${pintuVideo(betaTersimpan())}`,
    foot: `<button class="btn ghost" data-close>Tutup</button><button class="btn" id="omPakai" disabled>${I.centang} Pakai Angka</button>`,
    onMount: (el, close) => {
      const isi = $('#omIsi', el);
      const tulis = () => {
        const r = rataOmbak(c); const n = (v) => (isNum(v) ? fmt(v, 3) : '–');
        for (const [s] of SISI) {
          const banyak = {}; for (const v of c[s]) banyak[cm(v)] = (banyak[cm(v)] || 0) + 1;
          for (const b of $$(`.om-angka[data-s=${s}] button`, isi)) { const x = banyak[b.dataset.cm]; b.classList.toggle('ada', !!x); if (x) b.dataset.n = x; else delete b.dataset.n; }
          const k = $(`.om-keping[data-s=${s}]`, isi);
          k.innerHTML = c[s]
            .map((v, i) => `<button type="button" class="chip" data-i="${i}" aria-label="Hapus bacaan ${fmt(v, 2)}"><span data-tetap>${fmt(v, 2)}</span>${I.x}</button>`)
            .join('') || '<span class="small muted">Belum ada</span>';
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
            <div class="om-angka" data-s="${s}" role="group" aria-label="${l}">${angkaCm.map((x) =>
              `<button type="button" data-cm="${x}" tabindex="${x === cm(pusat) ? 0 : -1}" class="num${x % 10 ? '' : ' puluh'}"
                data-tetap>${fmt(x / 100, 2)}</button>`).join('')}</div>
            <div class="om-keping" data-s="${s}"></div></div>`).join('')}</div>
          <div class="sa-hitung" aria-live="polite"><span><small>Rata-rata tertinggi</small><b data-rata="atas"
            data-tetap></b></span><span><small>Rata-rata terendah</small><b data-rata="bawah"
              data-tetap></b></span><span class="jadi"><small>Draft</small><b data-rata="draft" data-tetap></b></span></div>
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
      isi.innerHTML = `<form id="omTanya" class="grid" autocomplete="off"><div class="field"><label
        for="omPusat">Kira-kira draftnya berapa?</label><div class="input-unit"><input class="input num"
        id="omPusat" inputmode="decimal" autocomplete="off" placeholder="6,00"><span class="unit">m</span></div>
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
    body: `<p class="j-0-0-12 small"><b data-tetap>${esc(nama)}</b>. <span>Centang tangki yang dijumlahkan, lalu pilih kolom tujuannya.</span></p>
      ${kelompok.map((g, i) => `<section class="tk-isi" data-g="${i}"><div class="field"><label for="tk-${i}"><span data-tetap>${esc(g.isi || '-')}</span></label>
        <select class="input" id="tk-${i}">${[['', 'Tidak dikurangkan'], ...PENGURANG].map(([v, l]) => opt(v, l, g.kolom)).join('')}</select></div>
        ${g.d.map((t, n) => `<label class="tk-baris"><input type="checkbox"
          data-n="${n}" ${isNum(t.mt)
            ? (t.sama && g.kolom ? 'checked' : '')
            : 'disabled'}><span><b data-tetap>${esc(t.no)}</b><small><span
              data-tetap>${esc(waktuPendek(t.waktu, t.tz))}</span>${t.sama ? '' : '<em>Tanggal lain</em>'}</small></span>
          <b class="num">${isNum(t.mt) ? `<span data-tetap>${fmt(t.mt, 3)} MT</span>` : '<span>Tanpa berat</span>'}</b></label>`).join('')}</section>`).join('')}
      <div class="ds-hasil tk-jumlah" id="tkJumlah" aria-live="polite"></div>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="tkPakai">${I.centang} Pakai Jumlah</button>`,
    onMount: (el, close) => {
      const hitung = () => jumlahTangki(kelompok.flatMap((g, i) => {
        const s = $(`[data-g="${i}"]`, el);
        return $$('input:checked', s).map((x) => ({ ...g.d[+x.dataset.n], kolom: $('select', s).value }));
      }));
      const tulis = () => {
        const j = hitung(); const ada = PENGURANG.filter(([k]) => k in j);
        for (const [i] of kelompok.entries()) { const s = $(`[data-g="${i}"]`, el); s.classList.toggle('lewat', !$('select', s).value); }
        $('#tkJumlah', el).innerHTML = ada.length
          ? ada.map(([k, l]) => {
            const lama = parseNum(kini[k]);
            return `<span><span>${l}</span>: <b data-tetap>${fmt(j[k], 3)} MT</b>${isNum(lama) && round(lama, 3) !== j[k]
              ? ` <small><span>menggantikan</span> <span data-tetap>${esc(String(kini[k]).trim())} MT</span></small>`
              : ''}</span>`;
          }).join('')
          : '<span>Belum ada tangki yang dijumlahkan.</span>';
        $('#tkPakai', el).disabled = !ada.length;
      };
      $('.sheet-body', el).addEventListener('change', tulis);
      $('#tkPakai', el).onclick = () => { const j = hitung(); close(); pakai(j); };
      tulis();
    },
  });
}

const TRIM = ['haluanKi', 'haluanKa', 'buritanKi', 'buritanKa']; const JARAK = ['jarakH', 'jarakB'];
/** Tiap baris Rincian Perhitungan: tahap di htmlRincianDraft, dan isian yang dipakai tahap itu. */
const DASAR = {
  koreksi1: [['trim', 'koreksi1'], ['lbp', 'tpc', 'lcf', ...JARAK, ...TRIM]],
  koreksi2: [['trim', 'koreksi2'], ['lbp', 'dmtc', ...JARAK, ...TRIM]],
  koreksiList: [['koreksiList'], ['tengahKi', 'tengahKa', ...LIST.map(([x]) => x)]],
  dispAir: [['dispTrim', 'dispAir'], ['disp', 'rhoTabel', 'rho']],
  pengurang: [['pengurang'], PENGURANG.map(([x]) => x)],
  bersih: [['bersih'], []],
  lightship: [[], ['lightship']],
  isi: [['isi'], ['lightship']],
};
/**
 * Dasar perhitungan: rumus satu angka hasil beserta isian yang dipakainya, atau semua isian bila kunci kosong.
 * Isian dipisah menurut asalnya: buku kapal, dan yang dibaca di lapangan. k, kapal = angka; r = hasilSurvei; tabel = tabel kapal tersimpan;
 * lcfBuku = LCF seperti yang diketik bila caranya (asal) bukan bawaan; asalBuku = cara tabel tersimpannya mengukur LCF (asalLcf), jadi barisnya ditulis seperti di buku.
 */
export function bukaDasar({ kunci = '', judul = 'Dasar Perhitungan', k, kapal, r, tabel, lcfBuku = NaN, asal = 'tengah', asalBuku = 'tengah' }) {
  const [tahap, pakai] = DASAR[kunci] || [null, null];
  const nilai = { ...k, ...kapal, rhoTabel: r.rhoTabel };
  const baris = ([x, l, u]) => {
    const v = nilai[x]; const kosong = !isNum(v);
    if ((pakai && !pakai.includes(x)) || (kosong && x === 'lightship') || (pakai && JARAK.includes(x) && !v)) return '';
    return `<tr><td>${l}${x === 'lcf' && isNum(lcfBuku)
      ? `<span class="formula">Di rumus: dari tengah kapal, plus ke belakang</span><span class="formula"><span>${asal === 'ap' ? 'Di buku, dari AP' : 'Di buku, plus ke depan'}</span>: <span data-tetap>${fmtRaw(lcfBuku)} m</span></span>`
      : ''}</td><td class="num" data-tetap>${kosong ? (['lcf', 'dmtc'].includes(x) ? '–' : `0 ${u}`) : `${fmtRaw(v)} ${u}`}</td></tr>`;
  };
  const kelompok = (j, isi, ket = '') => { const b = isi.map(baris).join(''); return b ? `<h3>${j}</h3>${ket}<table class="detail ds-rinci">${b}</table>` : ''; };
  const buku = HIDRO.filter(([x]) => x !== 'rho'); const qm = qmTabel(r.sarat, kapal); const moulded = kapal.lunas > 0;
  const diTabel = !pakai || buku.some(([x]) => pakai.includes(x));
  // baris tabel hanya disebut bila angkanya memang berasal dari sana
  const dari = interpolasiTabel(tabel, qm);
  const apit = diTabel && dari && ['disp', 'tpc', 'lcf'].every((x) => (isNum(dari[x]) ? Math.abs(dari[x] - k[x]) < 1e-6 : x === 'lcf')) ? barisApit(tabel, qm) : [];
  sheet({
    title: judul,
    body: `<div class="ds-dasar">${tahap?.length ? `${htmlRincianDraft(k, kapal, r, tahap)}<p class="small muted">Semua tahapnya ada di Rincian Pembulatan.</p>` : ''}
      ${kunci === 'lightship' ? '<p>Berat kapal kosong: lambung, mesin, dan perlengkapannya, tanpa muatan dan tanpa isi tangki. Angkanya tidak dihitung, tetapi disalin dari buku stabilitas kapal di Langkah 1.</p><p class="small muted">Dipakai untuk mengetahui isi kapal: displacement bersih − lightship = muatan + konstanta.</p>' : ''}
      ${!pakai && bobotTengah(kapal) === 4 ? `<p class="small"><span>Bentuk lambung</span>: <b>${caraRata(kapal).lambung}</b></p>` : ''}
      ${kelompok('Dari buku kapal', [...KAPAL, ...(moulded && diTabel ? [['lunas', 'Tebal pelat dasar', 'mm']] : []), ...buku], diTabel ? `<p class="small muted"><span>${moulded ? 'Tabelnya dibaca pada draft moulded' : 'Tabelnya dibaca pada draft rata-rata'}</span> <b data-tetap>${fmt(qm, 4)} m</b></p>` : '')}
      ${adaList(k) ? kelompok('TPC untuk koreksi list', LIST, `<p class="small muted">${moulded ? 'Dibaca di tabel kapal pada draft tengah kiri dan kanan, masing-masing dikurangi tebal pelat dasar.' : 'Dibaca di tabel kapal pada draft tengah kiri dan kanan.'}</p>`) : ''}
      ${apit.length ? `<p class="small muted">Baris tabel kapal yang dipakai</p><div class="tabel-geser"><table
        class="detail ds-rinci ds-apit"><thead><tr><th>Draft</th><th>Displacement</th><th>TPC</th><th>${asalBuku === 'ap' ? 'LCF dari AP' : asalBuku === 'haluan' ? 'LCF, plus ke depan' : 'LCF'}</th></tr></thead><tbody>${apit.map((b) =>
        `<tr>${[b.s, b.disp, b.tpc, ubahLcf(b.lcf, asalBuku, kapal.lbp)].map((v) => `<td class="num" data-tetap>${isNum(v) ? fmtRaw(v) : '–'}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>` : ''}
      ${kelompok('Dibaca di lapangan', [...BACAAN.map(([x, l]) => [x, l, 'm']), HIDRO.find(([x]) => x === 'rho'), ...PENGURANG.map(([x, l]) => [x, l, 'MT'])])}</div>`,
    foot: '<button class="btn ghost" data-close>Tutup</button>',
  });
}
