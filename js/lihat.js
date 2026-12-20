// Halaman laporan web yang dibuka dari QR Code Laporan Hitung (lihat.html#kode).
import { bacaKode, dariJsonLaporan, dariJsonBa, tautanVerifikasi, POLA_KODE, kodeBersih, kodeTampil, teksPembulatan } from './tautan.js';
import { FIREBASE_CONFIG } from './firebase-config.js';
import { pdfLaporanHitung, pdfLaporanBa, namaFile, namaBa } from './reports.js';
import { tr } from './bahasa.js'; // bahasa yang dipilih di Setelan (perangkat yang sama)
import { fmt, fmtRaw, kgm, waktuPanjang, waktuPendek, tglPanjang, nipSpasi, formatNpwp, singkatKantor, esc } from './util.js';

const isi = document.getElementById('isi');
const m3 = (v) => `${fmt(v, 3)} m`;
const liter = (v) => `${fmt(v, 3, true)} L`;
const ada = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length) && !(typeof v === 'number' && Number.isNaN(v));

// angka dan satuannya tidak boleh terpisah baris
const rapat = (t) => String(t).replace(/ (?=(?:mm|m|°C|L|KL|MT|KGM|MT\/KL|WIB|WITA|WIT)(?![\w]))/g, '\u00a0');
/** Isi sel: teks, atau larik teks (satu baris per butir). */
const sel = (v) => (Array.isArray(v) ? v.map((t) => `<span class="baris2">${esc(rapat(t))}</span>`).join('') : esc(rapat(v)));
const mtKgm = (v) => (Number.isFinite(v) ? [`${fmt(v, 3)} MT`, `${kgm(v)} KGM`] : '');
const bacaan = (nilai, nama, satuan) => nilai.map((v, i) => (Number.isFinite(v) ? `${nama[i]}: ${fmtRaw(v)} ${satuan}` : '')).filter(Boolean);

function baris(rows) {
  return `<table class="detail">${rows.filter((r) => ada(r[1])).map(([l, v, kuat]) =>
    `<tr${kuat ? ' class="total"' : ''}><td>${esc(l)}</td><td class="num">${sel(v)}</td></tr>`).join('')}</table>`;
}
const kartu = (judul, html) => `<section class="card"><div class="card-title"><h3>${esc(judul)}</h3></div>${html}</section>`;

