// Permainan singkat di Panduan › Latihan: Baca Pita, Titik Sampling, Urutkan Langkah, Tebak Istilah.
// Teksnya ditulis di sini dalam tiga bahasa (elemennya data-tetap, tidak lewat kamus.js). Skor 0–100 disimpan per permainan.
import { esc, fmt } from './util.js';
import { bahasa } from './bahasa.js';
import { ISTILAH } from './isi-istilah.js';
import { ist, isiIstilah } from './istilah.js';

const b = () => ({ en: 1, zh: 2 }[bahasa()] || 0);
const acak = (n) => Math.floor(Math.random() * n);
const kocok = (a) => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = acak(i + 1); [c[i], c[j]] = [c[j], c[i]]; } return c; };

/** kunci, nama, keterangan, ikon. Kunci juga dipakai untuk skor: latihanTerbaik-<kunci>. */
export const PERMAINAN = [
  ['pita', ['Baca Pita', 'Read the Tape', '读量油尺'], ['Tentukan batas basahnya', 'Find the wet mark', '找出湿痕位置'],
    '<path d="M9 3h6v18H9z"/><path d="M9 7h3M9 11h4M9 15h3M9 19h4"/>'],
  ['titik', ['Titik Sampling', 'Sampling Points', '取样点'], ['Ketuk titik yang benar, berurutan', 'Tap the right points in order', '按顺序点按正确的点'],
    '<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5"/><path d="M12 10h.01M8.5 14h.01M12 14h.01M15.5 14h.01M12 18h.01"/>'],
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
  ketPita: ['Bagian berwarna kuning terkena cairan. Angka pada pita dalam milimeter, satu garis kecil 1 mm.', 'The yellow part was in the liquid. The figures on the tape are in millimetres; one small tick is 1 mm.', '黄色部分浸过液体。尺上数字的单位为毫米，一小格为 1 mm。'],
  bahasPita: ['Batas basah ada {1} garis kecil di atas angka {0}, jadi {2} mm.', 'The wet mark is {1} mm above {0}, so {2} mm.', '湿痕在数字 {0} 上方 {1} 小格处，即 {2} mm。'],
  tanyaTitik: ['Barang homogen: ketuk 5 titik pengambilan, dari yang pertama sampai terakhir.', 'Homogeneous goods: tap the 5 sampling points, from first to last.', '均质货物：从第一个到最后一个，点按 5 个取样点。'],
  atas: ['Terlalu dekat permukaan.', 'Too close to the surface.', '离液面太近。'], dasar: ['Terlalu dekat dasar, endapan bisa ikut terambil.', 'Too close to the bottom, sediment may get in.', '离罐底太近，可能带入沉淀物。'],
  urutan: ['Ambil berurutan dari atas ke bawah.', 'Take them in order from top to bottom.', '请从上到下依次取样。'],
  selesaiTitik: ['Tepat: 1 atas, 3 tengah, 1 bawah. Volumenya sama, lalu dicampur menjadi satu contoh.', 'Right: 1 top, 3 middle, 1 bottom. Equal volumes, then mixed into one sample.', '正确：上 1、中 3、下 1。体积相同，然后混合成一个样品。'],
  tanyaUrut: ['Ketuk langkahnya sesuai urutan.', 'Tap the steps in order.', '按顺序点按步骤。'], belum: ['Bukan itu berikutnya. Coba lagi.', 'That is not the next one. Try again.', '下一步不是这个，再试一次。'],
  tanyaTebak: ['Istilah apa ini?', 'Which term is this?', '这是哪个术语？'], keliru: ['Keliru: {0}', 'Mistakes: {0}', '错误：{0}'],
};
const t = (k, ...isi) => isi.reduce((s, x, i) => s.replace(`{${i}}`, x), T[k][b()]);

