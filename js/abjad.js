// Daftar panjang yang dikelompokkan per huruf, dengan bilah A–Z di kanan (ketuk atau geser untuk melompat).
// Dipakai Istilah (menggulir halaman) dan pemilih kantor (menggulir lembar).
import { esc } from './util.js';

const huruf = (s) => { const c = String(s).trim().charAt(0).toUpperCase(); return c >= 'A' && c <= 'Z' ? c : '#'; };

/** daftar sudah urut abjad. nama(x) = teks penentu hurufnya; baris(x) = HTML satu baris. */
export function htmlAbjad(daftar, nama, baris) {
  const kel = new Map();
  for (const x of daftar) { const h = huruf(nama(x)); if (!kel.has(h)) kel.set(h, []); kel.get(h).push(x); }
  const ada = [...kel.keys()];
  return `<div class="abj" data-tetap><div class="abj-isi">${ada.map((h) => `<section class="abj-kel" data-kel="${h}"><h4>${h}</h4><div class="abj-baris">${kel.get(h).map(baris).join('')}</div></section>`).join('')}</div>
    ${ada.length > 3 ? `<nav class="abj-rel" aria-label="Lompat ke abjad">${ada.map((h) => `<button type="button" data-h="${esc(h)}" aria-label="${esc(h)}"><span>${esc(h)}</span></button>`).join('')}</nav>` : ''}</div>`;
}

/** Pasang setelah htmlAbjad digambar. Panggil ulang setiap kali daftarnya digambar ulang. */
export function pasangAbjad(wadah) {
  const rel = wadah.querySelector('.abj-rel');
  if (!rel) return;
  const kel = [...wadah.querySelectorAll('.abj-kel')];
  const tandai = (h) => rel.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.h === h));
  let kini = '';
  const lompat = (h) => {
    if (!h || h === kini) return;
    kini = h;
    tandai(h);
    navigator.vibrate?.(5);
    kel.find((k) => k.dataset.kel === h)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  // geser jari di sepanjang bilah: huruf di bawah jari langsung dituju
  let geser = false;
  const dariTitik = (e) => {
    const r = rel.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, e.clientY)?.closest('.abj-rel button')?.dataset.h;
  };
  rel.addEventListener('pointerdown', (e) => { geser = true; kini = ''; rel.setPointerCapture(e.pointerId); rel.classList.add('geser'); lompat(dariTitik(e)); e.preventDefault(); });
  rel.addEventListener('pointermove', (e) => { if (geser) lompat(dariTitik(e)); });
  const lepas = () => { geser = false; rel.classList.remove('geser'); };
  rel.addEventListener('pointerup', lepas);
  rel.addEventListener('pointercancel', lepas);
  rel.addEventListener('click', (e) => { if (e.detail === 0) { kini = ''; lompat(e.target.closest('button')?.dataset.h); } }); // papan ketik & pembaca layar

  // huruf yang sedang terlihat ikut ditandai saat digulir
  const ikuti = () => {
    if (!rel.isConnected) { document.removeEventListener('scroll', ikuti, true); return; }
    if (geser) return;
    const batas = rel.getBoundingClientRect().top + 12;
    let h = kel[0].dataset.kel;
    for (const k of kel) if (k.getBoundingClientRect().top <= batas) h = k.dataset.kel; else break;
    tandai(h);
  };
  document.addEventListener('scroll', ikuti, { capture: true, passive: true });
  ikuti();
}
