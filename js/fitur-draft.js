// Dimuat saat dibutuhkan oleh app.js (lihat fitur()). Draft survey curah padat: daftar, formulir, dan laporan PDF. Rumusnya di draft.js.
// Tersimpan di perangkat ini (kv 'draftSurvey') dan ikut Cadangan Data; belum disinkronkan ke server.
import { db } from './db.js';
import { esc, fmt, fmtRaw, isNum, nowLocalIso, parseNum, uid, waktuPanjang, waktuPendek, nipSpasi } from './util.js';
import { tampakRibuan } from './bantuan.js';
import { hitungDraft, hitungSarat } from './draft.js';
import { $, $$, I, KUNCI_DRAF_SURVEI, KV_DRAFT_SURVEY, S, confirmBox, pilihSeg, profil, sheet, tampilkanPdf, toast } from './app.js';

// [kunci, label, satuan, contoh]
const KAPAL = [['lbp', 'LBP', 'm', '182,00'], ['lightship', 'Lightship', 'MT', '9850'], ['rhoTabel', 'Density tabel', 't/m³', '1,025'],
  ['jarakH', 'Jarak angka haluan', 'm', '0'], ['jarakT', 'Jarak angka tengah', 'm', '0'], ['jarakB', 'Jarak angka buritan', 'm', '0']];
const BACAAN = [['haluanKi', 'Haluan kiri'], ['haluanKa', 'Haluan kanan'], ['tengahKi', 'Tengah kiri'], ['tengahKa', 'Tengah kanan'], ['buritanKi', 'Buritan kiri'], ['buritanKa', 'Buritan kanan']];
const HIDRO = [['disp', 'Displacement', 'MT'], ['tpc', 'TPC', 't/cm'], ['lcf', 'LCF', 'm'], ['dmtc', 'Selisih MTC', 't·m/cm'], ['rho', 'Density air', 't/m³']];
const KURANG = [['ballast', 'Air ballast'], ['airTawar', 'Air tawar'], ['bahanBakar', 'Bahan bakar'], ['lain', 'Lainnya']];
const WAKTU = [['awal', 'Awal'], ['akhir', 'Akhir']];

const baru = () => ({ id: uid(), namaKapal: '', barang: '', lokasi: '', arah: 'muat', kapal: { rhoTabel: '1,025' }, awal: { waktu: nowLocalIso() }, akhir: { waktu: '' }, dibuat: Date.now() });
const semua = async () => (await db.kvGet(KV_DRAFT_SURVEY)) || [];
const angka = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'waktu' ? v : parseNum(v)]));
const hasil = (d) => hitungDraft({ arah: d.arah, kapal: angka(d.kapal), awal: angka(d.awal), akhir: angka(d.akhir) });
/** Isian boleh kosong, tetapi yang terisi harus angka: salah ketik tidak boleh dianggap 0. */
const keliru = (d) => [...Object.entries(d.kapal), ...Object.entries(d.awal), ...Object.entries(d.akhir)].some(([k, v]) => k !== 'waktu' && String(v).trim() && !isNum(parseNum(v)));
/** "12.345" terbaca 12,345 MT. Berat kapal dan pengurangnya tidak wajar sekecil itu, jadi hasilnya ditahan sampai penulisannya jelas. */
const BERAT = new Set(['lightship', 'disp', ...KURANG.map(([k]) => k)]);
const LABEL_BERAT = Object.fromEntries([...KAPAL, ...HIDRO, ...KURANG].map(([k, l]) => [k, l]));
const ribuan = (d) => [['', d.kapal], ['Awal', d.awal], ['Akhir', d.akhir]].flatMap(([g, o]) => Object.entries(o).filter(([k, v]) => BERAT.has(k) && tampakRibuan(v))
  .map(([k, v]) => { const x = `${LABEL_BERAT[k]} "${String(v).trim()}" terbaca ${fmtRaw(parseNum(v))} MT. Bila titiknya pemisah ribuan, ketik ${String(v).trim().replace('.', '')} tanpa titik.`; return g ? [g, x] : x; }));
const sah = (d, r) => r.ok && !keliru(d) && !ribuan(d).length;
const mt = (v) => (isNum(v) ? `${fmt(v, 3)} MT` : '–');
const m = (v) => (isNum(v) ? `${fmt(v, 4)} m` : '–');

