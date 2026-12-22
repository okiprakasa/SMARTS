// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Rekap bulanan Laporan BA per tangki atau per perusahaan (menu Laporan › Laporan BA).
// Sumbernya hanya Laporan BA, dikelompokkan menurut tanggal BA-PFP. Sounding yang belum dibuatkan BA tidak dihitung.
import { totalHasil } from './calc.js';
import { bahasa } from './bahasa.js';
import { esc, fmt, isNum, kgm, round, todayIso } from './util.js';
import { $, I, S, pilihSeg, sheet, toast } from './app.js';

const MODE = { tangki: 'Per Tangki', perusahaan: 'Per Perusahaan' };
const kunci = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const bulanBa = (r) => String(r.tglBaPfp || '').slice(0, 7);
const namaBulan = (b, loc = { en: 'en-GB', zh: 'zh-CN' }[bahasa()] || 'id-ID') => new Date(`${b}-15T12:00:00`).toLocaleDateString(loc, { month: 'long', year: 'numeric' });
const urutNama = (a, b) => a.localeCompare(b, 'id', { numeric: true });

/** Bulan (YYYY-MM) yang punya Laporan BA, terbaru dulu. */
export const bulanTersedia = (laporan) => [...new Set(laporan.map(bulanBa))].filter((b) => /^\d{4}-\d{2}$/.test(b)).sort().reverse();

/**
 * Rekap satu bulan. Nomor tangki yang sama milik perusahaan berbeda tidak digabung.
 * @returns {{ baris: {tangki: string, perusahaan: string, ba: number, jumlahTangki: number, mt: number}[], ba: number, tanpaNomor: number, mt: number }}
 */
export function rekapBulanan(laporan, bulan, mode) {
  const pilih = laporan.filter((r) => bulanBa(r) === bulan);
  const grup = new Map();
  for (const r of pilih) {
    for (const p of r.pairs) {
      const s = p.awal || p.akhir || {};
      const pt = s.perusahaan?.nama || '-';
      const tangki = s.noTangki || '-';
      const k = mode === 'tangki' ? `${kunci(pt)}|${kunci(tangki)}` : kunci(pt);
      if (!grup.has(k)) grup.set(k, { tangki, perusahaan: pt, ba: new Set(), semuaTangki: new Set(), mt: [] });
      const g = grup.get(k);
      g.ba.add(r.id); g.semuaTangki.add(kunci(tangki)); g.mt.push(p.hasilMT);
    }
  }
  const baris = [...grup.values()]
    .map((g) => ({ tangki: g.tangki, perusahaan: g.perusahaan, ba: g.ba.size, jumlahTangki: g.semuaTangki.size, mt: totalHasil(g.mt) }))
    .sort((a, b) => urutNama(a.perusahaan, b.perusahaan) || urutNama(a.tangki, b.tangki));
  return { baris, ba: pilih.length, tanpaNomor: pilih.filter((r) => !r.noBaPfp).length, mt: totalHasil(baris.map((b) => b.mt)) };
}

const nilai = (mt) => `<div class="item-value">${kgm(mt)} KGM<small>${fmt(mt, 3)} MT</small></div>`;

function htmlRekap(bulan, mode) {
  const d = rekapBulanan(S.laporan, bulan, mode);
  return `<div class="rekap-baris rekap-total"><div><b>Total</b><div class="tiny muted">${d.ba} BA</div></div>${nilai(d.mt)}</div>
    ${d.baris.map((b) => `<div class="rekap-baris"><div>${mode === 'tangki'
      ? `<b>Tangki ${esc(b.tangki)}</b><div class="tiny muted" data-tetap>${esc(b.perusahaan)}</div><div class="tiny muted">${b.ba} BA</div>`
      : `<b data-tetap>${esc(b.perusahaan)}</b><div class="tiny muted">${b.ba} BA · ${b.jumlahTangki} tangki</div>`}</div>${nilai(b.mt)}</div>`).join('')}
    ${d.tanpaNomor ? `<p class="tiny muted rekap-ket">${d.tanpaNomor} BA belum bernomor, tetapi sudah ikut dihitung.</p>` : ''}
    <p class="tiny muted rekap-ket">Sumber: Laporan BA menurut tanggal BA-PFP. Sounding yang belum dibuatkan BA tidak dihitung.</p>`;
}

