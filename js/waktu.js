// Isian tanggal dan waktu: di layar berupa tombol bergaya SMARTS yang membuka kalender sendiri (bukaWaktu di fitur-kalender.js),
// bukan pemilih bawaan perangkat yang tampilannya berbeda-beda. Nilainya tetap di input aslinya (YYYY-MM-DD atau YYYY-MM-DDTHH:mm),
// jadi form, draf, dan pemeriksaannya tidak berubah. Form baru cukup menulis <input class="input" type="date"> seperti biasa.
import { tombolWaktu } from './kalender-waktu.js';
import { toast } from './lembar.js';
import { fitur } from './muat.js';

async function buka(o) {
  try { (await fitur('kalender')).bukaWaktu(o); } catch (e) { console.error('kalender', e); toast('Menu belum bisa dibuka. Periksa koneksi lalu coba lagi.', 'err'); }
}
/** Dipanggil layar.js setiap isi layar berganti. */
export function sambungWaktu() {
  document.querySelectorAll('input.input:is([type="date"], [type="datetime-local"]):not(.waktu-asli)').forEach((x) => tombolWaktu(x, buka));
}
