// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Koreksi trim dan heel tangki kapal dari tabel koreksi kapal.
import { esc, fmtRaw, isNum, parseNum, round } from './util.js';
import { kunciKapal } from './draft.js';
import { bacaTabelTrim, kunciTangki, pilihTrim, tebakSatuan } from './tabel.js';
import { $, $$, byId, S, umum } from './inti.js';
import { saveSettings } from './data.js';
import { ke } from './muat.js';
import { confirmBox, opt, sheet, toast, TOMBOL_TANDA } from './lembar.js';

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
let simpanan = { kapalId: '', tangki: '', oto: false, usang: false }; // oto = kolomnya diisi dari tabel, bukan diketik; usang = ketikan untuk sounding sebelumnya
let milik = null; // isian kalkulator pemilik nomor tangki di atas
const KOLOM_TRIM = ['t1', 'k1', 't2', 'k2'];
const BATAS_TABEL = 300000; // huruf, semua kapal: ikut setelan yang dikirim ke server sekaligus
const angkaTeks = (v) => String(v).replace('.', ',');
const pilihanSatuan = (id, daftar, v) => `<div class="seg" id="${id}">${daftar.map((x) =>
  `<button type="button" data-v="${x}" class="${x === v ? 'active' : ''}">${x === 'm' ? 'meter' : x}</button>`).join('')}</div>`;
/** Gambar kapal di lembar ini tidak berskala: miringnya dilebihkan supaya terlihat, cairan di tangkinya tetap datar. */
const adegan = (id, nama, alat, isi) => `<div class="tg-adegan"><svg viewBox="0 0 328 122" id="${id}" role="img" aria-label="${nama}">${isi}</svg>${alat}</div>`;
const OMBAK = `<path class="tg-laut" d="M-280 72q10-5 20 0${'t20 0'.repeat(41)}V122H-280z"/>`; // lebih lebar dari gambarnya: di laptop tepinya tetap laut
/** Tangki di dalam kapal: x, y, lebar, tinggi; pipa sounding di px. Titik merah = tinggi cairan yang terukur. */
const isiTangki = (id, x, y, l, t, px) => `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${l}" height="${t}"
  rx="4"/></clipPath><rect class="tg-ruang" x="${x}" y="${y}" width="${l}" height="${t}" rx="4"/>
  <g clip-path="url(#${id})"><rect class="tg-cair" x="${x - l}" y="${y + t / 2}" width="${l * 3}" height="${t * 2}" data-css="transform-origin:${x + l / 2}px ${y + t / 2}px"/></g>
  <path class="tg-pipa" d="M${px} ${y - 14}V${y + t - 2}"/><circle class="tg-titik" cx="${px}" cy="${y + t / 2}" r="4"/>`;
const svgSamping = () => adegan('trGambar', 'Kapal dari samping, miring mengikuti trim', '<p class="tg-lencana"><span>Trim</span> <b id="trTrim" data-tetap>–</b><span id="trArah"></span></p>',
  `<g class="tg-kapal"><path class="tg-rumah" d="M42 46V22h30v24zM52 22v-9h9v9z"/><path class="tg-badan" d="M16 46H312L294 74Q287 98 270 104H50Q42 90 24 84Z"/>
  <path class="tg-angka" data-ujung="belakang" d="M36 54v24M32 54h8M32 62h8M32 70h8M32 78h8"/><path class="tg-angka" data-ujung="depan"
    d="M282 54v24M278 54h8M278 62h8M278 70h8M278 78h8"/></g>${OMBAK}<g class="tg-kapal">${isiTangki('tgT', 98, 56, 140, 40, 112)}</g>`);
const svgBelakang = () => adegan('trGambarHeel', 'Kapal dari belakang, miring mengikuti heel', '',
  `<g class="tg-kapal"><path class="tg-rumah" d="M140 40V18h48v22zM158 18v-9h12v9z"/><path class="tg-badan"
    d="M94 40H234V90Q234 106 218 106H110Q94 106 94 90Z"/></g>${OMBAK}<g class="tg-kapal">${isiTangki('tgH', 108, 54, 112, 42, 120)}</g>`);
