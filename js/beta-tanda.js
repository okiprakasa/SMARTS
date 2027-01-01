// Keikutsertaan akun ini sebagai beta tester DraftVision. Daftarnya di Firestore (betaTester), ditulis hanya lewat alat/beta.mjs.
// Yang disimpan di perangkat hanya salinannya, supaya kartu di Draft Survey tidak berkedip. Halaman DraftVision selalu memeriksa server lagi.
const KUNCI = 'dv-beta';
const simpan = (x) => { if (x) localStorage.setItem(KUNCI, JSON.stringify(x)); else localStorage.removeItem(KUNCI); };
/** { uid, no, nama, sejak, kode, disambut } atau null. */
export const betaTersimpan = () => { try { return JSON.parse(localStorage.getItem(KUNCI)); } catch { return null; } };
export const tandaiDisambut = () => simpan({ ...betaTersimpan(), disambut: true });
/** Ada bacaan DraftVision yang disimpan di perangkat ini? Hanya melihat: databasenya tidak ikut terbuat bila belum ada. */
export const adaBacaanBeta = () => new Promise((r) => {
  let q;
  try { q = indexedDB.open('draftvision-beta'); } catch { r(false); return; }
  q.onupgradeneeded = () => q.transaction.abort();
  q.onerror = () => r(false);
  q.onsuccess = () => {
    const d = q.result; const usai = (v) => { d.close(); r(v); };
    try { const n = d.transaction('bacaan').objectStore('bacaan').count(); n.onsuccess = () => usai(n.result > 0); n.onerror = () => usai(false); } catch { usai(false); }
  };
});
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
