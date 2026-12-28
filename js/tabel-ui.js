// Lembar "Tabel Kalibrasi" untuk satu tangki (Data Master › Tangki). Semua perubahan langsung disimpan.
import { esc, fmt, parseNum, isNum } from './util.js';
import { bacaTabel, tulisTabel, ringkasTabel, barisJanggal, bacaTempel, tebakSatuan } from './tabel.js';

const SATUAN = [['cm', 'cm'], ['m', 'meter'], ['mm', 'mm']];
const SEBAB = [['bukan', 'baris judul atau bukan angka'], ['cm', 'baris bukan kelipatan 1 cm'], ['minus', 'baris volumenya minus']];
const BESAR = 3e6; // huruf; tabel satu tangki jauh di bawah ini
const tinggiM = (cm) => `${fmt(cm / 100, 2)} m`;

/**
 * t = rekaman tangki. alat = { sheet, toast, konfirmasi(pesan, opsi) -> Promise<bool>, simpan(rek) -> Promise,
 * dariSounding: { cm: {cm: liter}, fraksi: {mm: liter} } baris dari sounding tersimpan tangki ini }.
 */
export function bukaTabelTangki(t, alat) {
  const { sheet, toast, konfirmasi, simpan, dariSounding } = alat;
  let rek = t;
  let satuan = 'cm';
  sheet({
    title: `Tabel Kalibrasi Tangki ${t.nomor}`,
    body: `<div id="tbRingkas"></div>
      <details class="tb-tempel" id="tbTempel"><summary>Tempel dari Excel</summary>
        <p class="tiny muted">Salin dua kolom dari Excel atau dokumen tabel: <b>tinggi</b> dan <b>volume (liter)</b>, lalu tempel di sini. Baris judul dilewati otomatis.</p>
        <div class="tb-berkas"><label class="btn sm secondary" for="tbFile">Buka berkas CSV</label><input type="file" id="tbFile" class="hidden"
          accept=".csv,.txt,text/csv,text/plain"><button type="button" class="btn sm ghost" id="tbContoh">Unduh contoh kosong</button></div>
        <textarea class="input" id="tbTeks" rows="4" placeholder="1234	5678901&#10;1235	5683120"></textarea>
        <div class="tb-satuan"><span class="small muted">Kolom tinggi dalam</span><div class="seg" id="tbSatuan">${SATUAN.map(([v, l]) =>
          `<button type="button" data-v="${v}" class="${v === satuan ? 'active' : ''}">${l}</button>`).join('')}</div></div>
        <div id="tbKolom"></div>
        <div class="small" id="tbBaca" aria-live="polite"></div>
        <button type="button" class="btn block" id="tbTambah" disabled>Tambahkan ke tabel</button></details>
      <div id="tbAmbil"></div>
      <h4 class="tb-judul">Tabel fraksi <small class="muted">opsional, liter per mm</small></h4>
      <div class="tb-fraksi" id="tbFraksi"></div>
      <h4 class="tb-judul">Baris tersimpan</h4>
      <input class="input search" id="tbCari" type="search" inputmode="decimal" placeholder="Cari tinggi, mis. 12,34 (meter)">
      <div class="tb-daftar" id="tbDaftar"></div>`,
    foot: '<button class="btn ghost danger-teks" id="tbHapusSemua">Hapus semua</button><button class="btn" data-close>Selesai</button>',
    onMount: (el) => {
      el.classList.add('sheet-tabel');
      const $ = (s) => el.querySelector(s);
      const tabel = () => bacaTabel(rek.tabel);
      const fraksi = () => bacaTabel(rek.fraksi);
      const ganti = async (m, f) => {
        rek = { ...rek, tabel: tulisTabel(m), fraksi: tulisTabel(f) };
        await simpan(rek);
        gambar();
      };

      const gambar = () => {
        const r = ringkasTabel(rek);
        $('#tbRingkas').innerHTML = r.baris || r.fraksi
          ? `<div class="tb-ringkas"><div><b class="num">${fmt(r.baris, 0)}</b><small>baris cm</small></div>${r.baris
            ? `<div><b class="num">${tinggiM(r.dari)} – ${tinggiM(r.sampai)}</b><small>rentang tinggi</small></div>`
            : ''}<div><b class="num">${r.fraksi}/9</b><small>fraksi mm</small></div></div>
            <p class="tiny muted">Kalkulator mengisi V1, V2, dan fraksi sendiri bila barisnya ada. Baris dari sounding yang disimpan ikut tercatat di sini.</p>`
          : `<div class="tb-kosong"><b>Tabel masih kosong</b><p
            class="small muted">Tidak perlu mengetik seluruh tabel. Setiap sounding tangki ini yang disimpan otomatis mencatat baris yang dipakai. Bisa juga tempel dari Excel.</p></div>`;
        // baris dari sounding lama yang belum tercatat
        const m = tabel(); const f = fraksi();
        const baruCm = Object.entries(dariSounding.cm).filter(([k]) => !m.has(+k));
        const baruF = Object.entries(dariSounding.fraksi).filter(([k]) => !f.has(+k));
        const n = baruCm.length + baruF.length;
        $('#tbAmbil').innerHTML = n ? `<button type="button" class="btn secondary block" id="tbAmbilBtn">Ambil ${n} baris dari sounding tersimpan</button>` : '';
        $('#tbAmbilBtn')?.addEventListener('click', () => {
          const m2 = new Map(m); const f2 = new Map(f);
          for (const [k, v] of baruCm) m2.set(+k, v);
          for (const [k, v] of baruF) f2.set(+k, v);
          ganti(m2, f2).then(() => toast(`${n} baris ditambahkan`, 'ok'));
        });
        $('#tbFraksi').innerHTML = Array.from({ length: 9 }, (_, i) => i + 1)
          .map((mm) => `<label><span>${mm} mm</span><input class="input num" inputmode="decimal" data-mm="${mm}"
            value="${isNum(f.get(mm)) ? String(f.get(mm)).replace('.', ',') : ''}" placeholder="–"></label>`)
          .join('');
        daftar();
      };

      const daftar = () => {
        const m = tabel();
        const janggal = barisJanggal(m);
        const q = parseNum($('#tbCari').value);
        let k = [...m.keys()].sort((a, b) => a - b);
        if (isNum(q)) { const cm = q < 40 ? Math.round(q * 100) : Math.round(q); k = k.filter((x) => Math.abs(x - cm) <= 5); }
        $('#tbDaftar').innerHTML = k.length
          ? `${janggal.size ? `<p class="tb-awas">${janggal.size} baris volumenya tidak naik dari baris sebelumnya. Kemungkinan salah ketik, periksa yang bertanda merah.</p>` : ''}
            ${k.map((x) => `<div class="tb-baris${janggal.has(x) ? ' janggal' : ''}"><span class="num">${tinggiM(x)}</span><b
              class="num">${fmt(m.get(x), 3, true)} L</b><button type="button"
              class="icon-btn" data-hapus="${x}" aria-label="Hapus baris ${tinggiM(x)}">×</button></div>`).join('')}`
          : `<p class="small muted tb-nol">${m.size ? 'Tidak ada baris di sekitar tinggi itu.' : 'Belum ada baris.'}</p>`;
      };

      // tempel
      let pilih = null; // nomor kolom volume bila tempelannya punya lebih dari satu kolom angka
      const baca = () => {
        const teks = $('#tbTeks').value;
        const { baris, lewat, sebab, kolom, perluPilih, ribuan } = bacaTempel(teks, satuan, pilih);
        $('#tbKolom').innerHTML = kolom.length > 1 ? `<fieldset class="tb-kolom"><legend class="small"><b>Pilih kolom volumenya</b></legend>
          <p class="tiny muted">Tabel ini punya ${kolom.length} kolom angka selain tinggi. Untuk tabel per trim, pilih kolom trim 0.</p>
          <div class="ds-saat">${kolom.map((k) =>
            `<label><input type="radio" name="tbKolom" value="${k.i}" ${k.i === pilih ? 'checked' : ''}><span>${k.judul
              ? `<b data-tetap>${esc(k.judul)}</b>`
              : `<b>Kolom ${k.i + 1}</b>`}<small class="num"
              data-tetap>${k.contoh.map(esc).join('<br>')}</small></span></label>`)
            .join('')}</div></fieldset>` : '';
        if (perluPilih) {
          $('#tbBaca').innerHTML = '<p>Pilih dulu kolom volumenya agar baris bisa ditambahkan.</p>';
          $('#tbTambah').disabled = true;
          return new Map();
        }
        const ada = [...baris.keys()].filter((x) => tabel().has(x)).length;
        // diperiksa bersama baris yang sudah tersimpan, sebelum ikut disimpan
        const janggal = [...barisJanggal(new Map([...tabel(), ...baris]))].filter((x) => baris.has(x)).sort((a, b) => a - b);
        $('#tbBaca').innerHTML = !teks.trim() ? '' : `<p><b>${baris.size} baris terbaca</b>${baris.size
          ? ` <span data-tetap>(${tinggiM(Math.min(...baris.keys()))} – ${tinggiM(Math.max(...baris.keys()))})</span>`
          : ''}${ada ? ` · <span>${ada} mengganti baris lama</span>` : ''}</p>
          ${lewat ? `<p>${lewat} baris dilewati:</p><ul class="tb-lewat muted">${SEBAB.filter(([k]) => sebab[k]).map(([k, l]) => `<li>${sebab[k]} ${l}</li>`).join('')}</ul>` : ''}
          ${janggal.length ? `<div class="tb-awas"><p>${janggal.length} baris volumenya tidak naik dari baris sebelumnya. Periksa sebelum ditambahkan:</p><p class="num"
            data-tetap>${janggal.slice(0, 5)
            .map((x) => `${tinggiM(x)} = ${fmt(baris.get(x), 3, true)} L`)
            .join('<br>')}${janggal.length > 5 ? '<br>…' : ''}</p></div>` : ''}
          ${ribuan ? `<p class="tb-awas">Volume "${esc(ribuan)}" terbaca ${fmt(parseNum(ribuan), 3, true)} liter. Bila itu pemisah ribuan, hapus dulu pemisahnya di Excel.</p>` : ''}`;
        $('#tbTambah').disabled = !baris.size;
        return baris;
      };
      $('#tbKolom').onchange = (e) => { pilih = +e.target.value; baca(); $('#tbKolom input:checked')?.focus(); };
      $('#tbContoh').onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['\ufeffTinggi (cm);Volume (liter)\r\n'], { type: 'text/csv' }));
        a.download = 'contoh-tabel-tangki.csv'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      };
      $('#tbFile').onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const teks = f.size > BESAR ? '' : await f.text().catch(() => '');
        e.target.value = ''; // berkas yang sama bisa dipilih lagi
        if (/^PK/.test(teks) || /\.xlsx?$/i.test(f.name)) { toast('Berkas Excel belum bisa dibaca. Di Excel, simpan dulu sebagai CSV.', 'err'); return; }
        if (!teks.trim() || teks.includes('\0')) { toast('Berkas tidak bisa dibaca. Pilih berkas CSV berisi tinggi dan volume.', 'err'); return; }
        $('#tbTeks').value = teks;
        $('#tbTeks').dispatchEvent(new Event('input'));
      };
      $('#tbTeks').addEventListener('input', () => {
        pilih = null; // isinya berganti: kolom volumenya bisa lain
        const tebak = tebakSatuan($('#tbTeks').value);
        if (tebak !== satuan) { satuan = tebak; el.querySelectorAll('#tbSatuan button').forEach((b) => b.classList.toggle('active', b.dataset.v === satuan)); }
        baca();
      });
      $('#tbSatuan').onclick = (e) => {
        const b = e.target.closest('button[data-v]');
        if (!b) return;
        satuan = b.dataset.v;
        el.querySelectorAll('#tbSatuan button').forEach((x) => x.classList.toggle('active', x === b));
        baca();
      };
      $('#tbTambah').onclick = async () => {
        const baris = baca();
        if (!baris.size) return;
        const m = new Map(tabel());
        for (const [x, v] of baris) m.set(x, v);
        await ganti(m, fraksi());
        $('#tbTeks').value = ''; baca();
        $('#tbTempel').open = false;
        toast(`${baris.size} baris disimpan`, 'ok');
      };
      // fraksi
      $('#tbFraksi').addEventListener('change', (e) => {
        const inp = e.target.closest('[data-mm]');
        if (!inp) return;
        const f = new Map(fraksi()); const v = parseNum(inp.value);
        if (!inp.value.trim()) f.delete(+inp.dataset.mm);
        else if (isNum(v) && v >= 0) f.set(+inp.dataset.mm, v);
        else { inp.classList.add('invalid'); return; }
        inp.classList.remove('invalid');
        ganti(tabel(), f);
      });
      // daftar
      $('#tbCari').oninput = daftar;
      $('#tbDaftar').onclick = (e) => {
        const b = e.target.closest('[data-hapus]');
        if (!b) return;
        const m = new Map(tabel()); m.delete(+b.dataset.hapus);
        ganti(m, fraksi());
      };
      $('#tbHapusSemua').onclick = async () => {
        if (!tabel().size && !fraksi().size) return;
        const n = tabel().size + fraksi().size;
        if (await konfirmasi(`Hapus semua baris tabel kalibrasi Tangki ${t.nomor}?`, {
          ok: 'Hapus Semua', danger: true, title: 'Hapus Tabel Kalibrasi',
          akibat: [['bahaya', `${fmt(n, 0)} baris <b>TERHAPUS</b>. Baris yang ditempel dari Excel harus ditempel ulang`], ['aman', 'Sounding yang sudah tersimpan tidak berubah']],
        })) ganti(new Map(), new Map());
      };
      gambar();
    },
  });
}
