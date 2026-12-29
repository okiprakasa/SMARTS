// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Lembar Simpan Sounding: isian, penyimpanan, dan langkah sesudahnya.
import { fmt, esc, nowLocalIso, uid, titleCase, parseNum, kgm, waktuPendek } from './util.js';
import { hitung, hasilPasangan } from './calc.js';
import { jsonLaporan } from './tautan.js';
import { db } from './db.js';
import { barisDariSounding, pelajari } from './tabel.js';
import { cariPasangan } from './bantuan.js';
import { kunciKapal } from './draft.js';
import { salinPJ } from './samakan.js';
import { I } from './ikon.js';
import { $, $$, byId, profil, S, sekali, umum } from './inti.js';
import { loadAll } from './data.js';
import { bukaLapForm, bukaLembarContoh, bukaRekapKapal, formMaster, ke, sinkronBa } from './muat.js';
import { opt, sheet, toast } from './lembar.js';
import { MAKS_CATATAN, segCuaca, segZona } from './pilihan.js';
import { go } from './layar.js';
import { ambilForm, atapKeTangki, infoPJ, ISI_KAPAL, newCalc, opsiPenggunaJasa, saveDraft, snapKantor, snapPegawai } from './isian.js';
import { calcInput, lastCalc, lengkapiBaris } from './isian-hitung.js';
import { renderHitung, selesaiContoh } from './hitung.js';
import { cetakSounding, dataSounding, tandaiBilaBerubah } from './cetak.js';

/** Tangki yang tersimpan tanpa perusahaan mendapat pemiliknya begitu pengguna jasa sounding-nya diketahui. */
export async function lengkapiPemilikTangki(s) {
  if (!s.perusahaan?.id || s.input?.objek === 'kapal') return;
  const senomor = S.tangki.filter((t) => t.nomor === s.noTangki);
  const t = byId(S.tangki, s.raw?.tangkiId) || (senomor.length === 1 ? senomor[0] : null);
  if (!t || t.nomor !== s.noTangki || (t.perusahaanId && t.perusahaanId !== s.perusahaan.id)) return;
  const lokasi = t.lokasi || s.lokasi || '';
  if (t.perusahaanId && lokasi === (t.lokasi || '')) return;
  Object.assign(t, { perusahaanId: s.perusahaan.id, lokasi });
  await db.put('tangki', { ...t });
}

/** Pengguna jasa di sounding yang diubah sudah dihapus dari Data Master: salinannya dipertahankan selama tidak dipilih yang baru. */
const pjTerhapus = (s) => (s?.penggunaJasa?.nama && !byId(S.penggunaJasa, s.penggunaJasa.id) ? s.penggunaJasa.nama : '');
/** Sounding yang sudah dipakai di Laporan BA tidak boleh kehilangan pengguna jasanya. */
const dipakaiBa = (id) => !!id && S.laporan.some((r) => r.pairs.some((p) => p.awalId === id || p.akhirId === id));

