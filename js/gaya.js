// Gaya yang angkanya baru diketahui saat digambar (lebar bilah, letak titik, tinggi isi). CSP melarang gaya di dalam HTML, jadi HTML menulis
// data-css="width:40%" dan nilainya dipasang di sini sebelum layar digambar. Hanya properti dan bentuk nilai di bawah yang diterima, supaya
// data-css tidak menjadi jalan lain untuk menyisipkan gaya sembarang.
const PROPERTI = /^(?:--(?:t|n|f|pos)|left|top|width|font-size|animation-delay|background|transform-origin)$/;
const NILAI = /^(?:#[\da-f]{3,8}|-?[\d.]+(?:px|%|ms)?(?: -?[\d.]+(?:px|%))?)$/i;

function pasang(el) {
  for (const satu of el.dataset.css.split(';')) {
    const [nama, nilai = ''] = satu.split(':').map((x) => x.trim());
    if (PROPERTI.test(nama) && NILAI.test(nilai)) el.style.setProperty(nama, nilai);
  }
}

function telusuri(akar) {
  if (akar.matches?.('[data-css]')) pasang(akar);
  akar.querySelectorAll?.('[data-css]').forEach(pasang);
}

new MutationObserver((daftar) => { for (const d of daftar) d.addedNodes.forEach(telusuri); }).observe(document.documentElement, { childList: true, subtree: true });
telusuri(document);
