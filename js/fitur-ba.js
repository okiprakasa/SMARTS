// Dimuat saat dibutuhkan (lihat fitur() di muat.js) agar pembukaan awal lebih ringan.
import { debounce, esc, fmt, isNum, kgm, nowLocalIso, titleCase, todayIso, uid, waktuPendek } from './util.js';
import { hasilPasangan, totalHasil } from './calc.js';
import { vizAwalAkhir } from './viz.js';
import { tangkiKeluar } from './gambar-layar.js';
import { jsonBa, jsonLaporan } from './tautan.js';
import { db } from './db.js';
import { tr } from './bahasa.js';
import * as sync from './sync.js';
import { bukaLembarContoh, htmlLembarBa, jumlahContohBa } from './fitur-lembar.js';
import { bentukBarang, bentukOtomatis, bukaContohBarang } from './contoh-barang.js';
import { I } from './ikon.js';
import { $, $$, byId, kantorProfil, main, S, sekali, tzDefault, umum } from './inti.js';
import { cariSounding, loadAll } from './data.js';
import { bukaPanduan, formMaster, ke } from './muat.js';
import { confirmBox, duaBaris, opt, sheet, toast } from './lembar.js';
import { segZona } from './pilihan.js';
import { go, setTopbar } from './layar.js';
import { ambilForm, infoPJ, namaPJ, opsiPenggunaJasa, snapKantor, snapPegawai } from './isian.js';
import { bilahMode, tombolBantu } from './hitung-html.js';
import { bukaBantuan } from './hitung-langkah.js';
import { gambarUlangDaftar, renderData } from './laporan.js';
import {
  bacaDrafLap, buangDrafLap, catatNomor, JENIS_DOK, jenisDok, lanjutkanDrafLap, modePusat, nomorBerikut, nomorTertunda, prosesServer,
  samaNama, tahunDari, tulisDrafLap,
} from './dokumen.js';
import { cetakLaporan, dataSounding, tandaiBilaBerubah } from './cetak.js';
import { mintaPin } from './layar-pin.js';
import { lengkapiPemilikTangki } from './fitur-simpan.js';
import { bedaDataMaster, rencanaBa, rencanaSounding, salinPJ, soundingBerubah, soundingSegar } from './samakan.js';

// hanya selama form BA masih terbuka (setelah Simpan/Batal/Kembali tidak menulis lagi)
export const simpanDrafLap = debounce(() => { if (S.view === 'lap') tulisDrafLap(true); }, 300);

/** Isian awal Jumlah Contoh Barang selama belum ada Pengambilan Contoh. */
const JUMLAH_AWAL = '1 botol @ 1.000 ml';

export async function bukaLapForm(r = null, pairs = null) {
  if (umum()) return;
  if (r?.diterima) { toast('Laporan BA kiriman tidak bisa diubah. Minta pembuatnya mengubah lalu mengirim lagi.', 'err'); return; }
  if (bacaDrafLap()?.lap) {
    const lanjut = await confirmBox('Masih ada Laporan BA yang belum selesai diisi. Lanjutkan isian tersebut?', { ok: 'Lanjutkan Draf', batal: 'Buang & Buat Baru' });
    if (lanjut) { lanjutkanDrafLap(); go('data', { keepView: true, arah: 1 }); return; }
    buangDrafLap();
  }
  const k = kantorProfil();
  const year = new Date().getFullYear();
  if (r) {
    S.lap = JSON.parse(JSON.stringify(r));
    S.lap._arsip = {};
    r.pairs.forEach((p) => {
      if (p.awal) S.lap._arsip[p.awalId] = p.awal;
      if (p.akhir) S.lap._arsip[p.akhirId] = p.akhir;
    });
    S.lap.pairs = r.pairs.map((p) => ({ awalId: p.awalId, akhirId: p.akhirId }));
    S.lap.petugas2Id = r.petugas2?.id || '';
    S.lap.saksi2Id = r.saksi2?.id || '';
  } else {
    S.lap = {
      pairs: pairs || [{ awalId: '', akhirId: '' }], produk: '', bentuk: '', sarkut: '', jumlahContoh: JUMLAH_AWAL,
      waktuAju: nowLocalIso(), tzAju: tzDefault(), noBaPfp: modePusat() ? '' : nomorBerikut('pfp'), tglBaPfp: todayIso(),
      lokasiBa: k?.lokasiBa || '', noBaPcb: modePusat() ? '' : nomorBerikut('pcb'), tglBaPcb: todayIso(),
      form3d: k?.format3d ? k.format3d + year : '', petugas2Id: '', saksi2Id: '', _arsip: {},
    };
  }
  S.view = 'lap';
  go('data', { keepView: true, arah: 1 });
}

export const labelSounding = (s) => `${s.noTangki} · ${waktuPendek(s.waktu).replace(/\/\d\d(\d\d) /, '/$1 ')}`;

export const infoSounding = (s) => (s ? `<span class="hint num">${esc(s.tz)} · ${fmt(s.hasil.massaMT, 3)} MT · ${kgm(s.hasil.massaMT)} KGM</span>` : '');

export function opsiSounding(selId, filterFn) {
  const list = S.sounding.filter((s) => s.input?.objek !== 'kapal' && filterFn(s));
  const arsip = selId && selId !== '0' && !byId(S.sounding, selId) && S.lap._arsip?.[selId];
  return (arsip ? opt(selId, `[arsip] ${labelSounding(arsip)}`, selId) : '') + list.map((s) => opt(s.id, labelSounding(s), selId)).join('');
}

export function orangPertama(L) {
  const p = L.pairs?.[0];
  const s = p ? (p.awalId && p.awalId !== '0' ? cariSounding(p.awalId) : null) || (p.akhirId && p.akhirId !== '0' ? cariSounding(p.akhirId) : null) : null;
  return { peg: s?.pegawai || null, pj: s?.penggunaJasa?.nama ? s.penggunaJasa : salinanPJ(L, s)?.penggunaJasa || (s && byId(S.penggunaJasa, L.saksi1Id)) || null };
}

/** Pengguna jasa sounding menurut salinan di laporan, bila di soundingnya terhapus (mis. tertimpa salinan lama dari perangkat lain). */
function salinanPJ(L, s) {
  const a = s && L._arsip?.[s.id];
  return a?.penggunaJasa?.nama ? { penggunaJasa: a.penggunaJasa, perusahaan: a.perusahaan || {} } : null;
}

const soundingLaporan = (L) => (L.pairs || []).flatMap((p) => [p.awalId, p.akhirId]).map((id) => (id && id !== '0' ? cariSounding(id) : null)).filter(Boolean);
/** Lokasi sounding, atau lokasi di salinan laporan bila di soundingnya terhapus. */
const lokasiSounding = (L, s) => String(s.lokasi || L._arsip?.[s.id]?.lokasi || '').trim();
const adaTanpaLokasi = (L) => soundingLaporan(L).some((s) => !lokasiSounding(L, s));

