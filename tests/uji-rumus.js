// Uji rumus tambahan, dijalankan dari tests/index.html. Angka harapannya dihitung tangan atau dengan pecahan BigInt di berkas ini,
// tidak disalin dari hasil aplikasi. Batas peringatan diuji di kedua sisinya: tepat di batas dan sedikit melewatinya.
import { fmt, fmtRaw, round, teksKisaran } from '../js/util.js';
import { dariJsonLaporan, jsonLaporan } from '../js/tautan.js';
import { bandingkanKapal } from '../js/banding-survei.js';
import { bandingkanTangki } from '../js/banding-tangki.js';
import { kolomPesan } from '../js/isian-salah.js';
import { hasilPasangan, hitung, infoTabel, isianLain, salahSatuan, tahapLain, totalHasil } from '../js/calc.js';
import { asalLcf, balikLcf, bacaTabelKapal, bolehKosong, draftSisi, hasil, hasilSurvei, hitungDraft, hitungKondisi, hitungSarat, interpolasiTabel, janggal, jsonDraft, jsonSurvei, jumlahTangki, keliru, kondisiSurvei, konstantaLalu, lcfTerbalik, patah, qmTabel, rataOmbak, ribuan, sah, sahSurvei, tangkiKapal, tidakCocokTpc, ubahLcf, waktuDraft } from '../js/draft.js';
import { bacaTabel, bacaTabelTrim, bacaTempel, barisDariSounding, barisJanggal, barisKolom, kolomBarisLama, kunciTangki, pelajari, pilihTrim, ringkasTabel, tebakSatuan, tulisTabel, volumeAir } from '../js/tabel.js';
import { bacaMl, jumlahContohDari, rencanaContoh } from '../js/sampling.js';
import { angkaMentah, htmlRincianBulat, htmlRincianDraft } from '../js/pembulatan.js';

// ---- pecahan BigInt: [pembilang, penyebut], penyebut selalu plus
const p = (teks) => { const [i, f = ''] = String(teks).split('.'); return [BigInt(i + f), 10n ** BigInt(f.length)]; };
const kali = ([a, b], [c, d]) => [a * c, b * d];
const tambah = ([a, b], [c, d]) => [a * d + c * b, b * d];
const bagi = ([a, b], [c, d]) => (c < 0n ? [-a * d, b * -c] : [a * d, b * c]);
const minus = ([a, b]) => [-a, b];
/** Dibulatkan ke d desimal, setengah menjauhi nol. */
const bulat = ([a, b], d) => { const s = 10n ** BigInt(d); const x = (a < 0n ? -a : a) * s; const q = (2n * x + b) / (2n * b); return [a < 0n ? -q : q, s]; };
const angka = ([a, b]) => Number(a) / Number(b);

/** NaN, null, dan undefined dibedakan; JSON menulis ketiganya sama. */
const terang = (x) => (x === undefined || Number.isNaN(x) ? String(x) : Array.isArray(x) ? x.map(terang) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([a, v]) => [a, terang(v)])) : x);

