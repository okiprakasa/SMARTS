// Bank soal draft survey (Panduan › Latihan › Draft Survey): pengetahuan dan hitungan. Kasus panjangnya ada di paket-soal.js.
// Semua teks ditulis tiga bahasa di sini: [Indonesia, Inggris, Mandarin]. {id|tulisan} = istilah yang bisa diketuk.
// Tanda mengikuti draft.js: trim plus = buritan lebih dalam, LCF plus = di belakang tengah kapal.
import { fmt, round } from './util.js';

/** [soal, [jawaban benar, pengecoh, pengecoh, pengecoh], pembahasan]; tiap teks = [id, en, zh] */
export const SOAL_DRAFT = [
  // --- dasar
  [['Draft kapal adalah…', 'The draft of a ship is…', '船舶吃水是指…'],
    [['Dalamnya lambung yang terbenam, dari dasar kapal sampai permukaan air', 'The depth of the submerged hull, from the ship bottom to the water surface', '船体浸水深度，即从船底到水面'], ['Tinggi lambung di atas air', 'The height of the hull above the water', '水面以上的船体高度'], ['Dalamnya air dari permukaan sampai dasar laut', 'The water depth from the surface to the seabed', '从水面到海底的水深'], ['Tinggi muatan di palka', 'The height of the cargo in the hold', '货舱内货物的高度']],
    ['Makin berat kapal, makin dalam draft-nya. Itu dasar {draftsurvey|draft survey}.', 'The heavier the ship, the deeper the draft. That is the basis of a {draftsurvey|draft survey}.', '船越重，吃水越深。这就是{draftsurvey|水尺计重}的依据。']],
  [['Draft dibaca di berapa tempat pada kapal curah?', 'At how many places is the draft read on a bulk carrier?', '散货船应在几处读取吃水？'],
    [['Enam: haluan, tengah, dan buritan, kiri dan kanan', 'Six: bow, midship and stern, port and starboard', '六处：船首、船中、船尾，左右舷各一'], ['Satu: di tengah kapal', 'One: at midship', '一处：船中'], ['Dua: haluan dan buritan', 'Two: bow and stern', '两处：船首和船尾'], ['Tiga: hanya sisi yang menempel dermaga', 'Three: only on the jetty side', '三处：仅靠码头一侧']],
    ['Kiri dan kanan dirata-ratakan untuk menghilangkan pengaruh miring. Draft tengah dipakai untuk memperhitungkan lengkungan lambung.', 'Port and starboard are averaged to remove the effect of list. The midship draft accounts for hull bending.', '左右舷取平均可消除横倾影响。船中吃水用于考虑船体弯曲。']],
  [['Barang mana yang beratnya lazim dihitung dengan draft survey?', 'Which goods are normally weighed by draft survey?', '哪种货物通常用水尺计重？'],
    [['Batubara curah di palka', 'Coal in bulk in the holds', '货舱内的散装煤炭'], ['CPO di tangki timbun', 'CPO in a shore tank', '岸罐中的毛棕榈油'], ['Minyak goreng dalam botol', 'Bottled cooking oil', '瓶装食用油'], ['Beberapa peti barang elektronik', 'A few crates of electronics', '几箱电子产品']],
    ['Draft survey dipakai untuk curah padat dalam jumlah besar. Cairan di tangki darat diukur dengan {sounding|sounding}.', 'A draft survey is used for large quantities of dry bulk. Liquids in shore tanks are measured by {sounding|sounding}.', '水尺计重用于大宗干散货。岸罐中的液体用{sounding|检尺}测量。']],
  [['Mengapa draft survey dilakukan dua kali?', 'Why is a draft survey done twice?', '为什么水尺计重要做两次？'],
    [['Berat muatan adalah selisih berat kapal sebelum dan sesudah kegiatan', 'The cargo weight is the difference in ship weight before and after the operation', '货重是作业前后船舶重量之差'], ['Agar hasilnya bisa dipilih yang terbesar', 'So that the larger result can be chosen', '以便选择较大的结果'], ['Yang pertama hanya untuk latihan', 'The first one is only practice', '第一次只是练习'], ['Agar kapal punya dua laporan berbeda', 'So that the ship has two different reports', '使船舶有两份不同的报告']],
    ['Berat kapal kosong dan konstanta ada di kedua survei, jadi terhapus saat dikurangkan.', 'The empty ship weight and the constant are in both surveys, so they cancel out in the subtraction.', '空船重量和常数在两次测量中都存在，相减时抵消。']],
  [['Displacement kapal adalah…', 'The displacement of a ship is…', '船舶排水量是指…'],
    [['Berat seluruh kapal beserta semua isinya', 'The weight of the whole ship with everything on board', '船舶连同船上一切的总重量'], ['Berat muatannya saja', 'The weight of the cargo only', '仅货物的重量'], ['Berat kapal kosong saja', 'The weight of the empty ship only', '仅空船的重量'], ['Volume palka', 'The volume of the holds', '货舱容积']],
    ['Displacement sama dengan berat air yang dipindahkan lambung. Muatan baru diperoleh setelah pengurangnya dikeluarkan.', 'Displacement equals the weight of the water displaced by the hull. The cargo is found only after the deductions.', '排水量等于船体排开的水的重量。减去扣除项后才得到货重。']],
  [['Lightship adalah…', 'Lightship is…', '空船重量是指…'],
    [['Berat kapal kosong tanpa muatan, ballast, air tawar, dan bahan bakar', 'The weight of the empty ship without cargo, ballast, fresh water and fuel', '不含货物、压载水、淡水和燃油的空船重量'], ['Berat muatan paling ringan', 'The weight of the lightest cargo', '最轻货物的重量'], ['Lampu di haluan kapal', 'The light at the bow of the ship', '船首的灯'], ['Berat ballast saat kapal kosong', 'The weight of ballast when the ship is empty', '空船时压载水的重量']],
    ['Angkanya tertulis di buku stabilitas kapal dan dipakai untuk menghitung konstanta.', 'The figure is in the ship stability book and is used to calculate the constant.', '该数字载于船舶稳性资料，用于计算常数。']],
  [['Kolom deadweight di tabel kapal sama dengan…', 'The deadweight column in the ship table equals…', '船舶表中的载重量（deadweight）栏等于…'],
    [['Displacement − lightship', 'Displacement − lightship', '排水量 − 空船重量'], ['Displacement + lightship', 'Displacement + lightship', '排水量 + 空船重量'], ['Berat muatan yang sebenarnya', 'The actual cargo weight', '实际货重'], ['TPC × 100', 'TPC × 100', 'TPC × 100']],
    ['Deadweight sering ditulis di sebelah displacement. Bila tertukar, hasilnya kurang sebesar berat kapal kosong.', 'Deadweight is often printed next to displacement. If they are mixed up, the result is short by the weight of the empty ship.', '载重量常与排水量并列。若看错栏，结果会少一个空船重量。']],
  [['LBP adalah jarak antara…', 'LBP is the distance between…', 'LBP 是哪两者之间的距离？'],
    [['Garis tegak depan (FP) dan garis tegak belakang (AP)', 'The forward perpendicular (FP) and the aft perpendicular (AP)', '首垂线（FP）与尾垂线（AP）'], ['Ujung haluan dan ujung buritan', 'The extreme tip of the bow and of the stern', '船首最前端与船尾最后端'], ['Sisi kiri dan sisi kanan', 'The port side and the starboard side', '左舷与右舷'], ['Dasar kapal dan geladak', 'The ship bottom and the deck', '船底与甲板']],
    ['Panjang dari ujung ke ujung disebut LOA dan angkanya lebih besar. Rumus draft survey memakai LBP.', 'The length from tip to tip is called LOA and is larger. The draft survey formulas use LBP.', '首尾两端的总长称为 LOA，数值较大。水尺计重公式使用 LBP。']],
  // --- membaca draft
  [['Tinggi satu angka draft metrik di lambung adalah…', 'The height of one metric draft figure on the hull is…', '船体上公制水尺数字的字高是…'],
    [['10 cm', '10 cm', '10 cm'], ['1 cm', '1 cm', '1 cm'], ['50 cm', '50 cm', '50 cm'], ['1 m', '1 m', '1 m']],
    ['Jarak antarangka juga 10 cm. Karena itu air yang menutup setengah angka berarti 5 cm di atas nilainya.', 'The gap between figures is also 10 cm. So water covering half a figure means 5 cm above its value.', '数字间距也是 10 cm。因此水淹没半个数字表示比其数值高 5 cm。']],
  [['Air tepat di tepi bawah angka 6, di atas tanda 7M. Draft-nya…', 'The water is exactly at the bottom edge of figure 6, above the 7M mark. The draft is…', '水面正好在 7M 标志上方数字 6 的下缘。吃水为…'],
    [['7,60 m', '7,60 m', '7,60 m'], ['7,70 m', '7,70 m', '7,70 m'], ['7,06 m', '7,06 m', '7,06 m'], ['6,70 m', '6,70 m', '6,70 m']],
    ['Nilai angka ada di tepi bawahnya. Tepi atas angka 6 berarti 7,70 m.', 'The value of a figure is at its bottom edge. The top edge of figure 6 means 7,70 m.', '数字的数值在其下缘。数字 6 的上缘表示 7,70 m。']],
  [['Air tepat di tepi atas angka 2, di atas tanda 9M. Draft-nya…', 'The water is exactly at the top edge of figure 2, above the 9M mark. The draft is…', '水面正好在 9M 标志上方数字 2 的上缘。吃水为…'],
    [['9,30 m', '9,30 m', '9,30 m'], ['9,20 m', '9,20 m', '9,20 m'], ['9,40 m', '9,40 m', '9,40 m'], ['9,02 m', '9,02 m', '9,02 m']],
    ['Tepi bawah angka 2 = 9,20 m. Tinggi angkanya 10 cm, jadi tepi atasnya 9,30 m.', 'The bottom edge of figure 2 = 9,20 m. The figure is 10 cm high, so its top edge is 9,30 m.', '数字 2 的下缘 = 9,20 m。字高 10 cm，因此上缘为 9,30 m。']],
  [['Air di sekitar angka draft berombak. Cara membacanya…', 'There are waves around the draft marks. How do you read them?', '水尺标志附近有波浪。应如何读取？'],
    [['Catat air tertinggi dan terendah beberapa kali, lalu ambil tengahnya', 'Note the highest and lowest water several times, then take the midpoint', '多次记录最高和最低水位，然后取中间值'], ['Pakai air tertinggi saja', 'Use only the highest water', '只用最高水位'], ['Pakai air terendah saja', 'Use only the lowest water', '只用最低水位'], ['Perkirakan dari anjungan', 'Estimate it from the bridge', '从驾驶台估计']],
    ['Satu ombak saja belum mewakili. Lihat cara membacanya di Panduan, topik Draft survey di kapal ({draftsurvey|draft survey}).', 'A single wave is not representative. See how to read it in the Guide, topic Draft survey on board ({draftsurvey|draft survey}).', '单个波浪不具代表性。读法见指南中的船上水尺计重主题（{draftsurvey|水尺计重}）。']],
  [['Haluan dan buritan lebih dalam di kanan, tetapi tengah lebih dalam di kiri. Artinya…', 'Bow and stern are deeper to starboard, but midship is deeper to port. This means…', '船首和船尾右舷更深，而船中左舷更深。这说明…'],
    [['Ada bacaan yang salah atau tertukar', 'A reading is wrong or swapped', '有读数错误或左右颠倒'], ['Wajar, langsung dihitung', 'It is normal, calculate straight away', '正常，直接计算'], ['Kapal terlalu berat', 'The ship is too heavy', '船舶过重'], ['Density airnya berubah', 'The water density has changed', '水密度发生变化']],
    ['Lambung kapal kaku, jadi miringnya harus ke sisi yang sama. Baca ulang sebelum menghitung ({trim|trim dan list}).', 'The hull is rigid, so it must list to the same side. Read again before calculating ({trim|trim and list}).', '船体是刚性的，必须向同一侧倾斜。计算前应重新读取（{trim|纵倾和横倾}）。']],
  [['Kapal duduk di lumpur saat air surut. Bolehkah draft-nya dibaca untuk survei?', 'The ship is sitting on mud at low tide. May its draft be read for the survey?', '退潮时船舶坐底在淤泥上。此时可以读取吃水用于计重吗？'],
    [['Tidak, tunggu sampai kapal mengapung bebas', 'No, wait until the ship floats freely', '不可以，应等船舶自由漂浮'], ['Boleh, hasilnya sama', 'Yes, the result is the same', '可以，结果相同'], ['Boleh, asal dibaca cepat', 'Yes, if it is read quickly', '可以，只要读得快'], ['Boleh, asal hanya sisi kanan', 'Yes, if only starboard is read', '可以，只要只读右舷']],
    ['Sebagian berat kapal ditahan dasar perairan, jadi draft tidak lagi menunjukkan berat kapal.', 'Part of the weight rests on the seabed, so the draft no longer shows the weight of the ship.', '部分重量由水底承托，吃水不再反映船舶重量。']],
  [['Saat draft dibaca, kegiatan di kapal sebaiknya…', 'While the draft is being read, work on the ship should…', '读取吃水时，船上作业应…'],
    [['Dihentikan: muat, bongkar, dan pompa ballast', 'Stop: loading, discharging and ballast pumping', '停止：装货、卸货和压载泵'], ['Dipercepat agar selesai bersamaan', 'Speed up to finish at the same time', '加快以便同时完成'], ['Tetap berjalan seperti biasa', 'Continue as usual', '照常进行'], ['Dipindah ke haluan saja', 'Move to the bow only', '只移到船首进行']],
    ['Berat dan letaknya harus tetap selama draft, density air, dan isi tangki diukur.', 'The weights and their positions must not change while the draft, water density and tanks are measured.', '测量吃水、水密度和舱柜期间，重量及其位置必须保持不变。']],
  // --- trim, lengkung, quarter mean
  [['Draft haluan 6,20 m dan buritan 7,00 m. Trim kapal…', 'The bow draft is 6,20 m and the stern draft 7,00 m. The trim is…', '船首吃水 6,20 m，船尾吃水 7,00 m。船舶纵倾为…'],
    [['0,80 m, buritan lebih dalam', '0,80 m, stern deeper', '0,80 m，船尾更深'], ['0,80 m, haluan lebih dalam', '0,80 m, bow deeper', '0,80 m，船首更深'], ['6,60 m, kapal rata', '6,60 m, even keel', '6,60 m，平吃水'], ['13,20 m, buritan lebih dalam', '13,20 m, stern deeper', '13,20 m，船尾更深']],
    ['{trim|Trim} = buritan − haluan = 7,00 − 6,20 = 0,80 m. Plus berarti buritan lebih dalam.', '{trim|Trim} = stern − bow = 7,00 − 6,20 = 0,80 m. Plus means the stern is deeper.', '{trim|纵倾} = 船尾 − 船首 = 7,00 − 6,20 = 0,80 m。正号表示船尾更深。']],
  [['Kapal miring ke kiri atau kanan disebut…', 'A ship leaning to port or starboard has a…', '船舶向左或向右倾斜称为…'],
    [['List', 'List', '横倾（list）'], ['Trim', 'Trim', '纵倾（trim）'], ['Hogging', 'Hogging', '中拱（hogging）'], ['Ullage', 'Ullage', '空高（ullage）']],
    ['{trim|Trim} adalah miring ke depan atau belakang, list miring ke samping.', '{trim|Trim} is a tilt forward or aft, list is a tilt sideways.', '{trim|纵倾}是前后倾斜，横倾是左右倾斜。']],
  [['Draft tengah lebih besar daripada rata-rata haluan dan buritan. Lambungnya…', 'The midship draft is larger than the mean of bow and stern. The hull is…', '船中吃水大于船首与船尾的平均值。船体处于…'],
    [['Sagging, bagian tengahnya turun', 'Sagging, the middle is lower', '中垂（sagging），中部下沉'], ['Hogging, bagian tengahnya naik', 'Hogging, the middle is higher', '中拱（hogging），中部上拱'], ['Lurus sempurna', 'Perfectly straight', '完全平直'], ['Miring ke kanan', 'Listing to starboard', '向右横倾']],
    ['Sagging sering terjadi saat muatan berat ada di palka tengah. Quarter mean memperhitungkan lengkungan ini.', 'Sagging is common when heavy cargo is in the middle holds. The quarter mean accounts for this bending.', '重货在中部货舱时常见中垂。加权平均吃水已考虑这种弯曲。']],
  [['Draft tengah lebih kecil daripada rata-rata haluan dan buritan. Ini disebut…', 'The midship draft is smaller than the mean of bow and stern. This is called…', '船中吃水小于船首与船尾的平均值。这称为…'],
    [['Hogging', 'Hogging', '中拱（hogging）'], ['Sagging', 'Sagging', '中垂（sagging）'], ['List', 'List', '横倾（list）'], ['Lightship', 'Lightship', '空船（lightship）']],
    ['Bagian tengah kapal melengkung naik, sehingga draft tengahnya berkurang.', 'The middle of the ship bends upwards, so its draft there is smaller.', '船体中部向上拱起，因此该处吃水较小。']],
  [['Mengapa quarter mean memberi bobot 6 pada draft tengah?', 'Why does the quarter mean give the midship draft a weight of 6?', '为什么加权平均吃水给船中吃水 6 倍权重？'],
    [['Untuk memperhitungkan lambung yang melengkung', 'To account for hull bending', '用于考虑船体弯曲'], ['Karena bagian tengah paling mudah dibaca', 'Because midship is the easiest to read', '因为船中最容易读取'], ['Karena palkanya enam', 'Because there are six holds', '因为有六个货舱'], ['Untuk mengoreksi density air', 'To correct for water density', '用于修正水密度']],
    ['Quarter mean = (haluan + buritan + 6 × tengah) ÷ 8. Bagian tengah kapal lebih lebar, jadi pengaruhnya lebih besar.', 'Quarter mean = (bow + stern + 6 × midship) ÷ 8. The middle of the ship is wider, so it counts more.', '加权平均吃水 =（船首 + 船尾 + 6 × 船中）÷ 8。船体中部较宽，因此影响更大。']],
  [['Angka draft haluan dicat di belakang FP. Sebelum dipakai di rumus, bacaannya…', 'The bow draft marks are painted aft of FP. Before use in the formula, the reading is…', '船首水尺标志位于 FP 之后。用于公式前，读数应…'],
    [['Dikoreksi ke FP memakai trim dan jaraknya', 'Corrected to FP using the trim and the distance', '用纵倾和距离修正到 FP'], ['Dipakai apa adanya', 'Used as it is', '直接使用'], ['Diganti dengan draft tengah', 'Replaced by the midship draft', '换成船中吃水'], ['Dikalikan density air', 'Multiplied by the water density', '乘以水密度']],
    ['Kalau kapal tidak rata, draft di tempat angka berbeda dengan draft di FP. Makin besar trim dan jaraknya, makin besar koreksinya.', 'When the ship is not level, the draft at the marks differs from the draft at FP. The larger the trim and distance, the larger the correction.', '船舶不平时，标志处吃水与 FP 处不同。纵倾和距离越大，修正越大。']],
  [['Kapan bacaan draft tidak perlu dipindahkan ke FP, tengah, dan AP?', 'When do the draft readings not need to be moved to FP, midship and AP?', '什么时候不需要把吃水读数换算到 FP、船中和 AP？'],
    [['Bila trim terbacanya nol', 'When the apparent trim is zero', '观测纵倾为零时'], ['Bila airnya tawar', 'When the water is fresh', '水为淡水时'], ['Bila kapalnya penuh', 'When the ship is full', '船舶满载时'], ['Bila LCF ada di belakang tengah kapal', 'When LCF is aft of midship', 'LCF 在船中之后时']],
    ['Koreksinya = trim × jarak ÷ jarak antar angka. Trim nol membuat koreksinya nol, berapa pun jaraknya.', 'The correction = trim × distance ÷ distance between marks. Zero trim makes it zero, whatever the distance.', '修正值 = 纵倾 × 距离 ÷ 标志间距。纵倾为零时，无论距离多少，修正值都为零。']],
  // --- tabel hidrostatik
  [['Tabel hidrostatik dibaca pada draft yang mana?', 'At which draft is the hydrostatic table read?', '应按哪个吃水查静水力表？'],
    [['Quarter mean', 'Quarter mean', '加权平均吃水'], ['Draft haluan', 'Bow draft', '船首吃水'], ['Draft terdalam', 'The deepest draft', '最深吃水'], ['Trim', 'Trim', '纵倾']],
    ['Quarter mean mewakili seluruh lambung setelah lengkungannya diperhitungkan.', 'The quarter mean represents the whole hull after bending is accounted for.', '加权平均吃水在考虑弯曲后代表整个船体。']],
  [['TPC 48 t/cm berarti…', 'A TPC of 48 t/cm means…', 'TPC 为 48 t/cm 表示…'],
    [['Perlu 48 ton untuk menurunkan kapal 1 cm', 'It takes 48 tonnes to sink the ship by 1 cm', '使船舶下沉 1 cm 需要 48 吨'], ['Kapal hanya memuat 48 ton', 'The ship carries only 48 tonnes', '船舶只能装 48 吨'], ['Kapal turun 48 cm tiap ton', 'The ship sinks 48 cm per tonne', '每吨使船下沉 48 cm'], ['Berat kapal kosong 48 ton', 'The empty ship weighs 48 tonnes', '空船重 48 吨']],
    ['TPC (tonnes per centimetre) dipakai di koreksi trim pertama, dan berguna untuk memeriksa kewajaran hasil.', 'TPC (tonnes per centimetre) is used in the first trim correction and helps check whether a result is plausible.', 'TPC（每厘米吃水吨数）用于第一纵倾修正，也可用来检查结果是否合理。']],
  [['TPC 50 t/cm dan draft terbaca 3 cm terlalu dalam. Kelebihan hitungnya sekitar…', 'TPC is 50 t/cm and the draft was read 3 cm too deep. The result is overstated by about…', 'TPC 为 50 t/cm，吃水多读了 3 cm。大约多算了…'],
    [['150 MT', '150 MT', '150 MT'], ['15 MT', '15 MT', '15 MT'], ['3 MT', '3 MT', '3 MT'], ['1.500 MT', '1.500 MT', '1.500 MT']],
    ['3 × 50 = 150 MT. Karena itu draft dibaca sampai sentimeter.', '3 × 50 = 150 MT. That is why the draft is read to the centimetre.', '3 × 50 = 150 MT。因此吃水要读到厘米。']],
  [['LCF adalah…', 'LCF is…', 'LCF 是指…'],
    [['Titik tumpu kapal saat trimnya berubah', 'The point about which the ship pivots when its trim changes', '船舶纵倾变化时的转动支点'], ['Letak lubang palka', 'The position of the hatch', '舱口的位置'], ['Berat ballast di haluan', 'The ballast weight at the bow', '船首压载水重量'], ['Panjang seluruh kapal', 'The overall length of the ship', '船舶总长']],
    ['LCF jarang tepat di tengah kapal. Karena itu displacement dari tabel perlu koreksi {trim|trim}.', 'LCF is rarely exactly at midship. That is why the displacement from the table needs a {trim|trim} correction.', 'LCF 很少正好在船中，因此表中的排水量需要做{trim|纵倾}修正。']],
  [['Sebelum memakai angka LCF dari tabel kapal, yang harus diperiksa adalah…', 'Before using the LCF figure from the ship table, you must check…', '使用船舶表中的 LCF 之前，必须检查…'],
    [['Diukur dari mana (tengah atau AP) dan arti tandanya', 'Where it is measured from (midship or AP) and what its sign means', '从何处量起（船中或 AP）以及正负号的含义'], ['Warna sampul bukunya', 'The colour of the book cover', '资料封面的颜色'], ['Jumlah palka kapal', 'The number of holds', '货舱数量'], ['Tanggal kapal tiba', 'The arrival date of the ship', '船舶到港日期']],
    ['Tanda yang terbalik membuat koreksi trim pertama ikut terbalik. Kesalahannya dua kali nilai koreksi itu.', 'A reversed sign also reverses the first trim correction. The error is twice the size of that correction.', '符号相反会使第一纵倾修正也相反，误差为该修正值的两倍。']],
  [['LBP 180 m, dan tabel menulis LCF 92 m dari AP. Letak LCF-nya…', 'LBP is 180 m and the table gives LCF as 92 m from AP. The LCF is…', 'LBP 为 180 m，表中 LCF 距 AP 92 m。LCF 位于…'],
    [['2 m di depan tengah kapal', '2 m forward of midship', '船中前 2 m'], ['2 m di belakang tengah kapal', '2 m aft of midship', '船中后 2 m'], ['92 m di depan tengah kapal', '92 m forward of midship', '船中前 92 m'], ['Tepat di tengah kapal', 'Exactly at midship', '正好在船中']],
    ['Tengah kapal ada di 180 ÷ 2 = 90 m dari AP. LCF 92 m berarti 2 m lebih ke depan, yaitu di depan tengah kapal.', 'Midship is at 180 ÷ 2 = 90 m from AP. An LCF of 92 m is 2 m further forward, so it is forward of midship.', '船中距 AP 180 ÷ 2 = 90 m。LCF 92 m 即再向前 2 m，位于船中之前。']],
  [['Untuk koreksi trim kedua, MTC dibaca pada…', 'For the second trim correction, MTC is read at…', '第二纵倾修正中，MTC 应在何处读取？'],
    [['Quarter mean + 50 cm dan quarter mean − 50 cm', 'Quarter mean + 50 cm and quarter mean − 50 cm', '加权平均吃水 + 50 cm 和 − 50 cm'], ['Draft haluan dan draft buritan', 'The bow draft and the stern draft', '船首吃水和船尾吃水'], ['Quarter mean saja', 'The quarter mean only', '仅加权平均吃水'], ['Draft kosong dan draft penuh', 'The empty draft and the loaded draft', '空载吃水和满载吃水']],
    ['Yang dipakai adalah selisih kedua MTC itu, bukan MTC-nya sendiri.', 'What is used is the difference between the two MTC values, not MTC itself.', '使用的是两个 MTC 之差，而不是 MTC 本身。']],
  [['Quarter mean 6,43 m, sedangkan tabelnya per 10 cm. Baris yang dipakai…', 'The quarter mean is 6,43 m and the table is in steps of 10 cm. The rows to use are…', '加权平均吃水 6,43 m，表按每 10 cm 编制。应使用哪几行？'],
    [['6,40 dan 6,50 m, lalu diinterpolasi', '6,40 and 6,50 m, then interpolate', '6,40 和 6,50 m，然后插值'], ['6,40 m saja', '6,40 m only', '仅 6,40 m'], ['6,50 m saja', '6,50 m only', '仅 6,50 m'], ['6,00 dan 7,00 m, lalu dirata-rata', '6,00 and 7,00 m, then average', '6,00 和 7,00 m，然后取平均']],
    ['Letaknya 0,3 bagian di atas baris 6,40. Caranya sama dengan {interpolasi|interpolasi} pada sounding.', 'It lies 0,3 of the way past the 6,40 row. The method is the same as {interpolasi|interpolation} in sounding.', '它位于 6,40 行之后 0,3 处。方法与检尺中的{interpolasi|插值}相同。']],
  // --- koreksi
  [['Trim plus dan LCF plus (di belakang tengah kapal). Koreksi trim pertama…', 'Positive trim and positive LCF (aft of midship). The first trim correction is…', '纵倾为正且 LCF 为正（在船中之后）。第一纵倾修正为…'],
    [['Plus, displacement bertambah', 'Positive, the displacement increases', '正，排水量增加'], ['Minus, displacement berkurang', 'Negative, the displacement decreases', '负，排水量减少'], ['Selalu nol', 'Always zero', '始终为零'], ['Sama dengan density air', 'Equal to the water density', '等于水密度']],
    ['Tandanya mengikuti trim × LCF. Plus dikali plus menghasilkan plus.', 'The sign follows trim × LCF. Plus times plus gives plus.', '符号取决于纵倾 × LCF。正乘正得正。']],
  [['Buritan lebih dalam dan LCF di depan tengah kapal. Koreksi trim pertama…', 'The stern is deeper and LCF is forward of midship. The first trim correction is…', '船尾更深，且 LCF 在船中之前。第一纵倾修正为…'],
    [['Minus, displacement berkurang', 'Negative, the displacement decreases', '负，排水量减少'], ['Plus, displacement bertambah', 'Positive, the displacement increases', '正，排水量增加'], ['Nol, karena buritan lebih dalam', 'Zero, because the stern is deeper', '零，因为船尾更深'], ['Tidak perlu dihitung', 'Not needed', '无需计算']],
    ['Trim plus, sedangkan LCF di depan tengah kapal bertanda minus. Hasil kalinya minus.', 'The trim is positive while an LCF forward of midship is negative. Their product is negative.', '纵倾为正，而船中之前的 LCF 为负，乘积为负。']],
  [['Koreksi trim kedua tandanya…', 'The sign of the second trim correction is…', '第二纵倾修正的符号…'],
    [['Selalu plus, karena trimnya dikuadratkan', 'Always positive, because the trim is squared', '始终为正，因为纵倾被平方'], ['Selalu minus', 'Always negative', '始终为负'], ['Mengikuti tanda LCF', 'It follows the sign of LCF', '随 LCF 的符号'], ['Minus bila haluan lebih dalam', 'Negative when the bow is deeper', '船首更深时为负']],
    ['Rumusnya trim² × 50 × selisih MTC ÷ LBP. Kuadrat tidak pernah minus.', 'The formula is trim² × 50 × MTC difference ÷ LBP. A square is never negative.', '公式为纵倾² × 50 × MTC 差值 ÷ LBP。平方不会为负。']],
  [['Kapal benar-benar rata, trimnya nol. Koreksi trim pertama dan kedua…', 'The ship is perfectly level with zero trim. The first and second trim corrections are…', '船舶完全平吃水，纵倾为零。第一和第二纵倾修正…'],
    [['Keduanya nol', 'Both zero', '都为零'], ['Hanya yang pertama nol', 'Only the first is zero', '只有第一项为零'], ['Hanya yang kedua nol', 'Only the second is zero', '只有第二项为零'], ['Keduanya paling besar', 'Both at their largest', '都达到最大']],
    ['Kedua rumus dikalikan dengan trim. Koreksi density air tetap harus dihitung.', 'Both formulas are multiplied by the trim. The water density correction must still be calculated.', '两个公式都乘以纵倾。水密度修正仍须计算。']],
  [['Tabel kapal dibuat untuk density 1,025, sedangkan air di dermaga 1,010. Displacement-nya…', 'The ship table is for density 1,025, while the water at the jetty is 1,010. The displacement…', '船舶表按密度 1,025 编制，而码头水密度为 1,010。排水量应…'],
    [['Dikalikan 1,010 ÷ 1,025, jadi lebih kecil', 'Is multiplied by 1,010 ÷ 1,025, so it becomes smaller', '乘以 1,010 ÷ 1,025，因此变小'], ['Dikalikan 1,025 ÷ 1,010, jadi lebih besar', 'Is multiplied by 1,025 ÷ 1,010, so it becomes larger', '乘以 1,025 ÷ 1,010，因此变大'], ['Tetap sama', 'Stays the same', '保持不变'], ['Dikurangi 1,010', 'Is reduced by 1,010', '减去 1,010']],
    ['Pada draft yang sama, air yang lebih ringan menahan berat yang lebih kecil.', 'At the same draft, lighter water supports a smaller weight.', '在相同吃水下，较轻的水承托的重量较小。']],
  [['Kapal yang sama berlayar dari laut ke sungai berair tawar. Draft-nya…', 'The same ship sails from the sea into a fresh water river. Its draft…', '同一艘船从海上驶入淡水河。其吃水…'],
    [['Bertambah, walau beratnya tetap', 'Increases, although the weight is unchanged', '增加，尽管重量不变'], ['Berkurang, karena airnya lebih ringan', 'Decreases, because the water is lighter', '减少，因为水更轻'], ['Tetap sama', 'Stays the same', '保持不变'], ['Bertambah karena muatannya bertambah', 'Increases because there is more cargo', '增加，因为货物增多']],
    ['Air tawar lebih ringan, jadi kapal harus terbenam lebih dalam untuk mengapungkan berat yang sama.', 'Fresh water is lighter, so the ship must sink deeper to float the same weight.', '淡水较轻，船舶须沉得更深才能浮起相同重量。']],
  [['Density air untuk draft survey diperoleh dengan…', 'The water density for a draft survey is obtained by…', '水尺计重所用的水密度通过什么获得？'],
    [['Mengukur contoh air di samping kapal dengan hidrometer', 'Measuring a water sample from alongside the ship with a hydrometer', '用密度计测量船旁水样'], ['Memakai 1,025 di semua pelabuhan', 'Using 1,025 in every port', '在所有港口都用 1,025'], ['Melihat warna airnya', 'Looking at the colour of the water', '观察水的颜色'], ['Bertanya ke pemilik muatan', 'Asking the cargo owner', '询问货主']],
    ['Air di pelabuhan sungai atau muara lebih tawar dan bisa berubah karena pasang. Ukur lagi di setiap survei.', 'Water in river or estuary ports is fresher and may change with the tide. Measure it again at every survey.', '内河或河口港口的水较淡，且会随潮汐变化。每次测量都要重新测。']],
  [['Hidrometer menunjuk 1018. Yang diisi di kolom density air adalah…', 'The hydrometer reads 1018. In the water density field you enter…', '密度计读数为 1018。水密度栏应填…'],
    [['1,018', '1,018', '1,018'], ['1018', '1018', '1018'], ['10,18', '10,18', '10,18'], ['1,18', '1,18', '1,18']],
    ['1018 kg/m³ = 1,018 t/m³. Air tawar 1,000 dan air laut sekitar 1,025.', '1018 kg/m³ = 1,018 t/m³. Fresh water is 1,000 and sea water about 1,025.', '1018 kg/m³ = 1,018 t/m³。淡水为 1,000，海水约 1,025。']],
  // --- pengurang & konstanta
  [['Yang dikurangkan dari displacement terkoreksi adalah…', 'What is deducted from the corrected displacement?', '从修正后排水量中应扣除什么？'],
    [['Ballast, air tawar, bahan bakar, dan berat lain yang bukan muatan', 'Ballast, fresh water, fuel and other weights that are not cargo', '压载水、淡水、燃油及其他非货物重量'], ['Hanya berat awak kapal', 'Only the weight of the crew', '仅船员重量'], ['Berat muatan di palka', 'The weight of the cargo in the holds', '货舱内货物的重量'], ['TPC dan MTC', 'TPC and MTC', 'TPC 和 MTC']],
    ['Isi tangki berubah selama kegiatan, jadi dicatat lagi pada survei akhir.', 'The tank contents change during the operation, so they are recorded again at the final survey.', '作业期间舱柜存量会变化，因此终次测量时须重新记录。']],
  [['Volume air ballast sudah diketahui. Beratnya dihitung dengan…', 'The ballast water volume is known. Its weight is calculated by…', '已知压载水体积。其重量如何计算？'],
    [['Mengalikan volume dengan density air ballast', 'Multiplying the volume by the ballast water density', '体积乘以压载水密度'], ['Mengalikan volume dengan TPC', 'Multiplying the volume by TPC', '体积乘以 TPC'], ['Membagi volume dengan LBP', 'Dividing the volume by LBP', '体积除以 LBP'], ['Memakai volumenya sebagai berat', 'Using the volume as the weight', '直接把体积当作重量']],
    ['Ballast bisa diisi di pelabuhan lain, jadi density-nya belum tentu sama dengan air di samping kapal.', 'The ballast may come from another port, so its density is not necessarily that of the water alongside.', '压载水可能在其他港口注入，其密度不一定与船旁水相同。']],
  [['Konstanta kapal dihitung dari…', "The ship's constant is calculated from…", '船舶常数如何计算？'],
    [['Displacement bersih kapal kosong − lightship', 'Net displacement of the empty ship − lightship', '空船净排水量 − 空船重量'], ['Muatan ÷ TPC', 'Cargo ÷ TPC', '货重 ÷ TPC'], ['LBP × trim', 'LBP × trim', 'LBP × 纵倾'], ['Lightship + bahan bakar', 'Lightship + fuel', '空船重量 + 燃油']],
    ['Isinya berat yang tidak tercatat, misalnya perlengkapan, cat, lumpur di tangki, dan sisa muatan.', 'It contains unrecorded weights such as equipment, paint, mud in the tanks and cargo residue.', '包括未记录的重量，如备品、油漆、舱内淤泥和残货。']],
  [['Konstanta hasil hitungan minus 90 MT. Sikap yang tepat…', 'The calculated constant is minus 90 MT. The right response is…', '算得常数为负 90 MT。正确的做法是…'],
    [['Periksa ulang ballast, bahan bakar, dan bacaan draft', 'Recheck the ballast, fuel and draft readings', '重新检查压载水、燃油和吃水读数'], ['Terima saja, kapalnya ringan', 'Accept it, the ship is light', '直接接受，船比较轻'], ['Hapus tanda minusnya', 'Remove the minus sign', '去掉负号'], ['Tambahkan 90 MT ke muatan', 'Add 90 MT to the cargo', '在货重上加 90 MT']],
    ['Kapal tidak mungkin lebih ringan dari lightship-nya. Konstanta minus berarti ada angka yang keliru.', 'A ship cannot be lighter than its lightship. A negative constant means a figure is wrong.', '船舶不可能比空船重量更轻。常数为负说明有数字出错。']],
  [['Konstanta kapal ini biasanya 250 MT, tetapi sekarang 900 MT. Yang patut dicurigai…', 'The constant of this ship is usually 250 MT, but now it is 900 MT. What should you suspect?', '该船常数通常为 250 MT，现在却是 900 MT。应怀疑什么？'],
    [['Masih ada muatan atau ballast yang belum dicatat', 'Cargo still on board or ballast not recorded', '船上仍有货物，或有未记录的压载水'], ['Kapalnya bertambah panjang', 'The ship has become longer', '船变长了'], ['Air laut terlalu asin', 'The sea water is too salty', '海水太咸'], ['TPC-nya terlalu kecil', 'The TPC is too small', 'TPC 太小']],
    ['Selisihnya terlalu besar untuk perlengkapan biasa. Minta tangki ballast disounding ulang dan palka diperiksa.', 'The difference is too large for ordinary stores. Have the ballast tanks sounded again and the holds checked.', '差异过大，不可能只是普通备品。应重新测量压载舱并检查货舱。']],
  // --- hasil
  [['Kapal bongkar pupuk. Berat muatannya adalah…', 'A ship discharges fertilizer. The cargo weight is…', '船舶卸化肥。货重为…'],
    [['Displacement bersih awal − akhir', 'Initial − final net displacement', '初次 − 终次净排水量'], ['Displacement bersih akhir − awal', 'Final − initial net displacement', '终次 − 初次净排水量'], ['Displacement awal + akhir', 'Initial + final displacement', '初次 + 终次排水量'], ['Displacement akhir − konstanta', 'Final displacement − constant', '终次排水量 − 常数']],
    ['Saat bongkar, kapal lebih berat di awal. Saat muat kebalikannya.', 'When discharging, the ship is heavier at the start. When loading it is the other way round.', '卸货时船舶开始时更重，装货时则相反。']],
  [['Pada kegiatan muat, sisa ballast 200 MT di survei akhir lupa dicatat. Berat muatannya…', 'During loading, 200 MT of remaining ballast was not recorded at the final survey. The cargo weight is…', '装货时，终次测量漏记了 200 MT 剩余压载水。货重…'],
    [['Terhitung 200 MT terlalu besar', 'Overstated by 200 MT', '多算了 200 MT'], ['Terhitung 200 MT terlalu kecil', 'Understated by 200 MT', '少算了 200 MT'], ['Tetap benar', 'Still correct', '仍然正确'], ['Menjadi nol', 'Becomes zero', '变为零']],
    ['Ballast yang tidak dikurangkan ikut terhitung sebagai muatan.', 'Ballast that is not deducted is counted as cargo.', '未扣除的压载水会被算作货物。']],
  [['Pada kegiatan muat, ballast di survei awal dicatat 100 MT terlalu kecil. Berat muatannya…', 'During loading, the ballast at the initial survey was recorded 100 MT too low. The cargo weight is…', '装货时，初次测量的压载水少记了 100 MT。货重…'],
    [['Terhitung 100 MT terlalu kecil', 'Understated by 100 MT', '少算了 100 MT'], ['Terhitung 100 MT terlalu besar', 'Overstated by 100 MT', '多算了 100 MT'], ['Tetap benar', 'Still correct', '仍然正确'], ['Terhitung dua kali lipat', 'Counted twice', '被计算两次']],
    ['Displacement bersih awal menjadi 100 MT terlalu besar. Karena angka itu dikurangkan, muatannya jadi terlalu kecil.', 'The initial net displacement becomes 100 MT too large. Because it is subtracted, the cargo becomes too small.', '初次净排水量多出 100 MT。计算时要减去它，因此货重偏小。']],
  [['Kapal bongkar hanya sebagian muatan. Perlukah lightship untuk menghitung muatan yang dibongkar?', 'A ship discharges only part of its cargo. Is the lightship needed to calculate the discharged cargo?', '船舶只卸下部分货物。计算卸货量需要空船重量吗？'],
    [['Tidak, cukup selisih displacement bersih awal dan akhir', 'No, the difference between initial and final net displacement is enough', '不需要，初次与终次净排水量之差即可'], ['Ya, dikurangkan dari survei akhir', 'Yes, deduct it from the final survey', '需要，从终次测量中扣除'], ['Ya, ditambahkan ke survei awal', 'Yes, add it to the initial survey', '需要，加到初次测量中'], ['Tidak, cukup draft haluan', 'No, the bow draft is enough', '不需要，只要船首吃水即可']],
    ['Lightship, konstanta, dan sisa muatan ada di kedua survei, jadi semuanya terhapus.', 'The lightship, constant and remaining cargo are in both surveys, so they all cancel out.', '空船重量、常数和剩余货物在两次测量中都存在，因此全部抵消。']],
  [['Hasil draft survey 30.120 MT, sedangkan B/L 30.000 MT. Yang dicatat petugas…', 'The draft survey gives 30.120 MT and the B/L states 30.000 MT. The officer records…', '水尺计重结果为 30.120 MT，提单为 30.000 MT。关员应记录…'],
    [['30.120 MT, lalu selisihnya disebutkan', '30.120 MT, and states the difference', '30.120 MT，并注明差额'], ['30.000 MT agar sama dengan dokumen', '30.000 MT so that it matches the document', '30.000 MT，以与单证一致'], ['30.060 MT, rata-rata keduanya', '30.060 MT, the average of the two', '30.060 MT，两者平均'], ['Tidak perlu dicatat', 'Nothing', '无需记录']],
    ['Catat hasil pengukuran apa adanya. {bl|Bill of lading} dipakai sebagai pembanding.', 'Record the measurement as it is. The {bl|bill of lading} is used for comparison.', '如实记录测量结果。{bl|提单}仅供对照。']],
  [['Ketelitian draft survey yang dikerjakan dengan baik umumnya sekitar…', 'The accuracy of a well executed draft survey is generally about…', '操作良好的水尺计重，其精度一般约为…'],
    [['0,5%', '0,5%', '0,5%'], ['0,0001%', '0,0001%', '0,0001%'], ['10%', '10%', '10%'], ['25%', '25%', '25%']],
    ['Ombak, trim besar, dan ballast yang tidak teliti memperbesar selisihnya. Karena itu hasilnya jarang tepat sama dengan timbangan.', 'Waves, a large trim and careless ballast figures increase the difference. So the result rarely matches a weighbridge exactly.', '波浪、纵倾过大和压载水测量不准都会增大差异，因此结果很少与地磅完全一致。']],
  // --- macam tabel hidrostatik dan tabel tangki kapal
  [['Tabel kapal punya kolom DIS.(A) (dengan kemudi dan baling-baling) dan DIS.(N) (lambung saja). Yang dipakai…', 'A ship table has the columns DIS.(A) (with rudder and propeller) and DIS.(N) (bare hull). Use…', '船舶表有 DIS.(A)（含舵和螺旋桨）和 DIS.(N)（仅裸船体）两栏。应使用…'],
    [['DIS.(A)', 'DIS.(A)', 'DIS.(A)'], ['DIS.(N)', 'DIS.(N)', 'DIS.(N)'], ['Rata-rata keduanya', 'The average of the two', '两者的平均值'], ['Selisih keduanya', 'The difference between the two', '两者之差']],
    ['Kapal yang mengapung selalu lengkap dengan kemudi dan baling-balingnya. Pakai {dispextreme|displacement extreme}.', 'A floating ship always has its rudder and propeller. Use the {dispextreme|extreme displacement}.', '漂浮的船总是带着舵和螺旋桨。应使用{dispextreme|总排水量}。']],
  [['Buku kapal menulis "(+) ke haluan" dan LCF +13,2 m dari tengah kapal. Di SMARTS dipilih "plus ke depan", lalu diketik…', 'The ship booklet states "(+) forward" and LCF +13,2 m from midship. In SMARTS, choose "plus forward", then type…', '船舶手册注明“(+) 向船首”，LCF 距船中 +13,2 m。在 SMARTS 中选择“向前为正”，然后输入…'],
    [['13,2', '13,2', '13,2'], ['−13,2', '−13,2', '−13,2'], ['0', '0', '0'], ['LBP ÷ 2 − 13,2', 'LBP ÷ 2 − 13,2', 'LBP ÷ 2 − 13,2']],
    ['Angka dan tandanya diketik apa adanya, karena arah plusnya sudah dipilih. SMARTS menyesuaikan rumusnya sendiri ({lcf|LCF}).', 'Type the figure and its sign as they are, because the plus direction is already chosen. SMARTS adjusts the formula itself ({lcf|LCF}).', '正方向已经选好，数值和正负号照抄即可，SMARTS 会自动调整公式（{lcf|LCF}）。']],
  [['Tabel kapal curah tidak menjelaskan tanda LCF. Isinya −6,8 di baris draft terkecil dan +1,9 di baris terdalam. Kemungkinan besar minus berarti…', 'A bulk carrier table does not explain the LCF sign. It shows −6,8 in the shallowest row and +1,9 in the deepest. Minus most likely means…', '某散货船的表未说明 LCF 符号：吃水最小一行为 −6,8，最深一行为 +1,9。负号最可能表示…'],
    [['Ke arah haluan', 'Towards the bow', '向船首'], ['Ke arah buritan', 'Towards the stern', '向船尾'], ['Ke kiri kapal', 'Towards port', '向左舷'], ['Angkanya salah cetak', 'The figure is a misprint', '数字印刷错误']],
    ['Pada kapal curah, {lcf|LCF} umumnya di depan tengah kapal saat draft dangkal dan bergeser ke belakang saat draft dalam. Tetap pastikan ke mualim I.', 'On bulk carriers the {lcf|LCF} is usually forward of midship at shallow draft and moves aft at deep draft. Still confirm it with the chief officer.', '散货船的{lcf|漂心}在浅吃水时通常位于船中之前，深吃水时向船尾移动。仍应向大副确认。']],
  [['Di tabel ada kolom LCB dan LCF yang bersebelahan. Untuk koreksi trim dipakai…', 'The table has LCB and LCF columns side by side. For the trim correction, use…', '表中 LCB 与 LCF 两栏相邻。纵倾修正应使用…'],
    [['LCF', 'LCF', 'LCF'], ['LCB', 'LCB', 'LCB'], ['Jumlah LCB dan LCF', 'The sum of LCB and LCF', 'LCB 与 LCF 之和'], ['Yang angkanya lebih besar', 'Whichever is larger', '数值较大者']],
    ['LCF adalah titik tumpu saat trim berubah. {lcb|LCB} adalah titik apung dan hanya dipakai untuk stabilitas.', 'LCF is the pivot point when the trim changes. {lcb|LCB} is the centre of buoyancy and is used only for stability.', 'LCF 是纵倾变化时的支点。{lcb|LCB} 是浮心，仅用于稳性。']],
  [['Kepala tabel hidrostatik bertuliskan "moulded draft". Sebelum membaca tabel…', 'The hydrostatic table heading says "moulded draft". Before reading the table…', '静水力表的标题写着“moulded draft”。查表前应…'],
    [['Kurangi quarter mean dengan tebal pelat dasar', 'Subtract the keel plate thickness from the quarter mean', '从加权平均吃水中减去龙骨板厚度'], ['Tambahkan tebal pelat dasar ke quarter mean', 'Add the keel plate thickness to the quarter mean', '在加权平均吃水上加龙骨板厚度'], ['Kalikan quarter mean dengan 1,025', 'Multiply the quarter mean by 1,025', '将加权平均吃水乘以 1,025'], ['Tidak ada yang perlu diubah', 'Nothing needs to change', '无需更改']],
    ['Angka draft di lambung diukur dari sisi bawah pelat dasar, sedangkan {draftmoulded|draft moulded} dari sisi atasnya.', 'The draft marks are measured from the underside of the bottom plate, while the {draftmoulded|moulded draft} is measured from its top.', '水尺标志从船底板下缘量起，而{draftmoulded|型吃水}从其上缘量起。']],
  [['Kapal punya tabel hidrostatik khusus untuk trim 1 m ke buritan, dan trim kapal tepat 1 m. Koreksi trim-nya…', 'A ship has a hydrostatic table for 1 m trim by the stern, and its trim is exactly 1 m. The trim correction is…', '某船有专用于尾倾 1 m 的静水力表，而其纵倾正好为 1 m。纵倾修正…'],
    [['Tidak ditambahkan lagi, karena sudah termasuk di tabel', 'Not added again, because it is already in the table', '不再添加，因为表中已包含'], ['Dihitung seperti biasa', 'Calculated as usual', '照常计算'], ['Dikalikan dua', 'Doubled', '加倍'], ['Hanya koreksi kedua yang dihitung', 'Only the second correction is calculated', '只计算第二修正']],
    ['Pada {tabelpertrim|tabel per trim}, displacement sudah dikoreksi. Menambah koreksi lagi berarti menghitung dua kali.', 'In a {tabelpertrim|table by trim}, the displacement is already corrected. Adding the correction again counts it twice.', '{tabelpertrim|按纵倾编制的表}中的排水量已经修正，再加修正就重复计算了。']],
  [['Kolom KMT dan KML di tabel hidrostatik dipakai untuk…', 'The KMT and KML columns in a hydrostatic table are used for…', '静水力表中的 KMT 和 KML 栏用于…'],
    [['Memeriksa stabilitas kapal, bukan draft survey', 'Checking ship stability, not the draft survey', '核对船舶稳性，而非水尺计重'], ['Koreksi trim kedua', 'The second trim correction', '第二纵倾修正'], ['Menghitung berat ballast', 'Calculating the ballast weight', '计算压载水重量'], ['Mengubah density air', 'Converting the water density', '换算水密度']],
    ['Yang dipakai draft survey adalah displacement, TPC, MTC, dan LCF. Kolom {metasentrum|KM} boleh dilewati.', 'A draft survey uses displacement, TPC, MTC and LCF. The {metasentrum|KM} columns can be skipped.', '水尺计重使用排水量、TPC、MTC 和 LCF。{metasentrum|KM} 栏可以跳过。']],
  [['Nama kapal di buku stabilitas berbeda dengan nama di lambung. Yang harus dilakukan…', 'The ship name in the stability booklet differs from the name on the hull. You should…', '稳性手册上的船名与船体上的不同。应当…'],
    [['Cocokkan nomor IMO-nya, karena kapal bisa berganti nama', 'Match the IMO number, because a ship can be renamed', '核对 IMO 编号，因为船舶可能改名'], ['Langsung menolak bukunya', 'Reject the booklet at once', '立即拒用该手册'], ['Memakai tabel kapal lain yang seukuran', 'Use the table of another ship of similar size', '使用尺寸相近的其他船的表'], ['Mengabaikannya', 'Ignore it', '不予理会']],
    ['Nomor IMO tidak berubah walau kapal berganti nama atau bendera. Bila nomornya berbeda, bukunya milik kapal lain ({stabilitas|buku stabilitas}).', 'The IMO number stays the same when a ship changes name or flag. If the number differs, the booklet belongs to another ship ({stabilitas|stability booklet}).', '船舶改名或换旗后 IMO 编号不变。若编号不同，则手册属于另一艘船（{stabilitas|稳性手册}）。']],
  [['Skala deadweight (gambar mistar di buku kapal) paling tepat dipakai untuk…', 'A deadweight scale (the drawing of scales in the ship booklet) is best used for…', '载重标尺（船舶手册中的标尺图）最适合用于…'],
    [['Memeriksa kewajaran hasil', 'Checking whether the result is plausible', '核对结果是否合理'], ['Menggantikan tabel hidrostatik', 'Replacing the hydrostatic table', '代替静水力表'], ['Mengukur density air', 'Measuring the water density', '测量水密度'], ['Membaca draft kapal', 'Reading the ship draft', '读取船舶吃水']],
    ['{skaladwt|Skala deadweight} dibaca dengan mata sehingga kurang teliti. Hitungannya memakai angka di tabel.', 'A {skaladwt|deadweight scale} is read by eye, so it is less precise. Use the table figures for the calculation.', '{skaladwt|载重标尺}靠目测读取，不够精确。计算应使用表中数字。']],
  [['Tabel tangki menulis "trim minus = ke buritan". Draft haluan 6,00 m dan buritan 8,00 m. Kolom yang dibaca…', 'A tank table states "negative trim = by the stern". The forward draft is 6,00 m and the aft draft 8,00 m. Read the column…', '液舱表注明“负纵倾 = 尾倾”。船首吃水 6,00 m，船尾 8,00 m。应读取哪一栏？'],
    [['Trim −2,00', 'Trim −2,00', 'Trim −2,00'], ['Trim +2,00', 'Trim +2,00', 'Trim +2,00'], ['Trim 0,00', 'Trim 0,00', 'Trim 0,00'], ['Trim −1,00', 'Trim −1,00', 'Trim −1,00']],
    ['Buritan 2 m lebih dalam, dan buku itu menulisnya minus. Selalu baca arti tandanya di kepala tabel ({koreksitangki|koreksi tangki}).', 'The stern is 2 m deeper, which that booklet writes as minus. Always read the meaning of the sign in the table heading ({koreksitangki|tank correction}).', '船尾深 2 m，该手册记为负。务必查看表头对符号的说明（{koreksitangki|液舱修正}）。']],
  [['Pita di tangki ballast terbaca 0. Kesimpulan yang benar…', 'The tape in a ballast tank reads 0. The correct conclusion is…', '压载舱的量油尺读数为 0。正确的结论是…'],
    [['Mungkin masih ada air yang tidak terjangkau pipa sounding', 'There may still be water the sounding pipe does not reach', '可能仍有测深管测不到的水'], ['Tangki pasti kosong', 'The tank is certainly empty', '舱内一定没有水'], ['Tangki pasti penuh', 'The tank is certainly full', '舱内一定满水'], ['Tangki tidak perlu dicatat', 'The tank need not be recorded', '该舱无需记录']],
    ['{sisaballast|Sisa ballast} bisa berkumpul jauh dari pipa. Catat volume tabel pada sounding 0 dan perhatikan trim kapalnya.', '{sisaballast|Residual ballast} can gather away from the pipe. Record the table volume at sounding 0 and note the ship trim.', '{sisaballast|残余压载水}可能积在远离测深管处。应记录表中检尺为 0 时的体积，并注意船舶纵倾。']],
  [['Tabel tangki langsung memberi volume untuk trim saat itu. Di menu Sounding, kolom Koreksi Trim / List…', 'The tank table gives the volume directly for the current trim. In the Sounding menu, the Trim / List Correction field…', '液舱表直接给出当前纵倾下的体积。检尺菜单中的纵倾/横倾修正栏…'],
    [['Dikosongkan', 'Is left blank', '留空'], ['Diisi trim kapal dalam meter', 'Takes the ship trim in metres', '填写船舶纵倾（米）'], ['Diisi volumenya', 'Takes the volume', '填写体积'], ['Diisi LCF', 'Takes the LCF', '填写 LCF']],
    ['Volumenya sudah memperhitungkan trim. Kolom itu hanya untuk tabel yang memberi koreksi tinggi dalam mm ({koreksitangki|koreksi tangki}).', 'The volume already allows for the trim. The field is only for tables that give a level correction in mm ({koreksitangki|tank correction}).', '该体积已考虑纵倾。此栏仅用于以 mm 给出高度修正的表（{koreksitangki|液舱修正}）。']],
  [['Tabel heel tangki bersatuan m³ dan menunjukkan +4,2. Angka itu…', 'The tank heel table is in m³ and shows +4,2. That figure is…', '液舱横倾表的单位为 m³，显示 +4,2。该数字应…'],
    [['Ditambahkan ke volume', 'Added to the volume', '加到体积上'], ['Ditambahkan ke sounding', 'Added to the sounding', '加到检尺读数上'], ['Ditambahkan ke draft', 'Added to the draft', '加到吃水上'], ['Dikalikan dengan volume', 'Multiplied by the volume', '与体积相乘']],
    ['Satuannya menentukan pemakaiannya: m³ untuk volume, cm atau mm untuk tinggi ({koreksitangki|koreksi tangki}).', 'The unit decides how it is used: m³ for volume, cm or mm for level ({koreksitangki|tank correction}).', '单位决定用法：m³ 用于体积，cm 或 mm 用于高度（{koreksitangki|液舱修正}）。']],
  [['Tangki bernama "No.3 W.B.T. (S)" terletak di…', 'The tank named "No.3 W.B.T. (S)" is on the…', '名为“No.3 W.B.T. (S)”的舱位于…'],
    [['Sisi kanan kapal', 'Starboard side', '右舷'], ['Sisi kiri kapal', 'Port side', '左舷'], ['Buritan kapal', 'Stern', '船尾'], ['Tengah kapal', 'Centre of the ship', '船舶中间']],
    ['S berarti starboard (kanan) dan P berarti port (kiri). W.B.T. adalah tangki air ballast ({tabeltangki|tabel tangki}).', 'S means starboard and P means port. W.B.T. is a water ballast tank ({tabeltangki|tank table}).', 'S 表示右舷，P 表示左舷。W.B.T. 是压载水舱（{tabeltangki|舱容表}）。']],
];

