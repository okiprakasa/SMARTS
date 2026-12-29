// Pencetakan PDF dan kode cek dokumen (QR). Dimuat saat menu Laporan atau lembar yang mencetak dibuka; jangan diimpor modul yang dimuat di awal.
import { dasarTautan } from './alamat.js';
import { db } from './db.js';
import * as sync from './sync.js';
import { jsonBa, jsonLaporan, kodeAcak, kodeTampil, samarkanJson, sidik, tautanVerifikasi } from './tautan.js';
import { esc, fmt } from './util.js';
import { I } from './ikon.js';
import { $, byId, S, umum } from './inti.js';
import { loadAll } from './data.js';
import { sheet, toast } from './lembar.js';
import { bukaBagi, gambarUlangDaftar } from './muat.js';
import { antre, nomorTertunda, prosesServer } from './dokumen.js';

/**
 * Bila isi dokumen (yang sudah punya QR terbit) berubah, tandai QR lama "diubah" di server.
 * Rekaman tetap menyimpan kode lama agar saat dicetak ulang kode baru dicatat sebagai penggantinya.
 */
export async function tandaiBilaBerubah(rec, dSidik, alasan, dSidikLengkap = null) {
  const v = rec.verifikasi;
  if (!v?.kode || v.usang) return;
  if (v.hx && dSidikLengkap ? (await sidik(dSidikLengkap)) === v.hx : (await sidik(dSidik)) === v.h) return;
  rec.verifikasi = { ...v, usang: true };
  if (!v.lain) antre({ jenis: 'verif', kode: v.kode, status: 'diubah', alasan }); // lain: kode milik pengirim data (bagi.js), hanya ia yang boleh menandainya
}

/** Kode cek Laporan Hitung yang masih berlaku untuk sounding (dari data terbaru di perangkat), '' bila belum dicetak. */
const kodeHitung = (s) => {
  const v = (s && byId(S.sounding, s.id))?.verifikasi;
  return v?.kode && !v.usang ? v.kode : '';
};

/**
 * Terbitkan kode verifikasi untuk QR Laporan Hitung (butuh login & internet).
 * Kode disimpan di rekaman sounding sehingga cetak ulang memakai kode yang sama selama datanya tidak berubah.
 * dSidikLengkap (BA sejak v2.10): isi PDF selengkapnya, karena PDF-nya bisa dicetak ulang dari halaman verifikasi.
 * Mengembalikan null bila tidak bisa (QR lalu memakai tautan berisi data, tanpa verifikasi server).
 */
