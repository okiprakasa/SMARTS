// Permainan singkat di Panduan › Latihan: Baca Pita, Titik Sampling, Baca Draft, Draft Berombak, Baca Hidrometer, Buku Kapal, Urutkan Langkah, Tebak Istilah.
// Gambar dan soal draft serta hidrometer di main-draft.js, soal titik di main-titik.js, tabel kapal di buku-kapal.js.
// Teksnya ditulis di sini dalam tiga bahasa (elemennya data-tetap, tidak lewat kamus.js). Skor 0–100 disimpan per permainan.
import { esc, fmt } from './util.js';
import { bahasa } from './bahasa.js';
import { ISTILAH } from './isi-istilah.js';
import { ist } from './istilah.js';
import { isiIstilah } from './tandai-istilah.js';
import { svgAngkaDraft, tulisAngka, tulisKaki } from './angka-draft.js';
import { BUKU, artiKolom, isiSel, namaKolom } from './buku-kapal.js';
import { jalankanOmbak, soalDraftKaki, soalDraftMeter, soalHidro, soalOmbak, tulisDraft } from './main-draft.js';
import { SEBAB, TITIK } from './main-titik.js';

const b = () => ({ en: 1, zh: 2 }[bahasa()] || 0);
const acak = (n) => Math.floor(Math.random() * n);
const kocok = (a) => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = acak(i + 1); [c[i], c[j]] = [c[j], c[i]]; } return c; };

/** Berpasangan per baris di HP (dua kolom): tangki, baca draft, density dan tabel kapal, umum. Isi: kunci, nama, keterangan, ikon. Kunci juga dipakai untuk skor: latihanTerbaik-<kunci>. */
export const PERMAINAN = [
  ['pita', ['Baca Pita', 'Read the Tape', '读量油尺'], ['Batas basah, ullage, dan air di dasar', 'Wet mark, ullage and bottom water', '湿痕、空高和罐底水'],
    '<path d="M9 3h6v18H9z"/><path d="M9 7h3M9 11h4M9 15h3M9 19h4"/>'],
  ['titik', ['Titik Sampling', 'Sampling Points', '取样点'], ['Tangki, isotank, pipa, suhu, air laut', 'Tank, isotank, pipe, temperature, sea water', '储罐、罐箱、管道、温度、海水'],
    '<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5"/><path d="M12 10h.01M8.5 14h.01M12 14h.01M15.5 14h.01M12 18h.01"/>'],
  ['draft', ['Baca Draft', 'Read the Draft', '读吃水'], ['Air tenang, angka meter dan kaki', 'Calm water, metre and foot marks', '静水，米制和英尺水尺'],
    '<path d="M8 3v11M8 4h4M8 8h3M8 12h4M16 3v7"/><path d="M3 17c1.500-1 3-1 4.500 0s3 1 4.500 0 3-1 4.500 0 3 1 4.500 0M3 21c1.500-1 3-1 4.500 0s3 1 4.500 0 3-1 4.500 0 3 1 4.500 0"/>'],
  ['ombak', ['Draft Berombak', 'Draft in Waves', '波浪中读吃水'], ['Airnya bergerak, cari tengahnya', 'The water moves, find the middle', '水面起伏，找出中间值'],
    '<path d="M3 10c3-5 6-5 9 0s6 5 9 0M3 17c3-5 6-5 9 0s6 5 9 0"/>'],
  ['hidro', ['Baca Hidrometer', 'Read the Hydrometer', '读密度计'], ['Density air di batang alat', 'Water density on the stem', '杆上的水密度'],
    '<path d="M10.500 3h3v7.500c2 1 2.500 3 2.500 5a4 4.500 0 0 1-8 0c0-2 .5-4 2.500-5zM3 13h4M17 13h4"/>'],
  ['buku', ['Buku Kapal', 'Ship Booklet', '船舶手册'], ['Cari angka di tabel hidrostatik', 'Find figures in hydrostatic tables', '在静水力表中找数据'],
    '<path d="M5 4.500h12a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2zM8.500 9h7M8.500 12.500h7M8.500 16h7M12 9v7"/>'],
  ['urut', ['Urutkan Langkah', 'Order the Steps', '排列步骤'], ['Dari persiapan sampai tanda tangan', 'From preparation to signature', '从准备到签字'],
    '<path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v4M4 11.5c0-1.500 2.500-1.500 2.500 0 0 1-2.500 1.500-2.500 2.500h2.500M4 16.500h2.500L5 18.300c2 0 2 2.200 0 2.200-.6 0-1-.3-1-.6"/>'],
  ['tebak', ['Tebak Istilah', 'Guess the Term', '猜术语'], ['Dari penjelasan singkatnya', 'From its short description', '根据简短说明'],
    '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500M9.300 9.500a1.800 1.800 0 1 1 2.500 1.700c-.5.3-.8.6-.8 1.200M11 14v.2"/>'],
];
export const kunciMain = (k) => `latihanTerbaik-${k}`;
export const skorMain = (k) => { try { return Number(localStorage.getItem(kunciMain(k))) || 0; } catch { return 0; } };

