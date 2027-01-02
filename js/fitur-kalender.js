// Kalender. bukaKalender: rentang tanggal dalam satu lembar, dengan titik di tanggal yang ada datanya (saringan Laporan dan Ekspor ke Excel).
// bukaWaktu: satu tanggal, dengan atau tanpa jam, untuk semua isian waktu di form (Waktu Sounding, Tanggal BA; dipasang waktu.js).
import { I } from './ikon.js';
import { $, $$ } from './inti.js';
import { sheet } from './lembar.js';
import { esc, nowLocalIso, parseLocal, todayIso } from './util.js';
import { teksWaktu, tulisTgl as tulis } from './waktu.js';

/** Tengah hari UTC, supaya menambah hari atau bulan tidak bergeser karena zona waktu perangkat. */
const hari = (iso) => new Date(`${iso}T12:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const tambahHari = (t, n) => { const d = hari(t); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const tambahBulan = (bln, n) => { const d = hari(`${bln}-01`); d.setUTCMonth(d.getUTCMonth() + n); return iso(d).slice(0, 7); };

const PANAH = { '-1': 'M15 6l-6 6 6 6', 1: 'M9 6l6 6-6 6' };
const tombolBln = (n, label, mati = false) => `<button type="button" class="icon-btn" data-bln="${n}" aria-label="${label}"${mati ? ' disabled' : ''}><svg viewBox="0 0 24 24"><path d="${PANAH[n]}"/></svg></button>`;
/** Satu bulan: judul dengan tombol pindah, nama hari, dan tanggalnya. sel(t) = tombol satu tanggal; habis = tidak bisa maju lagi. */
function htmlBulan(bln, sel, habis = false) {
  const awal = `${bln}-01`;
  const geser = (hari(awal).getUTCDay() + 6) % 7; // minggu dimulai hari Senin
  return `<div class="kal-bln">${tombolBln(-1, 'Bulan sebelumnya')}
        <b data-tetap aria-live="polite">${esc(tulis(awal, { month: 'long', year: 'numeric' }))}</b>
        ${tombolBln(1, 'Bulan berikutnya', habis)}</div>
      <div class="kal-hari" data-tetap aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<span>${esc(tulis(`2024-01-0${i + 1}`, { weekday: 'short' }))}</span>`).join('')}</div>
      <div class="kal-tgl" data-tetap>${'<s></s>'.repeat(geser)}${tglSebulan(bln).map(sel).join('')}</div>`;
}
const tglSebulan = (bln) => Array.from({ length: +tambahHari(`${tambahBulan(bln, 1)}-01`, -1).slice(8) }, (_, i) => tambahHari(`${bln}-01`, i));
const namaTgl = (t) => esc(tulis(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
/** Panah di keyboard laptop: pindah hari atau minggu, melewati batas bulan. */
const panahTgl = (e) => {
  const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (!n || !e.target.dataset?.tgl) return '';
  e.preventDefault();
  return tambahHari(e.target.dataset.tgl, n);
};

/**
 * Pilihan sesudah satu tanggal diketuk. ubah = kotak yang sedang diganti ('dari' | 'sampai' | '').
 * Tanpa kotak yang dipilih: ketukan pertama memulai rentang baru, ketukan kedua menutupnya (urutannya boleh terbalik).
 */
export function pilihTgl({ dari, sampai, ubah }, t) {
  if (ubah === 'dari' && sampai && t <= sampai) return { dari: t, sampai, ubah: '' };
  if (ubah === 'sampai' && dari) return t < dari ? { dari: t, sampai: sampai ? '' : dari, ubah: sampai ? 'sampai' : '' } : { dari, sampai: t, ubah: '' };
  return { dari: t, sampai: '', ubah: 'sampai' };
}

/**
 * @param {object} o
 * @param {string} o.dari, o.sampai   rentang yang sedang dipakai ('' = belum ada)
 * @param {string[]} o.tanggal        tanggal semua data yang bisa tampil (boleh berisi jam)
 * @param {(n: number) => string} o.tombol  tulisan tombol utama untuk n data (0 = belum memilih)
 * @param {(dari: string, sampai: string) => void} o.pakai
 * @param {() => void} [o.hapus]      ada bila rentangnya sedang dipakai: tombol kiri menjadi Hapus
 */
export function bukaKalender({ dari, sampai, tanggal, tombol, pakai, hapus }) {
  const jumlah = new Map();
  for (const x of tanggal) { const t = String(x || '').slice(0, 10); if (/^\d{4}-\d\d-\d\d$/.test(t)) jumlah.set(t, (jumlah.get(t) || 0) + 1); }
  const kini = todayIso();
  const akhirData = [...jumlah.keys()].sort().at(-1) || kini;
  const blnAkhir = (akhirData > kini ? akhirData : kini).slice(0, 7);
  const kosongBlnIni = ![...jumlah.keys()].some((t) => t.startsWith(kini.slice(0, 7)));
  let p = { dari, sampai, ubah: dari ? '' : 'dari' };
  let bln = (sampai || (kosongBlnIni ? akhirData : kini)).slice(0, 7);
  let fokus = sampai || '';
  const mati = (t) => t > kini && !jumlah.has(t); // tanggal yang belum tiba, kecuali memang ada datanya

  const kotak = (k, label) => `<button type="button" data-kotak="${k}" aria-pressed="${p.ubah === k}"><small>${label}</small>${p[k]
    ? `<b data-tetap>${esc(tulis(p[k], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</b>` : '<b class="kosong">Pilih tanggal</b>'}</button>`;
  const sel = (t) => {
    const akhir = p.sampai || p.dari; const n = jumlah.get(t);
    const ujung = t === p.dari || t === akhir;
    const kelas = [p.dari !== akhir && t >= p.dari && t <= akhir && p.dari && 'dalam', ujung && 'ujung', t === p.dari && 'awal', t === akhir && 'akhir', t === kini && 'kini'].filter(Boolean).join(' ');
    return `<button type="button" class="${kelas}" data-tgl="${t}" tabindex="${t === fokus ? 0 : -1}" aria-pressed="${ujung}"${t === kini ? ' aria-current="date"' : ''}${mati(t) ? ' disabled' : ''}
      aria-label="${namaTgl(t)}${n ? ` (${n})` : ''}"><span>${+t.slice(8)}${n ? '<i></i>' : ''}</span></button>`;
  };
  const isi = () => {
    const semua = tglSebulan(bln);
    if (!fokus.startsWith(bln) || mati(fokus)) fokus = semua.find((t) => t === kini) || semua.find((t) => !mati(t)) || '';
    return `<div class="kal-dua">${kotak('dari', 'Dari')}${kotak('sampai', 'Sampai')}</div>
      ${htmlBulan(bln, sel, bln >= blnAkhir)}
      <p class="kal-ket"><i></i><span>Ada data pada tanggal itu</span></p>`;
  };

  sheet({
    title: 'Pilih Tanggal',
    body: '<div class="kal"></div>',
    foot: `${hapus ? '<button type="button" class="btn ghost" id="kalHapus">Hapus</button>' : '<button type="button" class="btn ghost" data-close>Batal</button>'}
      <button type="button" class="btn" id="kalPakai"></button>`,
    onMount: (el, close) => {
      const kal = $('.kal', el); const kirim = $('#kalPakai', el);
      /** cari = pemilih elemen yang difokus lagi, karena isinya digambar ulang. */
      const gambar = (cari = '') => {
        kal.innerHTML = isi();
        const akhir = p.sampai || p.dari;
        const n = p.dari ? [...jumlah].reduce((a, [t, x]) => a + (t >= p.dari && t <= akhir ? x : 0), 0) : 0;
        kirim.disabled = !n;
        kirim.textContent = p.dari && !n ? 'Tidak ada data' : tombol(n);
        if (cari) $(cari, kal)?.focus({ preventScroll: true });
      };
      kal.onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.tgl) { fokus = b.dataset.tgl; p = pilihTgl(p, fokus); gambar(`[data-tgl="${fokus}"]`); }
        if (b.dataset.kotak) {
          p.ubah = b.dataset.kotak === 'sampai' && !p.dari ? 'dari' : b.dataset.kotak;
          if (p[p.ubah]) bln = p[p.ubah].slice(0, 7);
          gambar(`[data-kotak="${b.dataset.kotak}"]`);
        }
        if (b.dataset.bln) { bln = tambahBulan(bln, +b.dataset.bln); gambar(`[data-bln="${b.dataset.bln}"]`); }
      };
      kal.onkeydown = (e) => {
        const t = panahTgl(e);
        if (!t || mati(t)) return;
        fokus = t; bln = t.slice(0, 7);
        gambar(`[data-tgl="${t}"]`);
      };
      kirim.onclick = () => { close(); pakai(p.dari, p.sampai || p.dari); };
      if (hapus) $('#kalHapus', el).onclick = () => { close(); hapus(); };
      gambar();
    },
  });
}

/**
 * Satu tanggal, dengan jam dan menit bila jam = true.
 * @param {object} o
 * @param {string} o.nilai  nilai sekarang, YYYY-MM-DD atau YYYY-MM-DDTHH:mm ('' = belum diisi: dimulai dari sekarang)
 * @param {(nilai: string) => void} o.pakai
 */
export function bukaWaktu({ nilai, jam, pakai }) {
  const mulai = parseLocal(nilai) ? nilai : nowLocalIso();
  let tgl = mulai.slice(0, 10); let bln = tgl.slice(0, 7);
  const kini = todayIso();
  const angka = (id, label, maks, v) => `<div class="kal-angka"><label for="kal-${id}">${label}</label><div>
    <button type="button" data-geser="-1" aria-label="${label} dikurangi">−</button><input class="input num" id="kal-${id}" data-maks="${maks}"
      inputmode="numeric" maxlength="2" autocomplete="off" value="${v}"><button type="button" data-geser="1" aria-label="${label} ditambah">+</button></div></div>`;
  const sel = (t) => `<button type="button" class="${[t === tgl && 'ujung', t === kini && 'kini'].filter(Boolean).join(' ')}" data-tgl="${t}"
    tabindex="${t === tgl || (!tgl.startsWith(bln) && t.endsWith('-01')) ? 0 : -1}" aria-pressed="${t === tgl}"${t === kini ? ' aria-current="date"' : ''} aria-label="${namaTgl(t)}"><span>${+t.slice(8)}</span></button>`;
  const p = parseLocal(mulai);
  sheet({
    title: jam ? 'Pilih Tanggal dan Jam' : 'Pilih Satu Tanggal',
    body: `<div class="kal kal-satu"><div class="kal-pilihan"><b data-tetap aria-live="polite"></b><button type="button" class="btn sm secondary" id="kalKini">${jam ? 'Sekarang' : 'Hari ini'}</button></div>
      <div id="kalBulan"></div>${jam ? `<div class="kal-jam">${angka('jam', 'Jam', 23, p.hh)}<i aria-hidden="true">:</i>${angka('menit', 'Menit', 59, p.mi)}</div>
      <p class="kal-salah" id="kalSalah" role="alert"></p>` : ''}</div>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="kalPakai">Pakai</button>',
    onMount: (el, close) => {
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
      $('#kalPakai', el).onclick = () => { const v = hasil(); close(); pakai(v); };
      gambar();
    },
  });
}