function tampilkan(s, status = '') {
  const i = s.input;
  const h = s.hasil;
  const fraksi = i.metode === 'fraksi';
  const g = s.pegawai;
  document.title = `Laporan Hitung Tangki ${s.noTangki} — SMARTS`;

  isi.innerHTML = `${status}
    <section class="lihat-hero">
      <div class="lihat-label">Hasil Akhir Muatan</div>
      <div class="lihat-nilai num">${esc(fmt(h.massaMT, 3))} MT</div>
      <div class="lihat-sub num">${esc(kgm(h.massaMT))} KGM · ${esc(fmt(h.volumeKL, 3))} KL</div>
      <div class="lihat-meta">Tangki <b>${esc(s.noTangki)}</b> · ${esc(s.perusahaan.nama || '-')}</div>
    </section>

    ${kartu('Data Umum', baris([
      ['Nama Perusahaan', s.perusahaan.nama],
      ['NPWP', s.perusahaan.npwp ? formatNpwp(s.perusahaan.npwp) : ''],
      ['Alamat Perusahaan', s.perusahaan.alamat],
      ['Nomor Tangki', s.noTangki],
      ['Waktu Sounding', s.waktu ? waktuPanjang(s.waktu, s.tz, true) : ''],
      ['Lokasi Sounding', s.lokasi],
      ['Cuaca', s.cuaca],
      ['Catatan Lapangan', s.catatan],
      ['Kantor', s.kantor.kantor ? singkatKantor(s.kantor.kantor) : ''],
    ]))}

    ${kartu('Data Lapangan', baris([
      ['Tinggi Cairan', `${m3(h.tinggiRata / 1000)}`],
      ['Bacaan Tinggi', bacaan(i.tinggi, ['Simplo', 'Duplo', 'Triplo'], 'mm')],
      ['Suhu Cairan', `${fmtRaw(h.suhuRata)} °C`],
      ['Bacaan Suhu', bacaan(i.suhu, ['Atas', 'Tengah', 'Bawah'], '°C')],
    ]))}

    ${kartu('Data Tangki', baris([
      ['Suhu Kalibrasi Tangki', `${fmtRaw(i.suhuKalibrasi)} °C`],
      ['Tinggi Meja', `${fmtRaw(i.tinggiMeja)} mm`],
      ['Koefisien Muai Tangki', fmtRaw(i.muai)],
    ]))}

    ${kartu('Data Tabel', baris(fraksi
      ? [
        [`Tabel Kalibrasi (${fmt(h.tabel.cmM, 2)} m)`, liter(i.v1)],
        [`Tabel Fraksi (${fmtRaw(h.tabel.sisaMm)} mm)`, liter(h.vFraksi)],
        ['Massa Jenis Cairan', `${fmtRaw(i.density)} MT/KL`],
      ]
      : [
        [`Tabel Kalibrasi (${fmt(h.tabel.cmM, 2)} m)`, liter(i.v1)],
        [`Tabel Kalibrasi (${fmt(h.tabel.nextCmM, 2)} m)`, liter(i.v2)],
        ['Massa Jenis Cairan', `${fmtRaw(i.density)} MT/KL`],
      ]))}

    ${kartu(`Hasil Perhitungan ${fraksi ? 'Metode Fraksi' : 'Metode Interpolasi'}`, baris([
      ['Tinggi Terkoreksi', m3(h.tinggiTerkoreksiM)],
      ['Volume App', liter(h.vApp)],
      ['Faktor Koreksi Tangki', Number.isFinite(h.faktorKoreksi) ? fmtRaw(Number(h.faktorKoreksi.toPrecision(12))) : ''],
      ['Volume Obs', liter(h.vObs)],
      ['Volume', `${fmt(h.volumeKL, 3)} KL`],
      ['Hasil Akhir Muatan', mtKgm(h.massaMT), true],
    ]))}

    ${s.opts ? kartu('Pembulatan yang Dipakai', `<p class="small" style="margin:0">${esc(teksPembulatan(s.opts))}</p>`) : ''}

    ${kartu('Pemeriksa Bea dan Cukai', baris([
      ['Nama', g.nama],
      ['NIP', g.nip ? nipSpasi(g.nip) : ''],
      ['Pangkat/Golongan', [g.pangkat, g.gol].filter(Boolean).join(' / ')],
      ['Jabatan', g.jabatan],
      ['Email', s.emailPetugas],
    ]))}

    ${s.penggunaJasa.nama ? kartu('Eksportir/Pengguna Jasa', baris([
      ['Nama', s.penggunaJasa.nama],
      ['Jabatan', s.penggunaJasa.jabatan],
    ])) : ''}

    <p class="tiny muted lihat-catatan">Cocokkan isi halaman ini dengan dokumen fisik yang ditandatangani.
      Bila ada angka atau nama yang berbeda, dokumen tersebut patut diragukan.</p>`;
}

