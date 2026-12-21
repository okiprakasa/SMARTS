// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Dipisah dari app.js agar pembukaan awal lebih ringan.
import { BAHASA, bahasa } from './bahasa.js';
import { STORES, db, periksaCadangan } from './db.js';
import { esc, isNum, nipSpasi, pangkatDari, round, tglPanjang, todayIso } from './util.js';
import * as sync from './sync.js';
import * as biometrik from './biometrik.js';
import { htmlDisclaimer, htmlKetentuan, htmlPrivasi } from './kebijakan.js';
import { aturPil, transisi } from './gerak.js';
import { htmlPeraturan } from './peraturan.js';
import { DEFAULT_SETTINGS } from './seed.js';
import { kodeTampil } from './tautan.js';
import { lupakanSalah } from './pin.js';
import {
  $, $$, APP_VERSION, CALC_KEY, I, JENIS_DOK, KUNCI_PERIKSA, KUNCI_WAJIB, KV_IDENTITAS, KV_NOTIF_MATI, KV_UMUM, LAP_KEY, S, aktifkanNotif, animasiMasuk, applyTheme, bukaMasukan, bukaRiwayat, confirmBox, daftarkanCekBerkala, formMaster, formPin, gantiBahasa, go, hapusDataLokal, hapusSemuaDraf, hentikanCekBerkala, htmlContohBulat, htmlInstall, htmlNotif, inisial, isianPassword, jenisDok, kantorProfil, keluarAkun, labelKantor, loadAll, main, milikAkun, mintaPin, pasangCekUpdate, pasangHandlerInstall, pasangMata, pesanLembar, pilihSeg, pramuatBahasa, profil, pulihkanTambahan, renderMemuat, saveSettings, setTopbar, sheet, tanyaIdentitas, toast, umum, updateStatusSinkron,
} from './app.js';
import { aturBiometrik, formGantiPassword, formPerangkat } from './fitur-akun.js';

export const htmlCekKeaslian = (ket) => `<a class="card pd-link pd-utama" href="lihat.html"><i class="ik">${I.perisai}</i><span><b>Cek Kode Dokumen</b><br><span class="small muted">${ket}</span></span>${I.chevron}</a>`;

export const htmlPilihBahasa = () => `<div class="seg" id="segBahasa" role="group" aria-label="Bahasa">${BAHASA.map(([v, l]) => `<button type="button" data-v="${v}" lang="${v}" class="${bahasa() === v ? 'active' : ''}">${l}</button>`).join('')}</div>`;

// ------------------------------------------------------------------ cadangan
// Selain data utama (db.exportAll): isian yang belum disimpan & kebiasaan di perangkat ini.
// Sengaja TIDAK ikut: PIN (file cadangan bisa dibagikan; PIN 6 angka mudah ditebak dari sidiknya), sidik jari/Face ID
// (terikat perangkat), identitas akun & antrean server (dipulihkan dari akun saat login).
export const kunciLokalCadangan = () => [CALC_KEY, LAP_KEY, KUNCI_PERIKSA, 'installTutup',
  ...Object.keys(localStorage).filter((k) => k.startsWith('drafMaster:') || k.startsWith('latihanTerbaik'))];

export async function buatCadangan() {
  const data = await db.exportAll();
  data.versi = 2;
  data.lokal = {};
  for (const k of kunciLokalCadangan()) { const v = localStorage.getItem(k); if (v !== null) data.lokal[k] = v; }
  data.bahasa = bahasa();
  data.jumlah = Object.fromEntries(Object.entries(data.data).map(([k, v]) => [k, v.length])); // untuk dibaca manusia
  return data;
}

