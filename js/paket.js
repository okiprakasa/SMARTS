// Tampilan Paket Lengkap (Panduan › Latihan): daftar kasus, pengerjaan bagian demi bagian, dan hasilnya. Soalnya dibuat di paket-soal.js.
// Dua cara mengerjakan: Belajar (petunjuk, dua kali coba, dibahas tiap bagian) dan Ujian (tanpa petunjuk, dinilai di akhir).
// Teksnya ditulis tiga bahasa di sini dan ber-data-tetap, tidak lewat kamus.js. Yang belum selesai tersimpan di perangkat ini.
import { esc, fmt, isNum, parseNum } from './util.js';
import { bahasa } from './bahasa.js';
import { isiIstilah } from './tandai-istilah.js';
import { svgPita } from './permainan.js';
import { ketAngkaDraft, svgAngkaDraft } from './angka-draft.js';
import { htmlAlur, pasangAlur } from './alur-tabel.js';
import { KET_JARAK, svgJarakSarat } from './ilustrasi-draft.js';
import { KASUS, VERSI_PAKET, buatPaket, cariKasus } from './paket-soal.js';

const b = () => ({ en: 1, zh: 2 }[bahasa()] || 0);
const U = {
  judul: ['Paket lengkap', 'Full cases', '完整案例'], sounding: ['Paket Sounding', 'Sounding Cases', '检尺案例'], draft: ['Paket Draft Survey', 'Draft Survey Cases', '水尺计重案例'],
  kSounding: ['{0} kasus, dari baca pita sampai jumlah barang', '{0} cases, from reading the tape to the quantity of goods', '{0} 个案例，从读量油尺到货物数量'],
  kDraft: ['{0} kasus, dari baca draft sampai berat muatan', '{0} cases, from reading the draft to the cargo weight', '{0} 个案例，从读水尺到货物重量'],
  menu: ['Menu latihan', 'Practice menu', '练习菜单'], daftar: ['Daftar kasus', 'Case list', '案例列表'], baru: ['Soal baru', 'New numbers', '换新数字'], yakin: ['Ketuk lagi', 'Tap again', '再点一次'],
  antar: [
    'Pilih satu kasus, lalu kerjakan dari awal sampai akhir. Angkanya baru setiap kali dimulai. Siapkan kalkulator dan kertas.',
    'Choose a case and work through it from start to finish. The numbers are new every time you start. Have a calculator and paper ready.',
    '选择一个案例，从头到尾完成。每次开始数字都不同。请准备计算器和纸。',
  ],
  belajar: ['Belajar', 'Learn', '学习'], ujian: ['Ujian', 'Exam', '考试'],
  kBelajar: ['Ada petunjuk, boleh mencoba dua kali, dan dibahas di setiap bagian.', 'With hints, two attempts, and an explanation after every part.', '有提示，可尝试两次，每部分都有讲解。'],
  kUjian: ['Tanpa petunjuk. Dinilai dan dibahas setelah semuanya dikumpulkan.', 'No hints. Scored and explained after you submit everything.', '无提示。全部提交后才评分和讲解。'],
  bukanResmi: [
    'Soal buatan SMARTS untuk berlatih, bukan soal resmi ujian sertifikasi. Bila cara di lembaga Anda berbeda, ikuti cara itu.',
    'These cases are made by SMARTS for practice and are not official certification questions. If your institution uses a different method, follow that one.',
    '本案例由 SMARTS 编写，仅供练习，并非官方认证考题。如贵机构的方法不同，请以其为准。',
  ],
  lvl: [['', '', ''], ['Dasar', 'Basic', '基础'], ['Menengah', 'Intermediate', '中级'], ['Lanjutan', 'Advanced', '高级']], terbaik: ['Terbaik', 'Best', '最佳'], lanjut: ['Lanjutkan', 'Resume', '继续'],
  bagian: ['Bagian {0}/{1}', 'Part {0}/{1}', '第 {0}/{1} 部分'], keBagian: ['Bagian {0}', 'Part {0}', '第 {0} 部分'],
  des1: ['1 desimal', '1 decimal', '1 位小数'], des: ['{0} desimal', '{0} decimals', '{0} 位小数'], bulat: ['bilangan bulat', 'whole number', '整数'],
  tanda: ['Ubah tanda plus/minus', 'Change plus/minus sign', '更改正负号'], petunjuk: ['Petunjuk', 'Hint', '提示'], periksa: ['Periksa', 'Check', '检查'],
  sebelum: ['Sebelumnya', 'Previous', '上一部分'], berikut: ['Lanjut', 'Next', '下一部分'],
  kumpul: ['Kumpulkan', 'Submit', '提交'], kosong: [
    'Masih ada {0} isian kosong. Ketuk Kumpulkan sekali lagi bila sudah yakin.', '{0} answers are still empty. Tap Submit once more if you are sure.',
    '还有 {0} 处未填写。如确定，请再次点按“提交”。',
  ], lihat: ['Lihat hasil', 'See the result', '查看结果'],
  isiDulu: ['Isi semuanya dulu, lalu periksa.', 'Fill in everything first, then check.', '请先全部填写，再检查。'],
  ulangi: ['{0} belum tepat. Perbaiki, lalu periksa sekali lagi.', '{0} not quite right. Correct and check once more.', '{0} 处不正确。请修改后再检查一次。'],
  semua: ['Semuanya benar.', 'All correct.', '全部正确。'], bahas: ['Pembahasan', 'Explanation', '讲解'],
  jawab: ['Jawabannya {0}', 'The answer is {0}', '答案是 {0}'], urutUlang: ['Ulangi urutan', 'Start the order again', '重新排序'],
  lembar: ['Lembar kerja: angka yang sudah didapat', 'Worksheet: figures obtained so far', '工作表：已得数据'],
  langkahLalu: ['dari bagian sebelumnya', 'from an earlier part', '来自前面部分'], tanpaIsi: ['kosong', 'empty', '空'],
  dari: {
    sa: ['dari sounding awal', 'from the opening sounding', '来自期初检尺'],
    sb: ['dari sounding akhir', 'from the closing sounding', '来自期末检尺'],
    da: ['dari survei awal', 'from the initial survey', '来自初次测量'],
    db: ['dari survei akhir', 'from the final survey', '来自终次测量'],
  },
  benarDari: ['{0} dari {1} isian benar', '{0} of {1} answers correct', '{1} 处中答对 {0} 处'],
  waktu: ['Waktu pengerjaan {0}', 'Time taken {0}', '用时 {0}'], baruTerbaik: ['Nilai terbaik baru.', 'New best score.', '新的最高分。'],
  ulang: ['Kasus ini, angka baru', 'Same case, new numbers', '同一案例，新数字'], cobaUjian: ['Coba sebagai ujian', 'Try it as an exam', '以考试方式尝试'],
  perlu: ['Perlu dipelajari lagi', 'Study these again', '需要再学习'], sempurna: ['Semua bagian sudah benar.', 'Every part is correct.', '所有部分均正确。'],
  ikut: [
    'Caranya benar, tetapi memakai angka keliru dari bagian sebelumnya. Tetap dihitung benar. Seharusnya {0}.',
    'The method is right but it uses a wrong figure from an earlier part. It still counts as correct. It should be {0}.',
    '方法正确，但使用了前面部分的错误数字，仍算正确。应为 {0}。',
  ], anda: ['Jawaban Anda', 'Your answer', '您的答案'],
  ketPita: ['Bagian berwarna kuning terkena cairan.', 'The yellow part was in the liquid.', '黄色部分浸过液体。'], ketDraft: ['Angka draft haluan kiri.', 'Bow port draft marks.', '船首左舷水尺。'],
};
const t = (k, ...isi) => isi.reduce((s, x, i) => s.replace(`{${i}}`, x), U[k][b()]);
const tx = (x) => (Array.isArray(x) ? x[b()] : x);
const rapat = (s) => String(s).replace(/(\d) (?=\S+$)/, '$1\u00a0'); // satuan tidak turun baris sendirian

