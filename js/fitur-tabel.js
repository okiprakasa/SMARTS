// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Daftar Sounding & Laporan BA berupa tabel dengan panel rincian, untuk laptop.
// Tombol di panel memakai data-a yang sama dengan kartu di HP, jadi ditangani renderList di laporan.js.
import { esc, fmt, fmtRaw, isNum, kgm, parseLocal, waktuPendek } from './util.js';
import { cariPasangan } from './bantuan.js';
import { KONDISI, caraRata, hasil, hasilSurvei, janggal, kondisiSurvei, sah, sahSurvei, waktuDraft } from './draft.js';
import { I } from './ikon.js';
import { $, $$, S } from './inti.js';
import { catatanDraft } from './data.js';
import { bukaLapForm } from './muat.js';
import { desimal, htmlDiterima, htmlKode, renderData } from './laporan.js';
import { tandaiTunda } from './tunda.js';

const urut = { sounding: { k: 'tgl', arah: -1 }, survei: { k: 'tgl', arah: -1 }, draft: { k: 'tgl', arah: -1 }, laporan: { k: 'tgl', arah: -1 } };
const pilih = { sounding: null, survei: null, draft: null, laporan: null };
const nol = (v) => (isNum(v) ? v : -Infinity);
const ref = (r) => r.pairs[0]?.awal || r.pairs[0]?.akhir || {};
const tangkiBa = (r) => [...new Set(r.pairs.map((p) => (p.awal || p.akhir)?.noTangki).filter(Boolean))];
const baDari = (id) => S.laporan.find((r) => r.pairs.some((p) => p.awalId === id || p.akhirId === id));
const kapal = (s) => s.input?.objek === 'kapal';
const tgl = (iso, jam) => {
  const p = parseLocal(iso);
  return `<span class="dt-tgl">${esc(waktuPendek(iso).slice(0, 10))}</span>${jam && p ? `<small data-tetap>${p.hh}.${p.mi}</small>` : ''}`;
};
const bawah = (s) => (s.namaKapal
  ? `<small><span data-tetap>${esc(s.namaKapal)}</span> · <span>${esc(s.isiTangki || '')}</span></small>`
  : `<small data-tetap>${esc(s.perusahaan?.nama || '-')}</small>`);
const tunda = `<span class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></span>`;
const statusBa = (s) => (kapal(s) ? 'Tidak perlu' : baDari(s.id) ? 'Sudah ada' : 'Belum dibuat');

/** Berat muatan draft survey (MT); NaN bila isiannya belum lengkap. */
const muatan = (d) => { const r = hasil(d); return sah(d, r) ? r.muatan : NaN; };
/** Displacement bersih satu survei; NaN bila isiannya belum lengkap atau tidak mungkin. */
const bersih = (d) => { const r = hasilSurvei(d); return sahSurvei(d, r) ? r.bersih : NaN; };
const belumSah = (r) => ((Array.isArray(r.tolak) && r.tolak.length) || (r.awal && janggal(r).length) ? 'Perlu diperiksa' : 'Belum lengkap');
const kondisi = (d) => KONDISI[kondisiSurvei(d)];
const kegiatan = (d) => (d.arah === 'bongkar' ? 'Bongkar' : 'Muat');

