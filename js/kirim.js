// Halaman smarts.run/kirim: siapa pun mengirim video draft survey untuk DraftVision, tanpa akun.
// 1. Penerima (Apps Script milik pengembang) memeriksa kiriman dan memberi satu alamat unggah sekali pakai di Google Drive.
// 2. Videonya dikirim langsung ke alamat itu sepotong demi sepotong, sehingga putus sinyal cukup disambung lagi.
// 3. Penerima mencocokkan berkasnya dan mencatatnya. Alamat PENERIMA memang terbuka; batas jumlah dan ukurannya dijaga di sana.
import './gaya.js';
import { BAHASA, bahasa, setBahasa } from './bahasa.js';
import { esc } from './util.js';

const PENERIMA = 'https://script.google.com/macros/s/AKfycbznVA7WSlsi8IOOvIqX9DIJ3WzhjrwV6bcSz_Hkp371saXki_vb9KwHPIeJV7yWJJ1h/exec';
const POTONG = 8 * 1024 * 1024; // kelipatan 256 KB, syarat Google Drive
const MAKS = 1024 * 1024 * 1024, BANYAK = 10;
const AKHIRAN = /\.(mp4|m4v|mov|webm|3gp|mkv|avi)$/i;
const KEADAAN = ['Tenang', 'Ombak kecil', 'Ombak tinggi', 'Malam', 'Silau', 'Cat basah', 'Lambung gelap'];
// Draft menurut pengirim hanya pembanding, bukan nilai benar, jadi cara membacanya ikut dicatat.
const CARA = [['cara tidak disebut', 'Dibaca dari mana?'], ['dibaca di lokasi', 'Dibaca langsung di lokasi'], ['dibaca dari video', 'Dibaca dari video ini'], ['dari laporan survei', 'Dari laporan survei']];
const SEBAB = {
  tutup: 'Penerimaan video sedang ditutup. Terima kasih sudah mau membantu.',
  penuh: 'Kiriman hari ini sudah penuh. Coba lagi besok, ya.',
  ramai: 'Sedang ramai. Tunggu sebentar, lalu tekan Kirim video lagi.',
  besar: 'Videonya terlalu besar. Paling besar 1 GB.',
  jenis: 'Berkas ini bukan video yang dikenal. Pakai MP4 atau MOV.',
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

/** Isian draft satu video. Pilihan caranya baru tampil sesudah angkanya diisi (kirim.css). */
const isianDraft = (a, i) => `<div class="kv-draft"><label for="draft${i}">Draft yang terbaca (tidak wajib)</label>
    <div class="input-unit"><input class="input num" id="draft${i}" data-i="${i}" inputmode="decimal" maxlength="8" autocomplete="off" placeholder="mis. 7,42" value="${esc(a.draft || '')}"><span class="unit">m</span></div>
    <select class="input" id="cara${i}" data-i="${i}" aria-label="Dibaca dari mana?">${CARA.map(([k, n]) => `<option value="${k}"${k === a.cara ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
function gambar() {
  const d = $('#daftar'), fokus = d.contains(document.activeElement) ? document.activeElement : null, letak = fokus?.selectionStart;
  d.hidden = !antre.length;
  d.innerHTML = antre.map((a, i) => `<li><span class="nm" data-tetap>${esc(a.f.name)}</span>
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
  for (const f of daftar) {
    if (antre.some((a) => a.f.name === f.name && a.f.size === f.size && a.f.lastModified === f.lastModified)) continue;
    const salah = !AKHIRAN.test(f.name) ? 'jenis' : !f.size ? 'kosong' : f.size > MAKS ? 'besar' : '';
    if (salah) { pesan(SEBAB[salah]); continue; }
    if (antre.length >= BANYAK) { pesan('Paling banyak 10 video sekali kirim.'); break; }
    const a = { f }; antre.push(a);
    if (antre.length === 1) requestAnimationFrame(() => scrollTo(0, 0)); // ajakannya diganti langkah berikutnya: mulai dari atas
    lama(f).then((d) => {
      if (!d || a.persen !== undefined || a.beres) return;
      const s = Math.round(d);
      a.st = `${besar(f.size)} · ${s} detik`;
      gambar();
    });
  }
  gambar();
}
$('#berkas').onchange = (e) => { tambah([...e.target.files]); e.target.value = ''; };
$('#daftar').onclick = (e) => { const b = e.target.closest('.hps'); if (b && !sibuk) { antre.splice(+b.dataset.i, 1); gambar(); } };
$('#daftar').oninput = (e) => {
  const t = e.target, a = antre[t.dataset.i], angka = t.tagName === 'INPUT';
  if (!a) return;
  if (angka && /[^\d.,]/.test(t.value)) t.value = t.value.replace(/[^\d.,]/g, ''); // satuannya sudah tetap meter
  a[angka ? 'draft' : 'cara'] = t.value;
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
  sibuk = true; pesan('Jangan tutup halaman ini sampai selesai.', true); addEventListener('beforeunload', cegah);
  for (const e of document.querySelectorAll('#catatan, #kontak, #setuju, #tayang, #keadaan .chip')) e.disabled = true;
  const isian = { setuju: true, tayang: $('#tayang').checked, catatan: $('#catatan').value.trim(), kontak: $('#kontak').value.trim(), keadaan: [...document.querySelectorAll('#keadaan [aria-pressed="true"]')].map((b) => b.dataset.k) };
  let layar = null, sebab = '';
  try { layar = await navigator.wakeLock?.request('screen'); } catch { /* tidak didukung: layar bisa padam, unggahan disambung lagi */ }
  for (const a of antre) {
    if (a.beres) continue;
    a.kelas = '';
    // Penerima belum punya kolom draft, jadi angkanya ditaruh di depan catatan
    const draft = (a.draft || '').trim(), catatan = draft ? `Draft pengirim: ${draft} m (${a.cara || CARA[0][0]}). ${isian.catatan}`.trim() : isian.catatan;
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
