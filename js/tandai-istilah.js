// Istilah di dalam teks (Panduan, kalkulator, penjelasan "?") dijadikan tombol. Artinya di istilah.js, dimuat saat diketuk.
// Id yang dipakai di sini diperiksa ada di isi-istilah.js oleh tests/cek-modul.mjs.
import { bahasa } from './bahasa.js';
import { esc } from './util.js';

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
  'draft survey': 'draftsurvey', 'draft kapal': 'draft', 'quarter mean': 'quartermean', 'tabel hidrostatik': 'hidrostatik',
  'buku stabilitas': 'stabilitas', displacement: 'displacement', deadweight: 'deadweight',
  lightship: 'lightship', LBP: 'lbp', TPC: 'tpc', LCF: 'lcf', MTC: 'mtc', 'koreksi trim': 'koreksitrim', 'density air': 'densityair',
  hidrometer: 'hidrometer', ballast: 'ballast', 'curah padat': 'curahpadat', palka: 'palka',
  VCF: 'vcf', BSW: 'bsw', 'air bebas': 'airbebas', LCB: 'lcb', 'skala deadweight': 'skaladwt', 'draft moulded': 'draftmoulded',
  'pipa sounding': 'pipaduga', 'Koreksi Trim / List': 'koreksitangki', heel: 'koreksitangki', TPI: 'satuaninggris', WPA: 'koefisienbentuk',
  'displacement bersih': 'dispbersih', 'pelat dasar': 'pelatlunas', 'mualim I': 'mualim', konstanta: 'konstanta', 'tengah kapal': 'midship',
  ombak: 'ombak', FP: 'fpap', 'UK P&I Club': 'pandi', 'gelas ukur': 'hidrometer', KB: 'lcb', KMT: 'metasentrum',
  'density tabel': 'densitytabel', 'displacement terkoreksi': 'dispterkoreksi', 'letak angka draft': 'letakangka', 'tongkang kotak': 'bentuklambung', 'sisa mm': 'sisamm', 'ASTM 54': 'astm54',
};
/** Kata yang sama dalam terjemahan Panduan (kamus.js). */
const KATA_EN = {
  'gauging tape': 'pita', 'sounding tape': 'pita', bob: 'bandul', 'gauge hatch': 'lubangukur', 'datum plate': 'meja', 'calibration table': 'tabel', 'fraction table': 'fraksi',
  interpolation: 'interpolasi', simplo: 'triplo', 'corrected height': 'terkoreksi', 'corrected level': 'terkoreksi', 'calibration temperature': 'suhukal',
  'expansion coefficient': 'muai', 'correction factor': 'faktor', density: 'density', 'in vacuo': 'udara', 'in air': 'udara', 'V app': 'vapp', 'V obs': 'vobs', KGM: 'satuan',
  'storage tank': 'tangkitimbun', thermometer: 'termometer', PPE: 'apd', 'opening sounding': 'awalakhir', isotank: 'isotank', isotanks: 'isotank', flexitank: 'flexitank',
  representative: 'representatif', homogeneous: 'homogen', 'semi-solid': 'semipadat', 'semi-solids': 'semipadat', heating: 'pemanasan', 'sampling point': 'samplingpoint', 'zone sampler': 'alatcontoh',
  archive: 'arsip', 'security seal': 'segel', MSDS: 'msds', CPO: 'cpo', 'inspection instruction': 'instruksi', 'Form 3D': 'form3d', PEB: 'peb', PIB: 'pib',
  'Physical Inspection BA': 'bapfp', 'Sampling BA': 'bapcb', 'BA-PFP': 'bapfp', 'BA-PCB': 'bapcb', 'continuation sheet': 'lanjutan',
  'continuation sheets': 'lanjutan', BLBC: 'blbc', NITKU: 'nitku', surveyor: 'surveyor',
  stratification: 'stratifikasi', ullage: 'ullage', stearin: 'stearin', olein: 'olein',
  'draft survey': 'draftsurvey', 'quarter mean': 'quartermean', 'hydrostatic table': 'hidrostatik', 'stability booklet': 'stabilitas', displacement: 'displacement', deadweight: 'deadweight',
  lightship: 'lightship', LBP: 'lbp', TPC: 'tpc', LCF: 'lcf', MTC: 'mtc', 'trim correction': 'koreksitrim', 'water density': 'densityair',
  hydrometer: 'hidrometer', ballast: 'ballast', 'dry bulk': 'curahpadat', holds: 'palka',
  VCF: 'vcf', BSW: 'bsw', 'free water': 'airbebas', LCB: 'lcb', 'deadweight scale': 'skaladwt', 'moulded draft': 'draftmoulded',
  'sounding pipe': 'pipaduga', 'Trim / List Correction': 'koreksitangki', heel: 'koreksitangki', TPI: 'satuaninggris', WPA: 'koefisienbentuk',
  FP: 'fpap', 'UK P&I Club': 'pandi',
  'table density': 'densitytabel', 'corrected displacement': 'dispterkoreksi', 'box-shaped barge': 'bentuklambung', 'remaining mm': 'sisamm', 'ASTM 54': 'astm54',
};
const KATA_ZH = {
  量油尺: 'pita', 尺锤: 'bandul', 量油口: 'lubangukur', 基准板: 'meja', 罐容表: 'tabel', 小数表: 'fraksi', 插值: 'interpolasi', 修正后高度: 'terkoreksi', 标定温度: 'suhukal',
  膨胀系数: 'muai', 修正系数: 'faktor', 密度: 'density', 'in vacuo': 'udara', 'V app': 'vapp', 'V obs': 'vobs', KGM: 'satuan', 温度计: 'termometer', 防护装备: 'apd',
  期初检尺: 'awalakhir', 集装罐: 'isotank', 液袋: 'flexitank', 代表性: 'representatif', 半固体: 'semipadat', 'sampling point': 'samplingpoint', 'zone sampler': 'alatcontoh',
  存档: 'arsip', 封志: 'segel', MSDS: 'msds', CPO: 'cpo', 查验指令: 'instruksi', 'Form 3D': 'form3d', PEB: 'peb', PIB: 'pib', '实物查验 BA': 'bapfp', '取样 BA': 'bapcb',
  'BA-PFP': 'bapfp', 'BA-PCB': 'bapcb', 续页: 'lanjutan', BLBC: 'blbc', NITKU: 'nitku', 分层: 'stratifikasi', 空距: 'ullage', 空高: 'ullage',
  水尺计重: 'draftsurvey', 加权平均吃水: 'quartermean', 静水力表: 'hidrostatik', 稳性手册: 'stabilitas', 排水量: 'displacement', 载重量: 'deadweight', 空船重量: 'lightship', LBP: 'lbp', TPC: 'tpc', LCF: 'lcf', MTC: 'mtc',
  FP: 'fpap', 'UK P&I Club': 'pandi', 纵倾修正: 'koreksitrim', 水密度: 'densityair', 密度计: 'hidrometer', 比重计: 'hidrometer', 压载水: 'ballast',
  固体散货: 'curahpadat', 货舱: 'palka', VCF: 'vcf', BSW: 'bsw', 游离水: 'airbebas', LCB: 'lcb', 载重标尺: 'skaladwt', 型吃水: 'draftmoulded', 测深管: 'pipaduga',
  横倾修正: 'koreksitangki', TPI: 'satuaninggris', WPA: 'koefisienbentuk',
  表列密度: 'densitytabel', 修正后排水量: 'dispterkoreksi', 箱形驳船: 'bentuklambung', 剩余毫米: 'sisamm', 'ASTM 54': 'astm54',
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
      acceptNode: (n) => (n.parentElement.closest(`a, button, label, svg, code, h3, h4, [data-tetap]:not(.bantu-isi), #sampOut${dalam
        ? ', summary, th, .field, .sa-hitung, .dens-tanya'
        : ''}`)
        || (dalam && !n.parentElement.closest(dalam))
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT),
    });
    const teks = [];
    while (jalan.nextNode()) teks.push(jalan.currentNode);
    for (const n of teks) {
      let html = ''; let akhir = 0;
      for (const m of n.data.matchAll(polaKata)) {
        const id = petaKata.get(m[0].toLowerCase().replace(/\s+/g, ' '));
        if (!id || sudah.has(id)) continue;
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

/** "{id|tulisan}" di dalam teks dijadikan tombol istilah. */
export const isiIstilah = (s) => s.replace(/\{(\w+)\|([^}]+)\}/g, (_, id, teks) => `<button type="button" class="ist" data-ist="${id}">${teks}</button>`);
