// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Menu Draft Survey: kalkulator untuk satu kali baca (satu kondisi kapal) dan lembar simpannya.
// Rumus, pengaman isian, dan bentuk datanya di draft.js; gambarnya di ilustrasi-draft.js; daftar, laporan akhir, dan cetaknya di fitur-lapdraft.js.
// Satu survei tersimpan di koleksi 'draft' dengan tunggal: true (S.survei). Akun Umum hanya memakai kalkulatornya.
import { db } from './db.js';
import { betaTersimpan, periksaBeta } from './beta-tanda.js';
import { esc, fmt, fmtRaw, isNum, nowLocalIso, parseNum, round, uid, waktuPendek } from './util.js';
import { tandaiKalkulator } from './tandai-istilah.js';
import { transisi } from './gerak.js';
import { htmlRincianDraft, PENGANTAR_BULAT } from './pembulatan.js';
import {
  angka, asalLcf, BACAAN, bacaTabelKapal, bobotTengah, bolehKosong, caraRata, draftSisi, hasilSurvei, hitungSarat, interpolasiTabel, jsonSurvei, KAPAL, keliru, KONDISI, kondisiSurvei,
  kunciKapal, LAMBUNG, LIST, pekaDraft, PENGURANG, qmTabel, rataOmbak, ribuan, sahSurvei, SARAT, tangkiKapal, tidakCocokTpc, ubahLcf,
} from './draft.js';
import { bukaDasar, bukaOmbak, bukaTangki } from './alat-draft.js';
import { aturLcf, htmlAjakVideo, kartuVideo, htmlBacaSarat, htmlCariJarak, htmlTabelHidro, KET_JARAK, pintuVideo, ketMiring, svgKapal3d, svgLambung, svgLcf, tampilJarak } from './ilustrasi-draft.js';
import { nomorIsian, pasangPutar } from './viz.js';
import { kapalBesar } from './gambar-layar.js';
import { pasangSimAir } from './simulasi-draft.js';
import { I } from './ikon.js';
import { $, $$, byId, kantorProfil, laptop, main, profil, S, sekali, tzDefault, umum } from './inti.js';
import { KUNCI_DRAF_SURVEI, muatDraft, saveSettings } from './data.js';
import { bukaButuhBantuan, bukaContohLaporan, bukaPeriksa, bukaTampilan, fitur, htmlTombolContoh } from './muat.js';
import { confirmBox, htmlAndai, htmlCatatanKeliru, opt, sheet, toast, TOMBOL_TANDA } from './lembar.js';
import { pasangNama, segZona } from './pilihan.js';
import { bandingkanKapal } from './banding-survei.js';
import { warnaiIsian } from './isian-salah.js';
import { animasiMasuk, go, setTopbar, tempatHasil } from './layar.js';
import { ambilForm } from './isian.js';
import { bilahMode, htmlAlat, tombolIstilah } from './hitung-html.js';
import { bukaBantu, ingatBantu, kelasTampilan, pasangPetunjuk, tandaiLipat } from './hitung-langkah.js';
import { tandaiBilaBerubah } from './cetak.js';
import { renderPengingat } from './tunda.js';
import { renderInstallBanner } from './pasang.js';

const baru = (isi = {}) => ({
  id: uid(), tunggal: true, kondisi: 'awal', kapalId: '', namaKapal: '', barang: '', perusahaan: '', lokasi: '', wakil: '', catatan: '', arah: 'muat',
  tz: tzDefault(), kapal: { rhoTabel: '1,025' }, awal: { waktu: '' }, akhir: { waktu: '' }, dibuat: Date.now(), ...isi,
});
/** Data fiktif: kapal 180 m sebelum muat. */
const contohSurvei = () => baru({
  contoh: true, namaKapal: 'MV Contoh Bahari', kapal: { lbp: '180', lightship: '9850', rhoTabel: '1,025', jarakH: '1,20', jarakT: '0,50', jarakB: '6,80' },
  awal: {
    waktu: '', ...CONTOH_BACA, disp: '17850',
    tpc: '48,2', lcf: '-4,1', dmtc: '9,5', rho: '1,022', ballast: '6200', airTawar: '210', bahanBakar: '940', lain: '0',
  },
});
const mt = (v) => (isNum(v) ? `${fmt(v, 3)} MT` : '–');
const m = (v) => (isNum(v) ? `${fmt(v, 4)} m` : '–');
/** Angka untuk diisikan ke kolom: koma desimal, tanpa titik ribuan. */
const isian = (v, d = 3) => String(round(v, d)).replace('.', ',');
const TABEL = [['disp', 'Displacement', 'MT', '18540'], ['tpc', 'TPC', 't/cm', '48,3'], ['lcf', 'LCF', 'm', '-4,0'], ['dmtc', 'Selisih MTC', 't·m/cm', '9,5']];
/** Arti singkat tiap kolom, ditulis di bawah labelnya. */
const ARTI = { lbp: 'panjang dari FP ke AP', lightship: 'berat kapal kosong', rhoTabel: 'umumnya 1,025',
  disp: 'berat kapal dan isinya', tpc: 'berat per 1 cm draft', lcf: 'titik tumpu kapal', dmtc: 'MTC di atas − di bawah', rho: 'air di samping kapal' };
/** Letak angka draft: [kunci, label, nama, titik ukur, pilihan kiri, pilihan kanan], urut seperti di gambar (kiri = ke buritan). Tiap pilihan: [tanda di rumus, teks lengkap, teks di layar]. */
const JARAK = [['jarakH', 'Haluan (depan)', 'Haluan', 'dari FP', ['', 'Di belakang FP', 'Belakang'], ['-', 'Di depan FP', 'Depan']],
  ['jarakT', 'Tengah kapal', 'Tengah kapal', 'dari tengah', ['', 'Di belakang tengah', 'Belakang'], ['-', 'Di depan tengah', 'Depan']],
  ['jarakB', 'Buritan (belakang)', 'Buritan', 'dari AP', ['-', 'Di belakang AP', 'Belakang'], ['', 'Di depan AP', 'Depan']]];
const TANPA_JARAK = 'Jarak haluan atau buritan belum diisi, jadi angka draftnya dianggap tepat di FP atau AP. Cari di buku stabilitas, atau isi 0 bila memang tepat.';
/** Saat petunjuk disembunyikan cukup satu baris; tidak dihilangkan karena jarak yang terlewat mengubah hasil. */
const JARAK_KOSONG = 'Jarak yang kosong dihitung 0 m.';
const OMBAK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0M3 15.5c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0"/></svg>';
const tanpaJarak = () => !D.kapal.jarakH || !D.kapal.jarakB;

// ------------------------------------------------------------------ halaman
let D = null; // survei yang sedang diisi
let putar = 0.5; // sudut pandang gambar kapal
let aktif = ''; // bacaan yang sedang diketik, ditandai di gambar
let bulatBuka = false; // kartu Rincian Pembulatan
let tampil = new Set(); // catatan yang sudah ditampilkan
const tutup = new Set(); // langkah yang diciutkan
const rinciKini = { teks: '' }; // isi Rincian Perhitungan yang sedang tampil
const bacaSisa = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); return d?.tunggal && d.kapal && d.awal ? { ...baru(), ...d } : null; } catch { return null; } };
const titip = () => { if (!D.contoh) try { localStorage.setItem(KUNCI_DRAF_SURVEI, JSON.stringify(D)); } catch { /* penuh */ } };
const buangSisa = () => localStorage.removeItem(KUNCI_DRAF_SURVEI);
const isiDari = (x) => JSON.stringify([x.kapal, x.awal, x.ombak || {}, x.lcfAsal || '', x.rho3 || '']);

/** Catatan di bawah kolom. */
const tambahan = (k) => (PENGURANG.some(([x]) => x === k) ? `<p class="ds-tanda" data-tanda="${k}" hidden></p>` : '');
/** Kolom -> istilah yang dibuka tombol "?"-nya. Kolom baru yang ada istilahnya didaftarkan di sini. */
const BANTU = { lbp: 'lbp', lightship: 'lightship', rhoTabel: 'densitytabel', disp: 'displacement', tpc: 'tpc', lcf: 'lcf', dmtc: 'mtc', lunas: 'pelatlunas',
  ballast: 'ballast', airTawar: 'bekal', bahanBakar: 'bekal', lain: 'pengurang' };
const kolom = (grup, k, label, unit, ph = '', nomor = 0) => `<div class="field${BANTU[k] ? ' ada-bantu' : ''}"><label
  for="ds-${grup}-${k}"><span>${nomor ? nomorIsian(nomor) : ''}${label}</span>${ARTI[k]
  ? `<small>${ARTI[k]}</small>`
  : ''}</label><div class="input-unit">${k === 'lcf' ? TOMBOL_TANDA : ''}
  <input class="input num" id="ds-${grup}-${k}" data-g="${grup}" data-k="${k}" inputmode="decimal" autocomplete="off"
    enterkeyhint="next"${k === 'lcf' ? ' aria-describedby="dsLcfKet"' : ''} value="${esc((k === 'lcf' ? teksLcf() : D[grup][k]) || '')}"
      placeholder="${ph}"><span class="unit">${unit}</span></div>${tambahan(k)}${BANTU[k]
    ? tombolIstilah(BANTU[k], label)
    : ''}</div>`;
const langkah = (n, ikon, warna, judul, isi, bantu = '') => `<div class="card ${warna} langkah${tutup.has(n) ? ' tutup' : ''}" data-l="${n}">
  <div class="card-title lk-kepala"><h2><i class="ik">${ikon}</i><span class="judul-langkah" role="button" tabindex="0"
    aria-expanded="${!tutup.has(n)}"><small>Langkah ${n} dari 4</small><span>${judul}</span><em class="lk-ringkas" data-ringkas="${n}"
      data-tetap></em></span></h2>${bantu}<i class="lk-panah" aria-hidden="true">${I.chevron}</i></div><div class="ds-kondisi">${isi}<div class="ds-catat"
        data-catat="${n}" aria-live="polite"></div></div></div>`;
