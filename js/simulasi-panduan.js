// Gambar bergerak dan simulasi di Panduan. Dua macam:
//   langkah  = gambar yang memperagakan satu pekerjaan, langkah demi langkah (bisa diputar atau diketuk satu per satu)
//   geser    = geser angkanya, gambar dan hasilnya langsung ikut berubah
// Teksnya tiga bahasa di sini (elemennya data-tetap, tidak lewat kamus.js). Kemiringan dan lengkungan di gambar dilebihkan supaya terlihat.
import { fmt } from './util.js';
import { bahasa } from './bahasa.js';

const b = () => ({ en: 1, zh: 2 }[bahasa()] || 0);
const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
const T = { putar: ['Putar', 'Play', '播放'], jeda: ['Jeda', 'Pause', '暂停'], langkah: ['Langkah {0}', 'Step {0}', '步骤 {0}'], coba: ['Coba sendiri', 'Try it yourself', '亲自试试'] };
const t = (k, x) => T[k][b()].replace('{0}', x);
const tanda = (v, d) => (Math.abs(v) < 0.5 / 10 ** d ? fmt(0, d) : `${v > 0 ? '+' : '−'}${fmt(Math.abs(v), d)}`);

// ------------------------------------------------------------------ langkah bergerak
const TANGKI = '<path class="sp-tangki" d="M70 30H230V190H70Z"/><rect class="sp-lubang" x="138" y="22" width="24" height="8" rx="2"/>';
/** Satu peragaan: judul, gambar, dan langkah [kalimat, { pemilih: transform }, [bagian yang tampil]]. */
const LANGKAH = {
  pita: {
    judul: ['Cara mengukur tinggi cairan', 'How to measure the liquid level', '如何测量液位'],
    svg: `${TANGKI}<rect class="sp-cair" x="72" y="96" width="156" height="92"/><path class="sp-meja" d="M134 184h32v4h-32z"/>
      <g class="g-pita"><path class="sp-pita" d="M150 -200V0"/><path class="sp-basah s-basah" d="M150 -72V0"/><path class="sp-bandul" d="M145 0h10v8l-5 8-5-8z"/></g>
      <g class="s-uap sp-uap"><path d="M142 16q-6-6 0-12M150 16q-6-6 0-12M158 16q-6-6 0-12"/></g>
      <g class="s-sentuh"><circle class="sp-titik" cx="150" cy="184" r="13"/></g>
      <g class="s-baca"><path class="sp-garis" d="M156 27H246"/><circle class="sp-lup" cx="150" cy="27" r="15"/></g>`,
    langkah: [
      [[
        'Buka gauge hatch perlahan. Berdiri membelakangi angin dan tunggu uapnya hilang.',
        'Open the gauge hatch slowly. Stand with your back to the wind and let the vapour clear.', '慢慢打开量油口。背风站立，等蒸气散去。',
      ], { '.g-pita': 'translateY(-30px)' }, ['s-uap']],
      [['Turunkan pita tegak lurus, pelan-pelan di bagian akhir.', 'Lower the tape straight down, slowly near the end.', '垂直放下量油尺，接近底部时放慢。'], { '.g-pita': 'translateY(120px)' }],
      [[
        'Berhenti saat bandul menyentuh meja ukur. Jangan sampai pitanya kendur.',
        'Stop when the bob touches the datum plate. Do not let the tape go slack.', '尺锤触到基准板即停。不要让尺带松弛。',
      ], { '.g-pita': 'translateY(168px)' }, ['s-sentuh', 's-basah']],
      [
        ['Tarik pitanya ke atas. Bagian yang terkena cairan tampak basah.', 'Pull the tape up. The part that was in the liquid is wet.', '把尺拉上来。浸过液体的部分是湿的。'],
        { '.g-pita': 'translateY(140px)' }, ['s-basah'],
      ],
      [[
        'Baca angka di batas basahnya, lalu seka. Ulangi sampai tiga kali.', 'Read the figure at the wet mark, then wipe. Repeat up to three times.',
        '读取湿痕处的数字，然后擦净。重复至三次。',
      ], { '.g-pita': 'translateY(99px)' }, ['s-baca', 's-basah']],
    ],
  },
  contoh: {
    judul: ['Mengambil contoh di 5 titik', 'Sampling at 5 points', '在 5 个点取样'],
    svg: `<path class="sp-tangki" d="M40 30H190V190H40Z"/><rect class="sp-lubang" x="103" y="22" width="24" height="8" rx="2"/><rect class="sp-cair" x="42" y="54" width="146" height="134"/>
      <g class="sp-jejak">${[[115, 68], [75, 121], [115, 121], [155, 121], [115, 174]].map(([x, y], i) => `<circle class="s-j${i}" cx="${x}" cy="${y}" r="8"/>`).join('')}</g>
      <g class="g-botol"><path class="sp-tali" d="M0 -190V-10"/><path class="sp-botol" d="M-4 -10h8v5l4 5v13h-16V0l4-5z"/></g>
      <path class="sp-gelas" d="M222 110V184H290V110"/><clipPath id="spGelas"><path d="M224 100h64v82h-64z"/></clipPath><g
        clip-path="url(#spGelas)"><g class="g-isi"><rect class="sp-cair"
        x="224" y="0" width="64" height="90"/></g></g>
      <g class="s-aduk"><path class="sp-garis" d="M240 150q16-14 32 0M272 160q-16 14-32 0"/></g>`,
    langkah: [
      [
        ['Titik atas dulu: sepersepuluh kedalaman di bawah permukaan.', 'Top point first: one tenth of the depth below the surface.', '先取上部点：液面下十分之一深度处。'],
        { '.g-botol': 'translate(115px, 68px)', '.g-isi': 'translateY(168px)' }, ['s-j0'],
      ],
      [
        ['Turun ke tengah. Ambil dengan volume yang sama.', 'Go down to the middle. Take the same volume.', '下到中部，取相同体积。'],
        { '.g-botol': 'translate(75px, 121px)', '.g-isi': 'translateY(154px)' }, ['s-j0', 's-j1'],
      ],
      [['Titik tengah diambil tiga kali.', 'The middle is sampled three times.', '中部取三次。'], { '.g-botol': 'translate(155px, 121px)', '.g-isi': 'translateY(126px)' }, ['s-j0', 's-j1', 's-j2', 's-j3']],
      [
        ['Terakhir titik bawah: sepersepuluh tinggi cairan dari dasar.', 'Last, the bottom point: one tenth of the level above the bottom.', '最后取下部点：距罐底十分之一液高处。'],
        { '.g-botol': 'translate(115px, 174px)', '.g-isi': 'translateY(112px)' }, ['s-j0', 's-j1', 's-j2', 's-j3', 's-j4'],
      ],
      [[
        'Campur kelimanya menjadi satu contoh, lalu bagi untuk uji dan arsip.',
        'Mix all five into one sample, then split it for testing and the archive.', '把五份混合成一个样品，再分为检验样和留存样。',
      ], { '.g-botol': 'translate(115px, 10px)', '.g-isi': 'translateY(112px)' }, ['s-j0', 's-j1', 's-j2', 's-j3', 's-j4', 's-aduk']],
    ],
  },
  hidro: {
    judul: ['Mengukur density air', 'Measuring the water density', '测量水的密度'],
    svg: `<rect class="sp-laut" x="0" y="66" width="150" height="144"/><path class="sp-kapal" d="M0 20H46V170Q46 184 32 184H0Z"/><g class="sp-jejak">${[82, 125, 172]
      .map((y, i) => `<circle class="s-j${i}" cx="98" cy="${y}" r="8"/>`)
      .join('')}</g>
      <g class="g-botol"><path class="sp-tali" d="M0 -190V-10"/><path class="sp-botol" d="M-4 -10h8v5l4 5v13h-16V0l4-5z"/></g>
      <path class="sp-gelas" d="M206 60V200H274V60"/><clipPath id="spTabung"><path d="M208 50h64v148h-64z"/></clipPath><g
        clip-path="url(#spTabung)"><g class="g-isi"><rect class="sp-laut"
        x="208" y="0" width="64" height="150"/></g></g>
      <g class="g-hidro"><path class="sp-hidro" d="M236 -62h8v62q10 6 10 24t-14 26q-14-8-14-26t10-24z"/><path class="sp-skala" d="M237 -50h6M237 -40h6M237 -30h6M237 -20h6M237 -10h6"/></g>
      <g class="s-baca"><path class="sp-garis" d="M276 82H300"/><circle class="sp-lup" cx="240" cy="82" r="15"/></g>`,
    langkah: [
      [[
        'Ambil air di sisi laut, dekat permukaan. Jauhi saluran buangan.',
        'Take water on the offshore side, near the surface. Keep away from outlets.', '在外档近水面取水。避开排水口。',
      ], { '.g-botol': 'translate(98px, 82px)', '.g-isi': 'translateY(200px)', '.g-hidro': 'translateY(-90px)' }, ['s-j0']],
      [
        ['Ambil juga di setengah draft dan di dekat dasar kapal.', 'Also take it at half draft and near the keel.', '在半吃水处和近船底处也各取一次。'],
        { '.g-botol': 'translate(98px, 172px)', '.g-isi': 'translateY(130px)', '.g-hidro': 'translateY(-90px)' }, ['s-j0', 's-j1', 's-j2'],
      ],
      [[
        'Tuang ke tabung, lalu masukkan hidrometer yang bersih dan putar pelan.',
        'Pour into the jar, then lower a clean hydrometer and spin it gently.', '倒入量筒，放入洁净的密度计并轻轻旋转。',
      ], { '.g-botol': 'translate(98px, 10px)', '.g-isi': 'translateY(82px)', '.g-hidro': 'translateY(130px)' }],
      [
        ['Tunggu diam. Baca di batas permukaan air, sejajar mata.', 'Wait until it is still. Read at the water surface, at eye level.', '等其静止。视线与水面平齐读数。'],
        { '.g-botol': 'translate(98px, 10px)', '.g-isi': 'translateY(82px)', '.g-hidro': 'translateY(114px)' }, ['s-baca'],
      ],
    ],
  },
};
export const htmlLangkah = (k) => {
  const x = LANGKAH[k];
  return `<div class="sp" data-langkah="${k}" data-tetap><p class="sp-judul"><b>${x.judul[b()]}</b></p>
    <svg viewBox="0 0 320 210" role="img" aria-label="${x.judul[b()]}">${x.svg}</svg>
    <p class="sp-ket" role="status"></p>
    <div class="sp-kendali"><button type="button" class="btn sm secondary" data-putar></button><div class="sp-titik2">${x.langkah
      .map((_, i) => `<button type="button" data-ke="${i}" aria-label="${t('langkah', i + 1)}"><i>${i + 1}</i></button>`)
      .join('')}</div></div></div>`;
};
function pasangLangkah(el) {
  const { langkah } = LANGKAH[el.dataset.langkah];
  const tombol = el.querySelector('[data-putar]');
  let ke = 0; let jam = 0;
  const gambar = () => {
    const [ket, geser, tampil = []] = langkah[ke];
    el.querySelector('.sp-ket').textContent = `${ke + 1}. ${ket[b()]}`;
    for (const [s, v] of Object.entries(geser)) el.querySelector(s).style.transform = v;
    el.querySelectorAll('[class*="s-"]').forEach((x) => { const k = [...x.classList].find((c) => /^s-/.test(c)); if (k) x.classList.toggle('ada', tampil.includes(k)); });
    el.querySelectorAll('[data-ke]').forEach((x, i) => {
      x.classList.toggle('kini', i === ke);
      x.classList.toggle('lewat', i < ke);
      if (i === ke) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current');
    });
  };
  const henti = () => { clearInterval(jam); jam = 0; tombol.textContent = t('putar'); };
  const putar = () => {
    if (ke === langkah.length - 1) { ke = 0; gambar(); }
    tombol.textContent = t('jeda');
    jam = setInterval(() => {
      if (!el.isConnected) { clearInterval(jam); return; }
      ke++; gambar();
      if (ke === langkah.length - 1) henti();
    }, 3400);
  };
  tombol.onclick = () => { if (jam) henti(); else putar(); };
  el.querySelector('.sp-titik2').onclick = (e) => { const x = e.target.closest('[data-ke]'); if (x) { henti(); ke = +x.dataset.ke; gambar(); } };
  henti(); gambar();
  if (kurangiGerak.matches) return;
  const lihat = new IntersectionObserver((l) => { // berputar sendiri satu kali saat pertama terlihat
    if (!l[l.length - 1].isIntersecting) return;
    lihat.disconnect(); if (!jam && ke === 0) putar();
  }, { threshold: 0.7 });
  lihat.observe(el);
}