export function bukaSimpanSounding() {
  if (umum()) return;
  const r = lastCalc;
  if (!r?.ok) return;
  const c = S.calc;
  if (c.contoh) {
    sheet({
      title: 'Data Contoh Selesai',
      body: `<div class="j-0-0-12 alert ok"><span>Hasil data contoh: <b>${fmt(r.kgm, 0)} KGM</b> (${fmt(r.massaMT, 3)} MT)</span></div>
        <p class="j-0-0-8">Pada sounding sebenarnya, tombol ini meminta nomor tangki, waktu, saksi, dan lokasi, lalu menyimpan datanya untuk Laporan Hitung dan Laporan BA.</p>
        <p class="j-0">Data contoh tidak disimpan agar tidak tercampur dengan data resmi.</p>`,
      foot: '<button class="btn ghost" data-close>Lanjut mencoba</button><button class="btn" id="btnMulaiAsli">Mulai sebenarnya</button>',
      onMount: (el, close) => { $('#btnMulaiAsli', el).onclick = () => { close(); selesaiContoh(); }; },
    });
    return;
  }
  const editRec = S.editId ? byId(S.sounding, S.editId) : null;
  // petugas di sounding yang diubah sudah dihapus dari Data Master: jangan diam-diam diganti petugas pertama di daftar
  const pegTiada = !!c.pegawaiId && !byId(S.pegawai, c.pegawaiId);
  const pegHilang = pegTiada ? (editRec?.pegawai?.nama || '') : '';
  if (pegTiada) c.pegawaiId = '';
  const pjHilang = pjTerhapus(editRec);
  if (c.penggunaJasaId && !byId(S.penggunaJasa, c.penggunaJasaId)) c.penggunaJasaId = '';
  if (!c.pegawaiId && !pegHilang) c.pegawaiId = profil()?.id || '';
  const pegOpts = `${pegHilang ? '<option value="">— Pilih —</option>' : ''}${S.pegawai.map((p) => opt(p.id, p.nama, c.pegawaiId)).join('')}`;
  const tanpaPJ = !S.penggunaJasa.length;
  const pjWajib = dipakaiBa(S.editId) && !pjHilang;
  const kapal = c.objek === 'kapal';
  const tkPilih = byId(S.tangki, c.tangkiId);
  const fromTank = !!tkPilih;
  const kunciNomor = fromTank && !!c.noTangki && tkPilih.nomor === c.noTangki; // sudah dipilih di langkah 2: tidak perlu diketik ulang
  const saranKapal = [...new Set(S.sounding.map((s) => s.namaKapal).filter(Boolean))];
  sheet({
    title: S.editId ? 'Perbarui Data Sounding' : 'Simpan Data Sounding',
    body: `
      <div class="j-0-0-14 alert ok"><span>Hasil: <b>${fmt(r.kgm, 0)} KGM</b> (${fmt(r.massaMT, 3)} MT)</span></div>
      ${r.warn.length
        ? `<div class="j-0-0-14 alert warn">${I.warn}<div><b>Periksa dulu sebelum menyimpan</b><ul>${r.warn
          .map((w) => `<li>${esc(w)}</li>`)
          .join('')}</ul></div></div>`
        : ''}
      <form id="fSimpan" class="grid" autocomplete="off">
        ${kapal ? `<div class="field"><label>Nama Kapal *</label><input class="input" name="namaKapal" list="dlKapal" value="${esc(c.namaKapal || '')}" placeholder="Cth: MT Bahari Jaya" required>
            <datalist id="dlKapal">${saranKapal.map((n) => `<option value="${esc(n)}">`).join('')}</datalist></div>` : ''}
        <div class="field"><label>Nomor Tangki *</label>${kunciNomor
    ? `<input class="input terkunci" name="noTangki" value="${esc(c.noTangki)}" readonly tabindex="-1"><span class="hint">Dari Data Master. Ganti tangkinya di langkah 2 Kalkulator.</span>`
    : `<input class="input" name="noTangki" list="dlTangki" value="${esc(c.noTangki)}" placeholder="${kapal ? 'Cth: WBT 1P, FOT 2S' : 'Cth: R17-A'}" autocapitalize="characters" required>
            <datalist id="dlTangki">${[
              ...new Set([...(kapal ? [] : S.tangki.map((t) => t.nomor)), ...S.sounding.filter((s) => (s.input?.objek === 'kapal') === kapal).map((s) => s.noTangki)]),
            ].map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`}</div>
        ${kapal ? `<div class="field"><label>Isi Tangki *</label><input class="input" name="isiTangki" value="${esc(c.isiTangki || '')}" placeholder="Cth: Air ballast" required>
          <div class="chips" id="chipIsi">${ISI_KAPAL.map((x) => `<button type="button" class="chip" data-isi="${x}">${x}</button>`).join('')}</div></div>` : ''}
        <div class="field"><label>Waktu Sounding *</label><input class="input" type="datetime-local" name="waktu" value="${esc(c.waktu)}" required>
          <button type="button" class="di-kiri j-a4 btn sm ghost" id="btnSekarang">Pakai waktu sekarang</button></div>
        <div class="field"><span class="label">Zona Waktu</span>${segZona('tz', c.tz)}</div>
        <div class="field"><label>${pjWajib ? 'Pengguna Jasa / Saksi *' : 'Pengguna Jasa / Saksi <small class="opsional">boleh menyusul</small>'}</label>
          ${tanpaPJ
            ? '<span class="hint">Belum ada datanya. Boleh diisi nanti, saat membuat Laporan BA.</span>'
            : `<select class="input" name="penggunaJasaId"><option value="">— Pilih —</option>${opsiPenggunaJasa(c.penggunaJasaId)}</select><span class="hint"
              id="infoPj">${esc(infoPJ(c.penggunaJasaId))}</span>`}
          ${pjHilang ? `<span class="hint awas"><span>Pengguna jasa sebelumnya sudah dihapus dari Data Master:</span> <b data-tetap>${esc(pjHilang)}</b></span>` : ''}
          <button type="button" class="di-kiri j-a4 btn sm ghost" id="btnTambahPJ">${I.plus} Tambah pengguna jasa</button></div>
        <div class="field"><label>${kapal || dipakaiBa(S.editId) ? 'Lokasi Sounding *' : 'Lokasi Sounding <small class="opsional">boleh menyusul</small>'}</label><input class="input" name="lokasi" value="${esc(c.lokasi)}"
          placeholder="${kapal ? 'Cth: Dermaga Pelabuhan Dumai' : 'Cth: Tangki Timbun PT Maju Jaya'}"></div>
        <div class="field"><label>Petugas Sounding *</label><select class="input" name="pegawaiId" required>${pegOpts}</select>
          ${pegHilang ? `<span class="hint awas"><span>Petugas sebelumnya sudah dihapus dari Data Master:</span> <b data-tetap>${esc(pegHilang)}</b></span>` : ''}</div>
        <div class="field"><span class="label">Cuaca <small class="opsional">opsional</small></span>${segCuaca(c.cuaca)}</div>
        <div class="field"><label for="fCatatan">Catatan Lapangan <small class="opsional">opsional</small></label>
          <textarea class="input" id="fCatatan" name="catatan" rows="2" maxlength="${MAKS_CATATAN}"
            placeholder="Cth: angin kencang, permukaan cairan diam, pompa mati saat diukur">${esc(c.catatan || '')}</textarea>
          <span class="hint">Ikut tercetak di Laporan Hitung. Tulis yang memengaruhi pengukuran atau pengambilan contoh.</span></div>
        ${fromTank || kapal ? '' : `<label class="switch"><span>Simpan data tangki ini untuk dipakai lagi<br><span
          class="tiny muted">Nomor, suhu kalibrasi, tinggi meja, koefisien muai</span></span><input type="checkbox"
          name="simpanTangki" ${S.editId ? '' : 'checked'}><span class="track"></span></label>`}
      </form>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="btnDoSave">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      const f = $('#fSimpan', el);
      const pjSel = f.penggunaJasaId;
      $('#chipIsi', el)?.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { f.isiTangki.value = b.dataset.isi; f.isiTangki.classList.remove('invalid'); } });
      $('#btnSekarang', el).onclick = () => { f.waktu.value = nowLocalIso(); f.waktu.classList.remove('invalid'); };
      // cuaca boleh dikosongkan lagi: ketuk pilihan yang sedang aktif
      let cuacaTadi = c.cuaca || '';
      $$('input[name="cuaca"]', f).forEach((x) => x.addEventListener('click', () => {
        if (x.value === cuacaTadi) { x.checked = false; cuacaTadi = ''; } else cuacaTadi = x.value;
      }));
      const isiLokasi = () => {
        const pj = byId(S.penggunaJasa, pjSel?.value);
        const pr = byId(S.perusahaan, pj?.perusahaanId);
        if (pr && !kapal && !f.lokasi.value.trim()) f.lokasi.value = `Tangki Timbun ${pr.nama}`;
      };
      pjSel?.addEventListener('change', () => { isiLokasi(); $('#infoPj', el).textContent = infoPJ(pjSel.value); });
      isiLokasi();
      $('#btnTambahPJ', el).onclick = () => formMaster('penggunaJasa', null, (row) => {
        S.calc.penggunaJasaId = row.id;
        Object.assign(S.calc, ambilForm(f));
        close();
        bukaSimpanSounding();
      });
      $('#btnDoSave', el).onclick = sekali(async () => {
        const v = ambilForm(f);
        Object.assign(S.calc, {
          ...(kapal ? { namaKapal: v.namaKapal, isiTangki: v.isiTangki } : {}), noTangki: v.noTangki, waktu: v.waktu, tz: v.tz, lokasi: v.lokasi,
          pegawaiId: v.pegawaiId, penggunaJasaId: v.penggunaJasaId || '', cuaca: v.cuaca || '', catatan: (v.catatan || '').slice(0, MAKS_CATATAN),
        });
        saveDraft();
        const ok = await simpanSounding(v.simpanTangki === 'on');
        if (ok) close();
      });
    },
  });
}

async function simpanSounding(simpanTangki) {
  const c = S.calc;
  if (c.contoh) return false; // data contoh tidak pernah disimpan
  lengkapiBaris(c);
  const r = hitung(calcInput(c), S.settings.opts);
  const noTangki = c.noTangki.trim().toUpperCase();
  const peg = byId(S.pegawai, c.pegawaiId);
  const pj = byId(S.penggunaJasa, c.penggunaJasaId);
  const lama = S.editId ? byId(S.sounding, S.editId) : null;
  const saksi = pj ? salinPJ(pj) : pjTerhapus(lama) ? { penggunaJasa: lama.penggunaJasa, perusahaan: lama.perusahaan || {} } : { penggunaJasa: {}, perusahaan: {} };
  const kapal = c.objek === 'kapal';
  const namaKapal = kapal ? String(c.namaKapal || '').replace(/\s+/g, ' ').trim() : '';
  const miss = []; const kolom = [];
  const kurang = (nama, k) => { miss.push(nama); kolom.push(k); };
  if (kapal && !namaKapal) kurang('Nama kapal', 'namaKapal');
  if (!noTangki) kurang('Nomor tangki', 'noTangki');
  if (kapal && !String(c.isiTangki || '').trim()) kurang('Isi tangki', 'isiTangki');
  if (!c.waktu) kurang('Waktu sounding', 'waktu');
  if (!saksi.penggunaJasa.nama && dipakaiBa(S.editId)) kurang('Pengguna jasa', 'penggunaJasaId');
  if (!c.lokasi.trim() && (kapal || dipakaiBa(S.editId))) kurang('Lokasi sounding', 'lokasi'); // tangki darat boleh menyusul di Laporan BA
  if (!peg) kurang('Petugas', 'pegawaiId');
  $$('#fSimpan .invalid').forEach((x) => x.classList.remove('invalid'));
  if (miss.length) {
    toast(`${miss.join(', ')} belum diisi`, 'err');
    // kolomnya bisa di luar layar: tandai semua, lalu bawa ke yang pertama
    const el = kolom.map((k) => $(`#fSimpan [name="${k}"]`)).filter(Boolean);
    el.forEach((x) => { x.classList.add('invalid'); x.addEventListener('input', () => x.classList.remove('invalid'), { once: true }); });
    el[0]?.scrollIntoView({ block: 'center' }); el[0]?.focus({ preventScroll: true });
    return false;
  }
  if (!r.ok) { toast(r.err[0] || 'Data perhitungan belum lengkap', 'err'); return false; }
  const dup = S.sounding.find((s) => s.id !== S.editId && s.noTangki === noTangki && s.waktu === c.waktu && (s.namaKapal || '') === namaKapal);
  if (dup) { toast(`Sounding tangki ${noTangki} pada waktu yang sama sudah ada`, 'err'); return false; }

  const prev = S.editId ? byId(S.sounding, S.editId) : null;
  const { err, warn, ok, ...hasil } = r;
  const rec = {
    id: S.editId || uid(),
    createdAt: prev?.createdAt || Date.now(),
    updatedAt: Date.now(),
    input: calcInput(c),
    raw: { ...c },
    hasil,
    opts: { ...S.settings.opts },
    noTangki,
    ...(kapal ? { namaKapal, isiTangki: titleCase(c.isiTangki) } : {}),
    lokasi: titleCase(c.lokasi),
    waktu: c.waktu,
    tz: c.tz,
    cuaca: c.cuaca || '',
    catatan: (c.catatan || '').replace(/\s+/g, ' ').trim(),
    pegawai: snapPegawai(peg),
    emailPetugas: S.akun?.email || prev?.emailPetugas || '',
    ...saksi,
    kantor: snapKantor(byId(S.kantor, peg.kantorId)),
  };
  if (prev?.contoh) rec.contoh = prev.contoh; // Lembar Contoh (fitur-lembar.js) tidak ikut hilang saat soundingnya diubah
  if (prev?.verifikasi) rec.verifikasi = prev.verifikasi;
  if (prev?.verifikasiLama) rec.verifikasiLama = prev.verifikasiLama;
  await tandaiBilaBerubah(rec, jsonLaporan(dataSounding(rec)), 'Data sounding diubah oleh petugas');
  // tangki baru dicatat di soundingnya juga: tanpa pengguna jasa dan lokasi, hanya id ini yang memasangkan sounding awal dan akhir
  const idBaru = simpanTangki && !kapal && !S.tangki.some((t) => t.nomor === noTangki && (!pj || !t.perusahaanId || t.perusahaanId === pj.perusahaanId)) ? uid() : '';
  if (idBaru) rec.raw.tangkiId = idBaru;
  await db.put('sounding', rec);
  // baris tabel kalibrasi yang dipakai sounding ini dicatat ke tangkinya (baris yang sudah ada tidak ditimpa, angka dari baris lain dilewati)
  const baris = barisDariSounding(r.tabel, c.metode, parseNum(c.v1), parseNum(c.v2), parseNum(c.vFraksi), c.baris);
  const tk = byId(S.tangki, c.tangkiId);
  if (tk) { const baru = pelajari(tk, baris); if (baru) await db.put('tangki', baru); }
  if (idBaru) {
    const t0 = {
      id: idBaru, nomor: noTangki, perusahaanId: pj?.perusahaanId || '', lokasi: rec.lokasi,
      suhuKalibrasi: c.suhuKalibrasi, tinggiMeja: c.tinggiMeja, muai: c.muai, metode: c.metode, ...atapKeTangki(c),
    };
    await db.put('tangki', pelajari({ ...t0, tabel: '', fraksi: '' }, baris) || t0);
    c.tangkiId = t0.id; // sounding berikutnya (mis. sounding akhir) langsung memakai tabel tangki ini
  }
  await loadAll();
  await lengkapiPemilikTangki(rec);
  const wasEdit = !!S.editId;
  // pertahankan data tangki & pengguna jasa untuk sounding berikutnya (mis. sounding akhir)
  S.calc = newCalc({
    metode: c.metode, suhuKalibrasi: c.suhuKalibrasi, tinggiMeja: c.tinggiMeja, muai: c.muai, density: c.density, densAsal: c.densAsal, rhoLab: c.rhoLab, suhuLab: c.suhuLab, koefDens: c.koefDens,
    // tanpa ini density 15 °C terbaca sebagai density suhu cairan; VCF, BSW, dan air bebas diisi lagi karena berubah tiap pengukuran
    cairan: c.cairan, udara: c.udara, ukur: c.ukur, ullageAcuan: c.ullageAcuan,
    atapBerat: c.atapBerat, atapTabel: c.atapTabel, atapAcuan: c.atapAcuan,
    ...(kapal ? { objek: 'kapal', namaKapal: c.namaKapal, isiTangki: c.isiTangki } : { tangkiId: c.tangkiId, noTangki: c.noTangki }),
    lokasi: c.lokasi, tz: c.tz, pegawaiId: c.pegawaiId, penggunaJasaId: c.penggunaJasaId,
  });
  S.editId = null;
  saveDraft();
  if (wasEdit) {
    go('data');
    // BA yang belum dicetak ikut diperbarui sendiri (segarkanSalinan); yang sudah dicetak perlu persetujuan karena QR-nya berubah
    const ba = S.laporan.find((x) => !x.diterima && x.verifikasi?.kode && x.pairs.some((p) => p.awalId === rec.id || p.akhirId === rec.id));
    if (ba) toast('Data sounding diperbarui. Laporan BA yang sudah dicetak masih memakai data lama.', 'ok', { label: 'Perbarui', fn: () => sinkronBa(ba.id) });
    else toast('Data sounding diperbarui', 'ok');
  } else {
    renderHitung();
    if (S.settings.pemandu) langkahSetelahSimpan(rec);
    else toast(`Tersimpan: Tangki ${noTangki} · ${fmt(r.kgm, 0)} KGM`, 'ok', { label: 'PDF', fn: () => cetakSounding(rec.id) });
  }
  return true;
}

/** Setelah sounding tersimpan: tunjukkan langkah berikutnya (bisa dimatikan di Setelan). */
function langkahSetelahSimpan(rec) {
  const awal = cariPasangan(rec, S.sounding, S.laporan);
  const tangkiLain = rec.input.objek === 'kapal' && S.sounding.some((s) => s.input?.objek === 'kapal' && kunciKapal(s.namaKapal) === kunciKapal(rec.namaKapal) && s.noTangki !== rec.noTangki);
  sheet({
    title: 'Sounding Tersimpan',
    body: `<div class="j-0-0-12 alert ok"><span>Tangki <b>${esc(rec.noTangki)}</b>: <b>${kgm(rec.hasil.massaMT)} KGM</b></span></div>
      ${awal ? `<p class="j-0-0-6">Sounding sebelumnya pada tangki ini (${esc(waktuPendek(awal.waktu, awal.tz))}) berisi ${kgm(awal.hasil.massaMT)} KGM.</p>
        <p class="j-0">Bila itu <b>sounding awal</b> dan yang baru ini <b>sounding akhir</b>, barang yang keluar <b>${kgm(hasilPasangan(
          awal.hasil.massaMT, rec.hasil.massaMT
        ))} KGM</b>. Anda bisa langsung membuat Laporan BA.</p>`
        : rec.input.objek === 'kapal' ? '<p class="j-0-0-6"><b>Langkah berikutnya</b></p><ol class="pd-steps"><li>Cetak atau bagikan Laporan Hitung bila diperlukan.</li><li>Lanjutkan ke tangki kapal berikutnya. Nama kapal, isi tangki, dan lokasinya sudah terisi.</li><li>Setelah semua tangki diukur, jumlahkan di <b>Rekap Tangki Kapal</b>.</li></ol><p class="j-8-0-0 small muted">Sounding tangki kapal tidak dipakai di Laporan BA.</p>'
        : `<p class="j-0-0-6"><b>Langkah berikutnya</b></p><ol class="pd-steps"><li>Cetak atau bagikan Laporan Hitung bila diperlukan.</li>
          <li>Setelah pemuatan selesai, ukur lagi tangki ini sebagai <b>sounding akhir</b>. Data tangkinya sudah terisi di menu Sounding.</li><li>Buat Laporan BA dari pasangan sounding awal dan akhir.</li></ol>`}
      ${rec.input.objek === 'kapal'
        ? (tangkiLain ? `<button type="button" class="j-a12 lc-baris" id="lsRekap"><i>${I.kapal}</i><span><b>Rekap Tangki Kapal</b><small>Jumlahkan semua tangki kapal ini dalam satu lembar.</small></span>${I.chevron}</button>` : '')
        : `<button type="button" class="j-a12 lc-baris" id="lsContoh"><i>${I.flask}</i><span><b>Lembar Contoh</b><small>Bila contoh barang diambil: kedalaman dan volumenya sudah dihitung.</small></span>${I.chevron}</button>`}
      <p class="j-12-0-0 tiny muted"${ke('Kemudahan')}>Petunjuk ini bisa dimatikan di <b>Setelan › Aplikasi › Kemudahan</b>.</p>`,
    foot: `<button class="btn ghost" id="lsPdf">${I.pdf} Laporan Hitung</button>${awal
      ? `<button class="btn" id="lsBa">${I.docPlus} Buat BA</button>`
      : '<button class="btn" data-close>Lanjut</button>'}`,
    onMount: (el, close) => {
      $('#lsContoh', el)?.addEventListener('click', () => { close(); bukaLembarContoh(rec.id); });
      $('#lsRekap', el)?.addEventListener('click', () => { close(); bukaRekapKapal(rec.id); });
      $('#lsPdf', el).onclick = () => { close(); cetakSounding(rec.id); };
      $('#lsBa', el)?.addEventListener('click', () => { close(); S.dataTab = 'laporan'; bukaLapForm(null, [{ awalId: awal.id, akhirId: rec.id }]); });
    },
  });
}
