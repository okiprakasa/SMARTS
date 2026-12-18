// Penyimpanan lokal (IndexedDB) — semua data tetap di perangkat, berjalan offline.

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

export const db = {
  all: (store) => tx(store, 'readonly', (s) => s.getAll()),
  get: (store, id) => tx(store, 'readonly', (s) => s.get(id)),
  put: (store, obj) => tx(store, 'readwrite', (s) => { s.put(obj); return obj; }),
  del: (store, id) => tx(store, 'readwrite', (s) => { s.delete(id); }),
  clear: (store) => tx(store, 'readwrite', (s) => { s.clear(); }),
  kvGet: (k) => tx('kv', 'readonly', (s) => s.get(k)),
  kvSet: (k, v) => tx('kv', 'readwrite', (s) => { s.put(v, k); }),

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
      for (const row of json.data[s] || []) { await db.put(s, row); n++; }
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
