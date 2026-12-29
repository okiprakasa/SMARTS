// Menu Sounding: menggambar kalkulator dan memasang tombolnya. Hasilnya ditulis hitung-hasil.js.
import { pasangPembacaAngka } from './angka.js';
import { CONTOH } from './bantuan.js';
import { transisi } from './gerak.js';
import { tandaiKalkulator } from './tandai-istilah.js';
import { renderInstallBanner } from './pasang.js';
import { fmtRaw, isNum, nowLocalIso, parseNum } from './util.js';
import { I } from './ikon.js';
import { $, $$, byId, KALKULATOR, laptop, main, S } from './inti.js';
import { saveSettings } from './data.js';
import {
  bukaButuhBantuan, bukaContohLaporan, bukaMasukan, bukaPanduan, bukaPeriksa, bukaSimpanSounding, bukaTampilan, fitur, formMaster,
} from './muat.js';
import { confirmBox, toast } from './lembar.js';
import { animasiMasuk, pilihSeg, setTopbar, tempatHasil } from './layar.js';
import { atapKeTangki, newCalc, saveDraft } from './isian.js';
import { catatBaris, isiDariTangki, KOLOM_TABEL, lastCalc, lengkapiBaris, tandaBaris } from './isian-hitung.js';
import { aturBulat, pasangPutarTangki, updateCalc } from './hitung-hasil.js';
import {
  adaYangTerbuka, aturBukaIkut, aturLangkah, aturTampilan, bukaBantuan, bukaIkut, keKolom, kelasTampilan, kolomBerikut, langkahTerbuka,
} from './hitung-langkah.js';
import { renderPengingat } from './tunda.js';
import { htmlBilahHasil, htmlKalkulator } from './hitung-html.js';

/** Bacaan tinggi yang disisihkan saat berpindah antara Tinggi cairan dan Ullage, supaya kembali utuh. Ikut hilang bila isian kalkulatornya diganti. */
const bacaanUkur = new WeakMap();

/** Sounding terakhir di tangki yang sama. Density-nya ditawarkan, tidak diisikan sendiri: barangnya bisa sudah berganti. */
function soundingTerakhir(c, editing) {
  if (c.objek === 'kapal' || c.cairan === 'minyak' || c.contoh || editing || !c.tangkiId || String(c.density).trim()) return undefined;
  return S.sounding.filter((s) => s.raw?.tangkiId === c.tangkiId && s.input?.objek !== 'kapal' && !('vcf' in s.input) && isNum(s.input?.density))
    .sort((a, b) => String(b.waktu).localeCompare(String(a.waktu)))[0];
}

export function renderHitung() {
  const c = S.calc;
  // bilah atas cukup status & tema (sama dengan menu lain) agar judul tidak terpotong; Panduan & Kosongkan ada di baris Tampilan ringkas
  setTopbar(S.editId ? 'Edit Sounding' : 'Kalkulator Sounding', laptop() ? 'Desimal pakai koma: 12.345,67' : 'Hitung barang curah dalam tangki');
  const editing = S.editId ? byId(S.sounding, S.editId) : null;
  const densLalu = soundingTerakhir(c, editing);
  main().innerHTML = htmlKalkulator(c, editing, densLalu);
  main().classList.add('with-result');
  kelasTampilan();
  gambarBilahHasil(c);
  pasangIsian();
  pasangLangkah();
  pasangPilihan();
  pasangTangki();
  pasangTabel();
  pasangDensity(densLalu);
  pasangHasil();
  pasangAlat(editing);
  renderInstallBanner();
  renderPengingat();
  $('#btnBatalEdit')?.addEventListener('click', () => batalEdit(editing));
  updateCalc();
  lengkapiBaris(S.calc);
}

function gambarBilahHasil(c) {
  $$('.resultbar').forEach((e) => e.remove());
  const bar = document.createElement('div');
  bar.className = 'resultbar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Hasil akhir');
  bar.innerHTML = htmlBilahHasil(c);
  document.body.appendChild(bar);
  tempatHasil();
}

