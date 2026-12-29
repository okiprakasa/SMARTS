// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Membagikan satu data dari Data Master atau Laporan beserta data pengikutnya, lewat kode
// (satu salinan terkunci di server untuk semua penerima, 7 hari) atau file (tanpa internet), dan menerimanya di akun lain.
import { bukaPaket, kunciKode, kunciPaket } from './kunci.js';
import { APP_BAGI, bacaKodeBagi, cocokkan, dataPribadi, HASIL_BAGI, kodeBagiBaru, kodeBagiTampil, koleksi, periksaPaket, susunPaket, URUT_BAGI } from './bagi.js';
import { db } from './db.js';
import { esc, nipSpasi, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { $, $$, byId, profil, S, sekali, umum } from './inti.js';
import { loadAll, saveSettings } from './data.js';
import { alamatBagikan } from './alamat.js';
import { confirmBox, salinTeks, sheet, toast } from './lembar.js';
import { gambarUlangDaftar, renderData } from './muat.js';
import { tr } from './bahasa.js';
import { svgQr } from './fitur-info.js';
import { nomorTertunda } from './dokumen.js';
import { sidik } from './tautan.js';
import { POLA_DINAS } from './sync.js';
import * as sync from './sync.js';

const NAMA = {
  kantor: 'Kantor', perusahaan: 'Perusahaan', pegawai: 'Petugas', penggunaJasa: 'Pengguna Jasa', tangki: 'Tangki', kapal: 'Kapal', jenisBarang: 'Jenis Barang',
  sounding: 'Hasil Sounding', survei: 'Hasil Survei', draft: 'Laporan Berat Muatan', laporan: 'Laporan BA',
};
const IKON = {
  kantor: I.gedung, perusahaan: I.gedung, pegawai: I.orang, penggunaJasa: I.orang, tangki: I.tank, kapal: I.kapal, jenisBarang: I.flask,
  sounding: I.tank, draft: I.kapal, laporan: I.doc,
};
const namaJenis = (k, r) => NAMA[k === 'draft' && r.tunggal ? 'survei' : k];
/** [judul, keterangan] satu data; isinya dari pengguna, jadi tidak ikut diterjemahkan. */
const uraian = (k, r) => ({
  kantor: () => [r.kantor, r.kota], perusahaan: () => [r.nama, r.alamat], pegawai: () => [r.nama, `NIP ${nipSpasi(r.nip)}`], penggunaJasa: () => [r.nama, r.jabatan],
  tangki: () => [r.nomor, r.lokasi], kapal: () => [r.nama, r.lbp && `LBP ${r.lbp} m`], jenisBarang: () => [r.nama, r.bentuk],
  sounding: () => [[r.namaKapal, r.noTangki].filter(Boolean).join(' · '), waktuPendek(r.waktu, r.tz)],
  draft: () => [r.namaKapal || '-', waktuPendek((r.kondisi === 'akhir' && !r.tunggal ? r.akhir : r.awal).waktu)],
  laporan: () => [r.noBaPfp || '-', r.produk],
}[k]().map((x) => String(x || '')));
const baris = (k, r, akhir = '') => {
  const [judul, ket] = uraian(k, r);
  return `<div class="bd-baris"><span><small>${namaJenis(k, r)}</small><b data-tetap>${esc(judul)}</b>${ket ? `<small data-tetap>${esc(ket)}</small>` : ''}</span>${akhir}</div>`;
};
/** Kartu "yang dikirim": data utamanya, lalu data pengikut yang terlipat (tertutup: jenisnya saja; terbuka: jenis dan namanya). */
function kartuKirim([k, r], pengikut) {
  const [judul, ket] = uraian(k, r);
  const jenis = [...new Set(pengikut.map((x) => namaJenis(...x)))].map((x) => `<span>${x}</span>`).join(', ');
  return `<div class="bd-kartu"><div class="bd-isi"><span class="bd-ikon">${IKON[k]}</span><span class="bd-teks"><b class="bd-utama" data-tetap>${esc(judul)}</b>${ket ? `<small data-tetap>${esc(ket)}</small>` : ''}</span></div>
    ${pengikut.length ? `<details class="help bd-ikut"><summary><span class="bd-teks"><b><span data-tetap>${pengikut.length}</span> <span>data terkait ikut terkirim</span></b><small>${jenis}</small></span></summary>
      ${pengikut.map((x) => `<div class="bd-pasang"><small>${namaJenis(...x)}</small><b data-tetap>${esc(uraian(...x)[0])}</b></div>`).join('')}</details>` : ''}</div>`;
}
const tglJam = (t) => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const bisaKode = () => sync.aktif() && !!S.akun?.uid;

// ------------------------------------------------------------------ membagikan
// Kode yang masih berlaku diingat di perangkat: data yang sama tidak dikirim dua kali ke server, dan pengirimnya bisa menghentikannya.
const KV_AKTIF = 'bagiAktif'; // [{ kode, dok, h: sidik isi, untuk, habis }]
const bacaAktif = async () => ((await db.kvGet(KV_AKTIF)) || []).filter((x) => x.habis > Date.now());

async function kirimFile(paket) {
  if (!(await confirmBox('Kirim sebagai file?', { ok: 'Kirim File', title: 'Kirim File', ikon: I.doc,
    akibat: [['bahaya', 'File tidak terkunci. Siapa pun yang menerimanya bisa membaca isinya'], ['bahaya', 'File yang sudah terkirim tidak bisa ditarik kembali'],
      ['info', 'Penerima membukanya di Laporan › Data Master › Terima Data › Pilih File']] }))) return;
  const [nama] = uraian(koleksi(paket.jenis), paket.data[koleksi(paket.jenis)].find((r) => r.id === paket.id));
  const berkas = `SMARTS ${NAMA[paket.jenis]} ${nama}`.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 80) + '.txt'; // Chrome Android tidak mau membagikan .json
  const blob = new Blob([JSON.stringify(paket)], { type: 'text/plain' });
  const file = new File([blob], berkas, { type: 'text/plain' });
  if (navigator.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: berkas }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = berkas; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  toast('File diunduh. Kirimkan ke penerima.', 'ok');
}

