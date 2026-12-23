// Penulis PDF minimal tanpa dependensi (A4, font standar Helvetica, garis,
// kotak, gambar JPEG). Koordinat memakai titik (pt) dengan asal di KIRI ATAS.

// Lebar glyph Helvetica & Helvetica-Bold (AFM Adobe), karakter 32..126
const W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015,
  667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  278, 278, 278, 469, 556, 333,
  556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500,
  334, 260, 334, 584];
const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975,
  722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  333, 278, 333, 584, 556, 333,
  556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500,
  389, 280, 389, 584];

const FONTS = { normal: 'F1', bold: 'F2', italic: 'F3', bolditalic: 'F4' };
const BASE = { F1: 'Helvetica', F2: 'Helvetica-Bold', F3: 'Helvetica-Oblique', F4: 'Helvetica-BoldOblique' };

const WIN = { 8722: 45, 8201: 32, 8239: 32, 8202: 32, 8364: 128, 8230: 133, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 8482: 153 };
function winCode(ch) {
  const c = ch.codePointAt(0);
  if (c < 128 || (c >= 160 && c <= 255)) return c;
  return WIN[c] ?? 63;
}

export function textWidth(str, size, font = 'normal') {
  const bold = font.startsWith('bold');
  const t = bold ? W_BOLD : W_REG;
  let w = 0;
  for (const ch of String(str)) {
    const c = winCode(ch);
    if (c >= 32 && c <= 126) w += t[c - 32];
    else if (c === 176) w += 400; // °
    else if (c === 150) w += 556;
    else if (c === 151) w += 1000;
    else if (c === 160) w += 278;
    else w += 556;
  }
  return (w * size) / 1000;
}

/** Pecah teks menjadi baris dengan lebar maksimum. */
export function wrap(str, maxW, size, font = 'normal') {
  const out = [];
  for (const para of String(str ?? '').split('\n')) {
    const words = para.split(/ +/);
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (textWidth(test, size, font) <= maxW || !line) {
        // kata tunggal yang terlalu panjang: potong paksa
        if (!line && textWidth(w, size, font) > maxW) {
          let chunk = '';
          for (const ch of w) {
            if (textWidth(chunk + ch, size, font) > maxW && chunk) { out.push(chunk); chunk = ''; }
            chunk += ch;
          }
          line = chunk;
        } else line = test;
      } else {
        out.push(line);
        line = w;
      }
    }
    out.push(line);
  }
  return out;
}

function escPdf(s) {
  let out = '';
  for (const ch of String(s)) {
    const c = winCode(ch);
    if (ch === '(' || ch === ')' || ch === '\\') out += '\\' + ch;
    else if (c < 32 || c > 126) out += '\\' + c.toString(8).padStart(3, '0');
    else out += String.fromCharCode(c);
  }
  return out;
}

/** Warna [r, g, b] 0–255 → operator PDF (rg = isi, RG = garis). */
const rgb = (c, op) => `${c.map((v) => (Math.round((v / 255) * 1000) / 1000).toString()).join(' ')} ${op}`;
const n2 = (v) => (Math.round(v * 100) / 100).toString();

export class PdfDoc {
  constructor({ title = 'Dokumen', author = '' } = {}) {
    this.W = 595.28;
    this.H = 841.89;
    this.pages = [];
    this.images = [];
    this.title = title;
    this.author = author;
    this.addPage();
  }

  /** Apakah persegi (x0..x1, y0..y1) bebas dari teks pada halaman aktif? */
  kosong(x0, x1, y0, y1) {
    return !this.jejak.some(([a, b, c, d]) => a < x1 && b > x0 && c < y1 && d > y0);
  }

  addPage() {
    this.ops = [];
    this.pages.push(this.ops);
    this.jejak = []; // kotak teks pada halaman aktif: [x0, x1, yAtas, yBawah] — untuk mencari ruang kosong
    return this;
  }

