// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Lembar kecil: Persiapan Lapangan (tombol Siapkan), bantuan Kalkulator, rincian data yang belum sinkron, dan petunjuk pasang aplikasi.
import { PERIKSA, PERIKSA_DRAFT } from './bantuan.js';
import { esc, tglPanjang } from './util.js';
import { I } from './ikon.js';
import { $, $$, KUNCI_PERIKSA, laptop, S, umum } from './inti.js';
import { bukaPanduan, fitur } from './muat.js';
import { sheet } from './lembar.js';
import { aturTampilan, PILIHAN_TAMPILAN, tampilanKalk } from './hitung-langkah.js';
import { aktifkanNotif, dataTertunda, sinkronkanSekarang } from './tunda.js';
import { adaDialogPasang, browserLain, diEdge, htmlLangkahPasang, isInApp, mintaPasang, pasangHandlerInstall, tautanChrome } from './pasang.js';

/** jenis: 'draft' untuk draft survey, selain itu sounding. Centangnya disimpan terpisah. */
export function bukaPeriksa(jenis) {
  const isi = jenis === 'draft' ? PERIKSA_DRAFT : PERIKSA;
  const kunci = jenis === 'draft' ? `${KUNCI_PERIKSA}Draft` : KUNCI_PERIKSA;
  let cek = {};
  try { cek = JSON.parse(localStorage.getItem(kunci)) || {}; } catch { /* abaikan */ }
  const total = isi.reduce((n, [, l]) => n + l.length, 0);
  sheet({
    title: 'Persiapan Lapangan',
    body: `<div class="pk-maju" aria-hidden="true"><i id="pkMaju"></i></div><p class="small muted" id="pkJml"
      style="margin:0 0 4px"></p>${isi.map(([judul, list]) => `<h4 class="pk-judul">${judul}</h4>
      ${list.map(([id, teks]) => `<label class="pk"><input type="checkbox" data-pk="${id}" ${cek[id] ? 'checked' : ''}><span>${teks}</span></label>`).join('')}`).join('')}`,
    foot: '<button class="btn ghost" id="pkUlang">Mulai ulang</button><button class="btn" data-close>Tutup</button>',
    onMount: (el) => {
      const tulis = () => {
        cek = Object.fromEntries($$('[data-pk]', el).filter((x) => x.checked).map((x) => [x.dataset.pk, 1]));
        try { localStorage.setItem(kunci, JSON.stringify(cek)); } catch { /* penuh */ }
        $('#pkMaju', el).style.width = `${(Object.keys(cek).length / total) * 100}%`;
        $('#pkJml', el).textContent = `${Object.keys(cek).length} dari ${total} selesai. Centang tersimpan di HP ini dan tidak ikut tercetak.`;
      };
      tulis();
      el.addEventListener('change', tulis);
      $('#pkUlang', el).onclick = () => { $$('[data-pk]', el).forEach((x) => { x.checked = false; }); tulis(); };
    },
  });
}

const ARTI_TAMPILAN = { lengkap: 'Dengan gambar dan petunjuk', ringkas: 'Dengan gambar, tanpa petunjuk', polos: 'Hanya isian dan hasil' };
/**
 * Tombol Tampilan di atas kedua Kalkulator. Pilihan yang sama ada di Setelan › Aplikasi.
 * aksi (dari kalkulatornya): lipat() melipat atau membuka semua langkah, terbuka() = masih ada yang terbuka, contoh() mengisi data contoh (kosong saat mengedit).
 */
export function bukaTampilan(aksi) {
  const buka = aksi?.terbuka();
  const kini = tampilanKalk();
  sheet({
    title: 'Tampilan Kalkulator',
    body: `<div class="pilih-bantuan pilih-tampilan">${PILIHAN_TAMPILAN()
      .map(([k, l]) => `<button type="button" class="cb-baris" data-tampil="${k}"
        aria-pressed="${kini === k}"><i>${kini === k ? I.centang : ''}</i><span class="isi"><b>${l}</b><small>${ARTI_TAMPILAN[k]}</small></span></button>`)
      .join('')}</div>${aksi && !laptop()
      ? `<div class="pilih-bantuan" style="margin-top:12px"><button type="button" class="cb-baris"
        id="tpLipat"><i>${buka ? I.lipat : I.bentang}</i><span class="isi"><b>${buka
          ? 'Lipat semua langkah'
          : 'Buka semua langkah'}</b><small>${buka ? 'Tiap langkah menjadi satu baris ringkas' : 'Semua isian terlihat lagi'}</small></span></button></div>`
      : ''}`,
    onMount: (el, close) => {
      $('#tpLipat', el)?.addEventListener('click', () => { close(); aksi.lipat(); });
      $('.pilih-tampilan', el).onclick = (e) => { const k = e.target.closest('[data-tampil]')?.dataset.tampil; if (k) { close(); aturTampilan(k); } };
    },
  });
}

