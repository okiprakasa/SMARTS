// Mengambil gambar dari elemen <video> pada detik tertentu, diperkecil bila terlalu besar.
// Saat aplikasi lain dibuka, HP membekukan video dan permintaan gambarnya bisa hilang. Karena itu pengambilan menunggu sampai halaman terlihat lagi,
// lalu meminta ulang gambar yang sama, sehingga pembacaan dilanjutkan dan tidak ada gambar yang terlewat.
// `berkas` (opsional): isi videonya. Bila peramban bisa membuka videonya sendiri (bukaVideo di bawah), gambar diambil berurutan tanpa pemutar video:
// jauh lebih cepat di HP, dan tetap berjalan saat aplikasi lain dibuka. Bila tidak bisa, atau gagal di tengah jalan, kembali ke cara pemutar.
window.sumberVideo = async function (url, maks = 960, berkas = null) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  await new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(new Error('Video tidak dapat dibuka di perangkat ini.'));
    v.load(); const p = v.play(); if (p) p.catch(() => {}); }); // iPhone baru memuat isi video setelah diputar
  v.pause();
  const k = Math.min(1, maks / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
  const x = c.getContext('2d', { willReadFrequently: true }), TUNGGU = 4000;
  const terlihat = () => (document.hidden ? new Promise((r) => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); }) : null);
  // Selesai: 'ada'. Halaman tertutup di tengah jalan: 'sembunyi'. Tidak dijawab dalam 4 detik: 'diam'.
  const cari = (t, geser) => new Promise((r) => {
    const T = Math.max(0, Math.min(t + 0.008, v.duration - 0.01) + geser); let w = 0; if (!geser && Math.abs(v.currentTime - T) < 1e-4 && v.readyState >= 2 && !v.seeking) return r('ada');
    const usai = (h) => { clearTimeout(w); v.onseeked = null; document.removeEventListener('visibilitychange', tutup); r(h); }, tutup = () => document.hidden && usai('sembunyi');
    document.addEventListener('visibilitychange', tutup); v.onseeked = () => { if (!v.seeking && Math.abs(v.currentTime - T) < 0.05) usai('ada'); }; /* kabar dari perpindahan sebelumnya diabaikan: gambarnya masih yang lama */ w = setTimeout(() => usai('diam'), TUNGGU); v.currentTime = T;
  });
  const muatUlang = () => new Promise((r) => { const w = setTimeout(r, TUNGGU); v.onloadeddata = () => { clearTimeout(w); r(); }; v.load(); const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); });
  let terakhir = -1; // letak video sesudah pengambilan terakhir di sini
  let lepas = false; // sesudah dilepas, permintaan yang tertinggal selesai tanpa memuat ulang
  const ke = async (t) => {
    // Videonya baru dibuka, diputar, atau dipindah dari luar: Safari bisa melapor sudah sampai tetapi masih memberi gambar lama. Dicari dua kali.
    if (v.seeking || Math.abs(v.currentTime - terakhir) > 1e-4) { const tadi = terlihat(); if (tadi) await tadi; if (!lepas) await cari(t, 0.002); }
    for (let gagal = 0, ulang = false; ;) {
      if (lepas) return;
      const tadi = terlihat(); if (tadi) { await tadi; ulang = true; }
      const h = await cari(t, ulang ? 0.002 : 0); // digeser 2 milidetik supaya peramban benar-benar mengambil gambarnya lagi
      if (h === 'ada' && !document.hidden) { terakhir = v.currentTime; return; } ulang = true;
      if (h === 'diam') { if (++gagal > 5) throw new Error('Video berhenti menjawab. Coba baca lagi.'); if (gagal > 1) await muatUlang(); }
    }
  };
  const lambat = async (t) => { await ke(t); x.drawImage(v, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height); };
  let cepat = null, coba = null; // dibuka sekali, saat pertama kali diminta lewat siapkan()
  const beda = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.data.length; i += 404) { s += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]); n += 3; } return s / n; };
  const tutupCepat = () => { if (cepat) cepat.tutup(); cepat = null; };
  return { v, kanvas: c, lebar: c.width, tinggi: c.height, durasi: v.duration, get latar() { return !!cepat; }, istirahat() { tutupCepat(); coba = null; }, // istirahat: pembacaan selesai, memorinya dikembalikan
    // Gambar dari kedua cara dibandingkan dulu di tiga tempat. Arah, warna, atau waktunya tidak sama: cara cepat tidak dipakai.
    siapkan() { return (coba ||= (async () => { if (!berkas || !window.VideoDecoder) return false; let d = null; try { d = await bukaVideo(berkas, c.width, c.height); for (const f of [0.1, 0.45, 0.8]) { const t = Math.round(v.duration * f * 10) / 10, a = await lambat(t), b = await d.ambil(t); if (beda(a, b) > 6) throw Error('gambarnya tidak sama'); } if (lepas) throw Error('sudah dilepas'); cepat = d; return true; } catch (e) { if (d) d.tutup(); console.info('Cara cepat tidak dipakai:', e.message); return false; } })()); },
    // Videonya dikosongkan dulu, baru alamatnya dicabut beberapa detik kemudian. Bila langsung dicabut, Safari terus mencoba memuat alamat yang sudah tidak ada.
    lepas() { lepas = true; tutupCepat(); v.pause(); v.onloadeddata = v.onerror = null; v.removeAttribute('src'); v.load(); setTimeout(() => URL.revokeObjectURL(url), 5000); },
    async ambil(t) { if (cepat) try { const im = await cepat.ambil(t); x.putImageData(im, 0, 0); return im; } catch (e) { console.info('Cara cepat berhenti:', e.message); tutupCepat(); } return lambat(t); } };
};

