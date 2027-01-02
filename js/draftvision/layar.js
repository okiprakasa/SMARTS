// Layar baca draft dari video untuk beta tester: video di atas, kartu di bawah. Dimuat js/beta.js sesudah akunnya terbukti terdaftar.
// Setiap video dikirim dulu (kirim-bacaan.js). Selagi terkirim angkanya boleh ditandai dan dibaca, tetapi hasilnya baru dibuka sesudah videonya sampai.
// Semua angka dan garis berasal dari baca.js; halaman ini tidak mengubah atau membulatkan ulang keputusannya.
'use strict';
const $ = (q) => document.querySelector(q), c = $('#c'), x = c.getContext('2d'), isi = $('#isi'), diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (k) => `&#${k.charCodeAt(0)};`), A = Efek.angka, tulisAngka = (v) => A(v, Math.abs(v * 10 - Math.round(v * 10)) < 1e-6 ? 1 : 2), bulat = (v) => Math.round(v * 100) / 100;
const MAKS = 6, MIN = 2, HURUF = '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif';
let S = null, gambar = null, saat = 0, titik = [], minta = null, H = null, layar = 'mulai', jalan = 0, batal = false, pesan = '', berkas = null, isiData = null, simpanan = null, tutup = 0; // berkas: video yang sedang dibuka; isiData: angka bacaan; simpanan: id bila sudah disimpan
let lalu = null, anjuran = null; // lalu: hasil yang ditinggal untuk melihat atau mengubah ketukannya, tetap ada sampai ada hasil baru; anjuran: saran detik dan angka dari pembacaan sebelumnya (saran-ketuk.js)
let kiriman = null; const terkirim = new Map(); // kiriman: unggahan video yang sedang dibuka; terkirim: kode video yang sudah sampai selama halaman ini terbuka
const MB = (b) => `${Math.max(1, Math.round(b / 1e6))} MB`, CATATAN = 'Hanya alat bantu. Draft ditetapkan petugas.', LEBAR = () => innerWidth >= 900;

// Judul dan saran untuk setiap alasan penolakan di baca.js. tanda: dapat diperbaiki dengan membetulkan tanda, tanpa merekam ulang.
const DEKAT = 'Lebih dekat ke angka draft', SILAU = 'Tidak melawan silau', LAMA = 'Rekam minimal 60 detik, lebih lama lebih baik', TERLIHAT = 'Jaga tiga angka dan air tetap terlihat';
const TOLAK = [
  [/terlalu kecil/, 'Angkanya terlalu kecil', [DEKAT, TERLIHAT, LAMA]],
  [/terlalu singkat/, 'Videonya terlalu singkat', [LAMA, TERLIHAT]],
  [/kurang jelas, goyangan/, 'Angka dan lambung kurang jelas', [DEKAT, SILAU, 'Pegang HP dengan dua tangan']],
  [/hilang dari gambar/, 'Angka draft hilang dari gambar', [TERLIHAT, 'Rekam saat pandangan jelas', 'Pegang HP dengan dua tangan']],
  [/tidak cukup jelas/, 'Garis air tidak jelas', [DEKAT, SILAU, LAMA]],
  [/di atas angka yang ditandai/, 'Garis air tidak cocok dengan tanda Anda', ['Periksa nilai dan letak setiap tanda', 'Tandai angka terbawah yang masih terlihat', 'Bila tandanya sudah benar, rekam ulang'], true],
  [/tidak bergerak/, 'Garisnya tidak bergerak', ['Pastikan yang terekam air, bukan batas cat', DEKAT, LAMA]],
  [/dua tempat/, 'Ada dua garis yang mirip air', [DEKAT, 'Hindari pantulan di lambung', LAMA]],
  [/terlalu mirip/, 'Lambung dan air terlalu mirip', ['Cari sudut tanpa pantulan', 'Rekam dengan cahaya yang lebih baik', DEKAT]],
  [/hampir diam/, 'Airnya hampir diam', ['Rekam saat airnya bergerak', DEKAT, LAMA]],
  [/sulit dibedakan/, 'Lambung dan air sulit dibedakan', ['Rekam dengan cahaya yang lebih baik', SILAU, DEKAT]],
  [/Ombaknya belum cukup/, 'Ombaknya belum cukup', [LAMA, 'Rekam 90 detik bila ombaknya panjang', 'Video pendek bisa kadang terbaca, kadang tidak']],
  [/terlalu jauh dari air/, 'Tandanya terlalu jauh dari air', ['Tekan Hapus semua di layar tanda', 'Geser ke saat air rendah', 'Tandai juga angka yang paling dekat dengan air'], true],
  [/Urutan angka|Jarak antarangka/, 'Tandanya tidak cocok satu sama lain', ['Periksa nilai setiap tanda', 'Tandai tepat di tepi bawah angkanya', 'Angka yang lebih kecil selalu lebih bawah'], true],
  [/Dua angka belum cukup/, 'Perlu satu tanda lagi', ['Tandai angka yang paling dekat dengan air'], true],
];
const kataTandai = (s) => s.replace(/\bdiketuk\b/g, 'ditandai').replace(/\bKetuk\b/g, 'Tandai').replace(/\bketuk\b/g, 'tandai'); // pesan dari baca.js memakai kata lama; yang diganti hanya tulisannya di layar
const jelaskan = (alasan) => { const t = TOLAK.find(([r]) => r.test(alasan)); return t ? { judul: t[1], saran: t[2], tanda: !!t[3] } : { judul: 'Draft belum terbaca', isi: kataTandai(alasan), saran: [], tanda: /ditandai|tanda|ketuk|angka/i.test(alasan) }; };

