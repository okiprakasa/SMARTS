// Bahasa tampilan: Indonesia (asli), Inggris, Cina. Kode & data tetap berbahasa Indonesia; teks yang sudah tampil
// di layar diterjemahkan lewat kamus.js. Dokumen PDF tidak lewat sini, jadi tetap sesuai format peraturan.
// kamus.js (~300 KB) hanya dimuat bila bahasa selain Indonesia dipakai: pengguna berbahasa Indonesia tidak menunggunya.
let KAMUS = [];
const pemuat = []; // modul lain yang punya isi per bahasa (mis. istilah) mendaftarkan pemuatnya di sini
/** Daftarkan fn(bahasa) yang dijalankan sebelum bahasa itu dipasang. */
export const saatBahasa = (fn) => { pemuat.push(fn); };
/** Muat kamus & isi bahasa b (bila belum) tanpa memasangnya. */
export async function siapkanBahasa(b) {
  if (b === 'id') return;
  if (!KAMUS.length) KAMUS = (await import('./kamus.js')).KAMUS;
  await Promise.all(pemuat.map((fn) => fn(b)));
}

export const BAHASA = [['id', 'Indonesia'], ['en', 'English'], ['zh', '中文']];
const KUNCI = 'bahasa';
const LANG = { id: 'id', en: 'en', zh: 'zh-Hans' };

let aktif = 'id';
try { const b = localStorage.getItem(KUNCI); if (LANG[b]) aktif = b; } catch { /* penyimpanan diblokir: bahasa asli */ }
if (aktif !== 'id') await siapkanBahasa(aktif);
export const bahasa = () => aktif;

const rapi = (s) => s.replace(/\s+/g, ' ').trim();
const escHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bertag = (s) => /<\/?[a-z]+>/.test(s);

// ------------------------------------------------------------------ tanggal
const BLN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
const BLN3 = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HR = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const POLA_TGL = /^(?:(\p{L}+), )?(\d{1,2}) (\p{L}+) (\d{4})(?:(?:,| pukul)? (\d{2})[.:](\d{2})( \S+)?)?$/iu;
/** "Jumat, 18 Desember 2026 Pukul 14.05 WITA" dalam bahasa aktif, atau null bila bukan tanggal. */
function tanggal(s) {
  const m = POLA_TGL.exec(s);
  if (!m) return null;
  const nama = m[3].toLowerCase();
  const b = BLN.includes(nama) ? BLN.indexOf(nama) : BLN3.indexOf(nama);
  const h = m[1] ? HR.indexOf(m[1].toLowerCase()) : -1;
  if (b < 0 || (m[1] && h < 0)) return null;
  const jam = m[5] ? ` ${m[5]}:${m[6]}${m[7] || ''}` : '';
  return aktif === 'zh'
    ? `${m[4]}年${b + 1}月${+m[2]}日${h < 0 ? '' : `（星期${'日一二三四五六'[h]}）`}${jam}`
    : `${h < 0 ? '' : `${DAY[h]}, `}${+m[2]} ${MONTH[b]} ${m[4]}${jam}`;
}

// ------------------------------------------------------------------ kamus
/** html=true: untuk innerHTML (baris bertag ikut, teks biasa di-escape). html=false: untuk teks & atribut. */
function susun(html) {
  const tepat = new Map(); const kecil = new Map(); const pola = [];
  const kolom = aktif === 'zh' ? 2 : 1;
  for (const baris of KAMUS) {
    let [dari, ke] = [baris[0], baris[kolom]];
    if (bertag(dari)) { if (!html) continue; } else if (html) { dari = escHtml(dari); ke = escHtml(ke); }
    if (!/\{\d\}/.test(dari)) { tepat.set(dari, ke); kecil.set(dari.toLowerCase(), ke); continue; }
    const urut = [];
    const bagian = dari.split(/(\{\d\})/);
    const re = bagian.map((x) => {
      if (!/^\{\d\}$/.test(x)) return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const n = +x[1];
      if (urut.includes(n)) return `\\${urut.indexOf(n) + 1}`;
      urut.push(n);
      return '([^]*?)';
    }).join('');
    const tetap = bagian.filter((x) => !/^\{\d\}$/.test(x));
    pola.push({ re: new RegExp(`^${re}$`), ke, urut, kunci: tetap.reduce((a, b) => (b.length > a.length ? b : a), ''), bobot: tetap.join('').length });
  }
  pola.sort((a, b) => b.bobot - a.bobot); // yang paling spesifik dulu
  return { tepat, kecil, pola, ingat: new Map(), html };
}
let teksK = null; let htmlK = null;
const siapkan = () => { teksK = aktif === 'id' ? null : susun(false); htmlK = aktif === 'id' ? null : susun(true); };
siapkan();

