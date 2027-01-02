// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Contoh laporan jadi (akun Umum hanya melihat).
// Semua datanya fiktif dan hanya dibuat di memori: tidak masuk database, server, cadangan, ekspor, nomor BA, maupun pilihan sounding.
// PDF-nya bertanda CONTOH di setiap halaman, dan kodenya (contoh-kode.js) bisa dicoba di Cek Kode (lihat.js).
import { LAPORAN_CONTOH, SURVEI_CONTOH, cariContoh } from './contoh-draft.js';
import { qrContoh } from './contoh-kode.js';
import { dataContoh } from './contoh-sounding.js';
import { hasil, hasilSurvei } from './draft.js';
import { esc, fmt, kgm } from './util.js';
import { I } from './ikon.js';
import { kapalBesar, kapalKecil, tangkiBesar, tangkiKecil, tangkiKeluar } from './gambar-layar.js';
import { putarUlang } from './gambar-laporan.js';
import { $, $$, S, umum } from './inti.js';
import { fitur } from './muat.js';
import { sheet, toast } from './lembar.js';
import { tampilkanPdf } from './cetak.js';

export { dataContoh }; // dipakai uji dan intip.mjs

const kapalKah = (s) => s.input.objek === 'kapal';
const tetap = (t) => `<span data-tetap>${esc(t)}</span>`;
const berat = (mt) => `<b class="contoh-berat">${kgm(mt)} KGM</b>`;

/** Satu contoh: gambar kecil (diketuk = gambar besar di bawahnya), keadaan yang dicontohkan, keterangan, dan beratnya. Selain gambarnya, seluruh kartu membuka PDF (.contoh-pdf::after). */
const baris = (jenis, id, skema, rinci, isi, kecil) => `<div class="item-contoh"><button type="button" class="contoh-gbr" data-gambar="${jenis}" data-id="${id}"
      aria-expanded="false" aria-label="Lihat gambar"><span class="contoh-mini">${kecil}</span><span class="contoh-lihat"><span>Gambar</span>${I.chevron}</span></button>
    <div class="contoh-nama">${skema}</div>
    <div class="contoh-isi"><div class="contoh-deret">${rinci.map((x) => (x.startsWith('<span') ? x : `<span>${x}</span>`)).join('')}</div>${isi}</div>
    <button type="button" class="contoh-pdf" data-contoh="${jenis}" data-id="${id}" aria-label="Lihat PDF Contoh">${I.pdf}<span>PDF</span></button>
    <div class="contoh-besar" hidden></div></div>`;
const panah = '<i class="gbr-panah" aria-hidden="true"></i>';
const kartuSounding = (s) => baris('sounding', s.id, s.skema, [`Tangki ${esc(s.noTangki)}`, tetap(kapalKah(s) ? s.namaKapal : s.perusahaan.nama)], berat(s.hasil.massaMT), tangkiKecil(s));
const kartuBa = (r) => {
  const [p] = r.pairs; const g = tangkiKeluar(p.awal, p.akhir);
  return baris('laporan', r.id, r.skema, [tetap(r.produk), `Tangki ${esc(r.pairs.map((x) => x.awal.noTangki).join(', '))}`], berat(r.totalMT), g.awal + panah + g.akhir);
};
const kartuDraft = (d) => {
  const r = hasil(d);
  return baris('draft', d.id, d.skema, [tetap(d.barang), tetap(d.namaKapal)], berat(r.muatan), kapalKecil(d, 'awal', r.awal) + kapalKecil(d, 'akhir', r.akhir));
};
const kartuSurvei = (d) => {
  const r = hasilSurvei(d);
  return baris('survei', d.id, d.skema, [tetap(d.barang), tetap(d.namaKapal)], `<b class="contoh-berat"><span
    data-tetap>${fmt(r.bersih, 3)} MT</span> <small>Displacement bersih</small></b>`, kapalKecil(d, 'awal', r));
};
/** Gambar besar satu contoh, dibuat saat dibuka. Laporan BA: tiap tangki, isinya sebelum dan sesudah barang keluar. */
function gambarBesar(jenis, rec) {
  if (jenis === 'sounding') return tangkiBesar(rec);
  if (jenis !== 'laporan') return kapalBesar(rec, jenis === 'survei' ? hasilSurvei(rec) : hasil(rec));
  return `${rec.pairs.map((p) => {
    const g = tangkiKeluar(p.awal, p.akhir); const no = (p.awal || p.akhir).noTangki;
    const satu = (svg, judul, s) => `<div>${svg}<b>${judul}</b><span data-tetap>${s ? fmt(s.hasil.massaMT, 3) : 0} MT</span></div>`;
    return `<div class="gbr-wadah"><h4>Tangki ${esc(no)}</h4><div class="gbr-ba">${satu(g.awal, 'Sounding awal', p.awal)}${panah}${satu(g.akhir, 'Sounding akhir', p.akhir)}</div></div>`;
  }).join('')}<p class="gbr-kaki">Garis putus-putus = tinggi cairan sebelum barang keluar. Ilustrasi, tidak menurut skala.</p>`;
}

