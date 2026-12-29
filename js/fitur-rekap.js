// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Rekap bulanan Laporan BA dan Sounding per tangki atau per perusahaan (menu Laporan).
// Rekap Laporan BA hanya bersumber dari Laporan BA, dikelompokkan menurut tanggal BA-PFP. Sounding yang belum dibuatkan BA tidak dihitung.
import { totalHasil } from './calc.js';
import { hasil, sah, waktuDraft } from './draft.js';
import { bahasa } from './bahasa.js';
import { esc, fmt, isNum, kgm, round, todayIso, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { $, S } from './inti.js';
import { sheet, toast } from './lembar.js';
import { pilihSeg } from './layar.js';
import { bukaRekapKapal } from './muat.js';

/** Rekap hanya menghitung buatan sendiri; kiriman rekan (fitur-bagi.js) sudah dihitung di rekap pembuatnya. */
const buatan = (k) => S[k].filter((r) => !r.diterima);
const MODE = { tangki: 'Per Tangki', perusahaan: 'Per Perusahaan' };
const kunci = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const bulanBa = (r) => String(r.tglBaPfp || '').slice(0, 7);
const namaBulan = (b, loc = { en: 'en-GB', zh: 'zh-CN' }[bahasa()] || 'id-ID') => new Date(`${b}-15T12:00:00`).toLocaleDateString(loc, { month: 'long', year: 'numeric' });
const urutNama = (a, b) => a.localeCompare(b, 'id', { numeric: true });

/** Bulan (YYYY-MM) yang punya Laporan BA, terbaru dulu. */
const urutBulan = (daftar) => [...new Set(daftar)].filter((b) => /^\d{4}-\d{2}$/.test(b)).sort().reverse();
export const bulanTersedia = (laporan) => urutBulan(laporan.map(bulanBa));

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
  const d = rekapBulanan(buatan('laporan'), bulan, mode);
  return `<div class="rekap-baris rekap-total"><div><b>Total</b><div class="tiny muted">${d.ba} BA</div></div>${nilai(d.mt)}</div>
    ${d.baris.map((b) => `<div class="rekap-baris"><div>${mode === 'tangki'
      ? `<b>Tangki ${esc(b.tangki)}</b><div class="tiny muted" data-tetap>${esc(b.perusahaan)}</div><div class="tiny muted">${b.ba} BA</div>`
      : `<b data-tetap>${esc(b.perusahaan)}</b><div class="tiny muted">${b.ba} BA · ${b.jumlahTangki} tangki</div>`}</div>${nilai(b.mt)}</div>`).join('')}
    ${d.tanpaNomor ? `<p class="tiny muted rekap-ket">${d.tanpaNomor} BA belum bernomor, tetapi sudah ikut dihitung.</p>` : ''}
    <p class="tiny muted rekap-ket">Sumber: Laporan BA menurut tanggal BA-PFP. Sounding yang belum dibuatkan BA tidak dihitung.</p>`;
}

const unduhXlsx = async (lembar, nama) => { const { unduhExcel } = await import('./xlsx.js'); unduhExcel(lembar, nama); };
const kg = (mt) => (isNum(mt) ? round(mt * 1000, 0) : '');

async function eksporRekap(bulan) {
  const nb = namaBulan(bulan, 'id-ID');
  const t = rekapBulanan(buatan('laporan'), bulan, 'tangki');
  const p = rekapBulanan(buatan('laporan'), bulan, 'perusahaan');
  const rincian = buatan('laporan').filter((r) => bulanBa(r) === bulan).sort((a, b) => a.tglBaPfp.localeCompare(b.tglBaPfp));
  await unduhXlsx([
    { nama: 'Per Tangki', kolom: ['Bulan BA-PFP', 'Perusahaan', 'Nomor Tangki', 'Jumlah BA', 'Jumlah Barang (MT)', 'KGM'],
      baris: [...t.baris.map((b) => [nb, b.perusahaan, b.tangki, b.ba, b.mt, kg(b.mt)]), ['Total', '', '', t.ba, t.mt, kg(t.mt)]] },
    { nama: 'Per Perusahaan', kolom: ['Bulan BA-PFP', 'Perusahaan', 'Jumlah Tangki', 'Jumlah BA', 'Jumlah Barang (MT)', 'KGM'],
      baris: [...p.baris.map((b) => [nb, b.perusahaan, b.jumlahTangki, b.ba, b.mt, kg(b.mt)]), ['Total', '', '', p.ba, p.mt, kg(p.mt)]] },
    { nama: 'Rincian BA', kolom: ['Nomor BA-PFP', 'Tanggal BA-PFP', 'Perusahaan', 'Nomor Tangki', 'Jenis Barang', 'Hasil Sounding (MT)', 'KGM'],
      baris: rincian.flatMap((r) => r.pairs.map((x) => {
        const s = x.awal || x.akhir;
        return [r.noBaPfp || 'Menunggu nomor', r.tglBaPfp, s?.perusahaan?.nama, s?.noTangki, r.produk, isNum(x.hasilMT) ? x.hasilMT : '', kg(x.hasilMT)];
      })) },
  ], `SMARTS Rekap ${bulan}.xlsx`);
}