// kunci: [judul, isi sel, nilai untuk mengurutkan, kelas]
const KOLOM = {
  sounding: {
    tgl: ['Tanggal', (s) => tgl(s.waktu, true), (s) => s.waktu || ''],
    tangki: ['Tangki', (s) => `<b data-tetap>${esc(s.noTangki)}</b>${bawah(s)}${tunda}`, (s) => s.noTangki || ''],
    metode: ['Metode', (s) => (s.input.metode === 'fraksi' ? 'Fraksi' : 'Interpolasi'), (s) => s.input.metode || ''],
    tinggi: ['Tinggi (mm)', (s) => (isNum(s.hasil.tinggiRata) ? fmt(s.hasil.tinggiRata, desimal(s, 'desTinggi')) : '–'), (s) => nol(s.hasil.tinggiRata), 'n'],
    suhu: ['Suhu (°C)', (s) => (isNum(s.hasil.suhuRata) ? fmt(s.hasil.suhuRata, desimal(s, 'desSuhu')) : '–'), (s) => nol(s.hasil.suhuRata), 'n'],
    massa: ['Massa (KGM)', (s) => `<b>${kgm(s.hasil.massaMT)}</b>`, (s) => nol(s.hasil.massaMT), 'n'],
    ba: ['Laporan BA', (s) => `<span class="dt-st${kapal(s) ? '' : baDari(s.id) ? ' ada' : ' belum'}">${statusBa(s)}</span>`, statusBa],
  },
  survei: {
    tgl: ['Tanggal', (d) => tgl(waktuDraft(d), true), waktuDraft],
    kapal: ['Kapal', (d) => `<b data-tetap>${esc(d.namaKapal || '-')}</b><small data-tetap>${esc(d.perusahaan || d.lokasi || '-')}</small>${tunda}`, (d) => d.namaKapal || ''],
    kondisi: ['Kondisi', kondisi, kondisi],
    sarat: ['Draft rata-rata (m)', (d) => { const q = hasilSurvei(d).sarat?.qm; return isNum(q) ? fmt(q, 4) : '–'; }, (d) => nol(hasilSurvei(d).sarat?.qm), 'n'],
    massa: [
      'Displacement bersih (MT)',
      (d) => { const v = bersih(d); return isNum(v) ? `<b>${fmt(v, 3)}</b>` : `<span class="dt-st belum">${belumSah(hasilSurvei(d))}</span>`; },
      (d) => nol(bersih(d)), 'n',
    ],
  },
  draft: {
    tgl: ['Tanggal', (d) => tgl(waktuDraft(d), true), waktuDraft],
    kapal: ['Kapal', (d) => `<b data-tetap>${esc(d.namaKapal || '-')}</b><small data-tetap>${esc(d.perusahaan || d.lokasi || '-')}</small>${tunda}`, (d) => d.namaKapal || ''],
    barang: ['Barang', (d) => `<span data-tetap>${esc(d.barang || '-')}</span>`, (d) => d.barang || ''],
    arah: ['Kegiatan', kegiatan, kegiatan],
    massa: ['Massa (KGM)', (d) => { const v = muatan(d); return isNum(v) ? `<b>${kgm(v)}</b>` : `<span class="dt-st belum">${belumSah(hasil(d))}</span>`; }, (d) => nol(muatan(d)), 'n'],
  },
  laporan: {
    tgl: ['Tanggal', (r) => tgl(r.tglBaPfp), (r) => r.tglBaPfp || ''],
    nomor: ['Nomor BA', (r) => `${r.noBaPfp
      ? `<b data-tetap>${esc(r.noBaPfp)}</b>`
      : '<span class="badge badge-tunggu">Menunggu nomor BA</span>'}<small data-tetap>${esc(ref(r).perusahaan?.nama || '-')}</small>${tunda}`, (r) => r.noBaPfp || ''],
    tangki: ['Tangki', (r) => { const t = tangkiBa(r); return `<span data-tetap>${esc(t.slice(0, 2).join(', '))}${t.length > 2 ? ` +${t.length - 2}` : ''}</span>`; }, (r) => tangkiBa(r)[0] || ''],
    barang: ['Barang', (r) => `<span data-tetap>${esc(r.produk || '-')}</span>`, (r) => r.produk || ''],
    massa: ['Massa (KGM)', (r) => `<b>${kgm(r.totalMT)}</b>`, (r) => nol(r.totalMT), 'n'],
  },
};

const banding = (a, b) => (typeof a === 'number' ? a - b : String(a).localeCompare(String(b), 'id', { numeric: true }));
/** Data dengan nilai yang sama tetap pada urutan aslinya. */
function urutkan(jenis, list) {
  const { k, arah } = urut[jenis];
  const nilai = KOLOM[jenis][k][2];
  return [...list].sort((a, b) => arah * banding(nilai(a), nilai(b)));
}

