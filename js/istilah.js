// Tampilan Panduan › Istilah: kelompok berwarna, daftar per abjad, dan pop-up bertingkat. Isinya di isi-istilah.js.
import { cuplikan, kena, polaCari } from './sorot.js';
import { esc } from './util.js';
import { htmlSingkatan } from './singkatan.js';
import { KATEGORI, ISTILAH } from './isi-istilah.js';
import { htmlAbjad, pasangAbjad } from './abjad.js';
import { bahasa, saatBahasa } from './bahasa.js';

// ------------------------------------------------------------------ isi menurut bahasa aktif
// isi istilah Inggris/Cina dimuat hanya saat bahasa itu dipakai
const ASING = {};
async function muatAsing(b) {
  if (ASING[b]) return;
  if (b === 'en') { const m = await import('./isi-istilah-en.js'); ASING.en = [m.KATEGORI_EN, m.ISTILAH_EN]; }
  if (b === 'zh') { const m = await import('./isi-istilah-zh.js'); ASING.zh = [m.KATEGORI_ZH, m.ISTILAH_ZH]; }
}
saatBahasa(muatAsing);
if (bahasa() !== 'id') await muatAsing(bahasa());
/** [kelompok, nama, singkat, arti, guna] dalam bahasa aktif; id & {id|tulisan} sama di semua bahasa. */
export const ist = (id) => { const x = ISTILAH[id]; const a = x && ASING[bahasa()]?.[1][id]; return a ? [x[0], ...a] : x; };
const namaKat = (k) => ASING[bahasa()]?.[0][k] ?? KATEGORI.find(([x]) => x === k)[1];
/** Kelompok menurut abjad nama yang tampil, jadi urutannya mengikuti bahasa. */
const katUrut = () => [...KATEGORI].sort((a, c) => namaKat(a[0]).localeCompare(namaKat(c[0]), { en: 'en', zh: 'zh' }[bahasa()] || 'id'));
/** Teks pop-up istilah: pop-upnya data-tetap (tidak lewat kamus.js), jadi diterjemahkan di sini. */
const L = {
  lapangan: ['Di lapangan', 'In the field', '现场要点'], terkait: ['Terkait', 'Related', '相关'],
  tingkat: ['Tingkat', 'Level', '层级'], salin: ['Salin', 'Copy', '复制'], jejak: ['Istilah yang sedang dibuka', 'Open terms', '已打开的术语'],
  disalin: ['Teks disalin', 'Text copied', '已复制'], gagal: ['Teks tidak dapat disalin di browser ini.', 'The text cannot be copied in this browser.', '此浏览器无法复制文字。'],
  cari: ['Cari istilah…', 'Search terms…', '搜索术语…'], acak: ['Buka istilah acak', 'Open a random term', '随机打开一个术语'],
  kosong: ['Tidak ada hasil pencarian.', 'No search results.', '没有搜索结果。'], kelompok: ['Kelompok istilah', 'Term groups', '术语分组'],
};
const t = (k) => L[k][{ en: 1, zh: 2 }[bahasa()] || 0];

