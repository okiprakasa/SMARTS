// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Pengambilan Contoh: rencana pengambilan dan catatan contoh barang satu tangki.
// Disimpan di rekaman sounding (kolom `contoh`), tidak ikut PDF, QR, dan sidik dokumen. Hitungannya di sampling.js.
import { esc, fmt, isNum, nowLocalIso, waktuPendek } from './util.js';
import { aturPil } from './gerak.js';
import { db } from './db.js';
import { bacaMl, jumlahContohDari, kunciSegel, MAKS_ML, rencanaContoh } from './sampling.js';
import { I } from './ikon.js';
import { $, $$, byId, S, sekali, umum } from './inti.js';
import { cariSounding, loadAll } from './data.js';
import { confirmBox, sheet, toast } from './lembar.js';
import { ambilForm } from './isian.js';
import { renderData } from './laporan.js';

const ribu = (n) => fmt(n, 0);
const MIN_ML = 250;
const WARNA = ['#0353a4', '#1a8f5a', '#c62845'];
const kunciDraf = (id) => `drafContoh:${id}`;
const tinggiCairan = (s) => { const h = s.hasil || {}; return [h.tinggiTerkoreksiMm, h.tinggiTerkoreksiM * 1000, h.tinggiRata].find((x) => isNum(x) && x > 0) || 0; };
/** Isian awal: minyak bumi (memakai VCF) masuk huruf C, selain itu dianggap minyak nabati/hewani. */
const isianAwal = (s) => ({
  kelompok: isNum(s.input?.vcf) ? 'lain' : 'minyak', keadaan: 'homogen', lab: '1.000', arsip: '1.000', waktu: '', wadahLab: '1 botol', segelLab: '',
  wadahArsip: '1 botol', segelArsip: '', simpanDi: '', catatan: '',
});
const keIsian = (c) => ({ ...c, keadaan: c.homogen ? 'homogen' : 'lapis', lab: ribu(c.lab), arsip: ribu(c.arsip) });

/** Tangki dengan kedalaman tiap titik. Barang berlapis: garis tiap 30 cm, yang ditulis hanya titik teratas dan terbawah. */
function svgRencana(r, tinggi, homogen) {
  const Y0 = 58, Y1 = 246;
  const y = (d) => Y0 + (Y1 - Y0) * Math.min(1, d / tinggi);
  const tulis = (yy, angka, ket, w) =>
    `<line x1="144" y1="${yy}" x2="154" y2="${yy}" stroke="${w}" stroke-width="2"/><text x="158" y="${yy + 3}" class="bs"
      data-tetap>${ribu(angka)} mm</text><text x="158" y="${yy + 19}" class="kc">${ket}</text>`;
  let isi;
  if (homogen) {
    isi = r.titik.map((t, i) => `<ellipse cx="78" cy="${y(t.dalam)}" rx="66" ry="11" fill="${WARNA[i]}" opacity=".14"/>${Array.from({ length: t.kali }, (_, k) =>
      `<circle cx="${78 + (k - (t.kali - 1) / 2) * 30}" cy="${y(t.dalam)}" r="8" fill="${WARNA[i]}"/>`).join('')}
      ${tulis(y(t.dalam), t.dalam, `${t.nama} · ${t.kali} × ${ribu(r.per)} mL`, WARNA[i])}`).join('');
  } else {
    const k = Math.min(r.n, 24); // tangki tinggi: tidak semua titik digambar supaya tetap terbaca
    const [a, z] = [r.titik[0], r.titik.at(-1)];
    isi = `${Array.from({ length: k }, (_, i) => r.titik[k > 1 ? Math.round((i * (r.n - 1)) / (k - 1)) : 0]).map((t) => `<circle cx="78" cy="${y(t.dalam)}" r="3.5" fill="${WARNA[1]}"/>`).join('')}
      ${r.n > 1 ? tulis(Math.max(y(a.dalam), Y0 + 20), a.dalam, 'Titik teratas', WARNA[0]) : ''}
      ${r.n > 2 ? `<text x="158" y="${(Y0 + Y1) / 2 + 6}" class="kc">Jarak tiap 300 mm</text>` : ''}
      ${tulis(Math.min(y(z.dalam), Y1 - 8), z.dalam, r.n > 1 ? 'Titik terbawah' : `1 × ${ribu(r.per)} mL`, WARNA[2])}`;
  }
  return `<svg class="lc-tangki" viewBox="0 0 320 272" role="img"
    aria-label="Letak titik pengambilan contoh di tangki"><defs><linearGradient id="lcCair"><stop offset="0" stop-color="#e09a1f"
      stop-opacity=".62"/><stop offset=".35" stop-color="#ffd98a" stop-opacity=".5"/><stop offset="1" stop-color="#c47f10" stop-opacity=".66"/></linearGradient></defs>
    <path d="M12 ${Y0}V${Y1}A66 12 0 0 0 144 ${Y1}V${Y0}Z" fill="url(#lcCair)"/><ellipse cx="78" cy="${Y0}" rx="66" ry="12" fill="#ffe3a8" opacity=".9"/>
    <path d="M10 24V${Y1}A68 13 0 0 0 146 ${Y1}V24" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.5"/><ellipse cx="78" cy="24"
      rx="68" ry="12" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.5"/>
    <text x="158" y="${Y0 - 6}" class="kc">Permukaan cairan</text><line x1="146" y1="${Y0}" x2="312" y2="${Y0}" stroke="currentColor" stroke-opacity=".3" stroke-dasharray="3 3"/>${isi}</svg>`;
}

