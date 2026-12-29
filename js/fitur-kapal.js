// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Rekap Tangki Kapal: sounding semua tangki satu kapal pada satu kesempatan, dijumlahkan dalam satu lembar.
// Dibuka dari sounding tangki kapal di menu Laporan. Sumbernya sounding yang tersimpan; tidak ada yang diubah atau disimpan.
import { kunciKapal } from './draft.js';
import { esc, fmt, isNum, kgm, round, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { $, $$, byId, S } from './inti.js';
import { sheet, toast } from './lembar.js';

const kapalKah = (s) => s.input?.objek === 'kapal';
const kunciTangki = (s) => kunciKapal(s.noTangki) || String(s.noTangki || '');
const JAM = 36e5;
const urut = (a, b) => String(a).localeCompare(String(b), 'id', { numeric: true });

/**
 * Sounding satu kapal untuk direkap. Yang dipilih lebih dulu: satu per tangki, yang waktunya paling dekat dengan sounding acuan dan paling jauh enam jam darinya,
 * supaya sounding sebelum dan sesudah muat atau dari pelayaran lain tidak terjumlah bersama.
 */
export function pilihTangki(sounding, acuan) {
  const jarak = (s) => { const x = Math.abs(Date.parse(s.waktu) - Date.parse(acuan.waktu)); return isNum(x) ? x : Infinity; };
  const list = sounding.filter((s) => kapalKah(s) && kunciKapal(s.namaKapal) === kunciKapal(acuan.namaKapal))
    .map((s) => ({ s, mt: isNum(s.hasil?.massaMT) ? s.hasil.massaMT : NaN, kl: isNum(s.hasil?.volumeKL) ? s.hasil.volumeKL : NaN, jarak: jarak(s), dekat: s.id === acuan.id || jarak(s) <= 6 * JAM, pilih: false }));
  const m = new Map();
  for (const x of list) {
    if (!x.dekat || !isNum(x.mt)) continue;
    const lama = m.get(kunciTangki(x.s));
    if (x.s.id === acuan.id || !lama || (lama.s.id !== acuan.id && x.jarak < lama.jarak)) m.set(kunciTangki(x.s), x);
  }
  for (const x of m.values()) x.pilih = true;
  return list.sort((a, b) => urut(a.s.noTangki, b.s.noTangki) || urut(a.s.waktu, b.s.waktu));
}
const DASAR = [
  ['umum', 'density pada suhu cairan'], ['hampa', 'density 15 °C, massa di ruang hampa'], ['udara', 'density 15 °C, massa di udara'],
];
const dasar = (s) => (isNum(s.input.vcf) ? (s.input.udara ? 'udara' : 'hampa') : 'umum');
/** Dasar density dan massa tangki yang direkap: [keterangan, nomor tangkinya], hanya yang ada. */
export const dasarMassa = (l) => DASAR.map(([k, t]) => [t, l.filter((s) => dasar(s) === k).map((s) => s.noTangki)]).filter(([, n]) => n.length);
/** Jumlah tangki yang dipilih, per isi dan semuanya. Tangki yang dipilih dua kali disebut di `ganda`; jumlahnya tidak boleh dipakai. */
export function rekapKapal(list) {
  const pakai = list.filter((x) => x.pilih && isNum(x.mt));
  const jumlah = (l, k) => round(l.reduce((t, x) => t + (isNum(x[k]) ? x[k] : 0), 0), 3);
  const grup = new Map();
  for (const x of pakai) { const k = kunciKapal(x.s.isiTangki); grup.set(k, [...(grup.get(k) || []), x]); }
  const ganda = [...new Set(pakai.filter((x, i) => pakai.findIndex((y) => kunciTangki(y.s) === kunciTangki(x.s)) !== i).map((x) => x.s.noTangki))];
  return {
    isi: [...grup.values()].map((d) => ({ isi: d[0].s.isiTangki || '-', d, mt: jumlah(d, 'mt'), kl: jumlah(d, 'kl') })).sort((a, b) => urut(a.isi, b.isi)),
    campur: ['hampa', 'udara'].every((k) => pakai.some((x) => dasar(x.s) === k)),
    n: pakai.length, mt: jumlah(pakai, 'mt'), kl: jumlah(pakai, 'kl'), ganda,
  };
}

const nilai = (mt, kl) => `<div class="item-value" data-tetap>${kgm(mt)} KGM<small>${fmt(mt, 3)} MT · ${fmt(kl, 3)} KL</small></div>`;

/** id = sounding tangki kapal yang jadi acuan kapal dan waktunya. */
export function bukaRekapKapal(id) {
  const acuan = byId(S.sounding, id);
  if (!acuan || !kapalKah(acuan)) return;
  const list = pilihTangki(S.sounding, acuan);
  let semua = false;
  sheet({
    title: 'Rekap Tangki Kapal',
    body: `<p class="small rk-kapal"><b data-tetap>${esc(acuan.namaKapal || '-')}</b><br><span class="muted">Centang tangki yang dijumlahkan. Yang tercentang lebih dulu adalah sounding di sekitar waktu yang sama.</span></p>
      <div id="rkDaftar"></div><div id="rkJumlah" aria-live="polite"></div>`,
    foot: `<button class="btn ghost" data-close>Tutup</button><button class="btn" id="rkCetak">${I.pdf} Cetak PDF</button>`,
    onMount: (el) => {
      const tulis = () => {
        const r = rekapKapal(list);
        $('#rkJumlah', el).innerHTML = r.ganda.length
          ? `<div class="alert warn">${I.warn}<span>${esc(`Tangki ${r.ganda.join(', ')} dicentang lebih dari sekali. Sisakan satu supaya tidak terjumlah dua kali.`)}</span></div>`
          : !r.n ? '<p class="small muted">Belum ada tangki yang dijumlahkan.</p>'
          : `${r.isi.map((g) => `<div class="rekap-baris"><div><b data-tetap>${esc(g.isi)}</b><div class="tiny muted">${g.d.length} tangki</div></div>${nilai(g.mt, g.kl)}</div>`).join('')}
            ${r.isi.length > 1 ? `<div class="rekap-baris rekap-total"><div><b>Semua tangki</b><div class="tiny muted">${r.n} tangki</div></div>${nilai(r.mt, r.kl)}</div>` : ''}
            ${r.campur ? `<div class="alert warn">${I.warn}<span>Sebagian tangki dihitung di udara dan sebagian di ruang hampa. Selisihnya sekitar 0,1%. Samakan dulu bila jumlahnya akan dipakai.</span></div>` : ''}`;
        $('#rkCetak', el).disabled = !r.n || r.ganda.length > 0;
      };
      const gambar = () => {
        const tampil = list.filter((x) => semua || x.dekat || x.pilih); const sisa = list.length - tampil.length;
        $('#rkDaftar', el).innerHTML = `${tampil.map((x) => `<label class="tk-baris"><input type="checkbox" data-id="${esc(x.s.id)}" ${isNum(x.mt) ? (x.pilih ? 'checked' : '') : 'disabled'}>
          <span><b data-tetap>${esc(x.s.noTangki || '-')}</b><small data-tetap>${esc([x.s.isiTangki, waktuPendek(x.s.waktu, x.s.tz)].filter(Boolean).join(' · '))}</small></span>
          <b class="num">${isNum(x.mt) ? `<span data-tetap>${fmt(x.mt, 3)} MT</span>` : '<span>Tanpa berat</span>'}</b></label>`).join('')}
          ${sisa ? `<button type="button" class="btn sm ghost" id="rkSemua">Tampilkan ${sisa} sounding di waktu lain</button>` : ''}`;
        tulis();
      };
      $('#rkDaftar', el).onchange = (e) => { const x = list.find((y) => y.s.id === e.target.dataset.id); if (x) { x.pilih = e.target.checked; tulis(); } };
      $('#rkDaftar', el).onclick = (e) => { if (e.target.closest('#rkSemua')) { semua = true; gambar(); } };
      $('#rkCetak', el).onclick = () => cetakRekapKapal(acuan, rekapKapal(list)).catch((e) => { console.error('rekap kapal', e); toast('PDF belum bisa dibuat. Coba lagi.', 'err'); });
      gambar();
    },
  });
}

async function cetakRekapKapal(acuan, r) {
  const [{ cetakSekali, tampilkanPdf }, { pdfRekapKapal }, { namaFile }] = await Promise.all([import('./cetak.js'), import('./reports-kapal.js'), import('./reports.js')]);
  await cetakSekali(`rekap-${acuan.id}`, async () => {
    tampilkanPdf((await pdfRekapKapal(acuan, r)).output(), namaFile('Rekap Tangki Kapal', acuan.namaKapal), `Rekap Tangki Kapal ${acuan.namaKapal}`);
  });
}
