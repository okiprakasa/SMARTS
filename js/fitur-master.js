// Dimuat saat dibutuhkan (lihat fitur() di muat.js) agar pembukaan awal lebih ringan.
import { GOLONGAN, cekNip, cekNpwp, debounce, esc, fmt, fmtRaw, formatNpwp, isNum, namaCase, nipSpasi, pangkatDari, parseNum, titleCase, uid, waktuPendek } from './util.js';
import { db } from './db.js';
import { barisDariSounding, ringkasTabel } from './tabel.js';
import { bukaTabelTangki } from './tabel-ui.js';
import { aturPil } from './gerak.js';
import { tr } from './bahasa.js';
import { bukaContohBarang } from './contoh-barang.js';
import { tampakRibuan } from './bantuan.js';
import { BACAAN, LAMBUNG, asalLcf, bacaTabelKapal, kunciKapal, lcfTerbalik, tidakCocokTpc, ubahLcf } from './draft.js';
import { I } from './ikon.js';
import { $, $$, byId, inisial, kantorProfil, milikAkun, profil, S, sekali } from './inti.js';
import { loadAll, saveSettings } from './data.js';
import { confirmBox, opt, sheet, toast } from './lembar.js';
import { htmlPilihKantor, labelKantor } from './pilihan.js';
import { animasiMasuk, pasangFab } from './layar.js';
import { ambilForm } from './isian.js';
import { bukaBagi, bukaTerima } from './muat.js';
import { cocokCari, EMPTY_ICON } from './laporan.js';
import { betaTersimpan, daftarBacaanBeta } from './beta-tanda.js';
import { JABATAN_SARAN } from './dokumen.js';

