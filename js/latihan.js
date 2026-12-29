// Tampilan Panduan › Latihan: Campuran & Pengetahuan (pilihan ganda), Hitungan (jawaban diketik, pembahasan per langkah), dan Draft Survey (keduanya).
// Paket Lengkap (satu kasus dari awal sampai akhir) ada di paket.js.
// Soal pengetahuan ada di soal.js; semua soal draft survey ada di soal-draft.js. Angka soal hitungan dibuat acak di sini dan rumusnya sama dengan Kalkulator (calc.js).
import { esc, fmt, round, parseNum, isNum } from './util.js';
import { hitung } from './calc.js';
import { isiIstilah } from './tandai-istilah.js';
import { SOAL } from './soal.js';
import { HITUNGAN_DRAFT, SOAL_DRAFT, SOAL_HITUNG_DRAFT } from './soal-draft.js';
import { bhs } from './latihan-bahasa.js';
import { bahasa } from './bahasa.js';
import { PERMAINAN, mainkan, skorMain } from './permainan.js';
import { bukaPaket, htmlMenuPaket, paketTerbuka } from './paket.js';

const acak = (n) => Math.floor(Math.random() * n);
const antara = (a, b) => a + acak(b - a + 1);
const kocok = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = acak(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ------------------------------------------------------------------ soal hitungan singkat (pilihan ganda, untuk Campuran)
export const SOAL_HITUNG = [
  () => {
    const t = 5000 + acak(6000); const m = 10 * (5 + acak(30));
    const j = t + m;
    return [
      `Tabel dihitung dari dasar tangki. Tinggi cairan rata-rata ${fmt(t, 0)} mm dan tinggi meja ukur ${m} mm. Berapa tinggi terkoreksinya?`,
      [`${fmt(j, 0)} mm`, `${fmt(t - m, 0)} mm`, `${fmt(t, 0)} mm`, `${fmt(t + m * 10, 0)} mm`],
      `Tinggi terkoreksi = ${fmt(t, 0)} + ${m} = ${fmt(j, 0)} mm, dihitung dari dasar tangki ({meja|meja ukur}).`,
    ];
  },
  () => { // tabel yang titik nolnya meja ukur: tinggi meja tidak ditambahkan
    const t = 5000 + acak(6000); const m = 10 * (5 + acak(30));
    return [
      `Tabel dihitung dari meja ukur. Tinggi cairan rata-rata ${fmt(t, 0)} mm dan tinggi meja ukur ${m} mm. Tinggi berapa yang dicari di tabel?`,
      [`${fmt(t, 0)} mm`, `${fmt(t + m, 0)} mm`, `${fmt(t - m, 0)} mm`, `${fmt(t + m * 10, 0)} mm`],
      `Tetap ${fmt(t, 0)} mm. Bacaan dan tabel sama-sama mulai dari {meja|meja ukur}, jadi tinggi meja tidak ditambahkan.`,
    ];
  },
  () => {
    const v1 = 1000000 + acak(900) * 1000; const d = 2000 + acak(10) * 100; const s = 2 + acak(3);
    const j = v1 + (s / 10) * d;
    return [
      `V1 = ${fmt(v1, 0)} L, V2 = ${fmt(v1 + d, 0)} L, sisa ${s} mm. Berapa volumenya dengan interpolasi?`,
      [`${fmt(j, 0)} L`, `${fmt(v1 + s * d, 0)} L`, `${fmt(v1 + d / 2, 0)} L`, `${fmt(v1 + d, 0)} L`],
      `${fmt(v1, 0)} + (${s} ÷ 10) × ${fmt(d, 0)} = ${fmt(j, 0)} L ({interpolasi|interpolasi}).`,
    ];
  },
  () => {
    const v = 500 + acak(50) * 10; const r = round(0.88 + acak(20) / 1000, 3);
    const j = round(v * r, 3);
    return [
      `Volume ${fmt(v, 0)} KL dengan density ${fmt(r, 3)} MT/KL. Berapa beratnya?`,
      [`${fmt(j, 3)} MT`, `${fmt(v / r, 3)} MT`, `${fmt(j * 10, 3)} MT`, `${fmt(v + r, 3)} MT`],
      `Berat = ${fmt(v, 0)} × ${fmt(r, 3)} = ${fmt(j, 3)} MT ({density|density}).`,
    ];
  },
];

// ------------------------------------------------------------------ latihan hitungan (jawaban diketik)
const n0 = (v) => fmt(v, 0);
const pas = (v, d) => fmt(v, d, true); // tanpa nol di belakang
const MUAI = 0.0000348;
const perCm = (d) => (Math.PI / 4) * d * d * 10; // liter per cm pada silinder tegak bergaris tengah d meter
const sukuTangki = () => {
  const d = antara(12, 30);
  const h = antara(400, 1400); // baris cm
  const isi = perCm(d);
  return { d, h, v1: Math.round(isi * h), v2: Math.round(isi * (h + 1)) };
};

/**
 * Tiap pembuat soal menghasilkan { jenis, tanya, data: [[nama, nilai]], satuan, jawab, des, tol, petunjuk, langkah: [teks] }.
 * des = desimal jawaban, tol = selisih yang masih dianggap benar (beda pembulatan).
 */
export const HITUNGAN = {
  dasar: [
    () => {
      const a = antara(3000, 13000); const t = kocok([a, a + antara(0, 2), a + antara(1, 3)]);
      const j = round((t[0] + t[1] + t[2]) / 3, 0);
      return { jenis: 'Tinggi rata-rata', tanya: 'Berapa tinggi cairan rata-ratanya? Bulatkan ke 1 mm.',
        data: [['Simplo', `${n0(t[0])} mm`], ['Duplo', `${n0(t[1])} mm`], ['Triplo', `${n0(t[2])} mm`]],
        satuan: 'mm', jawab: j, des: 0, tol: 0, petunjuk: 'Jumlahkan ketiganya, lalu bagi 3.',
        langkah: [
          `${n0(t[0])} + ${n0(t[1])} + ${n0(t[2])} = ${n0(t[0] + t[1] + t[2])}`,
          `${n0(t[0] + t[1] + t[2])} ÷ 3 = ${fmt((t[0] + t[1] + t[2]) / 3, 2)}`, `Dibulatkan ke 1 mm: <b>${n0(j)} mm</b>`,
        ] };
    },
    () => {
      const a = antara(420, 560) / 10; const s = [a, round(a - antara(0, 9) / 10, 1), round(a - antara(5, 20) / 10, 1)];
      const jml = round(s[0] + s[1] + s[2], 1); const j = round(jml / 3, 1);
      return { jenis: 'Suhu rata-rata', tanya: 'Berapa suhu cairan rata-ratanya? Bulatkan ke 0,1 °C.',
        data: [['Atas', `${fmt(s[0], 1)} °C`], ['Tengah', `${fmt(s[1], 1)} °C`], ['Bawah', `${fmt(s[2], 1)} °C`]],
        satuan: '°C', jawab: j, des: 1, tol: 0, petunjuk: 'Jumlahkan ketiganya, lalu bagi 3.',
        langkah: [`${s.map((x) => fmt(x, 1)).join(' + ')} = ${fmt(jml, 1)}`, `${fmt(jml, 1)} ÷ 3 = ${fmt(jml / 3, 2)}`, `Dibulatkan ke 0,1 °C: <b>${fmt(j, 1)} °C</b>`] };
    },
    () => {
      const t = antara(4000, 13000); const m = antara(5, 40) * 5;
      return { jenis: 'Tinggi terkoreksi', tanya: 'Berapa tinggi terkoreksinya?',
        data: [['Tinggi cairan rata-rata', `${n0(t)} mm`], ['Tinggi meja ukur', `${m} mm`], ['Titik nol tabel', 'Dasar tangki']],
        satuan: 'mm', jawab: t + m, des: 0, tol: 0, petunjuk: 'Tabel dihitung dari dasar tangki, jadi tinggi meja ukur ditambahkan.',
        langkah: [`{terkoreksi|Tinggi terkoreksi} = tinggi rata-rata + tinggi meja ukur`, `${n0(t)} + ${m} = <b>${n0(t + m)} mm</b>`] };
    },
    () => {
      const t = antara(4000, 13000); const m = antara(5, 40) * 5;
      return { jenis: 'Tinggi untuk tabel', tanya: 'Tinggi berapa yang dicari di tabel?',
        data: [['Tinggi cairan rata-rata', `${n0(t)} mm`], ['Tinggi meja ukur', `${m} mm`], ['Titik nol tabel', 'Meja ukur']],
        satuan: 'mm', jawab: t, des: 0, tol: 0, petunjuk: 'Lihat titik nol tabelnya. Bacaan pita juga mulai dari meja ukur.',
        langkah: ['Bacaan dan tabel sama-sama mulai dari {meja|meja ukur}', `Tinggi meja ${m} mm tidak ditambahkan: <b>${n0(t)} mm</b>`] };
    },
    () => {
      const ac = antara(11000, 16000); const u = antara(900, 6000);
      return { jenis: 'Ullage ke tinggi cairan', tanya: 'Berapa tinggi cairan dari meja ukur?', data: [['Tinggi acuan (reference height)', `${n0(ac)} mm`], ['Ullage', `${n0(u)} mm`]],
        satuan: 'mm', jawab: ac - u, des: 0, tol: 0, petunjuk: 'Ullage adalah ruang kosong di atas cairan.',
        langkah: [`Tinggi cairan = tinggi acuan − {ullage|ullage}`, `${n0(ac)} − ${n0(u)} = <b>${n0(ac - u)} mm</b>`] };
    },
    () => {
      const t = antara(400, 1300) * 10 + antara(1, 9);
      return { jenis: 'Membaca tabel', tanya: 'Baris tabel berapa cm yang dibaca sebagai V1?', data: [['Tinggi terkoreksi', `${n0(t)} mm`]],
        satuan: 'cm', jawab: Math.floor(t / 10), des: 0, tol: 0, petunjuk: 'Ubah ke cm, lalu buang angka di belakang koma.',
        langkah: [
          `${n0(t)} mm = ${fmt(t / 10, 1)} cm`, `V1 adalah baris cm: <b>${n0(Math.floor(t / 10))} cm</b>`,
          `Sisa ${t % 10} mm dihitung dengan {interpolasi|interpolasi} atau {fraksi|tabel fraksi}`,
        ] };
    },
    () => {
      const h = antara(40, 130) * 100;
      return { jenis: 'Titik sampling', tanya: 'Titik atas diambil 1/10 kedalaman di bawah permukaan. Berapa mm jaraknya dari permukaan?', data: [['Tinggi cairan', `${n0(h)} mm`]],
        satuan: 'mm', jawab: h / 10, des: 0, tol: 0, petunjuk: 'Bagi tinggi cairan dengan 10.',
        langkah: [`${n0(h)} ÷ 10 = <b>${n0(h / 10)} mm</b> di bawah permukaan`, `Titik bawah kebalikannya: ${n0(h / 10)} mm dari dasar. Lihat {titik|titik atas, tengah, bawah}`] };
    },
    () => {
      const per = antara(2, 10) * 50; const n = 5;
      return { jenis: 'Volume contoh', tanya: 'Contoh diambil dari 5 titik dengan volume sama. Berapa mL yang diambil di setiap titik?',
        data: [['Contoh yang dibutuhkan', `${n0(per * n)} mL`], ['Jumlah titik', '5']],
        satuan: 'mL', jawab: per, des: 0, tol: 0, petunjuk: 'Volume setiap titik harus sama.',
        langkah: [`${n0(per * n)} ÷ 5 = <b>${n0(per)} mL</b> per titik`, 'Kelimanya dicampur menjadi {gabungan|composite sample}'] };
    },
    () => {
      const mt = round(antara(250000, 3900000) / 1000, 3);
      return { jenis: 'MT ke KGM', tanya: 'Berapa beratnya dalam KGM?', data: [['Berat', `${fmt(mt, 3)} MT`]],
        satuan: 'KGM', jawab: round(mt * 1000, 0), des: 0, tol: 0, petunjuk: '1 MT = 1.000 KGM.',
        langkah: [`${fmt(mt, 3)} × 1.000 = <b>${n0(mt * 1000)} KGM</b> ({satuan|KL, MT, dan KGM})`] };
    },
  ],
  menengah: [
    () => {
      const { h, v1, v2 } = sukuTangki(); const s = antara(1, 9); const j = round(v1 + (s / 10) * (v2 - v1), 1);
      return { jenis: 'Interpolasi', tanya: 'Berapa V app-nya? Boleh dibulatkan ke 1 liter.',
        data: [['Tinggi terkoreksi', `${n0(h * 10 + s)} mm`], [`V1 (${fmt(h / 100, 2)} m)`, `${n0(v1)} L`], [`V2 (${fmt((h + 1) / 100, 2)} m)`, `${n0(v2)} L`]],
        satuan: 'L', jawab: j, des: 1, tol: 1, petunjuk: 'V app = V1 + (sisa mm ÷ 10) × (V2 − V1)',
        langkah: [
          `Sisa mm: ${n0(h * 10 + s)} − ${n0(h * 10)} = ${s} mm`, `V2 − V1 = ${n0(v2 - v1)} L`,
          `(${s} ÷ 10) × ${n0(v2 - v1)} = ${pas((s / 10) * (v2 - v1), 1)} L`, `${n0(v1)} + ${pas((s / 10) * (v2 - v1), 1)} = <b>${pas(j, 1)} L</b>`,
        ] };
    },
    () => {
      const { d, h, v1 } = sukuTangki(); const s = antara(1, 9); const vf = round((perCm(d) / 10) * s, 1); const j = round(v1 + vf, 1);
      return { jenis: 'Tabel fraksi', tanya: 'Berapa V app-nya?',
        data: [['Tinggi terkoreksi', `${n0(h * 10 + s)} mm`], [`Tabel ${fmt(h / 100, 2)} m`, `${n0(v1)} L`], [`Tabel fraksi ${s} mm`, `${fmt(vf, 1)} L`]],
        satuan: 'L', jawab: j, des: 1, tol: 1, petunjuk: 'V app = volume baris cm + volume fraksi.',
        langkah: [`V app = V tabel + V {fraksi|fraksi}`, `${n0(v1)} + ${fmt(vf, 1)} = <b>${fmt(j, 1)} L</b>`] };
    },
    () => {
      const sk = antara(28, 40); const s = antara(sk * 10 + 50, 580) / 10; const f = round(1 + (s - sk) * MUAI, 5);
      return { jenis: 'Faktor koreksi', tanya: 'Berapa faktor koreksi tangkinya? Bulatkan 5 desimal.',
        data: [['Suhu cairan', `${fmt(s, 1)} °C`], ['Suhu kalibrasi', `${sk} °C`], ['Koefisien muai', '0,0000348 per °C']],
        satuan: '', jawab: f, des: 5, tol: 0.00001, petunjuk: 'Faktor = 1 + (suhu cairan − suhu kalibrasi) × koefisien muai',
        langkah: [
          `Selisih suhu: ${fmt(s, 1)} − ${sk} = ${fmt(s - sk, 1)} °C`, `${fmt(s - sk, 1)} × 0,0000348 = ${fmt((s - sk) * MUAI, 8)}`,
          `1 + ${fmt((s - sk) * MUAI, 8)} → <b>${fmt(f, 5)}</b> ({faktor|faktor koreksi tangki})`,
        ] };
    },
    () => {
      const v = antara(800, 5200) * 1000 + antara(1, 999); const f = round(1 + antara(10, 90) / 100000, 5); const j = round(v * f, 3);
      return { jenis: 'V obs', tanya: 'Berapa V obs-nya? Boleh dibulatkan ke 1 liter.', data: [['V app', `${n0(v)} L`], ['Faktor koreksi', fmt(f, 5)]],
        satuan: 'L', jawab: j, des: 3, tol: 1, petunjuk: 'V obs = V app × faktor koreksi',
        langkah: [`${n0(v)} × ${fmt(f, 5)} = <b>${fmt(j, 3)} L</b>`, `Dalam KL: ${fmt(round(j / 1000, 3), 3)} KL ({vobs|V obs} ÷ 1.000)`] };
    },
    () => {
      const kl = round(antara(500000, 4500000) / 1000, 3); const r = round(antara(8850, 9100) / 10000, 4); const mt = round(kl * r, 3);
      return { jenis: 'Volume ke berat', tanya: 'Berapa beratnya dalam MT? Bulatkan 3 desimal.', data: [['Volume', `${fmt(kl, 3)} KL`], ['Density', `${fmt(r, 4)} MT/KL`]],
        satuan: 'MT', jawab: mt, des: 3, tol: 0.002, petunjuk: 'Berat = volume × density',
        langkah: [`${fmt(kl, 3)} × ${fmt(r, 4)} = <b>${fmt(mt, 3)} MT</b>`, `Dalam {satuan|KGM}: ${n0(round(mt * 1000, 0))} KGM`] };
    },
    () => {
      const lab = antara(3, 5) * 5; const t = antara(45, 56); const r = round(antara(9120, 9220) / 10000 - (lab - 15) * 0.0007, 4); const j = round(r - 0.00068 * (t - lab), 4);
      return { jenis: 'Koreksi density', tanya: 'Berapa perkiraan density pada suhu cairan? Bulatkan 4 desimal.',
        data: [['Density laboratorium', `${fmt(r, 4)} pada ${lab} °C`], ['Suhu cairan', `${t} °C`], ['Perubahan per °C', '0,00068']],
        satuan: 'MT/KL', jawab: j, des: 4, tol: 0.0001, petunjuk: 'Makin panas, density makin kecil. Kurangi sebanyak selisih suhu × 0,00068.',
        langkah: [
          `Selisih suhu: ${t} − ${lab} = ${t - lab} °C`, `${t - lab} × 0,00068 = ${fmt((t - lab) * 0.00068, 5)}`,
          `${fmt(r, 4)} − ${fmt((t - lab) * 0.00068, 5)} = <b>${fmt(j, 4)} MT/KL</b> ({konversidensity|koreksi density})`,
        ] };
    },
    () => {
      const d = antara(10, 30); const j = perCm(d);
      return { jenis: 'Volume per cm', tanya: 'Kira-kira berapa liter isi setiap 1 cm tinggi cairan? Bulatkan ke liter.',
        data: [['Bentuk tangki', 'Silinder tegak'], ['Garis tengah (diameter)', `${d} m`]],
        satuan: 'L', jawab: round(j, 0), des: 0, tol: j * 0.002, petunjuk: 'Isi per cm ≈ 7,854 × D² liter (D dalam meter).',
        langkah: [`D² = ${d} × ${d} = ${n0(d * d)}`, `7,854 × ${n0(d * d)} ≈ <b>${n0(j)} L</b> per cm`, 'Pakai angka ini untuk memeriksa kewajaran selisih dua baris {kapasitas|tabel}'] };
    },
    () => {
      const kl = antara(20, 90) * 50; const r = round(antara(880, 915) / 1000, 3); const mt = round(kl * r, 3);
      return { jenis: 'Berat ke volume', tanya: 'Berapa KL ruang yang dibutuhkan? Bulatkan ke 1 KL.', data: [['Berat', `${fmt(mt, 3)} MT`], ['Density', `${fmt(r, 3)} MT/KL`]],
        satuan: 'KL', jawab: kl, des: 0, tol: 0.5, petunjuk: 'Volume = berat ÷ density',
        langkah: [`${fmt(mt, 3)} ÷ ${fmt(r, 3)} = <b>${n0(kl)} KL</b>`, 'Kebalikan dari menghitung berat: dibagi {density|density}'] };
    },
    () => {
      const v = antara(800, 4200) * 1000 + antara(1, 999); const air = antara(20, 160) * 100 + antara(1, 99);
      return { jenis: 'Air bebas di dasar tangki', tanya: 'Berapa volume minyaknya tanpa air bebas?', data: [['V app', `${n0(v)} L`], ['Volume air bebas dari tabel', `${n0(air)} L`]],
        satuan: 'L', jawab: v - air, des: 0, tol: 0, petunjuk: 'Air bukan barang, jadi volumenya dikurangkan.',
        langkah: [`${n0(v)} − ${n0(air)} = <b>${n0(v - air)} L</b>`, 'Tinggi airnya dibaca dengan {pastaair|pasta air}'] };
    },
    () => {
      const { h, v1, v2 } = sukuTangki(); const s = antara(1, 9); const u = 1600 - h; const j = round(v2 - (s / 10) * (v2 - v1), 1);
      return { jenis: 'Tabel ullage',
        tanya: 'Tabel ini berisi ullage, jadi volumenya mengecil ke bawah. Berapa V app-nya? Boleh dibulatkan ke 1 liter.',
        data: [['Ullage', `${n0(u * 10 + s)} mm`], [`Tabel ${n0(u)} cm`, `${n0(v2)} L`], [`Tabel ${n0(u + 1)} cm`, `${n0(v1)} L`]],
        satuan: 'L', jawab: j, des: 1, tol: 1, petunjuk: 'Kurangi volume baris cm sebanyak (sisa mm ÷ 10) × selisih kedua baris.',
        langkah: [
          `Sisa mm: ${n0(u * 10 + s)} − ${n0(u * 10)} = ${s} mm`, `(${s} ÷ 10) × ${n0(v2 - v1)} = ${pas((s / 10) * (v2 - v1), 1)} L`,
          `${n0(v2)} − ${pas((s / 10) * (v2 - v1), 1)} = <b>${pas(j, 1)} L</b>`, 'Makin besar {ullage|ullage}, makin sedikit isinya',
        ] };
    },
    () => {
      const t = antara(3000, 11000); const k = antara(8, 55);
      return { jenis: 'Koreksi trim tangki kapal', tanya: 'Berapa tinggi yang dipakai untuk membaca tabel tangki kapal?',
        data: [['Bacaan sounding rata-rata', `${n0(t)} mm`], ['Koreksi trim dari tabel', `−${k} mm`]],
        satuan: 'mm', jawab: t - k, des: 0, tol: 0, petunjuk: 'Koreksinya minus, jadi bacaannya berkurang.',
        langkah: [`${n0(t)} − ${k} = <b>${n0(t - k)} mm</b>`, 'Kapal jarang benar-benar rata, jadi periksa dulu {trim|trim dan list}'] };
    },
    () => {
      const kl = round(antara(600000, 4200000) / 1000, 3); const vcf = antara(9820, 9895) / 10000; const j = round(kl * vcf, 3);
      return { jenis: 'Volume pada 15 °C', tanya: 'Berapa volumenya pada 15 °C? Bulatkan 3 desimal.', data: [['Volume pada suhu cairan', `${fmt(kl, 3)} KL`], ['VCF dari tabel', fmt(vcf, 4)]],
        satuan: 'KL', jawab: j, des: 3, tol: 0.002, petunjuk: 'Volume 15 °C = volume pada suhu cairan × VCF',
        langkah: [`${fmt(kl, 3)} × ${fmt(vcf, 4)} = <b>${fmt(j, 3)} KL</b>`, 'Suhu cairan di atas 15 °C, jadi volumenya mengecil'] };
    },
    () => {
      const kl = antara(700, 4200); const bsw = antara(5, 60) / 100; const j = round(kl * (1 - bsw / 100), 3);
      return { jenis: 'Potongan BSW', tanya: 'Berapa volume bersihnya setelah air dan endapan dikurangi? Bulatkan 3 desimal.',
        data: [['Volume pada 15 °C', `${n0(kl)} KL`], ['BSW', `${fmt(bsw, 2)}%`]],
        satuan: 'KL', jawab: j, des: 3, tol: 0.002, petunjuk: 'Volume bersih = volume × (1 − BSW ÷ 100)',
        langkah: [`${n0(kl)} × ${fmt(bsw, 2)} ÷ 100 = ${fmt(kl * bsw / 100, 3)} KL`, `${n0(kl)} − ${fmt(kl * bsw / 100, 3)} = <b>${fmt(j, 3)} KL</b>`] };
    },
  ],
  lanjutan: [
    () => {
      const kl = round(antara(700000, 4200000) / 1000, 3); const r = antara(8300, 8600) / 10000; const j = round(kl * round(r - 0.0011, 4), 3);
      return { jenis: 'Berat minyak bumi di udara', tanya: 'Berapa beratnya di udara? Bulatkan 3 desimal.',
        data: [['Volume bersih pada 15 °C', `${fmt(kl, 3)} KL`], ['Density pada 15 °C', `${fmt(r, 4)} MT/KL`], ['Koreksi daya apung udara', '0,0011']],
        satuan: 'MT', jawab: j, des: 3, tol: 0.006, petunjuk: 'Kurangi density dengan 0,0011, lalu kalikan dengan volumenya.',
        langkah: [`${fmt(r, 4)} − 0,0011 = ${fmt(r - 0.0011, 4)} MT/KL`, `${fmt(kl, 3)} × ${fmt(r - 0.0011, 4)} = <b>${fmt(j, 3)} MT</b> ({udara|berat di udara})`] };
    },
    () => {
      const a = [0, 1].map(() => round(antara(900000, 3200000) / 1000, 3)); const b = a.map((x) => round(x * antara(5, 60) / 100, 3));
      const h = a.map((x, i) => round(x - b[i], 3)); const j = round(h[0] + h[1], 3);
      return { jenis: 'Jumlah barang 2 tangki', tanya: 'Berapa MT barang yang keluar dari kedua tangki?', data: [
        ['Tangki 1 awal', `${fmt(a[0], 3)} MT`], ['Tangki 1 akhir', `${fmt(b[0], 3)} MT`], ['Tangki 2 awal', `${fmt(a[1], 3)} MT`],
        ['Tangki 2 akhir', `${fmt(b[1], 3)} MT`],
      ],
        satuan: 'MT', jawab: j, des: 3, tol: 0.002, petunjuk: 'Hitung awal − akhir untuk setiap tangki, lalu jumlahkan.',
        langkah: [
          `Tangki 1: ${fmt(a[0], 3)} − ${fmt(b[0], 3)} = ${fmt(h[0], 3)} MT`, `Tangki 2: ${fmt(a[1], 3)} − ${fmt(b[1], 3)} = ${fmt(h[1], 3)} MT`,
          `Jumlah: <b>${fmt(j, 3)} MT</b> ({awalakhir|sounding awal dan akhir})`,
        ] };
    },
    () => {
      const d = antara(14, 30); const r = round(antara(885, 905) / 1000, 3); const mm = antara(3, 15); const l = round(perCm(d), 0); const j = round((l * mm / 10) * r / 1000, 2);
      return { jenis: 'Dampak salah baca', tanya: `Tinggi cairan terbaca ${mm} mm terlalu tinggi. Berapa MT kelebihan hitungnya? Bulatkan 2 desimal.`,
        data: [['Isi per 1 cm', `${n0(l)} L`], ['Density', `${fmt(r, 3)} MT/KL`]],
        satuan: 'MT', jawab: j, des: 2, tol: 0.02, petunjuk: 'Hitung dulu volume untuk selisih mm itu, ubah ke KL, lalu kalikan density.',
        langkah: [
          `Volume: ${n0(l)} × (${mm} ÷ 10) = ${pas(l * mm / 10, 1)} L`, `Dalam KL: ${pas(l * mm / 10000, 4)} KL`,
          `× ${fmt(r, 3)} = <b>${fmt(j, 2)} MT</b>. Beberapa milimeter saja sudah berarti ton`,
        ] };
    },
    () => {
      const a = round(antara(1500000, 4000000) / 1000, 3); const p = antara(5, 45) / 100; const b = round(a * (1 - p / 100), 3); const j = round(((a - b) / a) * 100, 2);
      return { jenis: 'Persen selisih', tanya: 'Berapa persen selisihnya terhadap angka darat? Bulatkan 2 desimal.',
        data: [['Angka darat (shore figure)', `${fmt(a, 3)} MT`], ['Angka kapal (ship figure)', `${fmt(b, 3)} MT`]],
        satuan: '%', jawab: j, des: 2, tol: 0.01, petunjuk: 'Persen selisih = (darat − kapal) ÷ darat × 100',
        langkah: [`Selisih: ${fmt(a, 3)} − ${fmt(b, 3)} = ${fmt(a - b, 3)} MT`, `${fmt(a - b, 3)} ÷ ${fmt(a, 3)} × 100 = <b>${fmt(j, 2)}%</b> ({susut|susut dan selisih ukur})`] };
    },
    () => {
      const r = round(antara(8880, 8980) / 10000, 4); const kl = antara(8, 40) * 100; const dt = antara(8, 30);
      const salah = round(kl * round(r + 0.00068 * dt, 5), 3); const benar = round(kl * r, 3); const j = round(salah - benar, 2);
      return { jenis: 'Salah suhu density',
        tanya: 'Petugas memakai density laboratorium tanpa koreksi. Berapa MT kelebihan hitungnya? Bulatkan 2 desimal.',
        data: [['Volume', `${n0(kl)} KL`], ['Cairan lebih panas dari suhu laboratorium', `${dt} °C`], ['Perubahan density', '0,00068 per °C']],
        satuan: 'MT', jawab: j, des: 2, tol: 0.02, petunjuk: 'Kelebihan density = selisih suhu × 0,00068. Kalikan dengan volumenya.',
        langkah: [
          `Kelebihan density: ${dt} × 0,00068 = ${fmt(dt * 0.00068, 5)} MT/KL`, `${n0(kl)} × ${fmt(dt * 0.00068, 5)} = <b>${fmt(j, 2)} MT</b>`,
          'Karena itu {density|density} harus pada suhu cairan',
        ] };
    },
    () => {
      const laju = antara(4, 12) * 50; const jam = antara(3, 15); const akhir = antara(1, 9) * 100; const awal = akhir + laju * jam;
      return { jenis: 'Lama pemompaan', tanya: 'Berapa jam kira-kira pemompaannya?',
        data: [['Volume awal', `${n0(awal)} KL`], ['Volume akhir', `${n0(akhir)} KL`], ['Laju pompa', `${n0(laju)} KL/jam`]],
        satuan: 'jam', jawab: jam, des: 0, tol: 0, petunjuk: 'Hitung volume yang dipompa, lalu bagi dengan laju pompa.',
        langkah: [
          `${n0(awal)} − ${n0(akhir)} = ${n0(awal - akhir)} KL`, `${n0(awal - akhir)} ÷ ${n0(laju)} = <b>${jam}</b>`,
          'Berguna untuk memperkirakan kapan {awalakhir|sounding akhir} dilakukan',
        ] };
    },
  ],
  kasus: [
    () => {
      const { h, v1, v2 } = sukuTangki(); const meja = antara(2, 20) * 10; const sisa = antara(1, 9);
      const rata = h * 10 + sisa - meja; const sk = antara(30, 40); const a = antara(46, 55);
      const i = {
        metode: 'interpolasi', tinggi: [rata - 1, rata, rata + 1], suhu: [a, a, a - 1], suhuKalibrasi: sk, tinggiMeja: meja, muai: MUAI, v1, v2,
        density: round(antara(8860, 8990) / 10000, 4),
      };
      const r = hitung(i, { desFaktor: 5 });
      return { jenis: 'Studi kasus lengkap', tanya: 'Hitung berat cairannya dalam MT, dari bacaan pita sampai hasil akhir.',
        data: [['Tinggi cairan', `${i.tinggi.map(n0).join(' / ')} mm`], ['Suhu cairan', `${i.suhu.join(' / ')} °C`],
          ['Tinggi meja ukur', `${meja} mm`], ['Titik nol tabel', 'Dasar tangki'], ['Suhu kalibrasi', `${sk} °C`], ['Koefisien muai', '0,0000348'],
          [`Tabel ${fmt(h / 100, 2)} m`, `${n0(v1)} L`], [`Tabel ${fmt((h + 1) / 100, 2)} m`, `${n0(v2)} L`], ['Density', `${fmt(i.density, 4)} MT/KL`]],
        satuan: 'MT', jawab: r.massaMT, des: 3, tol: Math.max(0.05, r.massaMT * 0.00003), petunjuk: 'Urutannya: tinggi rata-rata, tinggi terkoreksi, V app, faktor koreksi, V obs, lalu berat.',
        langkah: [`Tinggi rata-rata ${n0(r.tinggiRata)} mm, {terkoreksi|terkoreksi} ${n0(r.tinggiRata)} + ${meja} = ${n0(r.tinggiTerkoreksiMm)} mm`, `Suhu rata-rata ${fmt(r.suhuRata, 1)} °C`,
          `V app = ${n0(v1)} + (${sisa} ÷ 10) × ${n0(v2 - v1)} = ${pas(r.vApp, 3)} L`, `Faktor = 1 + (${fmt(r.suhuRata, 1)} − ${sk}) × 0,0000348 = ${fmt(r.faktorKoreksi, 5)}`,
          `V obs = ${pas(r.vApp, 3)} × ${fmt(r.faktorKoreksi, 5)} = ${fmt(r.vObs, 3)} L`, `Berat = ${fmt(r.volumeKL, 3)} KL × ${fmt(i.density, 4)} = <b>${fmt(r.massaMT, 3)} MT</b>`] };
    },
  ],
};

/** Titik tunggal ("12.546") bisa berarti ribuan atau desimal; yang cocok dengan jawabannya yang dipakai. */
export function cocok(teks, s) {
  const tulis = String(teks).trim();
  return [parseNum(tulis), parseNum(tulis.replace(/\./g, ''))].some((v) => isNum(v) && Math.abs(v - s.jawab) <= s.tol + 1e-9);
}

// ------------------------------------------------------------------ sesi
export const JUMLAH_SOAL = 10;
/** Urutannya mengikuti urutan belajar; Campuran terakhir karena menggabungkan yang lain. */
export const MODE = [
  [
    'teori', 'Pengetahuan', 'Sounding, sampling, jenis barang, dokumen',
    '<path d="M12 6.5C10 5 7 4.500 3.500 4.500v13c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-13c-3.500 0-6.500.5-8.500 2zM12 6.500v13"/>',
  ],
  [
    'hitungan', 'Hitungan', 'Sounding: ketik jawaban sendiri, ada langkahnya',
    '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.500 7h7M8.500 12h.01M12 12h.01M15.500 12h.01M8.500 16.500h.01M12 16.500h.01M15.500 16.500h.01"/>',
  ],
  ['draft', 'Draft Survey', 'Pengetahuan dan hitungan khusus curah di kapal', '<path d="M3 13h18l-2.500 6h-13zM7 13V8h7v5M9.500 8V5"/>'],
  [
    'campuran', 'Campuran', 'Sounding dan draft survey, dengan hitungan singkat',
    '<path d="M4 7h3.5c5 0 4 10 9 10H20M4 17h3.5c1.8 0 2.8-1.300 3.600-3M13 9.500c.8-1.500 1.800-2.500 3.500-2.500H20"/><path d="M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>',
  ],
];
// skor Campuran memakai kunci lama agar nilai terbaik pengguna tidak hilang
const kunciSkor = (mode) => (mode === 'campuran' ? 'latihanTerbaik' : `latihanTerbaik-${mode}`);
const bacaSkor = (mode) => { try { return Number(localStorage.getItem(kunciSkor(mode))) || 0; } catch { return 0; } };
let sesi = null; // { mode, soal, i, jawab: [indeks pilihan | teks], petunjuk }; tetap ada saat pindah menu

const ganda = ([tanya, pil, bahas]) => ({ tanya, bahas, pil: kocok(pil.map((teks, k) => ({ teks, benar: k === 0 }))) });
const soalDraft = (n) => kocok(SOAL_DRAFT).slice(0, n).map(([t, pil, bahas]) => [t[0], pil.map((p) => p[0]), bahas[0]]);
export function buatSesi(mode = 'campuran') {
  let soal;
  const ambil = (bank, k, n) => kocok(bank[k]).slice(0, n).map((f) => f());
  if (mode === 'hitungan') {
    soal = [...ambil(HITUNGAN, 'dasar', 3), ...ambil(HITUNGAN, 'menengah', 4), ...ambil(HITUNGAN, 'lanjutan', 2), ...ambil(HITUNGAN, 'kasus', 1)]; // makin lama makin sulit
  } else if (mode === 'draft') { // pengetahuan dulu, lalu hitungan yang makin sulit
    soal = [...soalDraft(5).map(ganda), ...ambil(HITUNGAN_DRAFT, 'dasar', 1), ...ambil(HITUNGAN_DRAFT, 'menengah', 2), ...ambil(HITUNGAN_DRAFT, 'lanjutan', 1), ...ambil(HITUNGAN_DRAFT, 'kasus', 1)];
  } else if (mode === 'teori') soal = kocok(SOAL).slice(0, JUMLAH_SOAL).map(ganda);
  else soal = kocok([...kocok(SOAL).slice(0, 5), ...soalDraft(2), ...kocok(SOAL_HITUNG).slice(0, 2).map((f) => f()), kocok(SOAL_HITUNG_DRAFT)[0]()]).map(ganda);
  return { mode, soal, i: 0, jawab: [], petunjuk: false };
}
const benarkah = (s, j) => (s.pil ? s.pil[j].benar : cocok(j, s));
const kunci = (s) => (s.pil ? bhs(s.pil.find((p) => p.benar).teks) : `${fmt(s.jawab, s.des, true)} ${bhs(s.satuan)}`.trim());
// teks soal disimpan berbahasa Indonesia dan diterjemahkan saat tampil (bhs), jadi ganti bahasa di tengah latihan tetap aman
const langkah = (s) => `<ol class="lat-langkah">${s.langkah.map((l) => `<li>${isiIstilah(bhs(l))}</li>`).join('')}</ol>`;
const IK_KIRI = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const IK_MENU = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>';

const bhsKe = () => ({ en: 1, zh: 2 }[bahasa()] || 0);

export function pasangLatihan(el) {
  const mulai = (mode) => { sesi = buatSesi(mode); gambar(); window.scrollTo({ top: 0 }); };
  const awal = () => {
    el.innerHTML = `<p class="small muted pd-antar">${JUMLAH_SOAL} soal acak setiap kali mulai. Pembahasan muncul setelah setiap jawaban.</p>
      <div class="lat-mode">${MODE.map(([k, n, ket, ik]) => `<button type="button" class="card m-${k}"
        data-mode="${k}"><span class="ik"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ik}</svg></span>
        <span class="lat-mode-isi"><b>${n}</b><span class="small muted">${ket}</span></span>${bacaSkor(k)
          ? `<span class="lat-terbaik"><small>Terbaik</small><b>${bacaSkor(k)}</b></span>`
          : ''}</button>`).join('')}</div>
      ${htmlMenuPaket()}
      <h2 class="mn-judul">Permainan singkat</h2>
      <div class="mn-menu" data-tetap>${PERMAINAN.map(([k, n, ket, ik]) =>
        `<button type="button" class="card m-main" data-main="${k}"><span class="ik"><svg class="ic" viewBox="0 0 24 24"
          aria-hidden="true">${ik}</svg></span><b>${n[bhsKe()]}</b><span class="small muted">${ket[bhsKe()]}</span>${skorMain(k)
            ? `<em>${skorMain(k)}</em>`
            : ''}</button>`).join('')}</div>`;
    el.querySelector('.lat-mode').onclick = (e) => { const b = e.target.closest('[data-mode]'); if (b) mulai(b.dataset.mode); };
    el.querySelector('#menuPaket').onclick = (e) => { const b = e.target.closest('[data-paket]'); if (b) { bukaPaket(el, b.dataset.paket, awal); window.scrollTo({ top: 0 }); } };
    el.querySelector('.mn-menu').onclick = (e) => {
      const b = e.target.closest('[data-main]');
      if (b) { mainkan(el, b.dataset.main, () => { awal(); window.scrollTo({ top: 0 }); }); window.scrollTo({ top: 0 }); }
    };
  };
  const isiGanda = (s, j, sudah) =>
    `<div class="lat-pil" data-tetap>${s.pil
      .map((p, k) => `<button type="button" data-p="${k}" ${sudah ? 'disabled' : ''}
        class="${!sudah ? '' : p.benar ? 'benar' : k === j ? 'salah' : 'redup'}"><span>${'ABCD'[k]}</span>${esc(bhs(p.teks))}</button>`)
      .join('')}</div>`;
  const isiHitung = (s, j, sudah) => `<dl class="lat-data" data-tetap>${s.data.map(([k, v]) => `<div><dt>${esc(bhs(k))}</dt><dd>${esc(bhs(v))}</dd></div>`).join('')}</dl>
    <form id="latHit" autocomplete="off"><label class="label" for="latJwb">Jawaban Anda</label>
      <div class="input-unit"><input class="input num ${sudah ? (benarkah(s, j) ? 'lat-ok' : 'lat-no') : ''}" id="latJwb" inputmode="decimal"
        enterkeyhint="done" value="${sudah ? esc(j) : ''}" ${sudah ? 'readonly' : ''}><span class="unit" data-tetap>${esc(bhs(s.satuan))}</span></div>
      ${sudah ? '' : `${sesi.petunjuk ? `<p class="lat-petunjuk" data-tetap>${esc(bhs(s.petunjuk))}</p>` : ''}
        <div class="lat-tombol">${sesi.petunjuk
          ? ''
          : '<button type="button" class="btn ghost" id="latPetunjuk">Petunjuk</button>'}<button class="btn" type="submit">Periksa Jawaban</button></div>`}</form>`;
  const gambar = () => {
    if (!sesi) { awal(); return; }
    const n = sesi.soal.length;
    if (sesi.i >= n) { hasil(); return; }
    const s = sesi.soal[sesi.i];
    const j = sesi.jawab[sesi.i];
    const sudah = j !== undefined;
    const ok = sudah && benarkah(s, j);
    el.innerHTML = `<div class="card lat m-${sesi.mode}">
      <div class="lat-atas"><button type="button" class="lat-nav" id="latSebelum" ${sesi.i ? '' : 'disabled'}>${IK_KIRI}<span>Sebelumnya</span></button>
        <span class="lat-no">Soal ${sesi.i + 1} dari ${n}</span>
        <button type="button" class="lat-nav" id="latMenu">${IK_MENU}<span>Menu latihan</span></button></div>
      <div class="lat-titik" role="group" aria-label="Lompat ke soal">${sesi.soal.map((x, k) => {
        const j2 = sesi.jawab[k]; const bisa = k <= sesi.jawab.length; // soal yang sudah dijawab dan satu soal berikutnya
        return `<button type="button" data-ke="${k}" class="${k === sesi.i ? 'kini' : ''} ${j2 === undefined
          ? ''
          : benarkah(x, j2)
          ? 'ok'
          : 'no'}" ${bisa ? '' : 'disabled'}
          aria-label="${k + 1}"></button>`;
      }).join('')}</div>
      ${s.jenis ? `<span class="lat-jenis" data-tetap>${esc(bhs(s.jenis))}</span>` : ''}
      <p class="lat-tanya" data-tetap>${esc(bhs(s.tanya))}</p>
      ${s.pil ? isiGanda(s, j, sudah) : isiHitung(s, j, sudah)}
      ${sudah ? `<div class="lat-bahas ${ok ? 'ok' : 'no'}" role="status"><b>${ok ? 'Benar' : 'Belum tepat'}</b>${s.pil
        ? `<p data-tetap>${isiIstilah(bhs(s.bahas))}</p>`
        : `<div data-tetap>${langkah(s)}</div>`}</div>
        <button class="btn block" id="latLanjut">${sesi.i + 1 < n ? 'Soal berikutnya' : 'Lihat hasil'}</button>` : ''}</div>`;
    // Menu latihan: kembali ke pilihan jenis latihan (sesi dihapus). Bila sudah ada jawaban, ketuk sekali lagi untuk memastikan.
    const menu = el.querySelector('#latMenu');
    menu.onclick = () => {
      if (!sesi.jawab.length || menu.classList.contains('yakin')) { sesi = null; gambar(); window.scrollTo({ top: 0 }); return; }
      menu.classList.add('yakin');
      menu.querySelector('span').textContent = 'Ketuk lagi untuk keluar';
      setTimeout(() => { if (menu.isConnected) { menu.classList.remove('yakin'); menu.querySelector('span').textContent = 'Menu latihan'; } }, 3000);
    };
    const ke = (k) => { if (k < 0 || k > sesi.jawab.length || k >= n) return; sesi.i = k; sesi.petunjuk = false; gambar(); };
    el.querySelector('#latSebelum').onclick = () => ke(sesi.i - 1);
    el.querySelector('.lat-titik').onclick = (e) => { const b = e.target.closest('[data-ke]'); if (b && !b.disabled) ke(+b.dataset.ke); };
    const jawab = (v) => { sesi.jawab[sesi.i] = v; gambar(); el.querySelector('#latLanjut')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    el.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => jawab(+b.dataset.p); });
    const f = el.querySelector('#latHit');
    if (f && !sudah) {
      const inp = f.querySelector('#latJwb');
      f.onsubmit = (e) => { e.preventDefault(); if (!isNum(parseNum(inp.value))) { inp.classList.add('invalid'); inp.focus(); return; } inp.blur(); jawab(inp.value.trim()); };
      inp.oninput = () => inp.classList.remove('invalid');
      f.querySelector('#latPetunjuk')?.addEventListener('click', () => { const v = inp.value; sesi.petunjuk = true; gambar(); el.querySelector('#latJwb').value = v; });
    }
    el.querySelector('#latLanjut')?.addEventListener('click', () => { sesi.i++; sesi.petunjuk = false; gambar(); window.scrollTo({ top: 0 }); });
  };
  const hasil = () => {
    const { mode } = sesi;
    const salah = sesi.soal.filter((s, i) => !benarkah(s, sesi.jawab[i]));
    const nilai = Math.round(((sesi.soal.length - salah.length) / sesi.soal.length) * 100);
    const lama = bacaSkor(mode);
    if (nilai > lama) try { localStorage.setItem(kunciSkor(mode), nilai); } catch { /* penuh */ }
    el.innerHTML = `<div class="card lat-awal"><div class="lat-cincin" data-css="--n:${nilai}"><b>${nilai}</b></div>
        <p>${sesi.soal.length - salah.length} dari ${sesi.soal.length} jawaban benar</p>
        ${nilai > lama && lama ? '<p class="small muted">Nilai terbaik baru.</p>' : ''}
        <div class="lat-tombol"><button class="btn ghost" id="latGanti">Pilih jenis lain</button><button class="btn" id="latMulai">Latihan Lagi</button></div></div>
      ${salah.length ? `<div class="card"><div class="card-title"><h2>Perlu dipelajari lagi</h2></div><div data-tetap>${salah.map((s) =>
        `<div class="lat-ulas"><p>${esc(bhs(s.tanya))}</p>${s.data
          ? `<p class="small muted">${s.data.map(([k, v]) => `${esc(bhs(k))}: ${esc(bhs(v))}`).join(' · ')}</p>`
          : ''}<b>${esc(kunci(s))}</b>${s.pil
            ? `<p class="small muted">${isiIstilah(bhs(s.bahas))}</p>`
            : `<div class="small muted">${langkah(s)}</div>`}</div>`).join('')}</div></div>` : ''}`;
    el.querySelector('#latMulai').onclick = () => mulai(mode);
    el.querySelector('#latGanti').onclick = () => { sesi = null; gambar(); window.scrollTo({ top: 0 }); };
  };
  if (paketTerbuka()) bukaPaket(el, null, awal); else gambar();
}
