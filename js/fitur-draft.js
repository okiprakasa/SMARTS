// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Draft survey curah padat: halaman hitung (menu Hitung) dan daftarnya (menu Laporan).
// Rumus dan bentuk datanya di draft.js, PDF di reports-draft.js.
// Tersimpan di perangkat ini (kv 'draftSurvey') dan ikut Cadangan Data; belum disinkronkan ke server.
import { esc, fmt, isNum, kgm, nowLocalIso, parseNum, tglPanjang, uid, waktuPendek } from './util.js';
import { pasangPembacaAngka } from './angka.js';
import { BACAAN, HIDRO, KAPAL, PENGURANG, SARAT, angka, hasil, hitungSarat, jsonDraft, keliru, ribuan, sah, waktuDraft } from './draft.js';
import {
  $, $$, I, KUNCI_DRAF_SURVEI, S, animasiMasuk, batalkanDokumen, bilahMode, byId, cocokCari, confirmBox, dalamTgl, go, htmlCatatanKeliru, htmlJenisHitung, htmlKode, infoSaring, kantorProfil, kartuBertahap,
  laptop, lencanaTgl, main, pasangJenisHitung, pilihJenisHitung, pilihSeg, profil, renderInstallBanner, renderPengingat, salinKode, sekali, setTopbar, sheet, siapkanVerifikasi, simpanDaftarDraft, tabel, tampilkanPdf,
  tandaiBilaBerubah, tempatHasil, toast, tulisTakKetemu, tzDefault, umum,
} from './app.js';

const WAKTU = [['awal', 'Awal'], ['akhir', 'Akhir']];
const baru = (isi = {}) => ({ id: uid(), namaKapal: '', barang: '', perusahaan: '', lokasi: '', wakil: '', catatan: '', arah: 'muat', tz: tzDefault(), kapal: { rhoTabel: '1,025' }, awal: { waktu: nowLocalIso() }, akhir: { waktu: '' }, dibuat: Date.now(), ...isi });
/** Data fiktif: kapal 180 m, muat batu bara. */
const contohDraft = () => {
  const hari = nowLocalIso().slice(0, 10);
  return baru({
    contoh: true, namaKapal: 'MV Contoh Bahari', barang: 'Batu bara', perusahaan: 'PT Contoh Curah', lokasi: 'Dermaga 3', wakil: 'Nama Nakhoda',
    kapal: { lbp: '180', lightship: '9850', rhoTabel: '1,025' },
    awal: { waktu: `${hari}T07:30`, haluanKi: '3,10', haluanKa: '3,12', tengahKi: '3,85', tengahKa: '3,87', buritanKi: '4,60', buritanKa: '4,62', disp: '17850', tpc: '48,2', lcf: '-4,1', dmtc: '9,5', rho: '1,022', ballast: '6200', airTawar: '210', bahanBakar: '940', lain: '0' },
    akhir: { waktu: `${hari}T19:45`, haluanKi: '10,42', haluanKa: '10,44', tengahKi: '10,50', tengahKa: '10,54', buritanKi: '10,70', buritanKa: '10,72', disp: '52400', tpc: '53,6', lcf: '2,3', dmtc: '14,2', rho: '1,022', ballast: '180', airTawar: '195', bahanBakar: '905', lain: '0' },
  });
};
const mt = (v) => (isNum(v) ? `${fmt(v, 3)} MT` : '–');
const m = (v) => (isNum(v) ? `${fmt(v, 4)} m` : '–');
const NAMA_ARAH = { muat: 'Muat', bongkar: 'Bongkar' };

// ------------------------------------------------------------------ halaman hitung
let D = null; // survei yang sedang diisi
const tutup = new Set(); // langkah yang diciutkan
const bacaSisa = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); return d?.kapal && d.awal && d.akhir ? d : null; } catch { return null; } };
const titip = () => { if (!D.contoh) try { localStorage.setItem(KUNCI_DRAF_SURVEI, JSON.stringify(D)); } catch { /* penuh */ } };