const fakta = (l) => `<dl class="dt-fakta">${l.filter(([, v]) => v)
  .map(([j, v]) => `<div><dt>${j}</dt><dd${['Metode', 'Kegiatan', 'Kondisi'].includes(j) ? '' : ' data-tetap'}>${v}</dd></div>`)
  .join('')}</dl>`;
const kaki = (x, j, ubah = true) => `<div class="dt-dua">${ubah ? `<button type="button" class="btn ghost" data-a="edit${j}" data-id="${x.id}">${I.edit} Ubah data</button>` : ''}
    <button type="button" class="btn danger-ghost" data-a="del${j}" data-id="${x.id}">${I.trash} Hapus</button></div>`;
function panelSounding(s) {
  const h = s.hasil;
  const ba = baDari(s.id);
  return `<h2>Tangki ${esc(s.noTangki)}</h2><p class="dt-sub">${bawah(s)}<small>${esc(waktuPendek(s.waktu, s.tz))}</small></p>
    <p class="dt-massa"><small>Massa cairan</small><b data-tetap>${kgm(h.massaMT)} <em>KGM</em></b>${htmlKode(s.verifikasi)}</p>${htmlDiterima(s)}
    ${fakta([['Tinggi rata-rata', isNum(h.tinggiRata) && `${fmt(h.tinggiRata, desimal(s, 'desTinggi'))} mm`],
      ['Suhu rata-rata', isNum(h.suhuRata) && `${fmt(h.suhuRata, desimal(s, 'desSuhu'))} °C`],
      ['Volume', isNum(h.volumeKL) && `${fmt(h.volumeKL, 3)} KL`], ['vcf' in s.input ? 'Density 15 °C' : 'Density', isNum(s.input.density) && fmtRaw(s.input.density)], ['Metode', s.input.metode === 'fraksi' ? 'Fraksi' : 'Interpolasi']])}
    ${kapal(s)
      ? ''
      : ba
      ? `<button type="button" class="btn" data-ba="${ba.id}">${I.doc} Lihat Laporan BA</button>`
      : `<button type="button" class="btn" data-buat="${s.id}">${I.docPlus} Buat Laporan BA</button>`}
    <button type="button" class="btn ${kapal(s) ? '' : 'secondary'}" data-a="pdfS" data-id="${s.id}">${I.pdf} ${s.verifikasi?.usang ? 'Cetak Ulang' : 'Laporan Hitung'}</button>
    ${kapal(s) ? `<button type="button" class="btn secondary" data-a="rekapS" data-id="${s.id}">${I.kapal} Rekap Tangki Kapal</button>` : `<button type="button" class="btn secondary" data-a="contohS" data-id="${s.id}">${s.contoh ? I.centang : I.flask} Lembar Contoh</button>`}
    ${kaki(s, 'S')}`;
}
function panelLaporan(r) {
  return `<h2 class="dt-nomor">${r.noBaPfp
    ? `<span data-tetap>${esc(r.noBaPfp)}</span>`
    : 'Menunggu nomor BA'}</h2><p class="dt-sub"><small data-tetap>${esc(ref(r).perusahaan?.nama || '-')}</small><small>${esc(waktuPendek(r.tglBaPfp).slice(0, 10))}</small></p>
    <p class="dt-massa"><small>Massa cairan</small><b data-tetap>${kgm(r.totalMT)} <em>KGM</em></b>${htmlKode(r.verifikasi)}</p>${htmlDiterima(r)}
    ${fakta([['Tangki', esc(tangkiBa(r).join(', '))], ['Barang', esc(r.produk || '')], ['Sarana Pengangkut', esc(r.sarkut || '')]])}
    <button type="button" class="btn" data-a="pdfL" data-id="${r.id}">${I.pdf} ${r.verifikasi?.usang ? 'Cetak Ulang' : 'Cetak PDF BA'}</button>
    <button type="button" class="btn secondary" data-a="bandingL" data-id="${r.id}">${I.timbang} Bandingkan Jumlah</button>
    ${kaki(r, 'L', !r.diterima)}`;
}

