// Dimuat saat dibutuhkan (lihat fitur() di muat.js) agar pembukaan awal lebih ringan.
import { bahasa, tr } from './bahasa.js';
import { esc, tglPanjang } from './util.js';
import * as sync from './sync.js';
import { EMAIL_MASUKAN } from './kebijakan.js';
import { aturPil } from './gerak.js';
import { alamatBagikan, segarkanAlamatBagikan } from './alamat.js';
import { qrEncode } from './qr.js';
import { I } from './ikon.js';
import { $, $$, S } from './inti.js';
import { pesanLembar, saklar, salinTeks, sheet, toast } from './lembar.js';
import { pilihSeg } from './layar.js';
import { cocokCari, kunciSurvei } from './laporan.js';
import { galatTerakhir } from './galat.js';
import { APP_VERSION } from './app.js';
import { isStandalone } from './pasang.js';

// ------------------------------------------------------------------ bagikan aplikasi
const PESAN_BAGIKAN = 'SMARTS: hitung sounding tangki dan draft survey kapal. Gratis dan bisa dipakai offline.';
const ikonApp = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const u = encodeURIComponent;
/** [nama, ikon, tautan dari alamat & pesan]. Aplikasi lain lewat lembar bagikan bawaan HP (navigator.share). */
const TUJUAN_BAGIKAN = [
  [
    'WhatsApp',
    '<path d="M4 20l1.200-4.100A8.300 8.300 0 1 1 8.200 19z"/><path d="M9 8.500c0 3.500 3 6.500 6.500 6.500l.8-1.700-2.100-1.100-1 .9a5 5 0 0 1-2.300-2.300l.9-1-1.100-2.100z"/>',
    (a, p) => `https://wa.me/?text=${u(`${p}\n${a}`)}`,
  ],
  ['Telegram', '<path d="M21 4L3 11.200l5.500 2.100L18 7l-7 7.700 6.200 4.800z"/><path d="M8.500 13.300V19l2.600-3"/>', (a, p) => `https://t.me/share/url?url=${u(a)}&text=${u(p)}`],
  ['Facebook', '<circle cx="12" cy="12" r="9"/><path d="M15 7.500h-1.200A1.800 1.800 0 0 0 12 9.300V21M9.500 12.800h5"/>', (a) => `https://www.facebook.com/sharer/sharer.php?u=${u(a)}`],
  ['X', '<path d="M4.500 4.500h3.700l11.300 15h-3.700zM19 4.500l-6.300 6.700M10.800 13.200L5 19.500"/>', (a, p) => `https://x.com/intent/post?text=${u(p)}&url=${u(a)}`],
  [
    'LINE', '<path d="M12 4c5 0 9 3 9 6.900 0 3.400-4.500 7-9 9.600v-2.800c-5 0-9-2.900-9-6.800S7 4 12 4z"/><path d="M8 9v4h2M13 9v4M16 9v4"/>',
    (a) => `https://social-plugins.line.me/lineit/share?url=${u(a)}`,
  ],
  ['Email', '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="M4.500 7.500l7.500 6 7.500-6"/>', (a, p) => `mailto:?subject=${u('SMARTS')}&body=${u(`${p}\n\n${a}`)}`],
];
/** Kode QR sebagai SVG hitam di atas putih, dengan tepi kosong 4 kotak supaya terbaca kamera juga di tema gelap. */
export function svgQr(teks) {
  const { size, modules } = qrEncode(teks, 'M');
  const d = modules.flatMap((b, y) => b.map((isi, x) => (isi ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
  return `<svg viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${size + 8}v${size + 8}H0z"/><path fill="#000" d="${d}"/></svg>`;
}

/** Bagikan alamat SMARTS: QR untuk orang di dekat, lembar bagikan bawaan HP, pintasan aplikasi, atau salin tautan. */
export function bukaBagikan() {
  let alamat = alamatBagikan();
  const pesan = tr(PESAN_BAGIKAN);
  const bisaShare = typeof navigator.share === 'function';
  sheet({
    title: 'Bagikan SMARTS',
    body: `<div class="bagi-qr" id="bgQr" role="img" aria-label="Kode QR alamat SMARTS"></div>
      <p class="bagi-alamat" id="bgAlamat" data-tetap></p>
      <p class="small muted bagi-ket">Rekan di dekat Anda bisa memindai kode ini dengan kamera HP.</p>
      <div class="grid${bisaShare ? ' g2' : ''}">
        ${bisaShare ? `<button type="button" class="btn" id="bgSemua">${I.share} Bagikan</button>` : ''}
        <button type="button" class="btn${bisaShare ? ' secondary' : ''}" id="bgSalin">${I.copy} Salin tautan</button>
      </div>
      <div class="grid g3 bagi-app">${TUJUAN_BAGIKAN.map(([n, ik]) =>
        `<a class="btn ghost" target="_blank" rel="noopener noreferrer" data-ke="${n}">${ikonApp(ik)}<span data-tetap>${n}</span></a>`).join('')}</div>`,
    onMount: (el) => {
      const q = (id) => $('#' + id, el);
      const tulis = () => {
        q('bgQr').innerHTML = svgQr(alamat);
        q('bgAlamat').textContent = alamat.replace(/^https?:\/\//, '').replace(/\/$/, '');
        for (const [n, , tautan] of TUJUAN_BAGIKAN) $(`[data-ke="${n}"]`, el).href = tautan(alamat, pesan);
      };
      tulis();
      segarkanAlamatBagikan().then((a) => { if (a !== alamat && el.isConnected) { alamat = a; tulis(); } });
      q('bgSemua')?.addEventListener('click', async () => {
        try { await navigator.share({ title: 'SMARTS', text: pesan, url: alamat }); } catch (e) { if (e.name !== 'AbortError') toast('Gagal membagikan', 'err'); }
      });
      q('bgSalin').onclick = async () => {
        if (await salinTeks(alamat)) toast('Tautan disalin', 'ok'); else toast('Teks tidak dapat disalin di browser ini.', 'err');
      };
    },
  });
}

// ------------------------------------------------------------------ riwayat pembaruan
export async function bukaRiwayat() {
  const tgl = (t) => tr(tglPanjang(t));
  // riwayat bertambah panjang setiap rilis, jadi baru dimuat saat dibuka; begitu juga terjemahannya, dan versi yang belum diterjemahkan tampil dalam Bahasa Indonesia
  const { RIWAYAT } = await import('./riwayat.js');
  const b = bahasa();
  let terj = {};
  try {
    if (b === 'en') terj = (await import('./riwayat-en.js')).RIWAYAT_EN;
    else if (b === 'zh') terj = (await import('./riwayat-zh.js')).RIWAYAT_ZH;
  } catch { /* offline & belum tersimpan: tampil Bahasa Indonesia */ }
  const poin = (r) => (terj[r.v]?.length === r.poin.length ? terj[r.v] : r.poin);
  const TERBARU = 5; // versi lama jarang dibaca: baru tampil bila diminta atau dicari
  let semua = false;
  const satu = (r) => `<section class="rw${r === RIWAYAT[0] ? ' baru' : ''}">
        <div class="rw-head"><b>${esc(tr('Versi {0}').replace('{0}', r.v))}</b>${r.v === APP_VERSION
          ? `<span class="badge">${esc(tr('Terpasang'))}</span>`
          : ''}<span class="tiny muted">${esc(tgl(r.tgl))}</span></div>
        <ul>${poin(r).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
  sheet({
    title: 'Riwayat Pembaruan',
    body: `<p class="small muted" style="margin:0 0 10px">Perubahan, fitur baru, dan perbaikan di setiap versi SMARTS, terbaru di atas.</p>
      <input class="input search" id="rwCari" type="search" data-sorot="#rwIsi" data-cara="versi" aria-label="Cari nomor versi atau isi pembaruan" placeholder="Cari nomor versi atau isi pembaruan…">
      <div class="riwayat" id="rwIsi" data-tetap></div>
      <button type="button" class="btn ghost block" id="rwLama" style="margin-top:12px">Tampilkan versi lama</button>`,
    foot: '<button class="btn" data-close>Tutup</button>',
    onMount: (el) => {
      const cari = $('#rwCari', el);
      const tulis = () => {
        // "v3.9" atau "3.9" mencari nomor versi; kata lain mencari isi (bahasa aktif dan Indonesia)
        const q = cari.value.trim().toLowerCase().replace(/^v(?=\d)/, '');
        const versi = /^\d+(\.\d*)*$/.test(q);
        const list = !q ? RIWAYAT.slice(0, semua ? undefined : TERBARU)
          : RIWAYAT.filter((r) => (versi && r.v.startsWith(q)) || (!versi && cocokCari(q, [poin(r), r.poin, tgl(r.tgl), tglPanjang(r.tgl)])));
        $('#rwIsi', el).innerHTML = list.length ? list.map(satu).join('') : `<p class="muted" style="text-align:center;padding:20px">${esc(tr('Tidak ada hasil pencarian.'))}</p>`;
        $('#rwLama', el).classList.toggle('hidden', !!q || semua || RIWAYAT.length <= TERBARU);
      };
      cari.oninput = tulis;
      $('#rwLama', el).onclick = () => { semua = true; tulis(); };
      tulis();
    },
  });
}

// ------------------------------------------------------------------ masukan & lapor bug

export const JENIS_MASUKAN = [['saran', 'Saran'], ['bug', 'Lapor Bug'], ['tanya', 'Pertanyaan']];

export function infoTeknis() {
  return [`Versi SMARTS: ${APP_VERSION}`, `Perangkat: ${sync.namaPerangkat()}`, `Terpasang: ${isStandalone() ? 'ya' : 'tidak (browser)'}`,
    `Layar: ${innerWidth}×${innerHeight}`, `Bahasa: ${bahasa()}`, `Online: ${navigator.onLine ? 'ya' : 'tidak'}`,
    ...galatTerakhir().map((g) => `Galat: ${new Date(g.t).toISOString().slice(0, 16)}Z v${g.v} ${g.j} ${g.l}`)].join('\n');
}

export async function kecilkanFoto(file) {
  let gbr;
  try { gbr = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    gbr = await new Promise((ok, gagal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = gagal; im.src = URL.createObjectURL(file); });
  }
  const w0 = gbr.width; const h0 = gbr.height;
  for (const [maks, mutu] of [[1600, 0.8], [1280, 0.7], [1024, 0.6]]) {
    const k = Math.min(1, maks / Math.max(w0, h0));
    const cv = document.createElement('canvas');
    cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k);
    cv.getContext('2d').drawImage(gbr, 0, 0, cv.width, cv.height);
    const url = cv.toDataURL('image/jpeg', mutu);
    const data = url.slice(url.indexOf(',') + 1);
    if (data.length < 1.3e6 || maks === 1024) return { nama: file.name || 'foto.jpg', data, url };
  }
  return null;
}

export const MAKS_FOTO_MASUKAN = 3;

export function bukaMasukan(awal = 'saran') {
  let jenis = JENIS_MASUKAN.some(([v]) => v === awal) ? awal : 'saran';
  const foto = [];
  const bisaServer = sync.aktif() && !!S.akun?.uid;
  sheet({
    title: 'Masukan & Lapor Bug',
    body: `<div id="mkMsg" role="alert"></div>
      <div class="seg" id="segMasukan" role="group" aria-label="Jenis masukan">${JENIS_MASUKAN.map(([v, l]) =>
        `<button type="button" data-v="${v}" class="${v === jenis ? 'active' : ''}">${l}</button>`).join('')}</div>
      <div class="field" style="margin-top:12px"><label for="mkJudul">Judul singkat</label><input class="input" id="mkJudul" maxlength="120" placeholder="Cth: Tombol simpan tidak bisa diketuk"></div>
      <div class="field" style="margin-top:10px"><label for="mkIsi">Deskripsi</label><textarea class="input" id="mkIsi" rows="6" maxlength="4000"
        placeholder="Ceritakan saran Anda, atau langkah sampai masalah muncul."></textarea></div>
      <div class="field" style="margin-top:10px"><span class="label">Foto atau tangkapan layar <small class="opsional">opsional, maks. 3</small></span>
        <div class="mk-foto" id="mkFoto"></div>
        <label class="btn sm ghost" for="mkFile" id="mkTambahFoto" style="align-self:flex-start">${I.plus} Lampirkan foto</label>
        <input type="file" id="mkFile" accept="image/*" multiple class="hidden"></div>
      ${saklar('mkInfo', 'phone', 'Sertakan info perangkat', 'Versi aplikasi, jenis HP dan browser, ukuran layar, dan catatan galat terakhir. Isi data Anda tidak ikut.', jenis === 'bug', ' lepas')}
      <div class="grid" style="margin-top:14px">
        ${bisaServer ? `<button type="button" class="btn" id="mkKirim">${I.pesan} Kirim</button>` : ''}
        <button type="button" class="btn${bisaServer ? ' ghost' : ''}" id="mkEmail">${I.pesan} Kirim lewat Email</button>
        <button type="button" class="btn ghost sm" id="mkSalin">${I.copy} Salin teks</button>
      </div>
      ${bisaServer ? '<p class="tiny muted" style="margin:10px 2px 0">Balasan dikirim ke email akun Anda.</p>' : ''}
      <details class="catatan"><summary>Tidak bisa mengirim?</summary><p>${bisaServer
        ? '<b>Kirim</b> butuh internet. '
        : ''}<b>Email</b> membuka aplikasi email dengan pesan siap kirim ke ${EMAIL_MASUKAN}; foto dilampirkan sendiri. Bila tetap tidak bisa, salin teksnya lalu kirim lewat aplikasi lain.</p></details>`,
    onMount: (el, close) => {
      const q = (id) => $('#' + id, el);
      const pesan = pesanLembar(q('mkMsg'));
      aturPil();
      if (jenis === 'bug') q('mkIsi').placeholder = 'Langkah sampai masalah muncul, apa yang terjadi, dan apa yang seharusnya terjadi.';
      const tulisFoto = () => {
        q('mkFoto').innerHTML = foto.map((f, i) =>
          `<figure><img src="${f.url}" alt="Foto ${i + 1}"><button type="button" class="mk-hapus" data-hapus="${i}"
            aria-label="Hapus foto ${i + 1}">${I.x}</button></figure>`).join('');
        q('mkTambahFoto').classList.toggle('hidden', foto.length >= MAKS_FOTO_MASUKAN);
      };
      q('mkFoto').onclick = (e) => { const b = e.target.closest('[data-hapus]'); if (b) { foto.splice(+b.dataset.hapus, 1); tulisFoto(); } };
      q('mkFile').onchange = async (e) => {
        const daftar = [...e.target.files].filter((f) => f.type.startsWith('image/'));
        e.target.value = '';
        if (foto.length + daftar.length > MAKS_FOTO_MASUKAN) pesan(`Paling banyak ${MAKS_FOTO_MASUKAN} foto.`);
        for (const f of daftar.slice(0, MAKS_FOTO_MASUKAN - foto.length)) {
          try { const k = await kecilkanFoto(f); if (k) foto.push(k); } catch { pesan('Foto tidak dapat dibaca. Pilih foto lain.'); }
        }
        tulisFoto();
      };
      let infoDipilih = false; // sakelar yang sudah diatur sendiri tidak diubah lagi saat jenis berganti
      q('mkInfo').onchange = () => { infoDipilih = true; };
      q('segMasukan').onclick = (e) => {
        const b = e.target.closest('button[data-v]');
        if (!b) return;
        jenis = b.dataset.v;
        pilihSeg(q('segMasukan'), b);
        if (!infoDipilih) q('mkInfo').checked = jenis === 'bug'; // hanya laporan masalah yang butuh info perangkat
        q('mkIsi').placeholder = jenis === 'bug' ? 'Langkah sampai masalah muncul, apa yang terjadi, dan apa yang seharusnya terjadi.'
          : jenis === 'tanya' ? 'Tulis pertanyaan Anda.' : 'Ceritakan saran Anda, atau langkah sampai masalah muncul.';
      };
      const label = () => JENIS_MASUKAN.find(([v]) => v === jenis)[1];
      const siapkan = () => {
        const judul = q('mkJudul').value.trim();
        const isi = q('mkIsi').value.trim();
        if (!isi) { pesan('Deskripsi wajib diisi.'); q('mkIsi').focus(); return null; }
        pesan('');
        return { judul: `[${label()}] ${judul || isi.split('\n')[0].slice(0, 60)}`, judulAsli: judul, isi, info: q('mkInfo').checked ? infoTeknis() : '' };
      };
      q('mkKirim')?.addEventListener('click', async () => {
        const m = siapkan();
        if (!m) return;
        if (!navigator.onLine) { pesan('Butuh koneksi internet.'); return; }
        const b = q('mkKirim');
        b.disabled = true; b.textContent = tr('Mengirim…');
        try {
          const h = await sync.kirimMasukan({ jenis, judul: m.judulAsli, isi: m.isi, info: m.info, foto: foto.map(({ nama, data }) => ({ nama, data })) });
          close();
          toast(h?.terimaKasih ? 'Terima kasih, masukan sudah terkirim. Tanda terimanya dikirim ke email Anda.' : 'Terima kasih, masukan sudah terkirim ke email pengembang.', 'ok');
        } catch (e) {
          console.warn(e);
          const kode = String(e?.code || '').replace('functions/', '');
          pesan(['resource-exhausted', 'invalid-argument', 'failed-precondition'].includes(kode) && e.message ? e.message
            : 'Belum bisa mengirim langsung. Pakai Kirim lewat Email, lalu lampirkan fotonya di aplikasi email.');
          b.disabled = false; b.innerHTML = `${I.pesan} ${tr('Kirim')}`;
        }
      });
      q('mkEmail').onclick = () => {
        const m = siapkan();
        if (!m) return;
        const badan = `${m.isi}\n\n${foto.length ? `(${foto.length} foto saya lampirkan)\n\n` : ''}${m.info ? `---\n${m.info}\n` : ''}${S.akun?.email ? `Akun: ${S.akun.email}\n` : ''}`;
        if (foto.length) toast('Lampirkan fotonya di aplikasi email sebelum mengirim');
        location.href = `mailto:${EMAIL_MASUKAN}?subject=${encodeURIComponent(`SMARTS ${m.judul}`)}&body=${encodeURIComponent(badan)}`;
      };
      q('mkSalin').onclick = async () => {
        const m = siapkan();
        if (!m) return;
        try {
          await navigator.clipboard.writeText(`Kepada: ${EMAIL_MASUKAN}\n${m.judul}\n\n${m.isi}${m.info ? `\n\n---\n${m.info}` : ''}`);
          toast('Teks disalin', 'ok');
        } catch { pesan('Teks tidak dapat disalin di browser ini.'); }
      };
    },
  });
}

/** Survei kepuasan di bawah daftar Laporan. Jawabannya dikirim lewat jalur Masukan, jadi sampai ke email pengembang. */
export function tawarkanSurvei(wadah) {
  if (!wadah || $('.survei', wadah)) return;
  const el = document.createElement('section');
  el.className = 'card survei';
  el.innerHTML = `<b>Seberapa mudah memakai SMARTS?</b><p class="small muted">Jawaban dan email akun Anda dikirim ke pengembang.</p>
    <div class="survei-pilih">${['Sangat sulit', 'Sulit', 'Biasa', 'Mudah', 'Sangat mudah']
      .map((l, i) => `<button type="button" data-n="${i + 1}"><b data-tetap>${i + 1}</b><span>${l}</span></button>`)
      .join('')}</div>
    <button type="button" class="btn ghost sm" data-nanti style="margin-top:10px">Tidak sekarang</button>`;
  wadah.append(el);
  const selesai = () => { el.remove(); localStorage.setItem(kunciSurvei(), String(Date.now())); };
  el.onclick = async (e) => {
    if (e.target.closest('[data-nanti]')) { selesai(); return; }
    const b = e.target.closest('[data-n]');
    if (!b) return;
    $$('button', el).forEach((x) => { x.disabled = true; });
    try {
      await sync.kirimMasukan({
        jenis: 'saran', judul: `Survei kemudahan: ${b.dataset.n} dari 5`,
        isi: `Nilai kemudahan ${b.dataset.n} dari 5 (${b.querySelector('span').textContent}). Versi ${APP_VERSION}.`, info: '', foto: [],
      });
      selesai();
      toast('Terima kasih atas jawaban Anda', 'ok');
    } catch (err) {
      console.warn(err);
      $$('button', el).forEach((x) => { x.disabled = false; });
      toast('Jawaban belum terkirim. Coba lagi nanti.', 'err');
    }
  };
}