export async function bukaBagi(jenis, id) {
  const rec = byId(S[jenis], id);
  if (!rec || umum()) return;
  if (jenis === 'laporan' && nomorTertunda(rec)) { toast('Nomor BA belum terbit. Bagikan setelah nomornya keluar.', 'err'); return; }
  const paket = susunPaket(S, jenis, rec, { dari: profil()?.nama || '', email: S.akun?.email || '' });
  const semua = URUT_BAGI.flatMap((k) => (paket.data[k] || []).map((r) => [k, r]));
  const utama = semua.find(([k, r]) => k === koleksi(jenis) && r.id === id);
  const pengikut = semua.filter((x) => x !== utama);
  const pribadi = dataPribadi(paket);
  const aktif = bisaKode() ? (await bacaAktif()).filter((x) => x.jenis === jenis && x.id === id) : []; // termasuk kode sebelum datanya diubah
  sheet({
    title: `Bagikan ${NAMA[jenis]}`,
    body: `${kartuKirim(utama, pengikut)}
      ${pribadi.length ? `<div class="alert warn" style="margin:12px 0 0">${I.warn}<span><b>Berisi data pribadi.</b> <span>Bagikan hanya kepada yang berhak.</span>
        <span class="blok small">${pribadi.map((x) => `<span>${x}</span>`).join(', ')}</span></span></div>` : ''}
      ${aktif.map((x) => `<div class="bd-kartu bd-isi"><span class="bd-ikon ok">${I.jam}</span><span class="bd-teks"><small>Kode yang masih berlaku</small><b data-tetap>${kodeBagiTampil(x.kode)}</b>
        <small><span>Berlaku sampai</span> <span data-tetap>${esc(tglJam(x.habis))}</span></small></span>
        <button type="button" class="btn sm secondary" data-kode="${x.kode}">Lihat</button></div>`).join('')}
      ${bisaKode() ? `<div class="field" style="margin-top:14px"><span class="label" id="bdSiapa">Siapa yang boleh membuka?</span>
        <div class="bd-siapa" role="radiogroup" aria-labelledby="bdSiapa">
          <label><input type="radio" name="bdSiapa" value="semua" checked><span>Semua Pegawai yang punya kodenya</span></label>
          <label><input type="radio" name="bdSiapa" value="email"><span>Hanya email tertentu</span></label></div></div>
      <div class="field hidden" id="bdEmail" style="margin-top:12px"><label for="bdUntuk">Email yang boleh membuka</label>
        <input class="input" id="bdUntuk" type="text" inputmode="email" autocapitalize="off" autocomplete="off" placeholder="nama@kemenkeu.go.id">
        <span class="hint">Pisahkan dengan koma bila lebih dari satu.</span></div>` : ''}`,
    foot: bisaKode() ? `<button type="button" class="btn" id="bdKode">${I.share} Buat Kode</button>
      <button type="button" class="link-btn bd-file" id="bdFile">Tidak ada internet? Kirim sebagai file</button>`
      : `<button type="button" class="btn" id="bdFile">${I.doc} Kirim File</button>`,
    onMount: (el, close) => {
      $('#bdFile', el).onclick = sekali(() => kirimFile(paket));
      for (const b of $$('[data-kode]', el)) b.onclick = () => { close(); tampilkanKode(aktif.find((x) => x.kode === b.dataset.kode), jenis, uraian(...utama)[0]); };
      const terbatas = () => $('[name=bdSiapa]:checked', el).value === 'email';
      for (const x of $$('[name=bdSiapa]', el)) x.onchange = () => { $('#bdEmail', el).classList.toggle('hidden', !terbatas()); if (terbatas()) $('#bdUntuk', el).focus(); };
      $('#bdKode', el)?.addEventListener('click', sekali(async () => {
        const untuk = terbatas() ? [...new Set($('#bdUntuk', el).value.toLowerCase().split(/[,;\s]+/).filter(Boolean))] : [];
        if (terbatas() && !untuk.length) { toast('Isi dulu email yang boleh membuka', 'err'); $('#bdUntuk', el).focus(); return; }
        const salah = untuk.find((x) => !POLA_DINAS.test(x));
        if (salah) { toast(`Email ${salah} bukan email @kemenkeu.go.id`, 'err'); return; }
        if (untuk.length > 20) { toast('Paling banyak 20 email', 'err'); return; }
        if (!navigator.onLine) { toast('Membuat kode perlu internet. Tanpa internet, kirim sebagai file.', 'err'); return; }
        const tombol = $('#bdKode', el); tombol.disabled = true;
        try {
          const kirim = await buatKode(paket, untuk);
          close(); tampilkanKode(kirim, jenis, uraian(...utama)[0]);
        } catch (e) {
          console.warn('bagi', e);
          toast(e?.code === 'permission-denied' ? 'Server menolak kode ini. Kirim sebagai file, atau coba lagi nanti.' : 'Kode belum bisa dibuat. Periksa internet, atau kirim sebagai file.', 'err');
        } finally { tombol.disabled = false; }
      }));
    },
  });
}