/** Kolom Lokasi Sounding: hanya muncul bila ada sounding yang disimpan tanpa lokasi. Usulannya dari sounding lain atau perusahaan pengguna jasanya. */
function tulisLokasi() {
  const L = S.lap;
  const slot = $('#slotLokasi');
  if (!slot) return;
  const kosong = soundingLaporan(L).filter((s) => !lokasiSounding(L, s));
  if (!kosong.length) { slot.innerHTML = ''; return; }
  if (!L._lokasiKetik) {
    const semua = soundingLaporan(L);
    const pr = semua.map((s) => s.perusahaan?.nama).find(Boolean) || byId(S.perusahaan, byId(S.penggunaJasa, L.saksi1Id)?.perusahaanId)?.nama;
    L.lokasiSounding = semua.map((s) => lokasiSounding(L, s)).find(Boolean) || (pr ? `Tangki Timbun ${pr}` : '');
  }
  slot.innerHTML = `<div class="j-a14 field"><label for="inpLokasi">Lokasi Sounding *</label>
    <input class="input" id="inpLokasi" value="${esc(L.lokasiSounding || '')}" placeholder="Cth: Tangki Timbun PT Maju Jaya">
    <span class="hint awas">Belum diisi di sounding tangki ini. Isi di sini, lalu ikut tersimpan di soundingnya.</span>
    ${kosong.some((s) => s.verifikasi?.kode) && !soundingTanpaPJ(L).some((s) => s.verifikasi?.kode) ? '<span class="hint">Laporan Hitung yang sudah dicetak perlu dicetak ulang.</span>' : ''}</div>`;
}

/** Sounding di laporan ini yang disimpan tanpa pengguna jasa. */
const soundingTanpaPJ = (L) => soundingLaporan(L).filter((s) => !s.penggunaJasa?.nama && !salinanPJ(L, s));

/** Kolom Pengguna Jasa / Saksi: hanya muncul bila ada sounding yang belum memilikinya. */
function tulisSaksi1() {
  const L = S.lap;
  const slot = $('#slotSaksi1');
  if (!slot) return;
  const kosong = soundingTanpaPJ(L);
  if (!kosong.length) { slot.innerHTML = ''; return; }
  // selama belum dipilih sendiri, ikuti pengguna jasa sounding lain di laporan ini
  if (!L._saksi1Pilih || !byId(S.penggunaJasa, L.saksi1Id)) {
    const lain = L.pairs.flatMap((p) => [p.awalId, p.akhirId]).map((id) => (id && id !== '0' ? cariSounding(id)?.penggunaJasa?.id : '')).find((id) => id && byId(S.penggunaJasa, id));
    L.saksi1Id = lain || '';
    L._saksi1Pilih = false;
  }
  slot.innerHTML = `<div class="j-a14 field"><label for="selSaksi1">Pengguna Jasa / Saksi *</label>
    <select class="input" id="selSaksi1"><option value="">— Pilih —</option>${opsiPenggunaJasa(L.saksi1Id)}</select><span class="hint" id="infoSaksi1">${esc(infoPJ(L.saksi1Id))}</span>
    <span class="hint awas">Belum diisi di sounding tangki ini. Pilih di sini, lalu ikut tersimpan di sounding awal dan akhirnya.</span>
    ${kosong.some((s) => s.verifikasi?.kode) ? '<span class="hint">Laporan Hitung yang sudah dicetak perlu dicetak ulang.</span>' : ''}
    <button type="button" class="di-kiri j-a4 btn sm ghost" id="btnTambahSaksi1">${I.plus} Tambah pengguna jasa</button></div>`;
}

/** Dasar massa sounding. Massa minyak bumi (hampa atau udara) tidak sebanding dengan massa dari density suhu cairan. */
const dasarMassa = (s) => (isNum(s.input.vcf) ? (s.input.udara ? 'udara' : 'hampa') : 'umum');
export function hitungPair(p) {
  const a = p.awalId === '0' ? null : cariSounding(p.awalId);
  const b = p.akhirId === '0' ? null : cariSounding(p.akhirId);
  const valid = (p.awalId === '0' || a) && (p.akhirId === '0' || b) && !(p.awalId === '0' && p.akhirId === '0');
  return { a, b, valid, hasilMT: valid ? hasilPasangan(a?.hasil.massaMT, b?.hasil.massaMT) : NaN };
}

export function renderPairs() {
  const el = $('#pairs');
  const L = S.lap;
  el.innerHTML = L.pairs.map((p, i) => {
    const { a, b, valid, hasilMT } = hitungPair(p);
    // sounding yang sudah dipakai di pasangan lain pada laporan ini tidak ditawarkan lagi
    const dipakaiLain = new Set(L.pairs.flatMap((q, j) => (j === i ? [] : [q.awalId, q.akhirId])).filter((x) => x && x !== '0'));
    const akhirFilter = (s) => s.id !== p.awalId && !dipakaiLain.has(s.id) && (!a || s.noTangki.toLowerCase() === a.noTangki.toLowerCase());
    const awalFilter = (s) => s.id !== p.akhirId && !dipakaiLain.has(s.id) && (!b || s.noTangki.toLowerCase() === b.noTangki.toLowerCase());
    let peringatan = '';
    if (a && b && (a.waktu || '') > (b.waktu || '')) peringatan = '<div class="alert err">Waktu sounding akhir lebih awal dari sounding awal. Tukar pilihan awal/akhir.</div>';
    if (valid && hasilMT < 0) peringatan += '<div class="alert err">Hasil negatif: sounding akhir lebih besar dari sounding awal. Mungkin awal dan akhirnya tertukar.</div>';
    else if (valid && hasilMT === 0) peringatan += '<div class="alert warn">Hasil 0 MT: tidak ada barang yang keluar dari tangki ini.</div>';
    if (a && b && dasarMassa(a) !== dasarMassa(b))
      peringatan += '<div class="alert err">Cara hitung sounding awal dan akhir berbeda: Barang umum atau Minyak bumi, di ruang hampa atau di udara. Samakan dulu, karena selisihnya bisa keliru.</div>';
    if ([a, b].some((s) => s && (isNum(s.input.airBebas) || isNum(s.input.atapBerat) || isNum(s.input.vcf))))
      peringatan += '<p class="tiny muted">Koreksi air bebas, atap apung, atau minyak bumi tidak dirinci di BA. Lampirkan Laporan Hitungnya supaya angkanya bisa ditelusuri.</p>';
    // gambar: selalu ada di tangki pertama (sebagai contoh), di tangki lain setelah ada yang dipilih
    const mt = (id, s) => (id === '0' ? 0 : s ? s.hasil.massaMT : null);
    const gambar = i === 0 || p.awalId || p.akhirId
      ? vizAwalAkhir({ gambar: (a || b) && (a || p.awalId === '0') && (b || p.akhirId === '0') ? tangkiKeluar(a, b) : null, awal: mt(p.awalId, a), akhir: mt(p.akhirId, b), tertukar: (valid && hasilMT < 0) || !!(a && b && (a.waktu || '') > (b.waktu || '')) }) : '';
    return `<div class="pair" data-i="${i}">
      <div class="pair-head"><span>Tangki ${i + 1}${a || b ? ` · ${esc((a || b).noTangki)}` : ''}</span>
        ${L.pairs.length > 1 ? `<button class="icon-btn danger" data-del="${i}" aria-label="Hapus pasangan">${I.trash}</button>` : ''}</div>
      <div class="grid">
        <div class="field"><label>Sounding Awal</label><select class="input" data-p="awalId">
          <option value="">— Pilih sounding awal —</option>${opt('0', 'Kosong (0 MT)', p.awalId)}${opsiSounding(p.awalId, awalFilter)}</select>${infoSounding(a)}</div>
        <div class="field"><label>Sounding Akhir</label><select class="input" data-p="akhirId">
          <option value="">— Pilih sounding akhir —</option>${opt('0', 'Kosong (0 MT)', p.akhirId)}${opsiSounding(p.akhirId, akhirFilter)}</select>${infoSounding(b)}</div>
      </div>
      ${gambar}
      <div class="pair-result"><span>Hasil sounding<br><small class="muted">awal − akhir</small></span>${valid ? duaBaris(hasilMT) : '<b>–</b>'}</div>
      ${peringatan}</div>`;
  }).join('');
  const hasil = L.pairs.map(hitungPair);
  $('#lapTotal').innerHTML = `<span>Jumlah Barang</span>${hasil.some((x) => x.valid) ? duaBaris(totalHasil(hasil.map((x) => x.hasilMT))) : '<b>–</b>'}`;
  tulisSaksi1();
  tulisLokasi();
  kunciOrang2();
  isiJumlahContoh();
}

