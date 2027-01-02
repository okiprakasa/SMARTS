// Isian tanggal dan waktu: di layar berupa tombol bergaya SMARTS yang membuka kalender sendiri (bukaWaktu di fitur-kalender.js),
// bukan pemilih bawaan perangkat yang tampilannya berbeda-beda. Nilainya tetap di input aslinya (YYYY-MM-DD atau YYYY-MM-DDTHH:mm),
// jadi form, draf, dan pemeriksaannya tidak berubah. Form baru cukup menulis <input class="input" type="date"> seperti biasa.
import { bahasa } from './bahasa.js';
import { I } from './ikon.js';
import { toast } from './lembar.js';
import { fitur } from './muat.js';
import { esc, parseLocal } from './util.js';

const LOKAL = { en: 'en-GB', zh: 'zh-CN' };
/** Tanggal YYYY-MM-DD menurut bahasa layar. Tengah hari UTC, supaya tidak bergeser karena zona waktu perangkat. */
export const tulisTgl = (t, bentuk) => new Date(`${t}T12:00:00Z`).toLocaleDateString(LOKAL[bahasa()] || 'id-ID', { ...bentuk, timeZone: 'UTC' });
/** "Sab, 2 Januari 2027 · 09.40"; jamnya hanya bila ada di nilainya. */
export function teksWaktu(v) {
  const p = parseLocal(v);
  if (!p) return '';
  const tgl = tulisTgl(v.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  return v.includes('T') ? `${tgl} · ${p.hh}${bahasa() === 'id' ? '.' : ':'}${p.mi}` : tgl;
}

const asli = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
let nomor = 0;
function pasang(inp) {
  const jam = inp.type !== 'date';
  const label = inp.closest('.field')?.querySelector('label');
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'input pilih-waktu'; b.id = `waktu-${++nomor}`;
  const tulis = () => {
    const t = teksWaktu(inp.value);
    b.innerHTML = `${t ? `<span data-tetap>${esc(t)}</span>` : `<span class="kosong">${jam ? 'Pilih tanggal dan jam' : 'Pilih tanggal'}</span>`}${I.kalender}`;
  };
  // kode form menulis langsung ke .value ("Pakai waktu sekarang"), yang tidak memicu kejadian apa pun: tombolnya ikut ditulis ulang di sini
  Object.defineProperty(inp, 'value', { configurable: true, get() { return asli.get.call(this); }, set(v) { asli.set.call(this, v); tulis(); } });
  for (const x of ['input', 'change']) inp.addEventListener(x, tulis);
  inp.addEventListener('focus', () => b.focus());
  inp.classList.add('waktu-asli'); inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
  if (label) { label.id ||= `${b.id}-label`; label.htmlFor = b.id; b.setAttribute('aria-labelledby', `${label.id} ${b.id}`); }
  let buka = false;
  b.onclick = async () => {
    if (buka) return;
    buka = true;
    try {
      (await fitur('kalender')).bukaWaktu({
        nilai: inp.value, jam,
        pakai: (v) => { inp.value = v; for (const x of ['input', 'change']) inp.dispatchEvent(new Event(x, { bubbles: true })); },
      });
    } catch (e) { console.error('kalender', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); }
    buka = false;
  };
  tulis();
  inp.after(b);
}
/** Dipanggil layar.js setiap isi layar berganti. */
export function sambungWaktu() {
  document.querySelectorAll('input.input:is([type="date"], [type="datetime-local"]):not(.waktu-asli)').forEach(pasang);
}