// ------------------------------------------------------------------ simpanan di perangkat
const SIMPAN = 'latihanPaket';
const bacaSemua = () => { try { return JSON.parse(localStorage.getItem(SIMPAN)) || {}; } catch { return {}; } };
const kunciSesi = (id, mode) => `${id}-${mode}`;
const bacaSesi = (id, mode) => { const s = bacaSemua()[kunciSesi(id, mode)]; return s?.v === VERSI_PAKET && cariKasus(id) ? s : null; };
const tulisSesi = (id, mode, isi) => {
  const x = bacaSemua();
  if (isi) x[kunciSesi(id, mode)] = isi; else delete x[kunciSesi(id, mode)];
  try { localStorage.setItem(SIMPAN, JSON.stringify(x)); } catch { /* penuh */ }
};
const kunciSkor = (id, mode) => `latihanTerbaik-${id}${mode === 'belajar' ? 'b' : ''}`; // huruf kecil saja: ikut Cadangan (data.js pulihkanTambahan)
const skor = (id, mode) => { try { return Number(localStorage.getItem(kunciSkor(id, mode))) || 0; } catch { return 0; } };

// ------------------------------------------------------------------ penilaian
/** Angka yang diketik. "12.546" bisa ribuan atau desimal: dipakai yang paling dekat dengan jawabannya. */
export function bacaAngka(teks, dekat) {
  const s = String(teks ?? '').trim().replace(/[−–]/g, '-'); const x = [parseNum(s), parseNum(s.replace(/\./g, ''))].filter(isNum);
  return x.length ? x.reduce((a, c) => (Math.abs(c - dekat) < Math.abs(a - dekat) ? c : a)) : NaN;
}
const pasti = (x, y, tol) => isNum(x) && isNum(y) && Math.abs(x - y) <= tol + 1e-9;
/** Satu isian terhadap kuncinya. */
export const cocokIsian = (f, jwb, kunci) => (f.jenis === 'angka'
  ? pasti(bacaAngka(jwb, kunci), kunci, f.tol)
  : f.jenis === 'pilih'
  ? jwb === f.benar
  : Array.isArray(jwb) && jwb.length === f.langkah.length && jwb.every((x, i) => x === i));