/** Miringkan kapal di gambar: der = derajat di layar (plus = kanan turun), px = jarak pipa sounding di kiri tengah tangki. */
function miringkan(svg, der, px) {
  svg.style.setProperty('--a', `${der}deg`);
  svg.style.setProperty('--d', `${px * Math.tan(der * Math.PI / 180)}px`);
}
// contoh angka yang saling cocok: trim 1,5 m di antara kolom 1 dan 2. Heel kosong dihitung 0.
const CONTOH = { belakang: '7,50', depan: '6,00', t1: '1', k1: '-12', t2: '2', k2: '-24', heel: '0', h1: '1', g1: '-3', h2: '2', g2: '-6' };
const derajat = (v, awal, kali, batas) => (isNum(v) && v !== 0 ? Math.sign(v) * Math.min(batas, awal + Math.abs(v) * kali) : 0);
const sel = (k, label) => `<div class="isi-polos">${TOMBOL_TANDA}<input class="input num" id="tr-${k}" data-tr="${k}" inputmode="decimal" autocomplete="off" aria-label="${label}" value="${esc(isian[k] || '')}" placeholder="${CONTOH[k]}"></div>`;
/** Dua kolom seperti di buku kapal: judul kolom di atas, koreksinya di bawah, lalu garis yang menunjukkan letak nilai sekarang di antaranya. */
const tabelDua = (nama, satuan, a, b, c, d, garis) => `<div class="tg-tabel"><span></span><span class="tg-kol">Kolom 1</span><span class="tg-kol">Kolom 2</span>
  <span class="tg-baris"><b>${nama}</b><small data-tetap>${satuan}</small></span>${sel(a, `${nama} kolom 1`)}${sel(c, `${nama} kolom 2`)}
  <span class="tg-baris"><b>Koreksi</b><small data-tetap>mm</small></span>${sel(b, 'Koreksi kolom 1')}${sel(d, 'Koreksi kolom 2')}</div>
  <div class="tg-sela" id="${garis}" aria-hidden="true"><i></i><b data-tetap></b></div>`;
/** Letakkan penanda nilai sekarang di garis antara kolom 1 dan 2; di luar keduanya penandanya merah di luar garis. Nilai 0 tidak memerlukan tabel, jadi tanpa penanda. */
function letakkan(el, x, x1, x2, hasil) {
  const p = [x, x1, x2].every(isNum) && x !== 0 && x1 !== x2 ? (x - x1) / (x2 - x1) : NaN;
  el.classList.toggle('ada', isNum(p));
  el.classList.toggle('luar', isNum(p) && (p < 0 || p > 1));
  if (!isNum(p)) return;
  el.style.setProperty('--p', Math.max(-0.35, Math.min(1.35, p)));
  $('b', el).textContent = isNum(hasil) && p >= 0 && p <= 1 ? `${fmtRaw(round(hasil, 1))} mm` : '?';
}
const kolom = (k, label, unit) =>
  `<div class="field"><label for="tr-${k}">${label}</label><div class="input-unit">${k === 'heel' ? TOMBOL_TANDA : ''}<input class="input num" id="tr-${k}" data-tr="${k}"
    inputmode="decimal" autocomplete="off" value="${esc(isian[k] || '')}" placeholder="${CONTOH[k]}"><span class="unit">${unit}</span></div></div>`;

/** Bagian tabel tersimpan; akun Umum dan data contoh tidak menyimpan apa pun. */
function htmlSimpanan() {
  if (umum() || S.calc.contoh) return '';
  if (!S.kapal.length) return `<p class="hint tr-simpan"${ke('Data Kapal')}>Agar tabel koreksinya tersimpan, tambahkan dulu kapalnya di <b>Laporan › Data Master › Kapal</b>.</p>`;
  return `<section class="tr-simpan"><div class="grid g2">
      <div class="field"><label for="trKapal">Kapal</label><select class="input"
        id="trKapal"><option value="">— Pilih kapal —</option>${S.kapal.map((k) => opt(k.id, k.nama, simpanan.kapalId)).join('')}</select></div>
      <div class="field"><label for="trTangki">Nomor tangki</label><input class="input" id="trTangki" list="dlTrim" autocomplete="off"
        autocapitalize="characters" value="${esc(simpanan.tangki)}" placeholder="Cth: WBT 1P"><datalist id="dlTrim"></datalist></div></div>
    <div class="small" id="trStatus" aria-live="polite"></div>
    <details class="tb-tempel" id="trTempel"><summary>Simpan tabel koreksi trim</summary>
      <p class="tiny muted">Salin dari Excel: baris pertama <b>angka trim (m)</b>, baris berikutnya <b>tinggi cairan</b> lalu koreksi untuk tiap trim. Cukup sekali per tangki.</p>
      <textarea class="input" id="trTeks" rows="5" placeholder="Tinggi	0	1	2&#10;100	0	-12	-24&#10;200	0	-14	-28"></textarea>
      <div class="tb-satuan"><span class="small muted">Kolom tinggi dalam</span>${pilihanSatuan('trSatuan', ['cm', 'm', 'mm'], 'cm')}</div>
      <div class="tb-satuan"><span class="small muted">Koreksi dalam</span>${pilihanSatuan('trSatuanK', ['mm', 'cm', 'm'], 'mm')}</div>
      <p class="small" id="trBaca" aria-live="polite"></p>
      <button type="button" class="btn block" id="trSimpanTabel" disabled>Simpan tabel</button></details></section>`;
}