async function eksporRekap(bulan) {
  const { buatXlsx } = await import('./xlsx.js');
  const nb = namaBulan(bulan, 'id-ID');
  const kg = (mt) => (isNum(mt) ? round(mt * 1000, 0) : '');
  const t = rekapBulanan(S.laporan, bulan, 'tangki');
  const p = rekapBulanan(S.laporan, bulan, 'perusahaan');
  const rincian = S.laporan.filter((r) => bulanBa(r) === bulan).sort((a, b) => a.tglBaPfp.localeCompare(b.tglBaPfp));
  const blob = new Blob([buatXlsx([
    { nama: 'Per Tangki', kolom: ['Bulan BA-PFP', 'Perusahaan', 'Nomor Tangki', 'Jumlah BA', 'Jumlah Barang (MT)', 'KGM'],
      baris: [...t.baris.map((b) => [nb, b.perusahaan, b.tangki, b.ba, b.mt, kg(b.mt)]), ['Total', '', '', t.ba, t.mt, kg(t.mt)]] },
    { nama: 'Per Perusahaan', kolom: ['Bulan BA-PFP', 'Perusahaan', 'Jumlah Tangki', 'Jumlah BA', 'Jumlah Barang (MT)', 'KGM'],
      baris: [...p.baris.map((b) => [nb, b.perusahaan, b.jumlahTangki, b.ba, b.mt, kg(b.mt)]), ['Total', '', '', p.ba, p.mt, kg(p.mt)]] },
    { nama: 'Rincian BA', kolom: ['Nomor BA-PFP', 'Tanggal BA-PFP', 'Perusahaan', 'Nomor Tangki', 'Jenis Barang', 'Hasil Sounding (MT)', 'KGM'],
      baris: rincian.flatMap((r) => r.pairs.map((x) => { const s = x.awal || x.akhir; return [r.noBaPfp || 'Menunggu nomor', r.tglBaPfp, s?.perusahaan?.nama, s?.noTangki, r.produk, isNum(x.hasilMT) ? x.hasilMT : '', kg(x.hasilMT)]; })) },
  ])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `SMARTS Rekap ${bulan}.xlsx`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export function bukaRekap() {
  const daftar = bulanTersedia(S.laporan);
  if (!daftar.length) { toast('Belum ada laporan BA.'); return; }
  const kini = todayIso().slice(0, 7);
  let bulan = daftar.includes(kini) ? kini : daftar[0];
  let mode = 'tangki';
  sheet({
    title: 'Rekap Bulanan',
    body: `<div class="field"><label for="rekapBulan">Bulan</label><select class="input" id="rekapBulan" data-tetap>${daftar.map((b) => `<option value="${b}"${b === bulan ? ' selected' : ''}>${esc(namaBulan(b))}</option>`).join('')}</select></div>
      <div class="seg" id="segRekap" role="tablist" aria-label="Kelompok rekap">${Object.entries(MODE).map(([k, v]) => `<button type="button" role="tab" data-m="${k}" aria-selected="${k === mode}" class="${k === mode ? 'active' : ''}">${v}</button>`).join('')}</div>
      <div id="isiRekap"></div>`,
    foot: `<button class="btn secondary" id="btnRekapXlsx">${I.table} Ekspor ke Excel</button>`,
    onMount: (el) => {
      const gambar = () => { $('#isiRekap', el).innerHTML = htmlRekap(bulan, mode); };
      gambar();
      $('#rekapBulan', el).onchange = (e) => { bulan = e.target.value; gambar(); };
      $('#segRekap', el).onclick = (e) => {
        const b = e.target.closest('button[data-m]');
        if (!b || b.dataset.m === mode) return;
        mode = b.dataset.m;
        pilihSeg($('#segRekap', el), b);
        gambar();
      };
      $('#btnRekapXlsx', el).onclick = () => eksporRekap(bulan).catch((e) => toast(e.message || 'Gagal membuat file Excel', 'err'));
    },
  });
}