// ------------------------------------------------------------------ hitungan singkat (pilihan ganda, untuk Campuran)
const acak = (n) => Math.floor(Math.random() * n);
const antara = (a, b) => a + acak(b - a + 1);
const n0 = (v) => fmt(v, 0);
const pas = (v, d) => fmt(v, d, true); // tanpa nol di belakang
export const SOAL_HITUNG_DRAFT = [
  () => {
    const tpc = antara(20, 65); const cm = antara(12, 40) * 10; const j = tpc * cm;
    return [`TPC kapal ${tpc} t/cm dan draft-nya bertambah ${cm} cm setelah muat. Kira-kira berapa tambahan beratnya?`, [`${n0(j)} MT`, `${n0(j / 10)} MT`, `${n0(j * 10)} MT`, `${n0(tpc + cm)} MT`], `${tpc} × ${cm} = ${n0(j)} MT. Ini perkiraan cepat; hitungan lengkapnya memakai {draftsurvey|draft survey}.`];
  },
  () => {
    const v = antara(4, 30) * 200; const j = round(v * 1.025, 0);
    return [`Air ballast ${n0(v)} m³ dengan density 1,025 t/m³. Berapa beratnya?`, [`${n0(j)} MT`, `${n0(v / 1.025)} MT`, `${n0(v)} MT`, `${n0(j * 10)} MT`], `Berat ballast = ${n0(v)} × 1,025 = ${n0(j)} MT.`];
  },
];

