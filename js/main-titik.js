// Bagian permainan.js: soal Titik Sampling. Setiap soal satu gambar dengan beberapa titik yang bisa diketuk; sebagian pengecoh.
// Titik: [x%, y%, urutan, sebab salah | tulisan]. Urutan 0 = pengecoh; urutan sama boleh diketuk bebas.
const HOMOGEN = [[50, 10, 1], [26, 50, 2], [50, 50, 2], [74, 50, 2], [50, 90, 3]];
const KEDALAMAN = [15, 30, 45, 60, 75, 90, 105, 120];

/** wadah = kelas gambar (.mn-w-…), latar = isi SVG di belakang titik (viewBox 0 0 100 100, ditarik memenuhi wadah). */
export const TITIK = [
  { wadah: 'tegak', tanya: [
    'Tangki tegak, barang homogen: ketuk 5 titik pengambilan, dari yang pertama sampai terakhir.',
    'Vertical tank, homogeneous goods: tap the 5 sampling points, from first to last.', '立式罐、均质货物：从第一个到最后一个，点按 5 个取样点。',
  ],
    titik: [...HOMOGEN, [24, 1, 0, 'atas'], [77, 99, 0, 'dasar']],
    selesai: [
      'Tepat: 1 atas, 3 tengah, 1 bawah. Volumenya sama, lalu dicampur menjadi satu contoh.',
      'Right: 1 top, 3 middle, 1 bottom. Equal volumes, then mixed into one sample.', '正确：上 1、中 3、下 1。体积相同，然后混合成一个样品。',
    ] },
  { wadah: 'rebah', tanya: [
    'Isotank, barang homogen: ketuk 5 titik pengambilan, dari atas ke bawah.',
    'Isotank, homogeneous goods: tap the 5 sampling points, from top to bottom.', '罐式集装箱、均质货物：从上到下点按 5 个取样点。',
  ],
    titik: [[50, 14, 1], [22, 50, 2], [50, 50, 2], [78, 50, 2], [50, 86, 3], [27, 5, 0, 'atas'], [73, 95, 0, 'dasar']],
    selesai: [
      'Tepat. Tangki rebah memakai cara yang sama dengan tangki tegak: 1 atas, 3 tengah, 1 bawah.',
      'Right. A horizontal tank uses the same method as a vertical one: 1 top, 3 middle, 1 bottom.', '正确。卧式罐与立式罐方法相同：上 1、中 3、下 1。',
    ] },
  { wadah: 'lapis', tanya: [
    'Barang tidak homogen, dalamnya 130 cm: ketuk kedalaman (cm) pengambilannya, dari atas ke bawah.',
    'Goods not homogeneous, 130 cm deep: tap the sampling depths (cm), from top to bottom.', '非均质货物，深 130 cm：从上到下点按取样深度（cm）。',
  ],
    titik: KEDALAMAN.map((d, i) => [i % 2 ? 66 : 34, (d / 130) * 100, d % 30 ? 0 : d / 30, d % 30 ? 'jarak30' : '', d]),
    selesai: [
      'Tepat: setiap 30 cm dari permukaan sampai dasar. Pada lapisan yang berbeda, lebih rapat lagi, setiap 10 cm.',
      'Right: every 30 cm from the surface to the bottom. In a different layer, closer still, every 10 cm.',
      '正确：从液面到罐底每 30 cm 取一次。不同的分层中更密，每 10 cm 一次。',
    ] },
  { wadah: 'pipa', tanya: [
    'Dari pipa saat dipompa: ketuk menit pengambilan contoh yang benar, berurutan.',
    'From the pipe while pumping: tap the right sampling minutes in order.', '泵送时从管道取样：按顺序点按正确的取样分钟。',
  ],
    latar: '<path class="gelora" d="M0 50q3-9 6 0t6 0t6 0"/><path class="lurus" d="M22 38H98M22 50H98M22 62H98"/>',
    titik: [[8, 30, 0, 'aliran', 0], [26, 70, 1, '', 10], [39, 30, 0, 'jeda', 17], [48, 70, 2, '', 20], [61, 30, 0, 'jeda', 27], [70, 70, 3, '', 30], [92, 70, 4, '', 40]],
    selesai: [
      'Tepat: tunggu alirannya stabil, lalu ambil dengan jeda waktu dan volume yang sama.',
      'Right: wait until the flow is steady, then sample at equal intervals and volumes.', '正确：等流量稳定后，按相同时间间隔和相同体积取样。',
    ] },
  { wadah: 'suhu', tanya: ['Suhu cairan: ketuk 3 kedalaman mengukurnya, dari atas ke bawah.', 'Liquid temperature: tap the 3 measuring depths, from top to bottom.', '液体温度：从上到下点按 3 个测温深度。'],
    latar: '<path class="koil" d="M6 95h88M6 91h88"/>',
    titik: [[50, 17, 1], [50, 50, 2], [50, 80, 3], [24, 1, 0, 'udara'], [22, 93, 0, 'koil']],
    selesai: [
      'Tepat: atas, tengah, dan bawah cairan. Tunggu angkanya diam, lalu pakai rata-ratanya.',
      'Right: top, middle and bottom of the liquid. Wait for a steady figure, then use the average.', '正确：液体的上、中、下部。等读数稳定后取平均。',
    ] },
  { wadah: 'laut', tanya: [
    'Density air untuk draft survey: ketuk 3 tempat mengambil air di sisi laut, dari atas ke bawah.',
    'Water density for a draft survey: tap the 3 places to take water on the offshore side, from top to bottom.', '水尺计重的水密度：在外档从上到下点按 3 个取水位置。',
  ],
    latar: '<path class="kapal" d="M34 -8H64V74Q64 82 58 82H40Q34 82 34 74Z"/><path class="dermaga" d="M0 -12H14V100H0Z"/><path class="buangan" d="M64 20q6 0 8 7"/>',
    titik: [[86, 10, 1], [86, 42, 2], [86, 76, 3], [74, 29, 0, 'buangan'], [24, 42, 0, 'dermaga'], [49, 95, 0, 'kolong']],
    selesai: [
      'Tepat: dekat permukaan, setengah draft, dan dekat dasar kapal. Pakai rata-rata density-nya.',
      'Right: near the surface, half draft and near the keel. Use the average density.', '正确：近水面、半吃水和近船底。使用平均密度。',
    ] },
];
/** Pesan saat titik pengecoh diketuk. */
export const SEBAB = {
  atas: ['Terlalu dekat permukaan.', 'Too close to the surface.', '离液面太近。'],
  dasar: ['Terlalu dekat dasar, endapan bisa ikut terambil.', 'Too close to the bottom, sediment may get in.', '离罐底太近，可能带入沉淀物。'],
  urutan: ['Titiknya benar, tetapi belum gilirannya. Mulai dari atas.', 'The point is right, but it is not its turn yet. Start from the top.', '位置正确，但还没轮到。请从上开始。'],
  giliran: ['Menitnya benar, tetapi belum gilirannya.', 'The minute is right, but it is not its turn yet.', '时间正确，但还没轮到。'],
  jarak30: ['Bukan di sini. Jaraknya setiap 30 cm dari permukaan.', 'Not here. The spacing is every 30 cm from the surface.', '不在这里。从液面起每隔 30 cm。'],
  aliran: ['Alirannya belum stabil.', 'The flow is not steady yet.', '流量尚未稳定。'],
  jeda: ['Jeda waktunya harus sama.', 'The time intervals must be equal.', '时间间隔必须相同。'],
  udara: ['Ini masih di permukaan, suhunya terpengaruh udara.', 'This is still at the surface, affected by the air temperature.', '这里仍在液面，受空气温度影响。'],
  koil: ['Terlalu dekat koil pemanas, suhunya lebih tinggi.', 'Too close to the heating coil, where it is hotter.', '离加热盘管太近，温度偏高。'],
  buangan: ['Dekat saluran buangan kapal, airnya tercampur.', 'Near the ship’s outlet, the water is mixed.', '靠近船舶排水口，水已被混合。'],
  dermaga: ['Sisi dermaga airnya kurang mengalir. Pilih sisi laut.', 'Water on the quay side hardly flows. Choose the offshore side.', '里档水流不畅。请选外档。'],
  kolong: ['Kapal tidak mengapung di air sedalam ini. Cukup sampai dasar kapal.', 'The ship does not float in water this deep. Keel depth is enough.', '船并不浮在这么深的水中。取到船底深度即可。'],
};
