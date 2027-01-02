// Pembaca angka: saat kolom angka diisi, angka dibacakan ulang di bawah kolomnya agar titik (ribuan)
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
  if (!t || t === '-') return ''; // aturan titik & koma cukup satu kalimat di atas Kalkulator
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

let kini = null;
let el = null;
/** Kolom tanpa .input-unit: letaknya diukur dari kolomnya. Lalu digeser seperlunya supaya tidak keluar dari kartu atau lembarnya. */
function letak() {
  const unit = kini.parentElement.classList.contains('input-unit');
  Object.assign(el.style, unit ? { left: '', right: '', top: '', minWidth: '' }
    : { left: `${kini.offsetLeft}px`, right: 'auto', top: `${kini.offsetTop + kini.offsetHeight + 6}px`, minWidth: `${kini.offsetWidth}px` });
  el.style.translate = '';
  const k = el.getBoundingClientRect(); const b = (kini.closest('.sheet, .card') || document.body).getBoundingClientRect();
  const geser = Math.max(b.left + 8 - k.left, Math.min(0, b.right - 8 - k.right));
  if (k.width && geser) el.style.translate = `${geser}px 0`;
}
const tulis = () => { if (kini) { el.innerHTML = isi(kini); letak(); } };

function buat() {
  el = document.createElement('div');
  el.className = 'baca-angka';
  el.setAttribute('aria-live', 'polite');
  document.addEventListener('input', (e) => { if (e.target === kini) tulis(); });
  document.addEventListener('focusout', (e) => {
    if (e.target !== kini) return;
    setTimeout(() => { if (kini && document.activeElement !== kini) { el.classList.remove('tampil'); el.remove(); kini = null; } }, 0);
  });
  // ketukan di gelembung tidak mengambil fokus dari kolom, jadi papan ketik tetap terbuka dan gelembungnya tidak hilang sebelum ketukannya selesai
  for (const t of ['pointerdown', 'mousedown']) el.addEventListener(t, (e) => e.preventDefault());
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-jadi]') || e.target.closest('.ba-saran')?.querySelector('[data-jadi]'); // sedikit meleset dari tombolnya tetap kena
    if (!b || !kini) return;
    e.preventDefault(); // kolomnya bisa berada di dalam label
    kini.value = b.dataset.jadi;
    kini.dispatchEvent(new Event('input', { bubbles: true }));
    navigator.vibrate?.(8);
    kini.focus();
  });
}
/**
 * Bacakan isian yang baru difokus. Dipanggil layar.js untuk setiap isian ber-inputmode="decimal" di menu dan lembar mana pun, jadi
 * kolom angka baru tidak perlu didaftarkan. Hanya satu pembaca yang tampil: melayang di bawah kolomnya, kolom lain tidak bergeser.
 */
export function bacakan(inp) {
  if (document.activeElement !== inp || inp === kini) return;
  if (!el) buat();
  kini = inp;
  inp.parentElement.classList.add('ada-baca');
  inp.parentElement.append(el);
  tulis();
  requestAnimationFrame(() => el.classList.add('tampil'));
}