/** Jarak angka draft, satu baris per tempat: angkanya diketik tanpa tanda, arahnya dipilih. Tersimpan sebagai angka bertanda seperti di rumus. */
const kolomJarak = ([k, label, nama, dari, ...sisi], n) => {
  const v = String(D.kapal[k] || ''); const neg = v.startsWith('-');
  return `<div class="ds-baris ds-jarak"><label class="ds-nama"
    for="ds-j-${k}"><b>${nomorIsian(n + 1)}<span>${nama}</span></b><small>${dari}</small></label><div class="input-unit"><input class="input num"
      id="ds-j-${k}" data-j="${k}" data-unit="m" inputmode="decimal" autocomplete="off" value="${esc(v.replace(/^-/, ''))}" placeholder="0"></div>
    <div class="ds-geser" role="radiogroup" aria-label="${label}">${sisi.map(([t, l, pendek]) =>
      `<label><input type="radio" name="ds-a-${k}" data-arah="${k}" value="${t}"
        aria-label="${l}" ${neg === (t === '-') ? 'checked' : ''}><span>${pendek}</span></label>`)
      .join('')}</div></div>`;
};
/** Bacaan draft: satu baris per tempat, kolom kiri dan kanan kapal. */
const TEMPAT = [['haluan', 'Haluan', 'depan'], ['tengah', 'Tengah kapal', ''], ['buritan', 'Buritan', 'belakang']];
/** Contoh angka di kotak yang kosong; sama dengan bacaan di data contoh. */
const CONTOH_BACA = { haluanKi: '3,10', haluanKa: '3,14', tengahKi: '3,84', tengahKa: '3,90', buritanKi: '4,60', buritanKa: '4,64' };
const CONTOH_RHO = ['1,020', '1,021', '1,022'];
const kolomBaca = (k) => {
  const label = BACAAN.find(([x]) => x === k)[1];
  return `<div class="input-unit"><input class="input num" id="ds-awal-${k}" data-g="awal" data-k="${k}" data-unit="m" aria-label="${label}"
    inputmode="decimal" autocomplete="off" enterkeyhint="next" value="${esc(D.awal[k] || '')}" placeholder="${CONTOH_BACA[k]}"><button type="button" class="icon-btn ds-ombak"
      data-ombak="${k}" aria-label="Catat ombak: ${label}" title="Catat ombak">${OMBAK}</button></div>`;
};
const htmlBacaan = () => `<div class="ds-tab ds-baca"><div class="ds-baris ds-kepala"
  aria-hidden="true"><span></span><span>Kiri (m)</span><span>Kanan (m)</span></div>${TEMPAT.map(([k, nama, arti]) =>
  `<div class="ds-baris"><div class="ds-nama"><b>${nama}</b>${arti ? `<small>${arti}</small>` : ''}</div>${kolomBaca(`${k}Ki`)}${kolomBaca(`${k}Ka`)}</div>`).join('')}</div>`;
/** Gambar letak angka draft mengikuti LBP, jarak, dan arah yang sedang diisi. */
function gambarJarak() {
  tampilJarak($('#dsGambarJarak'), {
    lbp: parseNum(D.kapal.lbp),
    ...Object.fromEntries(JARAK.map(([k]) => [k, { n: parseNum($(`[data-j=${k}]`).value), minus: $(`[data-arah=${k}]:checked`).value === '-' }])),
  });
  $('#dsKetJarak').classList.toggle('hidden', !tanpaJarak());
}

const saratKini = () => (parseNum(D.kapal.lbp) > 0 ? hitungSarat(angka(D.awal), angka(D.kapal)) : null);

/** Kolom koreksi list tampil bila draft tengah kiri dan kanan berbeda 10 cm atau lebih, atau bila sudah terisi. Beda yang tidak mungkin sudah ditolak di Langkah 2. */
function tampakList() {
  if (LIST.some(([x]) => String(D.awal[x] || '').trim())) return true;
  const beda = Math.abs(parseNum(D.awal.tengahKi) - parseNum(D.awal.tengahKa));
  return beda >= 0.1 - 1e-9 && !(beda > parseNum(D.kapal.lbp) / 60);
}
function tampilList(k) {
  const el = $('#dsList'); el.hidden = !tampakList();
  if (el.hidden) return;
  const kp = angka(D.kapal); const [ki, ka] = LIST.map(([x]) => draftSisi(k, kp, x));
  const teks = ![ki, ka].every(isNum) ? 'Isi draft tengah kiri dan kanan di Langkah 2 dulu.'
    : kp.lunas > 0 ? `Baca TPC di tabel kapal pada draft moulded kiri ${fmt(ki, 3)} m dan kanan ${fmt(ka, 3)} m, yaitu draft tengah dikurangi tebal pelat dasar. Boleh dikosongkan.`
      : `Baca TPC di tabel kapal pada draft tengah kiri ${fmt(ki, 2)} m dan kanan ${fmt(ka, 2)} m. Boleh dikosongkan.`;
  if ($('#dsListKet').dataset.isi !== teks) { $('#dsListKet').dataset.isi = teks; $('#dsListKet').textContent = teks; }
}

/** Isian wajib pertama yang masih kosong: [id elemen, langkah, label]. */
function berikut() {
  if (!isNum(parseNum(D.kapal.lbp))) return ['ds-kapal-lbp', 1, 'LBP'];
  const sarat = saratKini();
  for (const [k, l] of [...BACAAN, ...TABEL, ['rho', 'Density air']]) if (!isNum(parseNum(D.awal[k])) && !(bolehKosong(k, sarat) && !D.awal[k])) return [`ds-awal-${k}`, SARAT.includes(k) ? 2 : k === 'rho' ? 4 : 3, l];
  return null;
}
/** Tabel kapal yang tersimpan, LCF-nya sudah dari tengah kapal. */
const tabelKapal = () => {
  const k = byId(S.kapal, D.kapalId); const { baris } = bacaTabelKapal(k?.tabel);
  return baris.map((x) => ({ ...x, lcf: ubahLcf(x.lcf, asalLcf(k), parseNum(D.kapal.lbp)) }));
};

// LCF diketik seperti di buku kapal. Yang tersimpan di awal.lcf selalu dari tengah kapal, jadi rumus, PDF, dan QR tidak berubah.
const ASAL_LCF = [['tengah', 'Dari tengah kapal', 'plus ke belakang'], ['haluan', 'Dari tengah kapal', 'plus ke depan'], ['ap', 'Dari AP', 'plus ke depan']];
const asalKini = () => asalLcf(D);
/** LCF dari buku kapal ⇄ cara SMARTS, untuk pilihan yang sedang dipakai. */
const ubah = (v) => ubahLcf(v, asalKini(), parseNum(D.kapal.lbp));
/** Asal LCF untuk rekaman baru; bawaannya tidak ditulis. */
const simpanAsal = (x) => (asalLcf(x) === 'tengah' ? {} : { lcfAsal: x.lcfAsal });
const CONTOH_LCF = { tengah: ['-4,0', '-3,9'], haluan: ['4,0', '3,9'], ap: ['94,0', '93,9'] };
const teksLcf = () => (asalKini() === 'tengah' ? D.awal.lcf : D.lcfAp) || '';
function isiLcf(teks, asal = asalKini()) {
  if (asal !== 'tengah') {
    const v = parseNum(teks);
    Object.assign(D, { lcfAsal: asal, lcfAp: teks });
    D.awal.lcf = teks.trim() && !isNum(v) ? teks : isNum(v) && isNum(ubah(v)) ? isian(ubah(v), 4) : ''; // yang bukan angka tetap terbaca keliru
  } else { delete D.lcfAsal; delete D.lcfAp; if (teks !== (D.awal.lcf || '')) D.awal.lcf = teks; }
}
/** Bentuk lambung menentukan bobot draft tengah (caraRata di draft.js). */
const htmlLambung = () => `<div class="field ada-bantu"><span class="label" id="dsLambungLabel">Bentuk lambung dilihat dari atas</span>${tombolIstilah('bentuklambung', 'Bentuk lambung dilihat dari atas')}<div class="ds-saat ds-lambung" role="radiogroup" aria-labelledby="dsLambungLabel" aria-describedby="dsLambungKet">${LAMBUNG
  .map(([v, l, ket]) => `<label><input type="radio" name="dsLambung" value="${v}" ${(bobotTengah(D.kapal) === 4) === (v === '4') ? 'checked' : ''}><span><b>${l}</b><small>${ket}</small>${svgLambung(v === '4')}</span></label>`).join('')}</div><p class="small muted" id="dsLambungKet"></p></div>`;
