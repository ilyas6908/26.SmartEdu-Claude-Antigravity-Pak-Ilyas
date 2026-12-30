/**
 * Bank Modul Ajar & ATP Deep Learning Lintas Mapel (Fase D: Kelas VII, VIII, IX)
 * Terintegrasi dengan Pustaka BIN Deep Learning berdasarkan BSKAP No. 046/H/KR/2025 & KKA 127/P/2025.
 */
(function (global) {
  'use strict';

  var DIM8 = [
    'Keimanan & Ketakwaan',
    'Kewargaan',
    'Penalaran Kritis',
    'Kreativitas',
    'Kolaborasi',
    'Kemandirian',
    'Kesehatan',
    'Komunikasi'
  ];

  function makeAtpDoc(spec) {
    return {
      kodeDokumen: spec.kode,
      mapel: spec.mapel,
      kelas: spec.kelas || 'VII',
      jenisDokumen: 'ATP',
      bab: 'Perangkat Kurikulum Fase D',
      judul: 'ATP Deep Learning ' + spec.mapel + ' — Kelas ' + (spec.kelas || 'VII–IX'),
      fase: 'Fase D',
      semester: 'I & II (Ganjil & Genap)',
      alokasiWaktu: spec.jp || 'Sesuai Struktur Kurikulum',
      dimensiProfil: DIM8,
      tujuanPembelajaran: spec.atpRows.map(function (r) { return r[1]; }),
      ringkasan: spec.ringkasan,
      sumberAsli: 'Standar BSKAP 046/H/KR/2025 • ' + spec.mapel,
      tanggalDiperbarui: '2026-12-25 12:00:00',
      blocks: [
        { type: 'heading', text: 'ALUR TUJUAN PEMBELAJARAN (ATP) DEEP LEARNING' },
        { type: 'paragraph', text: 'Mata Pelajaran: ' + spec.mapel + ' • Fase D (SMP/MTs)' },
        { type: 'paragraph', text: 'Regulasi Acuan: ' + (spec.regulasi || 'Kep. BSKAP No. 046/H/KR/2025') },
        { type: 'heading', text: 'CAPAIAN PEMBELAJARAN FASE D' },
        { type: 'paragraph', text: spec.cpSummary },
        { type: 'heading', text: 'MATRIKS ALUR TUJUAN PEMBELAJARAN' },
        {
          type: 'table',
          cols: 4,
          rows: [
            [{ t: 'Bab / Lingkup', h: true }, { t: 'Alur Tujuan Pembelajaran (Deep Learning)', h: true }, { t: 'Materi Inti & Konteks Nyata', h: true }, { t: 'JP', h: true }]
          ].concat(spec.atpRows)
        }
      ]
    };
  }

  function makeModulDoc(spec) {
    return {
      kodeDokumen: spec.kode,
      mapel: spec.mapel,
      kelas: spec.kelas,
      jenisDokumen: 'Modul Ajar',
      bab: spec.bab,
      judul: 'Modul Ajar Deep Learning — ' + spec.bab + ' (' + spec.mapel + ' K-' + spec.kelas + ')',
      fase: 'Fase D',
      semester: spec.semester || 'I (Ganjil)',
      alokasiWaktu: spec.jp || '12 JP (6 Pertemuan)',
      dimensiProfil: spec.dimensi || ['Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian'],
      tujuanPembelajaran: spec.tps,
      ringkasan: spec.ringkasan,
      sumberAsli: 'Kurikulum Merdeka Deep Learning • ' + spec.mapel,
      tanggalDiperbarui: '2026-12-25 12:00:00',
      blocks: [
        { type: 'heading', text: 'A. IDENTIFIKASI & KESELARASAN DEEP LEARNING' },
        { type: 'paragraph', text: 'Mata Pelajaran: ' + spec.mapel + ' | Kelas ' + spec.kelas + ' (Fase D) | Alokasi: ' + (spec.jp || '12 JP') },
        { type: 'paragraph', text: 'Pemahaman Bermakna: ' + spec.bermakna },
        { type: 'paragraph', text: 'Pertanyaan Pemantik: ' + spec.pemantik },
        { type: 'heading', text: 'B. TUJUAN PEMBELAJARAN' },
      ].concat(
        spec.tps.map(function (tp) { return { type: 'listItem', text: tp }; }),
        [
          { type: 'heading', text: 'C. SKENARIO PEMBELAJARAN MENDALAM (MEMAHAMI · MENGAPLIKASI · MEREFLEKSI)' },
          {
            type: 'table',
            cols: 3,
            rows: [
              [{ t: 'Tahap & Prinsip', h: true }, { t: 'Aktivitas Guru & Peserta Didik (Berkesadaran, Bermakna, Menggembirakan)', h: true }, { t: 'Asesmen & Umpan Balik', h: true }],
              ['1. Kegiatan Awal & Pemantik (15 mnt)', spec.awal, 'Asesmen diagnostik kesiapan belajar & apersepsi visual.'],
              ['2. Memahami (Deep Understanding)', spec.memahami, 'Observasi pemahaman konsep inti, tanya jawab & catatan konsep.'],
              ['3. Mengaplikasi (Deep Application)', spec.mengaplikasi, 'Penilaian unjuk kerja LKPD kolaboratif & rubrik produk/proyek.'],
              ['4. Merefleksi & Penutup (Metakognisi)', spec.merefleksi, 'Jurnal refleksi pribadi, peer feedback & rencana tindak lanjut.']
            ]
          },
          { type: 'heading', text: 'D. LEMBAR KERJA PESERTA DIDIK (LKPD) KONTEKSTUAL' },
          { type: 'listItem', text: 'Orientasi Kasus Nyata: ' + spec.lkpdKasus },
          { type: 'listItem', text: 'Investigasi & Pemecahan Masalah: ' + spec.lkpdTugas },
          { type: 'listItem', text: 'Presentasi & Refleksi 7 Kebiasaan Anak Indonesia Hebat: ' + spec.lkpdRefleksi },
          { type: 'heading', text: 'E. RUBRIK KKTP (4 LEVEL CAPAIAN)' },
          {
            type: 'table',
            cols: 4,
            rows: [
              [{ t: 'Baru Berkembang (0-59)', h: true }, { t: 'Layak (60-74)', h: true }, { t: 'Cakap (75-89)', h: true }, { t: 'Mahir (90-100)', h: true }],
              [spec.kktp[0], spec.kktp[1], spec.kktp[2], spec.kktp[3]]
            ]
          }
        ]
      )
    };
  }

  global.CROSS_MAPEL_DL_SEED = [
    // ==================== MATEMATIKA (MTK) ====================
    makeAtpDoc({
      kode: 'MTK-202612-001', mapel: 'Matematika', kelas: 'VII', jp: '144 JP / Tahun',
      ringkasan: 'ATP Matematika Fase D berbasis penalaran kuantitatif, pemodelan masalah nyata & literasi numerasi.',
      cpSummary: 'Murid mampu mengoperasikan bilangan rasional, memahami rasio/proporsi, menyelesaikan persamaan linier, menggunakan teorema Pythagoras, transformasi geometri, serta menganalisis data statistik dan peluang sederhana.',
      atpRows: [
        ['Kelas VII • Bilangan Bulat & Rasional', 'Membandingkan dan menyelesaikan masalah kontekstual operasi bilangan bulat serta pecahan/desimal.', 'Ekonomi rumah tangga, suhu, pecahan campuran & diskon', '36 JP'],
        ['Kelas VII • Rasio, Proporsi & Aljabar Dasar', 'Memodelkan perbandingan senilai/berbalik nilai dan menyederhanakan bentuk aljabar.', 'Skala peta, resep masakan, tarif transportasi', '36 JP'],
        ['Kelas VIII • PLSV, Relasi Fungsi & Pythagoras', 'Menyelesaikan persamaan garis lurus serta menerapkan Teorema Pythagoras dalam pengukuran.', 'Kemiringan atap, lintasan terpendek, fungsi biaya', '36 JP'],
        ['Kelas IX • Bangun Ruang, Transformasi & Peluang', 'Menghitung volume bangun ruang sisi lengkung, transformasi koordinat, serta peluang empiris-teoretis.', 'Desain kemasan, refleksi/rotasi motif batik, prediksi peluang', '36 JP']
      ]
    }),
    makeModulDoc({
      kode: 'MTK-202612-002', mapel: 'Matematika', kelas: 'VII', bab: 'Rasio, Proporsi & Literasi Finansial',
      ringkasan: 'Memodelkan perbandingan senilai dan berbalik nilai melalui studi belanja hemat dan denah sekolah.',
      tps: [
        'Menjelaskan konsep rasio dan proporsi dalam situasi kehidupan sehari-hari.',
        'Membedakan perbandingan senilai dan berbalik nilai secara tepat.',
        'Menyelesaikan masalah optimasi belanja dan skala denah secara kritis dan kolaboratif.'
      ],
      bermakna: 'Pemahaman rasio membantu peserta didik mengambil keputusan finansial dan perencanaan yang proporsional dalam hidup nyata.',
      pemantik: 'Bagaimana cara mengetahui paket belanja mana yang paling hemat ketika isi kemasan dan harganya berbeda?',
      awal: 'Siswa mengamati dua poster promo produk berbeda ukuran, melakukan tebak cepat nilai satuan.',
      memahami: 'Eksplorasi tabel rasio, identifikasi konstanta perbandingan (k = y/x dan x·y = k) melalui visualisasi grafik sederhana.',
      mengaplikasi: 'Proyek mini Kelompok: merancang denah taman kelas berskala serta membandingkan 3 penawaran paket kantin sekolah.',
      merefleksi: 'Siswa mempresentasikan alasan matematis pilihan terhemat dan menuliskan kesadaran kebiasaan hidup hemat.',
      lkpdKasus: 'Kantin sekolah membeli bahan minuman dalam 3 ukuran kemasan berbeda untuk acara pentas seni.',
      lkpdTugas: 'Hitung harga per mililiter tiap kemasan, buat grafik proporsi, lalu tentukan kombinasi paling efisien untuk 180 siswa.',
      lkpdRefleksi: 'Tuliskan satu keputusan sehari-hari di rumah yang akan kamu hitung dengan prinsip rasio.',
      kktp: ['Masih keliru menyusun perbandingan senilai.', 'Mampu menghitung rasio dasar dengan bantuan guru.', 'Tepat membedakan senilai/berbalik nilai & menyelesaikan studi kasus.', 'Mampu memodelkan solusi optimal multi-variabel beserta pembuktiannya.']
    }),
    makeModulDoc({
      kode: 'MTK-202612-003', mapel: 'Matematika', kelas: 'VIII', bab: 'Teorema Pythagoras & Persamaan Garis',
      semester: 'I (Ganjil)', ringkasan: 'Menemukan bukti visual Teorema Pythagoras dan menerapkannya pada bidang koordinat.',
      tps: [
        'Membuktikan Teorema Pythagoras melalui eksplorasi luas persegi pada segitiga siku-siku.',
        'Menghitung jarak antara dua titik pada sistem koordinat Kartesius.'
      ],
      bermakna: 'Hubungan panjang sisi segitiga siku-siku menjadi fondasi rekayasa bangunan, navigasi, dan pengukuran jarak.',
      pemantik: 'Mengapa tukang bangunan sering menggunakan ukuran 3-4-5 saat membuat sudut siku ruangan?',
      awal: 'Demonstrasi tali 12 simpul (3-4-5) untuk membentuk sudut 90 derajat di ruang kelas.',
      memahami: 'Eksplorasi persegi satuan grid kertas berpetak untuk menyusun relasi a^2 + b^2 = c^2.',
      mengaplikasi: 'Pengukuran tinggi tiang bendera atau kemiringan tangga akses ramah disabilitas menggunakan klinometer sederhana.',
      merefleksi: 'Verifikasi ketelitian hasil ukur lapangan terhadap teori dan diskusi sumber galat pengukuran.',
      lkpdKasus: 'Sekolah ingin membangun ramp akses kursi roda setinggi 60 cm dengan sudut kemiringan aman.',
      lkpdTugas: 'Tentukan panjang alas minimal dan panjang papan ramp menggunakan Teorema Pythagoras pada skala denah.',
      lkpdRefleksi: 'Apa manfaat menguji rumus secara langsung pada kebutuhan inklusif lingkungan sekolah?',
      kktp: ['Belum tepat mengidentifikasi sisi miring.', 'Mampu menggunakan rumus dasar untuk angka Tripel Pythagoras.', 'Akurat menghitung sisi miring/siku termasuk bilangan akar & aplikasi koordinat.', 'Mahir menggeneralisasi dan memvalidasi solusi desain ramp nyata.']
    }),
    makeModulDoc({
      kode: 'MTK-202612-004', mapel: 'Matematika', kelas: 'IX', bab: 'Statistika & Peluang Berbasis Data Sekolah',
      semester: 'II (Genap)', ringkasan: 'Menganalisis pemusatan, penyebaran data dan peluang empiris dari data survei kelas.',
      tps: [
        'Menginterpretasi mean, median, modus, dan kuartil dari sekumpulan data nyata.',
        'Membandingkan peluang empiris dan peluang teoretis suatu kejadian.'
      ],
      bermakna: 'Data yang diolah secara kritis mencegah salah tafsir informasi dan mendukung keputusan berbasis bukti.',
      pemantik: 'Jika nilai rata-rata kelas 80 tetapi setengah siswa remedi, ukuran pemusatan apa yang lebih jujur?',
      awal: 'Simulasi cepat survei waktu baca/hobi kelas dan diskusi kapan rata-rata bisa menipu akibat pencilan (outlier).',
      memahami: 'Menganalisis pengaruh data ekstrem terhadap mean vs median serta diagram kotak-garis sederhana.',
      mengaplikasi: 'Kelompok mengumpulkan data 7 Kebiasaan kelas, menyajikan grafik, dan menghitung peluang empiris pencapaian target.',
      merefleksi: 'Menyusun rekomendasi berbasis data kelas dan mengevaluasi bias pengambilan sampel.',
      lkpdKasus: 'OSIS ingin menentukan jenis ekstrakurikuler baru dengan menganalisis data survei 40 siswa.',
      lkpdTugas: 'Sajikan tabel frekuensi, hitung mean/median/modus durasi minat, dan estimasi peluang partisipasi.',
      lkpdRefleksi: 'Mengapa kejujuran menyajikan grafik dan skala sumbu penting dalam laporan publik?',
      kktp: ['Baru memahami penghitungan modus sederhana.', 'Dapat menghitung mean & median namun belum menafsirkan outlier.', 'Mampu memilih ukuran pemusatan tepat & membandingkan peluang empiris-teoretis.', 'Kritis mendeteksi bias data dan menyusun rekomendasi strategis akurat.']
    }),

    // ==================== ILMU PENGETAHUAN ALAM (IPA) ====================
    makeAtpDoc({
      kode: 'IPA-202612-001', mapel: 'IPA', kelas: 'VII', jp: '144 JP / Tahun',
      ringkasan: 'ATP IPA Fase D dengan metode inkuiri ilmiah, eksperimen kontekstual & kesadaran ekosistem.',
      cpSummary: 'Murid mampu melakukan pengukuran ilmiah, menganalisis sifat zat dan perubahan wujud/kalor, sistem organisasi kehidupan & interaksi ekosistem, usaha/energi, getaran/gelombang, hingga kelistrikan dan bioteknologi.',
      atpRows: [
        ['Kelas VII • Hakikat Sains, Zat & Kalor', 'Merancang pengukuran besaran pokok, menganalisis wujud zat, kalor dan pemuaian.', 'Termometer sederhana, perubahan wujud & efisiensi energi', '36 JP'],
        ['Kelas VII • Klasifikasi & Ekosistem', 'Menggunakan kunci dikotomi dan menganalisis jaring makanan serta dampak pencemaran.', 'Keanekaragaman hayati sekolah & aksi bebas plastik', '36 JP'],
        ['Kelas VIII • Sel, Sistem Organ & Pesawat Sederhana', 'Mengamati struktur sel, menganalisis pencernaan/pernapasan dan prinsip pengungkit/katrol.', 'Gizi seimbang, bahaya rokok & alat kerja ringan', '36 JP'],
        ['Kelas IX • Listrik, Magnet & Bioteknologi', 'Merangkai arus searah, menganalisis tagihan listrik & produk bioteknologi konvensional.', 'Rangkaian seri/paralel hemat energi & fermentasi pangan', '36 JP']
      ]
    }),
    makeModulDoc({
      kode: 'IPA-202612-002', mapel: 'IPA', kelas: 'VII', bab: 'Sifat Zat, Kalor & Konservasi Energi',
      ringkasan: 'Menyelidiki perpindahan kalor (konduksi, konveksi, radiasi) dalam perancangan wadah isolator panas.',
      tps: [
        'Menyelidiki pengaruh kalor terhadap perubahan suhu dan wujud benda melalui eksperimen.',
        'Merancang prototipe wadah penyimpan suhu sederhana dengan bahan ramah lingkungan.'
      ],
      bermakna: 'Prinsip perpindahan kalor memungkinkan kita menghemat energi rumah tangga dan menjaga ketahanan pangan.',
      pemantik: 'Mengapa pegangan panci dibuat dari kayu atau plastik, sementara alasnya memakai logam?',
      awal: 'Demonstrasi mentega pada sendok logam vs sendok kayu yang dicelupkan ke air hangat.',
      memahami: 'Eksplorasi perbedaan konduksi, konveksi, dan radiasi serta kurva pemanasan es menjadi air.',
      mengaplikasi: 'Tantangan STEM: kelompok merancang kotak isolator termos mini dari bahan bekas dan mencatat penurunan suhu tiap 3 menit.',
      merefleksi: 'Menganalisis grafik suhu antar kelompok dan menuliskan perbaikan desain isolator.',
      lkpdKasus: 'Pengantaran bekal hangat sekolah perlu tetap bertahan di atas 50°C selama 20 menit.',
      lkpdTugas: 'Uji dua kombinasi bahan isolator, catat tabel waktu-suhu, dan hitung laju pendinginan rata-rata.',
      lkpdRefleksi: 'Kebiasaan hemat energi apa yang bisa diterapkan di rumah setelah memahami kalor?',
      kktp: ['Menyebut contoh benda panas/dingin secara deskriptif.', 'Membedakan konduksi, konveksi, dan radiasi.', 'Mampu melakukan eksperimen terkontrol & membaca grafik suhu.', 'Merancang solusi isolator efektif berdasar bukti eksperimen.']
    }),
    makeModulDoc({
      kode: 'IPA-202612-003', mapel: 'IPA', kelas: 'VIII', bab: 'Sistem Pencernaan & Pola Hidup Sehat',
      semester: 'I (Ganjil)', ringkasan: 'Menganalisis proses mekanis-kimiawi pencernaan serta merancang menu gizi seimbang remaja.',
      tps: [
        'Mengidentifikasi organ pencernaan beserta enzim dan fungsinya.',
        'Menilai komposisi label nutrisi makanan kemasan untuk menjaga kesehatan remaja.'
      ],
      bermakna: 'Memahami kerja sistem pencernaan membangun kesadaran memilih asupan bergizi seimbang.',
      pemantik: 'Mengapa nasi terasa sedikit manis jika dikunyah lebih lama tanpa gula?',
      awal: 'Uji sederhana kandungan amilum pada makanan di sekolah dan inspeksi label nutrisi jajanan.',
      memahami: 'Memetakan alur pencernaan mekanis dan kimiawi (amilase, pepsin, tripsin, lipase) beserta gangguan lambung/usus.',
      mengaplikasi: 'Audit gizi "Isi Piringku" harian: kelompok menyusun rencana bekal sehat remaja SMP berbiaya terjangkau.',
      merefleksi: 'Refleksi kebiasaan makan pagi dan konsumsi gula berlebih dengan komitmen 7 Kebiasaan.',
      lkpdKasus: 'Banyak siswa melewatkan sarapan dan memilih minuman tinggi gula kemasan di pagi hari.',
      lkpdTugas: 'Bandingkan tabel informasi nilai gizi 3 produk kemasan dan susun substitusi menu Isi Piringku.',
      lkpdRefleksi: 'Bagaimana langkah nyata menjaga organ pencernaan tetap sehat selama masa pertumbuhan?',
      kktp: ['Mengenali urutan organ pencernaan dasar.', 'Menjelaskan peran enzim utama secara lisan/tertulis.', 'Menganalisis label gizi dan mengaitkan pola makan dengan gangguan kesehatan.', 'Menyusun rekomendasi diet sehat remaja beserta argumentasi fisiologisnya.']
    }),
    makeModulDoc({
      kode: 'IPA-202612-004', mapel: 'IPA', kelas: 'IX', bab: 'Kelistrikan & Bioteknologi Pangan Lokal',
      semester: 'II (Genap)', ringkasan: 'Menghitung daya listrik rumah tangga hemat energi serta praktik bioteknologi fermentasi sehat.',
      tps: [
        'Menganalisis rangkaian seri-paralel serta menghitung konsumsi energi kWh dan biaya listrik.',
        'Menerapkan prinsip bioteknologi konvensional dengan prosedur higienis terukur.'
      ],
      bermakna: 'Penguasaan listrik dan bioteknologi memberdayakan murid berinovasi produk lokal aman dan hemat biaya.',
      pemantik: 'Mengapa lampu ruang kelas tetap menyala saat satu lampu lain mati, dan berapa tarif listrik per bulannya?',
      awal: 'Membaca spesifikasi Watt pada lampu LED vs pijar dan sampel produk fermentasi lokal.',
      memahami: 'Hukum Ohm, perbandingan hambatan seri-paralel, rumus E = P × t, serta peran mikroorganisme fermentasi.',
      mengaplikasi: 'Kelompok melakukan audit listrik mini kelas (menghitung kWh bulanan) dan rencana uji fermentasi tempe/tapai higienis.',
      merefleksi: 'Mengevaluasi faktor keberhasilan kontrol suhu/kebersihan fermentasi serta strategi penghematan listrik.',
      lkpdKasus: 'Ruang kelas memiliki 6 lampu 18W dan 2 kipas 45W yang sering lupa dimatikan saat jam istirahat.',
      lkpdTugas: 'Hitung penghematan kWh per semester jika durasi nyala ditekan 2 jam/hari.',
      lkpdRefleksi: 'Kontribusi sederhana apa yang dapat dilakukan kelas untuk sekolah berbudaya lingkungan?',
      kktp: ['Mengenali komponen dasar listrik / produk fermentasi.', 'Dapat menghitung daya W = V·I atau langkah fermentasi.', 'Mampu mengaudit energi kWh & mengendalikan variabel higienitas fermentasi.', 'Merancang kampanye efisiensi energi & inovasi pangan tervalidasi.']
    }),

    // ==================== ILMU PENGETAHUAN SOSIAL (IPS) ====================
    makeAtpDoc({
      kode: 'IPS-202612-001', mapel: 'IPS', kelas: 'VII', jp: '108 JP / Tahun',
      ringkasan: 'ATP IPS Fase D memadukan perspektif geografi, sejarah, sosiologi dan literasi ekonomi digital.',
      cpSummary: 'Murid memahami keberagaman kondisi geografis Nusantara, interaksi sosial, sejarah awal masyarakat Indonesia, kelangkaan dan kegiatan ekonomi, mobilitas sosial, serta dinamika ekonomi digital global.',
      atpRows: [
        ['Kelas VII • Keluarga, Wilayah & Kebutuhan Ekonomi', 'Menganalisis pengaruh letak geografis terhadap potensi ekonomi lokal dan skala prioritas kebutuhan.', 'Peta wilayah kabupaten, UMKM lokal & pengelolaan uang saku', '28 JP'],
        ['Kelas VII • Interaksi Sosial & Nilai Budaya', 'Menguraikan bentuk interaksi sosial asosiatif/disosiatif serta pelestarian kearifan lokal.', 'Gotong royong desa, norma sosial & sejarah Nusantara', '26 JP'],
        ['Kelas VIII • Kemajemukan, Konflik & Mobilitas', 'Menganalisis keragaman budaya sebagai modal sosial serta faktor pendorong mobilitas sosial.', 'Toleransi lintas budaya & kisah inspiratif warga', '27 JP'],
        ['Kelas IX • Perubahan Sosial & Ekonomi Digital', 'Mengevaluasi dampak modernisasi, globalisasi dan literasi pembayaran digital/e-commerce.', 'Keamanan transaksi digital, kewirausahaan & pasar global', '27 JP']
      ]
    }),
    makeModulDoc({
      kode: 'IPS-202612-002', mapel: 'IPS', kelas: 'VII', bab: 'Kondisi Geografis & Aktivitas Ekonomi Daerah',
      ringkasan: 'Menghubungkan bentang alam kabupaten/kecamatan dengan mata pencaharian dan rantai pasok lokal.',
      tps: [
        'Menjelaskan hubungan kondisi geografis Indonesia terhadap keragaman mata pencaharian.',
        'Membuat peta sederhana potensi komoditas ekonomi di sekitar tempat tinggal peserta didik.'
      ],
      bermakna: 'Mengenali potensi wilayah menumbuhkan rasa bangga daerah dan kepekaan terhadap pelestarian alam.',
      pemantik: 'Mengapa jenis tanaman pertanian dan kerajinan di dataran tinggi berbeda dari pesisir atau lembah sungai?',
      awal: 'Pengamatan citra peta kabupaten sekitar sekolah dan identifikasi produk khas kecamatan.',
      memahami: 'Klasifikasi potensi sumber daya alam terbarukan/tak terbarukan dan konektivitas antarwilayah.',
      mengaplikasi: 'Kelompok menyusun profil komoditas unggulan lokal (produksi -> distribusi -> konsumsi) dalam infografis mini.',
      merefleksi: 'Menilai tantangan petani/pelaku UMKM lokal dan gagasan dukungan produk dalam negeri.',
      lkpdKasus: 'Sebuah desa penghasil komoditas pertanian menghadapi fluktuasi harga saat panen raya.',
      lkpdTugas: 'Petakan rantai distribusi saat ini dan usulkan diversifikasi nilai tambah produk lokal.',
      lkpdRefleksi: 'Apa sikap konsumen cerdas dalam mendukung perekonomian masyarakat sekitar?',
      kktp: ['Menyebut contoh pekerjaan di kota/desa secara umum.', 'Menghubungkan letak geografis dengan jenis sumber daya.', 'Menganalisis rantai ekonomi daerah dan potensi unggulan secara sistematis.', 'Merancang rekomendasi nilai tambah produk daerah berbasis keberlanjutan.']
    }),
    makeModulDoc({
      kode: 'IPS-202612-003', mapel: 'IPS', kelas: 'VIII', bab: 'Kemajemukan Masyarakat & Mobilitas Sosial',
      semester: 'II (Genap)', ringkasan: 'Menganalisis peran keberagaman suku/budaya serta saluran mobilitas sosial melalui pendidikan.',
      tps: [
        'Mengidentifikasi bentuk kemajemukan masyarakat Indonesia serta strategi pencegahan konflik sosial.',
        'Menganalisis pendidikan sebagai saluran utama mobilitas sosial vertikal yang sehat.'
      ],
      bermakna: 'Keberagaman adalah kekayaan bangsa yang harus dirawat dengan empati, dialog, dan kerja sama setara.',
      pemantik: 'Bagaimana perbedaan budaya dan pekerjaan justru membuat masyarakat sebuah kota saling melengkapi?',
      awal: 'Diskusi peta ragam budaya Nusantara dan studi cerita nyata alumni/tokoh yang sukses berkat pendidikan.',
      memahami: 'Membedakan mobilitas vertikal-horizontal, faktor pendorong/penghambat, dan mekanisme integrasi sosial.',
      mengaplikasi: 'Simulasi penyelesaian masalah OSIS tentang penyambutan siswa pindahan dari daerah berbeda dengan sikap inklusif.',
      merefleksi: 'Menulis komitmen empati antarteman untuk mencegah perundungan berbasis latar belakang sosial.',
      lkpdKasus: 'Terjadi kesalahpahaman antarkelompok hobi akibat stereotip di media sosial kelas.',
      lkpdTugas: 'Identifikasi faktor pemicu konflik dan rancang langkah mediasi win-win berbasis akomodasi budaya.',
      lkpdRefleksi: 'Bagaimana peran pendidikan dalam memperluas kesempatan masa depan tanpa memandang latar belakang?',
      kktp: ['Mengerti definisi keragaman dan mobilitas secara singkat.', 'Memberi contoh saluran mobilitas dan sikap toleransi.', 'Mampu menganalisis penyebab konflik & strategi integrasi sosial tepat sasaran.', 'Merancang aksi dialog inklusif yang argumentatif dan empatik.']
    }),
    makeModulDoc({
      kode: 'IPS-202612-004', mapel: 'IPS', kelas: 'IX', bab: 'Modernisasi, Globalisasi & Ekonomi Digital',
      semester: 'I (Ganjil)', ringkasan: 'Mengkritisi peluang dan risiko globalisasi serta literasi keuangan digital yang aman bagi remaja.',
      tps: [
        'Menganalisis dampak positif dan negatif globalisasi terhadap gaya hidup serta budaya lokal.',
        'Menerapkan prinsip keamanan transaksi digital dan pengelolaan keuangan pribadi yang bijak.'
      ],
      bermakna: 'Warga global yang berkarakter mampu memanfaatkan teknologi digital tanpa kehilangan jati diri Nusantara.',
      pemantik: 'Apakah berbelanja lewat aplikasi paylater selalu lebih menguntungkan dibanding menabung terlebih dahulu?',
      awal: 'Polling singkat penggunaan media sosial/QRIS dan tanya jawab tren belanja daring remaja.',
      memahami: 'Bentuk globalisasi budaya-ekonomi, risiko utang konsumtif (FOMO), serta verifikasi keaslian toko/tautan phishing.',
      mengaplikasi: 'Kelompok membuat daftar ceklis "Remaja Cerdas Ekonomi Digital" dan simulasi anggaran keuangan bulanan 50-30-20.',
      merefleksi: 'Mengevaluasi kebiasaan konsumsi pribadi minggu ini dan merancang konten promosi budaya lokal di era global.',
      lkpdKasus: 'Muncul tawaran promo diskon 80% melalui tautan pesan singkat yang meminta OTP dan data kartu pelajar.',
      lkpdTugas: 'Audit tanda bahaya penipuan digital dan buat alur verifikasi keamanan transaksi sebelum membeli.',
      lkpdRefleksi: 'Keseimbangan apa yang perlu dijaga antara kemajuan teknologi dan pelestarian kearifan lokal?',
      kktp: ['Mengenali contoh budaya asing atau aplikasi belanja.', 'Menyebut dampak positif-negatif globalisasi secara umum.', 'Mampu mengevaluasi risiko penipuan digital & merancang anggaran bijak.', 'Kritis merumuskan strategi kewirausahaan lokal berdaya saing global.']
    }),

    // ==================== PENDIDIKAN PANCASILA (PPN) ====================
    makeAtpDoc({
      kode: 'PPN-202612-001', mapel: 'Pendidikan Pancasila', kelas: 'VII', jp: '72 JP / Tahun',
      ringkasan: 'ATP Pendidikan Pancasila Fase D menginternalisasi Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan NKRI dalam aksi nyata.',
      cpSummary: 'Murid memahami kronologi perumusan Pancasila, mematuhi norma dan konstitusi UUD NRI Tahun 1945, menghargai keberagaman dalam bingkai Bhinneka Tunggal Ika, serta menjaga keutuhan NKRI.',
      atpRows: [
        ['Kelas VII • Sejarah Pancasila & Norma UUD 1945', 'Menganalisis nilai keteladanan perumus Pancasila dan menerapkan 4 norma dalam tata tertib sekolah.', 'Sidang BPUPKI, norma kesopanan-hukum & kesepakatan kelas', '24 JP'],
        ['Kelas VIII • Kedudukan Pancasila & Sistem Demokrasi', 'Menghubungkan Pancasila sebagai dasar negara/pandangan hidup dan praktik musyawarah mufakat.', 'Peraturan perundangan nasional & pemilihan ketua OSIS', '24 JP'],
        ['Kelas IX • Kemerdekaan Berpendapat & Bela Negara', 'Menyajikan gagasan kritis secara bertanggung jawab dan merancang proyek gotong royong kebangsaan.', 'Literasi konstitusi, wawasan Nusantara & cinta tanah air', '24 JP']
      ]
    }),
    makeModulDoc({
      kode: 'PPN-202612-002', mapel: 'Pendidikan Pancasila', kelas: 'VII', bab: 'Penerapan Norma & Kesepakatan Kelas Demokratis',
      ringkasan: 'Menghubungkan hakikat norma agama, kesusilaan, kesopanan dan hukum ke penyusunan piagam kelas.',
      tps: [
        'Membedakan empat macam norma beserta sanksi dan contohnya di lingkungan sekolah.',
        'Menyusun kesepakatan kelas secara musyawarah mufakat sebagai wujud budaya taat aturan.'
      ],
      bermakna: 'Aturan yang disepakati bersama menciptakan rasa aman, keadilan, dan saling menghormati di sekolah.',
      pemantik: 'Apa bedanya mematuhi aturan karena takut dihukum dengan mematuhi aturan karena kesadaran bersama?',
      awal: 'Simulasi jalan raya tanpa lampu lalu lintas selama 1 menit untuk merasakan dampak ketiadaan norma.',
      memahami: 'Kajian 4 norma (Agama, Kesusilaan, Kesopanan, Hukum) dan kaitannya dengan Pasal 1 Ayat (3) UUD NRI 1945 (Negara Hukum).',
      mengaplikasi: 'Musyawarah kelompok menyusun 7 butir Kesepakatan Kelas Damai lengkap dengan hak, kewajiban, dan konsekuensi restoratif.',
      merefleksi: 'Penandatanganan simbolis piagam kelas dan evaluasi pribadi kedisiplinan harian.',
      lkpdKasus: 'Sering terjadi antrean panjang dan keributan di koridor atau keterlambatan pengembalian buku perpustakaan.',
      lkpdTugas: 'Tentukan norma terkait dan rumuskan aturan kelas yang adil, santun, serta berorientasi perbaikan sikap.',
      lkpdRefleksi: 'Mengapa musyawarah menjadikan setiap anggota merasa memiliki dan menjaga kesepakatan bersama?',
      kktp: ['Menyebut 1-2 contoh tata tertib tanpa membedakan jenis norma.', 'Mengelompokkan 4 macam norma dengan contoh sederhana.', 'Mampu menerapkan prinsip norma & keadilan dalam menyusun kesepakatan kelas.', 'Menunjukkan kepemimpinan demokratis dan argumentasi konstitusional matang.']
    }),
    makeModulDoc({
      kode: 'PPN-202612-003', mapel: 'Pendidikan Pancasila', kelas: 'VIII', bab: 'Tata Urutan Peraturan & Demokrasi Musyawarah',
      semester: 'I (Ganjil)', ringkasan: 'Memahami hierarki peraturan perundang-undangan dan mempraktikkan simulasi sidang musyawarah OSIS.',
      tps: [
        'Menjelaskan hierarki peraturan perundang-undangan di Indonesia sesuai UU No. 12 Tahun 2011.',
        'Mempraktikkan pengambilan keputusan demokratis yang mengutamakan mufakat dan menghargai suara minoritas.'
      ],
      bermakna: 'Memahami hierarki hukum dan demokrasi bermartabat menjaga tata kelola organisasi pelajar bebas perpecahan.',
      pemantik: 'Bolehkah peraturan daerah atau tata tertib sekolah bertentangan dengan Undang-Undang Dasar 1945?',
      awal: 'Permainan susun kartu piramida 7 tingkat peraturan dari UUD 1945 hingga Perda Kab/Kota.',
      memahami: 'Prinsip lex superior derogat legi inferiori, peran lembaga negara (DPR, Presiden, MK) & etika debat demokratis.',
      mengaplikasi: 'Role-play Sidang Paripurna MPK/OSIS membahas usulan program Jumat Bersih vs Pentas Literasi.',
      merefleksi: 'Menilai keterampilan mendengar aktif dan mencari titik temu tanpa menyerang pribadi.',
      lkpdKasus: 'Dua usulan program siswa sama-sama baik tetapi anggaran OSIS hanya mencukupi satu kegiatan prioritas.',
      lkpdTugas: 'Susun naskah musyawarah dengan matriks pro-kontra objektif hingga tercapai mufakat kolaboratif.',
      lkpdRefleksi: 'Sikap apa yang harus ditunjukkan saat pendapat kita belum menjadi keputusan mayoritas?',
      kktp: ['Belum tepat mengurutkan 7 tingkat peraturan perundangan.', 'Mengenal tata urutan aturan dan prinsip musyawarah dasar.', 'Tepat menganalisis hierarki aturan & melaksanakan simulasi musyawarah santun.', 'Mahir memfasilitasi mufakat kolaboratif dengan argumen hukum yang akurat.']
    }),
    makeModulDoc({
      kode: 'PPN-202612-004', mapel: 'Pendidikan Pancasila', kelas: 'IX', bab: 'Kebebasan Berpendapat Bertanggung Jawab & Bela Negara',
      semester: 'II (Genap)', ringkasan: 'Menggunakan hak berpendapat di ruang publik/digital secara beretika sekaligus kontribusi bela negara pelajar.',
      tps: [
        'Menganalisis jaminan Pasal 28E UUD NRI 1945 tentang kebebasan berpendapat beserta batas tanggung jawab hukum.',
        'Merancang aksi nyata bela negara pelajar di era digital, lingkungan, dan sosial kemasyarakatan.'
      ],
      bermakna: 'Bela negara pelajar bukan semata angkat senjata, melainkan berkarya jujur, menjaga kerukunan, dan menolak hoaks.',
      pemantik: 'Di mana batas antara kebebasan berpendapat di media sosial dengan ujaran kebencian atau pencemaran nama baik?',
      awal: 'Studi kasus unggahan komentar publik yang viral: mana yang kritik konstruktif vs serangan personal.',
      memahami: 'Pasal 28E & 28J UUD 1945 (pembatasan hak orang lain/ketertiban umum), pilar Wawasan Nusantara & bela negara non-fisik.',
      mengaplikasi: 'Proyek Kampanye Positif: tim merancang poster/iklan layanan pelajar tentang anti-hoaks & jaga fasilitas umum.',
      merefleksi: 'Menulis ikrar warga digital santun sebagai praktik kewargaan aktif.',
      lkpdKasus: 'Sebuah kebijakan sekolah memicu kritik tajam di grup obrolan siswa dengan bahasa kasar.',
      lkpdTugas: 'Ubah kritik emosional tersebut menjadi surat/petisi aspirasi konstruktif berbasis data kepada pembina OSIS.',
      lkpdRefleksi: 'Bagaimana prestasi belajar dan gotong royong sehari-hari merupakan wujud nyata bela negara?',
      kktp: ['Menyebut kebebasan berpendapat tanpa mengenali batas etika.', 'Menjelaskan hak berpendapat sesuai aturan sekolah.', 'Mampu menyusun aspirasi santun berdasar fakta dan memahami makna bela negara.', 'Proaktif memelopori budaya diskusi publik sehat dan proyek kewargaan.']
    }),

    // ==================== BAHASA INGGRIS (ING) ====================
    makeAtpDoc({
      kode: 'ING-202612-001', mapel: 'Bahasa Inggris', kelas: 'VII', jp: '108 JP / Tahun',
      ringkasan: 'ATP Bahasa Inggris Fase D berbasis genre multimodal (Listening-Speaking, Reading-Viewing, Writing-Presenting).',
      cpSummary: 'By the end of Phase D, students use English to interact and exchange ideas, comprehend main ideas and detailed information in descriptive, procedure, recount, narrative, and report texts, and produce simple multimodal texts.',
      atpRows: [
        ['Kelas VII • Introducing Self, Descriptive & Procedure', 'Communicate personal identity and analyze descriptive/procedure multimodal texts with simple present tense.', 'Personal profile, school tour & healthy recipe poster', '36 JP'],
        ['Kelas VIII • Recount & Narrative Stories', 'Compare events in past recount texts and identify moral values/characterization in narrative stories.', 'Holiday experiences, Indonesian folktales & simple past verbs', '36 JP'],
        ['Kelas IX • Report & Persuasive Multimodal Literacy', 'Evaluate factual information in scientific/cultural report texts and present short persuasive talks.', 'Indonesian wildlife/culinary reports & digital poster campaign', '36 JP']
      ]
    }),
    makeModulDoc({
      kode: 'ING-202612-002', mapel: 'Bahasa Inggris', kelas: 'VII', bab: 'Descriptive Text: My Beloved School & Local Culture',
      ringkasan: 'Membaca, menyusun kosakata deskriptif, dan mempresentasikan profil sekolah atau wisata lokal dalam Bahasa Inggris.',
      tps: [
        'Identify social function, generic structure (Identification-Description), and simple present tense in descriptive texts.',
        'Create and present a short multimodal descriptive card about a favorite place at school.'
      ],
      bermakna: 'Kemampuan mendeskripsikan identitas dan budaya lokal dalam Bahasa Inggris membuka dialog lintas budaya dengan percaya diri.',
      pemantik: 'If an exchange student visits your school tomorrow, which corner would you describe first in English?',
      awal: 'Guessing game with 4 blurred photos of iconic school spots & local landmarks using adjectives.',
      memahami: 'Text dissection: highlighting Identification vs Description paragraphs, adjectives, has/have, and Simple Present verbs.',
      mengaplikasi: 'Pair work: produce a bilingual/English "Mini School Guide Card" with 3 descriptive sentences and voice rehearsal.',
      merefleksi: 'Peer gallery walk & self-check pronunciation confidence rubric.',
      lkpdKasus: 'An international guest wants to find the library, canteen, and school garden clearly.',
      lkpdTugas: 'Write 1 Identification paragraph + 2 detailed Description paragraphs using at least 6 accurate adjectives.',
      lkpdRefleksi: 'Which new English adjectives feel most useful to describe things around you?',
      kktp: ['Uses isolated words without clear sentence structure.', 'Writes simple descriptive sentences with minor verb errors.', 'Produces clear Identification-Description paragraphs with accurate Simple Present.', 'Presents fluent multimodal description with rich vocabulary & confident delivery.']
    }),
    makeModulDoc({
      kode: 'ING-202612-003', mapel: 'Bahasa Inggris', kelas: 'VIII', bab: 'Narrative Text: Nusantara Folktales Reimagined',
      semester: 'II (Genap)', ringkasan: 'Menganalisis struktur Orientation-Complication-Resolution dan menulis ulang pesan moral cerita rakyat.',
      tps: [
        'Analyze characters, setting, complication, and moral values in written and audiovisual narrative texts.',
        'Rewrite a concise alternative ending using appropriate past tense verbs and time connectives.'
      ],
      bermakna: 'Kisah Nusantara dalam Bahasa Inggris melatih berpikir naratif dan memperkenalkan kearifan lokal ke panggung dunia.',
      pemantik: 'What if the main character in a classic folktale made a kinder choice during the climax?',
      awal: 'Audio snippet preview & prediction chart from a familiar Nusantara folktale.',
      memahami: 'Mapping story mountain (Orientation, Complication, Resolution, Coda), past regular/irregular verbs & direct speech.',
      mengaplikasi: 'Group storyboard: retell the core conflict and compose an alternative resolution panel in 6-8 past-tense sentences.',
      merefleksi: 'Sharing group moral takeaways & checking verb tense consistency.',
      lkpdKasus: 'Students prepare a 2-minute digital storytelling script from an Indonesian legend.',
      lkpdTugas: 'Complete the Story Map table and write a cohesive Resolution paragraph using 5 irregular past verbs.',
      lkpdRefleksi: 'How does knowing past tense signal help readers follow the sequence of events?',
      kktp: ['Identifies story characters only with heavy Indonesian prompting.', 'Finds Orientation and main plot using simple past hints.', 'Accurately maps generic structure & writes clear past-tense retelling.', 'Creates expressive narrative adaptation with strong moral synthesis.']
    }),
    makeModulDoc({
      kode: 'ING-202612-004', mapel: 'Bahasa Inggris', kelas: 'IX', bab: 'Report Text: Factual Literacy & Indonesian Biodiversity',
      semester: 'I (Ganjil)', ringkasan: 'Membedakan fakta objektif report text dengan deskripsi personal serta menyajikan poster fakta satwa/budaya.',
      tps: [
        'Distinguish general classification and factual description in report texts vs descriptive texts.',
        'Present synthesized factual information from two short sources accurately in English.'
      ],
      bermakna: 'Literasi report text menumbuhkan ketelitian memisahkan fakta ilmiah terverifikasi dari opini semata.',
      pemantik: 'How is reading an encyclopedia entry about Komodo dragons different from a blog post about visiting Komodo Island?',
      awal: 'Side-by-side comparison of 2 short paragraphs (factual report vs personal diary entry).',
      memahami: 'General nouns, passive voice essentials (is found, are protected), technical terms & fact verification.',
      mengaplikasi: 'Produce a concise 1-page Factual Fact-Sheet on an endangered Indonesian species or traditional craft.',
      merefleksi: 'Verify source facts with a partner and reflect on avoiding plagiarism.',
      lkpdKasus: 'Youth eco-club needs an accurate English fact card on conservation of local flora/fauna.',
      lkpdTugas: 'Organize General Classification, Habitat, Diet/Features, and Conservation Status using passive voice accurately.',
      lkpdRefleksi: 'Why should writers verify measurements and scientific facts before publishing information?',
      kktp: ['Mixes personal opinion with general facts.', 'Organizes General Classification & Description with minor tense slips.', 'Accurately uses factual report structure, passive forms & objective tone.', 'Synthesizes multi-source facts into clear, polished multimodal presentation.']
    }),

    // ==================== KODING & KECERDASAN ARTIFISIAL (KKA 127/P/2025) ====================
    makeAtpDoc({
      kode: 'KKA-202612-001', mapel: 'Koding & AI (KKA)', kelas: 'VII', jp: '72 JP / Tahun',
      regulasi: 'Kepmendikdasmen No. 127/P/2025 (Mapel Pilihan Koding & Kecerdasan Artifisial) & BSKAP 046/2025',
      ringkasan: 'ATP Koding & Kecerdasan Artifisial (KKA) Fase D membangun Berpikir Komputasional, Logika Algoritma & Literasi AI Etis.',
      cpSummary: 'Murid mampu menerapkan prinsip berpikir komputasional (dekomposisi, pengenalan pola, abstraksi, algoritma), menyusun logika pemrograman terstruktur, menganalisis cara kerja dan keterbatasan AI generatif, serta membangun solusi digital beretika.',
      atpRows: [
        ['Kelas VII • Berpikir Komputasional & Algoritma Blok', 'Memecah masalah kompleks menjadi langkah terurut (flowchart) dan membuat program blok dengan perulangan.', 'Dekomposisi, pseudocode, Scratch/Blockly & logika kondisi', '24 JP'],
        ['Kelas VIII • Data, Variabel & Otomasi Logis', 'Menggunakan variabel, tipe data, percabangan bersarang, serta membaca struktur tabel JSON/CSV.', 'Variabel skor kuis, validasi input & struktur data sederhana', '24 JP'],
        ['Kelas IX • Cara Kerja AI, Prompting & Etika Digital', 'Menjelaskan konsep data latih/bias AI, merancang prompt terstruktur (RTF/CRISP) & proyek mini bertanggung jawab.', 'Verifikasi halusinasi AI, hak cipta & solusi otomasi sekolah', '24 JP']
      ]
    }),
    makeModulDoc({
      kode: 'KKA-202612-002', mapel: 'Koding & AI (KKA)', kelas: 'VII', bab: 'Berpikir Komputasional & Flowchart Kehidupan Nyata',
      ringkasan: 'Melatih dekomposisi masalah, pengenalan pola dan penyusunan diagram alir (flowchart) tanpa maupun dengan komputer.',
      tps: [
        'Menerapkan 4 pilar berpikir komputasional (dekomposisi, pola, abstraksi, algoritma) pada masalah sekolah.',
        'Menyusun flowchart dengan simbol proses, input/output, dan keputusan (if-else) yang bebas buntu.'
      ],
      bermakna: 'Logika algoritmik melatih ketertiban berpikir sebelum menulis kode maupun mengambil keputusan terstruktur.',
      pemantik: 'Mengapa resep atau petunjuk yang tampak jelas bagi manusia sering membuat robot/komputer gagal jalan?',
      awal: 'Aktivitas Unplugged "Robot Membuat Teh / Menyusun Buku": siswa memberi instruksi literal kepada "robot guru".',
      memahami: 'Analisis kegagalan instruksi ambigu, definisi 4 pilar CT, dan standar simbol flowchart (Terminator, Process, Decision, Arrow).',
      mengaplikasi: 'Tim merancang flowchart sistem antrean peminjaman buku atau pengecekan kelayakan nilai KKTP (Tuntas/Remedial).',
      merefleksi: 'Uji silang flowchart antar kelompok (trace table) untuk mencari loop tak terhingga atau cabang kosong.',
      lkpdKasus: 'Koperasi siswa sering kebingungan menghitung diskon otomatis dan cek stok barang habis.',
      lkpdTugas: 'Pecah alur kasir menjadi dekomposisi sub-proses dan gambar flowchart lengkap cabang kondisi stok = 0.',
      lkpdRefleksi: 'Di mana letak kesalahan logika paling sering terjadi saat menguji flowchart temanmu?',
      kktp: ['Memberi langkah acak tanpa urutan jelas.', 'Memecah masalah namun simbol keputusan flowchart belum konsisten.', 'Mampu menyusun algoritma & flowchart bercabang logis tanpa jalan buntu.', 'Mahir mengoptimalkan algoritma beserta trace table uji berbagai kondisi ekstrem.']
    }),
    makeModulDoc({
      kode: 'KKA-202612-003', mapel: 'Koding & AI (KKA)', kelas: 'VIII', bab: 'Pemrograman Terstruktur: Variabel, Kondisi & Perulangan',
      semester: 'I (Ganjil)', ringkasan: 'Membangun prototipe program edukasi dengan variabel, percabangan majemuk, dan loop.',
      tps: [
        'Mengelola variabel dan operator logika (AND, OR, NOT) dalam simulasi program interaktif.',
        'Mendeteksi dan memperbaiki kesalahan logika (debugging) pada skrip loop maupun percabangan.'
      ],
      bermakna: 'Pemahaman variabel dan loop adalah jantung semua perangkat lunak dari kalkulator nilai hingga gim edukasi.',
      pemantik: 'Bagaimana program kuis otomatis tahu skor harus bertambah +10 dan menampilkan badge "Mahir" tepat saat semua soal terjawab?',
      awal: 'Live trace kode pseudocode sederhana yang memiliki 1 bug logika (salah batas >= vs > pada KKTP 75).',
      memahami: 'Konsep deklarasi variabel, counter accumulator, for/while loop, serta urutan evaluasi if-else if-else.',
      mengaplikasi: 'Merancang logika "Kalkulator Predikat KKTP & Kehadiran" di kertas kerja/editor blok dengan minimal 3 rentang kondisi.',
      merefleksi: 'Mendokumentasikan log bug yang berhasil ditemukan dan diperbaiki bersama pasangan coding.',
      lkpdKasus: 'Program katrol nilai harus memastikan nilai akhir tidak pernah melebihi 100 dan tidak di bawah 0.',
      lkpdTugas: 'Tulis pseudocode/skrip pembatas (clamping 0..100) + uji coba kasus input -5, 74, 75, dan 108.',
      lkpdRefleksi: 'Mengapa pengujian angka batas (edge cases) wajib dilakukan oleh pemrogram profesional?',
      kktp: ['Menggunakan nilai tetap tanpa variabel dinamis.', 'Menggunakan variabel sederhana namun masih keliru di syarat percabangan.', 'Tepat merancang variabel, perulangan & kondisi batas 0..100.', 'Mampu melakukan debugging sistematis serta menyusun kode bersih dan modular.']
    }),
    makeModulDoc({
      kode: 'KKA-202612-004', mapel: 'Koding & AI (KKA)', kelas: 'IX', bab: 'Cara Kerja AI, Rekayasa Prompt & Etika Kecerdasan Artifisial',
      semester: 'II (Genap)', ringkasan: 'Memahami pola statistik di balik AI modern, mendeteksi bias/halusinasi, serta teknik prompting yang efektif.',
      tps: [
        'Menjelaskan hubungan data latih, prediksi pola, bias algoritma, dan halusinasi pada sistem AI.',
        'Menyusun prompt terstruktur (Peran + Konteks + Tugas + Format + Batasan) dan memverifikasi kebenaran output AI.'
      ],
      bermakna: 'Pelajar di era AI tidak boleh menjadi pengguna pasif yang menelan mentah output mesin tanpa nalar kritis dan etika.',
      pemantik: 'Jika sebuah AI menjawab pertanyaan sejarah dengan bahasa sangat meyakinkan tetapi mengarang tanggal, mengapa hal itu terjadi?',
      awal: 'Eksperimen komparasi: membandingkan output prompt kabur vs prompt terstruktur + identifikasi fakta palsu.',
      memahami: 'Model bahasa memprediksi token paling mungkin dari data latih (bukan mengerti kebenaran absolut), privasi data PII & sitasi.',
      mengaplikasi: 'Tim menyusun "SOP & Template Prompt Belajar Mandiri" yang aman (tanpa mengunggah NIK/NISN siswa) dan memverifikasi output memakai buku teks.',
      merefleksi: 'Menandatangani Piagam Integritas Akademik penggunaan AI (AI sebagai mitra belajar, bukan joki tugas).',
      lkpdKasus: 'Seorang teman ingin merangkum materi IPS menggunakan AI namun hasil ringkasan memuat istilah undang-undang yang keliru.',
      lkpdTugas: 'Tulis ulang prompt dengan kerangka PERAN-KONTEKS-BATASAN-VERIFIKASI dan tandai 3 poin pengecekan fakta.',
      lkpdRefleksi: 'Di bagian mana kreativitas dan tanggung jawab manusia tidak akan pernah bisa digantikan oleh mesin AI?',
      kktp: ['Memakai AI tanpa memeriksa isi maupun menyebutkan sumber.', 'Mampu memperbaiki prompt singkat agar lebih spesifik.', 'Merancang prompt terstruktur, menjaga privasi data & selalu verifikasi fakta.', 'Menunjukkan literasi etika AI tingkat tinggi serta mampu mengaudit bias/halusinasi.']
    })
  ];
})(window);