/** Pasang bagian tabel tersimpan. tinggi = tinggi cairan rata-rata (mm); hitung() menghitung ulang koreksinya. */
function pasangSimpanan(el, tinggi, hitung) {
  const kunci = () => kunciTangki(simpanan.tangki);
  const kapal = () => byId(S.kapal, simpanan.kapalId);
  const tabelKini = () => kapal()?.trimTangki?.[kunci()];
  const tulisKolom = (nilai) => { for (const k of KOLOM_TRIM) $(`#tr-${k}`, el).value = isian[k] = nilai[k] || ''; };
  /** Isi dua kolom dari tabel. Angka ketikan hanya diganti bila diminta (paksa). */
  const isi = (paksa = false, ketik = false) => {
    const tb = tabelKini(); const st = $('#trStatus', el);
    if (!tb) {
      if (simpanan.oto) { simpanan.oto = false; tulisKolom({}); }
      st.innerHTML = kapal() && kunci() ? '<p>Belum ada tabel untuk tangki ini. Ketik dua kolomnya di bawah, atau simpan tabelnya sekali.</p>' : '';
      return;
    }
    const hapus = '<button type="button" class="btn sm ghost danger-teks" data-a="hapus">Hapus tabel</button>';
    const ringkas = `<p><span>Tabel tersimpan</span>: <b data-tetap>${esc(kunci())}</b> · <span>${tb.baris.length} baris, trim ${angkaTeks(tb.trim[0])} sampai ${angkaTeks(tb.trim.at(-1))} m</span></p>`;
    if (!paksa && !simpanan.oto && (ketik || KOLOM_TRIM.some((k) => isian[k]))) {
      st.innerHTML = `${ringkas}<p>Kolom di bawah berisi angka yang diketik sendiri.</p><div class="tr-aksi"><button type="button"
        class="btn sm secondary" data-a="isi">Isi dari tabel</button>${hapus}</div>`;
      return;
    }
    const t = round(parseNum(isian.belakang) - parseNum(isian.depan), 3);
    const p = isNum(tinggi) && isNum(t) && t !== 0 ? pilihTrim(tb, tinggi, t) : null;
    simpanan.oto = true;
    const [a, b] = p?.kolom || [];
    tulisKolom(a ? { t1: angkaTeks(a[0]), k1: angkaTeks(a[1]), ...(b ? { t2: angkaTeks(b[0]), k2: angkaTeks(b[1]) } : {}) } : {});
    const tinggiTeks = isNum(tinggi) ? fmtRaw(tinggi) : '';
    const pesan = !tinggiTeks ? ['Isi dulu tinggi cairan di Langkah 1 agar barisnya bisa dipilih.', 1]
      : !isNum(t) ? ['Isi draft haluan dan buritan, lalu koreksinya diambil dari tabel ini.'] : t === 0 ? ['Kapal rata, tidak perlu koreksi trim.']
        : p.luar === 'trim' ? ['Trim ini di luar tabel tersimpan. Baca buku kapalnya, lalu ketik dua kolomnya di bawah.', 1]
          : p.luar ? [`Tinggi cairan ${tinggiTeks} mm di luar tabel tersimpan. Baca buku kapalnya, lalu ketik dua kolomnya di bawah.`, 1]
            : [`Kolom di bawah diambil dari tabel pada tinggi cairan ${tinggiTeks} mm.`];
    st.innerHTML = `${ringkas}<p class="${pesan[1] ? 'tb-awas' : ''}">${pesan[0]}</p><div class="tr-aksi">${hapus}</div>`;
  };
  const tangkiAda = () => { $('#dlTrim', el).innerHTML = Object.keys(kapal()?.trimTangki || {}).sort().map((n) => `<option value="${esc(n)}">`).join(''); };
  const simpanTabel = async (tb) => {
    const { [kunci()]: _, ...lain } = kapal().trimTangki || {};
    const trimTangki = tb ? { ...lain, [kunci()]: tb } : lain;
    const semua = S.kapal.map((k) => (k.id === simpanan.kapalId ? { ...k, trimTangki } : k));
    if (tb && JSON.stringify(semua).length > BATAS_TABEL) { toast('Tabel kapal yang tersimpan sudah terlalu banyak. Hapus yang tidak dipakai lagi.', 'err'); return false; }
    await saveSettings({ kapal: semua });
    tangkiAda();
    return true;
  };

  // tempel tabel
  const satuan = { trSatuan: 'cm', trSatuanK: 'mm' };
  const tandaiSatuan = (id, v) => { satuan[id] = v; $$(`#${id} button`, el).forEach((b) => b.classList.toggle('active', b.dataset.v === v)); };
  const baca = () => {
    const teks = $('#trTeks', el).value;
    const { tabel, err } = teks.trim() ? bacaTabelTrim(teks, satuan.trSatuan, satuan.trSatuanK) : { tabel: null, err: '' };
    const kurang = !kapal() || !kunci() ? 'Pilih kapal dan isi nomor tangkinya dulu.' : '';
    const m = (x) => fmtRaw(round(x[0] / 1000, 4));
    $('#trBaca', el).innerHTML = err ? `<span class="tb-awas">${esc(err)}</span>` : tabel
      ? `<span>${tabel.baris.length} baris, trim ${angkaTeks(tabel.trim[0])} sampai ${angkaTeks(tabel.trim.at(-1))} m, tinggi ${m(tabel.baris[0])} sampai ${m(tabel.baris.at(-1))} m.</span> ${kurang
        ? `<span>${kurang}</span>`
        : tabelKini()
        ? '<span>Tabel lama tangki ini akan diganti.</span>'
        : ''}` : '';
    $('#trSimpanTabel', el).disabled = !tabel || !!kurang;
    return tabel;
  };
  $('#trTeks', el).oninput = () => { tandaiSatuan('trSatuan', tebakSatuan($('#trTeks', el).value.trim().split(/\r?\n/).slice(1).join('\n'))); baca(); };
  for (const id of Object.keys(satuan)) $(`#${id}`, el).onclick = (e) => { const b = e.target.closest('button[data-v]'); if (b) { tandaiSatuan(id, b.dataset.v); baca(); } };
  $('#trSimpanTabel', el).onclick = async () => {
    const tb = baca();
    if (!tb || !await simpanTabel(tb)) return;
    $('#trTeks', el).value = ''; $('#trTempel', el).open = false;
    isi(simpanan.usang); baca(); hitung();
    toast(`Tabel koreksi trim ${kunci()} disimpan`, 'ok');
  };
  $('#trStatus', el).onclick = async (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'hapus' && !await confirmBox('Hapus tabel koreksi trim ini?', {
      ok: 'Hapus', danger: true, title: 'Hapus Tabel Trim', objek: [`${kapal().nama} · ${kunci()}`],
      akibat: [['bahaya', 'Tabelnya harus ditempel ulang bila diperlukan lagi'], ['aman', 'Sounding yang sudah tersimpan tidak berubah']],
    })) return;
    if (a === 'hapus') await simpanTabel(null);
    if (a) { isi(a === 'isi'); baca(); hitung(); }
  };
  const ganti = () => {
    const tadi = simpanan.usang || !!(kapal() && kunci()); // angkanya milik tangki atau sounding lain, bukan ketikan untuk tangki yang baru dipilih
    simpanan.kapalId = $('#trKapal', el).value; simpanan.tangki = $('#trTangki', el).value; tangkiAda(); isi(tadi && !!tabelKini()); baca(); hitung();
  };
  $('#trKapal', el).onchange = ganti;
  $('#trTangki', el).onchange = ganti;
  tangkiAda(); isi();
  return isi;
}

