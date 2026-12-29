// Contoh tabel hidrostatik dari berbagai gaya buku kapal: kolomnya bisa diketuk di Panduan (Macam-macam tabel hidrostatik)
// dan dipakai permainan Buku Kapal. Satu kapal rekaan yang sama (LBP 180 m), hanya nama kolom, satuan, dan tandanya yang berbeda.
// Teksnya tiga bahasa di sini (elemennya data-tetap, tidak lewat kamus.js); nama kolom ditulis seperti di buku aslinya.
import { esc, fmt } from './util.js';
import { bahasa } from './bahasa.js';
import { isiIstilah } from './tandai-istilah.js';

const b = () => ({ en: 1, zh: 2 }[bahasa()] || 0);

/** Isi kolom: [sebutan, penjelasan]. DIPAKAI = yang diisi di SMARTS. */
export const DIPAKAI = ['draft', 'disp', 'tpc', 'mtc', 'lcf'];
export const KOLOM = {
  draft: [['Draft', 'Draft', '吃水'], [
    'Baris dicari di kolom ini, memakai {quartermean|quarter mean}.', 'Find the row in this column, using the {quartermean|quarter mean}.',
    '用{quartermean|四分之一平均吃水}在此栏找到所在行。',
  ]],
  disp: [['Displacement', 'Displacement', '排水量'], [
    'Dipakai. {displacement|Berat seluruh kapal} dalam air laut, sudah termasuk pelat lambung.',
    'Used. The {displacement|weight of the whole ship} in sea water, plating included.', '要用。海水中{displacement|全船重量}，已含外板。',
  ]],
  tpc: [['TPC', 'TPC', 'TPC'], ['Dipakai. {tpc|Berat untuk setiap 1 cm} draft.', 'Used. {tpc|Weight per 1 cm} of draft.', '要用。{tpc|每 1 cm 吃水的重量}。']],
  mtc: [['MTC', 'MTC', 'MTC'], [
    'Dipakai, tetapi selisihnya: {mtc|MTC} 50 cm di atas dikurangi 50 cm di bawah quarter mean.',
    'Used, but as a difference: {mtc|MTC} 50 cm above minus 50 cm below the quarter mean.', '要用，但取差值：四分之一平均吃水上 50 cm 与下 50 cm 的 {mtc|MTC} 之差。',
  ]],
  lcf: [['LCF', 'LCF', 'LCF'], [
    'Dipakai. {lcf|Titik tumpu trim}. Periksa diukur dari mana dan arti tandanya.',
    'Used. The {lcf|pivot point of the trim}. Check where it is measured from and what the sign means.', '要用。{lcf|纵倾的支点}。注意从哪里量起以及正负号含义。',
  ]],
  lcb: [['LCB', 'LCB', 'LCB'], [
    'Dilewati. {lcb|Titik apung}, sering bersebelahan dan mirip dengan LCF.',
    'Skip. The {lcb|centre of buoyancy}, often next to LCF and similar to it.', '略过。{lcb|浮心}，常与 LCF 相邻且数值相近。',
  ]],
  dispm: [['Displacement moulded', 'Moulded displacement', '型排水量'], [
    'Dilewati. {dispextreme|Tanpa pelat lambung}, jadi angkanya sedikit lebih kecil.',
    'Skip. {dispextreme|Without the plating}, so slightly too small.', '略过。{dispextreme|不含外板}，数值略小。',
  ]],
  vol: [['Volume', 'Volume', '体积'], ['Dilewati. {volumepindah|Volume air} dalam m³, bukan berat.', 'Skip. {volumepindah|Volume of water} in m³, not a weight.', '略过。{volumepindah|排水体积}（m³），不是重量。']],
  kb: [['KB', 'KB', 'KB'], ['Dilewati. Tinggi {lcb|titik apung} dari dasar.', 'Skip. Height of the {lcb|centre of buoyancy}.', '略过。{lcb|浮心}距基线高度。']],
  km: [['KM', 'KM', 'KM'], [
    'Dilewati. {metasentrum|Untuk stabilitas kapal}. Jangan tertukar dengan MTC.',
    'Skip. {metasentrum|For ship stability}. Do not confuse it with MTC.', '略过。{metasentrum|用于船舶稳性}，勿与 MTC 混淆。',
  ]],
  dwt: [['Deadweight', 'Deadweight', '载重量'], [
    'Dilewati. {deadweight|Daya angkut}, sudah dikurangi berat kapal kosong.',
    'Skip. {deadweight|Carrying capacity}, with the empty ship already deducted.', '略过。{deadweight|载重量}，已扣除空船重量。',
  ]],
  dispfw: [['Displacement air tawar', 'Fresh water displacement', '淡水排水量'], [
    'Dilewati bila memakai density tabel 1,025. Kolom ini untuk {dispswfw|air tawar}.',
    'Skip when the table density is 1.025. This column is for {dispswfw|fresh water}.', '表列密度用 1.025 时略过。此栏用于{dispswfw|淡水}。',
  ]],
};

