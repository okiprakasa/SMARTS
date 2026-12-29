// Simulasi air di angka draft: tinggi air digeser sendiri, atau berombak lalu dicatat tertinggi dan terendahnya.
// Dipakai htmlBacaSarat (ilustrasi-draft.js), jadi tampil di kalkulator Draft Survey dan di Panduan. Semua tinggi dalam cm bulat.
import { bacaDariAtas, tulisAngka } from './angka-draft.js';
import { fmt } from './util.js';

const [MIN, MAKS, AWAL] = [315, 390, 345];
// Lima ombak contoh: selisih puncak dan lembah dari tinggi air tenang (cm). Rata-ratanya tepat 10 cm.
const PUNCAK = [8, 12, 9, 11, 10]; const LEMBAH = [10, 9, 12, 8, 11];
const N = PUNCAK.length; const LAMA = 2200; // satu ombak, milidetik
const KIRI = 66; // letak angka di lambung: tinggi air di sini yang dibaca
const y = (cm) => 210 - (cm - 300) * 1.8;
const m = (cm, d = 2) => fmt(cm / 100, d);
const rata = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');

/** Tinggi air terhadap air tenang pada titik balik ke-k: genap = lembah, ganjil = puncak. */
const balik = (k) => { const i = ((k % (2 * N)) + 2 * N) % (2 * N); return i % 2 ? PUNCAK[(i - 1) / 2] : -LEMBAH[(i / 2 + N - 1) % N]; };
const ayun = (t) => { const p = (t / LAMA) * 2; const k = Math.floor(p); const f = (1 - Math.cos((p - k) * Math.PI)) / 2; return balik(k) + (balik(k + 1) - balik(k)) * f; };

export const htmlSimAir = () => {
  const angka = [[300, '3M'], [320, '2'], [340, '4'], [360, '6'], [380, '8'], [400, '4M']].map(([v, t]) => `<text class="il-cat" x="${KIRI}" y="${y(v)}">${t}</text>`).join('');
  const baris = (k, l) => `<tr data-sa="${k}"><th scope="row">${l}</th>${'<td data-tetap>–</td>'.repeat(N)}<td class="ambil" data-tetap>–</td></tr>`;
  return `<div class="sa" data-sim-air><p class="sa-judul"><b>Coba sendiri: tarik airnya naik atau turun</b></p>
    <div class="seg sa-mode" role="group" aria-label="Keadaan air"><button type="button" class="active" aria-pressed="true"
      data-air="tenang">Air tenang</button><button type="button" aria-pressed="false" data-air="ombak">Berombak</button></div>
    <figure class="il"><svg viewBox="0 0 340 222" role="img" aria-label="Simulasi tinggi air di angka draft"><path class="il-lambung" d="M24 0H108V222H24Z"/>${angka}
      <path class="il-lambung sa-tutup"/><path class="il-air sa-air"/><path class="sa-muka"/><g class="sa-catat"></g>
      <g class="sa-tenang"><path class="il-tunjuk kena" d="M108 0H206"/><text class="il-ket kena" x="212" y="-3">permukaan air</text><text class="il-ket nilai kena" x="212" y="14" data-tetap></text>
        <g class="sa-pegang"><circle cx="158" cy="0" r="20"/><path d="M158 -12V12M152 -6l6-6 6 6M152 6l6 6 6-6"/></g></g>
      <g class="sa-hasil"></g></svg><div class="sa-tarik" aria-hidden="true"></div></figure>
    <label class="sa-geser"><span>Tinggi air</span><input type="range" min="${MIN}" max="${MAKS}" step="1" value="${AWAL}"></label>
    <div class="sa-isi-tenang"><div class="sa-hitung"><span><small><span class="sa-tepi">Tepi atas angka</span> <i data-tetap></i></small><b
      data-tetap></b></span><em>−</em><span><small class="sa-turun">Yang tampak</small><b data-tetap></b></span><em>=</em><span
        class="jadi"><small>Bacaan draft</small><b data-tetap></b></span></div></div>
    <div class="sa-isi-ombak" hidden><div class="sa-tombol"><button type="button" class="btn sm secondary"
      data-air="jeda">Jeda</button><button type="button" class="btn sm ghost" data-air="ulang">Ulangi</button></div>
      <div class="tabel-geser"><table class="il-tabel"><thead><tr><th scope="col">Ombak ke-</th>${PUNCAK.map((_, i) => `<th scope="col"
        data-tetap>${i + 1}</th>`).join('')}<th scope="col">Rata-rata</th></tr></thead><tbody>${baris('atas', 'Tertinggi')}${baris('bawah', 'Terendah')}</tbody></table></div>
      <div class="sa-cara"><p class="small muted">Titik mana yang diambil?</p><div class="seg" role="group"
        aria-label="Titik mana yang diambil?"><button type="button" class="active" aria-pressed="true"
          data-cara="2">Titik tengah</button><button type="button" aria-pressed="false" data-cara="3">Dua pertiga</button></div>
        <div class="sa-ruas" data-tetap aria-hidden="true"></div></div>
      <div class="sa-hitung"><span class="jadi"><small class="sa-nama">Bacaan draft (tengahnya)</small><b class="sa-tengah" data-tetap>–</b></span></div>
      <p class="small sa-ket-dua" hidden>Jarak dari air terendah ke tertinggi dibagi tiga, lalu diambil ujung bagian kedua. Tombol ombak di kolom draft memakai titik tengah. Bila yang disepakati dua pertiga, hitung sendiri lalu ketik hasilnya.</p>
      <p class="small muted">Saat berombak, jangan baca sekali saja. Catat air tertinggi dan terendah di beberapa ombak, lalu ambil tengah dari kedua rata-ratanya.</p>
      <p class="small muted"><span>Menurut panduan UK P&amp;I Club, yang biasa dipakai adalah titik dua pertiga dari air terendah ke tertinggi. Di contoh ini hasilnya</span> <b class="sa-dua"
        data-tetap>–</b>. <span>Sebagian ahli memakai titik tengah, seperti hitungan SMARTS.</span> <span>Sepakati caranya dengan pihak kapal, lalu pakai cara yang sama di survei awal dan akhir.</span></p></div></div>`;
};

