// Menu Sounding: menghitung ulang setiap isian berubah, lalu menulis hasil, keterangan kolom, peringatan, dan rinciannya.
import { tr } from './bahasa.js';
import { CONTOH, koreksiDensity, tampakRibuan } from './bantuan.js';
import { densityKgM3, hitung, salahSatuan, tahapLain, ujiPeka } from './calc.js';
import { tandaiIstilah } from './tandai-istilah.js';
import { htmlRincianBulat, PENGANTAR_BULAT } from './pembulatan.js';
import { bacaTabel } from './tabel.js';
import { esc, fmt, fmtRaw, isNum, parseNum, round } from './util.js';
import { htmlTabelKalibrasi, ketTangki, panelTabel, pasangPutar, svgTangki } from './viz.js';
import { I } from './ikon.js';
import { $, $$, byId, main, S } from './inti.js';
import { saveDraft } from './isian.js';
import { adaAir, airDariTabel, calcInput, catatHasil, isiAirBebas, isiDariTabel, KOLOM_TABEL, lastCalc, suhuMinus, suhuMinusPasti, tandaBaris, teksBaris, trimKeliru } from './isian-hitung.js';
import { bandingkanTangki } from './banding-tangki.js';
import { kolomPesan, warnaiIsian } from './isian-salah.js';
import { htmlAndai } from './lembar.js';
import { adaYangTerbuka, kolomBerikut, langkahKolom, tandaiLipat } from './hitung-langkah.js';

export const KET_ACUAN = 'Dari meja ukur sampai titik acuan di lubang ukur';

function tulisTerisi(id, isi) {
  const n = isi.filter((v) => isNum(parseNum(v))).length; const el = $(`#${id}`); const teks = n ? `${n} dari 3 terisi` : 'Isi minimal 1';
  if (el.dataset.n === String(n)) return; // tidak ditulis ulang saat mengetik angka berikutnya
  el.dataset.n = n; el.classList.toggle('ok', n > 0); $('span', el).textContent = teks;
}

