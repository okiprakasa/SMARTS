// Penyimpanan lokal (IndexedDB) — aplikasi selalu bekerja dari data di perangkat (offline).
// Bila login Firebase aktif, setiap perubahan juga dikirim ke cloud lewat kait sinkronisasi.

const DB_NAME = 'sounding-calculator';
const DB_VER = 2; // 2: draft survey menjadi koleksi sendiri (sebelumnya satu daftar di kv 'draftSurvey')
export const STORES = ['kantor', 'pegawai', 'perusahaan', 'penggunaJasa', 'tangki', 'sounding', 'draft', 'laporan'];

let dbp = null;
function open() {
  if (dbp) return dbp;
  const ini = new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => {
      const d = req.result;
      const lepas = () => { if (dbp === ini) dbp = null; };
      d.onclose = lepas; // diputus browser (iOS setelah lama di latar belakang, penyimpanan penuh): dibuka lagi saat dipakai
      d.onversionchange = () => { d.close(); lepas(); }; // tab lain memperbarui/menghapus basis data: jangan menahannya
      res(d);
    };
    req.onerror = () => rej(req.error);
  });
  dbp = ini;
  ini.catch(() => { if (dbp === ini) dbp = null; }); // gagal sekali tidak berarti gagal selamanya
  return ini;
}

/** Mulai transaksi. Koneksi yang ternyata sudah putus dibuka ulang sekali; transaksinya belum berjalan, jadi aman diulang. */
async function transaksi(store, mode) {
  try { return (await open()).transaction(store, mode); } catch (e) {
    if (e?.name !== 'InvalidStateError') throw e;
    dbp = null;
    return (await open()).transaction(store, mode);
  }
}

async function tx(store, mode, fn) {
  const t = await transaksi(store, mode);
  return new Promise((res, rej) => {
    t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('Penyimpanan dibatalkan'));
    let out;
    try { out = fn(t.objectStore(store)); } catch (e) { rej(e); try { t.abort(); } catch { /* sudah berakhir */ } }
  });
}

