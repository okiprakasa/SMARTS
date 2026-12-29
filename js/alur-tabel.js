// Penjelasan bergerak di tabel hidrostatik Paket Lengkap (paket.js): garis merah pindah ke draft yang dicari, dua baris yang mengapitnya disorot,
// lalu angkanya diambil sebanding dengan letaknya. alur = { jenis: 'baca' | 'mtc', sebut: nama draftnya [id, en, zh], qm, brs: [{ s, … }], kol: [[kunci, nama, desimal, letak kolom,
// desimal hasil (bawaan: satu lebih banyak)]] } dari paket-soal.js.
import { esc, fmt, round } from './util.js';
import { bahasa } from './bahasa.js';

const U = {
  buka: ['Tunjukkan di tabel', 'Show it in the table', '在表中演示'], tutup: ['Tutup penjelasan', 'Close the explanation', '关闭演示'],
  maju: ['Lanjut', 'Next', '下一步'], mundur: ['Kembali', 'Back', '上一步'], ulang: ['Ulangi', 'Replay', '重播'],
  langkah: ['Langkah {0} dari {1}', 'Step {0} of {1}', '第 {0} / {1} 步'],
  mulai: [
    'Garis merah adalah {3}, <b>{0} m</b>. Letaknya di antara baris <b>{1}</b> dan <b>{2}</b>.',
    'The red line is the {3}, <b>{0} m</b>. It lies between rows <b>{1}</b> and <b>{2}</b>.',
    '红线是{3} <b>{0} m</b>，位于 <b>{1}</b> 与 <b>{2}</b> 两行之间。',
  ],
  naik: [
    'Garisnya turun ke draft yang 50 cm lebih dalam: {0} + 0,50 = <b>{1} m</b>.',
    'The line moves to the draft 50 cm deeper: {0} + 0,50 = <b>{1} m</b>.', '红线移到深 50 cm 的吃水：{0} + 0,50 = <b>{1} m</b>。',
  ],
  turun: [
    'Garisnya naik ke draft yang 50 cm lebih dangkal: {0} − 0,50 = <b>{1} m</b>.',
    'The line moves to the draft 50 cm shallower: {0} − 0,50 = <b>{1} m</b>.', '红线移到浅 50 cm 的吃水：{0} − 0,50 = <b>{1} m</b>。',
  ],
  apit: [
    'Tidak ada baris {0} di tabel. Angka itu lebih dari {1} dan kurang dari {2}, jadi dua baris itulah yang dipakai.',
    'The table has no row for {0}. It is more than {1} and less than {2}, so those two rows are used.', '表中没有 {0} 这一行。它大于 {1}、小于 {2}，因此使用这两行。',
  ],
  letak: [
    'Letaknya {0} bagian dari baris {1} ke baris {2}:<br>({3} − {1}) ÷ {4} = <b>{0}</b>',
    'It is {0} of the way from row {1} to row {2}:<br>({3} − {1}) ÷ {4} = <b>{0}</b>', '它位于从 {1} 行到 {2} 行的 {0} 处：<br>({3} − {1}) ÷ {4} = <b>{0}</b>',
  ],
  // letaknya masih harus dijawab: hanya caranya yang ditulis
  letakCara: [
    'Hitung letaknya di antara baris {0} dan {1}:<br>({2} − {0}) ÷ {3}', 'Work out its position between rows {0} and {1}:<br>({2} − {0}) ÷ {3}',
    '计算它在 {0} 与 {1} 两行之间的位置：<br>({2} − {0}) ÷ {3}',
  ],
  ambilCara: [
    'Ambil angka di dua baris itu, lalu maju dari angka pertama ke angka kedua sebesar letak tadi.',
    'Take the figures in those two rows, then go from the first towards the second by that position.', '取这两行的数值，然后按刚才的位置从第一个数向第二个数前进。',
  ],
  ambil: [
    'Ambil angka di dua baris itu, lalu maju {0} bagian dari angka pertama ke angka kedua.',
    'Take the figures in those two rows, then go {0} of the way from the first to the second.', '取这两行的数值，然后从第一个数向第二个数前进 {0}。',
  ],
  selisih: [
    'Terakhir, kurangkan: {0} pada draft + 50 cm dikurangi {0} pada draft − 50 cm.',
    'Finally subtract: {0} at draft + 50 cm minus {0} at draft − 50 cm.', '最后相减：吃水 + 50 cm 处的 {0} 减去吃水 − 50 cm 处的 {0}。',
  ],
};
const nb = () => ({ en: 1, zh: 2 })[bahasa()] || 0;
const t = (k, ...isi) => U[k][nb()].replace(/\{(\d)\}/g, (_, i) => isi[i]);
const d4 = (v) => fmt(v, 4, true); const d2 = (v) => fmt(v, 2);
/** Baris yang mengapit draft s dan letaknya di antara keduanya (0–1). Draft yang tepat di satu baris tidak pernah muncul: paket-soal.js menolaknya. */
const apit = (brs, s) => { const i = Math.max(1, brs.findIndex((x) => x.s >= s - 1e-9)); const [a, b] = [brs[i - 1], brs[i]]; return { a, b, f: round((s - a.s) / (b.s - a.s), 3) }; };