async function buatKode(paket, untuk) {
  const h = await sidik(JSON.stringify([paket, [...untuk].sort()]));
  const aktif = await bacaAktif();
  const lama = aktif.find((x) => x.h === h && x.habis - Date.now() > 864e5);
  if (lama) return lama;
  const kode = kodeBagiBaru();
  const kunci = await kunciKode(kode);
  const habis = await sync.simpanKiriman(kunci.dok, await kunciPaket(kunci, paket), untuk);
  const baru = { kode, dok: kunci.dok, h, untuk, habis, jenis: paket.jenis, id: paket.id };
  await db.kvSet(KV_AKTIF, [...aktif, baru]);
  return baru;
}

function tampilkanKode(k, jenis, nama) {
  const kode = kodeBagiTampil(k.kode);
  const tautan = `${alamatBagikan()}#terima=${k.kode}`;
  const pesan = `${tr(NAMA[jenis])} ${nama}\n${tr('Buka tautan ini, atau ketik kodenya di SMARTS: Laporan › Data Master › Terima Data.')}\n${tr('Kode data')}: ${kode}`;
  const bisaShare = typeof navigator.share === 'function';
  sheet({
    title: 'Kode Data',
    body: `<div class="bagi-qr" role="img" aria-label="Kode QR data ini">${svgQr(tautan)}</div>
      <p class="bagi-alamat bd-kode" data-tetap>${kode}</p>
      <p class="small muted bagi-ket"><span>Penerima mengetik kode ini di Laporan › Data Master › Terima Data, atau memindai QR-nya.</span>
        <span class="blok"><span>Berlaku sampai</span> <b data-tetap>${esc(tglJam(k.habis))}</b></span></p>
      ${k.untuk.length ? `<p class="small muted bagi-ket"><span>Hanya untuk</span>: <span data-tetap>${esc(k.untuk.join(', '))}</span>
        <span class="blok">SMARTS tidak mengirim email. Kirimkan kode ini ke penerima.</span></p>` : ''}
      <div class="grid${bisaShare ? ' g2' : ''}">
        ${bisaShare ? `<button type="button" class="btn" id="bkKirim">${I.share} Kirim</button>` : ''}
        <button type="button" class="btn${bisaShare ? ' secondary' : ''}" id="bkSalin">${I.copy} Salin pesan</button>
      </div>`,
    foot: '<button type="button" class="btn danger-ghost" id="bkHenti">Hentikan</button><button type="button" class="btn ghost" data-close>Selesai</button>',
    onMount: (el, close) => {
      $('#bkKirim', el)?.addEventListener('click', async () => {
        try { await navigator.share({ title: 'SMARTS', text: `${pesan}\n${tautan}` }); } catch (e) { if (e.name !== 'AbortError') toast('Gagal membagikan', 'err'); }
      });
      $('#bkSalin', el).onclick = async () => {
        if (await salinTeks(`${pesan}\n${tautan}`)) toast('Pesan disalin', 'ok'); else toast('Teks tidak dapat disalin di browser ini.', 'err');
      };
      $('#bkHenti', el).onclick = sekali(async () => {
        if (!(await confirmBox('Hentikan kode ini?', { ok: 'Hentikan', danger: true, title: 'Hentikan Kode',
          akibat: [['bahaya', 'Kode, tautan, dan QR-nya tidak bisa dibuka lagi'], ['aman', 'Data yang sudah disimpan penerima tetap ada pada mereka']] }))) return;
        try { await sync.hapusKiriman(k.dok); } catch (e) { console.warn('bagi', e); toast('Belum bisa dihentikan. Periksa internet lalu coba lagi.', 'err'); return; }
        await db.kvSet(KV_AKTIF, (await bacaAktif()).filter((x) => x.kode !== k.kode));
        close(); toast('Kode dihentikan', 'ok');
      });
    },
  });
}

