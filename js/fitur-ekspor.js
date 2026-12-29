// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Ekspor ke Excel dari Setelan › Aplikasi › Cadangan Data: pilih isi dan tanggalnya.
import { batasTgl, esc, isNum, round, todayIso } from './util.js';
import { kodeTampil } from './tautan.js';
import { BACAAN, HIDRO, KAPAL, KONDISI, kondisiSurvei, LIST, PENGURANG, angka, caraRata, hasil, hasilSurvei, qmTabel, sah, sahSurvei, waktuDraft } from './draft.js';
import { I } from './ikon.js';
import { $, $$, S } from './inti.js';
import { saklar, sheet, toast } from './lembar.js';
import { dalamTgl, htmlSaring, pasangSaring } from './laporan.js';
import { JENIS_DOK, jenisDok } from './dokumen.js';

/** Semua lembar yang bisa diekspor, dari data yang sudah disaring. */
/** Judul kolom angka tabel kapal. LCF disebut acuannya, karena buku kapal bisa mengukurnya dari AP atau dengan tanda terbalik. */
const judulHidro = ([k, l, u], g = '') => (k === 'lcf' ? `LCF${g} dari tengah kapal, plus ke buritan (${u})` : `${l}${g} (${u})`);
/** Langkah hitung satu survei yang juga tercetak di PDF-nya: judul kolom dan nilainya, ditaruh di ujung kanan supaya letak kolom lama tetap. */
const LANGKAH = [
  ['Draft Moulded', 'm', (r, kp) => (kp.lunas > 0 ? qmTabel(r.sarat, kp) : NaN)], ['Koreksi Trim 1', 'MT', (r) => r.koreksi1], ['Koreksi Trim 2', 'MT', (r) => r.koreksi2],
  ['Displacement Terkoreksi Trim', 'MT', (r) => r.dispTrim], ['Displacement Terkoreksi Density', 'MT', (r) => r.dispAir],
];
export function lembarEkspor(dataS, dataL, dataD = [], dataV = []) {
  const n = (v) => (isNum(v) ? v : '');
  const w = (iso) => String(iso || '').replace('T', ' ');
  const sounding = {
    nama: 'Sounding',
    kolom: [
      'Nomor Tangki', 'Perusahaan', 'Waktu', 'Zona', 'Lokasi', 'Metode', 'Tinggi Rata (mm)', 'Suhu Rata (C)', 'Suhu Kalibrasi (C)',
      'Tinggi Meja (mm)', 'Koef Muai', 'V Tabel 1 (L)', 'V Tabel 2 (L)', 'V Fraksi (L)', 'Density (MT/KL)', 'Tinggi Terkoreksi (m)', 'V App (L)',
      'V Obs (L)', 'Volume (KL)', 'Massa (MT)', 'KGM', 'Petugas', 'NIP', 'Pengguna Jasa', 'Cuaca', 'Catatan Lapangan', 'Kode Cek', 'Jenis Tangki',
      'Nama Kapal', 'Isi Tangki', 'Koreksi Trim/List (mm)', 'Tinggi Acuan Ullage (mm)', 'Air Bebas (L)', 'VCF', 'BSW (%)', 'Volume Bersih 15 C (KL)',
      'Dasar Massa', 'Berat Atap Apung (kg)', 'Density Acuan Atap', 'Koreksi Atap Apung (L)', 'Suhu Density',
    ],
    baris: dataS.map((s) => [s.noTangki, s.perusahaan?.nama, w(s.waktu), s.tz, s.lokasi, s.input.metode,
      n(s.hasil.tinggiRata), n(s.hasil.suhuRata), n(s.input.suhuKalibrasi), n(s.input.tinggiMeja), n(s.input.muai), n(s.input.v1), n(s.input.v2), n(s.hasil.vFraksi), n(s.input.density),
      n(s.hasil.tinggiTerkoreksiM), n(s.hasil.vApp), n(s.hasil.vObs), n(s.hasil.volumeKL), n(s.hasil.massaMT), isNum(s.hasil.massaMT) ? round(s.hasil.massaMT * 1000, 0) : '',
      s.pegawai?.nama, s.pegawai?.nip, s.penggunaJasa?.nama, s.cuaca, s.catatan, s.verifikasi?.kode ? kodeTampil(s.verifikasi.kode) : '',
      s.input.objek === 'kapal' ? 'Kapal' : 'Darat', s.namaKapal, s.isiTangki, s.input.objek === 'kapal' ? n(s.input.koreksiTrim) : '',
      n(s.input.ullageAcuan), n(s.input.airBebas), n(s.input.vcf), n(s.input.bsw), n(s.hasil.volumeNet), 'vcf' in s.input ? (s.input.udara ? 'Di udara' : 'Di ruang hampa') : '', n(s.input.atapBerat), n(s.input.atapAcuan), n(s.hasil.vAtap), 'vcf' in s.input ? '15 C' : 'Suhu cairan']),
  };
  const ref = (r) => r.pairs[0]?.awal || r.pairs[0]?.akhir || {};
  const laporan = {
    nama: 'Laporan BA',
    kolom: [
      'Nomor BA-PFP', 'Tanggal BA-PFP', 'Nomor BA-PCB', 'Tanggal BA-PCB', 'Dasar Dokumen', 'Nomor Dokumen', 'Instruksi Pemeriksaan', 'Eksportir',
      'NPWP', 'Lokasi', 'Sarana Pengangkut', 'Jenis Barang', 'Bentuk Fisik/Warna/Bau', 'Jumlah Contoh', 'Waktu Pengajuan Contoh', 'Jumlah Tangki',
      'Nomor Tangki', 'Jumlah Barang (MT)', 'KGM', 'Petugas 1', 'NIP Petugas 1', 'Petugas 2', 'NIP Petugas 2', 'Saksi 1', 'Saksi 2', 'Tempat BA',
      'Kode Cek',
    ],
    baris: dataL.map((r) => [r.noBaPfp || 'Menunggu nomor', r.tglBaPfp, r.noBaPcb || 'Menunggu nomor', r.tglBaPcb, JENIS_DOK[jenisDok(r)], r.form3d, r.noInstruksi,
      ref(r).perusahaan?.nama, ref(r).perusahaan?.npwp, ref(r).lokasi, r.sarkut, r.produk, r.bentuk, r.jumlahContoh, `${w(r.waktuAju)}${r.tzAju ? ` ${r.tzAju}` : ''}`,
      r.pairs.length, r.pairs.map((p) => (p.awal || p.akhir)?.noTangki).filter(Boolean).join(', '), n(r.totalMT), isNum(r.totalMT) ? round(r.totalMT * 1000, 0) : '',
      ref(r).pegawai?.nama, ref(r).pegawai?.nip, r.petugas2?.nama, r.petugas2?.nip, ref(r).penggunaJasa?.nama, r.saksi2?.nama, r.lokasiBa, r.verifikasi?.kode ? kodeTampil(r.verifikasi.kode) : '']),
  };
  const rincian = {
    nama: 'Rincian Tangki BA',
    kolom: ['Nomor BA-PFP', 'Tangki ke', 'Nomor Tangki', 'Waktu Sounding Awal', 'Sounding Awal (MT)', 'Waktu Sounding Akhir', 'Sounding Akhir (MT)', 'Hasil Sounding (MT)', 'KGM'],
    baris: dataL.flatMap((r) => r.pairs.map((p, i) => [r.noBaPfp || 'Menunggu nomor', i + 1, (p.awal || p.akhir)?.noTangki,
      p.awal ? `${w(p.awal.waktu)} ${p.awal.tz || ''}`.trim() : 'Kosong', p.awal ? n(p.awal.hasil?.massaMT) : 0,
      p.akhir ? `${w(p.akhir.waktu)} ${p.akhir.tz || ''}`.trim() : 'Kosong', p.akhir ? n(p.akhir.hasil?.massaMT) : 0,
      n(p.hasilMT), isNum(p.hasilMT) ? round(p.hasilMT * 1000, 0) : ''])),
  };
  const survei = {
    nama: 'Hasil Survei Kapal',
    kolom: ['Nama Kapal', 'Kondisi', 'Waktu', 'Zona', 'Barang', 'Perusahaan', 'Lokasi', ...KAPAL.map(([, l, u]) => `${l} (${u})`), ...BACAAN.map(([, l]) => `${l} (m)`), 'Draft Rata-rata (m)', 'Trim (m)',
      ...HIDRO.map((x) => judulHidro(x)), ...PENGURANG.map(([, l]) => `${l} (MT)`), 'Displacement Bersih (MT)', 'Muatan + Konstanta (MT)', 'Petugas', 'NIP', 'Nakhoda/Wakil Kapal', 'Catatan', 'Cara Rata-rata Draft', ...LIST.map(([, l, u]) => `${l} (${u})`), 'Koreksi List (MT)',
      'Tebal Pelat Dasar (mm)', ...LANGKAH.map(([l, u]) => `${l} (${u})`)],
    baris: dataV.map((d) => {
      const r = hasilSurvei(d); const kp = angka(d.kapal); const x = angka(d.awal); const ok = sahSurvei(d, r);
      return [d.namaKapal, KONDISI[kondisiSurvei(d)], w(d.awal.waktu), d.tz, d.barang, d.perusahaan, d.lokasi,
        ...KAPAL.map(([k]) => n(kp[k])), ...BACAAN.map(([k]) => n(x[k])), n(r.sarat?.qm), n(r.sarat?.trim),
        ...HIDRO.map(([k]) => n(x[k])), ...PENGURANG.map(([k]) => n(x[k])), ok ? n(r.bersih) : '', ok ? n(r.isi) : '', d.petugas?.nama, d.petugas?.nip, d.wakil, d.catatan, caraRata(d.kapal).rumus, ...LIST.map(([k]) => n(x[k])), n(r.koreksiList),
        n(kp.lunas), ...LANGKAH.map(([, , f]) => (ok ? n(f(r, kp)) : ''))];
    }),
  };
  const draft = {
    nama: 'Laporan Berat Muatan',
    kolom: ['Nama Kapal', 'Barang', 'Perusahaan', 'Lokasi', 'Kegiatan', ...KAPAL.map(([, l, u]) => `${l} (${u})`),
      ...['Awal', 'Akhir'].flatMap((g) => [
        `Waktu ${g}`, ...BACAAN.map(([, l]) => `${l} ${g} (m)`), `Draft Rata-rata ${g} (m)`, ...HIDRO.map((x) => judulHidro(x, ` ${g}`)),
        ...PENGURANG.map(([, l]) => `${l} ${g} (MT)`), `Displacement Bersih ${g} (MT)`,
      ]),
      'Konstanta Kapal (MT)', 'Berat Muatan (MT)', 'KGM', 'Petugas', 'NIP', 'Nakhoda/Wakil Kapal', 'Catatan', 'Kode Cek', 'Cara Rata-rata Draft',
      ...['Awal', 'Akhir'].flatMap((g) => [...LIST.map(([, l, u]) => `${l} ${g} (${u})`), `Koreksi List ${g} (MT)`]),
      'Zona', 'Tebal Pelat Dasar (mm)', ...['Awal', 'Akhir'].flatMap((g) => [`Trim ${g} (m)`, ...LANGKAH.map(([l, u]) => `${l} ${g} (${u})`)])],
    baris: dataD.map((d) => {
      const r = hasil(d); const kp = angka(d.kapal); const v = sah(d, r) ? r.muatan : NaN;
      return [d.namaKapal, d.barang, d.perusahaan, d.lokasi, d.arah === 'bongkar' ? 'Bongkar' : 'Muat', ...KAPAL.map(([k]) => n(kp[k])),
        ...['awal', 'akhir'].flatMap((g) => {
          const x = angka(d[g]);
          return [w(d[g].waktu), ...BACAAN.map(([k]) => n(x[k])), n(r[g].sarat?.qm), ...HIDRO.map(([k]) => n(x[k])), ...PENGURANG.map(([k]) => n(x[k])), n(r[g].bersih)];
        }),
        n(r.konstanta), n(v), isNum(v) ? round(v * 1000, 0) : '', d.petugas?.nama, d.petugas?.nip, d.wakil, d.catatan, d.verifikasi?.kode ? kodeTampil(d.verifikasi.kode) : '', caraRata(d.kapal).rumus,
        ...['awal', 'akhir'].flatMap((g) => [...LIST.map(([k]) => n(angka(d[g])[k])), n(r[g].koreksiList)]),
        d.tz, n(kp.lunas), ...['awal', 'akhir'].flatMap((g) => [n(r[g].sarat?.trim), ...LANGKAH.map(([, , f]) => n(f(r[g], kp)))])];
    }),
  };
  return { sounding, laporan, rincian, survei, draft };
}

