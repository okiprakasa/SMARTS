// Dimuat saat dibutuhkan (lihat fitur() di muat.js). Laporan › Draft Survey › Draft Video: bacaan DraftVision yang disimpan beta tester.
// Semuanya hanya ada di perangkat ini (IndexedDB draftvision-beta); membuka dan membaca videonya di draftvision.html.
import { bagikanBacaan, muatBacaan } from './beta-bacaan.js';
import { esc, fmt, waktuPendek } from './util.js';
import { I } from './ikon.js';
import { $, byId, S, sekali } from './inti.js';
import { bukaLihat, confirmBox, sheet, toast } from './lembar.js';
import { pasangNama } from './pilihan.js';
import { cocokCari, dalamTgl, infoSaring, kartuBertahap, lencanaTgl, renderData, tulisTakKetemu } from './laporan.js';

const B = () => window.Bacaan;
const nama = (r) => r.kapal || 'Kapal belum diisi';
/** Isi S.bacaan. Yang rusak dilewati oleh SimpanBacaan. */
export async function muatDaftar() {
  await muatBacaan();
  S.bacaan = (await window.SimpanBacaan.daftar()).sort((a, b) => B().waktuAmbil(b.isi).localeCompare(B().waktuAmbil(a.isi)));
}
export const bacaBaru = () => bukaLihat('draftvision.html');

const ikonKecil = (a, id, n, ikon, kelas = '') => `<button class="icon-btn ${kelas}" data-a="${a}" data-id="${id}" title="${n}" aria-label="${n}">${ikon}</button>`;
function kartu({ id: kode, isi: r, video }) {
  const id = esc(kode); const w = B().waktuAmbil(r); const letak = B().labelBacaan(r);
  return `<div class="item ds-item" data-id="${id}"><div class="item-head ada-tgl">${lencanaTgl(w)}
      <div><div class="item-title"${r.kapal ? ' data-tetap' : ''}>${esc(nama(r))}</div>${r.perusahaan ? `<div class="it-pt" data-tetap>${esc(r.perusahaan)}</div>` : ''}</div>
      <div class="item-value" data-tetap>${fmt(r.draft, 2)} m<small>± ${B().cm(r.galat)} cm</small></div></div>
    <div class="it-ukur"><span class="jam" data-tetap>${I.jam}${esc(w.slice(11).replace(':', '.'))}</span>${letak ? `<span>${I.kapal}<span>${esc(letak)}</span></span>` : ''}<span>${I.video}<span>${B().lama(r)} detik${r.singkat ? ', videonya singkat' : ''}</span></span></div>
    ${r.catatan ? `<div class="it-catatan" data-tetap>${esc(r.catatan)}</div>` : ''}
    <div class="item-actions"><button class="btn sm secondary" data-a="buka" data-id="${id}">${video ? I.video : I.table} ${video ? 'Lihat Video' : 'Lihat Hasil'}</button>${ikonKecil('bagi', id, 'Bagikan', I.share)}${ikonKecil('unduh', id, video ? 'Unduh' : 'Unduh Excel', I.unduh)}${ikonKecil('ubah', id, 'Edit', I.edit)}
      ${ikonKecil('hapus', id, 'Hapus', I.trash, 'danger')}</div></div>`;
}
const cocok = () => {
  const q = S.q.trim().toLowerCase();
  return S.bacaan.filter(({ isi: r }) => !q || cocokCari(q, [r.kapal, r.perusahaan, r.catatan, B().labelBacaan(r), fmt(r.draft, 2), waktuPendek(B().waktuAmbil(r))]));
};
/** Waktu bacaan yang cocok dengan pencarian, untuk kalender saringan. */
export const tanggalCocok = () => cocok().map(({ isi: r }) => B().waktuAmbil(r));
export function daftar(el, batas, tersaring) {
  const semua = S.bacaan; const list = cocok().filter(({ isi: r }) => dalamTgl(B().waktuAmbil(r), batas));
  if (!semua.length) {
    el.innerHTML = `<div class="empty">${I.video}<p>Belum ada draft dari video. Rekam naik turunnya air di angka draft, lalu hasilnya disimpan di sini.</p></div>`;
  } else if (!list.length) tulisTakKetemu(el, tersaring);
  else kartuBertahap(el, `<p class="tiny muted ket-perangkat">Hanya ada di perangkat ini, dan terhapus bila Anda keluar akun.</p>${infoSaring(list.length, semua.length, tersaring)}`, list, kartu);
  el.onclick = (e) => { const b = e.target.closest('[data-a]'); const d = b && byId(S.bacaan, b.dataset.id); if (d) AKSI[b.dataset.a]?.(d, b); };
}