  /**
   * Tulis teks satu baris. y = baseline dari atas halaman.
   * opts: size, font (normal|bold|italic|bolditalic), align (left|center|right), underline, strike, warna [r, g, b]
   */
  text(str, x, y, opts = {}) {
    const size = opts.size || 10;
    const font = opts.font || 'normal';
    const w = textWidth(str, size, font);
    let xx = x;
    if (opts.align === 'center') xx = x - w / 2;
    else if (opts.align === 'right') xx = x - w;
    const tulis = `BT /${FONTS[font]} ${n2(size)} Tf ${n2(xx)} ${n2(this.H - y)} Td (${escPdf(str)}) Tj ET`;
    this.ops.push(opts.warna ? `q ${rgb(opts.warna, 'rg')} ${tulis} Q` : tulis);
    if (w > 0) this.jejak.push([xx, xx + w, y - size, y + size * 0.25]);
    if (opts.underline) this.line(xx, y + size * 0.15, xx + w, y + size * 0.15, size * 0.05);
    if (opts.strike) this.line(xx, y - size * 0.3, xx + w, y - size * 0.3, size * 0.05);
    return w;
  }

  /** Teks kaya: daftar segmen [{t, font, underline, strike}] dalam satu baris. */
  runs(segs, x, y, size = 10) {
    let xx = x;
    for (const s of segs) xx += this.text(s.t, xx, y, { size, font: s.font, underline: s.underline, strike: s.strike });
    return xx - x;
  }

  line(x1, y1, x2, y2, w = 0.5, warna = null) {
    const garis = `${n2(w)} w ${n2(x1)} ${n2(this.H - y1)} m ${n2(x2)} ${n2(this.H - y2)} l S`;
    this.ops.push(warna ? `q ${rgb(warna, 'RG')} ${garis} Q` : garis);
  }

  /** Kotak bersudut bulat: isi dan/atau garis berwarna [r, g, b]. */
  kotak(x, y, w, h, { isi = null, garis = null, lw = 0.5, r = 0 } = {}) {
    const op = isi && garis ? 'B' : isi ? 'f' : 'S';
    const k = r * 0.4477; // jarak titik kendali Bezier dari sudut
    const X = [x, x + r, x + w - r, x + w]; const Y = [this.H - y, this.H - y - r, this.H - y - h + r, this.H - y - h];
    const p = (...v) => v.map(n2).join(' ');
    this.ops.push(`q ${isi ? rgb(isi, 'rg') : ''} ${garis ? rgb(garis, 'RG') : ''} ${n2(lw)} w ${p(X[1], Y[0])} m ${p(X[2], Y[0])} l ${p(X[3] - k, Y[0], X[3], Y[0] - k, X[3], Y[1])} c ${p(X[3], Y[2])} l ${p(X[3], Y[3] + k, X[3] - k, Y[3], X[2], Y[3])} c ${p(X[1], Y[3])} l ${p(X[0] + k, Y[3], X[0], Y[3] + k, X[0], Y[2])} c ${p(X[0], Y[1])} l ${p(X[0], Y[0] - k, X[0] + k, Y[0], X[1], Y[0])} c h ${op} Q`);
  }

  rect(x, y, w, h, { stroke = true, fill = false, lw = 0.5, gray = 0 } = {}) {
    const op = fill && stroke ? 'B' : fill ? 'f' : 'S';
    this.ops.push(`q ${gray} g ${n2(lw)} w ${n2(x)} ${n2(this.H - y - h)} ${n2(w)} ${n2(h)} re ${op} Q`);
  }

  /** Tulisan besar miring abu-abu di belakang isi semua halaman, ditambah satu baris merah di tepi atas. */
  capAir(besar, atas) {
    const size = 120;
    const c = Math.SQRT1_2;
    const w = textWidth(besar, size, 'bold');
    const x = this.W / 2 - (w / 2) * c + size * 0.35 * c;
    const y = this.H / 2 - (w / 2) * c - size * 0.35 * c;
    const latar = `q 0.9 g BT /${FONTS.bold} ${size} Tf ${n2(c)} ${n2(c)} ${n2(-c)} ${n2(c)} ${n2(x)} ${n2(y)} Tm (${escPdf(besar)}) Tj ET Q`;
    const wa = textWidth(atas, 9, 'bold');
    const tepi = `q ${rgb([190, 30, 45], 'rg')} BT /${FONTS.bold} 9 Tf ${n2((this.W - wa) / 2)} ${n2(this.H - 14)} Td (${escPdf(atas)}) Tj ET Q`;
    for (const ops of this.pages) { ops.unshift(latar); ops.push(tepi); }
  }