export async function siapkanVerifikasi(s, store, d, dSidik, dSidikLengkap = null) {
  if (!sync.aktif() || !S.akun || umum()) return null; // akun Umum tidak boleh menerbitkan kode (firestore.rules)
  try {
    const h = await sidik(dSidik);
    const hx = dSidikLengkap ? await sidik(dSidikLengkap) : null;
    const v0 = s.verifikasi;
    const sama = v0?.hx && hx ? v0.hx === hx : v0?.h === h; // QR BA sebelum v2.10 hanya punya h
    let kode = sama && !v0.usang ? v0.kode : null;
    if (!kode && s.diterima) { toast('Dicetak tanpa kode cek. Kode cek data kiriman hanya bisa diterbitkan pembuatnya.'); return null; }
    if (!kode) {
      toast('Mendaftarkan kode verifikasi dokumen…');
      kode = kodeAcak();
      if (!(await sync.terbitkanVerifikasi(kode, samarkanJson(d)))) {
        toast(['draft', 'survei'].includes(store) ? 'Kode cek belum bisa didaftarkan (periksa internet). PDF dibuat tanpa QR; cetak ulang saat online.'
          : 'Kode verifikasi belum bisa didaftarkan (periksa internet). QR berisi data tanpa verifikasi; cetak ulang saat online.', 'err');
        return null;
      }
      const rec = byId(S[store], s.id);
      const lama = !s.verifikasi?.lain && s.verifikasi?.kode;
      if (lama && lama !== kode) antre({ jenis: 'verif', kode: lama, status: 'diubah', pengganti: kode, alasan: 'Data diubah dan dicetak ulang' });
      if (rec) {
        const verifikasiLama = lama && lama !== kode ? [...(rec.verifikasiLama || []), lama] : rec.verifikasiLama;
        const baru = { ...rec, verifikasi: { kode, h, ...(hx ? { hx } : {}) }, ...(verifikasiLama ? { verifikasiLama } : {}) };
        await db.put(store === 'survei' ? 'draft' : store, baru); // satu koleksi, lihat muatDraft()
        await loadAll();
        gambarUlangDaftar(); // kode lama yang dicoret langsung berganti kode baru di kartu, tanpa memuat ulang aplikasi
      }
    }
    const url = tautanVerifikasi(kode);
    return { kode, url, kodeTampil: kodeTampil(kode), situs: new URL('lihat.html', dasarTautan()).href.replace(/^https?:\/\//, '') };
  } catch (e) { console.warn('verifikasi', e); return null; }
}

/** Data sounding untuk QR: email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas. */
export const dataSounding = (s) => ({ ...s, emailPetugas: s.emailPetugas || S.akun?.email || '' });
const sedangCetak = new Set();

/** Ketukan kedua saat laporan yang sama masih disiapkan diabaikan: tanpa ini terbit dua kode cek, dan yang pertama tidak tercatat. */
export async function cetakSekali(kunci, kerja) {
  if (sedangCetak.has(kunci)) return;
  sedangCetak.add(kunci);
  try { await kerja(); } catch (e) { console.error(e); toast('Gagal membuat PDF: ' + e.message, 'err'); } finally { sedangCetak.delete(kunci); }
}

export const cetakSounding = (id) => cetakSekali(id, async () => {
  const s = byId(S.sounding, id);
  if (!s) return;
  // email akun yang login dipakai untuk sounding lama yang belum menyimpan email petugas
  const data = dataSounding(s);
  const verifikasi = await siapkanVerifikasi(data, 'sounding', jsonLaporan(data, { bulat: true }), jsonLaporan(data));
  const { pdfLaporanHitung, namaFile } = await import('./reports.js'); // pembuat PDF dimuat saat pertama mencetak
  const doc = await pdfLaporanHitung(data, { verifikasi });
  tampilkanPdf(doc.output(), namaFile('Laporan Hitung', `Tangki ${s.noTangki}`, verifikasi?.kodeTampil), `Laporan Hitung Tangki ${s.noTangki}`, ['sounding', id]);
});

export const cetakLaporan = (id) => cetakSekali(id, async () => {
  let r = byId(S.laporan, id);
  if (!r) return;
  if (nomorTertunda(r)) { await prosesServer(); r = byId(S.laporan, id) || r; }
  const tunda = nomorTertunda(r);
  // nomor belum terbit: PDF tanpa nomor & tanpa QR (cetak ulang setelah online)
  const verifikasi = tunda ? null : await siapkanVerifikasi(r, 'laporan', jsonBa(r, { lengkap: true, jenisDiBa: S.settings.jenisBarangDiBa, kodeHitung }), jsonBa(r), jsonBa(r, { lengkap: true }));
  const TITIK = '....................................';
  const cetak = tunda ? { ...r, noBaPfp: r.noBaPfp || TITIK, noBaPcb: r.noBaPcb || TITIK } : r;
  if (tunda) toast(S.aturanLama ? 'Nomor BA belum terbit: aturan database di Firebase perlu diperbarui. PDF dibuat tanpa nomor dan QR.'
    : 'Nomor BA belum terbit (perangkat offline). PDF dibuat tanpa nomor dan QR; cetak ulang setelah online.', 'err');
  const { pdfLaporanBa, namaBa } = await import('./reports.js');
  const doc = await pdfLaporanBa(cetak, { jenisBarangDiBa: S.settings.jenisBarangDiBa, verifikasi });
  tampilkanPdf(doc.output(), namaBa(r.noBaPfp, verifikasi?.kodeTampil), `BA ${r.noBaPfp || '(menunggu nomor)'}`, tunda ? null : ['laporan', id]);
});

/** Bagikan sebagai PDF atau data SMARTS (fitur-bagi.js), yang bisa langsung disimpan rekan tanpa mengetik ulang. */
function pilihBentuk(kirimPdf, kirimData) {
  const pilihan = (id, ikon, judul, ket) => `<button type="button" class="card pd-link" id="${id}"><i class="ik k-sounding">${ikon}</i><span><b>${judul}</b><br><span class="small muted">${ket}</span></span>${I.chevron}</button>`;
  sheet({
    title: 'Bagikan Sebagai',
    body: pilihan('bsPdf', I.pdf, 'PDF', 'Laporan jadi, untuk dibaca atau dicetak')
      + pilihan('bsData', I.table, 'Data SMARTS', 'Isi laporan beserta data terkaitnya, untuk disimpan rekan di aplikasinya'),
    onMount: (el, close) => {
      $('#bsPdf', el).onclick = () => { close(); kirimPdf(); };
      $('#bsData', el).onclick = () => { close(); kirimData(); };
    },
  });
}

/** data: [jenis, id] rekaman asal PDF ini; kosong untuk contoh dan yang belum bisa dibagikan. */
export function tampilkanPdf(bytes, filename, title, data = null) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const file = new File([blob], filename, { type: 'application/pdf' });
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  const bisaData = !!data && !umum();
  sheet({
    title: 'PDF siap',
    body: `<div class="list-row"><div><b>${esc(title)}</b><div class="tiny muted">${esc(filename)} · ${fmt(bytes.length / 1024, 0)} KB</div></div>${I.pdf}</div>
      <div class="grid" style="margin-top:12px">
        <a class="btn" href="${url}" target="_blank" rel="noopener">${I.eye} Buka</a>
        ${canShare || bisaData ? `<button class="btn secondary" id="btnShare">${I.share} Bagikan</button>` : ''}
        <a class="btn ghost" href="${url}" download="${esc(filename)}">${I.download} Unduh</a>
      </div>`,
    onMount: (el, close) => {
      const kirimPdf = async () => {
        try { await navigator.share({ files: [file], title }); close(); } catch (e) { if (e.name !== 'AbortError') toast('Gagal membagikan', 'err'); }
      };
      const kirimData = () => { close(); bukaBagi(...data); };
      $('#btnShare', el)?.addEventListener('click', () => (!bisaData ? kirimPdf() : canShare ? pilihBentuk(kirimPdf, kirimData) : kirimData()));
      const obs = new MutationObserver(() => { if (!el.isConnected) { obs.disconnect(); setTimeout(() => URL.revokeObjectURL(url), 60000); } });
      obs.observe($('#sheet-root'), { childList: true });
    },
  });
}
