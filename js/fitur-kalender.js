// Kalender. bukaKalender: rentang tanggal dalam satu lembar, dengan titik di tanggal yang ada datanya (saringan Laporan dan Ekspor ke Excel).
// bukaWaktu: satu tanggal, dengan atau tanpa jam, untuk semua isian waktu di form (Waktu Sounding, Tanggal BA; dipasang waktu.js).
import { $, $$ } from './inti.js';
import { sheet } from './lembar.js';
import { htmlBulan, namaTgl, lembarWaktu, panahTgl, tambahBulan, tglSebulan, tulisTgl as tulis } from './kalender-waktu.js';
import { esc, todayIso } from './util.js';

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

/** Satu tanggal, dengan jam dan menit bila jam = true. Isinya di kalender-waktu.js, sama dengan yang di halaman DraftVision. */
export function bukaWaktu({ nilai, jam, pakai }) {
  const k = lembarWaktu({ nilai, jam });
  sheet({
    title: k.judul, body: k.isi,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="kalPakai">Pakai</button>',
    onMount: (el, close) => k.pasang(el, close, pakai),
  });
}