export const MASTER = {
  pegawai: {
    label: 'Petugas BC', single: 'Petugas',
    fields: () => [
      { k: 'nama', l: 'Nama Lengkap', req: true, ph: 'Cth: Adam Malik', kunci: milikAkun },
      { k: 'nip', l: 'NIP (18 digit)', req: true, mode: 'numeric', ph: '199001012010011001', kunci: milikAkun, ke: 'Masukan & Lapor Bug',
        hint: (r) => (milikAkun(r) ? 'Nama dan NIP tidak bisa diubah. Salah ketik? Hubungi pengembang:' : '') },
      { k: 'gol', l: 'Golongan', type: 'select', options: GOLONGAN.map((g) => [g, `${g} — ${pangkatDari(g)}`]), req: true },
      { k: 'jabatan', l: 'Jabatan', req: true, list: JABATAN_SARAN, ph: 'Cth: Pemeriksa Bea dan Cukai Ahli Pertama' },
      { k: 'kantorId', l: 'Kantor', type: 'select', options: S.kantor.map((k) => [k.id, labelKantor(k)]), req: true },
    ],
    title: (r) => r.nama + (r.id === S.settings.profilId ? ' <span class="badge">Profil saya</span>' : ''),
    sub: (r) => `NIP ${esc(nipSpasi(r.nip))} · ${esc(r.gol)} (${esc(pangkatDari(r.gol))})<br>${esc(r.jabatan)} · ${esc(labelKantor(byId(S.kantor, r.kantorId)))}`,
    validate: (v) => cekNip(v.nip),
    clean: (v, row) => ({ ...v, ...(milikAkun(row) ? { nama: row.nama, nip: row.nip } : { nama: namaCase(v.nama), nip: v.nip.replace(/\D/g, '') }) }),
    canDelete: (r) => (r.id === profil()?.id ? 'Profil Anda tidak bisa dihapus.' : ''),
  },
  perusahaan: {
    label: 'Perusahaan', single: 'Perusahaan',
    fields: () => [
      { k: 'nama', l: 'Nama Perusahaan', req: true, ph: 'Cth: PT Maju Jaya' },
      { k: 'npwp', l: 'NPWP (15 atau 16 digit)', req: true, mode: 'numeric', ph: '0012345678901000', hint: 'Sejak 2024 NPWP badan memakai format 16 digit.' },
      { k: 'nitku', l: 'NITKU (opsional, 22 digit)', mode: 'numeric', ph: '0012345678901000000000' },
      { k: 'alamat', l: 'Alamat', req: true, type: 'textarea', ph: 'Cth: Jl. A No. 1, Kotabaru' },
    ],
    title: (r) => esc(r.nama),
    sub: (r) => `NPWP ${esc(formatNpwp(r.npwp))}<br>${esc(r.alamat)}`,
    validate: (v) => cekNpwp(v.npwp) || (v.nitku && v.nitku.replace(/\D/g, '').length !== 22 ? 'NITKU harus 22 digit' : ''),
    clean: (v) => ({ ...v, npwp: v.npwp.replace(/\D/g, ''), nitku: (v.nitku || '').replace(/\D/g, '') }),
    canDelete: (r) => (S.penggunaJasa.some((p) => p.perusahaanId === r.id) ? 'Perusahaan masih dipakai oleh data pengguna jasa. Ubah atau hapus dulu pengguna jasanya.' : ''),
  },
  penggunaJasa: {
    label: 'Pengguna Jasa', single: 'Pengguna Jasa',
    fields: () => [
      { k: 'nama', l: 'Nama', req: true, ph: 'Cth: Bagus Suhardja' },
      { k: 'jabatan', l: 'Jabatan', req: true, ph: 'Cth: Kepala Gudang' },
      { k: 'perusahaanId', l: 'Perusahaan', type: 'select', options: S.perusahaan.map((p) => [p.id, p.nama]), req: true, addPerusahaan: true },
    ],
    title: (r) => esc(r.nama),
    sub: (r) => `${esc(r.jabatan)} · ${esc(byId(S.perusahaan, r.perusahaanId)?.nama || '-')}`,
    clean: (v) => ({ ...v, nama: namaCase(v.nama), jabatan: titleCase(v.jabatan) }),
  },
  tangki: {
    label: 'Tangki', single: 'Tangki',
    fields: () => [
      { k: 'nomor', l: 'Nomor Tangki', req: true, ph: 'Cth: R17-A' },
      { k: 'perusahaanId', l: 'Perusahaan', type: 'select', options: S.perusahaan.map((p) => [p.id, p.nama]), req: true, addPerusahaan: true },
      { k: 'lokasi', l: 'Lokasi', ph: 'Cth: Tangki Timbun PT Maju Jaya' },
      { k: 'suhuKalibrasi', l: 'Suhu Kalibrasi (°C)', mode: 'decimal', req: true, num: true, ph: '40' },
      { k: 'tinggiMeja', l: 'Tinggi Meja (mm)', mode: 'decimal', req: true, num: true, ph: '200', hint: 'Isi 0 bila tabelnya dihitung dari meja ukur.' },
      { k: 'muai', l: 'Koefisien Muai (/°C)', mode: 'decimal', req: true, num: true, ph: '0,0000348' },
      { k: 'metode', l: 'Metode Tabel', type: 'select', options: [['interpolasi', 'Interpolasi'], ['fraksi', 'Fraksi']] },
      { k: 'kapasitas', l: 'Kapasitas (liter)', mode: 'decimal', ph: '5000000', hint: 'Opsional. Dipakai untuk menampilkan persen isi tangki di Kalkulator.' },
      { k: 'letakUkur', l: 'Letak Lubang Ukur', ph: 'Cth: atap sisi timur, dekat tangga', hint: 'Opsional. Muncul di Kalkulator saat tangki ini dipilih.' },
      { k: 'atapBerat', l: 'Berat Atap Apung (kg)', mode: 'decimal', ph: '120000', hint: 'Hanya untuk tangki yang atapnya mengapung.' },
      { k: 'atapAcuan', l: 'Density Acuan Atap (kg/L)', mode: 'decimal', ph: '0,7500', hint: 'Isi bila tabelnya sudah memuat koreksi atap. Kosongkan bila belum.' },
    ],
    title: (r) => `Tangki ${esc(r.nomor)}`,
    sub: (r) => `${esc(byId(S.perusahaan, r.perusahaanId)?.nama || '-')}<br>Suhu kal. ${esc(r.suhuKalibrasi)} °C · Meja ${esc(r.tinggiMeja)} mm · Muai ${esc(r.muai)}`,
    validate: (v) => {
      const atap = String(v.atapBerat || '').trim(); const acuan = String(v.atapAcuan || '').trim();
      if (atap && tampakRibuan(atap)) return `Berat atap apung terbaca ${fmtRaw(parseNum(atap))} kg. Ketik tanpa titik ribuan.`;
      if (atap && !(parseNum(atap) > 0)) return 'Berat atap apung harus berupa angka lebih dari 0.';
      if (acuan && !(parseNum(acuan) > 0)) return 'Density acuan atap harus berupa angka lebih dari 0.';
      if (acuan && !atap) return 'Isi juga berat atap apungnya.';
      if (!v.kapasitas?.trim()) return '';
      if (tampakRibuan(v.kapasitas)) return `Kapasitas terbaca ${fmtRaw(parseNum(v.kapasitas))} liter. Ketik tanpa titik ribuan.`;
      return parseNum(v.kapasitas) > 0 ? '' : 'Kapasitas harus berupa angka lebih dari 0.';
    },
    clean: (v) => ({ ...v, nomor: v.nomor.toUpperCase(), kapasitas: (v.kapasitas || '').trim(), letakUkur: (v.letakUkur || '').trim(), atapBerat: (v.atapBerat || '').trim(), atapAcuan: (v.atapAcuan || '').trim() }),
  },
};

// jenis barang disimpan di setelan tersinkron (lihat putMaster), jadi didaftarkan terpisah dari MASTER di atas
export const MASTER_JENIS_BARANG = MASTER.jenisBarang = {
  label: 'Jenis Barang', single: 'Jenis Barang',
  fields: () => [
    { k: 'nama', l: 'Nama Barang', req: true, ph: 'Cth: RBD Palm Olein' },
    { k: 'bentuk', l: 'Bentuk Fisik / Warna / Bau', ph: 'Cth: Cair, kuning jernih', hint: 'Ikut terisi saat jenis barang ini dipilih di Laporan BA.' },
    { k: 'densMin', l: 'Density terendah (MT/KL)', mode: 'decimal', ph: '0,8960' },
    { k: 'densMax', l: 'Density tertinggi (MT/KL)', mode: 'decimal', ph: '0,8975' },
    { k: 'suhuRef', l: 'Pada suhu (°C)', mode: 'decimal', ph: '40',
      hint: 'Opsional, hanya sebagai pembanding. Kalkulator tetap memakai density yang Anda isi.' },
  ],
  validate: (v) => {
    const isi = ['densMin', 'densMax', 'suhuRef'].filter((k) => String(v[k] || '').trim());
    if (!isi.length) return '';
    if (isi.length < 3) return 'Isi density terendah, tertinggi, dan suhunya sekaligus, atau kosongkan ketiganya.';
    const [a, b, t] = ['densMin', 'densMax', 'suhuRef'].map((k) => parseNum(v[k]));
    if (![a, b, t].every(isNum)) return 'Density dan suhu harus berupa angka.';
    if (a > b) return 'Density terendah tidak boleh lebih besar dari yang tertinggi.';
    if (a < 0.5 || b > 1.5) return 'Density dalam MT/KL, umumnya sekitar 0,8–1,0.';
    return '';
  },
  clean: (v) => ({ ...v, nama: v.nama.trim().replace(/\s+/g, ' '), bentuk: (v.bentuk || '').trim() }),
};

