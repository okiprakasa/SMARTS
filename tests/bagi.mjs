// Uji js/bagi.js (paket data yang dibagikan) dan kunci kodenya, tanpa browser. Jalankan: node tests/bagi.mjs
import { bacaKodeBagi, cocokkan, dataPribadi, kodeBagiBaru, kodeBagiTampil, periksaPaket, susunPaket } from '../js/bagi.js';
import { bukaPaket, kunciKode, kunciPaket } from '../js/kunci.js';

let gagal = 0;
const uji = async (nama, fn) => { try { await fn(); console.log(`  ✓ ${nama}`); } catch (e) { gagal++; console.log(`  ✗ ${nama}\n      ${e.message}`); } };
const pastikan = (ya, pesan) => { if (!ya) throw new Error(pesan); };
const ditolak = (fn, pesan) => { let ok = false; try { fn(); } catch { ok = true; } pastikan(ok, pesan); };
const lewat = (p) => periksaPaket(JSON.parse(JSON.stringify(p)));

const verif = { kode: 'ABCDEFGH23', h: 'x', hx: 'y' };
const sounding = (id, massaMT) => ({
  id, noTangki: 'R1', waktu: '2026-12-01T08:00', tz: 'WITA', input: { metode: 'interpolasi' }, hasil: { massaMT }, raw: { tangkiId: 't1', pegawaiId: 'g1', penggunaJasaId: 'j1' },
  pegawai: { id: 'g1', nama: 'Andi', nip: '1' }, penggunaJasa: { id: 'j1', nama: 'Bagus' }, perusahaan: { id: 'p1', nama: 'PT A' }, verifikasi: verif, verifikasiLama: ['ZZZZZZZZ22'], _ubah: 5,
});
const s1 = sounding('s1', 10); const s2 = sounding('s2', 4);
const A = {
  kantor: [{ id: 'k0', kantor: 'KPP A', kota: 'A', _ubah: 0 }],
  perusahaan: [{ id: 'p1', nama: 'PT A', npwp: '0012345678901000', alamat: 'Jl. A', _ubah: 9 }, { id: 'p9', nama: 'PT Lain', npwp: '9' }],
  pegawai: [{ id: 'g1', nama: 'Andi', nip: '199001012010011001', kantorId: 'k0' }], penggunaJasa: [{ id: 'j1', nama: 'Bagus', jabatan: 'Kepala', perusahaanId: 'p1' }],
  tangki: [{ id: 't1', nomor: 'R1', perusahaanId: 'p1', tabel: '1:2;2:3' }], kapal: [{ id: 'v1', nama: 'MV Bahari', lbp: '180', tabel: '3 1 1 1 1' }],
  jenisBarang: [{ id: 'b1', nama: 'CPO' }], sounding: [s1, s2],
  survei: ['a', 'b'].map((id) => ({ id, tunggal: true, namaKapal: 'mv  bahari', kapal: {}, awal: { waktu: 'x' }, akhir: {} })),
  draft: [{ id: 'd1', kapalId: 'v1', namaKapal: 'MV Bahari', awalId: 'a', akhirId: 'b', kapal: {}, awal: {}, akhir: {} }],
  laporan: [{ id: 'l1', noBaPfp: 'BA-1', produk: 'cpo', totalMT: 6, penomoran: { mode: 'pusat' }, verifikasi: verif, pairs: [{ awalId: 's1', akhirId: 's2', awal: s1, akhir: s2, hasilMT: 6 }], petugas2: { id: 'g1' } }],
};
const jumlah = (p) => Object.fromEntries(Object.entries(p.data).filter(([, x]) => x.length).map(([k, x]) => [k, x.length]));
const kosong = { kantor: A.kantor };
const terima = (D, hasil) => { const n = { ...D }; for (const x of hasil) if (x.status === 'baru') n[x.jenis] = [...(n[x.jenis] || []), { ...x.rec, ...(['sounding', 'draft', 'laporan'].includes(x.jenis) ? { diterima: {} } : {}) }]; return n; };

