// Dijalankan sebelum halaman digambar. Dipisah dari HTML karena CSP melarang skrip yang ditulis langsung di halaman.
(function () {
  var d = document.documentElement;
  // GitHub Pages tidak bisa mengirim header frame-ancestors: cegah halaman ditampilkan di dalam bingkai situs lain (clickjacking).
  if (window.top !== window.self) {
    d.style.display = 'none';
    try { window.top.location = window.self.location.href; } catch (e) { /* diblokir bingkai luar: tetap disembunyikan */ }
  }
  // lihat.html tidak memuat setelan tema aplikasi: ikuti tema perangkat
  if (document.currentScript.hasAttribute('data-tema')) d.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  // pengaman bila aplikasi gagal dimuat
  setTimeout(function () { var s = document.getElementById('splash'); if (s) s.remove(); }, 6000);
})();