function panelDraft(d) {
  const r = hasil(d); const v = muatan(d); const id = esc(d.id);
  const mt = (x) => isNum(x) && `${fmt(x, 3)} MT`;
  const ubah = (kelas, teks) => `<button type="button" class="btn ${kelas}" data-a="editD" data-id="${id}">${I.edit} ${teks}</button>`;
  return `<h2 data-tetap>${esc(d.namaKapal || '-')}</h2><p class="dt-sub"><small data-tetap>${esc(d.barang || '-')}</small><small>${esc(waktuPendek(waktuDraft(d), d.tz))}</small></p>
    <p class="dt-massa"><small>Berat muatan</small>${isNum(v) ? `<b data-tetap>${kgm(v)} <em>KGM</em></b>${htmlKode(d.verifikasi)}` : `<span>${belumSah(r)}</span>`}</p>${htmlDiterima(d)}
    ${fakta([['Kegiatan', kegiatan(d)], ['Lokasi', esc(d.lokasi || '')], ['Displacement awal', mt(r.awal.bersih)], ['Displacement akhir', mt(r.akhir.bersih)], ['Konstanta kapal', mt(r.konstanta)]])}
    ${isNum(v) ? `<button type="button" class="btn" data-a="pdfD" data-id="${id}">${I.pdf} ${d.verifikasi?.usang ? 'Cetak Ulang' : 'Laporan Berat Muatan'}</button>
    <button type="button" class="btn secondary" data-a="bandingD" data-id="${id}">${I.timbang} Bandingkan Jumlah</button>` : ubah('', 'Periksa Laporan')}
    ${kaki({ id }, 'D', isNum(v))}${catatanDraft()}`;
}
function panelSurvei(d) {
  const r = hasilSurvei(d); const v = bersih(d); const id = esc(d.id);
  const mt = (x) => isNum(x) && `${fmt(x, 3)} MT`; const mm = (x) => isNum(x) && `${fmt(x, 3)} m`;
  return `<h2 data-tetap>${esc(d.namaKapal || '-')}</h2><p class="dt-sub"><small data-tetap>${esc(d.barang || '-')}</small><small>${esc(waktuPendek(waktuDraft(d), d.tz))}</small></p>
    <p class="dt-massa"><small>Displacement bersih</small>${isNum(v) ? `<b data-tetap>${fmt(v, 3)} <em>MT</em></b>${htmlKode(d.verifikasi)}` : `<span>${belumSah(r)}</span>`}</p>${htmlDiterima(d)}
    ${fakta([['Kondisi', kondisi(d)], ['Lokasi', esc(d.lokasi || '')], [caraRata(d.kapal).nama, isNum(r.sarat?.qm) ? `${fmt(r.sarat.qm, 4)} m` : mm(NaN)], ['Trim', mm(r.sarat?.trim)], ['Muatan + konstanta', mt(r.isi)]])}
    ${isNum(v)
      ? `${kondisiSurvei(d) === 'antara'
        ? `<button type="button" class="btn" data-a="antaraV" data-id="${id}">${I.riwayat} Muatan Sementara</button>`
        : `<button type="button" class="btn" data-a="lapV" data-id="${id}">${I.docPlus} Buat Laporan</button>`}<button type="button" class="btn secondary"
        data-a="pdfV" data-id="${id}">${I.pdf} ${d.verifikasi?.usang ? 'Cetak Ulang' : 'Cetak Laporan Berat Kapal'}</button>`
      : `<button type="button" class="btn" data-a="editV" data-id="${id}">${I.edit} Lanjutkan Mengisi</button>`}
    ${kaki({ id }, 'V', isNum(v))}${catatanDraft()}`;
}
const PANEL = { sounding: panelSounding, survei: panelSurvei, draft: panelDraft, laporan: panelLaporan };
const NAMA = { sounding: 'Laporan Hitung', survei: 'Laporan Berat Kapal', draft: 'Laporan Berat Muatan', laporan: 'Laporan BA' };