/** Mengetik di kotak mana pun: disimpan ke isian lalu dihitung ulang. Enter pindah ke kotak berikutnya. */
function pasangIsian() {
  main().oninput = (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const [a, b] = k.split('.');
    // waktu sounding = saat bacaan pertama diketik, bukan saat sounding sebelumnya disimpan
    if (a === 't' && !S.editId && !S.calc.t.some((x) => String(x).trim())) S.calc.waktu = nowLocalIso();
    if (b !== undefined) S.calc[a][+b] = e.target.value; else S.calc[a] = e.target.value;
    if (S.calc.otomatis?.[a]) delete S.calc.otomatis[a]; // diketik sendiri: tidak lagi mengikuti tabel tersimpan
    if (a === 'airBebas') S.calc.airOto = false;
    if (KOLOM_TABEL.includes(a)) catatBaris(S.calc, a);
    e.target.classList.toggle('invalid', e.target.value.trim() !== '' && !isNum(parseNum(e.target.value)));
    saveDraft();
    updateCalc();
  };
  // angka tabel yang diketik sebelum barisnya diketahui: dicatat setelah semua terisi, bukan di tengah ketikan
  main().onchange = (e) => { if (e.target.dataset.k === 'airBebas') e.target.value = S.calc.airBebas; // dikosongkan: kembali ke angka tabel
    if (e.target.dataset.k && lastCalc?.ok) { lengkapiBaris(S.calc); saveDraft(); } };
  main().onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.dataset.k) {
      e.preventDefault();
      const inputs = $$('input[data-k]', main()).filter((x) => !x.disabled && x.offsetParent);
      const i = inputs.indexOf(e.target);
      const lanjut = inputs[i + 1];
      // kolom terakhir di langkah ini: pindah ke kolom kosong berikutnya, langkahnya ikut terbuka
      if (lanjut && lanjut.closest('.langkah') === e.target.closest('.langkah')) lanjut.focus();
      else { const l = kolomBerikut(); if (l) keKolom(l.k); else e.target.blur(); }
    }
  };
}

