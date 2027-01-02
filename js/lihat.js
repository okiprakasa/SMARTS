// Halaman laporan web yang dibuka dari QR Code Laporan Hitung (lihat.html#kode).
import './gaya.js';
import { bacaKode, jsonLaporan, jsonBa, dariJsonLaporan, dariJsonBa, samarkan, tautanVerifikasi, POLA_KODE, kodeBersih, kodeTampil, teksPembulatan } from './tautan.js';
import { dasarTautan } from './alamat.js';
import { KODE_CONTOH, idContoh, qrContoh } from './contoh-kode.js';
import { FIREBASE_CONFIG } from './firebase-config.js';
import { kepalaMandiri, htmlRecaptcha } from './appcheck.js';
import { pdfLaporanHitung, pdfLaporanBa, namaFile, namaBa } from './reports.js';
import { hitung, isianLain, tahapLain, DEFAULT_OPTS } from './calc.js';
import { htmlRincianBulat, PENGANTAR_BULAT } from './pembulatan.js';
import { EMAIL_MASUKAN, htmlDisclaimer, htmlKetentuan, htmlPrivasi } from './kebijakan.js';
import { nomorBeta, bulanBeta, suratIkutBeta } from './beta-tanda.js';
import { bahasa, tr } from './bahasa.js'; // bahasa yang dipilih di Setelan (perangkat yang sama)
import { kapalBesar, tangkiBesar } from './gambar-layar.js';
import { fmt, fmtRaw, teksMeja, isNum, kgm, waktuPanjang, waktuPendek, tglPanjang, nipSpasi, formatNpwp, singkatKantor, esc } from './util.js';

const isi = document.getElementById('isi');
// pembaca dokumen (tanpa akun) juga bisa membaca batasan SMARTS; tertutup agar hasil cek tetap yang utama
isi.insertAdjacentHTML('afterend', `<section class="lihat-legal" aria-label="Ketentuan dan disclaimer"><h2>Tentang SMARTS</h2>${[
  ['Disclaimer', htmlDisclaimer()], ['Ketentuan Penggunaan', htmlKetentuan()], ['Kebijakan Privasi', htmlPrivasi()],
]
  .map(([j, h]) => `<details class="acc"><summary>${j}</summary><div class="acc-body">${h}</div></details>`).join('')}${htmlRecaptcha()}</section>`);
// Dibuka dari dalam aplikasi (bingkai di atas aplikasi): tombol atas jadi Kembali, dan pindah halaman tidak menambah
// riwayat, agar Kembali langsung menutup bingkai tanpa memuat ulang aplikasi.
const dalam = (() => { try { return window.parent !== window && window.parent.location.origin === location.origin; } catch { return false; } })();
const pergi = (url) => {
  const u = new URL(url, document.baseURI).href; // lengkap: bila dipanggil aplikasi, alamat relatif dihitung dari halaman aplikasi
  if (dalam) location.replace(u); else location.assign(u);
};
// Laporan Hitung yang dibuka dari Laporan BA membawa kode BA-nya (?v=…&dari=KODE), jadi Kembali menuju BA itu dulu.
const kodeAsal = () => { const k = kodeBersih(new URLSearchParams(location.search).get('dari')); return POLA_KODE.test(k) ? k : ''; };
const kunciGulir = (k) => `gulirBa:${k}`;
/** true bila masih ada Laporan BA untuk dituju. Dipanggil juga oleh aplikasi saat tombol Kembali HP ditekan (lembar.js bukaLihat). */
window.smartsMundur = () => {
  const k = kodeAsal();
  if (!k) return false;
  if (!dalam && new URLSearchParams(document.referrer.split('?')[1] || '').get('v') === k) history.back(); else pergi(`?v=${k}`);
  return true;
};
document.addEventListener('click', (e) => {
  if (e.target.closest('#btnKeBa')) { e.preventDefault(); window.smartsMundur(); return; }
  // tempat membaca di BA diingat, agar Kembali tidak mulai dari atas lagi
  if (e.target.closest('.bc-kode')) try { sessionStorage.setItem(kunciGulir(kodeBersih(new URLSearchParams(location.search).get('v'))), String(scrollY)); } catch { /* penyimpanan diblokir */ }
});
if (dalam) {
  document.documentElement.classList.add('lihat-dalam');
  const atas = document.getElementById('topbar-actions');
  atas.innerHTML = `<button type="button" class="icon-btn tb-kembali" id="btnTutupLihat" aria-label="Kembali ke aplikasi" title="Kembali ke aplikasi">
    <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>`;
  document.querySelector('.brand-icon').replaceWith(document.getElementById('btnTutupLihat')); // tepat di tempat logo, judul tidak bergeser
  document.getElementById('btnTutupLihat').onclick = () => window.smartsMundur() || window.parent.postMessage('smarts:tutupLihat', location.origin);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || e.defaultPrevented) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return;
    e.preventDefault();
    pergi(u.href);
  });
}
const m3 = (v) => `${fmt(v, 3)} m`;
const liter = (v) => `${fmt(v, 3, true)} L`;
const ada = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length) && !(typeof v === 'number' && Number.isNaN(v));

// angka dan satuannya tidak boleh terpisah baris
const rapat = (t) => String(t).replace(/ (?=(?:mm|m|°C|L|KL|MT|KGM|MT\/KL|WIB|WITA|WIT)(?![\w]))/g, '\u00a0');
/** Label di atas isinya, rata kiri. Isian pendek yang berurutan berbagi satu baris; yang panjang (atau sendiri = true) memakai baris penuh. */
function petak(rows) {
  const r = rows.filter((x) => ada(x[1])).map(([l, v, sendiri]) => [l, v, !sendiri && String(v).length <= 17]);
  for (let i = 0; i < r.length; i++) {
    if (r[i][2] && r[i + 1]?.[2]) i++;
    else r[i][2] = false;
  }
  return `<dl class="petak">${r.map(([l, v, pendek]) => `<div${pendek ? '' : ' class="penuh"'}><dt>${esc(l)}</dt><dd class="num">${esc(rapat(v))}</dd></div>`).join('')}</dl>`;
}
/** Hasil akhir dalam panel berwarna: MT besar, KGM di bawahnya. asal = hitungannya. */
const jumlah = (judul, mt, asal = '') => (Number.isFinite(mt) ? `<div class="jumlah"><div><b>${esc(judul)}</b>${asal ? `<small class="num" data-tetap>${esc(rapat(asal))}</small>` : ''}</div>
  <p class="num"><b>${esc(rapat(`${fmt(mt, 3)} MT`))}</b><span>${esc(rapat(`${kgm(mt)} KGM`))}</span></p></div>` : '');
