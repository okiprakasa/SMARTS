// Halaman umum Kebijakan Privasi & cara hapus akun (privasi.html), bisa dibuka tanpa akun. Alamatnya dipakai di Play Console.
// Kebijakannya diambil dari kebijakan.js, jadi selalu sama dengan yang di aplikasi.
import { htmlPrivasi } from './kebijakan.js';
import './bahasa.js'; // bahasa yang dipilih di Setelan (perangkat yang sama)

document.getElementById('isiPrivasi').innerHTML = htmlPrivasi();

// Dibuka dari Setelan › Info: tampil dalam bingkai di atas aplikasi (lembar.js bukaLihat), jadi tombolnya menutup bingkai.
const dalam = (() => { try { return window.parent !== window && window.parent.location.origin === location.origin; } catch { return false; } })();
if (dalam) {
  document.documentElement.classList.add('lihat-dalam');
  const kembali = document.createElement('button');
  Object.assign(kembali, { type: 'button', className: 'icon-btn tb-kembali', title: 'Kembali ke aplikasi',
    innerHTML: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' });
  kembali.setAttribute('aria-label', 'Kembali ke aplikasi');
  document.querySelector('.brand-icon').replaceWith(kembali); // tepat di tempat logo, seperti halaman Cek Kode
  document.querySelector('#topbar-actions').remove();
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.tb-kembali, a[href="./"]')) return;
    e.preventDefault();
    window.parent.postMessage('smarts:tutupLihat', location.origin);
  });
}