/** Daftar langkah: { s: draft garisnya, sorot: kunci kolom yang disorot, isi: HTML }. jawab = hasilnya boleh ditulis. */
export function langkahAlur({ jenis, sebut, qm, brs, kol }, jawab) {
  const satu = (s, l) => { // mistar kecil dari angka baris pertama ke baris kedua
    const { a, b, f } = apit(brs, s);
    return l.map(([k, nama, des, , hasil = des + 1]) => { const v = a[k] + f * (b[k] - a[k]); const min = (x) => (x < 0 ? `(${fmt(x, des)})` : fmt(x, des));
      return `<div class="at-mistar"><small>${esc(nama)}</small><div class="at-garis"
        data-css="--f:${f}"><i></i></div><span>${fmt(a[k], des)}</span><span>${fmt(b[k], des)}</span>${jawab
        ? `<p>${fmt(a[k], des)} + ${fmt(f, 3)} × (${fmt(b[k], des)} − ${min(a[k])}) = <b>${fmt(v, hasil, true)}</b></p>`
        : ''}</div>`; }).join('');
  };
  const letak = (x, s) => t('letak', fmt(x.f, 3), d2(x.a.s), d2(x.b.s), d4(s), d2(x.b.s - x.a.s));
  const n = apit(brs, qm); const awal = { s: qm, isi: `<p>${t('mulai', d4(qm), d2(n.a.s), d2(n.b.s), sebut[nb()])}</p>` };
  if (jenis === 'baca') return [
    awal, { s: qm, isi: `<p>${jawab ? letak(n, qm) : t('letakCara', d2(n.a.s), d2(n.b.s), d4(qm), d2(n.b.s - n.a.s))}</p>` },
    { s: qm, sorot: kol, isi: `<p>${jawab ? t('ambil', fmt(n.f, 3)) : t('ambilCara')}</p>${satu(qm, kol)}` },
  ];
  const sisi = (beda, k) => { const s = round(qm + beda, 4); const x = apit(brs, s);
    return [{ s, isi: `<p>${t(k, d4(qm), d4(s))}</p><p>${t('apit', d4(s), d2(x.a.s), d2(x.b.s))}</p>` }, { s, sorot: kol, isi: `<p>${letak(x, s)}</p>${satu(s, kol)}` }]; };
  const nilai = (beda) => { const x = apit(brs, round(qm + beda, 4)); return x.a.mtc + x.f * (x.b.mtc - x.a.mtc); }; const [p, q] = [nilai(0.5), nilai(-0.5)];
  return [awal, ...sisi(0.5, 'naik'), ...sisi(-0.5, 'turun'), {
    s: null, semua: [round(qm + 0.5, 4), round(qm - 0.5, 4)], sorot: kol,
    isi: `<p>${t('selisih', esc(kol[0][1]))}</p>${jawab ? `<p class="at-hasil">${d2(p)} − ${d2(q)} = <b>${fmt(round(p, 2) - round(q, 2), 2, true)}</b></p>` : ''}`,
  }];
}

