// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Contoh laporan jadi (akun Umum hanya melihat).
// Semua datanya fiktif dan hanya dibuat di memori: tidak masuk database, server, cadangan, ekspor, nomor BA, maupun pilihan sounding.
// PDF-nya bertanda CONTOH di setiap halaman, dan kodenya (contoh-kode.js) bisa dicoba di Cek Kode (lihat.js).
import { LAPORAN_CONTOH, SURVEI_CONTOH, cariContoh } from './contoh-draft.js';
import { qrContoh } from './contoh-kode.js';
import { dataContoh } from './contoh-sounding.js';
import { hasil, hasilSurvei } from './draft.js';
import { esc, fmt, kgm } from './util.js';
import { $, $$, I, S, fitur, sheet, tampilkanPdf, toast, umum } from './app.js';

export { dataContoh }; // dipakai uji dan intip.mjs

const kapalKah = (s) => s.input.objek === 'kapal';
const tetap = (t) => `<span data-tetap>${esc(t)}</span>`;
const berat = (mt) => `<b class="contoh-berat">${kgm(mt)} KGM</b>`;

/** Satu contoh = satu baris: keadaan yang dicontohkan, keterangan, dan beratnya. Seluruh baris bisa diketuk (.contoh-pdf::after). */
const baris = (jenis, id, skema, rinci, isi) => `<div class="item-contoh"><div><div class="contoh-nama">${skema}</div>
    <div class="contoh-deret">${rinci.map((x) => (x.startsWith('<span') ? x : `<span>${x}</span>`)).join('')}</div>${isi}</div>
    <button type="button" class="contoh-pdf" data-contoh="${jenis}" data-id="${id}" aria-label="Lihat PDF Contoh">${I.pdf}<span>PDF</span></button></div>`;
const kartuSounding = (s) => baris('sounding', s.id, s.skema, [`Tangki ${esc(s.noTangki)}`, tetap(kapalKah(s) ? s.namaKapal : s.perusahaan.nama)], berat(s.hasil.massaMT));
const kartuBa = (r) => baris('laporan', r.id, r.skema, [tetap(r.produk), `Tangki ${esc(r.pairs.map((p) => p.awal.noTangki).join(', '))}`], berat(r.totalMT));
const kartuDraft = (d) => baris('draft', d.id, d.skema, [tetap(d.barang), tetap(d.namaKapal)], berat(hasil(d).muatan));
const kartuSurvei = (d) => baris('survei', d.id, d.skema, [tetap(d.barang), tetap(d.namaKapal)], `<b class="contoh-berat"><span data-tetap>${fmt(hasilSurvei(d).bersih, 3)} MT</span> <small>Displacement bersih</small></b>`);

/** Gambar kecil bentuk laporannya, supaya tiap jenis langsung dikenali. */
const garis = (y, x2 = 42, x1 = 8) => `<path class="g" d="M${x1} ${y}H${x2}"/>`;
const kepala = '<path class="k" d="M14 10H36"/><path class="g" d="M18 14.5H32"/>';
const kapalKecil = (y) => `<path class="w" d="M11 ${y}h28l-4 7H15zM22 ${y}v-5h8v5"/><path class="a" d="M8 ${y + 10}c3-2 5.500-2 8.500 0s5.500 2 8.500 0 5.500-2 8.500 0 5.500 2 8.500 0"/>`;
const lembaran = (isi) => `<svg class="contoh-lembar" viewBox="0 0 50 66" aria-hidden="true"><path class="l" d="M4 2h33l9 9v53H4z"/><path class="l" d="M37 2v9h9"/>${isi}</svg>`;
const GAMBAR = {
  coHitung: lembaran(`${kepala}<ellipse class="w" cx="25" cy="22.500" rx="9" ry="2.800"/><path class="w" d="M16 22.500v12c0 1.600 4 2.800 9 2.800s9-1.200 9-2.800v-12"/><path class="a" d="M16 29.500c3-1.600 6-1.600 9 0s6 1.600 9 0"/>${garis(44)}${garis(49)}<path class="b" d="M8 53.500h34v6H8z"/>`),
  coBa: lembaran(`${kepala}${garis(21)}${garis(25.5)}${garis(30, 34)}<path class="b" d="M8 34.500h34v6H8z"/><path class="w" d="M9 53c2-5 4-5 4-1s2 2 3-1 2 0 4 1M29 53c2-5 4-5 4-1s2 2 3-1 2 0 4 1"/>${garis(58, 21)}${garis(58, 42, 29)}`),
  coDraft: lembaran(`${kepala}${kapalKecil(24)}${garis(42, 22)}${garis(47, 22)}${garis(42, 42, 28)}${garis(47, 42, 28)}<path class="b" d="M8 53h34v6H8z"/>`),
  coSurvei: lembaran(`${kepala}${kapalKecil(24)}${garis(42)}${garis(47)}${garis(52)}${garis(57, 28)}`),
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
      if (['draft', 'survei'].includes(b.dataset.contoh)) { const m = await fitur('lapdraft'); await m[b.dataset.contoh === 'draft' ? 'cetakDraft' : 'cetakSurvei'](cariContoh(b.dataset.id)); langsungBuka(); return; }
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

/** Semua contoh dalam satu lembar (dari Panduan atau daftar kosong): empat jenis laporan yang bisa dibuka satu per satu. jenis: yang langsung terbuka ('sounding', 'laporan', 'draft', 'survei'). */
export async function bukaContohLaporan(jenis) {
  const d = dataContoh();
  const bagian = [
    ['coHitung', 'Laporan Hitung', 'Hasil sounding satu tangki', d.sounding.map(kartuSounding), CATATAN_KAPAL],
    ['coBa', 'Laporan BA', 'Berita acara dari pasangan sounding awal dan akhir', d.laporan.map(kartuBa), ''],
    ['coSurvei', 'Laporan Berat Kapal', 'Dari 1 survei, belum berat muatan', SURVEI_CONTOH.map(kartuSurvei), ''],
    ['coDraft', 'Laporan Berat Muatan', 'Curah padat, dari 2 survei: awal dan akhir', LAPORAN_CONTOH.map(kartuDraft), ''],
  ];
  const buka = { sounding: 'coHitung', laporan: 'coBa', draft: 'coDraft', survei: 'coSurvei' }[jenis];
  sheet({
    title: 'Contoh Laporan Jadi',
    body: `<p class="small muted contoh-pembuka">Semua data di sini fiktif dan tidak tersimpan. PDF-nya bertanda CONTOH di setiap halaman. Kode 10 huruf dan angka atau QR-nya bisa dicoba di Cek Kode Dokumen.</p>${umum() ? '<p class="small muted contoh-pembuka">Membuat laporan perlu akun Pegawai.</p>' : ''}
      ${bagian.map(([id, judul, ket, isi, kaki]) => `<details class="contoh-bagian" id="${id}" name="contoh"${id === buka ? ' open' : ''}><summary>${GAMBAR[id]}<span><b>${judul}</b><small>${ket}</small><span class="badge">${isi.length} contoh</span></span>${I.chevron}</summary><div class="contoh-daftar">${isi.join('')}</div>${kaki}</details>`).join('')}`,
    onMount: (el) => {
      const badan = $('.sheet-body', el);
      pasangTombol(badan, d);
      const ke = (x) => x.scrollIntoView({ block: 'start' });
      if (buka) ke($(`#${buka}`, el));
      // jenis yang lain ikut tertutup, jadi letaknya bergeser: yang baru dibuka dibawa ke atas
      badan.addEventListener('toggle', (e) => { if (e.target.open) ke(e.target); }, true);
    },
  });
}
