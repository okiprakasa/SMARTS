// Lembar "Tabel Kalibrasi" untuk satu tangki (Data Master › Tangki). Semua perubahan langsung disimpan.
import { esc, fmt, parseNum, isNum } from './util.js';
import { bacaTabel, tulisTabel, ringkasTabel, barisJanggal, bacaTempel, tebakSatuan } from './tabel.js';

const SATUAN = [['cm', 'cm'], ['m', 'meter'], ['mm', 'mm']];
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
        <textarea class="input" id="tbTeks" rows="4" placeholder="1234	5678901&#10;1235	5683120"></textarea>
        <div class="tb-satuan"><span class="small muted">Kolom tinggi dalam</span><div class="seg" id="tbSatuan">${SATUAN.map(([v, l]) => `<button type="button" data-v="${v}" class="${v === satuan ? 'active' : ''}">${l}</button>`).join('')}</div></div>
        <p class="small" id="tbBaca"></p>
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
          ? `<div class="tb-ringkas"><div><b class="num">${fmt(r.baris, 0)}</b><small>baris cm</small></div>${r.baris ? `<div><b class="num">${tinggiM(r.dari)} – ${tinggiM(r.sampai)}</b><small>rentang tinggi</small></div>` : ''}<div><b class="num">${r.fraksi}/9</b><small>fraksi mm</small></div></div>
            <p class="tiny muted">Kalkulator mengisi V1, V2, dan fraksi sendiri bila barisnya ada. Baris dari sounding yang disimpan ikut tercatat di sini.</p>`
          : `<div class="tb-kosong"><b>Tabel masih kosong</b><p class="small muted">Tidak perlu mengetik seluruh tabel. Setiap sounding tangki ini yang disimpan otomatis mencatat baris yang dipakai. Bisa juga tempel dari Excel.</p></div>`;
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
        $('#tbFraksi').innerHTML = Array.from({ length: 9 }, (_, i) => i + 1).map((mm) => `<label><span>${mm} mm</span><input class="input num" inputmode="decimal" data-mm="${mm}" value="${isNum(f.get(mm)) ? String(f.get(mm)).replace('.', ',') : ''}" placeholder="–"></label>`).join('');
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
            ${k.map((x) => `<div class="tb-baris${janggal.has(x) ? ' janggal' : ''}"><span class="num">${tinggiM(x)}</span><b class="num">${fmt(m.get(x), 3, true)} L</b><button type="button" class="icon-btn" data-hapus="${x}" aria-label="Hapus baris ${tinggiM(x)}">×</button></div>`).join('')}`
          : `<p class="small muted tb-nol">${m.size ? 'Tidak ada baris di sekitar tinggi itu.' : 'Belum ada baris.'}</p>`;
      };

      // tempel
      const baca = () => {
        const teks = $('#tbTeks').value;
        const { baris, lewat } = bacaTempel(teks, satuan);
        const ada = [...baris.keys()].filter((x) => tabel().has(x)).length;
        $('#tbBaca').innerHTML = teks.trim() ? `<b>${baris.size}</b> baris terbaca${baris.size ? ` (${tinggiM(Math.min(...baris.keys()))} – ${tinggiM(Math.max(...baris.keys()))})` : ''}${ada ? `, ${ada} mengganti baris lama` : ''}${lewat ? ` · ${lewat} baris dilewati` : ''}` : '';
        $('#tbTambah').disabled = !baris.size;
        return baris;
      };
      $('#tbTeks').addEventListener('input', () => {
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