/** Isi {0}: nama kolom, tanggal, atau daftar yang dipisah koma. Data pengguna dibiarkan apa adanya. */
function isian(s, K) {
  const t = s.trim();
  if (!t) return s;
  // daftar nama kolom ("Isi tangki, Lokasi sounding"): diterjemahkan satu per satu sebelum dicocokkan dengan pola kalimat
  const daftar = t.split(', ').map((x) => K.tepat.get(x) ?? K.kecil.get(x.toLowerCase()));
  if (daftar.length > 1 && !K.tepat.has(t) && daftar.every(Boolean)) return s.replace(t, () => daftar.join(aktif === 'zh' ? '、' : ', '));
  // beberapa kalimat yang titik akhirnya dilepas karena disambung kalimat lain: dicari dengan titiknya dulu
  let h = (/[.?!]\s/.test(t) ? terjemah(`${t}.`, K)?.replace(/[.。]$/, '') : null) ?? terjemah(t, K);
  if (h === null && K.kecil.has(t.toLowerCase())) h = K.kecil.get(t.toLowerCase()).replace(/\S+/g, (w) => (/^[A-Z]{2}/.test(w) ? w : w.toLowerCase()));
  if (h === null && t.includes(', ')) {
    const d = t.split(', ').map((x) => terjemah(x, K) ?? x);
    h = d.join(aktif === 'zh' ? '、' : ', ');
  }
  return h === null ? s : s.replace(t, () => h);
}

function terjemah(s, K) {
  if (K.ingat.has(s)) return K.ingat.get(s);
  const h = cariTerjemah(s, K);
  if (K.ingat.size > 4000) K.ingat.clear();
  K.ingat.set(s, h);
  return h;
}
function cariTerjemah(s, K) {
  if (K.tepat.has(s)) return K.tepat.get(s);
  if (!/\p{L}{2}/u.test(s)) return null;
  if (/\.pdf(?: · [\d.,]+ KB)?$/.test(s)) return null; // nama file tampil sesuai aslinya
  const t = tanggal(s);
  if (t) return t;
  if (s.endsWith(' *')) { // tanda kolom wajib diisi
    const h = terjemah(s.slice(0, -2), K);
    if (h !== null) return `${h} *`;
  }
  // gabungan beberapa kalimat: tiap kalimat dicari sendiri
  const kalimat = s.split(/(?<=[.?!])\s+(?=[\p{Lu}<])/u);
  if (kalimat.length > 1) {
    const d = kalimat.map((x) => terjemah(x, K));
    if (d.every((x) => x !== null)) return d.join(aktif === 'zh' ? '' : ' ');
  }
  for (const p of K.pola) {
    if (!s.includes(p.kunci)) continue;
    const m = p.re.exec(s);
    if (m) return p.ke.replace(/\{(\d)\}/g, (x, n) => isian(m[p.urut.indexOf(+n) + 1] ?? '', K));
  }
  if (kalimat.length > 1) {
    const d = kalimat.map((x) => terjemah(x, K));
    if (d.some((x) => x !== null)) return d.map((x, i) => x ?? kalimat[i]).join(' ');
  }
  if (s.includes(' · ')) {
    const b = s.split(' · ');
    const d = b.map((x) => terjemah(x, K));
    if (d.some((x) => x !== null)) return d.map((x, i) => x ?? b[i]).join(' · ');
  }
  if (s.endsWith('.') && s.length > 2) {
    const h = terjemah(s.slice(0, -1), K);
    if (h !== null) return h + (aktif === 'zh' ? '。' : '.');
  }
  return null;
}

/** Terjemahkan satu teks; teks yang tidak ada di kamus dikembalikan apa adanya. */
export function tr(s) {
  if (!teksK || !s) return s;
  return terjemah(rapi(String(s)), teksK) ?? s;
}