export const isiIstilah = (s) => s.replace(/\{(\w+)\|([^}]+)\}/g, (_, id, teks) => `<button type="button" class="ist" data-ist="${id}">${teks}</button>`);
const polos = (s) => s.replace(/\{\w+\|([^}]+)\}/g, '$1');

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
  'draft survey': 'draftsurvey', 'draft kapal': 'draft', 'quarter mean': 'quartermean', 'tabel hidrostatik': 'hidrostatik', 'buku stabilitas': 'stabilitas', displacement: 'displacement', deadweight: 'deadweight',
  lightship: 'lightship', LBP: 'lbp', TPC: 'tpc', LCF: 'lcf', MTC: 'mtc', 'koreksi trim': 'koreksitrim', 'density air': 'densityair', hidrometer: 'hidrometer', ballast: 'ballast', 'curah padat': 'curahpadat', palka: 'palka',
  VCF: 'vcf', BSW: 'bsw', 'air bebas': 'airbebas', LCB: 'lcb', 'skala deadweight': 'skaladwt', 'draft moulded': 'draftmoulded', 'pipa sounding': 'pipaduga', 'Koreksi Trim / List': 'koreksitangki', heel: 'koreksitangki', TPI: 'satuaninggris', WPA: 'koefisienbentuk',
  'displacement bersih': 'dispbersih', 'pelat dasar': 'pelatlunas', 'mualim I': 'mualim', konstanta: 'konstanta', 'tengah kapal': 'midship', ombak: 'ombak', FP: 'fpap', 'UK P&I Club': 'pandi', 'gelas ukur': 'hidrometer', KB: 'lcb', KMT: 'metasentrum',
};
/** Kata yang sama dalam terjemahan Panduan (kamus.js). */
const KATA_EN = {
  'gauging tape': 'pita', 'sounding tape': 'pita', bob: 'bandul', 'gauge hatch': 'lubangukur', 'datum plate': 'meja', 'calibration table': 'tabel', 'fraction table': 'fraksi',
  interpolation: 'interpolasi', simplo: 'triplo', 'corrected height': 'terkoreksi', 'corrected level': 'terkoreksi', 'calibration temperature': 'suhukal',
  'expansion coefficient': 'muai', 'correction factor': 'faktor', density: 'density', 'in vacuo': 'udara', 'in air': 'udara', 'V app': 'vapp', 'V obs': 'vobs', KGM: 'satuan',
  'storage tank': 'tangkitimbun', thermometer: 'termometer', PPE: 'apd', 'opening sounding': 'awalakhir', isotank: 'isotank', isotanks: 'isotank', flexitank: 'flexitank',
  representative: 'representatif', homogeneous: 'homogen', 'semi-solid': 'semipadat', 'semi-solids': 'semipadat', heating: 'pemanasan', 'sampling point': 'samplingpoint', 'zone sampler': 'alatcontoh',
  archive: 'arsip', 'security seal': 'segel', MSDS: 'msds', CPO: 'cpo', 'inspection instruction': 'instruksi', 'Form 3D': 'form3d', PEB: 'peb', PIB: 'pib',
  'Physical Inspection BA': 'bapfp', 'Sampling BA': 'bapcb', 'BA-PFP': 'bapfp', 'BA-PCB': 'bapcb', 'continuation sheet': 'lanjutan', 'continuation sheets': 'lanjutan', BLBC: 'blbc', NITKU: 'nitku', surveyor: 'surveyor',
  stratification: 'stratifikasi', ullage: 'ullage', stearin: 'stearin', olein: 'olein',
  'draft survey': 'draftsurvey', 'quarter mean': 'quartermean', 'hydrostatic table': 'hidrostatik', 'stability booklet': 'stabilitas', displacement: 'displacement', deadweight: 'deadweight',
  lightship: 'lightship', LBP: 'lbp', TPC: 'tpc', LCF: 'lcf', MTC: 'mtc', 'trim correction': 'koreksitrim', 'water density': 'densityair', hydrometer: 'hidrometer', ballast: 'ballast', 'dry bulk': 'curahpadat', holds: 'palka',
  VCF: 'vcf', BSW: 'bsw', 'free water': 'airbebas', LCB: 'lcb', 'deadweight scale': 'skaladwt', 'moulded draft': 'draftmoulded', 'sounding pipe': 'pipaduga', 'Trim / List Correction': 'koreksitangki', heel: 'koreksitangki', TPI: 'satuaninggris', WPA: 'koefisienbentuk', FP: 'fpap', 'UK P&I Club': 'pandi',
};
const KATA_ZH = {
  量油尺: 'pita', 尺锤: 'bandul', 量油口: 'lubangukur', 基准板: 'meja', 罐容表: 'tabel', 小数表: 'fraksi', 插值: 'interpolasi', 修正后高度: 'terkoreksi', 标定温度: 'suhukal',
  膨胀系数: 'muai', 修正系数: 'faktor', 密度: 'density', 'in vacuo': 'udara', 'V app': 'vapp', 'V obs': 'vobs', KGM: 'satuan', 温度计: 'termometer', 防护装备: 'apd',
  期初检尺: 'awalakhir', 集装罐: 'isotank', 液袋: 'flexitank', 代表性: 'representatif', 半固体: 'semipadat', 'sampling point': 'samplingpoint', 'zone sampler': 'alatcontoh',
  存档: 'arsip', 封志: 'segel', MSDS: 'msds', CPO: 'cpo', 查验指令: 'instruksi', 'Form 3D': 'form3d', PEB: 'peb', PIB: 'pib', '实物查验 BA': 'bapfp', '取样 BA': 'bapcb',
  'BA-PFP': 'bapfp', 'BA-PCB': 'bapcb', 续页: 'lanjutan', BLBC: 'blbc', NITKU: 'nitku', 分层: 'stratifikasi', 空距: 'ullage', 空高: 'ullage',
  水尺计重: 'draftsurvey', 加权平均吃水: 'quartermean', 静水力表: 'hidrostatik', 稳性手册: 'stabilitas', 排水量: 'displacement', 载重量: 'deadweight', 空船重量: 'lightship', LBP: 'lbp', TPC: 'tpc', LCF: 'lcf', MTC: 'mtc',
  FP: 'fpap', 'UK P&I Club': 'pandi', 纵倾修正: 'koreksitrim', 水密度: 'densityair', 密度计: 'hidrometer', 比重计: 'hidrometer', 压载水: 'ballast', 固体散货: 'curahpadat', 货舱: 'palka', VCF: 'vcf', BSW: 'bsw', 游离水: 'airbebas', LCB: 'lcb', 载重标尺: 'skaladwt', 型吃水: 'draftmoulded', 测深管: 'pipaduga', 横倾修正: 'koreksitangki', TPI: 'satuaninggris', WPA: 'koefisienbentuk',
};
const siapKata = {};
/** Peta & pola kata untuk bahasa aktif. Kata Latin dibatasi huruf di kiri-kanannya; aksara Cina tidak berspasi, jadi tanpa batas. */
function kataBahasa() {
  const b = bahasa();
  if (siapKata[b]) return siapKata[b];
  const peta = { id: KATA_PANDUAN, en: KATA_EN, zh: KATA_ZH }[b];
  const pola = Object.keys(peta).sort((a, c) => c.length - a.length).map((k) => {
    const isi = k.replace(/[-\s]/g, (c) => (c === ' ' ? '\\s+' : '-'));
    return /^[\x20-\x7e]+$/.test(k) ? `(?<![A-Za-z0-9\u00c0-\u024f-])${isi}(?![A-Za-z0-9\u00c0-\u024f-])` : isi;
  });
  siapKata[b] = { peta: new Map(Object.entries(peta).map(([k, id]) => [k.toLowerCase(), id])), pola: new RegExp(pola.join('|'), 'giu') };
  return siapKata[b];
}
/**
 * Jadikan kemunculan pertama tiap istilah di setiap bagian (sel) bisa diketuk; pop-upnya dibuka lewat [data-ist].
 * dalam = hanya teks di dalam pemilih ini, bukan seluruh bagian (kalkulator).
 * Bahasa lain: ditandai sesudah kamus.js selesai menerjemahkan, karena tombol di tengah kalimat membuat kalimatnya tidak dikenali kamus.
 */