// ------------------------------------------------------------------ menerima
export function bukaTerima(awal = '') {
  if (umum()) { toast('Menerima data hanya untuk akun Pegawai.', 'err'); return; }
  sheet({
    title: 'Terima Data',
    body: `${bisaKode() ? `<div class="field"><label for="tdKode">Kode atau tautan dari rekan Anda</label>
        <input class="input bd-ketik" id="tdKode" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="K7QM-2XRD-9FHT" value="${esc(awal && kodeBagiTampil(awal))}"></div>
      <button type="button" class="btn block" id="tdBuka" style="margin-top:12px">Buka</button>
      <p class="small muted bagi-ket" style="margin:14px 0 8px">atau</p>` : '<p class="small muted" style="margin:0 0 10px">Pilih file data SMARTS yang dikirim rekan Anda.</p>'}
      <button type="button" class="btn secondary block" id="tdPilih">${I.doc} Pilih File</button><input type="file" id="tdFile" accept=".txt,.json,text/plain,application/json" hidden>
      <p class="tiny muted" style="margin:12px 0 0">Isinya ditampilkan dulu. Belum ada yang tersimpan sebelum Anda menyetujuinya.</p>`,
    onMount: (el, close) => {
      const lanjut = (paket) => { close(); tinjau(paket); };
      $('#tdPilih', el).onclick = () => $('#tdFile', el).click();
      $('#tdFile', el).onchange = async (e) => {
        const f = e.target.files[0]; e.target.value = '';
        if (!f) return;
        try {
          if (f.size > 5e6) throw new Error('File terlalu besar');
          let json; try { json = JSON.parse(await f.text()); } catch { throw new Error('File tidak bisa dibaca. Pilih file data SMARTS (.txt atau .json).'); }
          if (json?.app !== APP_BAGI && json?.app === 'sounding-calculator-pwa') throw new Error('Ini file cadangan. Pulihkan lewat Setelan › Aplikasi.');
          lanjut(periksaPaket(json));
        } catch (x) { toast(x.message, 'err'); }
      };
      const tombol = $('#tdBuka', el);
      if (!tombol) return;
      const buka = sekali(async () => {
        const isi = $('#tdKode', el).value; const kode = bacaKodeBagi(isi);
        if (!kode) {
          toast(isi.replace(/[^A-Za-z0-9]/g, '').length === 10 ? 'Ini kode cek dokumen. Kode data terdiri dari 12 huruf dan angka.' : 'Kode data terdiri dari 12 huruf dan angka. Periksa lagi.', 'err');
          return;
        }
        if (!navigator.onLine) { toast('Membuka kode perlu internet.', 'err'); return; }
        tombol.disabled = true; tombol.textContent = tr('Membuka…');
        try {
          const kunci = await kunciKode(kode);
          const d = await sync.ambilKiriman(kunci.dok);
          if (!d) throw new Error('Kode tidak ditemukan. Mungkin salah ketik, sudah berakhir, atau dihentikan pengirimnya.');
          const isiPaket = await bukaPaket(kunci, d).catch(() => { throw new Error('Isi data tidak bisa dibuka'); });
          if (el.isConnected) lanjut(periksaPaket(isiPaket));
        } catch (e) {
          console.warn('terima', e);
          toast(e?.code === 'permission-denied' ? 'Kode sudah berakhir, atau tidak ditujukan untuk akun Anda.' : e?.code ? 'Kode belum bisa dibuka. Periksa internet lalu coba lagi.' : e.message, 'err');
        } finally { tombol.disabled = false; tombol.textContent = tr('Buka'); }
      });
      tombol.onclick = buka;
      $('#tdKode', el).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); buka(); } };
      if (awal) buka();
    },
  });
}

