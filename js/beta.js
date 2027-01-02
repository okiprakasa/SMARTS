// Gerbang DraftVision (draftvision.html): hanya akun yang terdaftar sebagai beta tester. Pembacanya baru dimuat sesudah itu.
// Semua berkas js/ bisa dibaca siapa saja, jadi pembaca draftnya (baca.js) tidak ikut di situs maupun di repo: server hanya memberikannya kepada beta tester aktif
// (firestore.rules, kodeDraftvision). Yang dijalankan hanya yang sidiknya sama dengan SIDIK_BACA, dan tidak disimpan di perangkat.
import { pasangIsian, tutupIsian } from './beta-isian.js';
import { tr } from './bahasa.js';
import { periksaBeta, suratIkutBeta, tandaiDisambut } from './beta-tanda.js';
import { bagikanKartu, gambarKartu } from './beta-kartu.js';
import { db } from './db.js';
import { EMAIL_MASUKAN } from './kebijakan.js';
import * as sync from './sync.js';

const $ = (q) => document.querySelector(q);
const gerbang = $('#gerbang');
const SIDIK_BACA = 'b1ba3d9ad403e4b0cdc9bb0a792d4a0e291cbc6e5ba2f26c9cef7bfa686d2850'; // SHA-256; diganti bersama alat/kode-draftvision.mjs
const PEMBACA = ['sumber', 'tanda', 'tunggu', 'efek', 'saran-ketuk', 'excel-bacaan', 'simpan-bacaan', 'kirim-bacaan', 'layar'];
const BINGKAI = parent !== window; // dibuka di atas aplikasi (bukaLihat di lembar.js), jadi aplikasinya tidak dimuat ulang saat kembali
const tutupBingkai = () => parent.postMessage('smarts:tutupLihat', location.origin);
window.terjemah = tr; // tulisan di kanvas tidak terlihat oleh penerjemah halaman

