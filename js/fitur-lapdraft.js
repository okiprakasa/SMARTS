// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Draft survey di menu Laporan: daftar hasil survei, laporan akhir dari dua survei
// (kapalnya harus sama), dan cetak PDF-nya. Laporan menyimpan salinan kedua survei, jadi tidak berubah bila surveinya dihapus.
import { db } from './db.js';
import { esc, fmt, isNum, kgm, parseNum, tglPanjang, uid, waktuPendek } from './util.js';
import { KAPAL, KONDISI, bobotTengah, caraRata, hasil, hasilSurvei, janggal, jsonDraft, jsonSurvei, kondisiSurvei, konstantaLalu, kunciKapal, sah, sahSurvei, waktuDraft } from './draft.js';
import { I } from './ikon.js';
import { $, byId, kantorProfil, laptop, profil, S, sekali, umum } from './inti.js';
import { catatanDraft, muatDraft } from './data.js';
import { bukaAntara, bukaContohLaporan, fitur, ke } from './muat.js';
import { confirmBox, opt, sheet, toast } from './lembar.js';
import { go } from './layar.js';
import { ambilForm } from './isian.js';
import { barisCocok, cocokCari, dalamTgl, htmlDiterima, htmlKode, infoSaring, kartuBertahap, lencanaTgl, salinKode, tabel, tulisTakKetemu } from './laporan.js';
import { batalkanDokumen } from './dokumen.js';
import { cetakSekali, siapkanVerifikasi, tampilkanPdf, tandaiBilaBerubah } from './cetak.js';
import { renderPengingat } from './tunda.js';

const ARAH = { muat: 'Muat', bongkar: 'Bongkar' };
const sekapal = (d) => S.survei.filter((x) => kunciKapal(x.namaKapal) === kunciKapal(d.namaKapal));
/** Survei yang boleh menjadi awal atau akhir laporan: lengkap, dan bukan survei antara. */
const bisaLaporan = (d) => kondisiSurvei(d) !== 'antara' && sahSurvei(d);
const mt = (v) => (isNum(v) ? `${fmt(v, 3)} MT` : '–');
const lencana = (periksa) => `<span class="badge badge-tunggu">${periksa ? 'Perlu diperiksa' : 'Belum lengkap'}</span>`;

// ------------------------------------------------------------------ kartu dan daftar
const kepala = (d, isi) => `<div class="tunda-tanda" hidden>${I.awan}<span>Belum sinkron ke server</span></div>
    <div class="item-head ada-tgl">${lencanaTgl(waktuDraft(d))}
      <div><div class="item-title" data-tetap>${esc(d.namaKapal || '-')}</div>${d.barang || d.perusahaan ? `<div class="it-pt" data-tetap>${esc([d.barang, d.perusahaan].filter(Boolean).join(' · '))}</div>` : ''}</div>
      <div class="item-value">${isi}</div></div>`;
const ikonKecil = (a, id, nama, ikon, kelas = '') => `<button class="icon-btn ${kelas}" data-a="${a}" data-id="${id}" title="${nama}" aria-label="${nama}">${ikon}</button>`;

