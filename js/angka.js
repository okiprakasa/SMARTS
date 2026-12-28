// Pembaca angka: saat kolom angka Kalkulator diisi, angka dibacakan ulang di bawah kolomnya agar titik (ribuan)
// dan koma (desimal) tidak tertukar. Ketikan yang meragukan ("12.345") diberi dua pilihan yang tinggal diketuk.
import { parseNum, isNum, esc } from './util.js';
import { tampakRibuan } from './bantuan.js';

/** "1234567.25" -> HTML 1.234.567,25 dengan pemisah ribuan tipis dan bagian desimal berwarna. */
function htmlAngka(v) {
  const neg = v < 0;
  let s = Math.abs(v).toFixed(10).replace(/\.?0+$/, '');
  const [bulat, des] = s.split('.');
  const grup = bulat.replace(/\B(?=(\d{3})+(?!\d))/g, '<i>.</i>');
  return `${neg ? '−' : ''}${grup}${des ? `<em>,${des}</em>` : ''}`;
}
/** Perkiraan besarnya untuk angka besar (volume liter, berat kg). */
function besaran(v) {
  const a = Math.abs(v);
  const pas = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  if (a >= 1e9) return `≈ ${pas(v / 1e9)} miliar`;
  if (a >= 1e6) return `≈ ${pas(v / 1e6)} juta`;
  if (a >= 1e4) return `≈ ${pas(v / 1e3)} ribu`;
  return '';
}

function isi(inp) {
  const t = inp.value.trim();
  const unit = inp.dataset.unit || inp.parentElement.querySelector('.unit')?.textContent || '';
  if (!t) return ''; // aturan titik & koma cukup satu kalimat di atas Kalkulator
  const v = parseNum(t);
  if (!isNum(v)) return '<div class="ba-baris ba-salah"><span>Belum terbaca sebagai angka. Contoh penulisan: 12345 atau 0,8950</span></div>';
  // angka pendek tidak mungkin salah baca: tidak perlu dibacakan ulang
  if (Math.abs(v) < 1000 && !t.includes('.')) return '';
  if (tampakRibuan(t)) {
    // satu titik diikuti tepat 3 angka: bisa ribuan (Indonesia) atau desimal (Inggris)
    const ribu = t.replace('.', ''); const desi = t.replace('.', ',');
    return `<div class="ba-ragu"><span class="ba-tanya">Maksud Anda yang mana?</span>
      <div class="ba-pilih"><button type="button" data-jadi="${esc(ribu)}"><b class="num">${htmlAngka(parseNum(ribu))}</b><small>ribuan</small></button>
      <button type="button" data-jadi="${esc(desi)}"><b class="num">${htmlAngka(parseNum(desi))}</b><small>desimal</small></button></div></div>`;
  }
  const titik = /^[-+]?\d*\.\d+$/.test(t); // titik dipakai sebagai desimal: dibaca benar, tetapi tawarkan koma
  return `<div class="ba-baris"><span class="ba-label">Dibaca</span><b class="num ba-angka">${htmlAngka(v)}</b>${unit ? `<span class="ba-unit">${esc(unit)}</span>` : ''}
    ${besaran(v) ? `<span class="ba-kira">${besaran(v)}</span>` : ''}</div>
    ${titik ? `<div class="ba-baris ba-saran"><span>Titik dibaca sebagai desimal.</span><button type="button" data-jadi="${esc(t.replace('.', ','))}">Ganti jadi koma</button></div>` : ''}`;
}

const terpasang = new WeakSet();
/**
 * Pasang pada wadah berisi input[data-k].num (Kalkulator); aman dipanggil berkali-kali. boleh() = apakah halamannya sedang
 * Kalkulator (wadahnya dipakai bergantian oleh menu lain). Hanya satu pembaca yang tampil: melayang di bawah kolom yang sedang diisi.
 */
export function pasangPembacaAngka(root, boleh = () => true) {
  if (terpasang.has(root)) return;
  terpasang.add(root);
  const el = document.createElement('div');
  el.className = 'baca-angka';
  el.setAttribute('aria-live', 'polite');
  let kini = null;
  const tulis = () => { if (kini) el.innerHTML = isi(kini); };
  root.addEventListener('focusin', (e) => {
    const inp = e.target.closest('input.num[data-k]');
    if (!inp || !boleh()) return;
    kini = inp;
    inp.closest('.input-unit').append(el); // melayang di bawah kolomnya, jadi kolom lain tidak bergeser
    tulis();
    requestAnimationFrame(() => el.classList.add('tampil'));
  });
  root.addEventListener('input', (e) => { if (e.target === kini) tulis(); });
  root.addEventListener('focusout', (e) => {
    if (e.target !== kini) return;
    setTimeout(() => { if (document.activeElement !== kini) { el.classList.remove('tampil'); el.remove(); kini = null; } }, 0);
  });
  // tombol pilihan tidak mengambil fokus dari kolom, jadi papan ketik tetap terbuka
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-jadi]');
    if (!b || !kini) return;
    kini.value = b.dataset.jadi;
    kini.dispatchEvent(new Event('input', { bubbles: true }));
    navigator.vibrate?.(8);
    kini.focus();
  });
}
