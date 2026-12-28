// Menyimpan video tutorial di perangkat supaya bisa ditonton tanpa internet. Hanya atas permintaan pengguna, satu per satu.
// Nama wadahnya tidak berawalan `sounding-`, jadi tidak ikut terhapus saat sw.js memasang versi baru.
const WADAH = 'smarts-video';
const alamat = (id) => new URL(`video/${id}.mp4`, document.baseURI).href;

export const bisaSimpan = () => 'caches' in window;

/** id video yang tersimpan, menurut pembacaan terakhir. */
export const tersimpan = new Set();
/** id → { batal, persen } untuk unduhan yang sedang berjalan; tetap jalan saat pindah menu. */
export const unduhan = new Map();

/** Baca ulang daftarnya: sistem HP bisa menghapus simpanan sendiri. Mengembalikan true bila ada yang berubah. */
export async function bacaSimpanan() {
  if (!bisaSimpan()) return false;
  const lama = [...tersimpan].sort().join();
  const isi = (await (await caches.open(WADAH)).keys()).map((q) => /\/video\/([\w-]+)\.mp4$/.exec(q.url)?.[1]).filter(Boolean);
  tersimpan.clear();
  for (const id of isi) tersimpan.add(id);
  return lama !== [...tersimpan].sort().join();
}

/** Unduh lalu simpan. `maju(persen)` dipanggil selama mengunduh. Berkas yang terpotong tidak pernah disimpan. */
export async function simpanVideo(id, maju) {
  if (unduhan.has(id)) return;
  const batal = new AbortController();
  const kerja = { batal, persen: 0 };
  unduhan.set(id, kerja);
  try {
    const res = await fetch(alamat(id), { signal: batal.signal, cache: 'no-store' });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    // smarts.run mengirim videonya terkompresi: content-length lalu berisi ukuran terkompresi, tidak bisa dibandingkan dengan isi yang diterima.
    // Kiriman terkompresi yang terpotong sudah ditolak browser saat dibuka, jadi pemeriksaan ukuran hanya untuk yang tidak terkompresi.
    const total = +res.headers.get('content-length') || 0;
    const mentah = !res.headers.get('content-encoding');
    const potongan = [];
    let masuk = 0;
    for (const baca = res.body.getReader(); ;) {
      const { done, value } = await baca.read();
      if (done) break;
      potongan.push(value);
      masuk += value.length;
      const persen = total ? Math.min(99, Math.floor((masuk / total) * 100)) : 0;
      if (persen !== kerja.persen) { kerja.persen = persen; maju?.(persen); }
    }
    if (!masuk || (mentah && total && masuk !== total)) throw new Error('unduhan terpotong');
    const wadah = await caches.open(WADAH);
    batal.signal.throwIfAborted();
    await wadah.put(alamat(id), new Response(new Blob(potongan, { type: 'video/mp4' }), { headers: { 'content-type': 'video/mp4', 'content-length': String(masuk) } }));
    tersimpan.add(id);
  } finally {
    unduhan.delete(id);
  }
}

export async function hapusVideo(id) {
  await (await caches.open(WADAH)).delete(alamat(id));
  tersimpan.delete(id);
}

/** Alamat sementara untuk diputar (lepas dengan URL.revokeObjectURL), atau null bila simpanannya sudah tidak ada. */
export async function putarSimpanan(id) {
  const res = await (await caches.open(WADAH)).match(alamat(id));
  return res ? URL.createObjectURL(await res.blob()) : null;
}