/** Tulis tabel ke el. total = jumlah semua data sebelum disaring atau dicari. */
export function tulisTabel(el, jenis, list, total) {
  const kolom = Object.entries(KOLOM[jenis]);
  const data = urutkan(jenis, list);
  if (!data.some((x) => x.id === pilih[jenis])) pilih[jenis] = data[0].id;
  const { k: kunci, arah } = urut[jenis];
  const belum = jenis === 'sounding' ? S.sounding.filter((s) => !kapal(s) && !baDari(s.id)).length : 0;
  $('#subtitle').textContent = belum ? `${belum} sounding belum dibuatkan Laporan BA` : '';
  el.innerHTML = `<div class="dt"><div class="dt-kotak"><div class="dt-gulir"><table role="grid"
    aria-label="${NAMA[jenis]}"><thead><tr>${kolom.map(([k, [judul, , , kelas = '']]) =>
    `<th scope="col" class="kol-${k} ${kelas}" aria-sort="${k !== kunci ? 'none' : arah > 0 ? 'ascending' : 'descending'}"><button type="button"
      data-urut="${k}">${judul}</button></th>`).join('')}</tr></thead>
      <tbody>${data.map((x) => `<tr class="dt-baris" data-id="${esc(x.id)}">${kolom.map(([k, [, isi, , kelas = '']]) => `<td class="kol-${k} ${kelas}">${isi(x)}</td>`)
        .join('')}</tr>`).join('')}</tbody></table></div>
      <p class="dt-kaki" role="status">${list.length === total ? `${total} data` : `${list.length} dari ${total} data`}</p></div>
    <aside class="dt-panel card"></aside></div>`;
  const baris = $$('.dt-baris', el);
  const tandai = (id, fokus) => {
    pilih[jenis] = id;
    for (const b of baris) {
      const ya = b.dataset.id === id;
      b.setAttribute('aria-selected', ya);
      b.tabIndex = ya ? 0 : -1;
      if (ya && fokus) b.focus();
    }
    const x = data.find((d) => d.id === id);
    $('.dt-panel', el).innerHTML = PANEL[jenis](x);
  };
  tandai(pilih[jenis]);
  tandaiTunda();
  $('.dt', el).addEventListener('click', (e) => {
    const u = e.target.closest('[data-urut]')?.dataset.urut;
    if (u) {
      urut[jenis] = { k: u, arah: u === kunci ? -arah : ['tgl', 'tinggi', 'suhu', 'sarat', 'massa'].includes(u) ? -1 : 1 };
      tulisTabel(el, jenis, list, total);
      $(`[data-urut=${u}]`, el).focus();
      return;
    }
    const b = e.target.closest('.dt-baris');
    if (b) { tandai(b.dataset.id); return; }
    const ba = e.target.closest('[data-ba]')?.dataset.ba;
    if (ba) { pilih.laporan = ba; S.dataTab = 'laporan'; S.q = ''; S.saring.mode = 'semua'; renderData(); return; }
    const s = S.sounding.find((x) => x.id === e.target.closest('[data-buat]')?.dataset.buat);
    if (s) {
      const awal = cariPasangan(s, S.sounding, S.laporan);
      S.dataTab = 'laporan';
      bukaLapForm(null, [awal ? { awalId: awal.id, akhirId: s.id } : { awalId: s.id, akhirId: '' }]);
    }
  });
  $('tbody', el).addEventListener('keydown', (e) => {
    const i = baris.indexOf(e.target.closest('.dt-baris'));
    const ke = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: baris.length - 1 }[e.key];
    if (ke === undefined) return;
    e.preventDefault();
    if (baris[ke]) tandai(baris[ke].dataset.id, true);
  });
}
