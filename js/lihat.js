// Halaman laporan web yang dibuka dari QR Code Laporan Hitung (lihat.html#kode).
import { bacaKode } from './tautan.js';
import { fmt, fmtRaw, kgm, waktuPanjang, nipSpasi, formatNpwp, singkatKantor, esc } from './util.js';

const isi = document.getElementById('isi');
const m3 = (v) => `${fmt(v, 3)} m`;
const liter = (v) => `${fmt(v, 3, true)} L`;
const ada = (v) => v !== undefined && v !== null && v !== '' && !(typeof v === 'number' && Number.isNaN(v));

function baris(rows) {
  return `<table class="detail">${rows.filter((r) => ada(r[1])).map(([l, v, kuat]) =>
    `<tr${kuat ? ' class="total"' : ''}><td>${esc(l)}</td><td class="num">${esc(v)}</td></tr>`).join('')}</table>`;
}
const kartu = (judul, html) => `<section class="card"><div class="card-title"><h3>${esc(judul)}</h3></div>${html}</section>`;

function tampilkan(s) {
  const i = s.input;
  const h = s.hasil;
  const fraksi = i.metode === 'fraksi';
  const tinggiList = i.tinggi.filter(Number.isFinite).map(fmtRaw).join(' / ');
  const suhuList = i.suhu.filter(Number.isFinite).map(fmtRaw).join(' / ');
  const g = s.pegawai;
  document.title = `Laporan Hitung Tangki ${s.noTangki} — SMARTS`;

  isi.innerHTML = `
    <section class="lihat-hero">
      <div class="lihat-label">Hasil Akhir Muatan</div>
      <div class="lihat-nilai num">${esc(kgm(h.massaMT))} KGM</div>
      <div class="lihat-sub num">${esc(fmt(h.massaMT, 3))} MT · ${esc(fmt(h.volumeKL, 3))} KL</div>
      <div class="lihat-meta">Tangki <b>${esc(s.noTangki)}</b> · ${esc(s.perusahaan.nama || '-')}</div>
    </section>

    ${kartu('Data Umum', baris([
      ['Nama Perusahaan', s.perusahaan.nama],
      ['NPWP', s.perusahaan.npwp ? formatNpwp(s.perusahaan.npwp) : ''],
      ['Alamat Perusahaan', s.perusahaan.alamat],
      ['Nomor Tangki', s.noTangki],
      ['Waktu Sounding', s.waktu ? waktuPanjang(s.waktu, s.tz, true) : ''],
      ['Lokasi Sounding', s.lokasi],
      ['Kantor', s.kantor.kantor ? singkatKantor(s.kantor.kantor) : ''],
    ]))}

    ${kartu('Data Lapangan', baris([
      ['Tinggi Cairan', `${m3(h.tinggiRata / 1000)}`],
      ['Bacaan Tinggi (simplo/duplo/triplo)', tinggiList ? `${tinggiList} mm` : ''],
      ['Suhu Cairan', `${fmtRaw(h.suhuRata)} °C`],
      ['Suhu (atas/tengah/bawah)', suhuList ? `${suhuList} °C` : ''],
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
      ['Hasil Akhir Muatan', `${fmt(h.massaMT, 3)} MT (${kgm(h.massaMT)} KGM)`, true],
    ]))}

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

    <p class="tiny muted lihat-catatan">Halaman ini disusun dari data yang tersimpan di kode QR dokumen Laporan Hitung,
      tanpa mengambil data dari server. Cocokkan isinya dengan dokumen fisik yang ditandatangani.</p>`;
}

async function mulai() {
  try {
    tampilkan(await bacaKode(location.hash));
  } catch (e) {
    console.warn(e);
    isi.innerHTML = `<section class="card" style="margin-top:16px"><div class="card-title"><h3>Laporan tidak dapat dibuka</h3></div>
      <p class="small muted" style="margin:0">${esc(e.message || 'Tautan rusak atau tidak lengkap.')} Pindai ulang kode QR pada dokumen Laporan Hitung.</p></section>`;
  }
}
window.addEventListener('hashchange', mulai);
mulai();
