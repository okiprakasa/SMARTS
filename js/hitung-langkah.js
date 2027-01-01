// Menu Sounding: tampilan lengkap, ringkas, atau polos, langkah yang bisa dilipat, dan kolom berikutnya yang perlu diisi.
import { BANTUAN } from './bantuan.js';
import { aturPil, transisi } from './gerak.js';
import { tandaiIstilah } from './tandai-istilah.js';
import { htmlSingkatan } from './singkatan.js';
import { fmt, fmtRaw, isNum, parseNum } from './util.js';
import { I } from './ikon.js';
import { $, $$, KALKULATOR, laptop, main, S } from './inti.js';
import { saveSettings } from './data.js';
import { sheet } from './lembar.js';
import { bukaPanduan } from './muat.js';
import { animasiMasuk } from './layar.js';
import { adaAir, lastCalc, trimKeliru } from './isian-hitung.js';

/** Tampilan Kalkulator: lengkap, ringkas (tanpa petunjuk), atau polos (tanpa petunjuk dan gambar). Ringkas di HP dan di laptop diingat terpisah: di HP bawaannya ringkas, di laptop lengkap. */
const kunciRingkas = () => (laptop() ? 'kalkRingkasLaptop' : 'kalkRingkas');
export const tampilanKalk = () => (S.settings.kalkPolos ? 'polos' : S.settings[kunciRingkas()] ? 'ringkas' : 'lengkap');
export const PILIHAN_TAMPILAN = () => [['lengkap', 'Lengkap'], ['ringkas', 'Ringkas'], ['polos', 'Polos']];
export const KET_TAMPILAN = 'Lengkap: dengan gambar dan petunjuk. Ringkas: tanpa petunjuk. Polos: hanya isian dan hasil.';

export function kelasTampilan() {
  const t = tampilanKalk();
  main().classList.toggle('ringkas', t !== 'lengkap'); // polos = ringkas tanpa gambar
  main().classList.toggle('polos', t === 'polos');
  for (const b of $$('.seg-tampil [data-tampil]', main())) {
    b.classList.toggle('active', b.dataset.tampil === t);
    b.setAttribute('aria-checked', b.dataset.tampil === t);
  }
}

export function aturTampilan(t) {
  S.settings.kalkPolos = t === 'polos';
  const k = kunciRingkas();
  if (t !== 'polos') S.settings[k] = t === 'ringkas';
  S.bukaManual = {}; // sakelar diubah: kotak yang ikut ringkas kembali mengikuti sakelar
  if (KALKULATOR.includes(S.tab) && !S.view) transisi(() => { kelasTampilan(); aturBukaIkut(); aturPil(); });
  return saveSettings({ kalkPolos: S.settings.kalkPolos, [k]: S.settings[k] });
}

/** Pilihan Lengkap | Ringkas | Polos di atas kalkulator (HP), ajakan "Tampilkan Petunjuk", dan tautan alur di kotak biru. */
export function pasangPetunjuk() {
  $$('.seg-tampil [data-tampil]', main()).forEach((b) => { b.onclick = () => aturTampilan(b.dataset.tampil); });
  $$('[data-petunjuk]', main()).forEach((b) => { b.onclick = () => aturTampilan('lengkap'); });
  $$('[data-alur]', main()).forEach((b) => { b.onclick = () => bukaPanduan(b.dataset.alur); });
}

/** Tombol Lipat di atas kalkulator (HP): menjadi Buka saat semuanya sudah terlipat. */
export function tandaiLipat(terbuka) {
  const b = $('#btnLipat, #dsLipat', main());
  if (!b || b.dataset.buka === String(!terbuka)) return;
  b.dataset.buka = !terbuka;
  b.title = terbuka ? 'Lipat semua langkah' : 'Buka semua langkah';
  b.innerHTML = `${terbuka ? I.lipat : I.bentang}<span>${terbuka ? 'Lipat' : 'Buka'}</span>`;
}