export function kartuSurvei(d) {
  const r = hasilSurvei(d); const ok = sahSurvei(d, r); const id = esc(d.id);
  return `<div class="item ds-item" data-id="${id}">${kepala(d, ok ? `<span data-tetap>${mt(r.bersih)}</span><small>Displacement bersih</small>${htmlKode(d.verifikasi)}` : lencana(r.tolak.length))}
    <div class="it-ukur"><span class="ds-kond ${kondisiSurvei(d)}">${KONDISI[kondisiSurvei(d)]}</span>${r.sarat
      ? `<span>${I.tinggi}<span>${caraRata(d.kapal).nama}</span> <b data-tetap>${fmt(r.sarat.qm, 4)} m</b></span>`
      : ''}${d.lokasi ? `<span data-tetap>${I.peta}${esc(d.lokasi)}</span>` : ''}</div>${htmlDiterima(d)}${barisCocok([['Petugas', d.petugas?.nama]])}
    <div class="item-actions">${ok
      ? `${kondisiSurvei(d) === 'antara'
        ? `<button class="btn sm secondary" data-a="antaraV" data-id="${id}">${I.riwayat} Muatan Sementara</button>`
        : `<button class="btn sm secondary" data-a="lapV" data-id="${id}">${I.docPlus} Buat Laporan</button>`}<button class="icon-btn bertulisan" data-a="pdfV" data-id="${id}" title="Cetak Laporan Berat Kapal" aria-label="Cetak Laporan Berat Kapal">${I.pdf}<span data-tetap>PDF</span></button>${ikonKecil('editV', id, 'Edit', I.edit)}`
      : `<button class="btn sm secondary" data-a="editV" data-id="${id}">${I.edit} Lanjutkan Mengisi</button>`}
      ${ikonKecil('delV', id, 'Hapus', I.trash, 'danger')}</div></div>`;
}
function kartuLaporan(d) {
  const r = hasil(d); const ok = sah(d, r); const id = esc(d.id);
  return `<div class="item ds-item" data-id="${id}">${kepala(d, ok ? `<span data-tetap>${kgm(r.muatan)} KGM</span>${htmlKode(d.verifikasi)}` : lencana(janggal(r).length || r.err.length))}
    <div class="it-ukur"><span>${I.kapal}<span>${ARAH[d.arah] || 'Muat'}</span></span>${d.lokasi
      ? `<span data-tetap>${I.peta}${esc(d.lokasi)}</span>`
      : ''}</div>${htmlDiterima(d)}${barisCocok([['Petugas', d.petugas?.nama]])}
    <div class="item-actions">${ok ? `<button class="btn sm secondary" data-a="pdfD"
      data-id="${id}">${I.pdf} ${d.verifikasi?.usang ? 'Cetak Ulang' : 'Laporan Berat Muatan'}</button>${ikonKecil('bandingD', id, 'Bandingkan Jumlah', I.timbang)}${umum() ? '' : ikonKecil('editD', id, 'Edit', I.edit)}`
    : umum() ? '' : `<button class="btn sm secondary" data-a="editD" data-id="${id}">${I.edit} Periksa Laporan</button>`}
      ${ikonKecil('delD', id, 'Hapus', I.trash, 'danger')}</div></div>`;
}
const kosong = (jenis) => `<div class="empty">${I.kapal}<p${jenis === 'survei' ? ke('Kalkulator Draft Survey') : ''}>${jenis === 'survei'
  ? 'Belum ada hasil survei.<br>Hitung dan simpan dari menu <b>Draft Survey</b>.'
  : 'Belum ada laporan berat muatan.<br>Laporan dibuat dari dua survei kapal yang sama: awal dan akhir.'}</p><button type="button"
    class="btn sm secondary" data-a="${jenis === 'survei' ? 'contohV' : 'contohD'}">${I.pdf} Lihat Contoh Laporan Jadi</button></div>`;