const T = {
  menu: ['Menu latihan', 'Quiz menu', '练习菜单'],
  lanjut: ['Lanjut', 'Next', '继续'], lagi: ['Main Lagi', 'Play Again', '再玩一次'], pilih: ['Pilih yang lain', 'Choose another', '选择其他'],
  benar: ['Benar', 'Correct', '正确'], salah: ['Belum tepat', 'Not quite', '不正确'], terbaik: ['Nilai terbaik baru.', 'New best score.', '新的最高分。'],
  tanyaPita: ['Berapa bacaan pitanya?', 'What does the tape read?', '量油尺读数是多少？'],
  ketPita: [
    'Bagian berwarna kuning terkena cairan. Angka pada pita dalam milimeter, satu garis kecil 1 mm.',
    'The yellow part was in the liquid. The figures on the tape are in millimetres; one small tick is 1 mm.', '黄色部分浸过液体。尺上数字的单位为毫米，一小格为 1 mm。',
  ],
  bahasPita: ['Batas basah ada {1} garis kecil di atas angka {0}, jadi {2} mm.', 'The wet mark is {1} mm above {0}, so {2} mm.', '湿痕在数字 {0} 上方 {1} 小格处，即 {2} mm。'],
  tanyaUllage: ['Pita ditahan di {0} mm pada titik acuan. Berapa ullage-nya?', 'The tape is held at {0} mm at the reference point. What is the ullage?', '量油尺在基准点处停在 {0} mm。空高是多少？'],
  ketUllage: [
    'Gambar ini ujung bawah pitanya. Ullage = angka di titik acuan − bagian yang basah.',
    'This is the lower end of the tape. Ullage = figure at the reference point − wetted length.', '图为尺的下端。空高 = 基准点读数 − 浸湿长度。',
  ],
  bahasUllage: ['Bagian yang basah {0} mm. Ullage = {1} − {0} = {2} mm.', 'The wetted length is {0} mm. Ullage = {1} − {0} = {2} mm.', '浸湿长度 {0} mm。空高 = {1} − {0} = {2} mm。'],
  tanyaAir: ['Pasta di bandul berubah warna. Berapa tinggi air di dasar tangki?', 'The paste on the bob has changed colour. How high is the water at the bottom?', '尺锤上的试水膏变色了。罐底水有多高？'],
  ketAir: ['Bagian merah terkena air. Bagian kuning hanya terkena minyak.', 'The red part touched water. The yellow part touched only oil.', '红色部分接触过水，黄色部分只接触过油。'],
  bahasAir: [
    'Batas warnanya di {0} mm. Cari volumenya di tabel, lalu kurangkan dari isi tangki.',
    'The colour change is at {0} mm. Look up its volume in the table and subtract it from the tank contents.', '变色处为 {0} mm。在罐容表中查出体积，再从罐内总量中扣除。',
  ],
  tanyaDraft: ['Berapa bacaan draftnya?', 'What is the draft reading?', '吃水读数是多少？'],
  ketMeter: ['Tinggi satu angka 10 cm, dan nilainya ada di tepi bawah angka.', 'Each figure is 10 cm high and its value is at the lower edge.', '每个数字高 10 cm，数值以下缘为准。'],
  // {0} angka di lambung, {1} jaraknya ke air, {2} nilai tepi yang dipakai, {3} bacaannya
  bacasebagian: [
    'Angka {0} tertutup air sebagian dan masih tampak {1}. Tepi atasnya {2}, jadi draftnya {3}.',
    'Figure {0} is partly covered, with {1} still showing. Its top edge is {2}, so the draft is {3}.', '数字 {0} 部分被水淹没，仍露出 {1}。其上缘为 {2}，因此吃水为 {3}。',
  ],
  bacautuh: [
    'Angka utuh terendah di atas air {0}, tepi bawahnya {2}. Air ada {1} di bawahnya, jadi draftnya {3}.',
    'The lowest full figure above the water is {0}, with its lower edge at {2}. The water is {1} below it, so the draft is {3}.',
    '水面上方最低的完整数字为 {0}，其下缘为 {2}。水面在其下方 {1}，因此吃水为 {3}。',
  ],
  bacatepat: ['Air tepat di tepi bawah angka {0}, jadi draftnya {3}.', 'The water is exactly at the lower edge of {0}, so the draft is {3}.', '水面正好在数字 {0} 的下缘，因此吃水为 {3}。'],
  inci: ['{0} inci', '{0} in', '{0} 英寸'],
  ketKaki: [
    'Angka dalam kaki. Tinggi satu angka 6 inci, jarak antarangka 1 kaki (12 inci).',
    'Figures in feet. Each is 6 inches high, spaced 1 foot (12 inches) apart.', '数字单位为英尺。每个数字高 6 英寸，间隔 1 英尺（12 英寸）。',
  ],
  ketOmbak: [
    'Garis kecil menandai titik tertinggi dan terendah tiap ombak. Tunggu beberapa ombak sebelum menjawab.',
    'The small lines mark the highest and lowest point of each wave. Wait for a few waves before answering.', '短线标出每个波浪的最高点和最低点。请等几个波浪再作答。',
  ],
  bahasOmbak: ['Rata-rata tertinggi {0} dan terendah {1}. Tengahnya {2}.', 'Average highest {0} and lowest {1}. The middle is {2}.', '最高平均 {0}，最低平均 {1}，中间值为 {2}。'],
  tanyaHidro: ['Berapa density airnya?', 'What is the water density?', '水的密度是多少？'],
  ketHidro: ['Dibaca di batas permukaan air. Satu garis kecil 0,001.', 'Read at the water surface. One small tick is 0,001.', '在水面处读数。一小格为 0,001。'],
  bahasHidro: ['Angka di batangnya bertambah ke bawah. Dari {0}, turun {1} garis, jadi {2}.', 'The figures increase downwards. From {0}, go down {1} ticks, so {2}.', '杆上数字向下递增。从 {0} 往下 {1} 格，即 {2}。'],
  tanyaBuku: ['Ketuk {0} pada draft {1}.', 'Tap the {0} at draft {1}.', '点按吃水 {1} 处的{0}。'],
  salahBaris: ['Kolomnya benar, tetapi barisnya bukan draft {0}.', 'Right column, but the row is not draft {0}.', '栏正确，但不是吃水 {0} 这一行。'],
  salahKolom: ['Itu kolom {0}.', 'That is the {0} column.', '那是{0}栏。'], judulLain: ['Di tabel ini {0} ditulis {1}.', 'This table writes {0} as {1}.', '此表中{0}写作 {1}。'],
  geserBuku: ['Geser tabel ke samping untuk melihat kolom lainnya.', 'Swipe the table sideways to see the other columns.', '左右滑动表格可查看其他栏。'],
  tanyaUrut: ['Ketuk langkahnya sesuai urutan.', 'Tap the steps in order.', '按顺序点按步骤。'], belum: ['Bukan itu berikutnya. Coba lagi.', 'That is not the next one. Try again.', '下一步不是这个，再试一次。'],
  tanyaTebak: ['Istilah apa ini?', 'Which term is this?', '这是哪个术语？'], keliru: ['Keliru: {0}', 'Mistakes: {0}', '错误：{0}'],
};
const t = (k, ...isi) => isi.reduce((s, x, i) => s.replaceAll(`{${i}}`, x), T[k][b()]);