/** Alur perhitungan: nama, hasil, dan dari angka mana hasil itu didapat. tetap = hanya angka dan lambang, tidak diterjemahkan. */
const alir = (rows) => `<ol class="alir">${rows.filter((x) => ada(x[1])).map(([l, v, asal, tetap]) =>
  `<li><div><b>${esc(l)}</b><span class="num">${esc(rapat(v))}</span></div><small class="num"${tetap ? ' data-tetap' : ''}>${esc(asal)}</small></li>`).join('')}</ol>`;
const svg = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IK = {
  gedung: svg('<path d="M4 20.5h16M5.5 20.5V10M18.5 20.5V10M9.8 20.5V10M14.2 20.5V10M3.5 10L12 4l8.5 6z"/>'),
  tinggi: svg('<path d="M12 4v16M8.5 7.5L12 4l3.5 3.5M8.5 16.5L12 20l3.5-3.5"/>'),
  suhu: svg('<path d="M14 13.5V6a2.5 2.5 0 0 0-5 0v7.5a4.5 4.5 0 1 0 5 0z"/><path d="M11.5 10v6"/>'),
  tangki: svg('<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>'),
  tabel: svg('<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M3.5 14.75h17M10 9.5V20"/>'),
  hasil: svg('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5v3M8.5 18h.01M12 18h.01"/>'),
  bulat: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  lencana: svg('<rect x="4" y="6" width="16" height="14.5" rx="3"/><path d="M10 6V3.5h4V6M14.5 11.5H17M14.5 15H17"/><circle cx="9.2" cy="11.8" r="1.8"/><path d="M6.5 17a2.8 2.8 0 0 1 5.4 0"/>'),
  orang: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>'),
  dok: svg('<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19M9 13h6M9 16.5h4"/>'),
  kotak: svg('<path d="M12 3l8 4.3v9.4L12 21l-8-4.3V7.3z"/><path d="M4 7.3l8 4.4 8-4.4M12 11.7V21"/>'),
};
/** Kartu berikon; warna = kelas k-* (biru, ungu, hijau toska, kuning, merah muda, hijau). */
/** Gambar menurut data dokumennya. Data lama yang tidak lengkap: kartunya tidak tampil, isi dokumennya tetap tampil. */
const kartuGambar = (judul, buat) => {
  let g = ''; try { g = buat(); } catch (e) { console.error(e); }
  return g ? kartu(judul, g, 'tangki', 'k-alat') : '';
};
const kartu = (judul, html, ik = 'dok', warna = 'k-sounding') =>
  `<section class="card lihat-kartu"><div class="card-title"><h2><i class="ik ${warna}">${IK[ik] || IK.dok}</i><span>${esc(judul)}</span></h2></div>${html}</section>`;
/** Rata-rata di kanan judul, bacaan per titik (simplo/duplo/triplo, atas/tengah/bawah) dalam satu strip; satu bacaan cukup nilainya di kanan judul. */
function blokBacaan(judul, ik, nilaiUtama, nilai, nama, satuan) {
  const b = nilai.map((v, i) => (Number.isFinite(v) ? [nama[i], fmtRaw(v)] : null)).filter(Boolean);
  return `<div class="bc-blok"><div class="bc-kepala"><span class="bc-ik">${IK[ik]}</span><span class="bc-judul">${esc(judul)}</span><b class="num bc-nilai">${esc(rapat(nilaiUtama))}</b></div>
    ${b.length > 1 ? `<div class="bc-strip">${b.map(([n, v]) => `<div><span>${esc(n)}</span><b class="num">${esc(rapat(`${v} ${satuan}`))}</b></div>`).join('')}</div>` : ''}</div>`;
}