export const htmlAlur = () => `<div class="at" data-tetap><button type="button" class="btn sm secondary at-buka" >${t('buka')}</button><div class="at-panel" hidden></div></div>`;

/** Pasang di figure tabel yang tepat berada sebelum .at. buka = langsung terbuka. */
export function pasangAlur(root, alur, { jawab = false, buka = false } = {}) {
  const wadah = root.querySelector('.at'); const fig = wadah?.previousElementSibling?.querySelector('.tabel-geser') ? wadah.previousElementSibling : null;
  if (!fig) return;
  const geser = fig.querySelector('.tabel-geser'); const panel = wadah.querySelector('.at-panel'); const tombol = wadah.querySelector('.at-buka');
  const baris = [...fig.querySelectorAll('tbody tr:not(.lewat)')]; const L = langkahAlur(alur, jawab); let i = 0;
  const garis = document.createElement('div'); garis.className = 'at-air'; garis.hidden = true; garis.innerHTML = '<span></span>'; geser.append(garis);
  const tr = (s) => baris[alur.brs.findIndex((x) => x === s)];
  const letakkan = () => { // di celah antara angka kedua baris, sebanding dengan drafnya; garis dan tulisannya tidak menutupi angka
    const { s } = L[i]; garis.hidden = panel.hidden || s == null; if (garis.hidden) return;
    const { a, b, f } = apit(alur.brs, s); const celah = (x, sisi) => parseFloat(getComputedStyle(tr(x).cells[0])[sisi]);
    const atas = tr(a).offsetTop + tr(a).offsetHeight - celah(a, 'paddingBottom'); const bawah = tr(b).offsetTop + celah(b, 'paddingTop'); const y = atas + f * (bawah - atas);
    // tulisannya menutupi kolom displacement
    garis.style.transform = `translateY(${y}px)`;
    garis.style.setProperty('--geser', `${Math.min(Math.max(y, atas + 10), bawah - 10) - y}px`);
    garis.style.width = `${fig.querySelector('table').offsetWidth}px`;
    garis.firstChild.textContent = `${d4(s)} m`;
    garis.firstChild.hidden = !!L[i].sorot?.some((k) => k[0] === 'disp');
  };
  const tulis = () => {
    const x = L[i];
    baris.forEach((r) => { r.classList.remove('at-apit', 'at-atas', 'at-bawah'); [...r.cells].forEach((c) => c.classList.remove('at-sel')); });
    tombol.hidden = !panel.hidden;
    if (!panel.hidden) for (const s of x.semua || [x.s]) {
      const { a, b } = apit(alur.brs, s);
      for (const r of [tr(a), tr(b)]) { r.classList.add('at-apit'); for (const k of x.sorot || []) r.cells[k[3]].classList.add('at-sel'); }
      if (x.s != null) { tr(a).classList.add('at-atas'); tr(b).classList.add('at-bawah'); }
    }
    panel.innerHTML = `<div class="at-tombol"><button type="button" class="btn sm ghost"
      data-at="-1" ${i ? '' : 'disabled'}>${t('mundur')}</button><span>${t('langkah', i + 1, L.length)}</span><button type="button" class="btn sm"
        data-at="1">${t(i + 1 < L.length ? 'maju' : 'ulang')}</button></div><div class="at-isi" role="status">${x.isi}</div><button type="button"
          class="at-tutup" data-at="0">${t('tutup')}</button>`;
    letakkan();
  };
  tombol.onclick = () => { panel.hidden = false; i = 0; tulis(); fig.scrollIntoView({ block: 'start', behavior: 'smooth' }); panel.querySelector('[data-at="1"]').focus({ preventScroll: true }); };
  panel.onclick = (e) => {
    const b = e.target.closest('[data-at]');
    if (!b) return;
    if (b.dataset.at === '0') { panel.hidden = true; tulis(); tombol.focus({ preventScroll: true }); return; }
    i = b.dataset.at === '1' ? (i + 1) % L.length : Math.max(0, i - 1);
    tulis();
    panel.querySelector(`[data-at="${b.dataset.at}"]`)?.focus({ preventScroll: true });
  };
  new ResizeObserver(letakkan).observe(fig);
  panel.hidden = !buka; tulis();
}