const kolom = (grup, k, label, unit, ph = '') => `<div class="field"><label for="ds-${grup}-${k}"><span>${label}</span></label><div class="input-unit">
  <input class="input num" id="ds-${grup}-${k}" data-g="${grup}" data-k="${k}" inputmode="${k === 'lcf' || k.startsWith('jarak') ? 'text' : 'decimal'}" autocomplete="off" enterkeyhint="next" value="${esc(D[grup][k] || '')}" placeholder="${ph}"><span class="unit">${unit}</span></div></div>`;
const teks = (k, label, ph, maks = 80) => `<div class="field"><label for="ds-${k}">${label}</label><input class="input" id="ds-${k}" data-t="${k}" autocomplete="off" maxlength="${maks}" value="${esc(D[k] || '')}" placeholder="${ph}"></div>`;
const langkah = (n, ikon, warna, judul, isi) => `<div class="card ${warna} langkah${tutup.has(n) ? ' tutup' : ''}" data-l="${n}">
  <div class="card-title lk-kepala"><h2><i class="ik">${ikon}</i><span class="judul-langkah" role="button" tabindex="0" aria-expanded="${!tutup.has(n)}"><small>Langkah ${n} dari 4</small><span>${judul}</span><em class="lk-ringkas" data-ringkas="${n}" data-tetap></em></span></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>${isi}</div>`;

/** Lambung kapal dari samping: garis airnya miring mengikuti trim (dilebihkan agar terlihat), angkanya sarat rata-rata kiri dan kanan. */
const htmlKapal = (g) => `<div class="ds-gambar" data-gambar="${g}"><svg viewBox="0 0 320 96" aria-hidden="true">
  <path class="lambung" d="M18 30h20V14h34v16h230l-20 48q-3 6-10 6H40q-8 0-10-7z"/><path class="laut" d="M0 52H320V96H0z"/></svg>
  <div class="ds-titik"><span>Buritan<b class="num" data-titik="b" data-tetap>–</b></span><span>Tengah<b class="num" data-titik="t" data-tetap>–</b></span><span>Haluan<b class="num" data-titik="h" data-tetap>–</b></span></div></div>`;
const htmlKondisi = (g) => `<div class="ds-kondisi">
  <div class="field"><label for="ds-w-${g}">Waktu pembacaan</label><input class="input" type="datetime-local" id="ds-w-${g}" data-g="${g}" data-k="waktu" value="${esc(D[g].waktu || '')}"></div>
  <h3>Bacaan sarat</h3><div class="grid g2 ds-baca">${BACAAN.map(([k, l]) => kolom(g, k, l, 'm')).join('')}</div>
  ${htmlKapal(g)}
  <div class="ds-dua"><div class="avg-chip v"><span>Quarter mean</span><b data-qm="${g}" data-tetap>–</b></div><div class="avg-chip v"><span>Trim</span><b data-trim="${g}" data-tetap>–</b></div></div>
  <h3>Tabel hidrostatik</h3><p class="small muted">Baca tabel kapal pada quarter mean di atas. LCF plus bila ke arah buritan, minus bila ke arah haluan. Selisih MTC: MTC pada sarat + 50 cm dikurangi MTC pada sarat − 50 cm.</p>
  <div class="grid g2 ds-tabel">${HIDRO.map(([k, l, u]) => kolom(g, k, l, u)).join('')}</div>
  <h3>Pengurang</h3><div class="grid g2 ds-kurang">${PENGURANG.map(([k, l]) => kolom(g, k, l, 'MT', '0')).join('')}</div></div>`;

/** Isian wajib pertama yang masih kosong: [id elemen, langkah, label…]. */
function berikut() {
  if (!D.namaKapal.trim()) return ['ds-namaKapal', 1, 'Nama Kapal'];
  if (!isNum(parseNum(D.kapal.lbp))) return ['ds-kapal-lbp', 2, 'LBP'];
  for (const [i, [g, l]] of WAKTU.entries()) for (const [k, n] of [...BACAAN, ...HIDRO]) if (!isNum(parseNum(D[g][k]))) return [`ds-${g}-${k}`, i + 3, l, n];
  return null;
}

