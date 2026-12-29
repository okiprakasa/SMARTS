// Rincian Pembulatan: setiap tahap hitungan dengan nilai sebelum dibulatkan, aturannya, angka penentunya, dan hasilnya.
// Dipakai di Kalkulator (kotak "Rincian Pembulatan") dan contoh di Setelan › Pembulatan.
// Angkanya diambil dari hasil calc.js (hitung), bukan dihitung ulang dengan cara lain, sehingga selalu sama dengan hasil akhir.
import { round, isNum, fmt, fmtRaw } from './util.js';

const ribuan = (i) => i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Pecah angka jadi bagian bulat & desimal tanpa galat biner (paling banyak 15 digit bermakna). */
function digit(x) {
  const bersih = Number(Math.abs(x).toPrecision(15));
  let s = String(bersih);
  if (/e/i.test(s)) s = bersih.toFixed(12);
  const [i, f = ''] = s.split('.');
  return { neg: x < 0, i, f: f.replace(/0+$/, '') };
}

/** Angka sebelum dibulatkan: paling banyak d+4 desimal, "…" bila masih ada lanjutannya. */
export function angkaMentah(x, d) {
  if (!isNum(x)) return '–';
  const { neg, i, f } = digit(x);
  const maks = Math.max(d + 4, 4);
  return `${neg ? '-' : ''}${ribuan(i)}${f ? `,${f.slice(0, maks)}` : ''}${f.length > maks ? '…' : ''}`;
}

/**
 * Bagaimana x dibulatkan ke d desimal: { penentu: digit pertama yang dibuang, arah: 'naik' | 'turun' | 'tepat' }.
 * Sama dengan util.round: 5 ke atas naik, di bawah 5 turun.
 */
export function arahBulat(x, d) {
  const { f } = digit(x);
  const sisa = f.slice(d);
  if (!sisa || /^0*$/.test(sisa)) return { penentu: '', arah: 'tepat' };
  const p = sisa[0];
  return { penentu: p, arah: +p >= 5 ? 'naik' : 'turun' };
}

const n = (v, d) => (isNum(v) ? fmt(v, d) : '–');
const r0 = (v) => (isNum(v) ? fmtRaw(v) : '–');
const satuan = (d, u) => (d === 0 ? `1 ${u}` : `${fmt(10 ** -d, d)} ${u}`);

/**
 * Satu tahap.
 * judul, rumus (teks), hitung (rumus dengan angka), mentah (nilai sebelum dibulatkan), d (desimal; null = tidak dibulatkan),
 * aturan (teks aturan), dasar (rujukan), hasil (teks hasil dengan satuan), u (satuan), catatan.
 */
function tahap({ no, judul, rumus, hitung, mentah, d = null, aturan, dasar = '', u = '', catatan = '' }) {
  let bulat = '';
  if (isNum(mentah) && d !== null) {
    const a = arahBulat(mentah, d);
    const hasil = `${n(round(mentah, d), d)}${u ? ` ${u}` : ''}`;
    bulat = a.arah === 'tepat'
      ? `<div class="rb-arah tepat"><span>Sudah tepat, tidak berubah</span> → <b class="num" data-tetap>${hasil}</b></div>`
      : `<div class="rb-arah ${a.arah}"><span>Angka penentu</span> <b class="rb-penentu num" data-tetap>${a.penentu}</b>
          <b class="rb-banding num" data-tetap>${a.arah === 'naik' ? '≥ 5' : '< 5'}</b><span>${a.arah === 'naik'
            ? ', dibulatkan naik menjadi'
            : ', dibulatkan turun menjadi'}</span> <b class="num"
            data-tetap>${hasil}</b></div>`;
  } else if (isNum(mentah)) {
    bulat = `<div class="rb-arah tepat"><span>Tidak dibulatkan</span> → <b class="num" data-tetap>${angkaMentah(mentah, 8)}${u ? ` ${u}` : ''}</b></div>`;
  }
  return `<li class="rb">
    <div class="rb-kepala"><span class="rb-no num" data-tetap>${no}</span><b>${judul}</b></div>
    <div class="rb-aturan"><span>${aturan}</span>${dasar ? ` <small class="dasar${/API/.test(dasar) ? ' api' : ''}" data-tetap>${dasar}</small>` : ''}</div>
    ${rumus ? `<div class="rb-rumus"><span>${rumus}</span></div>` : ''}
    ${hitung ? `<div class="rb-hitung num" data-tetap>${hitung}</div>` : ''}
    ${bulat}
    ${catatan ? `<p class="rb-catatan">${catatan}</p>` : ''}
  </li>`;
}

