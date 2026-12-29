// Pembuat soal Paket Lengkap (Panduan › Latihan): satu kasus dikerjakan dari awal sampai akhir, isian demi isian.
// Hanya data dan rumus; tampilannya di paket.js. Angkanya diundi dari benih, jadi benih yang sama selalu memberi soal yang sama.
// Rumusnya sama dengan Kalkulator (calc.js, draft.js); tests/index.html mencocokkan keduanya.
// Semua teks ditulis tiga bahasa di sini: [Indonesia, Inggris, Mandarin]. {id|tulisan} = istilah yang bisa diketuk.
import { bacaDariAtas } from './angka-draft.js';
import { fmt, round } from './util.js';
import { APUNG_UDARA } from './calc.js';

/** Naikkan bila pembuat soal berubah: soal yang tersimpan setengah jalan dari versi lama dibuang. */
export const VERSI_PAKET = 2;
const T = (id, en, zh) => [id, en, zh];
const n0 = (v) => fmt(v, 0);
const pas = (v, d = 3) => fmt(v, d, true); // tanpa nol di belakang
const mnus = (v, d = 3) => (v < 0 ? `(${pas(v, d)})` : pas(v, d)); // angka minus di tengah rumus

export function undian(benih) {
  let a = benih >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const antara = (x, y) => x + Math.floor(r() * (y - x + 1));
  const des = (x, y, d) => round(antara(Math.round(x * 10 ** d), Math.round(y * 10 ** d)) / 10 ** d, d);
  const pilih = (l) => l[antara(0, l.length - 1)];
  const kocok = (l) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = antara(0, i); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  return { r, antara, des, pilih, kocok };
}

// ------------------------------------------------------------------ bagian soal
/**
 * Isian angka. f(v) menghitung jawabannya dari jawaban-jawaban sebelumnya (v), sehingga di Ujian jawaban yang memakai angka
 * keliru dari langkah sebelumnya tetap bisa dikenali. cara(v) = rumus dengan angkanya, untuk pembahasan.
 * o: tol = selisih yang masih dianggap benar, minta = desimal yang diminta, minus = bisa bernilai minus, diam = tidak ditanyakan, hanya di pembahasan (sembunyi: tidak di pembahasan juga).
 */
const angka = (id, l, sat, des, f, cara, o = {}) => ({ jenis: 'angka', id, l, sat, des, tol: des ? 10 ** -des : 0, ...o, f: (v) => round(f(v), des), cara });
const diam = (x) => ({ ...x, diam: true });
/** Pilihan: yang pertama benar; urutannya diacak saat dibuat. */
const pilihan = (u, id, l, pil, sebab) => { const urut = u.kocok(pil.map((_, i) => i)); return { jenis: 'pilih', id, l, pil: urut.map((i) => pil[i]), benar: urut.indexOf(0), sebab }; };
const urutan = (u, id, l, langkah) => { let acak = u.kocok(langkah.map((_, i) => i)); if (acak.every((x, i) => x === i)) acak = acak.reverse(); return { jenis: 'urut', id, l, langkah, acak }; };

function penyusun() {
  const tahap = []; const v = {};
  return { tahap, v, tambah(t) { t.isi = t.isi.filter(Boolean); t.data = (t.data || []).filter(Boolean); for (const f of t.isi) v[f.id] = f.jenis === 'angka' ? f.f(v) : f.jenis === 'pilih' ? f.benar : f.langkah.map((_, i) => i); tahap.push(t); } };
}
const tx = (x, b) => (Array.isArray(x) ? x[b] : x);
/** Kutipan tabel. kolom = [[nama, satuan]], baris = [[teks…]] atau null untuk baris yang dilewati. */
const tabel = (judul, kolom, baris, ket) => (b) => `<figure class="il"><div class="tabel-geser"><table class="il-tabel"><caption>${judul[b]}</caption><thead><tr>${kolom.map(([n, s]) => `<th>${tx(n, b)}${s ? `<small>${tx(s, b)}</small>` : ''}</th>`).join('')}</tr></thead>
  <tbody>${baris.map((r) => (r ? `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>` : `<tr class="lewat"><td>⋮</td>${'<td></td>'.repeat(kolom.length - 1)}</tr>`)).join('')}</tbody></table></div>${ket ? `<figcaption>${ket[b]}</figcaption>` : ''}</figure>`;

const persenDokumen = (u, awalan, jml, kunciJml, sat) => { // isian penutup: bandingkan dengan dokumen
  const dok = round(jml * (1 + (u.r() < 0.5 ? -1 : 1) * u.antara(6, 40) / 10000), 0);
  const lebih = jml > dok;
  return { dok, isi: [
    angka(`${awalan}sel`, T('Selisih dengan dokumen (tanpa minus)', 'Difference from the document (without minus)', '与单证的差额（不带负号）'), sat, sat === 'KGM' ? 0 : 3, (v) => Math.abs(kunciJml(v) - dok), (v) => `| ${pas(kunciJml(v))} − ${n0(dok)} |`, { tol: sat === 'KGM' ? 20 : 3, minta: 0 }),
    angka(`${awalan}pct`, T('Persen selisih terhadap dokumen', 'Difference as a percentage of the document', '差额占单证数量的百分比'), '%', 2, (v) => (v[`${awalan}sel`] / dok) * 100, (v) => `${pas(v[`${awalan}sel`])} ÷ ${n0(dok)} × 100`, { tol: 0.011 }),
    pilihan(u, `${awalan}arah`, T('Hasil ukur dibanding dokumen', 'Measured result compared with the document', '测量结果与单证相比'), lebih ? [T('Lebih banyak', 'More', '偏多'), T('Lebih sedikit', 'Less', '偏少')] : [T('Lebih sedikit', 'Less', '偏少'), T('Lebih banyak', 'More', '偏多')],
      T('Bandingkan jumlah hasil ukur dengan jumlah di dokumen, satuannya harus sama.', 'Compare the measured quantity with the document quantity in the same unit.', '用相同单位比较测量数量与单证数量。')),
  ] };
};

// ================================================================== SOUNDING
const MUAI = 0.0000348;
/** r15 = density pada 15 °C, koef = turunnya density tiap 1 °C, suhu = rentang suhu cairan. */
const BARANG = {
  cpo: { n: T('CPO', 'CPO', '毛棕榈油（CPO）'), r15: 0.914, koef: 0.00068, suhu: [48, 55] },
  olein: { n: T('RBD palm olein', 'RBD palm olein', '精炼棕榈液油'), r15: 0.918, koef: 0.00068, suhu: [31, 38] },
  stearin: { n: T('RBD palm stearin', 'RBD palm stearin', '精炼棕榈硬脂'), r15: 0.911, koef: 0.00068, suhu: [58, 65] },
  pfad: { n: T('PFAD', 'PFAD', '棕榈脂肪酸馏出物（PFAD）'), r15: 0.906, koef: 0.00068, suhu: [58, 66] },
  cpko: { n: T('CPKO', 'CPKO', '毛棕榈仁油（CPKO）'), r15: 0.923, koef: 0.00068, suhu: [40, 47] },
  uco: { n: T('Minyak jelantah (UCO)', 'Used cooking oil (UCO)', '废食用油（UCO）'), r15: 0.921, koef: 0.00068, suhu: [31, 36] },
  gliserin: { n: T('Gliserin', 'Glycerine', '甘油'), r15: 1.262, koef: 0.0006, suhu: [32, 40] },
  solar: { n: T('Solar', 'Diesel oil', '柴油'), r15: 0.845, koef: 0.0007, suhu: [29, 34] },
  mentah: { n: T('Minyak mentah', 'Crude oil', '原油'), r15: 0.86, koef: 0.0007, suhu: [30, 37] },
  metanol: { n: T('Metanol', 'Methanol', '甲醇'), r15: 0.796, koef: 0.00094, suhu: [28, 33] },
};
const H = {
  tinggi: T('Tinggi', 'Level', '液位'), volume: T('Volume', 'Volume', '体积'), kapasitas: T('Kapasitas', 'Capacity', '容量'),
};
/** Pilihan tiap kasus: barang, bentuk (tegak, rebah, kapal), ukur (pita, ullage, tabelUllage), metode (interpolasi, fraksi, cincin), density (cairan, lab, 15), arah (keluar, masuk). pib = dokumennya PIB (bawaan: masuk ke tangki darat). list = kapal juga miring ke samping; pipa = pipa kosong di awal, penuh di akhir. atap = tangki beratap apung: 'belum' atau 'sudah' (tabelnya sudah memuat koreksi atap pada density acuan). tabel = [kolom tinggi, satuan, kolom volume, satuan]. */
export const KASUS_SOUNDING = [
  { id: 'sdasar', lvl: 1, n: T('Tangki silinder tegak', 'Vertical cylindrical tank', '立式圆筒罐'), k: T('CPO, tabel per cm, interpolasi', 'CPO, table per cm, interpolation', '毛棕榈油，每厘米罐容表，插值'),
    c: T('CPO di tangki timbun akan dipompa ke kapal untuk diekspor. Ukur tangkinya sebelum dan sesudah dipompa, lalu hitung jumlah barangnya.', 'CPO in a shore tank is about to be pumped to a ship for export. Gauge the tank before and after pumping, then calculate the quantity.', '岸罐中的毛棕榈油即将泵送上船出口。请在泵送前后各检尺一次，然后计算货物数量。'),
    barang: 'cpo', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: 'cairan', arah: 'keluar', tabel: [H.tinggi, 'm', H.volume, 'L'] },
  { id: 'sfraksi', lvl: 1, n: T('Tabel fraksi', 'Fraction table', '小数表'), k: T('Olein, volume per mm, density laboratorium', 'Olein, volume per mm, laboratory density', '棕榈液油，每毫米体积，实验室密度'),
    c: T('Tabel kalibrasi tangki ini punya lampiran volume per milimeter. Density yang ada berasal dari laboratorium, jadi suhunya berbeda dengan suhu cairan.', 'The calibration table of this tank has an annex with the volume per millimetre. The density comes from the laboratory, so its temperature differs from the liquid temperature.', '本罐的罐容表附有每毫米体积表。密度来自实验室，因此其温度与液体温度不同。'),
    barang: 'olein', bentuk: 'tegak', ukur: 'pita', metode: 'fraksi', density: 'lab', arah: 'keluar', tabel: [H.tinggi, 'm', H.volume, 'L'] },
  { id: 'sulang', lvl: 1, n: T('Bacaan harus diulang', 'Readings must be repeated', '读数须重测'), k: T('CPKO masuk ke tangki, bacaan pertama tidak layak', 'CPKO received into the tank, first readings not usable', '毛棕榈仁油入罐，首次读数不可用'),
    c: T('CPKO dibongkar dari kapal ke tangki timbun. Tangkinya diukur sebelum dan sesudah diisi. Periksa dulu apakah bacaannya layak dipakai.', 'CPKO is discharged from a ship into a shore tank. The tank is gauged before and after filling. First check whether the readings are usable.', '毛棕榈仁油从船上卸入岸罐。装罐前后各检尺一次。请先检查读数是否可用。'),
    barang: 'cpko', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: 'lab', arah: 'masuk', ulang: true, tabel: ['Dip', 'cm', H.volume, 'L'] },
  { id: 'smeja', lvl: 2, n: T('Tabel mulai dari meja ukur', 'Table starts at the datum plate', '罐容表从基准板起算'), k: T('Olein, tinggi meja tidak ditambahkan', 'Olein, datum plate height not added', '棕榈液油，不加基准板高度'),
    c: T('Olein dipompa dari tangki darat ke kapal. Dokumen tangki mencantumkan tinggi meja ukur, tetapi angka 0 di tabel kalibrasinya sudah dimulai dari meja ukur.', 'Olein is pumped from a shore tank to a ship. The tank document states the datum plate height, but 0 in its calibration table already starts at the datum plate.', '棕榈液油从岸罐泵送到船上。储罐文件载有基准板高度，但其罐容表的 0 已从基准板起算。'),
    barang: 'olein', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: 'cairan', arah: 'keluar', nolMeja: true, tabel: [H.tinggi, 'cm', H.volume, 'L'] },
  { id: 'sullage', lvl: 2, n: T('Diukur dari atas (ullage)', 'Measured from the top (ullage)', '从上方测量（空高）'), k: T('PFAD, tabelnya memakai innage dan KL', 'PFAD, table in innage and KL', '棕榈脂肪酸馏出物，罐容表用实高和 KL'),
    c: T('PFAD di tangki ini diukur ruang kosongnya. Tabel kalibrasinya memakai istilah innage, yaitu tinggi cairan dari dasar tangki, dan volumenya dalam KL.', 'The empty space above the PFAD in this tank is measured. The calibration table uses the term innage, which is the liquid level from the tank bottom, with volumes in KL.', '本罐测量的是棕榈脂肪酸馏出物上方的空高。罐容表使用“innage”（实高，即从罐底起的液位），体积单位为 KL。'),
    barang: 'pfad', bentuk: 'tegak', ukur: 'ullage', metode: 'interpolasi', density: 'cairan', arah: 'keluar', tabel: ['Innage', 'm', 'Capacity', 'KL'] },
  { id: 'stabelullage', lvl: 2, n: T('Tabel berisi ullage', 'Table listed by ullage', '按空高编制的罐容表'), k: T('Olein, volumenya makin kecil ke bawah', 'Olein, volumes get smaller downwards', '棕榈液油，体积向下递减'),
    c: T('Tabel tangki ini langsung memuat ullage, bukan tinggi cairan. Makin besar ullage, makin sedikit isinya, jadi angka volumenya mengecil ke bawah.', 'The table of this tank lists ullage directly instead of the liquid level. The larger the ullage, the smaller the contents, so the volumes decrease downwards.', '本罐的罐容表直接按空高编制，而非液位。空高越大，罐内液体越少，因此体积数字向下递减。'),
    barang: 'olein', bentuk: 'tegak', ukur: 'tabelUllage', metode: 'interpolasi', density: 'lab', arah: 'keluar', tabel: ['Ullage', 'cm', 'Contents', 'KL'] },
  { id: 'scincin', lvl: 2, n: T('Fraksi per cincin tangki', 'Fractions per tank course', '按罐圈分的小数表'), k: T('Stearin, pilih kolom cincin yang tepat', 'Stearin, choose the right course column', '棕榈硬脂，选择正确的罐圈列'),
    c: T('Dinding tangki tersusun dari beberapa cincin pelat (course). Tabel fraksinya berbeda di tiap cincin, jadi pilih kolom sesuai tinggi cairannya.', 'The tank wall is built from several plate rings (courses). The fraction table differs for each course, so choose the column that matches the liquid level.', '罐壁由多圈钢板（course）组成。每圈的小数表不同，因此须按液位选择对应的列。'),
    barang: 'stearin', bentuk: 'tegak', ukur: 'pita', metode: 'cincin', density: 'cairan', arah: 'keluar', tabel: ['Level', 'cm', 'Volume', 'L'] },
  { id: 'sair', lvl: 2, n: T('Ada air di dasar tangki', 'Water at the tank bottom', '罐底有游离水'), k: T('Minyak jelantah, dikurangi air bebas', 'Used cooking oil, free water deducted', '废食用油，扣除游离水'),
    c: T('Pasta air di bandul berubah warna, artinya ada air bebas di dasar tangki. Air itu bukan barang, jadi volumenya harus dikurangkan.', 'The water finding paste on the bob changed colour, so there is free water at the tank bottom. That water is not part of the goods, so its volume must be deducted.', '尺锤上的试水膏变色，说明罐底有游离水。水不属于货物，因此须扣除其体积。'),
    barang: 'uco', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: 'lab', arah: 'keluar', air: true, tabel: [H.tinggi, 'mm', H.volume, 'L'] },
  { id: 'srebah', lvl: 2, n: T('Tangki silinder rebah', 'Horizontal cylindrical tank', '卧式圆筒罐'), k: T('Gliserin, density di atas 1', 'Glycerine, density above 1', '甘油，密度大于 1'),
    c: T('Tangki kecil ini terbaring. Isi setiap sentimeternya tidak sama: sedikit di dasar, banyak di tengah. Karena itu volumenya selalu diambil dari tabel.', 'This small tank lies on its side. Each centimetre holds a different volume: little at the bottom, much in the middle. That is why the volume is always taken from the table.', '这个小罐是横卧的。每厘米的体积不同：底部少，中部多。因此体积必须从罐容表中读取。'),
    barang: 'gliserin', bentuk: 'rebah', ukur: 'pita', metode: 'interpolasi', density: 'cairan', arah: 'keluar', tabel: ['Dip', 'cm', 'Contents', 'L'] },
  { id: 'spipa', lvl: 2, n: T('Pipa kosong lalu penuh', 'Line empty, then full', '管线先空后满'), k: T('Olein, isi pipa belum sampai di kapal', 'Olein, the line content has not reached the ship', '棕榈液油，管内液体尚未到船'),
    c: T('Olein dipompa ke kapal lewat pipa yang panjang. Pipanya kosong saat sounding awal, tetapi masih penuh saat sounding akhir. Hitung berapa yang benar-benar sudah dimuat ke kapal.', 'Olein is pumped to a ship through a long line. The line was empty at the opening sounding but is still full at the closing sounding. Calculate how much has really been loaded onto the ship.', '棕榈液油经长管线泵送上船。期初检尺时管线为空，期末检尺时管线仍满。请计算实际已装船的数量。'),
    barang: 'olein', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: 'cairan', arah: 'keluar', pipa: true, tabel: ['Dip', 'cm', H.volume, 'L'] },
  { id: 'satap', lvl: 2, n: T('Tangki beratap apung', 'Floating roof tank', '浮顶罐'), k: T('Metanol, dikurangi volume yang didesak atap', 'Methanol, volume displaced by the roof deducted', '甲醇，扣除浮顶排开的体积'),
    c: T('Metanol impor dibongkar ke tangki yang atapnya mengapung di atas cairan. Atap itu mendesak cairan seberat dirinya, jadi volume di tabel lebih besar dari isi sebenarnya. Tabel tangki ini belum memuat koreksinya.', 'Imported methanol is discharged into a tank whose roof floats on the liquid. The roof displaces liquid equal to its own weight, so the table volume is larger than the real contents. The table of this tank does not include the correction yet.', '进口甲醇卸入浮顶罐，罐顶浮在液面上。浮顶排开与自身重量相等的液体，因此表中体积大于实际存量。该罐的罐容表尚未包含此修正。'),
    barang: 'metanol', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: 'cairan', arah: 'masuk', atap: 'belum', tabel: [H.tinggi, 'cm', H.volume, 'L'] },
  { id: 'skapal', lvl: 3, n: T('Tangki kapal dengan trim', 'Ship tank with trim', '有纵倾的船舱'), k: T('Olein, koreksi trim, tabel dalam m³', 'Olein, trim correction, table in m³', '棕榈液油，纵倾修正，表用 m³'),
    c: T('Olein dimuat ke tangki kapal. Kapal sedang tidak rata, jadi bacaan pipa ukurnya dikoreksi dulu dengan tabel trim. Tangki kapal tidak memakai koreksi muai dinding.', 'Olein is loaded into a ship tank. The ship is not level, so the sounding pipe reading is first corrected with the trim table. Ship tanks have no wall expansion correction.', '棕榈液油装入船舱。船舶不平，因此须先用纵倾表修正测深管读数。船舱不做罐壁膨胀修正。'),
    barang: 'olein', bentuk: 'kapal', ukur: 'pita', metode: 'interpolasi', density: 'lab', arah: 'masuk', tabel: ['Sounding', 'm', 'Volume', 'm³'] },
  { id: 'sminyak', lvl: 3, n: T('Minyak bumi: VCF dan BSW', 'Petroleum: VCF and BSW', '石油：VCF 与 BSW'), k: T('Solar masuk ke tangki, massa di udara', 'Diesel received into the tank, mass in air', '柴油入罐，空气中质量'),
    c: T('Solar impor dibongkar ke tangki timbun. Volumenya diubah ke suhu 15 °C dengan VCF, dikurangi air dan endapan (BSW), lalu beratnya dihitung di udara.', 'Imported diesel is discharged into a shore tank. The volume is converted to 15 °C with the VCF, water and sediment (BSW) are deducted, then the mass in air is calculated.', '进口柴油卸入岸罐。用 VCF 将体积换算到 15 °C，扣除水和沉淀物（BSW），再计算空气中的质量。'),
    barang: 'solar', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: '15', arah: 'masuk', tabel: ['Dip', 'mm', 'T.O.V.', 'L'] },
  { id: 'smentah', lvl: 3, n: T('Minyak mentah berair', 'Crude oil with water', '含水原油'), k: T('Air bebas, VCF 54A, dan BSW sekaligus', 'Free water, VCF 54A and BSW together', '同时处理游离水、VCF 54A 和 BSW'),
    c: T('Minyak mentah impor dibongkar ke tangki timbun beratap tetap. Airnya ada dua: air bebas di dasar tangki yang diukur dengan pasta air, dan air yang tercampur di dalam minyak (BSW) dari hasil laboratorium. Keduanya bukan barang.', 'Imported crude oil is discharged into a fixed roof shore tank. There are two kinds of water: free water at the tank bottom, measured with water finding paste, and water mixed in the oil (BSW) from the laboratory result. Neither is part of the goods.', '进口原油卸入固定顶岸罐。水有两种：罐底的游离水，用试水膏测量；混在油中的水（BSW），由实验室测定。两者都不属于货物。'),
    barang: 'mentah', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: '15', arah: 'masuk', air: true, tabel: ['Dip', 'cm', 'T.O.V.', 'L'] },
  { id: 'satapacuan', lvl: 3, n: T('Atap apung, tabel sudah dikoreksi', 'Floating roof, table already corrected', '浮顶罐，罐容表已修正'), k: T('Minyak mentah, hanya selisihnya yang dihitung', 'Crude oil, only the difference is calculated', '原油，只计算差额'),
    c: T('Minyak mentah akan diekspor dari tangki beratap apung. Pembuat tabelnya sudah mengurangkan berat atap, tetapi memakai density acuan yang lain dari density cairan Anda. Yang masih perlu dihitung hanya selisihnya.', 'Crude oil will be exported from a floating roof tank. The table maker has already deducted the roof weight, but at a reference density that differs from the density of your liquid. Only the difference still needs to be calculated.', '原油将从浮顶罐出口。编表时已扣除浮顶重量，但所用的参考密度与您的液体密度不同。只需再计算差额。'),
    barang: 'mentah', bentuk: 'tegak', ukur: 'pita', metode: 'interpolasi', density: '15', arah: 'keluar', atap: 'sudah', tabel: ['Dip', 'cm', 'T.O.V.', 'L'] },
  { id: 'stanker', lvl: 3, n: T('Kapal tanker, trim dan miring', 'Tanker with trim and list', '有纵倾和横倾的油船'), k: T('Solar, ullage dikoreksi dua kali, tabel dalam m³', 'Diesel, ullage corrected twice, table in m³', '柴油，空高修正两次，表用 m³'),
    c: T('Solar impor dibongkar dari tangki kapal tanker. Yang diukur ruang kosongnya (ullage). Kapal lebih dalam di buritan dan juga miring ke kanan, jadi bacaannya dikoreksi dengan dua tabel sebelum volumenya dicari.', 'Imported diesel is discharged from a tanker. The empty space (ullage) is measured. The ship is deeper at the stern and also lists to starboard, so the reading is corrected with two tables before the volume is looked up.', '进口柴油从油船舱卸下。测量的是空高（ullage）。船尾较深且向右舷倾斜，因此须先用两张表修正读数，再查体积。'),
    barang: 'solar', bentuk: 'kapal', ukur: 'tabelUllage', metode: 'interpolasi', density: '15', arah: 'keluar', list: true, pib: true, tabel: ['Ullage', 'm', 'Volume', 'm³'] },
  { id: 'sdua', lvl: 3, n: T('Barang dari dua tangki', 'Goods from two tanks', '来自两个储罐的货物'), k: T('CPO, hasil dua tangki dijumlahkan', 'CPO, two tanks added together', '毛棕榈油，两罐相加'),
    c: T('Satu pengiriman CPO diambil dari dua tangki. Anda mengukur tangki pertama, rekan Anda mengukur tangki kedua. Hasil keduanya dijumlahkan.', 'One CPO shipment is taken from two tanks. You gauge the first tank, your colleague gauges the second. The two results are added together.', '一批毛棕榈油取自两个储罐。您测量第一罐，同事测量第二罐，两者结果相加。'),
    barang: 'cpo', bentuk: 'tegak', ukur: 'pita', metode: 'fraksi', density: 'lab', arah: 'keluar', dua: true, tabel: [H.tinggi, 'cm', H.kapasitas, 'KL'] },
];