/** Menu Hitung › Draft Survey. */
export function renderDraft() {
  D ||= bacaSisa() || baru();
  const lama = !D.contoh && byId(S.draft, D.id);
  setTopbar(lama ? 'Edit Draft Survey' : 'Kalkulator Draft Survey', laptop() ? 'Desimal pakai koma: 12.345,67' : 'Hitung curah padat dari sarat kapal');
  main().innerHTML = `${lama ? bilahMode('edit', 'Mengedit draft survey', lama.namaKapal, '<button type="button" id="dsBatal">Batal</button>')
    : D.contoh ? bilahMode('contoh', 'Data contoh', 'Bebas diubah, tidak bisa disimpan', '<button type="button" id="dsContohSelesai">Selesai</button>') : ''}
    <div id="installSlot"></div><div id="ingatSlot"></div>
    ${htmlJenisHitung()}
    <div class="kalk-alat"><div class="alat">
      <button type="button" class="btn sm ghost" id="dsTersimpan">${I.doc} Survei Tersimpan</button>
      ${D.contoh || lama ? '' : `<button type="button" class="btn sm ghost" id="dsContoh">${I.flask} Coba Data Contoh</button>`}
      ${D.contoh || lama ? '' : `<button type="button" class="btn sm ghost" id="dsKosong">${I.reset} Kosongkan</button>`}
    </div></div>
    <div class="kalk ds"><div class="kalk-isi">
    ${langkah(1, I.kotak, 'k-sounding', 'Data Survei', `<div class="grid g2">${teks('namaKapal', 'Nama Kapal', 'Cth: MV Bahari Jaya')}${teks('barang', 'Barang', 'Cth: Batu bara')}</div>
      <div class="field"><span class="label">Kegiatan</span><div class="seg" id="dsArah" role="group" aria-label="Kegiatan">${Object.entries(NAMA_ARAH).map(([v, l]) => `<button type="button" data-v="${v}" class="${D.arah === v ? 'active' : ''}">${l}</button>`).join('')}</div></div>
      <div class="grid g2">${teks('perusahaan', 'Nama Perusahaan', 'Boleh kosong', 120)}${teks('lokasi', 'Lokasi', 'Cth: Dermaga 3')}${teks('wakil', 'Nakhoda/Wakil Kapal', 'Boleh kosong')}${teks('catatan', 'Catatan', 'Cth: Laut tenang', 300)}</div>`)}
    ${langkah(2, I.kapal, 'k-alat', 'Data Kapal', `<div class="grid g2 ds-tabel">${KAPAL.slice(0, 3).map(([k, l, u, ph]) => kolom('kapal', k, l, u, ph)).join('')}</div>
      <details class="help"><summary>Angka sarat tidak tepat di garis tegak lurus</summary>
        <p class="small muted">Isi jaraknya dari buku stabilitas. Plus bila angka haluan di belakang garis FP, angka tengah di belakang midship, dan angka buritan di depan garis AP. Minus bila sebaliknya.</p>
        <div class="grid g2 ds-tabel">${KAPAL.slice(3).map(([k, l, u, ph]) => kolom('kapal', k, l, u, ph)).join('')}</div></details>
      <details class="help"><summary>Arti istilahnya</summary><ul class="small ds-arti"><li><b>Sarat</b>: kedalaman bagian kapal yang terbenam, dibaca dari angka di lambung.</li><li><b>Quarter mean</b>: sarat rata-rata yang memberi bobot lebih pada tengah kapal, karena badan kapal bisa melengkung.</li><li><b>Displacement</b>: berat kapal beserta seluruh isinya.</li><li><b>LBP</b>: panjang kapal antara garis tegak haluan (FP) dan buritan (AP).</li><li><b>TPC</b>: berat yang membuat kapal turun 1 cm.</li><li><b>LCF</b>: letak titik tumpu kapal saat haluan atau buritannya naik turun, diukur dari tengah kapal.</li><li><b>MTC</b>: momen yang mengubah trim sebesar 1 cm.</li><li><b>Lightship</b>: berat kapal kosong. <b>Konstanta</b>: berat lain yang tidak tercatat, seperti perlengkapan dan endapan.</li></ul></details>`)}
    ${langkah(3, I.tinggi, 'k-barang', 'Kondisi Awal', htmlKondisi('awal'))}
    ${langkah(4, I.tinggi, 'k-sampling', 'Kondisi Akhir', htmlKondisi('akhir'))}
    </div><div class="kalk-hasil">
    <div class="batas-otomatis"><i aria-hidden="true">${I.otomatis}</i><div><b>Dihitung otomatis</b><span>Hasil dari Langkah 1–4. Bagian ini tidak perlu diisi.</span></div></div>
    <div class="card k-mutu"><div class="card-title"><h2><i class="ik">${I.doc}</i><span>Rincian Perhitungan</span></h2></div>
      <div id="dsPesan"></div><table class="detail ds-rinci" id="dsRinci"></table></div>
    ${htmlCatatanKeliru('Hasil kalkulator hanya alat bantu. Periksa lagi sebelum dipakai di laporan atau berita acara.')}
    </div></div>`;
  main().classList.add('with-result');
  main().classList.remove('ringkas');
  $$('.resultbar').forEach((e) => e.remove());
  const bar = document.createElement('div');
  bar.className = 'resultbar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Hasil akhir');
  bar.innerHTML = `<div class="resultbar-inner"><small class="r-judul khusus-laptop">Berat muatan</small>
    <div class="r-main" id="dsMain"><div class="r-value num" id="dsNilai"></div><div class="r-sub num" id="dsSub"></div></div>
    <button class="btn${D.contoh ? ' hidden' : ''}${lama ? ' ubah' : ''}" id="btnSimpan">${I.save}<span>${lama ? 'Simpan Perubahan' : 'Simpan'}</span><kbd class="khusus-laptop" data-tetap>${/mac/i.test(navigator.platform) ? '⌘' : 'Ctrl '}S</kbd></button></div>`;
  document.body.appendChild(bar);
  tempatHasil();

  main().oninput = (e) => {
    const { g, k, t } = e.target.dataset;
    if (t) D[t] = e.target.value;
    else if (g) { D[g][k] = e.target.value; e.target.classList.toggle('invalid', k !== 'waktu' && !!e.target.value.trim() && !isNum(parseNum(e.target.value))); } else return;
    titip(); tulis();
  };
  $('#dsArah').onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { D.arah = b.dataset.v; titip(); pilihSeg($('#dsArah'), b); tulis(); } };
  for (const el of $$('.langkah', main())) {
    const kepala = $('.lk-kepala', el);
    const ganti = () => aturLangkah(+el.dataset.l, tutup.has(+el.dataset.l));
    kepala.onclick = ganti;
    kepala.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ganti(); } };
  }
  pasangJenisHitung();
  pasangPembacaAngka(main(), () => S.tab === 'hitung' && !S.view);
  $('#dsMain').onclick = () => { const b = berikut(); if (!b) return; aturLangkah(b[1], true); const x = document.getElementById(b[0]); x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  $('#dsTersimpan').onclick = () => (umum() ? bukaTersimpan() : (S.dataTab = 'draft', go('data')));
  $('#dsContoh')?.addEventListener('click', () => ganti(contohDraft()));
  $('#dsContohSelesai')?.addEventListener('click', () => ganti(null));
  $('#dsKosong')?.addEventListener('click', async () => {
    if (await confirmBox('Kosongkan semua isian draft survey?', { ok: 'Kosongkan', title: 'Kosongkan Draft Survey', ikon: I.reset })) { buangSisa(); ganti(null); }
  });
  $('#dsBatal')?.addEventListener('click', async () => {
    if (jsonDraft(D) !== jsonDraft(lama) && !(await confirmBox('Buang perubahan ini?', { ok: 'Buang', batal: 'Lanjut mengedit', danger: true, title: 'Batal Mengedit', ikon: I.edit, akibat: [['aman', 'Data yang sudah tersimpan tetap seperti semula']] }))) return;
    buangSisa(); ganti(null);
  });
  $('#btnSimpan').onclick = simpan;
  renderInstallBanner();
  renderPengingat();
  tulis();
}
const buangSisa = () => localStorage.removeItem(KUNCI_DRAF_SURVEI);
/** Ganti isi formulir; null = isian yang belum disimpan, atau formulir kosong. */
function ganti(d) { D = d; tutup.clear(); renderDraft(); window.scrollTo({ top: 0 }); }
function aturLangkah(n, buka) {
  const el = $(`.langkah[data-l="${n}"]`, main());
  if (buka) tutup.delete(n); else tutup.add(n);
  const tadi = !el.classList.contains('tutup');
  el.classList.toggle('tutup', !buka);
  $('.judul-langkah', el).setAttribute('aria-expanded', buka);
  if (buka && !tadi) animasiMasuk(el, 1);
}