/** Satu buku: { k, nama, ket, moulded, kol: [judul kolom, satuan, isi, desimal], baris }. Baris pertama selalu draft terkecil. */
export const BUKU = [
  { k: 'jepang', nama: ['Gaya Jepang', 'Japanese style', '日本式'],
    ket: [
      'Huruf M (atau ⊗) berarti dari tengah kapal. Di contoh ini minus berarti ke depan, sama dengan SMARTS, jadi MF disalin apa adanya.',
      'The letter M (or ⊗) means from midship. In this example minus means forward, the same as SMARTS, so copy MF as it is.',
      '字母 M（或 ⊗）表示从船中量起。本例负号表示向首，与 SMARTS 相同，MF 可直接抄录。',
    ],
    kol: [['DRAFT', 'm', 'draft', 2], ['DISP', 't', 'disp', 0], ['TPC', 't', 'tpc', 1], ['MTC', 't·m', 'mtc', 1], ['MB', 'm', 'lcb', 2], ['MF', 'm', 'lcf', 2], ['TKM', 'm', 'km', 2]],
    baris: [[8, 38700, 52.4, 500.2, -4.05, -1.2, 12.86], [8.1, 39224, 52.5, 502.6, -4.01, -1.08, 12.8], [8.2, 39749, 52.6, 505.1, -3.97, -0.96, 12.74]] },
  { k: 'ap', nama: ['LCF dari AP', 'LCF from AP', 'LCF 自 AP 起'],
    ket: [
      'LCB dan LCF diukur dari AP, jadi angkanya puluhan meter. Di SMARTS pilih <b>Dari AP</b>, lalu ketik apa adanya.',
      'LCB and LCF are measured from AP, so they are tens of meters. In SMARTS choose <b>From AP</b> and type the figure as it is.',
      'LCB 和 LCF 从 AP 量起，因此为数十米。在 SMARTS 中选择<b>自 AP 起</b>，按原样填写。',
    ],
    kol: [['T', 'm', 'draft', 2], ['DISP', 't', 'disp', 0], ['LCB', 'm', 'lcb', 2], ['LCF', 'm', 'lcf', 2], ['TPC', 't/cm', 'tpc', 1], ['MCT', 't·m/cm', 'mtc', 1], ['KMT', 'm', 'km', 2]],
    baris: [[8, 38700, 94.05, 91.2, 52.4, 500.2, 12.86], [8.1, 39224, 94.01, 91.08, 52.5, 502.6, 12.8], [8.2, 39749, 93.97, 90.96, 52.6, 505.1, 12.74]] },
  { k: 'dua', nama: ['Dua displacement', 'Two displacements', '两栏排水量'],
    ket: [
      'Ada dua kolom displacement. Pakai yang bertanda (E), extreme. Di contoh ini plus berarti ke depan: pilih <b>plus ke depan</b>, lalu ketik LCF apa adanya.',
      'There are two displacement columns. Use the one marked (E), extreme. In this example plus means forward: choose <b>plus forward</b> and type LCF as it is.',
      '有两栏排水量，用标有 (E) 即 extreme 的一栏。本例正号表示向首：选择<b>向前为正</b>，LCF 照抄即可。',
    ],
    kol: [
      ['DRAFT EXT', 'm', 'draft', 2], ['DISP (M)', 't', 'dispm', 0], ['DISP (E)', 't', 'disp', 0], ['TPC', 't', 'tpc', 1], ['MTC', 't·m', 'mtc', 1],
      ['LCB', 'm', 'lcb', 2], ['LCF', 'm', 'lcf', 2],
    ],
    baris: [[8, 38512, 38700, 52.4, 500.2, 4.05, 1.2], [8.1, 39034, 39224, 52.5, 502.6, 4.01, 1.08], [8.2, 39557, 39749, 52.6, 505.1, 3.97, 0.96]] },
  { k: 'tiongkok', nama: ['Gaya Tiongkok', 'Chinese style', '中国式'], moulded: true,
    ket: [
      '型吃水 adalah draft moulded: kurangi dulu quarter mean dengan tebal pelat lunas. ▽ itu volume, Δ itu displacement. Di contoh ini plus berarti ke depan: pilih <b>plus ke depan</b>, lalu ketik Xf apa adanya.',
      '型吃水 is moulded draft: first subtract the keel plate thickness from the quarter mean. ▽ is volume, Δ is displacement. In this example plus means forward: choose <b>plus forward</b> and type Xf as it is.',
      '型吃水：先从四分之一平均吃水中减去龙骨板厚度。▽ 为体积，Δ 为排水量。本例正号表示向首：选择<b>向前为正</b>，Xf 照抄即可。',
    ],
    kol: [['型吃水 d', 'm', 'draft', 2], ['▽', 'm³', 'vol', 0], ['Δ', 't', 'disp', 0], ['Xb', 'm', 'lcb', 2], ['Xf', 'm', 'lcf', 2], ['TPC', 't/cm', 'tpc', 1], ['MTC', 't·m/cm', 'mtc', 1]],
    baris: [[8, 37573, 38700, 4.05, 1.2, 52.4, 500.2], [8.1, 38082, 39224, 4.01, 1.08, 52.5, 502.6], [8.2, 38592, 39749, 3.97, 0.96, 52.6, 505.1]] },
  { k: 'inggris', nama: ['Satuan Inggris', 'Imperial units', '英制单位'],
    ket: [
      'Draft dalam kaki dan inci, berat dalam long ton. F di belakang LCF berarti forward, yaitu di depan tengah kapal, dan A berarti di belakangnya. Ubah satuannya dulu: long ton × 1,016, TPI × 0,4, MTI ÷ 8,2.',
      'Draft in feet and inches, weight in long tons. F after LCF means forward of midship, and A means aft of it. Convert first: long tons × 1,016, TPI × 0,4, MTI ÷ 8,2.',
      '吃水为英尺和英寸，重量为长吨。LCF 后的 F 表示在船中之前，A 表示在船中之后。先换算：长吨 × 1,016，TPI × 0,4，MTI ÷ 8,2。',
    ],
    kol: [['DRAFT', 'ft in', 'draft'], ['DISPL', 'LT', 'disp', 0], ['TPI', 'LT/in', 'tpc', 1], ['MTI', 'ft·LT', 'mtc', 0], ['KM', 'ft', 'km', 1], ['LCF', 'ft', 'lcf']],
    baris: [['26′ 00″', 37704, 130.8, 4087, 42.4, '4.2 F'], ['26′ 03″', 38096, 131, 4103, 42.2, '3.9 F'], ['26′ 06″', 38488, 131.2, 4118, 42, '3.6 F']] },
  { k: 'tongkang', nama: ['Tongkang', 'Barge', '驳船'],
    ket: [
      'Kolomnya berpasangan: S.W. air laut dan F.W. air tawar. Pakai DISP S.W. dengan density tabel 1,025. LCF dan MTC ada di halaman lain.',
      'Columns come in pairs: S.W. sea water and F.W. fresh water. Use DISP S.W. with table density 1.025. LCF and MTC are on another page.',
      '栏目成对出现：S.W. 为海水，F.W. 为淡水。用 DISP S.W.，表列密度填 1.025。LCF 和 MTC 在另一页。',
    ],
    kol: [['DRAFT', 'm', 'draft', 2], ['DWT S.W.', 't', 'dwt', 0], ['DWT F.W.', 't', 'dwt', 0], ['DISP S.W.', 't', 'disp', 0], ['DISP F.W.', 't', 'dispfw', 0], ['TPC', 't', 'tpc', 1]],
    baris: [[4, 6800, 6599, 8250, 8049, 22.1], [4.1, 7021, 6814, 8471, 8264, 22.1], [4.2, 7242, 7030, 8692, 8480, 22.2]] },
];
/** Angka satu sel seperti yang tampil. */
export const isiSel = (buku, r, c) => { const v = buku.baris[r][c]; return typeof v === 'number' ? fmt(v, buku.kol[c][3]) : v; };
export const namaKolom = (isi) => KOLOM[isi][0][b()];
export const artiKolom = (isi) => isiIstilah(KOLOM[isi][1][b()]);