/**
 * HTML rincian pembulatan.
 * @param {object} inp  input hitung (calcInput): tinggi[], suhu[], tinggiMeja, suhuKalibrasi, muai, v1, v2, vFraksi, density, metode
 * @param {object} r    hasil hitung(inp, o)
 * @param {object} o    setelan pembulatan (desTinggi, desSuhu, desFaktor, desVolume, desMassa)
 * @param {object} lab  density dari suhu lain: { rho, suhu, koef } atau null
 */
export function htmlRincianBulat(inp, r, o, lab = null) {
  const L = [];
  let no = 0;
  const tambah = (t) => L.push(tahap({ no: ++no, ...t }));
  const tinggi = (inp.tinggi || []).filter(isNum);
  const suhu = (inp.suhu || []).filter(isNum);
  const rumusRata = (x, tiga) => (x.length === 1 ? 'satu bacaan' : x.length === 2 ? 'jumlah dua bacaan ÷ 2' : tiga);
  const hitungRata = (x) => (x.length === 1 ? r0(x[0]) : `(${x.map(r0).join(' + ')}) ÷ ${x.length}`);
  const desV = o.desVolume ?? 3;
  const desM = o.desMassa ?? 3;

  if (tinggi.length) {
    tambah({
      judul: tinggi.length > 1 ? 'Tinggi cairan rata-rata' : 'Tinggi cairan', rumus: isNum(inp.ullageAcuan)
        ? (tinggi.length > 1 ? 'tinggi acuan − rata-rata ullage' : 'tinggi acuan − ullage')
        : rumusRata(tinggi, '(simplo + duplo + triplo) ÷ jumlah bacaan'),
      hitung: `${isNum(inp.ullageAcuan) ? `${r0(inp.ullageAcuan)} − ` : ''}${hitungRata(tinggi)} = ${angkaMentah(r.tinggiRataRaw, o.desTinggi)} mm`,
      mentah: r.tinggiRataRaw, d: o.desTinggi, u: 'mm', aturan: `Dibulatkan ke ${satuan(o.desTinggi, 'mm')}`, dasar: o.desTinggi === 0 ? 'API MPMS 3.1A' : 'Non-API',
    });
  }
  if (suhu.length) {
    tambah({
      judul: suhu.length > 1 ? 'Suhu cairan rata-rata' : 'Suhu cairan', rumus: rumusRata(suhu, '(atas + tengah + bawah) ÷ jumlah bacaan'),
      hitung: `${hitungRata(suhu)} = ${angkaMentah(r.suhuRataRaw, o.desSuhu)} °C`,
      mentah: r.suhuRataRaw, d: o.desSuhu, u: '°C', aturan: `Dibulatkan ke ${satuan(o.desSuhu, '°C')}`, dasar: o.desSuhu === 1 ? 'API MPMS 7' : 'Non-API',
    });
  }
  if (lab && [lab.rho, lab.suhu, lab.koef, r.suhuRata].every(isNum)) {
    const mentah = lab.rho - lab.koef * (r.suhuRata - lab.suhu);
    tambah({
      judul: 'Density pada suhu cairan', rumus: 'density lab − koefisien × (suhu cairan − suhu lab)',
      hitung: `${r0(lab.rho)} − ${r0(lab.koef)} × (${n(r.suhuRata, o.desSuhu)} − ${r0(lab.suhu)}) = ${angkaMentah(mentah, 4)} MT/KL`,
      mentah, d: 4, u: 'MT/KL', aturan: 'Dibulatkan ke 4 desimal', catatan: 'Memakai suhu cairan yang sudah dibulatkan di tahap sebelumnya.',
    });
  }
  if (isNum(r.tinggiTerkoreksiMm)) {
    tambah({
      judul: 'Tinggi terkoreksi', rumus: inp.objek === 'kapal' ? 'tinggi rata-rata + koreksi trim/list' : 'tinggi rata-rata + tinggi meja ukur',
      hitung: `${n(r.tinggiRata, o.desTinggi)} + ${inp.objek === 'kapal' ? `(${r0(isNum(inp.koreksiTrim) ? inp.koreksiTrim : 0)})` : r0(inp.tinggiMeja)} = ${angkaMentah(r.tinggiTerkoreksiMm, 1)} mm`,
      mentah: r.tinggiTerkoreksiMm, d: null, u: 'mm', aturan: 'Tidak dibulatkan', catatan: 'Penjumlahan dua angka yang sudah tepat; hasilnya tidak perlu dibulatkan.',
    });
  }
  if (r.tabel) {
    const tb = r.tabel;
    tambah({
      judul: 'Baris tabel yang dibaca', rumus: 'tinggi terkoreksi dipotong ke bawah per 10 mm (1 cm)',
      hitung: `${angkaMentah(tb.h, 1)} mm → ${n(tb.cmM, 2)} m + ${r0(tb.sisaMm)} mm`,
      aturan: 'Dipotong ke bawah, bukan dibulatkan',
      catatan: 'Sisa milimeternya dipakai untuk interpolasi atau tabel fraksi, jadi tidak ada yang hilang.',
    });
  }
  if (isNum(r.vApp)) {
    const fr = inp.metode === 'fraksi';
    const mentah = fr ? inp.v1 + (r.vFraksi ?? 0) : r.vMid;
    tambah({
      judul: 'Volume app (dari tabel)',
      rumus: fr ? 'V tabel kalibrasi + V tabel fraksi' : !isNum(inp.v2) ? 'V1 (sisa 0 mm)' : 'V1 + (sisa mm ÷ 10) × (V2 − V1)',
      hitung: fr ? `${r0(inp.v1)} + ${r0(r.vFraksi ?? 0)} = ${angkaMentah(mentah, desV)} L`
        : !isNum(inp.v2) ? `${r0(inp.v1)} L` : `${r0(inp.v1)} + ${r0(r.fraksiInterpolasi)} × (${r0(inp.v2)} − ${r0(inp.v1)}) = ${angkaMentah(mentah, desV)} L`,
      mentah, d: desV, u: 'L', aturan: `Dibulatkan ke ${desV} desimal`,
    });
  }
  if (isNum(r.vBersih)) {
    tambah({ judul: 'Volume tanpa air bebas', rumus: 'volume app − air bebas', hitung: `${n(r.vApp, desV)} − ${r0(inp.airBebas)} = ${angkaMentah(r.vApp - inp.airBebas, desV)} L`,
      mentah: r.vApp - inp.airBebas, d: desV, u: 'L', aturan: `Dibulatkan ke ${desV} desimal`, dasar: 'API MPMS 12.1.1' });
  }
  if (isNum(r.faktorKoreksiRaw) && inp.objek !== 'kapal') {
    const d = isNum(o.desFaktor) ? o.desFaktor : null;
    tambah({
      judul: 'Faktor koreksi tangki', rumus: '1 + (suhu cairan − suhu kalibrasi) × koefisien muai',
      hitung: `1 + (${n(r.suhuRata, o.desSuhu)} − ${r0(inp.suhuKalibrasi)}) × ${r0(inp.muai)} = ${angkaMentah(r.faktorKoreksiRaw, (d ?? 8))}`,
      mentah: r.faktorKoreksiRaw, d, aturan: d === null ? 'Tidak dibulatkan' : `Dibulatkan ke ${d} desimal`, dasar: d === 5 ? 'API MPMS 12.1.1' : 'Non-API',
    });
  }
  if (isNum(r.vObs)) {
    const dasarV = r.vBersih ?? r.vApp;
    const mentah = dasarV * r.faktorKoreksi;
    tambah({
      judul: isNum(r.vDinding) ? 'Volume sebelum koreksi atap' : 'Volume observasi', rumus: isNum(r.vBersih) ? 'volume tanpa air bebas × faktor koreksi' : 'volume app × faktor koreksi',
      hitung: `${n(dasarV, desV)} × ${angkaMentah(r.faktorKoreksi, 8)} = ${angkaMentah(mentah, desV)} L`,
      mentah, d: desV, u: 'L', aturan: `Dibulatkan ke ${desV} desimal`,
    });
    if (isNum(r.vDinding)) {
      const acuan = isNum(inp.atapAcuan); const rho = 'vcf' in inp ? inp.density * inp.vcf : inp.density;
      const teksRho = 'vcf' in inp ? `(${r0(inp.density)} × ${r0(inp.vcf)})` : r0(inp.density);
      const v = inp.atapBerat / rho - (acuan ? inp.atapBerat / inp.atapAcuan : 0);
      tambah({
        judul: 'Koreksi atap apung', rumus: acuan ? 'berat atap × (1 ÷ density cairan − 1 ÷ density acuan)' : 'berat atap ÷ density cairan',
        hitung: `${acuan ? `${r0(inp.atapBerat)} × (1 ÷ ${teksRho} − 1 ÷ ${r0(inp.atapAcuan)})` : `${r0(inp.atapBerat)} ÷ ${teksRho}`} = ${angkaMentah(v, 3)} L`,
        mentah: v, d: 3, u: 'L', aturan: 'Dibulatkan ke 3 desimal', dasar: 'API MPMS 12.1.1',
      });
      tambah({ judul: 'Volume observasi', rumus: 'volume sebelum koreksi atap − koreksi atap', hitung: `${n(r.vDinding, 3)} − ${r.vAtap < 0 ? `(${n(r.vAtap, 3)})` : n(r.vAtap, 3)} = ${angkaMentah(r.vDinding - r.vAtap, desV)} L`,
        mentah: r.vDinding - r.vAtap, d: desV, u: 'L', aturan: `Dibulatkan ke ${desV} desimal` });
    }
    tambah({
      judul: 'Volume dalam KL', rumus: 'volume observasi ÷ 1.000',
      hitung: `${n(r.vObs, desV)} ÷ 1.000 = ${angkaMentah(r.vObs / 1000, 3)} KL`,
      mentah: r.vObs / 1000, d: 3, u: 'KL', aturan: 'Dibulatkan ke 3 desimal', catatan: '3 desimal KL = 1 liter.',
    });
  }
  const minyak = 'vcf' in inp;
  if (minyak && isNum(r.volume15)) {
    tambah({ judul: 'Volume 15 °C', rumus: 'volume KL × VCF', hitung: `${n(r.volumeKL, 3)} × ${r0(inp.vcf)} = ${angkaMentah(r.volumeKL * inp.vcf, 3)} KL`,
      mentah: r.volumeKL * inp.vcf, d: 3, u: 'KL', aturan: 'Dibulatkan ke 3 desimal' });
    if (isNum(inp.bsw)) {
      const m = r.volume15 * (1 - inp.bsw / 100);
      tambah({ judul: 'Volume bersih 15 °C', rumus: 'volume 15 °C × (1 − BSW ÷ 100)', hitung: `${n(r.volume15, 3)} × (1 − ${r0(inp.bsw)} ÷ 100) = ${angkaMentah(m, 3)} KL`,
        mentah: m, d: 3, u: 'KL', aturan: 'Dibulatkan ke 3 desimal' });
    }
  }
  if (isNum(r.massaMT)) {
    const vM = minyak ? r.volumeNet : r.volumeKL; const rhoM = minyak ? r.densityPakai : inp.density;
    const mentah = vM * rhoM;
    tambah({
      judul: 'Massa', rumus: 'volume KL × density',
      hitung: `${n(vM, 3)} × ${r0(rhoM)} = ${angkaMentah(mentah, desM)} MT`,
      mentah, d: desM, u: 'MT', aturan: `Dibulatkan ke ${desM} desimal`, catatan: '3 desimal MT = 1 kg.',
    });
    tambah({
      judul: 'Berat dalam KGM', rumus: 'massa MT × 1.000',
      hitung: `${n(r.massaMT, desM)} × 1.000 = ${angkaMentah(r.massaMT * 1000, 0)} KGM`,
      mentah: r.massaMT * 1000, d: 0, u: 'KGM', aturan: 'Bilangan bulat',
    });
  }
  if (!L.length) return '<p class="j-0 small muted">Isi data lapangan untuk melihat pembulatan tiap tahap.</p>';
  return `<ol class="rb-daftar">${L.join('')}</ol>`;
}