/** Hiasan di kotak hasil laptop; permukaan cairannya bukan skala, hanya tingginya yang dituliskan. */
let putarTangki = 0.5; // sudut pandang gambar tangki
const rataUllage = (c) => { const v = c.t.map(parseNum).filter(isNum); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
let isiViz = null; // isi gambar terakhir, dipakai lagi saat diputar
/** Gambar tangki di Langkah 1 bisa diputar dengan digeser. */
export const pasangPutarTangki = () => pasangPutar($('#vizSvg'), (x) => {
  putarTangki = x;
  if (isiViz) $('#vizSvg').innerHTML = svgTangki(isiViz, x);
}, putarTangki);

/**
 * Contoh di Setelan › Pembulatan: pengaruh tiap pilihan pada data contoh, lalu semua tahap dengan setelan yang sedang dipakai.
 * Bacaan tinggi dibuat tidak bulat (12.345, 12.346, 12.348) agar pembulatannya terlihat.
 */
export function htmlContohBulat(o) {
  const inp = {
    metode: 'interpolasi', tinggi: [12345, 12346, 12348], suhu: [50, 50, 49],
    suhuKalibrasi: parseNum(CONTOH.suhuKalibrasi), tinggiMeja: parseNum(CONTOH.tinggiMeja), muai: parseNum(CONTOH.muai),
    v1: parseNum(CONTOH.v1), v2: parseNum(CONTOH.v2), vFraksi: NaN, density: parseNum(CONTOH.density),
  };
  const api = hitung(inp, { ...o, desTinggi: 0, desSuhu: 1, desFaktor: 5 });
  const non = hitung(inp, { ...o, desTinggi: 1, desSuhu: 0, desFaktor: null });
  const kini = hitung(inp, o);
  const baris = (judul, a, b) => `<tr><td>${judul}</td><td class="num" data-tetap>${a}</td><td class="num" data-tetap>${b}</td></tr>`;
  return `<p>Data contoh: tinggi <b>12.345 · 12.346 · 12.348 mm</b>, suhu <b>50 · 50 · 49 °C</b>, data tangki, tabel, dan density seperti <b>Coba Data Contoh</b> di Kalkulator.</p>
    <div class="tabel-geser"><table class="detail banding-bulat"><thead><tr><th>Tahap</th><th>API</th><th>Non-API</th></tr></thead><tbody>
      ${baris('Tinggi cairan rata-rata', `${fmt(api.tinggiRata, 0)} mm`, `${fmt(non.tinggiRata, 1)} mm`)}
      ${baris('Suhu cairan rata-rata', `${fmt(api.suhuRata, 1)} °C`, `${fmt(non.suhuRata, 0)} °C`)}
      ${baris('Faktor koreksi tangki', fmtRaw(api.faktorKoreksi), fmtRaw(Number(non.faktorKoreksi.toPrecision(12))))}
      ${baris('Hasil akhir', `${fmt(api.kgm, 0)} KGM`, `${fmt(non.kgm, 0)} KGM`)}
    </tbody></table></div>
    <p>Selisih karena pilihan pembulatan pada contoh ini: <b>${fmt(Math.abs(api.kgm - non.kgm), 0)} KGM</b>. Volume L, KL, dan massa MT selalu 3 desimal, KGM bilangan bulat.</p>
    <p><b>Semua tahap dengan setelan yang sedang dipakai:</b></p>
    ${PENGANTAR_BULAT}${htmlRincianBulat(inp, kini, o)}`;
}

/** Rincian Pembulatan: tertutup sampai dibuka sendiri atau lewat tombol "Buka". */
export function aturBulat(buka) {
  S.bulatBuka = buka;
  tandaiLipat(adaYangTerbuka());
  $('#bulatWrap').classList.toggle('hidden', !buka);
  $('#btnBulat').setAttribute('aria-expanded', buka);
  if (buka) tulisRincianBulat();
}

function tulisRincianBulat(r = lastCalc) {
  const box = $('#rincianBulat');
  if (!box || !S.bulatBuka || !r) return;
  const c = S.calc;
  const lab = c.densAsal === 'lab' ? { rho: parseNum(c.rhoLab), suhu: parseNum(c.suhuLab), koef: parseNum(c.koefDens) } : null;
  box.innerHTML = htmlRincianBulat(calcInput(c), r, S.settings.opts, lab);
}

/** Ringkasan satu baris di kepala tiap langkah + tanda selesai. */
function tulisRingkasLangkah(c, r, inp) {
  const kosong = new Set(kolomBerikut(true).map(langkahKolom));
  const tk = !c.contoh && byId(S.tangki, c.tangkiId);
  const ada = (v) => isNum(v);
  const teks = {
    1: [ada(r.tinggiRata) ? `${fmt(r.tinggiRata, 0)} mm` : '', ada(r.suhuRata) ? `${fmtRaw(round(r.suhuRata, 2))} °C` : ''],
    2: c.objek === 'kapal' ? [tr('Tangki Kapal'), isNum(inp.koreksiTrim) ? tr(`trim/list ${fmtRaw(inp.koreksiTrim)} mm`) : ''] : [
      tk ? tr(`Tangki ${tk.nomor}`) : '', ada(inp.suhuKalibrasi) ? `${fmtRaw(inp.suhuKalibrasi)} °C` : '',
      ada(inp.tinggiMeja) ? tr(`meja ${fmtRaw(inp.tinggiMeja)} mm`) : '',
    ],
    3: [ada(inp.v1) ? `${fmt(inp.v1, 0, true)} L` : '', c.metode === 'fraksi' ? (ada(r.vFraksi) ? `+ ${fmt(r.vFraksi, 1, true)} L` : '') : (ada(inp.v2) ? `${fmt(inp.v2, 0, true)} L` : '')],
    4: [inp.density > 0 ? `${fmt(inp.density, 4)} MT/KL` : ''],
  };
  for (const n of [1, 2, 3, 4]) {
    const el = $(`.langkah[data-l="${n}"]`, main());
    if (!el) continue;
    const isi = teks[n].filter(Boolean);
    const selesai = !kosong.has(n);
    el.classList.toggle('selesai', selesai);
    $(`#lkRingkas${n}`).textContent = isi.length ? isi.join(n === 3 && c.metode !== 'fraksi' ? ' → ' : ' · ') : tr('Belum diisi');
  }
  const tb = r.tabel;
  const vr = $('#vizRingkas');
  if (vr) vr.textContent = tb ? `${fmt(tb.cmM, 2)} m${c.metode === 'fraksi' ? ` + ${fmtRaw(tb.sisaMm)} mm` : ` & ${fmt(tb.nextCmM, 2)} m`}` : '';
}

/** Density pembanding dari data master Jenis Barang: rentang wajar pada suhu cairan. Tidak pernah dipakai menghitung. */
function tulisBanding(c, r, inp) {
  const box = $('#densBanding');
  if (!box) return;
  const j = byId(S.jenisBarang, c.jenisId);
  $$('button[data-j]', box).forEach((b) => { const ya = b.dataset.j === j?.id; b.classList.toggle('active', ya); b.setAttribute('aria-checked', ya); });
  const out = $('#densBandingHasil');
  if (!j) { out.innerHTML = ''; out.className = 'db-hasil'; return; }
  const g = rentangDensity(j, r.suhuRata, parseNum(c.koefDens) || 0.00068);
  if (!g) { out.className = 'db-hasil'; out.innerHTML = '<span class="small muted">Isi suhu cairan dulu untuk melihat rentang wajarnya.</span>'; return; }
  const d = inp.density; const ada = isNum(d) && d > 0;
  const pas = ada && d >= g.min - 0.0005 && d <= g.max + 0.0005;
  out.className = `db-hasil ${ada ? (pas ? 'pas' : 'jauh') : ''}`;
  out.innerHTML = `<div class="db-rentang"><span>Umumnya ${esc(j.nama)} pada ${fmtRaw(round(r.suhuRata, 2))} °C</span><b class="num" data-tetap>${fmt(g.min, 4)} – ${fmt(g.max, 4)}</b></div>
    ${ada ? `<p>${pas
      ? `${I.check}<span>Density yang dipakai (${fmt(d, 4)}) dalam rentang wajar.</span>`
      : `${I.info}<span>Density yang dipakai (${fmt(d, 4)}) di luar rentang wajar. Tidak selalu salah, tapi periksa lagi suhu ukurnya dan angkanya.</span>`}</p>` : ''}`;
}

function tulisBacaanDarat(inp, r, tulis) {
  const sk = inp.suhuKalibrasi;
  if (isNum(sk) && sk === r.suhuRata) tulis('suhuKalibrasi', 'Sama dengan suhu cairan. Pastikan diambil dari dokumen tabel.', true);
  else tulis('suhuKalibrasi', 'Dari dokumen tabel, bukan suhu cairan');
  const mj = inp.tinggiMeja;
  if (!isNum(mj)) tulis('tinggiMeja', 'Dalam mm: 20 cm ditulis 200. Tabel mulai dari meja ukur: isi 0');
  else if (mj === 0) tulis('tinggiMeja', 'Tidak ditambahkan: titik nol tabel sama dengan bacaan');
  else tulis('tinggiMeja', `= ${fmtRaw(round(mj / 10, 2))} cm${mj > 0 && mj < 5 ? '. Pastikan satuannya mm.' : ''}`, mj > 0 && mj < 5);
  if (!isNum(inp.muai)) tulis('muai', 'Salin dari dokumen tabel, hitung jumlah nolnya');
  else if (isNum(r.faktorKoreksiRaw)) {
    const p = round((r.faktorKoreksiRaw - 1) * 100, 3);
    tulis('muai', `Volume dikoreksi ${p > 0 ? '+' : ''}${fmt(p, 3)}%`, Math.abs(p) > 0.5);
  } else tulis('muai', '');
}

/** Bacaan pita yang tampak salah satuan: [{ k, nama, teks, mm, meter }] (salahSatuan di calc.js). */
const bacaanSalahSatuan = (c) => [...c.t.map((teks, i) => ({ k: `t.${i}`, nama: ['Simplo', 'Duplo', 'Triplo'][i], teks, ullage: c.ukur === 'ullage' })),
  ...(c.ukur === 'ullage' ? [{ k: 'ullageAcuan', nama: 'Tinggi acuan', teks: c.ullageAcuan }] : [])]
  .map((x) => ({ ...x, ...salahSatuan(x.teks, x.ullage) })).filter((x) => x.mm);

const saranSatuan = ({ mm, meter }) => (isNum(meter) ? `Bila maksudnya ${fmtRaw(mm)} meter, ketik ${meter}.` : 'Pastikan satuannya milimeter, bukan meter atau sentimeter.');

/** Tinggi air dari pasta air dan volumenya: baris tabel yang dibaca, dan asal angkanya. */
function tulisAir(c, inp, tulis) {
  const x = airDariTabel(c); const m = (cm) => fmt(cm / 100, 2);
  const liter = isNum(inp.airBebas) && inp.airBebas >= 1000 ? `${fmt(inp.airBebas, 1, true)} liter` : '';
  if (c.objek !== 'kapal') {
    if (x) tulis('airTinggi', x.sisa ? `Dengan meja ukur ${fmtRaw(x.tinggi)} mm: baris ${m(x.cm)} dan ${m(x.cm + 1)} m` : `Dengan meja ukur ${fmtRaw(x.tinggi)} mm: baris ${m(x.cm)} m`);
    else if (adaAir(c)) tulis('airTinggi', 'Isi tinggi meja ukur di Langkah 2 dulu', true);
    else tulis('airTinggi', 'Batas warna pasta air, dalam mm. Kosongkan bila tidak ada.');
  }
  if (c.airOto) tulis('airBebas', `Dari tabel Tangki ${byId(S.tangki, c.tangkiId).nomor}${liter ? ` · ${liter}` : ''}`);
  else if (isNum(x?.liter) && isNum(inp.airBebas) && Math.abs(x.liter - inp.airBebas) > 0.0005) tulis('airBebas', `Berbeda dengan tabel tersimpan (${fmt(x.liter, 3, true)} L). Periksa lagi.`, true);
  else if (x && !isNum(inp.airBebas)) tulis('airBebas', 'Tabel tangki ini belum tersimpan untuk tinggi itu. Cari volumenya di tabel kalibrasi, lalu isi di sini.', true);
  else tulis('airBebas', liter || (c.objek === 'kapal' ? 'Volume ini dikurangkan dari isi tangki. Kosongkan bila tidak ada.' : 'Volume ini dikurangkan dari isi tangki'));
}

/** Keterangan di bawah kolom yang rawan salah arti: sebelum diisi menjelaskan maksudnya, sesudahnya membacakan ulang angkanya. */
function tulisBacaan(c, inp, r) {
  const tulis = (k, teks, awas = false) => { const el = document.getElementById(`hint-${k}`); el.textContent = teks; el.classList.toggle('awas', awas); };
  const suhu = isNum(r.suhuRata) ? `${fmt(r.suhuRata, S.settings.opts.desSuhu)} °C` : '';
  const satuan = new Map(bacaanSalahSatuan(c).map((x) => [x.k, x]));
  for (const k of ['t.0', 't.1', 't.2', ...(c.ukur === 'ullage' ? ['ullageAcuan'] : [])]) {
    const x = satuan.get(k);
    tulis(k, x ? `Terbaca ${fmtRaw(x.mm)} mm. ${saranSatuan(x)}` : k === 'ullageAcuan' ? KET_ACUAN : '', !!x);
  }
  const kapal = c.objek === 'kapal';
  if (kapal) {
    const kt = inp.koreksiTrim;
    if (trimKeliru(c)) tulis('koreksiTrim', 'Isi dengan angka, atau kosongkan', true);
    else tulis('koreksiTrim', !isNum(kt) || kt === 0
      ? 'Kosongkan bila kapal rata (even keel) atau tabelnya sudah dibaca pada trim ini'
      : kt > 0
      ? `Tinggi cairan ditambah ${fmtRaw(kt)} mm`
      : `Tinggi cairan dikurangi ${fmtRaw(-kt)} mm`);
  } else tulisBacaanDarat(inp, r, tulis);
  const tk = !c.contoh && byId(S.tangki, c.tangkiId);
  const tb = r.tabel;
  const simpan = tk && tb ? { v1: bacaTabel(tk.tabel).get(Math.round(tb.cmMm / 10)), v2: bacaTabel(tk.tabel).get(Math.round(tb.cmMm / 10) + 1), vFraksi: bacaTabel(tk.fraksi).get(tb.sisaMm) } : {};
  const lama = new Map(tandaBaris(c, tb).map((x) => [x.k, x]));
  for (const k of KOLOM_TABEL) {
    const liter = isNum(inp[k]) && inp[k] >= 1000 ? `${fmt(inp[k], 1, true)} liter` : '';
    if (c.otomatis?.[k]) tulis(k, `Dari tabel Tangki ${tk.nomor}${liter ? ` · ${liter}` : ''}`);
    else if (isNum(simpan[k]) && isNum(inp[k]) && Math.abs(simpan[k] - inp[k]) > 0.0005) tulis(k, `Berbeda dengan tabel tersimpan (${fmt(simpan[k], 3, true)} L). Periksa lagi.`, true);
    else if (lama.has(k)) {
      tulis(k, '', true);
      document.getElementById(`hint-${k}`).innerHTML = `<span>${lama.get(k).tangki
        ? `Masih angka tangki sebelumnya (${esc(lama.get(k).tangki)}). Baca lagi tabelnya.`
        : k === 'vFraksi'
        ? `Masih angka sisa ${teksBaris(k, lama.get(k).lama)} mm. Baca lagi tabelnya.`
        : `Masih angka baris ${teksBaris(k, lama.get(k).lama)} m. Baca lagi tabelnya.`}</span> <button type="button" class="btn sm ghost">Sudah sesuai</button>`;
    } else tulis(k, liter);
  }

  tulisAir(c, inp, tulis);
  const kgM3 = densityKgM3(inp.density) && c.densAsal !== 'lab' ? `Terbaca ${fmtRaw(inp.density)} MT/KL. Bila maksudnya kg/m³, ketik ${fmtRaw(round(inp.density / 1000, 6))}.` : '';
  if (c.cairan === 'minyak') tulis('density', kgM3 || 'Dari hasil lab atau tabel ASTM 53', !!kgM3);
  if (c.cairan === 'minyak') { tulisRingkasLangkah(c, r, inp); return; } // kolom density umum tidak dipakai
  const lab = c.densAsal === 'lab';
  $$('#densPilih button').forEach((b) => { const ya = (b.dataset.d === 'lab') === lab; b.classList.toggle('active', ya); b.setAttribute('aria-checked', ya); });
  $('#densCairan').classList.toggle('hidden', lab);
  $('#densLab').classList.toggle('hidden', !lab);
  $('#densSuhu').textContent = suhu ? `${suhu}, langsung dipakai` : 'Sama dengan suhu di langkah 1';
  // salah memakai density 15 °C adalah kekeliruan paling umum: tunjukkan besarnya (koefisien minyak nabati)
  const lebih = isNum(r.suhuRata) && inp.density > 0 ? round((0.00068 * (r.suhuRata - 15)) / inp.density * 100, 1) : NaN;
  if (kgM3) tulis('density', kgM3, true);
  else if (!lab && kapal) tulis('density', isNum(inp.density)
    ? (suhu ? `Harus density pada ${suhu}, bukan pada 15 °C` : 'Harus density pada suhu cairan, bukan pada 15 °C')
    : 'Air laut umumnya sekitar 1,025. Bahan bakar: lihat nota bunker (BDN) atau hasil lab.');
  else if (!lab) tulis('density', lebih >= 0.5
    ? `Pastikan angkanya pada ${suhu}. Bila ternyata pada 15 °C, beratnya kelebihan sekitar ${fmt(lebih, 1)}%.`
    : suhu
    ? `Harus density pada ${suhu}, bukan pada 15 °C`
    : 'Harus density pada suhu cairan, bukan pada 15 °C');
  tulisBanding(c, r, inp);
  tulisRingkasLangkah(c, r, inp);
  const titik = (nilai, ket, kelas = '') => `<div class="${kelas}"><b class="num" data-tetap>${nilai}</b><span>${ket}</span></div>`;
  const rho = parseNum(c.rhoLab); const sl = parseNum(c.suhuLab);
  $('#densAlur').innerHTML = `${titik(
    isNum(rho) ? fmt(rho, 4) : '–', isNum(sl) ? `pada ${fmtRaw(sl)} °C` : 'pada suhu uji'
  )}<i aria-hidden="true">${I.chevron}</i>${titik(
    isNum(inp.density) ? fmt(inp.density, 4) : '–', suhu ? `pada ${suhu}, dipakai menghitung` : 'isi suhu cairan dulu', 'jadi'
  )}`;
}

/** Kesalahan yang tidak dikenali hitung(): isian yang ada tulisannya tetapi bukan angka. */
function periksaBukanAngka(c, r) {
  if (trimKeliru(c)) { r.ok = false; r.err.push('Koreksi trim/list bukan angka'); }
  // density lab sudah dikoreksi suhu sebelum diperiksa: sarannya harus dari angka yang diketik di kolom Density lab
  const lab = c.cairan !== 'minyak' && c.densAsal === 'lab' ? parseNum(c.rhoLab) : NaN;
  const salah = densityKgM3(lab) ? r.err.findIndex((x) => /^Density .* tampaknya dalam kg/.test(x)) : -1;
  if (salah >= 0) r.err[salah] = `Density ${fmtRaw(lab)} tampaknya dalam kg/m³. Dalam MT/KL (= kg/L), ketik ${fmtRaw(round(lab / 1000, 6))}.`;
  const bacaan = (k, nama) => nama.forEach((l, i) => { if (String(c[k][i] ?? '').trim() && !isNum(parseNum(c[k][i]))) { r.ok = false; r.err.push(`${l} bukan angka`); } });
  bacaan('t', ['Simplo', 'Duplo', 'Triplo']); bacaan('s', ['Suhu atas', 'Suhu tengah', 'Suhu bawah']);
  if (c.objek !== 'kapal' && c.atapTabel === 'sudah' && ![c.atapBerat, c.atapAcuan].some((v) => String(v ?? '').trim())) r.warn.push('Berat atap apung belum diisi, jadi koreksi atapnya belum dihitung.');
  const kolom = [['airBebas', 'Volume air bebas']];
  if (c.cairan === 'minyak') kolom.push(['bsw', 'BSW']);
  if (c.metode !== 'fraksi' && r.tabel?.sisaMm === 0) kolom.push(['v2', 'Tabel kalibrasi berikutnya']);
  if (c.objek !== 'kapal') kolom.push(['airTinggi', 'Tinggi air']);
  for (const [k, l] of kolom) if (String(c[k] ?? '').trim() && !isNum(parseNum(c[k]))) { r.ok = false; r.err.push(`${l} bukan angka`); }
  if (c.objek === 'kapal') return;
  if (parseNum(c.airTinggi) < 0) { r.ok = false; r.err.push('Tinggi air tidak boleh negatif. Hapus tanda minusnya, atau kosongkan bila tidak ada air.'); }
  // tinggi airnya sudah diukur: hasilnya ditahan sampai volumenya ada, supaya airnya tidak ikut terhitung sebagai barang
  if (adaAir(c) && !String(c.airBebas ?? '').trim()) { r.ok = false; r.err.push('Volume air bebas belum diisi'); }
}

/** Angka tabel yang masih milik tangki atau baris sebelumnya (`lama` dari tandaBaris). */
function peringatkanTabelLama(r, lama) {
  const tangki = lama.find((x) => x.tangki);
  const cm = lama.find((x) => x.k !== 'vFraksi' && !x.tangki);
  const mm = lama.find((x) => x.k === 'vFraksi' && !x.tangki);
  if (tangki) r.warn.unshift(`Angka tabel masih dari tangki sebelumnya (${tangki.tangki}). Baca lagi tabelnya.`);
  if (mm) r.warn.unshift(`Angka tabel fraksi masih untuk ${teksBaris('vFraksi', mm.lama)} mm, padahal sisanya sekarang ${teksBaris('vFraksi', mm.kini)} mm. Baca lagi tabelnya.`);
  if (cm) r.warn.unshift(`Angka tabel kalibrasi masih dari baris ${teksBaris(cm.k, cm.lama)} m, padahal tinggi cairan sekarang di baris ${teksBaris(cm.k, cm.kini)} m. Baca lagi tabelnya.`);
}

/** Angka yang kemungkinan salah ketik: titik ribuan terbaca desimal, atau satuannya cm/m. */
function peringatkanSalahKetik(c, r) {
  const kolom = [
    ...c.t.map((x, i) => [['Simplo', 'Duplo', 'Triplo'][i], x, 'mm']),
    c.objek === 'kapal' ? ['Koreksi trim/list', c.koreksiTrim, 'mm'] : ['Tinggi meja ukur', c.tinggiMeja, 'mm'],
    ['Tabel kalibrasi', c.v1, 'L'],
    c.metode === 'fraksi' ? ['Tabel fraksi', c.vFraksi, 'L'] : ['Tabel kalibrasi berikutnya', c.v2, 'L'],
    ['Volume air bebas', c.airBebas, 'L'],
    ...(c.objek === 'kapal' ? [] : [['Tinggi air', c.airTinggi, 'mm']]),
    ...(c.objek === 'kapal' ? [] : [['Berat atap apung', c.atapBerat, 'kg']]),
    ...(c.ukur === 'ullage' ? [['Tinggi acuan', c.ullageAcuan, 'mm']] : []),
  ];
  for (const [k, v, u] of kolom) {
    if (tampakRibuan(v)) r.warn.unshift(`${k} "${String(v).trim()}" terbaca ${fmtRaw(parseNum(v))} ${u}. Bila titiknya pemisah ribuan, ketik ${String(v).trim().replace('.', '')} tanpa titik.`);
  }
  const [satuan] = bacaanSalahSatuan(c).filter((x) => !tampakRibuan(x.teks)); // yang bertitik sudah disebut di atas
  if (satuan) r.warn.unshift(`${satuan.nama} terbaca ${fmtRaw(satuan.mm)} mm. ${saranSatuan(satuan)}`);
}

/** Persen isi tangki tersimpan. Hanya keterangan: tidak ikut dihitung, disimpan, atau dicetak. */
function tulisPersenIsi(c, r) {
  const kapasitas = c.objek === 'kapal' || c.contoh ? NaN : parseNum(byId(S.tangki, c.tangkiId)?.kapasitas);
  const persen = kapasitas > 0 && r.vApp >= 0 ? (r.vApp / kapasitas) * 100 : NaN;
  if ($('#isiTangki')) { $('#isiTangki').classList.toggle('hidden', !isNum(persen)); $('#isiTangki b').textContent = `${fmt(persen, 1)}%`; }
  if (persen > 100) r.warn.unshift(`Isi tangki melebihi kapasitasnya (${fmtRaw(kapasitas)} liter). Periksa tinggi cairan dan angka tabelnya.`);
  return { kapasitas, persen };
}

/** Penjelasan metode tabel dan kolom yang dipakainya. */
function tulisMetode(metode) {
  const fraksi = metode === 'fraksi';
  const mh = $('#metodeHint');
  if (mh.dataset.m !== metode) { // ditulis ulang hanya saat metode berganti, agar istilah yang bisa diketuk tidak hilang saat mengetik
    mh.dataset.m = metode;
    mh.textContent = fraksi
      ? 'V app = V tabel kalibrasi (level cm) + V tabel fraksi (sisa mm).'
      : 'V app = V1 + (sisa mm ÷ 10) × (V2 − V1), interpolasi linier antarbaris cm.';
    tandaiIstilah(mh, '#metodeHint');
  }
  $('#wrapV2').classList.toggle('hidden', fraksi);
  $('#wrapVf').classList.toggle('hidden', !fraksi);
}

/** Rata-rata tinggi dan suhu di Langkah 1. */
function tulisRata(c, r) {
  $('#avgT').textContent = isNum(r.tinggiRata) ? `${fmt(r.tinggiRata, S.settings.opts.desTinggi)} mm` : '–';
  if ($('#rTinggi')) $('#rTinggi').textContent = isNum(r.tinggiRata) ? $('#avgT').textContent : '';
  $('#avgS').textContent = isNum(r.suhuRata) ? `${fmt(r.suhuRata, S.settings.opts.desSuhu)} °C` : '–';
  tulisTerisi('isiT', c.t); tulisTerisi('isiS', c.s);
}

/** Baris tabel mana yang dibaca untuk tiap kolom; selalu di baris kedua label agar kedua kolom sejajar. */
function tulisBarisTabel(tb, fraksi) {
  $('#ket-v1').textContent = tb ? `${fraksi ? '' : 'V1 · '}${fmt(tb.cmM, 2)} m` : fraksi ? 'baris cm' : 'V1 · baris cm';
  $('#ket-v2').textContent = tb ? `V2 · ${fmt(tb.nextCmM, 2)} m` : 'V2 · baris berikutnya';
  $('#ket-vFraksi').textContent = tb ? `${fmtRaw(tb.sisaMm)} mm` : 'sisa mm';
  $('#f-v2').placeholder = tb?.sisaMm === 0 ? 'Tidak perlu' : CONTOH.v2;
  const fVf = $('#f-vFraksi');
  const nol = !!tb && fraksi && tb.sisaMm === 0;
  fVf.disabled = nol;
  if (tb) fVf.placeholder = nol ? '0 (tidak perlu)' : CONTOH.vFraksi;
}

/** Gambar tangki di Langkah 1 dan gambar tabel di Langkah 3. */
function gambarViz(c, inp, r) {
  isiViz = {
    tinggiRata: r.tinggiRata, meja: parseNum(c.tinggiMeja), terkoreksi: isNum(r.tinggiTerkoreksiM) ? r.tinggiTerkoreksiM * 1000 : NaN,
    suhu: c.s.map(parseNum), tabel: r.tabel, metode: c.metode, v1: parseNum(c.v1), v2: parseNum(c.v2), vf: parseNum(c.vFraksi),
    desTinggi: S.settings.opts.desTinggi, kapal: c.objek === 'kapal', koreksi: koreksiTrim(inp),
    airBebas: inp.airBebas, airTinggi: parseNum(c.airTinggi), bsw: inp.bsw, atap: inp.atapBerat,
    ullage: c.ukur === 'ullage' ? { acuan: parseNum(c.ullageAcuan), rata: rataUllage(c) } : null,
  };
  $('#vizSvg').innerHTML = svgTangki(isiViz, putarTangki);
  $('#vizKet').innerHTML = ketTangki(isiViz);
  $('#vizSide').innerHTML = panelTabel(isiViz);
  if ($('#vizTabel').dataset.m !== c.metode) { $('#vizTabel').dataset.m = c.metode; $('#vizTabel').innerHTML = htmlTabelKalibrasi(c.metode); }
}

const koreksiTrim = (inp) => (isNum(inp.koreksiTrim) ? inp.koreksiTrim : 0);
/** Satu baris di Rincian Perhitungan: nama, nilai, dan asal angkanya. */
const barisRinci = (l, v, f = '') => `<tr><td>${l}${f ? `<span class="formula">${f}</span>` : ''}</td><td>${v}</td></tr>`;
// asal tiap hasil ditulis dengan angkanya; selama belum lengkap, dengan kata
const asal = (siap, angka, kata) => (siap ? `<span data-tetap>${angka}</span>` : kata);
const angka3 = (v, tetap = false) => (isNum(v) ? fmt(v, 3, tetap) : '–');
const liter = (v) => `${angka3(v, true)} L`;
const atauStrip = (v, teks) => (isNum(v) ? teks : '–');

function barisTinggi(kapal, inp, r) {
  const t = r.tinggiTerkoreksiM;
  const kata = kapal ? 'tinggi rata-rata + koreksi trim/list' : 'tinggi rata-rata + tinggi meja';
  const tambah = kapal ? `, koreksi trim/list ${fmtRaw(koreksiTrim(inp))} mm` : ` + meja ${fmtRaw(inp.tinggiMeja)} mm`;
  return barisRinci('Tinggi terkoreksi', atauStrip(t, `${angka3(t)} m`), isNum(t) ? `Cairan ${fmtRaw(r.tinggiRata)} mm${tambah}` : kata);
}

function barisVolumeApp(fraksi, inp, r) {
  const interpolasi = isNum(inp.v2)
    ? `${fmtRaw(inp.v1)} + ${fmtRaw(r.fraksiInterpolasi)} × (${fmtRaw(inp.v2)} − ${fmtRaw(inp.v1)})`
    : liter(inp.v1);
  return barisRinci('Volume app', atauStrip(r.vApp, liter(r.vApp)), fraksi
    ? asal(isNum(r.vApp), `${liter(inp.v1)} + ${liter(r.vFraksi ?? 0)}`, 'V tabel + V fraksi')
    : asal(isNum(r.vApp) && isNum(r.fraksiInterpolasi), interpolasi, 'interpolasi'));
}

/** Volume tangki darat dikoreksi muai pelatnya; tangki kapal tidak. */
function barisKoreksiMuai(inp, r) {
  const f = isNum(r.faktorKoreksi) ? fmtRaw(Number(r.faktorKoreksi.toPrecision(12))) : '–';
  return [
    barisRinci('Faktor koreksi tangki', f, asal(
      isNum(r.faktorKoreksi), `1 + (${fmtRaw(r.suhuRata)} − ${fmtRaw(inp.suhuKalibrasi)}) × ${fmtRaw(inp.muai)}`,
      '1 + (suhu cairan − suhu kalibrasi) × koefisien muai'
    )),
    barisRinci(isNum(r.vDinding) ? 'Volume sebelum koreksi atap' : 'Volume obs', atauStrip(r.vObs, liter(r.vDinding ?? r.vObs)), asal(isNum(r.vObs), `${liter(r.vBersih ?? r.vApp)} × ${f}`, 'V app × faktor koreksi')),
  ];
}

/** Isi Rincian Perhitungan, satu baris per tahap. */
function htmlRincian(c, inp, r, { kapasitas, persen }) {
  if (![r.tinggiTerkoreksiM, r.vApp, r.faktorKoreksi].some(isNum)) return '<tr class="kosong"><td>Isi Langkah 1–4, perhitungannya muncul di sini.</td></tr>';
  const kapal = c.objek === 'kapal';
  const lain = tahapLain(inp, r, { fmt, fmtRaw });
  const tahap = (l) => l.map(([nama, rumus, nilai]) => barisRinci(nama, nilai, `<span data-tetap>${rumus}</span>`));
  return [
    ...tahap(lain.ullage),
    barisTinggi(kapal, inp, r),
    barisVolumeApp(c.metode === 'fraksi', inp, r),
    ...(isNum(persen) ? [barisRinci('Persen isi tangki', `${fmt(persen, 1)}%`, `<span data-tetap>${liter(r.vApp)} ÷ ${liter(kapasitas)}</span>`)] : []),
    ...tahap(lain.air),
    ...(kapal ? [] : barisKoreksiMuai(inp, r)),
    ...tahap(lain.atap),
    barisRinci('Volume', atauStrip(r.volumeKL, `${angka3(r.volumeKL)} KL`), asal(
      isNum(r.volumeKL), `${liter(kapal ? r.vBersih ?? r.vApp : r.vObs)} ÷ 1.000`, kapal ? 'V app ÷ 1.000' : 'V obs ÷ 1.000'
    )),
    ...tahap(lain.minyak),
    barisRinci('Massa', atauStrip(r.massaMT, `${angka3(r.massaMT)} MT`), asal(isNum(r.massaMT), lain.massa, 'Volume × density')),
    `<tr class="total"><td>Hasil akhir</td><td>${r.err.length ? '–' : atauStrip(r.kgm, `${fmt(r.kgm, 0)} KGM`)}</td></tr>`,
  ].join('');
}

/** Pengaruh salah baca: berapa KGM bila tinggi meleset 1 mm atau suhu meleset 1 °C. */
function tulisPeka(c, inp, r) {
  const lab = c.densAsal === 'lab' && c.cairan !== 'minyak';
  const peka = r.ok ? ujiPeka(inp, S.settings.opts, {
    rhoPada: lab && ((x) => koreksiDensity(parseNum(c.rhoLab), parseNum(c.suhuLab), x, parseNum(c.koefDens))),
    fraksi: c.metode === 'fraksi' && !c.contoh ? bacaTabel(byId(S.tangki, c.tangkiId)?.fraksi) : null,
  }) : {};
  const meleset = [['Bila tinggi salah 1 mm', peka.tinggi], ['Bila suhu salah 1 °C', peka.suhu, lab ? '' : 'Density dianggap tetap']].filter(([, v]) => v > 0);
  $('#peka').innerHTML = htmlAndai(meleset.map(([l, v, ket]) => [l, `${fmt(v, 0)} KGM`, ket]));
}

/** Pertanyaan di bawah kolom suhu selama ada yang minus. Minusnya dihapus: jawabannya ikut hilang, supaya tidak terbawa ke ketikan berikutnya. */
function tulisSuhuMinus(c) {
  const ada = suhuMinus(c) !== '';
  if (!ada && c.suhuMinus) { delete c.suhuMinus; saveDraft(); }
  $('#suhuMinus').hidden = !ada; $('#cbSuhuMinus').checked = suhuMinusPasti(c);
}

/** Kotak peringatan. Yang belum diisi bukan kesalahan: tampil tenang; merah hanya untuk nilai yang mustahil. */
function tulisPeringatan(c, r) {
  const kotak = (jenis, ikon, isi) => (isi.length ? `<div class="alert ${jenis}">${ikon}<ul>${isi.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></div>` : '');
  const adaIsian = [...c.t, ...c.s, c.v1, c.density, c.rhoLab].some((v) => String(v).trim());
  const belum = (w) => w.endsWith('belum diisi');
  const err = adaIsian ? r.err : [];
  $('#alerts').innerHTML = kotak('warn', I.warn, r.warn) + kotak('err', I.warn, err.filter((w) => !belum(w))) + kotak('info', I.info, err.filter(belum));
  warnaiIsian(main(), err.filter((w) => !belum(w)).flatMap((w) => kolomPesan(w, c)), r.warn.flatMap((w) => kolomPesan(w, c)));
}

/** Bilah hasil di bawah layar dan tombol Simpan. */
function tulisBilahHasil(r, adaTabelLama) {
  const salah = isNum(r.kgm) && r.err.length > 0; // ada data yang tidak masuk akal: jangan tampilkan angka
  const kurang = salah && r.err.every((w) => w.endsWith('belum diisi'));
  let ket = `Berikutnya: ${kolomBerikut()?.label || 'lengkapi data'} ›`;
  if (salah) { if (!kurang) ket = 'Perbaiki data bertanda merah'; } // yang tinggal diisi tetap menunjuk kolom berikutnya
  else if (isNum(r.massaMT)) ket = adaTabelLama ? 'Periksa angka tabel ›' : `${fmt(r.massaMT, 3)} MT · ${fmt(r.volumeKL, 3)} KL`;
  $('#rVal').textContent = salah ? '– KGM' : isNum(r.kgm) ? `${fmt(r.kgm, 0)} KGM` : '0 KGM';
  $('#rSub').textContent = ket;
  $('#btnSimpan').disabled = !(r.ok && r.massaMT >= 0);
}

/** Hitung ulang isian sekarang, lalu tulis semua hasilnya. Dipanggil setiap isian berubah. */
export function updateCalc() {
  const c = S.calc;
  if (isiAirBebas(c)) saveDraft();
  const inp = calcInput(c);
  const r = hitung(inp, S.settings.opts);
  if (isiDariTabel(c, r.tabel)) { saveDraft(); return updateCalc(); } // V1/V2/fraksi baru terisi dari tabel tangki: hitung ulang
  periksaBukanAngka(c, r);
  catatHasil(r);
  // peringatan ditambahkan di depan: yang dipanggil terakhir tampil paling atas
  const lama = tandaBaris(c, r.tabel);
  if (c.objek !== 'kapal' && !lama.length) { // angka yang masih dari baris lain sudah diperingatkan sendiri
    const beda = bandingkanTangki(byId(S.tangki, c.tangkiId), { id: S.editId, tabel: r.tabel, metode: c.metode, v1: inp.v1, v2: inp.v2, asal: c.baris, atap: inp.atapBerat > 0 }, S.sounding);
    if (beda) r.warn.unshift(beda);
  }
  peringatkanTabelLama(r, lama);
  peringatkanSalahKetik(c, r);
  const isi = tulisPersenIsi(c, r);
  tulisMetode(c.metode);
  tulisRata(c, r);
  tulisBacaan(c, inp, r);
  tulisBarisTabel(r.tabel, c.metode === 'fraksi');
  gambarViz(c, inp, r);
  $('#detail').innerHTML = htmlRincian(c, inp, r, isi);
  tulisPeka(c, inp, r);
  tulisSuhuMinus(c);
  tulisPeringatan(c, r);
  tulisRincianBulat(r);
  tulisBilahHasil(r, lama.length > 0);
}

/** Rentang density pembanding pada suhu cairan: density turun ±0,00068 MT/KL per °C (minyak nabati). */
function rentangDensity(j, suhu, koef = 0.00068) {
  const [a, b, t] = [j?.densMin, j?.densMax, j?.suhuRef].map(parseNum);
  if (![a, b, t].every(isNum) || !isNum(suhu)) return null;
  const geser = koef * (suhu - t);
  return { min: a - geser, max: b - geser };
}