/** Gambar pembeda: satu tangki/kapal = sekali ukur; dua berdampingan, selisihnya kuning = dua kali ukur. Bergerak tiga kali lalu diam (data.css). */
const tangki = (x, h, kelas = '') => `<g transform="translate(${x} 0)"><path class="air ${kelas}" d="M1 ${40 - h}h32v${h}H1z"/><path class="w" d="M1 6v34h32V6"/></g>`;
const kapal = (x, d, kelas = '') =>
  `<g transform="translate(${x} 0)"><path class="air" d="M0 26h36v16H0z"/><g class="${kelas}"><path class="kp" d="M2 ${16 + d}h32l-5 12H7zM8 ${10 + d}h7v6H8z"/></g></g>`;
const gambar = (isi) => `<svg viewBox="0 0 92 46" aria-hidden="true">${isi}</svg>`;
const GAMBAR = {
  coHitung: gambar(tangki(29, 24)),
  coBa: gambar(`${tangki(4, 28)}${tangki(54, 10, 'turun')}<path class="beda muncul" d="M55 12h32v18H55z"/><path class="batas muncul" d="M38 12h16"/>`),
  coSurvei: gambar(kapal(28, 4)),
  coDraft: gambar(`${kapal(4, 0)}${kapal(52, 8, 'turun')}<path class="beda muncul" d="M69 17h14l2 7H67z"/><path class="batas muncul" d="M40 16h48"/>`),
};

const CATATAN_KAPAL = '<p class="tiny muted contoh-kaki">Hasil sounding tangki kapal dicetak sebagai Laporan Hitung. Laporan BA hanya memakai tangki darat.</p>';

/** Contoh hanya untuk dilihat, jadi PDF-nya langsung dibuka. Lembar "PDF siap" tetap ada di belakangnya, untuk browser yang menolak membuka sendiri. */
function langsungBuka() {
  const a = $$('#sheet-root a[target="_blank"][href^="blob:"]').at(-1);
  if (a) window.open(a.href, '_blank');
}
function pasangTombol(el, d) {
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-contoh]');
    if (!b || b.disabled) return;
    b.disabled = true;
    try {
      if (['draft', 'survei'].includes(b.dataset.contoh)) {
        const m = await fitur('lapdraft');
        await m[b.dataset.contoh === 'draft' ? 'cetakDraft' : 'cetakSurvei'](cariContoh(b.dataset.id));
        langsungBuka();
        return;
      }
      const rec = d[b.dataset.contoh].find((x) => x.id === b.dataset.id);
      const { pdfLaporanHitung, pdfLaporanBa } = await import('./reports.js');
      const opsi = { contoh: true, verifikasi: qrContoh(rec.id) };
      if (b.dataset.contoh === 'laporan') {
        const doc = await pdfLaporanBa(rec, { ...opsi, jenisBarangDiBa: S.settings.jenisBarangDiBa });
        tampilkanPdf(doc.output(), `CONTOH Laporan BA ${rec.pairs.length} tangki.pdf`, `Contoh BA ${rec.noBaPfp}`);
      } else {
        const doc = await pdfLaporanHitung(rec, opsi);
        tampilkanPdf(doc.output(), `CONTOH Laporan Hitung Tangki ${rec.noTangki}.pdf`, `Contoh Laporan Hitung Tangki ${rec.noTangki}`);
      }
      langsungBuka();
    } catch (err) { console.error(err); toast('Gagal membuat PDF: ' + err.message, 'err'); } finally { b.disabled = false; }
  });
}