// kapal juga di setelan tersinkron; isinya dipakai Kalkulator Draft Survey
MASTER.kapal = {
  label: 'Kapal', single: 'Kapal',
  fields: () => [
    { k: 'nama', l: 'Nama Kapal', req: true, ph: 'Cth: MV Bahari Jaya' },
    { k: 'lbp', l: 'LBP (m)', mode: 'decimal', req: true, num: true, ph: '182,00' },
    { k: 'lightship', l: 'Lightship (MT)', mode: 'decimal', ph: '9850', hint: 'Berat kapal kosong, dari buku stabilitas.' },
    { k: 'rhoTabel', l: 'Density tabel (t/m³)', mode: 'decimal', ph: '1,025' },
    { k: 'bobot', l: 'Bentuk lambung dilihat dari atas', type: 'select', req: true, options: LAMBUNG.map(([v, l, ket]) => [v || '6', `${l} (${ket})`]), hint: 'Tongkang kotak hanya bila lebarnya sama dari ujung ke ujung. Bila ragu, pilih Kapal biasa.' },
    { k: 'jarakH', l: 'Jarak angka draft haluan (m)', ph: '0', hint: 'Dari garis FP. Minus bila letaknya di depan FP.' },
    { k: 'jarakT', l: 'Jarak angka draft tengah (m)', ph: '0', hint: 'Dari midship. Minus bila letaknya di depan midship.' },
    { k: 'jarakB', l: 'Jarak angka draft buritan (m)', ph: '0', hint: 'Dari garis AP. Minus bila letaknya di belakang AP.' },
    { k: 'lcfAsal', l: 'LCF di buku kapal diukur', type: 'select', req: true, options: [['tengah', 'Dari tengah kapal, plus ke belakang'], ['haluan', 'Dari tengah kapal, plus ke depan'], ['ap', 'Dari AP']] },
    { k: 'lunas', l: 'Tebal pelat dasar (mm)', mode: 'decimal', ph: '18', hint: 'Hanya bila tabelnya memakai draft moulded. Selain itu kosongkan.' },
    {
      k: 'tabel', l: 'Tabel hidrostatik', type: 'textarea', ph: '3,50  16120  47,9  431,2  -4,2\n4,00  18540  48,3  436,0  -4,0',
      hint: 'Opsional. Satu baris per draft: draft, displacement, TPC, MTC, LCF. Bisa disalin dari Excel. LCF disalin apa adanya, sesuai pilihan di atas. Tabel tongkang tanpa MTC dan LCF cukup tiga angka.',
    },
  ],
  validate: (v) => {
    const bukan = MASTER.kapal.fields().filter((f) => !['nama', 'lcfAsal', 'tabel'].includes(f.k) && String(v[f.k] || '').trim() && !isNum(parseNum(v[f.k])));
    if (bukan.length) return `${bukan.map((f) => f.l).join(', ')} harus berupa angka`;
    const L = parseNum(v.lbp); const rho = parseNum(v.rhoTabel);
    if (L < 20 || L > 400) return 'LBP umumnya 20 sampai 400 m. Periksa koma dan satuannya.';
    if (isNum(rho) && (rho < 0.98 || rho > 1.05)) return 'Density tabel umumnya 1,025. Bila tertulis 1025 kg/m³, isi 1,025.';
    const lunas = parseNum(v.lunas);
    if (isNum(lunas) && lunas !== 0 && (lunas < 5 || lunas > 60)) return 'Tebal pelat dasar umumnya 10 sampai 30 mm. Isi dalam milimeter: 0,018 m ditulis 18.';
    const { baris, err } = bacaTabelKapal(v.tabel);
    if (err) return err;
    // pilihannya terbalik: hampir semua LCF jatuh jauh dari tengah kapal
    const jauh = (x) => Math.abs(ubahLcf(x.lcf, asalLcf(v), L)) > L * 0.12;
    if (baris.filter(jauh).length > baris.length / 2) return `LCF di tabel sepertinya diukur ${v.lcfAsal === 'ap' ? 'dari tengah kapal' : 'dari AP'}. Periksa pilihan LCF dan angkanya.`;
    return '';
  },
  clean: (v) => ({ ...v, bobot: v.bobot === '4' ? '4' : '', nama: v.nama.trim().replace(/\s+/g, ' '), rhoTabel: (v.rhoTabel || '').trim() || '1,025', tabel: (v.tabel || '').trim() }),
};
const DI_SETELAN = ['jenisBarang', 'kapal'];