const URUT = [
  [['Sounding di lapangan', 'Sounding in the field', '现场检尺'],
    [['Siapkan alat dan APD', 'Prepare tools and PPE', '准备工具和防护装备'], ['Pastikan cairan sudah diam', 'Make sure the liquid is still', '确认液体已静止'],
      ['Turunkan pita sampai bandul menyentuh meja ukur', 'Lower the tape until the bob touches the datum plate', '放下量油尺，直到尺锤触到基准板'], ['Baca batas basah pita, ulangi 3 kali', 'Read the wet mark, three times', '读取湿痕，重复 3 次'],
      ['Ukur suhu di 3 titik', 'Measure temperature at 3 points', '在 3 点测温'], ['Isi angkanya di Kalkulator', 'Enter the figures in the Calculator', '在计算器中填入数字']]],
  [['Pengambilan contoh', 'Sampling', '取样'],
    [['Periksa dokumen dan instruksi pemeriksaan', 'Check the documents and inspection instruction', '核对单证和查验指令'], ['Siapkan wadah yang bersih dan kering', 'Prepare a clean, dry container', '准备洁净干燥的容器'],
      ['Ambil contoh dari atas ke bawah', 'Take samples from top to bottom', '从上到下取样'], ['Campur semua pengambilan menjadi satu contoh', 'Mix them all into one sample', '全部混合成一个样品'],
      ['Tuang ke wadah, lalu tutup rapat', 'Pour into the container and close it tightly', '倒入容器并盖紧'], ['Pasang label dan segel', 'Attach the label and seal', '贴标签并加封']]],
  [['Dari sounding ke BA', 'From sounding to BA', '从检尺到 BA'],
    [['Simpan sounding awal', 'Save the opening sounding', '保存期初检尺'], ['Tunggu pemuatan selesai', 'Wait until loading is finished', '等待装货完成'], ['Simpan sounding akhir', 'Save the closing sounding', '保存期末检尺'],
      ['Buat Laporan BA dan pilih pasangannya', 'Create the BA Report and pick the pair', '创建 BA 报告并选择对应检尺'], ['Cetak, lalu periksa isinya', 'Print it and check the contents', '打印并核对内容'], ['Tanda tangani', 'Sign it', '签字']]],
  [['Draft survey saat kapal muat', 'Draft survey while loading', '装货时的水尺计重'],
    [['Hentikan pompa ballast dan kegiatan lain', 'Stop the ballast pumps and other work', '停止压载泵和其他作业'], ['Lakukan survei awal: draft, density air, dan isi tangki', 'Do the initial survey: draft, water density and tanks', '初次测量：吃水、水密度和舱柜存量'],
      ['Hitung konstanta, periksa kewajarannya', 'Calculate the constant and check that it is plausible', '计算常数并检查是否合理'], ['Tunggu pemuatan selesai', 'Wait until loading is finished', '等待装货完成'],
      ['Lakukan survei akhir dengan cara yang sama', 'Do the final survey in the same way', '以相同方法进行终次测量'], ['Kurangkan displacement bersih awal dari yang akhir', 'Subtract the initial net displacement from the final one', '用终次净排水量减去初次净排水量']]],
];