// ------------------------------------------------------------------ simulasi geser
const LAUT = '<rect class="il-air" x="0" y="90" width="340" height="80"/><path class="sa-muka" d="M0 90H340"/>';
const KAPAL = 'M34 44H70V22H92V44H312L292 124H48Q38 124 36 112Z'; // buritan (anjungan) di kiri, haluan di kanan
const BERAT = 38700; const LUAS = 5112; const ISI = BERAT / 1.025; // kapal contoh: draft 8,00 m di air 1,025
/** { judul, ket, geser: [kunci, label, min, maks, langkah, awal, tulisan], svg, hitung(v, el) -> { hasil: [label, angka][], kabar } }; hasil terakhir ditonjolkan */
const GESER = {
  interpolasi: {
    judul: ['Geser sisa milimeternya', 'Slide the remaining millimetres', '滑动剩余毫米数'],
    geser: [['mm', ['Sisa mm di atas 12,54 m', 'Remaining mm above 12,54 m', '12,54 m 以上的剩余毫米'], 0, 10, 1, 6, (v) => `${v} mm`]],
    svg: `<path class="gs-tepi" d="M150 14H190V146H150Z"/><clipPath id="gsPita"><path d="M152 14h36v131h-36z"/></clipPath><g clip-path="url(#gsPita)"><rect class="gs-isi"
      x="152" y="0" width="36" height="140"/></g><path class="gs-skala" d="${Array.from({ length: 11 }, (_, i) => `M150 ${146 - i * 13.2}h${i % 5 ? 8 : 14}`).join('')}"/>
      <text class="il-ket" x="198" y="150">12,54 m = V1</text><text class="il-ket" x="198"
        y="18">12,55 m = V2</text><g class="gs-tunjuk"><path class="il-tunjuk kena" d="M84 0H190"/><text class="il-ket nilai kena" x="28" y="5"></text></g>`,
    hitung: ({ mm }, el) => {
      const y = 146 - mm * 13.2; const v = 3595150 + (mm / 10) * 2934;
      el.querySelector('.gs-isi').style.transform = `translateY(${y}px)`;
      el.querySelector('.gs-tunjuk').style.transform = `translateY(${y}px)`;
      el.querySelector('.gs-tunjuk text').textContent = `${mm} mm`;
      return { hasil: [[['V1', 'V1', 'V1'], fmt(3595150, 0)], [['Tambahan', 'Added', '增加'], `+${fmt((mm / 10) * 2934, 1)}`], [['V app (L)', 'V app (L)', 'V app（L）'], fmt(v, 1)]],
        kabar: ['Tiap 1 mm menambah sepersepuluh selisih V2 dan V1.', 'Each 1 mm adds one tenth of the difference between V2 and V1.', '每 1 mm 增加 V2 与 V1 之差的十分之一。'] };
    },
  },
  lengkung: {
    judul: ['Lengkungkan kapalnya', 'Bend the ship', '让船体弯曲'],
    geser: [['cm', ['Draft tengah', 'Midship draft', '船中吃水'], -20, 20, 1, 8, (v) => `${fmt(8.2 + v / 100, 2)} m`]],
    svg: `${LAUT}<path class="il-lambung gs-badan"/><path class="il-tunjuk" stroke-dasharray="4 4" d="M44 124H300"/><circle class="il-bulat gs-tengah" cx="172" cy="0" r="6"/>
      <text class="gs-putih" x="70" y="80">8,40</text><text class="gs-putih gs-t" x="172" y="80"></text><text class="gs-putih" x="276" y="80">8,00</text>`,
    hitung: ({ cm }, el) => {
      const m = 8.2 + cm / 100; const d = cm * 0.9; const q = (8 + 8.4 + 6 * m) / 8;
      el.querySelector('.gs-badan').setAttribute('d', `M34 44Q172 ${44 + 2 * d} 312 44L294 124Q172 ${124 + 2 * d} 44 124Z`);
      el.querySelector('.gs-tengah').setAttribute('cy', 124 + d); el.querySelector('.gs-t').textContent = fmt(m, 2);
      return { hasil: [
        [['Rata-rata ujung', 'Mean of the ends', '首尾平均'], `${fmt(8.2, 2)} m`], [['Lengkungan', 'Deflection', '挠度'], `${fmt(Math.abs(cm), 0)} cm`],
        [['Quarter mean', 'Quarter mean', '四分之一平均'], `${fmt(q, 3)} m`],
      ],
        kabar: cm > 0 ? ['Sagging: bagian tengah turun, jadi draft tengah lebih dalam.', 'Sagging: the middle is lower, so the midship draft is deeper.', '中垂：船中下沉，船中吃水较深。']
          : cm < 0 ? ['Hogging: bagian tengah naik, jadi draft tengah lebih dangkal.', 'Hogging: the middle is raised, so the midship draft is shallower.', '中拱：船中上拱，船中吃水较浅。']
            : ['Lurus: quarter mean sama dengan rata-rata biasa.', 'Straight: the quarter mean equals the ordinary average.', '平直：四分之一平均等于普通平均。'] };
    },
  },
  trim: {
    judul: ['Miringkan kapalnya dan geser LCF', 'Tilt the ship and move the LCF', '让船纵倾并移动 LCF'],
    geser: [['trim', ['Trim', 'Trim', '纵倾'], -1, 3, 0.1, 1.5, (v) => `${tanda(v, 1)} m`], ['lcf', ['LCF dari tengah', 'LCF from midship', 'LCF 距船中'], -5, 5, 0.5, -2, (v) => `${tanda(v, 1)} m`]],
    svg: `${LAUT}<g class="gs-badan"><path class="il-lambung" d="${KAPAL}"/></g><path class="il-tegak" d="M172 30V150"/><text class="gs-huruf" x="172"
      y="164">⊗</text><g class="gs-tumpu"><path class="gs-segitiga" d="M0 92l-9 16h18z"/><text class="gs-huruf" x="0" y="122">LCF</text></g>`,
    hitung: ({ trim, lcf }, el) => {
      const x = 172 - lcf * 14; const k = (trim * lcf * 52.4 * 100) / 180;
      el.querySelector('.gs-badan').setAttribute('transform', `rotate(${(-trim * 2.4).toFixed(2)} ${x} 90)`); el.querySelector('.gs-tumpu').setAttribute('transform', `translate(${x} 0)`);
      const nol = Math.abs(k) < 0.5;
      return { hasil: [[['TPC', 'TPC', 'TPC'], fmt(52.4, 1)], [['LBP', 'LBP', 'LBP'], '180 m'], [['Koreksi trim 1', 'Trim correction 1', '纵倾修正 1'], `${tanda(k, 0)} MT`]],
        kabar: nol ? ['Tanpa trim, atau LCF tepat di tengah: tidak ada koreksi.', 'No trim, or LCF exactly at midship: no correction.', '无纵倾或 LCF 正在船中：无需修正。']
          : k > 0 ? [
            'Ujung yang lebih dalam searah dengan LCF: kapal lebih berat daripada angka tabel.',
            'The deeper end is on the LCF side: the ship is heavier than the table says.', '较深的一端与 LCF 同侧：船比表中数值重。',
          ]
            : [
              'Ujung yang lebih dalam berlawanan dengan LCF: kapal lebih ringan daripada angka tabel.',
              'The deeper end is opposite the LCF: the ship is lighter than the table says.', '较深的一端与 LCF 相反：船比表中数值轻。',
            ] };
    },
  },
  apung: {
    judul: ['Pindahkan kapal dari sungai ke laut', 'Move the ship from river to sea', '让船从河里驶入海中'],
    geser: [['d', ['Density air', 'Water density', '水密度'], 1000, 1030, 1, 1000, (v) => fmt(v / 1000, 3)]],
    svg: `<g class="gs-badan"><path class="il-lambung" d="${KAPAL}"/></g>${LAUT}`,
    hitung: ({ d }, el) => {
      const rho = d / 1000; const sarat = 8 + (BERAT / rho - ISI) / LUAS; const tabel = BERAT * (1.025 / rho);
      el.querySelector('.gs-badan').style.transform = `translateY(${((sarat - 8) * 130 - 6).toFixed(1)}px)`;
      return { hasil: [
        [['Draft', 'Draft', '吃水'], `${fmt(sarat, 2)} m`], [['Angka tabel', 'Table figure', '表中数值'], `${fmt(tabel, 0)} MT`],
        [[`× ${fmt(rho, 3)} ÷ 1,025`, `× ${fmt(rho, 3)} ÷ 1,025`, `× ${fmt(rho, 3)} ÷ 1,025`], `${fmt(BERAT, 0)} MT`],
      ],
        kabar: d < 1025 ? [
          'Air lebih tawar: kapal turun walau beratnya tetap. Tanpa koreksi, hasilnya kelebihan.',
          'Fresher water: the ship sinks deeper though its weight is unchanged. Without correction the result is too high.', '水较淡：重量不变船却下沉。不修正则结果偏大。',
        ]
          : d > 1025 ? [
            'Air lebih asin: kapal naik sedikit. Tanpa koreksi, hasilnya kurang.',
            'Saltier water: the ship rises slightly. Without correction the result is too low.', '水较咸：船略微上浮。不修正则结果偏小。',
          ]
            : ['Sama dengan density tabel: tidak perlu dikoreksi.', 'Same as the table density: no correction needed.', '与表列密度相同：无需修正。'] };
    },
  },
  tangki: {
    judul: ['Miringkan tangki kapalnya', 'Tilt the ship tank', '让船舱纵倾'],
    geser: [['trim', ['Trim kapal', 'Ship trim', '船舶纵倾'], -1, 3, 0.5, 2, (v) => `${tanda(v, 1)} m`]],
    svg: `<path class="gs-tepi" d="M40 30H300V150H40Z"/><path class="il-air gs-cair"/><path class="gs-pipa"
      d="M62 6V146M72 6V146"/><path class="il-tunjuk" stroke-dasharray="4 4" d="M40 90H300"/><path class="il-tunjuk kena gs-baca"/>
      <text class="il-ket" x="80" y="20">pipa</text><text class="gs-huruf" x="70" y="166">◀</text><text class="gs-huruf" x="270" y="166">▶</text>`,
    hitung: ({ trim }, el) => {
      const s = trim * 9; const pipa = 90 - s * (103 / 130);
      el.querySelector('.gs-cair').setAttribute('d', `M40 ${90 - s}L300 ${90 + s}V150H40Z`); el.querySelector('.gs-baca').setAttribute('d', `M67 ${pipa.toFixed(1)}V146`);
      el.querySelector('.il-ket').textContent = ['pipa sounding', 'sounding pipe', '测深管'][b()];
      const [ki, ka] = el.querySelectorAll('.gs-huruf'); ki.textContent = `◀ ${['buritan', 'aft', '船尾'][b()]}`; ka.textContent = `${['haluan', 'fore', '船首'][b()]} ▶`;
      return { hasil: [
        [['Sounding terbaca', 'Sounding read', '检尺读数'], `${fmt(120 + trim * 5, 1)} cm`],
        [['Koreksi', 'Correction', '修正'], `${tanda(-trim * 5, 1)} cm`], [['Saat kapal rata', 'On even keel', '平吃水时'], '120,0 cm'],
      ],
        kabar: trim ? [
          'Isinya tetap, tetapi bacaan di pipa berubah karena cairannya miring.',
          'The quantity is the same, but the reading in the pipe changes because the liquid is tilted.', '数量不变，但液面倾斜使管内读数改变。',
        ]
          : ['Kapal rata: bacaan tidak perlu dikoreksi.', 'Even keel: the reading needs no correction.', '平吃水：读数无需修正。'] };
    },
  },
};
export const htmlGeser = (k) => {
  const x = GESER[k];
  return `<div class="simulasi gs" data-geser="${k}" data-tetap><h3 class="pd-sub">${t('coba')}</h3><p class="small">${x.judul[b()]}</p>
    <div class="il"><svg viewBox="0 0 340 170" role="img" aria-label="${x.judul[b()]}">${x.svg}</svg></div>
    <div class="sim-atur">${x.geser
      .map(([id, l, min, maks, step, awal]) =>
        `<label for="gs-${k}-${id}">${l[b()]}<b data-nilai="${id}"></b></label><input type="range" id="gs-${k}-${id}" data-isi="${id}" min="${min}"
          max="${maks}" step="${step}" value="${awal}">`)
      .join('')}</div>
    <dl class="sim-hasil" aria-live="polite"></dl><p class="gs-kabar small"></p></div>`;
};
function pasangGeser(el) {
  const x = GESER[el.dataset.geser];
  const tulis = () => {
    const v = {};
    for (const [id, , , , , , f] of x.geser) {
      const inp = el.querySelector(`[data-isi="${id}"]`);
      v[id] = +inp.value;
      const s = f(v[id]);
      el.querySelector(`[data-nilai="${id}"]`).textContent = s;
      inp.setAttribute('aria-valuetext', s);
    }
    const { hasil, kabar } = x.hitung(v, el);
    el.querySelector('.sim-hasil').innerHTML = hasil.map(([l, n], i) => `<div class="${i === hasil.length - 1 ? 'utama' : ''}"><dt>${l[b()]}</dt><dd>${n}</dd></div>`).join('');
    el.querySelector('.gs-kabar').textContent = kabar[b()];
  };
  el.addEventListener('input', tulis);
  tulis();
}

export function pasangSimulasiPanduan(root = document) {
  for (const [s, fn] of [['[data-langkah]', pasangLangkah], ['[data-geser]', pasangGeser]]) {
    for (const el of root.querySelectorAll(`${s}:not([data-siap])`)) { el.dataset.siap = '1'; fn(el); }
  }
}