/** Tombol Bantuan di atas Kalkulator: data contoh, kesalahan yang sering terjadi, atau Panduan. aksi: lihat bukaTampilan. */
export function bukaButuhBantuan(jenis, aksi) {
  const ds = jenis === 'draft';
  const pilihan = [
    aksi?.contoh && ['contoh', I.flask, 'Coba Data Contoh', 'Kalkulator terisi angka contoh, bebas diubah'],
    ['keliru', I.warn, 'Kesalahan yang sering terjadi', ds ? 'Hal kecil yang membuat berat muatan salah' : 'Hal kecil yang membuat hasil salah atau membahayakan petugas'],
    ['panduan', I.book, 'Baca Panduan', ds ? 'Apa itu draft survey, urutan kerja, dan rumusnya' : 'Dasar sounding, rumus, dan cara memakai aplikasi'],
    ['alur', I.peta, 'Alur kerja sampai laporan', 'Urutan dari mengukur sampai laporan jadi'],
  ].filter(Boolean);
  sheet({
    title: 'Butuh bantuan?',
    body: `<div class="pilih-bantuan">${pilihan.map(([k, ik, j, ket]) =>
      `<button type="button" class="cb-baris" data-b="${k}"><i>${ik}</i><span class="isi"><b>${j}</b><small>${ket}</small></span></button>`).join('')}</div>`,
    onMount: (el, close) => {
      $('.pilih-bantuan', el).onclick = (e) => {
        const k = e.target.closest('[data-b]')?.dataset.b;
        if (!k) return;
        close();
        if (k === 'contoh') { aksi.contoh(); return; }
        bukaPanduan(k === 'alur' ? (ds ? 'alur-draft' : 'alur-sounding') : k === 'keliru' ? (ds ? 'dskeliru' : 'keliru') : ds ? 'dsapa' : undefined);
      };
    },
  });
}