function tulis() {
  const r = hasil(D);
  const siap = sah(D, r);
  for (const [g] of WAKTU) {
    const s = parseNum(D.kapal.lbp) > 0 ? hitungSarat(angka(D[g]), angka(D.kapal)) : null;
    $(`[data-qm=${g}]`).textContent = s ? m(s.qm) : '–';
    $(`[data-trim=${g}]`).textContent = s ? m(s.trim) : '–';
    const a = angka(D[g]);
    const rata = (x, y) => (isNum(a[x]) && isNum(a[y]) ? (a[x] + a[y]) / 2 : NaN);
    const [h, t, b] = [[0, 1], [2, 3], [4, 5]].map(([x, y]) => rata(SARAT[x], SARAT[y]));
    const el = $(`[data-gambar=${g}]`);
    for (const [k, v] of [['h', h], ['t', t], ['b', b]]) $(`[data-titik=${k}]`, el).textContent = isNum(v) ? `${fmt(v, 2)} m` : '–';
    const miring = isNum(h) && isNum(b) ? Math.max(-14, Math.min(14, (b - h) * 6)) : 0;
    $('.laut', el).setAttribute('d', `M0 ${52 - miring}L320 ${52 + miring}V96H0z`);
  }
  // ringkasan dan tanda selesai tiap langkah
  const lengkap = (g) => [...BACAAN, ...HIDRO].every(([k]) => isNum(parseNum(D[g][k])));
  [[1, !!D.namaKapal.trim(), [D.namaKapal, D.barang].filter(Boolean).join(' · ')], [2, parseNum(D.kapal.lbp) > 0, D.kapal.lbp ? `LBP ${D.kapal.lbp} m` : ''],
    [3, lengkap('awal'), mt(r.awal.bersih)], [4, lengkap('akhir'), mt(r.akhir.bersih)]].forEach(([n, ok, t]) => {
    $(`.langkah[data-l="${n}"]`, main()).classList.toggle('selesai', ok);
    $(`[data-ringkas="${n}"]`).textContent = t === '–' ? '' : t;
  });
  // hasil akhir; selama belum lengkap, isian berikutnya yang ditunjuk
  const b = berikut();
  $('#dsNilai').innerHTML = siap ? `<span data-tetap>${kgm(r.muatan)} KGM</span>` : '<span data-tetap>– KGM</span>';
  $('#dsSub').innerHTML = siap ? `<span data-tetap>${mt(r.muatan)}</span>` : b ? `<span>Isi dulu</span>: ${b.slice(2).map((x) => `<span>${x}</span>`).join(' · ')}` : '<span>Periksa catatan di rincian</span>';
  // peringatan hanya untuk isian yang keliru, bukan yang memang belum sampai
  const pesan = [...ribuan(D), ...(keliru(D) ? ['Ada isian yang bukan angka'] : []), ...(b ? [] : [...r.err, ...WAKTU.flatMap(([g, l]) => r[g].err.map((x) => [l, x]))]), ...r.warn, ...WAKTU.flatMap(([g, l]) => r[g].warn.map((x) => [l, x]))];
  $('#dsPesan').innerHTML = pesan.map((x) => `<div class="alert warn">${I.warn}<span>${Array.isArray(x) ? `<span>${x[0]}</span>: <span>${esc(x[1])}</span>` : esc(x)}</span></div>`).join('');
  const baris = (l, f, tebal) => `<tr${tebal ? ' class="kuat"' : ''}><td>${l}</td>${WAKTU.map(([g]) => `<td class="num" data-tetap>${f(r[g])}</td>`).join('')}</tr>`;
  const v = (x) => (isNum(x) ? fmt(x, 3) : '–');
  $('#dsRinci').innerHTML = `<thead><tr><th><span>Satuan</span> <span data-tetap>MT</span></th><th>Awal</th><th>Akhir</th></tr></thead><tbody>${baris('Koreksi trim 1', (x) => v(x.koreksi1))}${baris('Koreksi trim 2', (x) => v(x.koreksi2))}
    ${baris('Displacement terkoreksi', (x) => v(x.dispAir))}${baris('Pengurang', (x) => v(x.pengurang))}${baris('Displacement bersih', (x) => v(x.bersih), true)}
    ${isNum(r.konstanta) ? `<tr><td>Konstanta kapal</td><td class="num" colspan="2" data-tetap>${v(r.konstanta)}</td></tr>` : ''}</tbody>`;
}