// ------------------------------------------------------------------ rekap sounding
// Massa tidak dijumlahkan: sounding awal dan akhir mengukur isi tangki yang sama, jadi totalnya tidak bermakna.
// Yang ditampilkan jumlah pengukuran dan hasil pengukuran terakhir tiap tangki.
const bulanS = (s) => String(s.waktu || '').slice(0, 7);
const pemilik = (s) => s.namaKapal || s.perusahaan?.nama || '-';

/**
 * Rekap sounding satu bulan. Tangki kapal dikelompokkan menurut nama kapalnya.
 * @returns {{ baris: {tangki: string, pemilik: string, n: number, jumlahTangki: number, akhir: object}[], n: number, jumlahTangki: number }}
 */
export function rekapSounding(sounding, bulan, mode) {
  const pilih = sounding.filter((s) => bulanS(s) === bulan);
  const idTangki = (s) => `${kunci(pemilik(s))}|${kunci(s.noTangki)}`;
  const grup = new Map();
  for (const s of pilih) {
    const k = mode === 'tangki' ? idTangki(s) : kunci(pemilik(s));
    if (!grup.has(k)) grup.set(k, { tangki: s.noTangki || '-', pemilik: pemilik(s), n: 0, semuaTangki: new Set(), akhir: s });
    const g = grup.get(k);
    g.n++; g.semuaTangki.add(idTangki(s));
    if (s.waktu > g.akhir.waktu) g.akhir = s;
  }
  const baris = [...grup.values()].map(({ semuaTangki, ...g }) => ({ ...g, jumlahTangki: semuaTangki.size }))
    .sort((a, b) => urutNama(a.pemilik, b.pemilik) || urutNama(a.tangki, b.tangki));
  return { baris, n: pilih.length, jumlahTangki: new Set(pilih.map(idTangki)).size };
}

function htmlRekapSounding(bulan, mode) {
  const d = rekapSounding(buatan('sounding'), bulan, mode);
  const jumlah = (b) => `<div class="tiny muted">${b.n} sounding</div>`;
  return `<div class="rekap-baris rekap-total"><div><b>Total</b></div><div class="item-value">${d.n} sounding<small>${d.jumlahTangki} tangki</small></div></div>
    ${d.baris.map((b) => (mode === 'tangki'
      ? `<div class="rekap-baris"><div><b>Tangki ${esc(b.tangki)}</b><div class="tiny muted"
        data-tetap>${esc(b.pemilik)}</div>${jumlah(b)}<div class="tiny muted">Terakhir ${esc(waktuPendek(b.akhir.waktu, b.akhir.tz))}</div></div>${nilai(b.akhir.hasil?.massaMT)}</div>`
      : `<div class="rekap-baris"><div><b data-tetap>${esc(b.pemilik)}</b>${b.akhir.input?.objek === 'kapal' ? `<br><button type="button" class="btn sm ghost" data-kapal="${esc(b.akhir.id)}">${I.kapal} Rekap Tangki Kapal</button>` : ''}</div><div class="item-value">${b.n} sounding<small>${b.jumlahTangki} tangki</small></div></div>`)).join('')}
    <p class="tiny muted rekap-ket">${mode === 'tangki'
      ? 'Angka KGM adalah hasil sounding terakhir di bulan ini, bukan jumlah semua sounding. '
      : ''}Jumlah barang yang dimuat atau dibongkar ada di Rekap Laporan BA.</p>`;
}