/** Tulis baris Pengambilan Contoh, lalu isi Jumlah Contoh Barang darinya. Isian yang diketik sendiri dan laporan yang sudah tersimpan tidak ditimpa. */
function isiJumlahContoh() {
  const L = S.lap;
  const slot = $('#lapLembar');
  if (!slot) return;
  slot.innerHTML = htmlLembarBa(L.pairs);
  const kini = String(L.jumlahContoh || '').trim();
  if (!L.id && (!kini || kini === (L._jumlahOto || JUMLAH_AWAL))) {
    L._jumlahOto = L.jumlahContoh = jumlahContohBa(L.pairs) || JUMLAH_AWAL;
    $('#fLap').elements.jumlahContoh.value = L.jumlahContoh;
  }
  tulisHintJumlah();
}
function tulisHintJumlah() {
  const slot = $('#hintJumlah');
  if (!slot) return;
  const dari = jumlahContohBa(S.lap.pairs);
  slot.innerHTML = !dari ? '' : dari === String(S.lap.jumlahContoh || '').trim() ? '<span class="hint">Terisi dari wadah uji lab di Pengambilan Contoh. Bisa diubah.</span>'
    : `<span class="hint">Berbeda dengan Pengambilan Contoh. Ketuk untuk memakai isinya:</span><div class="saran"><button type="button"
      data-isi="jumlahContoh" data-nilai="${esc(dari)}" data-tetap>${esc(dari)}</button></div>`;
}

export function kunciOrang2() {
  const satu = orangPertama(S.lap);
  const atur = (sel, kecuali, label) => {
    if (!sel) return;
    for (const o of sel.options) {
      if (!o.value) continue;
      const rec = (sel.name === 'petugas2Id' ? S.pegawai : S.penggunaJasa).find((x) => x.id === o.value);
      const sama = !!kecuali && (o.value === kecuali.id || samaNama(rec?.nama, kecuali.nama));
      o.disabled = sama;
      o.textContent = sel.name === 'petugas2Id' ? `${rec?.nama || ''}${sama ? label : ''}` : `${rec ? (sama ? rec.nama : namaPJ(rec)) : ''}${sama ? label : ''}`;
      if (sama && o.selected) { sel.value = ''; S.lap[sel.name] = ''; }
    }
  };
  atur(document.querySelector('select[name=petugas2Id]'), satu.peg, ' (sudah petugas 1)');
  atur(document.querySelector('select[name=saksi2Id]'), satu.pj, ' (sudah saksi 1)');
  const info = $('#infoSaksi2');
  if (info) info.textContent = infoPJ($('select[name=saksi2Id]')?.value);
}

export function pernahDipakai(k, maks = 30) {
  const ada = new Map();
  // nama dan bentuk dari data master Jenis Barang didahulukan
  if (k === 'produk' || k === 'bentuk') for (const j of S.jenisBarang) {
    const v = String(j[k === 'produk' ? 'nama' : 'bentuk'] || '').trim();
    if (v && !ada.has(v.toLowerCase())) ada.set(v.toLowerCase(), v);
  }
  for (const r of S.laporan) { const v = String(r[k] || '').trim(); if (v && !ada.has(v.toLowerCase())) ada.set(v.toLowerCase(), v); }
  return [...ada.values()].slice(0, maks);
}