function tampilLambung() {
  const kotak = bobotTengah(D.kapal) === 4; const { nama, rumus } = caraRata(D.kapal);
  $('#dsLambungKet').innerHTML = `<span>Draft rata-rata</span> = <span>${rumus}</span>`;
  $('#dsQmNama').innerHTML = `${nama}<small>${kotak ? 'tongkang kotak' : 'draft rata-rata'}</small>`;
  $('#dsLcfKotak').hidden = !kotak;
}
/** Letak LCF ditulis dengan kata, bukan plus atau minus: tanda di rumus bisa berlawanan dengan tanda di buku kapal yang baru diketik. */
const letakLcf = (n) => `<span>Letak LCF</span>: ${n ? `<b data-tetap>${fmtRaw(Math.abs(n))} m</b> <span>${n < 0 ? 'di depan tengah kapal' : 'di belakang tengah kapal'}</span>` : '<span>tepat di tengah kapal</span>'}`;
function tampilLcf() {
  const v = parseNum(D.lcfAp); const asal = asalKini(); const lain = asal !== 'tengah';
  aturLcf($('.ds-asal'), parseNum(D.awal.lcf));
  $('#dsLcfHasil').hidden = !lain || !isNum(v);
  $('#dsLcfHasil').innerHTML = asal === 'haluan' || parseNum(D.kapal.lbp) > 0 ? letakLcf(parseNum(D.awal.lcf)) : 'Isi LBP di Langkah 1 dulu, supaya bisa diubah.';
  $('#dsLcfKet').innerHTML = asal === 'haluan' ? 'Ketik LCF apa adanya dari buku kapal: plus bila di depan tengah kapal, minus bila di belakangnya. SMARTS menyesuaikan rumusnya sendiri.'
    : lain ? 'Ketik LCF seperti di buku kapal. Ukurannya diubah otomatis menjadi dari tengah kapal.'
    : 'LCF diisi plus bila letaknya di belakang tengah kapal, minus bila di depannya. Cek di buku kapal dari mana LCF diukur.';
  $('#dsLcfKet').classList.toggle('hidden', !lain); // plus dan minusnya sudah ada di gambar; kalimatnya tetap dibacakan pembaca layar (aria-describedby)
}
/** Contoh isian LCF dan selisih MTC; bila kapal rata keduanya boleh kosong dan dihitung 0, sama seperti kolom ballast. */
function tulisContoh(sarat) {
  for (const [k, ph] of [['lcf', CONTOH_LCF[asalKini()][0]], ['dmtc', '9,5']]) $(`#ds-awal-${k}`).placeholder = bolehKosong(k, sarat) ? '0' : ph;
}

// density air boleh dibaca di beberapa kedalaman: D.rho3 menyimpan bacaannya, awal.rho rata-ratanya. Satu bacaan disimpan seperti yang diketik.
const DALAM = ['Permukaan', 'Setengah draft', 'Dasar kapal'];
const bacaRho = () => D.rho3 || [D.awal.rho || '', '', ''];
function isiRho(i, teks) {
  const x = [...bacaRho()]; x[i] = teks;
  if (String(x[1]).trim() || String(x[2]).trim()) D.rho3 = x; else delete D.rho3;
  const ada = x.filter((t) => String(t).trim()); const salah = ada.find((t) => !isNum(parseNum(t)));
  D.awal.rho = salah ?? (ada.length < 2 ? ada[0] || '' : isian(ada.reduce((a, t) => a + parseNum(t), 0) / ada.length, 4));
}
/** Catatan dari tabel kapal dan survei tersimpan milik kapal yang sama. Hanya peringatan, jadi tidak ikut menahan penyimpanan. */
const catatanKapal = () => (umum() || D.contoh ? [] : bandingkanKapal(D, { survei: S.survei, tabel: tabelKapal() }));
/** Warnai kolom yang dimaksud catatan yang sedang tampil, dan kolom yang isinya sendiri tidak mungkin (minus atau bukan angka). */
function warnai(catat) {
  const id = (k) => (k.startsWith('jarak') ? `ds-j-${k}` : `ds-${KAPAL.some(([x]) => x === k) || k === 'lunas' ? 'kapal' : 'awal'}-${k}`);
  const jenis = (x) => catat.filter((t) => t.x === x).flatMap((t) => (t.k || []).map(id));
  const minus = [...BACAAN, ...PENGURANG, ['disp'], ['tpc'], ['dmtc'], ['rho'], ['tpcKi'], ['tpcKa']].map(([k]) => k).filter((k) => parseNum(D.awal[k]) < 0).map(id).concat(
    [D.kapal, D.awal].flatMap((o) => Object.entries(o).filter(([k, v]) => k !== 'waktu' && String(v ?? '').trim() && !isNum(parseNum(v))).map(([k]) => id(k))));
  warnaiIsian(main(), [...jenis('err'), ...minus], jenis('warn'));
}
/** Bacaan antarkedalaman yang berbeda jauh: bisa muara, bisa salah ketik. */
function catatanRho() {
  const x = (D.rho3 || []).map(parseNum).filter(isNum); const beda = x.length > 1 ? round(Math.max(...x) - Math.min(...x), 4) : 0;
  return beda > 0.01 ? `Density air antarkedalaman berbeda ${fmt(beda, 3)} t/m³. Di muara ini bisa terjadi, tetapi periksa lagi angkanya.` : '';
}
function tampilRho() {
  const n = (D.rho3 || []).filter((t) => String(t).trim()).length; const v = parseNum(D.awal.rho);
  $('#dsRho').innerHTML = n > 1 && isNum(v) ? `<span>Rata-rata yang dipakai</span>: <b data-tetap>${fmt(v, 4)} t/m³</b>` : 'Isi minimal satu. Bila lebih, rata-ratanya dihitung otomatis.';
}

// ombak dan tanda salinan disimpan di luar D.awal: semua isi D.awal harus angka dan ikut ke kode QR
const terpakai = (k) => !!D.ombak?.[k] && rataOmbak(D.ombak[k]).draft === parseNum(D.awal[k]);
function catatOmbak(k, c) {
  const { [k]: _, ...lain } = D.ombak || {};
  const o = c && (c.atas.length || c.bawah.length) ? { ...lain, [k]: { atas: [...c.atas], bawah: [...c.bawah] } } : lain;
  if (Object.keys(o).length) D.ombak = o; else delete D.ombak;
}
function lepasSalin(k) {
  if (!D.salin?.k.includes(k)) return;
  D.salin.k = D.salin.k.filter((x) => x !== k);
  if (!D.salin.k.length) delete D.salin;
}
function tandai() {
  for (const b of $$('[data-ombak]', main())) b.classList.toggle('aktif', terpakai(b.dataset.ombak));
  for (const el of $$('[data-tanda]', main())) {
    const ada = D.salin?.k.includes(el.dataset.tanda); el.hidden = !ada;
    el.innerHTML = ada ? `<span>Disalin dari survei</span> <span data-tetap>${esc(D.salin.dari)}</span>` : '';
  }
}
/** Survei sah sebelumnya untuk kapal yang sama; saat mengubah survei lama, yang waktunya sebelum survei itu. */
const surveiLalu = () => (umum() || D.contoh || !kunciKapal(D.namaKapal)
  ? null
  : S.survei.find((x) => x.id !== D.id && kunciKapal(x.namaKapal) === kunciKapal(D.namaKapal) && (!D.awal.waktu || x.awal.waktu < D.awal.waktu) && sahSurvei(x)) || null);
const tangkiIni = () => (umum() || D.contoh ? [] : tangkiKapal(S.sounding, D.namaKapal, D.awal.waktu || nowLocalIso()));
function isiAwal(k, v) { D.awal[k] = v; $(`#ds-awal-${k}`).value = v; $(`#ds-awal-${k}`).classList.remove('invalid'); }