export const CONTOH_JENIS = [
  { nama: 'CPO', bentuk: 'Cair/semi padat, jingga kemerahan, bau khas', densMin: '0,8889', densMax: '0,8896', suhuRef: '50' },
  { nama: 'RBD Palm Olein', bentuk: 'Cair, kuning jernih, hampir tidak berbau', densMin: '0,8960', densMax: '0,8975', suhuRef: '40' },
  { nama: 'RBD Palm Stearin', bentuk: 'Padat/semi padat, putih kekuningan', densMin: '0,8813', densMax: '0,8844', suhuRef: '60' },
];

export async function putMaster(type, rec) {
  if (!DI_SETELAN.includes(type)) return db.put(type, rec);
  await saveSettings({ [type]: [...(S.settings[type] || []).filter((x) => x.id !== rec.id), rec] });
}

export async function delMaster(type, id) {
  if (!DI_SETELAN.includes(type)) return db.del(type, id);
  await saveSettings({ [type]: (S.settings[type] || []).filter((x) => x.id !== id) });
}

export const MASTER_ORDER = ['pegawai', 'tangki', 'kapal', 'perusahaan', 'penggunaJasa', 'jenisBarang'];

export const urutMaster = (t, list) => (t === 'pegawai' ? [...list].sort((a, b) => (b.id === profil()?.id) - (a.id === profil()?.id)) : list);

export const warnaNama = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 6;

export const infoMk = (ikon, isi, kelas = '') => (isi ? `<span class="mk-i ${kelas}">${ikon}<span>${isi}</span></span>` : '');

export function tombolTabel(r) {
  const n = ringkasTabel(r);
  return `<button class="btn sm ghost mk-tabel" data-a="tabel"
    data-id="${esc(r.id)}">${I.table} Tabel kalibrasi${n.baris || n.fraksi ? ` <span class="badge">${n.baris + n.fraksi}</span>` : ''}</button>`;
}

export function barisSoundingTangki(t) {
  const cm = {}; const fraksi = {};
  for (const s of S.sounding) {
    if (s.input?.objek === 'kapal' || s.noTangki !== t.nomor || (t.perusahaanId && s.perusahaan?.id && s.perusahaan.id !== t.perusahaanId)) continue;
    // sounding tanpa perusahaan bisa milik tangki lain yang bernomor sama: hanya dipakai bila memang diukur dengan tangki ini
    if (!s.perusahaan?.id && s.raw?.tangkiId !== t.id && (t.perusahaanId || S.tangki.some((x) => x.id !== t.id && x.nomor === t.nomor))) continue;
    const b = barisDariSounding(s.hasil?.tabel, s.input?.metode, s.input?.v1, s.input?.v2, s.input?.vFraksi, s.raw?.baris);
    for (const [k, v] of Object.entries(b.cm)) cm[k] ??= v;
    for (const [k, v] of Object.entries(b.fraksi)) fraksi[k] ??= v;
  }
  return { cm, fraksi };
}

const nTrim = (k) => Object.keys(k.trimTangki || {}).length;