/** Buka atau tutup gambar besar satu kartu. */
function bukaGambar(b, d, buka) {
  const besar = $('.contoh-besar', b.closest('.item-contoh')); const { gambar: jenis, id } = b.dataset;
  if (buka && !besar.innerHTML) besar.innerHTML = gambarBesar(jenis, d[jenis]?.find((x) => x.id === id) || cariContoh(id));
  besar.hidden = !buka; b.setAttribute('aria-expanded', String(buka));
  if (buka) putarUlang(besar);
}

/** Laporannya dari sekali ukur, atau dari selisih dua kali ukur. */
const labelUkur = (dua) => `<span class="kali-ukur${dua ? ' dua' : ''}">${dua ? '2× ukur' : '1× ukur'}</span>`;

/** Semua contoh dalam satu lembar (dari Panduan atau daftar kosong): tiap barang satu kelompok, kiri sekali ukur dan kanan dua kali ukur, contohnya tampil di bawah kotak.
 *  jenis: yang langsung terpilih ('sounding', 'laporan', 'draft', 'survei'). */
export async function bukaContohLaporan(jenis) {
  const d = dataContoh();
  const kelompok = [
    ['Cairan di tangki', [
      ['coHitung', 'Laporan Hitung', 'Isi tangki saat diukur', d.sounding.map(kartuSounding), CATATAN_KAPAL],
      ['coBa', 'Laporan BA', 'Ukur sekali lagi, lalu dihitung selisihnya', d.laporan.map(kartuBa), '']]],
    ['Curah padat di kapal', [
      ['coSurvei', 'Laporan Berat Kapal', 'Berat kapal saat diukur', SURVEI_CONTOH.map(kartuSurvei), ''],
      ['coDraft', 'Laporan Berat Muatan', 'Ukur sekali lagi, lalu dihitung selisihnya', LAPORAN_CONTOH.map(kartuDraft), '']]],
  ];
  const awal = { sounding: 'coHitung', laporan: 'coBa', draft: 'coDraft', survei: 'coSurvei' }[jenis];
  const kotak = ([id, judul, ket], i) =>
    `<button type="button" class="contoh-jenis" data-jenis="${id}" aria-expanded="false"
      aria-controls="${id}">${labelUkur(i)}${GAMBAR[id]}<b>${judul}</b><small>${ket}</small></button>`;
  sheet({
    title: 'Contoh Laporan Jadi',
    body: `<p class="small muted contoh-pembuka">Data fiktif, tidak tersimpan. Kode atau QR di PDF-nya bisa dicoba di Cek Kode Dokumen.</p>${umum()
      ? '<p class="small muted contoh-pembuka">Membuat laporan perlu akun Pegawai.</p>'
      : ''}
      ${kelompok.map(([barang, isi]) => `<div class="contoh-kelompok"><h3>${barang}</h3><div class="contoh-kisi">${isi.map(kotak).join('')}</div></div>`).join('')}
      <p class="small muted contoh-ketuk">Ketuk salah satu untuk melihat contohnya.</p>
      ${kelompok.flatMap(([, isi]) => isi)
        .map(([id, judul, , isi, kaki]) =>
          `<section class="contoh-bagian" id="${id}" hidden><h3><span>${judul}</span><span class="badge">${isi.length} contoh</span></h3><div
            class="contoh-daftar">${isi.join('')}</div>${kaki}</section>`)
        .join('')}`,
    onMount: (el) => {
      const badan = $('.sheet-body', el);
      pasangTombol(badan, d);
      const pilih = (id) => {
        for (const b of badan.querySelectorAll('.contoh-jenis')) b.setAttribute('aria-expanded', String(b.dataset.jenis === id));
        for (const s of badan.querySelectorAll('.contoh-bagian')) s.hidden = s.id !== id;
        const bagian = $(`#${id}`, badan); const pertama = $('.contoh-gbr', bagian);
        if (!$('.contoh-gbr[aria-expanded=true]', bagian)) bukaGambar(pertama, d, true); // satu gambar besar langsung terlihat
        putarUlang(bagian);
        $('.contoh-ketuk', badan).hidden = true;
        $(`#${id}`, badan).scrollIntoView({ block: 'start' });
      };
      badan.addEventListener('click', (e) => { const b = e.target.closest('[data-jenis]'); if (b) pilih(b.dataset.jenis); const g = e.target.closest('[data-gambar]'); if (g) bukaGambar(g, d, g.getAttribute('aria-expanded') !== 'true'); });
      if (awal) pilih(awal);
    },
  });
}