const L = { // nama isian yang dipakai di sounding awal dan akhir
  rata: T('Tinggi cairan rata-rata', 'Average liquid level', '平均液位'), rataUll: T('Ullage rata-rata', 'Average ullage', '平均空高'),
  cair: T('Tinggi cairan dari meja ukur', 'Liquid level from the datum plate', '从基准板起的液位'), kt: T('Koreksi trim dari tabel', 'Trim correction from the table', '表中的纵倾修正'),
  kh: T('Koreksi list dari tabel', 'List correction from the table', '表中的横倾修正'), korUll: T('Ullage terkoreksi', 'Corrected ullage', '修正后空高'),
  kor: T('Tinggi terkoreksi', 'Corrected height', '修正后高度'), suhu: T('Suhu cairan rata-rata', 'Average liquid temperature', '液体平均温度'), fak: T('Faktor koreksi tangki', 'Tank correction factor', '储罐修正系数'),
  baris: T('Baris cm di tabel (V1)', 'cm row in the table (V1)', '表中的 cm 行（V1）'), barisUll: T('Baris ullage sebelum bacaan (V1)', 'Ullage row just before the reading (V1)', '读数之前的空高行（V1）'),
  sisa: T('Sisa milimeter', 'Remaining millimetres', '剩余毫米'), v1: T('Volume V1 di tabel', 'Volume V1 in the table', '表中体积 V1'), v2: T('Volume V2 di baris berikutnya', 'Volume V2 in the next row', '下一行体积 V2'),
  cin: T('Cincin ke berapa?', 'Which course?', '第几圈？'), vf: T('Volume fraksi untuk sisa mm', 'Fraction volume for the remaining mm', '剩余毫米的小数体积'), vapp: T('V app dalam liter', 'V app in litres', 'V app（升）'),
  tair: T('Tinggi air terkoreksi', 'Corrected water level', '修正后水位'), vair: T('Volume air bebas', 'Free water volume', '游离水体积'), vnet: T('Volume tanpa air bebas', 'Volume without free water', '扣除游离水后的体积'),
  vdin: T('Volume sebelum koreksi atap', 'Volume before roof correction', '浮顶修正前体积'), vdes: T('Volume yang didesak atap', 'Volume displaced by the roof', '浮顶排开的体积'), vac: T('Yang sudah dikurangkan di tabel', 'Already deducted in the table', '表中已扣除的体积'), vat: T('Koreksi atap apung', 'Floating roof correction', '浮顶修正'),
  vobs: T('V obs', 'V obs', 'V obs'), kl: T('Volume dalam KL', 'Volume in KL', '体积（KL）'), vcf: T('VCF dari tabel', 'VCF from the table', '表中的 VCF'), v15: T('Volume pada 15 °C', 'Volume at 15 °C', '15 °C 体积'),
  vn: T('Volume bersih 15 °C (tanpa BSW)', 'Net volume at 15 °C (without BSW)', '15 °C 净体积（扣除 BSW）'), rho: T('Density pada suhu cairan', 'Density at the liquid temperature', '液体温度下的密度'), rhoU: T('Density di udara', 'Density in air', '空气中密度'),
  mt: T('Berat', 'Weight', '重量'), kgm: T('Berat dalam KGM', 'Weight in KGM', '重量（KGM）'),
};
const NM = {
  awal: T('Sounding awal', 'Opening sounding', '期初检尺'), akhir: T('Sounding akhir', 'Closing sounding', '期末检尺'),
  simplo: ['Simplo', 'Duplo', 'Triplo'], atas: T('Suhu atas / tengah / bawah', 'Temperature top / middle / bottom', '温度 上 / 中 / 下'),
  meja: T('Tinggi meja ukur', 'Datum plate height', '基准板高度'), nol: T('Titik nol tabel', 'Table zero point', '罐容表零点'), acuan: T('Tinggi acuan', 'Reference height', '基准高度'), sk: T('Suhu kalibrasi', 'Calibration temperature', '标定温度'), muai: T('Koefisien muai', 'Expansion coefficient', '膨胀系数'),
  rho: T('Density cairan', 'Liquid density', '液体密度'), koef: T('Penurunan density tiap 1 °C', 'Density drop per 1 °C', '每升高 1 °C 密度下降'), trim: T('Trim kapal', 'Ship trim', '船舶纵倾'), list: T('Kemiringan (list) ke kanan', 'List to starboard', '向右舷横倾'),
  atap: T('Berat atap apung', 'Floating roof weight', '浮顶重量'), atapTabel: T('Koreksi atap di tabel', 'Roof correction in the table', '表中的浮顶修正'), atapAcuan: T('Density acuan atap', 'Roof reference density', '浮顶参考密度'), zona: T('Zona kritis', 'Critical zone', '临界区'),
};
const perCm = (d) => (Math.PI / 4) * d * d * 10; // liter per cm, silinder tegak bergaris tengah d meter
const OFSET = [[0, 1, -1], [1, 0, -1], [0, 0, 1], [1, 1, 0], [2, 0, 1], [0, -1, 0]]; // tiga bacaan dalam rentang 2 mm

/** VCF minyak bumi (rumus di balik tabel ASTM 54A untuk minyak mentah, 54B untuk solar): rho dalam kg/m³ pada 15 °C. */
const vcf54 = (rho, t, mentah) => { const a = mentah ? 613.9723 / (rho * rho) : 186.9696 / (rho * rho) + 0.4862 / rho; const x = a * (t - 15); return round(Math.exp(-x * (1 + 0.8 * x)), 4); };

