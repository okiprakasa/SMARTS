// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Contoh laporan jadi (akun Umum hanya melihat).
// Semua datanya fiktif dan hanya dibuat di memori: tidak masuk database, server, cadangan, ekspor, nomor BA, maupun pilihan sounding.
// PDF-nya bertanda CONTOH di setiap halaman, dan QR-nya mengarah ke keterangan "Ini dokumen contoh" (lihat.js).
import { hitung, hasilPasangan, totalHasil } from './calc.js';
import { dasarTautan } from './alamat.js';
import { CONTOH } from './bantuan.js';
import { LAPORAN_CONTOH, SURVEI_CONTOH, cariContoh } from './contoh-draft.js';
import { hasil, hasilSurvei } from './draft.js';
import { esc, fmt, kgm, parseNum } from './util.js';
import { $, I, S, fitur, kantorProfil, lencanaTgl, saveSettings, sheet, snapKantor, tampilkanPdf, toast, ukurSounding, bukaTujuan, ke, umum } from './app.js';

const PETUGAS = { nama: 'Andi Contoh', nip: '000000000000000000', gol: 'III/a', pangkat: 'Penata Muda', jabatan: 'Pemeriksa Bea dan Cukai Ahli Pertama' };
const PETUGAS2 = { nama: 'Rina Contoh', nip: '000000000000000001', gol: 'II/c', pangkat: 'Pengatur', jabatan: 'Pemeriksa Bea dan Cukai Terampil' };
const PT = { nama: 'PT Contoh Sawit Nusantara', npwp: '0000000000000000', nitku: '', alamat: 'Jl. Contoh No. 1, Kota Contoh' };
const SAKSI = { nama: 'Budi Contoh', jabatan: 'Kepala Gudang' };