  /** Gambar QR (matriks boolean) sebagai vektor. */
  qr(qr, x, y, size) {
    const s = size / (qr.size + 8);
    const parts = ['q 0 g'];
    for (let r = 0; r < qr.size; r++) {
      let c = 0;
      while (c < qr.size) {
        if (!qr.modules[r][c]) { c++; continue; }
        let e = c;
        while (e < qr.size && qr.modules[r][e]) e++;
        parts.push(`${n2(x + (c + 4) * s)} ${n2(this.H - y - (r + 5) * s)} ${n2((e - c) * s + 0.01)} ${n2(s + 0.01)} re`);
        c = e;
      }
    }
    parts.push('f Q');
    this.ops.push(parts.join('\n'));
  }

  /** Tambah gambar JPEG (Uint8Array) dan gambar di posisi tertentu. */
  jpeg(bytes, pxW, pxH, x, y, w, h) {
    const name = 'Im' + (this.images.length + 1);
    this.images.push({ name, bytes, pxW, pxH });
    this.ops.push(`q ${n2(w)} 0 0 ${n2(h)} ${n2(x)} ${n2(this.H - y - h)} cm /${name} Do Q`);
  }

  /** @returns {Uint8Array} */
  output() {
    const enc = (s) => {
      const a = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 0xff;
      return a;
    };
    const chunks = [];
    let len = 0;
    const offsets = [];
    const put = (x) => { const b = typeof x === 'string' ? enc(x) : x; chunks.push(b); len += b.length; };
    const objs = []; // fungsi penulis per objek
    const add = (fn) => { objs.push(fn); return objs.length; };

    const catalogId = add(null);
    const pagesId = add(null);
    const fontIds = {};
    for (const k of Object.keys(BASE)) {
      fontIds[k] = add(() => put(`<< /Type /Font /Subtype /Type1 /BaseFont /${BASE[k]} /Encoding /WinAnsiEncoding >>`));
    }
    const imgIds = {};
    for (const im of this.images) {
      imgIds[im.name] = add(() => {
        put(`<< /Type /XObject /Subtype /Image /Width ${im.pxW} /Height ${im.pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`);
        put(im.bytes);
        put('\nendstream');
      });
    }
    const fontRes = Object.entries(fontIds).map(([k, id]) => `/${k} ${id} 0 R`).join(' ');
    const imgRes = Object.entries(imgIds).map(([k, id]) => `/${k} ${id} 0 R`).join(' ');
    const pageIds = [];
    for (const ops of this.pages) {
      const content = ops.join('\n');
      const cId = add(() => put(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
      const pId = add(() => put(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << ${fontRes} >> ${imgRes ? `/XObject << ${imgRes} >>` : ''} >> /Contents ${cId} 0 R >>`));
      pageIds.push(pId);
    }
    const pdfStr = (s) => '(' + escPdf(s) + ')';
    const d = new Date();
    const pad = (v) => String(v).padStart(2, '0');
    const date = `D:${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const infoId = add(() => put(`<< /Title ${pdfStr(this.title)} /Author ${pdfStr(this.author)} /Creator (SMARTS - Survey & Measurement App for Reports, Tanks & Ships) /CreationDate (${date}) >>`));
    objs[catalogId - 1] = () => put(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    objs[pagesId - 1] = () => put(`<< /Type /Pages /Kids [${pageIds.map((i) => i + ' 0 R').join(' ')}] /Count ${pageIds.length} >>`);

    put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    objs.forEach((fn, i) => {
      offsets[i] = len;
      put(`${i + 1} 0 obj\n`);
      fn();
      put('\nendobj\n');
    });
    const xref = len;
    put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`);
    offsets.forEach((o) => put(String(o).padStart(10, '0') + ' 00000 n \n'));
    put(`trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${xref}\n%%EOF`);

    const out = new Uint8Array(len);
    let p = 0;
    for (const c of chunks) { out.set(c, p); p += c.length; }
    return out;
  }
}

/** Muat gambar (URL) lalu ubah ke JPEG berlatar putih. */
export async function loadJpeg(url, maxPx = 300) {
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
  const scale = Math.min(1, maxPx / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const dataUrl = c.toDataURL('image/jpeg', 0.92);
  const bin = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, w, h };
}