// Tombol Kembali di HP: mundur di dalam halaman, dan bertanya dulu bila bacaannya belum disimpan.
// Di dalam aplikasi (BINGKAI, lihat bukaLihat di js/lembar.js) riwayatnya milik aplikasi: Kembali HP memanggil smartsMundur, yang menjalankan mundur() di bawah.
const BINGKAI = parent !== window;
let dalam = false; const masuk = () => { if (!BINGKAI) history.pushState(null, ''); dalam = true; };
addEventListener('popstate', () => { if (!BINGKAI && dalam) mundur(); });
/** Mundur satu lapis. false: sudah di layar pertama, jadi halamannya boleh ditutup. */
function mundur() { if (!dalam) return false; lapisMundur(); return true; }
function lapisMundur() { dalam = false; if (window.DraftVision.tutupIsian()) masuk(); else if ($('#tanya').open) { masuk(); $('#tanya').close(); } else if (layar === 'baca') { masuk(); AKSI.batal(); } else if (lalu && (layar === 'tandai' || layar === 'tolak')) { masuk(); kembaliHasil(); } else if (isi.querySelector('[data-a=keluar]')) mulai(); else if (isi.querySelector('dialog[open]') && !sibuk()) { masuk(); pilihan(); } else { if (layar === 'hasil' && !simpanan) masuk(); AKSI.baru(); } }
const TANPA_GAMBAR = ['mulai', 'kirim', 'tungguKirim', 'bacaan'];
function ganti(nama, html, fokus = true) {
  if (nama === 'mulai' && dalam) { dalam = false; if (!BINGKAI) history.back(); } else if (nama !== 'mulai' && !dalam) masuk();
  layar = nama; segarkanAjak(); isi.innerHTML = html; const ada = !TANPA_GAMBAR.includes(nama); document.body.className = nama; gambarKiriman(); $('#layar').hidden = !ada; $('#utama').classList.toggle('berdua', ada); $('#layar').classList.toggle('tandai', nama === 'tandai'); c.setAttribute('aria-label', { tandai: 'Gambar video untuk ditandai', hasil: 'Video dengan penggaris dan garis air', tolak: 'Gambar video yang ditolak' }[nama] || 'Gambar video');
  if (fokus) { scrollTo(0, 0); const h = isi.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
const henti = () => { cancelAnimationFrame(jalan); jalan = 0; if (S) { S.v.pause(); S.v.muted = true; } };

// 1. Pilih video, lalu kirim
const langkah = (n) => `<ol class="langkah">${['Kirim video', 'Tandai angka', 'Hasil'].map((t, i) => `<li${i + 1 === n ? ' aria-current="step"' : i + 1 < n ? ' class="lewat"' : ''}><span class="no" data-tetap>${i + 1 < n ? ikon('sudah') : i + 1}</span><span>${t}</span></li>`).join('')}</ol>`;
const SYARAT = [['lama', 'Minimal 60 detik', 'Lebih lama lebih baik'], ['angka', 'Tiga angka draft terlihat', 'Dari dekat, tidak melawan silau'], ['air', 'Garis air selalu terlihat', 'Dari awal sampai akhir video']];
const pilihVideo = (n, teks, kelas, lain = '') => `<label class="btn${kelas}">${ikon(n)}<span>${teks}</span><input type="file" accept="video/*"${lain}></label>`;
// Kembali ke SMARTS: mundur ke halaman asalnya bila dibuka dari sana, supaya terasa satu aplikasi.
const keAplikasi = () => { if (BINGKAI) parent.postMessage('smarts:tutupLihat', location.origin); else if (document.referrer.startsWith(location.origin) && history.length > 1) history.go(dalam ? -2 : -1); else location.href = 'index.html'; dalam = false; };
const keLaporan = () => { if (BINGKAI) parent.postMessage('smarts:keDraftVideo', location.origin); else { try { sessionStorage.setItem('keDraftVideo', '1'); } catch { /* penyimpanan ditutup: aplikasinya tetap terbuka */ } location.href = 'index.html'; } };
let dariMaster = false; // bacaan dibuka dari Laporan: sesudah ditutup kembali ke sana, bukan ke layar pertama halaman ini
function mulai(galat = '') {
  if (dariMaster && !galat) { dariMaster = false; if (S) S.lepas(); keAplikasi(); return; }
  dariMaster = false;
  if (kiriman) { kiriman.batal(); kiriman = null; } henti(); if (S) S.lepas(); if (simpanan) identitas = {}; S = H = gambar = berkas = isiData = simpanan = lalu = anjuran = null; titik = []; minta = null;
  ganti('mulai', `${langkah(1)}<section class="kartu"><h2>Rekam atau pilih video</h2><ul class="syarat">${SYARAT.map(([n, t, k]) => `<li><span class="bulat">${ikon(n)}</span><span><b>${t}</b><span>${k}</span></span></li>`).join('')}</ul>${galat ? `<p class="pesan" role="alert">${esc(galat)}</p>` : ''}<div class="dua pilih">${pilihVideo('kamera', 'Rekam video', ' utama', ' capture="environment"')}${pilihVideo('film', 'Pilih video', '')}</div></section><div id="tersimpan"></div>
  <p class="kecil kaki-mulai">Hasilnya masih diuji dan belum otomatis masuk ke Draft Survey. Draft yang dipakai tetap bacaan Anda sendiri.</p><button type="button" class="saku" data-a="kartu"><canvas id="kartuSaku" aria-hidden="true"></canvas><span>Lihat kartu beta tester</span></button>`); window.DraftVision.lukisKartu($('#kartuSaku')); isiTersimpan();
}
// Nama kapal, perusahaan, dan waktu pengambilan: pengingat untuk pemiliknya sendiri. Semuanya boleh kosong dan tidak pernah masuk ke kiriman.
let identitas = {}; const ingatan = new Map(); // ingatan: isian tiap video, supaya video yang sama tidak perlu diisi lagi
const isianIdentitas = (r) => `<div class="isian-data">${[['isiKapal', 'Nama kapal', 'Cth: MV Bahari Jaya', r.kapal], ['isiPerusahaan', 'Nama perusahaan', 'Cth: PT Maju Jaya', r.perusahaan]].map(([id, n, p, v]) => `<div class="isian field"><label for="${id}">${n}</label><input id="${id}" maxlength="60" autocomplete="off" placeholder="${p}" value="${esc(v || '')}"></div>`).join('')}<div class="isian field"><label for="isiWaktu">Waktu pengambilan</label><input type="datetime-local" id="isiWaktu" value="${esc(r.waktu || '')}"></div></div>`; // dilengkapi js/beta-isian.js: daftar nama dan kalender
const bacaIdentitas = () => Bacaan.denganIdentitas({}, { kapal: $('#isiKapal').value, perusahaan: $('#isiPerusahaan').value, waktu: $('#isiWaktu').value });
/** Kapal yang baru saja dibaca biasanya sama untuk keenam letaknya: diisikan lagi bila bacaan terakhirnya belum 12 jam. */
async function isianAwal() { let r = identitas; if (!r.kapal && !r.perusahaan) { const d = (await SimpanBacaan.daftar().catch(() => []))[0]; r = d && Date.now() - Date.parse(d.isi.tgl) < 432e5 ? d.isi : {}; } return { kapal: r.kapal, perusahaan: r.perusahaan, waktu: Bacaan.lokal(new Date()) }; }
// Mengirim videonya. Bacaan pengirim sengaja tidak ditanyakan, supaya jelas bahwa hasilnya hanya dari video (permintaan pemilik, 1 Januari 2027).
const SETUJU = 'Saya berusia minimal 18 tahun, berhak membagikan video ini, dan setuju videonya disimpan serta dipakai untuk mengembangkan DraftVision (wajib).';
function layarKirim() {
  ganti('kirim', `${langkah(1)}<section class="kartu"><div class="vid"><canvas id="sampul" aria-hidden="true"></canvas><div><h2>Kirim videonya dulu</h2><p class="kecil" data-tetap><b>${esc(berkas.name || 'video')}</b>${MB(berkas.size)}, ${Math.round(S.durasi)} s</p></div></div>
  ${isianIdentitas(identitas)}<p class="kecil ingat-data">Kapal, perusahaan, dan waktu hanya pengingat di perangkat ini, tidak ikut dikirim. Boleh dikosongkan.</p>
  <label class="centang"><input type="checkbox" id="setuju"><span>${SETUJU}</span></label>
  <p class="pesan" id="pesan" role="alert" hidden></p><button type="button" class="btn utama lebar" data-a="kirim">Kirim video</button><p class="kecil kaki-kirim"><span>Disimpan di Google Drive pengembang.</span> <a href="privasi.html#kebijakan-privasi" target="_blank" rel="noopener">Kebijakan Privasi</a></p></section>`);
  window.DraftVision.isian(isi); const k = $('#sampul'), g = Math.min(gambar.width, gambar.height); k.width = k.height = 168; k.getContext('2d').drawImage(gambar, (gambar.width - g) / 2, (gambar.height - g) / 2, g, g, 0, 0, 168, 168);
}
function kirim() {
  if (!$('#setuju').checked) { beriPesan('Centang dulu pernyataan bahwa videonya boleh dibagikan.'); $('#setuju').focus(); return; }
  identitas = bacaIdentitas(); ingatan.set(sidik(berkas), identitas); pesan = ''; const b = berkas; kiriman = KirimBacaan.mulai(b, { catatan: 'Beta DraftVision.', lapor: (k) => { if (k !== kiriman && kiriman) return; if (k.st === 'beres') { terkirim.set(sidik(b), k.kode); if ($('#tanya').open) $('#tanya').close(); } gambarKiriman(); if (k.st === 'beres' && layar === 'tungguKirim') bukaHasil(); } });
  tandai(true);
}
const sidik = (b) => [b.name, b.size, b.lastModified].join('|'), sampai = () => !!kiriman && kiriman.st === 'beres', sudahAda = (kode) => ({ st: 'beres', persen: 1, kode, pesan: '', batal() {}, lanjut() {} });
// Kemajuan unggahan di atas layar, sama di setiap langkah sampai hasilnya terbuka.
function gambarKiriman() {
  const e = $('#kiriman'), k = kiriman; e.hidden = !k || ['mulai', 'kirim', 'hasil', 'bacaan'].includes(layar); if (e.hidden) return; e.dataset.st = k.st; const t = k.st === 'beres' ? 'Video terkirim' : k.st === 'gagal' ? `Belum terkirim. ${k.pesan}` : `Mengirim video, ${Math.floor(k.persen * 100)}% dari ${MB(berkas.size)}`, p = $('#kirTeks'); if (p.textContent !== t) p.textContent = t; $('#kirMaju').style.width = k.persen * 100 + '%'; $('#kirLagi').hidden = k.st !== 'gagal';
}
$('#kirLagi').onclick = () => kiriman && kiriman.lanjut();
addEventListener('beforeunload', (e) => { if (kiriman && kiriman.st === 'jalan') e.preventDefault(); });
// Meninggalkan video yang belum selesai dikirim: ditanyakan dulu, karena unggahannya ikut batal.
function tanyaBatal() { return new Promise((r) => { const d = $('#tanya'); d.onclose = () => r(d.returnValue === 'ya'); d.returnValue = ''; d.showModal(); }); }
async function pulang() { if (kiriman && !sampai()) { if (!dalam) masuk(); if (!(await tanyaBatal())) return; } mulai(); }
async function isiTersimpan() {
  let d = []; try { d = await SimpanBacaan.daftar(); } catch { return; } const k = $('#tersimpan'); if (!k || !d.length) return;
  k.innerHTML = `<button type="button" class="kartu menuju" data-a="laporan"><span class="bulat">${ikon('excel')}</span><span><b>Bacaan tersimpan</b><small>${d.length} bacaan di Laporan › Draft Video</small></span></button>`;
}
async function buka(b) {
  const url = URL.createObjectURL(b); berkas = b; lalu = anjuran = null;
  isi.querySelectorAll('button,input').forEach((b) => (b.disabled = true));
  try { S = await sumberVideo(url, 960, b); saat = 0; await S.ambil(0); gambar = await createImageBitmap(S.v); } catch (e) { S = null; URL.revokeObjectURL(url); return mulai(e.message); } titik = []; minta = null; pesan = ''; const ada = terkirim.get(sidik(b)); if (b.size > KirimBacaan.MAKS) return mulai('Videonya lebih dari 500 MB. Potong sampai sekitar 60 detik, lalu coba lagi.'); if (ada) { identitas = ingatan.get(sidik(b)) || identitas; kiriman = sudahAda(ada); tandai(true); } else { identitas = await isianAwal(); if (berkas === b) layarKirim(); }
}

// 2. Menandai. Video tampil utuh, supaya angka teratas dan air sama-sama terlihat.
function ukur(rasio, tinggiMaks, tajam = 3) { const w = $('#layar').clientWidth, t = Math.min(w / rasio, tinggiMaks), l = t * rasio, d = Math.min(tajam, devicePixelRatio || 1); c.style.width = l + 'px'; c.style.height = t + 'px'; c.width = Math.round(l * d); c.height = Math.round(t * d); return d; }
let bingkai = { x: 0, l: 1 }; // letak dan lebar video di dalam kanvas (piksel layar); sisi kosongnya dipakai untuk label
const gambarPenuh = (sumber) => { const d = c.width / c.clientWidth; x.fillStyle = '#0a121a'; x.fillRect(0, 0, c.width, c.height); x.drawImage(sumber, bingkai.x * d, 0, bingkai.l * d, c.height); };
let pilih = null, label = []; // tanda yang dipilih dengan menyentuh labelnya, dan letak semua label di layar (piksel CSS)
const sasaran = () => (titik.includes(pilih) ? pilih : titik.at(-1)); // yang dihapus tombol Hapus: yang dipilih, atau yang terakhir ditandai
let aneh = null; // tanda yang tidak cocok dengan yang lain, dari Tanda.janggal
function gambarTandai() {
  const w = $('#layar').clientWidth, r = S.lebar / S.tinggi, t = Math.min(w / r, innerHeight * (innerWidth >= 900 ? 0.84 : 0.54)), d = ukur(w / t, t + 1); bingkai = { x: (w - t * r) / 2, l: t * r }; gambarPenuh(gambar); const k = bingkai.l * d / S.lebar, ox = bingkai.x * d; let lalu = -99; label = [];
  for (const t of [...titik].sort((a, b) => a.y - b.y)) { const X = ox + t.x * k, Y = t.y * k, kiri = X > 118 * d, a = kiri ? -1 : 1, py = Math.min(c.height - 13 * d, Math.max(lalu + 25 * d, Y, 13 * d)), px = X + a * 34 * d; lalu = py; // label tidak saling menimpa; garisnya tetap di tempat yang diketuk
    x.lineCap = 'round'; for (const [w, s] of [[5, 'rgba(6,16,27,.75)'], [2.4, '#fff']]) { x.strokeStyle = s; x.lineWidth = w * d; x.beginPath(); x.moveTo(X - a * 9 * d, Y); x.lineTo(X + a * 9 * d, Y); x.lineTo(px - a * 8 * d, py); x.stroke(); }
    const janggal = aneh && (aneh.i < 0 || titik[aneh.i] === t), kena = t === pilih; if (kena) { x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(px, py, 14 * d, 0, 7); x.fill(); } x.fillStyle = kena ? '#c62828' : janggal ? '#b45309' : '#157a4c'; x.strokeStyle = '#fff'; x.lineWidth = 2 * d; x.beginPath(); x.arc(px, py, 10 * d, 0, 7); x.fill(); x.stroke(); x.beginPath(); if (kena) { for (const q of [-1, 1]) { x.moveTo(px - 3.8 * d, py - 3.8 * q * d); x.lineTo(px + 3.8 * d, py + 3.8 * q * d); } } else if (janggal) { x.moveTo(px, py - 4.6 * d); x.lineTo(px, py + 0.8 * d); x.moveTo(px, py + 4.4 * d); x.lineTo(px, py + 4.5 * d); } else { x.moveTo(px - 4.2 * d, py + 0.3 * d); x.lineTo(px - 1 * d, py + 3.6 * d); x.lineTo(px + 4.6 * d, py - 3.4 * d); } x.stroke();
    x.font = `650 ${13 * d}px ${HURUF}`; const s = tulisAngka(t.nilai) + ' m', w = x.measureText(s).width + 16 * d, x0 = kiri ? px - 15 * d - w : px + 15 * d; label.push({ t, x0: Math.min(x0, px - 12 * d) / d, x1: Math.max(x0 + w, px + 12 * d) / d, y: py / d, X: X / d, Y: Y / d }); x.fillStyle = kena ? '#c62828' : 'rgba(6,16,27,.84)'; x.beginPath(); x.roundRect(x0, py - 11 * d, w, 22 * d, 11 * d); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, x0 + w / 2, py + 0.5 * d); }
}
const judulTandai = () => (titik.length >= 3 ? `${['Tiga', 'Empat', 'Lima', 'Enam'][titik.length - 3]} angka sudah ditandai` : minta > 0 ? `Tandai tepi bawah angka ${tulisAngka(minta)}` : 'Angka mana yang akan ditandai?');
const kalimatAneh = () => { const t = titik[aneh.i], n = t && `<b>${tulisAngka(t.nilai)} m</b>`; return aneh.jenis === 'jarak' ? (t ? `Tanda ${n} tidak cocok dengan jarak angka yang lain.${aneh.usul ? ` Letaknya lebih cocok untuk <b>${tulisAngka(aneh.usul)} m</b>.` : ''}` : 'Jarak antarangkanya tidak seragam. Ada tanda yang angkanya atau letaknya keliru.') : aneh.jenis === 'loncat' ? 'Kedua angkanya berselisih lebih dari 2 m. Periksa lagi, lalu tandai juga angka di antaranya supaya hasilnya lebih teliti.' : aneh.jenis === 'besar' ? 'Jarak kedua tanda tidak cocok dengan besar angkanya. Periksa lagi angka yang diisi.' : t ? `Tanda ${n} terlalu jauh ke samping dari deret angkanya.` : 'Ada tanda yang terlalu jauh ke samping dari deret angkanya.'; };
const daftarAngka = (a) => { const t = [...a].sort((p, q) => q - p).map(tulisAngka); return t.length < 2 ? t.join('') : `${t.slice(0, -1).join('; ')}${t.length > 2 ? ';' : ''} dan ${t.at(-1)}`; };
const TIGA = 'tiga angka: atas, tengah, dan dekat air', tigaAngka = (s) => (s.angka ? `angka ${daftarAngka(s.angka)} m` : TIGA);
// Deret kecil angka yang sebaiknya ditandai. Di layar tandai, yang sudah diberi centang dan yang berikutnya diberi bingkai.
const deretAngka = (a, maju) => `<ol class="urut">${a.map((v) => { const sudah = maju && titik.some((t) => Math.abs(t.nilai - v) < 0.005), kini = maju && !sudah && minta > 0 && Math.abs(minta - v) < 0.005; return `<li${sudah ? ' class="sudah"' : kini ? ' aria-current="step"' : ''}>${sudah ? ikon('sudah') : ''}${tulisAngka(v)} m</li>`; }).join('')}</ol>`;
const simpanLalu = () => { if (layar === 'hasil' && H && !lalu) lalu = { H, isiData, simpanan, saat, gambar, titik: titik.map((t) => ({ ...t })) }; };
const samaLalu = () => !!lalu && saat === lalu.saat && titik.length === lalu.titik.length && titik.every((t, i) => ['nilai', 'x', 'y'].every((k) => t[k] === lalu.titik[i][k]));
async function kembaliHasil() { while (geser) await new Promise((r) => setTimeout(r, 40)); if (!lalu || (layar !== 'tandai' && layar !== 'tolak')) return; ({ H, isiData, simpanan, saat, gambar, titik } = lalu); lalu = anjuran = minta = null; pesan = ''; hasil(); }
async function ikutiSaran() { const s = Saran.ketuk(H); if (!s) return; simpanLalu(); titik = []; minta = s.angka ? s.angka[0] : s.atas; pesan = ''; anjuran = s; tandai(true); await keSaat(s.detik); if (layar === 'tandai' && anjuran === s && !titik.length) tandai(); }
function tandai(fokus) {
  simpanLalu(); henti(); H = null; aneh = Tanda.janggal(titik); const balik = lalu ? `<button type="button" class="btn lebar${samaLalu() ? ' utama' : ''}" data-a="kembaliHasil">Kembali ke hasil ${A(lalu.isiData.draft)} m</button>` : '', n = titik.length, penuh = n >= MAKS, sama = samaLalu(), kena = titik.includes(pilih), sasar = sasaran(), bantu = kena ? `${tulisAngka(pilih.nilai)} m dipilih. Sentuh lagi labelnya untuk batal.` : sama ? `Tanda untuk hasil ${A(lalu.isiData.draft)} m, di detik ${A(saat, 1)}.` : anjuran && n < 3 ? (anjuran.angka ? 'Tidak terlihat? Ganti angkanya.' : `Tandai ${TIGA}.`) : !n ? 'Isi angkanya, lalu sentuh tepi bawahnya di gambar.' : penuh ? 'Tekan Baca draft.' : n < MIN ? `Paling baik ${TIGA}.` : n === 2 ? 'Satu tanda lagi, yang paling dekat dengan air.' : 'Tekan Baca draft, atau tambah tanda lain.';
  ganti('tandai', `<section class="kartu"><p class="titik3" role="img" aria-label="Langkah 2 dari 3${n ? `, ${n} tanda` : ''}">${[0, 1, 2].map((i) => `<i${i < n ? ' class="ada"' : ''}></i>`).join('')}</p><h2 id="judul">${judulTandai()}</h2>${anjuran && n < 3 && !sama ? `<p class="kecil" id="detik">Detik ${A(anjuran.detik, 1)}, saat air paling rendah</p>${anjuran.angka ? deretAngka(anjuran.angka, true) : ''}` : ''}<p class="kecil" id="bantu">${bantu}</p>${n > 1 && !kena ? '<p class="kecil" id="salahTanda">Salah tanda? Sentuh labelnya di gambar, lalu hapus.</p>' : ''}
  ${sama ? balik : ''}
  ${penuh ? '' : `<div class="atur"><button type="button" class="btn" data-a="kurang" aria-label="Kurangi 0,2">−</button><label><input id="nilai" inputmode="decimal" autocomplete="off" aria-label="Angka draft yang akan ditandai, dalam meter" placeholder="mis. 15,8" value="${minta > 0 ? tulisAngka(minta) : ''}"></label><button type="button" class="btn" data-a="lebih" aria-label="Tambah 0,2">+</button></div>`}
  <div class="baca-nilai" id="bacaNilai" role="status" hidden></div><p class="pesan" id="pesan" role="alert"${pesan ? '' : ' hidden'}>${esc(pesan)}</p>
  ${aneh ? `<div class="pesan" role="alert"><p>${kalimatAneh()}</p><div class="susun">${aneh.usul ? `<button type="button" class="btn utama" data-a="pakaiUsul">Ganti jadi ${tulisAngka(aneh.usul)} m</button>` : ''}${aneh.i >= 0 && titik[aneh.i] !== sasar ? `<button type="button" class="btn" data-a="hapusAneh">Hapus tanda ${tulisAngka(titik[aneh.i].nilai)} m</button>` : ''}</div></div>` : ''}
  ${n ? '' : `<div class="geser"><label for="saat" class="kecil"><span>Geser ke saat air rendah</span><span data-tetap><b id="jam">${A(saat, 1)}</b> / ${A(S.durasi, 0)} s</span></label><input type="range" id="saat" min="0" max="${Math.max(0, Math.floor((S.durasi - 0.3) * 10) / 10)}" step="0.1" value="${saat}">${S.durasi < 30 ? '<p class="kecil ingatSingkat">Videonya singkat. Minimal 60 detik, lebih lama lebih baik.</p>' : ''}</div>`}
  <div${n ? '' : ' hidden'}><div class="dua ikonKiri"><button type="button" class="btn${kena ? ' bahaya' : ''}" data-a="hapus">${ikon('hapus')}Hapus ${n ? tulisAngka(sasar.nilai) : ''} m</button><button type="button" class="btn" data-a="kosongkan">${ikon('hapus')}Hapus semua</button></div><button type="button" class="btn lebar${aneh || sama ? '' : ' utama'}" data-a="baca"${n >= MIN ? '' : ' disabled'}>${aneh ? 'Tetap baca' : sama ? 'Baca draft lagi' : 'Baca draft'}</button></div>${sama ? '' : balik}</section>`, !!fokus); gambarTandai(); segarkanAjak();
}
// Peragaan jari menyentuh tepi bawah angka. Yang baru pertama kali melihatnya begitu angkanya terisi; yang sudah pernah menandai hanya bila 8 detik belum menyentuh gambarnya.
let jamAjak = 0;
function segarkanAjak(ulang = false) {
  const e = $('#ajak'), perlu = layar === 'tandai' && !titik.length && minta > 0 && !tekan; clearTimeout(jamAjak); if (!perlu || ulang) e.hidden = true; if (!perlu) return; $('#ajakAngka').textContent = tulisAngka(minta);
  if (e.hidden) jamAjak = setTimeout(() => { e.hidden = false; }, localStorage.getItem('dv-ketuk') ? 8000 : ulang ? 2500 : 700);
}
// Pembacaan angka yang sedang diketik: cara titiknya dibaca, angka yang mungkin dimaksud, dan angka yang tidak lazim. Pilihannya tinggal diketuk.
function tampilNilai(h) {
  const e = $('#bacaNilai'); if (!e) return; const t = h.nilai ? tulisAngka(h.nilai) : '', u = h.usul ? tulisAngka(h.usul) : '', jauh = h.nilai && titik.length && Math.min(...titik.map((k) => Math.abs(k.nilai - h.nilai))) > 5;
  const isinya = h.ragu ? `<p>Angka di lambung biasanya satu angka di belakang koma. Periksa lagi.</p>` : jauh ? `<p>Jauh dari angka yang sudah ditandai. Periksa lagi.</p>` : h.dalam ? `<p>Draft kapal terbesar pun sekitar 25 m. Periksa lagi.</p>` : h.titik ? `<p>Dibaca <b data-tetap>${t} m</b>. Titik dibaca sebagai desimal.</p>` : h.pesan ? `<p>${esc(h.pesan)}</p>` : '';
  e.hidden = !isinya; e.classList.toggle('ragu', !h.titik || !!h.ragu || !!h.dalam || !!jauh); e.innerHTML = isinya + (u ? `<button type="button" class="btn" data-pakai="${h.usul}">Maksudnya ${u}?</button>` : h.titik && !jauh ? `<button type="button" class="btn" data-pakai="${h.nilai}">Ganti jadi koma</button>` : '');
}
const beriPesan = (s) => { pesan = s; const p = $('#pesan'); if (p) { p.textContent = s; p.hidden = !s; } };
const setelMinta = (v, tulis) => { minta = v > 0 && v <= 30 ? bulat(v) : null; $('#judul').textContent = judulTandai(); if (tulis) { $('#nilai').value = minta ? tulisAngka(minta) : ''; tampilNilai({}); } beriPesan(''); segarkanAjak(); };
function tambah(X, Y, tinggi) {
  if (!(minta > 0)) { beriPesan('Isi dulu angkanya, lalu sentuh tepi bawahnya di gambar.'); return; }
  const kembar = titik.find((t) => Math.abs(t.nilai - minta) < 0.005), salah = titik.find((t) => (t.nilai > minta) !== (t.y < Y)); // angka yang lebih kecil selalu lebih dekat ke air
  if (kembar) { beriPesan(`Angka ${tulisAngka(minta)} sudah ditandai. Ganti angkanya.`); return; }
  if (salah) { beriPesan(`Angka ${tulisAngka(minta)} harus di ${salah.nilai > minta ? 'bawah' : 'atas'} angka ${tulisAngka(salah.nilai)}. Periksa angka atau letaknya.`); return; }
  const jarak = titik.length ? Math.max(0.2, bulat(Math.abs(titik.at(-1).nilai - minta))) : 1; titik.push({ nilai: minta, x: X, y: Y, tinggi }); localStorage.setItem('dv-ketuk', '1'); pilih = null; const ada = (v) => titik.some((t) => Math.abs(t.nilai - v) < 0.005); let v = bulat(minta - jarak); while (v > 0 && ada(v)) v = bulat(v - jarak); minta = (anjuran && anjuran.angka && anjuran.angka.find((a) => a < minta - 0.005 && !ada(a))) || (v > 0 ? v : null); pesan = ''; tandai(); // hanya usulan; petugas mencocokkannya dengan gambar
}
const tempat = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left - bingkai.x) / bingkai.l * S.lebar, (e.clientY - r.top) / r.height * S.tinggi]; };
// Kaca pembesar. Di dekat angka yang jelas, garisnya menempel ke tepi bawah angka itu dan ikut miringnya; menjauh sedikit, garisnya lepas lagi.
let cariTepi = null, tepi = null, miringTadi = 0, tekan = false;
function kaca(e) {
  const [a, b] = tempat(e), k = $('#kaca'), g = k.getContext('2d'), q = gambar.width / S.lebar, l = 34, f = 132 / l, dulu = tepi; if (!cariTepi || cariTepi.gambar !== gambar) { cariTepi = Tanda.siapkan(gambar, S); cariTepi.gambar = gambar; miringTadi = 0; }
  tepi = a >= 0 && b >= 0 && a <= S.lebar && b <= S.tinggi ? cariTepi(a, b) : null; if (tepi && tepi.miring) miringTadi = tepi.m; if (tepi && !dulu && navigator.vibrate) try { navigator.vibrate(10); } catch { /* tidak didukung */ }
  k.style.display = 'block'; k.style.left = a < S.lebar / 2 ? 'auto' : '8px'; k.style.right = a < S.lebar / 2 ? '8px' : 'auto';
  const X = tepi ? 132 + (tepi.x - a) * f : 132, Y = tepi ? 132 + (tepi.y - b) * f : 132, m = tepi && tepi.miring ? tepi.m : miringTadi;
  g.fillStyle = '#000'; g.fillRect(0, 0, 264, 264); g.drawImage(gambar, (a - l) * q, (b - l) * q, 2 * l * q, 2 * l * q, 0, 0, 264, 264); g.lineCap = 'round';
  for (const [w, s] of [[7, 'rgba(6,16,27,.7)'], [3, tepi ? '#5df2a0' : '#5ae2ff']]) { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.moveTo(X - 84, Y - 84 * m); g.lineTo(X + 84, Y + 84 * m); if (!tepi) { g.moveTo(132, 112); g.lineTo(132, 152); } g.stroke(); }
  if (tepi) { g.font = `650 24px ${HURUF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(6,16,27,.84)'; g.beginPath(); g.roundRect(68, 204, 128, 34, 17); g.fill(); g.fillStyle = '#5df2a0'; g.fillText(window.terjemah('Menempel'), 132, 222); }
}
const lepas = () => { tekan = false; $('#kaca').style.display = 'none'; segarkanAjak(true); };
// Label tanda bisa disentuh untuk memilihnya. Jari yang digeser dari label tetap menandai seperti biasa; bila tandanya sudah penuh, garisnya juga bisa disentuh.
let sentuh = null;
function labelDi(e) { const r = c.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top, dekat = (a, y) => a.sort((p, q) => Math.abs(p[y] - Y) - Math.abs(q[y] - Y))[0]; return dekat(label.filter((l) => X >= l.x0 - 6 && X <= l.x1 + 6 && Math.abs(l.y - Y) <= 16), 'y') || (titik.length >= MAKS && dekat(label.filter((l) => Math.abs(l.X - X) <= 24 && Math.abs(l.Y - Y) <= 16), 'Y')) || null; }
c.addEventListener('pointerdown', (e) => { if (layar !== 'tandai' || geser) return; const l = labelDi(e); sentuh = l && { t: l.t, x: e.clientX, y: e.clientY }; if (sentuh) { c.setPointerCapture(e.pointerId); return; } if (titik.length >= MAKS) return; tekan = true; segarkanAjak(); tepi = null; c.setPointerCapture(e.pointerId); kaca(e); });
c.addEventListener('pointermove', (e) => { if (sentuh && Math.hypot(e.clientX - sentuh.x, e.clientY - sentuh.y) > 10) { sentuh = null; if (titik.length < MAKS) { tekan = true; segarkanAjak(); tepi = null; } } if (tekan) kaca(e); }); c.addEventListener('pointercancel', () => { sentuh = null; lepas(); });
c.addEventListener('pointerup', (e) => { if (sentuh) { const { t } = sentuh; sentuh = null; if (layar === 'tandai' && titik.includes(t)) { pilih = pilih === t ? null : t; pesan = ''; tandai(); } return; } if (!tekan) return; kaca(e); lepas(); const [a, b] = tempat(e), t = tepi; if (a >= 0 && b >= 0 && a <= S.lebar && b <= S.tinggi) t ? tambah(t.x, t.y, t.tinggi) : tambah(a, b); }); // dilepas di luar gambar: tidak jadi
c.addEventListener('touchstart', (e) => layar === 'tandai' && e.preventDefault(), { passive: false });
let geser = false, tuju = 0; // gambar mengikuti gesernya; yang terakhir selalu menang
async function keSaat(t) { tuju = t; if (geser) return; geser = true; const s = S; try { while (S === s && saat !== tuju) { const t1 = tuju; await s.ambil(t1); if (S !== s) return; saat = t1; gambarPenuh(s.v); } if (S === s) gambar = await createImageBitmap(s.v); } finally { geser = false; } }

// Membaca, dengan kemajuan yang sebenarnya dan dapat dibatalkan.
async function hitung() {
  if (titik.length < MIN || geser) return; const s = S; batal = false; pesan = ''; ganti('baca', `<section class="tunggu"><div class="kepala"><div><h2><i class="denyut"></i>Membaca video</h2><p>Mengikuti angka dan garis air.</p></div><b id="persen">0%</b></div>
  <div class="pita"><canvas id="pita" role="img" aria-label="Potongan video di deret angka, disusun menurut waktu"></canvas><i class="kini" hidden></i></div><div class="maju"><i></i></div><p class="ujung"><span>Awal video</span><span>Akhir video</span></p>
  <div class="kaki"><span id="sisa"></span><button type="button" class="btn" data-a="batal">Batal</button></div></section><p class="kecil" id="jeda" role="status">Bila aplikasi lain dibuka, pembacaan berhenti sebentar, lalu dilanjutkan saat Anda kembali.</p>`); isi.setAttribute('aria-live', 'off'); let h, nyala = null;
  const nyalakan = async () => { try { nyala = await navigator.wakeLock.request('screen'); } catch { /* tidak didukung: layar bisa padam, pembacaan dilanjutkan sesudahnya */ } }; nyalakan();
  const kembali = () => { if (document.hidden) return; nyalakan(); const p = $('#jeda'); if (p && !s.latar) p.textContent = `Dilanjutkan dari ${$('#persen').textContent}.`; }; document.addEventListener('visibilitychange', kembali);
  const judul = document.title, tanda = titik.map(({ nilai, x, y }) => ({ nilai, x, y })), jeda = new MessageChannel(); let lanjut = null, pita = null, mulaiJam = 0, sisaLalu = 0; jeda.port1.onmessage = () => lanjut && lanjut(); // jeda sangat singkat, supaya layar sempat digambar dan tombol Batal tetap bekerja; tidak diperlambat saat aplikasi lain dibuka
  const sumber = { lebar: s.lebar, tinggi: s.tinggi, durasi: s.durasi, ambil: async (t) => { await new Promise((r) => { lanjut = r; jeda.port2.postMessage(0); }); const im = await s.ambil(t); if (!document.hidden && !batal && S === s) { gambarPenuh(s.kanvas); } if (!batal && S === s) pita.gambar(t); return im; } };
  const perkirakan = (p) => { const kini = performance.now(); if (!mulaiJam) { mulaiJam = kini; return; } if (p < 0.08 || kini - sisaLalu < 1500) return; sisaLalu = kini; const d = (kini - mulaiJam) * (1 - p) / p / 1000; $('#sisa').textContent = d < 4 ? 'Sebentar lagi' : d < 55 ? `Sekitar ${Math.ceil(d / 5) * 5} detik lagi` : `Sekitar ${Math.ceil(d / 60)} menit lagi`; };
  try { if (await s.siapkan()) { $('#jeda').textContent = 'Boleh membuka aplikasi lain, pembacaannya tetap berjalan. Jangan menutup halaman ini.'; $('.tunggu .kepala p').textContent = 'Boleh membuka aplikasi lain.'; } if (batal) throw Error('batal'); pita = Tunggu.mulai($('#pita'), s, tanda);
    h = await BacaDraft.bacaDraft(sumber, tanda, { tAwal: saat, maju: (p) => { if (batal) throw Error('batal'); $('.maju i').style.width = p * 100 + '%'; $('#persen').textContent = Math.round(p * 100) + '%'; perkirakan(p); if (document.hidden) document.title = `${Math.round(p * 100)}% dibaca`; } }); } catch (e) { h = { terbaca: false, alasan: 'Video gagal dibaca: ' + e.message }; }
  s.istirahat(); jeda.port1.close(); document.title = judul; if (document.hidden && !batal && S === s) { document.title = h.terbaca ? 'Selesai dibaca' : 'Belum terbaca'; document.addEventListener('visibilitychange', () => { document.title = judul; }, { once: true }); }
  document.removeEventListener('visibilitychange', kembali); if (nyala) nyala.release().catch(() => {}); isi.setAttribute('aria-live', 'polite'); if (S !== s) return; if (batal) return tandai(true); H = h; if (sampai()) bukaHasil(); else ganti('tungguKirim', `${langkah(3)}<section class="kartu"><h2>Menunggu video terkirim</h2><p class="kecil">Videonya selesai dibaca. Hasilnya terbuka sendiri begitu videonya sampai. Jangan tutup halaman ini.</p></section>`);
}
function bukaHasil() { if (H.terbaca) { isiData = { ...Bacaan.ringkas(H), durasi: Math.round(S.durasi * 10) / 10, ...identitas, ...(kiriman && kiriman.kode ? { kode: kiriman.kode } : {}) }; simpanan = lalu = anjuran = null; hasil(); } else ditolak(); }

// 3. Hasil
// Grafik dibuat ulang dari angka yang disimpan, tanpa videonya. Skala tegak di kiri, rata-ratanya di kanan, jadi bidangnya tepat di tengah kartu.
function grafik(r) {
  const d = Bacaan.uraikan(r), ada = d.z.filter((v) => v === v), lo = Math.min(...ada), hi = Math.max(...ada), b = Bacaan.rentang(r), langkah = [0.05, 0.1, 0.2, 0.5, 1].find((l) => (hi - lo) / l <= 4.5) || 2, y0 = Math.floor((Math.min(lo, b.bawah) - 0.005) / langkah) * langkah, y1 = Math.ceil((Math.max(hi, b.atas) + 0.005) / langkah) * langkah, akhir = d.ts.at(-1), KI = 40, KA = 290, X = (t) => KI + t / akhir * (KA - KI), Y = (v) => 8 + (y1 - v) / (y1 - y0) * 150, q = (v) => v.toFixed(1);
  const garis = (z) => { let p = '', sambung = false; z.forEach((v, i) => { if (v === v) { p += (sambung ? 'L' : 'M') + q(X(d.ts[i])) + ' ' + q(Y(v)); sambung = true; } else sambung = false; }); return p; }, sela = d.z.some((v, i) => v !== v && d.isi[i] === d.isi[i]), luar = d.z.some((v, i) => v === v && !d.pakai[i]);
  const datar = []; for (let v = y0; v < y1 + 1e-6; v += langkah) datar.push(v); const lt = [5, 10, 15, 20, 30, 60, 120, 300].find((l) => akhir / l <= 5) || 600, tegak = []; for (let t = 0; t <= akhir + 0.2; t += lt) tegak.push(t); if (akhir - tegak.at(-1) > lt * 0.45) tegak.push(Math.round(akhir));
  return `<svg id="grafik" viewBox="0 0 330 192" role="img" aria-label="Naik turunnya air, dari ${A(lo)} sampai ${A(hi)} meter, rata-rata ${A(r.draft)} meter"><rect x="${KI}" width="${KA - KI}" y="${q(Y(b.atas))}" height="${q(Y(b.bawah) - Y(b.atas))}"/>${datar.map((v) => `<line class="kisi" x1="${KI}" x2="${KA}" y1="${q(Y(v))}" y2="${q(Y(v))}"/><text x="${KI - 5}" y="${q(Y(v) + 4)}" text-anchor="end">${A(v, langkah < 0.1 ? 2 : 1)}</text>`).join('')}${tegak.map((t) => `<text x="${q(X(Math.min(t, akhir)))}" y="174" text-anchor="middle">${t}</text>`).join('')}<text x="165" y="189" text-anchor="middle">Waktu (detik)</text>${sela ? `<path class="sela" d="${garis(d.isi.map((v, i) => [i - 1, i, i + 1].some((k) => d.z[k] !== d.z[k]) ? v : NaN))}"/>` : ''}${luar ? `<path class="luar" d="${garis(d.z.map((v, i) => (d.pakai[i] && d.pakai[i - 1] !== 0 && d.pakai[i + 1] !== 0 ? NaN : v)))}"/>` : ''}<path d="${garis(d.z.map((v, i) => (d.pakai[i] ? v : NaN)))}"/><line class="rata" x1="${KI}" x2="${KA}" y1="${q(Y(r.draft))}" y2="${q(Y(r.draft))}"/><text class="nilai" x="${KA + 4}" y="${q(Y(r.draft) + 4)}">${A(r.draft)}</text></svg><p class="ket"><span><i></i>Tinggi air (m)</span><span class="r"><i></i>Rata-rata</span><span class="b"><i></i>Rentang</span>${sela ? '<span class="s"><i></i>Sempat tidak terbaca</span>' : ''}${luar ? '<span class="l"><i></i>Ombak terpotong, tidak dirata-rata</span>' : ''}</p>`;
}
const barisRentang = (r) => { const b = Bacaan.rentang(r), t = `${A(b.bawah)} sampai ${A(b.atas)} m`; return r.singkat ? [`Rentang ${t}`, 'Videonya terlalu singkat'] : [`Rentang ${t}`, `Tingkat kepercayaan ${Bacaan.PERCAYA}%`]; };
const kalimatRentang = (r) => { const [a, b] = barisRentang(r); return `${a}, ${b[0].toLowerCase()}${b.slice(1)}`; };
// Keterangan hasil sebagai petak berpasangan: [nama, isi, keterangan kecil, selebar kartu].
const petak = (baris) => `<dl class="petak" id="rincian">${baris.map(([a, b, c, penuh]) => `<div${penuh ? ' class="penuh"' : ''}><dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ''}</dd></div>`).join('')}</dl>`;
const rincian = (r, tambahan = []) => { const pakai = Bacaan.dipakai(r), z = r.z.filter((v, i) => v !== null && pakai[i]), lama = Bacaan.lama(r); return petak([['Dirata-rata dari', r.ombak > 1 ? `${r.ombak} ombak utuh` : 'seluruh video'], ['Air naik turun', `${Math.round((Math.max(...z) - Math.min(...z)) / 100)} cm`], ['Lama video', `${lama} detik`, lama < 60 ? 'minimal 60 detik' : ''], ['Tingkat kepercayaan', ...(r.singkat ? ['<span aria-hidden="true">–</span><span class="sembunyi">tidak bisa dihitung</span>', 'video terlalu singkat'] : [`${Bacaan.PERCAYA}%`, 'diukur pada video buatan'])], ...tambahan]); };
// Sebab plus minusnya besar. Tetap ditulis pada bacaan yang disimpan, supaya angkanya tidak tampak lebih meyakinkan daripada saat dibaca.
const saranHasil = (r, tanpaSebab) => { const t = r.penyebab && !r.singkat && !tanpaSebab ? r.penyebab : ''; return t ? `<p class="kecil jarak">${esc(t)}</p>` : ''; };
const angkaHasil = (r) => `<h2 class="angka"><b>${A(r.draft)}</b> <span>m</span> <span>± ${Bacaan.cm(r.galat)} cm</span></h2><p>${kalimatRentang(r)}.</p><p class="ingat">${CATATAN}</p>${grafik(r)}${rincian(r, r.kode ? [barisKode(r.kode)] : [])}${saranHasil(r)}`;
// Semua pertanyaan dan tindakan yang jarang dipakai muncul di satu lembar di bawah layar (#lembar). Tidak ada yang disimpan atau dikirim sebelum ditekan.
const IKON = { lama: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', angka: '<path d="M5 3.5v17M5 5h6M5 9.7h4M5 14.3h6M5 19h4M15.5 8.5l2.5-2v11"/>', air: '<path d="M3 9c3 0 3 2 6 2s3-2 6-2 3 2 6 2M3 15c3 0 3 2 6 2s3-2 6-2 3 2 6 2"/>', kamera: '<rect x="2.5" y="6" width="13" height="12" rx="2.8"/><path d="M15.5 10.6l6-3.4v9.6l-6-3.4"/>', film: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M10 8.8v6.4l5-3.2z"/>', simpan: '<path d="M6 3.5h9.5l5 5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5z"/><path d="M8 3.5V8h6M7.5 20.5V15A1.5 1.5 0 0 1 9 13.5h6a1.5 1.5 0 0 1 1.5 1.5v5.5"/>', sudah: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', putar: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>', jeda: '<path d="M8.5 6v12M15.5 6v12" stroke-width="3.6"/>', ulang: '<path d="M5 12a7 7 0 1 0 2.3-5.2M5 4v4.2h4.2"/>', suara: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/>', hening: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.8l4.5 4.5M20.5 9.8 16 14.3"/>', excel: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M3.5 14.75h17M10 9.5V20"/>', bagikan: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>', catatan: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', kirim: '<path d="M4 11.5 20 4l-5 16-3.5-6.5z"/>', video: '<path d="M4 6.5h11v11H4zM15 10.5l5-3v9l-5-3"/>', salin: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>', hapus: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7"/>' };
const ikon = (n) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[n]}</svg>`;
const sibuk = () => !!isi.querySelector('#pilihan button:disabled'); // sedang menyimpan atau mengirim
function pilihan(tahap = '') {
  const k = $('#pilihan'), l = $('#lembar'); if (!k) return; segarkan(); if (!tahap) { k.innerHTML = ''; if (l.open) l.close(); return; }
  const isian = `<label class="isian"><span>Catatan (tidak wajib)</span><input id="isiCatatan" maxlength="60" autocomplete="off" placeholder="mis. nama dermaga" value="${esc(isiData.catatan || '')}"></label>`, b = (a, t, u = '') => `<button type="button" class="btn${u}" data-a="${a}">${t}</button>`, tanya = (t) => `<p class="tanya" tabindex="-1" autofocus>${t}</p>`, batalkan = b('tutup', 'Tidak jadi', ' polos');
  k.innerHTML = tahap === 'keluar' ? `${tanya('Bacaan ini belum disimpan. Keluar dari layar ini?')}${b('tanyaSimpan', 'Simpan dulu', ' utama')}${b('keluar', 'Keluar tanpa menyimpan')}${batalkan}`
    : tahap === 'simpan' ? `${tanya('Apa yang disimpan di perangkat ini?')}${isian}${b('simpanVideo', `Angka dan videonya (${MB(berkas.size)})`, ' utama')}${b('simpanAngka', 'Angkanya saja')}${batalkan}`
    : tahap === 'catatan' ? `${tanya('Keterangan bacaan ini')}<p class="kecil">Hanya nama kapal, perusahaan, waktu, dan catatan. Angka bacaannya tidak bisa diubah.</p>${isianIdentitas({ ...isiData, waktu: Bacaan.waktuAmbil(isiData) })}${isian}${b('simpanCatatan', 'Simpan', ' utama')}${batalkan}`
    : tahap === 'hapus' ? `${tanya('Hapus bacaan ini dari perangkat? Tidak bisa dikembalikan.')}${b('hapusSemua', simpanan.video ? 'Hapus angka dan videonya' : 'Hapus bacaan ini', ' bahaya')}${simpanan.video ? b('hapusVideo', 'Hapus videonya saja') : ''}${batalkan}`
    : '';
  window.DraftVision.isian(k); if (!l.open) l.showModal(); l.scrollTop = 0; k.querySelector('.tanya').focus({ preventScroll: true });
}
const LEMBAR = '<dialog id="lembar"><div class="susun" id="pilihan"></div></dialog>';
function pasangLembar() { const l = $('#lembar'); l.onclick = (e) => { if (e.target === l && !sibuk()) pilihan(); }; l.oncancel = (e) => { if (sibuk()) e.preventDefault(); }; l.onclose = () => { if (!l.open) $('#pilihan').innerHTML = ''; }; }

// Letak draft dan pembacaan ke berapa. Keduanya boleh kosong. Kapalnya dilihat dari atas, haluan di atas, jadi kirinya memang di kiri.
let letakLalu = {}, lain = [], keOtomatis = true; // letakLalu: pilihan untuk video yang sama, tetap dipakai sesudah Ubah tanda; lain: bacaan tersimpan dari kapal dan hari yang sama; keOtomatis: pembacaannya masih usulan, bukan pilihan pengguna
const tanggal = (r) => Bacaan.waktuAmbil(r).slice(0, 10), hari = (r) => `${tanggal(r)}|${(r.kapal || '').toLowerCase()}`, titikLetak = (k) => `<button type="button" class="titik-letak ${k}" data-letak="${k}" aria-label="${Bacaan.LETAK[k]}" aria-pressed="false"></button>`;
const petakLetak = () => `<div class="letak"><h2>Letak draft ini <span>boleh dikosongkan</span></h2><div class="kapal" role="group" aria-label="Letak draft ini"><em aria-hidden="true">Kiri</em><em aria-hidden="true">Kanan</em><svg viewBox="0 0 84 184" preserveAspectRatio="none" aria-hidden="true"><path d="M42 2C60 16 81 36 81 66V166Q81 181 66 181H18Q3 181 3 166V66C3 36 24 16 42 2Z"/></svg>${['Haluan', 'Tengah', 'Buritan'].map((n) => titikLetak(n.toLowerCase() + 'Ki') + `<span aria-hidden="true">${n}</span>` + titikLetak(n.toLowerCase() + 'Ka')).join('')}<b class="nama-kapal" id="namaKapal" data-tetap hidden></b></div><p class="letak-nama" id="letakNama" hidden></p><div class="ke" role="group" aria-labelledby="judulKe"><h2 id="judulKe">Pembacaan ke berapa</h2><button type="button" class="btn" data-ke="-1" aria-label="Kurangi satu">−</button><output id="ke"></output><button type="button" class="btn" data-ke="1" aria-label="Tambah satu">+</button></div><p class="kecil" id="hariIni" hidden></p></div>`;
const seletak = (k) => (k ? lain.filter((d) => d.id !== (simpanan && simpanan.id) && d.isi.letak === k).map((d) => d.isi).sort((a, b) => (a.ke || 99) - (b.ke || 99)) : []);
const usulKe = (k) => { const d = seletak(k); return k ? Math.min(Bacaan.MAKS_KE, Math.max(d.length, ...d.map((r) => r.ke || 0)) + 1) : undefined; };
async function muatLain() { const s = isiData, d = await SimpanBacaan.daftar().catch(() => []); if (!isiData || hari(isiData) !== hari(s)) return; lain = d.filter((r) => hari(r.isi) === hari(s)); segarkan(); }
// Menyamakan semua yang tampil di layar hasil dengan isiData dan simpanan.
function segarkan() {
  if (!$('#kabar')) return; const r = isiData, nama = Bacaan.labelBacaan(r), ct = $('#catatan'), d = seletak(r.letak); segarkanAlat();
  ct.textContent = r.catatan || ''; ct.hidden = !r.catatan; isi.querySelectorAll('[data-letak]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.letak === r.letak)); $('#letakNama').hidden = !r.letak; $('#letakNama').textContent = r.letak ? Bacaan.LETAK[r.letak] : '';
  $('#ke').textContent = r.ke || ''; $('#ke').setAttribute('aria-label', r.ke ? `Pembacaan ke-${r.ke}` : 'Belum diisi'); isi.querySelectorAll('[data-ke]').forEach((b) => b.setAttribute('aria-disabled', +b.dataset.ke < 0 ? !r.ke : r.ke === Bacaan.MAKS_KE));
  const h = $('#hariIni'); h.hidden = !d.length; h.textContent = d.length ? `${tanggal(r) === Bacaan.lokal(new Date()).slice(0, 10) ? 'Tersimpan hari ini' : 'Tersimpan di hari yang sama'} di ${Bacaan.LETAK[r.letak].toLowerCase()}: ${d.map((q) => `${q.ke ? Bacaan.namaKe(q.ke) + '\u00a0' : ''}${A(q.draft)}\u00a0m`).join(', ')}.` : '';
  const u = $('#label'); if (u) { u.textContent = nama; u.hidden = !nama; }
  $('#identitas').innerHTML = `${r.kapal ? `<b data-tetap>${esc(r.kapal)}</b>` : ''}${r.perusahaan ? `<span data-tetap>${esc(r.perusahaan)}</span>` : ''}<span>${esc(Bacaan.waktu(Bacaan.waktuAmbil(r)))}</span>`; $('#namaKapal').textContent = r.kapal || ''; $('#namaKapal').hidden = !r.kapal;
  kabari(simpanan ? `Tersimpan di perangkat ini${simpanan.video ? ', dengan videonya' : ', tanpa video'}.` : 'Belum disimpan, hilang bila halamannya ditutup.', false);
  const t = $('#tSimpan'); t.className = simpanan ? 'sudah' : ''; t.dataset.a = simpanan ? 'sudahSimpan' : 'tanyaSimpan'; t.innerHTML = ikon(simpanan ? 'sudah' : 'simpan'); t.title = simpanan ? 'Sudah tersimpan' : 'Simpan di perangkat ini'; t.setAttribute('aria-label', t.title);
}
async function setelBacaan(ubah) { // bacaan yang sudah disimpan langsung diperbarui
  const lama = isiData, { letak, ke, ...r } = { ...lama, ...ubah }, baru = { ...r, ...(letak ? { letak } : {}), ...(ke ? { ke } : {}) }; isiData = baru; letakLalu = { berkas, letak, ke }; beriPesan(''); segarkan(); if (!simpanan) return;
  try { await SimpanBacaan.ubah(simpanan.id, baru); } catch { if (isiData === baru) { isiData = lama; segarkan(); kabari('Letaknya belum tersimpan. Coba lagi.'); } }
}
isi.addEventListener('click', (e) => { const b = e.target.closest('[data-letak],[data-ke]'); if (!b || !isiData) return;
  if (b.dataset.letak) { const k = isiData.letak === b.dataset.letak ? undefined : b.dataset.letak; setelBacaan({ letak: k, ...(keOtomatis || !isiData.ke ? { ke: usulKe(k) } : {}) }); }
  else { const n = Math.min(Bacaan.MAKS_KE, Math.max(0, (isiData.ke || 0) + +b.dataset.ke)); if (n === (isiData.ke || 0)) return; keOtomatis = false; setelBacaan({ ke: n || undefined }); } }); // turun dari 1 berarti dikosongkan
const kabari = (s, tampak = true) => { const k = $('#kabar'); if (!k) return; k.textContent = s; if (tampak) k.scrollIntoView({ block: 'nearest', behavior: diam ? 'auto' : 'smooth' }); };
let jamSebut = 0; const sebut = (s) => { const p = $('#sebut'); p.textContent = s; p.hidden = false; clearTimeout(jamSebut); jamSebut = setTimeout(() => (p.hidden = true), 2600); }; // tulisan sebentar di atas video
async function simpan(denganVideo) {
  const s = isiData, baru = denganCatatan(s); $('#pilihan').querySelectorAll('button,input').forEach((b) => (b.disabled = true)); const t = $('#pilihan .tanya'); if (t) t.textContent = 'Menyimpan…'; try { const v = denganVideo ? { berkas, jenis: berkas.type, kode: kiriman ? kiriman.kode : '', titik: H.skala.titik, tAwal: saat, lebar: H.lebar, tinggi: H.tinggi, miring: H.miring, T: H.T.map((t) => (t ? [...t] : null)) } : null; const id = await SimpanBacaan.simpan(baru, v); if (isiData !== s) return; isiData = baru; simpanan = { id, video: v ? v.berkas.size : 0 }; pilihan(); sebut(v ? 'Tersimpan dengan videonya' : 'Angkanya tersimpan'); } catch { if (isiData === s) { pilihan(); kabari('Belum tersimpan. Memorinya mungkin penuh.'); } }
}
const denganCatatan = (s) => { const { catatan, ...r } = s, k = $('#isiCatatan'), c = k ? Bacaan.rapikanCatatan(k.value) : catatan; return c ? { ...r, catatan: c } : r; };
async function simpanCatatan() { // kapal, perusahaan, waktu, dan catatan; bacaan yang belum disimpan cukup diganti di layar
  const s = isiData, baru = Bacaan.denganIdentitas(denganCatatan(s), { kapal: $('#isiKapal').value, perusahaan: $('#isiPerusahaan').value, waktu: $('#isiWaktu').value }); $('#pilihan').querySelectorAll('button,input').forEach((b) => (b.disabled = true));
  try { if (simpanan) await SimpanBacaan.ubah(simpanan.id, baru); if (isiData !== s) return; isiData = baru; identitas = Bacaan.denganIdentitas({}, baru); if (!simpanan && berkas) ingatan.set(sidik(berkas), identitas); pilihan(); kabari(simpanan ? 'Keterangannya disimpan.' : 'Keterangannya diganti. Bacaan ini belum disimpan.'); lain = []; muatLain(); } catch { if (isiData === s) { pilihan(); kabari('Keterangannya belum tersimpan. Coba lagi.'); } }
}
function hasil() {
  if (!simpanan && berkas && letakLalu.berkas === berkas) { const { letak, ke } = letakLalu; isiData = { ...isiData, ...(letak ? { letak } : {}), ...(ke ? { ke } : {}) }; }
  H.pakai = Bacaan.dipakai(isiData); if (H.tepi === undefined) try { H.tepi = Tanda.deret(gambar, S, H.skala); } catch { H.tepi = null; } // hanya untuk tampilan
  const anjur = Saran.ketuk(H); ganti('hasil', `<div class="bilah${simpanan ? ' satu' : ''}"><p class="pesan" id="pesan" role="status" hidden></p>${simpanan ? '' : '<button type="button" class="btn" data-a="ulangi">Ubah tanda</button>'}<button type="button" class="btn utama" data-a="baru">Selesai</button></div><section class="kartu">${ALAT}<h2 class="angka sembunyi"><b>${A(isiData.draft)}</b> <span>m</span> <span>± ${Bacaan.cm(isiData.galat)} cm</span></h2>${petakLetak()}<div class="rinci">${grafik(isiData)}${rincian(isiData, barisTanda(anjur))}${saranHasil(isiData, !!(anjur && Saran.perlu(H, anjur)))}${kotakSaran(anjur)}</div></section>${LEMBAR}`); c.setAttribute('aria-label', `Video dengan penggaris dan garis air. ${kalimatRentang(isiData)}. ${CATATAN}`); siapkanKartu(); putar();
}
// Semua tindakan berjajar dalam satu baris di atas kartu, seperti di halaman Sounding. Isinya mengikuti keadaan: sudah disimpan atau belum, ada videonya atau tidak.
// Tanda yang dipakai dan saat air paling rendah, sebagai baris di daftar keterangan.
const barisKode = (kode) => ['Kode kiriman video', `<button type="button" class="salin" data-a="salinKode" aria-label="Salin kode kiriman"><span data-tetap>${esc(kode)}</span>${ikon('salin')}</button>`, 'sebutkan ke pengembang bila videonya ingin dihapus', true];
const barisTanda = (s) => [['Angka yang ditandai', `${[...H.skala.titik].map((t) => t.nilai).sort((a, b) => b - a).map(tulisAngka).join('; ')} m`, '', true], ['Ditandai di', `detik ${A(saat, 1)}`, '', !s], ...(s ? [['Air paling rendah di', `detik ${A(s.detik, 1)}`]] : []), ...(kiriman && kiriman.kode ? [barisKode(kiriman.kode)] : [])];
// Saran menandai ulang, hanya bila dapat memperkecil plus minusnya.
function kotakSaran(s) {
  if (!s || H.singkat) return ''; if (!Saran.perlu(H, s)) return '<p class="kecil jarak" id="saran">Tandanya sudah cukup, tidak perlu diulang.</p>';
  return `<div class="saran" id="saran"><h3>Supaya plus minusnya lebih kecil</h3><p class="kecil">Tandai ulang saat air paling rendah${s.angka ? ':' : `. Pilih ${TIGA}.`}</p>${s.angka ? deretAngka(s.angka) : ''}<button type="button" class="btn utama lebar" data-a="ikutiSaran">Tandai ulang di detik ${A(s.detik, 1)}</button></div>`;
}
const ALAT = '<div class="alat" id="alat" role="group" aria-label="Tindakan untuk bacaan ini"></div><p class="identitas" id="identitas"></p><p class="catatan" id="catatan" data-tetap hidden></p><p class="kecil" id="kabar" role="status"></p>';
function segarkanAlat() {
  const t = [!simpanan && ['tanyaSimpan', 'simpan', 'Simpan'], ['bagikan', 'bagikan', 'Bagikan'], ['excel', 'excel', 'Excel', 'Unduh Excel'], ['tanyaCatatan', 'catatan', 'Keterangan', 'Isi keterangan'], simpanan && ['tanyaHapus', 'hapus', 'Hapus', 'Hapus dari perangkat ini']].filter(Boolean);
  const k = $('#alat'), kunci = t.map((b) => b[0] + b[2]).join(); if (k.dataset.kunci === kunci) return; const fokus = k.contains(document.activeElement) && document.activeElement.dataset.a; k.dataset.kunci = kunci;
  k.innerHTML = t.map(([a, i, n, p]) => `<button type="button" data-a="${a}"${p ? ` aria-label="${p}" title="${p}"` : ''}>${ikon(i)}<span>${n}</span></button>`).join(''); if (fokus) (k.querySelector(`[data-a=${fokus}]`) || k.firstChild).focus({ preventScroll: true });
}
const siapkanKartu = () => { lain = []; keOtomatis = !isiData.ke; $('#sebut').hidden = true; pasangLembar(); segarkan(); muatLain(); };
// Bacaan tersimpan: dengan videonya, efeknya diputar lagi; tanpa video, hanya angka dan grafiknya.
async function bukaSimpanan(id) {
  try {
    const d = await SimpanBacaan.ambil(id), v = d.video ? await SimpanBacaan.video(id) : null; if (!Bacaan.sah(d.isi)) throw Error('rusak'); identitas = Bacaan.denganIdentitas({}, { ...d.isi, waktu: Bacaan.waktuAmbil(d.isi) }); // ditandai ulang: tetap kapal dan waktu bacaan ini
    if (v) { const s = await sumberVideo(URL.createObjectURL(v.berkas)), o = Bacaan.uraikan(d.isi); S = s; berkas = v.berkas; kiriman = sudahAda(v.kode || ''); titik = v.titik.map((t) => ({ nilai: t.nilai, x: t.x, y: t.y })); saat = v.tAwal || 0; await s.ambil(saat); gambar = await createImageBitmap(s.v);
      H = { terbaca: true, draft: d.isi.draft, galat: d.isi.galat, singkat: d.isi.singkat, penyebab: d.isi.penyebab, hz: d.isi.hz, z: o.z, ombak: { ombak: d.isi.ombak }, T: v.T, miring: v.miring, lebar: v.lebar, tinggi: v.tinggi, skala: BacaDraft.buatSkala(titik) }; isiData = d.isi; simpanan = { id, video: d.video }; hasil(); return; }
    isiData = d.isi; simpanan = { id, video: 0 }; tampilBacaan();
  } catch { mulai('Bacaan ini tidak dapat dibuka.'); }
}
const tampilBacaan = () => { ganti('bacaan', `<section class="kartu">${ALAT}<p class="label" id="label" hidden></p>${angkaHasil(isiData)}<div class="rinci">${petakLetak()}</div></section>${LEMBAR}`); siapkanKartu(); };
// Layar ditolak: bagian gambar di sekitar tanda, selebar layar.
const tinggiPotong = () => { const w = $('#layar').clientWidth; return Math.min(S.tinggi, S.lebar * Math.min(w / 1.2, innerHeight * (LEBAR() ? 0.84 : 0.38)) / w); };
// Efeknya digambar oleh efek.js.
// Tinggi kanvasnya dihitung dari 100svh (#svh), yaitu tinggi layar saat bilah alamat HP tampil, dikurangi baris tombol dan sedikit kartu di bawahnya.
// Baris tombolnya menempel di bawah layar, jadi selalu terlihat. Panel angka dan grafik menumpang di bagian bawah gambar.
const INTIP = 78; // baris tindakan di atas kartu terlihat utuh beserta tulisannya
let ukuran = '', kini = 0;
function ukurHasil() {
  const w0 = $('#layar').clientWidth, sisa = (LEBAR() ? innerHeight - 32 : $('#svh').offsetHeight - 59 - parseFloat(getComputedStyle($('.bilah')).paddingBottom) - INTIP) - parseFloat(getComputedStyle($('#layar')).paddingTop), r = S.tinggi / S.lebar, w = LEBAR() && r > 1 ? Math.min(w0, sisa / r) : w0, h = Math.max(Math.min(sisa, w * r + 215 * w / 390), Math.min(w * 1.15, 460)), d = Math.min(2, devicePixelRatio || 1);
  c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * d); c.height = Math.round(h * d); $('#kendali').style.width = w + 'px'; $('#kendali').style.height = h + 'px';
  const u = w / 390, b = $('#tGeser').style; b.left = 22 * u - 9 + 'px'; b.width = w - 44 * u + 18 + 'px'; b.bottom = 37 * u - 22 + 'px'; // di antara grafik dan kalimat terbawah, selebar grafiknya
}
function gambarHasil(t) {
  kini = t; const baru = [$('#layar').clientWidth, $('#svh').offsetHeight, S.lebar, S.tinggi].join('/'); if (baru !== ukuran) { ukuran = baru; ukurHasil(); } // tidak ikut berubah saat bilah alamat HP naik turun
  Efek.gambarEfek(x, S.v, c.width, c.height, t, H, { penuh: true, diam, waktu: 'atas', catatan: CATATAN, rentang: barisRentang(isiData) }); setelBilah(t);
}
// Bilah video: digeser ke detik mana pun, gambarnya langsung ikut. Dilepas: diputar lagi, kecuali sebelumnya memang sedang dijeda.
const bilah = $('#tGeser'); let seret = null, loncat = null, tujuLoncat = 0;
function setelBilah(t) { const a = Efek.akhirVideo(H); bilah.max = a; if (!seret) bilah.value = Math.min(t, a); bilah.style.setProperty('--isi', `${a ? +bilah.value / a * 100 : 0}%`); bilah.setAttribute('aria-valuetext', `detik ${A(+bilah.value, 1)}`); }
function keBagian(t) { tujuLoncat = t; loncat ||= (async () => { const s = S, h = H; let t1; do { t1 = tujuLoncat; await keDetik(s.v, t1); if (S !== s || H !== h || layar !== 'hasil') return; gambarHasil(t1); } while (t1 !== tujuLoncat); })().finally(() => { loncat = null; }); return loncat; }
bilah.addEventListener('input', () => { if (layar !== 'hasil') return; if (!seret) { seret = { putar: gerak !== 'jeda' && !diam }; jeda(); } keBagian(+bilah.value); });
bilah.addEventListener('change', async () => { const s = seret, h = H; if (!s) return; await keBagian(+bilah.value); if (seret !== s) return; seret = null; if (s.putar && H === h && layar === 'hasil' && gerak === 'jeda') putar(true); });
// Pemutar. gerak: 'main', 'jeda', 'tutup' (angka akhirnya sedang muncul), atau 'selesai'.
let gerak = '', giliran = 0, bersuara = localStorage.getItem('dv-suara') === '1'; // awalnya senyap (yang terekam biasanya angin dan obrolan); sesudah itu mengikuti pilihan terakhir
function setelGerak(g) { gerak = g; const [i, t] = { main: ['jeda', 'Jeda'], jeda: ['putar', 'Putar'], tutup: ['ulang', 'Putar ulang'], selesai: ['ulang', 'Putar ulang'] }[g], b = $('#tPutar'); $('#kendali').dataset.gerak = g; b.innerHTML = ikon(i); b.title = t; b.setAttribute('aria-label', t); }
// Tombol suara hanya ada bila videonya memang bersuara. Chrome baru mengetahuinya sesudah videonya berputar.
const adaSuara = (v) => !!(v.mozHasAudio || v.webkitAudioDecodedByteCount > 0 || (v.audioTracks && v.audioTracks.length));
function segarkanSuara() { const b = $('#tSuara'), t = bersuara ? 'Matikan suara' : 'Nyalakan suara'; S.v.muted = !bersuara; b.hidden = !adaSuara(S.v); b.innerHTML = ikon(bersuara ? 'suara' : 'hening'); b.title = t; b.setAttribute('aria-label', t); }
const keDetik = (v, t) => new Promise((r) => { if (Math.abs(v.currentTime - t) < 0.01 && v.readyState >= 2 && !v.seeking) return r(); const w = setTimeout(r, 4000); v.addEventListener('seeked', () => { clearTimeout(w); r(); }, { once: true }); v.currentTime = t; });
const jeda = () => { giliran++; henti(); setelGerak('jeda'); };
const ketukVideo = () => { beriPesan(''); if (gerak === 'main') jeda(); else if (gerak === 'tutup') tutup = -1e6; else putar(true); }; // diketuk saat angkanya sedang muncul: langsung tampil semua
async function putar(diminta = false) {
  const lanjut = diminta && gerak === 'jeda', s = S, h = H, n0 = ++giliran, akhir = Efek.akhirVideo(H), masih = () => S === s && H === h && layar === 'hasil' && giliran === n0; henti(); tutup = 0;
  while (document.hidden) await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true })); if (!masih()) return; segarkanSuara();
  if (diam && !diminta) { await keDetik(s.v, akhir); if (masih()) { ukuran = ''; gambarHasil(akhir + Efek.PENUTUP); setelGerak('selesai'); } return; }
  setelGerak('main'); if (!lanjut) { ukuran = ''; await keDetik(s.v, 0); if (!masih()) return; gambarHasil(0); } try { await s.v.play(); } catch { if (!masih()) return; if (!bersuara || s.v.muted) return jeda(); bersuara = false; segarkanSuara(); try { await s.v.play(); } catch { if (masih()) jeda(); return; } } if (!masih()) return; // browser menolak bersuara tanpa ketukan: diputar senyap
  let macet = 0; const langkah = (n) => { if (!masih()) return; let t = s.v.currentTime; if ($('#tSuara').hidden && adaSuara(s.v)) segarkanSuara();
    if (tutup || t >= akhir || s.v.ended) { if (!tutup) { tutup = n; s.v.pause(); setelGerak('tutup'); } t = akhir + (n - tutup) / 1000; } else if (s.v.paused && !document.hidden) { macet ||= n; if (n - macet > 1000) return jeda(); } else macet = 0; // dijeda oleh HP sendiri
    gambarHasil(Math.min(t, akhir + Efek.PENUTUP)); if (t < akhir + Efek.PENUTUP) jalan = requestAnimationFrame(langkah); else { jalan = 0; setelGerak('selesai'); } }; jalan = requestAnimationFrame(langkah);
}
$('#layar').addEventListener('click', (e) => { if (layar !== 'hasil') return; const b = e.target.closest('button'); if (b) AKSI[b.dataset.a](); else if (e.target === c) ketukVideo(); });