/** Tanggal n hari lalu, YYYY-MM-DD. */
const hariLalu = (n) => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Sounding dan Laporan BA contoh, dihitung dengan mesin dan setelan pembulatan yang sama dengan data asli. */
export function dataContoh() {
  const opts = { ...S.settings.opts };
  const kantor = snapKantor(kantorProfil()) || {};
  const tz = kantorProfil()?.tz || 'WIB';
  const sounding = (id, input, lain) => {
    const { err, warn, ok, ...hasil } = hitung(input, opts);
    return { id, input, hasil, opts, tz, kantor, pegawai: PETUGAS, penggunaJasa: SAKSI, perusahaan: PT, lokasi: `Tangki Timbun ${PT.nama}`, cuaca: 'Cerah', catatan: '', emailPetugas: '', ...lain };
  };
  const darat = { suhuKalibrasi: 40, tinggiMeja: 200, muai: 0.0000348, v2: NaN, vFraksi: NaN };
  const kapal = { objek: 'kapal', suhuKalibrasi: NaN, tinggiMeja: NaN, muai: NaN, v2: NaN, vFraksi: NaN };
  const awal1 = sounding('c1', { ...darat, metode: 'interpolasi', tinggi: CONTOH.t.map(parseNum), suhu: CONTOH.s.map(parseNum), v1: parseNum(CONTOH.v1), v2: parseNum(CONTOH.v2), density: parseNum(CONTOH.density) },
    { noTangki: 'T-01', waktu: `${hariLalu(2)}T08:30` });
  const akhir1 = sounding('c2', { ...darat, metode: 'interpolasi', tinggi: [6451, 6452, 6452], suhu: [48, 48, 47], v1: 1937120, v2: 1940032, density: 0.906 },
    { noTangki: 'T-01', waktu: `${hariLalu(2)}T17:15` });
  const awal2 = sounding('c3', { ...darat, metode: 'fraksi', tinggiMeja: 150, tinggi: [8123, 8124, 8123], suhu: [45, 45, 44], v1: 1654210, vFraksi: 600.3, density: 0.8921 },
    { noTangki: 'T-02', waktu: `${hariLalu(1)}T09:10`, cuaca: 'Berawan' });
  const akhir2 = sounding('c4', { ...darat, metode: 'fraksi', tinggiMeja: 150, tinggi: [2210, 2211, 2211], suhu: [43, 43, 42], v1: 472410, vFraksi: 200.1, density: 0.8934 },
    { noTangki: 'T-02', waktu: `${hariLalu(1)}T15:40`, cuaca: 'Berawan' });
  const awal3 = sounding('c5', { ...darat, metode: 'interpolasi', tinggiMeja: 180, tinggi: [4310, 4311, 4311], suhu: [45, 44, 44], v1: 538920, v2: 540120, density: 0.8922 },
    { noTangki: 'T-03', waktu: `${hariLalu(1)}T09:50`, cuaca: 'Berawan' });
  const diKapal = { namaKapal: 'MT Contoh Bahari', lokasi: 'Dermaga Pelabuhan Contoh', penggunaJasa: { nama: 'Capt. Budi Contoh', jabatan: 'Nakhoda' } };
  const ballast = sounding('c6', { ...kapal, metode: 'interpolasi', tinggi: [2345, 2346, 2345], suhu: [29, 29, 28], koreksiTrim: -12, v1: 215150, v2: 216084, density: 1.025 },
    { ...diKapal, noTangki: 'WBT 1P', isiTangki: 'Air Ballast', waktu: `${hariLalu(3)}T10:00` });
  const bahanBakar = sounding('c7', { ...kapal, metode: 'fraksi', tinggi: [1842, 1843, 1842], suhu: [45, 45, 45], koreksiTrim: 5, v1: 98420, vFraksi: 371.2, density: 0.9485 },
    { ...diKapal, noTangki: 'FOT 2S', isiTangki: 'Bahan Bakar', waktu: `${hariLalu(3)}T10:35` });

  const ba = (id, no, hari, pasangan, lain) => {
    const pairs = pasangan.map(([awal, akhir]) => ({ awal, akhir, hasilMT: hasilPasangan(awal?.hasil.massaMT, akhir?.hasil.massaMT) }));
    const tgl = hariLalu(hari);
    return {
      id, pairs, totalMT: totalHasil(pairs.map((p) => p.hasilMT)), kantor, tzAju: tz, lokasiBa: 'Kota Contoh',
      noBaPfp: `BA-${no}/PFP/CONTOH/${tgl.slice(0, 4)}`, noBaPcb: `BA-${no}/PCB/CONTOH/${tgl.slice(0, 4)}`, tglBaPfp: tgl, tglBaPcb: tgl, noInstruksi: '', petugas2: null, saksi2: null, ...lain,
    };
  };
  return {
    sounding: [awal1, awal2, ballast, bahanBakar],
    laporan: [
      ba('b1', '01', 2, [[awal1, akhir1]], { produk: 'RBD Palm Olein', bentuk: 'Cair, kuning jernih', sarkut: 'MT Contoh Samudra V/01', jumlahContoh: '1 botol @ 1.000 ml', waktuAju: `${hariLalu(2)}T17:45`, form3d: 'CONTOH-000001' }),
      ba('b2', '02', 1, [[awal2, akhir2], [awal3, null]], { produk: 'Crude Palm Oil', bentuk: 'Cair kental, jingga kemerahan', sarkut: 'MT Contoh Lautan V/02', jumlahContoh: '2 botol @ 1.000 ml', waktuAju: `${hariLalu(1)}T16:20`, form3d: 'CONTOH-000002', jenisDok: 'peb', petugas2: PETUGAS2, saksi2: { nama: 'Sari Contoh', jabatan: 'Staf Ekspor', perusahaan: PT.nama } }),
    ],
  };
}

const lencana = '<span class="badge badge-contoh">Contoh</span>';
const kapalKah = (s) => s.input.objek === 'kapal';
const label = (...t) => `<div class="contoh-label">${lencana}${t.map((x) => `<span>${x}</span>`).join('')}</div>`;
const nilai = (mt) => `<div class="item-value">${kgm(mt)} KGM<small>${fmt(mt, 3)} MT</small></div>`;
const tombol = (jenis, id) => `<div class="item-actions"><button type="button" class="btn sm secondary" data-contoh="${jenis}" data-id="${id}">${I.pdf} Lihat PDF Contoh</button></div>`;

const kartuSounding = (s) => `<div class="item item-contoh">
    ${label(kapalKah(s) ? 'Tangki Kapal' : 'Tangki Darat', s.input.metode === 'fraksi' ? 'Fraksi' : 'Interpolasi')}
    <div class="item-head ada-tgl">${lencanaTgl(s.waktu)}
      <div><div class="item-title">Tangki ${esc(s.noTangki)}</div><div class="it-pt">${kapalKah(s) ? `<span data-tetap>${esc(s.namaKapal)}</span> · <span>${esc(s.isiTangki)}</span>` : esc(s.perusahaan.nama)}</div></div>
      ${nilai(s.hasil.massaMT)}</div>
    ${ukurSounding(s)}${tombol('sounding', s.id)}</div>`;