const LENCANA = { baru: ['Baru', 'baru'], sama: ['Sudah ada', ''], tetap: ['Tidak diubah', ''] };
const dataSaya = async () => ({ ...Object.fromEntries(URUT_BAGI.map((k) => [k, S[k]])), draft: await db.all('draft') });

/** Isi kiriman ditampilkan dulu; yang berbeda dengan data sendiri hanya diganti bila dicentang. */
async function tinjau(paket) {
  const hasil = cocokkan(await dataSaya(), paket, { profilId: profil()?.id || '' }).map((x, i) => ({ ...x, i }));
  const urut = [...hasil].sort((a, b) => b.utama - a.utama);
  const adaBaru = hasil.some((x) => x.status === 'baru'); const adaBeda = hasil.some((x) => x.status === 'beda');
  sheet({
    title: 'Simpan Data Ini?',
    body: `${paket.dari ? `<p class="small" style="margin:0 0 10px"><span>Dari</span> <b data-tetap>${esc(paket.dari)}</b> <span class="muted">(nama ini ditulis pengirimnya)</span></p>` : ''}
      ${urut.map((x) => baris(x.jenis, x.rec, x.status === 'beda'
        ? `<label class="bd-ganti"><input type="checkbox" data-i="${x.i}"><span>Ganti</span></label>`
        : `<span class="badge bd-st ${LENCANA[x.status][1]}">${LENCANA[x.status][0]}</span>`)).join('')}
      ${adaBeda ? '<p class="small muted" style="margin:12px 0 0">Yang bertanda <b>Ganti</b> sudah Anda punya, tetapi isinya berbeda. Centang bila ingin memakai isi dari pengirim.</p>' : ''}
      ${paket.data.laporan.length ? '<p class="small muted" style="margin:12px 0 0">Laporan BA yang diterima bisa dibaca dan dicetak, tetapi tidak bisa diubah. Nomor BA dan QR-nya tetap milik pembuatnya.</p>' : ''}
      ${!adaBaru && !adaBeda ? `<div class="alert ok" style="margin:12px 0 0">${I.check}<span>Semua data ini sudah Anda punya.</span></div>` : ''}`,
    foot: !adaBaru && !adaBeda ? '<button type="button" class="btn" data-close>Tutup</button>'
      : `<button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="tdSimpan">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      $('#tdSimpan', el)?.addEventListener('click', sekali(async () => {
        const ganti = new Set($$('[data-i]', el).filter((c) => c.checked).map((c) => +c.dataset.i));
        const pilih = hasil.filter((x) => x.status === 'baru' || (x.status === 'beda' && ganti.has(x.i)));
        if (!pilih.length) { close(); toast('Tidak ada data yang diubah'); return; }
        try { await simpan(pilih, paket.dari); } catch (e) { console.error('terima', e); toast('Data belum tersimpan. Coba lagi.', 'err'); return; }
        close();
        const u = hasil.find((x) => x.utama);
        const dataTab = HASIL_BAGI.includes(u.jenis) ? (u.rec.tunggal ? 'survei' : u.jenis) : 'master';
        if (dataTab === 'master') S.masterTab = u.jenis;
        if (S.tab === 'data' && !S.view) { S.dataTab = dataTab; renderData(); }
        toast('Data tersimpan', 'ok');
      }));
    },
  });
}

async function simpan(pilih, dari) {
  const setelan = {};
  for (const { jenis, rec, ada } of pilih) {
    if (['kapal', 'jenisBarang'].includes(jenis)) { // disimpan di setelan tersinkron, lihat fitur-master.js putMaster
      setelan[jenis] = [...(setelan[jenis] || S.settings[jenis] || []).filter((x) => x.id !== rec.id), { ...ada, ...rec }];
    } else if (HASIL_BAGI.includes(jenis)) { // Lembar Contoh yang diisi penerima tidak hilang
      await db.put(jenis, { ...rec, ...(ada?.contoh ? { contoh: ada.contoh } : {}), diterima: { dari, pada: Date.now() } });
    }
    else await db.put(jenis, { ...ada, ...rec });
  }
  if (Object.keys(setelan).length) await saveSettings(setelan);
  await loadAll();
  gambarUlangDaftar();
}
