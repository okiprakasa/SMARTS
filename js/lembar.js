// Lembar bawah, pesan singkat, dan pertanyaan sebelum bertindak.
import { tr } from './bahasa.js';
import { esc, fmt, kgm } from './util.js';
import { I } from './ikon.js';
import { $, $$, kurangiGerak, S } from './inti.js';
import { terapkanRemote } from './sambungan.js';

/** Tombol ± di dalam kolom angka yang boleh minus, ditaruh sebelum input-nya. Ketukannya diurus layar.js. */
export const TOMBOL_TANDA = '<button type="button" class="isi-tanda" aria-label="Ubah tanda plus/minus" title="Ubah tanda plus/minus">±</button>';

/**
 * Kotak "Seandainya salah baca" di bawah Rincian Perhitungan: pengaruh salah baca sekecil itu pada hasil. Sengaja terpisah dari tabelnya
 * dan bergaris putus-putus, supaya tidak dikira hasil atau kesalahan yang ditemukan. baris = [[salah apa, berapa hasil berubah, keterangan?]].
 */
export const htmlAndai = (baris) => (baris.length ? `<p class="andai-judul">${I.andai}<span>Seandainya salah baca sedikit</span></p>
  <p class="tiny muted">Bukan kesalahan pada isian Anda. Hanya gambaran seberapa besar pengaruhnya.</p><dl>${baris.map(([l, v, ket]) =>
  `<div><dt>${l}${ket ? `<small>${ket}</small>` : ''}</dt><dd><span>hasil berubah</span> <b data-tetap>± ${esc(v)}</b></dd></div>`).join('')}</dl>` : '');

export function toast(msg, type = '', action) {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  if (type === 'err') el.setAttribute('role', 'alert'); // dibacakan segera, bukan menunggu giliran
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button data-aksi>${esc(action.label)}</button>` : ''}<button class="toast-x" aria-label="Tutup">${I.x}</button>`;
  const tutup = () => { if (el.classList.contains('pergi')) return; el.classList.add('pergi'); setTimeout(() => el.remove(), 220); };
  el.querySelector('.toast-x').onclick = tutup;
  if (action) el.querySelector('[data-aksi]').onclick = () => { tutup(); action.fn(); };
  // pemberitahuan biasa saling menggantikan agar tidak menumpuk; galat dan yang punya tombol tetap tinggal
  $$('#toast-root .toast.biasa').forEach((x) => x.remove());
  if (type !== 'err' && !action) el.classList.add('biasa');
  $('#toast-root').appendChild(el);
  // lama tampil mengikuti panjang teks (±15 huruf per detik); pesan galat & yang punya tombol lebih lama
  setTimeout(tutup, Math.min(12000, Math.max(action ? 8000 : type === 'err' ? 5000 : 2800, 1200 + String(msg).length * 65)));
}

export function sheet({ title, body, foot = '', onMount }) {
  const root = $('#sheet-root');
  const el = document.createElement('div');
  el.className = 'sheet-backdrop';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sheet-grip"></div>
    <div class="sheet-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Tutup">${I.x}</button></div>
    <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
  const asal = document.activeElement;
  const akar = document.documentElement;
  if (!root.children.length) akar.classList.toggle('tahan-gulir', innerWidth > akar.clientWidth); // ada baris gulir: tempatnya ditahan (app.css)
  root.appendChild(el);
  document.body.style.overflow = 'hidden';
  aturInert();
  const close = () => {
    if (!el.isConnected) return;
    lembarPergi(el);
    el.remove();
    aturInert();
    kembaliFokus(asal);
    if (!root.children.length) {
      document.body.style.overflow = '';
      // pembaruan dari server yang tertahan selama lembar terbuka
      if (S.gambarNanti) { S.gambarNanti = false; setTimeout(() => terapkanRemote(), 0); }
    }
  };
  el.addEventListener('mousedown', (e) => { el._down = e.target; });
  el.addEventListener('click', (e) => {
    if ((e.target === el && el._down === el) || e.target.closest('[data-close]')) close();
  });
  onMount?.(el, close);
  // fokus pindah ke lembar (bukan ke isian, agar keyboard HP tidak muncul sendiri), kecuali onMount sudah memilih isiannya
  if (el.isConnected && !el.contains(document.activeElement)) { const s = $('.sheet', el); s.tabIndex = -1; s.focus({ preventScroll: true }); }
  return { el, close };
}