const kartuBa = (r) => `<div class="item item-contoh">
    ${label(r.pairs.length > 1 ? `${r.pairs.length} tangki` : '1 tangki', [...new Set(r.pairs.map((p) => p.awal.input.metode))].length > 1 ? 'Fraksi dan Interpolasi' : 'Interpolasi')}
    <div class="item-title item-nomor" data-tetap>${esc(r.noBaPfp)}</div>
    <div class="item-head ada-tgl">${lencanaTgl(r.tglBaPfp)}<div><div class="it-pt">${esc(PT.nama)}</div></div>${nilai(r.totalMT)}</div>
    <div class="it-rinci"><div class="it-meta">${I.tank}<span>Tangki ${esc(r.pairs.map((p) => p.awal.noTangki).join(', '))}</span></div><div class="it-meta kuat">${I.kotak}<span data-tetap>${esc(r.produk)}</span></div><div class="it-meta kapal">${I.kapal}<span data-tetap>${esc(r.sarkut)}</span></div></div>
    ${tombol('laporan', r.id)}</div>`;

const kartuKapal = (d, jenis, tanda, kapan, isi) => `<div class="item item-contoh">
    ${label(...tanda)}
    <div class="item-head ada-tgl">${lencanaTgl(kapan)}<div><div class="item-title" data-tetap>${esc(d.namaKapal)}</div><div class="it-pt" data-tetap>${esc(`${d.barang} · ${d.perusahaan}`)}</div></div>${isi}</div>
    <p class="small muted contoh-skema">${d.skema}</p>${tombol(jenis, d.id)}</div>`;
const kartuDraft = (d) => kartuKapal(d, 'draft', [d.arah === 'bongkar' ? 'Bongkar' : 'Muat', 'Dua survei'], d.akhir.waktu, nilai(hasil(d).muatan));
const kartuSurvei = (d) => kartuKapal(d, 'survei', [d.kondisi === 'akhir' ? 'Survei Akhir' : 'Survei Awal', 'Satu survei'], d.awal.waktu, `<div class="item-value"><span data-tetap>${fmt(hasilSurvei(d).bersih, 3)} MT</span><small>Displacement bersih</small></div>`);

const daftar = (d, jenis) => (jenis === 'laporan' ? d.laporan.map(kartuBa) : d.sounding.map(kartuSounding)).join('');
const CATATAN_KAPAL = '<p class="tiny muted contoh-kaki">Hasil sounding tangki kapal dicetak sebagai Laporan Hitung. Laporan BA hanya memakai tangki darat.</p>';

function pasangTombol(el, d) {
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-contoh]');
    if (!b || b.disabled) return;
    b.disabled = true;
    try {
      if (['draft', 'survei'].includes(b.dataset.contoh)) { const m = await fitur('lapdraft'); await m[b.dataset.contoh === 'draft' ? 'cetakDraft' : 'cetakSurvei'](cariContoh(b.dataset.id)); return; }
      const rec = d[b.dataset.contoh].find((x) => x.id === b.dataset.id);
      const { pdfLaporanHitung, pdfLaporanBa } = await import('./reports.js');
      const situs = new URL('lihat.html', dasarTautan()).href;
      const opsi = { contoh: true, verifikasi: { kode: 'CONTOH', kodeTampil: 'CONTOH', url: `${situs}?v=CONTOH`, situs: situs.replace(/^https?:\/\//, '') } };
      if (b.dataset.contoh === 'laporan') {
        const doc = await pdfLaporanBa(rec, { ...opsi, jenisBarangDiBa: S.settings.jenisBarangDiBa });
        tampilkanPdf(doc.output(), `CONTOH Laporan BA ${rec.pairs.length} tangki.pdf`, `Contoh BA ${rec.noBaPfp}`);
      } else {
        const doc = await pdfLaporanHitung(rec, opsi);
        tampilkanPdf(doc.output(), `CONTOH Laporan Hitung Tangki ${rec.noTangki}.pdf`, `Contoh Laporan Hitung Tangki ${rec.noTangki}`);
      }
    } catch (err) { console.error(err); toast('Gagal membuat PDF: ' + err.message, 'err'); } finally { b.disabled = false; }
  });
}