/** Ujian: jawaban yang mengikuti angka keliru dari bagian sebelumnya tetap benar (ikut = true). Hasil: { id: { ok, ikut } }. */
export function nilaiUjian(paket, isi) {
  const v = { ...paket.v }; const r = {};
  for (const f of paket.tahap.flatMap((x) => x.isi)) {
    if (f.diam) { v[f.id] = f.f(v); continue; }
    if (f.jenis !== 'angka') { r[f.id] = { ok: cocokIsian(f, isi[f.id], paket.v[f.id]) }; continue; }
    const x = bacaAngka(isi[f.id], paket.v[f.id]); const tepat = pasti(x, paket.v[f.id], f.tol); const ikut = !tepat && pasti(x, f.f(v), f.tol);
    r[f.id] = { ok: tepat || ikut, ikut };
    if (isNum(x)) v[f.id] = x;
  }
  return r;
}

const tulis = (f, x) => `${fmt(x, f.des, f.des > (f.minta ?? f.des))}${f.sat ? ` ${f.sat}` : ''}`; // desimal yang tidak diminta tidak ditulis bila nol
const teksKunci = (f, v) => (f.jenis === 'angka' ? tulis(f, v[f.id]) : f.jenis === 'pilih' ? tx(f.pil[f.benar]) : f.langkah.map((x, i) => `${i + 1}. ${tx(x)}`).join(' '));
const bahasan = (th, v) => `<ol class="lat-langkah pkt-bahas">${th.isi.filter((f) => !f.sembunyi).map((f) => `<li${f.jenis === 'urut'
  ? ' class="pkt-tanpa"'
  : ''}>${f.jenis === 'angka' ? `${esc(tx(f.l))}<br>${f.asal?.(v)
    ? `<small>${esc(tx(f.asal(v)))}</small><br>`
    : ''}<span>${esc(f.cara(v)).replace(/→$/, '')}${/→$/.test(f.cara(v)) ? ' → ' : ' = '}<b>${esc(rapat(tulis(f, v[f.id])))}</b></span>`
  : f.jenis === 'pilih'
    ? `${esc(tx(f.l))}<br><b>${esc(tx(f.pil[f.benar]))}</b><br>${isiIstilah(tx(f.sebab))}`
    : f.langkah.map((x, i) => `${i + 1}. ${esc(tx(x))}`).join('<br>')}</li>`).join('')}</ol>`;
const jam = (d) => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;

// ------------------------------------------------------------------ gambar
/** bantu = petunjuk sudah diminta atau jawabannya sudah diperiksa: gambar diberi garis bantu, tabel diberi penjelasan bergerak. */
const gambarTahap = (th, ujian, bantu) => {
  if (th.pita) return `<div data-tetap>${svgPita(th.pita, Math.floor((th.pita - 14 - (th.pita % 30)) / 10) * 10)}<p class="tiny muted mn-catatan">${t('ketPita')}</p></div>`;
  if (th.draft) return `<div data-tetap><figure class="il pkt-draft">${svgAngkaDraft(th.draft, bantu)}<figcaption>${t('ketDraft')} ${ketAngkaDraft(th.draft)}</figcaption></figure></div>`;
  // Ujian: tanda plus dan minusnya dicari sendiri
  if (th.jarak) {
    const [h, m, p] = th.jarak.map((n) => ({ n: ujian && n ? NaN : Math.abs(n), minus: n < 0 }));
    return `<figure class="il">${svgJarakSarat({ jarakH: h, jarakT: m, jarakB: p })}${KET_JARAK}</figure>`;
  }
  return th.gambar ? `<div data-tetap>${th.gambar(b())}${th.alur && bantu ? htmlAlur() : ''}</div>` : '';
};
const IK = { kiri: '<path d="M15 6l-6 6 6 6"/>', baru: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500"/>',
  sounding: '<ellipse cx="12" cy="5.500" rx="7" ry="2.500"/><path d="M5 5.500v13c0 1.400 3.100 2.500 7 2.500s7-1.100 7-2.500v-13M5 13c0 1.400 3.100 2.500 7 2.500s7-1.100 7-2.500"/>',
  draft: '<path d="M3 13h18l-2.500 6h-13zM7 13V8h7v5M9.500 8V5M3 21.500c1.500 0 1.500-1 3-1s1.500 1 3 1 1.500-1 3-1 1.500 1 3 1 1.500-1 3-1 1.500 1 3 1"/>' };
