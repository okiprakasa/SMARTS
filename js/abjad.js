// Daftar panjang yang dikelompokkan per huruf, dengan bilah A–Z mendatar yang menempel di atas daftar.
// Ketuk huruf untuk melompat. Di HP tiap huruf selebar jari (44 px), jadi bilahnya digulir ke samping bila tidak muat dan huruf yang aktif
// selalu terlihat. Bila semua huruf muat (laptop), bilahnya bisa digeser: huruf yang ditunjuk membesar dan daftar langsung mengikuti.
// Dipakai Istilah (menggulir halaman) dan pemilih kantor (menggulir lembar).
import { esc } from './util.js';

const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
// Huruf awal pinyin aksara Cina: aksara pertama setiap huruf menurut urutan pinyin (tidak ada I, U, V).
const PINYIN = [['A', '阿'], ['B', '芭'], ['C', '擦'], ['D', '搭'], ['E', '蛾'], ['F', '发'], ['G', '噶'], ['H', '哈'], ['J', '击'], ['K', '喀'], ['L', '垃'], ['M', '妈'],
  ['N', '拿'], ['O', '哦'], ['P', '啪'], ['Q', '期'], ['R', '然'], ['S', '撒'], ['T', '塌'], ['W', '挖'], ['X', '昔'], ['Y', '压'], ['Z', '匝']];
let kolZh = null;
const huruf = (s) => {
  const c = String(s).trim().charAt(0);
  const l = c.normalize('NFD').charAt(0).toUpperCase();
  if (l >= 'A' && l <= 'Z') return l;
  if (/\p{Script=Han}/u.test(c)) {
    kolZh ||= new Intl.Collator('zh-u-co-pinyin');
    let h = '#';
    for (const [x, batas] of PINYIN) { if (kolZh.compare(c, batas) >= 0) h = x; else break; }
    return h;
  }
  return '#';
};

/** daftar sudah urut abjad. nama(x) = teks penentu hurufnya; baris(x) = HTML satu baris. */
export function htmlAbjad(daftar, nama, baris) {
  const kel = new Map();
  for (const x of daftar) { const h = huruf(nama(x)); if (!kel.has(h)) kel.set(h, []); kel.get(h).push(x); }
  // urutan kelompok mengikuti A–Z (pinyin bisa membuat urutan daftar sedikit berbeda dari huruf Latin)
  const ada = [...AZ, '#'].filter((h) => kel.has(h));
  const isi = ada.map((h) =>
    `<section class="abj-kel" data-kel="${h}"><h2><span class="abj-hrf">${h}</span><small>${kel.get(h).length}</small></h2><div
      class="abj-baris">${kel.get(h).map(baris).join('')}</div></section>`).join('');
  if (ada.length <= 3) return `<div class="abj" data-tetap><div class="abj-isi">${isi}</div></div>`;
  // hanya huruf yang ada isinya: tiap huruf jadi lebih lega dan mudah diketuk
  const bilah = ada.map((h) => `<button type="button" data-h="${esc(h)}" aria-label="${esc(h)}, ${kel.get(h).length}"><span>${esc(h)}</span></button>`).join('');
  return `<div class="abj" data-tetap>
    <nav class="abj-pita" aria-label="Lompat ke abjad"><div class="abj-rel"><i class="abj-sorot" aria-hidden="true"></i>${bilah}</div>
      <div class="abj-gel" aria-hidden="true"><b></b><small></small></div></nav>
    <div class="abj-isi">${isi}</div></div>`;
}

// Satu pemantau gulir untuk semua bilah yang sedang tampil (rel → fungsi penandanya). Bila dipasang per bilah,
// pemantau dan daftar yang sudah ditutup menumpuk di memori setiap kali daftarnya digambar ulang.
const tampil = new Map();
const buangLama = () => { for (const rel of tampil.keys()) if (!rel.isConnected) tampil.delete(rel); };
const ikutiSemua = () => { buangLama(); for (const ikuti of tampil.values()) ikuti(); };
document.addEventListener('scroll', ikutiSemua, { capture: true, passive: true });
addEventListener('resize', ikutiSemua, { passive: true });