/** Selama lembar terbuka, layar dan lembar di bawahnya tidak bisa difokus keyboard maupun dibaca pembaca layar. */
export function aturInert() {
  const ls = $$('#sheet-root > .sheet-backdrop:not(.tertutup)');
  const kunci = document.body.classList.contains('terkunci');
  $('#app').inert = kunci || ls.length > 0;
  $$('.fab, .resultbar').forEach((x) => { x.inert = kunci || ls.length > 0; });
  if ($('#kunci')) $('#kunci').inert = ls.length > 0;
  ls.forEach((x, i) => { x.inert = i < ls.length - 1; });
}

/** Kembalikan fokus ke tombol pembuka lembar. Isian teks dilewati di layar sentuh: keyboard HP akan muncul lagi. */
function kembaliFokus(asal) {
  if (!asal?.isConnected || asal === document.body) return;
  if (asal.matches('input, textarea') && matchMedia('(pointer: coarse)').matches) return;
  asal.focus({ preventScroll: true });
}

/** Lembar yang ditutup langsung dilepas dari halaman; yang terlihat turun perlahan hanyalah salinannya. */
function lembarPergi(el) {
  if (kurangiGerak.matches || document.hidden || el.classList.contains('tertutup')) return;
  const g = el.cloneNode(true);
  g.classList.add('pergi');
  g.setAttribute('aria-hidden', 'true');
  g.inert = true;
  for (const x of g.querySelectorAll('[id], [name], [for]')) { x.removeAttribute('id'); x.removeAttribute('name'); x.removeAttribute('for'); }
  for (const x of g.querySelectorAll('iframe[src^="https:"]')) x.remove(); // pemutar YouTube tidak dimuat dan berbunyi lagi di salinannya
  document.body.appendChild(g);
  g.querySelector('.sheet-body').scrollTop = el.querySelector('.sheet-body').scrollTop;
  setTimeout(() => g.remove(), 200);
}

/**
 * Tanya sebelum bertindak. Kalimat tanya di awal msg tampil besar, sisanya keterangan di bawahnya.
 * objek = [judul, keterangan, tetap] benda yang dikenai (mis. nomor BA); tetap = isian pengguna, jangan diterjemahkan. akibat = [[jenis, teks]]: 'bahaya' | 'info' | 'aman';
 * lain = tulisan tombol kiri pengganti Batal; ditekan menghasilkan 'lain' (menutup lembar tetap false).
 * teksnya HTML dari kode (bukan isian pengguna), agar statusnya bisa ditebalkan dan ikut berwarna.
 */
export function confirmBox(msg, { ok = 'Ya', batal = 'Batal', danger = false, title = 'Konfirmasi', objek = null, akibat = [], ikon = '', lain = '' } = {}) {
  const teks = tr(msg);
  const kalimat = teks.split(/(?<=[.?!])\s+(?=[\p{Lu}])|(?<=[。？！])/u);
  const t = Math.max(0, kalimat.findIndex((x) => /[?？]$/.test(x)));
  const tanya = kalimat[t].trim();
  const ket = kalimat.filter((x, i) => i !== t).join(' ');
  const IK_AKIBAT = { bahaya: I.x, info: I.info, aman: I.centang };
  return new Promise((res) => {
    let done = false;
    const { close } = sheet({
      title,
      body: `<div class="tanya${danger ? ' bahaya' : ''}"><i class="tanya-ik" aria-hidden="true">${ikon || (danger ? I.warn : I.help)}</i>
        <p class="tanya-inti" data-tetap>${esc(tanya)}</p>
        ${objek ? `<div class="tanya-objek"${objek[2] ? ' data-tetap' : ''}><b>${esc(objek[0])}</b>${objek[1] ? `<span>${esc(objek[1])}</span>` : ''}</div>` : ''}
        ${ket ? `<p class="tanya-ket" data-tetap>${esc(ket)}</p>` : ''}
        ${akibat.length ? `<ul class="tanya-akibat">${akibat.map(([j, t]) => `<li class="${j}"><i aria-hidden="true">${IK_AKIBAT[j]}</i><span>${t}</span></li>`).join('')}</ul>` : ''}</div>`,
      foot: `<button class="btn ghost" ${lain ? 'data-lain' : 'data-close'}>${esc(lain || batal)}</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${esc(ok)}</button>`,
      onMount: (el, cl) => {
        el.querySelector('[data-ok]').onclick = () => { done = true; cl(); res(true); };
        el.querySelector('[data-lain]')?.addEventListener('click', () => { done = true; cl(); res('lain'); });
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); if (!done) res(false); } });
        obs.observe($('#sheet-root'), { childList: true });
      },
    });
    void close;
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const last = $('#sheet-root').lastElementChild;
    if (last && !last.classList.contains('tertutup')) last.querySelector('[data-close]')?.click();
  }
});