/** Baris data yang layak disimpan. id dipakai di atribut HTML: jangan terima id berisi markup dari file yang diutak-atik. */
const barisSah = (row) => !!row && typeof row === 'object' && !Array.isArray(row) && typeof row.id === 'string' && !!row.id && !/[<>"'&\s]/.test(row.id);

/** Draft survey di file cadangan; sebelum v3.27.0 ditulis terpisah di json.draftSurvey. null = cadangan lama yang belum memuatnya. */
const draftCadangan = (json) => [json.data.draft, json.draftSurvey].find(Array.isArray) || null;

/**
 * Periksa file cadangan SEBELUM ada data yang disentuh. Melempar galat bila bukan cadangan SMARTS atau tidak berisi data.
 * Resolve { data: { store: [baris] }, jumlah: { store: n }, total, dilewati }.
 */
export function periksaCadangan(json) {
  if (!json || json.app !== 'sounding-calculator-pwa' || !json.data || typeof json.data !== 'object') throw new Error('File cadangan tidak dikenali');
  const data = {}; const jumlah = {};
  let total = 0; let dilewati = 0;
  for (const s of STORES) {
    const semua = (s === 'draft' ? draftCadangan(json) : Array.isArray(json.data[s]) && json.data[s]) || [];
    data[s] = semua.filter((r) => barisSah(r) && (s !== 'draft' || (r.kapal && r.awal && r.akhir)));
    dilewati += semua.length - data[s].length;
    jumlah[s] = data[s].length;
    total += data[s].length;
  }
  if (!total) throw new Error('File cadangan kosong');
  return { data, jumlah, total, dilewati };
}

// Kait sinkronisasi (diisi oleh sync.js saat pengguna masuk). Null = hanya lokal.
let kait = null;
export function setKaitSinkron(k) { kait = k; }
// Pencatat perubahan yang belum sampai ke server; terpasang terus (juga saat offline/SDK belum dimuat).
let pencatat = null;
export function setPencatat(fn) { pencatat = fn; }

/**
 * Waktu ubah untuk versi baru: selalu lebih besar dari versi sebelumnya. Tanpa ini, versi dari perangkat yang jamnya
 * terlalu maju terus menang dan perubahan sesudahnya hilang tanpa pemberitahuan.
 */
export const waktuUbah = (...sebelum) => Math.max(Date.now(), ...sebelum.map((u) => (Number(u) || 0) + 1));

export const db = {
  all: (store) => tx(store, 'readonly', (s) => s.getAll()),
  get: (store, id) => tx(store, 'readonly', (s) => s.get(id)),
  /**
   * Simpan rekaman. _ubah (waktu ubah) dipakai sinkronisasi: data terbaru menang.
   * sentuh=false untuk data bawaan (kantor awal) agar tidak menimpa data di cloud.
   */
  async put(store, obj, { sentuh = true } = {}) {
    const rec = sentuh ? { ...obj, _ubah: waktuUbah(obj._ubah, (await db.get(store, obj.id))?._ubah) } : { _ubah: 0, ...obj };
    await tx(store, 'readwrite', (s) => { s.put(rec); });
    if (rec._ubah > 0) pencatat?.(store, rec.id, rec._ubah);
    if (kait && rec._ubah > 0) kait.put(store, rec);
    return rec;
  },
  async del(store, id) {
    const u = waktuUbah((await db.get(store, id))?._ubah);
    await tx(store, 'readwrite', (s) => { s.delete(id); });
    pencatat?.(store, id, 0);
    if (kait) kait.del(store, id, u);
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

  /**
   * Pulihkan cadangan dalam SATU transaksi: bila gagal di tengah (penyimpanan penuh, aplikasi ditutup), data lama tetap utuh.
   * replace=false (gabungkan): data yang sudah ada hanya diganti bila versi di cadangan lebih baru.
   * Resolve jumlah baris yang ditulis.
   */
  async importAll(json, { replace = false } = {}) {
    const { data } = periksaCadangan(json);
    const ada = {};
    for (const s of STORES) ada[s] = new Map((await db.all(s)).map((r) => [r.id, r._ubah || 0]));
    const tulis = [];
    for (const s of STORES) {
      for (const row of data[s]) {
        if (!replace && ada[s].has(row.id) && ada[s].get(row.id) >= (Number(row._ubah) || 0)) continue;
        tulis.push([s, { ...row, _ubah: waktuUbah(ada[s].get(row.id)) }]);
      }
    }
    const setelan = replace && json.settings && typeof json.settings === 'object' && !Array.isArray(json.settings) ? json.settings : null;
    const t = await transaksi([...STORES, 'kv'], 'readwrite');
    await new Promise((res, rej) => {
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Penyimpanan dibatalkan'));
      try {
        if (replace) for (const s of STORES) if (s !== 'draft' || draftCadangan(json)) t.objectStore(s).clear(); // cadangan tanpa draft survey: yang di perangkat dibiarkan
        for (const [s, rec] of tulis) t.objectStore(s).put(rec);
        if (setelan) t.objectStore('kv').put(setelan, 'settings');
      } catch (e) { rej(e); try { t.abort(); } catch { /* sudah berakhir */ } }
    });
    for (const [s, rec] of tulis) { pencatat?.(s, rec.id, rec._ubah); if (kait) kait.put(s, rec); }
    return tulis.length;
  },
  /** Tulis banyak baris satu koleksi dalam satu transaksi (data bawaan; tidak dikirim ke cloud). */
  isiLokal: (store, baris) => tx(store, 'readwrite', (s) => { for (const r of baris) s.put({ _ubah: 0, ...r }); }),
};

/** Minta penyimpanan persisten agar data tidak dihapus otomatis oleh browser. */
export async function mintaPersisten() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) return await navigator.storage.persist();
    return true;
  } catch { return false; }
}