export function bukaRincianTunda(judul = 'Data Belum Sinkron') {
  const list = dataTertunda();
  const bisaNotif = 'Notification' in window && Notification.permission === 'default';
  sheet({
    title: judul,
    body: `<p class="small muted" style="margin:0 0 4px">Data aman di perangkat ini, tetapi belum ada di server. Jangan menghapus data browser atau aplikasinya sebelum tersinkron.</p>
      ${list.map((x) => `<div class="list-row"><div><b>${esc(x.label)}</b><div class="tiny muted">${x.nomor
        ? 'Belum mendapat nomor BA'
        : 'Belum terkirim'} · sejak ${esc(new Date(x.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}</div></div></div>`).join('')}
      ${bisaNotif ? '<button class="btn secondary block" id="btnNotifR" style="margin-top:12px">Aktifkan notifikasi pengingat</button>' : ''}`,
    foot: '<button class="btn ghost" data-close>Nanti</button><button class="btn" id="btnSinkronR">Sinkronkan</button>',
    onMount: (el, close) => {
      $('#btnSinkronR', el).onclick = () => { close(); sinkronkanSekarang(); };
      $('#btnNotifR', el)?.addEventListener('click', async (e) => { const b = e.currentTarget; await aktifkanNotif(); b.remove(); });
    },
  });
}

/**
 * Ajakan pindah alamat (aturannya dari js/alamat.js). Data yang belum terkirim diminta disinkronkan dulu sebelum tombol ke alamat baru tampil.
 * masuk = false: belum ada akun yang masuk, jadi tidak ada data yang perlu diamankan.
 */
export function bukaAjakanPindah({ ke, akhir }, masuk) {
  const tunda = masuk && dataTertunda().length > 0;
  sheet({
    title: 'SMARTS Pindah Alamat',
    body: `<div class="lk-hero"><img src="icons/logo.svg" alt=""><div><b data-tetap>${esc(new URL(ke).hostname)}</b><span>Alamat baru SMARTS</span></div></div>
      ${akhir ? `<p>Alamat yang Anda pakai sekarang hanya aktif sampai ${esc(tglPanjang(akhir))}.</p>` : ''}
      ${masuk ? `<ol class="saran-google">
        <li>${tunda ? 'Masih ada data yang belum terkirim ke server. Ketuk Sinkronkan dulu.' : umum() ? (S.draft.length || S.survei.length
          ? 'Survei lama hanya ada di perangkat ini. Cetak dulu bila masih diperlukan.'
          : 'Akun Umum tidak menyimpan data, jadi tidak ada yang perlu dipindahkan.') : 'Data akun Anda sudah terkirim ke server.'}</li>
        <li>Buka alamat baru, lalu masuk dengan akun yang sama.</li>
        ${umum() ? '<li>Pasang aplikasinya, lalu hapus yang lama.</li></ol>' : `<li>Pasang aplikasinya dan aktifkan lagi sidik jari.</li>
        <li>Periksa datanya di sana, baru hapus aplikasi yang lama.</li></ol>
      <button type="button" class="btn secondary block" id="btnCadanganPindah" style="margin-top:14px">${I.download} Unduh cadangan</button>
      <p class="tiny muted" style="margin:8px 0 0">Cadangan dipulihkan di alamat baru lewat Setelan › Aplikasi.</p>`}` : '<p>Silakan masuk atau mendaftar di alamat baru. Akun lama tetap berlaku.</p>'}`,
    foot: `<button class="btn ghost" data-close>Nanti</button>${tunda
      ? '<button class="btn" id="btnSinkronPindah">Sinkronkan</button>'
      : `<a class="btn" id="btnKePindah" href="${esc(ke)}" target="_blank" rel="noopener">Buka alamat baru</a>`}`,
    onMount: (el, close) => {
      $('#btnCadanganPindah', el)?.addEventListener('click', () => fitur('setelan').then((m) => m.unduhCadangan()));
      $('#btnSinkronPindah', el)?.addEventListener('click', async () => { close(); await sinkronkanSekarang(); if (!dataTertunda().length) bukaAjakanPindah({ ke, akhir }, masuk); });
    },
  });
}

let siapLama = null;
/** Hanya bila dialog bawaan browser tidak bisa dibuka. terpasang = aplikasinya sudah ada di perangkat ini. */
export function bukaPetunjukPasang(terpasang = false) {
  const kepala = (ket) => `<div class="lk-hero"><img src="icons/logo.svg" alt=""><div><b>SMARTS</b><span>${ket}</span></div></div>`;
  if (terpasang) {
    sheet({
      title: 'Sudah Terpasang',
      body: kepala('Aplikasi sudah ada di perangkat ini. Buka dari ikon SMARTS di layar utama atau daftar aplikasi.'),
      foot: '<button class="btn block" data-close>Mengerti</button>',
    });
    return;
  }
  sheet({
    title: 'Pasang Aplikasi',
    body: `${kepala(adaDialogPasang() ? 'Browser belum bisa memasang otomatis. Pasang lewat menunya:' : 'Ikuti langkah berikut:')}${htmlLangkahPasang()}`,
    foot: isInApp ? '<button class="btn block" data-inst="salin">Salin alamat aplikasi</button>' : '<button class="btn block" data-mengerti>Mengerti</button>',
    onMount: (el, close) => {
      pasangHandlerInstall(el, () => {});
      const btn = $('[data-mengerti]', el);
      if (!btn) return;
      btn.onclick = close;
      // izin dari browser datang selagi petunjuk terbuka: tombolnya langsung memasang
      const siap = () => {
        if (!S.installEvt || !el.isConnected) return;
        btn.textContent = 'Pasang Sekarang';
        btn.onclick = () => { close(); mintaPasang(); };
      };
      window.removeEventListener('instalsiap', siapLama); // petunjuk yang sudah ditutup tidak ikut menunggu
      siapLama = siap;
      window.addEventListener('instalsiap', siap, { once: true });
      siap();
    },
  });
}

const hero = (judul, ket) => `<div class="lk-hero"><img src="icons/logo.svg" alt=""><div><b>${judul}</b><span>${ket}</span></div></div>`;
const salinTautan = '<button type="button" class="btn ghost block" style="margin-top:12px" data-inst="salin">Salin alamat</button>';

/** Android di luar Chrome: dijelaskan sebelum memasang. Pengguna tetap boleh memasang dari browser yang dipakainya. */
export function bukaBukanChrome(sesudah = () => {}) {
  const nama = browserLain === 'browser ini' ? '' : browserLain;
  sheet({
    title: 'Pasang Aplikasi',
    body: `${hero('Lebih baik lewat Chrome', nama ? `Anda sedang memakai ${nama}.` : 'Anda sedang memakai browser selain Chrome.')}
      <p style="margin:0 0 8px">Di browser selain Chrome, pemasangan bisa gagal atau selesai tanpa kabar.</p>
      <ol class="lk-pasang"><li><span class="lk-no">1</span><div>Ketuk <b>Buka di Chrome</b>.</div></li><li><span class="lk-no">2</span><div>Di Chrome, ketuk <b>Pasang</b>.</div></li></ol>
      <p class="small muted" style="margin:8px 0 0">Chrome tidak terbuka? Salin alamatnya, lalu tempel di Chrome.</p>${salinTautan}`,
    foot: `<button type="button" class="btn ghost" data-inst="buka" data-sini>Pasang di Sini</button><a class="btn" href="${esc(tautanChrome())}">Buka di Chrome</a>`,
    onMount: (el, close) => {
      pasangHandlerInstall(el, () => { close(); sesudah(); });
    },
  });
}

/**
 * Kemajuan pemasangan di Android. Browser tidak memberi tahu persentasenya, jadi bilahnya melambat mendekati ujung dan baru
 * penuh setelah aplikasinya benar-benar ditemukan (`selesai`). `periksaSendiri`: browser tidak kunjung mengabari.
 */
export function bukaKemajuanPasang() {
  const { el, close } = sheet({
    title: 'Memasang Aplikasi',
    body: `<div class="ps" data-ps="jalan"><div class="ps-logo"><img src="icons/logo.svg" alt=""><i aria-hidden="true">${I.centang}</i></div>
      <div role="status"><h3 id="psJudul">SMARTS sedang dipasang</h3><p id="psKet">Biasanya kurang dari satu menit. Jangan tutup browser dulu.</p></div>
      <div class="ps-bilah" role="progressbar" aria-label="Memasang Aplikasi"><i></i></div>
      <ol class="ps-tahap"><li>Disetujui</li><li>Dipasang</li><li>Selesai</li></ol>
      <div id="psLanjut"></div></div>`,
    foot: '<button type="button" class="btn ghost block" id="psTutup" data-close>Sembunyikan</button>',
    // ketukan di luar lembar tidak menutupnya, supaya kabarnya tidak hilang tanpa sengaja
    onMount: (x) => x.addEventListener('click', (e) => { if (e.target === x) e.stopImmediatePropagation(); }, true),
  });
  const ubah = (keadaan, judul, ket) => {
    $('.ps', el).dataset.ps = keadaan;
    $('#psJudul', el).textContent = judul;
    $('#psKet', el).textContent = ket;
    $('#psLanjut', el).innerHTML = '';
  };
  return {
    close,
    terbuka: () => el.isConnected,
    selesai() {
      ubah('selesai', 'SMARTS sudah terpasang', 'Buka dari ikon SMARTS di layar utama atau daftar aplikasi.');
      $('.sheet-head h2', el).textContent = 'Pemasangan Selesai';
      const b = $('#psTutup', el);
      b.textContent = 'Mengerti';
      b.classList.remove('ghost');
    },
    periksaSendiri() {
      const lewatChrome = browserLain || diEdge;
      ubah('periksa', 'Periksa layar utama Anda', 'Browser ini belum mengabari hasilnya. Bila ikon SMARTS sudah ada, pemasangan selesai.');
      $('.sheet-head h2', el).textContent = 'Periksa Pemasangan';
      $('#psTutup', el).textContent = 'Tutup';
      $('#psLanjut', el).innerHTML = `<p class="small muted">${lewatChrome
        ? 'Ikonnya tidak ada? Pasang lewat Chrome.'
        : 'Ikonnya tidak ada? Tunggu sebentar, lalu coba pasang lagi dari Setelan › Aplikasi.'}</p>${lewatChrome
          ? `<a class="btn secondary block" href="${esc(tautanChrome())}">Buka di Chrome</a>`
          : ''}`;
    },
  };
}
