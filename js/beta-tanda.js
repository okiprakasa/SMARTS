// Keikutsertaan akun ini sebagai beta tester DraftVision. Daftarnya di Firestore (betaTester), ditulis hanya lewat alat/beta.mjs.
// Yang disimpan di perangkat hanya salinannya, supaya kartu di Draft Survey tidak berkedip. Halaman DraftVision selalu memeriksa server lagi.
const KUNCI = 'dv-beta';
const simpan = (x) => { if (x) localStorage.setItem(KUNCI, JSON.stringify(x)); else localStorage.removeItem(KUNCI); };
/** { uid, no, nama, sejak, kode, disambut } atau null. */
export const betaTersimpan = () => { try { return JSON.parse(localStorage.getItem(KUNCI)); } catch { return null; } };
export const tandaiDisambut = () => simpan({ ...betaTersimpan(), disambut: true });
/** Bacaan DraftVision yang disimpan di perangkat ini, terbaru dulu: [{ id, isi, video }]. Hanya melihat: databasenya tidak ikut terbuat bila belum ada. */
export const daftarBacaanBeta = () => new Promise((r) => {
  let q;
  try { q = indexedDB.open('draftvision-beta'); } catch { r([]); return; }
  q.onupgradeneeded = () => q.transaction.abort();
  q.onerror = () => r([]);
  q.onsuccess = () => {
    const d = q.result; const usai = (v) => { d.close(); r(v); };
    try { const n = d.transaction('bacaan').objectStore('bacaan').getAll(); n.onsuccess = () => usai(n.result.sort((a, b) => (a.isi?.tgl < b.isi?.tgl ? 1 : -1))); n.onerror = () => usai([]); } catch { usai([]); }
  };
});
export const adaBacaanBeta = async () => (await daftarBacaanBeta()).length > 0;
/** Dipanggil saat keluar akun: tanda dan bacaan yang disimpan di perangkat ikut terhapus. */
export function lupakanBeta() {
  simpan(null);
  sudah = null;
  try { indexedDB.deleteDatabase('draftvision-beta'); } catch { /* belum pernah dibuat */ }
}

let sudah = null; // { uid }: diperiksa sekali setiap aplikasi dibuka
let sedang = null; // { uid, janji }: satu permintaan saja, walau layarnya digambar ulang selagi menunggu
/** Tanya server. Resolve data beta tester atau null; gagal terhubung: melempar galat dan salinan lama dibiarkan. */
export async function periksaBeta() {
  const sync = await import('./sync.js');
  const uid = sync.pengguna()?.uid;
  if (!uid || !navigator.onLine) return betaTersimpan();
  if (sudah?.uid !== uid) {
    if (sedang?.uid !== uid) { const janji = sync.bacaBeta().finally(() => { if (sedang?.janji === janji) sedang = null; }); sedang = { uid, janji }; }
    const x = await sedang.janji;
    if (sync.pengguna()?.uid !== uid) return null; // berganti akun selagi menunggu
    const lama = betaTersimpan();
    simpan(x && { ...x, uid, disambut: lama?.uid === uid && lama.disambut === true });
    sudah = { uid };
  }
  return betaTersimpan();
}

export const nomorBeta = (no) => String(no || 0).padStart(3, '0');
/** "2027-01" menjadi "Januari 2027" menurut bahasanya. */
export const bulanBeta = (t, b) => {
  const d = new Date(`${t}-01T00:00:00`);
  return Number.isNaN(+d) ? '' : d.toLocaleDateString({ en: 'en-GB', zh: 'zh-CN' }[b] || 'id-ID', { month: 'long', year: 'numeric' });
};

/** Tautan email untuk meminta ikut menguji DraftVision. Isinya ditulis pengirim sendiri; penguji tetap dipilih pengembang. */
export const suratIkutBeta = (email) => `mailto:${email}?subject=${encodeURIComponent('Ikut menguji DraftVision')}&amp;body=${encodeURIComponent('Nama:\nKantor:\nEmail akun Pegawai SMARTS:\n')}`;
