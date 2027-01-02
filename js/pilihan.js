// Pilihan di formulir: daftar kantor, cuaca, zona waktu, dan pengganti menu pilihan (select) bawaan browser.
import { htmlAbjad, pasangAbjad } from './abjad.js';
import { namaUnit } from './seed.js';
import { esc } from './util.js';
import { I } from './ikon.js';
import { $, $$, byId, S } from './inti.js';
import { sheet } from './lembar.js';
import { lembarNama, tombolNama } from './pilih-nama.js';

/**
 * Satu pola untuk semua unit: nama daerah dulu, baru jenis kantornya. "Banjarmasin · KPPBC Madya", "Aceh · Kanwil",
 * "Medan · BLBC", "Gresik · Lab BC (Satpel BLBC Surabaya)", "Sorong · PSO", "Jakarta · Direktorat Audit …".
 * Hanya tampilan; kop PDF tetap memakai nama resmi (k.kantor).
 */
export const labelKantor = (k) => (k ? namaUnit(k) : '-');

/** Cuaca saat sounding (opsional): memengaruhi pembacaan, mis. angin & hujan membuat permukaan cairan bergelombang. */
const CUACA = ['Cerah', 'Berawan', 'Mendung', 'Hujan'];
export const MAKS_CATATAN = 200;

export const segCuaca = (nilai) => `<div class="seg zona" role="radiogroup" aria-label="Cuaca">${CUACA
  .map((z) => `<label><input type="radio" name="cuaca" value="${z}" ${z === nilai ? 'checked' : ''}><span>${z}</span></label>`).join('')}</div>`;

/** Pilihan zona waktu sebagai tombol sebaris (radio), terbaca oleh ambilForm. */
export const segZona = (name, nilai) => `<div class="seg zona" role="radiogroup"
  aria-label="Zona waktu">${['WIB', 'WITA', 'WIT'].concat(nilai && !['WIB', 'WITA', 'WIT'].includes(nilai) ? [nilai] : [])
  .map((z) => `<label><input type="radio" name="${name}" value="${esc(z)}" ${z === nilai ? 'checked' : ''}><span>${esc(z)}</span></label>`).join('')}</div>`;

/** Kolom kantor: tombol yang membuka daftar berabjad dengan pencarian; nilainya di input tersembunyi (terbaca ambilForm). */
export const htmlPilihKantor = (sel) => {
  const k = byId(S.kantor, sel);
  return `<input type="hidden" name="kantorId" value="${k ? esc(k.id) : ''}"><button type="button" class="input pilih-kantor${k ? '' : ' kosong'}"
    data-kantor>${I.gedung}<span>${k ? esc(labelKantor(k)) : 'Pilih kantor Anda'}</span>${I.chevron}</button>`;
};

function bukaPilihKantor(tombol) {
  const nilai = tombol.parentElement.querySelector('input[name="kantorId"]');
  const semua = S.kantor.map((k) => { const [daerah, ...jenis] = labelKantor(k).split(' · '); return { k, daerah, jenis: jenis.join(' · ') }; })
    .sort((a, b) => a.daerah.localeCompare(b.daerah, 'id', { sensitivity: 'base' }) || a.jenis.localeCompare(b.jenis, 'id'));
  const baris = ({ k, daerah, jenis }) =>
    `<button type="button" class="kt-baris${k.id === nilai.value ? ' dipilih' : ''}"
      data-id="${esc(k.id)}"><span><b>${esc(daerah)}</b><small>${esc(jenis)}</small></span>${k.id === nilai.value ? I.check : ''}</button>`;
  sheet({
    title: 'Pilih Kantor',
    body: '<div class="cari-tetap"><input class="input search" id="qKt" type="search" data-sorot="#ktIsi" autocomplete="off" placeholder="Cari kota, KPPBC, Kanwil, BLBC…"></div><div id="ktIsi"></div>',
    onMount: (el, close) => {
      el.classList.add('sheet-kantor');
      const isi = $('#ktIsi', el);
      const tulis = (q) => {
        const kata = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const cocok = semua.filter((x) => {
          const t = `${x.daerah} ${x.jenis} ${x.k.kantor} ${x.k.kanwil} ${x.k.lokasiBa || ''} ${x.k.kodeUnit || ''}`.toLowerCase();
          return kata.every((w) => t.includes(w));
        });
        // nama daerah yang diawali kata pencarian tampil lebih dulu
        if (kata.length) cocok.sort((a, b) => b.daerah.toLowerCase().startsWith(kata[0]) - a.daerah.toLowerCase().startsWith(kata[0]));
        isi.innerHTML = !cocok.length ? '<div class="empty"><p>Tidak ada hasil pencarian.</p></div>'
          : kata.length ? `<div class="abj-baris" data-tetap>${cocok.map(baris).join('')}</div>` : htmlAbjad(cocok, (x) => x.daerah, baris);
        if (!kata.length) pasangAbjad(isi);
      };
      tulis('');
      $('#qKt', el).oninput = (e) => { tulis(e.target.value); $('.sheet-body', el).scrollTop = 0; };
      requestAnimationFrame(() => $('.dipilih', isi)?.scrollIntoView({ block: 'center' }));
      isi.addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]');
        if (!b) return;
        nilai.value = b.dataset.id;
        $('span', tombol).textContent = labelKantor(byId(S.kantor, b.dataset.id));
        tombol.classList.remove('kosong');
        for (const t of ['input', 'change']) nilai.dispatchEvent(new Event(t, { bubbles: true })); // draf ikut tersimpan
        close();
      });
    },
  });
}