/** Isi lembar: gambar kapal dan draft, dua kolom trim, lalu heel. */
function htmlIsi() {
  const adaKapal = S.kapal.length > 0;
  const draft = `${svgSamping()}<div class="grid g2">${kolom('belakang', 'Draft buritan', 'm')}${kolom('depan', 'Draft haluan', 'm')}</div>`;
  const petunjuk = '<p class="small muted tg-ket">Salin dua kolom yang mengapit trim ini, pada tinggi cairan yang sama. Trim ke buritan bernilai plus, ke haluan minus.</p>';
  const trim = tabelDua('Trim', 'm', 't1', 'k1', 't2', 'k2', 'trSela');
  const heel = `${svgBelakang()}${kolom('heel', 'Heel saat ini', '°')}${tabelDua('Heel', '°', 'h1', 'g1', 'h2', 'g2', 'trSelaHeel')}
        <p class="tiny muted">Tanda plus atau minus mengikuti tabel kapal. Arah miring di gambar hanya contoh.</p>`;
  const awas = '<div class="alert warn hidden" id="trLuar"><span>Trim atau heel berada di luar kedua kolom. Pilih dua kolom yang mengapitnya agar koreksinya tepat.</span></div>';
  return `<div class="tg">${draft}
      <section class="tg-bagian"><h3>Dari tabel koreksi kapal</h3>${adaKapal ? htmlSimpanan() : ''}${petunjuk}${trim}${adaKapal ? '' : htmlSimpanan()}</section>
      <details class="help tg-bagian" ${isian.heel ? 'open' : ''}><summary>Kapal miring ke kiri atau kanan (heel/list)</summary>${heel}</details>${awas}</div>`;
}

