// Dimuat saat dibutuhkan (lihat fitur() di muat.js) agar pembukaan awal lebih ringan.
import { BAHASA, bahasa, tr } from './bahasa.js';
import { STORES, db, periksaCadangan } from './db.js';
import { buatZip, bukaZip, ialahZip, jumlahBacaan, pilihanCadangan, pulihkanBacaan } from './cadangan-video.js';
import { esc, nipSpasi, pangkatDari, tglPanjang, todayIso } from './util.js';
import * as sync from './sync.js';
import * as biometrik from './biometrik.js';
import { htmlDisclaimer, htmlKetentuan, htmlPrivasi } from './kebijakan.js';
import { aturPil, transisi } from './gerak.js';
import { htmlPeraturan, pasangPeraturan } from './peraturan.js';
import { DEFAULT_SETTINGS } from './seed.js';
import { lupakanSalah } from './pin.js';
import { I } from './ikon.js';
import { $, $$, inisial, kantorProfil, KUNCI_PERIKSA, KV_UMUM, main, milikAkun, profil, S, umum } from './inti.js';
import { hapusDataLokal, KUNCI_DRAF_SURVEI, KV_IDENTITAS, KV_KUNCI_AKUN, loadAll, pulihkanTambahan, saveSettings } from './data.js';
import { bukaBagikan, bukaTerima, bukaEkspor, bukaMasukan, bukaRiwayat, fitur, formMaster, formPin } from './muat.js';
import { confirmBox, lembarTanya, pesanLembar, saklar, sheet, toast } from './lembar.js';
import { labelKantor } from './pilihan.js';
import { animasiMasuk, applyTheme, gantiBahasa, go, pilihSeg, pramuatBahasa, renderMemuat, setTopbar } from './layar.js';
import { CALC_KEY } from './isian.js';
import { htmlContohBulat } from './hitung-hasil.js';
import { aturTampilan, KET_TAMPILAN, PILIHAN_TAMPILAN, tampilanKalk } from './hitung-langkah.js';
import { hapusSemuaDraf, LAP_KEY } from './dokumen.js';
import { aktifkanNotif, daftarkanCekBerkala, hentikanCekBerkala, htmlNotif, KV_NOTIF_MATI } from './tunda.js';
import { isianPassword, KUNCI_WAJIB, mintaPin, pasangMata } from './layar-pin.js';
import { tanyaIdentitas, updateStatusSinkron } from './sambungan.js';
import { keluarAkun } from './sesi.js';
import { pasangCekUpdate } from './pembaruan.js';
import { APP_VERSION } from './app.js';
import { htmlInstall, isStandalone, pasangHandlerInstall } from './pasang.js';
import { aturBiometrik, formGantiPassword, formPerangkat } from './fitur-akun.js';

export const htmlCekKeaslian = (ket) =>
  `<a class="card pd-link pd-utama" href="lihat.html"><i class="ik">${I.perisai}</i><span><b>Cek Kode Dokumen</b><br><span
    class="small muted">${ket}</span></span>${I.chevron}</a>`;

export const htmlPilihBahasa = () => `<div class="seg" id="segBahasa" role="group" aria-label="Bahasa">${BAHASA.map(([v, l]) =>
  `<button type="button" data-v="${v}" lang="${v}" class="${bahasa() === v ? 'active' : ''}">${l}</button>`).join('')}</div>`;

// ------------------------------------------------------------------ cadangan
// Selain data utama (db.exportAll): isian yang belum disimpan & kebiasaan di perangkat ini.
// Sengaja TIDAK ikut: PIN (file cadangan bisa dibagikan; PIN 6 angka mudah ditebak dari sidiknya), sidik jari/Face ID
// (terikat perangkat), identitas akun & antrean server (dipulihkan dari akun saat login).
export const kunciLokalCadangan = () => [CALC_KEY, LAP_KEY, KUNCI_PERIKSA, 'installTutup',
  ...Object.keys(localStorage).filter((k) => /^draf(Master|Contoh):/.test(k) || k.startsWith('latihanTerbaik'))];

export async function buatCadangan() {
  const data = await db.exportAll();
  data.versi = 2;
  data.lokal = {};
  for (const k of kunciLokalCadangan()) { const v = localStorage.getItem(k); if (v !== null) data.lokal[k] = v; }
  data.bahasa = bahasa();
  data.jumlah = Object.fromEntries(Object.entries(data.data).map(([k, v]) => [k, v.length])); // untuk dibaca manusia
  return data;
}

/** Bagikan (HP) atau unduh file cadangan, dikunci password bila pengguna mau. false = dibatalkan sebelum tersimpan. */
export async function unduhCadangan() {
  const video = await pilihanCadangan().catch((e) => { console.warn('bacaan', e); return null; });
  const hasil = await (await fitur('kunci')).kunciCadangan(await buatCadangan(), video);
  if (!hasil) return false;
  const { data, sandi } = hasil;
  let blob = new Blob([data.bacaan ? JSON.stringify(data) : JSON.stringify(data, null, 1)], { type: 'application/json' });
  let name = `cadangan-smarts-${todayIso()}.json`;
  if (video?.gagalExcel) toast(`${video.gagalExcel} file Excel belum bisa dibuat. Buka bacaannya di DraftVision, lalu unduh dari sana.`, 'err');
  if (video?.berkas.length) {
    toast('Menyiapkan file cadangan…');
    try { blob = await buatZip([[name, blob], ...video.berkas], sandi); } catch (e) { toast(e.message, 'err'); return false; }
    name = name.replace('.json', '.zip');
  }
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
    const bagi = () => navigator.share({ files: [file], title: 'Cadangan SMARTS' });
    try { await bagi(); return true; } catch (e) {
      if (e.name === 'AbortError') return false;
      if (e.name === 'NotAllowedError') return simpanDenganKetukan(file, bagi); // menyiapkannya lama: HP meminta ketukan baru
    }
  }
  unduhFile(file);
  return true;
}
function unduhFile(file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10 * 60e3); // konfirmasi unduhan di iPhone bisa baru diketuk belakangan
}
/** File sudah siap, tetapi lembar Bagikan hanya boleh dibuka langsung dari ketukan. Resolve true bila disimpan. */
const simpanDenganKetukan = (file, bagi) => lembarTanya({
  title: 'File Cadangan Siap',
  body: `<p class="j-0 small"><span data-tetap>${esc(file.name)}</span></p><p class="j-8-0-0 small muted">Ketuk Simpan File, lalu pilih tempat menyimpannya.</p>`,
  foot: '<button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn" id="cdBagi">Simpan File</button>',
}, (el, selesai) => {
  $('#cdBagi', el).onclick = async () => {
    try { await bagi(); } catch (e) { if (e.name === 'AbortError') return; unduhFile(file); }
    selesai();
  };
});

