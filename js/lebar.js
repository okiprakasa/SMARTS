// Menyesuaikan tampilan dengan lebar layar yang sebenarnya (dimuat sebelum isi halaman digambar).
// Bila Chrome Android memakai "Situs desktop", meta viewport diabaikan dan halaman tampil 980px lalu mengecil.
// Halaman diperbesar kembali agar lebar aplikasi = lebar layar HP. Media query CSS tetap membaca 980px pada
// keadaan itu, jadi gaya per lebar layar memakai kelas di <html>: maks-480 = lebar ≤ 480px, min-600 = lebar ≥ 600px.
// Begitu pula tinggi: tinggi-840 = tinggi layar ≤ 840px. Satuan vh/dvh ikut diperbesar oleh zoom (halaman jadi
// ±2,6 kali tinggi layar), jadi tinggi layar yang sebenarnya diberikan lewat variabel --tinggi-layar.
(function () {
  var d = document.documentElement;
  var MAKS = [330, 340, 350, 380, 400, 420, 480];
  var MIN = [520, 600, 700, 1024, 1200, 1360]; // min-1024 = tampilan laptop (css/laptop.css, laptop() di inti.js)
  var TINGGI = [700, 840, 960];
  function pas() {
    var layar = screen.width;
    var zoom = matchMedia('(pointer: coarse)').matches && layar < 900 && innerWidth > layar * 1.25 ? innerWidth / layar : 1;
    d.style.zoom = zoom === 1 ? '' : zoom.toFixed(3);
    var lebar = innerWidth / zoom;
    var tinggi = innerHeight / zoom;
    if (zoom === 1) d.style.removeProperty('--tinggi-layar'); else d.style.setProperty('--tinggi-layar', Math.floor(tinggi) + 'px');
    MAKS.forEach(function (n) { d.classList.toggle('maks-' + n, lebar <= n); });
    MIN.forEach(function (n) { d.classList.toggle('min-' + n, lebar >= n); });
    TINGGI.forEach(function (n) { d.classList.toggle('tinggi-' + n, tinggi <= n); });
  }
  pas();
  addEventListener('resize', pas);
})();
