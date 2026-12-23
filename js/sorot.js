// Pencarian: pola kata yang dicari dan penandaannya di hasil pencarian.
// Kotak cari cukup diberi data-sorot="pemilih isi hasilnya"; setiap kata yang cocok di sana ditandai kuning selama kotaknya terisi.
// Penandaan memakai CSS Custom Highlight, jadi susunan halamannya (dan terjemahannya) tidak berubah. Browser lama: pencarian tetap jalan tanpa tanda.
const aman = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Satu pola untuk tiap kata yang dicari.
 * cara 'awal' = kata peraturan ("per08" cocok dengan "PER-8", lihat cocokPeraturan), 'versi' = "v4.0" sama dengan "4.0",
 * selain itu sama dengan cocokCari: tanda baca di tengah kata boleh diabaikan ("8um99" cocok dengan "8UM-99").
 */
export function polaCari(q, cara = '') {
  let teks = String(q || '').trim().toLowerCase();
  if (cara === 'versi') teks = teks.replace(/^v(?=\d)/, '');
  if (cara === 'awal') {
    return teks.replace(/(\d)(?=\p{L})|(\p{L})(?=\d)/gu, '$& ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((k) => {
      if (/\p{Script=Han}/u.test(k)) return new RegExp(aman(k), 'giu');
      return /^\d/.test(k) ? new RegExp(`(?<!\\p{N})0*${k.replace(/^0+(?=\d)/, '')}`, 'giu') : new RegExp(`(?<!\\p{L})${aman(k)}`, 'giu');
    });
  }
  return teks.split(/\s+/).filter(Boolean).map((k) => {
    const p = k.replace(/[^a-z0-9]+/g, '');
    const sela = /\d/.test(p) ? '[^\\p{L}\\p{N}]*' : '[^\\p{L}\\p{N}\\s]*'; // spasi hanya dilewati pada nomor
    return new RegExp(p.length > 2 ? `${aman(k)}|${[...p].join(sela)}` : aman(k), 'giu');
  });
}

/** Potongan teks di sekitar kata pertama yang cocok, untuk menjelaskan kenapa sebuah hasil muncul. */
export function cuplikan(teks, pola, panjang = 110) {
  const s = String(teks).replace(/\s+/g, ' ').trim();
  const kena = pola.map((re) => { re.lastIndex = 0; const m = re.exec(s); re.lastIndex = 0; return m ? m.index : -1; }).filter((x) => x >= 0);
  if (!kena.length || s.length <= panjang) return s.slice(0, panjang) + (s.length > panjang ? '…' : '');
  let a = Math.max(0, Math.min(...kena) - 30);
  if (a) a = s.indexOf(' ', a) + 1 || a; // mulai dari awal kata
  a = Math.min(a, Math.min(...kena));
  const potong = s.slice(a, a + panjang);
  return `${a ? '…' : ''}${potong}${a + panjang < s.length ? '…' : ''}`;
}
/** Apakah teksnya memuat pola ini? (pola ber-flag g, jadi lastIndex dikembalikan) */
export const kena = (re, teks) => { re.lastIndex = 0; const ya = re.test(teks); re.lastIndex = 0; return ya; };

const MAKS = 1500; // hasil yang sangat panjang tidak perlu ditandai semuanya
function tandai() {
  if (!globalThis.CSS?.highlights || !globalThis.Highlight) return;
  const rentang = [];
  for (const kotak of document.querySelectorAll('input[data-sorot]')) {
    const pola = kotak.value.trim() ? polaCari(kotak.value, kotak.dataset.cara) : [];
    if (!pola.length) continue;
    for (const isi of document.querySelectorAll(kotak.dataset.sorot)) {
      const jalan = document.createTreeWalker(isi, NodeFilter.SHOW_TEXT);
      while (jalan.nextNode() && rentang.length < MAKS) {
        const n = jalan.currentNode;
        if (!n.data.trim() || n.parentElement.closest('svg, [hidden], .hidden')) continue;
        for (const re of pola) for (const m of n.data.matchAll(re)) {
          if (!m[0]) continue;
          const r = new Range(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); rentang.push(r);
        }
      }
    }
  }
  if (rentang.length) CSS.highlights.set('cari', new Highlight(...rentang)); else CSS.highlights.delete('cari');
}

let menunggu = false;
const jadwalkan = () => { if (!menunggu) { menunggu = true; requestAnimationFrame(() => { menunggu = false; tandai(); }); } };
/** Dipanggil sekali saat aplikasi dibuka: tanda mengikuti isi kotak cari dan hasil yang digambar ulang. */
export function pasangSorot() {
  document.addEventListener('input', (e) => { if (e.target.matches?.('input[data-sorot]')) jadwalkan(); });
  let ada = false;
  new MutationObserver(() => {
    const kini = [...document.querySelectorAll('input[data-sorot]')].some((x) => x.value.trim());
    if (kini || ada) jadwalkan();
    ada = kini;
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