export function renderLapForm() {
  const L = S.lap;
  $$('.fab').forEach((e) => e.remove()); // tombol "Buat Laporan BA" dari daftar tidak boleh menutupi form
  setTopbar(L.id ? 'Edit Laporan BA' : 'Laporan BA Baru', 'BA Pemeriksaan Fisik & BA Pengambilan Contoh',
    `<button class="icon-btn" id="btnBack" aria-label="Kembali">${I.back}</button><button class="icon-btn" id="btnHelp" aria-label="Panduan" title="Panduan">${I.help}</button>`);
  const satu = orangPertama(L);
  const pegOpts = S.pegawai.map((p) => {
    const sama = p.id === satu.peg?.id || samaNama(p.nama, satu.peg?.nama);
    return `<option value="${esc(p.id)}" ${p.id === L.petugas2Id ? 'selected' : ''} ${sama ? 'disabled' : ''}>${esc(p.nama)}${sama ? ' (sudah petugas 1)' : ''}</option>`;
  }).join('') + (arsipOrang(L, 'petugas2') ? `<option value="${esc(L.petugas2Id)}" selected>[arsip] ${esc(L.petugas2.nama)}</option>` : '');
  const saksiArsip = arsipOrang(L, 'saksi2') ? `<option value="${esc(L.saksi2Id)}" selected>[arsip] ${esc(L.saksi2.nama)}</option>` : '';
  // k = kunci BANTUAN (tombol ?), bawah = keterangan di bawah kolom
  const f = (label, name, val, extra = '', k = '', bawah = '') =>
    `<div class="field ${k ? 'ada-bantu' : ''}"><label>${label}</label><input class="input" name="${name}"
      value="${esc(val ?? '')}" ${extra}>${bawah}${k ? tombolBantu(k) : ''}</div>`;
  // kolom dengan saran dari laporan sebelumnya: ketuk untuk mengisi
  const fSaran = (label, name, val, ph, hint = '', tombol = '') => {
    const daftar = pernahDipakai(name);
    return `<div class="field"><label>${label}</label><input class="input" name="${name}" value="${esc(val ?? '')}" placeholder="${ph}" list="dl-${name}">
      <datalist id="dl-${name}">${daftar.map((v) => `<option value="${esc(v)}">`).join('')}</datalist>${hint ? `<span class="hint">${hint}</span>` : ''}
      <div class="saran">${daftar.filter((v) => v !== val).slice(0, 3).map((v) => `<button type="button" data-isi="${name}" data-nilai="${esc(v)}">${esc(v)}</button>`).join('')}${tombol}</div></div>`;
  };
  const terkunci = nomorTerkunci(L);
  const fNomor = (name) => (!terkunci ? f('Nomor BA *', name, L[name], `autocapitalize="characters" placeholder="${name === 'noBaPfp' ? 'Cth: BA-12/PFP/2026' : 'Cth: BA-12/PCB/2026'}"`, 'baNomorManual')
    : `<div class="field ada-bantu"><label>Nomor BA <span class="badge gray">otomatis</span></label>
        <input class="agak-pudar input panjang" value="${esc(L[name] || '')}" placeholder="Terbit saat disimpan" readonly tabindex="-1" aria-readonly="true">
        <span class="tiny muted">${L[name]
          ? 'Nomor dari register pusat kantor; tidak dapat diubah.'
          : 'Nomor urut diambil dari register pusat kantor saat laporan disimpan. Bila offline, nomor terbit otomatis setelah online.'}</span>${tombolBantu('baNomor')}</div>`);
  main().innerHTML = `${L.id ? bilahMode('edit', 'Mengedit Laporan BA', L.noBaPfp || '') : ''}
    ${!S.sounding.length && !L.id
      ? `<div class="j-0-0-12 alert warn"${ke('Kalkulator Sounding')}><span>Belum ada data sounding. Simpan sounding awal &amp; akhir dari menu <b>Sounding</b> terlebih dahulu.</span></div>`
      : ''}
    <div class="card">
      <div class="card-title"><h2><span class="step">1</span>Hasil Sounding per Tangki</h2>${tombolBantu('baSounding')}</div>
      <div id="pairs"></div>
      <button class="btn ghost block" id="btnAddPair">${I.plus} Tambah Tangki</button>
      <div class="j-a12 total-box" id="lapTotal"></div>
      <div id="slotSaksi1"></div>
      <div id="slotLokasi"></div>
    </div>
    <form id="fLap" autocomplete="off">
      <div class="card">
        <div class="card-title"><h2><span class="step">2</span>Data Barang & Sarana Pengangkut</h2></div>
        <div class="grid">
          ${fSaran(
            'Jenis Barang / Produk *', 'produk', L.produk, 'Cth: RBD Palm Olein',
            'Ketik sendiri atau pilih. Bentuk fisiknya ikut terisi dan bisa diubah.',
            `<button type="button" class="saran-semua" id="btnContohBarang">${I.kotak} Contoh umum</button>`
          )}
          ${fSaran(
            'Bentuk Fisik / Warna / Bau *', 'bentuk', L.bentuk, 'Cth: Cair, kuning jernih',
            'Catat keadaan saat contoh diambil. Bila barang membeku di suhu ruang, sebutkan suhunya. Cth: Cair pada suhu ±55 °C, putih kekuningan, bau khas.'
          )}
          ${fSaran('Nama Sarana Pengangkut *', 'sarkut', L.sarkut, 'Cth: MT. MESON V.01/11')}
          <div class="field ada-bantu"><label>Waktu Pengajuan Contoh *</label><input class="input" type="datetime-local" name="waktuAju" value="${esc(L.waktuAju)}">${tombolBantu('baWaktu')}</div>
          <div class="field"><span class="label">Zona Waktu</span>${segZona('tzAju', L.tzAju)}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h2><span class="step">3</span>BA Pemeriksaan Fisik (BA-PFP)</h2></div>
        ${terkunci || kantorProfil()?.formatBaSounding
          ? ''
          : `<div class="j-0-0-12 alert info">${I.info}<span>Kode unit kantor ${esc(kantorProfil()?.kota || '')} belum diketahui, jadi nomor diketik manual. Kodenya ditambahkan lewat pembaruan aplikasi.</span></div>`}
        <div class="grid">
          ${fNomor('noBaPfp')}
          <div class="field"><label>Tanggal BA *</label><input class="input" type="date" name="tglBaPfp" value="${esc(L.tglBaPfp)}"></div>
          ${f('Tempat Penandatanganan *', 'lokasiBa', L.lokasiBa, 'placeholder="Cth: Kotabaru"')}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h2><span class="step">4</span>BA Pengambilan Contoh (BA‑PCB)</h2></div>
        <div class="grid">
          <div class="field"><span class="label">Pengambilan Contoh <span class="badge gray">opsional</span></span><div id="lapLembar" class="lc-daftar-ba"></div></div>
          ${f('Jumlah Contoh Barang (ml) *', 'jumlahContoh', L.jumlahContoh, 'placeholder="Cth: 1 botol @ 1.000 ml"', 'baContoh', '<div id="hintJumlah"></div>')}
          ${fNomor('noBaPcb')}
          <div class="field"><label>Tanggal BA *</label><input class="input" type="date" name="tglBaPcb" value="${esc(L.tglBaPcb)}"></div>
          <div class="field ada-bantu"><span class="label">Dasar Dokumen *</span><div class="seg zona" role="radiogroup" aria-label="Dasar Dokumen">${Object.entries(JENIS_DOK)
    .map(([v, l]) => `<label><input type="radio" name="jenisDok" value="${v}" ${v === jenisDok(L) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>${tombolBantu('baForm3d')}</div>
          ${f(
            `<span id="lblDok">Nomor ${JENIS_DOK[jenisDok(L)]} *</span>`, 'form3d', L.form3d,
            'autocapitalize="characters" spellcheck="false"', '', '<span class="hint" id="hintForm3d"></span>'
          )}
          <div class="field"><label>Nomor Instruksi Pemeriksaan <span class="badge gray">opsional</span></label>
            <input class="input" name="noInstruksi" value="${esc(L.noInstruksi ?? '')}" autocapitalize="characters" placeholder="Kosongkan bila tidak ada"></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h2>Petugas & Saksi Tambahan <span class="badge gray">opsional</span></h2>${tombolBantu('baOrang')}</div>
        <div class="grid">
          <div class="field"><label>Petugas Pengambil Contoh 2</label><select class="input" name="petugas2Id"><option value="">— Tidak ada —</option>${pegOpts}</select>
            <button type="button" class="di-kiri j-a4 btn sm ghost" id="btnTambahPeg2">${I.plus} Tambah petugas</button></div>
          <div class="field"><label>Saksi 2</label><select class="input"
            name="saksi2Id"><option value="">— Tidak ada —</option>${opsiPenggunaJasa(L.saksi2Id, satu.pj)}${saksiArsip}</select><span class="hint"
              id="infoSaksi2"></span>
            <button type="button" class="di-kiri j-a4 btn sm ghost" id="btnTambahSaksi2">${I.plus} Tambah saksi</button></div>
        </div>
      </div>
      <div id="slotSegar"></div>
    </form>
    <div class="j-b12 btn-row">
      <button class="btn ghost" id="btnLapBatal">Batal</button>
      <button class="btn" id="btnLapSimpan">${I.save} ${L.id ? 'Simpan Perubahan' : 'Simpan'}</button>
    </div>`;
  renderPairs();
  hitungForm3d();

  simpanDrafLap();
  $$('[data-bantu]', main()).forEach((b) => { b.onclick = () => bukaBantuan(b.dataset.bantu); });
  $('#btnHelp').onclick = () => bukaPanduan('ba');
  // Kembali: draf tetap disimpan (bisa dilanjutkan dari daftar). Batal: draf dibuang.
  $('#btnBack').onclick = () => { Object.assign(L, ambilForm($('#fLap'))); tulisDrafLap(false); S.view = null; go('data', { arah: -1 }); };
  $('#btnLapBatal').onclick = async () => {
    if (!(await confirmBox('Buang isian Laporan BA ini? Isian yang belum disimpan akan hilang.', { ok: 'Buang', danger: true }))) return;
    buangDrafLap(); S.view = null; go('data', { arah: -1 });
  };
  $('#btnAddPair').onclick = () => { L.pairs.push({ awalId: '', akhirId: '' }); renderPairs(); simpanDrafLap(); };
  $('#pairs').onchange = (e) => {
    const sel = e.target.closest('[data-p]');
    if (!sel) return;
    const i = +sel.closest('.pair').dataset.i;
    L.pairs[i][sel.dataset.p] = sel.value;
    renderPairs();
    tulisSegar();
    simpanDrafLap();
  };
  $('#pairs').onclick = (e) => {
    const b = e.target.closest('[data-del]');
    if (b) { L.pairs.splice(+b.dataset.del, 1); renderPairs(); tulisSegar(); simpanDrafLap(); }
  };
  // jenis barang dan bentuk fisiknya satu paket; bentuk yang diketik sendiri tidak pernah ditimpa
  const isiBentuk = () => {
    const f = $('#fLap').elements;
    const b = bentukBarang(f.produk.value);
    if (b && bentukOtomatis(f.bentuk.value)) f.bentuk.value = b;
  };
  $('#btnContohBarang').onclick = () => bukaContohBarang({
    onPilih: ({ nama, bentuk }) => {
      const f = $('#fLap').elements;
      if (bentukOtomatis(f.bentuk.value)) f.bentuk.value = bentuk;
      f.produk.value = nama;
      Object.assign(L, ambilForm($('#fLap')));
      simpanDrafLap();
    },
  });
  $('#fLap').oninput = (e) => {
    if (e.target.name === 'produk') isiBentuk();
    Object.assign(L, ambilForm($('#fLap')));
    hitungForm3d();
    if (e.target.name === 'jumlahContoh') tulisHintJumlah();
    simpanDrafLap();
  };
  $('#fLap').onchange = (e) => {
    if (e.target.name === 'jenisDok') gantiDasarDokumen(L, e.target.value);
    Object.assign(L, ambilForm($('#fLap'))); $('#infoSaksi2').textContent = infoPJ(L.saksi2Id); hitungForm3d();
    if (e.target.name === 'petugas2Id' || e.target.name === 'saksi2Id') tulisSegar();
    simpanDrafLap();
  };
  $('#fLap').onclick = (e) => {
    const lembar = e.target.closest('[data-lembar]');
    if (lembar) { bukaLembarContoh(lembar.dataset.lembar, () => { if (S.view === 'lap' && $('#lapLembar')) { renderPairs(); simpanDrafLap(); } }); return; }
    const b = e.target.closest('[data-isi]');
    if (!b) return;
    const f = $('#fLap').elements;
    f[b.dataset.isi].value = b.dataset.nilai;
    if (b.dataset.isi === 'produk') isiBentuk();
    Object.assign(L, ambilForm($('#fLap')));
    if (b.dataset.isi === 'jumlahContoh') { L._jumlahOto = b.dataset.nilai; tulisHintJumlah(); } // dari Pengambilan Contoh: ikut berubah bila lembarnya berubah
    simpanDrafLap();
  };
  // petugas/saksi baru langsung dari form: tersimpan di Data Master lalu terpilih di kolomnya
  const tambahOrang = (type, kolom) => formMaster(type, null, (row) => {
    Object.assign(L, ambilForm($('#fLap')), { [kolom]: row.id }, kolom === 'saksi1Id' ? { _saksi1Pilih: true } : {});
    tulisDrafLap(true);
    const y = scrollY;
    renderLapForm();
    scrollTo(0, y);
  });
  $('#btnTambahPeg2').onclick = () => tambahOrang('pegawai', 'petugas2Id');
  $('#slotSaksi1').onchange = (e) => {
    L.saksi1Id = e.target.value; L._saksi1Pilih = true;
    $('#infoSaksi1').textContent = infoPJ(L.saksi1Id);
    tulisLokasi(); kunciOrang2(); simpanDrafLap();
  };
  $('#slotLokasi').oninput = (e) => { L.lokasiSounding = e.target.value; L._lokasiKetik = !!e.target.value.trim(); simpanDrafLap(); };
  $('#slotSaksi1').onclick = (e) => { if (e.target.closest('#btnTambahSaksi1')) tambahOrang('penggunaJasa', 'saksi1Id'); };
  $('#btnTambahSaksi2').onclick = () => tambahOrang('penggunaJasa', 'saksi2Id');
  tulisSegar();
  $('#btnLapSimpan').onclick = sekali(simpanLaporan);
}

export function tulisSegar() {
  const slot = $('#slotSegar');
  if (!slot) return;
  const L = S.lap;
  const beda = bedaDataMaster(L);
  const ubah = L.id ? soundingBerubah(L) : [];
  const htmlUbah = ubah.length ? `<div class="j-0-0-12 alert info">${I.info}<span><span>Sounding berikut diubah setelah laporan ini disimpan. Menyimpan laporan akan memakai data terbarunya:</span>
    ${ubah.map((x) => `<b data-tetap>${esc(x.noTangki)} · ${esc(waktuPendek(x.waktu, x.tz))} · ${fmt(x.hasil.massaMT, 3)} MT</b>`).join('<br>')}</span></div>` : '';
  if (!beda.length) { slot.innerHTML = htmlUbah; return; }
  slot.innerHTML = `${htmlUbah}<div class="card segar${L._segarkan ? ' aktif' : ''}">
    <div class="card-title"><h2><i class="ik">${I.reset}</i>Data Master Sudah Berubah</h2></div>
    <p class="j-0-0-8 small muted">Laporan ini masih memakai data saat sounding disimpan. Yang berbeda dengan Data Master:</p>
    <ul class="small segar-daftar">${beda.map((b) => `<li><b data-tetap>${esc(b.nama || '-')}</b>: ${b.kolom.map((k) => `<span>${k}</span>`).join(', ')}</li>`).join('')}</ul>
    <label class="j-a10 switch"><span>Pakai data terbaru dari Data Master<br><span
      class="tiny muted">Diterapkan saat laporan disimpan, termasuk ke data sounding tangki yang dipakai.</span></span>
      <input type="checkbox" id="swSegar" ${L._segarkan ? 'checked' : ''}><span class="track"></span></label></div>`;
  $('#swSegar').onchange = (e) => { L._segarkan = e.target.checked; slot.firstElementChild.classList.toggle('aktif', L._segarkan); simpanDrafLap(); };
}

export const arsipOrang = (L, k) => {
  const id = L[`${k}Id`];
  return !!id && L[k]?.id === id && !byId(k === 'petugas2' ? S.pegawai : S.penggunaJasa, id);
};

export function htmlBeda(beda) {
  return `<ul class="sinkron-daftar">${beda.map((b) => `<li><div class="sd-judul"><span class="sd-jenis">${b.jenis}</span><b data-tetap>${esc(b.nama || '-')}</b>${b.label
    ? `<span class="sd-label">${b.label}</span>`
    : ''}</div>
    ${b.isi
      .map((x) => `<div class="sd-baris"><span class="sd-kolom">${x.l}</span><span class="sd-nilai"
        data-tetap><s>${esc(x.lama)}</s><i aria-hidden="true">→</i><b>${esc(x.baru)}</b></span></div>`)
      .join('')}</li>`).join('')}</ul>`;
}

export const htmlCatatanSinkron = (c) => (c.length
  ? `<div class="j-12-0-0 alert warn">${I.warn}<span>${c.map((x) => `<span class="blok">${esc(x)}</span>`).join('')}</span></div>`
  : '');

/** Selesai dengan { idSakelar: true/false } bila disetujui, false bila memilih tombol `lain`, null bila lembar ditutup. */
export function tanyaLembar({ title, body, ok, lain }) {
  return new Promise((res) => {
    let done = false;
    sheet({
      title, body,
      foot: `${lain ? `<button class="btn ghost" data-lain>${esc(lain)}</button>` : '<button class="btn ghost" data-close>Batal</button>'}<button class="btn" data-ok>${I.segar} ${esc(ok)}</button>`,
      onMount: (el, cl) => {
        el.querySelector('[data-ok]').onclick = () => {
          done = true;
          const pilihan = Object.fromEntries([...el.querySelectorAll('input[type=checkbox][id]')].map((i) => [i.id, i.checked]));
          cl(); res(pilihan);
        };
        el.querySelector('[data-lain]')?.addEventListener('click', () => { done = true; cl(); res(false); });
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); if (!done) res(null); } });
        obs.observe($('#sheet-root'), { childList: true });
      },
    });
  });
}

export const laporanPemakai = (id) => S.laporan.filter((r) => !r.diterima && r.pairs.some((p) => p.awalId === id || p.akhirId === id));

export async function simpanSinkron(soundingBaru, recBa = null) {
  const kini = Date.now();
  for (const { diterima, ...s } of soundingBaru) { // kiriman rekan yang diubah menjadi milik sendiri
    const b = { ...s, updatedAt: kini };
    await tandaiBilaBerubah(b, jsonLaporan(dataSounding(b)), 'Data sounding disinkronkan dengan data terbaru');
    await db.put('sounding', b);
  }
  if (recBa) {
    const ubah = new Set(soundingBaru.map((s) => s.id));
    const rec = { ...recBa, updatedAt: kini, pairs: recBa.pairs.map((p) => ({
      ...p, awal: p.awal && ubah.has(p.awal.id) ? { ...p.awal, updatedAt: kini } : p.awal,
      akhir: p.akhir && ubah.has(p.akhir.id) ? { ...p.akhir, updatedAt: kini } : p.akhir,
    })) };
    await tandaiBilaBerubah(rec, jsonBa(rec), 'Data laporan BA disinkronkan dengan data terbaru', jsonBa(rec, { lengkap: true }));
    await db.put('laporan', rec);
  }
}

/**
 * Samakan salinan data tanpa bertanya, hanya untuk dokumen yang BELUM pernah dicetak: nama dan identitas dari Data Master,
 * serta sounding terbaru di Laporan BA. updatedAt tidak diubah agar urutan daftar tetap.
 */
let sedangSegar = false;
export async function segarkanSalinan() {
  if (sedangSegar || umum()) return;
  sedangSegar = true;
  try {
    let n = 0;
    for (const { id } of [...S.sounding]) {
      const s = byId(S.sounding, id); const baru = s && !s.diterima && rencanaSounding(s, true).baru;
      if (baru) { await db.put('sounding', baru); n++; }
    }
    if (n) await loadAll();
    let m = 0;
    for (const { id } of [...S.laporan]) {
      const r = byId(S.laporan, id);
      const rec = r && !r.diterima && !r.verifikasi?.kode && rencanaBa(r, true).rec; // kiriman orang lain tetap seperti yang dikirim
      if (rec) { await db.put('laporan', rec); m++; }
    }
    if (m) await loadAll();
    if (n || m) gambarUlangDaftar();
  } finally { sedangSegar = false; }
}

/** Sounding yang datanya sudah berubah di Data Master, saat akan diubah. true = lanjut ke formulir, false = lembar ditutup. */
export async function sinkronSounding(id) {
  const s = byId(S.sounding, id);
  if (!s) return false;
  const rs = rencanaSounding(s);
  const ba = laporanPemakai(id).map((r) => ({ r, p: rencanaBa(r) })).filter((x) => x.p.rec);
  if (!rs.baru) return true;
  const body = `<p class="j-0-0-10 small muted">Data berikut sudah berubah di Data Master:</p>
    ${htmlBeda(rs.beda)}${htmlCatatanSinkron(rs.catatan)}
    ${ba.length ? `<div class="card sinkron-ba"><label class="switch"><span>Perbarui juga Laporan BA yang memakai sounding ini<br><span class="tiny muted"
      data-tetap>${ba.map((x) => esc(x.r.noBaPfp || tr('Menunggu nomor BA'))).join(', ')}</span></span>
      <input type="checkbox" id="swSinkronBa" checked><span class="track"></span></label></div>` : ''}
    ${s.verifikasi?.kode ? '<p class="j-10-2-0 tiny muted">Laporan Hitung yang sudah dicetak akan bertanda "diubah"; cetak ulang agar QR-nya sesuai.</p>' : ''}`;
  const jawab = await tanyaLembar({ title: 'Pakai Data Terbaru?', body, ok: 'Pakai', lain: 'Tetap Data Lama' });
  if (!jawab) return jawab === false;
  const ikutBa = ba.length > 0 && jawab.swSinkronBa !== false;
  if (ikutBa && !(await mintaPin('mengubah laporan BA'))) return false;
  await simpanSinkron([rs.baru]);
  await loadAll();
  let n = 0;
  if (ikutBa) {
    for (const { r } of ba) { const p = rencanaBa(byId(S.laporan, r.id)); if (p.rec) { await simpanSinkron(p.sounding, p.rec); n++; } }
    await loadAll();
  }
  renderData();
  toast(n ? 'Sounding dan Laporan BA diperbarui' : 'Data sounding diperbarui', 'ok');
  return true;
}

export async function sinkronBa(id) {
  const r = byId(S.laporan, id);
  if (!r) return;
  const p = rencanaBa(r);
  if (!p.rec) { toast(p.catatan[0] || 'Laporan BA ini sudah sesuai data terbaru', p.catatan.length ? 'err' : 'ok'); return; }
  const body = `<p class="j-0-0-10 small muted">Data berikut akan diperbarui dari Data Master dan data sounding terbaru:</p>
    ${htmlBeda(p.beda)}${htmlCatatanSinkron(p.catatan)}
    ${p.sounding.length ? `<p class="j-10-2-0 tiny muted"><span class="blok">Data sounding yang dipakai ikut diperbarui agar Laporan Hitung sama dengan BA:</span>
      <span class="blok" data-tetap>${p.sounding.map((x) => esc(`${x.noTangki} · ${waktuPendek(x.waktu, x.tz)}`)).join('<br>')}</span></p>` : ''}
    ${r.verifikasi?.kode ? '<p class="j-6-2-0 tiny muted">BA yang sudah dicetak akan bertanda "diubah"; cetak ulang agar QR-nya sesuai.</p>' : ''}`;
  if (!(await tanyaLembar({ title: 'Perbarui Laporan BA', body, ok: 'Perbarui' }))) return;
  if (!(await mintaPin('mengubah laporan BA'))) return;
  await simpanSinkron(p.sounding, p.rec);
  await loadAll();
  renderData();
  toast('Laporan BA diperbarui', 'ok', { label: 'Buat PDF', fn: () => cetakLaporan(id) });
}

export const MIN_FORM3D = 23;

export const panjangForm3d = (v) => String(v || '').replace(/\s/g, '').length;

export const CONTOH_NO_DOK = 'Cth: 123456 tanggal 18-12-2026';

export function gantiDasarDokumen(L, baru) {
  const kolom = $('#fLap').elements.form3d;
  const k = kantorProfil();
  L._noDok = { ...(L._noDok || {}), [jenisDok(L)]: kolom.value };
  kolom.value = L._noDok[baru] ?? (baru === '3d' && k?.format3d ? k.format3d + new Date().getFullYear() : '');
  L.jenisDok = baru;
  $('#lblDok').textContent = `Nomor ${JENIS_DOK[baru]} *`;
  hitungForm3d();
}

export function hitungForm3d() {
  const el = $('#hintForm3d');
  if (!el) return;
  const n = panjangForm3d(S.lap.form3d);
  const kolom = $('#fLap')?.elements.form3d;
  if (jenisDok(S.lap) !== '3d') {
    // PEB/PIB: nomor pendaftaran 6 angka beserta tanggal daftarnya (salin dari dokumen; bukan nomor aju)
    if (kolom) kolom.placeholder = CONTOH_NO_DOK;
    el.textContent = n ? `${n} karakter · nomor pendaftaran 6 angka beserta tanggalnya` : 'Nomor pendaftaran 6 angka beserta tanggalnya, salin dari dokumen';
    return;
  }
  if (kolom) kolom.placeholder = 'Salin lengkap dari Form 3D';
  el.textContent = n >= MIN_FORM3D ? `${n} karakter` : `${n} dari minimal ${MIN_FORM3D} karakter`;
}

export const nomorTerkunci = (L) => L.penomoran?.mode === 'pusat' || (!L.id && modePusat());

export async function simpanLaporan() {
  const L = S.lap;
  Object.assign(L, ambilForm($('#fLap')));
  const pairs = L.pairs.map((p) => ({ ...p, ...hitungPair(p) }));
  const err = [];
  if (pairs.some((p) => !p.valid)) err.push('Lengkapi pilihan sounding awal & akhir setiap tangki (keduanya tidak boleh kosong).');
  const terkunci = nomorTerkunci(L);
  const wajib = {
    produk: 'Jenis barang', bentuk: 'Bentuk fisik', sarkut: 'Nama sarana pengangkut', jumlahContoh: 'Jumlah contoh',
    waktuAju: 'Waktu pengajuan contoh', noBaPfp: 'Nomor BA-PFP', tglBaPfp: 'Tanggal BA-PFP', lokasiBa: 'Tempat penandatanganan',
    noBaPcb: 'Nomor BA-PCB', tglBaPcb: 'Tanggal BA-PCB', form3d: `Nomor ${JENIS_DOK[jenisDok(L)]}`,
  };
  if (terkunci) { delete wajib.noBaPfp; delete wajib.noBaPcb; }
  const kosong = Object.entries(wajib).filter(([k]) => !String(L[k] || '').trim()).map(([, v]) => v);
  const tanpaPJ = soundingTanpaPJ(L);
  const pj1 = tanpaPJ.length ? byId(S.penggunaJasa, L.saksi1Id) : null;
  if (adaTanpaLokasi(L) && !String(L.lokasiSounding || '').trim()) kosong.unshift('Lokasi sounding');
  if (tanpaPJ.length && !pj1) kosong.unshift('Pengguna jasa');
  if (kosong.length) err.push(`${kosong.join(', ')} belum diisi.`);
  if (!terkunci && (/X\//.test(L.noBaPfp) || /X\//.test(L.noBaPcb))) err.push('Nomor BA masih mengandung "X". Ganti dengan nomor urut.');
  {
    const satu = orangPertama(L);
    const p2 = byId(S.pegawai, L.petugas2Id);
    const s2 = byId(S.penggunaJasa, L.saksi2Id);
    if (p2 && (p2.id === satu.peg?.id || samaNama(p2.nama, satu.peg?.nama))) err.push(`Petugas Pengambil Contoh 2 (${p2.nama}) sama dengan petugas pertama. Pilih petugas lain atau "Tidak ada".`);
    if (s2 && (s2.id === satu.pj?.id || samaNama(s2.nama, satu.pj?.nama))) err.push(`Saksi 2 (${s2.nama}) sama dengan saksi pertama. Pilih saksi lain atau "Tidak ada".`);
  }
  pairs.forEach((p, i) => {
    if (!p.valid) return;
    if (p.a && p.b && (p.a.waktu || '') > (p.b.waktu || '')) err.push(`Tangki ${i + 1}: waktu sounding akhir lebih awal dari sounding awal.`);
    if (p.hasilMT < 0) err.push(`Tangki ${i + 1}: hasil negatif (sounding akhir lebih besar dari awal).`);
  });
  if (!err.length && pairs.every((p) => p.hasilMT === 0)) err.push('Jumlah barang 0 MT. Tidak ada barang yang diperiksa.');
  if (err.length) {
    sheet({
      title: 'Data belum lengkap', body: `<div class="j-0 alert err"><ul>${err.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`,
      foot: '<button class="btn" data-close>OK</button>',
    });
    return;
  }
  const warn = [];
  if (pairs.some((p) => p.hasilMT === 0)) warn.push('Ada tangki dengan hasil 0 MT.');
  if (jenisDok(L) === '3d' && panjangForm3d(L.form3d) < MIN_FORM3D) warn.push(`Nomor Form 3D tampaknya belum lengkap (kurang dari ${MIN_FORM3D} karakter).`);
  const dup = !terkunci && S.laporan.find((r) => r.id !== L.id && r.noBaPfp && r.noBaPfp.toUpperCase() === L.noBaPfp.toUpperCase());
  if (dup) warn.push(`Nomor BA-PFP ${L.noBaPfp} sudah dipakai laporan lain.`);
  if (warn.length && !(await confirmBox(`${warn.join(' ')} Tetap simpan?`, { ok: 'Tetap Simpan' }))) return;
  if (!(await mintaPin(L.id ? 'menyimpan perubahan laporan BA' : 'membuat laporan BA'))) return;
  // sounding kiriman rekan yang dipakai di BA sendiri menjadi milik sendiri: ikut disegarkan, dan tidak ditimpa kiriman berikutnya
  for (const p of pairs) {
    for (const k of ['a', 'b']) {
      if (!p[k]?.diterima) continue;
      const { diterima, ...isi } = p[k]; p[k] = isi;
      if (byId(S.sounding, isi.id)) await db.put('sounding', isi);
    }
  }
  // pengguna jasa dan lokasi yang menyusul ikut disimpan ke soundingnya, supaya Laporan Hitung dan BA sama
  for (const p of pairs) {
    for (const k of ['a', 'b']) {
      if (!p[k] || (p[k].penggunaJasa?.nama && String(p[k].lokasi || '').trim())) continue;
      const isi = p[k].penggunaJasa?.nama ? {} : salinanPJ(L, p[k]) || salinPJ(pj1);
      const lokasi = lokasiSounding(L, p[k]) || titleCase(L.lokasiSounding);
      p[k] = { ...p[k], ...isi, lokasi, raw: { ...p[k].raw, lokasi, ...(isi.penggunaJasa ? { penggunaJasaId: isi.penggunaJasa.id } : {}) } };
      if (!byId(S.sounding, p[k].id)) continue; // tinggal salinan di laporan
      p[k].updatedAt = Date.now();
      await tandaiBilaBerubah(p[k], jsonLaporan(dataSounding(p[k])), 'Data sounding diubah oleh petugas');
      await db.put('sounding', p[k]);
      await lengkapiPemilikTangki(p[k]);
    }
  }
  // petugas/saksi/perusahaan terbaru dari Data Master: sounding tangki ikut diperbarui agar Laporan Hitung sama dengan BA
  if (L._segarkan) {
    for (const p of pairs) {
      for (const k of ['a', 'b']) {
        if (!p[k]) continue;
        const baru = soundingSegar(p[k]);
        if (JSON.stringify(baru) === JSON.stringify(p[k])) continue;
        if (byId(S.sounding, baru.id)) {
          baru.updatedAt = Date.now();
          await tandaiBilaBerubah(baru, jsonLaporan(dataSounding(baru)), 'Data petugas atau saksi diperbarui dari Data Master');
          await db.put('sounding', baru);
        }
        p[k] = baru;
      }
    }
  }

  const prev = L.id ? byId(S.laporan, L.id) : null;
  const ref = pairs[0].a || pairs[0].b;
  const p2 = byId(S.pegawai, L.petugas2Id);
  const sk2 = byId(S.penggunaJasa, L.saksi2Id);
  // sudah dihapus dari Data Master tetapi masih dipilih: pakai salinan lama, jangan hilang diam-diam
  const p2Snap = p2 ? snapPegawai(p2) : arsipOrang(L, 'petugas2') ? L.petugas2 : null;
  const sk2Snap = sk2 ? { id: sk2.id, nama: sk2.nama, jabatan: sk2.jabatan, perusahaan: byId(S.perusahaan, sk2.perusahaanId)?.nama || '' } : arsipOrang(L, 'saksi2') ? L.saksi2 : null;
  const rec = {
    id: L.id || uid(),
    createdAt: prev?.createdAt || Date.now(),
    updatedAt: Date.now(),
    pairs: pairs.map((p) => ({
      awalId: p.awalId, akhirId: p.akhirId,
      awal: p.a ? JSON.parse(JSON.stringify(p.a)) : null,
      akhir: p.b ? JSON.parse(JSON.stringify(p.b)) : null,
      hasilMT: p.hasilMT,
    })),
    totalMT: totalHasil(pairs.map((p) => p.hasilMT)),
    produk: titleCase(L.produk), bentuk: L.bentuk, sarkut: L.sarkut, jumlahContoh: L.jumlahContoh,
    waktuAju: L.waktuAju, tzAju: L.tzAju,
    noBaPfp: terkunci ? (prev?.noBaPfp || '') : L.noBaPfp.toUpperCase(), tglBaPfp: L.tglBaPfp, lokasiBa: titleCase(L.lokasiBa),
    noBaPcb: terkunci ? (prev?.noBaPcb || '') : L.noBaPcb.toUpperCase(), tglBaPcb: L.tglBaPcb, form3d: L.form3d.trim().toUpperCase(),
    ...(jenisDok(L) === '3d' ? {} : { jenisDok: jenisDok(L) }),
    noInstruksi: String(L.noInstruksi || '').trim().toUpperCase(),
    petugas2: p2Snap,
    saksi2: sk2Snap,
    kantor: ref?.kantor || snapKantor(kantorProfil()),
  };
  if (terkunci) rec.penomoran = penomoranBaru(prev?.penomoran, rec);
  // QR yang sudah terbit: pertahankan kodenya; bila isinya berubah, QR lama ditandai "diubah"
  if (prev?.verifikasi) rec.verifikasi = prev.verifikasi;
  if (prev?.verifikasiLama) rec.verifikasiLama = prev.verifikasiLama;
  await tandaiBilaBerubah(rec, jsonBa(rec), 'Data laporan BA diubah oleh petugas', jsonBa(rec, { lengkap: true }));
  await db.put('laporan', rec);
  buangDrafLap();
  if (!terkunci) {
    await catatNomor('pfp', rec.noBaPfp);
    await catatNomor('pcb', rec.noBaPcb);
  }
  await loadAll();
  S.view = null;
  S.dataTab = 'laporan';
  go('data');
  if (nomorTertunda(rec)) {
    toast(navigator.onLine && sync.siap() && S.akun?.uid
      ? 'Laporan tersimpan. Mengambil nomor BA dari server…'
      : 'Laporan tersimpan. Nomor BA terbit otomatis setelah perangkat online.', navigator.onLine ? '' : 'err');
    prosesServer();
  } else toast('Laporan BA tersimpan', 'ok', { label: 'Buat PDF', fn: () => cetakLaporan(rec.id) });
}

export function penomoranBaru(lama, rec) {
  const k = kantorProfil();
  const p = lama ? JSON.parse(JSON.stringify(lama)) : { mode: 'pusat', kantorId: k?.id || '' };
  const isi = (j, format, tgl) => {
    if (p[j]?.n) return; // sudah terbit: tidak berubah
    p[j] = { format: p[j]?.format || format, tahun: tahunDari(tgl) };
  };
  isi('pfp', k?.formatBaSounding, rec.tglBaPfp);
  isi('pcb', k?.formatBaSampling, rec.tglBaPcb);
  return p;
}
