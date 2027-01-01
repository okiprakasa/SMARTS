// Gerbang DraftVision (draftvision.html): hanya akun yang terdaftar sebagai beta tester. Pembacanya baru dimuat sesudah itu.
// Ini hanya menyembunyikan fiturnya: semua berkas js/ bisa dibaca siapa saja. Yang benar-benar dijaga server adalah daftar dan kartunya (firestore.rules).
import { tr } from './bahasa.js';
import { periksaBeta, suratIkutBeta, tandaiDisambut } from './beta-tanda.js';
import { bagikanKartu, gambarKartu } from './beta-kartu.js';
import { db } from './db.js';
import { EMAIL_MASUKAN } from './kebijakan.js';
import * as sync from './sync.js';

const $ = (q) => document.querySelector(q);
const gerbang = $('#gerbang');
const PEMBACA = ['baca', 'sumber', 'tanda', 'tunggu', 'efek', 'saran-ketuk', 'excel-bacaan', 'simpan-bacaan', 'kirim-bacaan', 'layar'];
window.terjemah = tr; // tulisan di kanvas tidak terlihat oleh penerjemah halaman

function pesan(judul, teks, ulang = false, tombol = '') {
  gerbang.innerHTML = `<section class="kartu" role="alert"><h2>${judul}</h2><p class="kecil">${teks}</p><div class="susun">${ulang
    ? '<button type="button" class="btn utama" id="ulang">Coba lagi</button>' : ''}${tombol}<a class="btn${ulang || tombol ? '' : ' utama'}" href="./">Buka SMARTS</a></div></section>`;
  if (ulang) $('#ulang').onclick = () => location.reload();
}
const akunPertama = () => new Promise((r) => { sync.pantauAkun(r); });
const muatSkrip = () => Promise.all(PEMBACA.map((n) => new Promise((r, g) => {
  const s = document.createElement('script');
  s.src = `js/draftvision/${n}.js`; s.async = false; s.onload = r; s.onerror = () => g(Error(n));
  document.head.append(s);
})));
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
  gerbang.innerHTML = `<section class="sambut"><div><p class="pilihan" data-tetap>Limited Beta Tester</p><h2 tabindex="-1">Selamat bergabung, Anda termasuk penguji pilihan kami</h2></div><canvas role="img" aria-label="Kartu beta tester DraftVision"></canvas>
    <div class="cara"><h3>Cara mencobanya</h3><p>Kirim video draft, tandai angkanya, lalu lihat hasilnya. Video yang Anda kirim membantu kami memperbaiki bacaannya.</p></div>
    <p class="pesan">Hasilnya masih diuji. Draft yang dipakai tetap bacaan Anda sendiri.</p>
    <button type="button" class="btn utama" id="cobaBeta">${jalan ? 'Kembali' : 'Mulai mencoba'}</button><button type="button" class="btn" id="bagiKartu">Bagikan kartu</button>
    <p class="kecil" id="ketKartu" role="status">Siapa pun yang memindai QR-nya bisa melihat nama, nomor, dan bulan bergabung Anda.</p></section>`;
  const c = gerbang.querySelector('canvas');
  gambarKartu(c, beta);
  $('#bagiKartu').onclick = async () => { if (await bagikanKartu(c, beta) === 'unduh') $('#ketKartu').textContent = 'Gambar kartunya sudah diunduh.'; };
  $('#cobaBeta').onclick = () => { if (jalan) history.back(); else { tandaiDisambut(); mulai(); } };
  scrollTo(0, 0);
  gerbang.querySelector('h2').focus({ preventScroll: true });
}
function tutupKartu() { gerbang.innerHTML = ''; document.body.classList.remove('gerbang'); }
function mulai() {
  jalan = true; tutupKartu();
  const id = /^#bacaan=([\w-]{1,60})$/.exec(location.hash)?.[1]; // dari Data Master
  if (id) window.DraftVision.bukaDariMaster(id); else window.DraftVision.mulai();
}
// Kartu dibuka lagi dari layar pertama: tombol Kembali, di layar maupun di HP, menutupnya.
window.DraftVision = { kartu: () => { history.pushState(null, ''); sambutan(); } };
window.addEventListener('popstate', () => { if (jalan && document.body.classList.contains('gerbang')) tutupKartu(); });
$('#balik').addEventListener('click', (e) => {
  if (!document.body.classList.contains('gerbang')) return;
  e.stopImmediatePropagation();
  if (jalan || (document.referrer.startsWith(location.origin) && history.length > 1)) history.back(); else location.href = './';
}, true);

(async () => {
  const setelan = await db.kvGet('settings').catch(() => null);
  if (['light', 'dark'].includes(setelan?.theme)) document.documentElement.dataset.theme = setelan.theme;
  if (await terkunci(setelan)) { pesan('SMARTS sedang terkunci', 'Buka SMARTS dan masukkan PIN dulu, lalu kembali ke sini.'); return; }
  if (!navigator.onLine) { pesan('Tidak ada internet', 'DraftVision perlu internet, karena videonya dikirim dulu sebelum hasilnya dibuka.', true); return; }
  try {
    await sync.muat();
    const u = await akunPertama();
    if (!u) { pesan('Masuk ke SMARTS dulu', 'Halaman ini khusus beta tester. Masuk dengan akun Pegawai Anda, lalu buka lagi dari Draft Survey.'); return; }
    beta = await periksaBeta();
    if (!beta) { pesan('Belum dibuka untuk akun ini', 'Baca draft dari video masih diuji oleh beberapa beta tester. Anda tetap bisa membantu dengan mengirim video draft.', false,
      `<a class="btn utama" href="kirim.html">Kirim video</a><a class="btn" href="${suratIkutBeta(EMAIL_MASUKAN)}">Minta ikut menguji</a>`); return; }
    sync.pantauAkun((x) => { if (x?.uid !== u.uid) location.reload(); });
    await muatSkrip();
  } catch (e) {
    console.warn('beta', e);
    pesan('Belum dapat memeriksa akun', 'Periksa koneksi internet, lalu coba lagi.', true);
    return;
  }
  if (beta.disambut) mulai(); else sambutan();
})();