/** Kepala tiap langkah dan gambar tabel yang bisa dilipat. */
function pasangLangkah() {
  const ketukKepala = (e) => {
    const h = e.target.closest('.lk-kepala');
    if (!h || e.target.closest('.bantu-btn, button')) return;
    const n = +h.closest('.langkah').dataset.l;
    const buka = !langkahTerbuka(n);
    aturLangkah(n, buka);
    if (buka) h.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  $$('.lk-kepala', main()).forEach((h) => {
    h.addEventListener('click', ketukKepala);
    h.addEventListener('keydown', (e) => { if (e.target.matches('.judul-langkah') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ketukKepala(e); } });
  });
  $('#vizLipat').addEventListener('toggle', (e) => { if (S.settings.kalkPolos) S.bukaManual.viz = e.target.open; else localStorage.setItem('vizBuka', e.target.open ? '1' : '0'); });
  // semua langkah terbuka (petugas biasa menggulir ke atas untuk mengecek isian tadi);
  // langkah yang diciutkan sendiri tetap ciut selama masih sounding yang sama
  if (S.langkahJejak !== S.editId || !S.langkahTutup) S.langkahTutup = new Set();
  S.langkahJejak = S.editId;
  $$('.langkah', main()).forEach((el) => aturLangkah(+el.dataset.l, !S.langkahTutup.has(+el.dataset.l), false));
}

/** Pilihan yang mengubah susunan isian: tinggi atau ullage, barang umum atau minyak, ruang hampa atau udara. */
function pasangPilihan() {
  for (const [id, k] of [['#segUkur', 'ukur'], ['#segCairan', 'cairan'], ['#segUdara', 'udara'], ['#segAtap', 'atapTabel']]) {
    $(id)?.addEventListener('click', (e) => {
      const v = e.target.closest('button[data-v]')?.dataset.v;
      if (v === undefined || v === String(S.calc[k] || { udara: '', ukur: 'tinggi', cairan: 'umum', atapTabel: 'belum' }[k])) return;
      const ukurLama = S.calc.ukur || 'tinggi';
      S.calc[k] = k === 'udara' ? !!v : v;
      // bacaan tinggi bukan ullage, dan density suhu cairan bukan density 15 °C: jangan terbawa
      if (k === 'ukur') {
        const sisih = bacaanUkur.get(S.calc) || {};
        sisih[ukurLama] = S.calc.t;
        bacaanUkur.set(S.calc, sisih);
        S.calc.t = sisih[v] || ['', '', ''];
      } else if (k === 'cairan') S.calc.density = '';
      saveDraft(); renderHitung(); $(`${id} .active`)?.focus({ preventScroll: true });
    });
  }
}

/** Langkah 2: tangki tersimpan, tangki darat atau kapal, dan koreksi trim. */
function pasangTangki() {
  $('#selTangki')?.addEventListener('change', (e) => isiDariTangki(e.target.value));
  $('#btnTangkiBaru')?.addEventListener('click', () => {
    const { suhuKalibrasi, tinggiMeja, muai, metode } = S.calc;
    formMaster('tangki', null, (t) => isiDariTangki(t.id, { baru: true }), { suhuKalibrasi, tinggiMeja, muai, metode, ...atapKeTangki(S.calc) });
  });
  $('#segObjek').onclick = (e) => {
    const o = e.target.closest('button[data-o]')?.dataset.o;
    if (!o || o === S.calc.objek) return;
    // tabel, nomor, dan lokasi tangki darat tidak berlaku untuk kapal (dan sebaliknya); bacaan tinggi & suhu tetap
    Object.assign(S.calc, { objek: o, tangkiId: '', noTangki: '', lokasi: '', v1: '', v2: '', vFraksi: '', ullageAcuan: '', airBebas: '', airTinggi: '', airOto: false, atapBerat: '', atapTabel: '', atapAcuan: '', otomatis: {}, baris: {} });
    saveDraft(); renderHitung();
  };
  $('#btnTrimTabel')?.addEventListener('click', () => fitur('trim').then((m) => m.bukaTrim(lastCalc?.tinggiRata, (mm) => {
    S.calc.koreksiTrim = $('#f-koreksiTrim').value = fmtRaw(mm); saveDraft(); updateCalc();
  })).catch(() => toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err')));
  // papan angka HP sering tanpa tombol minus
  $('#btnTanda')?.addEventListener('click', () => {
    const inp = $('#f-koreksiTrim');
    const v = inp.value.trim();
    inp.value = v.startsWith('-') ? v.slice(1) : `-${v}`;
    S.calc.koreksiTrim = inp.value;
    saveDraft(); updateCalc(); inp.focus();
  });
}

/** Langkah 3: metode tabel dan gambar baris yang dibaca. */
function pasangTabel() {
  $('#segMetode').onclick = (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b) return;
    if (S.calc.metode === b.dataset.m) return;
    S.calc.metode = b.dataset.m;
    pilihSeg($('#segMetode'), b);
    $$('#segMetode [role=radio]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    saveDraft();
    updateCalc();
    // tunjukkan kolom yang berganti (V2 <-> Fraksi) tepat di bawah pilihan
    const baru = $(b.dataset.m === 'fraksi' ? '#wrapVf' : '#wrapV2');
    baru.classList.toggle('sorot-ganti', false); void baru.offsetWidth; baru.classList.toggle('sorot-ganti', true);
  };
  pasangPutarTangki();
  $('#viz').onclick = (e) => {
    const b = e.target.closest('[data-go]');
    if (b) keKolom(b.dataset.go);
  };
}

/** Langkah 4: asal density, density terakhir, dan pembandingnya. */
function pasangDensity(densLalu) {
  $('#densPilih').onclick = (e) => {
    const b = e.target.closest('button[data-d]');
    if (!b || b.dataset.d === S.calc.densAsal) return;
    S.calc.densAsal = b.dataset.d;
    saveDraft();
    updateCalc();
    animasiMasuk($(b.dataset.d === 'lab' ? '#densLab' : '#densCairan'), b.dataset.d === 'lab' ? 1 : -1);
  };
  $('#btnDensLalu')?.addEventListener('click', () => {
    S.calc.density = $('#f-density').value = fmtRaw(densLalu.input.density);
    $('#btnDensLalu').remove(); saveDraft(); updateCalc();
  });
  $('#densBanding')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-j]');
    if (!b) return;
    S.calc.jenisId = S.calc.jenisId === b.dataset.j ? '' : b.dataset.j; // ketuk lagi untuk melepas
    saveDraft(); updateCalc();
  });
}

/** Kotak rincian, bilah hasil, dan tombol di bawah kalkulator. */
function pasangHasil() {
  // Rincian Perhitungan & koefisien density: terbuka, kecuali Tampilan ringkas aktif. Bisa dibuka/tutup sendiri tanpa mengubah sakelar.
  $('#btnDetail').onclick = () => { S.bukaManual.detail = !bukaIkut('detail'); aturBukaIkut(); };
  $('#koefLipat').addEventListener('toggle', (e) => { if (e.target.open !== bukaIkut('koef')) S.bukaManual.koef = e.target.open; });
  $('#btnBulat').onclick = () => aturBulat(!S.bulatBuka); // tertutup sampai dibuka sendiri
  $('#btnLaporKeliru').onclick = () => bukaMasukan('bug');
  $('#btnContohJadi').onclick = () => bukaContohLaporan();
  $('#btnSimpan').onclick = bukaSimpanSounding;
  $('#rMain').onclick = () => { const k = kolomBerikut()?.k || tandaBaris(S.calc, lastCalc?.tabel)[0]?.k; if (k) keKolom(k); };
  for (const k of KOLOM_TABEL) document.getElementById(`hint-${k}`).onclick = (e) => { if (e.target.closest('button')) { catatBaris(S.calc, k); saveDraft(); updateCalc(); } };
}