const URUT = [
  [['Sounding di lapangan', 'Sounding in the field', '现场检尺'],
    [['Siapkan alat dan APD', 'Prepare tools and PPE', '准备工具和防护装备'], ['Pastikan cairan sudah diam', 'Make sure the liquid is still', '确认液体已静止'],
      ['Turunkan pita sampai bandul menyentuh meja ukur', 'Lower the tape until the bob touches the datum plate', '放下量油尺，直到尺锤触到基准板'],
      ['Baca batas basah pita, ulangi 3 kali', 'Read the wet mark, three times', '读取湿痕，重复 3 次'],
      ['Ukur suhu di 3 titik', 'Measure temperature at 3 points', '在 3 点测温'], ['Isi angkanya di Kalkulator', 'Enter the figures in the Calculator', '在计算器中填入数字']]],
  [['Pengambilan contoh', 'Sampling', '取样'],
    [['Periksa dokumen dan instruksi pemeriksaan', 'Check the documents and inspection instruction', '核对单证和查验指令'],
      ['Siapkan wadah yang bersih dan kering', 'Prepare a clean, dry container', '准备洁净干燥的容器'],
      ['Ambil contoh dari atas ke bawah', 'Take samples from top to bottom', '从上到下取样'], ['Campur semua pengambilan menjadi satu contoh', 'Mix them all into one sample', '全部混合成一个样品'],
      ['Tuang ke wadah, lalu tutup rapat', 'Pour into the container and close it tightly', '倒入容器并盖紧'], ['Pasang label dan segel', 'Attach the label and seal', '贴标签并加封']]],
  [['Mengukur density air', 'Measuring the water density', '测量水的密度'],
    [['Bilas botol contoh dengan air setempat', 'Rinse the sampler with local water', '用当地的水冲洗取样瓶'],
      ['Ambil air di sisi laut dari beberapa kedalaman', 'Take water on the offshore side at several depths', '在外档不同深度取水'],
      ['Tuang ke tabung ukur', 'Pour into the measuring jar', '倒入量筒'], ['Masukkan hidrometer yang bersih dan tunggu diam', 'Lower a clean hydrometer and wait until it is still', '放入洁净的密度计并等其静止'],
      ['Baca di batas permukaan air', 'Read at the water surface', '在水面处读数'], ['Isi rata-ratanya di Density air', 'Enter the average in Water density', '将平均值填入水密度']]],
  [['Dari sounding ke BA', 'From sounding to BA', '从检尺到 BA'],
    [['Simpan sounding awal', 'Save the opening sounding', '保存期初检尺'], ['Tunggu pemuatan selesai', 'Wait until loading is finished', '等待装货完成'],
      ['Simpan sounding akhir', 'Save the closing sounding', '保存期末检尺'],
      ['Buat Laporan BA dan pilih pasangannya', 'Create the BA Report and pick the pair', '创建 BA 报告并选择对应检尺'],
      ['Cetak, lalu periksa isinya', 'Print it and check the contents', '打印并核对内容'], ['Tanda tangani', 'Sign it', '签字']]],
  [['Draft survey saat kapal muat', 'Draft survey while loading', '装货时的水尺计重'],
    [['Hentikan pompa ballast dan kegiatan lain', 'Stop the ballast pumps and other work', '停止压载泵和其他作业'],
      ['Lakukan survei awal: draft, density air, dan isi tangki', 'Do the initial survey: draft, water density and tanks', '初次测量：吃水、水密度和舱柜存量'],
      ['Hitung konstanta, periksa kewajarannya', 'Calculate the constant and check that it is plausible', '计算常数并检查是否合理'], ['Tunggu pemuatan selesai', 'Wait until loading is finished', '等待装货完成'],
      ['Lakukan survei akhir dengan cara yang sama', 'Do the final survey in the same way', '以相同方法进行终次测量'],
      ['Kurangkan displacement bersih awal dari yang akhir', 'Subtract the initial net displacement from the final one', '用终次净排水量减去初次净排水量']]],
];

