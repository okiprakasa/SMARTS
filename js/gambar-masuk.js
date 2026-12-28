// Pemandangan laut di halaman Masuk dan Daftar: kapal, tangki di dermaga, dan air yang menyambung ke bagian bawah halaman.
// Geraknya hanya dengan CSS (.gm di app.css): di tab Daftar palkanya terisi dan kapalnya turun. Gambar kapalnya dipakai juga oleh kapal-muat.js.
const PALKA = [82, 124, 166, 208, 250];

/** Kapal digambar dengan dasar lambung di y = 0, lalu digeser turun sesuai draft. */
export const KAPAL = `<path class="km-anjungan" d="M34 -110V-133H64V-110ZM40 -133V-141H50V-133Z"/><path class="km-kaca" d="M39 -127H59V-121H39Z"/>
  <path class="km-lambung" d="M22 -110H306L292 -10Q290 0 280 0H42Q28 0 26 -12Z"/><path class="km-bawah" d="M24.500 -34H295.400L292 -10Q290 0 280 0H42Q28 0 26 -12Z"/>
  ${PALKA.map((x) => `<rect class="km-palka" x="${x}" y="-102" width="36" height="62" rx="3"/>`).join('')}
  ${PALKA.map((x, i) => `<path class="km-isi" data-palka="${i}" d="M${x + 2} -42V-88L${x + 18} -99L${x + 34} -88V-42Z"/>`).join('')}
  ${[2, 4, 6, 8].map((m) => `<text class="km-angka" x="52" y="${-m * 10}">${m}</text>`).join('')}`;

// jauh melewati tepi gambar supaya airnya tetap penuh di layar lebar; lebar satu ombak 40 satuan, sama dengan geserannya di CSS
const ombak = (y) => `M-1400 ${y}q10 -3 20 0${'t20 0'.repeat(159)}V201H-1400Z`;

export const gambarMasuk = () => `<svg class="gm" viewBox="0 0 412 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <defs><linearGradient id="gmLaut" x2="0" y2="1"><stop class="gm-atas" offset="0"/><stop class="gm-dasar" offset="1"/></linearGradient></defs>
    <circle class="gm-surya" cx="352" cy="58" r="15"/><path class="gm-air jauh" d="${ombak(146)}"/>
    <path class="gm-dermaga" d="M300 132H1800V200H312Z"/><path class="gm-lantai" d="M298 130H1800V136H298Z"/>
    <path class="gm-tangki" d="M322 130V96Q343 86 364 96V130ZM370 130V84Q395 73 420 84V130Z"/><path class="gm-isi"
      d="M323 114H363V130H323ZM371 104H419V130H371Z"/><path class="gm-pita" d="M332 97V130M382 85V130"/>
    <g transform="translate(14 176) scale(.86)"><g class="gm-turun"><g class="gm-apung">${KAPAL}</g></g></g>
    <path class="gm-air" fill="url(#gmLaut)" d="${ombak(150)}"/></svg>`;