const kolom = (grup, k, label, unit, d, ph = '') => `<div class="field"><label for="ds-${grup}-${k}">${label}</label><div class="input-unit">
  <input class="input num" id="ds-${grup}-${k}" data-g="${grup}" data-k="${k}" inputmode="${k === 'lcf' || k.startsWith('jarak') ? 'text' : 'decimal'}" autocomplete="off" value="${esc(d[grup][k] || '')}" placeholder="${ph}"><span class="unit">${unit}</span></div></div>`;
const teks = (k, label, ph, d) => `<div class="field"><label for="ds-${k}">${label}</label><input class="input" id="ds-${k}" data-t="${k}" autocomplete="off" value="${esc(d[k] || '')}" placeholder="${ph}"></div>`;

/** Daftar draft survey yang tersimpan. */
export async function bukaDraft() {
  const list = (await semua()).sort((a, b) => b.dibuat - a.dibuat);
  let sisa = null;
  try { sisa = JSON.parse(localStorage.getItem(KUNCI_DRAF_SURVEI)); } catch { /* rusak */ }
  sheet({
    title: 'Draft Survey',
    body: `<p class="small muted" style="margin:0 0 12px">Menghitung berat curah padat, seperti batu bara atau pupuk, dari sarat kapal sebelum dan sesudah muat atau bongkar.</p>
      ${sisa ? `<button type="button" class="btn secondary block" data-lanjut style="margin-bottom:10px">${I.edit} Lanjutkan isian yang belum disimpan</button>` : ''}
      ${list.map((d) => { const r = hasil(d); return `<div class="card ds-item"><button type="button" class="pd-link" data-buka="${esc(d.id)}"><span><b data-tetap>${esc(d.namaKapal || '-')}</b><small data-tetap>${esc(d.barang || '-')} · ${esc(waktuPendek(d.akhir.waktu || d.awal.waktu))}</small></span><b class="num" data-tetap>${sah(d, r) ? mt(r.muatan) : '–'}</b></button>
        <div class="grid g2"><button type="button" class="btn sm ghost" data-pdf="${esc(d.id)}" ${sah(d, r) ? '' : 'disabled'}>${I.pdf} Cetak PDF</button><button type="button" class="btn sm danger-ghost" data-hapus="${esc(d.id)}">${I.trash} Hapus</button></div></div>`; }).join('')
      || '<p class="muted" style="text-align:center;padding:18px 0">Belum ada draft survey.</p>'}
      <p class="tiny muted" style="margin:12px 2px 0">Tersimpan di perangkat ini saja dan hilang bila Anda keluar dari akun. Cetak PDF-nya dulu.</p>`,
    foot: `<button type="button" class="btn" data-baru>${I.plus} Draft survey baru</button>`,
    onMount: (el, close) => {
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const d = list.find((x) => x.id === (b.dataset.buka || b.dataset.pdf || b.dataset.hapus));
        // hanya ada satu tempat untuk isian yang belum disimpan: jangan tertimpa diam-diam
        if (sisa && ('baru' in b.dataset || (b.dataset.buka && b.dataset.buka !== sisa.id))
          && !(await confirmBox('Isian draft survey yang belum disimpan akan diganti.', { ok: 'Ganti', danger: true, title: 'Ganti Isian?' }))) return;
        if ('baru' in b.dataset) { close(); formDraft(baru()); }
        if ('lanjut' in b.dataset) { close(); formDraft(sisa); }
        if (b.dataset.buka) { close(); formDraft(structuredClone(d)); }
        if (b.dataset.pdf) cetak(d);
        if (b.dataset.hapus && await confirmBox('Hapus draft survey ini? Tidak bisa dikembalikan.', { ok: 'Hapus', danger: true, title: 'Hapus Draft Survey' })) {
          await db.kvSet(KV_DRAFT_SURVEY, (await semua()).filter((x) => x.id !== d.id));
          close(); bukaDraft();
        }
      });
    },
  });
}

const htmlKondisi = (g, d) => `<div data-kondisi="${g}">
  <div class="field"><label for="ds-w-${g}">Waktu pembacaan</label><input class="input" type="datetime-local" id="ds-w-${g}" data-g="${g}" data-k="waktu" value="${esc(d[g].waktu || '')}"></div>
  <h3>Bacaan sarat</h3><div class="grid g2">${BACAAN.map(([k, l]) => kolom(g, k, l, 'm', d)).join('')}</div>
  <div class="alert info ds-sarat"><span><span>Quarter mean</span>: <b data-qm="${g}" data-tetap>–</b> · <span>Trim</span>: <b data-trim="${g}" data-tetap>–</b></span></div>
  <h3>Tabel hidrostatik</h3><p class="small muted">Baca tabel kapal pada quarter mean di atas. LCF plus bila ke arah buritan, minus bila ke arah haluan. Selisih MTC: MTC pada sarat + 50 cm dikurangi MTC pada sarat − 50 cm.</p>
  <div class="grid g2">${HIDRO.map(([k, l, u]) => kolom(g, k, l, u, d)).join('')}</div>
  <h3>Pengurang</h3><div class="grid g2">${KURANG.map(([k, l]) => kolom(g, k, l, 'MT', d, '0')).join('')}</div></div>`;

