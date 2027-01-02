// Gambar kartu beta tester DraftVision: dipakai di layar sambutan dan saat dibagikan, jadi yang dilihat sama dengan yang dikirim.
// QR-nya membuka halaman Cek Kode (lihat.js), yang mencocokkan nama dan nomornya ke server.
import { bahasa, tr } from './bahasa.js';
import { bulanBeta, nomorBeta } from './beta-tanda.js';
import { qrEncode } from './qr.js';
import { tautanVerifikasi } from './tautan.js';

// Bentuk dan susunannya mengikuti rancangan A yang dipilih pemilik: 344 x 212, seperti kartu pengenal. Tambahannya QR dan logo SMARTS.
const SKALA = 4; const L = 344; const T = 212; const TEPI = 18; const QR = 57; // muat di bawah ombak, supaya garisnya tidak tertutup
export const HURUF = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "PingFang SC", "Noto Sans SC", Arial, sans-serif';

/** Logo aplikasi, sama dengan icons/icon.svg. Digambar langsung supaya kartunya tidak menunggu gambar dimuat. */
export function logo(x, kiri, atas, sisi) {
  x.save(); x.translate(kiri, atas); x.scale(sisi / 512, sisi / 512);
  const biru = x.createLinearGradient(0, 0, 0, 512); biru.addColorStop(0, '#0353a4'); biru.addColorStop(1, '#012a5c');
  x.fillStyle = biru; x.beginPath(); x.roundRect(0, 0, 512, 512, 116); x.fill();
  x.translate(256, 256); x.scale(1.06, 1.06); x.translate(-256, -256);
  for (const [d, warna, tembus] of [['M248 120v128H120A128 128 0 0 1 248 120z', '#fff', 1], ['M264 120h128a128 128 0 0 1-128 128z', '#fff', 0.55],
    ['M248 264v128H120a128 128 0 0 1 128-128z', '#ffb92e', 0.6], ['M264 264h128a128 128 0 0 1-128 128z', '#ffb92e', 1]]) { x.globalAlpha = tembus; x.fillStyle = warna; x.fill(new Path2D(d)); }
  x.restore();
}

export function gambarKartu(c, b) {
  c.width = L * SKALA; c.height = T * SKALA;
  const x = c.getContext('2d');
  x.scale(SKALA, SKALA);
  const tulis = (s, px, y, ukuran, tebal, warna, rata = 'left', lebar = L - 2 * TEPI) => {
    x.textAlign = rata; x.fillStyle = warna;
    do x.font = `${tebal} ${ukuran}px ${HURUF}`; while (x.measureText(s).width > lebar && (ukuran -= 0.5) > 6);
    x.fillText(s, px, y);
  };
  x.fillStyle = '#062b46'; x.fillRect(0, 0, L, T);
  // laut: ombak, garis air, dan garis rata-rata seperti di layar bacanya
  const ombak = () => { x.beginPath(); for (let i = 0; i <= L; i += 2) x.lineTo(i, 128 - Math.sin(i / L * Math.PI * 4) * 8); };
  ombak(); x.lineTo(L, T); x.lineTo(0, T); x.fillStyle = '#0a4a66'; x.fill();
  ombak(); x.strokeStyle = '#7fd6ee'; x.lineWidth = 2.5; x.stroke();
  x.setLineDash([6, 5]); x.beginPath(); x.moveTo(0, 128); x.lineTo(L, 128); x.strokeStyle = '#f4ab29'; x.lineWidth = 1.5; x.stroke(); x.setLineDash([]);

  // nama fiturnya memakai dua warna logo SMARTS (icons/icon.svg)
  tulis('Draft', TEPI, 33, 14, 800, '#fff');
  const batas = TEPI + x.measureText('Draft').width;
  tulis('Vision', batas, 33, 14, 800, '#ffb92e');
  tulis(tr('Beta Tester'), batas + x.measureText('Vision ').width, 33, 14, 400, '#d3dbe3', 'left', 120);
  tulis('SMARTS', L - TEPI, 33, 13, 700, '#f4f7fb', 'right', 80);
  logo(x, L - TEPI - x.measureText('SMARTS').width - 28, 17.5, 21);
  tulis(b.nama, TEPI, 60, 22, 700, '#f4f7fb');
  const lebar = L - 2 * TEPI - QR - 14;
  tulis(`${tr('Bergabung')} ${bulanBeta(b.sejak, bahasa())}`, TEPI, 167, 13, 400, '#d3dbe3', 'left', lebar);
  tulis(`No. ${nomorBeta(b.no)}`, TEPI, 193, 22, 800, '#f4f7fb', 'left', lebar);

  const { size, modules } = qrEncode(tautanVerifikasi(b.kode), 'L'); // L: kotaknya lebih sedikit dan lebih besar, karena QR-nya kecil dan dilihat di layar
  const kx = L - TEPI - QR; const ky = T - 14 - QR; // kotak QR digambar di titik bulat supaya tepinya tajam
  const modul = Math.floor(QR * SKALA / (size + 3)) / SKALA; const awal = (QR - modul * size) / 2; const bulat = (v) => Math.round(v * SKALA) / SKALA;
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(kx, ky, QR, QR, 7); x.fill();
  x.fillStyle = '#062b46';
  modules.forEach((baris, i) => baris.forEach((isi, j) => { if (isi) x.fillRect(bulat(kx + awal) + j * modul, bulat(ky + awal) + i * modul, modul, modul); }));
}

export const bagikanKartu = (c, b) => bagikanGambar(c, `Beta-Tester-DraftVision-${nomorBeta(b.no)}.png`);
/** Bagikan lewat HP, atau unduh bila perangkatnya tidak bisa membagikan gambar. Resolve 'bagi' | 'unduh' | ''. */
export async function bagikanGambar(c, nama) {
  const blob = await new Promise((r) => { c.toBlob(r, 'image/png'); });
  const berkas = new File([blob], nama, { type: 'image/png' });
  if (navigator.canShare?.({ files: [berkas] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [berkas] }); return 'bagi'; } catch (e) { if (e.name === 'AbortError') return ''; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(berkas); a.download = berkas.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  return 'unduh';
}