// Ditolak: sebabnya, apa yang harus dilakukan, dan tidak pernah ada angka.
// Detik saat garis airnya hilang paling lama, supaya jelas bagian mana yang membuat videonya ditolak.
function bagianHilang(h) { const hz = h.hz || 10; let p = null, a = -1; for (let i = 0; i <= h.z.length; i++) { const ada = i < h.z.length && h.z[i] === h.z[i] && h.z[i] !== null; if (!ada && i < h.z.length) { if (a < 0) a = i; } else if (a >= 0) { if (!p || i - a > p[1] - p[0]) p = [a, i]; a = -1; } } return p && (p[1] - p[0]) / hz >= 1 ? p.map((i) => Math.round(i / hz)) : null; }
// Saran detik dan angka di layar ditolak. Sebab yang garis airnya sendiri diragukan tidak diberi saran: detiknya dihitung dari garis yang mungkin salah.
const GARIS_RAGU = /di atas angka|tidak bergerak|dua tempat|terlalu mirip|sulit dibedakan/;
function ditolak() {
  const j = jelaskan(H.alasan), s = GARIS_RAGU.test(H.alasan) ? null : Saran.ketuk(H), utama = s && H.kurangAngka, p = H.z && typeof H.bagian === 'number' && H.bagian < 0.6 ? Math.round(H.bagian * 100) : null, hilang = p === null ? null : bagianHilang(H); if (utama) j.saran = [`Tandai ulang di detik ${A(s.detik, 1)}, saat air paling rendah`, `Tandai tepi bawah ${tigaAngka(s)}`];
  const sebab = p === null ? '' : `<p class="kecil" id="bagian">Garis air terbaca di ${p}% video, perlu 60%.${hilang ? ` Paling lama hilang di detik ${hilang[0]} sampai ${hilang[1]}.` : ''}</p>`;
  const coba = s && !utama ? `<div class="saran" id="saran"><h3>Atau tandai ulang video ini</h3><p class="kecil">Detik ${A(s.detik, 1)}, saat air paling rendah${s.angka ? ':' : `. Tandai ${TIGA}.`}</p>${s.angka ? deretAngka(s.angka) : ''}<button type="button" class="btn lebar" data-a="ikutiSaran">Tandai ulang di detik ${A(s.detik, 1)}</button></div>` : !s && p !== null ? '<p class="kecil jarak" id="tanpaSaran">Detik dan angka yang sebaiknya ditandai belum bisa disarankan, karena garis airnya terlalu sedikit terbaca.</p>' : '';
  ganti('tolak', `<section class="kartu tolak"><h2>${esc(j.judul)}</h2><p class="kecil">${j.isi ? esc(j.isi) + ' ' : ''}Tidak ada angka yang diberikan.</p>${sebab}${j.saran.length ? `<p class="coba">Coba lagi dengan:</p><ol>${j.saran.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}<div class="dua">${utama || j.tanda ? `<button type="button" class="btn" data-a="baru">Rekam ulang</button><button type="button" class="btn utama" data-a="${utama ? 'ikutiSaran' : 'ulangi'}">${utama ? 'Tandai ulang' : 'Periksa tanda'}</button>` : '<button type="button" class="btn" data-a="ulangi">Periksa tanda</button><button type="button" class="btn utama" data-a="baru">Rekam ulang</button>'}</div>${coba}<p class="pesan" id="pesan" role="status" hidden></p>${lalu ? `<button type="button" class="btn lebar" data-a="kembaliHasil">Kembali ke hasil ${A(lalu.isiData.draft)} m</button>` : ''}</section>`); gambarTolak();
}
function gambarTolak() { const vh = tinggiPotong(), oy = Math.max(0, Math.min(S.tinggi - vh, Math.max(...titik.map((t) => t.y)) - vh * 0.6)), q = gambar.width / S.lebar; ukur(S.lebar / vh, innerHeight); x.drawImage(gambar, 0, oy * q, S.lebar * q, vh * q, 0, 0, c.width, c.height); }

const AKSI = { pakaiUsul: () => { titik[aneh.i].nilai = aneh.usul; const s = [...titik].sort((a, b) => a.nilai - b.nilai), j = s.length > 1 ? Math.max(0.2, bulat(s[1].nilai - s[0].nilai)) : 1; minta = s[0].nilai - j > 0 ? bulat(s[0].nilai - j) : null; pesan = ''; tandai(); }, hapusAneh: () => { minta = titik[aneh.i].nilai; titik.splice(aneh.i, 1); pesan = ''; tandai(); }, kurang: () => minta && setelMinta(minta - 0.2, true), lebih: () => minta && setelMinta(minta + 0.2, true), kosongkan: () => { titik = []; minta = !anjuran ? null : anjuran.angka ? anjuran.angka[0] : anjuran.atas; pesan = ''; tandai(true); }, hapus: () => { const t = sasaran(); titik.splice(titik.indexOf(t), 1); pilih = null; minta = t.nilai; pesan = ''; tandai(); }, baca: hitung, batal: () => { batal = true; $('#jeda').textContent = 'Membatalkan…'; }, ulangi: () => { pesan = ''; tandai(true); }, kembaliHasil, ikutiSaran, baru: () => (layar === 'hasil' && !simpanan ? pilihan('keluar') : layar === 'tolak' && lalu && !lalu.simpanan ? kembaliHasil().then(() => pilihan('keluar')) : pulang()), keluar: () => mulai(), putar: () => (gerak === 'tutup' ? putar(true) : ketukVideo()), suara: () => { bersuara = !bersuara; localStorage.setItem('dv-suara', bersuara ? '1' : '0'); segarkanSuara(); }, sudahSimpan: () => sebut(simpanan.video ? 'Sudah tersimpan dengan videonya' : 'Angkanya sudah tersimpan'), tutup: () => pilihan(),
  excel: () => { pilihan(); try { Bacaan.unduhExcel(isiData); kabari('Excel diunduh.'); } catch (e) { kabari('Excel belum bisa dibuat. ' + e.message); } }, tanyaSimpan: () => (berkas && H ? pilihan('simpan') : simpan(false)), simpanVideo: () => simpan(true), simpanAngka: () => simpan(false), tanyaCatatan: () => { pilihan('catatan'); }, simpanCatatan,
  bagikan: async () => { const s = isiData; try { const k = await window.DraftVision.bagikan(s); if (isiData === s && k === 'unduh') kabari('Gambar bacaannya sudah diunduh.'); } catch { kabari('Gambarnya belum bisa dibuat. Coba lagi.'); } },
  salinKode: async () => { try { await navigator.clipboard.writeText(isiData.kode || kiriman.kode); kabari('Kode kiriman disalin.'); } catch { kabari('Kode tidak dapat disalin di browser ini.'); } },
  tanyaHapus: () => pilihan('hapus'), kirim, kartu: () => window.DraftVision.kartu(), laporan: keLaporan,
  hapusSemua: async () => { await SimpanBacaan.hapus(simpanan.id); if (H && S) { simpanan = null; pilihan(); kabari('Sudah dihapus dari perangkat ini.'); } else mulai(); }, hapusVideo: async () => { await SimpanBacaan.hapusVideo(simpanan.id); simpanan.video = 0; pilihan(); },
};
isi.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a) AKSI[b.dataset.a](); });
isi.addEventListener('input', (e) => { if (e.target.id === 'nilai') { const h = Tanda.baca(e.target.value); setelMinta(h.nilai || 0); tampilNilai(h); } else if (e.target.id === 'saat') { $('#jam').textContent = A(+e.target.value, 1); segarkanAjak(true); keSaat(+e.target.value); } });
isi.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-pakai]')) e.preventDefault(); }); // papan ketik HP tetap terbuka
isi.addEventListener('click', (e) => { const b = e.target.closest('[data-pakai]'); if (b) setelMinta(+b.dataset.pakai, true); });
isi.addEventListener('keydown', (e) => { if (e.target.id === 'nilai' && e.key === 'Enter') e.target.blur(); }); // menutup papan ketik HP
isi.addEventListener('change', (e) => { if (e.target.id === 'setuju' && e.target.checked) beriPesan(''); const f = e.target.type === 'file' && e.target.files[0]; if (f) buka(f); });
$('#balik').onclick = () => { if (layar === 'baca') batal = true; else if (layar === 'hasil' || layar === 'tolak') tandai(true); else if (layar === 'tandai' && lalu) kembaliHasil(); else if (layar === 'tungguKirim') tandai(true); else if (layar === 'mulai') keAplikasi(); else pulang(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && layar === 'hasil' && jalan && !tutup && S.v.paused) S.v.play().catch(() => {}); }); // kembali dari aplikasi lain
addEventListener('resize', () => { if (!S || layar === 'baca' || TANPA_GAMBAR.includes(layar)) return; if (layar === 'tandai') gambarTandai(); else if (layar === 'tolak') gambarTolak(); else if (!jalan) gambarHasil(kini); });
window.DraftVision = { ...window.DraftVision, mulai, mundur, bukaDariMaster: (id) => { dariMaster = true; return bukaSimpanan(id); } };
