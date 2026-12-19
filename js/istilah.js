// Tampilan Panduan › Istilah: kelompok berwarna, daftar per abjad, dan pop-up bertingkat. Isinya di isi-istilah.js.
import { esc } from './util.js';
import { SITUS_CPO, KATEGORI, ISTILAH } from './isi-istilah.js';
import { htmlAbjad, pasangAbjad } from './abjad.js';

export const isiIstilah = (s) => s.replace(/\{(\w+)\|([^}]+)\}/g, (_, id, teks) => `<button type="button" class="ist" data-ist="${id}">${teks}</button>`);
const polos = (s) => s.replace(/\{\w+\|([^}]+)\}/g, '$1');
export const panahKeluar = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V15M13.5 4H20v6.5M20 4l-9 9"/></svg>';

const ikonKat = (k) => `<span class="ik"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${KATEGORI.find(([x]) => x === k)[2]}</svg></span>`;
const panah = '<svg class="ic panah" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

// ------------------------------------------------------------------ istilah di dalam teks Panduan
/** Kata di teks Panduan -> id istilah. Hanya kata yang artinya jelas; kata umum (mis. label, lot, atas) sengaja tidak ditandai. */
export const KATA_PANDUAN = {
  'sounding tape': 'pita', bandul: 'bandul', 'lubang ukur': 'lubangukur', 'gauge hatch': 'lubangukur', 'meja ukur': 'meja', 'tinggi meja': 'meja',
  'tabel kalibrasi': 'tabel', 'tabel fraksi': 'fraksi', interpolasi: 'interpolasi', simplo: 'triplo', 'tinggi terkoreksi': 'terkoreksi', 'suhu kalibrasi': 'suhukal',
  'koefisien muai': 'muai', 'faktor koreksi': 'faktor', density: 'density', 'in vacuo': 'udara', 'in air': 'udara', 'V app': 'vapp', 'V obs': 'vobs', KGM: 'satuan',
  'tangki timbun': 'tangkitimbun', termometer: 'termometer', APD: 'apd', K3: 'apd', 'sounding awal': 'awalakhir', isotank: 'isotank', flexitank: 'flexitank',
  representatif: 'representatif', homogen: 'homogen', 'semi padat': 'semipadat', pemanasan: 'pemanasan', 'sampling point': 'samplingpoint', 'zone sampler': 'alatcontoh',
  arsip: 'arsip', segel: 'segel', MSDS: 'msds', CPO: 'cpo', 'instruksi pemeriksaan': 'instruksi', 'Form 3D': 'form3d', PEB: 'peb', PIB: 'pib',
  'BA Pemeriksaan Fisik': 'bapfp', 'BA Pengambilan Contoh': 'bapcb', 'BA-PFP': 'bapfp', 'BA-PCB': 'bapcb', 'Lembar Lanjutan': 'lanjutan', BLBC: 'blbc', NITKU: 'nitku', surveyor: 'surveyor',
  'tabel tera': 'tera', stratifikasi: 'stratifikasi',
};
const petaKata = new Map(Object.entries(KATA_PANDUAN).map(([k, id]) => [k.toLowerCase(), id]));
const polaKata = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${Object.keys(KATA_PANDUAN).sort((a, b) => b.length - a.length).map((k) => k.replace(/[-\s]/g, (c) => (c === ' ' ? '\\s+' : c))).join('|')})(?![\\p{L}\\p{N}-])`, 'giu');
/** Jadikan kemunculan pertama tiap istilah di setiap bagian (.acc-body) bisa diketuk; pop-upnya dibuka lewat [data-ist]. */
export function tandaiIstilah(root) {
  for (const bagian of root.querySelectorAll('.acc-body')) {
    const sudah = new Set();
    const jalan = document.createTreeWalker(bagian, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('a, button, label, svg, code, h4, [data-tetap], #sampOut') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const teks = [];
    while (jalan.nextNode()) teks.push(jalan.currentNode);
    for (const n of teks) {
      let html = ''; let akhir = 0;
      for (const m of n.data.matchAll(polaKata)) {
        const id = petaKata.get(m[0].toLowerCase().replace(/\s+/g, ' '));
        if (sudah.has(id)) continue;
        sudah.add(id);
        html += `${esc(n.data.slice(akhir, m.index))}<button type="button" class="ist" data-ist="${id}">${esc(m[0])}</button>`;
        akhir = m.index + m[0].length;
      }
      if (!akhir) continue;
      const t = document.createElement('template');
      t.innerHTML = html + esc(n.data.slice(akhir));
      n.replaceWith(t.content);
    }
  }
}

// ------------------------------------------------------------------ pop-up bertingkat
let tumpukan = []; // [{ id, el, close }] dari yang paling bawah
/** Istilah yang menyebut istilah ini tetapi belum disebut di penjelasannya sendiri, sekelompok lebih dulu. */
function terkait(id) {
  const rujuk = (x) => [...`${x[3]} ${x[4]}`.matchAll(/\{(\w+)\|/g)].map((m) => m[1]);
  const sudah = rujuk(ISTILAH[id]);
  return Object.entries(ISTILAH).filter(([k, x]) => k !== id && !sudah.includes(k) && rujuk(x).includes(id))
    .sort((a, b) => (b[1][0] === ISTILAH[id][0]) - (a[1][0] === ISTILAH[id][0])).slice(0, 4).map(([k]) => k);
}
/** Lembar istilah dan penjelasan "?" yang bertumpuk paling atas; berhenti di form agar isiannya tidak ikut tertutup. */
function lembarIstilah() {
  const hasil = [];
  for (let el = document.querySelector('#sheet-root')?.lastElementChild; el?.matches('.sheet-istilah, .sheet-bantu'); el = el.previousElementSibling) hasil.push(el);
  return hasil;
}
/** Buka arti sebuah istilah. Bila istilahnya sudah terbuka di tingkat bawah, kembali ke sana (tidak berputar-putar). */
export function bukaIstilah(id, alat) {
  const { sheet, toast, salin, ikon } = alat;
  const x = ISTILAH[id];
  if (!x) return;
  tumpukan = tumpukan.filter((t) => t.el.isConnected);
  const ada = tumpukan.findIndex((t) => t.id === id);
  if (ada >= 0) { tumpukan.splice(ada + 1).reverse().forEach((t) => t.close()); return; }
  const [kat, nama, singkat, arti, guna, hal] = x;
  const berlapis = lembarIstilah().length > 0;
  const lain = terkait(id);
  const jejak = tumpukan.map((t, i) => `<button type="button" data-tingkat="${i}">${esc(ISTILAH[t.id][1])}</button><span aria-hidden="true">›</span>`).join('');
  const h = sheet({
    title: nama,
    body: `${jejak ? `<nav class="ist-jejak" data-tetap aria-label="Istilah yang sedang dibuka">${jejak}<b>${esc(nama)}</b></nav>` : ''}
      <div class="ist-isi k-${kat}" data-tetap><div class="ist-kepala">${ikonKat(kat)}<div><span class="ist-label">${KATEGORI.find(([k]) => k === kat)[1]}</span><p class="ist-singkat">${esc(singkat)}</p></div></div><p>${isiIstilah(arti)}</p>
        <div class="ist-guna"><b>Di lapangan</b><p>${isiIstilah(guna)}</p></div>
        ${lain.length ? `<span class="ist-label">Terkait</span><div class="ist-chip">${lain.map((k) => `<button type="button" data-ist="${k}">${esc(ISTILAH[k][1])}</button>`).join('')}</div>` : ''}</div>
      ${hal ? `<a class="ist-situs" href="${SITUS_CPO}#${hal}" target="_blank" rel="noopener">${panahKeluar}<span>Selengkapnya di situs Peta Produk Sawit</span></a>` : ''}`,
    foot: berlapis ? '<button class="btn ghost" data-close>Kembali</button><button class="btn" data-tutup-semua>Tutup semua</button>' : '<button class="btn" data-close>Tutup</button>',
    onMount: (el) => {
      el.classList.add('sheet-istilah');
      const tingkat = tumpukan.length + 1;
      el.querySelector('.sheet-head [data-close]').insertAdjacentHTML('beforebegin',
        `<span class="ist-tingkat" data-tetap role="img" aria-label="Tingkat ${tingkat}" title="Tingkat ${tingkat}">L${tingkat}</span><button type="button" class="icon-btn" data-salin-ist aria-label="Salin" title="Salin">${ikon}</button>`);
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tingkat]');
        if (b) bukaIstilah(tumpukan[+b.dataset.tingkat].id, alat);
        if (e.target.closest('[data-salin-ist]')) {
          salin(`${nama} (${singkat})\n${polos(arti)}\n\nDi lapangan: ${polos(guna)}`).then((ok) => toast(ok ? 'Teks disalin' : 'Teks tidak dapat disalin di browser ini.', ok ? 'ok' : 'err'));
        }
        if (e.target.closest('[data-tutup-semua]')) lembarIstilah().forEach((l) => l.querySelector('[data-close]').click());
      });
    },
  });
  tumpukan.push({ id, el: h.el, close: h.close });
}

/** Istilah yang berkaitan dengan sebuah kolom (kunci BANTUAN), tampil di bawah penjelasan tombol "?". */
const TERKAIT = { tinggi: ['sounding', 'triplo', 'ullage', 'meja'], suhu: ['stratifikasi', 'pemanasan', 'leleh'], metode: ['tabel', 'interpolasi', 'fraksi'],
  suhuKalibrasi: ['suhukal', 'muai'], tinggiMeja: ['meja', 'acuan'], muai: ['muai', 'suhukal'], v1: ['tabel', 'interpolasi'], v2: ['tabel', 'interpolasi'],
  vFraksi: ['fraksi', 'tabel'], density: ['density', 'stratifikasi'], baContoh: ['representatif', 'titik', 'arsip'], baForm3d: ['form3d', 'peb', 'pib'], baSounding: ['bapfp'] };
export const htmlTerkait = (k) => (TERKAIT[k] ? `<p class="ist-terkait" data-tetap>${TERKAIT[k].map((id) => `<button type="button" class="ist" data-ist="${id}">${ISTILAH[id][1]}</button>`).join('')}</p>` : '');
export { TERKAIT };

// ------------------------------------------------------------------ daftar istilah
const st = { q: '', kat: '' };
const semua = Object.entries(ISTILAH).sort((a, b) => a[1][1].localeCompare(b[1][1], 'id', { sensitivity: 'base' }));
const baris = ([id, x]) => `<button type="button" class="ist-baris k-${x[0]}" data-ist="${id}">${ikonKat(x[0])}<span class="isi"><b>${esc(x[1])}</b><small>${esc(x[2])}</small></span>${panah}</button>`;
export function htmlIstilah() {
  return `<a class="ist-situs atas" href="${SITUS_CPO}" target="_blank" rel="noopener">${panahKeluar}<span>Lebih lengkap di situs Peta Produk Sawit</span></a>
    <div class="ist-cari"><input class="input search" id="qIst" type="search" placeholder="Cari istilah…" value="${esc(st.q)}">
      <button type="button" class="ist-acak" id="acakIst" aria-label="Buka istilah acak" title="Buka istilah acak"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 7H7c5 0 4.500 10 9.500 10H20M3.500 17H7c1.600 0 2.600-1 3.400-2.500M13.200 9.500C14 8 15 7 16.500 7H20M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/></svg></button></div>
    <div class="ist-kat" id="katIst" role="group" aria-label="Kelompok istilah" data-tetap>${KATEGORI.map(([k, l]) => `<button type="button" class="k-${k}" data-k="${k}">${ikonKat(k)}<b>${esc(l)}</b></button>`).join('')}</div>
    <div id="daftarIst"></div>`;
}
export function pasangIstilah(root) {
  const el = root.querySelector('#daftarIst');
  const tulis = () => {
    const q = st.q.trim().toLowerCase();
    root.querySelector('#katIst').classList.toggle('disaring', !!st.kat);
    root.querySelectorAll('#katIst button').forEach((b) => { const ya = b.dataset.k === st.kat; b.classList.toggle('active', ya); b.setAttribute('aria-pressed', ya); });
    const cocok = semua.filter(([, x]) => (!st.kat || x[0] === st.kat) && (!q || q.split(/\s+/).every((w) => polos(x.slice(1, 5).join(' ')).toLowerCase().includes(w))));
    if (!cocok.length) { el.innerHTML = '<div class="empty"><p>Tidak ada hasil pencarian.</p></div>'; return; }
    if (!q) { el.innerHTML = htmlAbjad(cocok, ([, x]) => x[1], baris); pasangAbjad(el); return; }
    // yang namanya cocok tampil lebih dulu daripada yang hanya disebut di penjelasan
    const nilai = ([, x]) => (x[1].toLowerCase().startsWith(q) ? 2 : `${x[1]} ${x[2]}`.toLowerCase().includes(q) ? 1 : 0);
    el.innerHTML = `<div class="abj-baris" data-tetap>${cocok.sort((a, b) => nilai(b) - nilai(a)).map(baris).join('')}</div>`;
  };
  root.querySelector('#qIst').oninput = (e) => { st.q = e.target.value; tulis(); };
  root.querySelector('#katIst').onclick = (e) => { const b = e.target.closest('button'); if (b) { st.kat = st.kat === b.dataset.k ? '' : b.dataset.k; tulis(); } };
  root.querySelector('#acakIst').onclick = () => { // memakai jalur ketukan yang sama dengan istilah biasa
    const pilihan = semua.filter(([, x]) => !st.kat || x[0] === st.kat);
    const b = document.createElement('button');
    b.dataset.ist = pilihan[Math.floor(Math.random() * pilihan.length)][0];
    b.hidden = true;
    el.append(b); b.click(); b.remove();
  };
  tulis();
}
