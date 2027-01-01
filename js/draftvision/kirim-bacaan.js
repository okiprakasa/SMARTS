// Mengirim video beta tester ke penerima yang sama dengan smarts.run/kirim (js/kirim.js). Hasil bacaannya tidak ikut, supaya videonya bisa dinilai dari awal.
// Yang gagal dilanjutkan dari potongan terakhir, jadi tanda yang sudah dibuat dan kuota yang sudah terpakai tidak hilang.
(function () {
'use strict';
const PENERIMA = 'https://script.google.com/macros/s/AKfycbznVA7WSlsi8IOOvIqX9DIJ3WzhjrwV6bcSz_Hkp371saXki_vb9KwHPIeJV7yWJJ1h/exec';
const POTONG = 8 * 1024 * 1024, MAKS = 500 * 1024 * 1024, tunggu = (s) => new Promise((r) => setTimeout(r, s * 1000));
const SEBAB = { tutup: 'Penerimaan video sedang ditutup.', penuh: 'Kiriman hari ini sudah penuh. Coba lagi besok.', ramai: 'Sedang ramai. Tunggu sebentar, lalu coba lagi.', besar: 'Videonya lebih dari 500 MB.', jenis: 'Jenis videonya tidak dikenal. Pakai MP4 atau MOV.', sinyal: 'Sambungan terputus. Periksa internet, lalu coba lagi.' }, gagal = (s) => Error(SEBAB[s] || 'Belum berhasil. Coba lagi beberapa menit lagi.');
const akhiran = (b) => (/quicktime/.test(b.type) ? 'mov' : /webm/.test(b.type) ? 'webm' : /3gpp/.test(b.type) ? '3gp' : 'mp4');
/**
 * Mulai mengirim f. Mengembalikan keadaannya: { st: 'jalan' | 'beres' | 'gagal', persen: 0-1, kode, pesan, lanjut(), batal() }.
 * lapor(keadaan) dipanggil setiap kali berubah, kecuali sesudah dibatalkan.
 */
function mulai(f, { catatan, lapor }) {
  const k = { st: 'jalan', persen: 0, kode: '', pesan: '', lanjut: () => k.st === 'gagal' && jalankan(), batal: () => { dibatalkan = true; if (x) x.abort(); } };
  let url = null, x = null, dibatalkan = false, layar = null;
  const cek = () => { if (dibatalkan) throw Error('batal'); }, kabar = () => { if (!dibatalkan) lapor(k); };
  async function tanya(isi) { for (let n = 0; ; n++) { cek(); try { const r = await fetch(PENERIMA, { method: 'POST', credentials: 'omit', body: JSON.stringify(isi) }); if (!r.ok) throw Error(r.status); return await r.json(); } catch { if (n >= 3) throw gagal('sinyal'); await tunggu(1.5 * 2 ** n); } } }
  const taruh = (isi, rentang, maju) => new Promise((r) => { x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('Content-Range', rentang); x.timeout = 300000; x.upload.onprogress = (e) => maju && maju(e.loaded); x.onloadend = (e) => { const q = e.target; r({ status: q.status, sampai: q.status === 308 ? +(/-(\d+)$/.exec(q.getResponseHeader('Range') || '')?.[1] ?? -1) + 1 : 0 }); }; x.send(isi); });
  const selesai = (r) => r.status === 200 || r.status === 201, hangus = (r) => r.status === 404 || r.status === 410;
  async function unggah() {
    let dari = 0, salah = 0;
    if (url) { const r = await taruh(null, `bytes */${f.size}`); cek(); if (selesai(r)) return; if (r.status === 308) dari = r.sampai; else if (hangus(r)) url = null; else throw gagal('sinyal'); } // dilanjutkan: tanya dulu sudah sampai mana
    if (!url) { // nama berkas asli tidak ikut, karena bisa memuat nama kapal
      const m = await tanya({ aksi: 'mulai', nama: `draftvision-${Date.now()}.${akhiran(f)}`, ukuran: f.size, asal: location.origin, setuju: true, tayang: false, kontak: '', keadaan: [], catatan }); cek(); if (!m.ok) throw gagal(m.sebab);
      const u = new URL(m.url); if (u.origin !== 'https://www.googleapis.com') throw gagal(); url = u; k.kode = m.kode; // hanya ke Google Drive
    }
    while (dari < f.size) {
      const akhir = Math.min(dari + POTONG, f.size), awal = dari; let r = await taruh(f.slice(dari, akhir), `bytes ${dari}-${akhir - 1}/${f.size}`, (b) => { k.persen = Math.min(0.99, (awal + b) / f.size); kabar(); }); cek();
      if (!selesai(r) && r.status !== 308) { if (hangus(r)) { url = null; throw gagal(); } if (++salah > 8) throw gagal(r.status ? '' : 'sinyal'); await tunggu(Math.min(30, 2 ** salah)); cek(); r = await taruh(null, `bytes */${f.size}`); cek(); }
      if (selesai(r)) return; if (r.status === 308) { if (r.sampai > dari) salah = 0; else if (++salah > 8) throw gagal(); dari = r.sampai; }
    }
    throw gagal(); // semua potongan terkirim, tetapi Google Drive belum menyatakan berkasnya utuh
  }
  async function jalankan() {
    k.st = 'jalan'; k.pesan = ''; kabar(); try { layar = await navigator.wakeLock.request('screen'); } catch { /* tidak didukung: layar bisa padam, unggahan disambung lagi */ }
    try { await unggah(); try { await tanya({ aksi: 'selesai', kode: k.kode }); } catch { /* videonya sudah masuk; catatannya bisa dicocokkan nanti */ } k.st = 'beres'; k.persen = 1; } catch (e) { k.st = 'gagal'; k.pesan = e.message; }
    if (layar) layar.release().catch(() => {}); kabar();
  }
  setTimeout(jalankan); return k; // sesudah pemanggil menyimpan keadaannya
}
window.KirimBacaan = { mulai, MAKS };
})();