// Membuka MP4/MOV langsung dengan VideoDecoder bawaan peramban: daftar isi videonya dibaca sendiri, lalu gambarnya diurai berurutan.
// Hanya bagian yang diperlukan yang dimuat ke memori, jadi rekaman ratusan MB tetap bisa dibuka.
async function bukaVideo(berkas, lebar, tinggi) {
  const potong = async (a, b) => new DataView(await berkas.slice(a, b).arrayBuffer()), kode = (d, p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));
  let moov = null; for (let p = 0; p + 8 <= berkas.size;) { const d = await potong(p, Math.min(berkas.size, p + 16)); let n = d.getUint32(0), k = 8; if (n === 1) { n = Number(d.getBigUint64(8)); k = 16; } else if (n === 0) n = berkas.size - p; if (n < 8) break; if (kode(d, 4) === 'moov') { if (n > 5e7) throw Error('daftar isi terlalu besar'); moov = await potong(p + k, p + n); break; } p += n; }
  if (!moov) throw Error('bukan MP4');
  const anak = (d) => { const o = []; for (let p = 0; p + 8 <= d.byteLength;) { let n = d.getUint32(p), k = 8; if (n === 1) { n = Number(d.getBigUint64(p + 8)); k = 16; } else if (n === 0) n = d.byteLength - p; if (n < k || p + n > d.byteLength) break; o.push([kode(d, p + 4), new DataView(d.buffer, d.byteOffset + p + k, n - k)]); p += n; } return o; };
  const cari = (d, ...jalan) => jalan.reduce((q, j) => q && (anak(q).find(([n]) => n === j) || [])[1], d);
  if (cari(moov, 'mvex')) throw Error('MP4 terpotong-potong');
  const trak = anak(moov).filter(([n]) => n === 'trak').map(([, d]) => d).find((d) => { const h = cari(d, 'mdia', 'hdlr'); return h && kode(h, 8) === 'vide'; }); if (!trak) throw Error('tidak ada gambar');
  const mdhd = cari(trak, 'mdia', 'mdhd'), skala = mdhd.getUint32(mdhd.getUint8(0) ? 20 : 12), mvhd = cari(moov, 'mvhd'), skalaFilm = mvhd.getUint32(mvhd.getUint8(0) ? 20 : 12), stbl = cari(trak, 'mdia', 'minf', 'stbl'), kotak = (n) => cari(stbl, n);
  // Arah rekaman: HP menyimpan video tegak sebagai video tidur ditambah keterangan putar.
  const tkhd = cari(trak, 'tkhd'), m = tkhd.getUint8(0) ? 52 : 40, M = [0, 4, 12, 16].map((k) => Math.round(tkhd.getInt32(m + k) / 65536)), putar = { '1,0,0,1': 0, '0,1,-1,0': 90, '-1,0,0,-1': 180, '0,-1,1,0': 270 }[M.join()]; if (putar === undefined) throw Error('arah video tidak dikenal');
  const stsd = kotak('stsd'), isi = new DataView(stsd.buffer, stsd.byteOffset + 8, stsd.byteLength - 8), jenis = kode(isi, 4), atur = anak(new DataView(isi.buffer, isi.byteOffset + 86, isi.getUint32(0) - 86)), h2 = (v) => v.toString(16).padStart(2, '0'), cfg = { codedWidth: isi.getUint16(32), codedHeight: isi.getUint16(34) }, bait = (d) => new Uint8Array(d.buffer, d.byteOffset, d.byteLength), A = (atur.find(([n]) => n === 'avcC') || [])[1], H = (atur.find(([n]) => n === 'hvcC') || [])[1];
  if (A) Object.assign(cfg, { codec: `${jenis}.${h2(A.getUint8(1))}${h2(A.getUint8(2))}${h2(A.getUint8(3))}`, description: bait(A) });
  else if (H) { const b = H.getUint8(1); let r = 0; const f = H.getUint32(2); for (let i = 0; i < 32; i++) if (f & (1 << i)) r |= 1 << (31 - i); const ket = []; for (let i = 6; i < 12; i++) ket.push(H.getUint8(i)); while (ket.length && !ket.at(-1)) ket.pop(); Object.assign(cfg, { codec: [jenis, ['', 'A', 'B', 'C'][b >> 6] + (b & 31), (r >>> 0).toString(16), (b & 32 ? 'H' : 'L') + H.getUint8(12), ...ket.map((k) => k.toString(16))].join('.'), description: bait(H) }); }
  else throw Error('jenis ' + jenis + ' belum didukung');
  if (!(await VideoDecoder.isConfigSupported(cfg)).supported) throw Error(cfg.codec + ' tidak didukung');
  // Daftar potongan: letak, ukuran, waktu tampil, dan mana yang bisa dibuka sendiri (kunci).
  const stsz = kotak('stsz'), n = stsz.getUint32(8), tetap = stsz.getUint32(4), uk = Array.from({ length: n }, (_, i) => tetap || stsz.getUint32(12 + i * 4)), stco = kotak('stco'), co64 = kotak('co64'), nc = (stco || co64).getUint32(4), letak = (i) => (stco ? stco.getUint32(8 + i * 4) : Number(co64.getBigUint64(8 + i * 8))), stsc = kotak('stsc'), ns = stsc.getUint32(4), P = []; if (!n) throw Error('video kosong');
  for (let c = 0, i = 0, s = 0; c < nc && i < n; c++) { while (s + 1 < ns && stsc.getUint32(8 + (s + 1) * 12) <= c + 1) s++; let p = letak(c); for (let k = stsc.getUint32(12 + s * 12); k > 0 && i < n; k--) { P.push({ p, n: uk[i], kunci: false }); p += uk[i++]; } }
  if (P.length !== n) throw Error('daftar isi tidak lengkap');
  const stts = kotak('stts'), ctts = kotak('ctts'), stss = kotak('stss'); { let i = 0, t = 0; for (let k = 0; k < stts.getUint32(4); k++) for (let j = stts.getUint32(8 + k * 8); j > 0 && i < n; j--) { P[i++].t = t; t += stts.getUint32(12 + k * 8); } }
  if (ctts) { let i = 0; for (let k = 0; k < ctts.getUint32(4); k++) for (let j = ctts.getUint32(8 + k * 8); j > 0 && i < n; j--) P[i++].t += ctts.getInt32(12 + k * 8); }
  if (stss) for (let k = 0; k < stss.getUint32(4); k++) P[stss.getUint32(8 + k * 4) - 1].kunci = true; else P.forEach((q) => (q.kunci = true)); if (!P[0].kunci) throw Error('awal video terpotong');
  let mulai = 0, kosong = 0; const elst = cari(trak, 'edts', 'elst'); if (elst) { const v1 = elst.getUint8(0), L = v1 ? 20 : 12, j = elst.getUint32(4); let ada = 0; for (let k = 0; k < j; k++) { const q = 8 + k * L, lama = v1 ? Number(elst.getBigUint64(q)) : elst.getUint32(q), media = v1 ? Number(elst.getBigInt64(q + 8)) : elst.getInt32(q + 4); if (media < 0) kosong += lama / skalaFilm; else { if (ada++) throw Error('video sambungan'); mulai = media; } } }
  for (const q of P) q.t = Math.round(((q.t - mulai) / skala + kosong) * 1e6); // mikrodetik, sama dengan waktu di pemutar video

  const k2 = document.createElement('canvas'); k2.width = lebar; k2.height = tinggi; const g = k2.getContext('2d', { willReadFrequently: true });
  const keGambar = (f) => { g.save(); g.translate(lebar / 2, tinggi / 2); g.rotate(putar * Math.PI / 180); const [w, h] = putar % 180 ? [tinggi, lebar] : [lebar, tinggi]; g.drawImage(f, -w / 2, -h / 2, w, h); g.restore(); return g.getImageData(0, 0, lebar, tinggi); };
  let dek = null, antre = [], kirim = 0, tamat = false, habis = false, galat = null, bangun = () => {}, kini = null, muatan = null;
  const bersih = () => { antre.forEach((f) => f.close()); antre = []; if (kini) kini.close(); kini = null; if (dek && dek.state !== 'closed') dek.close(); dek = null; };
  const mulaiDari = (i) => { bersih(); kirim = i; tamat = habis = false; galat = null; const d = (dek = new VideoDecoder({ output: (f) => { if (dek !== d) return f.close(); antre.push(f); bangun(); }, error: (e) => { if (dek === d) { galat = e; bangun(); } } })); d.addEventListener?.('dequeue', () => bangun()); d.configure(cfg); };
  const isiPotongan = async (i) => { const q = P[i]; if (!muatan || q.p < muatan.a || q.p + q.n > muatan.b) { let b = q.p + q.n; for (let k = i + 1; k < n && P[k].p >= b && P[k].p + P[k].n - q.p < 4e6; k++) b = P[k].p + P[k].n; const a = q.p; muatan = { a, b, d: new Uint8Array(await berkas.slice(a, b).arrayBuffer()) }; } return muatan.d.subarray(q.p - muatan.a, q.p - muatan.a + q.n); };
  const berikut = async () => { for (const batas = performance.now() + 15000; ;) { // satu gambar berikutnya menurut waktu tampil
    if (galat) throw galat; if (antre.length) return antre.shift(); if (habis) return null; if (performance.now() > batas && !document.hidden) throw Error('pengurai tidak menjawab');
    if (kirim < n && dek.decodeQueueSize < 6) { const i = kirim++, d = await isiPotongan(i); dek.decode(new EncodedVideoChunk({ type: P[i].kunci ? 'key' : 'delta', timestamp: P[i].t, data: d })); continue; }
    if (kirim >= n && !tamat) { tamat = true; const d = dek; d.flush().then(() => { if (dek === d) { habis = true; bangun(); } }, (e) => { if (dek === d) { galat = e; bangun(); } }); }
    await new Promise((r) => { const w = setTimeout(r, 200); bangun = () => { clearTimeout(w); r(); }; if (antre.length || galat || habis) bangun(); }); } };
  // Gambar yang tampil di detik t adalah gambar terakhir yang waktunya tidak lewat dari t.
  const sampai = async (T) => { for (;;) { if (!antre.length) { const f = await berikut(); if (!f) return kini; antre.unshift(f); } if (kini && antre[0].timestamp > T) return kini; if (kini) kini.close(); kini = antre.shift(); if (kini.timestamp > T) return kini; } };
  const kunciSebelum = (T) => { let k = 0; for (let i = 0; i < n; i++) if (P[i].kunci && P[i].t <= T) k = i; return k; }, akhir = Math.max(...P.map((q) => q.t)), simpan = new Map(), no = (t) => Math.round(t * 1000);
  return { tutup: () => { bersih(); simpan.clear(); muatan = null; }, async ambil(t) {
    if (simpan.has(no(t))) { const im = simpan.get(no(t)); simpan.delete(no(t)); return im; } const T = Math.min(Math.max(0, t) + 0.008, akhir / 1e6 + 0.001) * 1e6, k = kunciSebelum(T);
    if (dek && !galat && kini && kini.timestamp <= T && (P[k].t <= kini.timestamp || k <= kirim)) return keGambar(await sampai(T)); // maju
    if (dek && kini && kini.timestamp > T && t > 0) { // mundur: satu potongan diurai sekali, gambar tiap 0,1 detik sebelum t disimpan
      simpan.clear(); const daftar = []; for (let q = t - 0.1; q > -1e-6 && daftar.length < 24 && (q + 0.008) * 1e6 >= P[k].t; q -= 0.1) daftar.unshift(Math.max(0, q)); mulaiDari(k); for (const q of daftar) simpan.set(no(q), keGambar(await sampai((q + 0.008) * 1e6))); return keGambar(await sampai(T)); }
    mulaiDari(k); return keGambar(await sampai(T)); } };
}
window.bukaVideo = bukaVideo;