/** Isi #list di menu Laporan. jenis: 'survei' atau 'draft' (laporannya). */
/** Data yang cocok dengan kata pencarian, sebelum disaring menurut tanggal. */
function cocok(jenis) {
  const q = S.q.trim().toLowerCase();
  const angka = (d) => (jenis === 'survei' ? mt(hasilSurvei(d).bersih) : `${kgm(hasil(d).muatan)} KGM`);
  return S[jenis].filter((d) => !q || cocokCari(q, [
    d.namaKapal, d.barang, d.perusahaan, d.lokasi, jenis === 'survei' ? KONDISI[kondisiSurvei(d)] : ARAH[d.arah], d.petugas?.nama,
    waktuPendek(waktuDraft(d)), tglPanjang(waktuDraft(d)), angka(d), d.verifikasi?.kode,
  ]));
}
export const tanggalCocok = (jenis) => cocok(jenis).map(waktuDraft);
export function daftar(el, jenis, batas, tersaring) {
  const semua = S[jenis];
  const list = cocok(jenis).filter((d) => dalamTgl(waktuDraft(d), batas))
    .sort((a, b) => String(waktuDraft(b)).localeCompare(String(waktuDraft(a))) || b.dibuat - a.dibuat);
  el.onclick = (e) => aksi(e);
  if (!semua.length) el.innerHTML = kosong(jenis);
  else if (!list.length) tulisTakKetemu(el, tersaring);
  else if (laptop()) tabel(el, list, semua.length);
  else kartuBertahap(el, catatanDraft() + infoSaring(list.length, semua.length, tersaring), list, jenis === 'survei' ? kartuSurvei : kartuLaporan);
}
/** Akun Umum: laporan dari versi lama yang masih ada di perangkat ini. */
export function bukaTersimpan() {
  sheet({
    title: 'Survei Tersimpan',
    body: `${S.draft.length ? catatanDraft() : ''}${S.draft.map(kartuLaporan).join('') || kosong('draft')}`,
    onMount: (el, close) => el.addEventListener('click', (e) => aksi(e, () => { close(); go('draft'); if (S.draft.length) bukaTersimpan(); })),
  });
}
async function aksi(e, segarkan = () => go('data')) {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const d = byId(S.draft, b.dataset.id) || byId(S.survei, b.dataset.id);
  switch (b.dataset.a) {
    case 'salinKode': salinKode(b.dataset.kode, b); break;
    case 'contohD': bukaContohLaporan('draft'); break;
    case 'pdfD': cetakDraft(d); break;
    case 'bandingD': (await fitur('banding')).bukaBanding('draft', d.id); break;
    case 'contohV': bukaContohLaporan('survei'); break;
    case 'pdfV': cetakSurvei(d); break;
    case 'editD': bukaForm({ laporan: d }); break;
    case 'editV': (await fitur('draft')).bukaDiForm(d); break;
    case 'lapV': laporanDari(d); break;
    case 'antaraV': bukaAntara(d.id); break;
    case 'delV': case 'delD': {
      const survei = b.dataset.a === 'delV';
      const dipakai = survei && S.draft.some((x) => [x.awalId, x.akhirId].includes(d.id));
      const akibat = [
        d.verifikasi?.kode && !d.verifikasi.lain && ['bahaya', 'QR pada laporan yang sudah dicetak menjadi <b>DIBATALKAN</b>'],
        dipakai && ['aman', 'Laporan yang memakai survei ini tidak berubah karena menyimpan salinannya'],
      ].filter(Boolean);
      if (!(await confirmBox(survei ? 'Hapus survei ini? Tidak bisa dikembalikan.' : 'Hapus laporan berat muatan ini? Tidak bisa dikembalikan.', {
        ok: 'Hapus', danger: true, title: survei ? 'Hapus Survei' : 'Hapus Laporan', ikon: I.trash, akibat,
        objek: [d.namaKapal || '-', waktuPendek(waktuDraft(d))],
      }))) return;
      batalkanDokumen(d, 'Data draft survey dihapus oleh petugas');
      await db.del('draft', d.id);
      await muatDraft();
      if (survei) (await fitur('draft')).lupakan(d.id);
      toast('Data dihapus'); segarkan();
      break;
    }
    default:
  }
}