export function kartuMaster(t, r) {
  const saya = t === 'pegawai' && r.id === profil()?.id;
  const per = (id) => esc(byId(S.perusahaan, id)?.nama || '-');
  const koma = (v) => esc(isNum(v) ? fmtRaw(v) : String(v ?? '').replace('.', ','));
  const av = (nama) => `<span class="mk-av w${warnaNama(nama)}" aria-hidden="true">${esc(inisial(nama))}</span>`;
  const ik = (ikon) => `<span class="mk-av mk-ik" aria-hidden="true">${ikon}</span>`;
  const k = {
    pegawai: () => [av(r.nama), esc(r.nama), `<span data-tetap>${esc(r.jabatan)}</span>`, [
      infoMk(I.kartuId, `NIP ${esc(nipSpasi(r.nip))}`, 'num'), infoMk(I.bintang, `${esc(pangkatDari(r.gol))} (${esc(r.gol)})`),
      infoMk(I.gedung, esc(labelKantor(byId(S.kantor, r.kantorId)))),
    ]],
    perusahaan: () => [ik(I.gedung), esc(r.nama), `NPWP <span class="num">${esc(formatNpwp(r.npwp))}</span>`, [
      infoMk(I.peta, esc(r.alamat)), r.nitku ? infoMk(I.kartuId, `NITKU ${esc(r.nitku)}`, 'num') : '',
      infoMk(I.orang, `${S.penggunaJasa.filter((p) => p.perusahaanId === r.id).length} pengguna jasa`),
    ]],
    penggunaJasa: () => [av(r.nama), esc(r.nama), `<span data-tetap>${esc(r.jabatan)}</span>`, [infoMk(I.gedung, per(r.perusahaanId))]],
    jenisBarang: () => [ik(I.kotak), esc(r.nama), esc(r.bentuk || ''), [isNum(parseNum(r.densMin))
      ? infoMk(I.flask, `Density pembanding <b class="num">${fmt(parseNum(r.densMin), 4)} – ${fmt(parseNum(r.densMax), 4)}</b> MT/KL pada ${koma(parseNum(r.suhuRef))} °C`)
      : infoMk(I.flask, 'Tanpa density pembanding', 'redup')]],
    kapal: () => { const n = bacaTabelKapal(r.tabel).baris.length; return [ik(I.kapal), esc(r.nama), `${S.survei.filter((x) => kunciKapal(x.namaKapal) === kunciKapal(r.nama)).length} survei`, [
      `<span class="mk-angka"><span>${I.tinggi}<b class="num">${esc(r.lbp)} m</b><small>LBP</small></span><span>${I.kapal}<b class="num">${r.lightship
        ? `${esc(fmtRaw(parseNum(r.lightship)))} MT`
        : '–'}</b><small>Lightship</small></span><span>${I.flask}<b class="num">${esc(r.rhoTabel || '1,025')}</b><small>Density tabel</small></span></span>`,
      infoMk(I.table, n ? `Tabel hidrostatik ${n} baris` : 'Tabel hidrostatik belum diisi', n ? '' : 'redup'), infoMk(I.tank, nTrim(r) ? `Tabel koreksi trim ${nTrim(r)} tangki` : '')]]; },
    tangki: () => [ik(I.tank), `Tangki ${esc(r.nomor)}`, per(r.perusahaanId), [infoMk(I.peta, esc(r.lokasi || '')),
      `<span class="mk-angka"><span>${I.suhu}<b class="num">${koma(r.suhuKalibrasi)} °C</b><small>Suhu kalibrasi</small></span><span>${I.tinggi}<b
        class="num">${koma(r.tinggiMeja)} mm</b><small>Tinggi meja</small></span><span>${I.table}<b class="num">${koma(r.muai)}</b><small>Muai /°C</small></span></span>`,
      infoMk(I.table, r.metode === 'fraksi' ? 'Metode Fraksi' : 'Metode Interpolasi'),
      infoMk(I.tank, isNum(parseNum(r.kapasitas)) ? `Kapasitas <b class="num">${fmtRaw(parseNum(r.kapasitas))}</b> liter` : ''),
      r.letakUkur ? infoMk(I.peta, `<span>Lubang ukur</span>: <span data-tetap>${esc(r.letakUkur)}</span>`) : '',
      isNum(parseNum(r.atapBerat)) ? infoMk(I.tank, `Atap apung <b class="num">${fmtRaw(parseNum(r.atapBerat))}</b> kg`) : '']],
  }[t]();
  const [ava, nama, ket, info] = k;
  return `<div class="item mk mk-${t}${saya ? ' mk-saya' : ''}" data-id="${esc(r.id)}">
    <div class="mk-kepala">${ava}<div class="mk-nama"><b>${nama}</b><span>${ket}</span></div>${saya ? `<span class="mk-lencana">${I.check}Profil saya</span>` : ''}</div>
    <div class="mk-info">${info.join('')}</div>
    <div class="item-actions">
      <button class="btn sm secondary" data-a="edit" data-id="${esc(r.id)}">${I.edit} Ubah</button>
      ${t === 'tangki' ? `${tombolTabel(r)}<button class="btn sm ghost" data-a="salin" data-id="${esc(r.id)}">${I.copy} Salin</button>` : ''}
      <button class="icon-btn" data-a="bagi" data-id="${esc(r.id)}" title="Bagikan" aria-label="Bagikan">${I.share}</button>
      ${saya ? '<span class="tiny muted mk-kunci">Profil tidak bisa dihapus</span>' : `<button class="icon-btn danger" data-a="del" data-id="${esc(r.id)}" aria-label="Hapus">${I.trash}</button>`}
    </div></div>`;
}

/** Data yang akan dihapus, untuk ditampilkan di pertanyaan konfirmasinya; nama dari pengguna tidak ikut diterjemahkan. */
const objekHapus = (t, r) => [t === 'tangki' ? tr(`Tangki ${r.nomor}`) : r.nama, {
  pegawai: () => (r.nip ? `NIP ${nipSpasi(r.nip)}` : ''),
  tangki: () => byId(S.perusahaan, r.perusahaanId)?.nama || '',
  kapal: () => (r.lbp ? `LBP ${r.lbp} m` : ''),
  perusahaan: () => (r.npwp ? `NPWP ${formatNpwp(r.npwp)}` : ''),
  penggunaJasa: () => byId(S.perusahaan, r.perusahaanId)?.nama || r.jabatan,
  jenisBarang: () => r.bentuk || '',
}[t](), true];

/** Akibat menghapus satu data, bentuknya sama dengan opsi akibat di confirmBox. */
function akibatHapus(t, r) {
  const { baris, fraksi } = t === 'tangki' ? ringkasTabel(r) : { baris: 0, fraksi: 0 };
  const tangki = t === 'perusahaan' ? S.tangki.filter((x) => x.perusahaanId === r.id).length : 0;
  return [
    baris + fraksi && ['bahaya', `${fmt(baris + fraksi, 0)} baris tabel kalibrasinya ikut <b>TERHAPUS</b>`],
    t === 'kapal' && r.tabel && ['bahaya', 'Tabel hidrostatiknya ikut <b>TERHAPUS</b>'],
    t === 'kapal' && nTrim(r) > 0 && ['bahaya', `Tabel koreksi trim ${nTrim(r)} tangkinya ikut <b>TERHAPUS</b>`],
    tangki && ['bahaya', `${tangki} tangki di Data Master tidak lagi punya nama perusahaan`],
    ['aman', 'Hasil dan laporan yang sudah tersimpan tidak berubah karena menyimpan salinannya'],
  ].filter(Boolean);
}