/** Baca file cadangan pilihan pengguna; isinya diperiksa sebelum ada data yang disentuh. Resolve null bila password filenya dibatalkan. */
export async function bacaCadangan(file) {
  const zip = await ialahZip(file) ? await bukaZip(file) : null;
  let json; let sandi = '';
  try { json = JSON.parse(await (zip ? await zip.json() : file).text()); } catch { throw new Error('File tidak bisa dibaca. Pilih file cadangan SMARTS (.zip atau .json).'); }
  if (json?.app === 'sounding-calculator-pwa' && json.terkunci) ({ json, sandi } = await (await fitur('kunci')).bukaCadangan(json) || {});
  if (!json) return null;
  return { json, zip, sandi, bacaan: await jumlahBacaan(json, zip), ...periksaCadangan(json) };
}
/** Tanya cara memulihkan. Resolve 'gabung', 'ganti', atau null bila dibatalkan. */
export { pulihkanBacaan }; // dipakai juga fitur-masuk.js
export function kabarPulih(n, bv) {
  if (bv.gagal) toast(`${bv.gagal} bacaan Draft Video belum masuk. Memorinya mungkin penuh.`, 'err');
  else if (bv.tanpaVideo) toast(`${n + bv.n} data dipulihkan. ${bv.tanpaVideo} video tidak ikut, hanya angkanya.`, 'ok');
  else toast(n + bv.n ? `${n + bv.n} data dipulihkan` : 'Semua data di cadangan sudah ada di perangkat ini', 'ok');
}
export function tanyaPulihkan({ json, jumlah, bacaan }) {
  const tgl = /^\d{4}-\d\d-\d\d/.test(json.dibuat) ? tglPanjang(String(json.dibuat).slice(0, 10)) : '';
  return new Promise((res) => {
    let pilih = null;
    sheet({
      title: 'Pulihkan Cadangan',
      body: `<dl class="j-0-0-14 profil-info">${[
        ['Dibuat', tgl || '-'], ['Sounding', jumlah.sounding], ['Draft Survey', jumlah.draft], ['Laporan BA', jumlah.laporan],
        ['Tangki', jumlah.tangki], ['Perusahaan', jumlah.perusahaan],
        ...(bacaan ? [['Draft Video', bacaan.ada], ['Video', bacaan.video]] : []),
      ]
    .map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <p class="j-0-0-8 small"><b>Gabungkan</b> menambah data yang belum ada. Data yang lebih baru di perangkat ini tidak tertimpa.</p>
        <p class="j-0-0-8 small"><b>Ganti semua</b> menghapus data di perangkat ini, lalu mengisinya dengan isi cadangan.</p>
        ${S.akun?.email ? '<p class="j-0 small muted">Data di cloud tidak ikut dihapus dan bisa muncul lagi setelah sinkronisasi.</p>' : ''}`,
      foot: '<button class="btn danger-ghost" data-cara="ganti">Ganti semua</button><button class="btn" data-cara="gabung">Gabungkan</button>',
      onMount: (el, close) => {
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-cara]'); if (b) { pilih = b.dataset.cara; close(); } });
        const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); res(pilih); } });
        obs.observe($('#sheet-root'), { childList: true });
      },
    });
  });
}

export function htmlProfil(p, k) {
  if (S.coba) return `<div class="card profil">
    <div class="profil-kepala">
      <div class="profil-avatar" aria-hidden="true">${I.flask}</div>
      <div class="profil-nama"><span class="profil-label">Tanpa Akun</span><b>Mode Coba</b><span>Kalkulator, Panduan, dan Latihan</span></div>
    </div>
    <p class="j-10-2-12 small muted">Isian tidak disimpan dan hilang setelah halaman ini ditutup. Menyimpan data dan membuat laporan membutuhkan akun Pegawai.</p>
    <div class="grid g2"><button type="button" class="btn ghost" data-coba="masuk">Masuk</button><button type="button" class="btn" data-coba="daftar">Daftar</button></div>
  </div>`;
  if (umum()) return `<div class="card profil">
    <div class="profil-kepala">
      <div class="profil-avatar" aria-hidden="true">${esc(inisial(S.akun.email || 'Umum'))}</div>
      <div class="profil-nama"><span class="profil-label">Jenis Akun</span><b>Umum</b><span>Kalkulator, Panduan, dan Latihan</span></div>
    </div>
    ${S.akun?.email ? `<dl class="profil-info"><div><dt>Email</dt><dd class="profil-email">${esc(S.akun.email)}</dd></div></dl>` : ''}
    <p class="j-10-2-0 tiny muted">Data sounding, Laporan BA, dan Data Master khusus pegawai yang mendaftar dengan email dinas @kemenkeu.go.id.</p>
  </div>`;
  if (!p) return `<div class="card profil"><p class="j-0-0-10 muted">Belum ada profil petugas.</p><button class="btn block" id="btnTambahProfil">${I.plus} Isi profil</button></div>`;
  const info = [['NIP', nipSpasi(p.nip)], ['Pangkat', `${pangkatDari(p.gol)} (${p.gol})`], ['Kantor', labelKantor(k)],
    ...(k?.kodeUnit ? [['Kode nomor BA', `${k.kodeUnit}/${new Date().getFullYear()}`]] : []),
    ...(S.akun?.email && milikAkun(p) ? [['Email', S.akun.email]] : [])];
  return `<div class="card profil">
    <div class="profil-kepala">
      <div class="profil-avatar" aria-hidden="true">${esc(inisial(p.nama))}</div>
      <div class="profil-nama"><span class="profil-label">Profil Saya</span><b data-tetap>${esc(p.nama)}</b><span data-tetap>${esc(p.jabatan)}</span></div>
      <button class="icon-btn" id="btnEditProfil" aria-label="Ubah data profil" title="Ubah data profil">${I.edit}</button>
    </div>
    <dl class="profil-info">${info.map(([l, v]) => `<div><dt>${l}</dt><dd${l === 'Email' ? ' class="profil-email"' : ''}>${esc(v)}</dd></div>`).join('')}</dl>
    ${milikAkun(p) ? '<p class="j-10-2-0 tiny muted">Nama dan NIP terikat ke akun ini. Golongan, jabatan, dan kantor bisa diubah.</p>' : ''}
  </div>`;
}

