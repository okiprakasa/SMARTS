// Bacaan yang disimpan pengguna di HP ini. Tidak ada yang disimpan tanpa diminta, dan semuanya bisa dihapus. Ikut terhapus saat keluar akun (hapusDataLokal di js/data.js).
// `bacaan` berisi angka saja (±6 KB), bentuk yang nanti dikunci sebelum ke server. `video` hanya pernah ada di HP.
(function () {
'use strict';
let db = null;
const buka = () => (db ||= new Promise((r, j) => { const q = indexedDB.open('draftvision-beta', 1); q.onupgradeneeded = () => { q.result.createObjectStore('bacaan', { keyPath: 'id' }); q.result.createObjectStore('video', { keyPath: 'id' }); }; q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); db = null; }; r(q.result); }; q.onerror = () => { db = null; j(q.error); }; }));
const kerja = async (nama, mode, f) => { const t = (await buka()).transaction(nama, mode); let q; return new Promise((r, j) => { t.oncomplete = () => r(q && q.result); t.onabort = t.onerror = () => j(t.error || q && q.error || Error('gagal')); q = f(t); }); };
// Safari mode pribadi tidak pernah selesai menyimpan berkas (Blob), tetapi bisa menyimpan isinya. Dicoba sekali dengan berkas 1 huruf di tempat terpisah.
let berkasBisa = null;
const bisaBerkas = () => (berkasBisa ||= new Promise((r) => { const usai = (v) => { r(v); try { q.result.close(); } catch { /* belum terbuka */ } indexedDB.deleteDatabase('draftvision-uji'); }, q = indexedDB.open('draftvision-uji', 1); q.onupgradeneeded = () => q.result.createObjectStore('b'); q.onerror = () => usai(false); q.onsuccess = () => { try { const t = q.result.transaction('b', 'readwrite'); t.objectStore('b').put(new Blob(['1']), 1); t.oncomplete = () => usai(true); t.onabort = t.onerror = () => usai(false); } catch { usai(false); } }; setTimeout(() => usai(false), 2500); }));
window.SimpanBacaan = {
  daftar: async () => (await kerja(['bacaan'], 'readonly', (t) => t.objectStore('bacaan').getAll())).filter((d) => Bacaan.sah(d.isi)).sort((a, b) => (a.isi.tgl < b.isi.tgl ? 1 : -1)),
  ambil: (id) => kerja(['bacaan'], 'readonly', (t) => t.objectStore('bacaan').get(id)),
  async video(id) { const v = await kerja(['video'], 'readonly', (t) => t.objectStore('video').get(id)); return v && { ...v, berkas: v.berkas instanceof Blob ? v.berkas : new Blob([v.berkas], { type: v.jenis || 'video/mp4' }) }; },
  // Angka dan video masuk bersama atau tidak sama sekali, misalnya saat memori HP penuh.
  async simpan(isi, video) {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, besar = video ? video.berkas.size : 0, tulis = (v) => kerja(['bacaan', 'video'], 'readwrite', (t) => { t.objectStore('bacaan').put({ id, isi, video: besar }); if (v) t.objectStore('video').put({ id, ...v }); });
    if (video && !(await bisaBerkas())) video = { ...video, berkas: await video.berkas.arrayBuffer() }; await tulis(video); return id;
  },
  // Dari file cadangan: id-nya tetap. Tanpa video, video yang sudah ada di perangkat dibiarkan.
  async masukkan(id, isi, video) {
    const v = video && !(await bisaBerkas()) ? { ...video, berkas: await video.berkas.arrayBuffer() } : video;
    await kerja(['bacaan', 'video'], 'readwrite', (t) => { const s = t.objectStore('bacaan'); if (v) { s.put({ id, isi, video: video.berkas.size }); t.objectStore('video').put({ ...v, id }); return null; } const q = s.get(id); q.onsuccess = () => s.put({ id, isi, video: q.result ? q.result.video : 0 }); return q; });
  },
  // Mengganti isi angkanya saja, misalnya catatannya. Videonya tidak disentuh.
  async ubah(id, isi) { let ada = false; await kerja(['bacaan'], 'readwrite', (t) => { const s = t.objectStore('bacaan'), q = s.get(id); q.onsuccess = () => { if (q.result) { ada = true; s.put({ ...q.result, isi }); } }; return q; }); if (!ada) throw Error('tidak ada'); },
  hapus: (id) => kerja(['bacaan', 'video'], 'readwrite', (t) => { t.objectStore('bacaan').delete(id); t.objectStore('video').delete(id); }),
  hapusVideo: (id) => kerja(['bacaan', 'video'], 'readwrite', (t) => { t.objectStore('video').delete(id); const s = t.objectStore('bacaan'), q = s.get(id); q.onsuccess = () => q.result && s.put({ ...q.result, video: 0 }); }),
};
})();
