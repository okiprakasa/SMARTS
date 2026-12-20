// Versi di app.js, sw.js dan entri riwayat teratas harus sama, dan jumlah poinnya sama di ID/EN/ZH.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { RIWAYAT } = await import(join(AKAR, 'js/riwayat.js'));
const { RIWAYAT_EN } = await import(join(AKAR, 'js/riwayat-en.js'));
const { RIWAYAT_ZH } = await import(join(AKAR, 'js/riwayat-zh.js'));
const app = /APP_VERSION = '([^']+)'/.exec(readFileSync(join(AKAR, 'js/app.js'), 'utf8'))[1];
const sw = /VERSION = 'v([^']+)'/.exec(readFileSync(join(AKAR, 'sw.js'), 'utf8'))[1];
const v = RIWAYAT[0].v;
const galat = [];
if (app !== v) galat.push(`APP_VERSION ${app} ≠ riwayat teratas ${v}`);
if (sw !== v) galat.push(`sw.js VERSION v${sw} ≠ riwayat teratas ${v}`);
for (const [nama, t] of [['EN', RIWAYAT_EN], ['ZH', RIWAYAT_ZH]]) {
  if (!t[v]) galat.push(`riwayat ${nama} belum punya versi ${v}`);
  else if (t[v].length !== RIWAYAT[0].poin.length) galat.push(`riwayat ${nama} ${v}: ${t[v].length} poin, ID ${RIWAYAT[0].poin.length}`);
}
if (galat.length) { console.error(galat.join('\n')); process.exit(1); }
console.log(`OK: versi ${v}, ${RIWAYAT[0].poin.length} poin di ID/EN/ZH`);