async function eksporRekapSounding(bulan) {
  const nb = namaBulan(bulan, 'id-ID');
  const w = (s) => `${String(s.waktu || '').replace('T', ' ')} ${s.tz || ''}`.trim();
  const mt = (s) => (isNum(s.hasil?.massaMT) ? s.hasil.massaMT : '');
  const t = rekapSounding(buatan('sounding'), bulan, 'tangki');
  const p = rekapSounding(buatan('sounding'), bulan, 'perusahaan');
  await unduhXlsx([
    { nama: 'Per Tangki', kolom: ['Bulan Sounding', 'Perusahaan/Kapal', 'Nomor Tangki', 'Jumlah Sounding', 'Waktu Sounding Terakhir', 'Hasil Terakhir (MT)', 'KGM'],
      baris: t.baris.map((b) => [nb, b.pemilik, b.tangki, b.n, w(b.akhir), mt(b.akhir), kg(b.akhir.hasil?.massaMT)]) },
    { nama: 'Per Perusahaan atau Kapal', kolom: ['Bulan Sounding', 'Perusahaan/Kapal', 'Jumlah Tangki', 'Jumlah Sounding'],
      baris: [...p.baris.map((b) => [nb, b.pemilik, b.jumlahTangki, b.n]), ['Total', '', p.jumlahTangki, p.n]] },
    { nama: 'Rincian Sounding', kolom: ['Waktu', 'Perusahaan/Kapal', 'Nomor Tangki', 'Tinggi Rata (mm)', 'Suhu Rata (C)', 'Massa (MT)', 'KGM', 'Petugas'],
      baris: buatan('sounding').filter((s) => bulanS(s) === bulan).sort((a, b) => a.waktu.localeCompare(b.waktu))
        .map((s) => [w(s), pemilik(s), s.noTangki, s.hasil?.tinggiRata, s.hasil?.suhuRata, mt(s), kg(s.hasil?.massaMT), s.pegawai?.nama]) },
  ], `SMARTS Rekap Sounding ${bulan}.xlsx`);
}

// ------------------------------------------------------------------ rekap draft survey
// Muat dan bongkar tidak pernah dijumlahkan jadi satu. Laporan yang belum lengkap atau janggal tidak dihitung.
const bulanD = (d) => String(waktuDraft(d)).slice(0, 7);
const ARAH = { muat: 'Muat', bongkar: 'Bongkar' };

/** @returns {{ baris: {nama: string, arah: string, n: number, mt: number}[], n: number, belum: number, total: {muat: number, bongkar: number} }} */
export function rekapDraft(draft, bulan, mode) {
  const semua = draft.filter((d) => bulanD(d) === bulan).map((d) => ({ d, r: hasil(d) }));
  const pilih = semua.filter(({ d, r }) => sah(d, r));
  const grup = new Map();
  const total = { muat: [], bongkar: [] };
  for (const { d, r } of pilih) {
    const arah = d.arah === 'bongkar' ? 'bongkar' : 'muat';
    const nama = d[mode === 'kapal' ? 'namaKapal' : 'barang'] || '-';
    const k = `${kunci(nama)}|${arah}`;
    if (!grup.has(k)) grup.set(k, { nama, arah, mt: [] });
    grup.get(k).mt.push(r.muatan); total[arah].push(r.muatan);
  }
  const baris = [...grup.values()].map((g) => ({ nama: g.nama, arah: g.arah, n: g.mt.length, mt: totalHasil(g.mt) })).sort((a, b) => urutNama(a.nama, b.nama) || urutNama(b.arah, a.arah));
  return { baris, n: pilih.length, belum: semua.length - pilih.length, total: { muat: totalHasil(total.muat), bongkar: totalHasil(total.bongkar) } };
}
function htmlRekapDraft(bulan, mode) {
  const d = rekapDraft(buatan('draft'), bulan, mode);
  const jumlah = (b) => `<div class="tiny muted"><span>${ARAH[b.arah]}</span> · <span>${b.n} laporan</span></div>`;
  return `${Object.keys(ARAH).filter((a) => d.baris.some((b) => b.arah === a)).map((a) => `<div class="rekap-baris rekap-total"><div><b>Total ${ARAH[a]}</b></div>${nilai(d.total[a])}</div>`).join('')}
    ${d.baris.map((b) => `<div class="rekap-baris"><div><b data-tetap>${esc(b.nama)}</b>${jumlah(b)}</div>${nilai(b.mt)}</div>`).join('')}
    ${d.belum ? `<p class="tiny muted rekap-ket">${d.belum} laporan belum lengkap atau perlu diperiksa, jadi tidak dihitung.</p>` : ''}
    <p class="tiny muted rekap-ket">Menurut waktu survei akhir. Muat dan bongkar dijumlahkan terpisah.</p>`;
}
async function eksporRekapDraft(bulan) {
  const nb = namaBulan(bulan, 'id-ID');
  const lembar = (mode, judul) => ({ nama: `Per ${judul}`, kolom: ['Bulan', judul, 'Kegiatan', 'Jumlah Laporan', 'Berat Muatan (MT)', 'KGM'],
    baris: rekapDraft(buatan('draft'), bulan, mode).baris.map((b) => [nb, b.nama, ARAH[b.arah], b.n, b.mt, kg(b.mt)]) });
  await unduhXlsx([lembar('kapal', 'Kapal'), lembar('barang', 'Barang')], `SMARTS Rekap Draft Survey ${bulan}.xlsx`);
}

