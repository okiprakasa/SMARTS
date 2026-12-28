// Kepanjangan singkatan (kebanyakan berbahasa Inggris), ditulis paling atas di pop-up istilah dan di penjelasan tombol "?".
// Dikenali sendiri dari teksnya: singkatan baru cukup ditambah satu baris di sini. Namanya memang begitu di semua bahasa, jadi tampil dengan data-tetap.
import { esc } from './util.js';

const DAFTAR = {
  // minyak bumi dan volume
  BSW: 'Basic Sediment and Water', VCF: 'Volume Correction Factor', WCF: 'Weight Conversion Factor', TOV: 'Total Observed Volume',
  GOV: 'Gross Observed Volume', GSV: 'Gross Standard Volume', NSV: 'Net Standard Volume',
  CTSh: 'Correction for Temperature of the Shell', API: 'American Petroleum Institute', MPMS: 'Manual of Petroleum Measurement Standards', ASTM: 'American Society for Testing and Materials',
  MT: 'Metric Ton', KL: 'Kiloliter', KGM: 'Kilogram', UTI: 'Ullage, Temperature, Interface', ATG: 'Automatic Tank Gauge', PV: 'Pressure / Vacuum',
  // kapal dan draft survey
  'P&I': 'Protection and Indemnity', FP: 'Forward Perpendicular', AP: 'After Perpendicular', LBP: 'Length Between Perpendiculars',
  LOA: 'Length Over All', DWT: 'Deadweight Tonnage', TPC: 'Tonnes Per Centimetre', TPI: 'Tons Per Inch',
  MTC: 'Moment to Change Trim 1 cm', MCT: 'Moment to Change Trim', MCTC: 'Moment to Change Trim 1 cm', MTI: 'Moment to Change Trim 1 Inch', MCTI: 'Moment to Change Trim 1 Inch',
  LCF: 'Longitudinal Centre of Flotation', LCB: 'Longitudinal Centre of Buoyancy', VCB: 'Vertical Centre of Buoyancy',
  KB: 'Keel to Centre of Buoyancy', LCG: 'Longitudinal Centre of Gravity', VCG: 'Vertical Centre of Gravity',
  KG: 'Keel to Centre of Gravity', KM: 'Keel to Metacentre', KMT: 'Keel to Transverse Metacentre', KML: 'Keel to Longitudinal Metacentre',
  GM: 'Centre of Gravity to Metacentre', FSC: 'Free Surface Correction', 'F.S.M.': 'Free Surface Moment', FWA: 'Fresh Water Allowance',
  WPA: 'Waterplane Area', WSA: 'Wetted Surface Area', CB: 'Block Coefficient', CM: 'Midship Coefficient', CP: 'Prismatic Coefficient',
  CW: 'Waterplane Coefficient', 'S.W.': 'Salt Water', 'F.W.': 'Fresh Water',
  FPT: 'Fore Peak Tank', APT: 'After Peak Tank', DBT: 'Double Bottom Tank', TST: 'Topside Tank', WBT: 'Water Ballast Tank', FWT: 'Fresh Water Tank',
  FOT: 'Fuel Oil Tank', DOT: 'Diesel Oil Tank', LOT: 'Lubricating Oil Tank',
  HFO: 'Heavy Fuel Oil', MFO: 'Marine Fuel Oil', MDO: 'Marine Diesel Oil', MGO: 'Marine Gas Oil',
  GT: 'Gross Tonnage', NT: 'Net Tonnage', IMO: 'International Maritime Organization', OBQ: 'On Board Quantity', ROB: 'Remaining On Board', VEF: 'Vessel Experience Factor',
  // barang dan mutu
  CPO: 'Crude Palm Oil', CPKO: 'Crude Palm Kernel Oil', RBD: 'Refined, Bleached, Deodorised', RBDPO: 'Refined, Bleached, Deodorised Palm Oil',
  RBDPKO: 'Refined, Bleached, Deodorised Palm Kernel Oil', PFAD: 'Palm Fatty Acid Distillate',
  UCO: 'Used Cooking Oil', POME: 'Palm Oil Mill Effluent', PMF: 'Palm Mid Fraction', FAME: 'Fatty Acid Methyl Ester', PKE: 'Palm Kernel Expeller',
  PKM: 'Palm Kernel Meal', EFB: 'Empty Fruit Bunch', FFA: 'Free Fatty Acid',
  DOBI: 'Deterioration of Bleachability Index', SMP: 'Slip Melting Point', SFC: 'Solid Fat Content', CoA: 'Certificate of Analysis',
  MSDS: 'Material Safety Data Sheet', SDS: 'Safety Data Sheet', HS: 'Harmonized System',
  // singkatan Indonesia
  ALB: 'Asam Lemak Bebas', TBS: 'Tandan Buah Segar', SNI: 'Standar Nasional Indonesia', APD: 'Alat Pelindung Diri',
  K3: 'Keselamatan dan Kesehatan Kerja', BA: 'Berita Acara', 'BA-PFP': 'Berita Acara Pemeriksaan Fisik',
  'BA-PCB': 'Berita Acara Pengambilan Contoh Barang',
  PEB: 'Pemberitahuan Ekspor Barang', PIB: 'Pemberitahuan Impor Barang', NPE: 'Nota Pelayanan Ekspor', BTKI: 'Buku Tarif Kepabeanan Indonesia',
  SHPIB: 'Sertifikat Hasil Pengujian dan/atau Identifikasi Barang',
  BLBC: 'Balai Laboratorium Bea dan Cukai', DJBC: 'Direktorat Jenderal Bea dan Cukai', NITKU: 'Nomor Identitas Tempat Kegiatan Usaha', NPWP: 'Nomor Pokok Wajib Pajak',
};
const POLA = new RegExp(`(?<![A-Za-z0-9.-])(${Object.keys(DAFTAR).sort((a, b) => b.length - a.length).map((k) => k.replace(/\./g, '\\.')).join('|')})(?![A-Za-z0-9-])`, 'g');

/** Singkatan di dalam teks, urut kemunculannya: [[singkatan, kepanjangan]]. */
export function cariSingkatan(teks) {
  return [...new Set([...String(teks).replace(/<[^>]+>/g, ' ').matchAll(POLA)].map((m) => m[1]))].map((k) => [k, DAFTAR[k]]);
}
/** Kotak "BSW = Basic Sediment and Water". sudah = teks yang tampil di dekatnya; kepanjangan yang ada di situ tidak diulang. */
export function htmlSingkatan(teks, sudah = '') {
  const l = cariSingkatan(teks).filter(([, v]) => !sudah.toLowerCase().includes(v.toLowerCase()));
  return l.length ? `<dl class="singkatan" data-tetap>${l.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
}