// ------------------------------------------------------------------ hitungan (jawaban diketik)
/** Kapal curah rekaan: LBP, TPC, dan angka lain yang sepadan dengan ukurannya. */
const kapal = () => { const lbp = antara(1500, 2050) / 10; const tpc = round(0.00146 * lbp * lbp, 1); return { lbp, tpc }; };
const m2 = (v) => `${fmt(v, 2)} m`;
const m3 = (v) => `${fmt(v, 3)} m`;

/** Bentuknya sama dengan HITUNGAN di latihan.js. Jawabannya selalu plus, karena papan ketik HP tidak punya tanda minus. */
export const HITUNGAN_DRAFT = {
  dasar: [
    () => {
      const ki = antara(320, 1150) / 100; const ka = round(ki + antara(1, 9) / 100, 2); const j = round((ki + ka) / 2, 3);
      return { jenis: 'Rata-rata kiri dan kanan', tanya: 'Berapa draft haluan rata-ratanya? Bulatkan 3 desimal.', data: [['Haluan kiri', m2(ki)], ['Haluan kanan', m2(ka)]],
        satuan: 'm', jawab: j, des: 3, tol: 0.0006, petunjuk: 'Jumlahkan kiri dan kanan, lalu bagi 2.',
        langkah: [`${fmt(ki, 2)} + ${fmt(ka, 2)} = ${fmt(ki + ka, 2)}`, `${fmt(ki + ka, 2)} ÷ 2 = <b>${fmt(j, 3)} m</b>`] };
    },
    () => {
      const h = antara(300, 900) / 100; const b = round(h + antara(20, 240) / 100, 2); const j = round(b - h, 2);
      return { jenis: 'Trim', tanya: 'Berapa trim kapal ini?', data: [['Draft di FP', m2(h)], ['Draft di AP', m2(b)]],
        satuan: 'm', jawab: j, des: 2, tol: 0, petunjuk: 'Trim = draft di AP − draft di FP.',
        langkah: [`${fmt(b, 2)} − ${fmt(h, 2)} = <b>${fmt(j, 2)} m</b>`, 'Hasilnya plus, jadi buritan lebih dalam ({trim|trim})'] };
    },
    () => {
      const m = antara(3, 12); const d = antara(1, 4) * 2; const cm = antara(1, 9); const j = round(m + d / 10 + cm / 100, 2);
      return { jenis: 'Membaca angka draft', tanya: 'Air menutup sebagian angka itu. Berapa draft-nya?', data: [['Tanda meter di bawahnya', `${m}M`], ['Angka yang tertutup air sebagian', `${d}`], ['Air di atas tepi bawah angka', `${cm} cm`]],
        satuan: 'm', jawab: j, des: 2, tol: 0, petunjuk: 'Tepi bawah angka menunjukkan nilainya. Tambahkan tinggi air di atas tepi bawah itu.',
        langkah: [`Tepi bawah angka ${d} = ${fmt(m + d / 10, 2)} m`, `${fmt(m + d / 10, 2)} m + ${cm} cm = <b>${fmt(j, 2)} m</b>`] };
    },
    () => {
      const r = antara(420, 1050); const a = antara(6, 22); const j = r / 100;
      return { jenis: 'Air berombak', tanya: 'Berapa draft yang dicatat?', data: [['Rata-rata air tertinggi', m2((r + a) / 100)], ['Rata-rata air terendah', m2((r - a) / 100)]],
        satuan: 'm', jawab: j, des: 2, tol: 0.005, petunjuk: 'Ambil tengah antara air tertinggi dan terendah.',
        langkah: [`(${fmt((r + a) / 100, 2)} + ${fmt((r - a) / 100, 2)}) ÷ 2 = <b>${fmt(j, 2)} m</b>`] };
    },
    () => {
      const v = antara(900, 12000); const rho = [1.005, 1.012, 1.018, 1.02, 1.025][acak(5)]; const j = round(v * rho, 1);
      return { jenis: 'Berat air ballast', tanya: 'Berapa berat air ballast-nya? Bulatkan 1 desimal.', data: [['Volume air ballast', `${n0(v)} m³`], ['Density air ballast', `${fmt(rho, 3)} t/m³`]],
        satuan: 'MT', jawab: j, des: 1, tol: 0.6, petunjuk: 'Berat = volume × density',
        langkah: [`${n0(v)} × ${fmt(rho, 3)} = <b>${fmt(j, 1)} MT</b>`] };
    },
    () => {
      const { tpc } = kapal(); const cm = antara(15, 480); const j = round(tpc * cm, 0);
      return { jenis: 'Perkiraan dengan TPC', tanya: 'Kira-kira berapa ton yang dimuat? Bulatkan ke 1 MT.', data: [['Draft bertambah', `${cm} cm`], ['TPC rata-rata', `${fmt(tpc, 1)} t/cm`]],
        satuan: 'MT', jawab: j, des: 0, tol: 1, petunjuk: 'TPC adalah berat yang menurunkan kapal 1 cm.',
        langkah: [`${cm} × ${fmt(tpc, 1)} = <b>${n0(j)} MT</b>`, 'Pakai cara cepat ini untuk memeriksa kewajaran hasil {draftsurvey|draft survey}'] };
    },
    () => {
      const lbp = antara(150, 220); const dari = round(lbp / 2 - antara(5, 60) / 10, 1); const j = round(lbp / 2 - dari, 1);
      return { jenis: 'LCF dari AP', tanya: 'Berapa meter letak LCF di belakang tengah kapal?', data: [['LBP', `${lbp} m`], ['LCF dari AP', `${fmt(dari, 1)} m`]],
        satuan: 'm', jawab: j, des: 1, tol: 0.02, petunjuk: 'LCF dari tengah kapal = LBP ÷ 2 − LCF dari AP',
        langkah: [`Tengah kapal: ${lbp} ÷ 2 = ${pas(lbp / 2, 1)} m dari AP`, `${pas(lbp / 2, 1)} − ${fmt(dari, 1)} = <b>${fmt(j, 1)} m</b>`] };
    },
    () => {
      const tebal = antara(12, 26); const qm = antara(5000, 12500) / 1000; const j = round(qm - tebal / 1000, 3);
      return { jenis: 'Draft moulded', tanya: 'Tabel kapal memakai draft moulded. Pada draft berapa tabel dibaca?', data: [['Quarter mean', m3(qm)], ['Tebal pelat dasar', `${tebal} mm`]],
        satuan: 'm', jawab: j, des: 3, tol: 0.0006, petunjuk: 'Draft moulded = quarter mean − tebal pelat dasar',
        langkah: [`${tebal} mm = ${fmt(tebal / 1000, 3)} m`, `${fmt(qm, 3)} − ${fmt(tebal / 1000, 3)} = <b>${fmt(j, 3)} m</b>`] };
    },
    () => {
      const tpi = antara(60, 160); const j = round(tpi * 0.4, 1);
      return { jenis: 'TPI ke TPC', tanya: 'Tabel kapal lama memakai TPI. Berapa TPC-nya? Bulatkan 1 desimal.', data: [['TPI (long ton per inci)', `${tpi}`]],
        satuan: 't/cm', jawab: j, des: 1, tol: 0.1, petunjuk: 'TPC = TPI × 0,4',
        langkah: [`${tpi} × 0,4 = <b>${fmt(j, 1)} t/cm</b>`, '1 long ton = 1,016 MT dan 1 inci = 2,54 cm, jadi 1,016 ÷ 2,54 = 0,4 ({satuaninggris|satuan Inggris})'] };
    },
  ],
  menengah: [
    () => {
      const h = antara(400, 1000) / 100; const b = round(h + antara(5, 200) / 100, 2); const t = round((h + b) / 2 + antara(-6, 8) / 100, 2); const j = round((h + b + 6 * t) / 8, 3);
      return { jenis: 'Quarter mean', tanya: 'Berapa quarter mean-nya? Bulatkan 3 desimal.', data: [['Draft di FP', m2(h)], ['Draft di tengah kapal', m2(t)], ['Draft di AP', m2(b)]],
        satuan: 'm', jawab: j, des: 3, tol: 0.0011, petunjuk: 'Quarter mean = (FP + AP + 6 × tengah) ÷ 8',
        langkah: [`6 × ${fmt(t, 2)} = ${fmt(6 * t, 2)}`, `${fmt(h, 2)} + ${fmt(b, 2)} + ${fmt(6 * t, 2)} = ${fmt(h + b + 6 * t, 2)}`, `${fmt(h + b + 6 * t, 2)} ÷ 8 = <b>${fmt(j, 3)} m</b>`] };
    },
    () => {
      const { tpc } = kapal(); const s = antara(45, 110) / 10; const x = antara(1, 9); const d1 = round(tpc * 100 * s * 0.83, 0); const d2 = d1 + round(tpc * 10, 0); const j = round(d1 + (x / 10) * (d2 - d1), 1);
      return { jenis: 'Displacement dari tabel', tanya: 'Berapa displacement pada quarter mean itu? Bulatkan 1 desimal.', data: [['Quarter mean', m2(s + x / 100)], [`Baris tabel ${fmt(s, 2)} m`, `${n0(d1)} MT`], [`Baris tabel ${fmt(s + 0.1, 2)} m`, `${n0(d2)} MT`]],
        satuan: 'MT', jawab: j, des: 1, tol: 1, petunjuk: 'Displacement = baris pertama + (sisa cm ÷ 10) × selisih kedua baris',
        langkah: [`Sisa cm: ${fmt(s + x / 100, 2)} − ${fmt(s, 2)} = ${x} cm`, `(${x} ÷ 10) × ${n0(d2 - d1)} = ${pas((x / 10) * (d2 - d1), 1)} MT`, `${n0(d1)} + ${pas((x / 10) * (d2 - d1), 1)} = <b>${fmt(j, 1)} MT</b> ({interpolasi|interpolasi})`] };
    },
    () => {
      const { lbp, tpc } = kapal(); const trim = antara(30, 250) / 100; const lcf = antara(10, 55) / 10; const j = round((trim * lcf * tpc * 100) / lbp, 1);
      return { jenis: 'Koreksi trim pertama', tanya: 'Berapa koreksi trim pertamanya? Bulatkan 1 desimal.', data: [['Trim', m2(trim)], ['LCF dari tengah kapal (ke belakang)', `${fmt(lcf, 1)} m`], ['TPC', `${fmt(tpc, 1)} t/cm`], ['LBP', `${fmt(lbp, 1)} m`]],
        satuan: 'MT', jawab: j, des: 1, tol: 0.3, petunjuk: 'Koreksi pertama = trim × LCF × TPC × 100 ÷ LBP',
        langkah: [`${fmt(trim, 2)} × ${fmt(lcf, 1)} × ${fmt(tpc, 1)} × 100 = ${pas(trim * lcf * tpc * 100, 2)}`, `${pas(trim * lcf * tpc * 100, 2)} ÷ ${fmt(lbp, 1)} = <b>${fmt(j, 1)} MT</b>`, 'Trim dan LCF sama-sama plus, jadi koreksinya menambah displacement'] };
    },
    () => {
      const { lbp } = kapal(); const trim = antara(80, 280) / 100; const dm = antara(120, 420) / 10; const j = round((trim * trim * 50 * dm) / lbp, 1);
      return { jenis: 'Koreksi trim kedua', tanya: 'Berapa koreksi trim keduanya? Bulatkan 1 desimal.', data: [['Trim', m2(trim)], ['Selisih MTC', `${fmt(dm, 1)} t·m/cm`], ['LBP', `${fmt(lbp, 1)} m`]],
        satuan: 'MT', jawab: j, des: 1, tol: 0.1, petunjuk: 'Koreksi kedua = trim² × 50 × selisih MTC ÷ LBP',
        langkah: [`${fmt(trim, 2)} × ${fmt(trim, 2)} = ${fmt(trim * trim, 4)}`, `${fmt(trim * trim, 4)} × 50 × ${fmt(dm, 1)} ÷ ${fmt(lbp, 1)} = <b>${fmt(j, 1)} MT</b>`, 'Koreksi kedua selalu plus'] };
    },
    () => {
      const d = antara(14000, 62000); const rho = antara(1002, 1022) / 1000; const j = round((d * rho) / 1.025, 1);
      return { jenis: 'Koreksi density air', tanya: 'Berapa displacement setelah koreksi density? Bulatkan 1 desimal.', data: [['Displacement setelah koreksi trim', `${n0(d)} MT`], ['Density air di samping kapal', `${fmt(rho, 3)} t/m³`], ['Density tabel kapal', '1,025 t/m³']],
        satuan: 'MT', jawab: j, des: 1, tol: 1, petunjuk: 'Displacement × density air di samping kapal ÷ density tabel',
        langkah: [`${n0(d)} × ${fmt(rho, 3)} ÷ 1,025 = <b>${fmt(j, 1)} MT</b>`, 'Airnya lebih ringan daripada air di tabel, jadi displacement-nya berkurang'] };
    },
    () => {
      const bal = antara(150, 9000); const fw = antara(100, 350); const bb = antara(400, 1800); const da = antara(24000, 60000); const j = da - bal - fw - bb;
      return { jenis: 'Displacement bersih', tanya: 'Berapa displacement bersihnya?', data: [['Displacement setelah semua koreksi', `${n0(da)} MT`], ['Air ballast', `${n0(bal)} MT`], ['Air tawar', `${n0(fw)} MT`], ['Bahan bakar', `${n0(bb)} MT`]],
        satuan: 'MT', jawab: j, des: 0, tol: 0, petunjuk: 'Jumlahkan semua pengurang, lalu kurangkan dari displacement.',
        langkah: [`${n0(bal)} + ${n0(fw)} + ${n0(bb)} = ${n0(bal + fw + bb)} MT`, `${n0(da)} − ${n0(bal + fw + bb)} = <b>${n0(j)} MT</b>`] };
    },
    () => {
      const ls = antara(6500, 12500); const j = antara(120, 420);
      return { jenis: 'Konstanta kapal', tanya: 'Berapa konstanta kapalnya?', data: [['Displacement bersih kapal kosong', `${n0(ls + j)} MT`], ['Lightship', `${n0(ls)} MT`]],
        satuan: 'MT', jawab: j, des: 0, tol: 0, petunjuk: 'Konstanta = displacement bersih kapal kosong − lightship',
        langkah: [`${n0(ls + j)} − ${n0(ls)} = <b>${n0(j)} MT</b>`, 'Wajarnya plus, puluhan sampai beberapa ratus MT'] };
    },
    () => {
      const { lbp } = kapal(); const jH = antara(8, 25) / 10; const jB = antara(40, 80) / 10; const antar = round(lbp - jH - jB, 1); const tb = antara(80, 260) / 100; const H = antara(300, 700) / 100; const kor = (tb * jH) / antar; const j = round(H - kor, 3);
      return { jenis: 'Draft di FP', tanya: 'Angka haluan dicat di belakang FP. Berapa draft di FP? Bulatkan 3 desimal.', data: [['Draft haluan terbaca', m2(H)], ['Trim terbaca (buritan − haluan)', m2(tb)], ['Jarak angka haluan ke FP', `${fmt(jH, 1)} m`], ['Jarak antar angka haluan dan buritan', `${fmt(antar, 1)} m`]],
        satuan: 'm', jawab: j, des: 3, tol: 0.0011, petunjuk: 'Draft FP = haluan − trim terbaca × jarak haluan ÷ jarak antar angka',
        langkah: [`${fmt(tb, 2)} × ${fmt(jH, 1)} ÷ ${fmt(antar, 1)} = ${fmt(kor, 4)} m`, `${fmt(H, 2)} − ${fmt(kor, 4)} = <b>${fmt(j, 3)} m</b>`, 'Buritan lebih dalam, jadi makin ke depan draft-nya makin kecil'] };
    },
    () => {
      const wpa = antara(450, 1100) * 10; const j = round((wpa * 1.025) / 100, 1);
      return { jenis: 'TPC dari WPA', tanya: 'Tabel kapal tidak memuat TPC. Berapa perkiraan TPC-nya? Bulatkan 1 desimal.', data: [['Luas bidang air (WPA)', `${n0(wpa)} m²`], ['Density tabel kapal', '1,025 t/m³']],
        satuan: 't/cm', jawab: j, des: 1, tol: 0.1, petunjuk: 'TPC = WPA × 1,025 ÷ 100',
        langkah: [`${n0(wpa)} × 1,025 ÷ 100 = <b>${fmt(j, 1)} t/cm</b>`, 'Lapisan air setebal 1 cm bervolume WPA ÷ 100 m³ ({koefisienbentuk|WPA})'] };
    },
    () => {
      const v2 = antara(1500, 6000) / 10; const d = antara(20, 60) / 10; const v1 = round(v2 + d, 1); const x = antara(1, 9); const j = round(v1 - (x / 10) * d, 1);
      return { jenis: 'Volume tangki pada trim', tanya: 'Berapa volume tangki pada trim itu? Bulatkan 1 desimal.', data: [['Trim ke buritan', m2(1 + x / 10)], ['Kolom trim 1,00 m ke buritan', `${fmt(v1, 1)} m³`], ['Kolom trim 2,00 m ke buritan', `${fmt(v2, 1)} m³`]],
        satuan: 'm³', jawab: j, des: 1, tol: 0.1, petunjuk: 'Hitung sebanding di antara kedua kolom trim.',
        langkah: [`Selisih kolom: ${fmt(v1, 1)} − ${fmt(v2, 1)} = ${fmt(d, 1)} m³`, `${fmt(x / 10, 1)} × ${fmt(d, 1)} = ${pas((x / 10) * d, 2)} m³`, `${fmt(v1, 1)} − ${pas((x / 10) * d, 2)} = <b>${fmt(j, 1)} m³</b> ({koreksitangki|koreksi trim tangki})`] };
    },
  ],
  lanjutan: [
    () => {
      const awal = antara(7000, 12500); const mu = antara(18000, 52000); const bongkar = Math.random() < 0.5; const [a, b] = bongkar ? [awal + mu, awal] : [awal, awal + mu];
      return { jenis: 'Berat muatan', tanya: bongkar ? 'Kapal ini bongkar. Berapa berat muatannya?' : 'Kapal ini muat. Berapa berat muatannya?', data: [['Displacement bersih awal', `${n0(a)} MT`], ['Displacement bersih akhir', `${n0(b)} MT`]],
        satuan: 'MT', jawab: mu, des: 0, tol: 0, petunjuk: 'Kurangkan yang lebih ringan dari yang lebih berat.',
        langkah: [`${n0(awal + mu)} − ${n0(awal)} = <b>${n0(mu)} MT</b>`, 'Lightship dan konstanta ada di kedua survei, jadi ikut terhapus'] };
    },
    () => {
      const ls = antara(7000, 12500); const k = antara(150, 400); const mu = antara(18000, 52000);
      return { jenis: 'Muatan dari satu survei', tanya: 'Kapal hanya disurvei saat penuh. Berapa berat muatannya?', data: [['Displacement bersih', `${n0(ls + k + mu)} MT`], ['Lightship', `${n0(ls)} MT`], ['Konstanta dari survei terakhir', `${n0(k)} MT`]],
        satuan: 'MT', jawab: mu, des: 0, tol: 0, petunjuk: 'Muatan = displacement bersih − lightship − konstanta',
        langkah: [`${n0(ls + k + mu)} − ${n0(ls)} − ${n0(k)} = <b>${n0(mu)} MT</b>`, 'Ketelitiannya bergantung pada konstanta yang dipakai'] };
    },
    () => {
      const d = antara(30000, 62000); const rho = antara(1004, 1018) / 1000; const benar = (d * rho) / 1.025; const j = round(d - benar, 0);
      return { jenis: 'Density air tidak diukur', tanya: 'Petugas memakai 1,025 tanpa mengukur air. Berapa MT kelebihan displacement-nya? Bulatkan ke 1 MT.', data: [['Displacement dari tabel (density 1,025)', `${n0(d)} MT`], ['Density air sebenarnya', `${fmt(rho, 3)} t/m³`]],
        satuan: 'MT', jawab: j, des: 0, tol: 1, petunjuk: 'Hitung displacement yang benar dulu, lalu cari selisihnya.',
        langkah: [`Seharusnya: ${n0(d)} × ${fmt(rho, 3)} ÷ 1,025 = ${n0(benar)} MT`, `${n0(d)} − ${n0(benar)} = <b>${n0(j)} MT</b>`, 'Karena itu density air selalu diukur, bukan dikira-kira'] };
    },
    () => {
      const { tpc } = kapal(); const h = antara(1, 4) * 2; const j = round(((6 * h) / 8) * tpc, 1);
      return { jenis: 'Salah baca draft tengah', tanya: 'Draft tengah rata-rata terbaca terlalu dalam, sedangkan haluan dan buritan benar. Berapa MT kelebihan hitungnya? Bulatkan 1 desimal.', data: [['Kelebihan bacaan draft tengah', `${h} cm`], ['TPC', `${fmt(tpc, 1)} t/cm`]],
        satuan: 'MT', jawab: j, des: 1, tol: 0.2, petunjuk: 'Di quarter mean, draft tengah berbobot 6 dari 8. Cari dulu kelebihan quarter mean-nya.',
        langkah: [`Kelebihan quarter mean: ${h} × 6 ÷ 8 = ${pas((6 * h) / 8, 2)} cm`, `${pas((6 * h) / 8, 2)} × ${fmt(tpc, 1)} = <b>${fmt(j, 1)} MT</b>`, 'Draft tengah paling menentukan, jadi baca dengan paling teliti'] };
    },
    () => {
      const bl = antara(18000, 52000); const p = antara(5, 60) / 10000; const s = Math.max(1, round(bl * p, 0)); const h = Math.random() < 0.5 ? bl + s : bl - s; const j = round((s / bl) * 100, 2);
      return { jenis: 'Selisih dengan B/L', tanya: 'Berapa persen selisihnya terhadap B/L? Bulatkan 2 desimal.', data: [['Hasil draft survey', `${n0(h)} MT`], ['Jumlah di B/L', `${n0(bl)} MT`]],
        satuan: '%', jawab: j, des: 2, tol: 0.01, petunjuk: 'Persen = selisih ÷ jumlah di B/L × 100',
        langkah: [`Selisih: ${n0(Math.max(h, bl))} − ${n0(Math.min(h, bl))} = ${n0(s)} MT`, `${n0(s)} ÷ ${n0(bl)} × 100 = <b>${fmt(j, 2)}%</b> ({bl|bill of lading})`] };
    },
    () => {
      const cm = antara(8, 40) * 10; const x = antara(1, 9); const luas = antara(120, 260); const a0 = round(luas * (cm / 100) * 0.95, 1); const g = antara(20, 60) / 10; const b0 = round(a0 - g, 1); const naik = round(luas / 10, 1); const a1 = round(a0 + naik, 1); const b1 = round(b0 + naik, 1);
      const r0 = round((a0 + b0) / 2, 2); const r1 = round((a1 + b1) / 2, 2); const v = round(r0 + (x / 10) * (r1 - r0), 1); const j = round(v * 1.025, 1); const s0 = cm / 100; const s1 = round(s0 + 0.1, 2);
      return { jenis: 'Berat ballast dari tabel tangki', tanya: 'Berapa berat air ballast di tangki ini? Bulatkan 1 desimal.',
        data: [['Sounding', m2(s0 + x / 100)], ['Trim ke buritan', m2(1.5)], [`Baris ${fmt(s0, 2)} m, trim 1,00 m`, `${fmt(a0, 1)} m³`], [`Baris ${fmt(s0, 2)} m, trim 2,00 m`, `${fmt(b0, 1)} m³`], [`Baris ${fmt(s1, 2)} m, trim 1,00 m`, `${fmt(a1, 1)} m³`], [`Baris ${fmt(s1, 2)} m, trim 2,00 m`, `${fmt(b1, 1)} m³`], ['Density air ballast', '1,025 t/m³']],
        satuan: 'MT', jawab: j, des: 1, tol: 0.3, petunjuk: 'Hitung volume pada trim 1,50 m di kedua baris, lalu volume pada soundingnya, lalu kalikan density.',
        langkah: [`Baris ${fmt(s0, 2)} m: (${fmt(a0, 1)} + ${fmt(b0, 1)}) ÷ 2 = ${pas(r0, 2)} m³`, `Baris ${fmt(s1, 2)} m: (${fmt(a1, 1)} + ${fmt(b1, 1)}) ÷ 2 = ${pas(r1, 2)} m³`,
          `${pas(r0, 2)} + (${x} ÷ 10) × ${pas(r1 - r0, 2)} = ${fmt(v, 1)} m³`, `${fmt(v, 1)} × 1,025 = <b>${fmt(j, 1)} MT</b> ({tabeltangki|tabel tangki})`] };
    },
  ],
  kasus: [
    () => {
      const { lbp, tpc } = kapal(); const trim = antara(40, 180) / 100; const lcf = antara(10, 45) / 10; const dm = antara(140, 340) / 10; const d = antara(24000, 48000); const rho = antara(1008, 1022) / 1000; const kur = antara(900, 3200);
      const k1 = round((trim * lcf * tpc * 100) / lbp, 1); const k2 = round((trim * trim * 50 * dm) / lbp, 1); const dt = round(d + k1 + k2, 1); const da = round((dt * rho) / 1.025, 1); const j = round(da - kur, 1);
      return { jenis: 'Studi kasus draft survey', tanya: 'Hitung displacement bersihnya, dari angka tabel sampai semua pengurang. Bulatkan ke 1 MT.',
        data: [['Displacement dari tabel', `${n0(d)} MT`], ['Trim', m2(trim)], ['LCF dari tengah kapal (ke belakang)', `${fmt(lcf, 1)} m`], ['TPC', `${fmt(tpc, 1)} t/cm`], ['Selisih MTC', `${fmt(dm, 1)} t·m/cm`], ['LBP', `${fmt(lbp, 1)} m`], ['Density air di samping kapal', `${fmt(rho, 3)} t/m³`], ['Density tabel kapal', '1,025 t/m³'], ['Jumlah semua pengurang', `${n0(kur)} MT`]],
        satuan: 'MT', jawab: j, des: 1, tol: 1.5, petunjuk: 'Urutannya: koreksi trim pertama, koreksi trim kedua, koreksi density, lalu pengurang.',
        langkah: [`Koreksi pertama: ${fmt(trim, 2)} × ${fmt(lcf, 1)} × ${fmt(tpc, 1)} × 100 ÷ ${fmt(lbp, 1)} = ${fmt(k1, 1)} MT`, `Koreksi kedua: ${fmt(trim, 2)}² × 50 × ${fmt(dm, 1)} ÷ ${fmt(lbp, 1)} = ${fmt(k2, 1)} MT`,
          `${n0(d)} + ${fmt(k1, 1)} + ${fmt(k2, 1)} = ${fmt(dt, 1)} MT`, `${fmt(dt, 1)} × ${fmt(rho, 3)} ÷ 1,025 = ${fmt(da, 1)} MT`, `${fmt(da, 1)} − ${n0(kur)} = <b>${fmt(j, 1)} MT</b>`] };
    },
  ],
};