// ------------------------------------------------------------------ lembar
const JENIS = {
  laporan: { judul: 'Rekap Laporan BA', kosong: 'Belum ada laporan BA.', mode: MODE, bulan: () => bulanTersedia(buatan('laporan')), html: htmlRekap, ekspor: eksporRekap },
  sounding: {
    judul: 'Rekap Sounding', kosong: 'Belum ada data sounding.', mode: { tangki: 'Per Tangki', perusahaan: 'Per Perusahaan/Kapal' },
    bulan: () => urutBulan(buatan('sounding').map(bulanS)), html: htmlRekapSounding, ekspor: eksporRekapSounding,
  },
  draft: {
    judul: 'Rekap Draft Survey', kosong: 'Belum ada laporan berat muatan.', mode: { kapal: 'Per Kapal', barang: 'Per Barang' },
    bulan: () => urutBulan(buatan('draft').map(bulanD)), html: htmlRekapDraft, ekspor: eksporRekapDraft,
  },
};

/** jenis = 'laporan', 'sounding', atau 'draft'. */
export function bukaRekap(jenis = 'laporan') {
  const J = JENIS[jenis];
  const daftar = J.bulan();
  if (!daftar.length) { toast(J.kosong); return; }
  const kini = todayIso().slice(0, 7);
  let bulan = daftar.includes(kini) ? kini : daftar[0];
  let mode = Object.keys(J.mode)[0];
  sheet({
    title: J.judul,
    body: `<div class="field"><label for="rekapBulan">Bulan</label><select class="input" id="rekapBulan" data-tetap>${daftar.map((b) =>
      `<option value="${b}"${b === bulan ? ' selected' : ''}>${esc(namaBulan(b))}</option>`).join('')}</select></div>
      <div class="seg" id="segRekap" role="tablist" aria-label="Kelompok rekap">${Object.entries(J.mode)
        .map(([k, v]) => `<button type="button" role="tab" data-m="${k}" aria-selected="${k === mode}" class="${k === mode ? 'active' : ''}">${v}</button>`)
        .join('')}</div>
      <div id="isiRekap"></div>`,
    foot: `<button class="btn secondary" id="btnRekapXlsx">${I.table} Ekspor ke Excel</button>`,
    onMount: (el, close) => {
      $('#isiRekap', el).onclick = (e) => { const b = e.target.closest('[data-kapal]'); if (b) { close(); bukaRekapKapal(b.dataset.kapal); } };
      const gambar = () => { $('#isiRekap', el).innerHTML = J.html(bulan, mode); };
      gambar();
      $('#rekapBulan', el).onchange = (e) => { bulan = e.target.value; gambar(); };
      $('#segRekap', el).onclick = (e) => {
        const b = e.target.closest('button[data-m]');
        if (!b || b.dataset.m === mode) return;
        mode = b.dataset.m;
        pilihSeg($('#segRekap', el), b);
        gambar();
      };
      $('#btnRekapXlsx', el).onclick = () => J.ekspor(bulan).catch((e) => toast(e.message || 'Gagal membuat file Excel', 'err'));
    },
  });
}
