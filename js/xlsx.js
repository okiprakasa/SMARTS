// Penulis file Excel (.xlsx) kecil tanpa pustaka luar: beberapa lembar (sheet), baris judul tebal & dibekukan,
// angka tersimpan sebagai angka (bisa dijumlah di Excel), teks apa adanya. ZIP disimpan tanpa kompresi.

const enc = new TextEncoder();
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); // karakter kendali tidak sah di XML

let TABEL_CRC = null;
function crc32(b) {
  if (!TABEL_CRC) {
    TABEL_CRC = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; TABEL_CRC[n] = c >>> 0; }
  }
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABEL_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** ZIP tanpa kompresi dari [{ nama, isi: Uint8Array }]. */
function zip(berkas) {
  const bagian = [];
  const pusat = [];
  let letak = 0;
  for (const f of berkas) {
    const nama = enc.encode(f.nama);
    const crc = crc32(f.isi);
    const kepala = new DataView(new ArrayBuffer(30));
    kepala.setUint32(0, 0x04034b50, true); kepala.setUint16(4, 20, true); kepala.setUint16(6, 0x0800, true);
    kepala.setUint16(8, 0, true); kepala.setUint16(10, 0, true); kepala.setUint16(12, 0x21, true);
    kepala.setUint32(14, crc, true); kepala.setUint32(18, f.isi.length, true); kepala.setUint32(22, f.isi.length, true);
    kepala.setUint16(26, nama.length, true); kepala.setUint16(28, 0, true);
    bagian.push(new Uint8Array(kepala.buffer), nama, f.isi);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, f.isi.length, true); c.setUint32(24, f.isi.length, true);
    c.setUint16(28, nama.length, true); c.setUint32(42, letak, true);
    pusat.push(new Uint8Array(c.buffer), nama);
    letak += 30 + nama.length + f.isi.length;
  }
  const besarPusat = pusat.reduce((n, b) => n + b.length, 0);
  const akhir = new DataView(new ArrayBuffer(22));
  akhir.setUint32(0, 0x06054b50, true); akhir.setUint16(8, berkas.length, true); akhir.setUint16(10, berkas.length, true);
  akhir.setUint32(12, besarPusat, true); akhir.setUint32(16, letak, true);
  const semua = [...bagian, ...pusat, new Uint8Array(akhir.buffer)];
  const hasil = new Uint8Array(semua.reduce((n, b) => n + b.length, 0));
  let i = 0;
  for (const b of semua) { hasil.set(b, i); i += b.length; }
  return hasil;
}

const huruf = (i) => { let s = ''; for (i += 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };

function lembar({ kolom, baris }) {
  const sel = (v, r, c, gaya = 0) => {
    const ref = `${huruf(c)}${r + 1}`;
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${gaya ? ` s="${gaya}"` : ''}><v>${v}</v></c>`;
    if (v === null || v === undefined || v === '' || (typeof v === 'number')) return '';
    return `<c r="${ref}" t="inlineStr"${gaya ? ` s="${gaya}"` : ''}><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
  };
  const lebar = kolom.map((k, c) => Math.min(60, Math.max(8, String(k).length + 2, ...baris.map((b) => String(b[c] ?? '').length + 2))));
  const isi = [`<row r="1">${kolom.map((k, c) => sel(k, 0, c, 1)).join('')}</row>`,
    ...baris.map((b, r) => `<row r="${r + 2}">${b.map((v, c) => sel(v, r + 1, c)).join('')}</row>`)].join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${isi}</sheetData>${kolom.length ? `<autoFilter ref="A1:${huruf(kolom.length - 1)}${baris.length + 1}"/>` : ''}
</worksheet>`;
}

/**
 * File .xlsx dari [{ nama, kolom: [judul…], baris: [[nilai…]…] }]. Angka (number) jadi sel angka, selain itu teks.
 * @returns {Uint8Array}
 */
export function buatXlsx(daftar) {
  const nama = daftar.map((d, i) => xml(String(d.nama || `Sheet${i + 1}`).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)));
  const f = (n, s) => ({ nama: n, isi: enc.encode(s) });
  return zip([
    f('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels"
  ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml"
    ContentType="application/xml"/><Override PartName="/xl/workbook.xml"
      ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml"
        ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${daftar.map((d, i) =>
  `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    f('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1"
  Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    f('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nama.map((n, i) => `<sheet name="${n}"
  sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
  .join('')}</sheets></workbook>`),
    f('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${daftar.map((d, i) =>
  `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
  .join('')}<Relationship Id="rId${daftar.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles"
    Target="styles.xml"/></Relationships>`),
    f('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name
  val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill
    patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor
      rgb="FF023E7D"/><bgColor indexed="64"/></patternFill></fill></fills><borders
        count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0"
  fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0"
    fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0"
      builtinId="0"/></cellStyles></styleSheet>`),
    ...daftar.map((d, i) => f(`xl/worksheets/sheet${i + 1}.xml`, lembar(d))),
  ]);
}

/** Buat lalu unduh file .xlsx. */
export function unduhExcel(daftar, nama) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buatXlsx(daftar)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = nama; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