/**
 * Rincian pembulatan draft survey. k = bacaan dan angka tabel, kapal = data kapal (keduanya angka), r = hasil hitungKondisi(k, kapal).
 * hanya = kunci tahap yang ditampilkan (untuk rumus satu angka, lihat bukaDasar di alat-draft.js); tanpa itu semua tahap.
 */
export function htmlRincianDraft(k, kapal, r, hanya = null) {
  const s = r.sarat;
  if (!s) return '<p class="j-0 small muted">Isi LBP dan enam bacaan draft untuk melihat pembulatan tiap tahap.</p>';
  const L = []; let no = 0;
  const rapi = (x) => round(x, 9); // buang galat biner penjumlahan, mis. 439,47600000000057
  const tambah = (kunci, t) => { if (!hanya || hanya.includes(kunci)) L.push(tahap({ no: ++no, ...t })); };
  const j = (v) => (isNum(v) ? v : 0);
  const [dH, dT, dB] = [j(kapal.jarakH), j(kapal.jarakT), j(kapal.jarakB)];
  const rata = (x) => (k[`${x}Ki`] + k[`${x}Ka`]) / 2;
  const antar = kapal.lbp - dH - dB; const trimBaca = rata('buritan') - rata('haluan');
  const geser = (dH || dT || dB) && antar > 0;
  for (const [x, judul, d, tanda] of [['haluan', 'Draft haluan', dH, -1], ['tengah', 'Draft tengah', dT, -1], ['buritan', 'Draft buritan', dB, 1]]) {
    const koreksi = geser && d ? (tanda * d * trimBaca) / antar : 0; const mentah = rapi(rata(x) + koreksi);
    tambah(x, {
      judul, rumus: koreksi ? '(kiri + kanan) ÷ 2, lalu dikoreksi ke garis tegak lurus' : '(kiri + kanan) ÷ 2',
      hitung: `(${r0(k[`${x}Ki`])} + ${r0(k[`${x}Ka`])}) ÷ 2${koreksi
        ? ` ${tanda < 0 ? '−' : '+'} ${r0(d)} × ${angkaMentah(trimBaca, 4)} ÷ ${angkaMentah(antar, 4)}`
        : ''} = ${angkaMentah(mentah, 4)} m`,
      mentah, d: 4, u: 'm', aturan: 'Dibulatkan ke 4 desimal',
    });
  }
  tambah('trim', {
    judul: 'Trim', rumus: 'draft buritan − draft haluan', hitung: `${n(s.b, 4)} − ${n(s.h, 4)} = ${angkaMentah(rapi(s.b - s.h), 4)} m`,
    mentah: rapi(s.b - s.h), d: 4, u: 'm', aturan: 'Dibulatkan ke 4 desimal',
  });
  const { cara } = s; const { w } = cara; const qm = rapi((s.h + s.b + w * s.t) / (w + 2));
  tambah('qm', {
    judul: cara.nama, rumus: cara.rumus,
    hitung: `(${n(s.h, 4)} + ${n(s.b, 4)} + ${w} × ${n(s.t, 4)}) ÷ ${w + 2} = ${angkaMentah(qm, 4)} m`, mentah: qm, d: 4, u: 'm',
    aturan: 'Dibulatkan ke 4 desimal', ...(w === 6 ? { dasar: 'UN/ECE' } : { catatan: 'Untuk tongkang yang lebarnya sama dari ujung ke ujung.' }),
  });
  if (kapal.lunas > 0) {
    const dm = rapi(s.qm - kapal.lunas / 1000);
    tambah('moulded', {
      judul: 'Draft moulded', rumus: 'draft rata-rata − tebal pelat dasar', hitung: `${n(s.qm, 4)} − ${r0(kapal.lunas)} ÷ 1.000 = ${angkaMentah(dm, 4)} m`,
      mentah: dm, d: 4, u: 'm', aturan: 'Dibulatkan ke 4 desimal', catatan: 'Dipakai untuk membaca tabel kapal.',
    });
  }
  if (isNum(r.bersih)) {
    const mt = { d: 3, u: 'MT', aturan: 'Dibulatkan ke 3 desimal' };
    const [lcf, dmtc] = [j(k.lcf), j(k.dmtc)]; // boleh kosong hanya bila trim 0
    const k1 = (s.trim * lcf * k.tpc * 100) / kapal.lbp; const k2 = (s.trim * s.trim * 50 * dmtc) / kapal.lbp;
    tambah('koreksi1', {
      judul: 'Koreksi trim 1', rumus: 'trim × LCF × TPC × 100 ÷ LBP',
      hitung: `${n(s.trim, 4)} × (${r0(lcf)}) × ${r0(k.tpc)} × 100 ÷ ${r0(kapal.lbp)} = ${angkaMentah(k1, 3)} MT`, mentah: k1, ...mt,
    });
    tambah('koreksi2', {
      judul: 'Koreksi trim 2', rumus: 'trim² × 50 × selisih MTC ÷ LBP',
      hitung: `${n(s.trim, 4)}² × 50 × ${r0(dmtc)} ÷ ${r0(kapal.lbp)} = ${angkaMentah(k2, 3)} MT`, mentah: k2, ...mt,
    });
    const list = isNum(r.koreksiList);
    if (list) {
      const k3 = rapi(6 * Math.abs(k.tpcKi - k.tpcKa) * Math.abs(k.tengahKi - k.tengahKa)); const urut = (a, b) => `(${r0(Math.max(a, b))} − ${r0(Math.min(a, b))})`;
      tambah('koreksiList', {
        judul: 'Koreksi list', rumus: '6 × selisih TPC kedua sisi × selisih draft tengah kedua sisi',
        hitung: `6 × ${urut(k.tpcKi, k.tpcKa)} × ${urut(k.tengahKi, k.tengahKa)} = ${angkaMentah(k3, 3)} MT`, mentah: k3, ...mt, catatan: 'Selalu menambah displacement.',
      });
    }
    const d1 = rapi(k.disp + r.koreksi1 + r.koreksi2 + j(r.koreksiList));
    tambah('dispTrim', {
      judul: list ? 'Displacement setelah koreksi trim dan list' : 'Displacement setelah koreksi trim',
      rumus: list ? 'displacement tabel + koreksi trim 1 + koreksi trim 2 + koreksi list' : 'displacement tabel + koreksi trim 1 + koreksi trim 2',
      hitung: `${r0(k.disp)} + (${n(r.koreksi1, 3)}) + ${n(r.koreksi2, 3)}${list ? ` + ${n(r.koreksiList, 3)}` : ''} = ${angkaMentah(d1, 3)} MT`, mentah: d1, ...mt,
    });
    const d2 = (r.dispTrim * k.rho) / r.rhoTabel;
    tambah('dispAir', {
      judul: 'Koreksi density air', rumus: 'displacement × density air ÷ density tabel',
      hitung: `${n(r.dispTrim, 3)} × ${r0(k.rho)} ÷ ${r0(r.rhoTabel)} = ${angkaMentah(d2, 3)} MT`, mentah: d2, ...mt,
    });
    const berat = ['ballast', 'airTawar', 'bahanBakar', 'lain'].map((x) => j(k[x])); const d4 = rapi(berat.reduce((a, v) => a + v, 0));
    tambah('pengurang', { judul: 'Pengurang', rumus: 'air ballast + air tawar + bahan bakar + lainnya', hitung: `${berat.map(r0).join(' + ')} = ${angkaMentah(d4, 3)} MT`, mentah: d4, ...mt });
    const d3 = rapi(r.dispAir - r.pengurang);
    tambah('bersih', {
      judul: 'Displacement bersih', rumus: 'displacement terkoreksi − semua pengurang',
      hitung: `${n(r.dispAir, 3)} − ${n(r.pengurang, 3)} = ${angkaMentah(d3, 3)} MT`, mentah: d3, ...mt, catatan: '3 desimal MT = 1 kg.',
    });
    if (isNum(r.isi)) tambah('isi', {
      judul: 'Muatan + konstanta', rumus: 'displacement bersih − lightship',
      hitung: `${n(r.bersih, 3)} − ${r0(kapal.lightship)} = ${angkaMentah(rapi(r.bersih - kapal.lightship), 3)} MT`,
      mentah: rapi(r.bersih - kapal.lightship), ...mt,
    });
  }
  return `<ol class="rb-daftar">${L.join('')}</ol>`;
}

/** Pengantar aturan pembulatan (tampil di atas daftar tahap). */
export const PENGANTAR_BULAT =
  '<p class="rb-pengantar">Setiap tahap dibulatkan <b>satu kali</b> pada digit tujuan: lihat angka pertama yang dibuang. <b>5 ke atas</b> dibulatkan naik, <b>di bawah 5</b> dibulatkan turun. Hasil yang sudah dibulatkan dipakai di tahap berikutnya.</p>';