// ------------------------------------------------------------------ layar
const ATRIBUT = ['placeholder', 'aria-label', 'title'];
const TAG_DALAM = new Set(['B', 'I', 'BR', 'CODE']);
const asal = new WeakMap(); // simpul -> { dari, jadi }: untuk kembali ke bahasa asli & menandai hasil sendiri
const asalAtr = new WeakMap();

function pasangTeks(n) {
  const x = asal.get(n);
  const dari = x && x.jadi === n.data ? x.dari : n.data;
  const inti = rapi(dari);
  const h = inti && teksK ? terjemah(inti, teksK) : null;
  // spasi pemisah dengan elemen sebelah dipertahankan
  const jadi = h === null ? dari : (/^\s/.test(dari) ? ' ' : '') + h + (/\s$/.test(dari) ? ' ' : '');
  if (jadi !== n.data) n.data = jadi;
  if (jadi !== dari) asal.set(n, { dari, jadi }); else asal.delete(n);
}
function pasangAtribut(el) {
  for (const a of ATRIBUT) {
    if (!el.hasAttribute(a)) continue;
    const kini = el.getAttribute(a);
    const simpan = asalAtr.get(el) || {};
    const dari = simpan[a]?.jadi === kini ? simpan[a].dari : kini;
    const jadi = tr(dari);
    if (jadi !== kini) el.setAttribute(a, jadi);
    asalAtr.set(el, { ...simpan, [a]: { dari, jadi } });
  }
}
/** Paragraf yang isinya hanya teks dan <b>/<i>/<code>/<br>: diterjemahkan utuh agar susunan kalimatnya benar. */
function pasangParagraf(el) {
  const x = asal.get(el);
  const kini = el.innerHTML;
  const dari = x && x.jadi === kini ? x.dari : kini;
  const h = htmlK ? terjemah(rapi(dari), htmlK) : null;
  if (h === null) {
    if (dari !== kini) el.innerHTML = dari;
    asal.delete(el);
    return dari !== kini;
  }
  if (!x || x.jadi !== kini || x.h !== h) {
    el.innerHTML = h;
    asal.set(el, { dari, jadi: el.innerHTML, h });
  }
  return true;
}
const berparagraf = (el) => {
  if (!el.firstElementChild || TAG_DALAM.has(el.tagName)) return false;
  for (const a of el.getElementsByTagName('*')) if (!TAG_DALAM.has(a.tagName) || a.attributes.length) return false;
  for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) return true;
  return false;
};
function telusuri(n) {
  if (n.nodeType === 3) { pasangTeks(n); return; }
  if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.hasAttribute('data-tetap')) return;
  pasangAtribut(n);
  if (n.tagName === 'TEXTAREA') return;
  if (berparagraf(n) && pasangParagraf(n)) return;
  for (const c of [...n.childNodes]) telusuri(c);
}

const pengamat = new MutationObserver((daftar) => {
  const perlu = new Set();
  for (const m of daftar) {
    if (m.type === 'attributes') { if (m.target.isConnected) pasangAtribut(m.target); continue; }
    if (m.type === 'characterData') perlu.add(m.target);
    for (const n of m.addedNodes) perlu.add(n);
  }
  // data-tetap: isi yang sengaja tidak diterjemahkan (mis. Riwayat Pembaruan)
  for (const n of perlu) if (n.isConnected && !(n.nodeType === 1 ? n : n.parentElement)?.closest('[data-tetap]')) telusuri(n);
  pengamat.takeRecords(); // perubahan buatan sendiri tidak diproses ulang
});

/** Terapkan bahasa aktif ke seluruh halaman & ikuti perubahan berikutnya. Bahasa Indonesia: tidak ada yang diamati. */
function terapkan() {
  pengamat.disconnect();
  document.documentElement.lang = LANG[aktif];
  telusuri(document.documentElement);
  if (aktif !== 'id') pengamat.observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATRIBUT });
}
/** Pasang bahasa b. Selesai (Promise) setelah kamusnya termuat; bila sudah termuat, layar langsung berganti. */
export async function setBahasa(b) {
  if (!LANG[b] || b === aktif) return;
  await siapkanBahasa(b);
  aktif = b;
  try { localStorage.setItem(KUNCI, b); } catch { /* berlaku sampai aplikasi ditutup */ }
  siapkan();
  terapkan();
}
if (aktif !== 'id') terapkan();