function buatSounding(k, u) {
  const p = penyusun(); const B = BARANG[k.barang]; const kapal = k.bentuk === 'kapal'; const tUll = k.ukur === 'tabelUllage'; const minyak = k.density === '15'; const mentah = k.barang === 'mentah';
  const [kolT, satT, kolV, satV] = k.tabel; const konv = satV === 'L' ? 1 : 1000; const desV = satV === 'L' ? 0 : satV === 'KL' ? 3 : 1;
  const tulisT = (cm) => (satT === 'm' ? fmt(cm / 100, 2) : n0(satT === 'mm' ? cm * 10 : cm)); const nilaiT = (cm) => (satT === 'm' ? round(cm / 100, 2) : satT === 'mm' ? cm * 10 : cm);
  // bentuk tangki → volume (satuan tabel) pada tinggi cm
  const d = k.atap ? u.antara(24, 38) : u.antara(13, 26); const isi = perCm(d); const cincin = u.pilih([160, 180, 200]); const luas = u.antara(150, 260);
  const D = u.antara(26, 32) * 10; const P = u.antara(8, 13); // tangki rebah: garis tengah cm, panjang m
  const perCin = (c) => isi * (1 + 0.0012 * c); // cincin atas berpelat lebih tipis, jadi sedikit lebih lega
  const liter = (cm) => {
    if (kapal) return luas * 10 * cm;
    if (k.bentuk === 'rebah') { const R = D / 200; const h = Math.min(cm, D) / 100; return 1000 * P * (R * R * Math.acos((R - h) / R) - (R - h) * Math.sqrt(Math.max(0, 2 * R * h - h * h))); }
    if (k.metode !== 'cincin') return isi * cm;
    let s = 0; for (let c = 0; c * cincin < cm; c++) s += perCin(c) * Math.min(cincin, cm - c * cincin); return s;
  };
  const acuan = u.antara(1420, 1560) * 10; // mm, dari meja ukur (dari dasar tangki pada tabel ullage)
  const vol = (cm) => round(liter(tUll ? acuan / 10 - cm : cm) / konv, desV);
  const tinggiCm = k.bentuk === 'rebah' ? [u.antara(Math.round(D * 0.6), Math.round(D * 0.85)), u.antara(Math.round(D * 0.08), Math.round(D * 0.2))] : k.atap ? [u.antara(800, 1200), u.antara(290, 420)] : [u.antara(700, 1200), u.antara(60, 260)]; // atap apung: selalu di atas zona kritis
  if (k.arah === 'masuk') tinggiCm.reverse();
  const meja = k.bentuk === 'rebah' ? u.antara(1, 4) * 5 : u.antara(3, 20) * 10; const sk = u.antara(28, 40);
  const tambah = k.nolMeja ? 0 : meja; // tabel yang titik nolnya meja ukur: tinggi meja tidak ditambahkan
  const nol = k.nolMeja ? T('Meja ukur', 'Datum plate', '基准板') : T('Dasar tangki', 'Tank bottom', '罐底');
  const lab = u.pilih([20, 25, 30]); const rhoLab = round(B.r15 + u.antara(-20, 20) / 10000 - B.koef * (lab - 15), 4);
  const rho15 = B.r15; const bsw = mentah ? u.des(0.2, 0.8, 2) : u.des(0.05, 0.4, 2); const list = k.list ? u.pilih([0.5, 1, 1.5]) : 0; const trim = u.pilih([1, 1.5, 2]);
  const cmAir = u.antara(24, 38); // baris tabel tempat batas air bebas
  // atap apung: 80–130 kg tiap m² luas tangki; density acuan bisa di atas atau di bawah density cairan, jadi koreksinya bisa plus atau minus
  const atap = k.atap && { kg: Math.round((Math.PI / 4) * d * d * u.antara(80, 130) / 100) * 100, acuan: k.atap === 'sudah' ? u.pilih([0.8, 0.815, 0.875, 0.89]) : null, zona: u.antara(15, 18) * 100 };

  /** Data satu kali sounding di tinggi cm. */
  const ukur = (cm) => {
    const sisa = u.antara(1, 9); const t = cm * 10 + sisa;
    const kt = !kapal ? 0 : tUll ? u.antara(12, 48) : -u.antara(12, 48); const kh = k.list ? u.pilih([-1, 1]) * u.antara(5, 18) : 0; // lubang ukur di belakang: cairan di sana lebih tinggi, jadi ullage-nya ditambah
    let rata = tUll ? acuan - t - kt - kh : kapal ? t - kt : t - tambah;
    const o = {};
    if (k.ukur === 'ullage') rata = acuan - rata;
    const of = u.pilih(OFSET); const geser = Math.round((of[0] + of[1] + of[2]) / 3);
    o.tinggi = of.map((x) => rata - geser + x); o.kt = kt; o.kh = kh;
    o.cm = tUll ? Math.floor((acuan - t) / 10) : cm; // baris yang dibaca di tabel
    const s = minyak ? u.antara(B.suhu[0] * 2, B.suhu[1] * 2) / 2 : u.des(B.suhu[0], B.suhu[1], 1);
    o.suhu = minyak ? [round(s + 0.1, 1), s, round(s - 0.1, 1)] : [s, round(s - u.antara(0, 9) / 10, 1), round(s - u.antara(5, 18) / 10, 1)];
    const sr = (o.suhu[0] + o.suhu[1] + o.suhu[2]) / 3;
    o.rho = round(B.r15 - B.koef * (sr - 15) + u.antara(-9, 9) / 10000, 4);
    // baris di sekitar bacaan; urutannya digeser agar letak jawabannya tidak selalu sama
    const mulai = o.cm - u.antara(1, 2); o.brs = Array.from({ length: 5 }, (_, i) => mulai + i);
    return o;
  };
  const A = ukur(tinggiCm[0]); const Z = ukur(tinggiCm[1]);
  const peta = (o, cm) => (o.brs.includes(cm) ? vol(cm) : NaN);
  const fraksiMm = (mm, c = 0) => round(((k.metode === 'cincin' ? perCin(c) : isi) / 10) * mm / konv, desV);

  // ---------------------------------------------------------------- isian; x = 'a' (awal) atau 'b' (akhir)
  const F = (x, o, bacaan) => {
    const w = (n) => `${x}_${n}`; const V = (v, n) => v[w(n)];
    const cmDari = (v) => Math.floor(round(V(v, 'kor') / 10, 6));
    return {
      rata: angka(w('rata'), k.ukur === 'pita' ? L.rata : L.rataUll, 'mm', 0, (v) => { const t = bacaan(v); return (t[0] + t[1] + t[2]) / 3; }, (v) => { const t = bacaan(v); return `(${t.map(n0).join(' + ')}) ÷ 3`; }),
      cair: k.ukur === 'ullage' && angka(w('cair'), L.cair, 'mm', 0, (v) => acuan - V(v, 'rata'), (v) => `${n0(acuan)} − ${n0(V(v, 'rata'))}`),
      kt: kapal && angka(w('kt'), L.kt, 'mm', 0, () => o.kt, () => `Trim ${fmt(trim, 1)} m →`, { minus: true, dariTabel: true }),
      kh: k.list && angka(w('kh'), L.kh, 'mm', 0, () => o.kh, () => `List ${fmt(list, 1)}° →`, { minus: true, dariTabel: true }),
      kor: tUll && !kapal ? { ...diam(angka(w('kor'), L.rataUll, 'mm', 0, (v) => V(v, 'rata'), (v) => n0(V(v, 'rata')))), sembunyi: true }
        : angka(w('kor'), tUll ? L.korUll : L.kor, 'mm', 0, (v) => (kapal ? V(v, 'rata') + V(v, 'kt') + (k.list ? V(v, 'kh') : 0) : V(v, k.ukur === 'ullage' ? 'cair' : 'rata') + tambah), (v) => (kapal ? `${n0(V(v, 'rata'))} + ${mnus(V(v, 'kt'), 0)}${k.list ? ` + ${mnus(V(v, 'kh'), 0)}` : ''}` : `${n0(V(v, k.ukur === 'ullage' ? 'cair' : 'rata'))} + ${tambah}`)),
      suhu: angka(w('suhu'), L.suhu, '°C', 1, () => (o.suhu[0] + o.suhu[1] + o.suhu[2]) / 3, () => `(${o.suhu.map((s) => fmt(s, 1)).join(' + ')}) ÷ 3`, { tol: 0 }),
      fak: !kapal && angka(w('fak'), L.fak, '', 5, (v) => 1 + (V(v, 'suhu') - sk) * MUAI, (v) => `1 + (${fmt(V(v, 'suhu'), 1)} − ${sk}) × 0,0000348`, { tol: 0.00001 }),
      baris: angka(w('baris'), tUll ? L.barisUll : L.baris, satT, satT === 'm' ? 2 : 0, (v) => nilaiT(cmDari(v)), (v) => `${n0(V(v, 'kor'))} mm →`, { tol: 0 }),
      sisa: angka(w('sisa'), L.sisa, 'mm', 0, (v) => V(v, 'kor') - cmDari(v) * 10, (v) => `${n0(V(v, 'kor'))} − ${n0(cmDari(v) * 10)}`),
      v1: angka(w('v1'), L.v1, satV, desV, (v) => peta(o, cmDari(v)), (v) => `${tulisT(cmDari(v))} ${satT} →`, { tol: 0, dariTabel: true }),
      v2: k.metode === 'interpolasi' && angka(w('v2'), L.v2, satV, desV, (v) => peta(o, cmDari(v) + 1), (v) => `${tulisT(cmDari(v) + 1)} ${satT} →`, { tol: 0, dariTabel: true }),
      cin: k.metode === 'cincin' && angka(w('cin'), L.cin, '', 0, (v) => Math.floor(V(v, 'kor') / 10 / cincin) + 1, (v) => `${fmt(V(v, 'kor') / 10, 1)} cm ÷ ${cincin} cm →`),
      vf: k.metode !== 'interpolasi' && angka(w('vf'), L.vf, satV, desV, (v) => fraksiMm(V(v, 'sisa'), k.metode === 'cincin' ? V(v, 'cin') - 1 : 0), (v) => `${n0(V(v, 'sisa'))} mm →`, { tol: 0, dariTabel: true }),
      vapp: angka(w('vapp'), L.vapp, 'L', 1, (v) => (k.metode === 'interpolasi' ? V(v, 'v1') + (V(v, 'sisa') / 10) * (V(v, 'v2') - V(v, 'v1')) : V(v, 'v1') + V(v, 'vf')) * konv,
        (v) => { const s = (n) => fmt(V(v, n), desV); const r = k.metode === 'interpolasi' ? `${s('v1')} + (${n0(V(v, 'sisa'))} ÷ 10) × (${s('v2')} − ${s('v1')})` : `${s('v1')} + ${s('vf')}`; return konv === 1 ? r : `[${r}] × 1.000`; }, { tol: 1, minta: 0 }),
      vobs: !kapal && (atap ? angka(w('vobs'), L.vobs, 'L', 3, (v) => V(v, 'vdin') - V(v, atap.acuan ? 'vat' : 'vdes'), (v) => `${pas(V(v, 'vdin'))} − ${mnus(V(v, atap.acuan ? 'vat' : 'vdes'))}`, { tol: 3, minta: 0 })
        : angka(w('vobs'), L.vobs, 'L', 3, (v) => V(v, k.air ? 'vnet' : 'vapp') * V(v, 'fak'), (v) => `${pas(V(v, k.air ? 'vnet' : 'vapp'), 1)} × ${fmt(V(v, 'fak'), 5)}`, { tol: 1.2, minta: 0 })),
      vdin: atap && angka(w('vdin'), L.vdin, 'L', 3, (v) => V(v, 'vapp') * V(v, 'fak'), (v) => `${pas(V(v, 'vapp'), 1)} × ${fmt(V(v, 'fak'), 5)}`, { tol: 1.2, minta: 0 }),
      vdes: atap && angka(w('vdes'), L.vdes, 'L', 3, (v) => atap.kg / (minyak ? rho15 * V(v, 'vcf') : o.rho), (v) => `${n0(atap.kg)} ÷ ${minyak ? `(${fmt(rho15, 3)} × ${fmt(V(v, 'vcf'), 4)})` : fmt(o.rho, 4)}`, { tol: 1.2, minta: 0 }),
      vac: atap?.acuan && angka(w('vac'), L.vac, 'L', 3, () => atap.kg / atap.acuan, () => `${n0(atap.kg)} ÷ ${fmt(atap.acuan, 3)}`, { tol: 1.2, minta: 0 }),
      vat: atap?.acuan && angka(w('vat'), L.vat, 'L', 3, (v) => V(v, 'vdes') - V(v, 'vac'), (v) => `${pas(V(v, 'vdes'))} − ${pas(V(v, 'vac'))}`, { tol: 2.2, minta: 0, minus: true }),
      kl: angka(w('kl'), L.kl, 'KL', 3, (v) => V(v, kapal ? 'vapp' : 'vobs') / 1000, (v) => `${pas(V(v, kapal ? 'vapp' : 'vobs'))} ÷ 1.000`, { tol: atap ? 0.003 : 0.0015 }),
      vcf: minyak && angka(w('vcf'), L.vcf, '', 4, (v) => vcf54(rho15 * 1000, V(v, 'suhu'), mentah), (v) => `${fmt(V(v, 'suhu'), 1)} °C, ${fmt(rho15, 3)} →`, { tol: 0, dariTabel: true }),
      v15: minyak && angka(w('v15'), L.v15, 'KL', 3, (v) => V(v, 'kl') * V(v, 'vcf'), (v) => `${fmt(V(v, 'kl'), 3)} × ${fmt(V(v, 'vcf'), 4)}`, { tol: 0.003 }),
      vn: minyak && angka(w('vn'), L.vn, 'KL', 3, (v) => V(v, 'v15') * (1 - bsw / 100), (v) => `${fmt(V(v, 'v15'), 3)} × (1 − ${pas(bsw, 2)} ÷ 100)`, { tol: 0.003 }),
      rhoU: minyak && angka(w('rhoU'), L.rhoU, 'MT/KL', 4, () => rho15 - APUNG_UDARA, () => `${fmt(rho15, 3)} − ${pas(APUNG_UDARA, 4)}`, { tol: 0 }),
      rho: k.density === 'lab' && angka(w('rho'), L.rho, 'MT/KL', 4, (v) => rhoLab - B.koef * (V(v, 'suhu') - lab), (v) => `${fmt(rhoLab, 4)} − ${pas(B.koef, 5)} × (${fmt(V(v, 'suhu'), 1)} − ${lab})`, { tol: 0.0001 }),
      mt: angka(w('mt'), L.mt, 'MT', 3, (v) => (minyak ? V(v, 'vn') * V(v, 'rhoU') : V(v, 'kl') * (k.density === 'lab' ? V(v, 'rho') : o.rho)), (v) => (minyak ? `${fmt(V(v, 'vn'), 3)} × ${fmt(V(v, 'rhoU'), 4)}` : `${fmt(V(v, 'kl'), 3)} × ${fmt(k.density === 'lab' ? V(v, 'rho') : o.rho, 4)}`), { tol: 0.006 }),
      kgm: angka(w('kgm'), L.kgm, 'KGM', 0, (v) => V(v, 'mt') * 1000, (v) => `${fmt(V(v, 'mt'), 3)} × 1.000`, { tol: 6 }),
    };
  };
  const gambarTabel = (o, ket) => {
    const cm = tabel(T('Kutipan tabel kalibrasi', 'Extract of the calibration table', '罐容表摘录'), [[kolT, satT], [kolV, satV]], [null, ...o.brs.map((c) => [tulisT(c), fmt(vol(c), desV)]), null], ket);
    if (k.metode === 'interpolasi') return cm;
    const cins = [0, 1, 2, 3].map((c) => c + Math.max(0, Math.min(Math.floor(o.cm / cincin) - (o.cm % 3), Math.ceil(1300 / cincin) - 4))); // empat cincin saja, agar muat di HP; letak yang benar berganti-ganti
    const fr = k.metode === 'fraksi' ? tabel(T('Tabel fraksi', 'Fraction table', '小数表'), [[T('Sisa', 'Remaining', '剩余'), 'mm'], [kolV, satV]], Array.from({ length: 9 }, (_, i) => [i + 1, fmt(fraksiMm(i + 1), desV)]))
      : tabel(T(`Tabel fraksi per cincin (course), dalam liter. Tinggi satu cincin ${cincin} cm.`, `Fraction table per course, in litres. Each course is ${cincin} cm high.`, `按罐圈（course）分的小数表，单位升。每圈高 ${cincin} cm。`),
        [['mm', ''], ...cins.map((c) => [`C${c + 1}`, `${c * cincin}–${(c + 1) * cincin}`])], Array.from({ length: 9 }, (_, i) => [i + 1, ...cins.map((c) => n0(fraksiMm(i + 1, c)))]));
    return (b) => (k.metode === 'fraksi' ? `<div class="il-dua">${cm(b)}${fr(b)}</div>` : cm(b) + fr(b));
  };
  const gambarTrim = (o) => { // koreksi tabel kapal: baris sounding, kolom trim; kolom trim kapal ini berisi koreksinya
    const baris = (kol, kini, nilai) => [-100, 0, 100].map((g) => [fmt((Math.round((o.tinggi[0]) / 1000) * 1000 + g * 10) / 1000, 2), ...kol.map((t) => n0(t === kini ? nilai : Math.round((nilai * t) / kini)))]);
    const nama = tUll ? 'Ullage' : 'Sounding';
    const tl = k.list && tabel(T('Koreksi list (mm), kapal miring ke kanan', 'List correction (mm), ship listing to starboard', '横倾修正（mm），向右舷倾斜'), [[nama, 'm'], ...['0,5°', '1,0°', '1,5°', '2,0°'].map((x) => [x, ''])], baris([0.5, 1, 1.5, 2], list, o.kh));
    const tt = tabel(T('Koreksi trim (mm), trim ke buritan', 'Trim correction (mm), trim by the stern', '纵倾修正（mm），尾倾'), [[nama, 'm'], ...['0,5 m', '1,0 m', '1,5 m', '2,0 m', '2,5 m'].map((x) => [x, ''])], baris([0.5, 1, 1.5, 2, 2.5], trim, o.kt),
      T('Di soal ini koreksinya sama di semua baris.', 'In this question the correction is the same in every row.', '本题中各行的修正值相同。'));
    return (b) => tt(b) + (tl ? tl(b) : '');
  };
  const gambarVcf = (o) => { const s = o.suhu[1]; const mulai = s - 0.5 * u.antara(1, 3);
    const no = mentah ? '54A' : '54B'; const kol = [-5, 0, 5].map((x) => Math.round(rho15 * 1000) + x);
    return tabel(T(`Kutipan tabel VCF, gaya ASTM ${no}`, `Extract of a VCF table, ASTM ${no} style`, `VCF 表摘录（ASTM ${no} 格式）`), [[T('Suhu', 'Temp.', '温度'), '°C'], ...kol.map((r) => r / 1000).map((r) => [fmt(r, 3), 'kg/L'])], Array.from({ length: 5 }, (_, i) => { const t = round(mulai + i * 0.5, 1); return [fmt(t, 1), ...kol.map((r) => fmt(vcf54(r, t, mentah), 4))]; })); };
  const dSuhu = (o) => [NM.atas, `${o.suhu.map((s) => fmt(s, 1)).join(' / ')} °C`];
  const dRho = (o) => (k.density === 'cairan' ? [[NM.rho, `${fmt(o.rho, 4)} MT/KL`]] : k.density === 'lab' ? [[T('Density laboratorium', 'Laboratory density', '实验室密度'), `${fmt(rhoLab, 4)} (${lab} °C)`], [NM.koef, pas(B.koef, 5)]] : [[T('Density 15 °C', 'Density at 15 °C', '15 °C 密度'), `${fmt(rho15, 3)} MT/KL`]]);

  // ---------------------------------------------------------------- tahap 1-9: sounding awal, langkah demi langkah
  p.tambah({ j: T('Urutan kerja', 'Order of work', '工作顺序'), cerita: k.c, isi: [urutan(u, 'urut', T('Ketuk langkahnya sesuai urutan', 'Tap the steps in order', '按顺序点按步骤'), [
    T('Siapkan alat dan tabel kalibrasi tangki itu', 'Prepare the tools and the calibration table of that tank', '准备工具和该罐的罐容表'),
    T('Pastikan pompa mati dan cairan diam', 'Make sure the pump is off and the liquid is still', '确认泵已停且液面静止'),
    T('Ukur tinggi dan suhu cairan', 'Measure the liquid level and temperature', '测量液位和温度'),
    T('Baca volume di tabel kalibrasi', 'Read the volume in the calibration table', '在罐容表中读取体积'),
    T('Kalikan volume dengan density', 'Multiply the volume by the density', '体积乘以密度'),
    T('Bandingkan sounding awal dan akhir', 'Compare the opening and closing soundings', '比较期初与期末检尺')])],
  bantu: T('Mulai dari persiapan, lalu pengukuran, lalu hitungan.', 'Start with preparation, then measuring, then calculating.', '先准备，再测量，然后计算。') });

  const ulang = !!k.ulang || (k.ukur === 'pita' && u.r() < 0.2);
  const a0 = A.tinggi; let coba = a0; // bacaan pertama; bila tidak layak, diganti bacaan ulang
  if (ulang) { const x = u.antara(5, 9); coba = u.pilih([[a0[0], a0[0] + 1, a0[0] + x], [a0[0], a0[0] + x, a0[0] + 1], [a0[0] + x, a0[0], a0[0] + 2]]); }
  const layak = pilihan(u, 'a_layak', T('Apa yang dilakukan dengan tiga bacaan ini?', 'What do you do with these three readings?', '如何处理这三次读数？'),
    ulang ? [T('Ukur ulang', 'Measure again', '重新测量'), T('Langsung dirata-rata', 'Average them straight away', '直接取平均'), T('Pakai yang terbesar', 'Use the largest one', '取最大值')]
      : [T('Langsung dirata-rata', 'Average them straight away', '直接取平均'), T('Ukur ulang', 'Measure again', '重新测量'), T('Pakai yang terbesar', 'Use the largest one', '取最大值')],
    T('Selisih tiga bacaan paling banyak 3 mm. Lebih dari itu, ukur ulang ({triplo|simplo, duplo, triplo}).', 'Three readings may differ by 3 mm at most. Beyond that, measure again ({triplo|simplo, duplo, triplo}).', '三次读数最多相差 3 mm，超过则重新测量（{triplo|三次读数}）。'));
  const pita = k.ukur === 'pita';
  if (pita) {
    p.tambah({ j: T('Baca pita ukur', 'Read the sounding tape', '读取量油尺'), pita: coba[2], data: [[NM.simplo[0], `${n0(coba[0])} mm`], [NM.simplo[1], `${n0(coba[1])} mm`]],
      isi: [angka('a_t3', T('Bacaan ketiga (triplo) pada gambar', 'Third reading (triplo) in the picture', '图中第三次读数（triplo）'), 'mm', 0, () => coba[2], () => `${n0(coba[2] - (coba[2] % 10))} + ${coba[2] % 10}`, { tol: 1 })],
      bantu: T('Angka pada pita dalam milimeter, satu garis kecil 1 mm. Cari angka terdekat di bawah batas basah, lalu tambah jumlah garis kecil di atasnya. Contoh: angka 8.430 dan 6 garis kecil berarti 8.436 mm.', 'The figures on the tape are in millimetres; one small tick is 1 mm. Find the nearest figure below the wet line, then add the small ticks above it. Example: figure 8.430 and 6 small ticks mean 8.436 mm.', '尺上数字的单位为毫米，一小格为 1 mm。先找湿痕线下方最近的数字，再加上其上方的小格数。例如：数字 8.430 加 6 小格即 8.436 mm。') });
  }
  const bacaCoba = (v) => (pita ? [coba[0], coba[1], v.a_t3] : coba);
  p.tambah({ j: T('Periksa bacaan', 'Check the readings', '检查读数'), pakai: pita ? ['a_t3'] : [], data: coba.slice(0, pita ? 2 : 3).map((x, i) => [NM.simplo[i], `${n0(x)} mm`]),
    isi: [angka('a_beda', T('Selisih terbesar ketiga bacaan', 'Largest difference between the three readings', '三次读数的最大差值'), 'mm', 0, (v) => Math.max(...bacaCoba(v)) - Math.min(...bacaCoba(v)), (v) => `${n0(Math.max(...bacaCoba(v)))} − ${n0(Math.min(...bacaCoba(v)))}`, { tol: 1 }), layak],
    bantu: T('Kurangkan bacaan terkecil dari yang terbesar. Batasnya 3 mm.', 'Subtract the smallest reading from the largest. The limit is 3 mm.', '用最大读数减去最小读数。限值为 3 mm。') });

  const fa = F('a', A, ulang || !pita ? () => a0 : bacaCoba);
  p.tambah({ j: T('Tinggi cairan', 'Liquid level', '液位'), pakai: ulang || !pita ? [] : ['a_t3'],
    data: [...(ulang || !pita ? a0 : coba.slice(0, 2)).map((x, i) => [ulang ? T(`${NM.simplo[i]} (diukur ulang)`, `${NM.simplo[i]} (measured again)`, `${NM.simplo[i]}（重测）`) : NM.simplo[i], `${n0(x)} mm`]),
      k.ukur === 'ullage' && [NM.acuan, `${n0(acuan)} mm`], !kapal && !tUll && [NM.meja, `${meja} mm`], !kapal && !tUll && [NM.nol, nol], kapal && [NM.trim, `${fmt(trim, 1)} m`], k.list && [NM.list, `${fmt(list, 1)}°`]],
    gambar: kapal ? gambarTrim(A) : null, isi: [fa.rata, fa.cair, fa.kt, fa.kh, fa.kor],
    bantu: k.list ? T('Cari koreksi trim di kolom trim kapal, lalu {koreksitangki|koreksi list} di kolom kemiringannya. Tambahkan keduanya ke ullage rata-rata sesuai tandanya. Ketuk ± untuk mengubah tanda.', 'Find the trim correction in the column of the ship trim, then the {koreksitangki|list correction} in the column of the list angle. Add both to the average ullage, following their signs. Tap ± to change the sign.', '在船舶纵倾列查纵倾修正，再在横倾角度列查{koreksitangki|横倾修正}。按正负号将两者加到平均空高上。点按 ± 可更改符号。')
      : kapal ? T('Cari kolom sesuai trim kapal. Koreksinya minus, jadi bacaannya berkurang. Ketuk ± untuk mengubah tandanya.', 'Find the column that matches the ship trim. The correction is negative, so the reading gets smaller. Tap ± to change the sign.', '找到与船舶纵倾对应的列。修正值为负，因此读数减小。点按 ± 可更改符号。')
      : k.ukur === 'ullage' ? T('Ullage adalah ruang kosong. Tinggi cairan = tinggi acuan − ullage, lalu tambahkan tinggi {meja|meja ukur}.', 'Ullage is the empty space. Liquid level = reference height − ullage, then add the {meja|datum plate} height.', '空高是液面上方的空间。液位 = 基准高度 − 空高，然后加上{meja|基准板}高度。')
        : tUll ? T('Tabelnya memakai ullage, jadi rata-ratanya langsung dipakai. Tidak perlu diubah menjadi tinggi cairan.', 'The table uses ullage, so the average is used directly. There is no need to convert it to a liquid level.', '罐容表按空高编制，因此直接使用平均值，无需换算成液位。')
          : k.nolMeja ? T('Jumlahkan ketiganya, bagi 3, bulatkan ke 1 mm. Titik nol tabelnya {meja|meja ukur}, sama dengan bacaan pita, jadi tinggi mejanya tidak ditambahkan.', 'Add all three, divide by 3 and round to 1 mm. The table starts at the {meja|datum plate}, just like the tape reading, so the plate height is not added.', '三数相加除以 3，舍入到 1 mm。罐容表与量油尺读数一样从{meja|基准板}起算，因此不加基准板高度。')
          : T('Jumlahkan ketiganya, bagi 3, bulatkan ke 1 mm. Lalu tambahkan tinggi {meja|meja ukur} karena tabel dihitung dari dasar tangki.', 'Add all three, divide by 3 and round to 1 mm. Then add the {meja|datum plate} height because the table is counted from the tank bottom.', '三数相加除以 3，舍入到 1 mm。再加上{meja|基准板}高度，因为罐容表从罐底起算。') });
  p.tambah({ j: kapal ? T('Suhu cairan', 'Liquid temperature', '液体温度') : T('Suhu dan faktor koreksi', 'Temperature and correction factor', '温度与修正系数'), data: [dSuhu(A), !kapal && [NM.sk, `${sk} °C`], !kapal && [NM.muai, '0,0000348']], isi: [fa.suhu, fa.fak],
    bantu: kapal ? T('Jumlahkan ketiganya, lalu bagi 3.', 'Add all three, then divide by 3.', '三数相加后除以 3。') : T('Faktor = 1 + (suhu cairan − suhu kalibrasi) × koefisien muai ({faktor|faktor koreksi tangki}).', 'Factor = 1 + (liquid temperature − calibration temperature) × expansion coefficient ({faktor|tank correction factor}).', '系数 = 1 +（液体温度 − 标定温度）× 膨胀系数（{faktor|储罐修正系数}）。') });
  p.tambah({ j: T('Baca tabel tangki', 'Read the tank table', '查罐容表'), pakai: [tUll && !kapal ? 'a_rata' : 'a_kor'], gambar: gambarTabel(A), isi: [fa.baris, fa.sisa, fa.v1, fa.v2, fa.cin, fa.vf],
    bantu: k.metode === 'interpolasi' ? T('Ubah ke satuan tabel, lalu ambil baris yang angkanya tepat sebelum bacaan. Sisanya beberapa milimeter. V2 adalah baris sesudahnya.', 'Convert to the table unit, then take the row just before the reading. A few millimetres remain. V2 is the row after it.', '换算成表中的单位，取读数之前最近的一行，余下几毫米。V2 是其后一行。')
      : k.metode === 'cincin' ? T('Baca baris cm-nya dulu. Lalu cari cincin yang memuat tinggi itu, dan ambil volume sisa milimeter di kolom cincin tersebut.', 'Read the cm row first. Then find the course that contains that level and take the volume for the remaining millimetres in that column.', '先读取厘米行。再找到包含该液位的罐圈，在该列中取剩余毫米的体积。')
        : T('Baca baris cm di tabel kalibrasi, lalu baris sisa milimeter di {fraksi|tabel fraksi}.', 'Read the cm row in the calibration table, then the remaining millimetres in the {fraksi|fraction table}.', '先在罐容表中读取厘米行，再在{fraksi|小数表}中读取剩余毫米。') });
  p.tambah({ j: T('Volume dari tabel (V app)', 'Volume from the table (V app)', '表中体积（V app）'), pakai: ['a_sisa', 'a_v1', k.metode === 'interpolasi' ? 'a_v2' : 'a_vf'], data: [konv > 1 && [T(`Satuan volume di tabel`, 'Volume unit in the table', '表中的体积单位'), `1 ${satV} = 1.000 L`]], isi: [fa.vapp],
    bantu: k.metode !== 'interpolasi' ? T('V app = volume baris cm + volume fraksi.', 'V app = cm row volume + fraction volume.', 'V app = 厘米行体积 + 小数体积。')
      : tUll ? T('V app = V1 + (sisa mm ÷ 10) × (V2 − V1). Di tabel ullage V2 lebih kecil, jadi hasilnya berkurang dari V1.', 'V app = V1 + (remaining mm ÷ 10) × (V2 − V1). In an ullage table V2 is smaller, so the result is less than V1.', 'V app = V1 +（剩余 mm ÷ 10）×（V2 − V1）。空高表中 V2 较小，因此结果小于 V1。')
        : T('V app = V1 + (sisa mm ÷ 10) × (V2 − V1), disebut {interpolasi|interpolasi}.', 'V app = V1 + (remaining mm ÷ 10) × (V2 − V1), called {interpolasi|interpolation}.', 'V app = V1 +（剩余 mm ÷ 10）×（V2 − V1），称为{interpolasi|插值}。') });
  const airIsi = (x, o) => { // batas air dibaca dengan pasta; tingginya selalu tepat di satu baris cm
    const mmAir = cmAir * 10 - tambah; const w = (n) => `${x}_${n}`;
    return { data: [[T('Batas warna pasta air', 'Water paste colour line', '试水膏变色线'), `${mmAir} mm`], [NM.meja, `${meja} mm`]], isi: [
      angka(w('tair'), L.tair, 'mm', 0, () => mmAir + tambah, () => `${mmAir} + ${tambah}`), angka(w('vair'), L.vair, 'L', 0, () => vol(cmAir), () => `${tulisT(cmAir)} ${satT} →`, { tol: 0, dariTabel: true }),
      angka(w('vnet'), L.vnet, 'L', 1, (v) => v[w('vapp')] - v[w('vair')], (v) => `${pas(v[w('vapp')], 1)} − ${n0(v[w('vair')])}`, { tol: 1, minta: 0 })],
    gambar: tabel(T('Kutipan tabel kalibrasi bagian bawah', 'Lower part of the calibration table', '罐容表下部摘录'), [[kolT, satT], [kolV, satV]], [null, ...[-2, -1, 0, 1, 2].map((i) => [tulisT(cmAir + i), n0(vol(cmAir + i))]), null]), o };
  };
  if (k.air) { const g = airIsi('a', A); p.tambah({ j: T('Kurangi air bebas', 'Deduct the free water', '扣除游离水'), pakai: ['a_vapp'], data: g.data, gambar: g.gambar, isi: g.isi,
    bantu: T('Tinggi air juga diukur dari meja ukur, jadi tambahkan tinggi mejanya. Cari volumenya di tabel yang sama, lalu kurangkan dari V app ({pastaair|pasta air}).', 'The water level is also measured from the datum plate, so add the plate height. Find its volume in the same table, then deduct it from V app ({pastaair|water finding paste}).', '水位同样从基准板量起，因此要加上基准板高度。在同一张表中查出体积，再从 V app 中扣除（{pastaair|试水膏}）。') }); }
  const dAtap = atap ? [[NM.atap, `${n0(atap.kg)} kg`], [NM.atapTabel, atap.acuan ? T('Sudah termasuk', 'Included', '已包含') : T('Belum termasuk', 'Not included', '未包含')], atap.acuan && [NM.atapAcuan, `${fmt(atap.acuan, 3)} kg/L`]] : [];
  if (atap) p.tambah({ j: T('Koreksi atap apung', 'Floating roof correction', '浮顶修正'), pakai: ['a_kor', 'a_vapp', 'a_fak', minyak && 'a_suhu'].filter(Boolean),
    data: [...dAtap, [NM.zona, `${n0(atap.zona)}–${n0(atap.zona + 200)} mm`], ...dRho(A)], gambar: minyak ? gambarVcf(A) : null,
    isi: [pilihan(u, 'a_zona', T('Apakah koreksi atap berlaku pada tinggi ini?', 'Does the roof correction apply at this level?', '在此液位是否适用浮顶修正？'),
      [T('Ya, atapnya sudah mengapung penuh', 'Yes, the roof is fully afloat', '适用，浮顶已完全浮起'), T('Tidak, atapnya masih berdiri di kakinya', 'No, the roof is still standing on its legs', '不适用，浮顶仍立在支柱上'), T('Tidak, volumenya tidak bisa dipastikan', 'No, the volume is uncertain', '不适用，体积无法确定')],
      T('Tinggi terkoreksinya di atas {kritis|zona kritis}, jadi atapnya mengapung penuh. Di bawah zona itu atap berdiri di kakinya dan koreksinya tidak dipakai. Di dalam zona itu volumenya tidak pasti, jadi sounding dihindari.', 'The corrected height is above the {kritis|critical zone}, so the roof is fully afloat. Below that zone the roof stands on its legs and the correction is not used. Inside the zone the volume is uncertain, so sounding there is avoided.', '修正后高度高于{kritis|临界区}，因此浮顶完全浮起。低于该区时浮顶立在支柱上，不使用此修正。在该区内体积不确定，应避免检尺。')),
    fa.vdin, fa.vcf, fa.vdes, fa.vac, fa.vat],
    bantu: atap.acuan ? T('Kalikan V app dengan faktor koreksi. Volume yang didesak = berat atap ÷ (density 15 °C × VCF). Tabelnya sudah mengurangkan berat atap ÷ density acuan, jadi koreksinya hanya selisihnya. Boleh minus: ketuk ± ({atapapung|atap apung}).', 'Multiply V app by the correction factor. Displaced volume = roof weight ÷ (15 °C density × VCF). The table already deducted roof weight ÷ reference density, so the correction is only the difference. It may be negative: tap ± ({atapapung|floating roof}).', '用 V app 乘以修正系数。排开的体积 = 浮顶重量 ÷（15 °C 密度 × VCF）。表中已扣除浮顶重量 ÷ 参考密度，因此修正值只是差额，可以为负：点按 ±（{atapapung|浮顶}）。')
      : T('Kalikan V app dengan faktor koreksi. Volume yang didesak = berat atap (kg) ÷ density cairan, hasilnya dalam liter ({atapapung|atap apung}).', 'Multiply V app by the correction factor. Displaced volume = roof weight (kg) ÷ liquid density, giving litres ({atapapung|floating roof}).', '用 V app 乘以修正系数。排开的体积 = 浮顶重量（kg）÷ 液体密度，结果为升（{atapapung|浮顶}）。') });
  p.tambah({ j: kapal ? T('Volume dalam KL', 'Volume in KL', '体积（KL）') : T('Volume terkoreksi (V obs)', 'Corrected volume (V obs)', '修正后体积（V obs）'), pakai: atap ? ['a_vdin', atap.acuan ? 'a_vat' : 'a_vdes'] : [k.air ? 'a_vnet' : 'a_vapp', !kapal && 'a_fak'].filter(Boolean), isi: [fa.vobs, fa.kl],
    bantu: atap?.acuan ? T('V obs = volume sebelum koreksi atap − koreksi atap. Bila koreksinya minus, hasilnya bertambah. Untuk KL, bagi 1.000 ({vobs|V obs}).', 'V obs = volume before roof correction − roof correction. If the correction is negative, the result increases. For KL, divide by 1.000 ({vobs|V obs}).', 'V obs = 浮顶修正前体积 − 浮顶修正。修正值为负时结果增大。换算为 KL 时除以 1.000（{vobs|V obs}）。')
      : atap ? T('V obs = volume sebelum koreksi atap − volume yang didesak atap. Untuk KL, bagi 1.000 ({vobs|V obs}).', 'V obs = volume before roof correction − volume displaced by the roof. For KL, divide by 1.000 ({vobs|V obs}).', 'V obs = 浮顶修正前体积 − 浮顶排开的体积。换算为 KL 时除以 1.000（{vobs|V obs}）。')
      : kapal ? T('Tangki kapal tidak memakai faktor koreksi. Cukup ubah liter menjadi KL: bagi 1.000.', 'Ship tanks use no correction factor. Just convert litres to KL: divide by 1.000.', '船舱不使用修正系数。只需将升换算为 KL：除以 1.000。') : T('V obs = V app × faktor koreksi. Untuk KL, bagi 1.000 ({vobs|V obs}).', 'V obs = V app × correction factor. For KL, divide by 1.000 ({vobs|V obs}).', 'V obs = V app × 修正系数。换算为 KL 时除以 1.000（{vobs|V obs}）。') });
  if (minyak) p.tambah({ j: T('Volume pada 15 °C', 'Volume at 15 °C', '15 °C 体积'), pakai: ['a_kl', atap ? 'a_vcf' : 'a_suhu'], data: [...dRho(A), ['BSW', `${pas(bsw, 2)}%`]], gambar: atap ? null : gambarVcf(A), isi: [!atap && fa.vcf, fa.v15, fa.vn],
    bantu: atap ? T('Kalikan volumenya dengan VCF yang tadi, lalu kurangi persen BSW.', 'Multiply the volume by the VCF found earlier, then deduct the BSW percentage.', '体积乘以前面查得的 VCF，再扣除 BSW 百分比。') : T('Cari VCF di baris suhu cairan dan kolom density 15 °C. Kalikan dengan volume, lalu kurangi persen BSW.', 'Find the VCF in the liquid temperature row and the 15 °C density column. Multiply by the volume, then deduct the BSW percentage.', '在液体温度行与 15 °C 密度列查出 VCF。乘以体积，再扣除 BSW 百分比。') });
  p.tambah({ j: T('Density dan berat', 'Density and weight', '密度与重量'), pakai: [minyak ? 'a_vn' : 'a_kl', k.density === 'lab' && 'a_suhu'].filter(Boolean), data: [...dRho(A), minyak && [T('Koreksi daya apung udara', 'Air buoyancy correction', '空气浮力修正'), pas(APUNG_UDARA, 4)]], isi: [fa.rhoU, fa.rho, fa.mt, fa.kgm],
    bantu: minyak ? T('Density di udara = density 15 °C − 0,0011. Berat = volume bersih 15 °C × density di udara ({udara|berat di udara}).', 'Density in air = 15 °C density − 0,0011. Weight = net volume at 15 °C × density in air ({udara|weight in air}).', '空气中密度 = 15 °C 密度 − 0,0011。重量 = 15 °C 净体积 × 空气中密度（{udara|空气中重量}）。')
      : k.density === 'lab' ? T('Makin panas, density makin kecil: density laboratorium − penurunan × selisih suhu. Berat = KL × density.', 'The hotter, the lower the density: laboratory density − drop × temperature difference. Weight = KL × density.', '温度越高，密度越小：实验室密度 − 下降值 × 温差。重量 = KL × 密度。')
        : T('Berat = volume (KL) × {density|density} pada suhu cairan. 1 MT = 1.000 KGM.', 'Weight = volume (KL) × {density|density} at the liquid temperature. 1 MT = 1.000 KGM.', '重量 = 体积（KL）× 液体温度下的{density|密度}。1 MT = 1.000 KGM。') });

  // ---------------------------------------------------------------- sounding akhir: langkah yang sama, lebih ringkas
  const fb = F('b', Z, () => Z.tinggi);
  p.tambah({ j: T('Sounding akhir: tinggi dan volume', 'Closing sounding: level and volume', '期末检尺：液位与体积'),
    cerita: k.arah === 'masuk' ? T('Pengisian selesai dan cairan sudah diam. Tangki yang sama diukur lagi.', 'Filling is complete and the liquid is still. The same tank is gauged again.', '装罐完成且液面静止。对同一储罐再次检尺。') : T('Pemompaan selesai dan cairan sudah diam. Tangki yang sama diukur lagi.', 'Pumping is complete and the liquid is still. The same tank is gauged again.', '泵送完成且液面静止。对同一储罐再次检尺。'),
    data: [[T('Simplo / duplo / triplo', 'Simplo / duplo / triplo', '三次读数'), `${Z.tinggi.map(n0).join(' / ')} mm`], k.ukur === 'ullage' && [NM.acuan, `${n0(acuan)} mm`], !kapal && !tUll && [NM.meja, `${meja} mm`], !kapal && !tUll && [NM.nol, nol], kapal && [L.kt, `${n0(Z.kt)} mm`], k.list && [L.kh, `${n0(Z.kh)} mm`]], gambar: gambarTabel(Z),
    isi: [tUll && !kapal ? fb.rata : diam(fb.rata), fb.cair && diam(fb.cair), fb.kt && diam(fb.kt), fb.kh && diam(fb.kh), fb.kor, diam(fb.baris), diam(fb.sisa), fb.v1, fb.v2, fb.cin, fb.vf, fb.vapp].filter(Boolean),
    bantu: T('Urutannya sama dengan sounding awal: rata-rata, tinggi untuk membaca tabel, baris tabel, sisa milimeter, lalu V app.', 'Same order as the opening sounding: average, level for reading the table, table row, remaining millimetres, then V app.', '顺序与期初检尺相同：平均值、查表液位、表行、剩余毫米，然后是 V app。') });
  if (k.air) { const g = airIsi('b', Z); p.tambah({ j: T('Sounding akhir: air bebas', 'Closing sounding: free water', '期末检尺：游离水'), pakai: ['b_vapp'], data: g.data, gambar: g.gambar, isi: g.isi, bantu: T('Airnya masih ada di dasar tangki, jadi tetap dikurangkan.', 'The water is still at the tank bottom, so it is still deducted.', '水仍在罐底，因此仍须扣除。') }); }
  if (atap) p.tambah({ j: T('Sounding akhir: koreksi atap', 'Closing sounding: roof correction', '期末检尺：浮顶修正'), pakai: ['b_vapp'], data: [dSuhu(Z), [NM.sk, `${sk} °C`], [NM.muai, '0,0000348'], ...dAtap, ...dRho(Z)], gambar: minyak ? gambarVcf(Z) : null,
    isi: [fb.suhu, fb.fak, fb.vdin, fb.vcf, atap.acuan ? diam(fb.vdes) : fb.vdes, fb.vac && diam(fb.vac), fb.vat, fb.vobs],
    bantu: atap.acuan ? T('Suhunya berubah, jadi faktor, VCF, dan koreksi atap dihitung lagi. Koreksi atap = berat atap ÷ (density 15 °C × VCF) − berat atap ÷ density acuan.', 'The temperature has changed, so the factor, VCF and roof correction are calculated again. Roof correction = roof weight ÷ (15 °C density × VCF) − roof weight ÷ reference density.', '温度已变，因此须重新计算系数、VCF 和浮顶修正。浮顶修正 = 浮顶重量 ÷（15 °C 密度 × VCF）− 浮顶重量 ÷ 参考密度。')
      : T('Berat atapnya sama, tetapi suhu dan density-nya berubah, jadi faktor dan volume yang didesak dihitung lagi.', 'The roof weight is the same, but the temperature and density have changed, so the factor and the displaced volume are calculated again.', '浮顶重量不变，但温度和密度已变，因此须重新计算系数和排开的体积。') });
  p.tambah({ j: T('Sounding akhir: sampai berat', 'Closing sounding: up to the weight', '期末检尺：直到重量'), pakai: atap ? ['b_vobs', minyak && 'b_vcf'].filter(Boolean) : [k.air ? 'b_vnet' : 'b_vapp'], data: [...(atap ? [] : [dSuhu(Z), !kapal && [NM.sk, `${sk} °C`], !kapal && [NM.muai, '0,0000348']]), ...dRho(Z), minyak && ['BSW', `${pas(bsw, 2)}%`]], gambar: minyak && !atap ? gambarVcf(Z) : null,
    isi: [...(atap ? [] : [fb.suhu, fb.fak, fb.vobs && diam(fb.vobs)]), fb.kl, !atap && fb.vcf, fb.v15 && diam(fb.v15), fb.vn, fb.rhoU && diam(fb.rhoU), fb.rho, fb.mt],
    bantu: atap ? T('Ubah liter menjadi KL, lalu hitung beratnya seperti di sounding awal.', 'Convert litres to KL, then calculate the weight as in the opening sounding.', '将升换算为 KL，再按期初检尺的方法计算重量。') : T('Suhu rata-rata, faktor koreksi (tangki darat), volume KL, density, lalu berat. Suhunya berubah, jadi faktor dan density dihitung lagi.', 'Average temperature, correction factor (shore tanks), volume in KL, density, then weight. The temperature has changed, so the factor and density are calculated again.', '平均温度、修正系数（岸罐）、KL 体积、密度，然后是重量。温度已变，因此须重新计算系数和密度。') });

  if (k.pipa) { // sch 40 ukuran 8, 10, dan 12 inci: isi per meter dari garis tengah dalamnya
    const pjg = u.antara(6, 20) * 50; const isiM = u.pilih([32.3, 50.9, 72.2]);
    p.tambah({ j: T('Isi pipa', 'Line content', '管内液体'), data: [[T('Panjang pipa dari tangki ke kapal', 'Line length from tank to ship', '储罐到船的管线长度'), `${n0(pjg)} m`], [T('Isi pipa per meter', 'Line content per metre', '每米管线容量'), `${fmt(isiM, 1)} L`],
      [T('Pipa saat sounding awal', 'Line at the opening sounding', '期初检尺时的管线'), T('Kosong', 'Empty', '空')], [T('Pipa saat sounding akhir', 'Line at the closing sounding', '期末检尺时的管线'), T('Penuh', 'Full', '满')], [NM.rho, `${fmt(Z.rho, 4)} MT/KL`]],
    isi: [angka('p_kl', T('Volume isi pipa', 'Volume of the line content', '管内液体体积'), 'KL', 3, () => (pjg * isiM) / 1000, () => `${n0(pjg)} × ${fmt(isiM, 1)} ÷ 1.000`, { tol: 0.0015 }), angka('p_mt', T('Berat isi pipa', 'Weight of the line content', '管内液体重量'), 'MT', 3, (v) => v.p_kl * Z.rho, (v) => `${fmt(v.p_kl, 3)} × ${fmt(Z.rho, 4)}`, { tol: 0.003 }),
      pilihan(u, 'p_arah', T('Untuk menghitung barang yang sudah di kapal, berat isi pipa…', 'To find the goods already on the ship, the weight of the line content is…', '计算已装船货物时，管内液体重量应……'), [T('Dikurangkan dari barang yang keluar tangki', 'Deducted from the goods that left the tank', '从出罐货物中扣除'), T('Ditambahkan ke barang yang keluar tangki', 'Added to the goods that left the tank', '加到出罐货物上'), T('Diabaikan', 'Ignored', '忽略')],
        T('Barang itu sudah keluar dari tangki, tetapi masih tertahan di pipa. Bila pipanya sama-sama penuh atau sama-sama kosong di kedua sounding, isinya tidak perlu dihitung ({isipipa|isi pipa}).', 'Those goods have left the tank but are still held in the line. If the line is full both times or empty both times, its content need not be calculated ({isipipa|line content}).', '这部分货物已离开储罐，但仍留在管线中。若两次检尺时管线都满或都空，则无需计算（{isipipa|管内液体}）。'))],
    bantu: T('Volume = panjang pipa × isi per meter, dibagi 1.000 menjadi KL. Berat = volume × density.', 'Volume = line length × content per metre, divided by 1.000 to get KL. Weight = volume × density.', '体积 = 管线长度 × 每米容量，除以 1.000 得 KL。重量 = 体积 × 密度。') });
  }

  // ---------------------------------------------------------------- jumlah barang
  const masuk = k.arah === 'masuk'; const semula = masuk ? ['b_mt', 'a_mt'] : ['a_mt', 'b_mt'];
  const c = k.dua && { a: u.des(900, 2600, 3), b: u.des(60, 400, 3) };
  const jml = angka('jml', T('Jumlah barang', 'Quantity of goods', '货物数量'), 'MT', 3, (v) => v[semula[0]] - v[semula[1]] + (k.dua ? v.c_mt : 0) - (k.pipa ? v.p_mt : 0), (v) => `${fmt(v[semula[0]], 3)} − ${fmt(v[semula[1]], 3)}${k.dua ? ` + ${fmt(v.c_mt, 3)}` : k.pipa ? ` − ${fmt(v.p_mt, 3)}` : ''}`, { tol: 0.012 });
  const kgm = angka('kgm', T('Jumlah barang dalam KGM', 'Quantity of goods in KGM', '货物数量（KGM）'), 'KGM', 0, (v) => v.jml * 1000, (v) => `${fmt(v.jml, 3)} × 1.000`, { tol: 12 });
  const am = T('Sounding awal − sounding akhir', 'Opening − closing sounding', '期初检尺 − 期末检尺'); const ma = T('Sounding akhir − sounding awal', 'Closing − opening sounding', '期末检尺 − 期初检尺');
  p.tambah({ j: T('Jumlah barang', 'Quantity of goods', '货物数量'), pakai: ['a_mt', 'b_mt', k.pipa && 'p_mt'].filter(Boolean), data: k.dua ? [[T('Tangki 2, sounding awal', 'Tank 2, opening sounding', '2 号罐，期初检尺'), `${fmt(c.a, 3)} MT`], [T('Tangki 2, sounding akhir', 'Tank 2, closing sounding', '2 号罐，期末检尺'), `${fmt(c.b, 3)} MT`]] : [],
    isi: [pilihan(u, 'rumus', T('Rumus yang dipakai', 'Formula to use', '使用的公式'), [masuk ? ma : am, masuk ? am : ma, T('Sounding awal + sounding akhir', 'Opening + closing sounding', '期初检尺 + 期末检尺')],
      masuk ? T('Barang masuk ke tangki, jadi isi akhirnya lebih banyak.', 'The goods entered the tank, so the closing contents are larger.', '货物入罐，因此期末量更多。') : T('Barang keluar dari tangki, jadi isi awalnya lebih banyak. Lihat {awalakhir|sounding awal dan akhir}.', 'The goods left the tank, so the opening contents are larger. See {awalakhir|opening and closing sounding}.', '货物出罐，因此期初量更多。参见{awalakhir|期初与期末检尺}。')),
    k.dua && angka('c_mt', T('Barang dari tangki 2', 'Goods from tank 2', '来自 2 号罐的货物'), 'MT', 3, () => c.a - c.b, () => `${fmt(c.a, 3)} − ${fmt(c.b, 3)}`, { tol: 0.001 }), jml, kgm],
    bantu: k.pipa ? T('Barang yang keluar dari tangki = sounding awal − sounding akhir. Lalu kurangi berat isi pipa.', 'Goods that left the tank = opening − closing sounding. Then deduct the weight of the line content.', '出罐货物 = 期初检尺 − 期末检尺，再扣除管内液体重量。') : T('Kurangkan isi yang lebih sedikit dari isi yang lebih banyak. Jumlah barang tidak pernah minus.', 'Subtract the smaller contents from the larger ones. The quantity of goods is never negative.', '用较多的罐内量减去较少的罐内量。货物数量不会为负。') });
  const tutup = persenDokumen(u, 'd_', p.v.kgm, (v) => v.kgm, 'KGM'); const pib = k.pib ?? (masuk && !kapal); // dimuat ke kapal = ekspor
  p.tambah({ j: T('Cocokkan dengan dokumen', 'Compare with the document', '与单证核对'), pakai: ['kgm'], data: [[pib ? T('Jumlah di dokumen (PIB)', 'Quantity in the document (PIB)', '单证数量（PIB）') : T('Jumlah di dokumen (PEB)', 'Quantity in the document (PEB)', '单证数量（PEB）'), `${n0(tutup.dok)} KGM`]], isi: tutup.isi,
    bantu: T('Persen = selisih ÷ jumlah di dokumen × 100.', 'Percentage = difference ÷ document quantity × 100.', '百分比 = 差额 ÷ 单证数量 × 100。') });
  return { ...p, uji: { k, A: { ...A, tinggi: a0 }, Z, meja: tambah, sk, acuan, rhoLab, lab, koef: B.koef, rho15, bsw, vAir: k.air ? vol(cmAir) : null, atap, konv, cincin } };
}