await uji('kapal dibagikan sendirian, tanpa data lain', () => {
  const p = susunPaket(A, 'kapal', A.kapal[0]);
  pastikan(JSON.stringify(jumlah(p)) === '{"kapal":1}', JSON.stringify(jumlah(p)));
  pastikan(!dataPribadi(p).length, 'kapal tidak memuat data pribadi');
});
await uji('laporan BA membawa sounding, tangki, petugas, pengguna jasa, perusahaan, dan barangnya, masing-masing sekali', () => {
  const j = jumlah(susunPaket(A, 'laporan', A.laporan[0]));
  pastikan(JSON.stringify(Object.entries(j).sort()) === JSON.stringify(Object.entries({ laporan: 1, sounding: 2, tangki: 1, pegawai: 1, penggunaJasa: 1, perusahaan: 1, jenisBarang: 1 }).sort()), JSON.stringify(j));
});
await uji('laporan berat muatan membawa kedua survei dan kapalnya', () => {
  const j = jumlah(susunPaket(A, 'draft', A.draft[0]));
  pastikan(j.draft === 3 && j.kapal === 1, JSON.stringify(j));
});
await uji('register nomor BA, kode lama, dan catatan internal tidak ikut; kode cek ditandai milik orang lain', () => {
  const p = lewat(susunPaket(A, 'laporan', A.laporan[0])); const r = p.data.laporan[0];
  pastikan(!r.penomoran && !p.data.sounding[0].verifikasiLama && !JSON.stringify(p).includes('_ubah'), 'ada catatan yang ikut');
  pastikan(r.verifikasi.lain === true && r.verifikasi.hx === 'y' && r.pairs[0].awal.verifikasi.lain === true, 'kode cek tidak ditandai');
});
await uji('penerima kosong: semua baru; menerima lagi: semua sudah ada, tidak ada yang ganda', () => {
  const p = lewat(susunPaket(A, 'laporan', A.laporan[0]));
  const satu = cocokkan(kosong, p); pastikan(satu.every((x) => x.status === 'baru'), 'ada yang bukan baru');
  const dua = cocokkan(terima(kosong, satu), p); pastikan(dua.every((x) => x.status === 'sama'), dua.map((x) => x.jenis + x.status).join());
});
await uji('data yang sudah diketik sendiri dipakai, dan rujukannya diarahkan ke sana', () => {
  const B = { ...kosong, perusahaan: [{ id: 'pB', nama: 'PT A', npwp: '00.123.456.7-890.1000', alamat: 'Jl. B' }], tangki: [{ id: 'tB', nomor: 'r1', perusahaanId: 'pB' }], pegawai: [{ id: 'gB', nama: 'Andi', nip: '199001012010011001', kantorId: 'k0' }] };
  const h = cocokkan(B, lewat(susunPaket(A, 'laporan', A.laporan[0])), { profilId: 'gB' });
  const s = h.find((x) => x.jenis === 'sounding').rec; const l = h.find((x) => x.jenis === 'laporan').rec;
  pastikan(h.find((x) => x.jenis === 'perusahaan').status === 'beda' && h.find((x) => x.jenis === 'tangki').rec.id === 'tB', 'tidak dikenali');
  pastikan(s.raw.tangkiId === 'tB' && s.perusahaan.id === 'pB' && s.pegawai.id === 'gB' && l.pairs[0].awal.raw.tangkiId === 'tB' && l.petugas2.id === 'gB', 'rujukan salah');
  pastikan(h.find((x) => x.jenis === 'penggunaJasa').rec.perusahaanId === 'pB', 'perusahaan pengguna jasa salah');
});
await uji('profil sendiri dan laporan buatan sendiri tidak pernah ditawarkan untuk diganti', () => {
  const p = lewat(susunPaket(A, 'laporan', A.laporan[0]));
  p.data.pegawai[0].jabatan = 'Palsu'; p.data.laporan[0].totalMT = 99; p.data.sounding[0].hasil.massaMT = 99;
  const st = Object.fromEntries(cocokkan(A, p, { profilId: 'g1' }).map((x) => [x.jenis + x.rec.id, x.status]));
  pastikan(st.pegawaig1 === 'tetap' && st.laporanl1 === 'tetap' && st.soundings1 === 'tetap', JSON.stringify(st));
});
await uji('kiriman ulang: Lembar Contoh penerima diabaikan, kode cek baru ditawarkan; kapal tanpa LBP dan kantor kembar diterima', () => {
  const tanpaKode = { ...A, laporan: [{ ...A.laporan[0], verifikasi: undefined }] };
  const B = terima(kosong, cocokkan(kosong, lewat(susunPaket(tanpaKode, 'laporan', tanpaKode.laporan[0]))));
  B.sounding = B.sounding.map((x) => ({ ...x, contoh: { isi: 1 } }));
  const u = Object.fromEntries(cocokkan(B, lewat(susunPaket(A, 'laporan', A.laporan[0]))).map((x) => [x.jenis + x.rec.id, x.status]));
  pastikan(u.soundings1 === 'sama' && u.laporanl1 === 'beda', JSON.stringify(u));
  const isiContoh = { ...A.sounding[0], contoh: { isi: 2 } }; const C = terima(kosong, cocokkan(kosong, lewat(susunPaket(A, 'sounding', A.sounding[0]))));
  pastikan(cocokkan(C, lewat(susunPaket(A, 'sounding', isiContoh))).at(-1).status === 'beda', 'Lembar Contoh yang menyusul tidak ditawarkan');
  pastikan(lewat(susunPaket({}, 'kapal', { id: 'v2', nama: 'MV Tanpa LBP', lbp: '' })).data.kapal.length === 1, 'kapal tanpa LBP ditolak');
  const ktr = { id: 'kA', kantor: 'Pos Baru', kota: 'Dumai', _ubah: 5 };
  const h = cocokkan({ kantor: [{ id: 'kB', kantor: 'pos baru', kota: 'dumai' }] }, lewat(susunPaket({ kantor: [ktr] }, 'pegawai', { ...A.pegawai[0], kantorId: 'kA' })));
  pastikan(h.length === 2 && h[0].status !== 'baru' && h[1].rec.kantorId === 'kB', JSON.stringify(h.map((x) => [x.jenis, x.status])));
});
await uji('paket rusak atau disusupi ditolak', () => {
  const p = () => JSON.parse(JSON.stringify(susunPaket(A, 'laporan', A.laporan[0])));
  for (const x of [null, [], {}, { app: 'sounding-calculator-pwa', data: {} }, { ...p(), v: 2 }, { ...p(), jenis: 'users' }, { ...p(), id: 'lain' }]) ditolak(() => periksaPaket(x), JSON.stringify(x)?.slice(0, 60));
  const a = p(); a.data.laporan[0].id = a.id = '"><img src=x>'; ditolak(() => periksaPaket(a), 'id bertag diterima');
  const b = p(); b.data.laporan[0].pairs = [{}]; ditolak(() => periksaPaket(b), 'pasangan kosong diterima');
  const c = p(); c.data.sounding[0].raw.tangkiId = '"><b>'; c.data.sounding[0].verifikasi.kode = '<b>'; c.data.pengguna = [{ id: 'x' }];
  const s = lewat(c); pastikan(s.data.sounding[0].raw.tangkiId === '' && !s.data.sounding[0].verifikasi && !s.data.pengguna, 'isi tidak wajar lolos');
});
await uji('kode data: 12 huruf, dibaca dari ketikan atau tautan; kode cek 10 huruf ditolak', () => {
  const k = kodeBagiBaru();
  for (const t of [k, k.toLowerCase(), kodeBagiTampil(k), ` ${kodeBagiTampil(k)} `, `https://smarts.run/#terima=${k}`]) pastikan(bacaKodeBagi(t) === k, t);
  for (const t of ['', 'ABCDE-FGH23', 'ABCDEFGHIJKL', `${k}A`]) pastikan(bacaKodeBagi(t) === '', t);
});
await uji('isi terkunci: kode yang benar membuka, kode lain tidak, dan ukurannya mengecil', async () => {
  const p = susunPaket(A, 'laporan', A.laporan[0]); const k = kodeBagiBaru(); const kunci = await kunciKode(k);
  const d = await kunciPaket(kunci, p);
  pastikan(/^[0-9a-f]{32}$/.test(kunci.dok) && !d.includes('Andi') && d.length < JSON.stringify(p).length / 2, `panjang ${d.length} dari ${JSON.stringify(p).length}`);
  pastikan(JSON.stringify(await bukaPaket(await kunciKode(k), d)) === JSON.stringify(p), 'isi berubah');
  let ok = false; try { await bukaPaket(await kunciKode(kodeBagiBaru()), d); } catch { ok = true; } pastikan(ok, 'kode lain membuka');
});
process.exitCode = gagal ? 1 : 0;