// [nama, letak, kata lain, bagian Setelan + id-nya, atau fungsi pembukanya, hanya pegawai]
const TUJUAN = [
  ['Kalkulator Sounding', 'Sounding', 'hitung kalkulator volume massa', () => go('hitung')],
  ['Kalkulator Draft Survey', 'Draft Survey', 'curah padat batu bara pupuk kapal sarat displacement', () => go('draft')],
  ['Daftar Sounding', 'Laporan', 'riwayat data laporan hitung pdf', () => bukaData('sounding'), true],
  ['Laporan Berat Muatan', 'Laporan', 'riwayat laporan draft survey curah padat kapal sarat pdf', () => bukaData('draft'), true],
  ['Data Kapal', 'Laporan › Data Master', 'lbp lightship tabel hidrostatik draft survey master', () => bukaData('master', 'kapal'), true],
  ['Laporan BA', 'Laporan', 'berita acara pemeriksaan fisik contoh barang nomor pdf', () => bukaData('laporan'), true],
  ['Data Tangki', 'Laporan › Data Master', 'tabel kalibrasi master meja ukur muai', () => bukaData('master', 'tangki'), true],
  ['Perusahaan', 'Laporan › Data Master', 'eksportir npwp master', () => bukaData('master', 'perusahaan'), true],
  ['Pengguna Jasa', 'Laporan › Data Master', 'saksi master', () => bukaData('master', 'penggunaJasa'), true],
  ['Rekap Bulanan', 'Laporan', 'jumlah bulan rekapitulasi', () => { bukaData('laporan'); $('#btnRekap')?.click(); }, true],
  ['Ekspor ke Excel', 'Setelan › Aplikasi', 'unduh xlsx tabel', ['aplikasi', 'btnCsv'], true],
  ['Istilah', 'Belajar', 'kamus arti interpolasi fraksi density muai', () => { S.panduanTab = 'istilah'; go('panduan'); }],
  ['Panduan', 'Belajar', 'cara pakai contoh laporan', () => { S.panduanTab = 'panduan'; go('panduan'); }],
  ['Latihan', 'Belajar', 'kuis soal belajar', () => { S.panduanTab = 'latihan'; go('panduan'); }],
  ['PIN', 'Setelan › Akun', 'ganti lupa kunci sidik jari laporan ba', ['akun', 'btnPin'], true],
  ['Ganti password', 'Setelan › Akun', 'sandi kata kunci', ['akun', 'btnGantiPw']],
  ['Kunci data', 'Setelan › Akun', 'enkripsi server belum dikunci', ['akun', 'btnKunciData']],
  ['Kode pemulihan', 'Setelan › Akun', 'lupa password kunci enkripsi data', ['akun', 'btnKode']],
  ['Perangkat & sesi', 'Setelan › Akun', 'keluar hp lain login', ['akun', 'btnPerangkat']],
  ['Hapus akun', 'Setelan › Akun', 'tutup akun permanen', ['akun', 'btnHapusAkun']],
  ['Tampilan Kalkulator', 'Setelan › Aplikasi', 'polos ringkas lengkap gambar ilustrasi petunjuk sembunyikan', ['aplikasi', 'segTampilan']],
  ['Tema', 'Setelan › Aplikasi', 'gelap terang tampilan warna', ['aplikasi', 'segTheme']],
  ['Bahasa', 'Setelan › Aplikasi', 'language english mandarin', ['aplikasi', 'segBahasa']],
  ['Pembulatan', 'Setelan › Aplikasi', 'desimal bulat tinggi suhu faktor', ['aplikasi', 'segDT']],
  ['Kemudahan', 'Setelan › Aplikasi', 'petunjuk bantuan salin kode', ['aplikasi', 'judulMudah']],
  ['Cadangan Data', 'Setelan › Aplikasi', 'backup pulihkan restore', ['aplikasi', 'btnBackup'], true],
  ['Terima Data', 'Laporan › Data Master', 'kode kiriman bagikan rekan impor', () => bukaTerima(), true],
  ['Pasang Aplikasi', 'Setelan › Aplikasi', 'install unduh layar utama offline', ['aplikasi', 'kartuPasang']],
  ['Bagikan SMARTS', 'Setelan › Info', 'share sebar kirim teman rekan whatsapp telegram qr tautan link aplikasi', () => bukaBagikan()],
  ['Masukan & Lapor Bug', 'Setelan › Info', 'saran kritik masalah kontak', ['info', 'btnMasukan']],
  ['Riwayat Pembaruan', 'Setelan › Info', 'versi baru update', ['info', 'btnRiwayat']],
  ['Peraturan Rujukan', 'Setelan › Info', 'per pmk hukum dasar', ['info', 'btnPeraturan']],
];
const bukaData = (tab, bagian) => { S.dataTab = tab; if (bagian) S.masterTab = bagian; go('data'); };
/** Kotak cari di atas Setelan: nama menu di seluruh aplikasi, juga dalam bahasa yang sedang dipakai. */
function pasangCari() {
  const inp = $('#cariSetelan');
  const hasil = $('#hasilSetelan');
  inp.oninput = () => {
    S.qSetelan = inp.value;
    const kata = inp.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const cocok = kata.length ? TUJUAN.filter(([n, l, k, tuju, peg]) => !(peg && umum()) && (!Array.isArray(tuju) || $(`#${tuju[1]}`))
      && kata.every((x) => `${n} ${l} ${k} ${tr(n)}`.toLowerCase().includes(x))).slice(0, 6) : [];
    hasil.innerHTML = !kata.length ? '' : cocok.length ? `<div class="card cari-hasil">${cocok.map((t) =>
      `<button type="button" class="pd-link" data-i="${TUJUAN.indexOf(t)}"><span><b>${esc(t[0])}</b><small>${t[1]}</small></span>${I.chevron}</button>`).join('')}</div>`
      : '<p class="j-0-4-12 small muted">Tidak ditemukan. Coba kata lain.</p>';
  };
  if (S.qSetelan) { inp.value = S.qSetelan; inp.oninput(); } // digambar ulang oleh sinkronisasi saat sedang mencari
  hasil.onclick = (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    const tuju = TUJUAN[+b.dataset.i][3];
    if (typeof tuju === 'function') { S.qSetelan = ''; tuju(); return; }
    inp.value = ''; S.qSetelan = ''; hasil.innerHTML = '';
    if (S.setelanTab !== tuju[0]) $(`#segSetelan [data-g=${tuju[0]}]`).click();
    sorotTujuan(tuju[1]);
  };
}
function sorotTujuan(id) {
  const el = $(`#${id}`);
  if (!el) return; // mis. akun Google tanpa password
  el.scrollIntoView({ block: 'center' });
  (el.matches('button') ? el : $('button', el))?.focus({ preventScroll: true });
  el.classList.add('sorot-cari');
  setTimeout(() => el.classList.remove('sorot-cari'), 1800);
}
/** Dari keterangan di layar lain (muat.js `ke`, atau atribut data-tuju): buka menunya, lalu sorot tombolnya. */
export async function menuju(nama) {
  const tuju = TUJUAN.find(([n]) => n === nama)[3];
  if (typeof tuju === 'function') { tuju(); return; }
  S.setelanTab = tuju[0];
  S.qSetelan = '';
  await go('setelan');
  if (S.tab === 'setelan') sorotTujuan(tuju[1]);
}