/** Potongan pita 60 mm di sekitar batas basah; angka naik ke atas karena nolnya di ujung bandul. */
export function svgPita(mm, bawah, warna = '#d99a2b', minyak = '#f3f5f8') {
  const y = (v) => 12 + (60 - (v - bawah)) * 4.4;
  let garis = '';
  for (let v = bawah; v <= bawah + 60; v++) {
    const p = v % 10 === 0 ? 46 : v % 5 === 0 ? 30 : 18;
    garis += `<path d="M70 ${y(v)}h${p}" stroke-width="${v % 10 === 0 ? 2 : 1}"/>`;
    if (v % 10 === 0) garis += `<text x="122" y="${y(v) + 5}">${fmt(v, 0)}</text>`;
  }
  return `<svg class="mn-pita" viewBox="40 0 160 288" aria-hidden="true"><defs><clipPath id="mnKlip"><rect x="66" y="2" width="108" height="284" rx="6"/></clipPath></defs>
    <g clip-path="url(#mnKlip)"><rect x="66" y="2" width="108" height="284" fill="${minyak}"/><rect x="66" y="${y(mm)}" width="108" height="284" fill="${warna}"/></g>
    <g stroke="#26364a" fill="#26364a" font-size="15" font-weight="700">${garis.replaceAll('<text', '<text stroke="none"')}</g>
    <path d="M60 ${y(mm)}H20M180 ${y(mm)}H220" stroke="#d8432f" stroke-width="2" stroke-dasharray="4 3"/></svg>`;
}
export function soalPita() {
  const mm = 1500 + acak(10500);
  const bawah = Math.floor((mm - 12 - acak(34)) / 10) * 10; // batas basah tidak di tepi gambar
  const lain = kocok([mm + 10, mm - 10, mm + 3, mm - 3, mm + 100]).slice(0, 3);
  return { mm, bawah, pil: kocok([mm, ...lain]) };
}
/** Ullage dengan tape cut: ujung bawah pita masuk ke cairan, sedangkan pitanya ditahan di angka bulat pada titik acuan. */
export function soalUllage() {
  const basah = 120 + acak(180); const acuan = 1000 * (3 + acak(6)); const mm = acuan - basah;
  const lain = kocok([acuan + basah, mm + 10, mm - 10, mm + 100]).slice(0, 3);
  return { basah, acuan, mm, bawah: Math.floor((basah - 12 - acak(34)) / 10) * 10, pil: kocok([mm, ...lain]) };
}
/** Tinggi air bebas pada pasta di bandul. */
export function soalAir() {
  const mm = 14 + acak(40);
  return { mm, bawah: 0, pil: kocok([mm, ...kocok([mm + 10, mm + 3, mm - 3, mm + 5]).slice(0, 3)]) };
}
/** Satu istilah dan tiga pengecoh sekelompok; yang singkatnya menyebut namanya sendiri tidak dipakai. */
export function soalTebak(pakai = new Set()) {
  const layak = Object.keys(ISTILAH).filter((id) => { const [, nama, singkat] = ist(id); return !pakai.has(id) && !singkat.toLowerCase().includes(nama.toLowerCase().split(' (')[0]); });
  const id = layak[acak(layak.length)];
  pakai.add(id);
  const lain = kocok(Object.keys(ISTILAH).filter((x) => x !== id && ISTILAH[x][0] === ISTILAH[id][0] && ist(x)[1] !== ist(id)[1])).slice(0, 3);
  return { id, pil: kocok([id, ...lain]) };
}