function formDraft(d) {
  let bagian = 'awal';
  sheet({
    title: 'Hitung Draft Survey',
    body: `<div class="ds-form"><div class="grid g2">${teks('namaKapal', 'Nama Kapal', 'Cth: MV Bahari Jaya', d)}${teks('barang', 'Barang', 'Cth: Batu bara', d)}</div>
      ${teks('lokasi', 'Lokasi', 'Cth: Dermaga 3', d)}
      <div class="field"><span class="label">Kegiatan</span><div class="seg" id="dsArah" role="group" aria-label="Kegiatan">${[['muat', 'Muat'], ['bongkar', 'Bongkar']].map(([v, l]) => `<button type="button" data-v="${v}" class="${d.arah === v ? 'active' : ''}">${l}</button>`).join('')}</div></div>
      <details class="help"><summary>Arti istilahnya</summary><ul class="small ds-arti"><li><b>Sarat</b>: kedalaman bagian kapal yang terbenam, dibaca dari angka di lambung.</li><li><b>Quarter mean</b>: sarat rata-rata yang memberi bobot lebih pada tengah kapal, karena badan kapal bisa melengkung.</li><li><b>Displacement</b>: berat kapal beserta seluruh isinya.</li><li><b>LBP</b>: panjang kapal antara garis tegak haluan (FP) dan buritan (AP).</li><li><b>TPC</b>: berat yang membuat kapal turun 1 cm.</li><li><b>LCF</b>: letak titik tumpu kapal saat haluan atau buritannya naik turun, diukur dari tengah kapal.</li><li><b>MTC</b>: momen yang mengubah trim sebesar 1 cm.</li><li><b>Lightship</b>: berat kapal kosong. <b>Konstanta</b>: berat lain yang tidak tercatat, seperti perlengkapan dan endapan.</li></ul></details>
      <h3>Data kapal</h3><div class="grid g2">${KAPAL.slice(0, 3).map(([k, l, u, ph]) => kolom('kapal', k, l, u, d, ph)).join('')}</div>
      <details class="help"><summary>Angka sarat tidak tepat di garis tegak lurus</summary>
        <p class="small muted">Isi jaraknya dari buku stabilitas. Plus bila angka haluan di belakang garis FP, angka tengah di belakang midship, dan angka buritan di depan garis AP. Minus bila sebaliknya.</p>
        <div class="grid g2">${KAPAL.slice(3).map(([k, l, u, ph]) => kolom('kapal', k, l, u, d, ph)).join('')}</div></details>
      <div class="seg" id="dsBagian" role="group" aria-label="Kondisi kapal">${WAKTU.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === bagian ? 'active' : ''}">${l}</button>`).join('')}</div>
      ${WAKTU.map(([g]) => htmlKondisi(g, d)).join('')}
      <div class="card ds-hasil" id="dsHasil" aria-live="polite"></div></div>`,
    foot: '<button type="button" class="btn ghost" data-close>Tutup</button><button type="button" class="btn" id="dsSimpan">Simpan</button>',
    onMount: (el, close) => {
      const tampilBagian = () => $$('[data-kondisi]', el).forEach((x) => x.classList.toggle('hidden', x.dataset.kondisi !== bagian));
      const tulis = () => {
        const r = hasil(d);
        for (const [g] of WAKTU) {
          const s = parseNum(d.kapal.lbp) > 0 ? hitungSarat(angka(d[g]), angka(d.kapal)) : null;
          $(`[data-qm=${g}]`, el).textContent = s ? m(s.qm) : '–';
          $(`[data-trim=${g}]`, el).textContent = s ? m(s.trim) : '–';
        }
        const baris = (l, v) => `<tr><td>${l}</td><td class="num" data-tetap>${v}</td></tr>`;
        const pesan = keliru(d) ? ['Ada isian yang bukan angka'] : WAKTU.flatMap(([g, l]) => [...r[g].err, ...r[g].warn].map((x) => [l, x]));
        pesan.unshift(...ribuan(d));
        $('#dsHasil', el).innerHTML = `<small class="muted">Berat muatan</small><b class="ds-besar num" data-tetap>${sah(d, r) ? mt(r.muatan) : '–'}</b>
          <table class="detail">${WAKTU.map(([g, l]) => `<tr><td colspan="2"><b>${l}</b></td></tr>${baris('Koreksi trim 1', mt(r[g].koreksi1))}${baris('Koreksi trim 2', mt(r[g].koreksi2))}${baris('Displacement terkoreksi', mt(r[g].dispAir))}${baris('Pengurang', mt(r[g].pengurang))}${baris('Displacement bersih', mt(r[g].bersih))}`).join('')}
          ${isNum(r.konstanta) ? baris('Konstanta kapal', mt(r.konstanta)) : ''}</table>
          ${[...r.err, ...r.warn, ...pesan].length ? `<ul class="small muted">${[...r.err, ...r.warn, ...pesan].map((x) => `<li>${Array.isArray(x) ? `<span>${x[0]}</span>: <span>${esc(x[1])}</span>` : esc(x)}</li>`).join('')}</ul>` : ''}`;
      };
      const titip = () => { try { localStorage.setItem(KUNCI_DRAF_SURVEI, JSON.stringify(d)); } catch { /* penuh */ } };
      el.addEventListener('input', (e) => {
        const { g, k, t } = e.target.dataset;
        if (t) d[t] = e.target.value; else if (g) { d[g][k] = e.target.value; e.target.classList.toggle('invalid', k !== 'waktu' && !!e.target.value.trim() && !isNum(parseNum(e.target.value))); } else return;
        titip(); tulis();
      });
      $('#dsArah', el).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { d.arah = b.dataset.v; titip(); pilihSeg($('#dsArah', el), b); tulis(); } };
      $('#dsBagian', el).onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) { bagian = b.dataset.v; pilihSeg($('#dsBagian', el), b); tampilBagian(); } };
      $('#dsSimpan', el).onclick = async () => {
        if (!d.namaKapal.trim()) { toast('Nama kapal wajib diisi', 'err'); $('#ds-namaKapal', el).focus(); return; }
        if (keliru(d)) { toast('Ada isian yang bukan angka', 'err'); return; }
        if (ribuan(d).length) { toast('Ada angka dengan titik ribuan. Lihat catatan di bawah hasil.', 'err'); return; }
        const p = profil();
        d.petugas = p ? { nama: p.nama, nip: p.nip } : null;
        await db.kvSet(KV_DRAFT_SURVEY, [...(await semua()).filter((x) => x.id !== d.id), d]);
        localStorage.removeItem(KUNCI_DRAF_SURVEI);
        close(); toast('Draft survey tersimpan', 'ok'); bukaDraft();
      };
      tampilBagian(); tulis();
    },
  });
}

async function cetak(d) {
  try {
    const { namaFile } = await import('./reports.js');
    tampilkanPdf((await pdfDraft(d)).output(), namaFile('Draft Survey', d.namaKapal), `Draft Survey ${d.namaKapal}`);
  } catch (e) { console.error(e); toast('Gagal membuat PDF: ' + e.message, 'err'); }
}

/** Laporan satu halaman; bahasanya selalu Indonesia seperti PDF lain. */
export async function pdfDraft(d) {
  const { PdfDoc, wrap } = await import('./pdf.js');
  const r = hasil(d); const kp = angka(d.kapal); const A = angka(d.awal); const B = angka(d.akhir);
  const doc = new PdfDoc({ title: `Draft Survey ${d.namaKapal}`, author: d.petugas?.nama });
  const X0 = 45; const X1 = doc.W - 45; const K1 = X1 - 115;
  let y = 50;
  doc.text('LAPORAN HITUNG DRAFT SURVEY', X0, y, { size: 15, font: 'bold' });
  y += 14; doc.text('Berat muatan curah padat dari sarat kapal', X0, y, { size: 9.5 });
  y += 8; doc.line(X0, y, X1, y, 1.2); y += 16;
  const info = (l, v) => { doc.text(l, X0, y, { size: 9.5 }); const w = wrap(v || '-', X1 - X0 - 110, 9.5); w.forEach((t, i) => doc.text(t, X0 + 110, y + i * 11.5, { size: 9.5 })); y += 13 + (w.length - 1) * 11.5; };
  info('Nama Kapal', d.namaKapal); info('Barang', d.barang); info('Lokasi', d.lokasi); info('Kegiatan', d.arah === 'bongkar' ? 'Bongkar' : 'Muat');
  info('Waktu Awal', d.awal.waktu ? waktuPanjang(d.awal.waktu, '', true) : ''); info('Waktu Akhir', d.akhir.waktu ? waktuPanjang(d.akhir.waktu, '', true) : '');
  info('Data Kapal', `LBP ${fmtRaw(kp.lbp)} m, density tabel ${fmtRaw(r.awal.rhoTabel)} t/m³${isNum(kp.lightship) ? `, lightship ${fmtRaw(kp.lightship)} MT` : ''}`);
  if ([kp.jarakH, kp.jarakT, kp.jarakB].some((x) => x)) info('Jarak Angka Sarat', `haluan ${fmtRaw(kp.jarakH || 0)} m, tengah ${fmtRaw(kp.jarakT || 0)} m, buritan ${fmtRaw(kp.jarakB || 0)} m`);
  y += 6;
  const baris = (l, a, b, tebal = false) => {
    const font = tebal ? 'bold' : 'normal';
    doc.text(l, X0, y, { size: 9, font }); doc.text(a, K1, y, { size: 9, font, align: 'right' }); doc.text(b, X1, y, { size: 9, font, align: 'right' });
    doc.line(X0, y + 3.5, X1, y + 3.5, 0.3); y += 13.2;
  };
  const satu = (f) => [f(A, r.awal), f(B, r.akhir)];
  baris('Uraian', 'Awal', 'Akhir', true);
  for (const [k, l] of BACAAN) baris(`Sarat ${l.toLowerCase()} (m)`, ...satu((x) => fmt(x[k], 3)));
  baris('Trim terkoreksi (m)', ...satu((_, h) => fmt(h.sarat.trim, 4)));
  baris('Quarter mean = (haluan + buritan + 6 × tengah) ÷ 8 (m)', ...satu((_, h) => fmt(h.sarat.qm, 4)), true);
  for (const [k, l, u] of HIDRO) baris(`${l} (${u})`, ...satu((x) => fmtRaw(x[k])));
  baris('Koreksi trim 1 = trim × LCF × TPC × 100 ÷ LBP (MT)', ...satu((_, h) => fmt(h.koreksi1, 3)));
  baris('Koreksi trim 2 = trim² × 50 × selisih MTC ÷ LBP (MT)', ...satu((_, h) => fmt(h.koreksi2, 3)));
  baris('Displacement setelah koreksi trim (MT)', ...satu((_, h) => fmt(h.dispTrim, 3)));
  baris('Displacement × density air ÷ density tabel (MT)', ...satu((_, h) => fmt(h.dispAir, 3)));
  for (const [k, l] of KURANG) baris(`${l} (MT)`, ...satu((x) => fmt(x[k] || 0, 3)));
  baris('Displacement bersih (MT)', ...satu((_, h) => fmt(h.bersih, 3)), true);
  if (isNum(r.konstanta)) { doc.text(`Konstanta kapal ${fmt(r.konstanta, 3)} MT (displacement bersih saat kosong dikurangi lightship)`, X0, y, { size: 9 }); y += 13; }
  y += 6; doc.rect(X0, y, X1 - X0, 26);
  doc.text('BERAT MUATAN', X0 + 10, y + 17, { size: 11, font: 'bold' }); doc.text(`${fmt(r.muatan, 3)} MT`, X1 - 10, y + 17, { size: 13, font: 'bold', align: 'right' });
  y += 50;
  doc.text('Mengetahui,', X0, y, { size: 9.5 }); doc.text('Disusun oleh,', K1 - 90, y, { size: 9.5 });
  y += 55; doc.line(X0, y, X0 + 170, y, 0.5);
  doc.text('Nakhoda/Wakil Pihak Kapal', X0, y + 11, { size: 9 });
  doc.text(d.petugas?.nama || '', K1 - 90, y - 4, { size: 9.5, font: 'bold' }); doc.line(K1 - 90, y, X1, y, 0.5);
  if (d.petugas?.nip) doc.text(`NIP ${nipSpasi(d.petugas.nip)}`, K1 - 90, y + 11, { size: 9 });
  doc.text('Dihitung dengan SMARTS dari data yang diisi petugas. SMARTS bukan aplikasi resmi DJBC. Dokumen ini tidak memiliki kode cek.', doc.W / 2, doc.H - 28, { size: 7, align: 'center' });
  return doc;
}