/** Contoh sudah disembunyikan, tetapi daftarnya masih kosong: jalan pintas ke lembar contoh. */
export function pasangTombolContoh(slot, jenis) {
  slot.className = 'contoh-buka';
  slot.innerHTML = `<button type="button" class="btn secondary">${I.doc} Lihat Contoh Laporan Jadi</button><p class="tiny muted"${ke('Panduan')}>Contoh ini juga ada di menu <b>Panduan</b>.</p>`;
  $('button', slot).onclick = () => bukaContohLaporan(jenis);
}

/** Di bawah "Belum ada data": jenis = 'sounding' atau 'laporan'. */
export function pasangContoh(slot, jenis) {
  const d = dataContoh();
  slot.className = 'contoh-blok';
  slot.innerHTML = `<div class="contoh-kepala"><div><b>Contoh laporan jadi</b><p${ke('Panduan')}>Datanya fiktif dan hilang sendiri setelah ada data asli. Sesudah itu, contoh tetap ada di menu <b>Panduan</b>.</p></div>
      <button type="button" class="btn sm ghost" data-tutup-contoh>Sembunyikan</button></div>
    ${daftar(d, jenis)}${jenis === 'sounding' ? CATATAN_KAPAL : ''}`;
  $('[data-tutup-contoh]', slot).onclick = () => {
    pasangTombolContoh(slot, jenis);
    saveSettings({ contohTutup: true });
    toast('Contoh disembunyikan. Masih ada di menu Panduan.', '', { label: 'Buka', fn: () => bukaTujuan('Panduan') });
  };
  pasangTombol(slot, d);
}

/** Kepala bagian menempel di atas selama bagiannya digulir, jadi selalu terlihat ini contoh laporan yang mana. */
const kepalaBagian = (ikon, judul, ket) => `<div class="contoh-judul"><i aria-hidden="true">${ikon}</i><div><h3>${judul}</h3><p>${ket}</p></div></div>`;
/** Semua contoh dalam satu lembar (dari Panduan atau daftar kosong). jenis: bagian yang langsung dituju ('laporan', 'draft', 'survei'). */
export async function bukaContohLaporan(jenis) {
  const d = dataContoh();
  sheet({
    title: 'Contoh Laporan Jadi',
    body: `<p class="small muted" style="margin:0 0 12px">Semua data di sini fiktif dan tidak tersimpan. PDF-nya bertanda CONTOH di setiap halaman. QR-nya bisa dipindai untuk mencoba pemeriksaannya.</p>${umum() ? '<p class="small muted" style="margin:0 0 12px">Membuat laporan perlu akun Pegawai.</p>' : ''}
      <div class="contoh-lompat"><button type="button" class="chip" data-ke="coHitung">${I.tank} Laporan Hitung (${d.sounding.length})</button><button type="button" class="chip" data-ke="coBa">${I.doc} Laporan BA (${d.laporan.length})</button><button type="button" class="chip" data-ke="coDraft">${I.kapal} Laporan Draft Survey (${LAPORAN_CONTOH.length})</button><button type="button" class="chip" data-ke="coSurvei">${I.kapal} Hasil Survei (${SURVEI_CONTOH.length})</button></div>
      <section class="contoh-bagian" id="coHitung">${kepalaBagian(I.tank, 'Laporan Hitung', 'Hasil sounding satu tangki')}${daftar(d, 'sounding')}${CATATAN_KAPAL}</section>
      <section class="contoh-bagian ba" id="coBa">${kepalaBagian(I.doc, 'Laporan BA', 'Berita acara dari pasangan sounding awal dan akhir')}${daftar(d, 'laporan')}</section>
      <section class="contoh-bagian draft" id="coDraft">${kepalaBagian(I.kapal, 'Laporan Draft Survey', 'Berat curah padat dari survei awal dan akhir')}${LAPORAN_CONTOH.map(kartuDraft).join('')}</section>
      <section class="contoh-bagian draft" id="coSurvei">${kepalaBagian(I.kapal, 'Laporan Hasil Survei', 'Berat kapal dari satu survei saja')}${SURVEI_CONTOH.map(kartuSurvei).join('')}</section>`,
    onMount: (el) => {
      pasangTombol($('.sheet-body', el), d);
      const ke = { laporan: '#coBa', draft: '#coDraft', survei: '#coSurvei' }[jenis];
      if (ke) $(ke, el).scrollIntoView({ block: 'start' });
      $('.contoh-lompat', el).onclick = (e) => {
        const b = e.target.closest('[data-ke]');
        if (b) $(`#${b.dataset.ke}`, el).scrollIntoView({ block: 'start', behavior: 'smooth' });
      };
    },
  });
}