/** Lipat atau buka keempat langkah dan kedua kartu rincian sekaligus: masih ada yang terbuka = lipat semua, selain itu = buka semua. */
function lipatSemua() {
  const buka = !adaYangTerbuka();
  transisi(() => {
    for (let n = 1; n <= 4; n++) aturLangkah(n, buka, false);
    S.bukaManual.detail = buka;
    aturBukaIkut();
    aturBulat(buka);
  });
}

async function kosongkan() {
  if (S.calc.contoh) { selesaiContoh(); return; }
  if (await confirmBox('Kosongkan semua isian kalkulator?', { ok: 'Kosongkan', title: 'Kosongkan Kalkulator', ikon: I.reset })) {
    S.calc = newCalc(); S.editId = null; saveDraft(); renderHitung();
  }
}

/** Baris alat di atas kalkulator, tombol bantuan "?", dan petunjuk. */
function pasangAlat(editing) {
  $$('[data-bantu]', main()).forEach((b) => { b.onclick = () => bukaBantuan(b.dataset.bantu); });
  tandaiKalkulator(main());
  pasangPembacaAngka(main(), () => KALKULATOR.includes(S.tab) && !S.view);
  $('#btnContohSelesai')?.addEventListener('click', selesaiContoh);
  $('#btnPeriksa').onclick = () => bukaPeriksa();
  // petunjuk disembunyikan lewat CSS (main.ringkas), jadi isian dan langkah yang diciutkan tidak berubah
  $$('[data-petunjuk]', main()).forEach((b) => { b.onclick = () => aturTampilan('lengkap'); });
  $$('[data-sembunyi]', main()).forEach((b) => { b.onclick = () => aturTampilan('ringkas'); });
  $('#btnReset').onclick = kosongkan;
  const aksi = { contoh: !(S.calc.contoh || editing) && isiContoh, lipat: lipatSemua, terbuka: adaYangTerbuka };
  $('#btnTampil').onclick = () => bukaTampilan(aksi);
  $('#btnHelp').onclick = () => bukaButuhBantuan('', aksi);
  $('#btnPanduanAjak')?.addEventListener('click', () => bukaPanduan());
  $('#btnPanduanTutup')?.addEventListener('click', async () => { await saveSettings({ panduanDilihat: true }); renderHitung(); });
}

/** Batal mengedit: isian kembali kosong, data tersimpan tidak berubah. Ditanya dulu bila sudah ada yang diubah. */
async function batalEdit(editing) {
  const asli = { ...newCalc(), ...(editing.raw || {}) };
  const berubah = [...Object.keys(editing.raw || {}), 'airTinggi', 'atapBerat', 'atapAcuan'].some( // data lama belum punya kolom ini
    (k) => k !== 'baris' && JSON.stringify(asli[k]) !== JSON.stringify(S.calc[k]));
  if (berubah && !(await confirmBox('Buang perubahan ini?', {
    ok: 'Buang', batal: 'Lanjut mengedit', danger: true, title: 'Batal Mengedit', ikon: I.edit,
    akibat: [['aman', 'Data yang sudah tersimpan tetap seperti semula']],
  }))) return;
  S.calc = newCalc(); S.editId = null; saveDraft(); renderHitung();
  window.scrollTo({ top: 0 });
}

/** Mode latihan: isi semua kolom dengan contoh. Isian yang sedang dikerjakan dititipkan dan kembali saat latihan selesai. */
export function isiContoh() {
  const c = S.calc;
  const adaIsi = [...c.t, ...c.s, c.suhuKalibrasi, c.tinggiMeja, c.muai, c.v1, c.v2, c.vFraksi, c.density, c.rhoLab, c.suhuLab, c.ullageAcuan, c.airBebas, c.atapBerat, c.vcf, c.bsw].some((v) => String(v).trim());
  S.calc = { ...newCalc({ metode: c.metode }), ...CONTOH, t: [...CONTOH.t], s: [...CONTOH.s], contoh: true, asli: adaIsi ? c : null };
  saveDraft();
  renderHitung();
  if (adaIsi) toast('Data contoh terisi. Isian Anda kembali setelah contoh selesai.', 'ok'); // selebihnya sudah dijelaskan bilah ungu
}

export function selesaiContoh() {
  const { asli } = S.calc;
  S.calc = asli || newCalc();
  saveDraft();
  renderHitung();
  window.scrollTo({ top: 0 });
  toast(asli ? 'Contoh selesai. Isian Anda sebelumnya dikembalikan.' : 'Contoh selesai. Silakan isi data sebenarnya.', 'ok');
}