/** Ringkasan Laporan BA (BA-PFP & BA-PCB) dari data verifikasi. */
function tampilkanBa(b, status = '') {
  document.title = `${b.noPfp} — SMARTS`;
  const sn = (x) => (x ? [x.w ? waktuPendek(x.w, x.tz) : '', ...mtKgm(x.mt)].filter(Boolean) : 'Kosong (0 MT)');
  isi.innerHTML = `${status}
    <section class="lihat-hero">
      <div class="lihat-label">Jumlah Barang</div>
      <div class="lihat-nilai num">${esc(fmt(b.totalMT, 3))} MT</div>
      <div class="lihat-sub num">${esc(kgm(b.totalMT))} KGM · ${b.tangki.length} tangki</div>
      <div class="lihat-meta">${esc(b.eksportir.nama || '-')}</div>
    </section>
    ${kartu('Berita Acara', baris([
      ['BA Pemeriksaan Fisik', b.noPfp], ['Tanggal BA-PFP', b.tglPfp ? tglPanjang(b.tglPfp) : ''],
      ['BA Pengambilan Contoh', b.noPcb], ['Tanggal BA-PCB', b.tglPcb ? tglPanjang(b.tglPcb) : ''],
      [{ peb: 'Nomor PEB', pib: 'Nomor PIB' }[b.dok] || 'Nomor Form 3D', b.form3d], ['Instruksi Pemeriksaan', b.instruksi || '-'],
      ['Kantor', b.kantor ? singkatKantor(b.kantor) : ''],
    ]))}
    ${kartu('Eksportir & Barang', baris([
      ['Nama Eksportir', b.eksportir.nama], ['NPWP', b.eksportir.npwp ? formatNpwp(b.eksportir.npwp) : ''],
      ['Lokasi', b.lokasi], ['Sarana Pengangkut', b.sarkut], ['Jenis Barang', b.produk], ['Jumlah Contoh', b.jumlahContoh],
    ]))}
    ${b.tangki.map((t, i) => kartu(`Tangki ${i + 1}${t.no ? ' · ' + t.no : ''}`, baris([
      ['Sounding Awal', sn(t.awal)], ['Sounding Akhir', sn(t.akhir)], ['Hasil Sounding', mtKgm(t.mt), true],
    ]))).join('')}
    ${kartu('Pemeriksa Bea dan Cukai', baris(b.petugas.flatMap((p, i) => [[`Petugas ${i + 1}`, p.nama], ['NIP', p.nip ? nipSpasi(p.nip) : '']])))}
    ${kartu('Yang Menyaksikan', baris(b.saksi.flatMap((p, i) => [[`Saksi ${i + 1}`, p.nama], ['Jabatan', p.jabatan], ['Perusahaan', p.perusahaan]])))}
    ${b.bulat?.length ? kartu('Pembulatan yang Dipakai', b.bulat.map((t) => `<p class="small" style="margin:0 0 6px">${esc(t)}</p>`).join('')) : ''}
    <p class="tiny muted lihat-catatan">Cocokkan isi halaman ini dengan dokumen fisik yang ditandatangani.
      Bila ada angka atau nama yang berbeda, dokumen tersebut patut diragukan.</p>`;
}

// ------------------------------------------------------------ verifikasi ke server (tanpa login)
const ikon = { ok: '✓', no: '✕', info: 'i', warn: '!' };
const kotak = (jenis, judul, teks) => `<section class="verif verif-${jenis}" role="status">
  <div class="verif-ikon" aria-hidden="true">${ikon[jenis] || '!'}</div>
  <div><div class="verif-judul">${judul}</div><div class="verif-teks">${teks}</div></div></section>`;

function tglTerbit(iso) {
  const d = new Date(iso);
  if (Number.isNaN(+d)) return '';
  return d.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) + ' WIB';
}