const T = {
  judul: ['Ketuk judul kolomnya', 'Tap a column title', '点按栏名'],
  awal: [
    'Kolom berwarna yang dipakai di SMARTS. Ketuk judul kolom untuk melihat artinya.',
    'The coloured columns are used in SMARTS. Tap a column title to see what it means.', '有颜色的栏是 SMARTS 要用的。点按栏名查看含义。',
  ],
  gaya: ['Gaya buku kapal', 'Booklet style', '手册样式'],
};
const t = (k) => T[k][b()];

export const htmlBuku = () => `<div class="bk" data-buku data-tetap><p class="bk-judul"><b>${t('judul')}</b></p>
    <div class="bk-pil" role="group" aria-label="${t('gaya')}">${BUKU.map((x, i) => `<button type="button" data-gaya="${i}">${x.nama[b()]}</button>`).join('')}</div>
    <div class="tabel-geser"></div><p class="bk-arti" role="status"></p><p class="small bk-ket"></p></div>`;

export function pasangBuku(root = document) {
  for (const el of root.querySelectorAll('[data-buku]:not([data-siap])')) {
    el.dataset.siap = '1';
    let pilih = 0; let kolom = -1;
    const gambar = () => {
      const x = BUKU[pilih];
      el.querySelectorAll('[data-gaya]').forEach((z, i) => { z.classList.toggle('active', i === pilih); z.setAttribute('aria-pressed', i === pilih); });
      const kelas = (c) => [DIPAKAI.includes(x.kol[c][2]) && 'ambil', c === kolom && 'kini'].filter(Boolean).join(' ');
      el.querySelector('.tabel-geser').innerHTML = `<table class="il-tabel"><thead><tr>${x.kol
        .map(([j, s], c) =>
          `<th scope="col" class="${kelas(c)}"><button type="button" data-kolom="${c}" aria-pressed="${c === kolom}">${esc(j)}<small>${s}</small></button></th>`)
        .join('')}</tr></thead>
        <tbody>${x.baris.map((_, r) => `<tr>${x.kol.map((__, c) => `<td class="${kelas(c)}">${esc(isiSel(x, r, c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      const isi = x.kol[kolom];
      el.querySelector('.bk-arti').innerHTML = isi ? `<b>${esc(isi[0])}</b>${isi[0] === namaKolom(isi[2]) ? '' : ` = ${namaKolom(isi[2])}`}. ${artiKolom(isi[2])}` : t('awal');
      el.querySelector('.bk-ket').innerHTML = x.ket[b()];
    };
    el.addEventListener('click', (e) => {
      const g = e.target.closest('[data-gaya]'); const k = e.target.closest('[data-kolom]');
      if (!g && !k) return;
      if (g) { pilih = +g.dataset.gaya; kolom = -1; } else kolom = +k.dataset.kolom === kolom ? -1 : +k.dataset.kolom;
      gambar();
      if (k) el.querySelector(`[data-kolom="${k.dataset.kolom}"]`).focus({ preventScroll: true });
    });
    gambar();
  }
}
