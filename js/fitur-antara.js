// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Muatan Sementara: perkembangan muatan dari survei awal, tiap survei antara, sampai survei akhir satu kapal.
// Hanya dihitung dan ditampilkan, tidak disimpan. Laporan Berat Muatan, PDF, dan kode QR tetap dari survei awal dan akhir saja.
import { hasil, hasilSurvei, janggal, KONDISI, kondisiSurvei, kunciKapal, sah, sahSurvei } from './draft.js';
import { esc, fmt, isNum, kgm, round, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { byId, S } from './inti.js';
import { sheet } from './lembar.js';
import { halangan, susun } from './fitur-lapdraft.js';
import { fitur } from './muat.js';

/**
 * Survei satu kegiatan yang memuat survei d: survei awal terakhir sebelum d, survei antara sesudahnya, dan survei akhir pertama bila sudah ada.
 * Berhenti di survei awal berikutnya, supaya pelayaran lain tidak ikut. awal null = belum ada survei awal, atau kegiatannya sudah ditutup survei akhir sebelum d.
 */
export function rangkaian(d, survei) {
  const list = survei.filter((x) => kunciKapal(x.namaKapal) === kunciKapal(d.namaKapal) && x.awal.waktu && sahSurvei(x))
    .sort((a, b) => String(a.awal.waktu).localeCompare(String(b.awal.waktu)));
  let i = list.findIndex((x) => x.id === d.id);
  if (i < 0) return { awal: null, titik: [] };
  if (kondisiSurvei(list[i]) !== 'awal') { i--; while (i >= 0 && kondisiSurvei(list[i]) === 'antara') i--; }
  if (i < 0 || kondisiSurvei(list[i]) !== 'awal') return { awal: null, titik: [] };
  const titik = [];
  for (const x of list.slice(i + 1)) {
    if (kondisiSurvei(x) === 'awal') break;
    titik.push(x);
    if (kondisiSurvei(x) === 'akhir') break;
  }
  return { awal: list[i], titik };
}
/** Survei yang displacement-nya kurang cocok dengan draftnya sendiri (peringatan langkah 3 di periksaKondisi). */
const dispJanggal = (x) => [...x.tolak, ...x.warn].some((t) => t.l === 3 && t.p.startsWith('Displacement'));
/** Displacement dua survei tidak sejalan: yang mana yang perlu diubah. Bila tidak bisa ditentukan, keduanya. */
function curigai(awal, d, r) {
  if (!r.tolak.some((t) => t.startsWith('Displacement'))) return { ubah: [d] };
  const [a, b] = [dispJanggal(r.awal), dispJanggal(r.akhir)];
  return { ubah: a === b ? [d, awal] : [a ? awal : d], tunjuk: a !== b, kolom: 'disp' };
}
const TUNJUK = {
  awal: 'Yang kurang cocok dengan draftnya adalah displacement survei awal.', antara: 'Yang kurang cocok dengan draftnya adalah displacement survei antara ini.',
  akhir: 'Yang kurang cocok dengan draftnya adalah displacement survei akhir.',
};
const UBAH = { awal: 'Ubah Survei Awal', antara: 'Ubah Survei Antara', akhir: 'Ubah Survei Akhir' };

/**
 * Muatan sejak survei awal di tiap titik, dengan hitungan yang sama dengan Laporan Berat Muatan. tambah = selisihnya dari titik sah sebelumnya.
 * Arah kegiatan (lebih ringan daripada survei awal = bongkar) dibaca dari survei akhir yang sah, atau dari kebanyakan survei antara yang sah,
 * supaya satu salah ketik tidak membalik semuanya. Sama banyak: ikut yang paling awal.
 */
export function muatanSementara({ awal, titik }) {
  const macet = titik.map((x) => halangan(awal, x));
  const suara = titik.flatMap((d, i) => {
    if (macet[i].length) return [];
    const x = hasilSurvei(d).bersih < hasilSurvei(awal).bersih ? 'bongkar' : 'muat';
    return sah(susun({}, awal, d, { arah: x })) ? [{ arah: x, akhir: kondisiSurvei(d) === 'akhir' }] : [];
  });
  const banyak = (x) => suara.filter((y) => y.arah === x).length;
  const arah = suara.find((x) => x.akhir)?.arah
    || (banyak('muat') === banyak('bongkar') ? suara[0]?.arah || 'muat' : banyak('muat') > banyak('bongkar') ? 'muat' : 'bongkar');
  let lalu = 0; const warn = new Set();
  const baris = titik.map((d, i) => {
    if (macet[i].length) return { d, mt: NaN, tambah: NaN, salah: macet[i], ubah: [d] };
    const rec = susun({}, awal, d, { arah }); const r = hasil(rec);
    if (!sah(rec, r)) return { d, mt: NaN, tambah: NaN, salah: [...r.err, ...janggal(r).map((x) => (Array.isArray(x) ? x[1] : x))], ...curigai(awal, d, r) };
    // saat bongkar, kapal di survei antara belum kosong: konstanta dari sana tidak bermakna
    for (const w of r.warn) if (arah === 'muat' || kondisiSurvei(d) === 'akhir' || !w.startsWith('Konstanta')) warn.add(w);
    const x = { d, mt: r.muatan, tambah: round(r.muatan - lalu, 3), salah: [] };
    lalu = r.muatan;
    return x;
  });
  return { arah, baris, warn: [...warn] };
}

/** Kenapa muatannya belum bisa dihitung: survei awalnya ada tetapi isinya belum bisa dipakai, atau memang belum ada. */
export function sebabKosong(d, survei) {
  if (!d.awal.waktu || !sahSurvei(d)) return 'Survei ini belum lengkap atau masih perlu diperiksa, jadi muatannya belum bisa dihitung. Ubah surveinya lalu lengkapi isinya.';
  const kapal = survei.filter((x) => x.id !== d.id && kunciKapal(x.namaKapal) === kunciKapal(d.namaKapal) && (!x.awal.waktu || x.awal.waktu <= d.awal.waktu));
  const tutup = kapal.filter((x) => kondisiSurvei(x) === 'akhir' && sahSurvei(x)).map((x) => x.awal.waktu || '').sort().at(-1) || ''; // kegiatan sebelumnya sudah selesai
  return kapal.some((x) => kondisiSurvei(x) === 'awal' && (!x.awal.waktu || x.awal.waktu > tutup) && !(x.awal.waktu && sahSurvei(x)))
    ? 'Survei awal kapal ini sudah ada, tetapi belum lengkap atau masih perlu diperiksa. Ubah survei awalnya lalu lengkapi isinya, termasuk waktunya.'
    : 'Survei awal kapal ini belum ada, jadi muatannya belum bisa dihitung. Isi survei awalnya, atau periksa nama kapal dan waktunya.';
}

const lencana = (d) => `<span class="ds-kond ${kondisiSurvei(d)}">${KONDISI[kondisiSurvei(d)]}</span>`;
const waktu = (d) => `<div class="tiny muted an-waktu" data-tetap>${esc(waktuPendek(d.awal.waktu, d.tz))}</div>`;
const bertanda = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), 3)} MT`;

/** id = survei antara yang tombolnya ditekan. */
export function bukaAntara(id) {
  const d = byId(S.survei, id);
  if (!d) return;
  const r = rangkaian(d, S.survei);
  const h = r.awal ? muatanSementara(r) : null;
  const baris = h?.baris.map(({ d: x, mt, tambah, salah, ubah, tunjuk, kolom }) => `<div class="rekap-baris an-baris ${x.id === id ? 'rekap-total' : ''}"><div>${lencana(x)}${waktu(x)}</div>${isNum(mt)
    ? `<div class="item-value"><span data-tetap>${kgm(mt)} KGM</span><small data-tetap>${fmt(mt, 3)} MT</small></div>${tambah === mt ? '' : `<div class="tiny muted an-ket"><span>Sejak survei sebelumnya</span> <b data-tetap>${bertanda(tambah)}</b></div>`}`
    : `<span class="badge badge-tunggu">Perlu diperiksa</span>${[...salah, ...(tunjuk ? [TUNJUK[kondisiSurvei(ubah[0])]] : [])].map((t) => `<div class="tiny an-ket an-salah">${esc(t)}</div>`).join('')}${ubah.map((u) => `<button class="btn sm secondary an-ubah" data-ubah="${esc(u.id)}" data-kolom="${kolom || ''}">${I.edit} ${UBAH[kondisiSurvei(u)]}</button>`).join('')}`}</div>`).join('');
  sheet({
    title: 'Muatan Sementara',
    body: `<p class="small an-kapal"><b data-tetap>${esc(d.namaKapal || '-')}</b>${h ? `<br><span class="muted">${h.arah === 'bongkar' ? 'Sudah dibongkar sejak survei awal' : 'Sudah dimuat sejak survei awal'}</span>` : ''}</p>
      ${h ? `<div class="rekap-baris an-baris"><div>${lencana(r.awal)}${waktu(r.awal)}</div><div class="item-value"><span data-tetap>0 KGM</span></div></div>${baris}
        ${h.warn.map((w) => `<div class="alert warn">${I.warn}<span>${esc(w)}</span></div>`).join('')}`
    : `<div class="alert warn">${I.warn}<span>${sebabKosong(d, S.survei)}</span></div>`}
      <p class="tiny muted rekap-ket">Survei antara hanya catatan perkembangan. Berat muatan di laporan tetap dihitung dari survei awal dan akhir.</p>`,
    foot: '<button class="btn" data-close>Tutup</button>',
    onMount: (el, close) => {
      for (const b of el.querySelectorAll('[data-ubah]')) b.onclick = async () => { const x = byId(S.survei, b.dataset.ubah); close(); if (x) (await fitur('draft')).bukaDiForm(x, b.dataset.kolom); };
    },
  });
}