const ik = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg>`;

// ------------------------------------------------------------------ menu dan daftar kasus
/** Dua kartu di menu Latihan; pilihan di-klik lewat [data-paket]. */
export const htmlMenuPaket = () => `<h2 class="mn-judul" data-tetap>${t('judul')}</h2><div class="lat-mode" id="menuPaket"
  data-tetap>${['sounding', 'draft'].map((k) => `<button type="button" class="card m-paket" data-paket="${k}"><span class="ik">${ik(k)}</span>
  <span class="lat-mode-isi"><b>${t(k)}</b><span class="small muted">${t(k === 'draft' ? 'kDraft' : 'kSounding', KASUS[k].length)}</span></span></button>`).join('')}</div>`;

let detak = 0; // penghitung waktu Ujian; satu untuk semua, agar tidak berjalan ganda saat kembali dari menu lain
let kini = null; // { jenis, mode, sesi, paket, hasil }; tetap ada saat pindah menu, agar kembali ke tempat yang sama
export const paketTerbuka = () => !!kini;

/** Buka daftar kasus (jenis = 'sounding' | 'draft'), atau lanjutkan yang terbuka bila jenis kosong. kembali() = ke menu Latihan. */
export function bukaPaket(el, jenis, kembali) {
  if (jenis) kini = { jenis, mode: 'belajar', sesi: null };
  const atas = () => window.scrollTo({ top: 0 });
  const simpan = () => tulisSesi(kini.sesi.id, kini.mode, kini.sesi);
  const buka = (id, mode, baru) => {
    const lama = !baru && bacaSesi(id, mode);
    const sesi = lama || { v: VERSI_PAKET, id, benih: Math.floor(Math.random() * 2 ** 31), i: 0, isi: {}, coba: [], skor: {}, detik: 0 };
    kini = { jenis: id[0] === 's' ? 'sounding' : 'draft', mode, sesi, paket: buatPaket(id, sesi.benih) };
    gambar(); atas();
  };

  const daftar = () => {
    const { jenis: j, mode } = kini;
    el.innerHTML = `<div class="pkt-atas" data-tetap><button type="button" class="lat-nav" id="pkMenu">${ik('kiri')}<span>${t('menu')}</span></button><h2>${t(j)}</h2></div>
      <div data-tetap><p class="small muted pd-antar">${t('antar')}</p>
      <div class="seg" id="pkMode" role="group">${['belajar', 'ujian']
        .map((m) => `<button type="button" data-m="${m}" class="${m === mode ? 'active' : ''}" aria-pressed="${m === mode}">${t(m)}</button>`)
        .join('')}</div>
      <p class="small muted pkt-ket">${t(mode === 'ujian' ? 'kUjian' : 'kBelajar')}</p>
      <div class="lat-mode pkt-daftar">${KASUS[j].map((k, i) => { const s = bacaSesi(k.id, mode); const n = skor(k.id, mode);
        return `<button type="button" class="card m-paket" data-kasus="${k.id}"><span class="pkt-no">${i + 1}</span><span
          class="lat-mode-isi"><b>${esc(tx(k.n))}</b><span class="small muted">${esc(tx(k.k))}</span><span class="pkt-tanda"><i
            class="l${k.lvl}">${U.lvl[k.lvl][b()]}</i>${s
          ? `<i class="jalan">${t('lanjut')}: ${t('keBagian', s.i + 1)}</i>`
          : ''}</span></span>${n
          ? `<span class="lat-terbaik"><small>${t('terbaik')}</small><b>${n}</b></span>`
          : ''}</button>`; }).join('')}</div>
      <p class="small muted pkt-resmi">${t('bukanResmi')}</p></div>`;
    el.querySelector('#pkMenu').onclick = () => { kini = null; kembali(); atas(); };
    el.querySelector('#pkMode').onclick = (e) => { const x = e.target.closest('[data-m]'); if (x && x.dataset.m !== kini.mode) { kini.mode = x.dataset.m; daftar(); } };
    el.querySelector('.pkt-daftar').onclick = (e) => { const x = e.target.closest('[data-kasus]'); if (x) buka(x.dataset.kasus, kini.mode); };
  };

  // ---------------------------------------------------------------- satu bagian
  const htmlIsian = (f, st) => { // st: { kunci: terkunci, ok: true | false | undefined, jwb: tampilkan jawaban }
    const { sesi, paket } = kini; const jwb = sesi.isi[f.id]; const kelas = st.ok === undefined ? '' : st.ok ? 'ok' : 'no';
    const kaki = st.jwb && !st.ok ? `<p class="pkt-kunci">${t('jawab', `<b>${esc(teksKunci(f, paket.v))}</b>`)}</p>` : '';
    if (f.jenis === 'pilih') return `<div class="pkt-isian ${kelas}" data-f="${f.id}"><p class="pkt-label"
      id="pl-${f.id}">${esc(tx(f.l))}</p><div class="lat-pil pkt-pil" role="group" aria-labelledby="pl-${f.id}">${f.pil
      .map((x, i) => `<button type="button" data-p="${i}" aria-pressed="${jwb === i}" ${st.kunci ? 'disabled' : ''} class="${jwb === i
        ? (kelas ? (st.ok ? 'benar' : 'salah') : 'pilih')
        : st.jwb && i === f.benar
        ? 'benar'
        : ''}">${esc(tx(x))}</button>`)
      .join('')}</div></div>`;
    if (f.jenis === 'urut') return `<div class="pkt-isian ${kelas}" data-f="${f.id}"><p class="pkt-label">${esc(tx(f.l))}</p><div class="lat-pil mn-urut">${f.acak
      .map((i) => {
        const ke = (jwb || []).indexOf(i);
        return `<button type="button" data-u="${i}" ${st.kunci ? 'disabled' : ''}
          class="${ke >= 0 ? (kelas ? (ke === i ? 'benar' : 'salah') : 'pilih') : ''}"><span>${ke >= 0 ? ke + 1 : ''}</span>${esc(tx(f.langkah[i]))}</button>`;
      })
      .join('')}</div>${st.kunci
      ? ''
      : `<button type="button" class="btn sm ghost pkt-ulang" data-ulang ${jwb?.length ? '' : 'hidden'}>${t('urutUlang')}</button>`}${kaki}</div>`;
    const d = f.minta ?? f.des;
    return `<div class="pkt-isian ${kelas}" data-f="${f.id}"><label class="pkt-label" for="pkt-${f.id}">${esc(tx(f.l))}${f.id.endsWith('cin')
      ? ''
      : ` <small>${d === 1 ? t('des1') : d ? t('des', d) : t('bulat')}</small>`}</label>
      <div class="pkt-baris">${f.minus
        ? `<button type="button" class="pkt-pm" data-pm aria-label="${t('tanda')}" title="${t('tanda')}" ${st.kunci ? 'disabled' : ''}>±</button>`
        : ''}<div class="input-unit"><input class="input num" id="pkt-${f.id}" inputmode="decimal" enterkeyhint="next" autocomplete="off"
          value="${esc(jwb ?? '')}" ${st.kunci ? 'readonly' : ''}><span class="unit">${esc(f.sat)}</span></div></div>${kaki}</div>`;
  };
  const lembar = () => { // Belajar: angka yang benar dari bagian yang sudah selesai; Ujian: jawaban pengguna sendiri
    const { sesi, paket, mode } = kini;
    const isi = paket.tahap.map((th, i) => { if (mode === 'belajar' ? i >= sesi.i : i === sesi.i) return '';
      const l = th.isi
        .filter((f) => f.jenis === 'angka' && (mode === 'belajar' ? !f.sembunyi : !f.diam && String(sesi.isi[f.id] ?? '').trim()))
        .map((f) => `<div><dt>${esc(tx(f.l))}</dt><dd>${esc(rapat(mode === 'belajar' ? tulis(f, paket.v[f.id]) : `${sesi.isi[f.id]} ${f.sat}`))}</dd></div>`)
        .join('');
      return l && `<h4>${esc(tx(th.j))}</h4><dl class="lat-data">${l}</dl>`; }).join('');
    return isi && `<details class="pkt-lembar" data-tetap ${kini.lembar ? 'open' : ''}><summary>${t('lembar')}</summary>${isi}</details>`;
  };
  const gambar = () => {
    clearInterval(detak);
    if (!kini.sesi) { daftar(); return; }
    if (kini.hasil) { hasil(); return; }
    const { sesi, paket, mode } = kini; const ujian = mode === 'ujian'; const n = paket.tahap.length; const th = paket.tahap[sesi.i];
    const isian = th.isi.filter((f) => !f.diam); const coba = ujian ? 0 : sesi.coba[sesi.i] || 0; const selesai = coba === 2;
    const bantu = !ujian && !!(kini.petunjuk || coba);
    const status = (f) => (coba ? { ok: selesai ? sesi.skor[f.id] > 0 : f.id in sesi.skor, kunci: selesai || f.id in sesi.skor, jwb: selesai } : {});
    const salah = coba === 1 ? isian.filter((f) => !(f.id in sesi.skor)).length : 0;
    const terjauh = ujian ? n - 1 : sesi.coba.filter((x) => x === 2).length;
    const dua = th.pakai?.some((x) => x.startsWith('a_')) && th.pakai.some((x) => x.startsWith('b_')); // awal dan akhir bersamaan: namanya sama, asalnya disebut
    const semuaOk = selesai && isian.every((f) => sesi.skor[f.id] > 0);
    el.innerHTML = `<div class="card lat pkt m-paket">
      <div data-tetap><div class="lat-atas"><button type="button" class="lat-nav" id="pkDaftar"
        aria-label="${t('daftar')}">${ik('kiri')}<span>${t('daftar')}</span></button><span class="lat-no">${t('bagian', sesi.i + 1, n)}</span><button type="button"
          class="lat-nav" id="pkBaru" aria-label="${t('baru')}">${ik('baru')}<span>${t('baru')}</span></button></div>
      <div class="lat-titik" role="group">${paket.tahap.map((x, k) => { const f = x.isi.filter((y) => !y.diam); const c = ujian
        ? (f.every((y) => String(sesi.isi[y.id] ?? '').length) ? 'isi' : '')
        : sesi.coba[k] === 2
        ? (f.every((y) => sesi.skor[y.id] === 1) ? 'ok' : 'no')
        : '';
        return `<button type="button" data-ke="${k}" class="${k === sesi.i ? 'kini' : ''} ${c}" ${k <= terjauh ? '' : 'disabled'}
          aria-label="${t('keBagian', k + 1)}: ${esc(tx(x.j))}"></button>`; }).join('')}</div>
      <div class="pkt-kepala"><span class="lat-jenis">${esc(tx(paket.kasus.n))}</span>${ujian ? `<span class="pkt-jam" role="timer">${jam(sesi.detik)}</span>` : ''}</div>
      <h3 class="pkt-judul">${esc(tx(th.j))}</h3>${th.cerita ? `<p class="pkt-cerita">${esc(tx(th.cerita))}</p>` : ''}</div>
      ${gambarTahap(th, ujian, bantu)}
      <form id="pkForm" autocomplete="off" data-tetap novalidate>${th.data.length || (!ujian && th.pakai?.length)
        ? `<dl class="lat-data">${th.data.map(([k, v]) => `<div><dt>${esc(tx(k))}</dt><dd>${esc(rapat(tx(v)))}</dd></div>`).join('')}${ujian
          ? ''
          : (th.pakai || []
            ).map((id) => {
              const f = paket.tahap.flatMap((x) => x.isi).find((x) => x.id === id);
              return `<div class="pakai"><dt>${esc(tx(f.l))} <small>${dua
                ? U.dari[paket.kasus.id[0] + id[0]][b()]
                : t('langkahLalu')}</small></dt><dd>${esc(rapat(tulis(f, paket.v[id])))}</dd></div>`;
            })
            .join('')}</dl>`
        : ''}
        ${isian.map((f) => htmlIsian(f, status(f))).join('')}
        ${!ujian && !selesai && (kini.petunjuk || coba) ? `<div class="lat-petunjuk"><b>${t('petunjuk')}</b><br>${isiIstilah(tx(th.bantu))}</div>` : ''}
        <p class="pkt-kabar" role="status">${salah ? t('ulangi', salah) : semuaOk ? t('semua') : ''}</p>
        ${selesai ? `<details class="lat-bahas ${semuaOk ? 'ok' : 'no'} pkt-buka" ${semuaOk ? '' : 'open'}><summary>${t('bahas')}</summary>${bahasan(th, paket.v)}</details>` : ''}
        <div class="lat-tombol">${ujian
          ? (sesi.i ? `<button type="button" class="btn ghost" id="pkSebelum">${t('sebelum')}</button>` : '')
          : !selesai && !coba && !kini.petunjuk
          ? `<button type="button" class="btn ghost" id="pkPetunjuk">${t('petunjuk')}</button>`
          : ''}
          <button class="btn" type="submit">${ujian ? t(sesi.i + 1 < n ? 'berikut' : 'kumpul') : selesai ? t(sesi.i + 1 < n ? 'berikut' : 'lihat') : t('periksa')}</button></div></form>
      ${lembar()}</div>`;
    if (th.alur && bantu) pasangAlur(el, th.alur, { jawab: selesai, buka: th.alur.jenis === 'mtc' });
    pasang({ ujian, n, isian, selesai });
  };

  const pasang = ({ ujian, n, isian, selesai }) => {
    const { sesi, paket } = kini; const $ = (s) => el.querySelector(s);
    const ke = (k) => { sesi.i = k; kini.petunjuk = false; simpan(); gambar(); atas(); };
    $('#pkDaftar').onclick = () => { simpan(); Object.assign(kini, { sesi: null, petunjuk: false }); gambar(); atas(); };
    const baru = $('#pkBaru');
    baru.onclick = () => {
      if (!Object.keys(sesi.isi).length || baru.classList.contains('yakin')) { buka(sesi.id, kini.mode, true); simpan(); return; }
      baru.classList.add('yakin'); baru.querySelector('span').textContent = t('yakin');
      setTimeout(() => { if (baru.isConnected) { baru.classList.remove('yakin'); baru.querySelector('span').textContent = t('baru'); } }, 3000);
    };
    $('.lat-titik').onclick = (e) => { const x = e.target.closest('[data-ke]'); if (x && !x.disabled) ke(+x.dataset.ke); };
    $('#pkSebelum')?.addEventListener('click', () => ke(sesi.i - 1));
    // gambarnya di atas formulir: digulir ke sana
    $('#pkPetunjuk')?.addEventListener('click', () => { kini.petunjuk = true; gambar(); (el.querySelector('.pkt-draft')
      || (el.querySelector('.at-panel:not([hidden])') && el.querySelector('.pkt .il')))?.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    $('.pkt-lembar')?.addEventListener('toggle', (e) => { kini.lembar = e.target.open; });
    const form = $('#pkForm'); const kabar = $('.pkt-kabar'); const cari = (x) => isian.find((f) => f.id === x.closest('[data-f]').dataset.f);
    form.oninput = (e) => { if (e.target.matches('.input')) { sesi.isi[cari(e.target).id] = e.target.value; e.target.classList.remove('invalid'); } };
    form.onchange = simpan;
    form.onkeydown = (e) => { // Enter: ke isian kosong berikutnya, baru kemudian memeriksa
      if (e.key !== 'Enter' || !e.target.matches('.input')) return;
      const l = [...form.querySelectorAll('.input:not([readonly])')]; const x = l.slice(l.indexOf(e.target) + 1).find((y) => !y.value.trim());
      if (x) { e.preventDefault(); x.focus(); }
    };
    form.onclick = (e) => {
      const x = e.target.closest('button'); if (!x || x.disabled) return;
      if ('pm' in x.dataset) {
        const f = cari(x);
        const i = form.querySelector(`#pkt-${f.id}`);
        const s = i.value.trim().replace(/^[−–]/, '-');
        i.value = s.startsWith('-') ? s.slice(1) : `-${s}`;
        sesi.isi[f.id] = i.value;
        i.focus();
        simpan();
      } else if ('p' in x.dataset) {
        sesi.isi[cari(x).id] = +x.dataset.p; simpan();
        x.parentElement.querySelectorAll('button').forEach((y) => { y.className = y === x ? 'pilih' : ''; y.setAttribute('aria-pressed', y === x); });
      } else if ('u' in x.dataset || 'ulang' in x.dataset) { // ketuk sekali lagi untuk membatalkan nomornya
        const f = cari(x); const u = +x.dataset.u; const l = sesi.isi[f.id] || []; const kotak = x.closest('[data-f]');
        sesi.isi[f.id] = 'ulang' in x.dataset ? [] : l.includes(u) ? l.filter((y) => y !== u) : [...l, u]; if (!sesi.isi[f.id].length) delete sesi.isi[f.id]; simpan();
        kotak.querySelectorAll('[data-u]').forEach((y) => {
          const k = (sesi.isi[f.id] || []).indexOf(+y.dataset.u);
          y.className = k >= 0 ? 'pilih' : '';
          y.firstElementChild.textContent = k >= 0 ? k + 1 : '';
        });
        kotak.querySelector('[data-ulang]').hidden = !sesi.isi[f.id];
      }
    };
    const terisi = (f) => (f.jenis === 'angka' ? isNum(bacaAngka(sesi.isi[f.id], 0)) : f.jenis === 'pilih' ? isNum(sesi.isi[f.id]) : sesi.isi[f.id]?.length === f.langkah.length);
    form.onsubmit = (e) => {
      e.preventDefault(); document.activeElement?.blur?.();
      if (ujian) {
        if (sesi.i + 1 < n) { ke(sesi.i + 1); return; }
        const kosong = paket.tahap.flatMap((x) => x.isi).filter((f) => !f.diam && !terisi(f)).length;
        if (kosong && !kini.yakin) { kini.yakin = true; kabar.textContent = t('kosong', kosong); kabar.classList.add('no'); return; }
        kini.yakin = false; tutup(); return;
      }
      if (selesai) { if (sesi.i + 1 < n) ke(sesi.i + 1); else tutup(); return; }
      const kurang = isian.filter((f) => !terisi(f));
      if (kurang.length) {
        kabar.textContent = t('isiDulu'); kabar.classList.add('no');
        kurang.forEach((f) => form.querySelector(`#pkt-${f.id}`)?.classList.add('invalid'));
        form.querySelector(`[data-f="${kurang[0].id}"]`).scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      const kedua = sesi.coba[sesi.i] === 1; // benar di percobaan pertama = 1, kedua = setengah
      for (const f of isian) if (!(f.id in sesi.skor)) { const ok = cocokIsian(f, sesi.isi[f.id], paket.v[f.id]); if (ok) sesi.skor[f.id] = kedua ? 0.5 : 1; else if (kedua) sesi.skor[f.id] = 0; }
      sesi.coba[sesi.i] = kedua || isian.every((f) => f.id in sesi.skor) ? 2 : 1;
      simpan(); gambar();
      (el.querySelector('.pkt-isian.no') || el.querySelector('.pkt-kabar')).scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    if (ujian) detak = setInterval(() => {
      const x = el.querySelector('.pkt-jam');
      if (!x?.isConnected) { clearInterval(detak); return; }
      if (document.hidden) return;
      sesi.detik++;
      x.textContent = jam(sesi.detik);
      if (sesi.detik % 15 === 0) simpan();
    }, 1000);
  };

  // ---------------------------------------------------------------- hasil
  const tutup = () => {
    const { sesi, paket, mode } = kini; const semua = paket.tahap.flatMap((x) => x.isi).filter((f) => !f.diam);
    const nilai = mode === 'ujian' ? nilaiUjian(paket, sesi.isi) : Object.fromEntries(semua.map((f) => [f.id, { ok: sesi.skor[f.id] === 1, setengah: sesi.skor[f.id] === 0.5 }]));
    const jumlah = semua.reduce((a, f) => a + (nilai[f.id].ok ? 1 : nilai[f.id].setengah ? 0.5 : 0), 0); const angka = Math.round((jumlah / semua.length) * 100); const lama = skor(sesi.id, mode);
    if (angka > lama) try { localStorage.setItem(kunciSkor(sesi.id, mode), angka); } catch { /* penuh */ }
    kini.hasil = { nilai, angka, benar: semua.filter((f) => nilai[f.id].ok).length, n: semua.length, rekor: lama && angka > lama };
    tulisSesi(sesi.id, mode, null); gambar(); atas();
  };
  const hasil = () => {
    const { sesi, paket, mode, hasil: h } = kini; const ujian = mode === 'ujian';
    const jawaban = (f) => { const x = sesi.isi[f.id]; return f.jenis === 'pilih'
      ? (isNum(x) ? tx(f.pil[x]) : t('tanpaIsi'))
      : f.jenis === 'urut'
      ? (x?.length ? x.map((i) => tx(f.langkah[i])).join(' → ') : t('tanpaIsi'))
      : String(x ?? '').trim()
      ? `${x} ${f.sat}`
      : t('tanpaIsi'); };
    const perlu = paket.tahap.map((th) => { const f = th.isi.filter((x) => !x.diam); const salah = f.filter((x) => !h.nilai[x.id].ok); const ikut = f.filter((x) => h.nilai[x.id].ikut);
      return salah.length || ikut.length ? `<details class="pkt-ulas"><summary><span>${esc(tx(th.j))}</span><b
        class="${salah.length ? 'no' : 'ok'}">${f.length - salah.length}/${f.length}</b></summary>
        ${salah.map((x) =>
          `<div class="pkt-beda"><p>${esc(tx(x.l))}</p><p class="small muted">${t('anda')}: ${esc(jawaban(x))}</p><p>${t('jawab', `<b>${esc(teksKunci(x, paket.v))}</b>`)}</p></div>`)
          .join('')}${ikut.map((x) =>
            `<div class="pkt-beda"><p>${esc(tx(x.l))}</p><p class="small muted">${t('anda')}: ${esc(jawaban(x))}</p><p
              class="small">${t('ikut', `<b>${esc(teksKunci(x, paket.v))}</b>`)}</p></div>`).join('')}
        <p class="pkt-label">${t('bahas')}</p>${bahasan(th, paket.v)}</details>` : ''; }).join('');
    el.innerHTML = `<div data-tetap><div class="card lat-awal m-paket"><span class="lat-jenis">${esc(tx(paket.kasus.n))} · ${t(mode)}</span><div class="lat-cincin"
      data-css="--n:${h.angka}"><b>${h.angka}</b></div><p>${t('benarDari', h.benar, h.n)}${ujian
      ? `<br><span class="small muted">${t('waktu', jam(sesi.detik))}</span>`
      : ''}</p>${h.rekor ? `<p class="small muted">${t('baruTerbaik')}</p>` : ''}
        <div class="lat-tombol"><button class="btn ghost" id="pkDaftar">${t('daftar')}</button><button class="btn" id="pkLagi">${t(ujian ? 'ulang' : 'cobaUjian')}</button></div></div>
      <div class="card"><div class="card-title"><h2>${t(perlu ? 'perlu' : 'sempurna')}</h2></div>${perlu}</div></div>`;
    el.querySelector('#pkDaftar').onclick = () => { kini = { jenis: kini.jenis, mode, sesi: null }; gambar(); atas(); };
    el.querySelector('#pkLagi').onclick = () => buka(sesi.id, 'ujian', true);
  };
  gambar();
}