export const MASTER_IKON = { pegawai: I.lencana, tangki: I.tank, kapal: I.kapal, perusahaan: I.gedung, penggunaJasa: I.orang, jenisBarang: I.kotak, bacaan: I.tinggi };

const BACA = 'draftvision.html';
/** Bacaan DraftVision yang disimpan di perangkat ini (khusus beta tester). Hanya daftar: dibuka, diubah, dan dihapus di halaman DraftVision. */
async function isiBacaan() {
  const list = (await daftarBacaanBeta()).filter((x) => isNum(x.isi?.draft));
  const e = $('#mBacaan');
  if (!e) return; // sudah pindah
  const lokal = (t) => { const d = new Date(t); return Number.isNaN(+d) ? '' : waktuPendek(new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)); };
  e.innerHTML = list.length ? list.map(({ id, isi: r, video }) => `<a class="item mk" href="${BACA}#bacaan=${encodeURIComponent(id)}">
    <div class="mk-kepala"><span class="mk-av mk-ik" aria-hidden="true">${I.tinggi}</span><div class="mk-nama"><b class="num">${fmt(r.draft, 2)} m</b><span>${esc(BACAAN.find(([k]) => k === r.letak)?.[1] || 'Letak belum dipilih')}</span></div>${I.chevron}</div>
    <div class="mk-info">${infoMk(I.jam, `<span class="num" data-tetap>${esc(lokal(r.tgl))}</span>`)}${infoMk(video ? I.check : I.table, video ? 'Angka dan videonya' : 'Angkanya saja')}${infoMk(I.pesan, r.catatan ? `<span data-tetap>${esc(r.catatan)}</span>` : '')}</div></a>`).join('')
    : `<div class="empty">${EMPTY_ICON}<p>Belum ada bacaan yang disimpan.</p></div>`;
}
/** Tombol Kembali di halaman DraftVision pulang ke daftar ini (sesi.js bukaAwal). */
const ingatAsal = () => {
  sessionStorage.setItem('kembaliKe', 'bacaan');
  window.addEventListener('pageshow', (e) => { if (e.persisted) { sessionStorage.removeItem('kembaliKe'); isiBacaan(); } }, { once: true });
};

export function renderMaster() {
  const beta = betaTersimpan();
  if (S.masterTab === 'bacaan' && !beta) S.masterTab = 'pegawai';
  const t = S.masterTab;
  const urut = beta ? [...MASTER_ORDER, 'bacaan'] : MASTER_ORDER;
  const tab = `
    <div class="subtab" id="segMaster" role="tablist" aria-label="Jenis data master">
      ${urut.map((k) =>
        `<button type="button" role="tab" aria-selected="${k === t}" data-t="${k}"
          class="${k === t ? 'active' : ''}${k === 'bacaan' ? ' penuh' : ''}"><i>${MASTER_IKON[k]}</i><span>${MASTER[k]?.label || 'Draft dari Video'}</span>${S.settings.tampilJumlah && MASTER[k]
            ? `<small data-tetap>${S[k].length}</small>`
            : ''}</button>`).join('')}
    </div>`;
  const pindah = (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b || b.dataset.t === S.masterTab) return;
    S.masterTab = b.dataset.t; S.qMaster = '';
    const arah = Math.sign(urut.indexOf(b.dataset.t) - urut.indexOf(t));
    renderMaster();
    animasiMasuk($('#mList'), arah);
  };
  if (t === 'bacaan') {
    $('#isiData').innerHTML = `${tab}<p class="j-0-4-10 small muted">Hanya ada di perangkat ini, dan terhapus bila Anda keluar akun.</p><div id="mList"><div id="mBacaan"></div></div>`;
    $('#segMaster').onclick = pindah;
    $('#mList').onclick = (e) => { if (e.target.closest('a')) ingatAsal(); };
    isiBacaan();
    pasangFab(`${I.plus} Baca Draft`, () => { ingatAsal(); location.href = BACA; });
    aturPil();
    return;
  }
  const m = MASTER[t];
  const list = S[t];
  $('#isiData').innerHTML = `${tab}
    <button type="button" class="btn sm ghost btn-terima" id="btnTerima">${I.unduh} Terima Data</button>
    ${t === 'tangki' ? '<p class="j-0-4-10 small muted">Simpan data tetap tangki (suhu kalibrasi, tinggi meja, koefisien muai) agar tidak perlu diketik ulang.</p>' : ''}
    ${t === 'kapal' ? '<p class="j-0-4-10 small muted">Simpan data kapal dan tabel hidrostatiknya sekali, lalu tinggal dipilih di Kalkulator Draft Survey.</p>' : ''}
    ${t === 'jenisBarang'
      ? `<div class="mk-contoh"><p class="small muted">Barang yang disimpan di sini muncul sebagai pilihan di Laporan BA, lengkap dengan bentuk fisiknya.</p><button type="button"
        class="btn sm ghost" id="btnContohJenis">${I.kotak} Tambah dari contoh</button></div>`
      : ''}
    ${list.length >= 5 ? `<input class="input search" id="qM" type="search" data-sorot="#mList" placeholder="Cari ${m.label.toLowerCase()}…" value="${esc(S.qMaster)}">` : ''}
    <div id="mList">${list.length ? urutMaster(t, list).map((r) => kartuMaster(t, r)).join('') : `<div class="empty">${EMPTY_ICON}<p>Belum ada data ${m.label.toLowerCase()}.</p></div>`}</div>`;
  $('#btnTerima').onclick = () => bukaTerima();
  $('#segMaster').onclick = pindah;
  if ($('#qM')) {
    const saring = () => {
      const q = S.qMaster.trim().toLowerCase();
      let n = 0;
      $$('#mList .item').forEach((e) => { const ok = !q || cocokCari(q, [$('.mk-kepala', e).textContent, $('.mk-info', e).textContent]); e.classList.toggle('hidden', !ok); n += ok; });
      $('#mKosong')?.remove();
      if (!n) $('#mList').insertAdjacentHTML('beforeend', '<p class="pesan-kosong muted" id="mKosong">Tidak ada hasil pencarian.</p>');
    };
    $('#qM').oninput = (e) => { S.qMaster = e.target.value; saring(); };
    if (S.qMaster) saring();
  } else S.qMaster = '';
  $('#mList').onclick = async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const r = byId(list, b.dataset.id);
    if (b.dataset.a === 'edit') formMaster(t, r);
    if (b.dataset.a === 'bagi') bukaBagi(t, r.id);
    if (b.dataset.a === 'salin') {
      localStorage.removeItem('drafMaster:tangki:baru'); // draf tangki baru yang lama akan mengalahkan isian salinan ini
      const { perusahaanId, lokasi, suhuKalibrasi, tinggiMeja, muai, metode, kapasitas, letakUkur } = r; // nomor dan tabel kalibrasi milik tangki asalnya
      formMaster('tangki', null, undefined, { perusahaanId, lokasi, suhuKalibrasi, tinggiMeja, muai, metode, kapasitas, letakUkur });
    }
    if (b.dataset.a === 'tabel') {
      bukaTabelTangki(r, {
        sheet, toast, konfirmasi: confirmBox, dariSounding: barisSoundingTangki(r),
        simpan: async (rek) => { await db.put('tangki', rek); await loadAll(); renderMaster(); },
      });
    }
    if (b.dataset.a === 'del') {
      const why = m.canDelete?.(r);
      if (why) { toast(why, 'err'); return; }
      if (await confirmBox(`Hapus ${m.single.toLowerCase()} ini? Tidak bisa dikembalikan.`, {
        ok: 'Hapus', danger: true, title: `Hapus ${m.single}`, ikon: I.trash, objek: objekHapus(t, r), akibat: akibatHapus(t, r),
      })) {
        await delMaster(t, r.id);
        await loadAll(); renderMaster(); toast('Data dihapus');
      }
    }
  };
  $('#btnContohJenis')?.addEventListener('click', () => bukaContohBarang({
    tambah: true,
    onPilih: async (x) => {
      const dens = CONTOH_JENIS.find((j) => j.nama === x.nama) || {}; // tiga contoh punya density pembanding
      await putMaster('jenisBarang', { ...dens, ...x, id: uid() });
      renderMaster();
    },
  }));
  pasangFab(`${I.plus} Tambah ${m.single}`, () => formMaster(t, null));
  aturPil();
}

