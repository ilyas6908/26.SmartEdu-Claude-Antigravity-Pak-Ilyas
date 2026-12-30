/* =====================================================================
 * kurikulum-semua-mapel-dl.js — Bank Perangkat Ajar Lengkap Semua Mapel SMP
 * Kelas VII, VIII, IX (Fase D) • Standar Kemendikdasmen (BSKAP 046/H/KR/2025)
 * Melengkapi CP, ATP, Prota, Promes (30 mgg Ganjil/Genap), KKTP & Modul Ajar
 * untuk SELURUH 14 mata pelajaran SMP tanpa menduplikasi data yang sudah ada.
 * ===================================================================== */
(function (global) {
  'use strict';

  var SUBJECT_BLUEPRINTS = [
    {
      code: 'MTK', mapel: 'Matematika', jpw: 5,
      cp: 'Pada akhir Fase D, peserta didik dapat membaca, menulis, dan membandingkan bilangan bulat, bilangan rasional, irasional, eksponen, menyelesaikan persamaan/pertidaksamaan linier, sistem persamaan, teorema Pythagoras, transformasi geometri, kesebangunan, bangun ruang sisi datar/lengkung, statistika, dan peluang.',
      bab: {
        VII: ['Bab 1: Bilangan Bulat & Pecahan', 'Bab 2: Bilangan Rasional & Proporsi', 'Bab 3: Rasio & Aritmetika Sosial', 'Bab 4: Bentuk Aljabar & PLSV', 'Bab 5: Kesebangunan & Sudut', 'Bab 6: Data & Diagram Statistika'],
        VIII: ['Bab 1: Bilangan Berpangkat & Akar', 'Bab 2: Teorema Pythagoras', 'Bab 3: Persamaan & Pertidaksamaan Linier', 'Bab 4: Relasi, Fungsi & Persamaan Garis', 'Bab 5: Statistika Pemusatan & Penyebaran', 'Bab 6: Peluang Teoretis & Empiris'],
        IX: ['Bab 1: Sistem Persamaan Linier Dua Variabel', 'Bab 2: Bangun Ruang Sisi Datar & Lengkung', 'Bab 3: Transformasi Geometri', 'Bab 4: Peluang & Pemilihan Sampel', 'Bab 5: Kekongruenan & Kesebangunan', 'Bab 6: Pemodelan & Evaluasi Akhir']
      }
    },
    {
      code: 'IPA', mapel: 'IPA', jpw: 5,
      cp: 'Pada akhir Fase D, peserta didik mampu melakukan pengukuran besaran, memahami hakikat sains, zat & perubahannya, suhu & kalor, gerak & gaya, klasifikasi makhluk hidup, ekosistem, sistem organ manusia, getaran/gelombang/cahaya, struktur bumi, pewarisan sifat, dan energi ramah lingkungan.',
      bab: {
        VII: ['Bab 1: Hakikat Ilmu Sains & Pengukuran', 'Bab 2: Zat dan Perubahannya', 'Bab 3: Suhu, Kalor & Pemuaian', 'Bab 4: Gerak dan Gaya', 'Bab 5: Klasifikasi Makhluk Hidup', 'Bab 6: Ekologi & Tata Surya'],
        VIII: ['Bab 1: Pengenalan Sel & Mikroskop', 'Bab 2: Struktur & Fungsi Tubuh Makhluk Hidup', 'Bab 3: Usaha, Energi & Pesawat Sederhana', 'Bab 4: Getaran, Gelombang & Cahaya', 'Bab 5: Unsur, Senyawa & Campuran', 'Bab 6: Struktur Bumi & Mitigasi Bencana'],
        IX: ['Bab 1: Pertumbuhan & Perkembangan', 'Bab 2: Sistem Koordinasi & Reproduksi', 'Bab 3: Tekanan Zat & Aplikasinya', 'Bab 4: Listrik, Magnet & Energi Terbarukan', 'Bab 5: Reaksi Kimia & Asam-Basa', 'Bab 6: Pewarisan Sifat & Bioteknologi']
      }
    },
    {
      code: 'IPS', mapel: 'IPS', jpw: 4,
      cp: 'Pada akhir Fase D, peserta didik memahami kondisi geografis Indonesia, interaksi sosial, sejarah awal Nusantara hingga masa pergerakan nasional dan kemerdekaan, kegiatan ekonomi, pasar, perdagangan internasional, serta isu pembangunan berkelanjutan.',
      bab: {
        VII: ['Bab 1: Keluarga Awal Kehidupan', 'Bab 2: Keberagaman Lingkungan Sekitar', 'Bab 3: Potensi Ekonomi Lingkungan', 'Bab 4: Pemberdayaan Masyarakat', 'Bab 5: Interaksi Sosial & Lembaga', 'Bab 6: Proyek Kewirausahaan Sosial'],
        VIII: ['Bab 1: Kondisi Geografis & Pelestarian SDA', 'Bab 2: Kemajemukan Masyarakat Indonesia', 'Bab 3: Nasionalisme & Jati Diri Bangsa', 'Bab 4: Pembangunan Perekonomian Indonesia', 'Bab 5: Perdagangan Antardaerah', 'Bab 6: Dinamika Kependudukan'],
        IX: ['Bab 1: Manusia dan Perubahan Sosial', 'Bab 2: Perkembangan Ekonomi Digital', 'Bab 3: Tantangan Pembangunan Indonesia', 'Bab 4: Kerja Sama Global & SDG', 'Bab 5: Indonesia Masa Kemerdekaan', 'Bab 6: Proyek Aksi Perubahan Positif']
      }
    },
    {
      code: 'ING', mapel: 'Bahasa Inggris', jpw: 4,
      cp: 'Pada akhir Fase D, peserta didik menggunakan bahasa Inggris lisan, tulisan, dan visual untuk berinteraksi dan berkomunikasi dalam konteks familiar: descriptive, recount, narrative, procedure, dan report texts secara kreatif dan berbudaya.',
      bab: {
        VII: ['Chapter 1: About Me & Greetings', 'Chapter 2: Culinary and Me', 'Chapter 3: Home Sweet Home', 'Chapter 4: My School Activities', 'Chapter 5: This is My School', 'Chapter 6: Simple Procedural Texts'],
        VIII: ['Chapter 1: Celebrating Independence Day', 'Chapter 2: Kindness Begins with Me', 'Chapter 3: Love Our World', 'Chapter 4: No Littering', 'Chapter 5: Embrace Yourself', 'Chapter 6: Personal Recount & Reflection'],
        IX: ['Chapter 1: Exploring Fauna of Indonesia', 'Chapter 2: Taking Trips (Recount)', 'Chapter 3: Journeys to Fantasy Worlds', 'Chapter 4: Upcycling Used Materials', 'Chapter 5: Digital Life & Media Literacy', 'Chapter 6: Report Text Showcase']
      }
    },
    {
      code: 'PPN', mapel: 'Pendidikan Pancasila', jpw: 3,
      cp: 'Pada akhir Fase D, peserta didik memahami sejarah kelahiran Pancasila, kedudukan Pancasila sebagai dasar negara dan pandangan hidup, norma & UUD NRI Tahun 1945, kebinekaan dalam bingkai Bhinneka Tunggal Ika, serta keutuhan NKRI.',
      bab: {
        VII: ['Bab 1: Sejarah Kelahiran Pancasila', 'Bab 2: Penerapan Nilai Pancasila', 'Bab 3: Patuh Terhadap Norma', 'Bab 4: Keberagaman Suku & Budaya', 'Bab 5: Wilayah Negara Indonesia', 'Bab 6: Gotong Royong Kebangsaan'],
        VIII: ['Bab 1: Pancasila dalam Kehidupan Bangsa', 'Bab 2: Pedoman Negaraku (UUD 1945)', 'Bab 3: Tata Negara & Pemerintahan', 'Bab 4: Pelestarian Budaya Bangsa', 'Bab 5: Merawat Keutuhan Bangsa', 'Bab 6: Praktik Kewargaan Digital'],
        IX: ['Bab 1: Hubungan Pancasila dengan UUD 1945', 'Bab 2: Hak dan Kewajiban Warga Negara', 'Bab 3: Kemerdekaan Berpendapat', 'Bab 4: Menjaga Tradisi & Kearifan Lokal', 'Bab 5: Menjaga Keutuhan NKRI', 'Bab 6: Bela Negara Era Modern']
      }
    },
    {
      code: 'KKA', mapel: 'Koding & AI (KKA)', jpw: 2,
      cp: 'Sesuai Kepmendikdasmen No. 127/P/2025, peserta didik menerapkan berpikir komputasional, algoritma & pemrograman dasar, pengelolaan data sederhana, literasi Kecerdasan Artifisial (AI), serta etika, keamanan digital, dan pencegahan bias AI.',
      bab: {
        VII: ['Bab 1: Berpikir Komputasional', 'Bab 2: Algoritma & Flowchart Harian', 'Bab 3: Pengenalan Pemrograman Blok', 'Bab 4: Mengenal Kecerdasan Artifisial', 'Bab 5: Etika & Jejak Digital Aman', 'Bab 6: Mini Proyek Koding Kreatif'],
        VIII: ['Bab 1: Struktur Kontrol & Percabangan', 'Bab 2: Perulangan & Dekomposisi', 'Bab 3: Data, Pola & Prediksi Sederhana', 'Bab 4: Cara Kerja AI di Sekitar Kita', 'Bab 5: Literasi Prompt & Verifikasi Fakta', 'Bab 6: Proyek Inovasi Sosial Berbasis AI'],
        IX: ['Bab 1: Pemrograman Teks Dasar', 'Bab 2: Fungsi & Pengolahan Data', 'Bab 3: Klasifikasi & Dataset Mini', 'Bab 4: Bias, Privasi & Keamanan AI', 'Bab 5: Otomasi & Teknologi Tepat Guna', 'Bab 6: Pameran Karya KKA Akhir']
      }
    },
    {
      code: 'PAI', mapel: 'PAIBP', jpw: 3,
      cp: 'Pada akhir Fase D, peserta didik memahami Al-Qur’an dan Hadis tentang ilmu, toleransi, dan pelestarian alam, memperkuat keimanan (Aqidah), menerapkan akhlak mulia dalam kehidupan digital, memahami fikih ibadah & muamalah, serta meneladani sejarah peradaban Islam.',
      bab: {
        VII: ['Bab 1: Al-Qur’an & Semangat Menuntut Ilmu', 'Bab 2: Meneladani Asmaulhusna', 'Bab 3: Salat & Zikir Menenteramkan Hati', 'Bab 4: Sujud Syukur, Sahwi & Tilawah', 'Bab 5: Kejujuran & Amanah dalam Pergaulan', 'Bab 6: Sejarah Bani Umayyah di Damaskus'],
        VIII: ['Bab 1: Inspirasi Al-Qur’an: Melestarikan Alam', 'Bab 2: Iman kepada Kitab-Kitab Allah', 'Bab 3: Amanah & Jujur di Era Digital', 'Bab 4: Salat Gerhana, Istisqa & Jenazah', 'Bab 5: Moderasi Beragama & Toleransi', 'Bab 6: Peradaban Islam Masa Abbasiyah'],
        IX: ['Bab 1: Semangat Berliterasi & Berilmu', 'Bab 2: Iman kepada Hari Akhir', 'Bab 3: Etika Pergaulan & Komunikasi Islami', 'Bab 4: Penyembelihan, Kurban & Akikah', 'Bab 5: Iman kepada Qada dan Qadar', 'Bab 6: Islam di Nusantara & Akhlak Bangsa']
      }
    },
    {
      code: 'PJK', mapel: 'PJOK', jpw: 3,
      cp: 'Pada akhir Fase D, peserta didik mempraktikkan keterampilan gerak spesifik permainan invasi, net, lapangan, atletik, bela diri, senam, aktivitas gerak berirama, kebugaran jasmani, serta menerapkan pola hidup sehat, P3K, dan pencegahan perundungan/NAPZA.',
      bab: {
        VII: ['Bab 1: Permainan Invasi (Sepak Bola/Basket)', 'Bab 2: Permainan Net (Voli/Bulu Tangkis)', 'Bab 3: Atletik Dasar (Lari & Lompat)', 'Bab 4: Senam Lantai & Ketangkasan', 'Bab 5: Kebugaran Jasmani Terukur', 'Bab 6: Pola Makan Sehat & Gizi Remaja'],
        VIII: ['Bab 1: Variasi Taktik Permainan Invasi', 'Bab 2: Servis & Smes Permainan Net', 'Bab 3: Tolak Peluru & Lari Jarak Pendek', 'Bab 4: Aktivitas Gerak Berirama', 'Bab 5: Latihan Kekuatan & Daya Tahan', 'Bab 6: Pencegahan Pergaulan Bebas & P3K'],
        IX: ['Bab 1: Strategi Tim Permainan Invasi', 'Bab 2: Kombinasi Permainan Lapangan', 'Bab 3: Lari Estafet & Loncat Tinggi', 'Bab 4: Koreografi Senam Irama', 'Bab 5: Evaluasi Kebugaran Jasmani', 'Bab 6: Pertolongan Pertama & Keselamatan']
      }
    },
    {
      code: 'INF', mapel: 'Informatika', jpw: 2,
      cp: 'Pada akhir Fase D, peserta didik menguasai berpikir komputasional, teknologi informasi & komunikasi (perkantoran digital), sistem komputer, jaringan & internet, analisis data dengan spreadsheet, algoritma & pemrograman, serta dampak sosial informatika.',
      bab: {
        VII: ['Bab 1: Informatika & Keterampilan Generik', 'Bab 2: Berpikir Komputasional', 'Bab 3: Teknologi Informasi & Komunikasi', 'Bab 4: Sistem Komputer Dasar', 'Bab 5: Jaringan Komputer & Internet', 'Bab 6: Analisis Data & Dampak Sosial'],
        VIII: ['Bab 1: Penguatan Berpikir Komputasional', 'Bab 2: Integrasi Aplikasi Perkantoran', 'Bab 3: Arsitektur Komputer & Memori', 'Bab 4: Keamanan Jaringan & Siber Dasar', 'Bab 5: Visualisasi Data Spreadsheet', 'Bab 6: Praktik Lintas Bidang Digital'],
        IX: ['Bab 1: Pemecahan Masalah Berbasis Data', 'Bab 2: Blog, Vlog & Publikasi Konten', 'Bab 3: Enkripsi & Privasi Digital', 'Bab 4: Algoritma Modular & Pemrograman', 'Bab 5: Warga Digital Bertanggung Jawab', 'Bab 6: Proyek Sistem Informasi Sekolah']
      }
    },
    {
      code: 'SBD', mapel: 'Seni Budaya', jpw: 2,
      cp: 'Pada akhir Fase D, peserta didik mampu mengamati, mengeksplorasi, menciptakan, mempresentasikan, dan merefleksikan karya seni rupa, musik, tari, atau teater yang memadukan unsur estetik Nusantara dan kreativitas kontemporer.',
      bab: {
        VII: ['Bab 1: Menggambar Flora, Fauna & Alam Benda', 'Bab 2: Ragam Hias Nusantara', 'Bab 3: Teknik Vokal & Lagu Daerah', 'Bab 4: Permainan Alat Musik Sederhana', 'Bab 5: Ruang, Waktu & Tenaga Gerak Tari', 'Bab 6: Apresiasi & Gelar Karya Mini'],
        VIII: ['Bab 1: Perspektif & Desain Poster', 'Bab 2: Ilustrasi & Komik Edukasi', 'Bab 3: Ansambel Musik Tradisional', 'Bab 4: Pola Lantai Tari Kreasi', 'Bab 5: Dasar Pemeranan Teater', 'Bab 6: Pameran & Evaluasi Estetik'],
        IX: ['Bab 1: Seni Lukis & Aliran Modern', 'Bab 2: Seni Patung & Grafis Sederhana', 'Bab 3: Aransemen Musik Modern/Kreasi', 'Bab 4: Tata Rias, Busana & Panggung', 'Bab 5: Produksi Pertunjukan Teater', 'Bab 6: Pameran Karya Akhir Kelas IX']
      }
    },
    {
      code: 'PKY', mapel: 'Prakarya', jpw: 2,
      cp: 'Pada akhir Fase D, peserta didik mampu merancang, membuat, menguji, mengemas, dan merefleksikan produk kerajinan, rekayasa, budidaya, atau pengolahan pangan sehat dengan memanfaatkan potensi sumber daya lokal secara ramah lingkungan.',
      bab: {
        VII: ['Bab 1: Kerajinan Bahan Alam & Serat', 'Bab 2: Produk Ramah Lingkungan Lokal', 'Bab 3: Pengolahan Buah & Sayuran Sehat', 'Bab 4: Rekayasa Teknologi Miniatur', 'Bab 5: Budidaya Tanaman Sayur', 'Bab 6: Kemasan & Pemasaran Sederhana'],
        VIII: ['Bab 1: Kerajinan Bahan Lunak Alam/Buatan', 'Bab 2: Kerajinan Limbah Keras Kreatif', 'Bab 3: Pengolahan Serealia & Umbi', 'Bab 4: Rekayasa Alat Penjernih/Sensor', 'Bab 5: Budidaya Tanaman Obat/Hias', 'Bab 6: Proyek Kewirausahaan Siswa'],
        IX: ['Bab 1: Kerajinan Bahan Keras Kayu/Bambu', 'Bab 2: Kerajinan Media Campuran', 'Bab 3: Rekayasa Kelistrikan Tepat Guna', 'Bab 4: Pengolahan Pangan Protein Lokal', 'Bab 5: Budidaya Perikanan/Hidroponik', 'Bab 6: Bazar & Refleksi Produk Akhir']
      }
    },
    {
      code: 'BDA', mapel: 'Bahasa Daerah', jpw: 2,
      cp: 'Pada akhir Fase D, peserta didik mampu menyimak, membaca, berbicara, dan menulis beragam teks berbahasa Jawa/daerah (deskripsi, narasi, geguritan, cerkak, pawarta, aksara Jawa, unggah-ungguh basa) untuk melestarikan budaya lokal.',
      bab: {
        VII: ['Bab 1: Teks Dheskripsi & Kabudayan', 'Bab 2: Crita Pengalaman Pribadi', 'Bab 3: Tembang Macapat (Pocung/Maskumambang)', 'Bab 4: Unggah-Ungguh Basa Ngoko & Krama', 'Bab 5: Aksara Jawa & Sandhangan', 'Bab 6: Crita Rakyat & Nilai Moral'],
        VIII: ['Bab 1: Teks Narasi & Cerkak', 'Bab 2: Pawarta & Ketrampilan Micara', 'Bab 3: Geguritan & Ekspresi Sastra', 'Bab 4: Layang Pribadi & Resmi', 'Bab 5: Aksara Jawa (Pasangan)', 'Bab 6: Tembang Macapat (Pangkur/Sinom)'],
        IX: ['Bab 1: Teks Laporan Hasil Observasi', 'Bab 2: Sesorah / Pidhato Basa Jawa', 'Bab 3: Drama / Kethoprak Tradhisional', 'Bab 4: Aksara Murda, Rekan & Swara', 'Bab 5: Artikel Kabudayan Lokal', 'Bab 6: Gelar Sastra & Evaluasi Akhir']
      }
    },
    {
      code: 'BK', mapel: 'BK', jpw: 1,
      cp: 'Pada akhir Fase D, peserta didik mencapai perkembangan pribadi, sosial, belajar, dan karier secara optimal melalui layanan bimbingan klasikal, konseling, anti-perundungan, kesehatan mental remaja, dan perencanaan studi lanjut.',
      bab: {
        VII: ['Layanan 1: Adaptasi Lingkungan SMP Baru', 'Layanan 2: Mengenali Potensi & Gaya Belajar', 'Layanan 3: Etika Berteman & Anti-Bullying', 'Layanan 4: Manajemen Waktu & Kebiasaan Baik', 'Layanan 5: Regulasi Emosi & Empati', 'Layanan 6: Eksplorasi Minat & Bakat'],
        VIII: ['Layanan 1: Percaya Diri & Konsep Diri Positif', 'Layanan 2: Komunikasi Asertif Remaja', 'Layanan 3: Bijak Bermedia Sosial & Anti-Hoaks', 'Layanan 4: Strategi Belajar Efektif & Fokus', 'Layanan 5: Resiliensi & Pengelolaan Stres', 'Layanan 6: Pengenalan Ragam Profesi'],
        IX: ['Layanan 1: Persiapan Mental Menghadapi Ujian', 'Layanan 2: Perencanaan Studi SMA/SMK/MA', 'Layanan 3: Pengambilan Keputusan Karier', 'Layanan 4: Pergaulan Sehat & Tanggung Jawab', 'Layanan 5: Kesiapan Transisi Remaja', 'Layanan 6: Refleksi & Rencana Aksi Pribadi']
      }
    }
  ];

  function buildBabItems(bp, kelas) {
    var titles = (bp.bab && bp.bab[kelas]) || [];
    return titles.map(function (bTitle) {
      var shortName = bTitle.replace(/^Bab\s*\d+:\s*|^Chapter\s*\d+:\s*|^Layanan\s*\d+:\s*/i, '');
      return {
        bab: bTitle,
        materi: shortName,
        tps: [
          'Peserta didik memahami konsep inti dan konteks nyata pada ' + shortName + '.',
          'Peserta didik mengaplikasikan pengetahuan ' + shortName + ' dalam tugas kolaboratif/proyek.',
          'Peserta didik merefleksikan capaian belajar dan menyimpulkan nilai utama ' + shortName + '.'
        ]
      };
    });
  }

  function makeExistingKeySet() {
    var set = {};
    var check = function (arr) {
      if (!Array.isArray(arr)) return;
      for (var i = 0; i < arr.length; i++) {
        var d = arr[i];
        if (!d) continue;
        var m = String(d.mapel || 'Bahasa Indonesia').trim().toLowerCase();
        var k = String(d.kelas || 'VII').trim().toUpperCase();
        var j = String(d.jenisDokumen || '').trim().toLowerCase();
        set[m + '|' + k + '|' + j] = true;
      }
    };
    check(global.BIN_DL_SEED);
    check(global.CROSS_MAPEL_DL_SEED);
    return set;
  }

  function buildCpDoc(bp, kelas) {
    return {
      kodeDokumen: bp.code + '-CP-' + kelas,
      mapel: bp.mapel,
      kelas: kelas,
      fase: 'Fase D',
      jenisDokumen: 'CP',
      bab: 'Capaian Pembelajaran Fase D',
      judul: 'Capaian Pembelajaran (CP) ' + bp.mapel + ' — Kelas ' + kelas,
      semester: 'I & II (Ganjil & Genap)',
      alokasiWaktu: (bp.jpw * 36) + ' JP/tahun (' + bp.jpw + ' JP/minggu)',
      ringkasan: 'Dokumen CP ' + bp.mapel + ' Fase D Kelas ' + kelas + ' sesuai BSKAP No. 046/H/KR/2025.',
      blocks: [
        { type: 'heading', text: 'CAPAIAN PEMBELAJARAN (CP) — ' + bp.mapel.toUpperCase() + ' FASE D (KELAS ' + kelas + ')' },
        { type: 'paragraph', text: bp.cp },
        { type: 'heading', text: 'ELEMEN & FOKUS PEMBELAJARAN MENDALAM' },
        { type: 'listItem', text: 'Memahami: membangun konsep fundamental ' + bp.mapel + ' berbasis konteks nyata peserta didik.' },
        { type: 'listItem', text: 'Mengaplikasi: menerapkan keterampilan dan penalaran kritis melalui proyek, praktik, dan pemecahan masalah.' },
        { type: 'listItem', text: 'Merefleksi: mengevaluasi proses serta hasil belajar untuk menumbuhkan kemandirian dan karakter.' }
      ]
    };
  }

  function buildAtpDoc(bp, kelas, babItems) {
    var rows = [
      [{ t: 'Bab / Lingkup', h: true }, { t: 'Alur Tujuan Pembelajaran (ATP)', h: true }, { t: 'Materi Pokok', h: true }, { t: 'Alokasi (JP)', h: true }]
    ];
    var jpPerTp = Math.max(2, Math.round((bp.jpw * 36) / (babItems.length * 3)));
    babItems.forEach(function (b) {
      b.tps.forEach(function (tp, idx) {
        if (idx === 0) rows.push([{ t: b.bab, r: b.tps.length }, tp, b.materi, String(jpPerTp)]);
        else rows.push([tp, b.materi, String(jpPerTp)]);
      });
    });
    return {
      kodeDokumen: bp.code + '-ATP-' + kelas,
      mapel: bp.mapel,
      kelas: kelas,
      fase: 'Fase D',
      jenisDokumen: 'ATP',
      bab: 'Alur Tujuan Pembelajaran (' + babItems.length + ' Bab)',
      judul: 'Alur Tujuan Pembelajaran (ATP) ' + bp.mapel + ' — Kelas ' + kelas,
      semester: 'I & II (Ganjil & Genap)',
      alokasiWaktu: (bp.jpw * 36) + ' JP (' + bp.jpw + ' JP/minggu)',
      ringkasan: 'ATP lengkap ' + babItems.length + ' bab ' + bp.mapel + ' Kelas ' + kelas + ' untuk 2 semester.',
      blocks: [
        { type: 'heading', text: 'ALUR TUJUAN PEMBELAJARAN (ATP) — ' + bp.mapel.toUpperCase() + ' KELAS ' + kelas },
        { type: 'table', cols: 4, rows: rows }
      ]
    };
  }

  function buildKktpDoc(bp, kelas, babItems) {
    var rows = [
      [
        { t: 'Bab', h: true },
        { t: 'Tujuan Pembelajaran', h: true },
        { t: '0–60% (Perlu Bimbingan)', h: true },
        { t: '61–74% (Cukup)', h: true },
        { t: '75–87% (Baik)', h: true },
        { t: '88–100% (Sangat Baik)', h: true }
      ]
    ];
    babItems.forEach(function (b) {
      rows.push([
        b.bab,
        b.tps[0],
        'Belum mampu menjelaskan konsep dasar; perlu pendampingan langsung.',
        'Mampu menyebutkan sebagian konsep dasar dengan bimbingan ringan.',
        'Mampu menerapkan konsep secara tepat dan mandiri pada soal/praktik.',
        'Mampu menganalisis, berkreasi, dan merefleksikan solusi secara mendalam.'
      ]);
    });
    return {
      kodeDokumen: bp.code + '-KKTP-' + kelas,
      mapel: bp.mapel,
      kelas: kelas,
      fase: 'Fase D',
      jenisDokumen: 'KKTP',
      bab: 'Rubrik KKTP (' + babItems.length + ' Bab)',
      judul: 'KKTP & Rubrik Ketercapaian ' + bp.mapel + ' — Kelas ' + kelas,
      semester: 'I & II (Ganjil & Genap)',
      alokasiWaktu: 'Standar 4 Interval',
      ringkasan: 'Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) 4 skala untuk ' + bp.mapel + ' Kelas ' + kelas + '.',
      blocks: [
        { type: 'heading', text: 'KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP) — ' + bp.mapel.toUpperCase() + ' KELAS ' + kelas },
        { type: 'table', cols: 6, rows: rows }
      ]
    };
  }

  function buildModulAjarDoc(bp, kelas, babItems) {
    var b0 = babItems[0];
    return {
      kodeDokumen: bp.code + '-MA-' + kelas,
      mapel: bp.mapel,
      kelas: kelas,
      fase: 'Fase D',
      jenisDokumen: 'Modul Ajar',
      bab: b0.bab,
      judul: 'Modul Ajar Deep Learning ' + bp.mapel + ' — Kelas ' + kelas,
      semester: 'I (Ganjil)',
      alokasiWaktu: (bp.jpw * 2) + ' JP (2 pertemuan)',
      dimensiProfil: ['Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Komunikasi'],
      ringkasan: 'Modul ajar pembelajaran mendalam (Memahami · Mengaplikasi · Merefleksi) ' + bp.mapel + ' Kelas ' + kelas + '.',
      blocks: [
        { type: 'heading', text: 'A. IDENTITAS & CAPAIAN PEMBELAJARAN' },
        { type: 'paragraph', text: 'Mata Pelajaran: ' + bp.mapel + ' | Kelas/Fase: ' + kelas + ' / Fase D | Alokasi: ' + (bp.jpw * 2) + ' JP | Fokus: ' + b0.bab },
        { type: 'heading', text: 'B. TUJUAN PEMBELAJARAN' },
        { type: 'listItem', text: b0.tps[0] },
        { type: 'listItem', text: b0.tps[1] },
        { type: 'listItem', text: b0.tps[2] },
        { type: 'heading', text: 'C. LANGKAH PEMBELAJARAN MENDALAM' },
        { type: 'listItem', text: 'Memahami (Berkesadaran): pemantik kontekstual, eksplorasi sumber belajar, diskusi konsep utama ' + b0.materi + '.' },
        { type: 'listItem', text: 'Mengaplikasi (Bermakna): kerja kelompok terbimbing, praktik/proyek mini, presentasi temuan.' },
        { type: 'listItem', text: 'Merefleksi (Menggembirakan): umpan balik sebaya, jurnal refleksi singkat, rencana tindak lanjut.' },
        { type: 'heading', text: 'D. ASESMEN & TINDAK LANJUT' },
        { type: 'paragraph', text: 'Asesmen awal (tanya jawab lisan), asesmen formatif (observasi & LKPD proses), dan asesmen sumatif (produk/tes sesuai KKTP 4 interval).' }
      ]
    };
  }

  function generateAllMapelSeeds() {
    var existing = makeExistingKeySet();
    var PPE = global.SimProtaPromesEngine;
    var out = [];
    var classes = ['VII', 'VIII', 'IX'];

    SUBJECT_BLUEPRINTS.forEach(function (bp) {
      classes.forEach(function (kls) {
        var mKey = bp.mapel.toLowerCase();
        var babItems = buildBabItems(bp, kls);

        if (!existing[mKey + '|' + kls + '|cp']) {
          out.push(buildCpDoc(bp, kls));
        }
        if (!existing[mKey + '|' + kls + '|atp']) {
          out.push(buildAtpDoc(bp, kls, babItems));
        }

        var protaDoc = null;
        if (PPE && typeof PPE.buildProtaDocTemplate === 'function') {
          protaDoc = PPE.buildProtaDocTemplate({
            mapel: bp.mapel,
            kelas: kls,
            jpPerWeek: bp.jpw,
            weeksGanjil: 18,
            weeksGenap: 18,
            mode: 'even',
            step: 2,
            babItems: babItems
          });
          protaDoc.kodeDokumen = bp.code + '-PROTA-' + kls;
        }
        if (protaDoc && !existing[mKey + '|' + kls + '|prota']) {
          out.push(protaDoc);
        }
        if (protaDoc && PPE && typeof PPE.buildPromesDocFromProta === 'function' && !existing[mKey + '|' + kls + '|promes']) {
          var promesDoc = PPE.buildPromesDocFromProta(protaDoc, {
            mapel: bp.mapel,
            kelas: kls,
            jpPerWeek: bp.jpw
          });
          promesDoc.kodeDokumen = bp.code + '-PROMES-' + kls;
          out.push(promesDoc);
        }
        if (!existing[mKey + '|' + kls + '|kktp']) {
          out.push(buildKktpDoc(bp, kls, babItems));
        }
        if (!existing[mKey + '|' + kls + '|modul ajar']) {
          out.push(buildModulAjarDoc(bp, kls, babItems));
        }
      });
    });

    return out;
  }

  global.ALL_MAPEL_DL_SEED = generateAllMapelSeeds();
})(typeof window !== 'undefined' ? window : globalThis);
