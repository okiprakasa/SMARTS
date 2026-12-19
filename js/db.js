// Penyimpanan lokal (IndexedDB) — aplikasi selalu bekerja dari data di perangkat (offline).
// Bila login Firebase aktif, setiap perubahan juga dikirim ke cloud lewat kait sinkronisasi.

const DB_NAME = 'sounding-calculator';
const DB_VER = 1;
export const STORES = ['kantor', 'pegawai', 'perusahaan', 'penggunaJasa', 'tangki', 'sounding', 'laporan'];

let dbp;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    Promise.resolve(fn(s)).then((v) => { out = v; });
    t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
}

// Kait sinkronisasi (diisi oleh sync.js saat pengguna masuk). Null = hanya lokal.
let kait = null;
export function setKaitSinkron(k) { kait = k; }
// Pencatat perubahan yang belum sampai ke server; terpasang terus (juga saat offline/SDK belum dimuat).
let pencatat = null;
export function setPencatat(fn) { pencatat = fn; }

export const db = {
  all: (store) => tx(store, 'readonly', (s) => s.getAll()),
  get: (store, id) => tx(store, 'readonly', (s) => s.get(id)),
  /**
   * Simpan rekaman. _ubah (waktu ubah) dipakai sinkronisasi: data terbaru menang.
   * sentuh=false untuk data bawaan (kantor awal) agar tidak menimpa data di cloud.
   */
  async put(store, obj, { sentuh = true } = {}) {
    const rec = sentuh ? { ...obj, _ubah: Date.now() } : { _ubah: 0, ...obj };
    await tx(store, 'readwrite', (s) => { s.put(rec); });
    if (rec._ubah > 0) pencatat?.(store, rec.id, rec._ubah);
    if (kait && rec._ubah > 0) kait.put(store, rec);
    return rec;
  },
  async del(store, id) {
    await tx(store, 'readwrite', (s) => { s.delete(id); });
    pencatat?.(store, id, 0);
    if (kait) kait.del(store, id);
  },
  /** Tulis/hapus lokal saja — dipakai saat menerima perubahan dari cloud. */
  putLokal: (store, rec) => tx(store, 'readwrite', (s) => { s.put(rec); }),
  delLokal: (store, id) => tx(store, 'readwrite', (s) => { s.delete(id); }),
  clear: (store) => tx(store, 'readwrite', (s) => { s.clear(); }),
  kvGet: (k) => tx('kv', 'readonly', (s) => s.get(k)),
  kvSet: (k, v) => tx('kv', 'readwrite', (s) => { s.put(v, k); }),
  kvDel: (k) => tx('kv', 'readwrite', (s) => { s.delete(k); }),

  async exportAll() {
    const out = { app: 'sounding-calculator-pwa', versi: 1, dibuat: new Date().toISOString(), data: {} };
    for (const s of STORES) out.data[s] = await db.all(s);
    out.settings = await db.kvGet('settings');
    return out;
  },

  async importAll(json, { replace = false } = {}) {
    if (!json || json.app !== 'sounding-calculator-pwa' || !json.data) throw new Error('File cadangan tidak dikenali');
    let n = 0;
    for (const s of STORES) {
      if (replace) await db.clear(s);
      for (const row of json.data[s] || []) {
        // id dipakai di atribut HTML: jangan terima id berisi markup dari file yang diutak-atik
        if (typeof row?.id !== 'string' || /[<>"'&\s]/.test(row.id)) continue;
        await db.put(s, row); n++;
      }
    }
    if (json.settings && replace) await db.kvSet('settings', json.settings);
    return n;
  },
};

/** Minta penyimpanan persisten agar data tidak dihapus otomatis oleh browser. */
export async function mintaPersisten() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) return await navigator.storage.persist();
    return true;
  } catch { return false; }
}