const simpan = sekali(async () => {
  if (!D.namaKapal.trim()) { toast('Nama kapal wajib diisi', 'err'); aturLangkah(1, true); $('#ds-namaKapal').focus(); return; }
  if (keliru(D)) { toast('Ada isian yang bukan angka', 'err'); return; }
  if (ribuan(D).length) { toast('Ada angka dengan titik ribuan. Lihat catatan di rincian perhitungan.', 'err'); return; }
  const lama = byId(S.draft, D.id);
  const p = profil();
  // kode cek bisa terbit dari daftar selama isian ini terbuka: yang dipakai selalu yang tersimpan
  const rec = { ...D, petugas: p ? { nama: p.nama, nip: p.nip } : null, kantor: (p && kantorProfil()?.kantor) || '', verifikasi: lama?.verifikasi, verifikasiLama: lama?.verifikasiLama };
  await tandaiBilaBerubah(rec, jsonDraft(rec), 'Data draft survey diubah oleh petugas');
  await simpanDaftarDraft([...S.draft.filter((x) => x.id !== rec.id), rec]);
  buangSisa(); D = null; tutup.clear();
  toast('Draft survey tersimpan', 'ok');
  if (umum()) { renderDraft(); bukaTersimpan(); return; }
  Object.assign(S, { dataTab: 'draft', q: '' }); S.saring.mode = 'semua';
  go('data');
});