/** Satu baris yang bisa diketuk di kartu Setelan: ikon, label, panah. */
const barisSet = (id, ikon, label) => `<button type="button" class="baris-tombol" id="${id}"><i>${I[ikon]}</i><span>${label}</span>${I.chevron}</button>`;

/** Tahun hak cipta di Info: "2026", lalu "2026–2027" dan seterusnya mengikuti tahun di perangkat. */
const tahunHakCipta = (kini = new Date().getFullYear()) => (kini > 2026 ? `2026–${kini}` : '2026');

export function renderSetelan() {
  const sedangCari = document.activeElement?.id === 'cariSetelan';
  setTopbar('Setelan', `Versi ${APP_VERSION} `);
  const st = S.settings;
  const kunci = sync.infoKunci();
  S.setelanTab ||= 'akun';
  const p = profil();
  const k = kantorProfil();
  const standalone = isStandalone();
  const grup = S.setelanTab || 'akun';
  const kp = umum() ? ' hidden' : ''; // bagian khusus pegawai
  // belum terpasang: kartunya paling atas agar mudah ditemukan setelah ajakan di Kalkulator ditutup
  const kartuPasang = `<div class="card" id="kartuPasang">
      <div class="card-title"><h2>${standalone ? 'Aplikasi Offline' : 'Pasang Aplikasi'}</h2></div>
      ${standalone ? '<div class="j-0 alert ok">Aplikasi sudah terpasang dan dapat dipakai tanpa internet.</div>' : htmlInstall(true)}
      <p class="j-10-2-0 tiny muted" id="swStatus"></p>
    </div>`;
  main().innerHTML = `
    <input class="input search cari-setelan" id="cariSetelan" type="search" data-sorot="#hasilSetelan" placeholder="Cari menu atau setelan…" aria-label="Cari menu atau setelan…">
    <div id="hasilSetelan" role="status"></div>
    <div class="seg set-tab" id="segSetelan" role="tablist" aria-label="Bagian setelan">
      ${[['akun', 'Akun'], ['aplikasi', 'Aplikasi'], ['info', 'Info']]
        .map(([v, l]) => `<button type="button" role="tab" data-g="${v}" aria-selected="${grup === v}" class="${grup === v ? 'active' : ''}">${l}</button>`)
        .join('')}
    </div>

    <div class="set-grup${grup === 'akun' ? '' : ' hidden'}" data-grup="akun">
    ${htmlProfil(p, k)}

    ${sync.aktif() && !S.coba ? `<div class="card">
      <div class="card-title"><h2>Akun &amp; Sinkronisasi</h2>${S.akun?.email ? '<span id="syncStatus" class="sync-st" role="status"></span>' : ''}</div>
      ${S.akun?.email ? `${profil() && milikAkun(profil()) || umum() ? '' : `<dl class="kv-mini"><dt>Email</dt><dd>${esc(S.akun.email)}</dd></dl>`}
        <p id="syncRinci" class="small muted sync-rinci hidden"></p>
        ${kunci.aktif ? `<p class="set-terkunci">${I.gembok}<span>Data kerja di server terkunci dengan password Anda.</span></p>` : ''}
        <div class="baris-set">
          ${umum() && !sync.punyaPassword() ? '' : barisSet('btnGantiPw', 'kunci', 'Ganti password')}
          ${!kunci.aktif && sync.bisaDikunci() ? barisSet('btnKunciData', 'perisai', 'Kunci data <em class="belum">Belum dikunci</em>') : ''}
          ${kunci.aktif ? barisSet('btnKode', 'perisai', `Kode pemulihan${kunci.kodeTersimpan ? '' : ' <em class="belum">Belum disimpan</em>'}`) : ''}
          ${barisSet('btnPerangkat', 'phone', 'Perangkat &amp; sesi')}
          ${umum() ? '' : htmlNotif()}
        </div>`
        : '<p class="j-0 small muted">Belum tersambung ke server. Sinkronisasi berjalan setelah aplikasi dibuka saat online.</p>'}
    </div>` : ''}

    <div class="card${kp}">
      <div class="card-title"><h2>PIN</h2></div>
      <p class="j-0-0-10 small muted">${S.pinBa
        ? 'Diminta saat membuat, mengubah, dan menghapus laporan BA. Mencetak tidak perlu PIN.'
        : 'Belum dibuat. PIN akan diminta saat membuat, mengubah, dan menghapus laporan BA. Mencetak tidak perlu PIN.'}</p>
      <div class="baris-set">
        ${barisSet('btnPin', 'gembok', S.pinBa ? 'Ganti PIN' : 'Buat PIN')}
        ${S.pinBa && S.akun?.email ? barisSet('btnLupaPin', 'help', 'Lupa PIN?') : ''}
        ${S.pinBa && S.bioBisa ? saklar('swBio', 'sidik', `Buka dengan ${biometrik.namaCara()}`, 'Pengganti PIN di perangkat ini. PIN tetap bisa dipakai.', S.bio) : ''}
        ${sync.aktif() ? `<div class="saklar tegak"><i>${I.jam}</i><span
          class="sk-isi"><b>Kunci otomatis</b><small>PIN diminta lagi bila aplikasi ditinggalkan selama ini. Berlaku di perangkat ini saja.</small></span>
        <div class="seg" id="segKunci" role="group" aria-label="Kunci otomatis">${[[0, 'Mati'], [1, '1 mnt'], [5, '5 mnt'], [15, '15 mnt']]
          .map(([v, l]) => `<button data-v="${v}" class="${(st.kunciApp || 0) === v ? 'active' : ''}">${l}</button>`)
          .join('')}</div></div>` : ''}
      </div>
    </div>

    ${sync.aktif() && S.akun?.email ? `<button class="btn secondary block" id="btnKeluar">${I.keluar} Keluar dari akun</button>
    <div class="card zona-hapus"><button type="button" class="baris-hapus"
      id="btnHapusAkun"><i>${I.trash}</i><span><b>Hapus akun</b><small>Akun dan semua datanya hilang permanen</small></span>${I.chevron}</button></div>` : ''}
    </div>

    <div class="set-grup${grup === 'aplikasi' ? '' : ' hidden'}" data-grup="aplikasi">
    ${standalone ? '' : kartuPasang}
    <div class="card">
      <div class="card-title"><h2>Tampilan</h2></div>
      <div class="field"><span class="label">Tampilan Kalkulator</span>
      <div class="seg" id="segTampilan">${PILIHAN_TAMPILAN().map(([v, l]) => `<button data-v="${v}" class="${tampilanKalk() === v ? 'active' : ''}">${l}</button>`).join('')}</div>
      <span class="hint">${KET_TAMPILAN}</span></div>
      <div class="field"><span class="label">Tema</span>
      <div class="seg" id="segTheme">
        ${[['auto', 'Otomatis'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, l]) => `<button data-v="${v}" class="${st.theme === v ? 'active' : ''}">${l}</button>`).join('')}
      </div></div>
      <div class="j-a12 field"><label>Bahasa</label>
        ${htmlPilihBahasa()}</div>
      <p class="j-8-2-0 tiny muted">Hanya mengubah tampilan aplikasi. PDF tetap berbahasa Indonesia dengan susunan yang merujuk pada peraturan, dan angka tetap ditulis 1.234,56.</p>
    </div>

    <div class="card${kp}">
      <div class="card-title" id="judulMudah"><h2>Kemudahan</h2></div>
      <div class="baris-set rapat">
        ${saklar('swPemandu', 'jalan', 'Petunjuk setelah menyimpan', 'Saran langkah berikutnya muncul setiap sounding disimpan.', st.pemandu)}
        ${saklar('swSalinKode', 'copy', 'Ketuk kode cek untuk menyalin', 'Berlaku di semua kartu di menu Laporan.', st.salinKode)}
        ${saklar('swJumlah', 'angka', 'Jumlah data di tab', 'Contoh: Sounding (12). Bila mati, hanya nama tabnya.', st.tampilJumlah)}
      </div>
    </div>

    <div class="card">
      <div class="card-title"><h2>Pembulatan</h2></div>
      <div class="field"><label>Tinggi cairan rata-rata</label>
        <div class="seg" id="segDT"><button data-v="0" class="${st.opts.desTinggi === 0 ? 'active' : ''}">1 mm <small
          class="dasar api">API MPMS 3.1A</small></button><button data-v="1"
          class="${st.opts.desTinggi === 1 ? 'active' : ''}">0,1 mm <small class="dasar">Non-API</small></button></div></div>
      <div class="j-a12 field"><label>Suhu cairan rata-rata</label>
        <div class="seg" id="segDS"><button data-v="1" class="${st.opts.desSuhu === 1 ? 'active' : ''}">0,1 °C <small
          class="dasar api">API MPMS 7</small></button><button data-v="0"
          class="${st.opts.desSuhu === 0 ? 'active' : ''}">1 °C <small class="dasar">Non-API</small></button></div></div>
      <div class="j-a12 field"><label>Faktor koreksi tangki</label>
        <div class="seg" id="segDF"><button data-v="5" class="${st.opts.desFaktor === 5 ? 'active' : ''}">5 desimal <small
          class="dasar api">API MPMS 12.1.1</small></button><button data-v="-1"
          class="${st.opts.desFaktor == null ? 'active' : ''}">Tidak dibulatkan <small class="dasar">Non-API</small></button></div></div>
      <details class="j-a12 help"><summary>Rujukan tiap pilihan</summary>
        <ul>
          <li><b>1 mm</b>: API MPMS 3.1A, tiga bacaan dalam rentang 3 mm dirata-rata ke 1 mm terdekat.</li>
          <li><b>0,1 °C</b>: mengikuti resolusi termometer elektronik pada API MPMS 7 (0,1 °C atau lebih halus).</li>
          <li><b>5 desimal</b>: faktor koreksi dinding tangki (CTSh) pada API MPMS 12.1.1.</li>
          <li><b>Non-API</b> (0,1 mm, 1 °C, tidak dibulatkan): belum ditemukan rujukannya di API MPMS. Pilih hanya bila kantor atau kontrak memintanya.</li>
        </ul></details>
      <details class="j-a4 help"><summary>Contoh pembulatan tahap demi tahap</summary><div id="isiContohBulat">${htmlContohBulat(st.opts)}</div></details>
      <details class="j-a4 help"><summary>Aturan pembulatan bawaan</summary><ul class="aturan-bulat">
        <li>Tinggi 1 mm dan suhu 0,1 °C.</li>
        <li>Faktor koreksi tangki 5 desimal (CTSh, API MPMS 12.1.1).</li>
        <li>Volume L, KL, dan massa MT 3 desimal. KGM bilangan bulat.</li>
        <li>Setiap tahap dibulatkan satu kali, angka 5 ke atas naik.</li></ul></details>
      <p class="j-8-2-0 tiny muted">Perubahan hanya berlaku untuk perhitungan baru.</p>
    </div>

    <div class="card${kp}">
      <div class="card-title"><h2>Format Laporan</h2></div>
      <div class="baris-set rapat">
        ${saklar('swJenis', 'kotak', 'Jenis Barang di BA Pemeriksaan Fisik', 'Merujuk PER-11/BC/2023: hasil pemeriksaan meliputi jumlah dan identifikasi barang.', st.jenisBarangDiBa)}
      </div>
    </div>

    ${standalone ? kartuPasang : ''}

    <div class="card${kp}">
      <div class="card-title"><h2>Cadangan Data</h2></div>
      <p class="j-0-0-10 small muted">${S.akun?.email
        ? 'Data sudah tersimpan di cloud akun Anda. Cadangan berguna sebagai salinan tambahan.'
        : 'Data hanya tersimpan di perangkat ini. Buat cadangan secara berkala, atau untuk memindahkan data ke HP lain.'}</p>
      <details class="j-0-0-10 catatan"><summary>Isi cadangan</summary><p>Sounding, draft survey, laporan BA, data master, setelan, isian yang belum disimpan, centang Persiapan Lapangan, dan nilai Latihan. PIN tidak ikut demi keamanan. Bila ada bacaan Draft Video, angkanya ikut, dan Excel serta videonya bisa dipilih saat mencadangkan.</p></details>
      <div class="grid g2">
        <button class="btn secondary" id="btnBackup">${I.download} Cadangkan</button>
        <label class="btn ghost" for="fileRestore">${I.upload} Pulihkan</label>
      </div>
      <input type="file" id="fileRestore" accept="application/json,.json,application/zip,.zip" class="hidden">
      <button class="j-a10 btn ghost block" id="btnCsv">${I.table} Ekspor ke Excel</button>
      <p class="j-6-2-0 tiny muted">Sounding, Laporan BA, atau rincian tangkinya, menurut tanggal yang Anda pilih.</p>
      ${S.akun?.email ? '<p class="j-10-2-0 tiny muted">Saat login, data tersimpan di cloud. Untuk menghapus data dari perangkat ini, gunakan <b>Keluar dari akun</b>.</p>'
        : `<button class="j-a10 btn danger-ghost block" id="btnWipe">${I.trash} Hapus Semua Data</button>`}
    </div>

    </div>

    <div class="set-grup${grup === 'info' ? '' : ' hidden'}" data-grup="info">
    <div class="card tentang">
      <img src="icons/logo.svg" alt="" class="tentang-logo">
      <div class="tentang-nama">SMARTS</div>
      <p class="tentang-sub">Sounding, Measurement And<br>Reporting for Tanks &amp; Ships</p>
      <div class="tentang-baris"><span class="tentang-versi">Versi ${APP_VERSION}</span><button type="button" id="btnCekUpdate">${I.reset} <span>Periksa Pembaruan</span></button></div>
      <p class="tiny muted" id="updStatus" role="status"></p>
      <p class="tentang-ket">Alat bantu hitung sounding dan draft survey barang curah, sekaligus penyusun laporan dan berita acaranya.</p>
      <div class="tentang-oleh"><span>Dikembangkan oleh</span><b data-tetap>Oki Matra Prakasa</b><b data-tetap>Felicitas Lady Faustina Dewi</b><small data-tetap>© ${tahunHakCipta()}</small></div>
    </div>

    ${htmlCekKeaslian('Ketik kode di samping QR pada laporan atau berita acara')}
    <button class="card pd-link" id="btnPeraturan"><i class="ik k-dokumen">${I.book}</i><span><b>Peraturan Rujukan</b><br><span
      class="small muted">Naskah yang bisa diunduh, beserta statusnya</span></span>${I.chevron}</button>
    <button class="card pd-link" id="btnMasukan"><i class="ik k-barang">${I.pesan}</i><span><b>Masukan &amp; Lapor Bug</b><br><span
      class="small muted">Kirim saran, pertanyaan, atau laporan masalah ke pengembang</span></span>${I.chevron}</button>
    <button class="card pd-link" id="btnBagikan"><i class="ik k-sounding">${I.share}</i><span><b>Bagikan SMARTS</b><br><span
      class="small muted">Kirim ke rekan lewat WhatsApp, Telegram, QR, atau aplikasi lain</span></span>${I.chevron}</button>
    <button class="card pd-link" id="btnRiwayat"><i class="ik k-alat">${I.riwayat}</i><span><b>Riwayat Pembaruan</b><br><span
      class="small muted">Apa saja yang baru dan diperbaiki di setiap versi</span></span>${I.chevron}</button>

    <section class="legal" aria-label="Ketentuan dan disclaimer">
      ${[['Disclaimer', htmlDisclaimer()], ['Ketentuan Penggunaan', htmlKetentuan()], ['Kebijakan Privasi', htmlPrivasi()]]
    .map(([j, h]) => `<details class="acc"><summary>${j}</summary><div class="acc-body">${h}</div></details>`).join('')}
    </section>
    <p class="set-kaki j-12-2-0 rata-tengah small"><a href="privasi.html" class="tautan-lega">Versi web: Kebijakan Privasi dan cara hapus akun</a></p>
    </div>`;

  $('#segSetelan').onclick = (e) => {
    const b = e.target.closest('button[data-g]');
    if (!b) return;
    if (b.dataset.g === S.setelanTab) return;
    S.setelanTab = b.dataset.g;
    const arah = pilihSeg($('#segSetelan'), b);
    $$('.set-grup').forEach((g) => g.classList.toggle('hidden', g.dataset.grup !== S.setelanTab));
    window.scrollTo({ top: 0, behavior: 'instant' });
    animasiMasuk($('.set-grup:not(.hidden)'), arah);
  };
  pasangCari();
  if (sedangCari) $('#cariSetelan').focus({ preventScroll: true });
  $('#btnBagikan').onclick = () => bukaBagikan();
  $('#btnMasukan').onclick = () => bukaMasukan();
  $('#btnRiwayat').onclick = () => bukaRiwayat();
  $('#btnHapusAkun')?.addEventListener('click', () => formHapusAkun());
  $('#btnTambahProfil')?.addEventListener('click', () => formMaster('pegawai', null, () => renderSetelan()));
  $('#btnEditProfil')?.addEventListener('click', () => formMaster('pegawai', p, () => renderSetelan()));
  // izin: ditanya dulu (mis. PIN); bila ditolak atau ditutup, pilihannya tidak bergeser
  const segVal = (id, fn, izin) => {
    const seg = $(id);
    seg.onclick = async (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b || (izin && !(await izin(b.dataset.v))) || !seg.isConnected) return;
      pilihSeg(seg, b);
      await fn(b.dataset.v);
      aturPil();
    };
  };
  segVal('#segDT', async (v) => { await saveSettings({ opts: { ...S.settings.opts, desTinggi: +v } }); $('#isiContohBulat').innerHTML = htmlContohBulat(S.settings.opts); });
  segVal('#segDS', async (v) => { await saveSettings({ opts: { ...S.settings.opts, desSuhu: +v } }); $('#isiContohBulat').innerHTML = htmlContohBulat(S.settings.opts); });
  segVal('#segDF', async (v) => { await saveSettings({ opts: { ...S.settings.opts, desFaktor: +v < 0 ? null : +v } }); $('#isiContohBulat').innerHTML = htmlContohBulat(S.settings.opts); });
  segVal('#segTampilan', aturTampilan);
  segVal('#segTheme', async (v) => { await saveSettings({ theme: v }); await transisi(applyTheme, { gaya: 'tema', asal: $(`#segTheme [data-v="${v}"]`) }); });
  segVal('#segBahasa', gantiBahasa);
  pramuatBahasa($('#segBahasa'));
  pasangCekUpdate();
  $('#swJenis').onchange = (e) => saveSettings({ jenisBarangDiBa: e.target.checked });
  $('#swPemandu').onchange = (e) => saveSettings({ pemandu: e.target.checked });
  $('#swSalinKode').onchange = (e) => saveSettings({ salinKode: e.target.checked });
  $('#swJumlah').onchange = (e) => saveSettings({ tampilJumlah: e.target.checked });
  $('#btnPeraturan').onclick = () => sheet({ title: 'Peraturan Rujukan', body: htmlPeraturan(), foot: '<button class="btn" data-close>Tutup</button>', onMount: (el) => pasangPeraturan(el) });
  pasangHandlerInstall(main(), () => renderSetelan());
  navigator.serviceWorker?.getRegistration().then((r) => {
    const el = $('#swStatus');
    if (el) el.textContent = r?.active ? '✓ Siap dipakai offline (file aplikasi sudah tersimpan di perangkat).' : 'Mode offline aktif setelah aplikasi dibuka melalui HTTPS.';
  });

  $('#btnBackup').onclick = () => unduhCadangan();
  $('#fileRestore').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const cad = await bacaCadangan(file);
      if (!cad) { e.target.value = ''; return; }
      const { json } = cad;
      const cara = await tanyaPulihkan(cad);
      if (!cara) { e.target.value = ''; return; }
      const replace = cara === 'ganti';
      const n = await db.importAll(json, { replace });
      await pulihkanTambahan(json, replace);
      const bv = await pulihkanBacaan(json, cad.zip, replace, cad.sandi);
      if (replace) S.settings = { ...DEFAULT_SETTINGS, ...(await db.kvGet('settings')) };
      await loadAll();
      applyTheme();
      renderSetelan();
      tanyaIdentitas();
      kabarPulih(n, bv);
    } catch (err) { toast(err.message || 'File tidak valid', 'err'); }
    e.target.value = '';
  };
  $('#btnCsv').onclick = () => bukaEkspor();
  const aturPin = async (mode) => { if (await formPin(mode)) renderSetelan(); };
  $('#btnPin').onclick = () => aturPin(S.pinBa ? 'ganti' : 'buat');
  $('#btnLupaPin')?.addEventListener('click', () => aturPin('lupa'));
  if ($('#segKunci')) {
    segVal('#segKunci', (v) => saveSettings({ kunciApp: +v }),
      async (v) => +v !== (S.settings.kunciApp || 0) && !!(await mintaPin('mengubah kunci aplikasi')));
  }
  $('#swBio')?.addEventListener('change', (e) => aturBiometrik(e.target));
  $('#btnGantiPw')?.addEventListener('click', () => formGantiPassword());
  $('#btnKunciData')?.addEventListener('click', () => fitur('kunci').then((m) => m.formKunciLama()));
  $('#btnKode')?.addEventListener('click', () => fitur('kunci').then((m) => m.formKodeBaru()));
  $('#btnPerangkat')?.addEventListener('click', () => formPerangkat());
  $('#btnKeluar')?.addEventListener('click', () => keluarAkun({ bisaBuka: true }));
  $('#btnNotif')?.addEventListener('click', async () => { await aktifkanNotif(); renderSetelan(); });
  $('#swNotif')?.addEventListener('change', async (e) => {
    if (e.target.checked) { await db.kvDel(KV_NOTIF_MATI); S.notifMati = false; await daftarkanCekBerkala(); toast('Notifikasi pengingat aktif', 'ok'); }
    else { await db.kvSet(KV_NOTIF_MATI, true); S.notifMati = true; await hentikanCekBerkala(); toast('Notifikasi pengingat dimatikan'); }
  });
  updateStatusSinkron();
  if (!$('#btnWipe')) return;
  $('#btnWipe').onclick = async () => {
    if (!(await confirmBox('Hapus semua data dari perangkat ini?', { ok: 'Hapus Semua', danger: true, title: 'Hapus Semua Data', ikon: I.trash, akibat: [
      ['bahaya', 'Sounding, draft survey, laporan, Data Master, dan setelan <b>HILANG</b> dan tidak bisa dikembalikan'],
      ['info', 'Buat cadangan dulu bila datanya masih diperlukan'],
    ] }))) return;
    for (const s of STORES) await db.clear(s);
    await db.kvSet('settings', { ...DEFAULT_SETTINGS });
    await db.kvDel('pinBa');
    await db.kvDel(KV_IDENTITAS);
    lupakanSalah();
    localStorage.removeItem(KUNCI_DRAF_SURVEI);
    localStorage.removeItem(CALC_KEY);
    hapusSemuaDraf();
    location.reload();
  };
}