/** Kotak yang ikut Tampilan ringkas: terbuka bila ringkas mati, kecuali dibuka/ditutup sendiri (S.bukaManual). */
export const bukaIkut = (k) => S.bukaManual?.[k] ?? petunjukTampil();

/** Kotak bantuan di Draft Survey (details[data-bantu]): tertutup saat petunjuk disembunyikan; selain itu terbuka sampai ditutup sendiri, dan pilihannya diingat perangkat. */
const petunjukTampil = () => tampilanKalk() === 'lengkap';

/** "Baris mana yang dibaca di tabel?": di tampilan polos tertutup sampai dibuka sendiri; barisnya tetap tertulis di judulnya. */
export const vizTerbuka = () => (S.settings.kalkPolos ? !!S.bukaManual?.viz : localStorage.getItem('vizBuka') !== '0');
export const bukaBantu = (id) => (petunjukTampil() ? !localStorage.getItem(`${id}Tutup`) : !!S.bukaManual?.[id]);

export function ingatBantu(id, buka) {
  if (!petunjukTampil()) S.bukaManual[id] = buka;
  else if (buka) localStorage.removeItem(`${id}Tutup`); else localStorage.setItem(`${id}Tutup`, '1');
}

export function aturBukaIkut() {
  $$('details[data-bantu]', main()).forEach((b) => { b.open = bukaBantu(b.id); });
  const v = $('#vizLipat'); if (v && v.open !== vizTerbuka()) v.open = vizTerbuka();
  const d = bukaIkut('detail');
  tandaiLipat(adaYangTerbuka());
  $('#detailWrap')?.classList.toggle('hidden', !d);
  const b = $('#btnDetail');
  b?.setAttribute('aria-expanded', d);
  const k = $('#koefLipat');
  if (k && k.open !== bukaIkut('koef')) k.open = bukaIkut('koef');
}

/** Langkah (1–4) tempat sebuah kolom Kalkulator berada. */
export const langkahKolom = (k) => (/^[ts]\./.test(k) || k === 'ullageAcuan'
  ? 1
  : ['suhuKalibrasi', 'tinggiMeja', 'muai', 'koreksiTrim'].includes(k)
  ? 2
  : ['v1', 'v2', 'vFraksi', 'airTinggi', 'airBebas', 'atapBerat', 'atapAcuan'].includes(k)
  ? 3
  : 4);

/** Semua langkah terbuka sejak awal; petugas boleh menciutkan langkah mana saja jadi satu baris ringkasan. */
export const langkahTerbuka = (n) => !S.langkahTutup?.has(n);
export const adaYangTerbuka = () => [1, 2, 3, 4].some(langkahTerbuka) || bukaIkut('detail') || !!S.bulatBuka;

export function aturLangkah(n, buka, animasi = true) {
  const el = $(`.langkah[data-l="${n}"]`, main());
  if (!el) return;
  S.langkahTutup ||= new Set();
  if (buka) S.langkahTutup.delete(n); else S.langkahTutup.add(n);
  const tadi = !el.classList.contains('tutup');
  el.classList.toggle('tutup', !buka);
  $('.judul-langkah', el).setAttribute('aria-expanded', buka);
  if (buka && !tadi && animasi) animasiMasuk(el, 1);
  tandaiLipat(adaYangTerbuka());
}