function tampilkan(s, status = '') {
  const i = s.input;
  const h = s.hasil;
  const fraksi = i.metode === 'fraksi';
  const g = s.pegawai;
  const kapal = i.objek === 'kapal';
  const faktor = Number.isFinite(h.faktorKoreksi) ? fmtRaw(Number(h.faktorKoreksi.toPrecision(12))) : '';
  const lain = tahapLain(i, h, { fmt, fmtRaw });
  const namaDensity = 'vcf' in i ? 'Massa Jenis Cairan pada 15 °C' : 'Massa Jenis Cairan';
  const baris = (l) => l.map(([nama, rumus, nilai]) => [nama, nilai, rumus, true]);
  document.title = `Laporan Hitung Tangki ${s.noTangki} — SMARTS`;

  isi.innerHTML = `${status}
    <section class="lihat-hero">
      <div class="lihat-label">${kapal ? 'Isi Tangki' : 'Hasil Akhir Muatan'}</div>
      <div class="lihat-nilai num">${esc(fmt(h.massaMT, 3))} MT</div>
      <div class="lihat-sub num">${esc(kgm(h.massaMT))} KGM · ${esc(fmt(h.volumeKL, 3))} KL</div>
      <div class="lihat-meta">Tangki <b>${esc(s.noTangki)}</b> · ${esc((kapal && s.namaKapal) || s.perusahaan.nama || '-')}</div>
    </section>

    ${kartuGambar('Gambar Tangki', () => tangkiBesar(s))}
    ${kartu('Data Umum', petak([
      ['Nama Kapal', s.namaKapal],
      ['Nomor Tangki', s.noTangki],
      ['Isi Tangki', s.isiTangki],
      ['Cuaca', s.cuaca],
      ['Waktu Sounding', s.waktu ? waktuPanjang(s.waktu, s.tz, true) : ''],
      ['Lokasi Sounding', s.lokasi],
      ['Nama Perusahaan', s.perusahaan.nama],
      ['NPWP', s.perusahaan.npwp ? formatNpwp(s.perusahaan.npwp) : ''],
      ['Alamat Perusahaan', s.perusahaan.alamat],
      ['Kantor', s.kantor.kantor ? singkatKantor(s.kantor.kantor) : ''],
      ['Catatan Lapangan', s.catatan],
    ]), 'gedung', 'k-dokumen')}

    ${kartu('Data Lapangan', blokBacaan(isNum(i.ullageAcuan) ? 'Ullage' : 'Tinggi Cairan', 'tinggi', m3((h.ullageRata ?? h.tinggiRata) / 1000), i.tinggi, ['Simplo', 'Duplo', 'Triplo'], 'mm')
      + blokBacaan('Suhu Cairan', 'suhu', `${fmtRaw(h.suhuRata)} °C`, i.suhu, ['Atas', 'Tengah', 'Bawah'], '°C'), 'tinggi', 'k-sounding')}

    ${kapal ? kartu('Data Tangki', petak([['Koreksi Trim/List', `${fmtRaw(Number.isFinite(i.koreksiTrim) ? i.koreksiTrim : 0)} mm`]]), 'tangki', 'k-alat') : kartu('Data Tangki', petak([
      ['Suhu Kalibrasi Tangki', `${fmtRaw(i.suhuKalibrasi)} °C`],
      ['Tinggi Meja', teksMeja(i.tinggiMeja)],
      ['Koefisien Muai Tangki', fmtRaw(i.muai)],
    ]), 'tangki', 'k-alat')}

    ${kartu('Data Tabel', petak(fraksi
      ? [
        [`Tabel Kalibrasi (${fmt(h.tabel.cmM, 2)} m)`, liter(i.v1)],
        [`Tabel Fraksi (${fmtRaw(h.tabel.sisaMm)} mm)`, liter(h.vFraksi)],
        [namaDensity, `${fmtRaw(i.density)} MT/KL`],
      ]
      : [
        [`Tabel Kalibrasi (${fmt(h.tabel.cmM, 2)} m)`, liter(i.v1)],
        [`Tabel Kalibrasi (${fmt(h.tabel.nextCmM, 2)} m)`, Number.isFinite(i.v2) ? liter(i.v2) : 'Tidak dipakai (sisa 0 mm)'],
        [namaDensity, `${fmtRaw(i.density)} MT/KL`],
      ]), 'tabel', 'k-sampling')}

    ${isianLain(i, fmtRaw).length ? kartu('Data Tambahan', petak(isianLain(i, fmtRaw)), 'tabel', 'k-sampling') : ''}

    ${kartu(`Hasil Perhitungan ${fraksi ? 'Metode Fraksi' : 'Metode Interpolasi'}`, alir([
      ...baris(lain.ullage),
      ['Tinggi Terkoreksi', m3(h.tinggiTerkoreksiM), kapal
        ? `Cairan ${fmtRaw(h.tinggiRata)} mm, koreksi trim/list ${fmtRaw(Number.isFinite(i.koreksiTrim) ? i.koreksiTrim : 0)} mm`
        : `Cairan ${fmtRaw(h.tinggiRata)} mm + meja ${fmtRaw(i.tinggiMeja)} mm`],
      ['Volume App', liter(h.vApp), fraksi
        ? `Tabel kalibrasi ${liter(i.v1)} + tabel fraksi ${liter(h.vFraksi)}`
        : `Tabel kalibrasi pada ${fmt(h.tabel.cmM, 2)} m, ditambah sisa ${fmtRaw(h.tabel.sisaMm)} mm`],
      ...baris(lain.air),
      ['Faktor Koreksi Tangki', !kapal && faktor ? faktor : '', `1 + (${fmtRaw(h.suhuRata)} − ${fmtRaw(i.suhuKalibrasi)}) × ${fmtRaw(i.muai)}`, true],
      [isNum(h.vDinding) ? 'Volume sebelum koreksi atap' : 'Volume Obs', kapal ? '' : liter(h.vDinding ?? h.vObs), `${liter(h.vBersih ?? h.vApp)} × ${faktor}`, true],
      ...baris(lain.atap),
      ['Volume', `${fmt(h.volumeKL, 3)} KL`, `${liter(kapal ? h.vBersih ?? h.vApp : h.vObs)} ÷ 1.000`, true],
      ...baris(lain.minyak),
    ]) + jumlah(kapal ? 'Isi Tangki' : 'Hasil Akhir Muatan', h.massaMT, lain.massa)
      + rincianBulat(s), 'hasil', 'k-barang')}

    ${kartu('Pemeriksa Bea dan Cukai', petak([
      ['Nama', g.nama],
      ['NIP', g.nip ? nipSpasi(g.nip) : ''],
      ['Pangkat/Golongan', [g.pangkat, g.gol].filter(Boolean).join(' / ')],
      ['Jabatan', g.jabatan],
      ['Email', s.emailPetugas],
    ]), 'lencana', 'k-mutu')}

    ${s.penggunaJasa.nama ? kartu('Eksportir/Pengguna Jasa', petak([
      ['Nama', s.penggunaJasa.nama],
      ['Jabatan', s.penggunaJasa.jabatan],
    ]), 'orang', 'k-dokumen') : ''}`;
}

/**
 * Rincian pembulatan tahap demi tahap, dihitung ulang dari data server dengan setelan yang tersimpan.
 * Hanya tampil bila hasil hitung ulang sama persis dengan hasil yang tercatat (laporan lama tanpa setelan lengkap dilewati).
 */
function rincianBulat(s) {
  if (!s.opts) return '';
  const aturan = `<p class="tiny muted lihat-bulat"><b>Pembulatan</b> <span>${esc(teksPembulatan(s.opts))}</span></p>`;
  if (!Number.isFinite(s.opts.desFaktor)) return aturan;
  try {
    const r = hitung(s.input, s.opts);
    if (!r.ok || r.massaMT !== s.hasil.massaMT) return aturan;
    return `<details class="rb-lipat"><summary>Lihat rumus dan pembulatan tiap langkah</summary>${PENGANTAR_BULAT}${htmlRincianBulat(s.input, r, { ...DEFAULT_OPTS, ...s.opts })}${aturan}</details>`;
  } catch (e) { console.warn('rincian pembulatan', e); return aturan; }
}
/** Tautan ke Laporan Hitung sounding yang dipakai BA (kode cek tersimpan saat BA dicetak). */
const tautanHitung = (k, ba) => (POLA_KODE.test(k || '') ? `<a class="bc-kode" href="?v=${esc(k)}${ba ? `&dari=${esc(ba)}` : ''}">Laporan Hitung <b data-tetap>${esc(kodeTampil(k))}</b> ›</a>` : '');