// ------------------------------------------------------------------ dari dua survei menjadi laporan
export function langkahSetelahSurvei(rec) {
  const antara = kondisiSurvei(rec) === 'antara';
  const lain = antara ? [] : sekapal(rec).filter((x) => x.id !== rec.id && bisaLaporan(x));
  sheet({
    title: 'Survei Tersimpan',
    body: `<div class="j-0-0-12 alert ok"><span><b data-tetap>${esc(rec.namaKapal)}</b>: <b data-tetap>${mt(hasilSurvei(rec).bersih)}</b></span></div>
      ${antara ? '<p class="j-0">Survei antara dicatat sebagai perkembangan muatan. Laporan berat muatan tetap dibuat dari survei awal dan akhir.</p>' : lain.length ? '<p class="j-0">Kapal ini sudah punya survei lain. Bila keduanya survei awal dan akhir, laporannya bisa langsung dibuat.</p>'
    : `<p class="j-0-0-6"><b>Langkah berikutnya</b></p><ol
      class="pd-steps"><li>Tunggu sampai muat atau bongkar selesai. Boleh beda hari.</li><li>Buka lagi menu <b>Draft Survey</b> dan isi survei keduanya. Data kapalnya sudah terisi.</li><li>Buat laporan dari kedua survei itu.</li></ol><p class="small muted">Mengukur di tengah muat atau bongkar? Saat menyimpan, pilih kondisi <b>Antara</b>.</p>`}`,
    foot: `<button class="btn ghost" id="lsLihat">Lihat Survei</button>${lain.length
      ? `<button class="btn" id="lsLap">${I.docPlus} Buat Laporan</button>`
      : antara ? '<button class="btn" id="lsAntara">Muatan Sementara</button>' : '<button class="btn" data-close>Lanjut</button>'}`,
    onMount: (el, close) => {
      $('#lsLihat', el).onclick = () => { close(); Object.assign(S, { dataTab: 'survei', q: '' }); S.saring.mode = 'semua'; go('data'); };
      $('#lsLap', el)?.addEventListener('click', () => { close(); laporanDari(rec); });
      $('#lsAntara', el)?.addEventListener('click', () => { close(); bukaAntara(rec.id); });
    },
  });
}
function laporanDari(d) {
  const lain = sekapal(d).filter((x) => x.id !== d.id && bisaLaporan(x));
  if (!lain.length) { toast('Kapal ini baru punya satu survei. Isi survei keduanya dulu.', 'err', { label: 'Isi', fn: async () => (await fitur('draft')).surveiKedua(d) }); return; }
  bukaForm({ survei: d });
}
export function bukaLaporanBaru() {
  if (!pasanganKapal().length) {
    sheet({
      title: 'Buat Laporan',
      body: '<p class="j-0-0-8">Laporan memerlukan dua survei dari kapal yang sama: sebelum dan sesudah muat atau bongkar.</p><p class="j-0 small muted">Nama kapal di kedua survei harus sama.</p>',
      foot: `<button class="btn ghost" data-close>Tutup</button><button class="btn" id="lbIsi">${I.plus} Survei Baru</button>`,
      onMount: (el, close) => { $('#lbIsi', el).onclick = () => { close(); go('draft'); }; },
    });
    return;
  }
  bukaForm({});
}
/** Kapal yang punya sedikitnya dua survei lengkap: [[kunci, nama]], yang terakhir disurvei dulu. */
function pasanganKapal() {
  const m = new Map();
  for (const d of S.survei) if (bisaLaporan(d)) { const k = kunciKapal(d.namaKapal); m.set(k, { nama: m.get(k)?.nama || d.namaKapal, n: (m.get(k)?.n || 0) + 1 }); }
  return [...m].filter(([, x]) => x.n > 1).map(([k, x]) => [k, x.nama]);
}
const samaAngka = (a, b) => { const [x, y] = [parseNum(a), parseNum(b)]; return isNum(x) || isNum(y) ? (isNum(x) ? x : 0) === (isNum(y) ? y : 0) : true; };
/** Rekaman laporan dari dua survei. */
export const susun = (L, a, b, isi) => ({ ...L, ...isi, namaKapal: b.namaKapal, tz: b.tz, kapal: { ...a.kapal }, awal: { ...a.awal }, akhir: { ...b.awal }, awalId: a.id, akhirId: b.id });
/** Yang membuat dua survei tidak bisa dipasangkan. */
export function halangan(a, b) {
  if (a.id === b.id) return ['Pilih dua survei yang berbeda.'];
  const beda = KAPAL.filter(([k]) => !samaAngka(a.kapal[k], b.kapal[k])).map(([k, l]) => `${l} ${a.kapal[k] || '0'} dan ${b.kapal[k] || '0'}`);
  if (!samaAngka(a.kapal.lunas, b.kapal.lunas)) beda.push(`Tebal pelat dasar ${a.kapal.lunas || '0'} dan ${b.kapal.lunas || '0'}`);
  if (bobotTengah(a.kapal) !== bobotTengah(b.kapal)) beda.push(`Bentuk lambung ${caraRata(a.kapal).lambung} dan ${caraRata(b.kapal).lambung}`);
  return [beda.length && `Data kapal di kedua survei berbeda: ${beda.join(', ')}. Ubah salah satu surveinya dulu.`, a.tz !== b.tz && 'Zona waktu kedua survei berbeda. Samakan dulu.'].filter(Boolean);
}