// ================================================================== DRAFT SURVEY
/** L = LBP (m), ct = lebar bidang air (untuk TPC), ls = lightship ÷ LBP², q = quarter mean kosong dan penuh ÷ LBP. */
const KAPAL = {
  handy: { n: T('Kapal curah Handysize', 'Handysize bulk carrier', '灵便型散货船'), L: [160, 170], ct: 0.142, ls: 0.235, q: [[0.028, 0.032], [0.052, 0.057]], bb: [450, 900], fw: [120, 260] },
  supra: { n: T('Kapal curah Supramax', 'Supramax bulk carrier', '超灵便型散货船'), L: [180, 186], ct: 0.142, ls: 0.3, q: [[0.029, 0.033], [0.055, 0.06]], bb: [700, 1500], fw: [150, 320] },
  panamax: { n: T('Kapal curah Panamax', 'Panamax bulk carrier', '巴拿马型散货船'), L: [214, 219], ct: 0.13, ls: 0.245, q: [[0.028, 0.032], [0.053, 0.058]], bb: [900, 1900], fw: [180, 380] },
  coaster: { n: T('Kapal general cargo kecil', 'Small general cargo ship', '小型杂货船'), L: [94, 104], ct: 0.135, ls: 0.24, q: [[0.029, 0.034], [0.053, 0.058]], bb: [60, 140], fw: [30, 80] },
  tongkang: { n: T('Tongkang', 'Barge', '驳船'), L: [84, 90], ct: 0.268, ls: 0, q: [[0.0088, 0.0106], [0.046, 0.05]], datar: true },
};
const BIASA = ['Draft', 'Displacement', 'TPC', 'MTC', 'LCF'];
/** lengkung = [[dari, sampai], …] lengkungan lambung (cm) di survei awal dan akhir: minus = hogging. sebagian = survei ('a' atau 'b') saat kapal berisi sebagian muatan. lapis = density air diukur di tiga kedalaman.
 * kotak = tongkang kotak, draft rata-rata ÷ 6. moulded = tabelnya memakai draft moulded. freeboard = angka tengah kanan tidak terbaca. tangki = ballast dijumlahkan per tangki. list = kapal miring ke samping. */