const CARA = {
  minyakhomogen: 'Kedalaman dihitung dari permukaan cairan. Ambil berurutan dari atas ke bawah, lalu campur.',
  minyaklapis: 'Kedalaman dihitung dari permukaan cairan. Pada lapisan yang berbeda, ambil lebih rapat, tiap 10 cm. Setelah itu, campur semuanya.',
  lainhomogen: 'Kedalaman dihitung dari permukaan cairan. Volume tiap pengambilan harus sama, lalu campur semuanya.',
  lainlapis: 'Kedalaman dihitung dari permukaan cairan, dengan jarak 30 cm yang diukur dari dasar. Setelah itu, campur semuanya.',
};
const seg = (nama, label, pilihan, nilai) => `<div class="seg zona" role="radiogroup" aria-label="${label}">${pilihan.map(([v, l]) =>
  `<label><input type="radio" name="${nama}" value="${v}" ${v === nilai ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;

/** Buka Pengambilan Contoh sebuah sounding. onSimpan dijalankan setelah lembar disimpan atau dihapus (dipakai form Laporan BA). */
export function bukaLembarContoh(id, onSimpan = null) {
  const s = byId(S.sounding, id);
  if (!s || umum() || s.input?.objek === 'kapal') return;
  const tinggi = tinggiCairan(s);
  if (!tinggi) { toast('Tinggi cairan sounding ini 0 mm, jadi tidak ada contoh yang bisa diambil.', 'err'); return; }
  const lama = s.contoh || null;
  // isian yang belum disimpan dipulihkan, kecuali lembarnya sudah diubah dari perangkat lain
  let draf = null;
  try { const d = JSON.parse(localStorage.getItem(kunciDraf(id))); if (d && d.dasar === (lama?.diubah || 0)) draf = d.v; } catch { /* abaikan */ }
  const v = { ...isianAwal(s), ...(lama ? keIsian(lama) : {}), ...(draf || {}) };
  const isi = (label, nama, extra = '') => `<div class="field"><label>${label}</label><input class="input" name="${nama}" value="${esc(v[nama])}" ${extra}></div>`;
  const ml = (label, nama, ph) =>
    `<div class="field"><label for="lc-${nama}">${label}</label><div class="input-unit"><input class="input" id="lc-${nama}" name="${nama}"
      inputmode="numeric" maxlength="9" value="${esc(v[nama])}" placeholder="${ph}"><span class="unit">mL</span></div></div>`;
  const kotak = (ikon, judul, k, lagi) => `<div class="lc-kotak"
    id="lcKotak${k}"><div class="lc-judul"><i>${ikon}</i><div><b>${judul}</b><span class="small muted" data-tetap id="lcMl${k}"></span></div></div>
    <div class="grid g2">${isi('Wadah', `wadah${k}`, 'maxlength="40" placeholder="Cth: 1 botol"')}${isi(
      'Nomor Segel', `segel${k}`, 'maxlength="40" autocapitalize="characters" spellcheck="false" placeholder="Cth: A 012345"'
    )}</div>${lagi}</div>`;
  sheet({
    title: 'Pengambilan Contoh',
    body: `<form id="fContoh" autocomplete="off">
      <div class="grid" data-lc="rencana">
        <div class="field"><span class="label">Kelompok Barang</span>${seg(
          'kelompok', 'Kelompok Barang', [['minyak', 'Minyak &amp; lemak'], ['lain', 'Cairan lain']], v.kelompok
        )}<span class="hint">Minyak bumi dan bahan kimia termasuk Cairan lain.</span></div>
        <div class="field"><span class="label">Keadaan Barang</span>${seg('keadaan', 'Keadaan Barang', [['homogen', 'Homogen'], ['lapis', 'Tidak homogen']], v.keadaan)}</div>
        <div id="lcRencana" class="lc-rencana"></div>
        <div class="grid g2">${ml('Uji Lab', 'lab', '1.000')}${ml('Arsip', 'arsip', '0')}</div>
        <div id="lcKet" class="lc-ket"></div>
      </div>
      <div class="grid hidden" data-lc="catatan">
        <div class="field"><label>Waktu Pengambilan *</label><input class="input" type="datetime-local" name="waktu" value="${esc(v.waktu)}">
          <span class="hint">Zona waktu mengikuti soundingnya: <b data-tetap>${esc(s.tz || '')}</b></span>
          <button type="button" class="di-kiri j-a4 btn sm ghost" id="lcSekarang">Pakai waktu sekarang</button></div>
        ${kotak(I.flask, 'Untuk Uji Lab', 'Lab', '<p class="j-0 small muted">Dicampur dengan contoh tangki lain dalam satu wadah? Tulis nomor segel yang sama di lembar tiap tangki.</p>')}
        ${kotak(I.arsip, 'Arsip Petugas', 'Arsip', isi('Disimpan di', 'simpanDi', 'maxlength="80" placeholder="Cth: Lemari contoh, rak 2"'))}
        <div class="field"><label for="lc-catatan">Alat dan Catatan <small class="opsional">opsional</small></label>
          <textarea class="input" id="lc-catatan" name="catatan" rows="2" maxlength="200" placeholder="Cth: bottle sampler, suhu 50 °C">${esc(v.catatan)}</textarea></div>
        ${lama ? `<button type="button" class="di-awal btn sm danger-ghost" id="lcHapus">${I.trash} Hapus Pengambilan Contoh</button>` : ''}
      </div></form>`,
    foot: `<button class="btn" id="lcLanjut">Lanjut ke Catatan ${I.chevron}</button><button class="btn hidden" id="lcSimpan">${I.save} Simpan Pengambilan Contoh</button>`,
    onMount: (el, close) => {
      const f = $('#fContoh', el);
      $('.sheet-head h2', el).insertAdjacentHTML('beforeend', `<small class="lc-sub">Tangki ${esc(s.noTangki)} · tinggi terkoreksi ${ribu(tinggi)} mm</small>`);
      $('.sheet-head', el).insertAdjacentHTML(
        'afterend',
        '<div class="lc-tab"><div class="seg" id="segLembar" role="group" aria-label="Bagian Pengambilan Contoh"><button type="button" data-ke="rencana">Rencana</button><button type="button" data-ke="catatan">Catatan</button></div></div>'
      );
      if (draf) {
        $('.sheet-body', el).insertAdjacentHTML('afterbegin', `<div class="j-0-0-10 alert info draf-lanjut">${I.info}<span>Melanjutkan isian yang belum disimpan.</span>
          <button type="button" class="btn sm ghost" id="lcUlang">${I.reset} ${lama ? 'Kembalikan' : 'Kosongkan'}</button></div>`);
        $('#lcUlang', el).onclick = () => { localStorage.removeItem(kunciDraf(id)); close(); bukaLembarContoh(id, onSimpan); };
      }
      const ke = (bagian) => {
        $$('[data-lc]', el).forEach((x) => x.classList.toggle('hidden', x.dataset.lc !== bagian));
        $$('#segLembar button', el).forEach((x) => { const ya = x.dataset.ke === bagian; x.classList.toggle('active', ya); x.setAttribute('aria-pressed', ya); });
        $('#lcLanjut', el).classList.toggle('hidden', bagian !== 'rencana');
        $('#lcSimpan', el).classList.toggle('hidden', bagian !== 'catatan');
        $('.sheet-body', el).scrollTop = 0;
        aturPil();
      };
      const baca = () => { const o = ambilForm(f); return { ...o, homogen: o.keadaan === 'homogen', lab: bacaMl(o.lab), arsip: o.arsip ? bacaMl(o.arsip) : 0 }; };
      const tulis = () => {
        const o = baca();
        const sah = isNum(o.lab) && isNum(o.arsip) && o.lab + o.arsip > 0 && o.lab + o.arsip <= MAKS_ML;
        const r = sah ? rencanaContoh({ tinggi, ...o }) : null;
        const buka = $('.lc-daftar', el)?.open;
        $('#lcRencana', el).innerHTML = r ? `${svgRencana(r, tinggi, o.homogen)}<div class="lc-total"><span>${r.n} pengambilan @ ${ribu(r.per)} mL</span><b data-tetap>${ribu(r.total)} mL</b></div>
          ${o.homogen ? '' : `<details class="lc-daftar" ${buka ? 'open' : ''}><summary>Lihat semua kedalaman (mm)</summary><ol data-tetap>${r.titik
            .map((t) => `<li>${ribu(t.dalam)}</li>`)
            .join('')}</ol></details>`}`
          : '<p class="lc-kosong small muted">Isi volume contoh untuk melihat rencananya.</p>';
        const minim = o.kelompok === 'lain' ? 'Minimal 250 mL. Pelumas, minyak lain, dan cairan beretil alkohol minimal 1.000 mL.' : 'Minimal 250 mL.';
        $('#lcKet', el).innerHTML = `${isNum(o.lab) && o.lab < MIN_ML ? `<div class="j-0-0-8 alert warn">${I.warn}<span>Volume untuk uji lab kurang dari 250 mL.</span></div>` : ''}
          ${lama && Math.round(lama.tinggi) !== Math.round(tinggi)
            ? `<div class="j-0-0-8 alert warn">${I.warn}<span>Tinggi cairan berubah sejak lembar ini disimpan (sebelumnya ${ribu(lama.tinggi)} mm). Rencana ini memakai tinggi yang baru.</span></div>`
            : ''}
          <p class="small muted">${CARA[o.kelompok + o.keadaan]}</p><p class="small muted">${minim}${o.kelompok === 'lain'
            ? ' Arsip tidak diwajibkan untuk kelompok ini. Isi 0 bila tidak diambil.'
            : ''}</p>
          ${r && r.total > r.diminta ? '<p class="small muted">Volume tiap pengambilan dibulatkan ke atas supaya jumlahnya cukup.</p>' : ''}
          ${o.kelompok === 'lain' ? '<p class="small muted">Rencana ini untuk tangki silinder tegak. Tangki mobil dan tangki mendatar memakai tabel volume di PER-24/BC/2024 huruf C.</p>' : ''}`;
        $('#lcMlLab', el).textContent = isNum(o.lab) ? `${ribu(o.lab)} mL` : '–';
        $('#lcMlArsip', el).textContent = isNum(o.arsip) ? `${ribu(o.arsip)} mL` : '–';
        $('#lcKotakArsip', el).classList.toggle('hidden', o.arsip === 0);
      };
      const simpanDraf = () => {
        try { localStorage.setItem(kunciDraf(id), JSON.stringify({ dasar: lama?.diubah || 0, v: ambilForm(f) })); } catch { /* penuh */ }
      };
      f.onsubmit = (e) => e.preventDefault();
      f.oninput = () => { tulis(); simpanDraf(); };
      f.onchange = (e) => {
        if (['lab', 'arsip'].includes(e.target.name)) { const n = bacaMl(e.target.value); if (isNum(n)) e.target.value = ribu(n); }
        tulis(); simpanDraf();
      };
      $('#segLembar', el).onclick = (e) => { const b = e.target.closest('[data-ke]'); if (b) ke(b.dataset.ke); };
      $('#lcLanjut', el).onclick = () => ke('catatan');
      $('#lcSekarang', el).onclick = () => { f.elements.waktu.value = nowLocalIso(); simpanDraf(); };
      const selesai = async (rec, pesan) => {
        // updatedAt sengaja tetap: catatan contoh tidak mengubah hasil sounding, jadi Laporan BA tidak dianggap memakai data lama
        await db.put('sounding', rec);
        localStorage.removeItem(kunciDraf(id));
        await loadAll();
        close();
        toast(pesan, 'ok');
        if (onSimpan) onSimpan();
        else if (S.tab === 'data' && !S.view) renderData();
      };
      const terbaru = async () => { const r = await db.get('sounding', id); if (!r) toast('Data sounding ini sudah dihapus.', 'err'); return r; };
      $('#lcSimpan', el).onclick = sekali(async () => {
        const o = baca();
        if (!isNum(o.lab) || !isNum(o.arsip) || o.lab <= 0 || o.lab + o.arsip > MAKS_ML) {
          ke('rencana');
          toast(o.lab + o.arsip > MAKS_ML ? 'Volume contoh terlalu besar. Periksa lagi angkanya.' : 'Volume untuk uji lab belum diisi dengan benar', 'err');
          return;
        }
        const kurang = [!o.waktu && 'Waktu pengambilan', !o.wadahLab && 'Wadah uji lab'].filter(Boolean);
        if (kurang.length) { toast(`${kurang.join(', ')} belum diisi`, 'err'); return; }
        const segelLab = kunciSegel(o.segelLab); const segelArsip = o.arsip ? kunciSegel(o.segelArsip) : '';
        if (segelLab && segelLab === segelArsip) { toast('Nomor segel uji lab dan arsip sama. Periksa lagi.', 'err'); return; }
        const rec = await terbaru();
        if (!rec) return;
        await selesai({ ...rec, contoh: {
          kelompok: o.kelompok, homogen: o.homogen, tinggi, lab: o.lab, arsip: o.arsip, waktu: o.waktu,
          wadahLab: o.wadahLab, segelLab, ...(o.arsip ? { wadahArsip: o.wadahArsip, segelArsip, simpanDi: o.simpanDi } : {}),
          catatan: o.catatan.replace(/\s+/g, ' ').trim(), diubah: Date.now(),
        } }, 'Pengambilan Contoh tersimpan');
      });
      $('#lcHapus', el)?.addEventListener('click', async () => {
        if (!(await confirmBox('Hapus Pengambilan Contoh ini? Data soundingnya tidak ikut terhapus.', { ok: 'Hapus', danger: true, title: 'Hapus Pengambilan Contoh', ikon: I.trash }))) return;
        const rec = await terbaru();
        if (!rec) return;
        const { contoh, ...sisa } = rec; void contoh;
        await selesai(sisa, 'Pengambilan Contoh dihapus');
      });
      tulis();
      ke(lama ? 'catatan' : 'rencana');
    },
  });
}

// ------------------------------------------------------------------ Laporan BA
/** Sounding tiap tangki yang membawa Pengambilan Contoh; belum ada satu pun: sounding awalnya, supaya lembarnya bisa diisi dari form BA. */
const soundingContoh = (pairs) => pairs.flatMap((p) => {
  const ada = [p.awalId, p.akhirId].map((id) => (id && id !== '0' ? cariSounding(id) : null)).filter(Boolean);
  const isi = ada.filter((s) => s.contoh);
  return isi.length ? isi : ada.slice(0, 1);
});
export const jumlahContohBa = (pairs) => jumlahContohDari(soundingContoh(pairs).map((s) => s.contoh));

/** Baris Pengambilan Contoh di form Laporan BA, satu untuk tiap tangki. */
export function htmlLembarBa(pairs) {
  const daftar = soundingContoh(pairs);
  if (!daftar.length) return '<p class="j-0 hint">Pilih sounding di bagian 1 dulu.</p>';
  return daftar.map((s) => {
    const c = s.contoh;
    const r = c && rencanaContoh({ ...c, tinggi: c.tinggi });
    const segel = c ? [c.segelLab, c.segelArsip].filter(Boolean).join(', ') : '';
    const isi = `<i class="${c ? 'ada' : ''}">${c ? I.centang : I.flask}</i><span><b>Tangki ${esc(s.noTangki)}</b>${c
      ? `<small>${r?.n || 0} pengambilan · ${esc(waktuPendek(c.waktu, s.tz))}</small>${segel ? `<small>Segel ${esc(segel)}</small>` : ''}`
      : '<small>Belum diisi. Ketuk untuk melihat rencananya.</small>'}</span>`;
    // salinan arsip: hanya dibaca
    return byId(S.sounding, s.id)
      ? `<button type="button" class="lc-baris" data-lembar="${esc(s.id)}">${isi}${I.chevron}</button>`
      : `<div class="lc-baris">${isi}</div>`;
  }).join('');
}