function pesan(judul, teks, ulang = false, tombol = '') {
  gerbang.innerHTML = `<section class="kartu" role="alert"><h2>${judul}</h2><p class="kecil">${teks}</p><div class="susun">${ulang
    ? '<button type="button" class="btn utama" id="ulang">Coba lagi</button>' : ''}${tombol}<a class="btn${ulang || tombol ? '' : ' utama'}" href="./">Buka SMARTS</a></div></section>`;
  if (ulang) $('#ulang').onclick = () => location.reload();
}
const akunPertama = () => new Promise((r) => { sync.pantauAkun(r); });
const sisip = (src) => new Promise((r, g) => {
  const s = document.createElement('script');
  s.src = src; s.async = false; s.onload = r; s.onerror = () => g(Error(src));
  document.head.append(s);
});
async function muatPembaca() {
  const isi = new TextEncoder().encode(await sync.bacaKodeBaca(SIDIK_BACA));
  const sidik = [...new Uint8Array(await crypto.subtle.digest('SHA-256', isi))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (sidik !== SIDIK_BACA) throw new Error('kode pembaca tidak cocok');
  const url = URL.createObjectURL(new Blob([isi], { type: 'text/javascript' }));
  try { await sisip(url); } finally { URL.revokeObjectURL(url); }
}
const muatSkrip = () => Promise.all([muatPembaca(), ...PEMBACA.map((n) => sisip(`js/draftvision/${n}.js`))]);
/** Nama kapal dan perusahaan di Data Master, untuk pilihan di isiannya. Tidak dikirim ke mana pun. */
async function pilihanNama(setelan) {
  const [pt, survei] = await Promise.all([db.all('perusahaan'), db.all('draft')].map((p) => Promise.resolve(p).catch(() => [])));
  const unik = (l) => [...new Set(l.filter((x) => typeof x === 'string' && x))];
  return { kapal: unik([...(setelan?.kapal || []).map((k) => k.nama), ...survei.map((s) => s.namaKapal)]), perusahaan: unik([...pt.map((p) => p.nama), ...survei.map((s) => s.perusahaan)]) };
}
/** Kunci PIN SMARTS yang sudah lewat waktunya juga berlaku di sini. */
async function terkunci(setelan) {
  if (!setelan?.kunciApp || !(await db.kvGet('pinBa'))) return false;
  const lama = Date.now() - Number(localStorage.getItem('terakhirAktif') || 0);
  return lama < 0 || lama >= setelan.kunciApp * 60000;
}

let beta = null; let jalan = false;
function sambutan() {
  document.body.classList.add('gerbang');
  gerbang.className = 'lebar';
  gerbang.innerHTML = `<section class="sambut"><div><p class="pilihan" data-tetap>Limited Beta Tester</p><h2 tabindex="-1">Selamat bergabung, penguji pilihan</h2></div><canvas role="img" aria-label="Kartu beta tester DraftVision"></canvas>
    <p class="cara">Kirim video draft, tandai angkanya, lalu lihat hasilnya. Hasilnya masih diuji, jadi draft yang dipakai tetap bacaan Anda sendiri.</p>
    <div class="dua"><button type="button" class="btn" id="bagiKartu">Bagikan kartu</button><button type="button" class="btn utama" id="cobaBeta">${jalan ? 'Kembali' : 'Mulai mencoba'}</button></div>
    <p class="kecil" id="ketKartu" role="status">QR-nya menampilkan nama, nomor, dan bulan bergabung Anda.</p></section>`;
  const c = gerbang.querySelector('canvas');
  gambarKartu(c, beta);
  $('#bagiKartu').onclick = async () => { if (await bagikanKartu(c, beta) === 'unduh') $('#ketKartu').textContent = 'Gambar kartunya sudah diunduh.'; };
  $('#cobaBeta').onclick = () => { if (jalan) mundurKartu(); else { tandaiDisambut(); mulai(); } };
  scrollTo(0, 0);
  gerbang.querySelector('h2').focus({ preventScroll: true });
}
function tutupKartu() { gerbang.innerHTML = ''; document.body.classList.remove('gerbang'); }
function mulai() {
  jalan = true; tutupKartu();
  const id = /^#bacaan=([\w-]{1,60})$/.exec(location.hash)?.[1]; // dari Laporan › Draft Survey › Draft Video
  if (id) window.DraftVision.bukaDariMaster(id); else window.DraftVision.mulai();
}
// Kartu dibuka lagi dari layar pertama: tombol Kembali, di layar maupun di HP, menutupnya.
window.DraftVision = { lukisKartu: (c) => gambarKartu(c, beta), kartu: () => { if (!BINGKAI) history.pushState(null, ''); sambutan(); }, isian: (el) => pasangIsian(el, window.DraftVision.pilihan), tutupIsian, bagikan: async (r) => (await import('./beta-bacaan.js')).bagikanBacaan(r) };
const mundurKartu = () => { if (BINGKAI) tutupKartu(); else history.back(); };
/** Kembali HP saat halaman ini dibuka di atas aplikasi. false: aplikasi yang menutup halamannya. */
window.smartsMundur = () => {
  if (jalan && document.body.classList.contains('gerbang')) { tutupKartu(); return true; }
  return jalan ? window.DraftVision.mundur() : false;
};
document.addEventListener('click', (e) => { if (BINGKAI && e.target.closest('a[href="./"]')) { e.preventDefault(); tutupBingkai(); } });
window.addEventListener('popstate', () => { if (!BINGKAI && jalan && document.body.classList.contains('gerbang')) tutupKartu(); });
$('#balik').addEventListener('click', (e) => {
  if (!document.body.classList.contains('gerbang')) return;
  e.stopImmediatePropagation();
  if (BINGKAI) { if (jalan) tutupKartu(); else tutupBingkai(); } else if (jalan || (document.referrer.startsWith(location.origin) && history.length > 1)) history.back(); else location.href = './';
}, true);

(async () => {
  const setelan = await db.kvGet('settings').catch(() => null);
  if (['light', 'dark'].includes(setelan?.theme)) document.documentElement.dataset.theme = setelan.theme;
  if (!BINGKAI && await terkunci(setelan)) { // di dalam aplikasi, kuncinya sudah diurus aplikasi
    pesan('SMARTS sedang terkunci', 'Buka SMARTS dan masukkan PIN dulu, lalu kembali ke sini.'); return; }
  if (!navigator.onLine) { pesan('Tidak ada internet', 'DraftVision perlu internet, karena videonya dikirim dulu sebelum hasilnya dibuka.', true); return; }
  try {
    await sync.muat();
    const u = await akunPertama();
    if (!u) { pesan('Masuk ke SMARTS dulu', 'Halaman ini khusus beta tester. Masuk dengan akun Pegawai Anda, lalu buka lagi dari Draft Survey.'); return; }
    beta = await periksaBeta();
    if (!beta) { pesan('Belum dibuka untuk akun ini', 'Baca draft dari video masih diuji oleh beberapa beta tester. Anda tetap bisa membantu dengan mengirim video draft.', false,
      `<a class="btn utama" href="kirim.html" target="_top">Kirim video</a><a class="btn" href="${suratIkutBeta(EMAIL_MASUKAN)}">Minta ikut menguji</a>`); return; }
    sync.pantauAkun((x) => { if (x?.uid !== u.uid) location.reload(); });
    window.DraftVision.pilihan = await pilihanNama(setelan);
    await muatSkrip();
  } catch (e) {
    console.warn('beta', e);
    pesan('Belum dapat memeriksa akun', 'Periksa koneksi internet, lalu coba lagi.', true);
    return;
  }
  if (beta.disambut) mulai(); else sambutan();
})();