export function keKolom(k) {
  const l = langkahKolom(k);
  if (!langkahTerbuka(l)) aturLangkah(l, true);
  const inp = document.getElementById(`f-${k}`);
  inp?.focus({ preventScroll: true });
  inp?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

/** Kolom atap apung hanya ditunjuk bila salah satunya sudah diisi. */
function kolomAtap(c) {
  const ada = (v) => String(v ?? '').trim() !== ''; const acuan = c.atapTabel === 'sudah';
  if (c.objek === 'kapal' || !(ada(c.atapBerat) || (acuan && ada(c.atapAcuan)))) return [];
  return [['atapBerat', 'berat atap apung'], ...(acuan ? [['atapAcuan', 'density acuan atap']] : [])];
}

/** Kolom pertama yang masih kosong atau bukan angka, sesuai urutan kerja di lapangan. */
export function kolomBerikut(semua = false) {
  const c = S.calc;
  const tb = lastCalc?.tabel;
  const fraksi = c.metode === 'fraksi';
  // satu bacaan sudah cukup; bacaan lain hanya ditunjuk bila isinya bukan angka
  const bacaan = (a, nama) => nama.map((n, i) => [`${a}.${i}`, n])
    .filter((_, i) => String(c[a][i]).trim() || (!i && !c[a].some((v) => isNum(parseNum(v)))));
  const urut = [...(c.ukur === 'ullage'
    ? [['ullageAcuan', 'tinggi acuan'], ...bacaan('t', ['ullage simplo', 'ullage duplo', 'ullage triplo'])]
    : bacaan('t', ['tinggi simplo', 'tinggi duplo', 'tinggi triplo'])), ...bacaan('s', ['suhu atas', 'suhu tengah', 'suhu bawah']),
    ...(c.objek === 'kapal' ? (trimKeliru(c) ? [['koreksiTrim', 'koreksi trim/list']] : [])
      : [['suhuKalibrasi', 'suhu kalibrasi'], ['tinggiMeja', 'tinggi meja ukur'], ['muai', 'koefisien muai']]),
    ['v1', tb ? `tabel baris ${fmt(tb.cmM, 2)} m` : 'tabel kalibrasi'],
    ...(fraksi
      ? (tb?.sisaMm === 0 ? [] : [['vFraksi', tb ? `tabel fraksi ${fmtRaw(tb.sisaMm)} mm` : 'tabel fraksi']])
      : tb?.sisaMm === 0 && !String(c.v2).trim()
      ? []
      : [['v2', tb ? `tabel baris ${fmt(tb.nextCmM, 2)} m` : 'tabel berikutnya']]),
    ...(c.cairan === 'minyak'
      ? [['density', 'density 15 °C'], ['vcf', 'VCF'], ...(String(c.bsw).trim() ? [['bsw', 'BSW']] : [])]
      : c.densAsal === 'lab'
      ? [['rhoLab', 'density laboratorium'], ['suhuLab', 'suhu pengujian'], ['koefDens', 'perubahan density per °C']]
      : [['density', 'density']]), ...(String(c.airBebas || '').trim() || adaAir(c) ? [['airBebas', 'volume air bebas']] : []), ...kolomAtap(c)];
  const kosong = urut.filter(([k]) => { const [a, b] = k.split('.'); return !isNum(parseNum(b === undefined ? c[a] : c[a][+b])); });
  if (semua) return kosong.map(([k]) => k);
  const x = kosong[0];
  return x ? { k: x[0], label: x[1] } : null;
}

export function bukaBantuan(k) {
  const b = BANTUAN[k];
  sheet({
    title: b.j,
    body: `${htmlSingkatan([b.j, b.apa, b.cari, b.awas].join(' '))}<div class="bantu-isi"><p>${b.apa}</p><h4>${b.h || 'Dari mana angkanya?'}</h4><p>${b.cari}</p>
      ${b.awas ? `<div class="alert warn">${I.warn}<span>${b.awas}</span></div>` : ''}</div>`,
    foot: '<button class="btn" data-close>Mengerti</button>',
    onMount: (el) => {
      el.classList.add('sheet-bantu'); // ikut tertutup oleh "Tutup semua" di pop-up istilah
      tandaiIstilah(el, '.bantu-isi');
      // isi istilah dimuat saat dibutuhkan; tanpa internet dan belum tersimpan, penjelasannya tetap tampil
      import('./istilah.js').then((m) => {
        const terkait = m.htmlTerkait(k);
        if (terkait) $('.bantu-isi', el).insertAdjacentHTML('afterend', `<h4 class="terkait-judul">Istilah terkait</h4>${terkait}`);
      }).catch((e) => console.warn('istilah', e));
    },
  });
}