function unduhExcel(d) {
  try { B().unduhExcel(d.isi); toast('Excel diunduh.', 'ok'); } catch (e) { console.warn('excel', e); toast('Excel belum bisa dibuat. Buka bacaannya, lalu unduh dari sana.', 'err'); }
}
async function unduhVideo(d) {
  try {
    const { berkas } = await window.SimpanBacaan.video(d.id); const r = d.isi;
    const akhiran = [['quicktime', 'mov'], ['webm', 'webm'], ['3gpp', '3gp']].find(([j]) => berkas.type.includes(j))?.[1] || 'mp4';
    const a = document.createElement('a'); a.href = URL.createObjectURL(berkas);
    a.download = `Video draft ${r.kapal || ''} ${B().waktuAmbil(r).replace('T', ' ').replace(':', '.')}`.replace(/[^\p{L}\p{N} .-]+/gu, ' ').replace(/ +/g, ' ') + `.${akhiran}`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Video diunduh.', 'ok');
  } catch (e) { console.warn('video', e); toast('Videonya belum bisa diunduh. Coba lagi.', 'err'); }
}
function pilihUnduh(d) {
  const r = d.isi;
  sheet({
    title: 'Unduh Draft Video',
    body: `<p class="small muted"><span${r.kapal ? ' data-tetap' : ''}>${esc(nama(r))}</span> · <span data-tetap>${waktuPendek(B().waktuAmbil(r))}</span></p>
      <div class="grid g2"><button type="button" class="btn secondary" data-unduh="video">${I.video} Video</button><button type="button" class="btn secondary" data-unduh="excel">${I.table} <span data-tetap>Excel</span></button></div>`,
    onMount: (el, close) => el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-unduh]'); if (!b) return;
      close(); if (b.dataset.unduh === 'video') unduhVideo(d); else unduhExcel(d);
    }),
  });
}
const AKSI = {
  buka: (d) => bukaLihat(`draftvision.html#bacaan=${encodeURIComponent(d.id)}`),
  bagi: async (d) => {
    try { if (await bagikanBacaan(d.isi) === 'unduh') toast('Gambar bacaannya sudah diunduh.', 'ok'); } catch (e) { console.warn('bagikan', e); toast('Gambarnya belum bisa dibuat. Coba lagi.', 'err'); }
  },
  unduh: (d) => (d.video ? pilihUnduh(d) : unduhExcel(d)), // tanpa video hanya ada Excel, jadi tidak perlu memilih
  ubah: (d) => ubah(d),
  hapus: async (d) => {
    const r = d.isi;
    if (!(await confirmBox('Hapus bacaan ini dari perangkat? Tidak bisa dikembalikan.', {
      ok: 'Hapus', danger: true, title: 'Hapus Draft Video', ikon: I.trash,
      akibat: [...(d.video ? [['bahaya', 'Videonya di perangkat ini ikut terhapus']] : []), ['info', 'Video yang sudah dikirim ke pengembang tidak ikut terhapus']],
      objek: [esc(nama(r)), `${waktuPendek(B().waktuAmbil(r))} · ${fmt(r.draft, 2)} m`],
    }))) return;
    try { await window.SimpanBacaan.hapus(d.id); toast('Data dihapus'); } catch (e) { console.warn('hapus', e); toast('Belum terhapus. Coba lagi.', 'err'); }
    renderData();
  },
};
function ubah(d) {
  const r = d.isi; const opsional = '<small class="opsional">opsional</small>';
  const isian = (k, label, nilai, lain) => `<div class="field"><label for="bv-${k}">${label} ${opsional}</label><input class="input" id="bv-${k}" name="${k}" autocomplete="off" maxlength="60" value="${esc(nilai || '')}" ${lain}></div>`;
  sheet({
    title: 'Ubah Data Draft Video',
    body: `<form id="fBacaan" class="grid" autocomplete="off">
      ${isian('kapal', 'Nama Kapal', r.kapal, 'placeholder="Cth: MV Bahari Jaya"')}
      ${isian('perusahaan', 'Nama Perusahaan', r.perusahaan, 'placeholder="Cth: PT Maju Jaya"')}
      <div class="field"><label for="bv-waktu">Waktu Pengambilan</label><input class="input" type="datetime-local" id="bv-waktu" name="waktu" value="${esc(B().waktuAmbil(r))}"></div>
      ${isian('catatan', 'Catatan', r.catatan, 'placeholder="Cth: Laut tenang"')}
      <p class="tiny muted">Hanya tersimpan di perangkat ini, tidak dikirim ke pengembang.</p></form>`,
    foot: `<button class="btn ghost" data-close>Batal</button><button class="btn" id="bvSimpan">${I.save} Simpan</button>`,
    onMount: (el, close) => {
      const f = $('#fBacaan', el);
      pasangNama(f.kapal, 'Pilih Nama Kapal', [...S.kapal.map((k) => k.nama), ...S.survei.map((x) => x.namaKapal), ...S.bacaan.map((x) => x.isi.kapal)]);
      pasangNama(f.perusahaan, 'Pilih Nama Perusahaan', [...S.perusahaan.map((p) => p.nama), ...S.survei.map((x) => x.perusahaan), ...S.bacaan.map((x) => x.isi.perusahaan)]);
      f.onsubmit = (e) => { e.preventDefault(); $('#bvSimpan', el).click(); };
      $('#bvSimpan', el).onclick = sekali(async () => {
        const { catatan: _, ...lain } = r; const c = B().rapikanCatatan(f.catatan.value);
        const baru = B().denganIdentitas({ ...lain, ...(c ? { catatan: c } : {}) }, { kapal: f.kapal.value, perusahaan: f.perusahaan.value, waktu: f.waktu.value });
        try { await window.SimpanBacaan.ubah(d.id, baru); } catch (e) { console.warn('ubah', e); toast('Datanya belum tersimpan. Coba lagi.', 'err'); return; }
        close(); renderData(); toast('Data diperbarui', 'ok');
      });
    },
  });
}
// Halaman DraftVision baru ditutup: bacaannya mungkin bertambah atau berubah.
document.addEventListener('smarts:lapisTutup', () => { if (S.tab === 'data' && S.dataTab === 'bacaan' && !S.view) renderData(); });
