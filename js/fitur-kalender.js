// Kalender rentang tanggal: satu lembar untuk tanggal awal dan akhir, dengan titik di tanggal yang ada datanya.
// Dipakai saringan Laporan dan Ekspor ke Excel. Isian satu waktu (Waktu Sounding, Tanggal BA) tetap memakai pemilih bawaan perangkat.
import { bahasa } from './bahasa.js';
import { I } from './ikon.js';
import { $, $$ } from './inti.js';
import { sheet } from './lembar.js';
import { esc, todayIso } from './util.js';

const LOKAL = { en: 'en-GB', zh: 'zh-CN' };
/** Tengah hari UTC, supaya menambah hari atau bulan tidak bergeser karena zona waktu perangkat. */
const hari = (iso) => new Date(`${iso}T12:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const tulis = (t, bentuk) => hari(t).toLocaleDateString(LOKAL[bahasa()] || 'id-ID', { ...bentuk, timeZone: 'UTC' });
const tambahHari = (t, n) => { const d = hari(t); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const tambahBulan = (bln, n) => { const d = hari(`${bln}-01`); d.setUTCMonth(d.getUTCMonth() + n); return iso(d).slice(0, 7); };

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
      aria-label="${esc(tulis(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}${n ? ` (${n})` : ''}"><span>${+t.slice(8)}${n ? '<i></i>' : ''}</span></button>`;
  };
  const isi = () => {
    const awal = `${bln}-01`;
    const geser = (hari(awal).getUTCDay() + 6) % 7; // minggu dimulai hari Senin
    const banyak = +tambahHari(`${tambahBulan(bln, 1)}-01`, -1).slice(8);
    const semua = Array.from({ length: banyak }, (_, i) => tambahHari(awal, i));
    if (!fokus.startsWith(bln) || mati(fokus)) fokus = semua.find((t) => t === kini) || semua.find((t) => !mati(t)) || '';
    return `<div class="kal-dua">${kotak('dari', 'Dari')}${kotak('sampai', 'Sampai')}</div>
      <div class="kal-bln"><button type="button" class="icon-btn" data-bln="-1" aria-label="Bulan sebelumnya"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
        <b data-tetap aria-live="polite">${esc(tulis(awal, { month: 'long', year: 'numeric' }))}</b>
        <button type="button" class="icon-btn" data-bln="1" aria-label="Bulan berikutnya"${bln >= blnAkhir ? ' disabled' : ''}><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div>
      <div class="kal-hari" data-tetap aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<span>${esc(tulis(`2024-01-0${i + 1}`, { weekday: 'short' }))}</span>`).join('')}</div>
      <div class="kal-tgl" data-tetap>${'<s></s>'.repeat(geser)}${semua.map(sel).join('')}</div>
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
      kal.onkeydown = (e) => { // panah di keyboard laptop: pindah hari atau minggu, melewati batas bulan
        const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        const dariTgl = e.target.dataset?.tgl;
        if (!n || !dariTgl) return;
        e.preventDefault();
        const t = tambahHari(dariTgl, n);
        if (mati(t)) return;
        fokus = t; bln = t.slice(0, 7);
        gambar(`[data-tgl="${t}"]`);
      };
      kirim.onclick = () => { close(); pakai(p.dari, p.sampai || p.dari); };
      if (hapus) $('#kalHapus', el).onclick = () => { close(); hapus(); };
      gambar();
    },
  });
}