const ISI = [['sounding', 'tank', 'Hasil Sounding', 'Semua ukuran dan hasil hitung tiap sounding'],
  ['laporan', 'doc', 'Laporan BA', 'Satu baris per BA: nomor, eksportir, barang, dan jumlahnya'],
  ['rincian', 'table', 'Rincian Tangki BA', 'Satu baris per tangki: sounding awal, akhir, dan hasilnya'],
  ['survei', 'kapal', 'Hasil Survei Kapal', 'Satu baris per survei: bacaan draft, tabel, dan displacement'],
  ['draft', 'doc', 'Laporan Berat Muatan', 'Satu baris per laporan: survei awal, akhir, dan berat muatannya']];

/** Bawaannya semua data semua tanggal, jadi tanpa memilih apa pun hasilnya lengkap. */
export function bukaEkspor() {
  if (!S.sounding.length && !S.laporan.length && !S.draft.length && !S.survei.length) { toast('Belum ada data untuk diekspor.'); return; }
  const saring = { mode: 'semua', dari: '', sampai: '' };
  sheet({
    title: 'Ekspor ke Excel',
    body: `<h3 class="eks-judul">Data yang diekspor</h3>
      <div class="baris-set rapat eks-isi">${ISI.map(([k, ikon, judul, ket]) => saklar(`eks-${k}`, ikon, judul, ket, true)).join('')}</div>
      <h3 class="eks-judul">Tanggal</h3>
      ${htmlSaring(saring)}
      <p class="j-0-2-10 tiny muted">Sounding menurut waktu pengukuran, Laporan Berat Muatan menurut waktu survei akhir, Laporan BA menurut tanggal BA-PFP.</p>
      <div class="eks-ringkas" id="eksRingkas" role="status"></div>`,
    foot: `<button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="eksKirim">${I.table} Ekspor</button>`,
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pilihan = () => {
        const batas = batasTgl(saring);
        const semua = lembarEkspor(
          S.sounding.filter((s) => dalamTgl(s.waktu, batas)), S.laporan.filter((r) => dalamTgl(r.tglBaPfp, batas)),
          S.draft.filter((d) => dalamTgl(waktuDraft(d), batas)), S.survei.filter((d) => dalamTgl(waktuDraft(d), batas))
        );
        return ISI.filter(([k]) => q(`eks-${k}`).checked).map(([k]) => semua[k]);
      };
      const ringkas = () => {
        const d = pilihan();
        q('eksKirim').disabled = !d.some((x) => x.baris.length);
        q('eksRingkas').innerHTML = !d.length ? 'Pilih minimal satu data.'
          : d.map((x) => `<div><span>${esc(x.nama)}</span><b>${x.baris.length} baris</b></div>`).join('');
      };
      el.addEventListener('change', ringkas);
      pasangSaring($('.saring', el), saring, {
        tanggal: () => {
          const pakai = (k, d) => (q(`eks-${k}`).checked ? d : []);
          return [...pakai('sounding', S.sounding.map((s) => s.waktu)), ...(q('eks-laporan').checked || q('eks-rincian').checked ? S.laporan.map((r) => r.tglBaPfp) : []),
            ...pakai('draft', S.draft.map(waktuDraft)), ...pakai('survei', S.survei.map(waktuDraft))];
        },
        tombol: () => 'Pakai Tanggal Ini', berubah: ringkas,
      });
      q('eksKirim').onclick = async () => {
        try {
          const { unduhExcel } = await import('./xlsx.js');
          const batas = batasTgl(saring);
          const rentang = batas.some(Boolean) ? ` ${batas[0] || 'awal'} sd ${saring.mode === 'bulan' ? todayIso() : batas[1] || todayIso()}` : ` ${todayIso()}`;
          unduhExcel(pilihan().filter((x) => x.baris.length), `SMARTS${rentang}.xlsx`);
          close();
        } catch (e) { toast(e.message || 'Gagal membuat file Excel', 'err'); }
      };
      ringkas();
    },
  });
}