export function ujiRumus(catat) {
  const eq = (nama, dapat, harus) => catat(nama, terang(dapat), terang(harus));
  const o = { desTinggi: 0, desSuhu: 1, desFaktor: 5 };
  // tinggi 2.000 mm tepat di baris 2,00 m; 100.000 L di sana berarti kira-kira 500 L tiap cm
  const d = { metode: 'interpolasi', tinggi: [2000], suhu: [35], suhuKalibrasi: 28, tinggiMeja: 0, muai: 0.0000348, v1: 100000, v2: 100500, density: 0.85 };
  const h = (x = {}) => hitung({ ...d, ...x }, o);
  /** Ada tidaknya pesan pada tiap isian: [di batas, lewat batas, ...]. */
  const ada = (jenis, teks, ...isian) => isian.map((x) => h(x)[jenis].some((t) => t.includes(teks)));

  // ------------------------------------------------------------ sounding: isian yang belum lengkap
  for (const [x, teks] of [
    [{ tinggi: [] }, 'Tinggi cairan belum diisi'], [{ tinggi: undefined }, 'Tinggi cairan belum diisi'], [{ tinggi: [], ullageAcuan: 15000 }, 'Ullage belum diisi'],
    [{ suhu: [] }, 'Suhu cairan belum diisi'], [{ suhu: undefined }, 'Suhu cairan belum diisi'], [{ tinggiMeja: NaN }, 'Tinggi meja ukur belum diisi'], [{ suhuKalibrasi: NaN }, 'Suhu kalibrasi tangki belum diisi'],
    [{ muai: NaN }, 'Koefisien muai tangki belum diisi'], [{ density: NaN }, 'Density cairan belum diisi'], [{ density: 0 }, 'Density harus lebih dari 0'],
    [{ v1: NaN }, 'Volume tabel kalibrasi (2,00 m) belum diisi'], [{ tinggi: [2001], v2: NaN }, 'Volume tabel kalibrasi (2,01 m) belum diisi'],
    [{ metode: 'fraksi', v1: NaN }, 'Volume tabel kalibrasi (2,00 m) belum diisi'], [{ metode: 'fraksi', tinggi: [2006], vFraksi: NaN }, 'Volume tabel fraksi (6 mm) belum diisi'],
    [{ vcf: 0 }, 'VCF harus lebih dari 0'], [{ vcf: 0.98, udara: true, density: 0.0011 }, 'Density harus lebih dari 0'],
    [{ muai: 0.05 }, 'Koefisien muai tangki terlalu besar. Umumnya 0,00002 sampai 0,00006 per °C, misalnya 0,0000348. Periksa jumlah nolnya.'],
  ]) { const r = h(x); eq(`rumus: ditolak, ${teks}`, [r.ok, r.err], [false, [teks]]); }

  // ------------------------------------------------------------ tepat di baris tabel (sisa 0 mm): V2 boleh kosong, dan yang diisi tetap diperiksa
  {
    const angkaHasil = ({ vApp, faktorKoreksi, vObs, volumeKL, massaMT, kgm, fraksiInterpolasi, vMid }) => [vApp, faktorKoreksi, vObs, volumeKL, massaMT, kgm, fraksiInterpolasi, vMid];
    const dua = { tinggi: [2000, 2000] }; // dua bacaan, supaya peringatan "baru diukur sekali" tidak ikut
    const varian = [dua, { tinggi: [1800, 1800], tinggiMeja: 200 }, { objek: 'kapal', koreksiTrim: -10, tinggi: [2010, 2010] }, { tinggi: [13000, 13000], ullageAcuan: 15000 }, { ...dua, vcf: 0.9835, bsw: 0.5, udara: true, airBebas: 500 }];
    eq('sisa 0 mm: tanpa V2 hasilnya sama dengan V2 terisi', varian.map((x) => { const a = h({ ...x, v2: NaN }); return [a.ok, a.err, a.warn, angkaHasil(a)]; }), varian.map((x) => [true, [], [], angkaHasil(h(x))]));
    // 100.000 × 1,00024 = 100.024 L; 100,024 KL × 0,85 = 85,0204 → 85,020 MT
    eq('sisa 0 mm: angka hitungan tangan', [h({ v2: NaN }).vApp, h({ v2: undefined }).massaMT, h({ v2: NaN }).kgm], [100000, 85.02, 85020]);
    eq('sisa mm selain 0: V2 tetap wajib', [{ tinggi: [2001] }, { tinggi: [2009] }, { objek: 'kapal', koreksiTrim: 0.5 }].map((x) => h({ ...x, v2: NaN }).ok), [false, false, false]);
    eq('sisa 0 mm: V1 tetap wajib, V2 yang lebih kecil atau minus tetap ditolak', [{ v1: NaN, v2: NaN }, { v2: 99999 }, { v2: -1 }].map((x) => h(x).ok), [false, false, false]);
    eq('sisa 0 mm: rincian pembulatan tanpa V2', [htmlRincianBulat({ ...d, v2: NaN }, h({ v2: NaN }), o)].map((x) => [x.includes('V1 (sisa 0 mm)'), /NaN|× \(-/.test(x)]), [[true, false]]);
  }

  // ------------------------------------------------------------ tangki beratap apung: (V app − air) × faktor − koreksi atap
  {
    const b = { tinggi: [10000], v1: 5000000, v2: 5005000, density: 0.8 }; // 5.000.000 × 1,00024 = 5.001.200 L
    const a = (x) => { const r = h({ ...b, ...x }); return [r.ok, r.vDinding, r.vAtap, r.vObs, r.massaMT]; };
    eq('atap: tabel belum dikoreksi, berat ÷ density', a({ atapBerat: 120000 }), [true, 5001200, 150000, 4851200, 3880.96]);
    eq('atap: massa berkurang tepat seberat atapnya', round(h(b).massaMT - h({ ...b, atapBerat: 120000 }).massaMT, 3), 120);
    // 120.000 ÷ 0,8 − 120.000 ÷ 0,75 = 150.000 − 160.000; ÷ 0,85: 150.000 − 141.176,471
    eq('atap: tabel sudah dikoreksi, hanya selisihnya', [a({ atapBerat: 120000, atapAcuan: 0.75 }), a({ atapBerat: 120000, atapAcuan: 0.85 }), a({ atapBerat: 120000, atapAcuan: 0.8 })],
      [[true, 5001200, -10000, 5011200, 4008.96], [true, 5001200, 8823.529, 4992376.471, 3993.901], [true, 5001200, 0, 5001200, 4000.96]]);
    // minyak bumi: density pada suhu cairan 0,8 × 0,98 = 0,784; 120.000 ÷ 0,784 = 153.061,224
    eq('atap: minyak bumi memakai density 15 °C × VCF', a({ atapBerat: 120000, vcf: 0.98 }).slice(0, 4), [true, 5001200, 153061.224, 4848138.776]);
    eq('atap: air bebas dikurangkan sebelum faktor, atap sesudahnya', a({ atapBerat: 120000, airBebas: 1000 }).slice(1, 4), [5000199.76, 150000, 4850199.76]);
    // pembanding luar: atap 1.215.000 lb pada 35,0 API di tabel kapasitas Amerika = 4.088,2662 barel; bedanya daya apung udara (0,13%)
    eq('atap: cocok dengan contoh tabel kapasitas', Math.abs(h({ ...b, atapBerat: 1215000 * 0.45359237, density: 0.84898 }).vAtap / (4088.2662 * 158.987295) - 1) < 0.002, true);
    eq('atap: tanpa isian tidak ada hasil baru, tangki kapal mengabaikannya', [h(b), h({ ...b, objek: 'kapal', atapBerat: 120000 })].map((r) => 'vAtap' in r || 'vDinding' in r), [false, false]);
    eq('atap: isian keliru ditolak', [{ atapBerat: NaN }, { atapBerat: 0 }, { atapBerat: -1 }, { atapBerat: 9000, atapAcuan: NaN }, { atapBerat: 9000, atapAcuan: 0 }, { atapBerat: 5e6 }].map((x) => h({ ...b, ...x }).err.length > 0), Array(6).fill(true));
    eq('atap: batas peringatan', [ada('warn', 'bukan ton', { ...b, atapBerat: 500 }, { ...b, atapBerat: 499 }), ada('warn', 'zona kritis', { ...b, tinggi: [2500], atapBerat: 9000 }, { ...b, tinggi: [2499], atapBerat: 9000 }), ada('warn', 'Density acuan atap', { ...b, atapBerat: 9000, atapAcuan: 0.75 }, { ...b, atapBerat: 9000, atapAcuan: 750 })], [[false, true], [false, true], [false, true]]);
    for (const x of [{ atapBerat: 120000 }, { atapBerat: 120000, atapAcuan: 0.75, vcf: 0.98, bsw: 0.5, udara: true, airBebas: 500 }]) {
      const i = { ...d, ...b, tinggi: [10000, NaN, NaN], suhu: [35, NaN, NaN], ...x }; const r = hitung(i, o);
      const c = dariJsonLaporan(jsonLaporan({ input: i, hasil: r, opts: o }, { bulat: true }));
      eq('atap: kode QR kembali utuh', [c.input.atapBerat, c.input.atapAcuan, c.hasil.vAtap, c.hasil.vDinding, c.hasil.vObs, 'vcf' in c.input, 'airBebas' in c.input], [x.atapBerat, x.atapAcuan, r.vAtap, r.vDinding, r.vObs, 'vcf' in x, 'airBebas' in x]);
      const html = htmlRincianBulat(i, r, o);
      eq('atap: rincian pembulatan', [html.includes('Koreksi atap apung'), html.includes('Volume sebelum koreksi atap'), /NaN|undefined/.test(html)], [true, true, false]);
    }
    const pdf = (x) => { const i = { ...d, ...b, ...x }; return tahapLain(i, hitung(i, o), { fmt, fmtRaw }).atap; };
    eq('atap: isian di PDF', [isianLain({ ...d, atapBerat: 120000 }, fmtRaw), isianLain({ ...d, atapBerat: 120000, atapAcuan: 0.75 }, fmtRaw)], [[['Berat Atap Apung', '120.000 kg']], [['Berat Atap Apung', '120.000 kg'], ['Density Acuan Atap', '0,75 kg/L']]]);
    eq('atap: tahap di PDF, tabel belum dikoreksi', pdf({ atapBerat: 120000 }), [['Koreksi atap apung', '120.000 kg ÷ 0,8', '− 150.000 L'], ['Volume obs', '5.001.200 L − 150.000 L', '4.851.200 L']]);
    eq('atap: tahap di PDF, koreksi yang ditambahkan kembali', pdf({ atapBerat: 120000, atapAcuan: 0.75 }), [['Koreksi atap apung', '120.000 kg × (1 ÷ 0,8 − 1 ÷ 0,75)', '+ 10.000 L'], ['Volume obs', '5.001.200 L + 10.000 L', '5.011.200 L']]);
    eq('atap: tahap di PDF, minyak bumi', pdf({ atapBerat: 120000, vcf: 0.98 }), [['Koreksi atap apung', '120.000 kg ÷ (0,8 × 0,98)', '− 153.061,224 L'], ['Volume obs', '5.001.200 L − 153.061,224 L', '4.848.138,776 L']]);
  }

  // ------------------------------------------------------------ bacaan pita yang diketik dalam satuan lain
  {
    const s = (teks, ullage) => { const x = salahSatuan(teks, ullage); return x && [x.mm, x.meter]; };
    eq('satuan: tinggi di bawah 100 mm atau berkoma', ['12,345', '12.345', '12', '12,000', '99', '1234,5', '12.345,5'].map((x) => s(x)), [[12.345, 12345], [12.345, 12345], [12, 12000], [12, 12000], [99, NaN], [1234.5, NaN], [12345.5, NaN]]);
    eq('satuan: tinggi yang wajar, kosong, 0, minus, dan bukan angka', ['100', '12345', '12.345.678', '', undefined, '0', '-5', 'abc'].map((x) => s(x)), Array(8).fill(null));
    eq('satuan: ullage kecil wajar, yang berkoma tidak', ['3', '45', '99', '2,855', '15,000', '2855'].map((x) => s(x, true)), [null, null, null, [2.855, 2855], [15, 15000], null]);
    eq('satuan: batas 30 m', ['30', '30,001'].map((x) => s(x)), [[30, 30000], [30.001, NaN]]);
    eq('satuan: hanya peringatan, hasil hitungnya tidak ditolak', h({ tinggi: [12.345], v1: 500, v2: 1000 }).ok, true);
  }

  // ------------------------------------------------------------ sounding: batas peringatan dan penolakan
  eq('rumus: data dasar tanpa pesan', [h({ tinggi: [2000, 2000] }).ok, h({ tinggi: [2000, 2000] }).warn, h({ tinggi: [2000, 2000] }).err], [true, [], []]);
  eq('satu bacaan tinggi: diperingatkan sesudah lengkap, tetap bisa disimpan', [
    ada('warn', 'baru diukur sekali', {}, { tinggi: [2000, 2000] }, { v1: NaN }, { tinggi: [13000], ullageAcuan: 15000 }), h().ok, h().kgm === h({ tinggi: [2000, 2000] }).kgm,
  ], [[true, false, false, true], true, true]);
  eq('batas: selisih tinggi 3 mm', ada('warn', 'Selisih bacaan tinggi', { tinggi: [2000, 2003] }, { tinggi: [2000, 2004] }), [false, true]);
  eq('batas: selisih suhu 5 °C', ada('warn', 'Selisih suhu', { suhu: [30, 35] }, { suhu: [30, 35.1] }), [false, true]);
  eq('batas: suhu cairan 100 °C', ada('warn', 'di atas 100 °C', { suhu: [100] }, { suhu: [100.1] }), [false, true]);
  eq('batas: suhu kalibrasi 60 °C', ada('warn', 'Suhu kalibrasi tangki tidak lazim', { suhuKalibrasi: 60 }, { suhuKalibrasi: 60.1 }), [false, true]);
  eq('batas: koefisien muai terlalu besar', [...ada('warn', 'Koefisien muai tidak lazim', { muai: 0.0001 }, { muai: 0.00011 }, { muai: 0.001 }), ...ada('err', 'Koefisien muai tangki terlalu besar', { muai: 0.001 }, { muai: 0.0011 })], [false, true, true, false, true]);
  eq('batas: koefisien muai linier, 0 tetap boleh', ada('warn', 'linier', { muai: 0.00002 }, { muai: 0.000019 }, { muai: 0 }), [false, true, false]);
  eq('batas: density 0,5 sampai 2', ada('warn', 'Density tidak lazim', { density: 0.5 }, { density: 0.49 }, { density: 2 }, { density: 2.01 }), [false, true, false, true]);
  eq('batas: tinggi 30 m', ada('warn', 'lebih dari 30 m', { tinggi: [30000], v1: 1500000, v2: 1500500 }, { tinggi: [30001], v1: 1500000, v2: 1500500 }), [false, true]);
  eq('batas: koreksi trim 1.000 mm', ada('warn', 'Koreksi trim/list lebih dari', { objek: 'kapal', koreksiTrim: 1000 }, { objek: 'kapal', koreksiTrim: -1000 }, { objek: 'kapal', koreksiTrim: 1001 }, { objek: 'kapal', koreksiTrim: -1001 }), [false, false, true, true]);
  eq('batas: BSW 0 sampai di bawah 100%', ada('err', 'BSW harus', { vcf: 0.98, bsw: 0 }, { vcf: 0.98, bsw: 99.9 }, { vcf: 0.98, bsw: 100 }, { vcf: 0.98, bsw: -0.1 }), [false, false, true, true]);
  // suhu 35 °C: 1 − 0,0013 × 20 = 0,974 dan 1 − 0,0005 × 20 = 0,990, masing-masing longgar 0,002
  eq('batas: VCF mustahil', ada('err', 'tidak mungkin, umumnya 0,9', { vcf: 0.6 }, { vcf: 0.59 }, { vcf: 1.15 }, { vcf: 1.16 }), [false, true, false, true]);
  eq('batas: VCF untuk suhu cairan', ada('warn', 'tidak lazim untuk suhu', { vcf: 0.9721 }, { vcf: 0.9719 }, { vcf: 0.9919 }, { vcf: 0.9921 }), [false, true, false, true]);
  // di bawah 15 °C batasnya terbalik: 5 °C = 1,005 sampai 1,013
  eq('batas: VCF di bawah 15 °C lebih dari 1', ada('warn', 'tidak lazim untuk suhu', { suhu: [5], vcf: 1.0031 }, { suhu: [5], vcf: 1.0029 }, { suhu: [5], vcf: 1.0149 }, { suhu: [5], vcf: 1.0151 }), [false, true, false, true]);
  eq('batas: air bebas sebanyak isi tabel', ada('err', 'air bebas lebih besar', { airBebas: 100000 }, { airBebas: 100000.1 }), [false, true]);
  eq('batas: selisih dua baris tabel ½ sampai 2 kali', ada('warn', 'Selisih dua baris tabel', { v2: 100250 }, { v2: 100249 }, { v2: 101000 }, { v2: 101001 }), [false, true, false, true]);
  // perkiraan 500 L tiap cm; tinggi dalam cm membuat selisihnya kira-kira 50 L, dikenali di antara 35 dan 75 L
  eq('batas: selisih sepersepuluh perkiraan disebut mungkin cm', ada('warn', 'Bila tinggi diketik dalam cm', { v2: 100035 }, { v2: 100036 }, { v2: 100050 }, { v2: 100074 }, { v2: 100075 }), [false, true, true, true, false]);
  eq('peringatan cm hanya satu dan menyebut selisihnya', h({ v2: 100050 }).warn.filter((x) => x.includes('dua baris tabel')).map((x) => x.slice(0, 32)), ['Selisih dua baris tabel 50 L sek']);
  eq('batas: density dalam kg/m³', ada('err', 'tampaknya dalam kg/m³', { density: 499.9 }, { density: 500 }, { density: 904.6 }, { density: 2000 }, { density: 2000.1 }), [false, true, true, true, false]);
  eq('batas: density mustahil', ada('err', 'Cairan umumnya 0,5 sampai 2,0', { density: 0.3 }, { density: 0.29 }, { density: 3 }, { density: 3.1 }, { density: 499.9 }, { density: 904.6 }, { density: 2000.1 }), [false, true, false, true, true, false, true]);
  eq('density kg/m³ menyebut angka penggantinya', h({ density: 904.6 }).err.find((x) => x.includes('kg/m³'))?.match(/ketik ([\d,]+)/)?.[1], '0,9046');
  eq('batas: suhu cairan 250 °C', ada('err', '250 °C tidak mungkin', { suhu: [250] }, { suhu: [250.1] }), [false, true]);
  eq('batas: meja ukur', [...ada('warn', 'lebih dari 500 mm', { tinggiMeja: 500 }, { tinggiMeja: 501 }), ...ada('err', 'lebih dari 5.000 mm', { tinggiMeja: 5000 }, { tinggiMeja: 5001 })], [false, true, false, true]);
  eq('batas: BSW dan air bebas 5%', [...ada('warn', 'umumnya di bawah 1%. Cocokkan', { vcf: 0.98, bsw: 5 }, { vcf: 0.98, bsw: 5.1 }), ...ada('warn', 'dari isi tangki tidak lazim', { tinggi: [3010], airBebas: 5000 }, { tinggi: [3010], airBebas: 5001 }, { tinggi: [3000], airBebas: 5001 })], [false, true, false, true, false]);
  eq('batas: tinggi cairan 60 m', ada('err', 'lebih dari 60 m', { tinggi: [60000], v2: 100001 }, { tinggi: [60001], v2: 100001 }), [false, true]);
  eq('batas: suhu kalibrasi 10 °C, tidak untuk kapal', ada('warn', 'Suhu kalibrasi', { suhuKalibrasi: 10 }, { suhuKalibrasi: 9 }, { objek: 'kapal' }), [false, true, false]);
  eq('batas: density minyak bumi 1,1', ada('warn', 'untuk minyak bumi', { vcf: 0.98, density: 1.1 }, { vcf: 0.98, density: 1.11 }, { density: 1.11 }), [false, true, false]);
  eq('volume tabel terhadap tinggi: kurang dari 1 m² atau lebih dari 12.000 m²', [...ada('warn', 'terlalu sedikit', { v1: 2000 }, { v1: 1999 }), ...ada('warn', 'terlalu banyak', { v1: 24e6 }, { v1: 24000001 })], [false, true, false, true]);
  eq('batas: berat atap 500 kg tiap m²', ada('warn', 'terlalu berat', { atapBerat: 25000 }, { atapBerat: 25001 }), [false, true]);
  const f6 = (vFraksi) => ({ metode: 'fraksi', tinggi: [2006], vFraksi }); // 6 mm × 50 L = 300 L
  eq('batas: volume fraksi ½ sampai 2 kali', ada('warn', 'Volume fraksi tidak sebanding', f6(150), f6(149), f6(600), f6(601)), [false, true, false, true]);
  eq('batas: di bawah 1 m tabelnya tidak dibandingkan', ada('warn', 'Selisih dua baris', { tinggi: [1000], v1: 50000, v2: 55000 }, { tinggi: [999], v1: 50000, v2: 55000 }), [true, false]);
  eq('rumus: tinggi kosong tidak punya baris tabel', infoTabel(NaN), null);
  eq('rumus: pasangan dan jumlah melewati yang kosong', [hasilPasangan(100.5, 40.2), hasilPasangan(100.5, NaN), hasilPasangan(undefined, 3), totalHasil([1.1, NaN, 2.2, null]), totalHasil([])], [60.3, 100.5, -3, 3.3, 0]);

  // ------------------------------------------------------------ sounding: semua isian tambahan sekaligus, dihitung tangan
  {
    // 100.000 − 500 = 99.500 L × 1,00024 = 99.523,88 L; × 0,9835 = 97,882 KL; × 0,995 = 97,393 KL; × (0,85 − 0,0011) = 82,677 MT
    const i = { ...d, tinggi: [13000], ullageAcuan: 15000, airBebas: 500, vcf: 0.9835, bsw: 0.5, udara: true };
    const r = hitung(i, o); const f = { fmt, fmtRaw };
    eq('minyak + ullage + air bebas', [r.tinggiRata, r.vBersih, r.vObs, r.volume15, r.volumeNet, r.densityPakai, r.massaMT, r.kgm], [2000, 99500, 99523.88, 97.882, 97.393, 0.8489, 82.677, 82677]);
    eq('minyak: BSW kosong berarti tanpa potongan', hitung({ ...i, bsw: NaN }, o).volumeNet, 97.882);
    eq('isian tambahan untuk PDF', isianLain(i, fmtRaw), [['Tinggi Acuan', '15.000 mm'], ['Volume Air Bebas', '500 L'], ['VCF', '0,9835'], ['BSW', '0,5%'], ['Dasar Massa', 'Di udara (density dikurangi 0,0011 kg/L)']]);
    eq('isian tambahan: kosong, dan minyak tanpa BSW', [isianLain(d, fmtRaw), isianLain({ vcf: 0.98, bsw: NaN }, fmtRaw)], [[], [['VCF', '0,98'], ['Dasar Massa', 'Di ruang hampa']]]);
    eq('tahap tambahan untuk PDF', tahapLain(i, r, f), {
      ullage: [['Tinggi cairan', '15.000 mm − ullage 13.000 mm', '2.000 mm']],
      air: [['Volume tanpa air bebas', '100.000 L − 500 L', '99.500 L']],
      atap: [],
      minyak: [['Volume 15 °C', '99,524 KL × 0,9835', '97,882 KL'], ['Volume bersih 15 °C', '97,882 KL × (1 − 0,5 ÷ 100)', '97,393 KL']],
      massa: '97,393 KL × (0,85 − 0,0011)',
    });
    eq('tahap tambahan: tidak dipakai', tahapLain(d, h(), f), { ullage: [], air: [], atap: [], minyak: [], massa: '100,024 KL × 0,85' });
    eq('tahap tambahan: hasil belum ada', [tahapLain(d, {}, f).massa, tahapLain({ ...d, vcf: 0.98 }, {}, f).massa], ['– × 0,85', '– × 0,85']);
  }

  // ------------------------------------------------------------ dibandingkan dengan pecahan BigInt
  let benih = 20261226;
  const acak = (a, b) => { benih = (benih * 48271) % 2147483647; return a + (benih % (b - a + 1)); };
  const desimal = (n, k) => (n / 10 ** k).toFixed(k);
  {
    const beda = [];
    for (let n = 0; n < 400; n++) {
      const kapal = n % 4 === 3; const fraksi = n % 2 === 1;
      const t = acak(1500, 15000); const tinggi = [t, t + acak(0, 3), t + acak(0, 3)].slice(0, 1 + (n % 3)); const s = acak(250, 600);
      const suhu = [s, s + acak(0, 40), s + acak(0, 40)].slice(0, 1 + (acak(0, 2))).map((x) => desimal(x, 1));
      const meja = acak(0, 300); const trim = acak(-200, 200); const kal = acak(15, 40); const muai = desimal(acak(200, 700), 7); const rho = desimal(acak(6000, 14000), 4);
      const tepat = (x) => p(String(x)); const rata = (l) => bagi(l.map(tepat).reduce(tambah), p(String(l.length)));
      const tr = tambah(bulat(rata(tinggi), 0), p(String(kapal ? trim : meja))); const mm = Number(tr[0] / tr[1]); const sisa = mm % 10;
      const v1 = desimal((mm - sisa) * acak(400, 900), 1); const v2 = desimal(Math.round(Number(v1) * 10) + acak(4000, 9000), 1); const vf = desimal(acak(1, 9) * 1000 + 7, 1);
      const vApp = bulat(fraksi ? tambah(p(v1), sisa ? p(vf) : p('0')) : tambah(p(v1), kali([BigInt(sisa), 10n], tambah(p(v2), minus(p(v1))))), 3);
      const faktor = kapal ? p('1') : bulat(tambah(p('1'), kali(tambah(bulat(rata(suhu), 1), p(String(-kal))), p(muai))), 5);
      const kl = bulat(bagi(bulat(kali(vApp, faktor), 3), p('1000')), 3); const mt = bulat(kali(kl, p(rho)), 3);
      const i = { metode: fraksi ? 'fraksi' : 'interpolasi', tinggi, suhu: suhu.map(Number), suhuKalibrasi: kal, tinggiMeja: meja, muai: +muai, v1: +v1, v2: +v2, vFraksi: +vf, density: +rho, ...(kapal && { objek: 'kapal', koreksiTrim: trim }) };
      const r = hitung(i, o);
      if (!r.ok || r.vApp !== angka(vApp) || r.volumeKL !== angka(kl) || r.massaMT !== angka(mt) || r.kgm !== angka(kali(mt, p('1000')))) beda.push([i, r.massaMT, angka(mt), r.err]);
    }
    eq('400 sounding acak sama persis dengan hitungan pecahan', beda.slice(0, 2), []);
  }
  {
    const beda = [];
    for (let n = 0; n < 400; n++) {
      const a = Array.from({ length: 6 }, () => desimal(acak(300, 1200), 2)); const [hk, ha, tk, ta, bk, ba] = a.map(p);
      const lbp = desimal(acak(8000, 25000), 2); const jarak = n % 2 ? [acak(-300, 300), acak(-200, 200), acak(-300, 900)].map((x) => desimal(x, 2)) : ['0', '0', '0'];
      const tpc = desimal(acak(1500, 9000), 2); const lcf = desimal(acak(-900, 900), 2); const mtc = desimal(acak(0, 300), 1); const disp = desimal(acak(100000, 900000), 1); const rho = desimal(acak(995, 1030), 3);
      const berat = [acak(0, 20000), acak(0, 3000), acak(0, 9000), acak(0, 500)].map((x) => desimal(x, 1));
      const dua = p('2'); const [H, T, B] = [[hk, ha], [tk, ta], [bk, ba]].map((x) => bagi(tambah(...x), dua)); const [jh, jt, jb] = jarak.map(p);
      const antar = tambah(p(lbp), minus(tambah(jh, jb))); const miring = bagi(tambah(B, minus(H)), antar);
      const hh = bulat(tambah(H, minus(kali(miring, jh))), 4); const tt = bulat(tambah(T, minus(kali(miring, jt))), 4); const bb = bulat(tambah(B, kali(miring, jb)), 4);
      const trim = tambah(bb, minus(hh)); const kotak = n % 3 === 1; const qm = bulat(bagi([hh, bb, kali(p(kotak ? '4' : '6'), tt)].reduce(tambah), p(kotak ? '6' : '8')), 4);
      const k1 = bulat(bagi([trim, p(lcf), p(tpc), p('100')].reduce(kali), p(lbp)), 3); const k2 = bulat(bagi([trim, trim, p('50'), p(mtc)].reduce(kali), p(lbp)), 3);
      const miringSisi = n % 5 < 2; const [sKi, sKa] = [acak(-150, 150), acak(-150, 150)].map((x) => desimal(Math.round(+tpc * 100) + x, 2)); const mutlak = (x) => (x[0] < 0n ? minus(x) : x);
      const kl = miringSisi ? bulat([p('6'), mutlak(tambah(p(sKi), minus(p(sKa)))), mutlak(tambah(tk, minus(ta)))].reduce(kali), 3) : p('0');
      const udara = bulat(bagi(kali([p(disp), k1, k2, kl].reduce(tambah), p(rho)), p('1.025')), 3); const bersih = tambah(udara, minus(berat.map(p).reduce(tambah)));
      const kapal = { lbp: +lbp, rhoTabel: 1.025, jarakH: +jarak[0], jarakT: +jarak[1], jarakB: +jarak[2], ...(kotak ? { bobot: 4 } : {}) };
      const k = { ...Object.fromEntries(['haluanKi', 'haluanKa', 'tengahKi', 'tengahKa', 'buritanKi', 'buritanKa'].map((x, i) => [x, +a[i]])), disp: +disp, tpc: +tpc, lcf: +lcf, dmtc: +mtc, rho: +rho, ballast: +berat[0], airTawar: +berat[1], bahanBakar: +berat[2], lain: +berat[3], ...(miringSisi ? { tpcKi: +sKi, tpcKa: +sKa } : {}) };
      const r = hitungKondisi(k, kapal);
      if (r.sarat.qm !== angka(qm) || r.sarat.trim !== angka(trim) || r.koreksi1 !== angka(k1) || r.koreksi2 !== angka(k2) || (r.koreksiList ?? 0) !== angka(kl) || r.dispAir !== angka(udara) || r.bersih !== angka(bulat(bersih, 3))) beda.push([k, kapal, r, angka(bersih)]);
    }
    eq('400 draft survey acak sama persis dengan hitungan pecahan', beda.slice(0, 1), []);
  }

  // ------------------------------------------------------------ draft survey: LBP 200, quarter mean 9 m, trim 2 m
  const kapal = { lbp: 200, rhoTabel: 1.025, lightship: 8000 };
  const k = { haluanKi: 8, haluanKa: 8, tengahKi: 9, tengahKa: 9, buritanKi: 10, buritanKa: 10, disp: 40000, tpc: 50, lcf: 2, dmtc: 10, rho: 1.02, ballast: 1000 };
  const dua = (x, a, b = a) => ({ [`${x}Ki`]: a, [`${x}Ka`]: b });
  for (const [x, kp, teks] of [
    [{}, { lbp: NaN }, 'LBP belum diisi'], [{ tengahKa: NaN }, {}, 'Enam bacaan draft belum lengkap'], [{ disp: NaN }, {}, 'Displacement belum diisi'], [{ tpc: NaN }, {}, 'TPC belum diisi'], [{ lcf: NaN }, {}, 'LCF belum diisi'],
    [{ dmtc: NaN }, {}, 'Selisih MTC belum diisi'], [{ rho: NaN }, {}, 'Density air belum diisi'], [{ disp: 0 }, {}, 'Displacement harus lebih dari 0'], [{ tpc: 0 }, {}, 'TPC harus lebih dari 0'], [{ rho: 0 }, {}, 'Density air harus lebih dari 0'],
    [{}, { rhoTabel: 0 }, 'Density tabel harus lebih dari 0'], [{ ballast: 39914.341 }, {}, 'Displacement bersih tidak lebih dari 0. Periksa lagi datanya.'],
  ]) { const r = hitungKondisi({ ...k, ...x }, { ...kapal, ...kp }); eq(`draft: ditolak, ${teks}`, [r.ok, r.err], [false, [teks]]); }
  eq('draft: density tabel kosong dianggap 1,025', hitungKondisi(k, { ...kapal, rhoTabel: NaN }).bersih, 38914.341);
  eq('draft: bacaan belum lengkap tidak punya quarter mean', hitungSarat({ ...k, haluanKi: NaN }, kapal), null);
  // bentuk lambung: kapal biasa ÷ 8, tongkang kotak ÷ 6; data lama tidak punya bobot dan tidak boleh berubah
  const lkg = { ...k, ...dua('haluan', 5.2), ...dua('tengah', 5.44), ...dua('buritan', 5.8) }; const qmBobot = (bobot) => hitungSarat(lkg, { ...kapal, ...(bobot === undefined ? {} : { bobot }) }).qm;
  eq('draft: quarter mean kapal biasa dan draft rata-rata tongkang kotak', [qmBobot(), qmBobot(4), qmBobot('4')], [5.455, 5.46, 5.46]);
  eq('draft: bobot kosong, 6, atau ngawur tetap quarter mean', [NaN, '', null, 6, 5, 0, -4, 'x'].map(qmBobot), Array(8).fill(5.455));
  eq('draft: lambung lurus, kedua cara sama', [undefined, 4].map((bobot) => hitungSarat(k, { ...kapal, bobot }).qm), [9, 9]);
  eq('draft: trim dan draft terkoreksi tidak bergantung pada bobot', ...[{ bobot: 4 }, {}].map((x) => { const { h, t, b, trim } = hitungSarat(lkg, { ...kapal, ...x, jarakB: 5 }); return [h, t, b, trim]; }));
  // koreksi list: 6 × 0,8 × 0,4 = 1,92; (40.110 + 1,92) × 1,02 ÷ 1,025 = 39.916,252
  {
    const mg = { ...k, ...dua('tengah', 8.8, 9.2), tpcKi: 49.6, tpcKa: 50.4 }; const r = hitungKondisi(mg, kapal);
    eq('draft: koreksi list menambah displacement sebelum koreksi density', [r.ok, r.koreksiList, r.dispTrim, r.dispAir, r.bersih], [true, 1.92, 40111.92, 39916.252, 38916.252]);
    eq('draft: miring ke kiri atau kanan, koreksi list tetap plus', hitungKondisi({ ...mg, ...dua('tengah', 9.2, 8.8), tpcKi: 50.4, tpcKa: 49.6 }, kapal).koreksiList, 1.92);
    eq('draft: tanpa TPC kedua sisi, koreksi list tidak dihitung', [k, { ...k, ...dua('tengah', 8.8, 9.2) }, { ...k, tpcKi: NaN, tpcKa: NaN }].map((x) => { const h2 = hitungKondisi(x, kapal); return ['koreksiList' in h2, h2.bersih]; }), Array(3).fill([false, 38914.341]));
    eq('draft: TPC satu sisi saja ditahan', [{ tpcKi: 50 }, { tpcKa: 50 }, { tpcKi: 0, tpcKa: 50 }].map((x) => { const h2 = hitungKondisi({ ...k, ...x }, kapal); return [h2.ok, h2.err.length]; }), Array(3).fill([false, 1]));
    const ct = (x) => { const h2 = hitungKondisi({ ...mg, ...x }, kapal); return [h2.tolak, h2.warn].map((y) => y.filter((t) => t.l === 3).length); };
    eq('batas draft: TPC sisi 20% dari TPC, dan tertukar', [ct({}), ct({ tpcKa: 60 }), ct({ tpcKa: 60.1 }), ct({ tpcKi: 39.9 }), ct({ tpcKi: 50.4, tpcKa: 49.6 }), ct({ tpcKi: 50, tpcKa: 50 })], [[0, 0], [0, 0], [1, 0], [1, 0], [0, 1], [0, 0]]);
    const html = htmlRincianDraft(mg, kapal, r);
    eq('rincian draft: koreksi list', ['6 × (50,4 − 49,6) × (9,2 − 8,8)', '1,92', '40.111,920 MT', 'koreksi trim 2 + koreksi list'].filter((t) => !html.includes(t)), []);
    eq('rincian draft: tanpa list tidak disebut', htmlRincianDraft(k, kapal, hitungKondisi(k, kapal)).includes('list'), false);
    const teksList = { tz: 'WIB', namaKapal: 'A', kapal: { lbp: '200' }, awal: { disp: '1' }, akhir: {}, arah: 'muat' };
    eq('kode cek: TPC sisi hanya ditulis bila diisi', [{}, { tpcKi: '', tpcKa: '' }, { tpcKi: '49,6', tpcKa: '50,4' }].map((x) => Object.keys(JSON.parse(jsonDraft({ ...teksList, awal: { ...teksList.awal, ...x } })).awal)), [['disp'], ['disp'], ['disp', 'tpcKi', 'tpcKa']]);
  }
  /** Ada tidaknya catatan pada tiap [isian, data kapal]. */
  const nada = (jenis, l, teks, ...isian) => isian.map(([x, kp]) => hitungKondisi({ ...k, ...x }, { ...kapal, ...kp })[jenis].some((t) => t.l === l && t.p.includes(teks)));
  eq('batas draft: LBP 20 sampai 400 m', nada('tolak', 1, 'tidak wajar', [{}, { lbp: 20 }], [{}, { lbp: 19.9 }], [{}, { lbp: 400 }], [{}, { lbp: 400.1 }]), [false, true, false, true]);
  eq('batas draft: density tabel', nada('tolak', 1, 'tidak mungkin', [{}, { rhoTabel: 0.98 }], [{}, { rhoTabel: 0.979 }], [{}, { rhoTabel: 1.05 }], [{}, { rhoTabel: 1.051 }]), [false, true, false, true]);
  eq('batas draft: jarak angka 20% LBP', nada('tolak', 1, 'terlalu jauh', [{}, { jarakH: 40 }], [{}, { jarakH: 40.1 }], [{}, { jarakT: -40.1 }], [{}, { jarakB: 40.1 }]), [false, true, true, true]);
  eq('batas draft: dalam 25 m', nada('tolak', 2, 'Draft buritan kiri 25,10 m terlalu dalam', [dua('buritan', 25)], [dua('buritan', 25.1)]), [false, true]);
  eq('batas draft: beda kiri kanan LBP ÷ 60', nada('tolak', 2, 'haluan kiri dan kanan berbeda', [dua('haluan', 8, 11.3)], [dua('haluan', 8, 11.4)], [dua('haluan', 11.4, 8)]), [false, true, true]);
  eq('batas draft: beda kiri kanan LBP ÷ 300 diperingatkan', nada('warn', 2, 'Selisih draft kiri dan kanan besar', [dua('tengah', 9, 9.66)], [dua('tengah', 9, 9.67)]), [false, true]);
  eq('batas draft: trim 5% LBP', nada('tolak', 2, 'terlalu besar untuk kapal', [{ ...dua('haluan', 4), ...dua('buritan', 14) }], [{ ...dua('haluan', 4), ...dua('buritan', 14.1) }], [{ ...dua('haluan', 14.1), ...dua('buritan', 4) }]), [false, true, true]);
  eq('batas draft: trim 2,5% LBP diperingatkan', nada('warn', 2, 'cukup besar', [dua('buritan', 13)], [dua('buritan', 13.1)]), [false, true]);
  eq('batas draft: haluan lebih dalam 30 cm', nada('warn', 2, 'Haluan lebih dalam', [dua('buritan', 7.75)], [dua('buritan', 7.65)]), [false, true]);
  eq('batas draft: lengkungan ditolak', nada('tolak', 2, 'menyimpang', [dua('tengah', 9.79)], [dua('tengah', 9.81)], [dua('tengah', 8.19)]), [false, true, true]);
  eq('batas draft: lengkungan diperingatkan', nada('warn', 2, 'melengkung', [dua('tengah', 9.25)], [dua('tengah', 9.26)], [dua('tengah', 8.74)]), [false, true, true]);
  eq('batas draft: TPC terhadap LBP', nada('tolak', 3, 'tidak cocok dengan LBP', [{ tpc: 20.6 }], [{ tpc: 20.4 }], [{ tpc: 172 }], [{ tpc: 172.3 }]), [false, true, false, true]); // 0,05 dan 0,42 × 410
  eq('batas draft: displacement ditolak', [...nada('tolak', 3, 'terlalu kecil', [{ disp: 20251 }], [{ disp: 20249 }]), ...nada('tolak', 3, 'terlalu besar untuk draft', [{ disp: 50399 }], [{ disp: 50401 }])], [false, true, false, true]); // 45.000 × 0,45 dan 1,12
  eq('batas draft: displacement diperingatkan', nada('warn', 3, 'kurang cocok', [{ disp: 33751 }], [{ disp: 33749 }], [{ disp: 46349 }], [{ disp: 46351 }]), [false, true, false, true]); // 45.000 × 0,75 dan 1,03
  eq('batas draft: selisih MTC', nada('tolak', 3, 'Selisih MTC 199,1 terlalu besar', [{ dmtc: 199 }], [{ dmtc: 199.1 }]), [false, true]); // 7 × 50² × 6,5 ÷ 200 × 0,35 = 199,06
  eq('batas draft: LCF 12% LBP dari tengah', nada('tolak', 3, 'terlalu jauh dari tengah', [{ lcf: 24 }], [{ lcf: 24.1 }], [{ lcf: -24.1 }], [{ lcf: 60 }]), [false, true, true, true]);
  eq('draft: LCF dari AP ditolak dengan angka penggantinya', nada('tolak', 3, 'isi ukuran dari tengah kapal: 4.', [{ lcf: 96 }], [{ lcf: 4 }]), [true, false]);
  eq('draft: LCF yang dipilih dari AP menyebut angka yang diketik', nada('tolak', 3, 'LCF 70 m dari AP tidak cocok', [{ lcf: 30 }, { lcfAp: 70 }], [{ lcf: 2 }, { lcfAp: 98 }]), [true, false]);
  eq('batas draft: di bawah lightship 2%', nada('tolak', 3, 'di bawah berat kapal kosong', [{ disp: 39201 }, { lightship: 40000 }], [{ disp: 39199 }, { lightship: 40000 }]), [false, true]);
  eq('batas draft: density air ditolak', nada('tolak', 4, 'tidak mungkin', [{ rho: 0.98 }], [{ rho: 0.979 }], [{ rho: 1.05 }], [{ rho: 1.051 }]), [false, true, false, true]);
  eq('batas draft: density air diperingatkan', nada('warn', 4, '0,995 sampai 1,030', [{ rho: 0.99 }], [{ rho: 0.989 }], [{ rho: 1.035 }], [{ rho: 1.036 }]), [false, true, false, true]);
  // displacement bersih 38.914,341: lightship 38.915 = sedikit minus; minus 2% tercapai di 38.914,341 ÷ 0,98 = 39.708,5
  eq('batas draft: konstanta minus', [...nada('warn', 4, 'sedikit di bawah lightship', [{}, { lightship: 38914 }], [{}, { lightship: 38915 }]), ...nada('tolak', 4, 'lebih ringan daripada kapal kosong', [{}, { lightship: 39708 }], [{}, { lightship: 39709 }])], [false, true, false, true]);

  // ------------------------------------------------------------ dua survei
  const kosong = { ...k, ...dua('haluan', 2), ...dua('tengah', 3), ...dua('buritan', 4), disp: 10000 }; // bersih (10.000 + 110) × 1,02 ÷ 1,025 − 1.000 = 9.060,683
  const pasang = (arah, awal, akhir) => hitungDraft({ arah, kapal, awal: { ...awal }, akhir: { ...akhir } });
  eq('dua survei: muat dan bongkar', [pasang('muat', kosong, k).muatan, pasang('bongkar', k, kosong).muatan, pasang('bongkar', k, kosong).konstanta], [29853.658, 29853.658, 1060.683]);
  eq('dua survei: arahnya terbalik', [pasang('muat', k, kosong).err[0]?.slice(0, 38), pasang('bongkar', kosong, k).err[0]?.slice(0, 44)], ['Kapal menjadi lebih ringan setelah mua', 'Kapal menjadi lebih berat setelah bongkar. K']);
  eq('dua survei: salah satu belum lengkap', [pasang('muat', kosong, { ...k, tpc: NaN }).ok, pasang('muat', kosong, { ...k, tpc: NaN }).muatan, pasang('muat', kosong, { ...k, tpc: NaN }).konstanta], [false, NaN, 1060.683]);
  const jam = (a, b) => hitungDraft({ arah: 'muat', kapal, awal: { ...kosong, waktu: a }, akhir: { ...k, waktu: b } }).tolak.length;
  eq('dua survei: waktu terbalik', [jam('2026-01-02T08:00', '2026-01-01T08:00'), jam('2026-01-01T08:00', '2026-01-01T08:00'), jam('', '2026-01-01T08:00')], [1, 0, 0]);
  // draft naik 1 m dengan TPC 50: displacement harus naik 40 sampai 60 MT tiap cm
  const turun1 = { ...k, ...dua('haluan', 7), ...dua('tengah', 8), ...dua('buritan', 9) };
  eq('dua survei: displacement terhadap perubahan draft', [36000, 36001, 34000, 33999].map((disp) => pasang('muat', { ...turun1, disp }, k).tolak.length), [0, 1, 0, 1]);
  // konstanta 640 = 8% lightship; 10.060,683 − 8.000 − 1.420,683
  eq('dua survei: konstanta besar diperingatkan', [1420.683, 1420.682].map((ballast) => pasang('muat', { ...kosong, ballast }, k).warn.length), [0, 1]);

  // ------------------------------------------------------------ dibandingkan dengan data lama kapal dan tangki yang sama
  const sv = (id, draft, disp, x = {}, kpl = {}) => ({ id, namaKapal: 'MV Uji', tz: 'WIB', kondisi: 'awal', akhir: {}, kapal: { lbp: '182', rhoTabel: '1,025', ...kpl },
    awal: { ...Object.fromEntries(['haluanKi', 'haluanKa', 'tengahKi', 'tengahKa', 'buritanKi', 'buritanKa'].map((a) => [a, String(draft)])), disp: String(disp), tpc: '50', lcf: '-4', dmtc: '5', rho: '1,025', waktu: `2026-12-${id}T08:00`, ...x } });
  const bdg = (d, survei, tabel) => bandingkanKapal(d, { survei, tabel }).map((t) => [t.k.join(), ...(t.p.match(/-?\d[\d.,]*(?= (?:MT|m)\b)/g) || [])]);
  const lama10 = sv('10', 4, 19000); // TPC 50: naik 6 m = +30.000
  eq('kapal: sejalan dengan survei lama', [bdg(sv('20', 10, 49000), [lama10]), bdg(sv('20', 10, 30000), [])], [[], []]);
  // kisaran kasar memuat perkiraannya (49.000 atau 24.000), tidak memuat angka yang dipersoalkan
  const kisaranKpl = (d2, lalu, benar, salah) => { const p = bandingkanKapal(d2, { survei: lalu })[0]?.p || ''; const [x, y] = (p.match(/Wajarnya sekitar ([\d.]+) sampai ([\d.]+) MT/) || []).slice(1).map((v) => +v.replaceAll('.', '')); return [x < benar && benar < y, salah < x || salah > y, x % 100, y % 100]; };
  eq('kapal: kisaran wajar', [kisaranKpl(sv('20', 10, 46000), [lama10], 49000, 46000), kisaranKpl(sv('20', 10, 46000), [lama10, sv('11', 5, 24000)], 49000, 46000), kisaranKpl(sv('20', 10, 49000), [lama10, sv('11', 5, 20500)], 24000, 20500), kisaranKpl(sv('20', 10, 47050), [lama10], 49000, 47050)], Array(4).fill([true, true, 0, 0]));
  eq('kapal: satu survei lama', bdg(sv('20', 10, 46000), [lama10]).map((t) => t.slice(0, 2)), [['disp', '46.000']]);
  eq('kapal: beberapa survei lama sepakat', bdg(sv('20', 10, 46000), [lama10, sv('11', 5, 24000)]).map((t) => t.slice(0, 2)), [['disp', '46.000']]);
  eq('kapal: survei lama yang keliru disebut', bdg(sv('20', 10, 49000), [lama10, sv('11', 5, 20500)]).map((t) => t.slice(0, 2)), [['', '20.500']]);
  eq('kapal: displacement yang sudah ditandai tidak diperingatkan dua kali', [hasilSurvei(sv('20', 10, 36000)).warn.map((t) => t.k.join()), bdg(sv('20', 10, 36000), [lama10])], [['disp'], []]);
  eq('kapal: nama lain dan dirinya sendiri tidak dibandingkan', [bdg(sv('20', 10, 46000), [{ ...lama10, namaKapal: 'MV Lain' }]), bdg(sv('10', 10, 46000), [lama10])], [[], []]);
  eq('kapal: tabel Data Master didahulukan', bdg(sv('20', 10, 46000), [lama10], [{ s: 9, disp: 44000, tpc: 50, lcf: -4 }, { s: 11, disp: 54000, tpc: 50, lcf: -4 }]), [['disp', '46.000', '10,00', '49.500']]);
  eq('kapal: tanda LCF, LBP, dan lightship', [bdg(sv('20', 4, 19000, { lcf: '4' }), [lama10]), bdg(sv('20', 4, 19000, {}, { lbp: '128' }), [lama10]).filter(([a]) => a === 'lbp'), bdg(sv('20', 4, 19000, {}, { lightship: '9950' }), [sv('10', 4, 19000, {}, { lightship: '9850' })])],
    [[['lcf', '4', '-4']], [['lbp', '128', '182']], [['lightship', '9.950', '9.850']]]);
  const sdg = (id, tinggi, v1, v2) => { const input = { ...d, tinggi: [tinggi], v1, v2 }; return { id, noTangki: 'T1', raw: { tangkiId: 't' }, waktu: `2026-12-${id}T08:00`, tz: 'WIB', input, hasil: hitung(input, o) }; };
  const btk = (tinggi, v1, v2, lalu) => bandingkanTangki({ id: 't', nomor: 'T1' }, { id: 'kini', tabel: hitung({ ...d, tinggi: [tinggi], v1, v2 }, o).tabel, metode: 'interpolasi', v1, v2 }, lalu);
  const literBtk = (p) => p.match(/\d[\d.]*(?= L\b)/g); const lama4 = sdg('10', 4000, 400000, 401000); const lama5 = sdg('11', 5000, 500000, 501000); const salah6 = sdg('12', 6000, 60000, 60100);
  const pesanBtk = [btk(8000, 700000, 701000, [lama4]), btk(8000, 80000, 80100, [lama4, lama5]), btk(8000, 800000, 801000, [lama4, lama5, salah6])];
  eq('tangki: sejalan dengan sounding lama', btk(8000, 800000, 801000, [lama4]), '');
  const kisaranBtk = (p) => p.match(/Wajarnya sekitar ([\d.]+) sampai ([\d.]+) L/)?.slice(1).map((x) => +x.replaceAll('.', ''));
  eq('tangki: kisaran wajar memuat perkiraannya, bukan volume yang dipersoalkan', [[800000, 700000], [800000, 80000], [600000, 60000]].map(([benar, salah], i) => { const [x, y] = kisaranBtk(pesanBtk[i]); return [x < benar && benar < y, salah < x || salah > y, y - x >= benar * 0.01, x % 1000, y % 1000]; }), Array(3).fill([true, true, true, 0, 0]));
  eq('tangki: selisih kecil tanpa kisaran yang rancu', [btk(4000, 400005, 401005, [lama4])].map((p) => [literBtk(p), kisaranBtk(p)]), [[['400.005'], undefined]]);
  eq('tangki: tiga bentuk peringatan', pesanBtk.map((p) => [/juga di sounding itu \(baris 4,00 m\)/, /digitnya\. Bila tabelnya/, /sounding lama itu yang keliru/].findIndex((r) => r.test(p))), [0, 1, 2]);
  eq('perkiraan liter dibulatkan kasar', [{ metode: 'fraksi', tinggi: [3006], v1: 1234567, vFraksi: 9 }, { tinggi: [3006], v1: 1234567, v2: 1300000 }].map((x) => hitung({ ...d, ...x }, o).warn.join(' ').match(/wajarnya sekitar ([\d.]+ sampai [\d.]+) L/)?.[1]), ['2.200 sampai 2.800', '3.700 sampai 4.600']);
  eq('pesan menunjuk kolomnya', ['Duplo bukan angka', 'Suhu bawah bukan angka', 'Koefisien muai tidak lazim', 'BSW 50% tidak lazim', 'Volume tabel 10 L terlalu sedikit'].map((p) => kolomPesan(p, { metode: 'interpolasi', t: ['1', 'x', ''], s: ['', '', ''] }).join()), ['f-t.1', 'f-s.2', 'f-muai', 'f-bsw', 'f-v1,f-v2']);

  // ------------------------------------------------------------ rekaman draft survey (teks seperti yang diketik)
  const teks = (x) => Object.fromEntries(Object.entries(x).map(([a, v]) => [a, String(v).replace('.', ',')]));
  const lap = (x = {}) => ({ id: 'L2', arah: 'muat', namaKapal: 'MV Uji', kapal: teks(kapal), awal: { ...teks(kosong), waktu: '2026-02-01T08:00' }, akhir: { ...teks(k), waktu: '2026-02-03T08:00' }, awalId: 'a2', akhirId: 'b2', ...x });
  const ubah = (bagian, x) => lap({ [bagian]: { ...lap()[bagian], ...x } });
  eq('laporan: dari teks', [hasil(lap()).muatan, sah(lap()), keliru(lap()), ribuan(lap()), janggal(hasil(lap()))], [29853.658, true, false, [], []]);
  eq('laporan: huruf di kolom angka tidak dianggap 0', [keliru(ubah('awal', { lain: 'x' })), sah(ubah('awal', { lain: 'x' })), keliru(ubah('awal', { lain: ' ' }))], [true, false, false]);
  eq('laporan: titik ribuan ditanyakan', [ribuan(ubah('awal', { disp: '10.000' })), ribuan(ubah('kapal', { lightship: '8.000' })), ribuan(ubah('awal', { tpc: '1.234' }))],
    [[['Awal', 'Displacement "10.000" terbaca 10 MT. Bila titiknya pemisah ribuan, ketik 10000 tanpa titik.']], ['Lightship "8.000" terbaca 8 MT. Bila titiknya pemisah ribuan, ketik 8000 tanpa titik.'], []]);
  eq('laporan: yang janggal ditunjuk surveinya', [janggal(hasil(ubah('akhir', { rho: '1020' }))).map(([g]) => g), sah(ubah('akhir', { rho: '1020' }))], [['Akhir'], false]);
  const survei = (x = {}) => ({ kapal: teks(kapal), awal: teks(k), akhir: {}, ...x });
  eq('survei: kondisi yang tidak dikenal = awal', ['awal', 'antara', 'akhir', 'toString', '', undefined].map((kondisi) => kondisiSurvei({ kondisi })), ['awal', 'antara', 'akhir', 'awal', 'awal', 'awal']);
  {
    const j = JSON.parse(jsonSurvei(survei({ kondisi: 'antara', namaKapal: 'MV Uji', awal: { ...teks(k), lain: ' ' }, akhir: { disp: '1' }, petugas: { nama: 'Uji', nip: '1' } })));
    eq('survei: isi kode cek', [j.t, j.v, j.kondisi, j.namaKapal, j.kapal.lbp, j.awal.disp, 'lain' in j.awal, j.akhir, j.petugas, j.mt], ['sv', 1, 'antara', 'MV Uji', '200', '40000', false, {}, { nama: 'Uji', nip: '1' }, 38914.341]);
  }
  eq('survei: sah, dan yang tidak', [sahSurvei(survei()), sahSurvei(survei({ awal: teks({ ...k, rho: 1020 }) })), sahSurvei(survei({ awal: { ...teks(k), lain: 'x' } })), sahSurvei(survei({ awal: { ...teks(k), ballast: '1.000' } }))], [true, false, false, false]);
  eq('survei: LCF dari AP hanya bila dipilih', [hasilSurvei(survei({ lcfAsal: 'ap', lcfAp: '70', awal: teks({ ...k, lcf: 30 }) })), hasilSurvei(survei({ lcfAp: '70', awal: teks({ ...k, lcf: 30 }) }))].map((r) => r.tolak[0].p.includes('dari AP tidak cocok')), [true, false]);
  eq('laporan: waktu yang mewakili', [waktuDraft(lap()), waktuDraft({ awal: { waktu: 'A' }, akhir: {} }), waktuDraft({ awal: {}, akhir: {} })], ['2026-02-03T08:00', 'A', '']);
  {
    const j = JSON.parse(jsonDraft(ubah('awal', { lain: ' ' })));
    eq('laporan: data kode cek', [j.t, j.v, j.namaKapal, j.barang, j.mt, 'lain' in j.awal, j.awal.disp, j.petugas], ['ds', 1, 'MV Uji', '', 29853.658, false, '10000', { nama: '', nip: '' }]);
  }
  {
    // konstanta sekarang 1.060,683; laporan lama dengan ballast 900 = 1.160,683. Batasnya 0,5% × 10.060,683 = 50,303
    const lama = (ballast, x = {}) => ({ ...ubah('awal', { ballast: String(ballast), waktu: '2026-01-01T08:00' }), id: 'L1', awalId: 'a1', akhirId: 'b1', ...x });
    const y = (l, dd = lap()) => { const r = konstantaLalu(dd, [l].flat()); return r && [r.konstanta, r.beda, r.jauh]; };
    const lalu = (l) => ({ ...l, akhir: { ...l.akhir, waktu: '2026-01-03T08:00' } });
    eq('konstanta lalu: beda dan batasnya', [y(lalu(lama(900))), y(lalu(lama(950)))], [[1160.683, -100, true], [1110.683, -50, false]]);
    eq('konstanta lalu: yang terbaru dipakai', y([{ ...lalu(lama(950)), id: 'L0' }, { ...lama(900), akhir: { ...lama(900).akhir, waktu: '2026-01-02T08:00' } }]), [1110.683, -50, false]);
    eq('konstanta lalu: yang tidak dibandingkan', [y(lama(900, { id: 'L2' })), y(lama(900, { namaKapal: 'Lain' })), y(lama(900, { awalId: 'a2' })), y(lama(900, { kapal: { ...teks(kapal), lightship: '8001' } })), y(lama(900, { akhir: { ...teks(k), waktu: '2026-03-01T08:00' } })), y([])], [null, null, null, null, null, null]);
    eq('konstanta lalu: konstanta sekarang belum ada', konstantaLalu(lap({ kapal: { ...teks(kapal), lightship: '' } }), [lama(900)]), null);
    const bongkar = (x) => ({ ...lap(), arah: 'bongkar', awal: { ...teks(k), waktu: '2026-01-31T08:00' }, akhir: { ...teks(kosong), waktu: '2026-02-01T08:00' }, ...x });
    const bLama = bongkar({ id: 'L1', awalId: 'a1', akhirId: 'b1', awal: { ...teks(k), waktu: '2026-01-01T08:00' }, akhir: { ...teks({ ...kosong, ballast: 900 }), waktu: '2026-01-02T08:00' } });
    eq('konstanta lalu: bongkar memakai survei akhir', [y(bLama, bongkar()), y({ ...bLama, akhirId: 'b2' }, bongkar())], [[1160.683, -100, true], null]);
  }

  // ------------------------------------------------------------ tabel hidrostatik dan tangki kapal
  const galat = (t) => bacaTabelKapal(t).err;
  eq('tabel kapal: baris yang salah disebut nomornya', [galat('4 16000 48 430 -4\n5 21000 49 440'), galat('4 16000 48 430 -4\n26 21000 49 440 -3'), galat('4 16000 0 430 -4'), galat('4 16000 48 430 -4\n5 15000 49 440 -3'), galat('4 16000 48 430 -4'), galat('')],
    ['Tabel baris 2: harus lima angka: draft, displacement, TPC, MTC, LCF', 'Tabel baris 2: ada angka yang tidak wajar. Periksa urutan kolomnya', 'Tabel baris 1: ada angka yang tidak wajar. Periksa urutan kolomnya', 'Tabel baris 2: draft dan displacement harus makin besar ke bawah', 'Tabel kapal minimal dua baris', '']);
  const { baris } = bacaTabelKapal('4 16.000 48 430 -4\n5 21.000 49 440 -3,5\n6 26.000 50 452 -3');
  eq('tabel kapal: titik ribuan displacement', baris.map((x) => x.disp), [16000, 21000, 26000]);
  // qm 4,2: 16.000 + 0,2 × 5.000; TPC 48,2; LCF −3,9; ±50 cm-nya keluar tabel (3,7 m)
  eq('tabel kapal: di antara baris, di tepi, dan di luar', [interpolasiTabel(baris, 4.2), interpolasiTabel(baris, 4).disp, interpolasiTabel(baris, 6).disp, interpolasiTabel(baris, 3.99), interpolasiTabel(baris, 6.01), interpolasiTabel(baris, NaN)],
    [{ disp: 17000, tpc: 48.2, lcf: -3.9, dmtc: NaN }, 16000, 26000, null, null, null]);
  eq('tabel kapal: peringatan TPC yang banyak diringkas', tidakCocokTpc(Array.from({ length: 7 }, (_, i) => ({ s: 4 + i, disp: 16000 + i * 9000, tpc: 48 }))).slice(3), ['3 pasang baris lain juga tidak cocok']);
  // ------------------------------------------------------------ arah plus LCF, tabel tongkang, draft moulded, tinggi air
  eq('LCF: tiga cara buku kapal, dua arah', [ubahLcf(4.1, 'haluan', NaN), ubahLcf(-4.1, 'haluan', 200), ubahLcf(0, 'haluan', 200), ubahLcf(96, 'ap', 200), ubahLcf(4, 'ap', 200), ubahLcf(-4.1, 'tengah', 200)], [-4.1, 4.1, 0, 4, 96, -4.1]);
  eq('LCF: nol tidak menjadi minus nol', Object.is(ubahLcf(0, 'haluan', 200), 0), true);
  eq('LCF: asal yang tidak dikenal = tengah', [asalLcf({ lcfAsal: 'ap' }), asalLcf({ lcfAsal: 'haluan' }), asalLcf({ lcfAsal: '<b>' }), asalLcf({}), asalLcf()], ['ap', 'haluan', 'tengah', 'tengah', 'tengah']);
  {
    const t = (...lcf) => lcf.map((x, i) => ({ s: 4 + i * 2, lcf: x })); // LBP 200: batasnya 3 m
    eq('LCF: tabel yang arahnya terbalik', [lcfTerbalik(t(4, 2, 1), 200), lcfTerbalik(t(4, 2, 0.9), 200), lcfTerbalik(t(-4, 0, 3), 200), lcfTerbalik(t(4), 200), lcfTerbalik(t(NaN, NaN), 200)], [false, true, false, false, false]);
    const arah = (lcfRingan, lcfDalam, bobot) => hitungDraft({ arah: 'muat', kapal: { ...kapal, ...(bobot ? { bobot } : {}) }, awal: { ...kosong, lcf: lcfRingan }, akhir: { ...k, lcf: lcfDalam } }).warn.some((x) => x.startsWith('LCF kedua'));
    eq('LCF: arah terbalik di dua survei hanya peringatan', [arah(4, 1), arah(4.1, 1), arah(-4, 3), arah(4.1, 1, 4)], [false, true, false, false]);
    const g = (lcf, x) => hasilSurvei({ kapal: teks(kapal), awal: teks({ ...k, lcf }), ...x }).tolak.map((x) => x.p).find((x) => x.startsWith('LCF')) || '';
    eq('LCF plus ke depan: pesannya memakai angka yang diketik', [g(-96, { lcfAsal: 'haluan', lcfAp: '96' }), g(-30, { lcfAsal: 'haluan', lcfAp: '30' }).slice(0, 8), g(96)],
      ['LCF 96 m sepertinya diukur dari garis AP. Pilih "Dari AP", atau isi ukuran dari tengah kapal: -4.'.replace('-4', fmtRaw(-4)), 'LCF 30 m', 'LCF 96 m sepertinya diukur dari garis AP. Pilih "Dari AP", atau isi ukuran dari tengah kapal: 4.']);
  }
  {
    const tiga = bacaTabelKapal('2 1.000 5\n3 1500 5,1'); const rata = { ...k, tengahKi: 8, tengahKa: 8, buritanKi: 8, buritanKa: 8 };
    eq('tabel tongkang: tiga angka', [tiga.err, tiga.baris, interpolasiTabel(tiga.baris, 2.5)], ['', [{ s: 2, disp: 1000, tpc: 5, mtc: NaN, lcf: NaN }, { s: 3, disp: 1500, tpc: 5.1, mtc: NaN, lcf: NaN }], { disp: 1250, tpc: 5.05, lcf: NaN, dmtc: NaN }]);
    eq('tabel tongkang: jumlah angkanya tidak boleh campur', [galat('2 1000 5\n3 1500 5 20 0'), galat('2 1000 5 20 0\n3 1500 5'), galat('2 1000 5 20')],
      ['Tabel baris 2: harus tiga angka: draft, displacement, TPC', 'Tabel baris 2: harus lima angka: draft, displacement, TPC, MTC, LCF', 'Tabel baris 1: harus lima angka: draft, displacement, TPC, MTC, LCF']);
    const hit = (x) => hitungKondisi(x, kapal); const r0 = hit({ ...rata, lcf: NaN, dmtc: NaN });
    eq('kapal rata: LCF dan selisih MTC boleh kosong', [r0.ok, r0.koreksi1, r0.koreksi2, r0.bersih === hit(rata).bersih, hit({ ...rata, tpc: NaN }).err], [true, 0, 0, true, ['TPC belum diisi']]);
    eq('ada trim: LCF dan selisih MTC tetap wajib', [hit({ ...k, lcf: NaN, dmtc: NaN }).err, hit({ ...rata, buritanKi: 8.01, lcf: NaN }).err, bolehKosong('lcf', { trim: 0 }), bolehKosong('disp', { trim: 0 }), bolehKosong('lcf', null)], [['LCF belum diisi', 'Selisih MTC belum diisi'], ['LCF belum diisi'], true, false, false]);
    eq('kapal rata: LCF yang bukan angka tetap keliru', [{ lcf: 'abc' }, { lcf: '', dmtc: '' }].map((x) => sahSurvei(survei({ awal: { ...teks(rata), ...x } }))), [false, true]);
    eq('kapal rata: rincian pembulatan tanpa NaN', /NaN/.test(htmlRincianDraft({ ...rata, lcf: NaN, dmtc: NaN }, kapal, r0)), false);
  }
  eq('draft moulded: TPC koreksi list juga dibaca pada draft dikurangi tebal pelat', [{ lunas: 20 }, {}].flatMap((kp) => ['tpcKi', 'tpcKa'].map((x) => draftSisi({ tengahKi: 8.82, tengahKa: 9.22 }, kp, x))), [8.8, 9.2, 8.82, 9.22]);
  eq('draft moulded: hanya bila tebal pelat diisi', [qmTabel({ qm: 8.02 }, { lunas: 20 }), qmTabel({ qm: 8.02 }, {}), qmTabel({ qm: 8.02 }, { lunas: 0 }), qmTabel(null, { lunas: 20 })], [8, 8.02, 8.02, NaN]);
  {
    const l = (lunas) => { const r = hitungKondisi(k, { ...kapal, lunas }); return [r.bersih === hitungKondisi(k, kapal).bersih, r.tolak.some((x) => x.p.startsWith('Tebal pelat dasar'))]; };
    eq('draft moulded: batas tebal pelat; displacement yang diketik tidak diubah', [0, 0.018, 4.9, 5, 60, 60.1, -20].map(l), [[true, false], [true, true], [true, true], [true, false], [true, false], [true, true], [true, true]]);
  }
  {
    const m = new Map([[5, 900], [6, 1100], [7, 1050], [9, 2000]]);
    // air 35 mm + meja 20 mm = 55 mm: 900 + 0,5 × 200
    eq('tinggi air: volume dari tabel', [volumeAir(m, 35, 20), volumeAir(m, 40, 20).liter, volumeAir(m, 32.5, 20).liter], [{ cm: 5, sisa: 5, tinggi: 55, liter: 1000 }, 1100, 950]);
    eq('tinggi air: tidak menebak', [[60, 5], [70, 5], [85, 0], [20, 5]].map(([a, b]) => volumeAir(m, a, b).liter), [NaN, NaN, NaN, NaN]);
    eq('tinggi air: tidak dipakai', [volumeAir(m, 0, 20), volumeAir(m, NaN, 20), volumeAir(m, 35, NaN), volumeAir(m, -5, 20)], [null, null, null, null]);
  }
  eq('LCF dari AP: LBP belum diisi', [balikLcf(96, 200), balikLcf(96, NaN), balikLcf(96, 0)], [4, NaN, NaN]);
  {
    const s = (noTangki, waktu, massaMT, x = {}) => ({ noTangki, waktu, namaKapal: 'MV Uji', isiTangki: 'Ballast', input: { objek: 'kapal' }, hasil: { massaMT }, ...x });
    const t = (l, w = '2026-01-02T08:00') => tangkiKapal(l, 'mv uji', w).map((x) => [x.no, x.mt, x.sama]);
    eq('tangki kapal: yang terdekat waktunya; sama dekat = yang lebih baru', [t([s('1', '2026-01-01T08:00', 10), s('1', '2026-01-02T09:00', 11)]), t([s('1', '2026-01-02T07:00', 10), s('1', '2026-01-02T09:00', 11)]), t([s('1', '2026-01-02T09:00', 11), s('1', '2026-01-02T07:00', 10)])], [[['1', 11, true]], [['1', 11, true]], [['1', 11, true]]]);
    eq('tangki kapal: survei tanpa waktu memakai yang terbaru', t([s('1', '2026-01-03T08:00', 12), s('1', '2026-01-01T08:00', 10)], ''), [['1', 12, false]]);
    eq('tangki kapal: nomor dari tanda saja tetap dibedakan', t([s('#', '2026-01-02T08:00', 1), s('##', '2026-01-02T08:00', 2)]).length, 2);
    eq('tangki kapal: tanpa berat, tanpa isi, tanpa nama kapal', [t([s('1', '2026-01-02T08:00', undefined)]), tangkiKapal([s('1', '2026-01-02T08:00', 1, { isiTangki: undefined })], 'MV Uji', '')[0].isi, tangkiKapal([s('1', '', 1)], ' ', '')], [[['1', NaN, true]], '', []]);
  }

  // ------------------------------------------------------------ tabel kalibrasi tersimpan
  const peta = (m) => [...m];
  eq('tabel tangki: teks ke angka dan sebaliknya', [peta(bacaTabel('200:100000;201:100500.5;x:1;202')), tulisTabel(new Map([[201, 100500.1234], [200, 100000]])), peta(bacaTabel(''))], [[[200, 100000], [201, 100500.5]], '200:100000;201:100500.123', []]);
  eq('tabel tangki: ringkasan', [ringkasTabel({ tabel: '201:2;200:1', fraksi: '1:50' }), ringkasTabel(null)], [{ baris: 2, dari: 200, sampai: 201, fraksi: 1 }, { baris: 0, dari: undefined, sampai: undefined, fraksi: 0 }]);
  eq('tabel tangki: volume yang tidak naik', [[...barisJanggal(new Map([[3, 30], [1, 10], [2, 30], [4, 40]]))].sort(), barisJanggal(new Map([[1, 10], [2, 20]])).size], [[2, 3], 0]);
  eq('tempel: milimeter, dan tanda kutip di dalam sel CSV', [peta(bacaTempel('2000 100000\n2010 100500', 'mm').baris), bacaTempel('Tinggi,"Volume ""obs"""\n200,100000').kolom], [[[200, 100000], [201, 100500]], [{ i: 1, judul: 'Volume "obs"', contoh: ['100000'] }]]);
  eq('tempel: sebab baris dilewati', bacaTempel('200 100000\n201,5 1\n202 -1\n203 x').sebab, { bukan: 1, cm: 1, minus: 1 });
  eq('tempel: tebakan satuan', ['', 'a b', '1,00 1\n1,01 2', '2990 1\n3000 2\n3010 3', '2980 1\n2990 2\n3000 3', '3000 1\n3010 2', '100 1\n101 2'].map(tebakSatuan), ['cm', 'cm', 'm', 'mm', 'cm', 'cm', 'cm']);
  eq('nomor tangki disamakan', [kunciTangki(' wbt  1p '), kunciTangki(null)], ['WBT 1P', '']);
  const trim = (t, ...x) => bacaTabelTrim(t, ...x).err;
  eq('tabel trim: sebab ditolak', [trim(''), trim('Trim\nTinggi\nKoreksi'), trim('0 1\n100 1 2'), trim('0\n100 1\n110 2'), trim('0 11\n100 1 2\n110 1 2'), trim('1 1\n100 1 2\n110 1 2'), trim('0 1\n100 1\n110 1 2'), trim('0 1\n100 1 3001\n110 1 2'), trim('0 1\n100 1 2\n100 1 2')].map((x) => x.slice(0, 34)),
    ['Baris pertama harus berisi angka t', 'Baris pertama harus berisi angka t', 'Tabel trim minimal satu baris judu', 'Baris pertama harus berisi angka t', 'Trim di baris pertama harus dalam ', 'Ada angka trim yang sama di baris ', 'Tabel baris 2: harus 3 angka, yait', 'Tabel baris 2: ada angka yang tida', 'Ada tinggi yang sama di dua baris']);
  {
    const { tabel } = bacaTabelTrim('1 m\t0\n2\t-1,2\t0\n1\t-1\t0', 'm', 'cm'); // kolom dan baris diurutkan, tinggi dan koreksi menjadi mm
    eq('tabel trim: diurutkan dan disatukan ke mm', tabel, { trim: [0, 1], baris: [[1000, 0, -10], [2000, 0, -12]] });
    eq('tabel trim: di antara baris, tepat, dan di luar', [pilihTrim(tabel, 1500, 0.5), pilihTrim(tabel, 2000, 1), pilihTrim(tabel, 999, 1), pilihTrim(tabel, 1500, 1.1), pilihTrim(tabel, NaN, 1)],
      [{ kolom: [[0, 0], [1, -11]], dari: 1000, sampai: 2000 }, { kolom: [[1, -12]], dari: 2000, sampai: 2000 }, { luar: 'tinggi' }, { luar: 'trim' }, { luar: 'tinggi' }]);
  }
  {
    const tb = infoTabel(2006); // baris 2.000 mm, berikutnya 2.010 mm, sisa 6 mm
    eq('baris yang ditunjuk tinggi cairan', [barisKolom(tb), barisKolom(null)], [{ v1: 2000, v2: 2010, vFraksi: 6 }, {}]);
    const lama = (c, x = tb) => kolomBarisLama(c, x).map((y) => [y.k, y.lama, y.kini, y.tangki]);
    eq('angka dari baris lain ditandai', [
      lama({ metode: 'interpolasi', v1: '100000', v2: '100500', baris: { v1: 1990, v2: 2010 } }), lama({ metode: 'interpolasi', v1: '', v2: '100500', baris: { v1: 1990, v2: 2010 } }), lama({ metode: 'interpolasi', v1: '1', v2: '2' }),
      lama({ metode: 'fraksi', v1: '1', vFraksi: '2', baris: { v1: 2000, vFraksi: 5 } }), lama({ metode: 'fraksi', v1: '1', vFraksi: '2', baris: { v1: 2010, vFraksi: 5 } }, infoTabel(2000)),
      lama({ metode: 'interpolasi', v1: '1', v2: '', tangkiId: 'x', baris: { v1: 2000, tangki: { v1: { nomor: 'T1' } } } }, null)],
    [[['v1', 1990, 2000, '']], [], [], [['vFraksi', 5, 6, '']], [['v1', 2010, 2000, '']], [['v1', 2000, undefined, 'T1']]]);
    eq('baris yang dicatat dari sounding', [
      barisDariSounding(tb, 'interpolasi', 100000, 100500, 300), barisDariSounding(tb, 'fraksi', 100000, 100500, 300), barisDariSounding(infoTabel(2000), 'fraksi', 1, 2, 3), barisDariSounding(infoTabel(2000.5), 'fraksi', 1, 2, 3),
      barisDariSounding(tb, 'interpolasi', 0, NaN, 1), barisDariSounding(null, 'fraksi', 1, 2, 3), barisDariSounding(tb, 'interpolasi', 1, 2, 3, { v1: 1990, v2: 2010 }), barisDariSounding(tb, 'interpolasi', 1, 2, 3, { tangki: { v2: { nomor: 'T1' } } })],
    [{ cm: { 200: 100000, 201: 100500 }, fraksi: {} }, { cm: { 200: 100000 }, fraksi: { 6: 300 } }, { cm: { 200: 1 }, fraksi: {} }, { cm: { 200: 1 }, fraksi: {} }, { cm: {}, fraksi: {} }, { cm: {}, fraksi: {} }, { cm: { 201: 2 }, fraksi: {} }, { cm: { 200: 1 }, fraksi: {} }]);
    eq('tabel tangki: baris lama tidak ditimpa', [pelajari({ id: 'a', tabel: '200:1' }, { cm: { 200: 9, 201: 2 }, fraksi: { 6: 300 } }), pelajari({ tabel: '200:1', fraksi: '6:3' }, { cm: { 200: 9 }, fraksi: { 6: 9 } })], [{ id: 'a', tabel: '200:1;201:2', fraksi: '6:300' }, null]);
    const banyak = Array.from({ length: 60 }, (_, n) => `${n}:${n * 10}`); // lebih dari 50 tabel: ingatannya dikosongkan, isinya tetap benar
    eq('tabel tangki: banyak tabel sekaligus tidak tertukar', [...banyak, ...banyak].filter((t, n) => bacaTabel(t).get(n % 60) !== (n % 60) * 10 || bacaTabel(t).size !== 1), []);
  }

  // ------------------------------------------------------------ Rincian Pembulatan: tahap dan angkanya sama dengan hasil
  {
    const tahap = (html) => [...html.matchAll(/<b>([^<]*)<\/b><\/div>\s*<div class="rb-aturan">/g)].map((m) => m[1]);
    const rinci = (x, opts = o, lab = null) => { const i = { ...d, ...x }; return htmlRincianBulat(i, hitung(i, opts), opts, lab); };
    const memuat = (html, ...x) => x.filter((y) => !html.includes(y));
    const semua = rinci({ tinggi: [13000, 13001], ullageAcuan: 15000, airBebas: 500, vcf: 0.9835, bsw: 0.5, udara: true });
    eq('rincian: tahap minyak, ullage, dan air bebas', tahap(semua), ['Tinggi cairan rata-rata', 'Suhu cairan', 'Tinggi terkoreksi', 'Baris tabel yang dibaca', 'Volume app (dari tabel)', 'Volume tanpa air bebas', 'Faktor koreksi tangki', 'Volume observasi', 'Volume dalam KL', 'Volume 15 °C', 'Volume bersih 15 °C', 'Massa', 'Berat dalam KGM']);
    const satu = rinci({ tinggi: [13000], ullageAcuan: 15000, airBebas: 500, vcf: 0.9835, bsw: 0.5, udara: true });
    eq('rincian: angka minyak, ullage, dan air bebas', memuat(satu, 'tinggi acuan − ullage', '100.000,000 − 500 = 99.500 L', '99.500,000 × 1,00024 = 99.523,88 L', '97,882 KL', '97,393 × 0,8489', '82.677 KGM'), []);
    eq('rincian: tangki kapal tanpa faktor muai', [tahap(rinci({ objek: 'kapal', koreksiTrim: -12, tinggi: [2012] })).includes('Faktor koreksi tangki'), memuat(rinci({ objek: 'kapal', koreksiTrim: -12, tinggi: [2012] }), '2.012 + (-12) = 2.000 mm'), memuat(rinci({ objek: 'kapal' }), '2.000 + (0) = 2.000 mm')], [false, [], []]);
    eq('rincian: fraksi', memuat(rinci(f6(300)), 'V tabel kalibrasi + V tabel fraksi', '100.000 + 300 = 100.300 L'), []);
    // 0,92 − 0,00068 × (35 − 15) = 0,9064
    eq('rincian: density dari lab', memuat(rinci({}, o, { rho: 0.92, suhu: 15, koef: 0.00068 }), 'Density pada suhu cairan', '0,92 − 0,00068 × (35,0 − 15) = 0,9064 MT/KL'), []);
    eq('rincian: faktor yang tidak dibulatkan', memuat(rinci({}, { desTinggi: 1, desSuhu: 0, desFaktor: null }), 'Tidak dibulatkan', '1,0002436'), []);
    eq('rincian: data belum ada', [htmlRincianBulat({}, { }, o).includes('Isi data lapangan'), htmlRincianDraft(k, {}, { sarat: null }).includes('Isi LBP')], [true, true]);
    eq('rincian: angka kosong, minus, dan sangat kecil', [angkaMentah(NaN, 2), angkaMentah(-1234.5, 1), angkaMentah(0.00000012, 3)], ['–', '-1.234,5', '0,0000001…']);
    // angka haluan 2 m di belakang FP, buritan 8 m di depan AP: 8 − 2 × 2 ÷ 190 = 7,9789 dan 10 + 8 × 2 ÷ 190 = 10,0842
    const geser = { ...kapal, jarakH: 2, jarakB: 8 };
    eq('rincian draft: koreksi letak angka', memuat(htmlRincianDraft(k, geser, hitungKondisi(k, geser)), '(8 + 8) ÷ 2 − 2 × 2 ÷ 190', '(10 + 10) ÷ 2 + 8 × 2 ÷ 190', '7,9789 m', '10,0842 m'), []);
    eq('rincian: dua bacaan', memuat(rinci({ tinggi: [2000, 2001], v2: 100500 }), 'jumlah dua bacaan ÷ 2', '(2.000 + 2.001) ÷ 2 = 2.000,5 mm'), []);
    const pelat = { ...kapal, lunas: 20 }; // (8 + 10 + 6 × 9) ÷ 8 = 9 m; pelat 20 mm
    eq('rincian draft: tebal pelat dasar', [memuat(htmlRincianDraft(k, pelat, hitungKondisi(k, pelat)), 'Draft moulded', '9,0000 − 20 ÷ 1.000 = 8,98 m'), htmlRincianDraft(k, kapal, hitungKondisi(k, kapal)).includes('Draft moulded')], [[], false]);
    const kotak = { ...kapal, bobot: 4 }; const kt = { ...k, tengahKi: 9.3, tengahKa: 9.3 }; // (8 + 10 + 4 × 9,3) ÷ 6 = 9,2
    eq('rincian draft: tongkang kotak', memuat(htmlRincianDraft(kt, kotak, hitungKondisi(kt, kotak)), '(8,0000 + 10,0000 + 4 × 9,3000) ÷ 6 = 9,2 m', 'Untuk tongkang yang lebarnya sama'), []);
  }

  // ------------------------------------------------------------ angka 0, pembulatan bawaan, dan angka di dalam pesan
  eq('nol: isian 0 diterima', [h({ tinggi: [0], suhu: [0], v1: 0, v2: 0, airBebas: 0 }), h({ tinggi: [15000], ullageAcuan: 15000, v1: 0, v2: 500 }), h({ tinggi: [6], metode: 'fraksi', v1: 0, vFraksi: 0 })].map((r) => [r.ok, r.massaMT]), [[true, 0], [true, 0], [true, 0]]);
  eq('suhu minus diterima setelah dipastikan', [{ suhu: [-33] }, { suhu: [-33], suhuMinus: true }, { suhu: [-201], suhuMinus: true }].map((x) => h(x).ok), [false, true, false]);
  eq('minus kecil tetap ditolak', [{ tinggi: [-0.5] }, { suhu: [-0.5] }, { tinggiMeja: -0.5 }, { suhuKalibrasi: -0.5 }, { v1: -0.5 }, { v2: -0.5 }, { airBebas: -0.5 }].map((x) => h(x).ok), Array(7).fill(false));
  {
    const r = hitung({ ...d, tinggi: [2000, 2000, 2001], suhu: [35, 35.1, 35.1] }); // tanpa pilihan: 1 mm, 0,1 °C, faktor tidak dibulatkan
    eq('pembulatan bawaan', [r.tinggiRata, r.tinggiTerkoreksiM, r.suhuRata, r.faktorKoreksi === 1 + (35.1 - 28) * 0.0000348], [2000, 2, 35.1, true]);
    eq('baris tabel berikutnya', infoTabel(2006), { h: 2006, cmMm: 2000, cmM: 2, nextCmMm: 2010, nextCmM: 2.01, sisaMm: 6 });
  }
  const pesan = (x) => { const r = h(x); return [...r.err, ...r.warn]; };
  eq('pesan sounding menyebut angka yang benar', [{ tinggi: [2000, 2004.5] }, { suhu: [30, 35.5] }, { v2: 100249 }, f6(149), { v1: 100500, v2: 100000 }, { v1: -1 }, { v2: -1, v1: 0 }].map((x) => pesan(x).join(' ').match(/\d[\d.,]*( mm| °C| L| m)/g)),
    [['4,5 mm', '3 mm'], ['5,5 °C', '5 °C'], ['249 L', '550 L'], ['330 L'], ['2,01 m', '2,00 m'], ['2,00 m'], ['2,01 m', '2,01 m', '2,00 m']]);
  eq('kisaran wajar: kasar, tidak memuat angka yang dipersoalkan, tidak nol atau minus', [[41000, 48000, 35000], [901, 1001, 1032], [0.18, 0.22, 5], [2.7, 3.3, 9], [4.875, 5.125, 5.128, [0.1, 0.01]], [4.88, 5.12, 5.12, [0.1, 0.01]], [-0.02, 0.22, 0.23, [0.1, 0.01]], [9.7725, 10.2275, 10.8, [0.1, 0.01]]].map((x) => teksKisaran(...x)),
    ['41.000 sampai 48.000', '900 sampai 1.000', '0,18 sampai 0,22', '2,7 sampai 3,3', '4,87 sampai 5,12', '4,88 sampai 5,11', '0,00 sampai 0,22', '9,7 sampai 10,3']);
  /** Catatan pertama yang memuat teks itu, utuh. */
  const bunyi = (t, x, kp = {}) => { const r = hitungKondisi({ ...k, ...x }, { ...kapal, ...kp }); return [...r.tolak, ...r.warn].map((y) => y.p).find((y) => y.includes(t))?.match(/\d[\d.,]*(?= |$)/g); };
  eq('pesan draft menyebut perkiraan yang benar', [bunyi('tidak cocok dengan LBP', { tpc: 20.4 }), bunyi('terlalu kecil', { disp: 20249 }), bunyi('terlalu besar untuk draft', { disp: 50401 }), bunyi('kiri dan kanan berbeda', dua('haluan', 8, 11.4)), bunyi('dari AP tidak cocok', { lcf: 30 }, { lcfAp: 70 }), bunyi('lebih ringan', {}, { lightship: 39709 })?.[0], bunyi('di bawah berat', { disp: 39199 }, { lightship: 40000 })],
    [['20,4', '200', '37', '123'], ['20.249', '9,00', '36.900', '43.200'], ['50.401', '9,00', '36.900', '43.200'], ['3,40'], ['70', '200', '100'], '38.914', ['39.199', '40.000']]); // 410 × 0,09 dan 0,3; 45.000 × 0,82 dan 0,96

  // ------------------------------------------------------------ kapal kecil: batasnya berhenti di angka tetap
  const kecil = { lbp: 60 };
  eq('kapal kecil: beda kiri kanan 30 cm', nada('warn', 2, 'Selisih draft kiri dan kanan besar', [dua('tengah', 9, 9.29), kecil], [dua('tengah', 9, 9.31), kecil]), [false, true]);
  eq('kapal kecil: lengkungan 12 dan 25 cm', [...nada('warn', 2, 'melengkung', [dua('tengah', 9.119), kecil], [dua('tengah', 9.121), kecil]), ...nada('tolak', 2, 'menyimpang', [dua('tengah', 9.249), kecil], [dua('tengah', 9.251), kecil])], [false, true, false, true]);
  // bersih 971 dan 969 MT terhadap lightship 1.000
  eq('kapal kecil: konstanta minus 30 MT', nada('tolak', 4, 'lebih ringan', [{ ballast: 38943.341 }, { lightship: 1000 }], [{ ballast: 38945.341 }, { lightship: 1000 }]), [false, true]);
  eq('kapal kecil: konstanta besar 500 MT', [8560.683, 8560.682].map((ballast) => hitungDraft({ arah: 'muat', kapal: { ...kapal, lightship: 1000 }, awal: { ...kosong, ballast }, akhir: k }).warn.length), [0, 1]);
  eq('draft: salah ketik yang dalam tidak memunculkan catatan lain di langkah itu', hitungKondisi({ ...k, ...dua('buritan', 25.1) }, kapal).tolak.filter((x) => x.l === 2).length, 1);
  eq('batas draft: LCF yang tampak dari AP', nada('tolak', 3, 'sepertinya diukur dari garis AP', [{ lcf: 60.1 }], [{ lcf: 139.9 }], [{ lcf: 140.1 }]), [true, true, false]);
  const puntir = (a, b) => { const r = patah({ ...k, ...dua('haluan', 8, 8 + a), ...dua('tengah', 9, 9 - b) }); return [r.length, r.kuat]; };
  eq('batas draft: lambung terpuntir 2 cm, pasti salah mulai 5 cm', [puntir(0.02, 0.02), puntir(0.02, 0.019), puntir(0.05, 0.05), puntir(0.05, 0.049), puntir(0.05, -0.05)], [[2, false], [0, false], [2, true], [2, false], [0, false]]);
  eq('dua survei: berat sama tidak dianggap muatan', pasang('muat', k, k).ok, false);
  const naikCm = (cm) => pasang('muat', { ...k, ...dua('haluan', 8 - cm / 100), ...dua('tengah', 9 - cm / 100), ...dua('buritan', 10 - cm / 100) }, k).tolak.length;
  eq('dua survei: draft yang berubah sampai 30 cm tidak dibandingkan', [naikCm(29), naikCm(31)], [0, 1]);

  // ------------------------------------------------------------ tabel hidrostatik dengan jarak baris yang tidak sama
  {
    const { baris: b } = bacaTabelKapal('4 16000 48 430 -4\n4,5 18500 48,5 434 -3,8\n6 26000 50 452 -3');
    // 5 m = sepertiga dari 4,5 ke 6; MTC 5,5 m = 446 dan 4,5 m = 434
    eq('tabel kapal: jarak baris tidak sama', interpolasiTabel(b, 5), { disp: 21000, tpc: 49, lcf: -3.533, dmtc: 12 });
    // TPC 50 di jarak 100 cm: longgar 5% + 0,01 = 47,49 sampai 52,51 MT tiap cm
    const naik = (x) => tidakCocokTpc([{ s: 4, disp: 16000, tpc: 49 }, { s: 5, disp: 16000 + x, tpc: 51 }]);
    eq('batas tabel kapal: cocok dengan TPC', [4750, 4748, 5250.5, 5252].map((x) => naik(x).length), [0, 1, 0, 1]);
    eq('tabel kapal: bunyi peringatannya', naik(5252), ['Draft 4 ke 5 m: displacement naik 52,5 MT tiap cm, padahal TPC-nya 49 dan 51']);
    eq('tabel kapal: empat peringatan masih ditulis semua', tidakCocokTpc(Array.from({ length: 5 }, (_, i) => ({ s: 4 + i, disp: 16000 + i * 9000, tpc: 48 }))).length, 4);
    const awal = (x) => galat(`${x}\n26 1 1 1 1`).startsWith('Tabel baris 2');
    eq('batas tabel kapal: angka yang wajar', [awal('25 20 0,5 0,5 0'), awal('25,1 20 1 1 0'), awal('25 19,9 1 1 0'), awal('0,5 20 1 1 0'), awal('0 20 1 1 0'), awal('4 20 1 0 0')], [true, false, false, true, false, false]);
    eq('tabel kapal: baris kembar ditolak', [galat('4 100 1 1 0\n4 200 1 1 0'), galat('4 100 1 1 0\n5 100 1 1 0')].map((x) => x.includes('makin besar')), [true, true]);
  }
  eq('ombak: tengah dari dua rata-rata', rataOmbak({ atas: [6.1, 6.14], bawah: [5.92, 5.9, 5.94] }).draft, 6.02);
  eq('ombak: salah satu kosong', [rataOmbak({ atas: [6], bawah: [] }).draft, rataOmbak(null).draft], [NaN, NaN]);
  eq('jumlah tangki per kolom', jumlahTangki([{ kolom: 'ballast', mt: 10.1 }, { kolom: 'ballast', mt: 20.2 }, { kolom: 'ballast', mt: NaN }, { kolom: '', mt: 5 }, { kolom: 'lain', mt: 1 }]), { ballast: 30.3, lain: 1 });

  // ------------------------------------------------------------ batas tabel tempelan
  eq('batas tabel trim: trim 10 m, koreksi 3.000 mm, tinggi 0', [trim('0 10\n0 1 3000\n110 1 2'), trim('0 1\n-1 1 2\n110 1 2').includes('tidak wajar'), trim('Trim\n0 1\n100 1 2\n110 1').slice(0, 13)], ['', true, 'Tabel baris 4']);
  eq('tabel trim: koreksi dalam mm dan m', ['mm', 'm'].map((u) => bacaTabelTrim('0 1\n100 0 1\n110 0 2', 'cm', u).tabel.baris.map((x) => x[2])), [[1, 2], [1000, 2000]]);
  eq('tabel trim: urut tinggi walau koreksinya terbalik', bacaTabelTrim('0 1\n120 1 2\n100 3 4\n110 2 3').tabel.baris.map((x) => x[0]), [1000, 1100, 1200]);
  eq('tempel: volume 0 diterima', peta(bacaTempel('0 0\n1 50').baris), [[0, 0], [1, 50]]);
  eq('tempel: 40 ke atas bukan meter', [tebakSatuan('39,5 1\n39 2'), tebakSatuan('40,5 1\n39 2'), tebakSatuan('10 1\n11 2')], ['m', 'cm', 'cm']);
  eq('tempel: yang pemisah ribuannya meragukan', [bacaTempel('100 5.000').ribuan, bacaTempel('100 5000').ribuan, bacaTempel('100;"5,000"').ribuan, bacaTempel('100;5,000').ribuan], ['5.000', '', '5,000', '']);
  eq('tabel tangki: sisa 1 mm dan volume 1 L ikut dicatat', barisDariSounding(infoTabel(2001), 'fraksi', 1, 0, 1), { cm: { 200: 1 }, fraksi: { 1: 1 } });

  // ------------------------------------------------------------ rencana pengambilan contoh (PER-24/BC/2024 huruf C dan D)
  const rc = (x) => rencanaContoh({ tinggi: 12546, lab: 1000, arsip: 1000, ...x });
  const pokok = (r) => [r.titik.map((t) => [t.kali, t.dalam]), r.n, r.per, r.total];
  eq('contoh: homogen, 5 pengambilan', pokok(rc()), [[[1, 1255], [3, 6273], [1, 11291]], 5, 400, 2000]);
  eq('contoh: volume dibulatkan ke atas ke 10 mL', [pokok(rc({ lab: 251, arsip: 0 })).slice(1), pokok(rc({ lab: 250, arsip: 0 })).slice(1)], [[5, 60, 300], [5, 50, 250]]);
  const tak = rc({ homogen: false }); // 0, 300, ..., 12.300: 42 kali; 2.000 / 42 = 47,6
  eq('contoh: tidak homogen dari permukaan', [tak.n, tak.titik[0].dalam, tak.titik[1].dalam, tak.titik.at(-1).dalam, tak.per, tak.total], [42, 0, 300, 12300, 50, 2100]);
  const lain = rc({ homogen: false, kelompok: 'lain' }); // dari dasar: titik teratas 12.300 mm dari dasar, titik terakhir di dasar
  eq('contoh: cairan lain diukur dari dasar', [lain.n, lain.titik[0].dalam, lain.titik[1].dalam, lain.titik.at(-1).dalam], [42, 246, 546, 12546]);
  eq('contoh: batas jarak 30 cm', [299, 300, 301].map((tinggi) => rc({ tinggi, homogen: false }).n), [1, 2, 2]);
  eq('contoh: tangki kosong', [0, -5, NaN].map((tinggi) => rc({ tinggi })), [null, null, null]);
  eq('contoh: baca mL', ['1.000', '1,000', '1000', ' 1 000 ', '250', '0', '', '-5', 'x', '1.00', '1.0000', '250,5'].map(bacaMl), [1000, 1000, 1000, 1000, 250, 0, NaN, NaN, NaN, 100, 10000, NaN]);
  const w = (wadahLab, lab, segelLab = '', waktu = '2026-12-24T09:40') => ({ wadahLab, lab, segelLab, waktu });
  eq('contoh: jumlah untuk BA', [
    jumlahContohDari([w('1 botol', 1000, 'A1')]),
    jumlahContohDari([w('2 botol', 1000)]),
    jumlahContohDari([w('1 botol', 1000, 'A1'), w('1 botol', 1000, 'A2')]),
    jumlahContohDari([w('1 botol', 500, 'a1 '), w('1 botol', 500, 'A1')]),
    jumlahContohDari([w('1 botol', 1000), w('1 jeriken', 5000)]),
    jumlahContohDari([w('botol kaca', 250)]),
    ...['250 ml botol', '1 botol (250 ml)', '2 botol @ 500 ml', '1 liter jeriken', '2 lodong', '3'].map((x) => jumlahContohDari([w(x, 600)])),
    jumlahContohDari([w('1 botol', 1000, '', ''), null, undefined]),
  ], ['1 botol @ 1.000 ml', '2 botol @ 500 ml', '2 botol @ 1.000 ml', '1 botol @ 1.000 ml', '1 botol @ 1.000 ml dan 1 jeriken @ 5.000 ml', '1 botol kaca @ 250 ml',
    '1 botol @ 600 ml', '1 botol @ 600 ml', '2 botol @ 300 ml', '1 jeriken @ 600 ml', '2 lodong @ 300 ml', '3 wadah @ 200 ml', '']);
}