/** Teks hitungan di atas untuk latihan-bahasa.js: {0}, {1} = angka yang berubah. Rumus yang hanya berisi angka tidak perlu ditulis. */
export const KALIMAT_DRAFT = [
  ['TPC kapal {0} t/cm dan draft-nya bertambah {1} cm setelah muat. Kira-kira berapa tambahan beratnya?', 'The TPC is {0} t/cm and the draft increased by {1} cm after loading. Roughly how much weight was added?', '船舶 TPC 为 {0} t/cm，装货后吃水增加 {1} cm。大约增加了多少重量？'],
  ['{0} × {1} = {2} MT. Ini perkiraan cepat; hitungan lengkapnya memakai {draftsurvey|draft survey}.', '{0} × {1} = {2} MT. This is a quick estimate; the full calculation uses a {draftsurvey|draft survey}.', '{0} × {1} = {2} MT。这是快速估算，完整计算须用{draftsurvey|水尺计重}。'],
  ['Air ballast {0} m³ dengan density {1} t/m³. Berapa beratnya?', 'Ballast water of {0} m³ with a density of {1} t/m³. What is its weight?', '压载水 {0} m³，密度 {1} t/m³。重量是多少？'],
  ['Berat ballast = {0} × {1} = {2} MT.', 'Ballast weight = {0} × {1} = {2} MT.', '压载水重量 = {0} × {1} = {2} MT。'],
  // jenis
  ['Rata-rata kiri dan kanan', 'Average of port and starboard', '左右舷平均'],
  ['Trim', 'Trim', '纵倾'],
  ['Membaca angka draft', 'Reading the draft marks', '读取水尺标志'],
  ['Air berombak', 'Waves', '有波浪'],
  ['Berat air ballast', 'Weight of ballast water', '压载水重量'],
  ['Perkiraan dengan TPC', 'Estimate with TPC', '用 TPC 估算'],
  ['LCF dari AP', 'LCF from AP', 'LCF 距 AP'],
  ['Quarter mean', 'Quarter mean', '加权平均吃水'],
  ['Displacement dari tabel', 'Displacement from the table', '表中排水量'],
  ['Koreksi trim pertama', 'First trim correction', '第一纵倾修正'],
  ['Koreksi trim kedua', 'Second trim correction', '第二纵倾修正'],
  ['Koreksi density air', 'Water density correction', '水密度修正'],
  ['Displacement bersih', 'Net displacement', '净排水量'],
  ['Konstanta kapal', "Ship's constant", '船舶常数'],
  ['Draft di FP', 'Draft at FP', 'FP 处吃水'],
  ['Berat muatan', 'Cargo weight', '货物重量'],
  ['Muatan dari satu survei', 'Cargo from one survey', '由一次测量求货重'],
  ['Density air tidak diukur', 'Water density not measured', '未测水密度'],
  ['Salah baca draft tengah', 'Midship draft misread', '船中吃水误读'],
  ['Selisih dengan B/L', 'Difference from the B/L', '与提单的差额'],
  ['Studi kasus draft survey', 'Draft survey case study', '水尺计重案例'],
  // pertanyaan
  ['Berapa draft haluan rata-ratanya? Bulatkan 3 desimal.', 'What is the average bow draft? Round to 3 decimals.', '船首平均吃水是多少？保留 3 位小数。'],
  ['Berapa trim kapal ini?', 'What is the trim of this ship?', '该船的纵倾是多少？'],
  ['Air menutup sebagian angka itu. Berapa draft-nya?', 'The water partly covers that figure. What is the draft?', '水面淹没了该数字的一部分。吃水是多少？'],
  ['Berapa draft yang dicatat?', 'What draft do you record?', '应记录的吃水是多少？'],
  ['Berapa berat air ballast-nya? Bulatkan 1 desimal.', 'What is the weight of the ballast water? Round to 1 decimal.', '压载水重量是多少？保留 1 位小数。'],
  ['Kira-kira berapa ton yang dimuat? Bulatkan ke 1 MT.', 'Roughly how many tonnes were loaded? Round to 1 MT.', '大约装了多少吨？取整到 1 MT。'],
  ['Berapa meter letak LCF di belakang tengah kapal?', 'How many metres aft of midship is the LCF?', 'LCF 在船中之后多少米？'],
  ['Berapa quarter mean-nya? Bulatkan 3 desimal.', 'What is the quarter mean? Round to 3 decimals.', '加权平均吃水是多少？保留 3 位小数。'],
  ['Berapa displacement pada quarter mean itu? Bulatkan 1 desimal.', 'What is the displacement at that quarter mean? Round to 1 decimal.', '该加权平均吃水对应的排水量是多少？保留 1 位小数。'],
  ['Berapa koreksi trim pertamanya? Bulatkan 1 desimal.', 'What is the first trim correction? Round to 1 decimal.', '第一纵倾修正是多少？保留 1 位小数。'],
  ['Berapa koreksi trim keduanya? Bulatkan 1 desimal.', 'What is the second trim correction? Round to 1 decimal.', '第二纵倾修正是多少？保留 1 位小数。'],
  ['Berapa displacement setelah koreksi density? Bulatkan 1 desimal.', 'What is the displacement after the density correction? Round to 1 decimal.', '密度修正后的排水量是多少？保留 1 位小数。'],
  ['Berapa displacement bersihnya?', 'What is the net displacement?', '净排水量是多少？'],
  ['Berapa konstanta kapalnya?', "What is the ship's constant?", '船舶常数是多少？'],
  ['Angka haluan dicat di belakang FP. Berapa draft di FP? Bulatkan 3 desimal.', 'The bow marks are painted aft of FP. What is the draft at FP? Round to 3 decimals.', '船首标志位于 FP 之后。FP 处吃水是多少？保留 3 位小数。'],
  ['Kapal ini muat. Berapa berat muatannya?', 'This ship is loading. What is the cargo weight?', '该船装货。货重是多少？'],
  ['Kapal ini bongkar. Berapa berat muatannya?', 'This ship is discharging. What is the cargo weight?', '该船卸货。货重是多少？'],
  ['Kapal hanya disurvei saat penuh. Berapa berat muatannya?', 'The ship was surveyed only when full. What is the cargo weight?', '该船仅在满载时测量。货重是多少？'],
  ['Petugas memakai 1,025 tanpa mengukur air. Berapa MT kelebihan displacement-nya? Bulatkan ke 1 MT.', 'The officer used 1,025 without measuring the water. By how many MT is the displacement overstated? Round to 1 MT.', '关员未测水密度而直接用 1,025。排水量多算了多少 MT？取整到 1 MT。'],
  ['Draft tengah rata-rata terbaca terlalu dalam, sedangkan haluan dan buritan benar. Berapa MT kelebihan hitungnya? Bulatkan 1 desimal.', 'The average midship draft was read too deep, while bow and stern are right. By how many MT is the result overstated? Round to 1 decimal.', '船中平均吃水读数偏深，而船首和船尾正确。多算了多少 MT？保留 1 位小数。'],
  ['Berapa persen selisihnya terhadap B/L? Bulatkan 2 desimal.', 'What is the difference as a percentage of the B/L? Round to 2 decimals.', '差额占提单数量的百分之几？保留 2 位小数。'],
  ['Hitung displacement bersihnya, dari angka tabel sampai semua pengurang. Bulatkan ke 1 MT.', 'Calculate the net displacement, from the table figures to all deductions. Round to 1 MT.', '从表中数字到全部扣除项，计算净排水量。取整到 1 MT。'],
  // data
  ['Haluan kiri', 'Bow port', '船首左舷'], ['Haluan kanan', 'Bow starboard', '船首右舷'],
  ['Draft di AP', 'Draft at AP', 'AP 处吃水'], ['Draft di tengah kapal', 'Draft at midship', '船中处吃水'],
  ['Tanda meter di bawahnya', 'Metre mark below it', '其下方的米标志'],
  ['Angka yang tertutup air sebagian', 'Figure partly covered by water', '被水淹没一部分的数字'],
  ['Air di atas tepi bawah angka', 'Water above the bottom edge of the figure', '水面高出数字下缘'],
  ['Rata-rata air tertinggi', 'Average highest water', '最高水位平均'], ['Rata-rata air terendah', 'Average lowest water', '最低水位平均'],
  ['Baris tabel {0} m', 'Table row {0} m', '表行 {0} m'],
  ['Volume air ballast', 'Ballast water volume', '压载水体积'], ['Density air ballast', 'Ballast water density', '压载水密度'],
  ['Draft bertambah', 'Draft increased by', '吃水增加'], ['TPC rata-rata', 'Average TPC', '平均 TPC'],
  ['LCF dari tengah kapal (ke belakang)', 'LCF from midship (aft)', 'LCF 距船中（向后）'], ['Selisih MTC', 'MTC difference', 'MTC 差值'],
  ['Displacement setelah koreksi trim', 'Displacement after trim corrections', '纵倾修正后排水量'],
  ['Density air di samping kapal', 'Water density alongside', '船旁水密度'], ['Density tabel kapal', 'Ship table density', '船舶表列密度'],
  ['Displacement setelah semua koreksi', 'Displacement after all corrections', '全部修正后排水量'],
  ['Air ballast', 'Ballast water', '压载水'], ['Air tawar', 'Fresh water', '淡水'], ['Bahan bakar', 'Fuel', '燃油'],
  ['Displacement bersih kapal kosong', 'Net displacement of the empty ship', '空船净排水量'], ['Lightship', 'Lightship', '空船重量'],
  ['Draft haluan terbaca', 'Bow draft as read', '船首吃水读数'], ['Trim terbaca (buritan − haluan)', 'Apparent trim (stern − bow)', '观测纵倾（船尾 − 船首）'],
  ['Jarak angka haluan ke FP', 'Distance from the bow marks to FP', '船首标志至 FP 的距离'], ['Jarak antar angka haluan dan buritan', 'Distance between the bow and stern marks', '船首与船尾标志间距'],
  ['Displacement bersih awal', 'Initial net displacement', '初次净排水量'], ['Displacement bersih akhir', 'Final net displacement', '终次净排水量'],
  ['Konstanta dari survei terakhir', 'Constant from the last survey', '上次测量的常数'],
  ['Displacement dari tabel (density 1,025)', 'Displacement from the table (density 1,025)', '表中排水量（密度 1,025）'], ['Density air sebenarnya', 'Actual water density', '实际水密度'],
  ['Kelebihan bacaan draft tengah', 'Midship draft read too deep by', '船中吃水多读'],
  ['Hasil draft survey', 'Draft survey result', '水尺计重结果'], ['Jumlah di B/L', 'B/L quantity', '提单数量'], ['Jumlah semua pengurang', 'Total deductions', '扣除合计'],
  // petunjuk
  ['Jumlahkan kiri dan kanan, lalu bagi 2.', 'Add port and starboard, then divide by 2.', '左右舷相加，再除以 2。'],
  ['Trim = draft di AP − draft di FP.', 'Trim = draft at AP − draft at FP.', '纵倾 = AP 处吃水 − FP 处吃水。'],
  ['Tepi bawah angka menunjukkan nilainya. Tambahkan tinggi air di atas tepi bawah itu.', 'The bottom edge of a figure marks its value. Add the height of the water above that edge.', '数字下缘表示其数值。再加上水面高出下缘的高度。'],
  ['Ambil tengah antara air tertinggi dan terendah.', 'Take the midpoint between the highest and lowest water.', '取最高与最低水位的中间值。'],
  ['TPC adalah berat yang menurunkan kapal 1 cm.', 'TPC is the weight that sinks the ship by 1 cm.', 'TPC 是使船舶下沉 1 cm 的重量。'],
  ['LCF dari tengah kapal = LBP ÷ 2 − LCF dari AP', 'LCF from midship = LBP ÷ 2 − LCF from AP', 'LCF 距船中 = LBP ÷ 2 − LCF 距 AP'],
  ['Quarter mean = (FP + AP + 6 × tengah) ÷ 8', 'Quarter mean = (FP + AP + 6 × midship) ÷ 8', '加权平均吃水 =（FP + AP + 6 × 船中）÷ 8'],
  ['Displacement = baris pertama + (sisa cm ÷ 10) × selisih kedua baris', 'Displacement = first row + (remaining cm ÷ 10) × difference between the rows', '排水量 = 第一行 +（剩余 cm ÷ 10）× 两行之差'],
  ['Koreksi pertama = trim × LCF × TPC × 100 ÷ LBP', 'First correction = trim × LCF × TPC × 100 ÷ LBP', '第一修正 = 纵倾 × LCF × TPC × 100 ÷ LBP'],
  ['Koreksi kedua = trim² × 50 × selisih MTC ÷ LBP', 'Second correction = trim² × 50 × MTC difference ÷ LBP', '第二修正 = 纵倾² × 50 × MTC 差值 ÷ LBP'],
  ['Displacement × density air di samping kapal ÷ density tabel', 'Displacement × water density alongside ÷ table density', '排水量 × 船旁水密度 ÷ 表列密度'],
  ['Jumlahkan semua pengurang, lalu kurangkan dari displacement.', 'Add up all deductions, then subtract them from the displacement.', '将所有扣除项相加，再从排水量中减去。'],
  ['Konstanta = displacement bersih kapal kosong − lightship', 'Constant = net displacement of the empty ship − lightship', '常数 = 空船净排水量 − 空船重量'],
  ['Draft FP = haluan − trim terbaca × jarak haluan ÷ jarak antar angka', 'Draft at FP = bow − apparent trim × bow distance ÷ distance between marks', 'FP 吃水 = 船首 − 观测纵倾 × 船首距离 ÷ 标志间距'],
  ['Kurangkan yang lebih ringan dari yang lebih berat.', 'Subtract the lighter one from the heavier one.', '用较重的减去较轻的。'],
  ['Muatan = displacement bersih − lightship − konstanta', 'Cargo = net displacement − lightship − constant', '货重 = 净排水量 − 空船重量 − 常数'],
  ['Hitung displacement yang benar dulu, lalu cari selisihnya.', 'Calculate the correct displacement first, then find the difference.', '先算出正确的排水量，再求差额。'],
  ['Di quarter mean, draft tengah berbobot 6 dari 8. Cari dulu kelebihan quarter mean-nya.', 'In the quarter mean, the midship draft has a weight of 6 out of 8. First find the excess in the quarter mean.', '在加权平均吃水中，船中吃水占 8 份中的 6 份。先求加权平均吃水的多读量。'],
  ['Persen = selisih ÷ jumlah di B/L × 100', 'Percentage = difference ÷ B/L quantity × 100', '百分比 = 差额 ÷ 提单数量 × 100'],
  ['Urutannya: koreksi trim pertama, koreksi trim kedua, koreksi density, lalu pengurang.', 'The order: first trim correction, second trim correction, density correction, then the deductions.', '顺序：第一纵倾修正、第二纵倾修正、密度修正，最后是扣除项。'],
  // langkah
  ['Hasilnya plus, jadi buritan lebih dalam ({trim|trim})', 'The result is positive, so the stern is deeper ({trim|trim})', '结果为正，因此船尾更深（{trim|纵倾}）'],
  ['Tepi bawah angka {0} = {1} m', 'Bottom edge of figure {0} = {1} m', '数字 {0} 的下缘 = {1} m'],
  ['Pakai cara cepat ini untuk memeriksa kewajaran hasil {draftsurvey|draft survey}', 'Use this quick method to check whether a {draftsurvey|draft survey} result is plausible', '用此快速方法检查{draftsurvey|水尺计重}结果是否合理'],
  ['Tengah kapal: {0} ÷ 2 = {1} m dari AP', 'Midship: {0} ÷ 2 = {1} m from AP', '船中：{0} ÷ 2 = 距 AP {1} m'],
  ['Sisa cm: {0} − {1} = {2} cm', 'Remaining cm: {0} − {1} = {2} cm', '剩余 cm：{0} − {1} = {2} cm'],
  ['{0} + {1} = <b>{2} MT</b> ({interpolasi|interpolasi})', '{0} + {1} = <b>{2} MT</b> ({interpolasi|interpolation})', '{0} + {1} = <b>{2} MT</b>（{interpolasi|插值法}）'],
  ['Trim dan LCF sama-sama plus, jadi koreksinya menambah displacement', 'Trim and LCF are both positive, so the correction adds to the displacement', '纵倾和 LCF 均为正，因此修正使排水量增加'],
  ['Koreksi kedua selalu plus', 'The second correction is always positive', '第二修正始终为正'],
  ['Airnya lebih ringan daripada air di tabel, jadi displacement-nya berkurang', 'The water is lighter than the table water, so the displacement decreases', '水比表列水轻，因此排水量减少'],
  ['Wajarnya plus, puluhan sampai beberapa ratus MT', 'It should be positive, from tens to a few hundred MT', '正常应为正数，几十到几百 MT'],
  ['Buritan lebih dalam, jadi makin ke depan draft-nya makin kecil', 'The stern is deeper, so the draft gets smaller towards the bow', '船尾更深，因此越向前吃水越小'],
  ['Lightship dan konstanta ada di kedua survei, jadi ikut terhapus', 'Lightship and constant are in both surveys, so they cancel out', '空船重量和常数在两次测量中都存在，因此相互抵消'],
  ['Ketelitiannya bergantung pada konstanta yang dipakai', 'The accuracy depends on the constant used', '精度取决于所用的常数'],
  ['Seharusnya: {0} × {1} ÷ {2} = {3} MT', 'Should be: {0} × {1} ÷ {2} = {3} MT', '应为：{0} × {1} ÷ {2} = {3} MT'],
  ['Karena itu density air selalu diukur, bukan dikira-kira', 'That is why the water density is always measured, never guessed', '因此水密度必须实测，不能估计'],
  ['Kelebihan quarter mean: {0} × 6 ÷ 8 = {1} cm', 'Excess in the quarter mean: {0} × 6 ÷ 8 = {1} cm', '加权平均吃水多读：{0} × 6 ÷ 8 = {1} cm'],
  ['Draft tengah paling menentukan, jadi baca dengan paling teliti', 'The midship draft matters most, so read it with the greatest care', '船中吃水影响最大，因此应最仔细地读取'],
  ['{0} ÷ {1} × 100 = <b>{2}%</b> ({bl|bill of lading})', '{0} ÷ {1} × 100 = <b>{2}%</b> ({bl|bill of lading})', '{0} ÷ {1} × 100 = <b>{2}%</b>（{bl|提单}）'],
  ['Koreksi pertama: {0} × {1} × {2} × 100 ÷ {3} = {4} MT', 'First correction: {0} × {1} × {2} × 100 ÷ {3} = {4} MT', '第一修正：{0} × {1} × {2} × 100 ÷ {3} = {4} MT'],
  ['Koreksi kedua: {0}² × 50 × {1} ÷ {2} = {3} MT', 'Second correction: {0}² × 50 × {1} ÷ {2} = {3} MT', '第二修正：{0}² × 50 × {1} ÷ {2} = {3} MT'],
  // macam tabel dan tangki kapal
  ['Draft moulded', 'Moulded draft', '型吃水'],
  ['Tabel kapal memakai draft moulded. Pada draft berapa tabel dibaca?', 'The ship table uses moulded draft. At what draft is the table read?', '船舶表使用型吃水。应按多少吃水查表？'],
  ['Tebal pelat dasar', 'Keel plate thickness', '龙骨板厚度'],
  ['Draft moulded = quarter mean − tebal pelat dasar', 'Moulded draft = quarter mean − keel plate thickness', '型吃水 = 加权平均吃水 − 龙骨板厚度'],
  ['TPI ke TPC', 'TPI to TPC', 'TPI 换算 TPC'],
  ['Tabel kapal lama memakai TPI. Berapa TPC-nya? Bulatkan 1 desimal.', 'An older ship table uses TPI. What is the TPC? Round to 1 decimal.', '旧船的表使用 TPI。TPC 是多少？保留 1 位小数。'],
  ['TPI (long ton per inci)', 'TPI (long tons per inch)', 'TPI（长吨/英寸）'],
  ['1 long ton = 1,016 MT dan 1 inci = 2,54 cm, jadi 1,016 ÷ 2,54 = 0,4 ({satuaninggris|satuan Inggris})', '1 long ton = 1,016 MT and 1 inch = 2,54 cm, so 1,016 ÷ 2,54 = 0,4 ({satuaninggris|imperial units})', '1 长吨 = 1,016 MT，1 英寸 = 2,54 cm，因此 1,016 ÷ 2,54 = 0,4（{satuaninggris|英制单位}）'],
  ['TPC dari WPA', 'TPC from WPA', '由 WPA 求 TPC'],
  ['Tabel kapal tidak memuat TPC. Berapa perkiraan TPC-nya? Bulatkan 1 desimal.', 'The ship table has no TPC. What is the approximate TPC? Round to 1 decimal.', '船舶表中没有 TPC。TPC 约为多少？保留 1 位小数。'],
  ['Luas bidang air (WPA)', 'Waterplane area (WPA)', '水线面面积（WPA）'],
  ['Lapisan air setebal 1 cm bervolume WPA ÷ 100 m³ ({koefisienbentuk|WPA})', 'A layer of water 1 cm thick has a volume of WPA ÷ 100 m³ ({koefisienbentuk|WPA})', '厚 1 cm 的水层体积为 WPA ÷ 100 m³（{koefisienbentuk|WPA}）'],
  ['Volume tangki pada trim', 'Tank volume at a trim', '某纵倾下的舱容'],
  ['Berapa volume tangki pada trim itu? Bulatkan 1 desimal.', 'What is the tank volume at that trim? Round to 1 decimal.', '该纵倾下的舱容是多少？保留 1 位小数。'],
  ['Trim ke buritan', 'Trim by the stern', '尾倾'],
  ['Kolom trim 1,00 m ke buritan', 'Column for 1,00 m trim by the stern', '尾倾 1,00 m 栏'],
  ['Kolom trim 2,00 m ke buritan', 'Column for 2,00 m trim by the stern', '尾倾 2,00 m 栏'],
  ['Hitung sebanding di antara kedua kolom trim.', 'Work it out proportionally between the two trim columns.', '在两个纵倾栏之间按比例计算。'],
  ['Selisih kolom: {0} − {1} = {2} m³', 'Column difference: {0} − {1} = {2} m³', '两栏之差：{0} − {1} = {2} m³'],
  ['{0} − {1} = <b>{2} m³</b> ({koreksitangki|koreksi trim tangki})', '{0} − {1} = <b>{2} m³</b> ({koreksitangki|tank trim correction})', '{0} − {1} = <b>{2} m³</b>（{koreksitangki|液舱纵倾修正}）'],
  ['Berat ballast dari tabel tangki', 'Ballast weight from a tank table', '由舱容表求压载水重量'],
  ['Berapa berat air ballast di tangki ini? Bulatkan 1 desimal.', 'What is the weight of the ballast water in this tank? Round to 1 decimal.', '该舱压载水的重量是多少？保留 1 位小数。'],
  ['Sounding', 'Sounding', '检尺'],
  ['Baris {0} m, trim {1} m', 'Row {0} m, trim {1} m', '{0} m 行，纵倾 {1} m'],
  ['Density air ballast', 'Ballast water density', '压载水密度'],
  ['Hitung volume pada trim 1,50 m di kedua baris, lalu volume pada soundingnya, lalu kalikan density.', 'Work out the volume at 1,50 m trim in both rows, then the volume at the sounding, then multiply by the density.', '先在两行中求纵倾 1,50 m 时的体积，再求该检尺读数的体积，然后乘以密度。'],
  ['Baris {0} m: ({1} + {2}) ÷ 2 = {3} m³', 'Row {0} m: ({1} + {2}) ÷ 2 = {3} m³', '{0} m 行：({1} + {2}) ÷ 2 = {3} m³'],
  ['{0} × {1} = <b>{2} MT</b> ({tabeltangki|tabel tangki})', '{0} × {1} = <b>{2} MT</b> ({tabeltangki|tank table})', '{0} × {1} = <b>{2} MT</b>（{tabeltangki|舱容表}）'],
];