export function formHapusAkun() {
  const email = S.akun.email;
  const pakaiPw = sync.punyaPassword() || !umum(); // akun Umum yang masuk dengan Google dikonfirmasi lewat Google
  sheet({
    title: 'Hapus Akun',
    body: `<div class="j-0-0-12 alert err">${I.warn}<span>Tindakan ini permanen dan tidak dapat dibatalkan.</span></div>
      <section class="hapus-blok hilang"><h3><i aria-hidden="true">${I.trash}</i><span>Yang dihapus</span></h3>
      <ul class="hapus-daftar">
        <li>Akun login</li>
        ${umum() ? '<li>Setelan akun di server</li>' : '<li>Semua data di server: sounding, laporan BA, master data, setelan, dan PIN</li>'}
        <li>Semua data di perangkat ini; perangkat lain otomatis keluar</li>
      </ul></section>
      ${umum() ? '' : `<section class="hapus-blok tetap"><h3><i aria-hidden="true">${I.perisai}</i><span>Yang tetap ada</span></h3>
      <ul class="hapus-daftar">
        <li>Catatan verifikasi QR dokumen yang sudah dicetak, agar keasliannya tetap bisa dicek</li>
        <li>Nomor BA yang sudah terbit di register nomor kantor, beserta email penerbitnya</li>
      </ul></section>
      <button type="button" class="j-a12 btn secondary block" id="haCadangan">${I.download} Unduh Cadangan Data</button>
      <p class="j-6-2-12 tiny muted" id="haCadanganKet" role="status">Salinan sounding, laporan BA, dan Data Master Anda, sebelum dihapus.</p>`}
      <div id="haMsg" role="alert"></div>
      <form id="fHapusAkun" class="grid" novalidate>
        <div class="field"><label for="haEmail">Ketik email akun ini untuk konfirmasi</label>
          <p class="hapus-email" id="haEmailTeks"><span>Email akun ini:</span> <b data-tetap>${esc(email).replace('@', '<wbr>@')}</b></p>
          <input class="input" id="haEmail" type="text" inputmode="email" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="haEmailTeks haCocok">
          <span class="hint" id="haCocok" role="status"></span></div>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        ${pakaiPw ? isianPassword('haPw', 'Password Akun', 'current-password') : '<p class="j-0 small muted">Untuk konfirmasi, Anda akan diminta memilih akun Google yang sama.</p>'}
      </form>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn danger" type="submit" form="fHapusAkun" id="haKirim" disabled>Hapus akun saya</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('haMsg'));
      const btn = q('haKirim');
      const cocok = () => q('haEmail').value.trim().toLowerCase() === email.toLowerCase();
      pasangMata(el);
      q('haCadangan')?.addEventListener('click', async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        try {
          if (await unduhCadangan()) q('haCadanganKet').textContent = 'File cadangan sudah dibuat. Pastikan sudah tersimpan sebelum menghapus akun.';
        } catch (err) { pesan(esc(`Cadangan gagal dibuat: ${err?.message || err}`)); }
        b.disabled = false;
      });
      q('haEmail').addEventListener('input', () => {
        btn.disabled = !cocok();
        q('haCocok').textContent = cocok() ? '✓ Email cocok' : '';
      });
      q('fHapusAkun').onsubmit = async (e) => {
        e.preventDefault();
        if (btn.disabled || !cocok()) return;
        if (!navigator.onLine) { pesan('Menghapus akun butuh internet.'); return; }
        if (pakaiPw && !q('haPw').value) { pesan('Password akun wajib diisi.'); q('haPw').focus(); return; }
        pesan('');
        btn.disabled = true; btn.textContent = 'Memeriksa…';
        try {
          await sync.konfirmasiAkun(q('haPw')?.value, { salah: 'Password akun salah.', coba: 3 });
          if (!umum() && !(await mintaPin('menghapus akun'))) { btn.disabled = false; btn.textContent = 'Hapus akun saya'; return; }
          btn.textContent = 'Menghapus…';
          S.sedangKeluar = true;
          renderMemuat('Menghapus akun…');
          close();
          await sync.hapusAkun();
          await hapusDataLokal();
          await sync.lupakanKunci();
          await db.kvDel(KV_KUNCI_AKUN);
          await db.kvDel('akunUid');
          await db.kvDel(KV_UMUM);
          localStorage.removeItem(KUNCI_WAJIB);
          sessionStorage.setItem('pesanLogin', 'Akun Anda dan seluruh datanya sudah dihapus.');
          location.reload();
        } catch (err) {
          S.sedangKeluar = false;
          if (sync.dibatalkan(err)) { btn.disabled = false; btn.textContent = 'Hapus akun saya'; return; }
          const teks = `Akun belum terhapus: ${sync.pesanGalat(err)}`;
          if (el.isConnected) { pesan(esc(teks)); btn.disabled = false; btn.textContent = 'Hapus akun saya'; } else { toast(teks, 'err'); go('setelan'); }
        }
      };
    },
  });
}