export function renderDraft() {
  D ||= bacaSisa() || baru();
  const lama = !D.contoh && byId(S.survei, D.id);
  const pilih = umum() || D.contoh ? '' : `<div class="field"><label for="dsKapal">Isi dari kapal tersimpan</label><div class="ds-pilih-kapal"><select class="input"
    id="dsKapal"><option value="">— Ketik sendiri —</option>${S.kapal.map((k) => opt(k.id, k.nama, D.kapalId)).join('')}</select>
    <button type="button" class="btn sm ghost" id="dsKapalBaru">${I.plus} Kapal baru</button></div></div>`;
  setTopbar(lama ? 'Edit Draft Survey' : 'Kalkulator Draft Survey', laptop() ? 'Desimal pakai koma: 12.345,67' : 'Berat curah padat dari draft kapal');
  main().innerHTML = `${lama ? bilahMode('edit', 'Mengedit survei', `${lama.namaKapal} · ${waktuPendek(lama.awal.waktu, lama.tz)}`, '<button type="button" id="dsBatal">Batal</button>')
    : D.contoh ? bilahMode('contoh', 'Data contoh', 'Bebas diubah, tidak bisa disimpan', '<button type="button" id="dsContohSelesai">Selesai</button>') : ''}
    <div id="installSlot"></div><div id="ingatSlot"></div>
    ${htmlAlat([
      ['dsPeriksa', I.check, 'Siapkan', 'Persiapan Lapangan'], ['dsLipat', I.lipat, 'Lipat', 'Lipat semua langkah', 'khusus-hp'],
      ['dsTampil', I.eye, 'Tampilan', 'Tampilan Kalkulator', 'khusus-laptop'], ['dsBantu', I.help, 'Bantuan'],
      ['dsKosong', I.reset, 'Kosongkan', 'Kosongkan form'],
    ], umum() ? 'Isi Langkah 1 sampai 4, hasilnya langsung tampil. Menyimpan dan membuat laporan perlu akun Pegawai.'
      : 'Isian ini untuk <b>satu kali survei</b>. Untuk membuat laporan, isi dan simpan dua kali: <b>sebelum</b> dan <b>sesudah</b> muat atau bongkar.', 'alur-draft')}
    <div class="kalk ds"><div class="kalk-isi">
    ${langkah(1, I.kapal, 'k-alat', 'Data Kapal', `${pilih}<div class="grid g2 ds-tabel">${KAPAL.slice(0, 3).map(([k, l, u, ph]) => kolom('kapal', k, l, u, ph)).join('')}</div>
      ${htmlLambung()}
      <div class="ada-bantu"><h3>Letak angka draft</h3>${tombolIstilah('letakangka', 'Letak angka draft')}</div><p class="small muted petunjuk">Angka draft di haluan dan buritan hampir selalu dicat bergeser dari titik ukurnya (FP dan AP). Isi jaraknya, lalu pilih letaknya. Tanda plus atau minus dibuat otomatis.</p>
      <figure class="il"><div id="dsGambarJarak"></div>${KET_JARAK}</figure>
      <div class="ds-tab"><div class="ds-baris ds-jarak ds-kepala"
        aria-hidden="true"><span></span><span>Jarak (m)</span><span>Letak angkanya</span></div>${JARAK.map(kolomJarak).join('')}</div><p class="small ds-ket-jarak"
          id="dsKetJarak"><span class="petunjuk">${TANPA_JARAK}</span><span class="saat-ringkas">${JARAK_KOSONG}</span></p>
      <details class="help" id="dsJarak" data-bantu ${bukaBantu('dsJarak') ? 'open' : ''}><summary>Di mana FP, AP, dan jaraknya dicari?</summary>${htmlCariJarak()}</details>
      <details class="help petunjuk"><summary>Arti istilahnya</summary><ul
        class="small ds-arti"><li><b>Haluan</b>: bagian depan kapal. <b>Buritan</b>: bagian belakang kapal.</li><li><b>Draft</b>: dalamnya badan kapal yang terbenam, dari dasar kapal sampai permukaan air.</li><li><b>Quarter mean</b>: draft rata-rata kapal. Draft tengah dihitung enam kali karena badan kapal bisa sedikit melengkung. Untuk tongkang kotak, empat kali.</li><li><b>Trim</b>: selisih draft buritan dan haluan.</li><li><b>Displacement</b>: berat kapal beserta seluruh isinya.</li><li><b>LBP</b> (Length Between Perpendiculars): panjang kapal antara titik ukur depan (FP) dan belakang (AP).</li><li><b>TPC</b> (Tonnes Per Centimetre): berat muatan yang membuat kapal turun 1 cm.</li><li><b>LCF</b> (Longitudinal Centre of Flotation): titik tumpu kapal saat haluan atau buritannya naik turun, diukur dari tengah kapal.</li><li><b>MTC</b> (Moment to Change Trim 1 cm): gaya putar yang mengubah trim 1 cm.</li><li><b>Lightship</b>: berat kapal kosong. <b>Konstanta</b>: berat lain yang tidak tercatat, seperti perlengkapan dan endapan.</li></ul></details>`)}
    ${langkah(2, I.tinggi, 'k-sounding', 'Bacaan Draft', `<p class="ds-arti-sarat petunjuk"><b>Draft</b> adalah dalamnya badan kapal yang terbenam. Baca angka di lambung tepat di permukaan air, di enam tempat: depan, tengah, dan belakang, masing-masing sisi kiri dan kanan.</p>
      <details class="help" id="dsSarat" data-bantu ${bukaBantu('dsSarat') ? 'open' : ''}><summary>Cara membaca angka draft</summary>${htmlBacaSarat()}<p
        class="small muted">Kiri dan kanan dilihat dari dalam kapal dengan menghadap ke depan (haluan).</p></details>
      <div class="k3"><div id="dsKapal3d"></div><p class="k3-ket" id="dsKet"></p></div>
      ${htmlBacaan()}${pintuVideo(betaTersimpan())}
      <div class="ds-dua"><div class="avg-chip v ada-bantu"><span id="dsQmNama"></span>${tombolIstilah('quartermean', 'draft rata-rata')}<b id="dsQm"
        data-tetap>–</b></div><div class="avg-chip v ada-bantu">${tombolIstilah('trim', 'Trim')}<span>Trim<small>belakang − depan</small></span><b id="dsTrim" data-tetap>–</b></div></div>`, tombolIstilah('angkadraft', 'Angka draft'))}
    ${langkah(3, I.table, 'k-barang', 'Tabel Hidrostatik', `<details class="help" id="dsTabel"
      data-bantu ${bukaBantu('dsTabel') ? 'open' : ''}><summary>Bagian mana yang dibaca di tabel?</summary><div id="dsContohTabel"></div></details>
      <div class="ds-isi-tabel"><button type="button" class="btn sm secondary hidden"
        id="dsDariTabel">${I.table} <span>Isi dari tabel kapal</span></button><button type="button" class="btn sm ghost"
          id="dsDuaBaris">${I.otomatis} <span>Draft ada di antara dua baris?</span></button></div>
      <div class="field ada-bantu"><span class="label lcf-label"><svg viewBox="0 0 16 13" aria-hidden="true"><path class="lcf-tumpu"
        d="M8 1L1 12h14z"/></svg><span id="dsAsalLabel">LCF di buku kapal diukur</span></span><button type="button" class="bantu tetap" data-ist="lcf"
          aria-label="Penjelasan LCF">?</button><div class="ds-saat ds-asal" role="radiogroup" aria-labelledby="dsAsalLabel">${ASAL_LCF.map(([v, l, ket]) =>
        `<label><input type="radio" name="dsLcfAsal" value="${v}" ${asalKini() === v ? 'checked' : ''}><span><b>${l}</b><small>${ket}</small>${svgLcf(v)}</span></label>`).join('')}</div></div>
      <div class="grid g2 ds-tabel dua">${TABEL.map(([k, l, u, ph], i) => kolom('awal', k, l, u, ph, i + 1)).join('')}</div>
      <p class="ds-tanda" id="dsLcfHasil" hidden></p><p class="small muted petunjuk" id="dsLcfKet"></p>
      <p class="small muted" id="dsLcfKotak" hidden>Tabel tongkangnya tidak memuat LCF dan MTC? Bila kedua ujungnya tegak lurus, titik tumpunya tepat di tengah: isi LCF 0 dan Selisih MTC 0, lalu pilih <b>Dari tengah kapal</b> yang mana saja. Bila ujungnya miring, cara ini tidak berlaku. Minta tabel hidrostatik yang memuat LCF dan MTC kepada pihak kapal.</p>
      <details class="help lain-lipat" id="dsMoulded" ${String(D.kapal.lunas || '').trim() ? 'open' : ''}><summary>Tabelnya memakai draft moulded?</summary>
        <p class="small">Lihat kepala kolom draft di buku kapal. Bila tertulis <b>moulded</b>, isi tebal pelat dasarnya. Bila tertulis extreme, atau tidak ada keterangan, kosongkan.</p>
        <div class="grid g2">${kolom('kapal', 'lunas', 'Tebal pelat dasar', 'mm', '18')}</div><p class="ds-tanda" id="dsQmTabel" hidden></p></details>
      <div id="dsList" class="ds-list" hidden><div class="field ada-bantu"><span class="label">Koreksi list (kapal miring ke samping)</span><button type="button"
        class="bantu tetap" data-ist="koreksiheel" aria-label="Penjelasan koreksi list">?</button></div><p class="small muted" id="dsListKet"></p>
        <div class="grid g2 ds-tabel dua">${LIST.map(([k, l, u]) => kolom('awal', k, l, u, k === 'tpcKi' ? '48,1' : '48,5')).join('')}</div></div>`, tombolIstilah('hidrostatik', 'Tabel hidrostatik'))}
    ${langkah(4, I.kotak, 'k-sampling', 'Air dan Berat Selain Muatan', `<div class="field ada-bantu"><span class="label" id="dsRhoLabel">Density air (t/m³)</span>${tombolIstilah('densityair', 'Density air')}<div class="ds-rho" role="group" aria-labelledby="dsRhoLabel">${DALAM.map((l, i) =>
      `<label><small>${l}</small><input class="input num" id="${i ? `ds-rho-${i}` : 'ds-awal-rho'}" data-rho="${i}" data-unit="t/m³" inputmode="decimal" autocomplete="off"
        enterkeyhint="next" value="${esc(bacaRho()[i] || '')}" placeholder="${CONTOH_RHO[i]}"></label>`).join('')}</div><p class="ds-tanda" id="dsRho"></p></div><p class="small muted petunjuk">Ambil air di samping kapal saat membaca draft, lalu ukur dengan hidrometer. Dasar kapal berarti sedalam draft, bukan dasar laut. Di bawah ini, isi berat di kapal yang bukan muatan. Angkanya dari sounding tangki kapal, dan nanti dikurangkan.</p>
      ${surveiLalu() || tangkiIni().length ? `<div class="ds-isi-tabel">${tangkiIni().length
        ? `<button type="button" class="btn sm secondary" id="dsTangki">${I.tank} <span>Ambil dari sounding tangki kapal</span></button>`
        : ''}${surveiLalu() ? `<button type="button" class="btn sm ghost" id="dsSalin">${I.copy} <span>Salin dari survei sebelumnya</span></button>` : ''}</div>` : ''}
      <div class="grid g2 ds-kurang">${PENGURANG.map(([k, l]) => kolom('awal', k, l, 'MT', '0')).join('')}</div>`)}
    ${umum() && S.draft.length ? `<button type="button" class="btn sm ghost" id="dsLama">${I.doc} Survei lama di perangkat ini</button>` : ''}
    </div><div class="kalk-hasil">
    <div class="batas-otomatis"><i aria-hidden="true">${I.otomatis}</i><div><b>Dihitung otomatis</b><span>Hasil dari Langkah 1–4. Bagian ini tidak perlu diisi.</span></div></div>
    ${S.coba ? `<div class="card ajak-pegawai"><p><b>Ingin menyimpan survei?</b> Dengan akun Pegawai, survei tersimpan dan Laporan Berat Muatan bisa dibuat.</p><button type="button"
      class="btn sm" data-coba="daftar">Daftar</button></div>` : ''}
    <div class="card k-alat ds-gambar" id="dsGambar" hidden><div class="card-title"><h2><i class="ik">${I.kapal}</i><span>Gambar Kapal</span></h2></div><div id="dsGambarIsi"></div></div>
    <div class="card k-mutu"><div class="card-title"><h2><i class="ik">${I.doc}</i><span>Rincian Perhitungan</span></h2></div>
      <div id="dsPesan"></div><table class="detail ds-rinci" id="dsRinci"></table><div class="andai" id="dsPeka"></div>
      <button type="button" class="btn sm ghost hidden" id="dsDasar">${I.table} <span>Dasar perhitungan</span></button></div>
    <div class="card k-alat"><div class="card-title kepala-lipat"><h2><i class="ik">${I.table}</i><button type="button" id="dsBulat"
      aria-expanded="${bulatBuka}">Rincian Pembulatan</button></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div id="dsBulatWrap" class="${bulatBuka ? '' : 'hidden'}">${PENGANTAR_BULAT}<div id="dsRincianBulat"></div></div></div>
    ${htmlTombolContoh()}
    ${htmlCatatanKeliru('Hasil kalkulator hanya alat bantu. Periksa lagi sebelum dipakai di laporan atau berita acara.')}
    ${htmlAjakVideo(betaTersimpan(), S.coba)}
    </div></div>`;
  // kartu dan pintu videonya berganti bila akun ini ternyata beta tester DraftVision (diperiksa sekali setiap aplikasi dibuka)
  if (!umum()) periksaBeta().then((b) => {
    const a = $('.ajak-video'); if (a && !!b !== !!a.dataset.beta) a.outerHTML = kartuVideo(b);
    const p = $('.pintu-video', main());
    if (!b) p?.remove(); else if (!p) $('.ds-baca', main())?.insertAdjacentHTML('afterend', pintuVideo(b));
  }).catch(() => {});
  main().classList.add('with-result');
  kelasTampilan();
  $$('.resultbar').forEach((e) => e.remove());
  const bar = document.createElement('div');
  bar.className = 'resultbar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Hasil akhir');
  bar.innerHTML = `<div class="resultbar-inner"><small class="r-judul khusus-laptop">Displacement bersih</small>
    <div class="r-main" id="dsMain"><div class="r-value num" id="dsNilai"></div><div class="r-sub num" id="dsSub"></div></div>
    <button class="btn${umum() || D.contoh ? ' hidden' : ''}${lama ? ' ubah' : ''}"
      id="btnSimpan">${I.save}<span>${lama ? 'Simpan Perubahan' : 'Simpan'}</span><kbd class="khusus-laptop"
        data-tetap>${/mac/i.test(navigator.platform) ? '⌘' : 'Ctrl '}S</kbd></button></div>`;
  document.body.appendChild(bar);
  tempatHasil();
  pasang(lama);
  renderInstallBanner();
  renderPengingat();
  tulis(true);
}

