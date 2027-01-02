// Isian nama kapal dan perusahaan yang seragam: bisa diketik langsung, dan tombol di kanannya membuka daftar nama yang pernah dipakai
// beserta "Tambah nama baru". Dipakai aplikasi (pasangNama di pilihan.js) dan halaman DraftVision (beta-isian.js), jadi tidak boleh mengimpor lembar.js atau inti.js.
import { I } from './ikon.js';
import { esc } from './util.js';

const rapi = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const sama = (a, b) => a.toLowerCase() === b.toLowerCase();
/** Nama tanpa kembaran (beda huruf besar dihitung sama), urut abjad. */
export function daftarNama(...sumber) {
  const ada = new Map();
  for (const n of sumber.flat()) { const r = typeof n === 'string' ? rapi(n) : ''; if (r && !ada.has(r.toLowerCase())) ada.set(r.toLowerCase(), r); }
  return [...ada.values()].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
}
/**
 * Isi lembarnya. Yang menampilkan menyediakan wadah dan tombol tutupnya.
 * @returns {{ isi: string, pasang: (el: Element, tutup: () => void, pakai: (nama: string) => void) => void }}
 */
export function lembarNama({ nama, nilai = '', maks = 60 }) {
  const kini = rapi(nilai);
  const semua = daftarNama(nama, [kini]);
  return {
    isi: `<div class="cari-tetap"><input class="input search" id="pnCari" type="search" maxlength="${+maks || 60}" autocomplete="off" placeholder="Cari atau ketik nama baru" aria-label="Cari atau ketik nama baru"></div>
      <div class="pl-daftar" id="pnDaftar"></div>`,
    pasang: (el, tutup, pakai) => {
      const cari = el.querySelector('#pnCari'); const daftar = el.querySelector('#pnDaftar');
      let tampil = [];
      const gambar = () => {
        const q = rapi(cari.value);
        tampil = semua.filter((n) => n.toLowerCase().includes(q.toLowerCase()));
        const baru = q && !semua.some((n) => sama(n, q));
        daftar.innerHTML = `${q && !baru ? '' : `<button type="button" class="kt-baris pl-baris pn-baru" data-baru>${I.plus}<span><b>Tambah nama baru</b>${q ? `<small data-tetap>${esc(q)}</small>` : ''}</span></button>`}${tampil.map((n, i) => {
          const ya = !!kini && sama(n, kini);
          return `<button type="button" class="kt-baris pl-baris${ya ? ' dipilih' : ''}" data-i="${i}"${ya ? ' aria-current="true"' : ''}><span><b data-tetap>${esc(n)}</b></span><i class="pl-tanda" aria-hidden="true">${ya ? I.centang : ''}</i></button>`;
        }).join('')}`;
      };
      const ambil = (n) => { tutup(); pakai(n); };
      cari.oninput = gambar;
      cari.onkeydown = (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault(); const q = rapi(cari.value);
        if (q) ambil(semua.find((n) => sama(n, q)) || q);
      };
      daftar.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if ('baru' in b.dataset) { const q = rapi(cari.value); if (q) ambil(q); else cari.focus(); } else ambil(tampil[+b.dataset.i]);
      };
      gambar();
    },
  };
}
/** Beri isian tombol daftar di kanannya. buka({ nilai, maks, pakai }) menampilkan lembarnya. */
export function tombolNama(inp, buka) {
  const w = document.createElement('div'); w.className = 'isi-nama';
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'buka-nama'; b.title = 'Pilih dari daftar'; b.setAttribute('aria-label', 'Pilih dari daftar'); b.innerHTML = I.chevron;
  inp.replaceWith(w); w.append(inp, b);
  b.onclick = () => buka({
    nilai: inp.value, maks: inp.maxLength > 0 ? inp.maxLength : 60,
    pakai: (n) => { inp.value = n; for (const x of ['input', 'change']) inp.dispatchEvent(new Event(x, { bubbles: true })); },
  });
}