/** jarak = letak angka draft [haluan, tengah, buritan] dalam meter: plus = haluan di belakang FP, tengah di belakang tengah kapal, buritan di depan AP. lcf: tengah, balik (tanda terbalik), ap (diukur dari AP). kol = nama kolom di tabel kapal. */
export const KASUS_DRAFT = [
  { id: 'ddasar', lvl: 1, n: T('Kapal Handysize muat batubara', 'Handysize ship loading coal', '灵便型船装煤'), k: T('Angka draft tepat di FP, tengah, dan AP', 'Draft marks exactly at FP, midship and AP', '水尺标志正好位于 FP、船中和 AP'),
    c: T('Kapal kosong akan dimuati batubara. Baca draft sebelum dan sesudah muat, lalu hitung berat muatannya. Angka draft kapal ini dicat tepat di titik ukurnya.', 'An empty ship is about to load coal. Read the drafts before and after loading, then calculate the cargo weight. The draft marks of this ship are painted exactly at the measuring points.', '一艘空船即将装煤。请在装货前后读取吃水并计算货重。该船的水尺标志正好位于测量点。'),
    kapal: 'handy', arah: 'muat', jarak: null, lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.012, 1.022], trim: [[1.2, 2.2], [0, 0.4]] },
  { id: 'dtongkang', lvl: 1, n: T('Tongkang di sungai', 'Barge in a river', '内河驳船'), k: T('Tongkang kotak di air tawar, tanpa ballast', 'Box barge in fresh water, no ballast', '淡水中的箱形驳船，无压载水'),
    c: T('Batubara dimuat ke tongkang di dermaga sungai. Airnya tawar, sedangkan tabel tongkang dibuat untuk air laut. Lebar tongkang ini sama dari ujung ke ujung, jadi rumus draft rata-ratanya berbeda dari kapal biasa.', 'Coal is loaded onto a barge at a river jetty. The water is fresh, while the barge table is made for sea water. This barge is equally wide from end to end, so its mean draft formula differs from that of an ordinary ship.', '在内河码头向驳船装煤。河水为淡水，而驳船的静水力表按海水编制。该驳船首尾等宽，因此平均吃水的公式与普通船舶不同。'),
    kapal: 'tongkang', kotak: true, arah: 'muat', jarak: null, lcf: 'tengah', kol: ['Draft', 'Displacement', 'TPC', 'MTC 1 cm', 'LCF'], rt: 1.025, air: [0.997, 1.004], trim: [[0.1, 0.35], [0.02, 0.15]] },
  { id: 'dletak', lvl: 2, n: T('Supramax, angka draft bergeser', 'Supramax, draft marks offset', '超灵便型船，水尺标志偏移'), k: T('Haluan di belakang FP, buritan di depan AP', 'Bow marks aft of FP, stern marks forward of AP', '船首标志在 FP 之后，船尾标志在 AP 之前'),
    c: T('Letak ini umum ditemui: angka haluan sedikit di belakang FP dan angka buritan di depan AP. Bacaannya harus dipindahkan dulu ke FP, tengah, dan AP.', 'This is a common layout: the bow marks are slightly aft of FP and the stern marks forward of AP. The readings must first be moved to FP, midship and AP.', '这种布置很常见：船首标志略在 FP 之后，船尾标志在 AP 之前。读数须先换算到 FP、船中和 AP。'),
    kapal: 'supra', arah: 'muat', jarak: [[0.8, 2.4], [0, 0], [4.5, 8]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.016, 1.023], trim: [[1.4, 2.6], [0, 0.5]] },
  { id: 'dombak', lvl: 2, n: T('Bongkar pupuk saat berombak', 'Discharging fertilizer in waves', '有浪时卸化肥'), k: T('Bacaan tertinggi dan terendah, survei awal penuh', 'Highest and lowest readings, first survey loaded', '最高与最低读数，首次测量为满载'),
    c: T('Pupuk impor dibongkar. Survei awal dilakukan saat kapal masih penuh dan survei akhir saat kapal kosong. Air di buritan berombak.', 'Imported fertilizer is discharged. The initial survey is done while the ship is still full and the final survey when it is empty. There are waves at the stern.', '卸载进口化肥。初次测量时船舶满载，终次测量时已卸空。船尾处有波浪。'),
    kapal: 'handy', arah: 'bongkar', jarak: [[0.6, 1.8], [0, 0], [3.5, 6.5]], lcf: 'tengah', kol: ['Draft', 'Displ. (S.W.)', 'TPC', 'MCTC', 'LCF'], rt: 1.025, air: [1.014, 1.022], trim: [[0.1, 0.5], [1.4, 2.4]], ombak: true },
  { id: 'dap', lvl: 2, n: T('LCF diukur dari AP', 'LCF measured from AP', 'LCF 从 AP 量起'), k: T('Panamax bongkar gandum, istilah tabel berbeda', 'Panamax discharging wheat, different table terms', '巴拿马型船卸小麦，表中术语不同'),
    c: T('Buku kapal Panamax ini mengukur LCF dari AP, bukan dari tengah kapal. Istilahnya juga lain: DISPT berarti displacement dan MCTC sama dengan MTC.', 'The book of this Panamax measures LCF from AP, not from midship. Its terms differ too: DISPT means displacement and MCTC is the same as MTC.', '这艘巴拿马型船的资料中 LCF 从 AP 量起，而非船中。术语也不同：DISPT 即排水量，MCTC 等同于 MTC。'),
    kapal: 'panamax', arah: 'bongkar', jarak: [[1, 2.6], [0, 0], [6, 10]], buku: true, lcf: 'ap', kol: ['DRAFT', 'DISPT', 'TPC', 'MCTC', 'LCF from AP'], rt: 1.025, air: [1.015, 1.024], trim: [[0.1, 0.5], [1.6, 3]] },
  { id: 'dtanda', lvl: 2, n: T('Tanda LCF terbalik', 'LCF sign reversed', 'LCF 符号相反'), k: T('Plus berarti ke depan, minus ke belakang', 'Plus means forward, minus means aft', '正号表示向前，负号表示向后'),
    c: T('Di buku kapal ini, LCF plus berarti di depan tengah kapal (F) dan minus di belakangnya (A). Rumus di sini memakai arah sebaliknya, jadi tandanya diubah dulu.', 'In this ship book a positive LCF is forward of midship (F) and a negative one is aft (A). The formula here uses the opposite direction, so change the sign first.', '该船资料中，LCF 为正表示在船中之前（F），为负表示在其后（A）。此处公式方向相反，因此须先改变符号。'),
    kapal: 'supra', arah: 'muat', jarak: [[0.8, 2], [0, 0], [4, 7]], lcf: 'balik', kol: ['Draft', 'Δ (S.W.)', 'Immersion', 'Moment 1\u00a0cm', 'LCF (+F\u00a0/\u00a0−A)'], rt: 1.025, air: [1.016, 1.023], trim: [[1.3, 2.4], [0, 0.5]] },
  { id: 'dlengkung', lvl: 2, n: T('Lambung melengkung', 'Hull bending', '船体弯曲'), k: T('Hogging saat kosong, sagging saat penuh', 'Hogging when empty, sagging when full', '空载时中拱，满载时中垂'),
    c: T('Kapal ini memuat bijih nikel. Lambungnya melengkung: draft tengah tidak sama dengan rata-rata haluan dan buritan. Karena itu draft tengah diberi bobot lebih besar.', 'This ship loads nickel ore. Its hull bends: the midship draft is not equal to the mean of bow and stern. That is why the midship draft is given more weight.', '该船装载镍矿。船体有弯曲：船中吃水不等于船首与船尾的平均值。因此船中吃水的权重更大。'),
    kapal: 'supra', arah: 'muat', jarak: [[0.8, 2.2], [0, 0], [4, 7]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.016, 1.023], trim: [[1.2, 2.2], [0, 0.4]], lengkung: [[-12, -7], [7, 12]] },
  { id: 'dlapis', lvl: 2, n: T('Density air berlapis di muara', 'Layered water density at an estuary', '河口水密度分层'), k: T('Bongkar garam, hidrometer dibaca di tiga kedalaman', 'Discharging salt, hydrometer read at three depths', '卸盐，在三个深度读取密度计'),
    c: T('Garam impor dibongkar di muara. Air tawar mengapung di atas air laut, jadi density-nya berbeda di tiap kedalaman. Contoh air diambil di tiga kedalaman lalu dirata-ratakan.', 'Imported salt is discharged at an estuary. Fresh water floats on sea water, so the density differs at each depth. Water samples are taken at three depths and averaged.', '进口盐在河口卸货。淡水浮在海水之上，因此各深度密度不同。在三个深度取水样并取平均。'),
    kapal: 'coaster', arah: 'bongkar', jarak: [[0.4, 1.2], [0, 0], [2, 4]], lcf: 'tengah', kol: ['Draft', 'Displacement', 'TPC', 'MTC', 'LCF'], rt: 1.025, air: [1.008, 1.018], trim: [[0.1, 0.4], [0.6, 1.2]], lapis: true },
  { id: 'dbagi', lvl: 2, n: T('Bongkar sebagian muatan', 'Partial discharge', '部分卸货'), k: T('Sisa muatan dibawa ke pelabuhan berikutnya', 'The rest goes on to the next port', '剩余货物运往下一港'),
    c: T('Kapal Panamax ini membongkar sebagian bungkil kedelai di sini. Sisanya untuk pelabuhan berikutnya, jadi kapal tidak pernah kosong. Yang dihitung hanya yang dibongkar di sini.', 'This Panamax discharges part of its soybean meal here. The rest is for the next port, so the ship is never empty. Only what is discharged here is calculated.', '这艘巴拿马型船在此卸下部分豆粕，其余运往下一港，因此船舶从未卸空。只计算在此卸下的数量。'),
    kapal: 'panamax', arah: 'bongkar', jarak: [[1, 2.6], [0, 0], [6, 10]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.015, 1.024], trim: [[0.1, 0.5], [0.6, 1.6]], sebagian: 'b' },
  { id: 'dballast', lvl: 2, n: T('Ballast di banyak tangki', 'Ballast in many tanks', '多个压载舱'), k: T('Dijumlahkan per tangki, satu tangki sounding 0', 'Added up per tank, one tank sounds 0', '逐舱相加，其中一舱测深为 0'),
    c: T('Kapal kosong ini membawa air ballast di beberapa tangki. Mualim memberi hasil sounding setiap tangki, dan Anda yang menjumlahkannya. Ballast adalah pengurang terbesar, jadi salah jumlah langsung mengubah berat muatan.', 'This empty ship carries ballast water in several tanks. The mate gives the sounding of each tank and you add them up. Ballast is the largest deduction, so an adding mistake directly changes the cargo weight.', '这艘空船的多个舱内装有压载水。大副提供每个舱的测深结果，由您相加。压载水是最大的扣除项，加错会直接改变货物重量。'),
    kapal: 'supra', arah: 'muat', jarak: [[0.8, 2.2], [0, 0], [4, 7]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.016, 1.023], trim: [[1.2, 2.2], [0, 0.4]], tangki: true },
  { id: 'dfreeboard', lvl: 2, n: T('Angka tengah tidak terbaca', 'Midship marks unreadable', '船中标志无法读取'), k: T('Draft dicari dari freeboard', 'Draft found from the freeboard', '由干舷推算吃水'),
    c: T('Kapal memuat bungkil sawit. Cat angka draft tengah kanan sudah hilang, jadi tidak bisa dibaca. Sebagai gantinya diukur jarak dari garis geladak ke permukaan air, yaitu freeboard.', 'The ship loads palm kernel expeller. The paint of the starboard midship draft marks has worn off, so they cannot be read. Instead, the distance from the deck line to the water, the freeboard, is measured.', '该船装载棕榈仁粕。右舷船中水尺标志的油漆已脱落，无法读取。因此改为测量甲板线到水面的距离，即干舷。'),
    kapal: 'handy', arah: 'muat', jarak: [[0.6, 1.8], [0, 0], [3.5, 6.5]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.012, 1.022], trim: [[1.2, 2.2], [0, 0.4]], freeboard: true },
  { id: 'dmoulded', lvl: 2, n: T('Tabel memakai draft moulded', 'Table uses moulded draft', '表按型吃水编制'), k: T('Kurangi dulu tebal pelat dasar', 'Deduct the keel plate thickness first', '先减去龙骨板厚度'),
    c: T('Angka draft di lambung diukur dari sisi bawah pelat dasar (extreme). Tabel kapal ini diukur dari sisi atasnya (moulded, ditulis Mld.). Bedanya setebal pelat dasar.', 'The draft marks on the hull are measured from the underside of the keel plate (extreme). The table of this ship is measured from its upper side (moulded, written Mld.). The difference is the keel plate thickness.', '船体水尺从龙骨板下表面量起（extreme）。该船的表从其上表面量起（型吃水，写作 Mld.）。两者相差龙骨板厚度。'),
    kapal: 'panamax', arah: 'bongkar', jarak: [[1, 2.6], [0, 0], [6, 10]], lcf: 'tengah', kol: ['Draft (Mld.)', 'Displ. (Ext.)', 'TPC', 'MTC', 'LCF'], rt: 1.025, air: [1.015, 1.024], trim: [[0.1, 0.5], [1.6, 3]], moulded: true },
  { id: 'dluar', lvl: 3, n: T('Angka draft di luar FP dan AP', 'Draft marks outside FP and AP', '水尺标志在 FP 与 AP 之外'), k: T('Haluan di depan FP, buritan di belakang AP, tengah bergeser', 'Bow marks forward of FP, stern marks aft of AP, midship offset', '船首标志在 FP 之前，船尾标志在 AP 之后，船中偏移'),
    c: T('Letak seperti ini jarang, jadi mudah keliru. Jaraknya bertanda minus karena angkanya berada di luar FP dan AP. Baca keterangan di buku kapal dengan teliti.', 'This layout is rare, so mistakes are easy to make. The distances are negative because the marks lie outside FP and AP. Read the ship book carefully.', '这种布置少见，因此容易出错。由于标志位于 FP 与 AP 之外，距离取负号。请仔细阅读船舶资料。'),
    kapal: 'handy', arah: 'muat', jarak: [[-1.4, -0.4], [0.3, 1.2], [-2.8, -0.8]], buku: true, lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.012, 1.022], trim: [[1.3, 2.3], [0, 0.4]] },
  { id: 'dhaluan', lvl: 3, n: T('Haluan lebih dalam', 'Trim by the head', '首倾'), k: T('Kapal kecil, trim minus', 'Small ship, negative trim', '小型船，纵倾为负'),
    c: T('Kapal kecil ini menukik ke depan: haluannya lebih dalam daripada buritan. Trimnya minus, jadi perhatikan tanda di setiap koreksi.', 'This small ship is deeper at the bow than at the stern. Its trim is negative, so watch the sign in every correction.', '这艘小型船船首吃水大于船尾。纵倾为负，因此每项修正都要注意符号。'),
    kapal: 'coaster', arah: 'muat', jarak: [[0.4, 1.2], [0, 0], [2, 4]], lcf: 'tengah', kol: ['Draft', 'Displacement', 'TPC', 'MCT 1\u00a0cm', 'LCF'], rt: 1.025, air: [1.012, 1.021], trim: [[-0.75, -0.35], [-0.3, -0.1]] },
  { id: 'dmiring', lvl: 3, n: T('Kapal miring ke samping', 'Ship with a list', '船舶横倾'), k: T('Draft kiri dan kanan jauh berbeda, koreksi list', 'Port and starboard drafts far apart, list correction', '左右舷吃水相差大，横倾修正'),
    c: T('Kapal miring ke satu sisi dan belum bisa diluruskan. Rata-rata kiri dan kanan belum cukup, karena sisi yang lebih dalam bertambah lebar di garis air. Tambahkan koreksi list.', 'The ship lists to one side and cannot be uprighted yet. The average of port and starboard is not enough, because the deeper side is wider at the waterline. Add the list correction.', '船舶向一侧倾斜，暂时无法扶正。仅取左右舷平均还不够，因为较深一侧的水线更宽。须加上横倾修正。'),
    kapal: 'supra', arah: 'muat', jarak: [[0.8, 2.2], [0, 0], [4, 7]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.016, 1.023], trim: [[1.2, 2.2], [0, 0.4]], list: true },
  { id: 'dtawar', lvl: 3, n: T('Tabel kapal untuk air tawar', 'Ship table for fresh water', '按淡水编制的船舶表'), k: T('Density tabel 1,000, dermaga di muara', 'Table density 1,000, jetty at an estuary', '表列密度 1,000，河口码头'),
    c: T('Tabel hidrostatik kapal ini dihitung untuk air tawar, density 1,000. Dermaganya di muara, airnya payau. Jangan memakai 1,025 hanya karena terbiasa.', 'The hydrostatic table of this ship is calculated for fresh water, density 1,000. The jetty is at an estuary with brackish water. Do not use 1,025 out of habit.', '该船静水力表按淡水（密度 1,000）编制。码头位于河口，水为半咸水。不要习惯性地使用 1,025。'),
    kapal: 'coaster', arah: 'muat', jarak: [[0.4, 1.2], [0, 0], [2, 4]], lcf: 'tengah', kol: ['Draft', 'Displ. (F.W.)', 'TPC', 'MTC', 'LCF'], rt: 1, air: [1.004, 1.014], trim: [[0.5, 1.1], [0, 0.3]] },
  { id: 'dkonstanta', lvl: 3, n: T('Konstanta sudah diketahui', 'Constant already known', '常数已知'), k: T('Satu survei saja, muatan dari lightship dan konstanta', 'One survey only, cargo from lightship and constant', '只做一次测量，由空船重量和常数求货重'),
    c: T('Kapal tiba dalam keadaan penuh dan tidak sempat disurvei saat kosong. Konstantanya diambil dari survei terakhir, jadi muatan dihitung dari satu survei saja.', 'The ship arrived loaded and was never surveyed empty. The constant comes from the last survey, so the cargo is calculated from a single survey.', '船舶满载抵港，未在空船时测量。常数取自上次测量，因此只用一次测量计算货重。'),
    kapal: 'supra', arah: 'satu', jarak: [[0.8, 2.2], [0, 0], [4, 7.5]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.015, 1.023], trim: [[0.1, 0.6]] },
  { id: 'dtambah', lvl: 3, n: T('Kapal sudah berisi muatan lain', 'Ship already carrying other cargo', '船上已有其他货物'), k: T('Muat tambahan, lightship tidak boleh dipakai', 'Loading more, lightship must not be used', '加载货物，不可使用空船重量'),
    c: T('Kapal tiba dengan muatan batubara dari pelabuhan sebelumnya, lalu memuat lagi di sini. Muatan lama tidak ikut dihitung. Pakai selisih kedua survei, bukan lightship.', 'The ship arrives with coal from the previous port and loads more here. The earlier cargo is not counted. Use the difference between the two surveys, not the lightship.', '船舶载有上一港的煤炭抵达，并在此继续装货。原有货物不计入。应使用两次测量之差，而非空船重量。'),
    kapal: 'handy', arah: 'muat', jarak: [[0.6, 1.8], [0, 0], [3.5, 6.5]], buku: true, lcf: 'balik', kol: ['Draft', 'Displacement', 'TPC', 'MCTC', 'LCF (+F\u00a0/\u00a0−A)'], rt: 1.025, air: [1.012, 1.022], trim: [[0.8, 1.8], [0, 0.4]], sebagian: 'a' },
  { id: 'dminus', lvl: 3, n: T('Konstanta minus', 'Negative constant', '常数为负'), k: T('Ballast salah catat, harus disounding ulang', 'Ballast recorded wrongly, must be sounded again', '压载水记录有误，须重新测量'),
    c: T('Setelah survei awal dihitung, konstantanya ternyata minus. Itu tidak mungkin, berarti ada angka yang keliru. Cari sebabnya sebelum kapal dimuati.', 'After the initial survey the constant turns out to be negative. That is impossible, so a figure must be wrong. Find the cause before the ship is loaded.', '初次测量计算后，常数竟为负数。这不可能，说明有数字出错。请在装货前找出原因。'),
    kapal: 'handy', arah: 'muat', jarak: [[0.6, 1.8], [0, 0], [3.5, 6.5]], lcf: 'tengah', kol: BIASA, rt: 1.025, air: [1.012, 1.022], trim: [[1.2, 2.2], [0, 0.4]], minus: true },
];
const POSISI = { haluan: T('Haluan', 'Bow', '船首'), tengah: T('Tengah', 'Middle', '船中'), buritan: T('Buritan', 'Stern', '船尾') };
const SISI = { Ki: T('kiri', 'port', '左舷'), Ka: T('kanan', 'starboard', '右舷') };
const D = {
  H: T('Haluan rata-rata', 'Average bow draft', '船首平均吃水'), Tg: T('Tengah rata-rata', 'Average midship draft', '船中平均吃水'), B: T('Buritan rata-rata', 'Average stern draft', '船尾平均吃水'),
  lbm: T('Jarak antar angka haluan dan buritan', 'Distance between the bow and stern marks', '船首与船尾标志间距'), tb: T('Trim terbaca (buritan − haluan)', 'Apparent trim (stern − bow)', '观测纵倾（船尾 − 船首）'),
  h: T('Draft di FP', 'Draft at FP', 'FP 处吃水'), t: T('Draft di tengah kapal', 'Draft at midship', '船中处吃水'), b: T('Draft di AP', 'Draft at AP', 'AP 处吃水'), trim: T('Trim (AP − FP)', 'Trim (AP − FP)', '纵倾（AP − FP）'),
  fa: T('Rata-rata FP dan AP', 'Mean of FP and AP', 'FP 与 AP 的平均'), mm: T('Rata-rata dari rata-rata (mean of means)', 'Mean of means', '平均之平均（mean of means）'), qm: T('Quarter mean', 'Quarter mean', '加权平均吃水'),
  frak: T('Letaknya di antara dua baris (0 sampai 1)', 'Position between two rows (0 to 1)', '在两行之间的位置（0 到 1）'), disp: T('Displacement', 'Displacement', '排水量'), tpc: T('TPC', 'TPC', 'TPC'),
  lcfB: T('LCF seperti di tabel', 'LCF as in the table', '表中的 LCF'), lcf: T('LCF dari tengah kapal (plus = ke belakang)', 'LCF from midship (plus = aft)', 'LCF 距船中（正 = 向后）'),
  m1: T('MTC pada draft + 50 cm', 'MTC at draft + 50 cm', '吃水 + 50 cm 处的 MTC'), m2: T('MTC pada draft − 50 cm', 'MTC at draft − 50 cm', '吃水 − 50 cm 处的 MTC'), dm: T('Selisih MTC', 'MTC difference', 'MTC 差值'),
  k1: T('Koreksi trim pertama', 'First trim correction', '第一纵倾修正'), k2: T('Koreksi trim kedua', 'Second trim correction', '第二纵倾修正'), dt: T('Displacement setelah koreksi trim', 'Displacement after trim corrections', '纵倾修正后排水量'),
  da: T('Displacement setelah koreksi density', 'Displacement after density correction', '密度修正后排水量'), bal: T('Berat air ballast', 'Weight of ballast water', '压载水重量'), kur: T('Jumlah pengurang', 'Total deductions', '扣除合计'),
  qx: T('Quarter mean (draft extreme)', 'Quarter mean (extreme draft)', '加权平均吃水（extreme）'), qmMld: T('Draft moulded untuk membaca tabel', 'Moulded draft for reading the table', '查表用的型吃水'), qmKotak: T('Draft rata-rata', 'Mean draft', '平均吃水'),
  tD: T('TPC di draft sisi yang lebih dalam', 'TPC at the draft of the deeper side', '较深一侧吃水处的 TPC'), tS: T('TPC di draft sisi yang lebih dangkal', 'TPC at the draft of the shallower side', '较浅一侧吃水处的 TPC'), kl: T('Koreksi list', 'List correction', '横倾修正'), dl: T('Displacement setelah koreksi list', 'Displacement after the list correction', '横倾修正后排水量'),
  net: T('Displacement bersih', 'Net displacement', '净排水量'), kon: T('Konstanta kapal', "Ship's constant", '船舶常数'),
};
/** Angka tabel kapal pada draft s, disisipkan lurus di antara dua baris; NaN bila di luar kutipan. */
const sisip = (brs, s, k) => { const i = brs.findIndex((x) => x.s >= s - 1e-9); if (i < 1) return i === 0 && Math.abs(brs[0].s - s) < 1e-9 ? brs[0][k] : NaN; const [a, b] = [brs[i - 1], brs[i]]; return round(a[k] + ((b[k] - a[k]) * (s - a.s)) / (b.s - a.s), 9); }; // 9 desimal: sisa pecahan biner tidak menggeser pembulatan