/** Buka survei di formulir. Hanya ada satu tempat untuk isian yang belum disimpan: jangan tertimpa diam-diam. */
async function bukaDiForm(d) {
  let sisa = bacaSisa();
  const asli = sisa && byId(S.draft, sisa.id);
  if (asli && jsonDraft(asli) === jsonDraft(sisa)) sisa = null; // tidak ada yang berubah
  if (sisa && sisa.id !== d.id && !(await confirmBox('Isian draft survey yang belum disimpan akan diganti.', { ok: 'Ganti', danger: true, title: 'Ganti Isian?' }))) return false;
  D = sisa?.id === d.id ? sisa : structuredClone(d);
  buangSisa();
  tutup.clear();
  if (sisa?.id === d.id || !byId(S.draft, d.id)) titip();
  pilihJenisHitung('draft');
  return true;
}

// ------------------------------------------------------------------ daftar (menu Laporan; akun Umum: lembar di menu Hitung)
const urut = () => [...S.draft].sort((a, b) => String(waktuDraft(b)).localeCompare(String(waktuDraft(a))) || b.dibuat - a.dibuat);
const CATATAN = '<p class="tiny muted ds-simpan">Draft survey tersimpan di perangkat ini saja dan hilang bila Anda keluar dari akun. Cetak PDF-nya atau buat Cadangan Data dulu.</p>';
const BELUM = '<span class="badge badge-tunggu">Belum lengkap</span>';
function kartu(d) {
  const r = hasil(d); const ok = sah(d, r); const id = esc(d.id);
  return `<div class="item ds-item" data-id="${id}"><div class="tunda-tanda" hidden></div>
    <div class="item-head ada-tgl">${lencanaTgl(waktuDraft(d))}
      <div><div class="item-title" data-tetap>${esc(d.namaKapal || '-')}</div><div class="it-pt" data-tetap>${esc([d.barang, d.perusahaan].filter(Boolean).join(' · ') || '-')}</div></div>
      <div class="item-value">${ok ? `<span data-tetap>${kgm(r.muatan)} KGM</span>${htmlKode(d.verifikasi)}` : BELUM}</div></div>
    <div class="it-ukur"><span>${I.kapal}<span>${NAMA_ARAH[d.arah] || 'Muat'}</span></span>${d.lokasi ? `<span data-tetap>${I.peta}${esc(d.lokasi)}</span>` : ''}</div>
    <div class="item-actions">${ok ? `<button class="btn sm secondary" data-a="pdfD" data-id="${id}">${I.pdf} ${d.verifikasi?.usang ? 'Cetak Ulang' : 'Laporan Draft Survey'}</button>` : `<button class="btn sm secondary" data-a="editD" data-id="${id}">${I.edit} Lanjutkan Mengisi</button>`}
      ${ok ? `<button class="icon-btn" data-a="editD" data-id="${id}" title="Edit" aria-label="Edit">${I.edit}</button>` : ''}
      <button class="icon-btn danger" data-a="delD" data-id="${id}" title="Hapus" aria-label="Hapus">${I.trash}</button></div></div>`;
}
const kosong = () => `<div class="empty">${I.kapal}<p>Belum ada draft survey.<br>Hitung dan simpan dari tab <b>Hitung</b>.</p><button type="button" class="btn sm secondary" data-a="contohD">${I.pdf} Lihat Contoh Laporan</button></div>`;