/** Ringkasan Laporan BA (BA-PFP & BA-PCB) dari data verifikasi. */
function tampilkanBa(b, status = '', kodeBa = '') {
  document.title = `${b.noPfp} — SMARTS`;
  isi.innerHTML = `${status}
    <section class="lihat-hero">
      <div class="lihat-label">Jumlah Barang</div>
      <div class="lihat-nilai num">${esc(fmt(b.totalMT, 3))} MT</div>
      <div class="lihat-sub num">${esc(kgm(b.totalMT))} KGM · ${b.tangki.length} tangki</div>
      <div class="lihat-meta">${esc(b.eksportir.nama || '-')}</div>
    </section>
    ${kartu('Berita Acara', petak([
      ['BA Pemeriksaan Fisik', b.noPfp], ['Tanggal BA-PFP', b.tglPfp ? tglPanjang(b.tglPfp) : '', true],
      ['BA Pengambilan Contoh', b.noPcb], ['Tanggal BA-PCB', b.tglPcb ? tglPanjang(b.tglPcb) : '', true],
      [{ peb: 'Nomor PEB', pib: 'Nomor PIB' }[b.dok] || 'Nomor Form 3D', b.form3d], ['Instruksi Pemeriksaan', b.instruksi || '-'],
      ['Kantor', b.kantor ? singkatKantor(b.kantor) : ''],
    ]), 'dok', 'k-sounding')}
    ${kartu('Eksportir & Barang', petak([
      ['Nama Eksportir', b.eksportir.nama], ['NPWP', b.eksportir.npwp ? formatNpwp(b.eksportir.npwp) : ''],
      ['Lokasi', b.lokasi], ['Sarana Pengangkut', b.sarkut], ['Jenis Barang', b.produk], ['Jumlah Contoh', b.jumlahContoh],
    ]), 'kotak', 'k-dokumen')}
    ${b.tangki.map((t, i) => kartu(`Tangki ${i + 1}${t.no ? ' · ' + t.no : ''}`, `<div class="bc-baris"
      data-css="--n:2">${[['Sounding Awal', t.awal], ['Sounding Akhir', t.akhir]].map(([l, x], j) => `<div class="bc-kotak">
        <span>${esc(l)}</span><b class="num">${x ? `${esc(fmt(x.mt, 3))} MT` : 'Kosong'}</b><small>${x
          ? esc(x.w ? waktuPendek(x.w, x.tz) : `${kgm(x.mt)} KGM`)
          : '0 MT'}</small>${tautanHitung(b.kh?.[i]?.[j], kodeBa)}</div>`).join('')}</div>
      ${jumlah('Hasil Sounding', t.mt)}`, 'tangki', 'k-alat')).join('')}
    <p class="small muted">Koreksi suhu, air bebas, atap apung, dan minyak bumi tidak dirinci di Laporan BA. Rinciannya ada di Laporan Hitung tiap sounding.</p>
    ${kartu('Pemeriksa Bea dan Cukai', petak(b.petugas.flatMap((p, i) => [[`Petugas ${i + 1}`, p.nama], ['NIP', p.nip ? nipSpasi(p.nip) : '']])), 'lencana', 'k-mutu')}
    ${kartu('Yang Menyaksikan', petak(b.saksi.flatMap((p, i) => [[`Saksi ${i + 1}`, p.nama], ['Jabatan', p.jabatan], ['Perusahaan', p.perusahaan]])), 'orang', 'k-dokumen')}
    ${b.bulat?.length ? kartu('Pembulatan yang Dipakai', b.bulat.map((t) => `<p class="j-0-0-6 small">${esc(t)}</p>`).join(''), 'bulat', 'k-alat') : ''}`;
}

/** Bentuk lambung hanya disebut bila bukan kapal biasa. */
const lambung = (M, d) => [
  ...(M.bobotTengah(d.kapal) === 4 ? [['Bentuk lambung', M.caraRata(d.kapal).lambung]] : []),
  ...(M.angka(d.kapal).lunas > 0 ? [['Tebal pelat dasar', `${fmtRaw(M.angka(d.kapal).lunas)} mm`]] : []),
];
/** Bacaan dan urutan hitung satu survei; h = hasilnya (hitungKondisi di draft.js). */
function kartuKondisi(M, d, g, h, judul, warna) {
  const mt = (v) => (isNum(v) ? `${fmt(v, 3)} MT` : '');
  const x = M.angka(d[g]); const w = M.bobotTengah(d.kapal);
  if (!h.sarat) return '';
  return kartu(judul, petak([
    ['Waktu pembacaan', x.waktu ? waktuPendek(x.waktu, d.tz) : '', true], ...M.BACAAN.map(([k, l]) => [l, `${fmt(x[k], 3)} m`]),
    ...M.HIDRO.map(([k, l, u]) => [k === 'lcf' ? 'LCF dari tengah kapal, plus ke buritan' : l, isNum(x[k]) ? `${fmtRaw(x[k])} ${u}` : '']), ...(M.adaList(x) ? M.LIST.map(([k, l, u]) => [l, `${fmtRaw(x[k])} ${u}`]) : []),
    ...M.PENGURANG.map(([k, l]) => [l, `${fmt(x[k] || 0, 3)} MT`]),
  ])
      + alir([[M.caraRata(d.kapal).nama, `${fmt(h.sarat.qm, 4)} m`, `(${fmt(h.sarat.h, 4)} + ${fmt(h.sarat.b, 4)} + ${w} × ${fmt(h.sarat.t, 4)}) ÷ ${w + 2}`, true],
        ...(M.angka(d.kapal).lunas > 0 ? [['Draft moulded', `${fmt(M.qmTabel(h.sarat, M.angka(d.kapal)), 4)} m`, 'draft rata-rata − tebal pelat dasar', true]] : []),
        ['Trim', `${fmt(h.sarat.trim, 4)} m`, `${fmt(h.sarat.b, 4)} − ${fmt(h.sarat.h, 4)}`, true],
        ['Koreksi trim 1', mt(h.koreksi1), 'trim × LCF × TPC × 100 ÷ LBP', true], ['Koreksi trim 2', mt(h.koreksi2), 'trim² × 50 × ΔMTC ÷ LBP', true],
        ...(isNum(h.koreksiList) ? [['Koreksi list', mt(h.koreksiList), '6 × ΔTPC × Δdraft', true]] : []),
        ['Displacement terkoreksi', mt(h.dispAir), `${fmt(h.dispTrim, 3)} × ${fmtRaw(x.rho)} ÷ ${fmtRaw(h.rhoTabel)}`, true],
        ['Displacement bersih', mt(h.bersih), `${fmt(h.dispAir, 3)} − ${fmt(h.pengurang, 3)}`, true]]), 'tinggi', warna);
}
/** Data survei, petugas, dan wakil kapal: sama untuk laporan dan hasil satu survei. */
const kartuSurveiUmum = (d) => kartu('Data Survei', petak([
  ['Nama Kapal', d.namaKapal], ['Barang', d.barang], ['Nama Perusahaan', d.perusahaan], ['Lokasi', d.lokasi],
  ['Kantor', d.kantor ? singkatKantor(d.kantor) : ''], ['Catatan', d.catatan],
]), 'gedung', 'k-dokumen');
const kartuPenyusun = (d) => kartu(d.petugas.nip ? 'Pemeriksa Bea dan Cukai' : 'Petugas', petak([['Nama', d.petugas.nama], ['NIP', d.petugas.nip ? nipSpasi(d.petugas.nip) : '']]), 'lencana', 'k-mutu')
  + (d.wakil ? kartu('Nakhoda/Wakil Kapal', petak([['Nama', d.wakil]]), 'orang', 'k-dokumen') : '');