async function ambilVerifikasi(kode) {
  if (!FIREBASE_CONFIG) throw Object.assign(new Error('Server verifikasi belum diatur'), { jenis: 'server' });
  const { projectId, apiKey } = FIREBASE_CONFIG;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/verifikasi/${kode}?key=${apiKey}`;
  let res;
  try { res = await fetch(url, { cache: 'no-store' }); } catch { throw Object.assign(new Error('offline'), { jenis: 'jaringan' }); }
  if (res.status === 404) return null;
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { jenis: 'server' });
  const f = (await res.json()).fields || {};
  return {
    d: f.d?.stringValue, email: f.email?.stringValue || '', dibuat: f.dibuat?.timestampValue || '',
    status: f.status?.stringValue || '', statusPada: f.statusPada?.timestampValue || '', alasan: f.alasan?.stringValue || '',
    pengganti: f.pengganti?.stringValue || '', penggantiPada: f.penggantiPada?.timestampValue || '',
  };
}

// ------------------------------------------------------------ cetak PDF dari halaman ini
/** Tombol kembali ke kolom kode & cetak PDF. catatan = alasan PDF tidak tersedia. */
const tombolAksi = (catatan = '') => `<div class="lihat-aksi">
  <a class="btn ghost" href="lihat.html">← Cek kode lain</a>
  ${catatan ? `<p class="tiny muted" style="grid-column:auto;align-self:center">${esc(catatan)}</p>`
    : '<a class="btn" id="btnPdf" aria-disabled="true" target="_blank" rel="noopener">Menyiapkan PDF…</a>'}</div>`;

/** PDF disusun dari data server dengan tata letak yang sama seperti di aplikasi, lalu dipasang ke tombol. */
async function siapkanPdf(kode, buat, nama) {
  const a = document.getElementById('btnPdf');
  if (!a) return;
  try {
    const v = { kode, url: tautanVerifikasi(kode), kodeTampil: kodeTampil(kode), situs: new URL('lihat.html', document.baseURI).href.replace(/^https?:\/\//, '') };
    const doc = await buat(v);
    a.href = URL.createObjectURL(new File([doc.output()], nama, { type: 'application/pdf' }));
    a.textContent = 'Cetak PDF';
    a.removeAttribute('aria-disabled');
  } catch (e) {
    console.error('PDF', e);
    a.textContent = 'PDF gagal dibuat';
  }
}

async function verifikasi(kode) {
  const k = kodeTampil(kode);
  if (!POLA_KODE.test(kode)) {
    isi.innerHTML = kotak('no', 'Kode verifikasi tidak valid', `Kode <b>${esc(k)}</b> tidak sesuai format kode SMARTS.`) + formKode();
    return;
  }
  let v;
  try { v = await ambilVerifikasi(kode); } catch (e) {
    isi.innerHTML = kotak('info', 'Belum dapat memeriksa keaslian',
      e.jenis === 'jaringan' ? 'Tidak dapat terhubung ke server. Periksa koneksi internet, lalu muat ulang halaman ini.'
        : 'Server verifikasi sedang bermasalah. Coba lagi beberapa saat lagi.')
      + '<p style="text-align:center"><button class="btn primary" id="btnCoba">Coba lagi</button></p>';
    document.getElementById('btnCoba').onclick = () => location.reload();
    return;
  }
  if (!v || !v.d) {
    isi.innerHTML = kotak('no', 'Dokumen TIDAK terdaftar',
      `Kode <b>${esc(k)}</b> tidak ditemukan di sistem SMARTS. Dokumen dengan kode ini kemungkinan bukan diterbitkan
       dari aplikasi SMARTS atau telah dipalsukan. Pastikan kode diketik dengan benar.`) + formKode();
    return;
  }
  const data = JSON.parse(v.d);
  const ba = data?.t === 'ba';
  const cetakBa = ba ? dariJsonBa(data) : null;
  const tampil = ba ? (st) => tampilkanBa(data, st) : (st) => tampilkan(dariJsonLaporan(v.d), st);
  const terbit = `Kode <b>${esc(k)}</b> diterbitkan oleh akun <b>${esc(v.email)}</b>${v.dibuat ? ` pada ${esc(tglTerbit(v.dibuat))}` : ''}.`;
  const sejak = (t) => (t ? ` sejak <b>${esc(tglTerbit(t))}</b>` : '');
  const alasan = v.alasan ? ` Keterangan: ${esc(v.alasan)}.` : '';
  const linkBaru = v.pengganti
    ? `<br><a class="btn primary" style="margin-top:10px" href="?v=${esc(v.pengganti)}">Lihat versi terbaru (${esc(kodeTampil(v.pengganti))})</a>` : '';
  let st;
  if (v.status === 'dibatalkan') {
    st = kotak('no', 'Dokumen DIBATALKAN — tidak berlaku',
      `${terbit} Dokumen ini dibatalkan oleh penerbitnya${sejak(v.statusPada)}.${alasan}
       Data di bawah hanya untuk arsip dan tidak boleh dipakai sebagai dasar.`);
  } else if (v.status === 'diubah') {
    st = kotak('warn', 'Dokumen sudah DIUBAH — versi ini tidak berlaku',
      `<span>${terbit} Data dokumen ini diubah oleh penerbitnya${sejak(v.statusPada)}.${alasan}
       ${v.pengganti ? `Versi terbaru diterbitkan${v.penggantiPada ? ` pada ${esc(tglTerbit(v.penggantiPada))}` : ''}.` : 'Versi terbaru belum dicetak ulang.'}
       Data di bawah adalah versi lama.</span>${linkBaru}`);
  } else {
    st = kotak('ok', 'Dokumen asli — terdaftar di SMARTS', `${terbit} Data di bawah diambil dari server dan tidak dapat diubah.`);
  }
  const tanpaPdf = v.status ? 'PDF tidak tersedia karena dokumen ini tidak berlaku.'
    : ba && !cetakBa ? 'PDF tidak tersedia: BA ini terbit sebelum SMARTS 2.10.' : '';
  tampil(st + tombolAksi(tanpaPdf));
  if (v.status) isi.classList.add('lihat-usang');
  if (tanpaPdf) return;
  if (ba) {
    siapkanPdf(kode, (vf) => pdfLaporanBa(cetakBa, { jenisBarangDiBa: cetakBa.jenisBarangDiBa, verifikasi: vf }), namaBa(data.noPfp, kodeTampil(kode)));
  } else {
    const s = dariJsonLaporan(v.d);
    s.hasil.faktorKoreksiRaw = 1 + (s.hasil.suhuRata - s.input.suhuKalibrasi) * s.input.muai; // tidak disimpan di server; sama dengan calc.js
    siapkanPdf(kode, (vf) => pdfLaporanHitung(s, { verifikasi: vf }), namaFile('Laporan Hitung', `Tangki ${s.noTangki}`, kodeTampil(kode)));
  }
}

function formKode(nilai = '') {
  return `<section class="card" style="margin-top:12px"><div class="card-title"><h3>Periksa kode verifikasi</h3></div>
    <form id="fKode" style="display:flex;gap:8px;align-items:stretch">
      <input id="inKode" class="input" style="flex:1;text-transform:uppercase;letter-spacing:.06em" placeholder="XXXXX-XXXXX"
        autocomplete="off" autocapitalize="characters" maxlength="14" value="${esc(nilai)}" aria-label="Kode verifikasi">
      <button class="btn primary" type="submit">Periksa</button>
    </form>
    ${navigator.clipboard?.readText ? `<button type="button" class="btn sm ghost" id="btnTempel" style="margin-top:8px">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3.5h6v1M9.5 10h5M9.5 13.5h5M9.5 17h3"/></svg> Tempel kode</button>` : ''}
    <p class="tiny muted" style="margin:8px 0 0" id="pesanKode">Kode tercetak di bawah QR Code pada Laporan Hitung Barang Curah dan Berita Acara. Bisa juga menempel tautan dari QR.</p></section>`;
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
  location.search = `?v=${k}`;
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'fKode') return;
  e.preventDefault();
  const k = kodeBersih(document.getElementById('inKode').value);
  if (k) location.search = `?v=${k}`;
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
      'Data ini dibaca langsung dari QR Code (dicetak saat perangkat offline), sehingga keasliannya belum dapat dipastikan.'));
  } catch (e) {
    console.warn(e);
    isi.innerHTML = `<section class="card" style="margin-top:16px"><div class="card-title"><h3>Laporan tidak dapat dibuka</h3></div>
      <p class="small muted" style="margin:0">${esc(e.message || 'Tautan rusak atau tidak lengkap.')} Pindai ulang kode QR pada dokumen Laporan Hitung.</p></section>`;
  }
}
window.addEventListener('hashchange', mulai);
mulai();
