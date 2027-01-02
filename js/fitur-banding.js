// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Bandingkan Jumlah: hasil ukur di satu laporan dengan jumlah di dokumen atau di tangki kapal.
// Hanya untuk dilihat: tidak mengubah laporan, tidak dicetak, dan tidak ikut ke kode QR. Selisihnya ditampilkan tanpa dinilai wajar atau tidak.
import { hasil, kolomTangki, kunciKapal, sah } from './draft.js';
import { tampakRibuan } from './bantuan.js';
import { esc, fmt, isNum, parseNum, round, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { $, $$, byId, S } from './inti.js';
import { saveSettings } from './data.js';
import { sheet } from './lembar.js';
import { pilihSeg } from './layar.js';

/** Selisih hasil ukur dari pembandingnya (MT) dan persennya terhadap pembanding; null bila pembandingnya belum ada. */
export function selisih(ukur, banding) {
  if (!isNum(ukur) || !(banding > 0)) return null;
  const beda = round(ukur - banding, 3);
  return { beda, persen: round((beda / banding) * 100, 3) };
}
/** Jumlah dokumen yang diketik menjadi MT: { mt } atau { salah } bila bukan angka, tidak lebih dari 0, atau titik ribuannya meragukan. */
export function bacaJumlah(teks, satuan) {
  const t = String(teks || '').trim();
  if (!t) return { mt: NaN };
  const v = parseNum(t);
  if (!isNum(v)) return { mt: NaN, salah: 'Jumlah dokumen bukan angka' };
  if (tampakRibuan(t)) return { mt: NaN, salah: `Jumlah dokumen "${t}" terbaca ${fmt(v, 3, true)} ${satuan}. Bila titiknya pemisah ribuan, ketik ${t.replace('.', '')} tanpa titik.` };
  if (v <= 0) return { mt: NaN, salah: 'Jumlah dokumen harus lebih dari 0' };
  return { mt: satuan === 'KGM' ? round(v / 1000, 6) : v };
}

const HARI = 864e5;
/**
 * Sounding tangki muatan satu kapal, dengan usulan 'sebelum' atau 'sesudah' muat. Yang diusulkan hanya sounding paling jauh dua hari dari `rentang`
 * (waktu sounding di laporannya): per tangki, yang paling awal = sebelum dan yang paling akhir = sesudah; yang hanya satu = sesudah.
 */
export function usulTangki(sounding, nama, rentang = []) {
  const jam = rentang.map((w) => Date.parse(w)).filter(isNum);
  const [dari, sampai] = [Math.min(...jam) - 2 * HARI, Math.max(...jam) + 2 * HARI];
  const list = sounding.filter((s) => s.input?.objek === 'kapal' && kunciKapal(s.namaKapal) === kunciKapal(nama) && !kolomTangki(s.isiTangki))
    .map((s) => ({ id: s.id, no: s.noTangki || '-', isi: s.isiTangki || '', waktu: s.waktu, tz: s.tz, mt: isNum(s.hasil?.massaMT) ? s.hasil.massaMT : NaN, saat: '' }))
    .sort((a, b) => a.no.localeCompare(b.no, 'id', { numeric: true }) || String(a.waktu).localeCompare(String(b.waktu)));
  const grup = new Map();
  for (const x of list) {
    x.dekat = Date.parse(x.waktu) >= dari && Date.parse(x.waktu) <= sampai;
    if (!x.dekat || !isNum(x.mt)) continue;
    const k = kunciKapal(x.no) || x.no;
    grup.set(k, [...(grup.get(k) || []), x]);
  }
  for (const g of grup.values()) { if (g.length > 1) g[0].saat = 'sebelum'; g.at(-1).saat = 'sesudah'; }
  return list;
}
/** Muatan di kapal = jumlah sesudah − jumlah sebelum. Tangki yang dipilih dua kali di saat yang sama membuat jumlahnya salah, jadi ditahan. */
export function muatanTangki(list) {
  const jumlah = (saat) => list.filter((x) => x.saat === saat && isNum(x.mt));
  const kunci = (x) => kunciKapal(x.no) || x.no;
  const [a, b] = [jumlah('sebelum'), jumlah('sesudah')];
  const ganda = [...new Set([a, b].flatMap((l) => l.filter((x, i) => l.findIndex((y) => kunci(y) === kunci(x)) !== i).map((x) => x.no)))];
  const total = (l) => round(l.reduce((s, x) => s + x.mt, 0), 3);
  const mt = b.length && !ganda.length ? round(total(b) - total(a), 3) : NaN;
  return { sebelum: total(a), sesudah: total(b), mt, ganda, tanpaSesudah: a.filter((x) => !b.some((y) => kunci(y) === kunci(x))).map((x) => x.no) };
}

const MAKS_CATATAN = 200; // jumlah dokumen diingat di perangkat ini saja, di luar rekaman laporannya
async function ingat(id, teks, satuan) {
  const { [id]: _, ...lain } = S.settings.banding || {};
  const isi = Object.entries(lain).slice(-(MAKS_CATATAN - 1));
  if (teks.trim()) isi.push([id, { teks: teks.trim(), satuan }]);
  await saveSettings({ banding: Object.fromEntries(isi) });
}

const angkaMt = (v) => `${fmt(v, 3)} MT`;
const tanda = (v, d) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), d)}`;
const baris = (l, v, kelas = '') => `<div class="rekap-baris ${kelas}"><div>${l}</div><div class="item-value" data-tetap>${v}</div></div>`;
/** Jumlah dokumen sekitar seribu kali hasil ukur (atau sebaliknya): satuannya tertukar. */
export function satuanTertukar(ukur, banding, satuan) {
  const x = banding / ukur;
  if (satuan === 'MT' && x > 500 && x < 2000) return 'Jumlah dokumen sekitar 1.000 kali hasil ukur. Mungkin satuannya KGM.';
  if (satuan === 'KGM' && x > 1 / 2000 && x < 1 / 500) return 'Jumlah dokumen sekitar seperseribu hasil ukur. Mungkin satuannya MT.';
  return '';
}
/** Satu angka dengan batang sepanjang nilainya terhadap yang terbesar. Digambar sebagai SVG karena CSP melarang gaya di dalam HTML. */
const batang = ([ikon, nama], v, maks, kelas) => `<div class="bj-batang ${kelas}"><span class="bj-nama">${ikon}<span>${nama}</span></span><b data-tetap>${angkaMt(v)}</b>
  <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="bj-alas" width="100" height="10"/><rect width="${round(Math.max(0, v / maks) * 100, 2)}" height="10"/></svg></div>`;
/** Hasil banding: dua batang, lalu selisihnya di tengah. ukurnya dan dasar = [ikon, nama]. Warnanya netral, karena selisihnya tidak dinilai. */
function htmlSelisih(ukur, banding, ukurnya, dasar) {
  const x = selisih(ukur, banding);
  if (!x) return '';
  const maks = Math.max(ukur, banding);
  return `<div class="bj-hasil">${batang(ukurnya, ukur, maks, 'bj-ukur')}${batang(dasar, banding, maks, 'bj-dasar')}
    <div class="bj-beda"><span class="bj-nama">Selisih</span><b data-tetap>${tanda(x.beda, 3)} MT</b><small data-tetap>${tanda(round(x.beda * 1000, 0), 0)} KGM</small>
      <p class="bj-persen"><span>Persen dari pembanding</span> <b data-tetap>${tanda(x.persen, 3)}%</b></p></div>
    <p class="bj-kalimat">${x.beda === 0 ? 'Hasil ukur sama dengan pembandingnya.' : x.beda > 0 ? 'Hasil ukur melebihi pembandingnya.' : 'Hasil ukur kurang dari pembandingnya.'}</p></div>`;
}

/** jenis: 'laporan' (Laporan BA sounding) atau 'draft' (Laporan Berat Muatan). */
export function bukaBanding(jenis, id) {
  const r = byId(S[jenis], id);
  if (!r) return;
  const ba = jenis === 'laporan';
  const h = ba ? null : hasil(r);
  const ukur = ba ? r.totalMT : sah(r, h) ? h.muatan : NaN;
  if (!isNum(ukur)) return;
  const namaUkur = ba ? [I.tank, 'Hasil sounding'] : [I.kapal, 'Berat muatan'];
  const lama = S.settings.banding?.[id];
  let satuan = lama?.satuan === 'KGM' ? 'KGM' : 'MT';
  // tangki kapal: semua kapal yang punya sounding tangki muatan
  const kapal = new Map();
  if (ba) for (const s of S.sounding) if (s.input?.objek === 'kapal' && s.namaKapal && !kolomTangki(s.isiTangki)) kapal.set(kunciKapal(s.namaKapal), s.namaKapal);
  const waktu = ba ? r.pairs.flatMap((p) => [p.awal?.waktu, p.akhir?.waktu]).filter(Boolean) : [];
  const sarkut = kunciKapal(r.sarkut);
  let pilih = [...kapal.keys()].find((k) => sarkut && (sarkut === k || ` ${sarkut} `.includes(` ${k} `))) || '';
  let tangki = pilih ? usulTangki(S.sounding, pilih, waktu) : [];
  let semua = false;
  document.querySelectorAll('#toast-root .toast.ok').forEach((x) => x.remove()); // kabar 'tersimpan' menutupi judul dan tombol tutupnya
  sheet({
    title: 'Bandingkan Jumlah',
    body: `${ba ? `<div class="subtab jenis-lap bj-tab" id="bdSeg" role="tablist" aria-label="Pembanding">${[['dokumen', 'Dokumen', I.doc], ['kapal', 'Tangki kapal', I.kapal]].map(([k, l, ikon], i) =>
      `<button type="button" role="tab" aria-selected="${!i}" data-p="${k}" class="${i ? '' : 'active'}"><i>${ikon}</i><span>${l}</span></button>`).join('')}</div>` : ''}
      <div id="bdDokumen"><div class="field"><label for="bdJumlah">Jumlah di dokumen</label><div class="bj-isian"><input class="input num" id="bdJumlah" inputmode="decimal" autocomplete="off"
        value="${esc(lama?.teks || '')}" placeholder="5800"><div class="seg" id="bdSatuan" role="radiogroup" aria-label="Satuan">${['MT', 'KGM'].map((u) =>
          `<button type="button" role="radio" aria-checked="${u === satuan}" data-u="${u}" class="${u === satuan ? 'active' : ''}" data-tetap>${u}</button>`).join('')}</div></div></div>
        <p class="tiny muted rekap-ket">Misalnya dari Bill of Lading, PEB, atau invoice. Angkanya diingat di perangkat ini.</p></div>
      <div id="bdKapal" hidden></div>
      <div id="bdHasil" aria-live="polite"></div>
      <p class="tiny muted rekap-ket">Hanya tampil di layar. Tidak dicetak, tidak ikut ke kode QR, dan tidak menilai apakah selisihnya wajar.</p>`,
    foot: '<button class="btn" data-close>Tutup</button>',
    onMount: (el) => {
      let mode = 'dokumen';
      const tulis = () => {
        const out = $('#bdHasil', el);
        if (mode === 'dokumen') {
          const x = bacaJumlah($('#bdJumlah', el).value, satuan);
          $('#bdJumlah', el).classList.toggle('invalid', !!x.salah);
          const pesan = x.salah || satuanTertukar(ukur, x.mt, satuan);
          out.innerHTML = `${pesan ? `<div class="alert warn">${I.warn}<span>${esc(pesan)}</span></div>` : ''}${x.salah ? '' : htmlSelisih(ukur, x.mt, namaUkur, [I.doc, 'Jumlah di dokumen'])}`;
          return;
        }
        const x = muatanTangki(tangki);
        const pesan = [
          x.ganda.length && `Tangki ${x.ganda.join(', ')} dipilih lebih dari sekali pada saat yang sama. Sisakan satu.`,
          x.mt <= 0 && 'Jumlah sesudah muat tidak lebih besar daripada sebelum muat. Mungkin tertukar.',
          !x.ganda.length && x.tanpaSesudah.length && `Tangki ${x.tanpaSesudah.join(', ')} hanya dipilih sebelum muat, jadi sesudahnya dihitung 0.`,
        ].filter(Boolean);
        out.innerHTML = `${pesan.map((p) => `<div class="alert warn">${I.warn}<span>${esc(p)}</span></div>`).join('')}${isNum(x.mt)
          ? `${baris('Sebelum muat', angkaMt(x.sebelum))}${baris('Sesudah muat', angkaMt(x.sesudah))}` : ''}${htmlSelisih(ukur, x.mt, namaUkur, [I.kapal, 'Muatan di tangki kapal'])}`;
      };
      const gambarKapal = () => {
        const tampil = tangki.filter((x) => semua || x.dekat || x.saat); const sisa = tangki.length - tampil.length;
        $('#bdKapal', el).innerHTML = !kapal.size
          ? '<p class="small muted">Belum ada sounding tangki kapal yang berisi muatan. Hitung dan simpan dulu dari menu Sounding, pilih Tangki Kapal.</p>'
          : `<div class="field"><label for="bdNama">Kapal</label><select class="input" id="bdNama"><option value="">Pilih kapal</option>${[...kapal].map(([k, n]) =>
            `<option value="${esc(k)}" ${k === pilih ? 'selected' : ''} data-tetap>${esc(n)}</option>`).join('')}</select></div>
            ${pilih ? `<p class="tiny muted rekap-ket">Pilihannya diisi menurut waktu sounding. Periksa lagi sebelum memakai hasilnya.</p>${tampil.map((x) =>
              `<div class="rekap-baris"><div><b>Tangki ${esc(x.no)}</b><div class="tiny muted" data-tetap>${esc([waktuPendek(x.waktu, x.tz), x.isi].filter(Boolean).join(' · '))}</div>
                <div class="tiny muted">${isNum(x.mt) ? `<span data-tetap>${angkaMt(x.mt)}</span>` : 'Tanpa berat, tidak dihitung'}</div></div>
                <select class="input bd-saat" data-id="${esc(x.id)}" aria-label="Dipakai sebagai" ${isNum(x.mt) ? '' : 'disabled'}>${[['', 'Tidak dipakai'], ['sebelum', 'Sebelum muat'], ['sesudah', 'Sesudah muat']].map(([v, l]) =>
                  `<option value="${v}" ${v === x.saat ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('')}
              ${sisa ? `<button type="button" class="btn sm ghost" id="bdSemua">Tampilkan ${sisa} sounding di waktu lain</button>` : ''}` : ''}`;
        tulis();
      };
      $('#bdSeg', el)?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-p]');
        if (!b || b.dataset.p === mode) return;
        pilihSeg($('#bdSeg', el), b); mode = b.dataset.p;
        $('#bdDokumen', el).hidden = mode !== 'dokumen'; $('#bdKapal', el).hidden = mode === 'dokumen';
        if (mode === 'kapal') gambarKapal(); else tulis();
      });
      $('#bdSatuan', el).onclick = (e) => {
        const b = e.target.closest('[data-u]');
        if (!b) return;
        satuan = b.dataset.u;
        pilihSeg($('#bdSatuan', el), b); // kapsulnya ikut bergeser
        $$('button', $('#bdSatuan', el)).forEach((x) => x.setAttribute('aria-checked', x === b));
        tulis(); ingat(id, $('#bdJumlah', el).value, satuan);
      };
      $('#bdJumlah', el).oninput = tulis;
      $('#bdJumlah', el).onchange = (e) => ingat(id, e.target.value, satuan);
      $('#bdKapal', el).onchange = (e) => {
        if (e.target.id === 'bdNama') { pilih = e.target.value; semua = false; tangki = pilih ? usulTangki(S.sounding, pilih, waktu) : []; gambarKapal(); return; }
        const x = tangki.find((t) => t.id === e.target.dataset.id);
        if (x) { x.saat = e.target.value; tulis(); }
      };
      $('#bdKapal', el).onclick = (e) => { if (e.target.closest('#bdSemua')) { semua = true; gambarKapal(); } };
      tulis();
    },
  });
}
