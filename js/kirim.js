// Halaman smarts.run/kirim: siapa pun mengirim video draft survey untuk DraftVision, tanpa akun.
// 1. Penerima (Apps Script milik pengembang) memeriksa kiriman dan memberi satu alamat unggah sekali pakai di Google Drive.
// 2. Videonya dikirim langsung ke alamat itu sepotong demi sepotong, sehingga putus sinyal cukup disambung lagi.
// 3. Penerima mencocokkan berkasnya dan mencatatnya. Alamat PENERIMA memang terbuka; batas jumlah dan ukurannya dijaga di sana.
import './gaya.js';
import { BAHASA, bahasa, setBahasa } from './bahasa.js';
import { esc, fmtRaw, isNum, parseNum } from './util.js';
import { suratIkutBeta } from './beta-tanda.js';
import { EMAIL_MASUKAN } from './kebijakan.js';

const PENERIMA = 'https://script.google.com/macros/s/AKfycbznVA7WSlsi8IOOvIqX9DIJ3WzhjrwV6bcSz_Hkp371saXki_vb9KwHPIeJV7yWJJ1h/exec';
const POTONG = 8 * 1024 * 1024; // kelipatan 256 KB, syarat Google Drive
const MAKS = 500 * 1024 * 1024, BANYAK = 10;
const AKHIRAN = /\.(mp4|m4v|mov|webm|3gp|mkv|avi)$/i;
const KEADAAN = ['Tenang', 'Ombak kecil', 'Ombak tinggi', 'Malam', 'Silau', 'Cat basah', 'Lambung gelap'];
// Draft menurut pengirim hanya pembanding, bukan nilai benar, jadi cara membacanya ikut dicatat.
const CARA = [['cara tidak disebut', 'Dibaca dari mana?'], ['dibaca di lokasi', 'Dibaca langsung di lokasi'], ['dibaca dari video', 'Dibaca dari video ini'], ['dari laporan survei', 'Dari laporan survei']];
const SEBAB = {
  tutup: 'Penerimaan video sedang ditutup. Terima kasih sudah mau membantu.',
  penuh: 'Kiriman hari ini sudah penuh. Coba lagi besok, ya.',
  ramai: 'Sedang ramai. Tunggu sebentar, lalu tekan Kirim video lagi.',
  besar: 'Videonya terlalu besar. Paling besar 500 MB. Potong videonya sampai sekitar 60 detik, lalu coba lagi.',
  jenis: 'Berkas ini bukan video yang dikenal. Pakai MP4 atau MOV.',
  kembar: 'Video ini sudah ada di daftar.',
  banyak: 'Paling banyak 10 video sekali kirim.',
  kosong: 'Berkasnya kosong atau rusak.',
  sinyal: 'Sambungan terputus. Periksa internet, lalu tekan Kirim video lagi.',
  galat: 'Belum berhasil. Coba lagi beberapa menit lagi.',
};
const $ = (s) => document.querySelector(s);
const tunggu = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const besar = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(2).replace('.', ',')} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`);
class Tolak extends Error { constructor(sebab) { super(sebab); this.sebab = SEBAB[sebab] ? sebab : 'galat'; } }

// ------------------------------------------------------------ bahasa
$('#pilihBahasa').innerHTML = BAHASA.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
const tandaBahasa = () => { $('#pilihBahasa').value = bahasa(); $('#kodeBahasa').textContent = bahasa().toUpperCase(); };
$('#pilihBahasa').onchange = async (e) => { try { await setBahasa(e.target.value); } catch { /* kamus gagal dimuat: tetap bahasa semula */ } tandaBahasa(); };
tandaBahasa();

// ------------------------------------------------------------ isian
let antre = []; // { f, st, kelas, persen, kode, beres, draft, cara }
let sibuk = false;
$('#keadaan').innerHTML = KEADAAN.map((k) => `<button type="button" class="chip" aria-pressed="false" data-k="${k}">${k}</button>`).join('');
$('#keadaan').onclick = (e) => { const b = e.target.closest('.chip'); if (b && !sibuk) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); };

const DRAFT_MAKS = 25; // meter; kapal terbesar pun sarat airnya di bawah ini
/**
 * Membaca ketikan draft dalam meter. Titik dan koma sama-sama desimal, karena draft tidak pernah ribuan meter.
 * teks = angka yang dicatat (kosong bila belum pasti); pilih = tawaran bila tampaknya sentimeter atau milimeter.
 */
function bacaDraft(ketikan) {
  const s = String(ketikan || '').trim(), satu = (s.match(/[.,]/g) || []).length < 2;
  const v = satu ? parseNum(s.replace(',', '.')) : parseNum(s);
  if (!s) return { kosong: true };
  const muat = (x) => x > 0 && x <= DRAFT_MAKS, dari = (bagi, ket) => (muat(v / bagi) ? [[fmtRaw(v / bagi), ket]] : []);
  if (!isNum(v)) return { pilih: [] };
  if (muat(v)) {
    const teks = s.replace('.', ',').replace(/,$/, '').replace(/^0+(?=\d)/, '').replace(/^,/, '0,');
    const cm = /^[12]\.\d{3}$/.test(s) ? v * 10 : 0; // "1.245": 1,245 m, atau 1.245 cm dengan titik ribuan
    return muat(cm) ? { pilih: [[teks, 'bila meter'], [fmtRaw(cm), 'bila sentimeter']] } : { teks, v };
  }
  return { pilih: v < 100 ? [] : [...dari(100, 'bila sentimeter'), ...(v < 1000 ? [] : dari(1000, 'bila milimeter'))] };
}
/** Bacaan ulang di bawah kolom draft, supaya salah satuan atau salah koma langsung terlihat. */
function htmlBaca(ketikan) {
  const { kosong, teks, v, pilih } = bacaDraft(ketikan);
  if (kosong) return '';
  if (teks) return `<div class="ba-baris"><span class="ba-label">Dibaca</span><b class="num ba-angka" data-tetap>${esc(teks)} m</b><span class="ba-unit" data-tetap>= ${fmtRaw(v * 100)} cm</span></div>`;
  if (!pilih.length) return '<div class="ba-baris ba-salah"><span>Isi dalam meter, paling besar 25. Contoh: 7,42</span></div>';
  return `<span class="ba-tanya">${pilih.length > 1 ? 'Maksud Anda yang mana?' : 'Isinya dalam meter. Maksud Anda ini?'}</span>
    <div class="ba-pilih">${pilih.map(([t, ket]) => `<button type="button" data-jadi="${esc(t)}"><b class="num" data-tetap>${esc(t)} m</b><small>${ket}</small></button>`).join('')}</div>`;
}
/** Isian draft satu video. Pilihan caranya baru tampil sesudah angkanya diisi (kirim.css). */
const isianDraft = (a, i) => `<div class="kv-draft"><label for="draft${i}">Draft yang terbaca (tidak wajib)</label>
    <div class="input-unit"><input class="input num" id="draft${i}" data-i="${i}" inputmode="decimal" maxlength="8" autocomplete="off" placeholder="mis. 7,42" value="${esc(a.draft || '')}"><span class="unit">m</span></div>
    <div class="kv-baca" aria-live="polite">${htmlBaca(a.draft)}</div>
    <select class="input" id="cara${i}" data-i="${i}" aria-label="Dibaca dari mana?">${CARA.map(([k, n]) => `<option value="${k}"${k === a.cara ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
function gambar() {
  const d = $('#daftar'), fokus = d.contains(document.activeElement) ? document.activeElement : null, letak = fokus?.selectionStart;
  d.hidden = !antre.length;
  d.innerHTML = antre.map((a, i) => `<li>${antre.length > 1 ? `<span class="no">Video ${i + 1} dari ${antre.length}</span>` : ''}<span class="nm" data-tetap>${esc(a.f.name)}</span>
    <span class="st ${a.kelas || ''}">${a.st || besar(a.f.size)}</span>
    ${sibuk || a.beres ? '' : `<button type="button" class="hps" data-i="${i}" aria-label="Batalkan video ini">×</button>`}
    ${a.persen === undefined ? '' : `<span class="bl" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(a.persen)}"><i data-css="width:${a.persen}%"></i></span>`}${sibuk || a.beres ? '' : isianDraft(a, i)}</li>`).join('');
  const lagi = fokus?.id && document.getElementById(fokus.id); // daftar digambar ulang saat lama videonya diketahui: ketikan jangan terputus
  if (lagi) { lagi.focus({ preventScroll: true }); if (lagi.tagName === 'INPUT') lagi.setSelectionRange(letak, letak); }
  $('#petunjukDraft').hidden = sibuk || !antre.some((a) => !a.beres);
  $('#kirim').disabled = sibuk || !antre.some((a) => !a.beres);
  $('main').classList.toggle('sibuk', sibuk);
  $('main').classList.toggle('ada-video', antre.length > 0);
  $('#lanjut').hidden = !antre.length || sibuk; $('#kakiKirim').hidden = !antre.length || sibuk;
  $('#teksPilih').textContent = antre.length ? 'Tambah video' : 'Pilih video';
}
function pesan(teks, info = false) { const p = $('#pesan'); p.hidden = !teks; p.textContent = teks || ''; p.classList.toggle('info', info); }

/** Video yang tidak bisa ditambahkan, tepat di bawah tombol Tambah video: pesan di dekat tombol Kirim tidak terlihat dari sana. */
function tolak(daftar = []) {
  const t = $('#tolak'); t.hidden = !daftar.length;
  t.innerHTML = daftar.map(([f, sebab]) => `<div><b data-tetap>${esc(f.name)} (${besar(f.size)})</b><span>${SEBAB[sebab]}</span></div>`).join('');
  if (daftar.length) requestAnimationFrame(() => t.scrollIntoView({ block: 'nearest' }));
}

/** Lama video, bila browser bisa membacanya. Tidak bisa dibaca (mis. HEVC) bukan berarti salah. */
function lama(f) {
  return new Promise((ok) => {
    const v = document.createElement('video'), u = URL.createObjectURL(f);
    const usai = (n) => { clearTimeout(w); URL.revokeObjectURL(u); v.removeAttribute('src'); ok(Number.isFinite(n) ? n : 0); };
    const w = setTimeout(() => usai(0), 8000);
    v.preload = 'metadata'; v.muted = true; v.onloadedmetadata = () => usai(v.duration); v.onerror = () => usai(0); v.src = u;
  });
}
function tambah(daftar) {
  if (sibuk) return;
  pesan('');
  const ditolak = [];
  for (const f of daftar) {
    const kembar = antre.some((a) => a.f.name === f.name && a.f.size === f.size && a.f.lastModified === f.lastModified);
    const salah = kembar ? 'kembar' : !AKHIRAN.test(f.name) ? 'jenis' : !f.size ? 'kosong' : f.size > MAKS ? 'besar' : antre.length >= BANYAK ? 'banyak' : '';
    if (salah) { ditolak.push([f, salah]); continue; }
    const a = { f }; antre.push(a);
    if (antre.length === 1) requestAnimationFrame(() => scrollTo(0, 0)); // ajakannya diganti langkah berikutnya: mulai dari atas
    lama(f).then((d) => {
      if (!d || a.persen !== undefined || a.beres) return;
      const s = Math.round(d);
      a.st = `${besar(f.size)} · ${s} detik`;
      gambar();
    });
  }
  gambar(); tolak(ditolak);
}
$('#berkas').onchange = (e) => { tambah([...e.target.files]); e.target.value = ''; };
$('#daftar').onclick = (e) => {
  const b = e.target.closest('.hps'), j = e.target.closest('[data-jadi]');
  if (b && !sibuk) { antre.splice(+b.dataset.i, 1); gambar(); tolak(); }
  if (j) { const t = j.closest('.kv-draft').querySelector('input'); t.value = j.dataset.jadi; t.dispatchEvent(new Event('input', { bubbles: true })); }
};
$('#daftar').onpointerdown = (e) => { if (e.target.closest('[data-jadi]')) e.preventDefault(); }; // papan ketik tetap terbuka
$('#daftar').oninput = (e) => {
  const t = e.target, a = antre[t.dataset.i], angka = t.tagName === 'INPUT';
  if (!a) return;
  if (angka && /[^\d.,]/.test(t.value)) t.value = t.value.replace(/[^\d.,]/g, ''); // satuannya sudah tetap meter
  a[angka ? 'draft' : 'cara'] = t.value;
  if (angka) { t.closest('.kv-draft').querySelector('.kv-baca').innerHTML = htmlBaca(t.value); if (!sibuk) pesan(''); }
};
const kotak = $('.kv-pilih');
for (const n of ['dragover', 'dragleave', 'drop']) kotak.addEventListener(n, (e) => { e.preventDefault(); kotak.classList.toggle('seret', n === 'dragover'); if (n === 'drop') tambah([...e.dataTransfer.files]); });

const bukaKeMana = () => { $('#ke-mana').classList.add('langsung'); $('#ke-mana').open = true; };
$('a[href="#ke-mana"]').addEventListener('click', bukaKeMana);
if (location.hash === '#ke-mana') bukaKeMana();

// ------------------------------------------------------------ mengirim
/** Bertanya ke penerima. credentials 'omit': tanpa cookie Google, supaya HP dengan beberapa akun Google tidak ditolak. */
async function tanya(isi) {
  for (let n = 0; ; n++) {
    try {
      const r = await fetch(PENERIMA, { method: 'POST', credentials: 'omit', body: JSON.stringify(isi) });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch { if (n >= 3) throw new Tolak('sinyal'); await tunggu(1500 * 2 ** n); }
  }
}
function taruh(url, isi, rentang, maju) {
  return new Promise((ok) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url); x.setRequestHeader('Content-Range', rentang); x.timeout = 5 * 60e3;
    x.upload.onprogress = (e) => maju?.(e.loaded);
    x.onloadend = () => ok({ status: x.status, sampai: x.status === 308 ? +(/-(\d+)$/.exec(x.getResponseHeader('Range') || '')?.[1] ?? -1) + 1 : 0 });
    x.send(isi);
  });
}
async function kirimSatu(a, isian) {
  const { f } = a, tahap = (st, persen) => { a.st = st; a.persen = persen; gambar(); };
  tahap('Menyiapkan…', 0);
  const m = await tanya({ aksi: 'mulai', nama: f.name, ukuran: f.size, asal: location.origin, ...isian });
  if (!m.ok) throw new Tolak(m.sebab);
  a.kode = m.kode;
  const alamat = new URL(m.url); // hanya ke Google Drive
  if (alamat.origin !== 'https://www.googleapis.com') throw new Tolak('galat');
  let mulai = 0, gagal = 0, terakhir = 0;
  const lapor = (b) => { if (Date.now() - terakhir < 200) return; terakhir = Date.now(); const p = Math.min(99, b / f.size * 100); tahap(`${Math.floor(p)}% dari ${besar(f.size)}`, p); };
  while (mulai < f.size) {
    const akhir = Math.min(mulai + POTONG, f.size), dari = mulai;
    let r = await taruh(alamat, f.slice(mulai, akhir), `bytes ${mulai}-${akhir - 1}/${f.size}`, (b) => lapor(dari + b));
    if (r.status !== 200 && r.status !== 201 && r.status !== 308) {
      if (r.status === 404 || r.status === 410 || ++gagal > 8) throw new Tolak(r.status ? 'galat' : 'sinyal');
      a.st = 'Sambungan terputus. Mencoba lagi…'; gambar();
      await tunggu(Math.min(30, 2 ** gagal) * 1000);
      r = await taruh(alamat, null, `bytes */${f.size}`); // tanya: sudah sampai mana?
    }
    if (r.status === 200 || r.status === 201) break;
    if (r.status === 308) { if (r.sampai > mulai) gagal = 0; else if (++gagal > 8) throw new Tolak('galat'); mulai = r.sampai; }
  }
  tahap('Memeriksa…', 100);
  try { await tanya({ aksi: 'selesai', kode: a.kode }); } catch { /* videonya sudah masuk; catatannya bisa dicocokkan nanti */ }
  a.beres = true; a.kelas = 'beres'; tahap('Terkirim', 100);
}

$('#setuju').onchange = () => { $('#lblSetuju').classList.remove('kurang'); if (!sibuk) pesan(''); };
const cegah = (e) => { e.preventDefault(); e.returnValue = ''; };
$('#kirim').onclick = async () => {
  if (sibuk) return;
  if (!$('#setuju').checked) {
    const l = $('#lblSetuju'); l.classList.remove('kurang'); void l.offsetWidth; l.classList.add('kurang'); $('#setuju').focus();
    pesan('Centang dulu pernyataan bahwa videonya boleh dibagikan.'); return;
  }
  const ragu = antre.findIndex((a) => !a.beres && bacaDraft(a.draft).pilih);
  if (ragu >= 0) { $(`#draft${ragu}`).focus(); pesan('Periksa dulu angka draftnya, atau kosongkan.'); return; }
  sibuk = true; pesan('Jangan tutup halaman ini sampai selesai.', true); addEventListener('beforeunload', cegah);
  for (const e of document.querySelectorAll('#catatan, #kontak, #setuju, #tayang, #keadaan .chip')) e.disabled = true;
  const isian = { setuju: true, tayang: $('#tayang').checked, catatan: $('#catatan').value.trim(), kontak: $('#kontak').value.trim(), keadaan: [...document.querySelectorAll('#keadaan [aria-pressed="true"]')].map((b) => b.dataset.k) };
  let layar = null, sebab = '';
  try { layar = await navigator.wakeLock?.request('screen'); } catch { /* tidak didukung: layar bisa padam, unggahan disambung lagi */ }
  for (const a of antre) {
    if (a.beres) continue;
    a.kelas = '';
    // Penerima belum punya kolom draft, jadi angkanya ditaruh di depan catatan
    const draft = bacaDraft(a.draft).teks, catatan = draft ? `Draft pengirim: ${draft} m (${a.cara || CARA[0][0]}). ${isian.catatan}`.trim() : isian.catatan;
    try { await kirimSatu(a, { ...isian, catatan }); } catch (g) {
      sebab = g instanceof Tolak ? g.sebab : 'galat'; a.kelas = 'gagal'; a.st = 'Belum terkirim'; a.persen = undefined;
      if (!['besar', 'jenis', 'kosong'].includes(sebab)) break; // sebab yang sama akan mengenai video berikutnya juga
    }
  }
  sibuk = false; layar?.release().catch(() => {}); removeEventListener('beforeunload', cegah);
  for (const e of document.querySelectorAll('#catatan, #kontak, #setuju, #tayang, #keadaan .chip')) e.disabled = false;
  gambar();
  const beres = antre.filter((a) => a.beres);
  if (sebab) { pesan(SEBAB[sebab]); if (!beres.length || antre.some((a) => !a.beres)) return; }
  $('#kode').textContent = beres.map((a) => a.kode).join('\n');
  pesan(''); $('#formKirim').hidden = true; $('#terima').hidden = false; $('#terima').focus(); $('#terima').scrollIntoView({ block: 'center' });
};
$('#lagi').onclick = () => { antre = []; gambar(); $('#terima').hidden = true; $('#formKirim').hidden = false; $('#formKirim').scrollIntoView(); };
$('#bagikan').onclick = async () => {
  const url = 'https://smarts.run/kirim';
  try {
    if (navigator.share) await navigator.share({ title: 'Kirim Video Draft', text: 'Punya video draft survey? Bantu DraftVision belajar membaca draft kapal dari video HP.', url });
    else { await navigator.clipboard.writeText(url); $('#bagikan').textContent = 'Tautan disalin'; }
  } catch { /* dibatalkan pengguna */ }
};

// Dibuka dari dalam SMARTS (kartu di Draft Survey): ada tombol Kembali, supaya terasa satu aplikasi. Dibuka dari tautan: tidak ada.
if (document.referrer.startsWith(`${location.origin}/`) && history.length > 1) {
  document.documentElement.classList.add('dari-aplikasi');
  $('#kembali').hidden = false;
  $('#kembali').onclick = () => history.back();
}
$('#ikutBeta').setAttribute('href', suratIkutBeta(EMAIL_MASUKAN).replace('&amp;', '&'));