/** Pasang geseran dan gerak air pada semua simulasi di dalam root. Geraknya berhenti sendiri bila tidak terlihat atau halamannya diganti. */
export function pasangSimAir(root = document) {
  for (const el of root.querySelectorAll('[data-sim-air]:not([data-siap])')) pasang(el);
}

function pasang(el) {
  el.dataset.siap = '1';
  const $ = (s) => el.querySelector(s);
  const [svg, geser, tutup, air, muka, tenang, catat, hasil, jeda] = ['svg', 'input', '.sa-tutup', '.sa-air', '.sa-muka', '.sa-tenang', '.sa-catat', '.sa-hasil', '[data-air=jeda]'].map($);
  // bagi: 2 = titik tengah, 3 = titik dua pertiga
  const tarik = $('.sa-tarik');
  let cm = AWAL;
  let ombak = false;
  let jalan = false;
  let t = 0;
  let lalu = 0;
  let dicatat = -1;
  let tampak = true;
  let bingkai = 0;
  let bagi = 2;

  const garisAir = () => {
    // ombak merambat ke kanan: titik di sebelah kanan mengikuti titik angka sedikit terlambat
    const garis = (dari, ke) => {
      const p = [];
      for (let x = dari; x <= ke; x += ombak ? 4 : ke - dari) p.push(`${x} ${y(cm + (ombak ? ayun(t - ((x - KIRI) / 230) * LAMA) : 0)).toFixed(1)}`);
      return p;
    };
    const p = garis(0, 200);
    tutup.setAttribute('d', `M${garis(24, 108).join('L')}V222H24Z`); // selebar lambung: angka di bawah air tidak terlihat
    muka.setAttribute('d', `M${p.join('L')}`); air.setAttribute('d', `M${p.join('L')}V222H0Z`);
  };
  const tulisTenang = () => {
    const baca = bacaDariAtas(cm); const nilai = `${m(cm)} m`; const sebagian = baca.cara === 'sebagian';
    tenang.setAttribute('transform', `translate(0 ${y(cm)})`); tarik.style.top = `${(y(cm) / 222) * 100}%`;
    tenang.querySelector('.nilai').textContent = nilai;
    $('.sa-isi-tenang i').textContent = tulisAngka(baca.angka);
    $('.sa-tepi').textContent = sebagian ? 'Tepi atas angka' : 'Tepi bawah angka'; $('.sa-turun').textContent = sebagian ? 'Yang tampak' : 'Jarak ke air';
    [`${m(baca.nilai)} m`, `${baca.turun} cm`, nilai].forEach((v, i) => { el.querySelectorAll('.sa-isi-tenang b')[i].textContent = v; });
    geser.setAttribute('aria-valuetext', nilai);
  };
  const tulisCatatan = () => { // satu titik balik air = satu catatan baru
    const n = Math.min(2 * N, Math.max(0, Math.floor((t / LAMA) * 2)));
    if (n === dicatat) return;
    dicatat = n;
    const atas = PUNCAK.slice(0, Math.ceil(n / 2)).map((v) => cm + v); const bawah = LEMBAH.slice(0, Math.floor(n / 2)).map((v) => cm - v);
    const penuh = n === 2 * N;
    for (const [k, l] of [['atas', atas], ['bawah', bawah]]) {
      [...el.querySelectorAll(`[data-sa=${k}] td`)].forEach((td, i) => { td.textContent = i < N ? (i < l.length ? m(l[i]) : '–') : penuh ? m(rata(l)) : '–'; });
    }
    catat.innerHTML = [[atas, 'atas'], [bawah, 'bawah']].map(([l, k]) => l.map((v) => `<path class="${k}" d="M96 ${y(v)}h24"/>`).join('')).join('');
    const [a, b] = penuh ? [rata(atas), rata(bawah)] : [];
    const pilih = b + ((a - b) * (bagi - 1)) / bagi; const dua = bagi === 3;
    $('.sa-cara').hidden = !penuh; $('.sa-ket-dua').hidden = !penuh || !dua;
    $('.sa-nama').textContent = dua ? 'Bacaan draft (dua pertiga)' : 'Bacaan draft (tengahnya)';
    $('.sa-tengah').textContent = !penuh ? '–' : dua ? `${m(b)} + ⅔ × ${m(a - b)} = ${m(pilih)} m` : `(${m(a)} + ${m(b)}) ÷ 2 = ${m(pilih)} m`;
    // batang mendatar: jarak terendah–tertinggi dibagi sama besar; ujung bagian yang berwarna adalah bacaannya
    $('.sa-ruas').innerHTML = penuh ? `<div>${Array.from({ length: bagi }, (_, i) => `<i${i < bagi - 1 ? ' class="isi"' : ''}>${i + 1}</i>`)
      .join('')}</div><p><span>${m(b)}</span><b data-css="left:${((bagi - 1) / bagi) * 100}%">${m(pilih)}</b><span>${m(a)}</span></p>` : '';
    $('.sa-dua').textContent = penuh ? `${m(b + ((a - b) * 2) / 3)} m` : '–';
    // tulisannya direnggangkan (geser), karena jarak garisnya lebih rapat daripada tinggi hurufnya
    const baris = (v, teks, k, geser) =>
      `<path class="il-tunjuk ${k}" d="M120 ${y(v)}H190L204 ${y(v) + geser}"/><text class="il-ket ${k}" x="208"
        y="${y(v) + geser + 5}">${teks}</text><text class="il-ket nilai ${k}" x="336" y="${y(v) + geser + 5}" data-tetap>${m(v)}</text>`;
    const ruas = Array.from({ length: bagi }, (_, i) =>
      `<rect class="${i < bagi - 1 ? 'isi' : ''}" x="138" width="12" y="${y(b + ((a - b) * (i + 1)) / bagi)}" height="${(y(b) - y(a)) / bagi}"/>`).join('');
    hasil.innerHTML = penuh ? ruas + baris(a, 'tertinggi', 'atas', dua ? -12 : -6) + baris(pilih, dua ? 'dua pertiga' : 'tengahnya', 'kena', dua ? -2 : 0) + baris(b, 'terendah', 'bawah', 6) : '';
  };
  const gambar = () => { garisAir(); if (ombak) tulisCatatan(); else tulisTenang(); };
  const maju = (kini) => {
    bingkai = 0;
    if (!el.isConnected || !jalan || !ombak || !tampak) return;
    t += Math.min(100, lalu ? kini - lalu : 0); lalu = kini;
    gambar(); bingkai = requestAnimationFrame(maju);
  };
  const putar = (ya) => {
    jalan = ya; lalu = 0; jeda.textContent = ya ? 'Jeda' : 'Putar';
    if (ya && !bingkai) bingkai = requestAnimationFrame(maju);
  };
  const mulai = () => { // "kurangi gerakan": langsung tampilkan hasilnya, tanpa bergerak
    dicatat = -1; t = kurangiGerak.matches ? N * LAMA : 0;
    gambar(); putar(!kurangiGerak.matches);
  };
  const ubah = (v) => { cm = Math.max(MIN, Math.min(MAKS, Math.round(v))); geser.value = cm; if (ombak) { mulai(); } else gambar(); };

  new IntersectionObserver((l) => { tampak = l[l.length - 1].isIntersecting; if (tampak && jalan) putar(true); }).observe(el);
  geser.oninput = () => ubah(+geser.value);
  el.addEventListener('click', (e) => {
    const c = e.target.closest('[data-cara]');
    if (c) {
      bagi = +c.dataset.cara; dicatat = -1; tulisCatatan();
      el.querySelectorAll('[data-cara]').forEach((x) => { x.classList.toggle('active', x === c); x.setAttribute('aria-pressed', x === c); });
      return;
    }
    const b = e.target.closest('[data-air]'); if (!b) return;
    const k = b.dataset.air;
    if (k === 'jeda') { putar(!jalan); return; }
    if (k === 'ulang') { dicatat = -1; t = 0; gambar(); putar(true); return; }
    if ((k === 'ombak') === ombak) return;
    ombak = !ombak;
    el.classList.toggle('berombak', ombak);
    el.querySelectorAll('.sa-mode button').forEach((x) => { const ya = x === b; x.classList.toggle('active', ya); x.setAttribute('aria-pressed', ya); });
    $('.sa-isi-tenang').hidden = ombak; $('.sa-isi-ombak').hidden = !ombak;
    catat.innerHTML = ''; hasil.innerHTML = '';
    if (ombak) mulai(); else { putar(false); gambar(); }
  });
  // Daerah tariknya elemen HTML selebar gambar, bukan bagian SVG: touch-action tidak berlaku di dalam SVG, sehingga tarikan jari dianggap menggulir halaman.
  let beda = null; let ditarik = false;
  const letak = (e) => { const c = svg.getScreenCTM(); return (e.clientY - c.f) / c.d; };
  const keCm = (v) => 300 + (210 - v) / 1.8;
  $('figure').addEventListener('pointerdown', () => { ditarik = false; }, true); // sesudah tarikan jari tidak ada click, jadi tandanya dihapus di sini
  tarik.addEventListener('pointerdown', (e) => { beda = letak(e) - y(cm); tarik.setPointerCapture?.(e.pointerId); });
  tarik.addEventListener('pointermove', (e) => { if (beda === null) return; const baru = Math.round(keCm(letak(e) - beda)); if (baru !== cm) { ditarik = true; ubah(baru); } });
  for (const x of ['pointerup', 'pointercancel']) tarik.addEventListener(x, () => { beda = null; });
  tarik.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); // menarik air, bukan pindah menu
  $('figure').addEventListener('click', (e) => { if (!ombak && !ditarik) ubah(keCm(letak(e))); }); // ketuk di mana saja: air pindah ke situ
  gambar();
}