export function tandaiIstilah(root, sel = '.acc-body', dalam = '') {
  if (bahasa() !== 'id') { setTimeout(() => { if (root.isConnected) tandai(root, sel, dalam); }, 0); return; }
  tandai(root, sel, dalam);
}
/** Kalkulator: istilah hanya ditandai di teks penjelasan, sekali per langkah. Label isian, judul, tombol, dan hasil sengaja tidak, supaya tidak salah ketuk saat mengisi angka. */
export const tandaiKalkulator = (root) => tandaiIstilah(root, '.langkah', '.petunjuk, .help');
function tandai(root, sel, dalam) {
  const { peta: petaKata, pola: polaKata } = kataBahasa();
  for (const bagian of [...(root.matches?.(sel) ? [root] : []), ...root.querySelectorAll(sel)]) {
    const sudah = new Set();
    const jalan = document.createTreeWalker(bagian, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest(`a, button, label, svg, code, h4, [data-tetap]:not(.bantu-isi), #sampOut${dalam ? ', summary, th, .field, .sa-hitung, .dens-tanya' : ''}`) || (dalam && !n.parentElement.closest(dalam)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const teks = [];
    while (jalan.nextNode()) teks.push(jalan.currentNode);
    for (const n of teks) {
      let html = ''; let akhir = 0;
      for (const m of n.data.matchAll(polaKata)) {
        const id = petaKata.get(m[0].toLowerCase().replace(/\s+/g, ' '));
        if (!id || !ISTILAH[id] || sudah.has(id)) continue;
        sudah.add(id);
        html += `${esc(n.data.slice(akhir, m.index))}<button type="button" class="ist" data-ist="${id}" data-tetap>${esc(m[0])}</button>`;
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
/** Gambar di atas arti istilah. LCF: kapal mengayun sekali di titik tumpunya. */
const GAMBAR = {
  lcf: () => {
    const [plus, minus, tengah] = { en: ['+ stern', '− bow', 'midship'], zh: ['+ 船尾', '− 船首', '船中'] }[bahasa()] || ['+ buritan', '− haluan', 'tengah kapal'];
    return `<svg class="ist-gambar" viewBox="0 0 340 150" aria-hidden="true" data-tetap><path class="ig-air" d="M0 74H340V150H0z"/><g class="ig-ayun"><path class="ig-kapal" d="M34 44H70V22H92V44H312L292 104H48Q38 104 36 94Z"/><text class="ig-putih" x="104" y="80">${plus}</text><text class="ig-putih" x="238" y="80">${minus}</text></g>
      <path class="ig-tegak" d="M172 10V128"/><path class="ig-ukur" d="M172 122H222"/><path class="ig-tumpu" d="M222 105l-12 21h24z"/><text x="172" y="144">${tengah}</text><text class="ig-tebal" x="258" y="124">LCF</text></svg>`;
  },
};
/** Buka arti sebuah istilah. Bila istilahnya sudah terbuka di tingkat bawah, kembali ke sana (tidak berputar-putar). */
export function bukaIstilah(id, alat) {
  const { sheet, toast, salin, ikon } = alat;
  const x = ist(id);
  if (!x) return;
  tumpukan = tumpukan.filter((t) => t.el.isConnected);
  const ada = tumpukan.findIndex((t) => t.id === id);
  if (ada >= 0) { tumpukan.splice(ada + 1).reverse().forEach((t) => t.close()); return; }
  const [kat, nama, singkat, arti, guna] = x;
  const berlapis = lembarIstilah().length > 0;
  const lain = terkait(id);
  const jejak = tumpukan.map((x, i) => `<button type="button" data-tingkat="${i}"><i>L${i + 1}</i>${esc(ist(x.id)[1])}</button><span aria-hidden="true">›</span>`).join('');
  const h = sheet({
    title: nama,
    body: `${jejak ? `<nav class="ist-jejak" data-tetap aria-label="${t('jejak')}">${jejak}<b><i>L${tumpukan.length + 1}</i>${esc(nama)}</b></nav>` : ''}
      ${GAMBAR[id]?.() || ''}<div class="ist-isi k-${kat}" data-tetap><div class="ist-kepala">${ikonKat(kat)}<div><span class="ist-label">${esc(namaKat(kat))}</span><p class="ist-singkat">${esc(singkat)}</p></div></div>${htmlSingkatan(`${ISTILAH[id][1]} ${ISTILAH[id][2]} ${ISTILAH[id][3].replace(/\{[^}]+\}/g, ' ')}`, singkat)}<p>${isiIstilah(arti)}</p>
        <div class="ist-guna"><b>${t('lapangan')}</b><p>${isiIstilah(guna)}</p></div>
        ${lain.length ? `<span class="ist-label">${t('terkait')}</span><div class="ist-chip">${lain.map((k) => `<button type="button" data-ist="${k}">${esc(ist(k)[1])}</button>`).join('')}</div>` : ''}</div>`,
    foot: berlapis ? '<button class="btn ghost" data-close>Kembali</button><button class="btn" data-tutup-semua>Tutup semua</button>' : '<button class="btn" data-close>Tutup</button>',
    onMount: (el) => {
      el.classList.add('sheet-istilah');
      el.querySelector('.sheet-head h2, .sheet-head h3, .sheet-head .title')?.setAttribute('data-tetap', ''); // nama istilah sudah dalam bahasa aktif
      const tingkat = tumpukan.length + 1;
      el.querySelector('.sheet-head [data-close]').insertAdjacentHTML('beforebegin',
        `<span class="ist-tingkat" data-tetap role="img" aria-label="${t('tingkat')} ${tingkat}" title="${t('tingkat')} ${tingkat}">L${tingkat}</span><button type="button" class="icon-btn" data-salin-ist data-tetap aria-label="${t('salin')}" title="${t('salin')}">${ikon}</button>`);
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tingkat]');
        if (b) bukaIstilah(tumpukan[+b.dataset.tingkat].id, alat);
        if (e.target.closest('[data-salin-ist]')) {
          salin(`${nama} (${singkat})\n${polos(arti)}\n\n${t('lapangan')}: ${polos(guna)}`).then((ok) => toast(ok ? t('disalin') : t('gagal'), ok ? 'ok' : 'err'));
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
  vFraksi: ['fraksi', 'tabel'], density: ['density', 'stratifikasi'], baContoh: ['representatif', 'titik', 'arsip'], baForm3d: ['form3d', 'peb', 'pib'], baSounding: ['bapfp'],
  ullageAcuan: ['ullage', 'acuan'], airBebas: ['airbebas', 'pastaair'], vcf: ['vcf', 'density15'], bsw: ['bsw', 'airbebas'], koreksiTrim: ['koreksitangki', 'trim', 'list', 'tabeltangki'] };
export const htmlTerkait = (k) => (TERKAIT[k] ? `<p class="ist-terkait" data-tetap>${TERKAIT[k].map((id) => `<button type="button" class="ist" data-ist="${id}">${esc(ist(id)[1])}</button>`).join('')}</p>` : '');
export { TERKAIT };
/** Istilah yang namanya disebut dalam kalimat (dipakai Asisten): [{ id, nama }]. */
export function cariIstilah(kalimat, maks = 4) {
  const polosKata = (s) => ` ${String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ').trim()} `;
  const q = polosKata(kalimat);
  return Object.keys(ISTILAH).map((id) => {
    const nama = ist(id)[1];
    const n = polosKata(nama.replace(/\(.*?\)/g, ''));
    const cocok = n.trim().length > 1 && (/[\u4e00-\u9fff]/.test(n) ? q.includes(n.trim()) : q.includes(n) || q.includes(polosKata(ISTILAH[id][1])));
    return cocok ? { id, nama, p: n.length } : null;
  }).filter(Boolean).sort((a, b) => b.p - a.p).slice(0, maks).map(({ id, nama }) => ({ id, nama }));
}

/** Istilah yang nama atau arti singkatnya memuat semua kata ini (kotak cari Panduan): [{ id, nama, singkat }]. */
export function cariKataIstilah(q) {
  const pola = polaCari(q);
  return pola.length ? Object.keys(ISTILAH).map((id) => ({ id, nama: ist(id)[1], singkat: ist(id)[2] })).filter((x) => pola.every((re) => kena(re, `${x.nama} ${x.singkat}`)))
    .sort((a, b) => kena(pola[0], b.nama) - kena(pola[0], a.nama)) : [];
}

// ------------------------------------------------------------------ daftar istilah
const st = { q: '', kat: '' };
/** Semua istilah dalam bahasa aktif, urut abjad (Cina: urut pinyin). */
const semuaIst = () => Object.keys(ISTILAH).map((id) => [id, ist(id)]).sort((a, b) => a[1][1].localeCompare(b[1][1], { en: 'en', zh: 'zh' }[bahasa()] || 'id', { sensitivity: 'base' }));
const baris = ([id, x], cocok = '') => `<button type="button" class="ist-baris k-${x[0]}" data-ist="${id}">${ikonKat(x[0])}<span class="isi"><b>${esc(x[1])}</b><small>${esc(x[2])}</small>${cocok ? `<small class="ist-cocok">${esc(cocok)}</small>` : ''}</span>${panah}</button>`;
export function htmlIstilah() {
  return `<div class="ist-cari" data-tetap><input class="input search" id="qIst" type="search" data-sorot="#daftarIst" placeholder="${t('cari')}" value="${esc(st.q)}">
      <button type="button" class="ist-acak" id="acakIst" aria-label="${t('acak')}" title="${t('acak')}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 7H7c5 0 4.500 10 9.500 10H20M3.500 17H7c1.600 0 2.600-1 3.400-2.500M13.200 9.500C14 8 15 7 16.500 7H20M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/></svg></button></div>
    <div class="ist-kat" id="katIst" role="group" aria-label="${t('kelompok')}" data-tetap>${katUrut().map(([k]) => `<button type="button" class="k-${k}" data-k="${k}">${ikonKat(k)}<b>${esc(namaKat(k))}</b></button>`).join('')}</div>
    <div id="daftarIst" data-tetap></div>`;
}
export function pasangIstilah(root) {
  const el = root.querySelector('#daftarIst');
  const semua = semuaIst();
  const tulis = () => {
    const q = st.q.trim().toLowerCase();
    root.querySelector('#katIst').classList.toggle('disaring', !!st.kat);
    root.querySelectorAll('#katIst button').forEach((b) => { const ya = b.dataset.k === st.kat; b.classList.toggle('active', ya); b.setAttribute('aria-pressed', ya); });
    const cocok = semua.filter(([, x]) => (!st.kat || x[0] === st.kat) && (!q || q.split(/\s+/).every((w) => polos(x.slice(1, 5).join(' ')).toLowerCase().includes(w))));
    if (!cocok.length) { el.innerHTML = `<div class="empty"><p>${t('kosong')}</p></div>`; return; }
    if (!q) { el.innerHTML = htmlAbjad(cocok, ([, x]) => x[1], (x) => baris(x)); pasangAbjad(el); return; }
    // yang namanya cocok tampil lebih dulu daripada yang hanya disebut di penjelasan
    const nilai = ([, x]) => (x[1].toLowerCase().startsWith(q) ? 2 : `${x[1]} ${x[2]}`.toLowerCase().includes(q) ? 1 : 0);
    // katanya hanya ada di penjelasan: tampilkan potongan kalimatnya
    const pola = polaCari(q);
    const alasan = ([, x]) => (pola.every((re) => kena(re, `${x[1]} ${x[2]}`)) ? '' : cuplikan(polos(`${x[3]} ${x[4]}`), pola));
    el.innerHTML = `<div class="abj-baris" data-tetap>${cocok.sort((a, b) => nilai(b) - nilai(a)).map((x) => baris(x, alasan(x))).join('')}</div>`;
  };
  root.querySelector('#qIst').oninput = (e) => { st.q = e.target.value; tulis(); };
  root.querySelector('#katIst').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st.kat = st.kat === b.dataset.k ? '' : b.dataset.k; tulis(); el.classList.remove('ganti'); void el.offsetWidth; el.classList.add('ganti'); };
  root.querySelector('#acakIst').onclick = () => { // memakai jalur ketukan yang sama dengan istilah biasa
    const pilihan = semua.filter(([, x]) => !st.kat || x[0] === st.kat);
    const b = document.createElement('button');
    b.dataset.ist = pilihan[Math.floor(Math.random() * pilihan.length)][0];
    b.hidden = true;
    el.append(b); b.click(); b.remove();
  };
  tulis();
}