/** Pasang setelah htmlAbjad digambar. Panggil ulang setiap kali daftarnya digambar ulang. */
export function pasangAbjad(wadah) {
  const pita = wadah.querySelector('.abj-pita');
  if (!pita) return;
  const rel = pita.querySelector('.abj-rel');
  const sorot = rel.querySelector('.abj-sorot');
  const gel = pita.querySelector('.abj-gel');
  const tombol = [...rel.querySelectorAll('button[data-h]')];
  const kel = [...wadah.querySelectorAll('.abj-kel')];
  const jumlah = Object.fromEntries(kel.map((k) => [k.dataset.kel, k.querySelectorAll('.abj-baris > *').length]));

  let kini = '';
  const bergulir = () => rel.scrollWidth > rel.clientWidth + 1;
  let tengah = '';
  const tandai = (h) => {
    const b = tombol.find((x) => x.dataset.h === h);
    tombol.forEach((x) => { x.classList.toggle('active', x === b); if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    if (!b) return;
    sorot.style.transform = `translateX(${b.offsetLeft + b.offsetWidth / 2}px)`;
    sorot.classList.add('ada');
    // hanya saat hurufnya berganti, supaya tidak melawan jari yang sedang menggulir bilah
    if (h !== tengah && bergulir()) rel.scrollTo({ left: b.offsetLeft - (rel.clientWidth - b.offsetWidth) / 2 });
    tengah = h;
  };
  // huruf terakhir tidak selalu bisa sampai ke atas layar: huruf yang diketuk tetap ditandai sampai daftarnya digulir lagi
  const letak = () => Math.round(kel[0].getBoundingClientRect().top);
  let diam = null;
  const lompat = (h) => {
    if (!h || h === kini) return;
    kini = h;
    tandai(h);
    navigator.vibrate?.(4);
    kel.find((k) => k.dataset.kel === h)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    diam = letak();
  };

  // geser jari: huruf terdekat yang ada isinya (huruf pudar dilewati); hurufnya tampil besar di tengah layar
  let geser = false;
  const dariTitik = (e) => {
    const r = rel.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX, r.left), r.right - 1);
    let dekat = null; let jarak = Infinity;
    for (const b of tombol) { const q = b.getBoundingClientRect(); const d = Math.abs(q.left + q.width / 2 - x); if (d < jarak) { jarak = d; dekat = b; } }
    return dekat;
  };
  const tunjuk = (e) => {
    const b = dariTitik(e);
    if (!b) return;
    const h = b.dataset.h;
    gel.querySelector('b').textContent = h;
    gel.querySelector('small').textContent = jumlah[h] ?? '';
    lompat(h);
  };
  rel.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || bergulir()) return;
    geser = true; kini = '';
    rel.setPointerCapture(e.pointerId);
    pita.classList.add('geser');
    tunjuk(e);
    e.preventDefault();
  });
  rel.addEventListener('pointermove', (e) => { if (geser) tunjuk(e); });
  const lepas = () => { if (!geser) return; geser = false; pita.classList.remove('geser'); };
  rel.addEventListener('pointerup', lepas);
  rel.addEventListener('pointercancel', lepas);
  rel.addEventListener('click', (e) => { if (e.detail === 0 || bergulir()) { kini = ''; lompat(e.target.closest('button[data-h]')?.dataset.h); } }); // papan ketik & pembaca layar

  // huruf yang sedang terlihat ikut ditandai saat digulir
  // di halaman (bukan lembar): menempel tepat di bawah bilah atas, berapa pun tingginya (poni, ukuran huruf)
  const abj = pita.closest('.abj');
  const bilahAtas = abj.closest('.sheet') ? null : document.querySelector('.topbar');
  let atas = 0;
  const pasAtas = () => {
    const t = bilahAtas ? Math.round(bilahAtas.getBoundingClientRect().height) : 0;
    if (t && t !== atas) { atas = t; abj.style.setProperty('--abj-atas', `${t}px`); }
  };
  pasAtas();
  const ikuti = () => {
    pasAtas();
    if (geser || letak() === diam) return;
    diam = null;
    const batas = pita.getBoundingClientRect().bottom + 24;
    let h = kel[0].dataset.kel;
    for (const k of kel) if (k.getBoundingClientRect().top <= batas) h = k.dataset.kel; else break;
    kini = h;
    tandai(h);
  };
  buangLama();
  tampil.set(rel, ikuti);
  requestAnimationFrame(() => { if (rel.isConnected) ikuti(); });
}