function buatDraft(k, u) {
  const p = penyusun(); const K = KAPAL[k.kapal]; const lbp = u.des(K.L[0], K.L[1], 1); const satu = k.arah === 'satu'; const bongkar = k.arah === 'bongkar';
  const bobot = k.kotak ? 4 : 6; const lunas = k.moulded ? u.antara(14, 24) / 1000 : 0; // bobot draft tengah, sama dengan bobotTengah di draft.js
  const sebut = k.moulded ? ['draft moulded', 'moulded draft', '型吃水'] : k.kotak ? ['draft rata-rata', 'mean draft', '平均吃水'] : ['quarter mean', 'quarter mean', '加权平均吃水']; const besar1 = (x) => x[0].toUpperCase() + x.slice(1);
  const kata = (x) => x.map((y, i) => y.replaceAll('quarter mean', sebut[i]).replaceAll('Quarter mean', besar1(sebut[i])).replaceAll('加权平均吃水', sebut[i])); // draft yang dipakai membaca tabel
  const jarak = (k.jarak || [[0, 0], [0, 0], [0, 0]]).map(([a, b]) => u.des(a, b, 2)); const [jH, jT, jB] = jarak;
  // tabel hidrostatik kapal ini
  const s0 = 0.022 * lbp; const T0 = k.rt * 0.01 * K.ct * lbp * lbp * (1 + u.antara(-20, 20) / 1000); const uk = 182 / lbp; const lereng = K.datar ? 0.004 : 0.0207;
  const model = (s) => { const x = s - s0; const lcf = lbp * (K.datar ? -0.004 + 0.0006 * uk * x : -0.022 + 0.0033 * uk * x);
    return { s: round(s, 2), disp: round(100 * T0 * (s0 * 0.96 + x + (lereng * uk * x * x) / 2), 0), tpc: round(T0 * (1 + lereng * uk * x), 2), mtc: round(T0 * 9.03 * (lbp / 182) * (1 + 0.0218 * uk * x), 1), baca: round(k.lcf === 'ap' ? lbp / 2 - lcf : k.lcf === 'balik' ? -lcf : lcf, 2) }; };
  const keTengah = (x) => (k.lcf === 'ap' ? lbp / 2 - x : k.lcf === 'balik' ? -x : x);
  const kutip = (qm) => { const d = Math.floor(round(qm * 10, 6)) / 10; const br = (l) => l.map((x) => model(round(d + x, 2))); return { bawah: br([-0.5, -0.4]), kini: br([-0.1, 0, 0.1, 0.2]), atas: br([0.5, 0.6]) }; };

  /** penuh: false = kosong, true = penuh, 0.5 = berisi sebagian. Bacaan satu survei: dicari yang quarter mean-nya jatuh di antara dua baris tabel, tidak mepet ke salah satunya. */
  const survei = (i, penuh, diAngka) => {
    for (;;) {
      const [q1, q2] = penuh === 0.5 ? K.q[1].map((x, j) => (x + K.q[0][j]) / 2 + 0.002) : K.q[penuh ? 1 : 0]; const q = lbp * (q1 + (q2 - q1) * u.r()); const trim = u.des(k.trim[i][0], k.trim[i][1], 2); const lengkung = (k.lengkung ? u.antara(...k.lengkung[i]) : k.kotak ? (penuh ? 1 : -1) * u.antara(2, 6) : u.antara(-3, 3)) / 100;
      const m = trim / lbp; const rata = q + lunas - (lengkung * bobot) / (bobot + 2);
      const [h, t, b] = [rata - trim / 2, rata + lengkung, rata + trim / 2];
      const o = {};
      if (diAngka) {
        const arah = u.pilih([-1, 1]); const miring = k.list ? u.antara(55, 85) : u.antara(K.datar ? 1 : 2, K.datar ? 3 : 7); const dua = (x, f) => { const g = (arah * miring * f) / 200; return [round(x - g, 2), round(x + g, 2)]; };
        [o.haluanKi, o.haluanKa] = dua(h + m * jH, 0.5); [o.tengahKi, o.tengahKa] = dua(t + m * jT, 1); [o.buritanKi, o.buritanKa] = dua(b - m * jB, 0.7);
      } else Object.assign(o, { h: round(h, 3), t: round(t, 3), b: round(b, 3) });
      const [H1, T1, B1] = diAngka ? [(o.haluanKi + o.haluanKa) / 2, (o.tengahKi + o.tengahKa) / 2, (o.buritanKi + o.buritanKa) / 2] : [o.h, o.t, o.b];
      const mm = diAngka ? (B1 - H1) / (lbp - jH - jB) : 0; const qm = (H1 - mm * jH * !!diAngka + B1 + mm * jB * !!diAngka + bobot * (T1 - mm * jT * !!diAngka)) / (bobot + 2) - lunas;
      const f = (qm * 10) % 1;
      if (f < 0.12 || f > 0.88 || (diAngka && Math.abs(o.haluanKi - Math.round(o.haluanKi * 5) / 5) < 0.015)) continue; // garis air di gambar tidak tepat di tepi angka
      o.tabel = kutip(qm); o.brs = [...o.tabel.bawah, ...o.tabel.kini, ...o.tabel.atas]; o.rho = u.des(k.air[0], k.air[1], 3); if (o.rho === k.rt) continue;
      if (k.lapis) o.rho3 = u.pilih([[-5, 1, 4], [-4, -1, 5], [-3, -2, 5], [-6, 2, 4]]).map((x) => round(o.rho + x / 1000, 3)); // rata-ratanya tepat o.rho
      o.penuh = penuh; o.amp = u.antara(5, 13);
      return o;
    }
  };
  const A = survei(0, k.sebagian === 'a' ? 0.5 : bongkar || satu, true); const Z = satu ? null : survei(1, k.sebagian === 'b' ? 0.5 : !bongkar, false);

  if (k.freeboard) { A.geladak = u.des(0.083 * lbp, 0.087 * lbp, 2); A.fb = round(A.geladak - A.tengahKa, 2); } // tinggi garis geladak dari dasar kapal, dan freeboard kanan

  const pengurang = (o) => [['bal', o.balM && !o.tangki && [T('Volume air ballast', 'Ballast water volume', '压载水体积'), `${n0(o.balM)} m³`], o.balM && [T('Density air ballast', 'Ballast water density', '压载水密度'), `${fmt(o.balR, 3)} t/m³`]],
    ['fw', o.fw && [T('Air tawar', 'Fresh water', '淡水'), `${n0(o.fw)} MT`]], ['bb', o.bb && [T('Bahan bakar', 'Fuel', '燃油'), `${n0(o.bb)} MT`]], ['lain', o.lain && [T('Air di dasar tongkang', 'Bilge water in the barge', '驳船舱底水'), `${n0(o.lain)} MT`]]].flatMap(([, ...x]) => x.filter(Boolean));

  // ---------------------------------------------------------------- isian; x = 'a' atau 'b'
  const F = (x, o) => {
    const w = (n) => `${x}_${n}`; const V = (v, n) => v[w(n)]; const g = (z) => (id, f, cara, sat, des, tol, e = {}) => angka(w(id), z[id], sat, des, f, cara, { tol, ...e });
    const q = g(D); const baca = (kunci) => (v) => (kunci === 'haluanKi' && x === 'a' ? v.a_img : kunci === 'buritanKa' && k.ombak && x === 'a' ? v.a_omb : kunci === 'tengahKa' && k.freeboard && x === 'a' ? v.a_fb : o[kunci]);
    const dua = (kode, a, b) => q(kode, (v) => (baca(a)(v) + baca(b)(v)) / 2, (v) => `(${fmt(baca(a)(v), 2)} + ${fmt(baca(b)(v), 2)}) ÷ 2`, 'm', 3, 0.0011);
    const sel = (n) => (v) => sisip(o.brs, round(V(v, 'qm') + n, 4), 'mtc');
    const fr = (v) => pas(V(v, 'frak'), 3); const dBaris = (v, kol, n = 0, des = 0) => { const s = round(V(v, 'qm') + n, 4); const i = o.brs.findIndex((r) => r.s >= s - 1e-9); if (i < 1) return '–'; const [a, b] = [o.brs[i - 1][kol], o.brs[i][kol]]; return `${fmt(a, des)} + ${fr(v)} × (${fmt(b, des)} − ${a < 0 ? mnus(a, des) : fmt(a, des)})`; };
    const asal = (n) => (v) => { const s = round(V(v, 'qm') + n, 4); const i = o.brs.findIndex((r) => r.s >= s - 1e-9); if (i < 1) return null; const [a, b] = [o.brs[i - 1], o.brs[i]].map((r) => fmt(r.s, 2)); const h = `${pas(V(v, 'qm'), 4)} ${n < 0 ? '−' : '+'} 0,50 = ${pas(s, 4)} m`; // baris mana yang dipakai, dan kenapa
      return T(`${h}, di antara baris ${a} dan ${b}`, `${h}, between rows ${a} and ${b}`, `${h}，位于 ${a} 与 ${b} 两行之间`); };
    const lurus = !k.jarak || x === 'b'; // draft sudah di FP, tengah, dan AP
    const hv = (v) => (x === 'b' ? o.h : lurus ? V(v, 'H') : V(v, 'h')); const tv = (v) => (x === 'b' ? o.t : lurus ? V(v, 'Tg') : V(v, 't')); const bv = (v) => (x === 'b' ? o.b : lurus ? V(v, 'B') : V(v, 'b'));
    const m4 = (v) => pas(v, 4); const miring = k.list && x === 'a'; const [dDalam, dDangkal] = [Math.max(o.tengahKi, o.tengahKa), Math.min(o.tengahKi, o.tengahKa)];
    const rataQ = (id, l) => angka(w(id), l, 'm', 4, (v) => (V(v, 'mm') + tv(v)) / 2, (v) => `(${m4(V(v, 'mm'))} + ${m4(tv(v))}) ÷ 2`, { tol: 0.0011 });
    return {
      H: dua('H', 'haluanKi', 'haluanKa'), Tg: dua('Tg', 'tengahKi', 'tengahKa'), B: dua('B', 'buritanKi', 'buritanKa'),
      lbm: q('lbm', () => lbp - jH - jB, () => `${pas(lbp)} − ${mnus(jH)} − ${mnus(jB)}`, 'm', 2, 0.01),
      tb: q('tb', (v) => V(v, 'B') - V(v, 'H'), (v) => `${m4(V(v, 'B'))} − ${m4(V(v, 'H'))}`, 'm', 3, 0.0011, { minus: true }),
      h: q('h', (v) => V(v, 'H') - (V(v, 'tb') * jH) / V(v, 'lbm'), (v) => `${m4(V(v, 'H'))} − (${mnus(V(v, 'tb'))} × ${mnus(jH)} ÷ ${pas(V(v, 'lbm'))})`, 'm', 4, 0.0011, { minta: 3 }),
      t: q('t', (v) => V(v, 'Tg') - (V(v, 'tb') * jT) / V(v, 'lbm'), (v) => `${m4(V(v, 'Tg'))} − (${mnus(V(v, 'tb'))} × ${mnus(jT)} ÷ ${pas(V(v, 'lbm'))})`, 'm', 4, 0.0011, { minta: 3 }),
      b: q('b', (v) => V(v, 'B') + (V(v, 'tb') * jB) / V(v, 'lbm'), (v) => `${m4(V(v, 'B'))} + (${mnus(V(v, 'tb'))} × ${mnus(jB)} ÷ ${pas(V(v, 'lbm'))})`, 'm', 4, 0.0011, { minta: 3 }),
      trim: q('trim', (v) => bv(v) - hv(v), (v) => `${m4(bv(v))} − ${m4(hv(v))}`, 'm', 4, 0.0021, { minta: 3, minus: true }),
      fa: !k.kotak && q('fa', (v) => (hv(v) + bv(v)) / 2, (v) => `(${m4(hv(v))} + ${m4(bv(v))}) ÷ 2`, 'm', 4, 0.0011),
      mm: !k.kotak && q('mm', (v) => (V(v, 'fa') + tv(v)) / 2, (v) => `(${m4(V(v, 'fa'))} + ${m4(tv(v))}) ÷ 2`, 'm', 4, 0.0011),
      qx: k.moulded && rataQ('qx', D.qx),
      qm: k.moulded ? angka(w('qm'), D.qmMld, 'm', 4, (v) => V(v, 'qx') - lunas, (v) => `${m4(V(v, 'qx'))} − ${fmt(lunas, 3)}`, { tol: 0.0011 })
        : k.kotak ? angka(w('qm'), D.qmKotak, 'm', 4, (v) => (hv(v) + bv(v) + 4 * tv(v)) / 6, (v) => `(${m4(hv(v))} + ${m4(bv(v))} + 4 × ${m4(tv(v))}) ÷ 6`, { tol: 0.0011 }) : rataQ('qm', D.qm),
      frak: q('frak', (v) => (V(v, 'qm') - Math.floor(round(V(v, 'qm') * 10, 6)) / 10) / 0.1, (v) => { const d = Math.floor(round(V(v, 'qm') * 10, 6)) / 10; return `(${fmt(V(v, 'qm'), 4)} − ${fmt(d, 2)}) ÷ 0,10`; }, '', 3, 0.012),
      disp: q('disp', (v) => sisip(o.brs, V(v, 'qm'), 'disp'), (v) => dBaris(v, 'disp'), 'MT', 1, 6),
      tpc: q('tpc', (v) => sisip(o.brs, V(v, 'qm'), 'tpc'), (v) => dBaris(v, 'tpc', 0, 2), 't/cm', 2, 0.02),
      lcfB: k.lcf !== 'tengah' && q('lcfB', (v) => sisip(o.brs, V(v, 'qm'), 'baca'), (v) => dBaris(v, 'baca', 0, 2), 'm', 3, 0.011, { minta: 2, minus: true }),
      lcf: q('lcf', (v) => (k.lcf === 'tengah' ? sisip(o.brs, V(v, 'qm'), 'baca') : keTengah(V(v, 'lcfB'))), (v) => (k.lcf === 'tengah' ? dBaris(v, 'baca', 0, 2) : k.lcf === 'ap' ? `${pas(lbp)} ÷ 2 − ${pas(V(v, 'lcfB'))}` : `−1 × ${mnus(V(v, 'lcfB'))}`), 'm', 3, 0.011, { minta: 2, minus: true }),
      m1: q('m1', sel(0.5), (v) => dBaris(v, 'mtc', 0.5, 1), 't·m/cm', 2, 0.11, { minta: 1, asal: asal(0.5) }), m2: q('m2', sel(-0.5), (v) => dBaris(v, 'mtc', -0.5, 1), 't·m/cm', 2, 0.11, { minta: 1, asal: asal(-0.5) }),
      dm: q('dm', (v) => V(v, 'm1') - V(v, 'm2'), (v) => `${pas(V(v, 'm1'))} − ${pas(V(v, 'm2'))}`, 't·m/cm', 2, 0.16, { minta: 1 }),
      k1: angka(w('k1'), D.k1, 'MT', 3, (v) => (V(v, 'trim') * V(v, 'lcf') * V(v, 'tpc') * 100) / lbp, (v) => `${mnus(V(v, 'trim'), 4)} × ${mnus(V(v, 'lcf'))} × ${pas(V(v, 'tpc'))} × 100 ÷ ${pas(lbp)}`, { tol: 1, minta: 1, minus: true }),
      k2: angka(w('k2'), D.k2, 'MT', 3, (v) => (V(v, 'trim') ** 2 * 50 * V(v, 'dm')) / lbp, (v) => `${mnus(V(v, 'trim'), 4)}² × 50 × ${pas(V(v, 'dm'))} ÷ ${pas(lbp)}`, { tol: 0.3, minta: 1, minus: true }),
      dt: angka(w('dt'), D.dt, 'MT', 3, (v) => V(v, 'disp') + V(v, 'k1') + V(v, 'k2'), (v) => `${pas(V(v, 'disp'))} + ${mnus(V(v, 'k1'))} + ${pas(V(v, 'k2'))}`, { tol: 1, minta: 1 }),
      tD: miring && q('tD', () => model(dDalam).tpc, () => `${fmt(dDalam, 2)} m →`, 't/cm', 2, 0, { dariTabel: true }), tS: miring && q('tS', () => model(dDangkal).tpc, () => `${fmt(dDangkal, 2)} m →`, 't/cm', 2, 0, { dariTabel: true }),
      kl: miring && q('kl', (v) => 6 * (V(v, 'tD') - V(v, 'tS')) * (dDalam - dDangkal), (v) => `6 × (${fmt(V(v, 'tD'), 2)} − ${fmt(V(v, 'tS'), 2)}) × (${fmt(dDalam, 2)} − ${fmt(dDangkal, 2)})`, 'MT', 3, 0.06, { minta: 1 }),
      dl: miring && q('dl', (v) => V(v, 'dt') + V(v, 'kl'), (v) => `${pas(V(v, 'dt'))} + ${pas(V(v, 'kl'))}`, 'MT', 3, 1, { minta: 1 }),
      da: angka(w('da'), D.da, 'MT', 3, (v) => (V(v, miring ? 'dl' : 'dt') * (o.rho3 ? V(v, 'rho') : o.rho)) / k.rt, (v) => `${pas(V(v, miring ? 'dl' : 'dt'))} × ${fmt(o.rho3 ? V(v, 'rho') : o.rho, 3)} ÷ ${fmt(k.rt, 3)}`, { tol: 1, minta: 1 }),
      rho: o.rho3 && angka(w('rho'), T('Density air rata-rata', 'Average water density', '平均水密度'), 't/m³', 3, () => (o.rho3[0] + o.rho3[1] + o.rho3[2]) / 3, () => `(${o.rho3.map((x) => fmt(x, 3)).join(' + ')}) ÷ 3`, { tol: 0 }),
      bal: o.balM && angka(w('bal'), D.bal, 'MT', 3, (v) => (o.tangki ? V(v, 'balV') : o.balM) * o.balR, (v) => `${n0(o.tangki ? V(v, 'balV') : o.balM)} × ${fmt(o.balR, 3)}`, { tol: 0.6, minta: 1 }),
      kur: angka(w('kur'), D.kur, 'MT', 3, (v) => (o.balM ? V(v, 'bal') : 0) + (o.fw || 0) + (o.bb || 0) + (o.lain || 0), (v) => [o.balM && pas(V(v, 'bal')), o.fw && n0(o.fw), o.bb && n0(o.bb), o.lain && n0(o.lain)].filter(Boolean).join(' + '), { tol: 0.6, minta: 1 }),
      net: angka(w('net'), D.net, 'MT', 3, (v) => V(v, 'da') - V(v, 'kur'), (v) => `${pas(V(v, 'da'))} − ${pas(V(v, 'kur'))}`, { tol: 1.5, minta: 1 }),
    };
  };
  const alurMtc = (o, qm) => ({ jenis: 'mtc', sebut, qm, brs: o.brs, kol: [['mtc', k.kol[3], 1, 3]] }); // penjelasan bergerak di tabel: alur-tabel.js
  const alurBaca = (o, qm) => ({ jenis: 'baca', sebut, qm, brs: o.brs, kol: [['disp', k.kol[1], 0, 1], ['tpc', k.kol[2], 2, 2, 2], ['baca', k.kol[4], 2, 4]] });
  const fa = F('a', A); const gambarHidro = (o) => { const br = (x) => [fmt(x.s, 2), n0(x.disp), fmt(x.tpc, 2), fmt(x.mtc, 1), fmt(x.baca, 2)]; const s = ['m', 't', 't/cm', 't·m/cm', 'm'];
    return tabel(T(`Kutipan tabel hidrostatik kapal, density ${fmt(k.rt, 3)}`, `Extract of the ship hydrostatic table, density ${fmt(k.rt, 3)}`, `船舶静水力表摘录，密度 ${fmt(k.rt, 3)}`), k.kol.map((n, i) => [n, s[i]]), [...o.tabel.bawah.map(br), null, ...o.tabel.kini.map(br), null, ...o.tabel.atas.map(br)],
      k.lcf === 'ap' ? T('LCF diukur dari AP ke arah depan.', 'LCF is measured forward from AP.', 'LCF 从 AP 向前量起。') : k.lcf === 'balik' ? T('LCF: plus (F) di depan tengah kapal, minus (A) di belakangnya.', 'LCF: plus (F) forward of midship, minus (A) aft of it.', 'LCF：正（F）在船中之前，负（A）在其后。')
        : T('LCF diukur dari tengah kapal: minus di depan, plus di belakang.', 'LCF is measured from midship: minus forward, plus aft.', 'LCF 从船中量起：负在前，正在后。')); };
  const dDraft = (o, tanpa = []) => ['haluan', 'tengah', 'buritan'].flatMap((x) => ['Ki', 'Ka'].filter((s) => !tanpa.includes(x + s)).map((s) => [T(...[0, 1, 2].map((i) => `${POSISI[x][i]} ${SISI[s][i]}`)), `${fmt(o[x + s], 2)} m`]));
  const rhoData = (o) => [o.rho3 ? [T('Density air atas / tengah / bawah', 'Water density top / middle / bottom', '水密度 上 / 中 / 下'), o.rho3.map((x) => fmt(x, 3)).join(' / ')] : [T('Density air di samping kapal', 'Water density alongside', '船旁水密度'), `${fmt(o.rho, 3)} t/m³`], [T('Density tabel kapal', 'Table density', '表列密度'), `${fmt(k.rt, 3)} t/m³`]];
  const dKapal = [T('LBP', 'LBP', 'LBP'), `${pas(lbp)} m`];
  const soalLengkung = (x, naik) => { const hog = T('Hogging, bagian tengah naik', 'Hogging, the middle is higher', '中拱（hogging），中部上拱'); const sag = T('Sagging, bagian tengah turun', 'Sagging, the middle is lower', '中垂（sagging），中部下沉');
    return pilihan(u, `${x}_lkg`, T('Bagaimana lengkungan lambungnya?', 'How is the hull bent?', '船体如何弯曲？'), [...(naik ? [hog, sag] : [sag, hog]), T('Lurus, tidak melengkung', 'Straight, no bending', '平直，无弯曲')],
      T('Bandingkan draft tengah dengan rata-rata FP dan AP. Lebih kecil berarti hogging, lebih besar berarti sagging.', 'Compare the midship draft with the mean of FP and AP. Smaller means hogging, larger means sagging.', '比较船中吃水与 FP、AP 的平均值。较小为中拱，较大为中垂。')); };

  // ---------------------------------------------------------------- tahap survei pertama, langkah demi langkah
  p.tambah({ j: T('Urutan kerja', 'Order of work', '工作顺序'), cerita: k.c, data: [[T('Jenis kapal', 'Ship type', '船型'), K.n], dKapal], isi: [urutan(u, 'urut', T('Ketuk langkahnya sesuai urutan', 'Tap the steps in order', '按顺序点按步骤'), [
    T('Hentikan muat, bongkar, dan pompa ballast', 'Stop loading, discharging and ballast pumps', '停止装卸和压载泵'), T('Baca draft di enam titik', 'Read the draft at six points', '在六处读取吃水'), k.kotak ? T('Hitung draft rata-rata', 'Calculate the mean draft', '计算平均吃水') : T('Hitung quarter mean', 'Calculate the quarter mean', '计算加权平均吃水'),
    T('Baca tabel hidrostatik', 'Read the hydrostatic table', '查静水力表'), T('Koreksi trim', 'Correct for trim', '纵倾修正'), T('Koreksi density air', 'Correct for water density', '水密度修正'), T('Kurangi ballast, air tawar, dan bahan bakar', 'Deduct ballast, fresh water and fuel', '扣除压载水、淡水和燃油')])],
  bantu: T('Dari bacaan di lambung, ke tabel kapal, lalu koreksi, dan terakhir pengurang ({draftsurvey|draft survey}).', 'From the hull readings to the ship table, then the corrections, and finally the deductions ({draftsurvey|draft survey}).', '从船体读数到船舶表，再到修正，最后是扣除项（{draftsurvey|水尺计重}）。') });
  p.tambah({ j: T('Baca angka draft', 'Read the draft marks', '读取水尺标志'), draft: round(A.haluanKi * 100, 0), data: k.ombak ? [[T('Buritan kanan, rata-rata air tertinggi', 'Stern starboard, average highest water', '船尾右舷，最高水位平均'), `${fmt(A.buritanKa + A.amp / 100, 2)} m`], [T('Buritan kanan, rata-rata air terendah', 'Stern starboard, average lowest water', '船尾右舷，最低水位平均'), `${fmt(A.buritanKa - A.amp / 100, 2)} m`]] : k.freeboard ? [[T('Tinggi garis geladak dari dasar kapal', 'Deck line height above the ship bottom', '甲板线距船底高度'), `${fmt(A.geladak, 2)} m`], [T('Freeboard tengah kanan, diukur', 'Midship starboard freeboard, measured', '船中右舷干舷（实测）'), `${fmt(A.fb, 2)} m`]] : [],
    isi: [angka('a_img', T('Draft haluan kiri pada gambar', 'Bow port draft in the picture', '图中船首左舷吃水'), 'm', 2, () => A.haluanKi, () => { const d = bacaDariAtas(round(A.haluanKi * 100, 0)); return `${fmt(d.nilai / 100, 2)} m − ${d.turun} cm`; }, { tol: 0.02 }),
      k.ombak && angka('a_omb', T('Draft buritan kanan (tengahnya)', 'Stern starboard draft (midpoint)', '船尾右舷吃水（取中值）'), 'm', 2, () => A.buritanKa, () => `(${fmt(A.buritanKa + A.amp / 100, 2)} + ${fmt(A.buritanKa - A.amp / 100, 2)}) ÷ 2`, { tol: 0.005 }),
      k.freeboard && angka('a_fb', T('Draft tengah kanan', 'Midship starboard draft', '船中右舷吃水'), 'm', 2, () => A.geladak - A.fb, () => `${fmt(A.geladak, 2)} − ${fmt(A.fb, 2)}`, { tol: 0.005 })],
    bantu: k.freeboard ? T('Haluan: tepi bawah angka menunjukkan nilainya, dan tinggi satu angka 10 cm. Hitung turun dari angka yang masih tampak. Tengah kanan: draft = tinggi garis geladak − {freeboard|freeboard}.', 'Bow: the bottom edge of a figure marks its value, and each figure is 10 cm high. Count down from the figures still showing. Midship starboard: draft = deck line height − {freeboard|freeboard}.', '船首：数字下缘表示其数值，每个数字高 10 cm，从仍露出的数字向下推算。船中右舷：吃水 = 甲板线高度 − {freeboard|干舷}。') : T('Tepi bawah angka menunjukkan nilainya, dan tinggi satu angka 10 cm. Angka di bawah air tidak terlihat, jadi hitung turun dari angka yang masih tampak. Bila berombak, ambil tengah antara air tertinggi dan terendah.', 'The bottom edge of a figure marks its value, and each figure is 10 cm high. Figures under water cannot be seen, so count down from the ones still showing. In waves, take the midpoint between the highest and lowest water.', '数字下缘表示其数值，每个数字高 10 cm。水下的数字看不见，因此从仍露出的数字向下推算。有浪时取最高与最低水位的中间值。') });
  const kosongkan = ['haluanKi', k.ombak && 'buritanKa', k.freeboard && 'tengahKa'].filter(Boolean);
  p.tambah({ j: T('Rata-rata kiri dan kanan', 'Average of port and starboard', '左右舷平均'), pakai: ['a_img', k.ombak && 'a_omb', k.freeboard && 'a_fb'].filter(Boolean), data: dDraft(A, kosongkan), isi: [fa.H, fa.Tg, fa.B],
    bantu: T('Di setiap posisi: (kiri + kanan) ÷ 2.', 'At each position: (port + starboard) ÷ 2.', '每个位置：（左舷 + 右舷）÷ 2。') });
  if (k.jarak) {
    const letak = (n, plus, minus) => (k.buku ? `${fmt(Math.abs(n), 2).replace(',', '.')} m ${n >= 0 ? plus[1] : minus[1]}` : T(...[0, 1, 2].map((i) => `${fmt(Math.abs(n), 2)} m ${(n >= 0 ? plus : minus)[0][i]}`)));
    const tepat = T('Tepat di tengah kapal', 'Exactly at midship', '正好在船中');
    p.tambah({ j: T('Pindahkan ke FP, tengah, dan AP', 'Move to FP, midship and AP', '换算到 FP、船中和 AP'), pakai: ['a_H', 'a_Tg', 'a_B'], jarak, data: [dKapal,
      [T('Angka haluan', 'Bow marks', '船首标志'), letak(jH, [T('di belakang FP', 'aft of FP', '在 FP 之后'), 'aft of FP'], [T('di depan FP', 'forward of FP', '在 FP 之前'), 'fwd of FP'])],
      [T('Angka tengah', 'Midship marks', '船中标志'), jT ? letak(jT, [T('di belakang tengah kapal', 'aft of midship', '在船中之后'), 'aft of midship'], [T('di depan tengah kapal', 'forward of midship', '在船中之前'), 'fwd of midship']) : tepat],
      [T('Angka buritan', 'Stern marks', '船尾标志'), letak(jB, [T('di depan AP', 'forward of AP', '在 AP 之前'), 'fwd of AP'], [T('di belakang AP', 'aft of AP', '在 AP 之后'), 'aft of AP'])]],
    isi: [fa.lbm, fa.tb, fa.h, jT ? fa.t : diam(fa.t), fa.b],
    bantu: T('Tanda jarak: plus bila angka haluan di belakang FP, angka tengah di belakang tengah kapal, atau angka buritan di depan AP; selain itu minus. Jarak antar angka = LBP − jarak haluan − jarak buritan. Draft FP = haluan − trim terbaca × jarak haluan ÷ jarak antar angka. Draft tengah caranya sama. Draft AP ditambah, bukan dikurangi.',
      'Sign of the distances: plus when the bow marks are aft of FP, the midship marks aft of midship, or the stern marks forward of AP; otherwise minus. Distance between marks = LBP − bow distance − stern distance. Draft at FP = bow − apparent trim × bow distance ÷ distance between marks. Midship works the same way. For AP, add instead of subtract.',
      '距离的符号：船首标志在 FP 之后、船中标志在船中之后、船尾标志在 AP 之前时取正，否则取负。标志间距 = LBP − 船首距离 − 船尾距离。FP 吃水 = 船首 − 观测纵倾 × 船首距离 ÷ 标志间距。船中算法相同。AP 则为加，不是减。') });
  }
  const [ih, it, ib] = k.jarak ? ['a_h', 'a_t', 'a_b'] : ['a_H', 'a_Tg', 'a_B'];
  const buritanDalam = T('Buritan (belakang)', 'Stern (rear)', '船尾（后）'); const haluanDalam = T('Haluan (depan)', 'Bow (front)', '船首（前）'); const arahTrim = p.v[ib] > p.v[ih];
  p.tambah({ j: T('Trim', 'Trim', '纵倾'), pakai: [ih, ib], isi: [fa.trim, pilihan(u, 'a_dalam', T('Bagian mana yang lebih dalam?', 'Which end is deeper?', '哪一端更深？'), arahTrim ? [buritanDalam, haluanDalam] : [haluanDalam, buritanDalam],
    T('{trim|Trim} plus berarti buritan lebih dalam, minus berarti haluan lebih dalam.', 'Positive {trim|trim} means the stern is deeper, negative means the bow is deeper.', '{trim|纵倾}为正表示船尾更深，为负表示船首更深。'))],
  bantu: T('Trim = draft di AP − draft di FP. Bila haluan lebih dalam, hasilnya minus. Ketuk ± untuk mengubah tandanya.', 'Trim = draft at AP − draft at FP. When the bow is deeper the result is negative. Tap ± to change the sign.', '纵倾 = AP 吃水 − FP 吃水。船首更深时结果为负。点按 ± 可更改符号。') });
  const dLunas = k.moulded && [[T('Tebal pelat dasar (keel plate)', 'Keel plate thickness', '龙骨板厚度'), `${n0(lunas * 1000)} mm`]];
  p.tambah({ j: k.kotak ? D.qmKotak : T('Quarter mean', 'Quarter mean', '加权平均吃水'), pakai: [ih, it, ib], data: dLunas, isi: [fa.fa, k.lengkung && soalLengkung('a', k.lengkung[0][1] < 0), fa.mm, fa.qx, fa.qm],
    bantu: k.kotak ? T('Tongkang kotak yang lebarnya sama dari ujung ke ujung: (haluan + buritan + 4 × tengah) ÷ 6. Kapal biasa menyempit di kedua ujung, jadi memakai 6 × tengah lalu ÷ 8 ({quartermean|quarter mean}). Di Data Kapal, pilih bentuk lambungnya.', 'A box barge, equally wide from end to end: (bow + stern + 4 × midship) ÷ 6. An ordinary ship narrows at both ends, so it uses 6 × midship and ÷ 8 ({quartermean|quarter mean}). Choose the hull shape in the ship data.', '首尾等宽的箱形驳船：（船首 + 船尾 + 4 × 船中）÷ 6。普通船舶两端收窄，因此用 6 × 船中再 ÷ 8（{quartermean|加权平均吃水}）。请在船舶资料中选择船体形状。')
      : k.moulded ? T('Quarter mean = (FP + AP + 6 × tengah) ÷ 8, masih draft extreme. Ubah tebal pelat dasar ke meter (18 mm = 0,018 m), lalu kurangkan. Hasilnya {draftmoulded|draft moulded}, dan itulah yang dicari di tabel.', 'Quarter mean = (FP + AP + 6 × midship) ÷ 8, still the extreme draft. Convert the keel plate thickness to metres (18 mm = 0,018 m) and subtract it. The result is the {draftmoulded|moulded draft}, which is looked up in the table.', '加权平均吃水 =（FP + AP + 6 × 船中）÷ 8，仍为 extreme 吃水。将龙骨板厚度换算为米（18 mm = 0,018 m）后减去，得到{draftmoulded|型吃水}，用它查表。') : T('Rata-ratakan FP dan AP. Rata-ratakan lagi dengan draft tengah. Sekali lagi dengan draft tengah. Sama dengan (FP + AP + 6 × tengah) ÷ 8.', 'Average FP and AP. Average that with the midship draft. Then once more with the midship draft. This equals (FP + AP + 6 × midship) ÷ 8.', '先求 FP 与 AP 的平均，再与船中吃水平均，然后再与船中吃水平均一次。等于（FP + AP + 6 × 船中）÷ 8。') });
  const catatLcf = k.lcf === 'ap' ? T(' LCF dari tengah kapal = LBP ÷ 2 − LCF dari AP.', ' LCF from midship = LBP ÷ 2 − LCF from AP.', ' LCF 距船中 = LBP ÷ 2 − LCF 距 AP。') : k.lcf === 'balik' ? T(' Lalu balik tanda LCF-nya: minus menjadi plus, plus menjadi minus.', ' Then reverse the LCF sign: minus becomes plus, plus becomes minus.', ' 然后将 LCF 的符号反过来：负变正，正变负。') : T('', '', '');
  const bantuTabel = kata(T('Cari dua baris yang mengapit quarter mean. Letak = (quarter mean − baris atasnya) ÷ jarak antarbaris 0,10. Angka = baris pertama + letak × (baris kedua − baris pertama).', 'Find the two rows on either side of the quarter mean. Position = (quarter mean − upper row) ÷ row spacing 0,10. Value = first row + position × (second row − first row).', '找到夹住加权平均吃水的两行。位置 =（加权平均吃水 − 前一行）÷ 行距 0,10。数值 = 第一行 + 位置 ×（第二行 − 第一行）。')).map((x, i) => x + catatLcf[i]);
  p.tambah({ j: T('Tabel hidrostatik', 'Hydrostatic table', '静水力表'), pakai: ['a_qm'], data: k.lcf === 'ap' ? [dKapal] : [], gambar: gambarHidro(A), alur: alurBaca(A, p.v.a_qm), isi: [fa.frak, fa.disp, fa.tpc, fa.lcfB, fa.lcf], bantu: bantuTabel });
  p.tambah({ j: T('Selisih MTC', 'MTC difference', 'MTC 差值'), pakai: ['a_qm', 'a_frak'], gambar: gambarHidro(A), alur: alurMtc(A, p.v.a_qm), isi: [fa.m1, fa.m2, fa.dm],
    bantu: kata(T('Tambah dan kurangi quarter mean dengan 0,50 m, lalu baca {0} di kedua draft itu. Letaknya di antara dua baris sama dengan sebelumnya.', 'Add 0,50 m to and subtract it from the quarter mean, then read {0} at both drafts. The position between the rows is the same as before.', '将加权平均吃水加减 0,50 m，在两处吃水读取 {0}。在两行之间的位置与之前相同。')).map((x) => x.replace('{0}', k.kol[3])) });
  p.tambah({ j: T('Koreksi trim', 'Trim corrections', '纵倾修正'), pakai: ['a_trim', 'a_disp', 'a_tpc', 'a_lcf', 'a_dm'], data: [dKapal], isi: [fa.k1, fa.k2, fa.dt],
    bantu: T('Pertama = trim × LCF × TPC × 100 ÷ LBP, tandanya mengikuti trim dan LCF. Kedua = trim² × 50 × selisih MTC ÷ LBP, selalu plus. Keduanya ditambahkan ke displacement.', 'First = trim × LCF × TPC × 100 ÷ LBP, its sign follows trim and LCF. Second = trim² × 50 × MTC difference ÷ LBP, always positive. Add both to the displacement.', '第一 = 纵倾 × LCF × TPC × 100 ÷ LBP，符号随纵倾和 LCF。第二 = 纵倾² × 50 × MTC 差值 ÷ LBP，始终为正。两者都加到排水量上。') });
  if (k.list) {
    const [d1, d2] = [A.tengahKi, A.tengahKa].sort((x, y) => x - y); const br = (d) => [-0.01, 0, 0.01].map((g) => { const m = model(round(d + g, 2)); return [fmt(m.s, 2), fmt(m.tpc, 2)]; });
    p.tambah({ j: T('Koreksi list', 'List correction', '横倾修正'), pakai: ['a_dt'], data: [[T('Draft tengah kiri', 'Midship port draft', '船中左舷吃水'), `${fmt(A.tengahKi, 2)} m`], [T('Draft tengah kanan', 'Midship starboard draft', '船中右舷吃水'), `${fmt(A.tengahKa, 2)} m`]],
      gambar: tabel(T('Kutipan tabel TPC per 1 cm draft', 'Extract of the TPC table per 1 cm of draft', '每 1 cm 吃水的 TPC 表摘录'), [['Draft', 'm'], ['TPC', 't/cm']], [null, ...br(d1), null, ...br(d2), null]), isi: [fa.tD, fa.tS, fa.kl, fa.dl],
      bantu: T('Baca TPC di draft tengah kiri dan kanan. Koreksi = 6 × selisih TPC × selisih draft (m), hasilnya dalam MT dan selalu plus ({koreksiheel|koreksi list}). Kalkulator Draft Survey juga menghitungnya bila TPC kedua sisi diisi di Langkah 3.', 'Read the TPC at the midship port and starboard drafts. Correction = 6 × TPC difference × draft difference (m), in MT and always positive ({koreksiheel|list correction}). The Draft Survey calculator also calculates it when the TPC of both sides is filled in at Step 3.', '在船中左、右舷吃水处读取 TPC。修正 = 6 × TPC 差值 × 吃水差（m），单位 MT，始终为正（{koreksiheel|横倾修正}）。在水尺计重计算器第 3 步填写两舷 TPC 后，也会计算此项。') });
  }
  const kecil = T('Lebih kecil dari sebelum dikoreksi', 'Smaller than before the correction', '比修正前小'); const besar = T('Lebih besar dari sebelum dikoreksi', 'Larger than before the correction', '比修正前大');
  p.tambah({ j: T('Koreksi density air', 'Water density correction', '水密度修正'), pakai: [k.list ? 'a_dl' : 'a_dt'], data: rhoData(A), isi: [pilihan(u, 'a_efek', T('Displacement setelah dikoreksi akan…', 'After the correction the displacement will be…', '修正后的排水量将……'), A.rho < k.rt ? [kecil, besar, T('Tetap sama', 'Unchanged', '不变')] : [besar, kecil, T('Tetap sama', 'Unchanged', '不变')],
    T('Air yang lebih ringan dari air di tabel berarti berat yang dipindahkan juga lebih kecil, begitu pula sebaliknya.', 'Water lighter than the table water means a smaller displaced weight, and the other way round.', '水比表列水轻，则排开的重量也较小；反之亦然。')), fa.rho, fa.da],
  bantu: k.lapis ? T('Rata-ratakan ketiga density air. Lalu displacement × density air rata-rata ÷ density tabel.', 'Average the three water densities. Then displacement × average water density ÷ table density.', '先求三个水密度的平均值，然后排水量 × 平均水密度 ÷ 表列密度。') : T('Displacement × density air di samping kapal ÷ density tabel.', 'Displacement × water density alongside ÷ table density.', '排水量 × 船旁水密度 ÷ 表列密度。') });

  // pengurang diisi mundur dari displacement, supaya konstanta kapalnya wajar
  const konst = K.datar ? u.antara(6, 30) : lbp < 120 ? u.antara(25, 80) : u.antara(130, 380);
  let ls = K.datar ? 0 : round(K.ls * lbp * lbp, 0);
  const isiPengurang = (o, da, penuh) => { // tangki ballast kapal penuh hampir kosong
    if (K.datar) { o.lain = u.antara(4, 18); if (!ls) ls = round(da - konst - o.lain, 0); return; }
    // survei akhir: berkurang sedikit karena terpakai selama muat atau bongkar
    o.fw = o === Z ? A.fw - u.antara(2, 8) : u.antara(...K.fw); o.bb = o === Z ? A.bb - u.antara(3, 25) : u.antara(...K.bb); o.balR = u.pilih([1.025, 1.02, 1.022]); o.balM = penuh ? u.antara(120, 480) : round((da - ls - konst - o.fw - o.bb) / o.balR, 0);
  };
  isiPengurang(A, p.v.a_da, A.penuh);
  const salahCatat = k.minus ? u.antara(konst + 60, konst + 160) : 0; if (k.minus) { A.balAsli = A.balM; A.balM += salahCatat; }
  if (k.tangki) { // satu tangki terbaca 0 tetapi masih berisi sisa yang tidak terhisap
    const sisa = u.antara(3, 9); const bagi = [0.07, 0.24, 0.27, 0, 0.21].map((x) => (x ? round(A.balM * x * u.antara(95, 105) / 100, 0) : sisa)); bagi.push(A.balM - bagi.reduce((x, y) => x + y, 0));
    A.tangki = ['FPT', 'WBT 1 P/S', 'WBT 2 P/S', 'WBT 3 P/S', 'WBT 4 P/S', 'WBT 5 P/S'].map((n, i) => [n, i === 3 ? 0 : u.des(1.2, 9.5, 2), bagi[i]]);
    p.tambah({ j: T('Air ballast per tangki', 'Ballast water per tank', '各舱压载水'), gambar: tabel(T('Hasil sounding tangki ballast', 'Ballast tank soundings', '压载舱测深结果'), [[T('Tangki', 'Tank', '舱'), ''], ['Sounding', 'm'], ['Volume', 'm³']], A.tangki.map(([n, x, v]) => [n, fmt(x, 2), n0(v)]), T('P/S: jumlah tangki kiri dan kanan.', 'P/S: port and starboard tanks together.', 'P/S：左右舷舱合计。')),
      isi: [pilihan(u, 'a_nol', T('Sounding WBT 3 terbaca 0. Bagaimana mencatatnya?', 'WBT 3 sounds 0. How is it recorded?', 'WBT 3 测深为 0，应如何记录？'), [T(`Pakai volume tabelnya, ${sisa} m³`, `Use the table volume, ${sisa} m³`, `采用表中体积 ${sisa} m³`), T('Dianggap kosong, 0 m³', 'Treat it as empty, 0 m³', '视为空舱，0 m³'), T('Disamakan dengan tangki sebelahnya', 'Use the same volume as the next tank', '取与相邻舱相同的体积')],
        T('Sounding 0 belum tentu kosong. Air bisa tersisa di bawah pipa sounding, dan volumenya tertulis di tabel tangki ({sisaballast|sisa ballast}).', 'A sounding of 0 does not mean empty. Water can remain below the sounding pipe, and its volume is in the tank table ({sisaballast|residual ballast}).', '测深为 0 不一定是空舱。测深管下方可能仍有余水，其体积列在舱容表中（{sisaballast|残余压载水}）。')),
      angka('a_balV', T('Jumlah volume air ballast', 'Total ballast water volume', '压载水总体积'), 'm³', 0, () => A.balM, () => A.tangki.map(([, , v]) => n0(v)).join(' + '), { tol: 0 })],
      bantu: T('Jumlahkan volume semua tangki, termasuk yang sounding-nya 0.', 'Add the volumes of all tanks, including the one that sounds 0.', '将所有舱的体积相加，包括测深为 0 的舱。') });
  }
  const fa2 = F('a', A);
  const dLs = [T('Lightship', 'Lightship', '空船重量'), `${n0(ls)} MT`];
  const kon = (x, id = 'kon', net = `${x}_net`) => angka(id, D.kon, 'MT', 3, (v) => v[net] - ls, (v) => `${pas(v[net])} − ${n0(ls)}`, { tol: 1.5, minta: 1, minus: true });
  const bantuKur = T('Ballast = volume × density-nya. Jumlahkan semua pengurang, lalu kurangkan dari displacement. Konstanta = displacement bersih kapal kosong − lightship.', 'Ballast = volume × its density. Add up all deductions, then subtract them from the displacement. Constant = net displacement of the empty ship − lightship.', '压载水 = 体积 × 其密度。将所有扣除项相加，再从排水量中减去。常数 = 空船净排水量 − 空船重量。');
  p.tambah({ j: T('Pengurang dan displacement bersih', 'Deductions and net displacement', '扣除项与净排水量'), pakai: ['a_da', k.tangki && 'a_balV'].filter(Boolean), data: [...pengurang(A), !A.penuh && dLs], isi: [fa2.bal, fa2.kur, fa2.net, !A.penuh && kon('a', k.minus ? 'kon1' : 'kon')], bantu: bantuKur });
  let netA = 'a_net';
  if (k.minus) {
    netA = 'a_net2';
    p.tambah({ j: T('Konstanta minus', 'Negative constant', '常数为负'), pakai: ['kon1', 'a_da'], data: [[T('Volume ballast setelah disounding ulang', 'Ballast volume after re-sounding', '重新测量后的压载水体积'), `${n0(A.balAsli)} m³`], [T('Density air ballast', 'Ballast water density', '压载水密度'), `${fmt(A.balR, 3)} t/m³`], [T('Air tawar', 'Fresh water', '淡水'), `${n0(A.fw)} MT`], [T('Bahan bakar', 'Fuel', '燃油'), `${n0(A.bb)} MT`], dLs],
      isi: [pilihan(u, 'a_sebab', T('Penyebab yang paling mungkin', 'Most likely cause', '最可能的原因'), [T('Ballast dicatat terlalu banyak', 'Ballast recorded too high', '压载水记录过多'), T('Muatan belum dimasukkan', 'Cargo not yet entered', '尚未计入货物'), T('Lightship dicatat terlalu kecil', 'Lightship recorded too low', '空船重量记录过小')],
        T('Konstanta minus berarti yang dikurangkan terlalu banyak. Yang pertama diperiksa adalah ballast dan bahan bakar.', 'A negative constant means too much was deducted. Check ballast and fuel first.', '常数为负说明扣除过多。首先检查压载水和燃油。')),
      angka('a_kur2', D.kur, 'MT', 3, () => A.balAsli * A.balR + A.fw + A.bb, () => `${n0(A.balAsli)} × ${fmt(A.balR, 3)} + ${n0(A.fw)} + ${n0(A.bb)}`, { tol: 0.6, minta: 1 }), angka('a_net2', D.net, 'MT', 3, (v) => v.a_da - v.a_kur2, (v) => `${pas(v.a_da)} − ${pas(v.a_kur2)}`, { tol: 1.5, minta: 1 }), kon('a', 'kon', 'a_net2')],
      bantu: T('Hitung lagi pengurangnya dengan volume ballast yang baru. Konstanta seharusnya menjadi plus.', 'Recalculate the deductions with the new ballast volume. The constant should become positive.', '用新的压载水体积重新计算扣除项。常数应变为正数。') });
  }

  // ---------------------------------------------------------------- survei kedua: langkah yang sama, lebih ringkas
  const mt = T('Muatan', 'Cargo', '货物'); let muatan; let konLama;
  if (Z) {
    const fz = F('b', Z);
    p.tambah({ j: (k.kotak ? kata : (x) => x)(T('Survei akhir: trim dan quarter mean', 'Final survey: trim and quarter mean', '终次测量：纵倾与加权平均吃水')), cerita: k.sebagian === 'b' ? T('Bagian untuk pelabuhan ini sudah dibongkar. Draft dibaca lagi dan sudah dipindahkan ke FP, tengah, dan AP.', 'The part for this port has been discharged. The drafts are read again and already moved to FP, midship and AP.', '本港货物已卸完。再次读取吃水，并已换算到 FP、船中和 AP。') : bongkar ? T('Pembongkaran selesai dan palka kosong. Draft dibaca lagi dan sudah dipindahkan ke FP, tengah, dan AP.', 'Discharging is complete and the holds are empty. The drafts are read again and already moved to FP, midship and AP.', '卸货完成，货舱已空。再次读取吃水，并已换算到 FP、船中和 AP。') : T('Pemuatan selesai. Draft dibaca lagi dan sudah dipindahkan ke FP, tengah, dan AP.', 'Loading is complete. The drafts are read again and already moved to FP, midship and AP.', '装货完成。再次读取吃水，并已换算到 FP、船中和 AP。'),
      data: [[D.h, `${fmt(Z.h, 3)} m`], [D.t, `${fmt(Z.t, 3)} m`], [D.b, `${fmt(Z.b, 3)} m`], ...(dLunas || [])], isi: [fz.trim, fz.fa && diam(fz.fa), k.lengkung && soalLengkung('b', k.lengkung[1][1] < 0), fz.mm && diam(fz.mm), fz.qx, fz.qm], bantu: k.kotak ? T('Trim = AP − FP. Draft rata-rata = (FP + AP + 4 × tengah) ÷ 6.', 'Trim = AP − FP. Mean draft = (FP + AP + 4 × midship) ÷ 6.', '纵倾 = AP − FP。平均吃水 =（FP + AP + 4 × 船中）÷ 6。') : k.moulded ? T('Trim = AP − FP. Quarter mean = (FP + AP + 6 × tengah) ÷ 8. Kurangi tebal pelat dasar untuk mendapat draft moulded.', 'Trim = AP − FP. Quarter mean = (FP + AP + 6 × midship) ÷ 8. Deduct the keel plate thickness to get the moulded draft.', '纵倾 = AP − FP。加权平均吃水 =（FP + AP + 6 × 船中）÷ 8。减去龙骨板厚度得型吃水。') : T('Trim = AP − FP. Quarter mean = (FP + AP + 6 × tengah) ÷ 8.', 'Trim = AP − FP. Quarter mean = (FP + AP + 6 × midship) ÷ 8.', '纵倾 = AP − FP。加权平均吃水 =（FP + AP + 6 × 船中）÷ 8。') });
    p.tambah({ j: T('Survei akhir: tabel hidrostatik', 'Final survey: hydrostatic table', '终次测量：静水力表'), pakai: ['b_qm'], data: k.lcf === 'ap' ? [dKapal] : [], gambar: gambarHidro(Z), alur: alurMtc(Z, p.v.b_qm), isi: [diam(fz.frak), fz.disp, fz.tpc, fz.lcfB && diam(fz.lcfB), fz.lcf, diam(fz.m1), diam(fz.m2), fz.dm], bantu: bantuTabel });
    p.tambah({ j: T('Survei akhir: koreksi', 'Final survey: corrections', '终次测量：修正'), pakai: ['b_trim', 'b_disp', 'b_tpc', 'b_lcf', 'b_dm'], data: [dKapal, ...rhoData(Z)], isi: [fz.k1, fz.k2, fz.dt, fz.rho, fz.da],
      bantu: T('Koreksi trim pertama dan kedua, jumlahkan ke displacement, lalu kalikan density air ÷ density tabel. Density airnya bisa berubah, jadi pakai yang baru.', 'First and second trim corrections, add them to the displacement, then multiply by water density ÷ table density. The water density may have changed, so use the new one.', '第一和第二纵倾修正，加到排水量上，再乘以水密度 ÷ 表列密度。水密度可能已变，请用新的数值。') });
    isiPengurang(Z, p.v.b_da, Z.penuh); const fz2 = F('b', Z);
    p.tambah({ j: T('Survei akhir: displacement bersih', 'Final survey: net displacement', '终次测量：净排水量'), pakai: ['b_da'], data: [...pengurang(Z), !Z.penuh && dLs], isi: [fz2.bal, fz2.kur, fz2.net, !Z.penuh && kon('b')], bantu: bantuKur });
    const [x, y] = bongkar ? [netA, 'b_net'] : ['b_net', netA]; const ab = T('Displacement bersih awal − akhir', 'Initial − final net displacement', '初次 − 终次净排水量'); const ba = T('Displacement bersih akhir − awal', 'Final − initial net displacement', '终次 − 初次净排水量');
    muatan = { pakai: [netA, 'b_net'], isi: [pilihan(u, 'rumus', T('Rumus yang dipakai', 'Formula to use', '使用的公式'), [bongkar ? ab : ba, bongkar ? ba : ab, T('Displacement bersih akhir − lightship', 'Final net displacement − lightship', '终次净排水量 − 空船重量')], k.sebagian ? T('Muatan lain di kapal, lightship, dan konstanta ada di kedua survei, jadi semuanya terhapus saat dikurangkan.', 'The other cargo on board, the lightship and the constant are in both surveys, so they all cancel out in the subtraction.', '船上其他货物、空船重量和常数在两次测量中都存在，相减时全部抵消。') : bongkar ? T('Saat bongkar, kapal lebih berat di awal.', 'When discharging, the ship is heavier at the start.', '卸货时，船舶初始更重。') : T('Saat muat, kapal lebih berat di akhir. Konstanta ikut terhapus karena ada di kedua survei.', 'When loading, the ship is heavier at the end. The constant cancels out because it is in both surveys.', '装货时，船舶最终更重。常数在两次测量中都存在，因此相互抵消。')),
      angka('muatan', mt, 'MT', 3, (v) => v[x] - v[y], (v) => `${pas(v[x])} − ${pas(v[y])}`, { tol: 3, minta: 0 })], bantu: T('Kurangkan yang lebih ringan dari yang lebih berat.', 'Subtract the lighter one from the heavier one.', '用较重的减去较轻的。') };
  } else {
    konLama = konst; muatan = { pakai: ['a_net'], data: [dLs, [T('Konstanta dari survei terakhir', 'Constant from the last survey', '上次测量的常数'), `${n0(konst)} MT`]], isi: [pilihan(u, 'rumus', T('Rumus yang dipakai', 'Formula to use', '使用的公式'), [T('Displacement bersih − lightship − konstanta', 'Net displacement − lightship − constant', '净排水量 − 空船重量 − 常数'), T('Displacement bersih − lightship', 'Net displacement − lightship', '净排水量 − 空船重量'), T('Displacement bersih − lightship + konstanta', 'Net displacement − lightship + constant', '净排水量 − 空船重量 + 常数')], T('Konstanta adalah berat yang bukan muatan, jadi ikut dikurangkan.', 'The constant is weight that is not cargo, so it is deducted too.', '常数是非货物重量，因此也要扣除。')),
      angka('muatan', mt, 'MT', 3, (v) => v.a_net - ls - konst, (v) => `${pas(v.a_net)} − ${n0(ls)} − ${n0(konst)}`, { tol: 2, minta: 0 })], bantu: T('Yang tersisa setelah berat kapal kosong dan konstanta dikurangkan adalah muatan.', 'What remains after deducting the empty ship and the constant is the cargo.', '扣除空船重量和常数后，剩下的就是货物。') };
  }
  p.tambah({ j: T('Berat muatan', 'Cargo weight', '货物重量'), ...muatan });
  const tutup = persenDokumen(u, 'd_', p.v.muatan, (v) => v.muatan, 'MT');
  p.tambah({ j: T('Cocokkan dengan dokumen', 'Compare with the document', '与单证核对'), pakai: ['muatan'], data: [[T('Jumlah di bill of lading (B/L)', 'Bill of lading (B/L) quantity', '提单（B/L）数量'), `${n0(tutup.dok)} MT`]], isi: tutup.isi,
    bantu: T('Persen = selisih ÷ jumlah di B/L × 100.', 'Percentage = difference ÷ B/L quantity × 100.', '百分比 = 差额 ÷ 提单数量 × 100。') });
  return { ...p, uji: { k, lbp, bobot, lunas, jarak, ls, A, Z, konst, konLama } };
}

// ================================================================== dipakai paket.js dan tests/index.html
export const KASUS = { sounding: KASUS_SOUNDING, draft: KASUS_DRAFT };
export const cariKasus = (id) => [...KASUS_SOUNDING, ...KASUS_DRAFT].find((k) => k.id === id);
/** { kasus, tahap, v } — v = kunci semua isian. */
export function buatPaket(id, benih) {
  const kasus = cariKasus(id); const u = undian(benih);
  const p = kasus.id[0] === 's' ? buatSounding(kasus, u) : buatDraft(kasus, u);
  return { kasus, tahap: p.tahap, v: p.v, uji: p.uji };
}