/** Laporan Berat Kapal: satu survei saja (jsonSurvei di draft.js). */
function tampilkanSurvei(d, M, status = '') {
  const r = M.hasilSurvei(d); const kp = M.angka(d.kapal);
  document.title = `Laporan Berat Kapal ${d.namaKapal} — SMARTS`;
  isi.innerHTML = `${status}
    <section class="lihat-hero">
      <div class="lihat-label">Displacement bersih</div>
      <div class="lihat-nilai num">${esc(fmt(d.mt, 3))} MT</div>
      <div class="lihat-sub"><span>Survei ${M.KONDISI[M.kondisiSurvei(d)]}</span> · <span>Satu survei</span></div>
      <div class="lihat-meta"><b data-tetap>${esc(d.namaKapal)}</b> · <span data-tetap>${esc(d.barang || '-')}</span></div>
    </section>
    <p class="small muted">Ini berat kapal dan isinya, bukan berat muatan. Berat muatan dihitung dari selisih survei awal dan akhir.</p>
    ${kartuGambar('Gambar Kapal', () => kapalBesar({ ...d, tunggal: true }, r))}
    ${kartuSurveiUmum(d)}
    ${kartu(
      'Data Kapal',
      petak([...M.KAPAL.map(([k, l, u]) => [l, isNum(kp[k]) ? `${fmtRaw(kp[k])} ${u}` : '']), ...lambung(M, d), ['Muatan + konstanta', isNum(r.isi) ? `${fmt(r.isi, 3)} MT` : '']]),
      'kotak', 'k-alat'
    )}
    ${kartuKondisi(M, d, 'awal', r, 'Bacaan dan Perhitungan', 'k-barang')}
    ${kartuPenyusun(d)}`;
}
/** Laporan Berat Muatan dari data verifikasi (jsonDraft di draft.js). M = modul draft.js. */
function tampilkanDraft(d, M, status = '') {
  const r = M.hasil(d);
  const mt = (v) => (isNum(v) ? `${fmt(v, 3)} MT` : '');
  const kp = M.angka(d.kapal);
  document.title = `Laporan Berat Muatan ${d.namaKapal} — SMARTS`;
  const kondisi = (g, judul, warna) => kartuKondisi(M, d, g, r[g], judul, warna);
  isi.innerHTML = `${status}
    <section class="lihat-hero">
      <div class="lihat-label">Berat muatan</div>
      <div class="lihat-nilai num">${esc(fmt(d.mt, 3))} MT</div>
      <div class="lihat-sub num">${esc(kgm(d.mt))} KGM · <span>${d.arah === 'bongkar' ? 'Bongkar' : 'Muat'}</span></div>
      <div class="lihat-meta"><b data-tetap>${esc(d.namaKapal)}</b> · <span data-tetap>${esc(d.barang || '-')}</span></div>
    </section>
    ${kartuGambar('Gambar Kapal', () => kapalBesar(d, r))}
    ${kartuSurveiUmum(d)}
    ${kartu('Data Kapal', petak([...M.KAPAL.map(([k, l, u]) => [l, isNum(kp[k]) ? `${fmtRaw(kp[k])} ${u}` : '']), ...lambung(M, d), ['Konstanta kapal', mt(r.konstanta)]]), 'kotak', 'k-alat')}
    ${kondisi('awal', 'Kondisi Awal', 'k-barang')}
    ${kondisi('akhir', 'Kondisi Akhir', 'k-sampling')}
    ${kartu('Hasil Perhitungan', jumlah(
      'Berat muatan', d.mt,
      d.arah === 'bongkar' ? `${fmt(r.awal.bersih, 3)} − ${fmt(r.akhir.bersih, 3)}` : `${fmt(r.akhir.bersih, 3)} − ${fmt(r.awal.bersih, 3)}`
    ), 'hasil', 'k-barang')}
    ${kartuPenyusun(d)}`;
}

// ------------------------------------------------------------ verifikasi ke server (tanpa login)
const ikon = { ok: '✓', no: '✕', info: 'i', warn: '!' };
/**
 * Selalu tampil bersama hasil, di atas isi dokumen: apa yang perlu dilakukan pembaca dan apa arti hasil ceknya.
 * cocok = datanya ada di server dan masih berlaku; banding = isinya masih layak dicocokkan; samar = NIP dan NPWP ditutup sebagian.
 */
const catatanCek = ({ cocok = false, banding = true, samar = true } = {}) => `<section class="cek-arti" aria-label="Arti hasil cek">
  ${cocok ? '<div><i class="ya" aria-hidden="true">✓</i><p><b>Seharusnya isinya seperti di bawah ini</b><span>Data ini disimpan server saat dokumen dicetak dari SMARTS dan tidak bisa diubah.</span></p></div>' : ''}
  ${banding ? '<div><i class="aksi" aria-hidden="true">=</i><p><b>Cocokkan dengan dokumen fisik</b><span>Angka dan namanya harus sama. Bila ada yang berbeda, jangan dipakai dulu dan tanyakan ke penerbitnya.</span></p></div>' : ''}
  <div><i aria-hidden="true">!</i><p><b>Bukan pengesahan</b><span>Dokumen baru resmi bila ditandatangani pejabat yang berwenang. QR bukan pengganti tanda tangan, cap, maupun stempel.</span></p></div>
  <p class="cek-kaki">${samar
    ? '<span>Sebagian angka NIP dan NPWP ditutup (*) karena halaman ini bisa dibuka siapa saja.</span> '
    : ''}<span>SMARTS dikembangkan mandiri dan bukan aplikasi resmi instansi mana pun.</span></p></section>`;
const kotak = (jenis, judul, teks) => `<section class="verif verif-${jenis}" role="status">
  <div class="verif-ikon" aria-hidden="true">${ikon[jenis] || '!'}</div>
  <div><div class="verif-judul">${judul}</div><div class="verif-teks">${teks}</div></div></section>`;

function tglTerbit(iso) {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return '';
  return d.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) + ' WIB';
}

