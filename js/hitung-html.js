// Tampilan menu Sounding: HTML tiap langkah, kotak hasil, dan bilah bawah. Tombolnya dipasang di hitung.js.
import { BANTUAN, CONTOH } from './bantuan.js';
import { esc, fmtRaw, isNum, parseNum, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { byId, MAC, S, umum } from './inti.js';
import { htmlCatatanKeliru, opt, TOMBOL_TANDA } from './lembar.js';
import { KET_ACUAN } from './hitung-hasil.js';
import { htmlAtapApung } from './viz.js';
import { bukaIkut, PILIHAN_TAMPILAN, tampilanKalk, vizTerbuka } from './hitung-langkah.js';
import { catatanViz, catatanVizKapal, catatanVizUllage } from './viz.js';
import { PENGANTAR_BULAT } from './pembulatan.js';
import { htmlTombolContoh, ke } from './muat.js';

/** Satu kalimat di bawah pilihan tampilan (HP): apa yang tampil di pilihan itu. Yang terlihat diatur kelas main di app.css. */
const KET_PILIHAN = { lengkap: 'Dengan gambar dan petunjuk', ringkas: 'Gambar tetap ada, petunjuk disembunyikan', polos: 'Hanya isian dan hasil, tanpa gambar' };
const htmlKetTampil = () => Object.entries(KET_PILIHAN).map(([k, l]) => `<p class="lk-ket" data-ket="${k}">${l}</p>`).join('');

/** Satu baris biru di tampilan ringkas (HP), pengganti kotak biru yang panjang. */
const htmlSingkat = (alur) => `<div class="lk-singkat"><span>${alur === 'alur-draft' ? 'Satu isian untuk satu kali survei' : 'Satu isian untuk satu kali ukur'}</span><button
        type="button" class="link-btn" data-alur="${alur}">Alur laporan</button></div>`;

/** Kotak biru di atas kedua kalkulator, hanya di tampilan lengkap: isian ini untuk satu kali ukur, laporan perlu dua. alur: bagian Panduan yang dibuka tautannya. */
const htmlMulai = (isi, alur) => `<div class="petunjuk lk-mulai"><p>${isi}</p><p class="lk-desimal">Desimal pakai koma: 12.345,67</p><button
        type="button" class="link-btn" data-alur="${alur}">Lihat alur sampai laporan</button></div>`;

/** Alat di atas kedua kalkulator: satu baris tombol, pilihan tampilan (HP; di laptop lewat tombol Tampilan), dan kotak biru. Tiap tombol: [id, ikon, tulisan, keterangan panjang, kelas]. */
export const htmlAlat = (tombol, isi, alur) => `<div class="kalk-alat"><div class="atur-ringkas">
      <div class="alat-kecil" role="toolbar" aria-label="Alat kalkulator">${tombol.filter(Boolean)
        .map(([id, ikon, tulisan, ket, kelas]) => `<button type="button" id="${id}"${kelas ? ` class="${kelas}"` : ''}${ket ? ` title="${ket}"` : ''}>${ikon || ''}<span>${tulisan}</span></button>`)
        .join('')}</div>
      <div class="seg seg-tampil" id="segTampil" role="radiogroup" aria-label="Tampilan Kalkulator">${PILIHAN_TAMPILAN().map(([k, l]) => {
        const ya = tampilanKalk() === k;
        return `<button type="button" role="radio" data-tampil="${k}" aria-checked="${ya}" class="${ya ? 'active' : ''}">${l}</button>`;
      }).join('')}</div>
      ${htmlKetTampil()}
      ${htmlMulai(isi, alur)}
      ${htmlSingkat(alur)}
    </div></div>`;

/** Tombol "?" yang membuka penjelasan kolom (isi di js/bantuan.js). */
export const tombolBantu = (k) => `<button type="button" class="bantu" data-bantu="${k}" aria-label="Penjelasan ${esc(BANTUAN[k].j)}">?</button>`;

/** Tombol "?" yang membuka satu istilah (isi di js/isi-istilah.js), untuk kolom yang tidak punya penjelasan di js/bantuan.js. */
export const tombolIstilah = (id, nama, tetap = false) => `<button type="button" class="bantu${tetap ? ' tetap' : ''}" data-ist="${id}" aria-label="Penjelasan ${nama}">?</button>`;
/** Kolom Sounding -> istilahnya. */
const ISTILAH_KOLOM = { airTinggi: 'airbebas', rhoLab: 'konversidensity', koefDens: 'konversidensity' };

/** Tanda di kotak rata-rata: berapa bacaan yang sudah terisi. Paling sedikit satu; dianjurkan ketiganya. */
const htmlTerisi = (id) =>
  `<em class="terisi" id="${id}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12"
    r="10"/><path d="M7.500 12.500l3 3 6-6.500"/></svg><span>Isi minimal 1</span></em>`;

function numField(label, k, val, unit, { ph = '', hint = '', mode = 'decimal', ket = false, baca = false, awal = '', tetap = false } = {}) {
  const bantu = BANTUAN[k] ? tombolBantu(k) : ISTILAH_KOLOM[k] ? tombolIstilah(ISTILAH_KOLOM[k], label) : '';
  return `<div class="field ${bantu ? 'ada-bantu' : ''}"><label for="f-${k}"><span>${label}${ket ? `<small class="lbl-ket" id="ket-${k}"></small>` : ''}</span></label>
    <div class="input-unit">${awal}<input id="f-${k}" class="input num" inputmode="${mode}" autocomplete="off" enterkeyhint="next"
      data-k="${k}" value="${esc(val)}" placeholder="${esc(ph)}">${unit ? `<span class="unit">${unit}</span>` : ''}</div>
    ${hint || baca ? `<span class="hint${baca ? ' baca' : ''}${tetap ? ' tetap' : ''}" id="hint-${k}">${hint}</span>` : ''}${bantu}</div>`;
}

/** Isi langkah 2: tangki darat (data tetap dari dokumen tabel) atau tangki kapal (koreksi trim/list dari tabel kapal). */
function htmlDataTangki(c) {
  const kapal = c.objek === 'kapal';
  const seg = `<div class="seg seg-objek" id="segObjek" role="radiogroup" aria-label="Jenis tangki">
        <button type="button" role="radio" aria-checked="${!kapal}" data-o="darat" class="${kapal ? '' : 'active'}">Tangki Darat</button>
        <button type="button" role="radio" aria-checked="${kapal}" data-o="kapal" class="${kapal ? 'active' : ''}">Tangki Kapal</button></div>`;
  if (kapal) {
    return `${seg}<p class="j-0-2-12 tiny muted petunjuk">Untuk air ballast, bahan bakar, atau muatan kapal. Bila yang diukur ruang kosong, pilih <b>Ullage</b> di Langkah 1.</p>
      ${numField('Koreksi Trim / List', 'koreksiTrim', c.koreksiTrim, 'mm', {
        ph: '-12', baca: true,
        awal: TOMBOL_TANDA,
      })}
      <button type="button" class="btn secondary block" id="btnTrimTabel">${I.table} Hitung dari tabel kapal</button>`;
  }
  const tangkiOpts = S.tangki.map((t) => opt(t.id, `${t.nomor} — ${byId(S.perusahaan, t.perusahaanId)?.nama || 'tanpa perusahaan'}`, c.tangkiId)).join('');
  const dipilih = byId(S.tangki, c.tangkiId);
  const tambah = `<button type="button" class="${S.tangki.length ? 'ps-tambah' : 'btn ghost block'}" id="btnTangkiBaru">${I.plus} Tangki baru</button>`;
  const pilih = umum() || c.contoh ? '' : `<div class="field pilih-simpan"><div class="ps-judul"><label for="selTangki">Isi dari tangki tersimpan</label>${S.tangki.length ? tambah : ''}</div>
        ${S.tangki.length
          ? `<select id="selTangki" class="input"><option value="">— Pilih tangki (opsional) —</option>${tangkiOpts}</select>`
          : `<span class="hint">Belum ada tangki tersimpan.</span>${tambah}`}${dipilih?.letakUkur
            ? `<p class="j-6-2-0 small"><span>Letak lubang ukur</span>: <b data-tetap>${esc(dipilih.letakUkur)}</b></p>`
            : ''}<p class="j-6-2-0 small hidden" id="isiTangki"><span>Persen isi tangki</span>: <b class="num" data-tetap></b></p></div>`;
  return `${seg}${pilih}
      <div class="grid g2 sejajar">
        ${numField('Suhu Kalibrasi', 'suhuKalibrasi', c.suhuKalibrasi, '°C', { ph: CONTOH.suhuKalibrasi, baca: true })}
        ${numField('Tinggi Meja Ukur', 'tinggiMeja', c.tinggiMeja, 'mm', { ph: CONTOH.tinggiMeja, baca: true })}
      </div>
      <div class="grid">
        ${numField('Koefisien Muai Tangki', 'muai', c.muai, 'per °C', { ph: CONTOH.muai, baca: true })}
      </div>`;
}

/** Bilah yang tetap menempel di bawah judul selama mengedit atau berlatih, agar tidak dikira mengisi data baru. */
export const bilahMode = (jenis, judul, ket, tombol = '') =>
  `<div class="mode-bar ${jenis}" role="status">${jenis === 'edit' ? I.edit : I.flask}<p><b>${judul}</b> <span>${esc(ket)}</span></p>${tombol}</div>`;
const TANGKI_HASIL = (ullage) => `<svg viewBox="0 0 120 125"><ellipse cx="60" cy="113" rx="52" ry="9"
  fill="#0002"/><path d="M14 22v82c0 6 20 11 46 11s46-5 46-11V22z" fill="#dfe6ef"/><path class="cairan" d="M14 45v59c0 6 20 11 46 11s46-5 46-11V45z"
    fill="#f0b445"/><ellipse class="cairan" cx="60" cy="45" rx="46" ry="9" fill="#d99524"/><ellipse cx="60" cy="22" rx="46" ry="10" fill="none"
      stroke="#9fb0c6" stroke-width="2"/><path d="M14 22v82c0 6 20 11 46 11s46-5 46-11V22" fill="none" stroke="#9fb0c6"
        stroke-width="2"/><path d="M84 6v${ullage ? 39 : 98}" stroke="#c62845" stroke-width="2.5"/><circle cx="84" cy="7" r="5" fill="#c62845"/></svg>`;

/** Kepala kartu langkah, bisa diketuk untuk melipat isinya. */
const kepalaLangkah = (n, ikon, judul, bantu = '') => `<div class="card-title lk-kepala"><h2><i class="ik">${ikon}</i><span class="judul-langkah" role="button" tabindex="0"
        aria-expanded="true"><small>Langkah ${n} dari 4</small><span>${judul}</span><em class="lk-ringkas" id="lkRingkas${n}"
          data-tetap></em></span></h2>${bantu}<i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>`;

/** Bilah penanda di atas kalkulator saat mengedit data tersimpan atau memakai data contoh. */
const htmlMode = (c, editing) => (editing ? bilahMode(
  'edit', 'Mengedit sounding', `${editing.noTangki} · ${waktuPendek(editing.waktu, editing.tz)}`,
  '<button type="button" id="btnBatalEdit">Batal</button>'
)
    : c.contoh ? bilahMode('contoh', 'Data contoh', 'Bebas diubah, tidak bisa disimpan', '<button type="button" id="btnContohSelesai">Selesai</button>') : '');

/** Ajakan membuka Panduan, sampai Panduan pernah dibuka atau ditutup. */
const htmlAjakPanduan = (c, editing) => (!S.settings.panduanDilihat && !editing
      && !c.contoh ? `<div class="card pd-ajak"><div class="pd-ajak-ic">${I.book}</div><div><b>Baru pertama kali?</b><br><span
        class="small muted petunjuk">Pelajari apa itu sounding dan cara mengisi aplikasi ini dalam 3 menit.</span><span
          class="small muted saat-ringkas">Halaman ini dibuat ringkas. Tampilkan petunjuk bila ingin penjelasan di setiap kolom, atau coba dulu dengan data contoh.</span>
      <div class="pd-ajak-btn"><button type="button" class="saat-ringkas" data-petunjuk>Tampilkan Petunjuk</button><button type="button"
        id="btnPanduanAjak">Buka Panduan</button></div></div><button type="button" class="pd-ajak-tutup" id="btnPanduanTutup" aria-label="Nanti saja"
          title="Nanti saja">${I.x}</button></div>` : '');

function htmlLangkah1(c) {
  const ullage = c.ukur === 'ullage';
  const phT = ullage ? CONTOH.t.map((v) => String(15200 - v)) : CONTOH.t; // contoh ullage untuk tinggi acuan 15200
  return `<div class="card k-sounding langkah" data-l="1">
      ${kepalaLangkah(1, I.check, 'Data Lapangan')}
      <div class="ukur-pilih"><div class="seg" id="segUkur" role="radiogroup" aria-label="Yang diukur">${[['tinggi', 'Tinggi cairan'], ['ullage', 'Ullage']]
        .map(([v, l]) => `<button type="button" role="radio" aria-checked="${(c.ukur || 'tinggi') === v}" data-v="${v}"
          class="${(c.ukur || 'tinggi') === v ? 'active' : ''}">${l}</button>`)
        .join('')}</div>
        ${ullage ? numField('Tinggi Acuan', 'ullageAcuan', c.ullageAcuan, 'mm', { ph: '15200', hint: KET_ACUAN }) : ''}</div>
      <div class="lap">
        <div class="lap-kol">
          <div class="lap-judul">${I.tinggi}${ullage ? 'Ullage' : 'Tinggi Cairan'}${tombolBantu(ullage ? 'ullageAcuan' : 'tinggi')}</div>
          ${numField('Simplo', 't.0', c.t[0], 'mm', { ph: phT[0], baca: true })}
          ${numField('Duplo', 't.1', c.t[1], 'mm', { ph: phT[1], baca: true })}
          ${numField('Triplo', 't.2', c.t[2], 'mm', { ph: phT[2], baca: true })}
          <div class="avg-chip v"><span>${ullage ? 'Tinggi cairan' : 'Rata-rata'}</span><b id="avgT">–</b>${htmlTerisi('isiT')}</div>
        </div>
        <div class="lap-kol k-mutu">
          <div class="lap-judul">${I.suhu}Suhu Cairan${tombolBantu('suhu')}</div>
          ${numField('Atas', 's.0', c.s[0], '°C', { ph: CONTOH.s[0], awal: TOMBOL_TANDA })}
          ${numField('Tengah', 's.1', c.s[1], '°C', { ph: CONTOH.s[1], awal: TOMBOL_TANDA })}
          ${numField('Bawah', 's.2', c.s[2], '°C', { ph: CONTOH.s[2], awal: TOMBOL_TANDA })}
          <div class="avg-chip v"><span>Rata-rata</span><b id="avgS">–</b>${htmlTerisi('isiS')}</div>
        </div>
      </div>
      <div class="alert warn suhu-minus" id="suhuMinus" hidden>${I.warn}<div><b>Apakah suhunya benar minus?</b><p>Biasanya hanya cairan yang didinginkan, seperti LPG atau amonia.</p>
        <label><input type="checkbox" id="cbSuhuMinus"><span>Ya, suhu cairannya memang minus</span></label></div></div>
      <div class="k3 k3-tangki"><div id="vizSvg"></div><p class="k3-ket" id="vizKet"></p></div>
    </div>`;
}

const htmlLangkah2 = (c) => `<div class="card k-alat langkah" data-l="2">
      ${kepalaLangkah(2, I.tank, 'Data Tangki', tombolIstilah('jenistangki', 'Tangki darat dan tangki kapal'))}
      ${htmlDataTangki(c)}
    </div>`;

/** Tangki beratap apung: berat atapnya, dan apakah tabel kalibrasinya sudah memuat koreksi atap. */
function htmlAtap(c) {
  const sudah = c.atapTabel === 'sudah';
  return `<details class="help lain-lipat" id="atapLipat" ${c.atapTabel || String(c.atapBerat || '').trim() ? 'open' : ''}><summary>Atap tangkinya mengapung?</summary>
        ${htmlAtapApung()}
        ${numField('Berat Atap Apung', 'atapBerat', c.atapBerat, 'kg', {
          ph: '120000', hint: 'Salin dari dokumen tabel kalibrasi. Kosongkan bila atapnya tetap atau masih berdiri di kakinya.',
        })}
        <div class="field ada-bantu"><span class="label">Koreksi atap di tabel kalibrasi</span>${tombolIstilah('densityatap', 'Koreksi atap di tabel kalibrasi')}<div class="seg" id="segAtap" role="radiogroup" aria-label="Koreksi atap di tabel kalibrasi">${[['belum', 'Belum termasuk'], ['sudah', 'Sudah termasuk']]
          .map(([v, l]) => `<button type="button" role="radio" aria-checked="${sudah === (v === 'sudah')}" data-v="${v}" class="${sudah === (v === 'sudah') ? 'active' : ''}">${l}</button>`)
          .join('')}</div></div>
        ${sudah ? numField('Density Acuan Atap', 'atapAcuan', c.atapAcuan, 'kg/L', {
          ph: '0,7500', hint: 'Tertulis di dokumen tabel, di dekat berat atapnya. Hanya selisihnya yang dihitung.',
        }) : ''}</details>`;
}

function htmlLangkah3(c) {
  const kapal = c.objek === 'kapal';
  const ullage = c.ukur === 'ullage';
  return `<div class="card k-barang langkah" data-l="3">
      ${kepalaLangkah(3, I.tinggi, 'Data Tabel Kalibrasi')}
      <details class="viz-lipat" id="vizLipat" ${vizTerbuka() ? 'open' : ''}><summary>${I.tinggi}<span>Baris mana yang dibaca di tabel?</span><b class="num" id="vizRingkas" data-tetap></b></summary>
      <div class="viz" id="viz"><div id="vizTabel"></div><div><b class="viz-anda">Untuk isian Anda</b><div class="viz-side" id="vizSide"></div></div></div>
      <p class="viz-cap petunjuk">${kapal ? catatanVizKapal : ullage ? catatanVizUllage : catatanViz}</p></details>
      <div class="metode-blok">
        <div class="lap-judul" id="judulMetode">${I.table}Metode Tabel${tombolBantu('metode')}</div>
        <div class="seg" id="segMetode" role="radiogroup" aria-labelledby="judulMetode">
          <button type="button" role="radio" aria-checked="${c.metode === 'interpolasi'}" data-m="interpolasi" class="${c.metode === 'interpolasi' ? 'active' : ''}">Interpolasi</button>
          <button type="button" role="radio" aria-checked="${c.metode === 'fraksi'}" data-m="fraksi" class="${c.metode === 'fraksi' ? 'active' : ''}">Fraksi</button>
        </div>
        <p class="tiny muted petunjuk" id="metodeHint"></p>
      </div>
      <div class="grid g2 sejajar">
        ${numField('Tabel Kalibrasi', 'v1', c.v1, 'L', { ph: CONTOH.v1, ket: true, baca: true })}
        <div id="wrapV2">${numField('Tabel Kalibrasi', 'v2', c.v2, 'L', { ph: CONTOH.v2, ket: true, baca: true })}</div>
        <div id="wrapVf">${numField('Tabel Fraksi', 'vFraksi', c.vFraksi, 'L', { ph: CONTOH.vFraksi, ket: true, baca: true })}</div>
      </div>
      <details class="help lain-lipat" ${String(c.airBebas || c.airTinggi || '').trim() ? 'open' : ''}><summary>Ada air di dasar tangki?</summary>
        <div class="grid g2 sejajar">${kapal ? '' : numField('Tinggi Air', 'airTinggi', c.airTinggi, 'mm', { ph: '0', baca: true })}
        ${numField('Volume Air Bebas', 'airBebas', c.airBebas, 'L', { ph: '0', baca: true })}</div></details>
      ${kapal ? '' : htmlAtap(c)}
    </div>`;
}

/** Density minyak bumi: angka 15 °C dari laboratorium, faktor volume, dan dasar massanya. */
const htmlMinyak = (c) => `<div class="grid g2 sejajar minyak-isi">
        ${numField('Density 15 °C', 'density', c.density, 'kg/L', { ph: '0,8450', hint: 'Dari hasil lab atau tabel ASTM 53' }).replace(tombolBantu('density'), tombolIstilah('density15', 'Density 15 °C'))}
        ${numField('VCF', 'vcf', c.vcf, '', { ph: '0,9789', hint: 'Dari tabel ASTM 54 pada suhu cairan', tetap: true })}
        ${numField('BSW', 'bsw', c.bsw, '%', { ph: '0', hint: 'Air dan endapan dari hasil lab. Kosongkan bila tidak ada.' })}
        <div class="field massa-dasar ada-bantu"><span class="label">Massa dihitung</span>${tombolIstilah('udara', 'Massa dihitung')}<div class="seg" id="segUdara" role="radiogroup"
          aria-label="Massa dihitung">${[['', 'Ruang hampa'], ['1', 'Di udara']]
          .map(([v, l]) =>
            `<button type="button" role="radio" aria-checked="${!!c.udara === !!v}" data-v="${v}" class="${!!c.udara === !!v ? 'active' : ''}">${l}</button>`)
          .join('')}</div>
          <span class="hint">Di udara: density dikurangi 0,0011 kg/L</span></div></div>`;

/** Density yang diukur pada suhu lain, dikoreksi ke suhu cairan. */
const htmlDensLab = (c) => `<div id="densLab">
        <div class="grid g2">
          ${numField('Density laboratorium', 'rhoLab', c.rhoLab, 'MT/KL', { ph: '0,9200' })}
          ${numField('Diukur pada suhu', 'suhuLab', c.suhuLab, '°C', { ph: '15' })}
        </div>
        <details class="help dens-koef" id="koefLipat" ${bukaIkut('koef') ? 'open' : ''}><summary>Perubahan density per °C</summary>
          <p class="dens-jelas">Cairan memuai saat panas, jadi density-nya turun bila suhu naik. Density dari suhu lain dikoreksi ke suhu cairan:</p>
          <p class="dens-rumus"><b>density suhu cairan = density lab − koefisien × (suhu cairan − suhu lab)</b></p>
          ${numField('Koefisien', 'koefDens', c.koefDens, 'per °C', {
            ph: '0,00068',
            hint: 'Rata-rata minyak nabati (ISO 6883), untuk beda suhu sampai 5 °C. Bila bedanya lebih besar, sebaiknya pakai density yang diuji dekat suhu cairan. Ganti angkanya bila barangnya lain.',
          })}</details>
        <div class="dens-alur" id="densAlur" aria-live="polite"></div>
      </div>`;

/** Pembanding density dari Data Master, hanya untuk tangki darat. */
const htmlBanding = (kapal) => (!kapal && S.jenisBarang.some((j) => isNum(parseNum(j.densMin))) ? `<div class="dens-banding" id="densBanding">
        <div class="db-kepala"><b>Bandingkan dengan</b><span class="tiny muted petunjuk">hanya pembanding, tidak mengubah hitungan</span></div>
        <div class="db-pilih" role="radiogroup">${S.jenisBarang
          .filter((j) => isNum(parseNum(j.densMin)))
          .map((j) => `<button type="button" role="radio" data-j="${j.id}" data-tetap>${esc(j.nama)}</button>`)
          .join('')}</div>
        <div class="db-hasil" id="densBandingHasil" aria-live="polite"></div></div>` : '');

function htmlLangkah4(c, densLalu) {
  const kapal = c.objek === 'kapal';
  const minyak = c.cairan === 'minyak';
  return `<div class="card dens k-sampling langkah" data-l="4">
      ${kepalaLangkah(4, I.flask, 'Density Cairan', tombolBantu('density'))}
      <div class="seg" id="segCairan" role="radiogroup" aria-label="Jenis cairan">${[['umum', 'Barang umum'], ['minyak', 'Minyak bumi']]
        .map(([v, l]) => `<button type="button" role="radio" aria-checked="${(c.cairan || 'umum') === v}" data-v="${v}"
          class="${(c.cairan || 'umum') === v ? 'active' : ''}">${l}</button>`)
        .join('')}</div>
      ${minyak ? htmlMinyak(c) : ''}
      <div class="dens-umum${minyak ? ' hidden' : ''}">
      <p class="dens-tanya petunjuk" id="densTanya">Density Anda diukur pada suhu berapa?</p>
      <div class="dens-pilih" id="densPilih" role="radiogroup" aria-labelledby="densTanya">
        <button type="button" role="radio" data-d="cairan"><b>Suhu cairan</b><span id="densSuhu" class="petunjuk"></span></button>
        <button type="button" role="radio" data-d="lab"><b>Suhu lain</b><span class="petunjuk">Misalnya 15 °C dari laboratorium</span></button>
      </div>
      <div id="densCairan">${numField('Density pada suhu cairan', 'density', c.density, 'MT/KL', { ph: CONTOH.density, baca: true })
        .replace(tombolBantu('density'), '')
        .replace('ada-bantu', '')}${densLalu
        ? `<button type="button" class="chip dens-terakhir" id="btnDensLalu"><span>Pakai density terakhir</span> <b
          data-tetap>${fmtRaw(densLalu.input.density)}</b> <span class="tiny muted"
          data-tetap>${fmtRaw(densLalu.hasil?.suhuRata)} °C · ${esc(waktuPendek(densLalu.waktu).slice(0, 10))}</span></button>`
        : ''}</div>
      ${htmlDensLab(c)}
      ${htmlBanding(kapal)}
      </div>
    </div>`;
}

/** Kolom hasil: rincian perhitungan, rincian pembulatan, dan tombol contoh laporan. */
const htmlHasil = () => `<div class="batas-otomatis"><i aria-hidden="true">${I.otomatis}</i><div><b>Dihitung otomatis</b><span>Hasil dari Langkah 1–4. Bagian ini tidak perlu diisi.</span></div></div>
    ${S.coba ? `<div class="card ajak-pegawai"><p><b>Ingin menyimpan hitungan?</b> Dengan akun Pegawai, hitungan tersimpan dan laporan BA bisa dibuat.</p><button type="button"
      class="btn sm" data-coba="daftar">Daftar</button></div>` : ''}
    <div class="card k-mutu">
      <div class="card-title kepala-lipat"><h2><i class="ik">${I.doc}</i><button type="button" id="btnDetail"
        aria-expanded="${bukaIkut('detail')}">Rincian Perhitungan</button></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div id="detailWrap" class="${bukaIkut('detail') ? '' : 'hidden'}"><table class="detail" id="detail"></table><div class="andai" id="peka"></div></div>
      <div id="alerts"></div>
    </div>

    <div class="card k-dokumen rincian-bulat">
      <div class="card-title kepala-lipat"><h2><i class="ik">${I.table}</i><button type="button" id="btnBulat"
        aria-expanded="${!!S.bulatBuka}">Rincian Pembulatan</button></h2><i class="lk-panah" aria-hidden="true">${I.chevron}</i></div>
      <div id="bulatWrap" class="${S.bulatBuka ? '' : 'hidden'}">${PENGANTAR_BULAT}<div id="rincianBulat"></div>
        <p class="j-10-2-0 tiny muted"${ke('Pembulatan')}>Pilihan pembulatan diubah di <b>Setelan › Aplikasi › Pembulatan</b>. Contoh tiap pilihan juga ada di sana.</p></div>
    </div>
    ${htmlTombolContoh()}
    ${htmlCatatanKeliru('Hasil kalkulator hanya alat bantu. Periksa lagi sebelum dipakai di laporan atau berita acara.')}`;

/** Seluruh isi menu Sounding. `editing`: sounding tersimpan yang sedang diubah; `densLalu`: sounding terakhir tangki ini. */
export const htmlKalkulator = (c, editing, densLalu) => `${htmlMode(c, editing)}
    <div id="installSlot"></div><div id="ingatSlot"></div>
    ${htmlAjakPanduan(c, editing)}
    ${htmlAlat([
      ['btnPeriksa', I.check, 'Siapkan', 'Persiapan Lapangan'], ['btnLipat', I.lipat, 'Lipat', 'Lipat semua langkah', 'khusus-hp'],
      ['btnTampil', I.eye, 'Tampilan', 'Tampilan Kalkulator', 'khusus-laptop'],
      ['btnHelp', I.help, 'Bantuan'], ['btnReset', I.reset, 'Kosongkan', 'Kosongkan form'],
    ], umum() ? 'Isi Langkah 1 sampai 4, hasilnya langsung tampil. Menyimpan dan membuat laporan perlu akun Pegawai.'
      : 'Isian ini untuk <b>satu kali ukur</b>. Untuk Laporan BA, isi dan simpan dua kali: <b>sebelum</b> dan <b>sesudah</b> muat atau bongkar.', 'alur-sounding')}
    <div class="kalk"><div class="kalk-isi">

    ${htmlLangkah1(c)}

    ${htmlLangkah2(c)}

    ${htmlLangkah3(c)}

    ${htmlLangkah4(c, densLalu)}

    </div><div class="kalk-hasil">
    ${htmlHasil()}
    </div></div>`;

/** Bilah hasil di bawah layar (di laptop: di samping). */
export const htmlBilahHasil = (c) => `<div class="resultbar-inner"><small class="r-judul khusus-laptop">Hasil akhir</small>${c.objek === 'kapal'
    ? ''
    : `<div class="r-tangki khusus-laptop" aria-hidden="true">${TANGKI_HASIL(S.calc.ukur === 'ullage')}<b id="rTinggi" data-tetap></b></div>`}
      <div class="r-main" id="rMain"><div class="r-value num" id="rVal">0 KGM</div><div class="r-sub num" id="rSub">0,000 MT</div></div>
      <button class="btn${umum() || c.contoh ? ' hidden' : ''}${S.editId ? ' ubah' : ''}"
        id="btnSimpan">${I.save}<span>${S.editId ? 'Simpan Perubahan' : 'Simpan'}</span><kbd class="khusus-laptop"
          data-tetap>${MAC ? '⌘' : 'Ctrl '}S</kbd></button></div>`;