/** Isi #list di menu Laporan. */
export function daftarDraft(el, batas, tersaring) {
  const q = S.q.trim().toLowerCase();
  const list = urut().filter((d) => dalamTgl(waktuDraft(d), batas) && (!q || cocokCari(q, [d.namaKapal, d.barang, d.perusahaan, d.lokasi, NAMA_ARAH[d.arah], d.petugas?.nama, waktuPendek(waktuDraft(d)), tglPanjang(waktuDraft(d)), `${kgm(hasil(d).muatan)} KGM`, d.verifikasi?.kode])));
  el.onclick = (e) => aksi(e);
  if (!S.draft.length) el.innerHTML = kosong();
  else if (!list.length) tulisTakKetemu(el, tersaring);
  else if (laptop()) tabel(el, list, S.draft.length);
  else kartuBertahap(el, CATATAN + infoSaring(list.length, S.draft.length, tersaring), list, kartu);
}
function bukaTersimpan() {
  sheet({
    title: 'Survei Tersimpan',
    body: `${S.draft.length ? CATATAN : ''}${urut().map(kartu).join('') || kosong()}`,
    onMount: (el, close) => el.addEventListener('click', (e) => aksi(e, close, () => { close(); bukaTersimpan(); })),
  });
}
async function aksi(e, tutupLembar = () => {}, segarkan = () => go('data')) {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const d = byId(S.draft, b.dataset.id);
  switch (b.dataset.a) {
    case 'salinKode': salinKode(b.dataset.kode); break;
    case 'contohD': cetakDraft(contohDraft()); break;
    case 'pdfD': cetakDraft(d); break;
    case 'editD': if (await bukaDiForm(d)) tutupLembar(); break;
    case 'delD': {
      const akibat = d.verifikasi?.kode ? [['bahaya', 'QR pada laporan yang sudah dicetak menjadi <b>DIBATALKAN</b>']] : [];
      if (!(await confirmBox('Hapus draft survey ini? Tidak bisa dikembalikan.', { ok: 'Hapus', danger: true, title: 'Hapus Draft Survey', ikon: I.trash, akibat, objek: [d.namaKapal || '-', waktuPendek(waktuDraft(d))] }))) return;
      batalkanDokumen(d, 'Data draft survey dihapus oleh petugas');
      await simpanDaftarDraft(S.draft.filter((x) => x.id !== d.id));
      if (bacaSisa()?.id === d.id) buangSisa();
      if (D?.id === d.id) D = null;
      toast('Data dihapus'); segarkan();
      break;
    }
    default:
  }
}

async function cetakDraft(d) {
  try {
    const { namaFile } = await import('./reports.js');
    const { pdfDraft } = await import('./reports-draft.js');
    const verifikasi = d.contoh ? null : await siapkanVerifikasi(d, 'draft', jsonDraft(d), jsonDraft(d));
    tampilkanPdf((await pdfDraft(d, { verifikasi, contoh: !!d.contoh })).output(), namaFile(d.contoh ? 'Contoh Draft Survey' : 'Draft Survey', d.namaKapal, verifikasi?.kodeTampil), `Laporan Draft Survey ${d.namaKapal}`);
  } catch (e) { console.error(e); toast('Gagal membuat PDF: ' + e.message, 'err'); }
}