document.addEventListener('click', (e) => { const b = e.target.closest('[data-kantor]'); if (b) bukaPilihKantor(b); });

// Daftar pilihan bawaan HP diganti lembar pilihan seperti Pilih Kantor: baris besar, tanda terpilih, dan kolom cari
// bila pilihannya banyak. <select> aslinya tetap ada (nilai, form, dan event change tidak berubah).
const pilihAsli = (sel) => sel.multiple || sel.size > 1 || sel.disabled || !!sel.closest('[data-pilih-asli]');

function judulPilihan(sel) {
  const f = sel.closest('.field');
  const l = (sel.id && $(`label[for="${CSS.escape(sel.id)}"]`)) || f?.querySelector(':scope > label, :scope > .label');
  return (l?.textContent || sel.getAttribute('aria-label') || 'Pilih').replace(/\s*\*\s*$/, '').trim();
}

function bukaPilihan(sel) {
  if ($('#sheet-root .sheet-pilih')) return;
  const opsi = [...sel.options];
  const kosong = (o) => o.value === '' || /^—.*—$/.test(o.text.trim());
  const baris = (o) => {
    const i = opsi.indexOf(o);
    const dipilih = i === sel.selectedIndex;
    const m = /^(.*?)\s*(\([^()]*\))$/.exec(o.text.trim()); // keterangan dalam kurung jadi baris kecil
    const utama = m && o.disabled ? m[1] : o.text.trim();
    return `<button type="button" class="kt-baris pl-baris${dipilih ? ' dipilih' : ''}${kosong(o) ? ' pl-kosong' : ''}" data-i="${i}"${o.disabled ? ' disabled' : ''}
      role="option" aria-selected="${dipilih}"><span><b>${esc(utama)}</b>${m && o.disabled ? `<small>${esc(m[2].slice(1, -1))}</small>` : ''}</span><i class="pl-tanda"
        aria-hidden="true">${dipilih ? I.centang : ''}</i></button>`;
  };
  const grup = (daftar) => daftar.map((x) => (x.tagName === 'OPTGROUP'
    ? `<div class="pl-grup">${esc(x.label)}</div>${[...x.children].map(baris).join('')}` : baris(x))).join('');
  const anak = [...sel.children];
  const banyak = opsi.length > 9;
  sheet({
    title: judulPilihan(sel),
    body: `${banyak
      ? '<div class="cari-tetap"><input class="input search" id="qPilih" type="search" data-sorot=".pl-daftar" autocomplete="off" placeholder="Cari…"></div>'
      : ''}<div class="pl-daftar" role="listbox">${grup(anak)}</div>`,
    onMount: (el, close) => {
      el.classList.add('sheet-pilih');
      const isi = $('.pl-daftar', el);
      if (banyak) {
        $('#qPilih', el).oninput = (e) => {
          const kata = e.target.value.trim().toLowerCase();
          $$('.pl-baris', isi).forEach((b) => { b.hidden = !!kata && !b.textContent.toLowerCase().includes(kata); });
          $$('.pl-grup', isi).forEach((g) => {
            let n = g.nextElementSibling;
            let ada = false;
            while (n && !n.classList.contains('pl-grup')) { if (!n.hidden) ada = true; n = n.nextElementSibling; }
            g.hidden = !ada;
          });
        };
      }
      requestAnimationFrame(() => $('.dipilih', isi)?.scrollIntoView({ block: 'center' }));
      isi.addEventListener('click', (e) => {
        const b = e.target.closest('[data-i]');
        if (!b || b.disabled) return;
        const i = +b.dataset.i;
        close();
        if (i === sel.selectedIndex) return;
        sel.selectedIndex = i;
        for (const t of ['input', 'change']) sel.dispatchEvent(new Event(t, { bubbles: true }));
      });
    },
  });
}

/** Isian nama (kapal, perusahaan): bisa diketik, atau dipilih dari daftar lewat tombol di kanannya. */
export function pasangNama(inp, judul, nama) {
  tombolNama(inp, ({ nilai, maks, pakai }) => {
    const k = lembarNama({ nama, nilai, maks });
    sheet({ title: judul, body: k.isi, onMount: (el, close) => { el.classList.add('sheet-pilih'); k.pasang(el, close, pakai); } });
  });
}

let sentuhPilih = null;

document.addEventListener('touchstart', (e) => {
  const s = e.target.closest?.('select');
  const t = e.touches[0];
  sentuhPilih = s && !pilihAsli(s) && e.touches.length === 1 ? { s, x: t.clientX, y: t.clientY } : null;
}, { capture: true, passive: true });

document.addEventListener('touchend', (e) => {
  const g = sentuhPilih;
  sentuhPilih = null;
  if (!g) return;
  const t = e.changedTouches[0];
  if (Math.hypot(t.clientX - g.x, t.clientY - g.y) > 10 || e.target.closest?.('select') !== g.s) return; // menggulir, bukan mengetuk
  e.preventDefault(); // daftar bawaan HP tidak terbuka
  g.s.focus({ preventScroll: true });
  g.s.dispatchEvent(new Event('pointerdown', { bubbles: true })); // mis. pramuat bahasa
  bukaPilihan(g.s);
}, { capture: true, passive: false });

document.addEventListener('mousedown', (e) => {
  const s = e.target.closest?.('select');
  if (!s || pilihAsli(s) || e.button !== 0) return;
  e.preventDefault();
  s.focus({ preventScroll: true });
  bukaPilihan(s);
}, true);

document.addEventListener('keydown', (e) => {
  const s = e.target;
  if (s.tagName !== 'SELECT' || pilihAsli(s)) return;
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'F4' || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); bukaPilihan(s); }
}, true);