/** Potongan pita 60 mm di sekitar batas basah; angka naik ke atas karena nolnya di ujung bandul. */
export function svgPita(mm, bawah) {
  const y = (v) => 12 + (60 - (v - bawah)) * 4.4;
  let garis = '';
  for (let v = bawah; v <= bawah + 60; v++) {
    const p = v % 10 === 0 ? 46 : v % 5 === 0 ? 30 : 18;
    garis += `<path d="M70 ${y(v)}h${p}" stroke-width="${v % 10 === 0 ? 2 : 1}"/>`;
    if (v % 10 === 0) garis += `<text x="122" y="${y(v) + 5}">${fmt(v, 0)}</text>`;
  }
  return `<svg class="mn-pita" viewBox="40 0 160 288" aria-hidden="true"><defs><clipPath id="mnKlip"><rect x="66" y="2" width="108" height="284" rx="6"/></clipPath></defs>
    <g clip-path="url(#mnKlip)"><rect x="66" y="2" width="108" height="284" fill="#f3f5f8"/><rect x="66" y="${y(mm)}" width="108" height="284" fill="#d99a2b"/></g>
    <g stroke="#26364a" fill="#26364a" font-size="15" font-weight="700">${garis.replaceAll('<text', '<text stroke="none"')}</g>
    <path d="M60 ${y(mm)}H20M180 ${y(mm)}H220" stroke="#d8432f" stroke-width="2" stroke-dasharray="4 3"/></svg>`;
}
export function soalPita() {
  const mm = 1500 + acak(10500);
  const bawah = Math.floor((mm - 12 - acak(34)) / 10) * 10; // batas basah tidak di tepi gambar
  const lain = kocok([mm + 10, mm - 10, mm + 3, mm - 3, mm + 100]).slice(0, 3);
  return { mm, bawah, pil: kocok([mm, ...lain]) };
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
    el.innerHTML = `<div class="card lat m-main" data-tetap><div class="lat-atas"><button type="button" class="lat-nav" data-menu>${IK_MENU}<span>${t('menu')}</span></button><span class="lat-no">${nama[b()]}</span><span class="mn-ket">${ket}</span></div>${isi}</div>`;
    el.querySelector('[data-menu]').onclick = kembali;
  };
  const selesai = (nilai, ket) => {
    const lama = skorMain(k);
    if (nilai > lama) try { localStorage.setItem(kunciMain(k), nilai); } catch { /* penuh */ }
    el.innerHTML = `<div class="card lat-awal" data-tetap><div class="lat-cincin" style="--n:${nilai}"><b>${nilai}</b></div><p>${esc(ket)}</p>${nilai > lama && lama ? `<p class="small muted">${t('terbaik')}</p>` : ''}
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

  /** Dua permainan pilihan ganda: soal(i) -> { gambar, pil: [[teks, benar]], bahas } */
  const pilihan = (n, tanya, soal) => {
    let benar = 0;
    const ronde = (i) => {
      if (i >= n) { selesai(Math.round((benar / n) * 100), `${t('benar')}: ${benar} / ${n}`); return; }
      const s = soal();
      kerangka(`<div class="mn-soal">${s.gambar}<p class="lat-tanya">${tanya}</p><div class="lat-pil mn-pil">${s.pil.map(([x], j) => `<button type="button" data-p="${j}">${esc(x)}</button>`).join('')}</div></div>`, `${i + 1} / ${n}`);
      el.querySelector('.mn-pil').onclick = (e) => {
        const x = e.target.closest('[data-p]');
        if (!x || x.disabled) return;
        const ok = s.pil[+x.dataset.p][1];
        if (ok) benar++;
        el.querySelectorAll('[data-p]').forEach((z, j) => { z.disabled = true; z.className = s.pil[j][1] ? 'benar' : z === x ? 'salah' : 'redup'; });
        el.querySelector('.lat').insertAdjacentHTML('beforeend', `<div class="lat-bahas ${ok ? 'ok' : 'no'}" role="status"><b>${t(ok ? 'benar' : 'salah')}</b><p>${s.bahas}</p></div>`);
        tombolLanjut(() => ronde(i + 1));
      };
    };
    ronde(0);
  };

  if (k === 'pita') {
    pilihan(5, t('tanyaPita'), () => {
      const s = soalPita();
      return { gambar: `${svgPita(s.mm, s.bawah)}<p class="tiny muted mn-catatan">${t('ketPita')}</p>`, pil: s.pil.map((v) => [`${fmt(v, 0)} mm`, v === s.mm]),
        bahas: t('bahasPita', fmt(s.mm - (s.mm % 10), 0), s.mm % 10, fmt(s.mm, 0)) };
    });
  } else if (k === 'tebak') {
    const pakai = new Set();
    pilihan(8, t('tanyaTebak'), () => {
      const s = soalTebak(pakai);
      const [, , singkat, arti] = ist(s.id);
      return { gambar: `<p class="mn-petunjuk">${esc(singkat)}</p>`, pil: s.pil.map((id) => [ist(id)[1], id === s.id]), bahas: isiIstilah(arti) };
    });
  } else if (k === 'titik') {
    // [x%, y%, urutan]; urutan 0 = pengecoh. y dihitung dari permukaan cairan: 1/10, setengah, dan 9/10 kedalaman
    const titik = [[24, 1, 0, 'atas'], [50, 10, 1], [26, 50, 2], [50, 50, 2], [74, 50, 2], [50, 90, 3], [77, 99, 0, 'dasar']];
    const jumlah = { 1: 1, 2: 3, 3: 1 };
    let tahap = 1; let kena = 0; let salah = 0;
    kerangka(`<p class="lat-tanya">${t('tanyaTitik')}</p><div class="mn-tangki"><div class="mn-cair">${titik.map(([x, y], i) => `<button type="button" data-n="${i}" style="left:${x}%;top:${y}%" aria-label="${i + 1}"></button>`).join('')}</div></div>
      <p class="mn-kabar" role="status"></p>`, '0 / 5');
    el.querySelector('.mn-cair').onclick = (e) => {
      const x = e.target.closest('[data-n]');
      if (!x || x.disabled) return;
      const [, , u, sebab] = titik[+x.dataset.n];
      if (u !== tahap) { salah++; goyang(x); kabar(t(sebab || 'urutan')); return; }
      kena++;
      x.disabled = true; x.textContent = kena; x.className = 'ok';
      kabar('');
      el.querySelector('.mn-ket').textContent = `${kena} / 5`;
      if (titik.filter((z, i) => z[2] === tahap && el.querySelector(`[data-n="${i}"]`).disabled).length === jumlah[tahap]) tahap++;
      if (kena === 5) { kabar(t('selesaiTitik'), true); tombolLanjut(() => selesai(Math.max(0, 100 - salah * 10), t('keliru', salah))); }
    };
  } else {
    const set = kocok(URUT).slice(0, 2);
    let salah = 0;
    const ronde = (i) => {
      if (i >= set.length) { selesai(Math.max(0, 100 - salah * 10), t('keliru', salah)); return; }
      const [judul, langkah] = set[i];
      let ke = 0;
      let urut = kocok(langkah.map((_, n) => n));
      if (urut.every((n, j) => n === j)) urut = urut.reverse();
      kerangka(`<p class="lat-tanya">${judul[b()]}</p><p class="small muted mn-cara">${t('tanyaUrut')}</p><div class="lat-pil mn-urut">${urut.map((n) => `<button type="button" data-n="${n}"><span></span>${esc(langkah[n][b()])}</button>`).join('')}</div>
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