function pasang(lama) {
  main().oninput = (e) => {
    const { g, k, j, rho } = e.target.dataset;
    if (e.target.name === 'dsLambung') { if (e.target.value) D.kapal.bobot = e.target.value; else delete D.kapal.bobot; tampilLambung(); }
    else if (e.target.name === 'dsLcfAsal') { isiLcf($('#ds-awal-lcf').value, e.target.value); tampilLcf(); } else if (rho) {
      isiRho(+rho, e.target.value); tampilRho();
      e.target.classList.toggle('invalid', !!e.target.value.trim() && !isNum(parseNum(e.target.value)));
    } else if (e.target.dataset.arah || j) {
      const x = j || e.target.dataset.arah; const el = $(`[data-j=${x}]`);
      if (el.value.trim().startsWith('-')) { el.value = el.value.trim().slice(1); $(`[data-arah=${x}][value="-"]`).checked = true; } // minus diketik sendiri: pindahkan ke pilihan letaknya
      const v = el.value.trim();
      D.kapal[x] = v && $(`[data-arah=${x}]:checked`).value + v;
      gambarJarak();
      if (j) e.target.classList.toggle('invalid', !!v && !isNum(parseNum(v)));
    } else if (g) {
      if (k === 'lcf') isiLcf(e.target.value); else D[g][k] = e.target.value;
      if (k === 'lbp' && asalKini() === 'ap') isiLcf(teksLcf());
      if (k === 'lcf' || k === 'lbp') tampilLcf();
      if (k === 'lbp') gambarJarak();
      if (g === 'awal') { if (SARAT.includes(k)) catatOmbak(k); lepasSalin(k); tandai(); } // diketik sendiri: bukan lagi hasil catatan ombak atau salinan
      e.target.classList.toggle('invalid', !!e.target.value.trim() && !isNum(parseNum(e.target.value)));
    } else return;
    titip(); tulis();
  };
  // catatan "tidak mungkin" menunggu kolomnya selesai diisi: "1" dari "180" bukan kesalahan
  const kalk = $('.kalk.ds');
  kalk.addEventListener('focusin', (e) => { const k = e.target.dataset.k; const x = SARAT.includes(k) ? k : ''; if (x !== aktif) { aktif = x; gambar(); } });
  kalk.addEventListener('focusout', () => { aktif = ''; if ($('#dsNilai')) tulis(true); }); // halaman bisa sudah diganti saat kolomnya masih aktif
  for (const el of $$('.langkah', main())) {
    const kepala = $('.lk-kepala', el);
    const balik = () => aturLangkah(+el.dataset.l, tutup.has(+el.dataset.l));
    kepala.onclick = (e) => { if (!e.target.closest('button')) balik(); };
    kepala.onkeydown = (e) => { if (!e.target.closest('button') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); balik(); } };
  }
  pasangPutar($('#dsKapal3d'), (x) => { putar = x; gambar(); }, putar);
  pasangSimAir();
  tandaiKalkulator(main());
  gambarJarak();
  $$('details[data-bantu]', main()).forEach((b) => { b.ontoggle = () => ingatBantu(b.id, b.open); });
  $('#btnContohJadi').onclick = () => bukaContohLaporan('draft');
  $('#dsBulat').onclick = () => aturBulat(!bulatBuka);
  $('#dsMain').onclick = tunjuk;
  const dasar = (x = {}) => bukaDasar({
    ...x, k: angka(D.awal), kapal: angka(D.kapal), r: hasilSurvei(D), tabel: tabelKapal(), asalBuku: asalLcf(byId(S.kapal, D.kapalId)),
    lcfBuku: asalKini() === 'tengah' ? NaN : parseNum(D.lcfAp), asal: asalKini(),
  });
  $('#dsRinci').onclick = (e) => { const b = e.target.closest('tr[data-rumus]'); if (b) dasar({ kunci: b.dataset.rumus, judul: $('button', b).dataset.judul }); };
  $('#dsDasar').onclick = () => dasar();
  $('#dsPeriksa').onclick = () => bukaPeriksa('draft');
  const lipat = () => { const buka = tutup.size === 4; transisi(() => { for (let n = 1; n <= 4; n++) aturLangkah(n, buka, false); aturBulat(buka); }); };
  const aksi = { contoh: !(D.contoh || lama) && (() => ganti(contohSurvei())) };
  $('#dsLipat').onclick = lipat;
  $('#dsTampil').onclick = bukaTampilan;
  $('#dsBantu').onclick = () => bukaButuhBantuan('draft', aksi);
  $('#dsContohSelesai')?.addEventListener('click', () => ganti(null));
  $('#dsKosong').onclick = async () => {
    if (D.contoh) { ganti(null); return; }
    if (await confirmBox('Kosongkan semua isian draft survey?', { ok: 'Kosongkan', title: 'Kosongkan Draft Survey', ikon: I.reset })) { buangSisa(); ganti(null); }
  };
  $('#dsBatal')?.addEventListener('click', async () => {
    if (isiDari(D) !== isiDari(lama) && !(await confirmBox('Buang perubahan ini?', {
      ok: 'Buang', batal: 'Lanjut mengedit', danger: true, title: 'Batal Mengedit', ikon: I.edit,
      akibat: [['aman', 'Data yang sudah tersimpan tetap seperti semula']],
    }))) return;
    buangSisa(); ganti(null);
    Object.assign(S, { dataTab: 'survei', q: '' }); go('data'); // kembali ke daftar tempat Edit ditekan
  });
  $('#dsKapal')?.addEventListener('change', (e) => pakaiKapal(byId(S.kapal, e.target.value)));
  $('#dsKapalBaru')?.addEventListener('click', () => fitur('master').then((x) => x.formMaster('kapal', null, (k) => pakaiKapal(k), { nama: D.namaKapal, ...D.kapal, lcfAsal: D.lcfAsal || 'tengah' })));
  $('#dsDariTabel').onclick = () => {
    const tabel = tabelKapal(); const kp = angka(D.kapal); const k = angka(D.awal);
    const sisi = tampakList() ? LIST.map(([x]) => [x, interpolasiTabel(tabel, draftSisi(k, kp, x))?.tpc]) : [];
    const lengkap = sisi.every(([, v]) => isNum(v));
    if (!lengkap) for (const [x] of sisi) isiAwal(x, ''); // TPC dari draft sebelumnya tidak boleh ikut terhitung
    const kurang = isiTabel({ ...interpolasiTabel(tabel, qmTabel(saratKini(), kp)), ...(lengkap ? Object.fromEntries(sisi) : {}) });
    if (kurang.length) toast(`${kurang.join(' dan ')} tidak ada di tabel tersimpan. Isi dari buku kapal.`, 'err');
    if (!lengkap) toast('TPC sisi kiri dan kanan dikosongkan karena draftnya di luar tabel kapal. Angka lainnya sudah terisi.', 'err');
    else if (!kurang.length) toast('Terisi dari tabel kapal', 'ok');
  };
  $('#dsDuaBaris').onclick = bukaDuaBaris;
  tampilLambung(); tampilLcf(); tampilRho(); tandai();
  for (const b of $$('[data-ombak]', main())) b.onclick = () => {
    const k = b.dataset.ombak;
    bukaOmbak({
      label: BACAAN.find(([x]) => x === k)[1], angka: parseNum(D.awal[k]), catatan: D.ombak?.[k],
      ubah: (c) => { catatOmbak(k, c); titip(); tandai(); }, pakai: (v) => { isiAwal(k, isian(v)); titip(); tandai(); tulis(true); },
    });
  };
  $('#dsTangki')?.addEventListener('click', () => bukaTangki({ nama: D.namaKapal, tangki: tangkiIni(), kini: D.awal, pakai: (j) => {
    for (const [k, v] of Object.entries(j)) { isiAwal(k, isian(v)); lepasSalin(k); }
    titip();
    tandai();
    tulis(true);
    toast('Terisi dari sounding tangki', 'ok');
  } }));
  $('#dsSalin')?.addEventListener('click', () => {
    const d = surveiLalu(); const k = PENGURANG.map(([x]) => x).filter((x) => String(d.awal[x] || '').trim() && !String(D.awal[x] || '').trim());
    if (!k.length) { toast('Tidak ada kolom kosong yang bisa diisi', 'err'); return; }
    for (const x of k) isiAwal(x, d.awal[x]);
    D.salin = { dari: waktuPendek(d.awal.waktu, d.tz), k: [...new Set([...(D.salin?.k || []), ...k])] };
    titip(); tandai(); tulis(true); toast('Berat disalin. Ubah yang sudah berbeda.', 'ok');
  });
  $('#dsLama')?.addEventListener('click', () => fitur('lapdraft').then((x) => x.bukaTersimpan()));
  pasangPetunjuk();
  tandaiLipat(tutup.size < 4);
  $('#btnSimpan').onclick = simpan;
}
/** Ke isian yang masih kosong, atau ke langkah yang angkanya tidak mungkin. */
function tunjuk() {
  const b = berikut(); const t = hasilSurvei(D).tolak[0];
  if (!b && !t) return;
  aturLangkah(b ? b[1] : t.l, true);
  if (!b) tulis(true); // kolomnya sudah berwarna saat layarnya sampai di sana
  const x = b ? document.getElementById(b[0]) : $(`.langkah[data-l="${t.l}"] .input.salah`, main()) || $(`[data-catat="${t.l}"]`);
  if (b) x.focus({ preventScroll: true });
  x.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function pakaiKapal(k) {
  D.kapalId = k?.id || '';
  if (k) { D.namaKapal = k.nama; D.kapal = Object.fromEntries([...KAPAL.map(([x]) => x), 'bobot', 'lunas'].map((x) => [x, k[x] || '']).filter(([, v]) => v)); D.kapal.rhoTabel ||= '1,025'; isiLcf(teksLcf(), asalLcf(k)); }
  titip(); renderDraft();
}
/** Ganti isi formulir; null = isian yang belum disimpan, atau formulir kosong. */
function ganti(d) { D = d; tutup.clear(); tampil = new Set(); renderDraft(); window.scrollTo({ top: 0 }); }
function aturLangkah(n, buka, animasi = true) {
  const el = $(`.langkah[data-l="${n}"]`, main());
  if (buka) tutup.delete(n); else tutup.add(n);
  const tadi = !el.classList.contains('tutup');
  el.classList.toggle('tutup', !buka);
  $('.judul-langkah', el).setAttribute('aria-expanded', buka);
  if (buka && !tadi && animasi) animasiMasuk(el, 1);
  tandaiLipat(tutup.size < 4);
}
function aturBulat(buka) {
  bulatBuka = buka;
  $('#dsBulatWrap').classList.toggle('hidden', !buka);
  $('#dsBulat').setAttribute('aria-expanded', buka);
  if (buka) $('#dsRincianBulat').innerHTML = htmlRincianDraft(angka(D.awal), angka(D.kapal), hasilSurvei(D));
}

function gambar(r = hasilSurvei(D)) {
  if (!$('#dsKapal3d')) return; // sudah pindah menu
  const k = angka(D.awal);
  $('#dsKapal3d').innerHTML = svgKapal3d(k, { lbp: parseNum(D.kapal.lbp), putar, aktif, patah: r.patah || [] });
}
/** Gambar yang sama dengan di laporan, tampil begitu Langkah 1-4 cukup. Bergerak saat pertama muncul; sesudahnya langsung diam supaya tidak berayun di tiap ketukan. */
function gambarLaporan(r) {
  const kartu = $('#dsGambar'); const wadah = $('#dsGambarIsi');
  const html = r.tolak.length ? '' : kapalBesar({ ...D, tunggal: true }, r);
  const kunci = html.replace(/gbk\d+/g, ''); // nomor potongan gambar selalu baru
  if (wadah.dataset.kunci === kunci) return;
  const baru = kartu.hidden;
  wadah.dataset.kunci = kunci; wadah.innerHTML = html; kartu.hidden = !html;
  if (!baru) wadah.querySelectorAll('svg.gbr').forEach((s) => s.setCurrentTime?.(60));
}
function tulis(lengkap = false) {
  const r = hasilSurvei(D); const k = angka(D.awal);
  const s = parseNum(D.kapal.lbp) > 0 ? r.sarat : hitungSarat(k, { ...angka(D.kapal), lbp: 180, jarakH: 0, jarakT: 0, jarakB: 0 });
  $('#dsQm').textContent = s ? m(s.qm) : '–';
  $('#dsTrim').textContent = s ? m(s.trim) : '–';
  gambar(r);
  gambarLaporan(r);
  const miring = r.patah?.length ? [] : ketMiring(k);
  $('#dsKet').innerHTML = `${miring.map((x, i) => `<span${!i && x.startsWith('▼') ? ' class="miring"' : ''}>${x}</span>`).join('')}<small>${miring.length
    ? 'Kemiringan dilebihkan agar terlihat. Geser gambar untuk memutar.'
    : 'Gambar mengikuti bacaan yang diisi. Geser untuk memutar.'}</small>`;
  const kp = angka(D.kapal); const moulded = kp.lunas > 0; const qm = qmTabel(s, kp);
  const nama = moulded ? 'Draft moulded' : caraRata(D.kapal).nama; const kunci = isNum(qm) ? `${nama} ${fmt(qm, 2)}` : nama;
  if ($('#dsContohTabel').dataset.qm !== kunci) { $('#dsContohTabel').dataset.qm = kunci; $('#dsContohTabel').innerHTML = htmlTabelHidro(qm, nama); }
  $('#dsQmTabel').hidden = !moulded || !isNum(qm);
  $('#dsQmTabel').innerHTML = `<span>Baca tabel pada draft</span> <b data-tetap>${m(qm)}</b> <span data-tetap>(${fmt(s?.qm, 4)} − ${fmtRaw(round(kp.lunas / 1000, 4))})</span>`;
  tulisContoh(r.sarat);
  tampilList(k);
  $('#dsDariTabel').classList.toggle('hidden', !interpolasiTabel(tabelKapal(), qm));

  if (bulatBuka) $('#dsRincianBulat').innerHTML = htmlRincianDraft(k, angka(D.kapal), r);

  // ringkasan dan tanda selesai tiap langkah
  const isi = (l) => l.every(([x]) => isNum(parseNum(D.awal[x])) || (bolehKosong(x, r.sarat) && !D.awal[x]));
  const janggal = new Set(r.tolak.map((t) => t.l));
  [
    [1, parseNum(D.kapal.lbp) > 0, [D.namaKapal, D.kapal.lbp ? `LBP ${D.kapal.lbp} m` : ''].filter(Boolean).join(' · ')],
    [2, isi(BACAAN), s ? m(s.qm) : ''], [3, isi(TABEL), isNum(k.disp) ? `${fmt(k.disp, 0)} MT` : ''],
    [4, isNum(k.rho), isNum(k.rho) ? `${D.awal.rho} t/m³` : ''],
  ].forEach(([n, ok, t]) => {
    $(`.langkah[data-l="${n}"]`, main()).classList.toggle('selesai', ok && !janggal.has(n));
    $(`[data-ringkas="${n}"]`).textContent = t;
  });

  // catatan tepat di langkahnya. Saat mengetik, yang baru ditahan dulu dan yang sudah benar langsung hilang.
  const catat = [...r.tolak.map((t) => ({ ...t, x: 'err' })), ...r.warn.map((t) => ({ ...t, x: 'warn' })), ...catatanKapal().map((t) => ({ ...t, x: 'warn' })), ...[catatanRho()].filter(Boolean).map((p) => ({ l: 4, p, x: 'warn' }))];
  tampil = new Set(catat.filter((t) => lengkap || tampil.has(t.p)).map((t) => t.p));
  for (const el of $$('[data-catat]', main())) el.innerHTML = catat.filter((t) => t.l === +el.dataset.catat && tampil.has(t.p))
    .map((t) => `<div class="alert ${t.x}">${I.warn}<span>${esc(t.p)}</span></div>`)
    .join('');
  warnai(catat.filter((t) => tampil.has(t.p)));

  const b = berikut(); const siap = sahSurvei(D, r);
  $('#dsNilai').innerHTML = `<span data-tetap>${siap ? mt(r.bersih) : '– MT'}</span>`;
  $('#dsSub').innerHTML = siap ? (isNum(r.isi) ? `<span>Muatan + konstanta</span>: <span data-tetap>${mt(r.isi)}</span>` : '<span>Displacement bersih</span>')
    : b ? `<span>Isi dulu</span>: <span>${b[2]}</span>` : r.tolak.length ? '<span>Ada angka yang tidak mungkin. Ketuk untuk melihat.</span>' : '<span>Periksa catatan di rincian</span>';
  const pesan = [...ribuan(D).map((x) => (Array.isArray(x) ? x[1] : x)), ...(keliru(D) ? ['Ada isian yang bukan angka'] : []), ...(b ? [] : r.err)];
  $('#dsPesan').innerHTML = pesan.map((x) => `<div class="alert warn">${I.warn}<span>${esc(x)}</span></div>`).join('');
  const v = (x) => (isNum(x) && !r.tolak.length ? fmt(x, 3) : '–');
  const ada = isNum(r.bersih) && !r.tolak.length;
  const baris = (l, x, kunci, kuat) => `<tr${kuat ? ' class="kuat"' : ''}${ada && kunci ? ` data-rumus="${kunci}"` : ''}><td>${ada && kunci
    ? `<button type="button" class="ds-rumus" data-judul="${l}" title="Lihat rumus"><span>${l}</span>${I.info}</button>`
    : l}</td><td class="num" data-tetap>${v(x)}</td></tr>`;
  const rinci = `<thead><tr><th><span>Satuan</span> <span data-tetap>MT</span></th><th>${ada ? 'Ketuk untuk rumus' : ''}</th></tr></thead><tbody>${baris(
    'Koreksi trim 1', r.koreksi1, 'koreksi1'
  )}${baris(
    'Koreksi trim 2', r.koreksi2, 'koreksi2'
  )}${isNum(r.koreksiList) ? baris('Koreksi list', r.koreksiList, 'koreksiList') : ''}${baris('Displacement terkoreksi', r.dispAir, 'dispAir')}${baris('Pengurang', r.pengurang, 'pengurang')}${baris('Displacement bersih', r.bersih, 'bersih', true)}
    ${isNum(r.isi) ? `${baris('Lightship', parseNum(D.kapal.lightship), 'lightship')}${baris('Muatan + konstanta', r.isi, 'isi', true)}` : ''}</tbody>`;
  // hanya ditulis bila berubah: ketukan pertama juga melepas kolom isian, dan tombol yang ditulis ulang di tengah ketukan tidak menerima ketukannya
  if (rinci !== rinciKini.teks || !$('#dsRinci').firstChild) { rinciKini.teks = rinci; $('#dsRinci').innerHTML = rinci; }
  const peka = siap ? pekaDraft(k, angka(D.kapal), r) : NaN;
  $('#dsPeka').innerHTML = htmlAndai(isNum(peka) ? [['Bila draft rata-rata salah 1 cm', `${fmt(peka, 3)} MT`]] : []);
  $('#dsDasar').classList.toggle('hidden', !ada);
}
/** Isi Langkah 3 dari satu baris tabel. Yang tidak ada di tabel dikosongkan, supaya angka dari draft lain tidak terbawa; hasilnya nama kolom yang masih harus diisi. */
function isiTabel(x) {
  for (const [k] of TABEL) {
    const ada = isNum(x[k]);
    if (k === 'lcf') { isiLcf(!ada ? '' : asalKini() === 'tengah' ? isian(x.lcf) : isian(ubah(x.lcf), 4)); $('#ds-awal-lcf').value = teksLcf(); $('#ds-awal-lcf').classList.remove('invalid'); tampilLcf(); } else isiAwal(k, ada ? isian(x[k]) : '');
  }
  for (const [k] of LIST) if (isNum(x?.[k])) isiAwal(k, isian(x[k]));
  titip(); tulis(true);
  const sarat = saratKini();
  return TABEL.filter(([k]) => !isNum(x[k]) && !bolehKosong(k, sarat)).map(([, l]) => l);
}

/** Tabel buku biasanya tiap 5 atau 10 cm: dua baris yang mengapit quarter mean diisi, angka di antaranya dihitung. */
function bukaDuaBaris() {
  const sarat = saratKini(); const kp = angka(D.kapal); const qm = qmTabel(sarat, kp);
  const nama = kp.lunas > 0 ? 'Draft moulded' : caraRata(D.kapal).nama; const asal = asalKini(); const [ph1, ph2] = CONTOH_LCF[asal];
  if (!isNum(qm)) { toast('Isi LBP dan enam bacaan draft dulu', 'err'); return; }
  const kol = (id, l, ph) =>
    `<div class="field"><label for="db-${id}">${l}</label><div class="isi-polos">${id.startsWith('lcf') ? TOMBOL_TANDA : ''}<input class="input num" id="db-${id}" data-k="${id}"
      inputmode="decimal" autocomplete="off" placeholder="${ph}"></div></div>`;
  const blok = (n, judul, [s, d, t, l]) =>
    `<h4>${judul}</h4><div class="grid g2">${kol(`s${n}`, 'Draft (m)', s)}${kol(`disp${n}`, 'Displacement (MT)', d)}${kol(`tpc${n}`, 'TPC (t/cm)', t)}${kol(
      `lcf${n}`, asal === 'ap' ? 'LCF dari AP (m)' : asal === 'haluan' ? 'LCF, plus ke depan (m)' : 'LCF (m)', l
    )}</div>`;
  sheet({
    title: 'Hitung dari Dua Baris',
    body: `<p class="j-0-0-4 small"><span>${nama} Anda</span>: <b data-tetap>${fmt(qm, 4)} m</b>. <span>Salin baris tepat di atas dan di bawahnya dari tabel kapal.</span>${bolehKosong('lcf', sarat)
      ? ' <span>Kapalnya rata, jadi LCF dan MTC boleh dikosongkan.</span>' : ''}</p>
      <div class="ds-dua-baris">${blok(1, 'Baris draft lebih kecil', [
        '4,00', '18540', '48,3', ph1,
      ])}${blok(2, 'Baris draft lebih besar', ['4,10', '19024', '48,4', ph2])}
      <h4>MTC</h4><div class="grid g2">${kol('mtc2', `Pada draft ${fmt(qm + 0.5, 2)} m`, '440,7')}${kol('mtc1', `Pada draft ${fmt(qm - 0.5, 2)} m`, '431,2')}</div></div>
      <div id="dbPesan"></div>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="dbPakai">${I.check} Pakai Hasilnya</button>`,
    onMount: (el, close) => {
      $('#dbPakai', el).onclick = sekali(async () => {
        const v = Object.fromEntries($$('input', el).map((x) => [
          x.dataset.k, parseNum(/^disp/.test(x.dataset.k) && /^\d{1,3}\.\d{3}$/.test(x.value.trim()) ? x.value.trim().replace('.', '') : x.value),
        ]));
        const kosong = (k) => bolehKosong(k === 'mtc' ? 'dmtc' : k, sarat) && [1, 2].every((n) => !$(`#db-${k}${n}`, el).value.trim()); // sepasang sekaligus
        const salah = Object.entries(v).some(([k, x]) => !isNum(x) && !kosong(k.slice(0, -1))) ? 'Semua kolom harus diisi angka.' : !(v.s1 < v.s2) ? 'Draft baris kedua harus lebih besar.'
          : qm < v.s1 - 1e-9 || qm > v.s2 + 1e-9 ? `${nama} tidak berada di antara dua baris ini.` : v.disp2 <= v.disp1 ? 'Displacement baris kedua harus lebih besar.' : '';
        if (salah) { $('#dbPesan', el).innerHTML = `<div class="alert err">${I.warn}<span>${salah}</span></div>`; return; }
        $('#dbPesan', el).innerHTML = '';
        const beda = tidakCocokTpc([1, 2].map((n) => ({ s: v[`s${n}`], disp: v[`disp${n}`], tpc: v[`tpc${n}`] })));
        if (beda.length && !(await confirmBox('Tetap pakai? Displacement kedua baris tidak cocok dengan TPC-nya. Periksa angkanya di buku kapal.', {
          ok: 'Tetap Pakai', batal: 'Periksa lagi', title: 'Periksa Dua Baris', ikon: I.warn, akibat: beda.map((x) => ['info', esc(x)]),
        }))) return;
        const f = (qm - v.s1) / (v.s2 - v.s1); const di = (k) => v[`${k}1`] + (v[`${k}2`] - v[`${k}1`]) * f;
        isiTabel({ disp: di('disp'), tpc: di('tpc'), lcf: ubah(di('lcf')), dmtc: v.mtc2 - v.mtc1 });
        close();
        // TPC kedua sisi tidak ada di lembar ini: yang sudah terisi dipertahankan, tetapi bisa berasal dari draft sebelumnya
        if (LIST.some(([x]) => String(D.awal[x] || '').trim())) toast('Terisi dari dua baris tabel. Periksa lagi TPC sisi kiri dan kanan untuk koreksi list.');
        else toast('Terisi dari dua baris tabel', 'ok');
      });
    },
  });
}

// ------------------------------------------------------------------ simpan: data yang bukan angka baru ditanyakan di sini
const SAAT = [['awal', 'sebelum kegiatan'], ['antara', 'di tengah kegiatan'], ['akhir', 'sesudah kegiatan']];
function simpan() {
  if (umum() || D.contoh) return;
  if (keliru(D)) { toast('Ada isian yang bukan angka', 'err'); return; }
  if (ribuan(D).length) { toast('Ada angka dengan titik ribuan. Lihat catatan di rincian perhitungan.', 'err'); return; }
  const r = hasilSurvei(D);
  if (!sahSurvei(D, r)) { toast(berikut() ? 'Isian belum lengkap' : r.tolak.length ? 'Ada angka yang tidak mungkin. Perbaiki dulu.' : r.err[0], 'err'); tunjuk(); return; }
  const lama = byId(S.survei, D.id);
  const nama = [...new Set([...S.kapal.map((k) => k.nama), ...S.survei.map((x) => x.namaKapal)].filter(Boolean))];
  const teks = (k, label, ph, maks = 80, lain = '') =>
    `<div class="field"><label for="ss-${k}">${label}</label><input class="input" id="ss-${k}" name="${k}" autocomplete="off" maxlength="${maks}"
      value="${esc(D[k] || '')}" placeholder="${ph}" ${lain}></div>`;
  const kecil = '<small class="opsional">opsional</small>';
  const salinan = PENGURANG.filter(([k]) => D.salin?.k.includes(k)).map(([, l]) => l);
  const periksa = [
    ...(tanpaJarak() ? [TANPA_JARAK] : []),
    ...(salinan.length ? [`Masih sama dengan survei sebelumnya: ${salinan.join(', ')}. Pastikan beratnya memang tidak berubah.`] : []),
    ...r.warn.map((w) => w.p), ...catatanKapal().map((w) => w.p), ...[catatanRho()].filter(Boolean),
  ];
  sheet({
    title: lama ? 'Perbarui Data Survei' : 'Simpan Survei',
    body: `<div class="j-0-0-14 alert ok"><span>Displacement bersih: <b>${mt(r.bersih)}</b></span></div>
      ${periksa.length
        ? `<div class="j-0-0-14 alert warn">${I.warn}<div><b>Periksa dulu sebelum menyimpan</b><ul>${periksa.map((p) => `<li>${esc(p)}</li>`)
          .join('')}</ul></div></div>`
        : ''}
      <form id="fSurvei" class="grid" autocomplete="off">
        ${teks('namaKapal', 'Nama Kapal *', 'Cth: MV Bahari Jaya', 80, 'required')}
        <div class="field"><span class="label">Survei ini dibaca saat *</span><div class="ds-saat" role="radiogroup">${SAAT.map(([v, k]) =>
          `<label><input type="radio" name="kondisi" value="${v}" ${D.kondisi === v ? 'checked' : ''}><span><b>${KONDISI[v]}</b><small>${k}</small></span></label>`).join('')}</div></div>
        <div class="field"><label for="ss-waktu">Waktu Pembacaan *</label><input class="input" type="datetime-local" id="ss-waktu" name="waktu" value="${esc(D.awal.waktu || nowLocalIso())}" required>
          <button type="button" class="di-kiri j-a4 btn sm ghost" id="ssSekarang">Pakai waktu sekarang</button></div>
        <div class="field"><span class="label">Zona Waktu</span>${segZona('tz', D.tz)}</div>
        ${teks('barang', `Barang ${kecil}`, 'Cth: Batu bara')}${teks('perusahaan', `Nama Perusahaan ${kecil}`, 'Cth: PT Maju Jaya', 120)}${teks(
          'lokasi', `Lokasi ${kecil}`, 'Cth: Dermaga 3'
        )}${teks('wakil', `Nakhoda/Wakil Kapal ${kecil}`, 'Cth: Budi Santoso')}${teks('catatan', `Catatan ${kecil}`, 'Cth: Laut tenang', 300)}
        <label class="switch"><span>Simpan data kapal ini untuk dipakai lagi<br><span
          class="tiny muted">LBP, lightship, density tabel, bentuk lambung, dan jarak angka draft</span></span><input type="checkbox"
          name="simpanKapal" ${lama ? '' : 'checked'}><span class="track"></span></label>
      </form>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="ssSimpan">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      const f = $('#fSurvei', el);
      pasangNama(f.namaKapal, 'Pilih Nama Kapal', nama);
      pasangNama(f.perusahaan, 'Pilih Nama Perusahaan', [...S.perusahaan.map((p) => p.nama), ...S.survei.map((x) => x.perusahaan)]);
      $('#ssSekarang', el).onclick = () => { f.waktu.value = nowLocalIso(); };
      $('#ssSimpan', el).onclick = sekali(async () => {
        const v = ambilForm(f); const rapi = (x) => String(x || '').replace(/\s+/g, ' ').trim();
        for (const k of ['namaKapal', 'barang', 'perusahaan', 'lokasi', 'wakil', 'catatan']) D[k] = rapi(v[k]);
        Object.assign(D, { kondisi: kondisiSurvei(v), tz: v.tz || D.tz }); D.awal.waktu = v.waktu;
        titip();
        const kurang = [!D.namaKapal && 'Nama kapal', !v.waktu && 'Waktu pembacaan'].filter(Boolean);
        if (kurang.length) { toast(`${kurang.join(', ')} belum diisi`, 'err'); return; }
        if (S.survei.some((x) => x.id !== D.id && kunciKapal(x.namaKapal) === kunciKapal(D.namaKapal) && x.awal.waktu === v.waktu)) {
          toast('Survei kapal ini pada waktu yang sama sudah ada', 'err');
          return;
        }
        if (D.kondisi === 'antara' && S.draft.some((x) => !x.diterima && [x.awalId, x.akhirId].includes(D.id))) {
          toast('Survei ini sudah dipakai di Laporan Berat Muatan, jadi tidak bisa menjadi Antara. Ganti dulu survei di laporannya.', 'err');
          return;
        }
        // nama diketik sendiri: pilihan bawaan tidak boleh diam-diam menggantikan bentuk lambung yang tersimpan
        const ada = S.kapal.find((k) => kunciKapal(k.nama) === kunciKapal(D.namaKapal));
        if (ada && ada.id !== D.kapalId && bobotTengah(ada) === 4 && bobotTengah(D.kapal) !== 4
          && !(await confirmBox('Tetap simpan sebagai Kapal biasa? Di Data Master, kapal ini tersimpan sebagai Tongkang kotak.', { ok: 'Tetap Simpan', batal: 'Periksa lagi', title: 'Periksa Bentuk Lambung', ikon: I.warn }))) return;
        if (parseNum(ada?.lunas) > 0 && !String(D.kapal.lunas || '').trim()
          && !(await confirmBox(`Tetap simpan tanpa tebal pelat dasar? Di Data Master, tabel kapal ini memakai draft moulded dengan tebal pelat ${fmtRaw(parseNum(ada.lunas))} mm.`, { ok: 'Tetap Simpan', batal: 'Periksa lagi', title: 'Periksa Draft Moulded', ikon: I.warn }))) return;
        const rec = await tulisSurvei(v.simpanKapal === 'on');
        close();
        const lap = await fitur('lapdraft');
        if (lama) { S.dataTab = 'survei'; go('data'); toast('Survei diperbarui', 'ok'); await lap.segarkanLaporan(rec); } else lap.langkahSetelahSurvei(rec);
      });
    },
  });
}
async function tulisSurvei(simpanKapal) {
  if (simpanKapal) {
    const ada = S.kapal.find((k) => kunciKapal(k.nama) === kunciKapal(D.namaKapal));
    const isi = Object.fromEntries(KAPAL.map(([k]) => [k, D.kapal[k] || '']));
    if (D.kapal.bobot || ada?.bobot) isi.bobot = D.kapal.bobot || '';
    if (String(D.kapal.lunas || '').trim()) isi.lunas = D.kapal.lunas; // yang kosong tidak menghapus tebal pelat di Data Master
    // asal ukuran LCF milik tabelnya: tidak diganti bila kapal ini sudah punya tabel
    const asal = ada?.tabel ? {} : asalKini() !== 'tengah' ? simpanAsal(D) : ada?.lcfAsal ? { lcfAsal: 'tengah' } : {};
    const k = { id: uid(), tabel: '', ...ada, nama: ada?.nama || D.namaKapal, ...isi, ...asal };
    if (JSON.stringify(k) !== JSON.stringify(ada)) await saveSettings({ kapal: [...S.kapal.filter((x) => x.id !== k.id), k] });
    D.kapalId = k.id;
  }
  const p = profil();
  const { salin, ombak, diterima, ...isi } = structuredClone(D); // kiriman rekan yang diubah menjadi milik sendiri
  const dipakai = Object.entries(ombak || {}).filter(([k]) => terpakai(k)); // catatan yang tidak dipakai tidak cocok dengan draftnya
  const lama = byId(S.survei, D.id); // kode cek bisa terbit setelah isiannya dibuka: yang dipakai selalu yang tersimpan
  const rec = {
    ...isi, verifikasi: lama?.verifikasi, verifikasiLama: lama?.verifikasiLama, ...(dipakai.length ? { ombak: Object.fromEntries(dipakai) } : {}),
    petugas: p ? { nama: p.nama, nip: p.nip } : null, kantor: (p && kantorProfil()?.kantor) || '',
  };
  await tandaiBilaBerubah(rec, jsonSurvei(rec), 'Data draft survey diubah oleh petugas');
  await db.put('draft', rec);
  await muatDraft();
  // data kapal dan keterangannya tetap terisi untuk survei berikutnya, biasanya kondisi akhir
  const { kapalId, namaKapal, barang, perusahaan, lokasi, wakil, tz, kapal, lcfAsal } = rec;
  buangSisa(); tutup.clear(); tampil = new Set();
  D = baru({ kapalId, namaKapal, barang, perusahaan, lokasi, wakil, tz, kapal: structuredClone(kapal), ...simpanAsal({ lcfAsal }), kondisi: rec.kondisi === 'akhir' ? 'awal' : 'akhir' });
  if (S.tab === 'draft') { renderDraft(); window.scrollTo({ top: 0 }); }
  return rec;
}

/** Buka survei tersimpan di kalkulator. Hanya ada satu tempat untuk isian yang belum disimpan: jangan tertimpa diam-diam. */
/** kolom = kunci kolom di `awal` yang langsung dituju, misalnya 'disp'. */
export async function bukaDiForm(d, kolom = '') {
  let sisa = bacaSisa();
  const asli = sisa && byId(S.survei, sisa.id);
  if (sisa && (asli ? isiDari(asli) === isiDari(sisa) : !sisa.ombak && !Object.values(sisa.awal).some((v) => String(v).trim()))) sisa = null; // tidak ada yang berubah
  if (sisa && sisa.id !== d.id && !(await confirmBox('Isian draft survey yang belum disimpan akan diganti.', { ok: 'Ganti', danger: true, title: 'Ganti Isian?' }))) return false;
  D = sisa?.id === d.id ? sisa : structuredClone(d);
  buangSisa(); tutup.clear(); tampil = new Set();
  if (sisa?.id === d.id) titip();
  go('draft');
  if (kolom) requestAnimationFrame(() => { const el = document.getElementById(`ds-awal-${kolom}`); el?.scrollIntoView({ block: 'center' }); el?.focus({ preventScroll: true }); });
  return true;
}
/** Tampilkan isian yang belum disimpan, juga bila kalkulator sedang memakai data contoh. */
export function bukaSisa() { if (D?.contoh) D = null; go('draft'); }
/** Survei berikutnya untuk kapal yang sama: data kapal dan keterangannya sudah terisi. */
export async function surveiKedua(d) {
  const { namaKapal, barang, perusahaan, lokasi, wakil, tz, kapal, lcfAsal } = d;
  if (await bukaDiForm(baru({
    namaKapal, barang, perusahaan, lokasi, wakil, tz, kapal: { ...kapal }, ...simpanAsal({ lcfAsal }),
    kondisi: d.kondisi === 'akhir' ? 'awal' : 'akhir',
  }))) titip();
}
/** Survei dihapus dari daftar: isian yang sedang terbuka ikut dilepas. */
export function lupakan(id) {
  if (bacaSisa()?.id === id) buangSisa();
  if (D?.id === id) D = null;
}