/** awal = isian awal untuk data baru (mis. data tangki yang sudah diketik di Kalkulator). */
export function formMaster(type, row, onSaved, awal = null) {
  const m = MASTER[type];
  const fields = m.fields();
  // isian yang belum disimpan dipulihkan bila form yang sama dibuka lagi
  const drafKey = `drafMaster:${type}:${row?.id || 'baru'}`;
  let draf = null;
  try { draf = JSON.parse(localStorage.getItem(drafKey)); } catch { /* abaikan */ }
  const val = (k) => draf?.[k] ?? row?.[k] ?? awal?.[k] ?? '';
  const htmlHint = (fd) => {
    const h = typeof fd.hint === 'function' ? fd.hint(row) : fd.hint;
    if (!h) return '';
    // fd.ke: hanya nama tujuannya yang bisa diketuk, bukan seluruh kalimat
    return fd.ke ? `<span class="hint"><span>${esc(h)}</span> <button type="button" class="ke-tombol" data-tuju="${esc(fd.ke)}">${esc(fd.ke)}</button></span>` : `<span class="hint">${esc(h)}</span>`;
  };
  const body = `<form id="fMaster" class="grid" autocomplete="off">${fields.map((fd) => {
    let input;
    if (fd.k === 'kantorId') input = htmlPilihKantor(val(fd.k) || kantorProfil()?.id);
    else if (fd.type === 'select') {
      input = `<select class="input" name="${fd.k}">${fd.req ? '' : '<option value="">—</option>'}${fd.options.map(([v, l]) => opt(v, l, val(fd.k))).join('')}</select>`;
      if (fd.addPerusahaan) input += `<button type="button" class="di-kiri j-a4 btn sm ghost" id="btnAddPr">${I.plus} Perusahaan baru</button>`;
    } else if (fd.type === 'textarea') {
      input = `<textarea class="input" name="${fd.k}" placeholder="${esc(fd.ph || '')}" rows="3">${esc(val(fd.k))}</textarea>`;
    } else {
      const kunci = fd.kunci?.(row);
      // terikat ke akun: teks bergembok, bukan kotak isian, supaya jelas tidak bisa diubah dan tidak bisa dipilih
      if (kunci) {
        return `<div class="field nilai-tetap"><span class="label">${esc(fd.l.replace(/ \(.*\)$/, ''))}</span>
          <p data-tetap><b>${esc(fd.k === 'nip' ? nipSpasi(row.nip) : row[fd.k])}</b>${I.gembok}</p><input type="hidden" name="${fd.k}" value="${esc(row[fd.k])}">${htmlHint(fd)}</div>`;
      }
      input = `<input class="input" name="${fd.k}" value="${esc(val(fd.k))}" placeholder="${esc(fd.ph || '')}" ${fd.mode ? `inputmode="${fd.mode}"` : ''} ${fd.list ? `list="dl-${fd.k}"` : ''}>`;
      if (fd.list) input += `<datalist id="dl-${fd.k}">${fd.list.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
    }
    return `<div class="field"><label>${esc(fd.l)}${fd.req ? ' *' : ''}</label>${input}${htmlHint(fd)}</div>`;
  }).join('')}</form>`;

  sheet({
    title: `${row ? 'Ubah' : 'Tambah'} ${m.single}`,
    body,
    foot: `<button class="btn ghost" data-close id="btnMBatal">Batal</button><button class="btn" id="btnMSave">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      if (draf) {
        $('.sheet-body', el).insertAdjacentHTML('afterbegin', `<div class="j-0-0-10 alert info draf-lanjut">${I.info}<span>Melanjutkan isian yang belum disimpan.</span>
          <button type="button" class="btn sm ghost" id="btnMKosong">${I.reset} ${row ? 'Kembalikan' : 'Kosongkan'}</button></div>`);
        // draf dibuang: form dibuka ulang dengan isian awal (kosong, atau data tersimpan bila sedang mengubah)
        $('#btnMKosong', el).onclick = () => { localStorage.removeItem(drafKey); close(); formMaster(type, row, onSaved, awal); };
      }
      const simpanDraf = debounce(() => {
        try { localStorage.setItem(drafKey, JSON.stringify(ambilForm($('#fMaster', el)))); } catch { /* penuh */ }
      }, 300);
      $('#fMaster', el).addEventListener('input', simpanDraf);
      $('#fMaster', el).addEventListener('change', simpanDraf);
      $('#btnMBatal', el).addEventListener('click', () => localStorage.removeItem(drafKey));
      if ((type === 'penggunaJasa' || type === 'tangki') && !S.perusahaan.length) {
        $('.sheet-body', el).insertAdjacentHTML('afterbegin', '<div class="j-0-0-10 alert warn">Belum ada perusahaan. Tambahkan perusahaan terlebih dahulu.</div>');
      }
      $('#btnAddPr', el)?.addEventListener('click', () => formMaster('perusahaan', null, (pr) => {
        const sel = $('select[name="perusahaanId"]', el);
        sel.insertAdjacentHTML('beforeend', opt(pr.id, pr.nama, pr.id));
        sel.value = pr.id;
        $('.alert.warn', el)?.remove();
      }));
      $('#btnMSave', el).onclick = sekali(async () => {
        const v = ambilForm($('#fMaster', el));
        const kurang = fields.filter((fd) => fd.req && !String(v[fd.k] || '').trim()).map((fd) => fd.l);
        if (kurang.length) { toast(`${kurang.join(', ')} wajib diisi`, 'err'); return; }
        const bad = fields.filter((fd) => fd.num && !isNum(parseNum(v[fd.k]))).map((fd) => fd.l);
        if (bad.length) { toast(`${bad.join(', ')} harus berupa angka`, 'err'); return; }
        const msg = m.validate?.(v);
        if (msg) { toast(msg, 'err'); return; }
        if (type === 'kapal' && S.kapal.some((k) => k.id !== row?.id && kunciKapal(k.nama) === kunciKapal(v.nama))) { toast('Kapal dengan nama ini sudah tersimpan', 'err'); return; }
        const beda = type === 'kapal' ? tidakCocokTpc(bacaTabelKapal(v.tabel).baris) : [];
        if (beda.length && !(await confirmBox('Tetap simpan? Displacement di tabel tidak cocok dengan TPC-nya. Periksa angkanya di buku kapal.', {
          ok: 'Tetap Simpan', batal: 'Periksa lagi', title: 'Periksa Tabel Kapal', ikon: I.warn, akibat: beda.map((x) => ['info', esc(x)]),
        }))) return;
        if (type === 'kapal' && v.bobot !== '4' && lcfTerbalik(bacaTabelKapal(v.tabel).baris.map((x) => ({ ...x, lcf: ubahLcf(x.lcf, asalLcf(v), parseNum(v.lbp)) })), parseNum(v.lbp))
          && !(await confirmBox('Tetap simpan? Di tabel ini LCF bergeser ke depan saat draft bertambah, padahal umumnya ke belakang. Mungkin arah plusnya terbalik. Periksa pilihan LCF dan keterangan di buku kapal.', {
            ok: 'Tetap Simpan', batal: 'Periksa lagi', title: 'Periksa Tanda LCF', ikon: I.warn,
          }))) return;
        const rec = { ...(row || {}), ...(m.clean ? m.clean(v, row) : v), id: row?.id || uid() };
        await putMaster(type, rec);
        localStorage.removeItem(drafKey);
        if (type === 'pegawai' && !S.settings.profilId) await saveSettings({ profilId: rec.id });
        await loadAll();
        close();
        toast(`${m.single} tersimpan`, 'ok');
        if (onSaved) onSaved(rec);
        else if (S.tab === 'data' && S.dataTab === 'master' && !S.view) renderMaster();
      });
    },
  });
}