/** laporan = laporan yang diubah; survei = survei yang tombolnya ditekan. */
function bukaForm({ laporan = null, survei = null }) {
  const L = laporan || { id: uid(), arah: 'muat', dibuat: Date.now() };
  // survei yang sudah dihapus atau belum lengkap tetap bisa dipakai dari salinan di laporannya
  const salinan = laporan ? ['awal', 'akhir'].map((g) => ({ ...laporan, id: laporan[`${g}Id`] || `${laporan.id}-${g}`, tunggal: true, kondisi: g, awal: laporan[g] })) : [];
  const kumpulan = (k) => [
    ...S.survei.filter((d) => kunciKapal(d.namaKapal) === k && (bisaLaporan(d) || salinan.some((x) => x.id === d.id))),
    ...salinan.filter((x) => !byId(S.survei, x.id) && kunciKapal(x.namaKapal) === k),
  ];
  const kapal = pasanganKapal();
  const kini = laporan || survei;
  if (kini && !kapal.some(([k]) => k === kunciKapal(kini.namaKapal))) kapal.unshift([kunciKapal(kini.namaKapal), kini.namaKapal]);
  let pool = []; let arahSendiri = !!laporan;
  const kecil = '<small class="opsional">opsional</small>';
  const teks = (k, label, ph, maks = 80) =>
    `<div class="field"><label for="ld-${k}">${label} ${kecil}</label><input class="input" id="ld-${k}" name="${k}" autocomplete="off"
      maxlength="${maks}" value="${esc(laporan?.[k] || '')}" placeholder="${ph}"></div>`;
  const pilihan = (d) => { const v = hasilSurvei(d).bersih; return `${waktuPendek(d.awal.waktu, d.tz)} · ${KONDISI[kondisiSurvei(d)]} · ${isNum(v) ? `${fmt(v, 0)} MT` : '–'}`; };
  sheet({
    title: laporan ? 'Ubah Laporan Berat Muatan' : 'Buat Laporan Berat Muatan',
    body: `<form id="fLapDraft" class="grid" autocomplete="off">
      <div class="field"><label for="ld-kapal">Kapal</label><select class="input" id="ld-kapal"
        name="kapal">${kapal.map(([k, n]) => opt(k, n, kunciKapal(kini?.namaKapal) || kapal[0][0]))
        .join('')}</select></div>
      <div class="field"><label for="ld-awal">Survei Awal</label><select class="input" id="ld-awal" name="awal"></select></div>
      <div class="field"><label for="ld-akhir">Survei Akhir</label><select class="input" id="ld-akhir" name="akhir"></select></div>
      <div class="field"><span class="label">Kegiatan</span><div class="seg" id="ldArah" role="radiogroup" aria-label="Kegiatan">${Object.entries(ARAH)
        .map(([v, l]) => `<button type="button" role="radio" data-v="${v}">${l}</button>`)
        .join('')}</div></div>
      <div id="ldHasil" aria-live="polite"></div>
      ${teks('barang', 'Barang', 'Cth: Batu bara')}${teks('perusahaan', 'Nama Perusahaan', 'Cth: PT Maju Jaya', 120)}${teks(
        'lokasi', 'Lokasi', 'Cth: Dermaga 3'
      )}${teks('wakil', 'Nakhoda/Wakil Kapal', 'Cth: Budi Santoso')}${teks('catatan', 'Catatan', 'Cth: Laut tenang', 300)}</form>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="ldSimpan">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      const f = $('#fLapDraft', el); let arah = L.arah;
      const pasangan = () => [byId(pool, f.awal.value), byId(pool, f.akhir.value)];
      const tulis = () => {
        const [a, b] = pasangan(); const macet = halangan(a, b);
        const berat = (d) => hasilSurvei(d).bersih;
        if (!arahSendiri && !macet.length) arah = berat(b) < berat(a) ? 'bongkar' : 'muat';
        for (const x of $('#ldArah', el).children) { x.classList.toggle('active', x.dataset.v === arah); x.setAttribute('aria-checked', x.dataset.v === arah); }
        const rec = susun(L, a, b, { arah }); const r = hasil(rec);
        const salah = macet.length ? macet : [...r.err, ...janggal(r).map((x) => (Array.isArray(x) ? `<b>${KONDISI[x[0].toLowerCase()]}</b>: <span>${esc(x[1])}</span>` : `<span>${esc(x)}</span>`))];
        const ok = !salah.length && sah(rec, r);
        const lalu = ok ? konstantaLalu(rec, S.draft, r) : null;
        $('#ldHasil', el).innerHTML = `${ok
          ? `<div class="ds-hasil"><small>Berat muatan</small><b data-tetap>${kgm(r.muatan)} KGM</b>${isNum(r.konstanta)
            ? `<span><span>Konstanta kapal</span>: <span data-tetap>${mt(r.konstanta)}</span></span>`
            : ''}${lalu ? `<span><span>Laporan sebelumnya</span> <span data-tetap>(${waktuPendek(lalu.waktu, lalu.tz)}): ${mt(lalu.konstanta)}</span></span>` : ''}</div>`
          : ''}
          ${salah.map((x) => `<div class="alert err">${I.warn}<span>${x}</span></div>`).join('')}${ok
            ? [...r.warn, ...(lalu?.jauh
              ? [`Konstanta berbeda ${fmt(Math.abs(lalu.beda), 0)} MT dari laporan sebelumnya. Untuk kapal yang sama, konstanta biasanya tidak banyak berubah. Periksa ballast, bahan bakar, dan sisa muatan.`]
              : [])]
              .map((x) => `<div class="alert warn">${I.warn}<span>${esc(x)}</span></div>`)
              .join('')
            : ''}`;
        $('#ldSimpan', el).disabled = !ok;
        return rec;
      };
      const isiPilihan = () => {
        pool = kumpulan(f.kapal.value).sort((a, b) => String(a.awal.waktu).localeCompare(String(b.awal.waktu)));
        const pakai = f.kapal.value === kunciKapal(kini?.namaKapal);
        let a; let b;
        if (laporan && pakai) [a, b] = salinan.map((x) => byId(pool, x.id));
        else {
          const s = survei && pakai ? byId(pool, survei.id) : null;
          b = s?.kondisi === 'akhir' ? s : (s ? pool.filter((x) => x !== s && x.awal.waktu >= s.awal.waktu) : pool).findLast((x) => x.kondisi === 'akhir') || pool.findLast((x) => x !== s);
          a = s && s !== b ? s : pool.filter((x) => x !== b && x.awal.waktu <= b.awal.waktu).findLast((x) => x.kondisi === 'awal') || pool.filter((x) => x !== b).at(-1);
        }
        f.awal.innerHTML = pool.map((d) => opt(d.id, pilihan(d), a.id)).join('');
        f.akhir.innerHTML = pool.map((d) => opt(d.id, pilihan(d), b.id)).join('');
        if (!laporan) for (const k of ['barang', 'perusahaan', 'lokasi', 'wakil', 'catatan']) f[k].value = b[k] || a[k] || '';
        tulis();
      };
      f.kapal.onchange = () => { arahSendiri = false; isiPilihan(); };
      f.awal.onchange = tulis; f.akhir.onchange = tulis;
      $('#ldArah', el).onclick = (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { arah = v; arahSendiri = true; tulis(); } };
      isiPilihan();
      $('#ldSimpan', el).onclick = sekali(async () => {
        const v = ambilForm(f); const p = profil(); const lama = byId(S.draft, L.id);
        const isi = Object.fromEntries(['barang', 'perusahaan', 'lokasi', 'wakil', 'catatan'].map((k) => [k, String(v[k] || '').replace(/\s+/g, ' ').trim()]));
        // kode cek bisa terbit selama lembar ini terbuka: yang dipakai selalu yang tersimpan
        const rec = {
          ...tulis(), ...isi, petugas: p ? { nama: p.nama, nip: p.nip } : null, kantor: (p && kantorProfil()?.kantor) || '',
          verifikasi: lama?.verifikasi, verifikasiLama: lama?.verifikasiLama, diterima: undefined, // kiriman rekan yang diubah menjadi milik sendiri
        };
        await tandaiBilaBerubah(rec, jsonDraft(rec), 'Data draft survey diubah oleh petugas');
        await db.put('draft', rec);
        await muatDraft();
        close();
        Object.assign(S, { dataTab: 'draft', q: '' }); S.saring.mode = 'semua';
        go('data');
        toast('Laporan berat muatan tersimpan', 'ok', { label: 'PDF', fn: () => cetakDraft(byId(S.draft, rec.id)) });
      });
    },
  });
}

/** Survei diubah: laporan yang memakainya ikut diperbarui. Yang sudah dicetak ditanyakan dulu karena perlu dicetak ulang. */
export async function segarkanLaporan(d) {
  const pakai = S.draft.filter((x) => !x.diterima && [x.awalId, x.akhirId].includes(d.id));
  const berubah = pakai.map((x) => ({ ...x, namaKapal: d.namaKapal, kapal: { ...d.kapal }, [x.awalId === d.id ? 'awal' : 'akhir']: { ...d.awal } }))
    .filter((x) => jsonDraft(x) !== jsonDraft(byId(S.draft, x.id)));
  if (!berubah.length) return;
  const tercetak = berubah.some((x) => x.verifikasi?.kode);
  if (tercetak && !(await confirmBox('Laporan yang memakai survei ini sudah pernah dicetak. Perbarui juga isinya?', {
    ok: 'Perbarui', batal: 'Biarkan', title: 'Perbarui Laporan', ikon: I.doc,
    akibat: [['bahaya', 'Laporan lama perlu dicetak ulang karena angkanya berubah']],
  }))) return;
  for (const x of berubah) { await tandaiBilaBerubah(x, jsonDraft(x), 'Data draft survey diubah oleh petugas'); await db.put('draft', x); }
  await muatDraft();
  renderPengingat();
  // laporan memakai satu data kapal untuk kedua survei: survei pasangannya perlu disamakan juga
  const pasangan = berubah.map((x) => byId(S.survei, x.awalId === d.id ? x.akhirId : x.awalId));
  if (pasangan.some((x) => x && bobotTengah(x.kapal) !== bobotTengah(d.kapal))) toast(`Laporan kini dihitung sebagai ${caraRata(d.kapal).lambung}. Ubah juga bentuk lambung di survei pasangannya.`, 'err');
  else if (pasangan.some((x) => x && !samaAngka(x.kapal.lunas, d.kapal.lunas))) toast('Tebal pelat dasar di survei pasangannya berbeda. Samakan juga di sana.', 'err');
  else toast(`${berubah.length} laporan ikut diperbarui`, 'ok');
}

export const cetakDraft = (d) => cetakSekali(d.id, async () => {
  if (!sah(d)) { toast('Laporan ini perlu diperiksa dulu sebelum dicetak', 'err'); return; }
  const { namaFile } = await import('./reports.js');
  const { pdfDraft } = await import('./reports-draft.js');
  const verifikasi = d.contoh ? (await import('./contoh-kode.js')).qrContoh(d.id) : await siapkanVerifikasi(d, 'draft', jsonDraft(d), jsonDraft(d));
  tampilkanPdf(
    (await pdfDraft(d, { verifikasi, contoh: !!d.contoh })).output(),
    namaFile(d.contoh ? 'Contoh Laporan Berat Muatan' : 'Laporan Berat Muatan', d.namaKapal, d.contoh ? '' : verifikasi?.kodeTampil),
    `Laporan Berat Muatan ${d.namaKapal}`, d.contoh ? null : ['draft', d.id]
  );
});
/** Laporan Berat Kapal dari satu survei. */
export const cetakSurvei = (d) => cetakSekali(d.id, async () => {
  if (!sahSurvei(d)) { toast('Survei ini perlu diperiksa dulu sebelum dicetak', 'err'); return; }
  const { namaFile } = await import('./reports.js');
  const { pdfSurvei } = await import('./reports-draft.js');
  const jenis = `Laporan Berat Kapal ${KONDISI[kondisiSurvei(d)]}`;
  const verifikasi = d.contoh ? (await import('./contoh-kode.js')).qrContoh(d.id) : await siapkanVerifikasi(d, 'survei', jsonSurvei(d), jsonSurvei(d));
  tampilkanPdf(
    (await pdfSurvei(d, { verifikasi, contoh: !!d.contoh })).output(),
    namaFile(d.contoh ? `Contoh ${jenis}` : jenis, d.namaKapal, d.contoh ? '' : verifikasi?.kodeTampil), `${jenis} ${d.namaKapal}`, d.contoh ? null : ['survei', d.id]
  );
});