const IK_MENU = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

/** Jalankan permainan k di el; kembali() dipanggil saat pengguna ingin ke menu latihan. */
export function mainkan(el, k, kembali) {
  const [, nama] = PERMAINAN.find(([x]) => x === k);
  const kerangka = (isi, ket) => {
    el.innerHTML = `<div class="card lat m-main" data-tetap><div class="lat-atas"><button type="button" class="lat-nav"
      data-menu>${IK_MENU}<span>${t('menu')}</span></button><span class="lat-no">${nama[b()]}</span><span class="mn-ket">${ket}</span></div>${isi}</div>`;
    el.querySelector('[data-menu]').onclick = kembali;
  };
  const selesai = (nilai, ket) => {
    const lama = skorMain(k);
    if (nilai > lama) try { localStorage.setItem(kunciMain(k), nilai); } catch { /* penuh */ }
    el.innerHTML = `<div class="card lat-awal" data-tetap><div class="lat-cincin"
      data-css="--n:${nilai}"><b>${nilai}</b></div><p>${esc(ket)}</p>${nilai > lama && lama ? `<p class="small muted">${t('terbaik')}</p>` : ''}
      <div class="lat-tombol"><button class="btn ghost" data-menu>${t('pilih')}</button><button class="btn" data-lagi>${t('lagi')}</button></div></div>`;
    el.querySelector('[data-menu]').onclick = kembali;
    el.querySelector('[data-lagi]').onclick = () => mainkan(el, k, kembali);
  };
  const goyang = (x) => { x.classList.remove('mn-salah'); void x.offsetWidth; x.classList.add('mn-salah'); };
  const kabar = (teks, ok = false) => { const p = el.querySelector('.mn-kabar'); p.textContent = teks; p.classList.toggle('ok', ok); };
  const tombolLanjut = (fn, teks = t('lanjut')) => {
    el.querySelector('.lat').insertAdjacentHTML('beforeend', `<button class="btn block" data-lanjut>${teks}</button>`);
    const x = el.querySelector('[data-lanjut]');
    x.onclick = fn;
    x.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  /** Permainan pilihan ganda: soal(i) -> { gambar, pil: [[teks, benar]], bahas, tanya?, siap?() sesudah tampil } */
  const pilihan = (n, tanya, soal) => {
    let benar = 0;
    const ronde = (i) => {
      if (i >= n) { selesai(Math.round((benar / n) * 100), `${t('benar')}: ${benar} / ${n}`); return; }
      const s = soal(i);
      kerangka(`<div class="mn-soal">${s.gambar}<p class="lat-tanya">${s.tanya || tanya}</p><div class="lat-pil mn-pil">${s.pil
        .map(([x], j) => `<button type="button" data-p="${j}">${esc(x)}</button>`)
        .join('')}</div></div>`, `${i + 1} / ${n}`);
      s.siap?.();
      el.querySelector('.mn-pil').onclick = (e) => {
        const x = e.target.closest('[data-p]');
        if (!x || x.disabled) return;
        const ok = s.pil[+x.dataset.p][1];
        if (ok) benar++;
        el.querySelectorAll('[data-p]').forEach((z, j) => { z.disabled = true; z.className = s.pil[j][1] ? 'benar' : z === x ? 'salah' : 'redup'; });
        el.querySelector('.lat').insertAdjacentHTML('beforeend', `<div class="lat-bahas ${ok ? 'ok' : 'no'}" role="status"><b>${t(ok ? 'benar' : 'salah')}</b><p>${s.bahas}</p>${s.rinci || ''}</div>`);
        tombolLanjut(() => ronde(i + 1));
      };
    };
    ronde(0);
  };

  const mm = (v) => `${fmt(v, 0)} mm`;
  const catatan = (x, ...isi) => `<p class="tiny muted mn-catatan">${t(x, ...isi)}</p>`;
  if (k === 'pita') { // tiga kali tinggi cairan, lalu ullage dan air di dasar tangki
    const urutan = kocok(['tinggi', 'tinggi', 'tinggi', 'ullage', 'air']);
    pilihan(5, t('tanyaPita'), (i) => {
      const jenis = urutan[i]; const s = { tinggi: soalPita, ullage: soalUllage, air: soalAir }[jenis]();
      const pil = s.pil.map((v) => [mm(v), v === s.mm]);
      if (jenis === 'ullage') return {
        tanya: t('tanyaUllage', fmt(s.acuan, 0)), gambar: `${svgPita(s.basah, s.bawah)}${catatan('ketUllage')}`, pil,
        bahas: t('bahasUllage', fmt(s.basah, 0), fmt(s.acuan, 0), fmt(s.mm, 0)),
      };
      if (jenis === 'air') return { tanya: t('tanyaAir'), gambar: `${svgPita(s.mm, 0, '#d8675b', '#f0c469')}${catatan('ketAir')}`, pil, bahas: t('bahasAir', s.mm) };
      return { gambar: `${svgPita(s.mm, s.bawah)}${catatan('ketPita')}`, pil, bahas: t('bahasPita', fmt(s.mm - (s.mm % 10), 0), s.mm % 10, fmt(s.mm, 0)) };
    });
  } else if (k === 'draft') {
    const kaki = 2 + acak(3); // satu dari lima soal memakai angka kaki
    pilihan(5, t('tanyaDraft'), (i) => {
      if (i === kaki) { const s = soalDraftKaki(); return {
        gambar: s.gambar + catatan('ketKaki'), pil: s.pil,
        bahas: t(`baca${s.baca.cara}`, s.baca.angka / 12, t('inci', s.baca.turun), tulisKaki(s.baca.nilai), tulisKaki(s.inci)),
      }; }
      const s = soalDraftMeter();
      return {
        gambar: s.gambar + catatan('ketMeter'), pil: s.pil,
        bahas: t(`baca${s.baca.cara}`, tulisAngka(s.baca.angka), `${s.baca.turun} cm`, tulisDraft(s.baca.nilai), tulisDraft(s.cm)),
        rinci: `<figure class="il pkt-draft">${svgAngkaDraft(s.cm, true)}</figure>`,
      };
    });
  } else if (k === 'ombak') {
    pilihan(4, t('tanyaDraft'), () => {
      const s = soalOmbak();
      return {
        gambar: s.gambar + catatan('ketOmbak'), pil: s.pil, bahas: t('bahasOmbak', tulisDraft(s.tinggi), tulisDraft(s.rendah), tulisDraft(s.cm)),
        siap: () => jalankanOmbak(el.querySelector('.mn-draft'), s),
      };
    });
  } else if (k === 'hidro') {
    pilihan(5, t('tanyaHidro'), () => {
      const s = soalHidro();
      return { gambar: s.gambar + catatan('ketHidro'), pil: s.pil, bahas: t('bahasHidro', fmt(s.atas / 1000, 3), s.v - s.atas, fmt(s.v / 1000, 3)) };
    });
  } else if (k === 'buku') {
    const urutan = kocok(BUKU); let salah = 0; let lalu = '';
    const ronde = (i) => {
      if (i >= urutan.length) { selesai(Math.max(0, 100 - salah * 10), t('keliru', salah)); return; }
      const x = urutan[i]; const r = acak(x.baris.length);
      const bisa = x.kol.map((_, c) => c).filter((c) => ['disp', 'tpc', 'mtc', 'lcf'].includes(x.kol[c][2]));
      const c = kocok(bisa).sort((a, z) => (x.kol[a][2] === lalu) - (x.kol[z][2] === lalu))[0]; // tidak menanyakan kolom yang sama dua kali berturut-turut
      const isi = x.kol[c][2]; lalu = isi;
      const draft = (n) => `${isiSel(x, n, 0)}${x.kol[0][1] === 'm' ? ' m' : ''}`;
      kerangka(`<p class="lat-tanya">${t('tanyaBuku', namaKolom(isi), draft(r))}</p><p class="small muted mn-cara">${x.nama[b()]}</p>
        <div class="tabel-geser"><table class="il-tabel mn-buku"><thead><tr>${x.kol.map(([j, s]) => `<th scope="col">${esc(j)}<small>${s}</small></th>`).join('')}</tr></thead>
        <tbody>${x.baris
          .map((_, n) => `<tr>${x.kol
            .map((__, m) => (m ? `<td><button type="button" data-s="${n},${m}">${esc(isiSel(x, n, m))}</button></td>` : `<th scope="row">${esc(isiSel(x, n, 0))}</th>`))
            .join('')}</tr>`)
          .join('')}</tbody></table></div><p class="small muted mn-geser" hidden>${t('geserBuku')}</p><p class="mn-kabar"
            role="status"></p>`, `${i + 1} / ${urutan.length}`);
      const geser = el.querySelector('.tabel-geser'); el.querySelector('.mn-geser').hidden = geser.scrollWidth <= geser.clientWidth + 1;
      el.querySelector('.mn-buku').onclick = (e) => {
        const z = e.target.closest('[data-s]');
        if (!z || z.disabled) return;
        const [n, m] = z.dataset.s.split(',').map(Number);
        if (n !== r || m !== c) { salah++; goyang(z); kabar(m === c ? t('salahBaris', draft(r)) : t('salahKolom', namaKolom(x.kol[m][2])));
          // apa yang dicari, dan judulnya di tabel ini
          if (m !== c) el.querySelector('.mn-kabar')
            .insertAdjacentHTML('beforeend', `<span class="mn-arti"><b>${esc(namaKolom(isi))}</b>: ${artiKolom(isi)}${x.kol[c][0] === namaKolom(isi)
              ? ''
              : ` ${esc(t('judulLain', namaKolom(isi), x.kol[c][0]))}`}</span>`);
          return; }
        kabar('');
        el.querySelectorAll('[data-s]').forEach((q) => { q.disabled = true; });
        z.className = 'benar';
        el.querySelector('.lat').insertAdjacentHTML('beforeend', `<div class="lat-bahas ok" role="status"><b>${esc(x.kol[c][0])}</b><p>${artiKolom(isi)}</p><p>${x.ket[b()]}</p></div>`);
        tombolLanjut(() => ronde(i + 1));
      };
    };
    ronde(0);
  } else if (k === 'tebak') {
    const pakai = new Set();
    pilihan(8, t('tanyaTebak'), () => {
      const s = soalTebak(pakai);
      const [, , singkat, arti] = ist(s.id);
      return { gambar: `<p class="mn-petunjuk">${esc(singkat)}</p>`, pil: s.pil.map((id) => [ist(id)[1], id === s.id]), bahas: isiIstilah(arti) };
    });
  } else if (k === 'titik') {
    const set = kocok(TITIK).slice(0, 4); let salah = 0;
    const ronde = (i) => {
      if (i >= set.length) { selesai(Math.max(0, 100 - salah * 5), t('keliru', salah)); return; }
      const { wadah, tanya, titik, latar, selesai: akhir } = set[i];
      const benar = titik.filter((x) => x[2]).length; let tahap = 1; let kena = 0;
      kerangka(`<p class="lat-tanya">${tanya[b()]}</p><div class="mn-tangki mn-w-${wadah}"><div class="mn-cair">${latar
        ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${latar}</svg>`
        : ''}${titik.map(([x, y, , , tulis], n) =>
          `<button type="button" data-n="${n}" data-css="left:${x}%;top:${y}%" aria-label="${tulis ?? n + 1}">${tulis ?? ''}</button>`).join('')}</div></div>
        <p class="mn-kabar" role="status"></p>`, `${i + 1} / ${set.length}`);
      el.querySelector('.mn-cair').onclick = (e) => {
        const x = e.target.closest('[data-n]');
        if (!x || x.disabled) return;
        const [, , u, sebab, tulis] = titik[+x.dataset.n];
        if (u !== tahap) { salah++; goyang(x); kabar(SEBAB[u ? (wadah === 'pipa' ? 'giliran' : 'urutan') : sebab][b()]); return; }
        kena++;
        x.disabled = true; x.className = 'ok'; if (tulis === undefined) x.textContent = kena;
        kabar('');
        if (titik.every((z, n) => z[2] !== tahap || el.querySelector(`[data-n="${n}"]`).disabled)) tahap++;
        if (kena === benar) { el.querySelectorAll('.mn-cair button').forEach((z) => { z.disabled = true; }); kabar(akhir[b()], true); tombolLanjut(() => ronde(i + 1)); }
      };
    };
    ronde(0);
  } else {
    const set = kocok(URUT).slice(0, 2);
    let salah = 0;
    const ronde = (i) => {
      if (i >= set.length) { selesai(Math.max(0, 100 - salah * 10), t('keliru', salah)); return; }
      const [judul, langkah] = set[i];
      let ke = 0;
      let urut = kocok(langkah.map((_, n) => n));
      if (urut.every((n, j) => n === j)) urut = urut.reverse();
      kerangka(`<p class="lat-tanya">${judul[b()]}</p><p class="small muted mn-cara">${t('tanyaUrut')}</p><div class="lat-pil mn-urut">${urut.map((n) =>
        `<button type="button" data-n="${n}"><span></span>${esc(langkah[n][b()])}</button>`).join('')}</div>
        <p class="mn-kabar" role="status"></p>`, `${i + 1} / ${set.length}`);
      el.querySelector('.mn-urut').onclick = (e) => {
        const x = e.target.closest('[data-n]');
        if (!x || x.disabled) return;
        if (+x.dataset.n !== ke) { salah++; goyang(x); kabar(t('belum')); return; }
        ke++;
        x.disabled = true; x.className = 'benar'; x.firstElementChild.textContent = ke;
        kabar('');
        if (ke === langkah.length) { kabar(t('benar'), true); tombolLanjut(() => ronde(i + 1)); }
      };
    };
    ronde(0);
  }
}
