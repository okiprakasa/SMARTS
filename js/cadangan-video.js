// Draft Video di Cadangan Data: angkanya ikut di file JSON cadangan; Excel dan videonya dibungkus bersama JSON itu dalam satu ZIP.
// Dengan password: JSON-nya dikunci js/kunci.js, Excel dan videonya dikunci js/zip-kunci.js, keduanya dengan password yang sama.
// ZIP-nya tanpa kompresi dan disusun dari potongan Blob, jadi video besar tidak dimuat ke memori sekaligus. Dimuat lewat fitur-setelan.js.
import { muatBacaan } from './beta-bacaan.js';
import { daftarBacaanBeta } from './beta-tanda.js';
import { I } from './ikon.js';
import { bukaIsi, kunciIsi, TAMBAHAN_KUNCI } from './zip-kunci.js';

const MAKS_ZIP = 3.9e9; // ZIP biasa paling besar 4 GB
const POTONG = 4 << 20;
const TABEL = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
async function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.size; i += POTONG) for (const v of new Uint8Array(await b.slice(i, i + POTONG).arrayBuffer())) c = TABEL[(c ^ v) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const kepala = (n, isi) => { const d = new DataView(new ArrayBuffer(n)); for (const [p, v, b] of isi) { if (b === 4) d.setUint32(p, v, true); else d.setUint16(p, v, true); } return new Uint8Array(d.buffer); };
/** @param {[string, Blob][]} berkas @param {string} sandi kosong = tanpa password. File JSON tidak dikunci lagi di sini karena isinya sudah terkunci. */
export async function buatZip(berkas, sandi = '') {
  if (berkas.reduce((s, [, b]) => s + b.size, 0) > MAKS_ZIP) throw new Error('Videonya terlalu besar untuk satu file cadangan. Cadangkan tanpa video, lalu unduh videonya satu per satu dari Laporan.');
  const bagian = []; const pusat = []; let letak = 0;
  for (const [nama, asli] of berkas) {
    const kunci = !!sandi && !nama.endsWith('.json'); const b = kunci ? await kunciIsi(asli, sandi) : asli;
    const n = new TextEncoder().encode(nama); const c = kunci ? 0 : await crc32(b); const l = b.size; const x = kunci ? TAMBAHAN_KUNCI : new Uint8Array(0);
    const [v, tanda, cara] = kunci ? [51, 0x801, 99] : [20, 0x800, 0];
    bagian.push(kepala(30, [[0, 0x04034b50, 4], [4, v], [6, tanda], [8, cara], [12, 0x21], [14, c, 4], [18, l, 4], [22, asli.size, 4], [26, n.length], [28, x.length]]), n, x, b);
    pusat.push(kepala(46, [[0, 0x02014b50, 4], [4, v], [6, v], [8, tanda], [10, cara], [14, 0x21], [16, c, 4], [20, l, 4], [24, asli.size, 4], [28, n.length], [30, x.length], [42, letak, 4]]), n, x);
    letak += 30 + n.length + x.length + l;
  }
  const p = pusat.reduce((s, b) => s + b.length, 0);
  return new Blob([...bagian, ...pusat, kepala(22, [[0, 0x06054b50, 4], [8, berkas.length], [10, berkas.length], [12, p, 4], [16, letak, 4]])], { type: 'application/zip' });
}

const RUSAK = 'File ZIP ini tidak bisa dibaca. Pilih file cadangan SMARTS (.zip atau .json).';
export const ialahZip = async (f) => { const b = new Uint8Array(await f.slice(0, 4).arrayBuffer()); return b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4; };
/** Daftar isi ZIP, juga yang dibungkus ulang oleh komputer (terkompresi, atau di dalam folder). ambil(nama, jenis, sandi) → Blob atau null bila tidak ada, rusak, atau passwordnya salah. */
export async function bukaZip(f) {
  const ekor = new DataView(await f.slice(Math.max(0, f.size - 65557)).arrayBuffer());
  let i = ekor.byteLength - 22;
  while (i >= 0 && ekor.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error(RUSAK);
  const jumlah = ekor.getUint16(i + 10, true); const panjang = ekor.getUint32(i + 12, true); const awal = ekor.getUint32(i + 16, true);
  if (awal + panjang > f.size) throw new Error(RUSAK);
  const d = new DataView(await f.slice(awal, awal + panjang).arrayBuffer()); const daftar = [];
  for (let n = 0, p = 0; n < jumlah; n++) {
    if (p + 46 > d.byteLength || d.getUint32(p, true) !== 0x02014b50) throw new Error(RUSAK);
    const a = d.getUint16(p + 28, true);
    const nama = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, a)).normalize('NFC');
    if (!/(^|\/)(__MACOSX|\._)/.test(nama)) daftar.push({ nama, cara: d.getUint16(p + 10, true), crc: d.getUint32(p + 16, true), besar: d.getUint32(p + 20, true), letak: d.getUint32(p + 42, true), tambahan: new Uint8Array(d.buffer, p + 46 + a, Math.min(d.getUint16(p + 30, true), d.byteLength - p - 46 - a)) });
    p += 46 + a + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  const isi = async (x, jenis, sandi) => {
    const k = new DataView(await f.slice(x.letak, x.letak + 30).arrayBuffer());
    if (k.byteLength < 30 || k.getUint32(0, true) !== 0x04034b50) return null;
    const a = x.letak + 30 + k.getUint16(26, true) + k.getUint16(28, true);
    let b = f.slice(a, a + x.besar, jenis); let { cara } = x; let perluCrc = true;
    if (cara === 99) { const o = await bukaIsi(b, x.tambahan, sandi); if (!o) return null; ({ b, cara, crc: perluCrc } = o); }
    if (cara === 8) b = new Blob([await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()], { type: jenis }); else if (cara) return null;
    return !perluCrc || await crc32(b) === x.crc ? b : null;
  };
  const cari = (uji) => daftar.find((x) => uji(x.nama));
  return {
    json: async () => { const x = cari((n) => /(^|\/)cadangan-smarts-[^/]*\.json$/.test(n)); const b = x && await isi(x, 'application/json'); if (!b) throw new Error(RUSAK); return b; },
    ambil: async (nama, jenis, sandi = '') => { const t = nama.normalize('NFC'); const x = cari((n) => n === t || n.endsWith(`/${t}`)); return x ? isi(x, jenis, sandi).catch(() => null) : null; },
  };
}

const AKHIRAN = [['quicktime', 'mov'], ['webm', 'webm'], ['3gpp', '3gp']];
// nama file di dalam ZIP tetap terlihat tanpa password, jadi nama kapalnya tidak ditulis bila dikunci
const namaFile = (d, rahasia) => `${(!rahasia && d.isi.kapal) || 'Draft'} ${window.Bacaan.waktuAmbil(d.isi).replace('T', ' ').replace(':', '.')} ${d.id}`.replace(/[^\p{L}\p{N} .-]+/gu, ' ').replace(/ +/g, ' ').normalize('NFC');
/** Pilihan Draft Video untuk lembar Cadangkan Data, atau null bila tidak ada bacaan di perangkat ini. */
export async function pilihanCadangan() {
  if (!(await daftarBacaanBeta()).length) return null;
  await muatBacaan();
  const daftar = await window.SimpanBacaan.daftar();
  if (!daftar.length) return null;
  const berisi = daftar.filter((d) => d.video); const mb = Math.max(1, Math.round(berisi.reduce((s, d) => s + d.video, 0) / 1e6));
  const baris = (id, t, ket, nyala) => `<label class="cd-pilih"><input type="checkbox" id="${id}"${nyala ? ' checked' : ''}><span><b>${t}</b><small>${ket}</small></span></label>`;
  const pilihan = {
    berkas: [], gagalExcel: 0,
    html: `<fieldset class="cd-kotak cd-video"><legend class="cd-kepala"><i class="cd-ikon">${I.video}</i><b>DraftVision (${daftar.length} bacaan)</b></legend>
      ${baris('cdAngka', 'Hasil bacaan', 'Angka dan grafik, ikut dipulihkan ke SMARTS', true)}${berisi.length ? baris('cdVideo', `Video (${mb} MB)`, 'Bisa diputar, ikut dipulihkan ke SMARTS') : ''}${baris('cdExcel', 'File Excel', 'Salinan untuk Excel, tidak ikut dipulihkan')}</fieldset>`,
    zip: (el) => ['cdExcel', 'cdVideo'].some((id) => el.querySelector(`#${id}`)?.checked),
    pasang: (el, berubah) => {
      const [angka, excel, video] = ['cdAngka', 'cdExcel', 'cdVideo'].map((id) => el.querySelector(`#${id}`));
      const segar = (e) => {
        if (video?.checked && e?.target === video) angka.checked = true; // tanpa angkanya, video tidak bisa dipulihkan
        if (!angka.checked && video) video.checked = false;
        berubah();
      };
      for (const x of [angka, excel, video]) if (x) x.onchange = segar;
    },
    /** Masukkan pilihannya ke data cadangan, sebelum data itu dikunci. */
    isi: async (data, el, terkunci) => {
      const ya = (id) => !!el.querySelector(`#${id}`)?.checked; const [angka, excel, video] = [ya('cdAngka'), ya('cdExcel'), ya('cdVideo')];
      pilihan.berkas = []; pilihan.gagalExcel = 0; delete data.bacaan; delete data.jumlah?.bacaan;
      if (angka) { data.bacaan = []; if (data.jumlah) data.jumlah.bacaan = daftar.length; }
      for (const d of daftar) {
        const nama = namaFile(d, terkunci); let v;
        if (video && d.video) {
          const { id: _, berkas, ...lain } = await window.SimpanBacaan.video(d.id);
          const n = `Video/${nama}.${AKHIRAN.find(([j]) => berkas.type.includes(j))?.[1] || 'mp4'}`;
          v = { ...lain, nama: n }; pilihan.berkas.push([n, berkas]);
        }
        if (angka) data.bacaan.push({ id: d.id, isi: d.isi, ...(v ? { video: v } : {}) });
        if (excel) try { pilihan.berkas.push([`Excel/${nama}.xlsx`, window.Bacaan.buatExcel(d.isi)]); } catch (e) { console.warn('excel', e); pilihan.gagalExcel++; } // bacaan versi pertama hanya bisa diuraikan di halaman DraftVision
      }
    },
  };
  return pilihan;
}

const angkaSah = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
const deret = (l, panjang, sah) => Array.isArray(l) && l.length <= panjang && l.every(sah);
const atauKosong = (v) => v === null || Number.isFinite(v);
/** Keterangan video dari file cadangan: hanya bentuk yang dikenal yang dipakai. null bila tidak sah. */
function videoSah(v) {
  if (!v || typeof v !== 'object' || typeof v.nama !== 'string' || !angkaSah(v.lebar, 16, 9000) || !angkaSah(v.tinggi, 16, 9000)) return null;
  if (!deret(v.titik, 12, (t) => t && angkaSah(t.nilai, 0, 60) && Number.isFinite(t.x) && Number.isFinite(t.y)) || v.titik.length < 2) return null;
  if (!deret(v.T, 2e5, (t) => t === null || deret(t, 12, Number.isFinite))) return null;
  const miring = Array.isArray(v.miring) ? (deret(v.miring, 2e5, atauKosong) ? v.miring : undefined) : Number.isFinite(v.miring) ? v.miring : undefined;
  return {
    jenis: /^video\/[\w.+-]{1,40}$/.test(v.jenis) ? v.jenis : 'video/mp4', kode: /^[\w-]{1,40}$/.test(v.kode) ? v.kode : '',
    titik: v.titik.map(({ nilai, x, y }) => ({ nilai, x, y })), tAwal: angkaSah(v.tAwal, 0, 1e5) ? v.tAwal : 0, lebar: v.lebar, tinggi: v.tinggi, miring, T: v.T,
  };
}
const bacaanSah = (json) => (Array.isArray(json?.bacaan) ? json.bacaan.filter((d) => d && /^[\w-]{1,60}$/.test(d.id) && window.Bacaan.sah(d.isi)) : []);
/** { ada, video }: jumlah bacaan dan videonya di file cadangan. */
export async function jumlahBacaan(json, zip) {
  if (!Array.isArray(json?.bacaan)) return null;
  await muatBacaan();
  const d = bacaanSah(json);
  return { ada: d.length, video: zip ? d.filter((x) => videoSah(x.video)).length : 0 };
}
/**
 * Pulihkan Draft Video. Gabung: hanya menambah yang belum ada, dan video yang belum ada di perangkat.
 * Ganti: bacaan yang tidak ada di cadangan dihapus, tetapi hanya bila cadangannya memuat Draft Video dan semuanya berhasil masuk.
 * Video yang sudah ada di perangkat tidak pernah hilang karena cadangannya tanpa video.
 * @returns {Promise<{ n: number, tanpaVideo: number, gagal: number }>}
 */
export async function pulihkanBacaan(json, zip, ganti, sandi = '') {
  const hasil = { n: 0, tanpaVideo: 0, gagal: 0 };
  // data lain sudah masuk saat ini dipanggil: galat di sini dihitung, tidak dilempar, supaya layarnya tetap dimuat ulang
  if (json?.bacaan?.length) try { await pulihkan(json, zip, ganti, hasil, sandi); } catch (e) { console.warn('pulihkan bacaan', e); hasil.gagal ||= 1; }
  return hasil;
}
async function pulihkan(json, zip, ganti, hasil, sandi) {
  await muatBacaan();
  const isi = bacaanSah(json); const ada = new Map((await window.SimpanBacaan.daftar()).map((d) => [d.id, d]));
  for (const d of isi) {
    const lama = ada.get(d.id); const k = videoSah(d.video);
    const perluVideo = !!d.video && !lama?.video;
    if (lama && !ganti && !perluVideo) continue;
    const berkas = perluVideo && k && zip ? await zip.ambil(d.video.nama, k.jenis, sandi) : null;
    if (perluVideo && !berkas) hasil.tanpaVideo++;
    if (lama && !ganti && !berkas) continue;
    const baru = lama && !ganti ? lama.isi : d.isi;
    try { await window.SimpanBacaan.masukkan(d.id, baru, berkas ? { ...k, berkas } : null); hasil.n++; } catch (e) {
      console.warn('pulihkan video', e);
      if (!berkas || lama) { hasil.gagal++; continue; }
      try { await window.SimpanBacaan.masukkan(d.id, baru, null); hasil.n++; hasil.tanpaVideo++; } catch { hasil.gagal++; }
    }
  }
  if (ganti && !hasil.gagal && isi.length === json.bacaan.length) for (const id of ada.keys()) if (!isi.some((d) => d.id === id)) await window.SimpanBacaan.hapus(id);
}
