// Kalender satu tanggal dengan jam, tombol isian waktunya, dan pembantu tanggalnya. Dipakai aplikasi (waktu.js, fitur-kalender.js)
// dan halaman DraftVision (beta-isian.js), jadi tidak boleh mengimpor lembar.js atau inti.js.
import { bahasa } from './bahasa.js';
import { I } from './ikon.js';
import { esc, nowLocalIso, parseLocal, todayIso } from './util.js';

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


/** Tengah hari UTC, supaya menambah hari atau bulan tidak bergeser karena zona waktu perangkat. */
const hari = (iso) => new Date(`${iso}T12:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
export const tambahHari = (t, n) => { const d = hari(t); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const tambahBulan = (bln, n) => { const d = hari(`${bln}-01`); d.setUTCMonth(d.getUTCMonth() + n); return iso(d).slice(0, 7); };

const PANAH = { '-1': 'M15 6l-6 6 6 6', 1: 'M9 6l6 6-6 6' };
const tombolBln = (n, label, mati = false) => `<button type="button" class="icon-btn" data-bln="${n}" aria-label="${label}"${mati ? ' disabled' : ''}><svg viewBox="0 0 24 24"><path d="${PANAH[n]}"/></svg></button>`;
/** Satu bulan: judul dengan tombol pindah, nama hari, dan tanggalnya. sel(t) = tombol satu tanggal; habis = tidak bisa maju lagi. */
export function htmlBulan(bln, sel, habis = false) {
  const awal = `${bln}-01`;
  const geser = (hari(awal).getUTCDay() + 6) % 7; // minggu dimulai hari Senin
  return `<div class="kal-bln">${tombolBln(-1, 'Bulan sebelumnya')}
        <b data-tetap aria-live="polite">${esc(tulisTgl(awal, { month: 'long', year: 'numeric' }))}</b>
        ${tombolBln(1, 'Bulan berikutnya', habis)}</div>
      <div class="kal-hari" data-tetap aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<span>${esc(tulisTgl(`2024-01-0${i + 1}`, { weekday: 'short' }))}</span>`).join('')}</div>
      <div class="kal-tgl" data-tetap>${'<s></s>'.repeat(geser)}${tglSebulan(bln).map(sel).join('')}</div>`;
}
export const tglSebulan = (bln) => Array.from({ length: +tambahHari(`${tambahBulan(bln, 1)}-01`, -1).slice(8) }, (_, i) => tambahHari(`${bln}-01`, i));
export const namaTgl = (t) => esc(tulisTgl(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
/** Panah di keyboard laptop: pindah hari atau minggu, melewati batas bulan. */
export const panahTgl = (e) => {
  const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (!n || !e.target.dataset?.tgl) return '';
  e.preventDefault();
  return tambahHari(e.target.dataset.tgl, n);
};


/**
 * Satu tanggal, dengan jam dan menit bila jam = true.
 * @param {object} o
 * @param {string} o.nilai  nilai sekarang, YYYY-MM-DD atau YYYY-MM-DDTHH:mm ('' = belum diisi: dimulai dari sekarang)
 * @returns {{ judul: string, isi: string, pasang: (el: Element, tutup: () => void, pakai: (nilai: string) => void) => void }}
 *   isi lembarnya; yang menampilkan (lembar SMARTS atau dialog DraftVision) menyediakan tombol #kalPakai.
 */
export function lembarWaktu({ nilai, jam }) {
  const $ = (q, el) => el.querySelector(q);
  const mulai = parseLocal(nilai) ? nilai : nowLocalIso();
  let tgl = mulai.slice(0, 10); let bln = tgl.slice(0, 7);
  const kini = todayIso();
  const angka = (id, label, maks, v) => `<div class="kal-angka"><label for="kal-${id}">${label}</label><div>
    <button type="button" data-geser="-1" aria-label="${label} dikurangi">−</button><input class="input num" id="kal-${id}" data-maks="${maks}"
      inputmode="numeric" maxlength="2" autocomplete="off" value="${v}"><button type="button" data-geser="1" aria-label="${label} ditambah">+</button></div></div>`;
  const sel = (t) => `<button type="button" class="${[t === tgl && 'ujung', t === kini && 'kini'].filter(Boolean).join(' ')}" data-tgl="${t}"
    tabindex="${t === tgl || (!tgl.startsWith(bln) && t.endsWith('-01')) ? 0 : -1}" aria-pressed="${t === tgl}"${t === kini ? ' aria-current="date"' : ''} aria-label="${namaTgl(t)}"><span>${+t.slice(8)}</span></button>`;
  const p = parseLocal(mulai);
  return {
    judul: jam ? 'Pilih Tanggal dan Jam' : 'Pilih Satu Tanggal',
    isi: `<div class="kal kal-satu"><div class="kal-pilihan"><b data-tetap aria-live="polite"></b><button type="button" class="btn sm secondary" id="kalKini">${jam ? 'Sekarang' : 'Hari ini'}</button></div>
      <div id="kalBulan"></div>${jam ? `<div class="kal-jam">${angka('jam', 'Jam', 23, p.hh)}<i aria-hidden="true">:</i>${angka('menit', 'Menit', 59, p.mi)}</div>
      <p class="kal-salah" id="kalSalah" role="alert"></p>` : ''}</div>`,
    pasang: (el, tutup, pakai) => {
      const isian = jam ? ['jam', 'menit'].map((x) => $(`#kal-${x}`, el)) : [];
      const sah = (x) => /^\d{1,2}$/.test(x.value) && +x.value <= +x.dataset.maks;
      const dua = (v) => String(v).padStart(2, '0');
      const hasil = () => (jam ? `${tgl}T${isian.map((x) => dua(x.value)).join(':')}` : tgl);
      const ringkas = () => {
        const ok = isian.every(sah);
        for (const x of isian) x.classList.toggle('invalid', !sah(x));
        $('.kal-pilihan b', el).textContent = teksWaktu(ok ? hasil() : tgl).replace(' · ', '\n');
        if (jam) $('#kalSalah', el).textContent = ok ? '' : 'Jam diisi 0 sampai 23, menit 0 sampai 59.';
        $('#kalPakai', el).disabled = !ok;
      };
      /** cari = pemilih tombol yang difokus lagi, karena bulannya digambar ulang. */
      const gambar = (cari = '') => { $('#kalBulan', el).innerHTML = htmlBulan(bln, sel); ringkas(); if (cari) $(cari, el)?.focus({ preventScroll: true }); };
      const pilih = (t) => { tgl = t; bln = t.slice(0, 7); gambar(`[data-tgl="${t}"]`); };
      $('.kal', el).onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.tgl) pilih(b.dataset.tgl);
        else if (b.dataset.bln) { bln = tambahBulan(bln, +b.dataset.bln); gambar(`[data-bln="${b.dataset.bln}"]`); }
        else if (b.dataset.geser) { // menit melompat ke kelipatan lima; menit yang tepat bisa diketik
          const x = b.parentElement.querySelector('input'); const n = +b.dataset.geser; const maks = +x.dataset.maks; const v = sah(x) ? +x.value : 0;
          const baru = maks === 23 ? v + n : n > 0 ? Math.floor(v / 5) * 5 + 5 : Math.ceil(v / 5) * 5 - 5;
          x.value = dua((baru + maks + 1) % (maks + 1)); ringkas();
        } else if (b.id === 'kalKini') {
          const k = nowLocalIso();
          isian.forEach((x, i) => { x.value = k.slice(11 + i * 3, 13 + i * 3); });
          tgl = k.slice(0, 10); bln = tgl.slice(0, 7); gambar();
        }
      };
      $('.kal', el).onkeydown = (e) => { const t = panahTgl(e); if (t) pilih(t); };
      for (const x of isian) {
        x.onfocus = () => x.select();
        x.oninput = () => { x.value = x.value.replace(/\D/g, ''); ringkas(); };
        x.onblur = () => { if (sah(x)) x.value = dua(x.value); };
      }
      $('#kalPakai', el).onclick = () => { const v = hasil(); tutup(); pakai(v); };
      gambar();
    },
  };
}

const asli = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
let nomor = 0;
/** Ganti tampilan satu input waktu dengan tombol. buka({ nilai, jam, pakai }) menampilkan kalendernya. */
export function tombolWaktu(inp, buka) {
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
  let sedang = false;
  b.onclick = async () => {
    if (sedang) return;
    sedang = true;
    try {
      await buka({
        nilai: inp.value, jam,
        pakai: (v) => { inp.value = v; for (const x of ['input', 'change']) inp.dispatchEvent(new Event(x, { bubbles: true })); },
      });
    } finally { sedang = false; }
  };
  tulis();
  inp.after(b);
}