/** Baca file cadangan pilihan pengguna; isinya diperiksa sebelum ada data yang disentuh. */
export async function bacaCadangan(file) {
  let json;
  try { json = JSON.parse(await file.text()); } catch { throw new Error('File tidak bisa dibaca. Pilih file cadangan SMARTS (.json).'); }
  return { json, ...periksaCadangan(json) };
}
/** Tanya cara memulihkan. Resolve 'gabung', 'ganti', atau null bila dibatalkan. */
export function tanyaPulihkan({ json, jumlah }) {
  const tgl = /^\d{4}-\d\d-\d\d/.test(json.dibuat) ? tglPanjang(String(json.dibuat).slice(0, 10)) : '';
  return new Promise((res) => {
    let pilih = null;
    sheet({
      title: 'Pulihkan Cadangan',
      body: `<dl class="profil-info" style="margin:0 0 14px">${[['Dibuat', tgl || '-'], ['Sounding', jumlah.sounding], ['Laporan BA', jumlah.laporan], ['Tangki', jumlah.tangki], ['Perusahaan', jumlah.perusahaan]]
    .map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <p class="small" style="margin:0 0 8px"><b>Gabungkan</b> menambah data yang belum ada. Data yang lebih baru di perangkat ini tidak tertimpa.</p>
        <p class="small" style="margin:0 0 8px"><b>Ganti semua</b> menghapus data di perangkat ini, lalu mengisinya dengan isi cadangan.</p>
        ${S.akun?.email ? '<p class="small muted" style="margin:0">Data di cloud tidak ikut dihapus dan bisa muncul lagi setelah sinkronisasi.</p>' : ''}`,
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
  if (umum()) return `<div class="card profil">
    <div class="profil-kepala">
      <div class="profil-avatar" aria-hidden="true">${esc(inisial(S.akun.email || 'Umum'))}</div>
      <div class="profil-nama"><span class="profil-label">Jenis Akun</span><b>Umum</b><span>Kalkulator, Panduan, dan Latihan</span></div>
    </div>
    ${S.akun?.email ? `<dl class="profil-info"><div><dt>Email</dt><dd class="profil-email">${esc(S.akun.email)}</dd></div></dl>` : ''}
    <p class="tiny muted" style="margin:10px 2px 0">Data sounding, Laporan BA, dan Data Master khusus pegawai yang mendaftar dengan email dinas @kemenkeu.go.id.</p>
  </div>`;
  if (!p) return `<div class="card profil"><p class="muted" style="margin:0 0 10px">Belum ada profil petugas.</p><button class="btn block" id="btnTambahProfil">${I.plus} Isi profil</button></div>`;
  const info = [['NIP', nipSpasi(p.nip)], ['Pangkat', `${pangkatDari(p.gol)} (${p.gol})`], ['Kantor', labelKantor(k)],
    ...(k?.kodeUnit ? [['Kode nomor BA', `${k.kodeUnit}/${new Date().getFullYear()}`]] : []),
    ...(S.akun?.email && milikAkun(p) ? [['Email', S.akun.email]] : [])];
  return `<div class="card profil">
    <div class="profil-kepala">
      <div class="profil-avatar" aria-hidden="true">${esc(inisial(p.nama))}</div>
      <div class="profil-nama"><span class="profil-label">Profil Saya</span><b>${esc(p.nama)}</b><span>${esc(p.jabatan)}</span></div>
      <button class="icon-btn" id="btnEditProfil" aria-label="Ubah data profil" title="Ubah data profil">${I.edit}</button>
    </div>
    <dl class="profil-info">${info.map(([l, v]) => `<div><dt>${l}</dt><dd${l === 'Email' ? ' class="profil-email"' : ''}>${esc(v)}</dd></div>`).join('')}</dl>
    ${milikAkun(p) ? '<p class="tiny muted" style="margin:10px 2px 0">Nama dan NIP terikat ke akun ini. Golongan, jabatan, dan kantor bisa diubah.</p>' : ''}
  </div>`;
}

/** Satu baris yang bisa diketuk di kartu Setelan: ikon, label, panah. */
const barisSet = (id, ikon, label) => `<button type="button" class="baris-tombol" id="${id}"><i>${I[ikon]}</i><span>${label}</span>${I.chevron}</button>`;

export function renderSetelan() {
  setTopbar('Setelan', `Versi ${APP_VERSION} `);
  const st = S.settings;
  S.setelanTab ||= 'akun';
  const p = profil();
  const k = kantorProfil();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const grup = S.setelanTab || 'akun';
  const kp = umum() ? ' hidden' : ''; // bagian khusus pegawai
  // belum terpasang: kartunya paling atas agar mudah ditemukan setelah ajakan di Kalkulator ditutup
  const kartuPasang = `<div class="card" id="kartuPasang">
      <div class="card-title"><h2>${standalone ? 'Aplikasi Offline' : 'Pasang Aplikasi'}</h2></div>
      ${standalone ? '<div class="alert ok" style="margin:0">Aplikasi sudah terpasang dan dapat dipakai tanpa internet.</div>' : htmlInstall(true)}
      <p class="tiny muted" id="swStatus" style="margin:10px 2px 0"></p>
    </div>`;
  main().innerHTML = `
    <div class="seg set-tab" id="segSetelan" role="tablist" aria-label="Bagian setelan">
      ${[['akun', 'Akun'], ['aplikasi', 'Aplikasi'], ['info', 'Info']].map(([v, l]) => `<button type="button" role="tab" data-g="${v}" aria-selected="${grup === v}" class="${grup === v ? 'active' : ''}">${l}</button>`).join('')}
    </div>

    <div class="set-grup${grup === 'akun' ? '' : ' hidden'}" data-grup="akun">
    ${htmlProfil(p, k)}

    <div class="card${kp}">
      <div class="card-title"><h2>PIN Laporan BA</h2></div>
      <p class="small muted" style="margin:0 0 10px">${S.pinBa ? 'Diminta saat membuat, mengubah, dan menghapus laporan BA. Mencetak tidak perlu PIN.' : 'Belum dibuat. PIN akan diminta saat membuat, mengubah, dan menghapus laporan BA. Mencetak tidak perlu PIN.'}</p>
      <div class="baris-set">
        ${barisSet('btnPin', 'gembok', S.pinBa ? 'Ganti PIN' : 'Buat PIN')}
        ${S.pinBa && S.akun?.email ? barisSet('btnLupaPin', 'help', 'Lupa PIN?') : ''}
      </div>
      ${S.pinBa && S.bioBisa ? `<label class="switch" style="margin-top:14px"><span>Buka dengan ${biometrik.namaCara()}</span><input type="checkbox" id="swBio"${S.bio ? ' checked' : ''}><span class="track"></span></label>
      <p class="tiny muted" style="margin:4px 2px 0">Pengganti PIN di perangkat ini, untuk laporan BA dan membuka kunci aplikasi. PIN tetap bisa dipakai.</p>` : ''}
      ${sync.aktif() ? `<div class="field" style="margin-top:14px"><label>Kunci otomatis</label>
        <div class="seg" id="segKunci">${[[0, 'Mati'], [1, '1 mnt'], [5, '5 mnt'], [15, '15 mnt']].map(([v, l]) => `<button data-v="${v}" class="${(st.kunciApp || 0) === v ? 'active' : ''}">${l}</button>`).join('')}</div></div>
      <p class="tiny muted" style="margin:8px 2px 0">PIN diminta lagi bila aplikasi ditinggalkan selama waktu ini. Berlaku di perangkat ini saja.</p>` : ''}
    </div>

    ${sync.aktif() ? `<div class="card">
      <div class="card-title"><h2>Akun &amp; Sinkronisasi</h2>${S.akun?.email ? '<span id="syncStatus" class="sync-st" role="status"></span>' : ''}</div>
      ${S.akun?.email ? `${profil() && milikAkun(profil()) || umum() ? '' : `<dl class="kv-mini"><dt>Email</dt><dd>${esc(S.akun.email)}</dd></dl>`}
        <p id="syncRinci" class="small muted sync-rinci hidden"></p>
        ${umum() ? '' : htmlNotif()}
        <div class="baris-set">
          ${umum() && !sync.punyaPassword() ? '' : barisSet('btnGantiPw', 'kunci', 'Ganti password')}
          ${barisSet('btnPerangkat', 'phone', 'Perangkat &amp; sesi')}
        </div>`
        : '<p class="small muted" style="margin:0">Offline — belum tersambung ke server. Sinkronisasi berjalan setelah aplikasi dibuka saat online.</p>'}
    </div>` : ''}

    ${sync.aktif() && S.akun?.email ? `<button class="btn secondary block" id="btnKeluar">${I.keluar} Keluar dari akun</button>
    <div class="card zona-hapus"><button type="button" class="baris-hapus" id="btnHapusAkun"><i>${I.trash}</i><span><b>Hapus akun</b><small>Akun dan semua datanya hilang permanen</small></span>${I.chevron}</button></div>` : ''}
    </div>

    <div class="set-grup${grup === 'aplikasi' ? '' : ' hidden'}" data-grup="aplikasi">
    ${standalone ? '' : kartuPasang}
    <div class="card">
      <div class="card-title"><h2>Tampilan</h2></div>
      <div class="field"><span class="label">Tema</span>
      <div class="seg" id="segTheme">
        ${[['auto', 'Otomatis'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, l]) => `<button data-v="${v}" class="${st.theme === v ? 'active' : ''}">${l}</button>`).join('')}
      </div></div>
      <div class="field" style="margin-top:12px"><label>Bahasa</label>
        ${htmlPilihBahasa()}</div>
      <p class="tiny muted" style="margin:8px 2px 0">Bahasa hanya mengubah tampilan aplikasi di perangkat ini. Dokumen PDF tetap berbahasa Indonesia sesuai format peraturan, dan angka tetap ditulis gaya Indonesia (1.234,56).</p>
      <label class="switch${kp}" style="margin-top:12px"><span>Petunjuk langkah berikutnya<br><span class="tiny muted">Tampil setelah sounding disimpan. Cocok untuk petugas baru.</span></span>
        <input type="checkbox" id="swPemandu" ${st.pemandu ? 'checked' : ''}><span class="track"></span></label>
      <label class="switch${kp}" style="margin-top:12px"><span>Salin kode cek dengan mengetuknya<br><span class="tiny muted">Ketuk kode cek di kartu sounding atau laporan BA, kodenya langsung tersalin.</span></span>
        <input type="checkbox" id="swSalinKode" ${st.salinKode ? 'checked' : ''}><span class="track"></span></label>
      <label class="switch${kp}" style="margin-top:12px"><span>Tampilkan jumlah data<br><span class="tiny muted">Menampilkan jumlah data di tab Sounding, Laporan BA, dan Data Master.</span></span>
        <input type="checkbox" id="swJumlah" ${st.tampilJumlah ? 'checked' : ''}><span class="track"></span></label>
    </div>

    <div class="card">
      <div class="card-title"><h2>Pembulatan</h2></div>
      <div class="field"><label>Tinggi cairan rata-rata</label>
        <div class="seg" id="segDT"><button data-v="0" class="${st.opts.desTinggi === 0 ? 'active' : ''}">1 mm <small class="dasar api">API MPMS 3.1A</small></button><button data-v="1" class="${st.opts.desTinggi === 1 ? 'active' : ''}">0,1 mm <small class="dasar">Non-API</small></button></div></div>
      <div class="field" style="margin-top:12px"><label>Suhu cairan rata-rata</label>
        <div class="seg" id="segDS"><button data-v="1" class="${st.opts.desSuhu === 1 ? 'active' : ''}">0,1 °C <small class="dasar api">API MPMS 7</small></button><button data-v="0" class="${st.opts.desSuhu === 0 ? 'active' : ''}">1 °C <small class="dasar">Non-API</small></button></div></div>
      <div class="field" style="margin-top:12px"><label>Faktor koreksi tangki</label>
        <div class="seg" id="segDF"><button data-v="5" class="${st.opts.desFaktor === 5 ? 'active' : ''}">5 desimal <small class="dasar api">API MPMS 12.1.1</small></button><button data-v="-1" class="${st.opts.desFaktor == null ? 'active' : ''}">Tidak dibulatkan <small class="dasar">Non-API</small></button></div></div>
      <details class="help" style="margin-top:12px"><summary>Rujukan tiap pilihan</summary>
        <ul>
          <li><b>1 mm</b>: API MPMS 3.1A, tiga bacaan dalam rentang 3 mm dirata-rata ke 1 mm terdekat.</li>
          <li><b>0,1 °C</b>: mengikuti resolusi termometer elektronik pada API MPMS 7 (0,1 °C atau lebih halus).</li>
          <li><b>5 desimal</b>: faktor koreksi dinding tangki (CTSh) pada API MPMS 12.1.1.</li>
          <li><b>Non-API</b> (0,1 mm, 1 °C, tidak dibulatkan): belum ditemukan rujukannya di API MPMS. Pilih hanya bila kantor atau kontrak memintanya.</li>
        </ul></details>
      <details class="help" style="margin-top:4px"><summary>Contoh pembulatan tahap demi tahap</summary><div id="isiContohBulat">${htmlContohBulat(st.opts)}</div></details>
      <p class="tiny muted" style="margin:10px 2px 0">Tinggi dibaca 1 mm dan suhu 0,1 °C. Faktor koreksi tangki 5 desimal (CTSh, API MPMS 12.1.1). Volume liter 3 desimal, volume KL dan massa MT 3 desimal (= 1 liter dan 1 kg), KGM bilangan bulat. Setiap tahap dibulatkan satu kali saja (angka 5 ke atas dibulatkan naik, di bawah 5 dibulatkan turun), lalu nilai yang sudah dibulatkan dipakai di tahap berikutnya. Perubahan hanya berlaku untuk perhitungan baru; sounding yang sudah tersimpan tidak berubah.</p>
    </div>

    <div class="card${kp}">
      <div class="card-title"><h2>Format Laporan</h2></div>
      <label class="switch"><span>Cantumkan <b>Jenis Barang</b> pada BA Pemeriksaan Fisik<br><span class="tiny muted">PER-11/BC/2023: hasil pemeriksaan fisik meliputi jumlah dan identifikasi barang.</span></span>
        <input type="checkbox" id="swJenis" ${st.jenisBarangDiBa ? 'checked' : ''}><span class="track"></span></label>
    </div>

    ${standalone ? kartuPasang : ''}

    <div class="card${kp}">
      <div class="card-title"><h2>Cadangan Data</h2></div>
      <p class="small muted" style="margin:0 0 10px">${S.akun?.email ? 'Data sudah tersimpan di cloud akun Anda. Cadangan berguna sebagai salinan tambahan.' : 'Data hanya tersimpan di perangkat ini. Buat cadangan secara berkala, atau untuk memindahkan data ke HP lain.'}</p>
      <p class="tiny muted" style="margin:0 0 10px">Berisi sounding, laporan BA, data master, setelan, bahasa, isian yang belum disimpan (kalkulator, draf BA & data master), centang Daftar Periksa, dan nilai Latihan. PIN dan sidik jari tidak ikut demi keamanan.</p>
      <div class="grid g2">
        <button class="btn secondary" id="btnBackup">${I.download} Cadangkan</button>
        <label class="btn ghost" for="fileRestore">${I.upload} Pulihkan</label>
      </div>
      <input type="file" id="fileRestore" accept="application/json,.json" class="hidden">
      <button class="btn ghost block" id="btnCsv" style="margin-top:10px">${I.table} Ekspor ke Excel</button>
      <p class="tiny muted" style="margin:6px 2px 0">Satu file .xlsx berisi lembar Sounding, Laporan BA, dan Rincian Tangki BA.</p>
      ${S.akun?.email ? '<p class="tiny muted" style="margin:10px 2px 0">Saat login, data tersimpan di cloud. Untuk menghapus data dari perangkat ini, gunakan <b>Keluar dari akun</b>.</p>'
        : `<button class="btn danger-ghost block" id="btnWipe" style="margin-top:10px">${I.trash} Hapus Semua Data</button>`}
    </div>

    </div>

    <div class="set-grup${grup === 'info' ? '' : ' hidden'}" data-grup="info">
    <div class="card tentang">
      <img src="icons/logo.svg" alt="" class="tentang-logo">
      <div class="tentang-nama">SMARTS</div>
      <p class="tentang-sub">Sounding Mobile Apps Report &amp; Sampling</p>
      <div class="tentang-baris"><span class="tentang-versi">Versi ${APP_VERSION}</span><button type="button" id="btnCekUpdate">${I.reset} <span>Periksa Pembaruan</span></button></div>
      <p class="tiny muted" id="updStatus" role="status"></p>
      <p class="tentang-ket">Alat bantu hitung sounding barang curah dan penyusun Laporan Hitung, BA Pemeriksaan Fisik, serta BA Pengambilan Contoh Barang.</p>
      <div class="tentang-oleh"><span>Dikembangkan oleh</span><b data-tetap>© 2026 Oki Matra Prakasa</b></div>
    </div>

    ${htmlCekKeaslian('Ketik kode di bawah QR Code pada laporan atau berita acara')}
    <button class="card pd-link" id="btnMasukan"><i class="ik k-barang">${I.pesan}</i><span><b>Masukan &amp; Lapor Bug</b><br><span class="small muted">Kirim saran, pertanyaan, atau laporan masalah ke pengembang</span></span>${I.chevron}</button>
    <button class="card pd-link" id="btnRiwayat"><i class="ik k-alat">${I.riwayat}</i><span><b>Riwayat Pembaruan</b><br><span class="small muted">Apa saja yang baru dan diperbaiki di setiap versi</span></span>${I.chevron}</button>

    <button class="card pd-link" id="btnPeraturan"><i class="ik k-dokumen">${I.book}</i><span><b>Peraturan Rujukan</b><br><span class="small muted">Naskah peraturan yang bisa dibuka atau diunduh, beserta statusnya</span></span>${I.chevron}</button>

    <section class="legal" aria-label="Ketentuan dan disclaimer">
      ${[['Disclaimer', htmlDisclaimer()], ['Ketentuan Penggunaan', htmlKetentuan()], ['Kebijakan Privasi', htmlPrivasi()]]
    .map(([j, h]) => `<details class="acc"><summary>${j}</summary><div class="acc-body">${h}</div></details>`).join('')}
    </section>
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
  segVal('#segTheme', async (v) => { await saveSettings({ theme: v }); await transisi(applyTheme, { gaya: 'tema', asal: $(`#segTheme [data-v="${v}"]`) }); });
  segVal('#segBahasa', gantiBahasa);
  pramuatBahasa($('#segBahasa'));
  pasangCekUpdate();
  $('#swJenis').onchange = (e) => saveSettings({ jenisBarangDiBa: e.target.checked });
  $('#swPemandu').onchange = (e) => saveSettings({ pemandu: e.target.checked });
  $('#swSalinKode').onchange = (e) => saveSettings({ salinKode: e.target.checked });
  $('#swJumlah').onchange = (e) => saveSettings({ tampilJumlah: e.target.checked });
  $('#btnPeraturan').onclick = () => sheet({ title: 'Peraturan Rujukan', body: htmlPeraturan(), foot: '<button class="btn" data-close>Tutup</button>' });
  pasangHandlerInstall(main(), () => renderSetelan());
  navigator.serviceWorker?.getRegistration().then((r) => {
    const el = $('#swStatus');
    if (el) el.textContent = r?.active ? '✓ Siap dipakai offline (file aplikasi sudah tersimpan di perangkat).' : 'Mode offline aktif setelah aplikasi dibuka melalui HTTPS.';
  });

  $('#btnBackup').onclick = async () => {
    const data = await buatCadangan();
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const name = `cadangan-smarts-${todayIso()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
      try { await navigator.share({ files: [file], title: 'Cadangan SMARTS' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $('#fileRestore').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const cad = await bacaCadangan(file);
      const { json } = cad;
      const cara = await tanyaPulihkan(cad);
      if (!cara) { e.target.value = ''; return; }
      const replace = cara === 'ganti';
      const n = await db.importAll(json, { replace });
      await pulihkanTambahan(json, replace);
      if (replace) S.settings = { ...DEFAULT_SETTINGS, ...(await db.kvGet('settings')) };
      await loadAll();
      applyTheme();
      renderSetelan();
      tanyaIdentitas();
      toast(n ? `${n} data dipulihkan` : 'Semua data di cadangan sudah ada di perangkat ini', 'ok');
    } catch (err) { toast(err.message || 'File tidak valid', 'err'); }
    e.target.value = '';
  };
  $('#btnCsv').onclick = async () => {
    const { buatXlsx } = await import('./xlsx.js');
    const n = (v) => (isNum(v) ? v : '');
    const w = (iso) => String(iso || '').replace('T', ' ');
    const sounding = {
      nama: 'Sounding',
      kolom: ['Nomor Tangki', 'Perusahaan', 'Waktu', 'Zona', 'Lokasi', 'Metode', 'Tinggi Rata (mm)', 'Suhu Rata (C)', 'Suhu Kalibrasi (C)', 'Tinggi Meja (mm)', 'Koef Muai', 'V Tabel 1 (L)', 'V Tabel 2 (L)', 'V Fraksi (L)', 'Density (MT/KL)', 'Tinggi Terkoreksi (m)', 'V App (L)', 'V Obs (L)', 'Volume (KL)', 'Massa (MT)', 'KGM', 'Petugas', 'NIP', 'Pengguna Jasa', 'Cuaca', 'Catatan Lapangan', 'Kode Cek', 'Jenis Tangki', 'Nama Kapal', 'Isi Tangki', 'Koreksi Trim/List (mm)'],
      baris: S.sounding.map((s) => [s.noTangki, s.perusahaan?.nama, w(s.waktu), s.tz, s.lokasi, s.input.metode,
        n(s.hasil.tinggiRata), n(s.hasil.suhuRata), n(s.input.suhuKalibrasi), n(s.input.tinggiMeja), n(s.input.muai), n(s.input.v1), n(s.input.v2), n(s.hasil.vFraksi), n(s.input.density),
        n(s.hasil.tinggiTerkoreksiM), n(s.hasil.vApp), n(s.hasil.vObs), n(s.hasil.volumeKL), n(s.hasil.massaMT), isNum(s.hasil.massaMT) ? round(s.hasil.massaMT * 1000, 0) : '',
        s.pegawai?.nama, s.pegawai?.nip, s.penggunaJasa?.nama, s.cuaca, s.catatan, s.verifikasi?.kode ? kodeTampil(s.verifikasi.kode) : '',
        s.input.objek === 'kapal' ? 'Kapal' : 'Darat', s.namaKapal, s.isiTangki, s.input.objek === 'kapal' ? n(s.input.koreksiTrim) : '']),
    };
    const ref = (r) => r.pairs[0]?.awal || r.pairs[0]?.akhir || {};
    const laporan = {
      nama: 'Laporan BA',
      kolom: ['Nomor BA-PFP', 'Tanggal BA-PFP', 'Nomor BA-PCB', 'Tanggal BA-PCB', 'Dasar Dokumen', 'Nomor Dokumen', 'Instruksi Pemeriksaan', 'Eksportir', 'NPWP', 'Lokasi', 'Sarana Pengangkut', 'Jenis Barang', 'Bentuk Fisik/Warna/Bau', 'Jumlah Contoh', 'Waktu Pengajuan Contoh', 'Jumlah Tangki', 'Nomor Tangki', 'Jumlah Barang (MT)', 'KGM', 'Petugas 1', 'NIP Petugas 1', 'Petugas 2', 'NIP Petugas 2', 'Saksi 1', 'Saksi 2', 'Tempat BA', 'Kode Cek'],
      baris: S.laporan.map((r) => [r.noBaPfp || 'Menunggu nomor', r.tglBaPfp, r.noBaPcb || 'Menunggu nomor', r.tglBaPcb, JENIS_DOK[jenisDok(r)], r.form3d, r.noInstruksi,
        ref(r).perusahaan?.nama, ref(r).perusahaan?.npwp, ref(r).lokasi, r.sarkut, r.produk, r.bentuk, r.jumlahContoh, `${w(r.waktuAju)}${r.tzAju ? ` ${r.tzAju}` : ''}`,
        r.pairs.length, r.pairs.map((p) => (p.awal || p.akhir)?.noTangki).filter(Boolean).join(', '), n(r.totalMT), isNum(r.totalMT) ? round(r.totalMT * 1000, 0) : '',
        ref(r).pegawai?.nama, ref(r).pegawai?.nip, r.petugas2?.nama, r.petugas2?.nip, ref(r).penggunaJasa?.nama, r.saksi2?.nama, r.lokasiBa, r.verifikasi?.kode ? kodeTampil(r.verifikasi.kode) : '']),
    };
    const rincian = {
      nama: 'Rincian Tangki BA',
      kolom: ['Nomor BA-PFP', 'Tangki ke', 'Nomor Tangki', 'Waktu Sounding Awal', 'Sounding Awal (MT)', 'Waktu Sounding Akhir', 'Sounding Akhir (MT)', 'Hasil Sounding (MT)', 'KGM'],
      baris: S.laporan.flatMap((r) => r.pairs.map((p, i) => [r.noBaPfp || 'Menunggu nomor', i + 1, (p.awal || p.akhir)?.noTangki,
        p.awal ? `${w(p.awal.waktu)} ${p.awal.tz || ''}`.trim() : 'Kosong', p.awal ? n(p.awal.hasil?.massaMT) : 0,
        p.akhir ? `${w(p.akhir.waktu)} ${p.akhir.tz || ''}`.trim() : 'Kosong', p.akhir ? n(p.akhir.hasil?.massaMT) : 0,
        n(p.hasilMT), isNum(p.hasilMT) ? round(p.hasilMT * 1000, 0) : ''])),
    };
    const blob = new Blob([buatXlsx([sounding, laporan, rincian])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `SMARTS ${todayIso()}.xlsx`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  const aturPin = async (mode) => { if (await formPin(mode)) renderSetelan(); };
  $('#btnPin').onclick = () => aturPin(S.pinBa ? 'ganti' : 'buat');
  $('#btnLupaPin')?.addEventListener('click', () => aturPin('lupa'));
  if ($('#segKunci')) {
    segVal('#segKunci', (v) => saveSettings({ kunciApp: +v }),
      async (v) => +v !== (S.settings.kunciApp || 0) && !!(await mintaPin('mengubah kunci aplikasi')));
  }
  $('#swBio')?.addEventListener('change', (e) => aturBiometrik(e.target));
  $('#btnGantiPw')?.addEventListener('click', () => formGantiPassword());
  $('#btnPerangkat')?.addEventListener('click', () => formPerangkat());
  $('#btnKeluar')?.addEventListener('click', () => keluarAkun());
  $('#btnNotif')?.addEventListener('click', async () => { await aktifkanNotif(); renderSetelan(); });
  $('#swNotif')?.addEventListener('change', async (e) => {
    if (e.target.checked) { await db.kvDel(KV_NOTIF_MATI); S.notifMati = false; await daftarkanCekBerkala(); toast('Notifikasi pengingat aktif', 'ok'); }
    else { await db.kvSet(KV_NOTIF_MATI, true); S.notifMati = true; await hentikanCekBerkala(); toast('Notifikasi pengingat dimatikan'); }
  });
  updateStatusSinkron();
  if (!$('#btnWipe')) return;
  $('#btnWipe').onclick = async () => {
    if (!(await confirmBox('Hapus SEMUA data (sounding, laporan, master, setelan) dari perangkat ini? Tindakan ini tidak dapat dibatalkan. Buat cadangan terlebih dahulu bila perlu.', { ok: 'Hapus Semua', danger: true }))) return;
    for (const s of STORES) await db.clear(s);
    await db.kvSet('settings', { ...DEFAULT_SETTINGS });
    await db.kvDel('pinBa');
    await db.kvDel(KV_IDENTITAS);
    lupakanSalah();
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
    body: `<div class="alert err" style="margin:0 0 12px">${I.warn}<span>Tindakan ini permanen dan tidak dapat dibatalkan.</span></div>
      <p class="small" style="margin:0 0 6px"><b>Yang dihapus:</b></p>
      <ul class="small muted hapus-daftar">
        <li>Akun login <b>${esc(email)}</b></li>
        ${umum() ? '<li>Setelan akun di server</li>' : '<li>Semua data di server: sounding, laporan BA, master data, setelan, dan PIN</li>'}
        <li>Semua data di perangkat ini; perangkat lain otomatis keluar</li>
      </ul>
      ${umum() ? '<div style="height:12px"></div>' : `<p class="small" style="margin:10px 0 6px"><b>Yang tetap ada:</b></p>
      <ul class="small muted hapus-daftar">
        <li>Catatan verifikasi QR dokumen yang sudah dicetak, agar keasliannya tetap bisa dicek</li>
        <li>Nomor BA yang sudah terbit di register nomor kantor, beserta email penerbitnya</li>
      </ul>
      <p class="tiny muted" style="margin:8px 2px 12px">Butuh salinan? Batalkan dulu, lalu buat cadangan di Setelan › Aplikasi › Cadangan Data.</p>`}
      <div id="haMsg" role="alert"></div>
      <form id="fHapusAkun" class="grid" novalidate>
        <div class="field"><label for="haEmail">Ketik <b>${esc(email)}</b> untuk konfirmasi</label>
          <input class="input" id="haEmail" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div>
        <input type="email" autocomplete="username" value="${esc(email)}" readonly hidden>
        ${pakaiPw ? isianPassword('haPw', 'Password Akun', 'current-password') : '<p class="small muted" style="margin:0">Untuk konfirmasi, Anda akan diminta memilih akun Google yang sama.</p>'}
      </form>`,
    foot: '<button type="button" class="btn ghost" data-close>Batal</button><button class="btn danger" type="submit" form="fHapusAkun" id="haKirim" disabled>Hapus akun saya</button>',
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('haMsg'));
      const btn = q('haKirim');
      const cocok = () => q('haEmail').value.trim().toLowerCase() === email.toLowerCase();
      pasangMata(el);
      q('haEmail').addEventListener('input', () => { btn.disabled = !cocok(); });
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