async function ambilDokumen(koleksi, kode) {
  if (!FIREBASE_CONFIG) throw Object.assign(new Error('Server verifikasi belum diatur'), { jenis: 'server' });
  const { projectId, apiKey } = FIREBASE_CONFIG;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${koleksi}/${kode}?key=${apiKey}`;
  const headers = await kepalaMandiri();
  let res;
  try { res = await fetch(url, { headers, cache: 'no-store' }); } catch { throw Object.assign(new Error('offline'), { jenis: 'jaringan' }); }
  if (res.status === 404) return null;
  if (res.status === 403 && location.hostname !== 'localhost' && !headers['X-Firebase-AppCheck']) throw Object.assign(new Error('tanda'), { jenis: 'tanda' });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { jenis: 'server' });
  return (await res.json()).fields || {};
}
async function ambilVerifikasi(kode) {
  const f = await ambilDokumen('verifikasi', kode);
  return f && {
    d: f.d?.stringValue, email: f.email?.stringValue || '', dibuat: f.dibuat?.timestampValue || '',
    status: f.status?.stringValue || '', statusPada: f.statusPada?.timestampValue || '', alasan: f.alasan?.stringValue || '',
    pengganti: f.pengganti?.stringValue || '', penggantiPada: f.penggantiPada?.timestampValue || '',
  };
}

// ------------------------------------------------------------ cetak PDF dari halaman ini
/** Tombol kembali ke kolom kode & cetak PDF. catatan = alasan PDF tidak tersedia. */
const tombolAksi = (catatan = '') => `<div class="lihat-aksi">
  ${kodeAsal() ? `<a class="selebar-kisi btn secondary" id="btnKeBa" href="?v=${kodeAsal()}">← Kembali ke Laporan BA</a>` : ''}
  <a class="btn ghost" href="lihat.html">← Cek kode lain</a>
  ${catatan ? catatan.trim() && `<p class="sekolom tiny muted">${esc(catatan)}</p>`
    : '<a class="btn" id="btnPdf" aria-disabled="true" target="_blank" rel="noopener">Menyiapkan PDF…</a>'}</div>`;

/** PDF disusun dari data server dengan tata letak yang sama seperti di aplikasi, lalu dipasang ke tombol. */
async function siapkanPdf(kode, buat, nama) {
  const a = document.getElementById('btnPdf');
  if (!a) return;
  try {
    const v = { kode, url: tautanVerifikasi(kode), kodeTampil: kodeTampil(kode), situs: new URL('lihat.html', dasarTautan()).href.replace(/^https?:\/\//, '') };
    const doc = await buat(v);
    a.href = URL.createObjectURL(new File([doc.output()], nama, { type: 'application/pdf' }));
    a.textContent = 'Cetak PDF';
    a.removeAttribute('aria-disabled');
  } catch (e) {
    console.error('PDF', e);
    a.textContent = 'PDF gagal dibuat';
  }
}

/** Laporan contoh: isinya tampil seperti dokumen asli, di bawah peringatan bahwa datanya fiktif. Tidak menghubungi server. */
async function tampilkanContoh(id) {
  const [C, S, M] = await Promise.all([import('./contoh-draft.js'), import('./contoh-sounding.js'), import('./draft.js')]);
  const d = C.cariContoh(id); const s = d ? null : S.cariSoundingContoh(id);
  if (!d && !s) return false;
  const status = kotak(
    'warn', 'CONTOH: semua data ini fiktif',
    'Kode ini berasal dari laporan contoh SMARTS, hanya untuk mencoba. Nama, perusahaan, dan angkanya karangan, tidak tercatat di server, dan tidak boleh dipakai sebagai dokumen. Pada dokumen asli, di sini tertulis <b>Kode terdaftar di SMARTS</b>.'
  ) + tombolAksi();
  const qr = qrContoh(id); const opsi = { contoh: true, verifikasi: qr };
  if (d) {
    (d.tunggal ? tampilkanSurvei : tampilkanDraft)(JSON.parse(d.tunggal ? M.jsonSurvei(d) : M.jsonDraft(d)), M, status);
    siapkanPdf(
      qr.kode, async () => { const P = await import('./reports-draft.js'); return (d.tunggal ? P.pdfSurvei : P.pdfDraft)(d, opsi); },
      namaFile(d.tunggal ? 'Contoh Laporan Berat Kapal' : 'Contoh Laporan Berat Muatan', d.namaKapal)
    );
  } else if (s.jenis === 'ba') {
    tampilkanBa(samarkan(JSON.parse(jsonBa(s.data, { lengkap: true, jenisDiBa: true, kodeHitung: (x) => KODE_CONTOH[x?.id] || '' }))), status, qr.kode);
    siapkanPdf(qr.kode, () => pdfLaporanBa(s.data, { ...opsi, jenisBarangDiBa: true }), `CONTOH Laporan BA ${s.data.pairs.length} tangki.pdf`);
  } else {
    tampilkan(dariJsonLaporan(JSON.stringify(samarkan(JSON.parse(jsonLaporan(s.data, { bulat: true }))))), status);
    siapkanPdf(qr.kode, () => pdfLaporanHitung(s.data, opsi), `CONTOH Laporan Hitung Tangki ${s.data.noTangki}.pdf`);
  }
  return true;
}

/** Kartu beta tester DraftVision. Datanya hanya bisa ditulis pengelola SMARTS, jadi kartu buatan sendiri tidak akan ditemukan. */
function tampilkanBeta(f, kode) {
  document.title = 'Kartu Beta Tester — SMARTS';
  const berlaku = f.aktif?.booleanValue === true;
  isi.innerHTML = (berlaku
    ? kotak('ok', 'Kartu beta tester asli', 'Kartu ini tercatat di server SMARTS. Cocokkan nama dan nomornya dengan kartu yang Anda lihat. Bila berbeda, kartunya sudah diubah.')
    : kotak('no', 'Kartu sudah tidak berlaku', 'Kartu ini pernah tercatat di server SMARTS, tetapi pemiliknya tidak lagi menjadi beta tester.'))
    + tombolAksi(' ') + kartu('Beta tester DraftVision', petak([
    ['Nama', f.nama?.stringValue, true], ['Nomor', nomorBeta(f.no?.integerValue)], ['Bergabung', bulanBeta(f.sejak?.stringValue, bahasa())], ['Kode kartu', kodeTampil(kode)],
  ]), 'lencana', 'k-mutu')
    + '<p class="small muted">DraftVision adalah fitur baca draft dari video yang sedang diuji di SMARTS. Kartu ini hanya menunjukkan bahwa pemiliknya ikut menguji, bukan tanda pengenal pegawai dan bukan pengesahan instansi.</p>'
    + `<div class="card ikut-beta"><b>Ingin ikut menguji DraftVision?</b><p class="small muted">Jumlah pengujinya terbatas dan dipilih pengembang. Tulis nama, kantor, dan email akun Pegawai SMARTS Anda.</p><a class="btn secondary" href="${suratIkutBeta(EMAIL_MASUKAN)}">Kirim email</a></div>`;
}

/** Versi baru SMARTS yang sudah terunduh di perangkat ini dan tinggal dipasang. Halaman dari versi lama belum tentu mengenal jenis kode yang baru. */
async function versiBaru() {
  const sw = navigator.serviceWorker;
  if (!sw?.controller) return null;
  try {
    const reg = await sw.getRegistration();
    const batas = new Promise((r) => { setTimeout(r, 12000); });
    await Promise.race([reg.update(), batas]);
    const w = reg.installing;
    if (w) await Promise.race([new Promise((r) => { w.addEventListener('statechange', () => { if (w.state !== 'installing') r(); }); }), batas]);
    return reg.waiting;
  } catch { return null; }
}

async function verifikasi(kode) {
  const contoh = idContoh(kode);
  if (contoh || kode === 'CONTOH') { // CONTOH: QR di PDF contoh sebelum tiap contoh punya kodenya sendiri; &c= menyebut contoh draft survey yang mana
    if (await tampilkanContoh(contoh || new URLSearchParams(location.search).get('c'))) return;
    isi.innerHTML = kotak(
      'info', 'Ini dokumen contoh',
      'QR ini berasal dari laporan contoh SMARTS. Datanya fiktif dan tidak tercatat di server. Pada dokumen asli, hasil pemeriksaannya tampil di sini.'
    ) + formKode();
    return;
  }
  const k = kodeTampil(kode);
  if (!POLA_KODE.test(kode)) {
    isi.innerHTML = kotak('no', 'Kode verifikasi tidak valid', `Kode <b>${esc(k)}</b> tidak sesuai format kode SMARTS.`) + formKode();
    return;
  }
  let v;
  try {
    v = await ambilVerifikasi(kode);
    const b = !v && await ambilDokumen('kartuBeta', kode);
    if (b) { tampilkanBeta(b, kode); return; }
  } catch (e) {
    isi.innerHTML = kotak('info', 'Belum dapat memeriksa kode',
      e.jenis === 'jaringan' ? 'Tidak dapat terhubung ke server. Periksa koneksi internet, lalu muat ulang halaman ini.'
        : e.jenis === 'tanda' ? 'Pemeriksaan reCAPTCHA gagal. Coba jaringan lain, misalnya data seluler, lalu coba lagi.'
        : 'Server verifikasi sedang bermasalah. Coba lagi beberapa saat lagi.')
      + '<p class="rata-tengah"><button class="btn primary" id="btnCoba">Coba lagi</button></p>';
    document.getElementById('btnCoba').onclick = () => location.reload();
    return;
  }
  if (!v || !v.d) {
    const baru = await versiBaru();
    if (baru) {
      isi.innerHTML = kotak('info', 'Perbarui SMARTS dulu', 'SMARTS di perangkat ini masih versi lama, jadi kode ini belum bisa dipastikan. Perbarui dulu, lalu periksa kodenya lagi.')
        + '<p class="rata-tengah"><button class="btn primary" id="btnPerbarui">Perbarui SMARTS</button></p>';
      document.getElementById('btnPerbarui').onclick = (e) => {
        e.currentTarget.disabled = true;
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        baru.postMessage('skipWaiting');
      };
      return;
    }
    if (/^CNTH/.test(kode)) { // contoh yang lebih baru daripada versi di perangkat ini: jangan disebut palsu, tetapi juga jangan dianggap sah
      isi.innerHTML = kotak('warn', 'Ini kode contoh, perbarui SMARTS dulu',
        `Kode <b>${esc(k)}</b> berawalan CNTH, yaitu kode laporan contoh, tetapi belum dikenal SMARTS di perangkat ini. Tutup semua tab SMARTS, buka lagi saat ada internet, lalu periksa kodenya lagi. Kode ini tidak tercatat di server. Laporan contoh berisi data fiktif dan tidak boleh dipakai sebagai dokumen.`) + formKode();
      return;
    }
    isi.innerHTML = kotak('no', 'Dokumen TIDAK terdaftar',
      `Kode <b>${esc(k)}</b> tidak ditemukan di SMARTS. Periksa dulu, mungkin kodenya salah ketik.
       Bila sudah benar, dokumen ini kemungkinan palsu atau tidak dibuat dengan SMARTS.`) + formKode();
    return;
  }
  const data = samarkan(JSON.parse(v.d)); // dokumen lama tersimpan dengan NIP dan NPWP lengkap
  v.d = JSON.stringify(data);
  const ba = data?.t === 'ba';
  const satu = data?.t === 'sv'; // hasil satu survei
  const M = satu || data?.t === 'ds' ? await import('./draft.js') : null; // draft survey
  const cetakBa = ba ? dariJsonBa(data) : null;
  const tampil = M ? (st) => (satu ? tampilkanSurvei : tampilkanDraft)(data, M, st) : ba ? (st) => tampilkanBa(data, st, kode) : (st) => tampilkan(dariJsonLaporan(v.d), st);
  const terbit = `Kode <b>${esc(k)}</b> diterbitkan oleh akun <b>${esc(v.email)}</b>${v.dibuat ? ` pada ${esc(tglTerbit(v.dibuat))}` : ''}.`;
  const sejak = (t) => (t ? ` sejak <b>${esc(tglTerbit(t))}</b>` : '');
  const alasan = v.alasan ? ` Keterangan: ${esc(v.alasan)}.` : '';
  const linkBaru = v.pengganti
    ? `<br><a class="j-a10 btn primary" href="?v=${esc(v.pengganti)}${kodeAsal() ? `&dari=${kodeAsal()}` : ''}">Lihat versi terbaru (${esc(kodeTampil(v.pengganti))})</a>` : '';
  let st;
  if (v.status === 'dibatalkan') {
    st = kotak('no', 'Dokumen DIBATALKAN, tidak berlaku',
      `${terbit} Dokumen ini dibatalkan oleh penerbitnya${sejak(v.statusPada)}.${alasan}
       Data di bawah hanya untuk arsip dan tidak boleh dipakai sebagai dasar.`);
  } else if (v.status === 'diubah') {
    st = kotak('warn', 'Dokumen sudah DIUBAH, versi ini tidak berlaku',
      `<span>${terbit} Data dokumen ini diubah oleh penerbitnya${sejak(v.statusPada)}.${alasan}
       ${v.pengganti ? `Versi terbaru diterbitkan${v.penggantiPada ? ` pada ${esc(tglTerbit(v.penggantiPada))}` : ''}.` : 'Versi terbaru belum dicetak ulang.'}
       Data di bawah adalah versi lama.</span>${linkBaru}`);
  } else {
    st = kotak('ok', 'Kode terdaftar di SMARTS', terbit);
  }
  const tanpaPdf = v.status ? 'PDF tidak tersedia karena dokumen ini tidak berlaku.'
    : ba && !cetakBa ? 'PDF tidak tersedia: BA ini terbit sebelum SMARTS 2.10.' : '';
  tampil(st + tombolAksi(tanpaPdf) + catatanCek({ cocok: !v.status, banding: !v.status }));
  if (v.status) isi.classList.add('lihat-usang');
  try {
    const y = ba && sessionStorage.getItem(kunciGulir(kode));
    if (y) { sessionStorage.removeItem(kunciGulir(kode)); scrollTo({ top: +y, behavior: 'instant' }); }
  } catch { /* penyimpanan diblokir */ }
  if (tanpaPdf) return;
  if (M) {
    siapkanPdf(
      kode, async (vf) => (await import('./reports-draft.js'))[satu ? 'pdfSurvei' : 'pdfDraft'](data, { verifikasi: vf }),
      namaFile(satu ? 'Laporan Berat Kapal' : 'Laporan Berat Muatan', data.namaKapal, kodeTampil(kode))
    );
  } else if (ba) {
    siapkanPdf(kode, (vf) => pdfLaporanBa(cetakBa, { jenisBarangDiBa: cetakBa.jenisBarangDiBa, verifikasi: vf }), namaBa(data.noPfp, kodeTampil(kode)));
  } else {
    const s = dariJsonLaporan(v.d);
    s.hasil.faktorKoreksiRaw = s.input.objek === 'kapal' ? 1 : 1 + (s.hasil.suhuRata - s.input.suhuKalibrasi) * s.input.muai; // tidak disimpan di server; sama dengan calc.js
    siapkanPdf(kode, (vf) => pdfLaporanHitung(s, { verifikasi: vf }), namaFile('Laporan Hitung', `Tangki ${s.noTangki}`, kodeTampil(kode)));
  }
}

function formKode(nilai = '') {
  return `<section class="card kode-kartu"><div class="kode-contoh" aria-hidden="true"
    data-tetap><span class="kc-garis"><i></i><i></i><i></i></span><b>XXXXX-XXXXX</b><svg viewBox="0 0 21 21"><path
      d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM14 0h7v7h-7zM15 1v5h5V1zM16 2h3v3h-3zM0 14h7v7H0zM1 15v5h5v-5zM2 16h3v3H2zM9 0h2v2H9zM12 1h1v3h-1zM9 4h2v1H9zM10 6h3v2h-3zM0 9h3v1H0zM4 8h2v3H4zM8 9h2v3H8zM12 10h3v1h-3zM17 8h2v3h-2zM20 9h1v3h-1zM1 12h2v1H1zM9 14h3v1H9zM14 13h2v2h-2zM18 13h3v2h-3zM8 17h2v3H8zM12 16h2v2h-2zM15 17h3v1h-3zM19 16h2v2h-2zM12 19h2v2h-2zM16 19h1v2h-1zM18 19h3v1h-3z"
      fill="currentColor" fill-rule="evenodd"/></svg></div>
    <h2>Masukkan kode dokumen</h2>
    <p class="small muted">10 huruf dan angka di samping QR pada laporan atau BA.</p>
    <form id="fKode">
      <div class="kode-isian"><input id="inKode" class="input" placeholder="XXXXX-XXXXX" autocomplete="off" autocapitalize="characters"
        spellcheck="false" maxlength="14" value="${esc(nilai)}" aria-label="Kode dokumen" aria-describedby="pesanKode">
      ${navigator.clipboard?.readText
        ? `<button type="button" id="btnTempel"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="17"
          rx="2.5"/><path d="M9 4.5V3.5h6v1M9.5 10h5M9.5 13.5h5M9.5 17h3"/></svg> <span>Tempel</span></button>`
        : ''}</div>
      <button class="btn primary block" type="submit">Periksa</button>
    </form>
    <p class="tiny muted" id="pesanKode" role="status">Tautan dari QR juga bisa ditempel di sini.</p></section>`;
}
/** Kode dari teks yang ditempel: tautan lihat.html?v=…, "K7Q2M-9XAB3", atau kode di tengah kalimat. */
function kodeDariTeks(t) {
  const s = String(t || '');
  const v = /[?&]v=([A-Za-z0-9-]+)/.exec(s);
  if (v) return kodeBersih(v[1]);
  const b = kodeBersih(s);
  if (POLA_KODE.test(b)) return b;
  const m = /(?:^|[^A-Za-z0-9])([A-HJ-NP-Za-hj-np-z2-9]{5})[-\s]?([A-HJ-NP-Za-hj-np-z2-9]{5})(?![A-Za-z0-9])/.exec(s);
  return m ? kodeBersih(m[1] + m[2]) : '';
}
// tempel langsung di kolom (Ctrl+V / tekan lama › Tempel): tautan atau teks panjang dipotong jadi kodenya saja
document.addEventListener('paste', (e) => {
  if (e.target.id !== 'inKode') return;
  const k = kodeDariTeks(e.clipboardData?.getData('text'));
  if (!k) return;
  e.preventDefault();
  e.target.value = kodeTampil(k);
});
document.addEventListener('click', async (e) => {
  if (!e.target.closest('#btnTempel')) return;
  const inp = document.getElementById('inKode');
  const pesan = document.getElementById('pesanKode');
  let teks = '';
  try { teks = await navigator.clipboard.readText(); } catch {
    pesan.textContent = tr('Browser tidak mengizinkan membaca papan klip. Tekan lama kolom kode lalu pilih Tempel.');
    inp.focus();
    return;
  }
  const k = kodeDariTeks(teks);
  if (!k) { pesan.textContent = tr('Teks yang disalin tidak berisi kode verifikasi SMARTS.'); inp.focus(); return; }
  inp.value = kodeTampil(k);
  pergi(`?v=${k}`);
});
// tanda hubung muncul sendiri setelah huruf kelima, seperti yang tercetak di dokumen
document.addEventListener('input', (e) => {
  const i = e.target;
  if (i.id !== 'inKode' || i.selectionStart !== i.value.length || /^delete/.test(e.inputType || '')) return;
  const k = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (k.length <= 10) i.value = k.length >= 5 ? `${k.slice(0, 5)}-${k.slice(5)}` : k;
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'fKode') return;
  e.preventDefault();
  const k = kodeBersih(document.getElementById('inKode').value);
  if (k) { pergi(`?v=${k}`); return; }
  document.getElementById('pesanKode').textContent = tr('Isi kodenya dulu.');
  document.getElementById('inKode').focus();
});

async function mulai() {
  isi.classList.remove('lihat-usang');
  document.title = 'Laporan Hitung Barang Curah — SMARTS';
  const kode = kodeBersih(new URLSearchParams(location.search).get('v'));
  if (kode) return verifikasi(kode);
  if (!location.hash.slice(1)) {
    isi.innerHTML = formKode();
    return;
  }
  try {
    tampilkan(await bacaKode(location.hash), kotak('info', 'Belum diverifikasi server',
      'Data ini dibaca langsung dari QR Code (dicetak saat perangkat offline), sehingga belum dapat dicocokkan dengan catatan SMARTS.') + catatanCek({ samar: false }));
  } catch (e) {
    console.warn(e);
    isi.innerHTML = `<section class="j-a16 card"><div class="card-title"><h2>Laporan tidak dapat dibuka</h2></div>
      <p class="j-0 small muted">${esc(e.message || 'Tautan rusak atau tidak lengkap.')} Pindai ulang kode QR pada dokumen Laporan Hitung.</p></section>`;
  }
}
window.addEventListener('hashchange', mulai);
mulai();