/** Satu bentuk sakelar untuk semua lembar dan Setelan: ikon, judul & penjelasan di kiri, sakelar di kanan. ikon boleh kosong. */
export const saklar = (id, ikon, judul, ket, nyala, kelas = '') => `<label class="switch saklar${kelas}">${ikon ? `<i>${I[ikon]}</i>` : ''}<span
  class="sk-isi"><b>${judul}</b>${ket ? `<small>${ket}</small>` : ''}</span>
  <input type="checkbox" role="switch" id="${id}"${nyala ? ' checked' : ''}><span class="track"></span></label>`;

export const opt = (v, label, sel) => `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(label)}</option>`;

/** Hasil dalam dua baris: MT di atas, KGM di bawah. */
export const duaBaris = (mt) => `<b class="mtkgm"><span>${fmt(mt, 3)} MT</span><span>${kgm(mt)} KGM</span></b>`;

// Cek Kode Dokumen, Kebijakan Privasi, dan DraftVision dibuka dalam bingkai di atas aplikasi: Kembali menutupnya tanpa memuat ulang aplikasi.
const LAPIS = { 'lihat.html': 'Verifikasi Dokumen', 'privasi.html': 'Kebijakan Privasi', 'draftvision.html': 'DraftVision' };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="lihat.html"], a[href^="privasi.html"], a[href^="draftvision.html"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') return;
  e.preventDefault();
  bukaLihat(a.getAttribute('href'));
});

/** Sesudah bingkainya ditutup, document menerima 'smarts:lapisTutup' (daftar Draft Video menyegarkan isinya). */
export function bukaLihat(href) {
  const el = document.createElement('div');
  el.className = 'sheet-backdrop lihat-lapis';
  el.innerHTML = `<button type="button" data-close hidden></button><iframe title="${LAPIS[href.split(/[?#]/)[0]]}" src="${esc(href)}"></iframe>`;
  const tutup = () => {
    if (!el.isConnected) return;
    el.remove();
    removeEventListener('message', pesan);
    if (!$('#sheet-root').children.length) document.body.style.overflow = '';
    document.dispatchEvent(new Event('smarts:lapisTutup'));
  };
  const pesan = (e) => { if (e.origin !== location.origin || e.source !== $('iframe', el).contentWindow) return;
    if (e.data === 'smarts:tutupLihat') tutup();
    if (e.data === 'smarts:keDraftVideo') { tutup(); document.dispatchEvent(new Event('smarts:keDraftVideo')); } // tombol Bacaan tersimpan di DraftVision (layar.js)
  };
  // Kembali HP: Laporan Hitung yang dibuka dari Laporan BA kembali ke BA itu dulu (lihat.js)
  $('[data-close]', el).onclick = () => { let mundur = false; try { mundur = $('iframe', el).contentWindow.smartsMundur?.(); } catch { /* halaman belum siap */ } if (!mundur) tutup(); };
  addEventListener('message', pesan);
  $('#sheet-root').appendChild(el);
  document.body.style.overflow = 'hidden';
  $('iframe', el).focus();
}

document.addEventListener('click', (e) => {
  const id = e.target.closest('[data-ist]')?.dataset.ist;
  if (!id) return;
  import('./istilah.js').then((m) => m.bukaIstilah(id, { sheet, toast, salin: salinTeks, ikon: I.copy }))
    .catch((x) => { console.warn('istilah', x); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); });
});

/** Salin teks ke clipboard; cadangan execCommand untuk browser lama / browser di dalam aplikasi. */
export async function salinTeks(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { /* coba cara lama */ }
  const ta = document.createElement('textarea');
  ta.value = teks; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, teks.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

/** Catatan kecil di Kalkulator & Panduan: kemungkinan keliru dan jalan melaporkannya. */
export const htmlCatatanKeliru = (awal) => `<p class="catatan-keliru">${I.info}<span><span>${awal}</span> <span>Menemukan rumus, pembulatan, atau penjelasan yang salah?</span>
  <button type="button" class="link-btn" id="btnLaporKeliru">Laporkan</button></span></p>`;

export const pesanLembar = (wadah) => (t, jenis = 'err') => {
  wadah.innerHTML = t ? `<div class="j-0-0-12 alert ${jenis}">${/err|warn/.test(jenis) ? I.warn : I.info}<span>${t}</span></div>` : '';
  if (t) wadah.scrollIntoView({ block: 'nearest' });
};

/** Lembar yang menghasilkan true/false: isi(el, selesai) memanggil selesai() bila berhasil; ditutup = false. */
export function lembarTanya(opsi, isi) {
  return new Promise((res) => {
    let ok = false;
    sheet({
      ...opsi,
      onMount: (el, close) => {
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); res(ok); } });
        obs.observe($('#sheet-root'), { childList: true });
        isi(el, () => { if (el.isConnected) { ok = true; close(); } });
      },
    });
  });
}
