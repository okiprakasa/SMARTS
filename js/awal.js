// Dijalankan sebelum halaman digambar. Dipisah dari HTML karena CSP melarang skrip yang ditulis langsung di halaman.
(function () {
  var d = document.documentElement;
  // GitHub Pages tidak bisa mengirim header frame-ancestors: cegah halaman ditampilkan di dalam bingkai situs lain (clickjacking).
  // Pengecualian: bingkai dari aplikasi SMARTS sendiri (Cek Kode Dokumen dibuka di dalam aplikasi).
  var sendiri = false;
  try { sendiri = window.top.location.origin === window.location.origin; } catch (e) { sendiri = false; }
  if (window.top !== window.self && !sendiri) {
    d.style.display = 'none';
    try { window.top.location = window.self.location.href; } catch (e) { /* diblokir bingkai luar: tetap disembunyikan */ }
  }
  // lihat.html tidak memuat setelan tema aplikasi: ikuti tema perangkat
  // (di dalam aplikasi: ikut tema aplikasi)
  if (document.currentScript.hasAttribute('data-tema')) d.dataset.theme = (sendiri && window.top !== window.self && window.top.document.documentElement.dataset.theme)
    || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  // Izin memasang dari Chrome bisa datang sebelum app.js selesai dimuat: simpan agar tombol Pasang langsung membuka dialognya
  if (!document.currentScript.hasAttribute('data-tema')) window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__instal = e; }, { once: true });
  // pengaman bila aplikasi gagal dimuat
  setTimeout(function () { var s = document.getElementById('splash'); if (s) s.remove(); }, 6000);
})();