/** tinggi = tinggi cairan rata-rata di kalkulator (mm), untuk memilih baris tabel tersimpan. */
export function bukaTrim(tinggi, pakai) {
  if (milik !== S.calc || !S.kapal.length) { // sounding lain: nomor tangki dan kolom dari tabel tangki tadi tidak boleh terbawa
    milik = S.calc;
    if (simpanan.oto) for (const k of KOLOM_TRIM) isian[k] = '';
    simpanan = { kapalId: S.kapal.find((k) => kunciKapal(k.nama) === kunciKapal(S.calc.namaKapal))?.id || simpanan.kapalId, tangki: S.calc.noTangki || '', oto: false, usang: true };
  }
  sheet({
    title: 'Koreksi Trim dan Heel',
    body: htmlIsi(),
    foot: '<div class="tg-hasil"><span><span>Koreksi yang dipakai</span><small id="trRinci"></small></span><b class="num" id="trHasil" data-tetap>–</b></div><button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="trPakai" disabled>Pakai</button>',
    onMount: (el, close) => {
      let h;
      const hitung = () => {
        const v = (k) => parseNum(isian[k]);
        h = koreksiKapal({ depan: v('depan'), belakang: v('belakang'), trim: [v('t1'), v('k1'), v('t2'), v('k2')], heel: v('heel'), dataHeel: [v('h1'), v('g1'), v('h2'), v('g2')] });
        // heel diisi tetapi bukan angka: jangan dianggap nol
        if (String(isian.heel || '').trim() && !isNum(v('heel'))) h.total = NaN;
        $('#trTrim', el).textContent = isNum(h.t) ? `${fmtRaw(h.t)} m` : '–';
        $('#trArah', el).textContent = !isNum(h.t) ? '' : h.t > 0 ? 'ke buritan' : h.t < 0 ? 'ke haluan' : 'kapal rata';
        const gbr = $('#trGambar', el);
        gbr.classList.toggle('contoh', !isNum(h.t));
        miringkan(gbr, -derajat(h.t, 1.5, 1.5, 6.5), 56); // trim ke buritan: buritan (kiri) turun
        miringkan($('#trGambarHeel', el), derajat(v('heel'), 3, 2.5, 14), 44);
        letakkan($('#trSela', el), h.t, v('t1'), v('t2'), h.kt);
        letakkan($('#trSelaHeel', el), v('heel'), v('h1'), v('h2'), h.kh);
        $('#trRinci', el).innerHTML = isNum(h.total) && isNum(v('heel')) && v('heel') !== 0
          ? `<span>Trim</span> <span data-tetap>${fmtRaw(round(h.kt, 1))}</span> · <span>Heel</span> <span data-tetap>${fmtRaw(round(h.kh, 1))}</span>`
          : '';
        $('#trHasil', el).textContent = isNum(h.total) ? `${fmtRaw(h.total)} mm` : '–';
        const luar = (x, a, b) => [x, a, b].every(isNum) && x !== a && x !== b && (x - a) * (x - b) > 0;
        $('#trLuar', el).classList.toggle('hidden', !((h.t !== 0 && luar(h.t, v('t1'), v('t2'))) || (v('heel') && luar(v('heel'), v('h1'), v('h2')))));
        $('#trPakai', el).disabled = !isNum(h.total);
      };
      const isiTabel = $('#trKapal', el) && pasangSimpanan(el, tinggi, hitung);
      $$('[data-tr]', el).forEach((i) => { i.oninput = () => {
        const k = i.dataset.tr;
        isian[k] = i.value;
        const ketik = KOLOM_TRIM.includes(k);
        if (ketik) simpanan.oto = simpanan.usang = false; // diketik sendiri: tidak lagi mengikuti tabel
        isiTabel?.(false, ketik);
        hitung();
      }; });
      for (const i of $$('[data-tr=depan], [data-tr=belakang]', el))
        for (const [e, nyala] of [['focus', true], ['blur', false]]) i.addEventListener(e, () => $(`[data-ujung=${i.dataset.tr}]`, el).classList.toggle('aktif', nyala));
      $('#trPakai', el).onclick = () => { pakai(h.total); close(); };
      hitung();
    },
  });
}
