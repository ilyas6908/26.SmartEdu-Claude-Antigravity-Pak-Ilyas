/**
 * cover-templates.js — Studio Template Sampul Perangkat Ajar (Template 1–6)
 * Dirancang mengikuti 6 template referensi asli SMPN 1 Gondang:
 *  - Template 1: Vibrant Canva Ceria (pill logo kiri-atas, judul besar, ilustrasi bawah, kartu penyusun)
 *  - Template 2: Krem Minimalis Geometris (blok warna sudut, zigzag halus, kotak titik-titik penyusun)
 *  - Template 3: Klasik Modern Garis Gelombang (wave lines kiri/kanan, kotak Kode+Nama+NIP, kop 2 logo bawah)
 *  - Template 4: Bingkai Tegas Pita Mapel (bingkai tebal berwarna, pita mapel penuh, kop 2 logo bawah)
 *  - Template 5: Formal Bingkai Ganda Klasik (triple border resmi, kotak Kode+Nama+NIP, kop 2 logo bawah)
 *  - Template 6: Gelombang Ganda Daftar Nilai (pita gelombang atas/bawah + emas, multi-emblem, baris colon)
 *
 * Mendukung 14 Mapel SMP Kemendikdasmen (BSKAP 046/H/KR/2025) + Kokurikuler + Lintas Mapel.
 * Auto-binding Data Guru (Nama, NIP, Kode, Mapel), QR Pengesahan, Eco-Print, Upload Gambar,
 * Favorit per Guru, Cetak PDF (A4/F4 Portrait) & Unduh Word (.doc).
 */
(function (global) {
  'use strict';

  var FAV_KEY = 'sim_cover_prefs_v1';
  var CUSTOM_IMG_KEY = 'sim_cover_custom_img_v1';

  var SUBJECT_THEMES = [
    {
      name: 'Bahasa Indonesia', slug: 'bahasa-indonesia', imgFile: 'bahasa-indonesia.jpg',
      primary: '#b91c1c', secondary: '#ea580c', softBg: '#fef2f2', brightBg: '#fde68a', accent: '#f59e0b',
      title: 'Bahasa Indonesia', subtitle: 'Pendekatan Deep Learning • Literasi, Sastra & Komunikasi Efektif',
      emoji: '📖', keywords: ['bahasa indonesia', 'bindo', 'b. indonesia', 'b indonesia', 'sastra']
    },
    {
      name: 'Matematika', slug: 'matematika', imgFile: 'matematika.jpg',
      primary: '#1d4ed8', secondary: '#0284c7', softBg: '#eff6ff', brightBg: '#bfdbfe', accent: '#38bdf8',
      title: 'Matematika', subtitle: 'Pendekatan Deep Learning • Penalaran Logis, Geometri & Pemecahan Masalah',
      emoji: '📐', keywords: ['matematika', 'mtk', 'math']
    },
    {
      name: 'IPA', slug: 'ipa', imgFile: 'ipa.jpg',
      primary: '#047857', secondary: '#0d9488', softBg: '#ecfdf5', brightBg: '#a7f3d0', accent: '#10b981',
      title: 'Ilmu Pengetahuan Alam', subtitle: 'Pendekatan Deep Learning • Inkuiri Ilmiah, Eksperimen & Ekosistem',
      emoji: '🔬', keywords: ['ipa', 'ilmu pengetahuan alam', 'sains', 'fisika', 'biologi']
    },
    {
      name: 'IPS', slug: 'ips', imgFile: 'ips.jpg',
      primary: '#b45309', secondary: '#2563eb', softBg: '#fffbeb', brightBg: '#dce62b', accent: '#f59e0b',
      title: 'Ilmu Pengetahuan Sosial', subtitle: 'Pendekatan Deep Learning • Geografi, Sejarah, Ekonomi & Sosiologi',
      emoji: '🌍', keywords: ['ips', 'ilmu pengetahuan sosial', 'sejarah', 'geografi']
    },
    {
      name: 'Bahasa Inggris', slug: 'bahasa-inggris', imgFile: 'bahasa-inggris.jpg',
      primary: '#4338ca', secondary: '#0ea5e9', softBg: '#eef2ff', brightBg: '#c7d2fe', accent: '#6366f1',
      title: 'Bahasa Inggris', subtitle: 'English Deep Learning Kit • Listening, Speaking, Reading & Writing',
      emoji: '🌐', keywords: ['bahasa inggris', 'english', 'b. inggris', 'bing']
    },
    {
      name: 'Pendidikan Pancasila', slug: 'pendidikan-pancasila', imgFile: 'pendidikan-pancasila.svg',
      primary: '#be123c', secondary: '#b91c1c', softBg: '#fff1f2', brightBg: '#fecdd3', accent: '#eab308',
      title: 'Pendidikan Pancasila', subtitle: 'Penguatan Nilai Kebangsaan, Konstitusi, Bhinneka Tunggal Ika & Karakter',
      emoji: '🇮🇩', keywords: ['pancasila', 'ppkn', 'pkn', 'kewarganegaraan']
    },
    {
      name: 'PAIBP', slug: 'paibp', imgFile: 'paibp.jpg',
      primary: '#065f46', secondary: '#047857', softBg: '#ecfdf5', brightBg: '#bbf7d0', accent: '#d97706',
      title: 'PAIBP', subtitle: 'Pendidikan Agama Islam & Budi Pekerti • Akhlak Mulia & Deep Learning',
      emoji: '🕌', keywords: ['paibp', 'pai', 'agama islam', 'agama', 'budi pekerti']
    },
    {
      name: 'PJOK', slug: 'pjok', imgFile: 'pjok.jpg',
      primary: '#c2410c', secondary: '#1e3a8a', softBg: '#fff7ed', brightBg: '#fed7aa', accent: '#f97316',
      title: 'PJOK', subtitle: 'Pendidikan Jasmani, Olahraga & Kesehatan • Kebugaran & Sportivitas',
      emoji: '⚽', keywords: ['pjok', 'olahraga', 'penjas', 'penjaskes']
    },
    {
      name: 'Informatika', slug: 'informatika', imgFile: 'informatika.svg',
      primary: '#0f172a', secondary: '#0284c7', softBg: '#f0f9ff', brightBg: '#bae6fd', accent: '#06b6d4',
      title: 'Informatika', subtitle: 'Berpikir Komputasional, Algoritma, Jaringan & Literasi Digital',
      emoji: '💻', keywords: ['informatika', 'tik', 'komputer']
    },
    {
      name: 'Koding & AI (KKA)', slug: 'kka', imgFile: 'kka.jpg',
      primary: '#5b21b6', secondary: '#0d9488', softBg: '#f5f3ff', brightBg: '#ddd6fe', accent: '#f59e0b',
      title: 'Koding & AI (KKA)', subtitle: 'Kepmendikdasmen KKA • Pemrograman Kreatif, Logika & Kecerdasan Artifisial',
      emoji: '🤖', keywords: ['koding', 'kka', 'ai', 'kecerdasan artifisial', 'coding']
    },
    {
      name: 'Seni Budaya', slug: 'seni-budaya', imgFile: 'seni-budaya.jpg',
      primary: '#be185d', secondary: '#db2777', softBg: '#fdf2f8', brightBg: '#fbcfe8', accent: '#eab308',
      title: 'Seni Budaya', subtitle: 'Ekspresi Kreatif • Seni Rupa, Musik, Tari, Teater & Apresiasi Budaya',
      emoji: '🎨', keywords: ['seni', 'budaya', 'musik', 'rupa', 'tari', 'teater']
    },
    {
      name: 'Prakarya', slug: 'prakarya', imgFile: 'prakarya.jpg',
      primary: '#4d7c0f', secondary: '#c2410c', softBg: '#f7fee7', brightBg: '#d9f99d', accent: '#84cc16',
      title: 'Prakarya', subtitle: 'Karya Kreatif • Kerajinan, Rekayasa, Budidaya & Pengolahan Ramah Lingkungan',
      emoji: '🛠️', keywords: ['prakarya', 'kerajinan', 'kewirausahaan']
    },
    {
      name: 'Bahasa Daerah', slug: 'bahasa-daerah', imgFile: 'bahasa-daerah.jpg',
      primary: '#78350f', secondary: '#b45309', softBg: '#fefce8', brightBg: '#fde68a', accent: '#ca8a04',
      title: 'Bahasa Daerah', subtitle: 'Pelestarian Bahasa, Sastra, Aksara & Unggah-Ungguh Budaya Lokal',
      emoji: '📜', keywords: ['bahasa daerah', 'bahasa jawa', 'b. jawa', 'jawa', 'mulok', 'sunda', 'daerah']
    },
    {
      name: 'BK', slug: 'bk', imgFile: 'bk.jpg',
      primary: '#0f766e', secondary: '#0369a1', softBg: '#f0fdfa', brightBg: '#99f6e4', accent: '#14b8a6',
      title: 'Bimbingan & Konseling (BK)', subtitle: 'Pengembangan Pribadi, Sosial, Belajar, Karier & Disiplin Positif',
      emoji: '💚', keywords: ['bk', 'bimbingan', 'konseling', 'tatib']
    },
    {
      name: 'Kokurikuler', slug: 'kokurikuler', imgFile: 'kokurikuler.svg',
      primary: '#15803d', secondary: '#ca8a04', softBg: '#f0fdf4', brightBg: '#bbf7d0', accent: '#22c55e',
      title: 'Kokurikuler', subtitle: 'Pembelajaran Berbasis Proyek & Penguatan 8 Dimensi Profil Lulusan',
      emoji: '🌱', keywords: ['kokurikuler', 'p5', 'proyek', 'projek']
    },
    {
      name: 'Lintas Mapel', slug: 'lintas-mapel', imgFile: 'lintas-mapel.svg',
      primary: '#0f766e', secondary: '#4338ca', softBg: '#f0fdfa', brightBg: '#ccfbf1', accent: '#14b8a6',
      title: 'Terpadu / Lintas Mapel', subtitle: 'Kolaborasi Antar Mata Pelajaran • Deep Learning & Berdampak Nyata',
      emoji: '📚', keywords: ['lintas', 'terpadu', 'semua mapel', 'all']
    }
  ];

  var TEMPLATES = [
    { id: 1, name: 'Template 1', subtitle: 'Ceria Canva (Ref. PDF 1)', desc: 'Latar cerah warna mapel, logo pill kiri-atas, judul besar, ilustrasi anak SMP besar & kartu penyusun.' },
    { id: 2, name: 'Template 2', subtitle: 'Krem Geometris (Ref. PDF 2)', desc: 'Latar krem hangat, blok warna sudut + zigzag halus, judul 2 warna, kotak titik-titik & kelas sudut kanan.' },
    { id: 3, name: 'Template 3', subtitle: 'Wave Lines Resmi (Ref. PDF 3)', desc: 'Garis gelombang halus kiri/kanan, kotak Kode+Nama+NIP & Kop Instansi 2 Logo di bawah.' },
    { id: 4, name: 'Template 4', subtitle: 'Bingkai Pita Mapel (Ref. PDF 4)', desc: 'Bingkai tegas berwarna, pita judul mapel penuh, kotak Kode+Nama+NIP & Kop Instansi 2 Logo.' },
    { id: 5, name: 'Template 5', subtitle: 'Bingkai Ganda Klasik (Ref. PDF 5)', desc: 'Triple border resmi formal, judul tegas, kotak Kode+Nama+NIP & Kop Instansi 2 Logo.' },
    { id: 6, name: 'Template 6', subtitle: 'Gelombang Daftar Nilai (Ref. PDF 6)', desc: 'Gelombang pita ganda + aksen emas, multi-emblem (Kab, Sekolah, Adiwiyata, SRA) & baris colon rapi.' }
  ];

  var DOC_TYPES = [
    'PERANGKAT PEMBELAJARAN',
    'MODUL PEMBELAJARAN',
    'MODUL AJAR DEEP LEARNING',
    'KALENDER PENDIDIKAN',
    'RINCIAN PEKAN EFEKTIF',
    'DAFTAR NILAI',
    'PROGRAM TAHUNAN & SEMESTER',
    'CAPAIAN & ALUR TUJUAN (CP–ATP)',
    'KKTP & ASESMEN',
    'JURNAL MENGAJAR & REFLEKSI',
    'PROGRAM LAYANAN BK',
    'MODUL KOKURIKULER'
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeSlug(s) {
    return String(s || 'Sampul').replace(/[^a-zA-Z0-9\-_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 64) || 'Sampul';
  }

  function findThemeBySubject(mapelName) {
    var raw = String(mapelName || '').trim().toLowerCase();
    if (!raw) return SUBJECT_THEMES[0];
    for (var i = 0; i < SUBJECT_THEMES.length; i++) {
      if (SUBJECT_THEMES[i].name.toLowerCase() === raw || SUBJECT_THEMES[i].slug === raw) return SUBJECT_THEMES[i];
    }
    for (var j = 0; j < SUBJECT_THEMES.length; j++) {
      var kws = SUBJECT_THEMES[j].keywords || [];
      for (var k = 0; k < kws.length; k++) {
        if (raw.indexOf(kws[k]) >= 0) return SUBJECT_THEMES[j];
      }
    }
    return SUBJECT_THEMES[15];
  }

  function getImageAssetPath(theme, basePrefix) {
    var pref = (basePrefix == null ? '' : String(basePrefix));
    return pref + 'assets/covers/' + (theme.imgFile || (theme.slug + '.jpg'));
  }

  function buildSvgFallbackDataUrl(theme) {
    var p = theme.primary, s = theme.secondary, bg = theme.softBg;
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 340">' +
      '<rect width="420" height="340" rx="28" fill="' + bg + '"/>' +
      '<circle cx="210" cy="145" r="100" fill="' + p + '" fill-opacity="0.14"/>' +
      '<text x="210" y="160" text-anchor="middle" font-size="88">' + theme.emoji + '</text>' +
      '<rect x="64" y="252" width="292" height="44" rx="22" fill="' + p + '"/>' +
      '<text x="210" y="280" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="14" fill="#ffffff">' + esc(theme.name.toUpperCase()) + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function buildQrSvg(text, size) {
    var sz = size || 58;
    try {
      if (typeof global.qrcode === 'function') {
        var qr = global.qrcode(0, 'M');
        qr.addData(String(text || 'SIM-SEKOLAH-PRO'));
        qr.make();
        return qr.createSvgTag({ cellSize: 2, margin: 1, scalable: true })
          .replace('<svg ', '<svg width="' + sz + '" height="' + sz + '" style="display:block;width:' + sz + 'px;height:' + sz + 'px;" ');
      }
    } catch (e) {}
    return '';
  }

  function formatIndoDate(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    if (!m) {
      var d = new Date();
      return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
    }
    return parseInt(m[3], 10) + ' ' + (months[parseInt(m[2], 10) - 1] || '') + ' ' + m[1];
  }

  function todayIso() {
    var d = new Date();
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function loadFavPrefs() {
    try { return JSON.parse(global.localStorage.getItem(FAV_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveFavPref(teacherKey, pref) {
    try {
      var all = loadFavPrefs();
      all[teacherKey || '_default'] = Object.assign({}, pref || {}, { savedAt: new Date().toISOString() });
      global.localStorage.setItem(FAV_KEY, JSON.stringify(all));
      return true;
    } catch (e) { return false; }
  }
  function getFavPref(teacherKey) {
    var all = loadFavPrefs();
    return all[teacherKey || '_default'] || all._default || null;
  }

  function loadCustomImages() {
    try { return JSON.parse(global.localStorage.getItem(CUSTOM_IMG_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveCustomImage(slug, dataUrl) {
    try {
      var all = loadCustomImages();
      if (!dataUrl) delete all[slug];
      else all[slug] = dataUrl;
      global.localStorage.setItem(CUSTOM_IMG_KEY, JSON.stringify(all));
      return true;
    } catch (e) { return false; }
  }

  function getDocSignPrefs(sch) {
    var city = (sch && (sch.city || sch.district || sch.kabupaten)) || 'Mojokerto';
    var dateIso = todayIso();
    try {
      var p = JSON.parse(global.localStorage.getItem('sim_doc_sign_prefs_v1') || 'null');
      if (p && p.city) city = p.city;
      if (p && p.dateIso) dateIso = p.dateIso;
    } catch (e) {}
    return { city: city, dateIso: dateIso };
  }
  function saveDocSignPrefs(city, dateIso) {
    try { global.localStorage.setItem('sim_doc_sign_prefs_v1', JSON.stringify({ city: city, dateIso: dateIso })); } catch (e) {}
  }

  function getTeacherRoster() {
    var list = [];
    var seen = {};
    var add = function (name, nip, subject, role, code) {
      var nm = String(name || '').trim();
      if (!nm) return;
      var k = (String(nip || '').replace(/\s+/g, '') || nm.toLowerCase());
      if (seen[k]) return;
      seen[k] = 1;
      list.push({ name: nm, nip: String(nip || '').trim(), subject: String(subject || '').trim(), role: String(role || '').trim(), code: String(code || '').trim() });
    };
    try {
      var S = global.SimStore;
      if (S && typeof S.getState === 'function') {
        var st = S.getState() || {};
        var sch = st.school || {};
        if (Array.isArray(st.staff)) {
          st.staff.forEach(function (m, idx) {
            if (!m) return;
            add(m.name || m.nama, m.nip, m.subject || m.mapel || m.mataPelajaran, m.role || m.jabatan, m.code || m.kode || m.noUrut || '');
          });
        }
        add(sch.teacherName, sch.teacherNip, sch.teacherMapel || '', 'Guru Aktif', sch.teacherCode || '');
      }
      if (global.S && global.S.boot) {
        var b = global.S.boot;
        if (Array.isArray(b.teachers)) {
          b.teachers.forEach(function (t) {
            add(t.name || t.nama, t.nip, t.subject || t.mapel, t.role || 'Guru', t.code || t.kode || '');
          });
        }
        add(b.name, b.nip, (b.school && b.school.teacher_mapel) || '', b.role || 'Guru', '');
      }
    } catch (e) {}
    return list;
  }

  function getSchoolDefaults() {
    var out = {
      schoolName: 'SMP NEGERI 1 GONDANG',
      address: 'Jl. Raya Karangkuten, Kec. Gondang, Kab. Mojokerto, Kode Pos 61372',
      phone: '(0321) 510041',
      email: 'smpn1gondangmojokerto@gmail.com',
      website: 'http://sekolah.mojokertokab.go.id/smpn1gondang',
      npsn: '20502646',
      nss: '201050316048',
      nis: '200480',
      city: 'Mojokerto',
      academicYear: '2026/2027',
      semester: 'Genap',
      headmasterName: "SUBA'I, S.Pd.",
      headmasterNip: '196812071997031003',
      teacherName: 'Ilyas, S.Pd.',
      teacherNip: '19690805 200701 1 026',
      teacherCode: '13',
      teacherMapel: 'Bahasa Indonesia',
      logoKab: 'assets/logo-kab.png',
      logoSekolah: 'assets/logo-sekolah.png'
    };
    try {
      var S = global.SimStore;
      if (S && typeof S.getState === 'function') {
        var sch = (S.getState() || {}).school || {};
        out.schoolName = sch.schoolName || out.schoolName;
        out.address = sch.address || out.address;
        out.phone = sch.phone || out.phone;
        out.email = sch.email || out.email;
        out.website = sch.website || out.website;
        out.npsn = sch.npsn || out.npsn;
        out.nss = sch.nss || out.nss;
        out.nis = sch.nis || out.nis;
        out.city = sch.city || sch.district || out.city;
        out.academicYear = sch.academicYear || out.academicYear;
        out.semester = sch.semester || out.semester;
        out.headmasterName = sch.headmasterName || sch.kepsekName || out.headmasterName;
        out.headmasterNip = sch.headmasterNip || sch.kepsekNip || out.headmasterNip;
        out.teacherName = sch.teacherName || out.teacherName;
        out.teacherNip = sch.teacherNip || out.teacherNip;
        out.teacherCode = sch.teacherCode || out.teacherCode;
        out.teacherMapel = sch.teacherMapel || out.teacherMapel;
        if (sch.logoKabUrl) out.logoKab = sch.logoKabUrl;
        if (sch.logoSekolahUrl || sch.logoUrl) out.logoSekolah = sch.logoSekolahUrl || sch.logoUrl;
      } else if (global.S && global.S.boot && global.S.boot.school) {
        var bs = global.S.boot.school;
        out.schoolName = bs.school_name || out.schoolName;
        out.address = bs.address || out.address;
        out.npsn = bs.npsn || out.npsn;
        out.city = bs.city || out.city;
        out.academicYear = bs.academic_year || out.academicYear;
        out.semester = bs.semester || out.semester;
        out.headmasterName = bs.headmaster_name || out.headmasterName;
        out.headmasterNip = bs.headmaster_nip || out.headmasterNip;
        out.teacherName = global.S.boot.name || bs.teacher_name || out.teacherName;
        out.teacherNip = global.S.boot.nip || bs.teacher_nip || out.teacherNip;
        out.teacherMapel = bs.teacher_mapel || out.teacherMapel;
        if (bs.logo_kab_url) out.logoKab = bs.logo_kab_url;
        if (bs.logo_url) out.logoSekolah = bs.logo_url;
      }
    } catch (e) {}
    return out;
  }

  function resolvePaperDims(paperSize) {
    return paperSize === 'F4'
      ? { label: 'F4 / Folio (215 × 330 mm)', wMm: 215, hMm: 330, cssSize: '215mm 330mm' }
      : { label: 'A4 (210 × 297 mm)', wMm: 210, hMm: 297, cssSize: '210mm 297mm' };
  }

  function buildIllustrationHtml(theme, cfg, extraStyle) {
    var customImgs = loadCustomImages();
    var imgSrc = cfg.customImg || customImgs[theme.slug] || getImageAssetPath(theme, cfg.assetBase || '');
    var fallback = buildSvgFallbackDataUrl(theme);
    return '<img src="' + esc(imgSrc) + '" alt="Ilustrasi ' + esc(theme.name) + '" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'' + fallback + '\';}" style="display:block;object-fit:contain;' + (extraStyle || '') + '" />';
  }

  function buildQrCornerHtml(cfg, theme) {
    if (!cfg.showQr) return '';
    var payload = 'SAH-SAMPUL|' + cfg.schoolName + '|' + cfg.mapel + '|KLS:' + cfg.kelas + '|' + cfg.teacherName + '|NIP:' + (cfg.teacherNip || '-') + '|TP:' + cfg.academicYear + '|' + cfg.dateIso;
    var svg = buildQrSvg(payload, 52);
    if (!svg) return '';
    return '<div style="display:inline-flex;flex-direction:column;align-items:center;padding:3px;border:1px solid ' + theme.primary + '55;border-radius:6px;background:#fff;flex-shrink:0;">' +
      svg +
      '<span style="font-size:6.5px;font-weight:800;color:' + theme.primary + ';letter-spacing:.3px;">QR SAH</span>' +
    '</div>';
  }

  // Kotak Kode + Nama Guru + NIP khas Ref. PDF 3, 4, 5
  function buildTeacherCodeBoxHtml(cfg, theme, eco) {
    var barBg = eco ? '#f1f5f9' : '#22ff22';
    var codeBg = eco ? '#e2e8f0' : '#ffea00';
    return '<div style="display:flex;align-items:stretch;width:82%;margin:10px auto 12px;border:2px solid #0f172a;background:#fff;">' +
      '<div style="width:52px;background:' + codeBg + ';border-right:2px solid #0f172a;display:flex;align-items:center;justify-content:center;font-weight:900;font-style:italic;font-size:20px;color:#0f172a;padding:6px;">' +
        esc(cfg.teacherCode || '—') +
      '</div>' +
      '<div style="flex:1;background:' + barBg + ';display:flex;flex-direction:column;">' +
        '<div style="border-bottom:2px solid #0f172a;padding:6px 10px;text-align:center;font-weight:900;font-style:italic;font-size:15px;color:#0f172a;">' + esc(cfg.teacherName) + '</div>' +
        '<div style="padding:5px 10px;text-align:center;font-weight:800;font-style:italic;font-size:13px;color:#0f172a;">NIP. ' + esc(cfg.teacherNip || '-') + '</div>' +
      '</div>' +
    '</div>';
  }

  // Kop Instansi Resmi 2 Logo di bawah khas Ref. PDF 3, 4, 5
  function buildBottomInstitutionFooterHtml(cfg, theme) {
    var yrMatch = String(cfg.academicYear || '').match(/(\d{4})/);
    var tahunLbl = yrMatch ? yrMatch[1] : String(new Date().getFullYear());
    return '<div style="border-top:3px dashed #0f172a;padding-top:8px;margin-top:auto;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
        '<img src="' + esc(cfg.logoKab || 'assets/logo-kab.png') + '" alt="Logo Kab" onerror="this.style.visibility=\'hidden\'" style="width:62px;height:68px;object-fit:contain;flex-shrink:0;" />' +
        '<div style="flex:1;text-align:center;line-height:1.28;color:#0f172a;">' +
          '<div style="font-family:Georgia,serif;font-weight:800;font-size:12.5px;text-transform:uppercase;">PEMERINTAH KABUPATEN ' + esc((cfg.city || 'MOJOKERTO').toUpperCase()) + '</div>' +
          '<div style="font-family:Georgia,serif;font-weight:800;font-size:12px;text-transform:uppercase;">DINAS PENDIDIKAN</div>' +
          '<div style="font-family:Georgia,serif;font-weight:900;font-size:14.5px;text-transform:uppercase;">' + esc(cfg.schoolName) + '</div>' +
          '<div style="font-size:8.5px;margin-top:2px;">' + esc(cfg.address) + (cfg.phone ? ' • Telp. ' + esc(cfg.phone) : '') + '</div>' +
          (cfg.email ? '<div style="font-size:8px;font-style:italic;color:#1d4ed8;">Email: ' + esc(cfg.email) + '</div>' : '') +
          (cfg.website ? '<div style="font-size:8px;font-style:italic;color:#1d4ed8;">' + esc(cfg.website) + '</div>' : '') +
          '<div style="font-size:9px;font-weight:800;color:#b91c1c;margin-top:2px;">' +
            'NPSN. ' + esc(cfg.npsn || '-') +
            (cfg.nss ? ' &nbsp;&nbsp; NSS. ' + esc(cfg.nss) : '') +
            (cfg.nis ? ' &nbsp;&nbsp; NIS. ' + esc(cfg.nis) : '') +
          '</div>' +
          '<div style="font-size:13px;font-weight:900;margin-top:2px;">TAHUN ' + esc(tahunLbl) + '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex-shrink:0;">' +
          '<img src="' + esc(cfg.logoSekolah || 'assets/logo-sekolah.png') + '" alt="Logo Sekolah" onerror="this.style.visibility=\'hidden\'" style="width:62px;height:68px;object-fit:contain;" />' +
          buildQrCornerHtml(cfg, theme) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Inline emblem badge untuk Template 6 (Adiwiyata & Sekolah Ramah Anak)
  function buildAdiwiyataBadgeSvg() {
    return '<svg viewBox="0 0 110 96" style="width:58px;height:52px;flex-shrink:0;">' +
      '<circle cx="55" cy="44" r="32" fill="none" stroke="#15803d" stroke-width="2.5"/>' +
      '<path d="M55 62 L55 34 M55 44 L42 32 M55 40 L68 29 M55 50 L40 46 M55 48 L70 44" stroke="#15803d" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="42" cy="30" rx="8" ry="4" transform="rotate(-35 42 30)" fill="#22c55e"/>' +
      '<ellipse cx="68" cy="28" rx="8" ry="4" transform="rotate(30 68 28)" fill="#16a34a"/>' +
      '<ellipse cx="55" cy="22" rx="7" ry="4" fill="#15803d"/>' +
      '<path d="M22 68 Q55 80 88 68 L84 82 Q55 92 26 82 Z" fill="#0f172a"/>' +
      '<text x="55" y="12" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="9.5" fill="#0f172a">ADIWIYATA</text>' +
      '<text x="55" y="80" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="6.8" fill="#ffffff">SEKOLAH PEDULI</text>' +
    '</svg>';
  }

  function buildSraBadgeSvg() {
    return '<svg viewBox="0 0 110 96" style="width:58px;height:52px;flex-shrink:0;">' +
      '<circle cx="55" cy="24" r="9" fill="#eab308"/>' +
      '<path d="M28 50 Q42 28 55 48 Q68 28 82 50" fill="none" stroke="#0284c7" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M36 58 Q55 34 74 58" fill="none" stroke="#16a34a" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M28 56 Q44 68 55 60 Q66 68 82 56" fill="none" stroke="#db2777" stroke-width="4" stroke-linecap="round"/>' +
      '<text x="55" y="79" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="8.5" fill="#0f172a">SEKOLAH</text>' +
      '<text x="55" y="90" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="8.5" fill="#0f172a">RAMAH ANAK</text>' +
    '</svg>';
  }

  /**
   * Menghasilkan HTML 1 halaman sampul (Template 1–6) sesuai referensi asli SMPN 1 Gondang.
   */
  function buildCoverPageHtml(rawCfg) {
    var defSch = getSchoolDefaults();
    var sign = getDocSignPrefs(defSch);
    var cfg = Object.assign({
      templateId: 1,
      docType: 'PERANGKAT PEMBELAJARAN',
      mapel: defSch.teacherMapel || 'Bahasa Indonesia',
      kelas: 'VII',
      fase: 'Fase D',
      semester: defSch.semester || 'Genap',
      academicYear: defSch.academicYear || '2026/2027',
      teacherName: defSch.teacherName,
      teacherNip: defSch.teacherNip,
      teacherCode: defSch.teacherCode,
      schoolName: defSch.schoolName,
      address: defSch.address,
      phone: defSch.phone,
      email: defSch.email,
      website: defSch.website,
      npsn: defSch.npsn,
      nss: defSch.nss,
      nis: defSch.nis,
      city: defSch.city,
      headmasterName: defSch.headmasterName,
      headmasterNip: defSch.headmasterNip,
      logoKab: defSch.logoKab,
      logoSekolah: defSch.logoSekolah,
      signCity: sign.city,
      dateIso: sign.dateIso,
      paperSize: 'A4',
      ecoPrint: false,
      showQr: true,
      customImg: '',
      assetBase: ''
    }, rawCfg || {});

    var theme = findThemeBySubject(cfg.mapel);
    if (!cfg.title) cfg.title = theme.title;
    if (!cfg.subtitle) cfg.subtitle = theme.subtitle;

    var tpl = parseInt(cfg.templateId, 10) || 1;
    var eco = Boolean(cfg.ecoPrint);
    var paper = resolvePaperDims(cfg.paperSize);
    var p = eco ? '#0f172a' : theme.primary;
    var s = eco ? '#475569' : theme.secondary;
    var acc = eco ? '#64748b' : theme.accent;
    var baseBox = 'box-sizing:border-box;position:relative;overflow:hidden;width:100%;max-width:' + paper.wMm + 'mm;min-height:' + Math.round(paper.hMm * 0.87) + 'mm;max-height:' + Math.round(paper.hMm * 0.90) + 'mm;margin:0 auto;font-family:"Segoe UI",Calibri,Arial,sans-serif;display:flex;flex-direction:column;-webkit-print-color-adjust:exact;print-color-adjust:exact;';

    var docParts = String(cfg.docType || 'PERANGKAT PEMBELAJARAN').split(/\s+/);
    var docWord1 = docParts[0] || 'PERANGKAT';
    var docWordRest = docParts.slice(1).join(' ') || 'PEMBELAJARAN';
    var bodyInner = '';

    if (tpl === 1) {
      // TEMPLATE 1 — Ref. PDF 1 (Vibrant Canva Ceria)
      var t1Bg = eco ? '#ffffff' : (theme.brightBg || '#dce62b');
      bodyInner =
        '<div style="' + baseBox + 'background:' + t1Bg + ';padding:10mm 12mm 12mm;color:#0f172a;' + (eco ? 'border:3px solid #0f172a;' : '') + '">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px;">' +
            '<div style="display:inline-flex;align-items:center;gap:8px;">' +
              '<img src="' + esc(cfg.logoSekolah) + '" alt="Logo" onerror="this.style.visibility=\'hidden\'" style="width:48px;height:52px;object-fit:contain;background:#fff;border-radius:8px;padding:2px;" />' +
              '<span style="background:#ffffff;color:#0f172a;font-weight:800;font-size:13px;padding:5px 14px;border-radius:999px;box-shadow:0 2px 8px rgba(15,23,42,.12);">' + esc(cfg.schoolName) + '</span>' +
            '</div>' +
            buildQrCornerHtml(cfg, theme) +
          '</div>' +
          '<div style="text-align:center;margin:8px 0 6px;">' +
            '<div style="font-size:50px;font-weight:900;line-height:.98;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;">' + esc(docWord1) + '</div>' +
            '<div style="font-size:29px;font-weight:900;line-height:1.1;letter-spacing:1px;color:#0f172a;text-transform:uppercase;margin-top:6px;">' + esc(docWordRest) + '</div>' +
          '</div>' +
          '<div style="text-align:center;margin:10px 0 6px;">' +
            '<span style="display:inline-block;background:#ffffff;color:' + p + ';font-size:20px;font-weight:900;padding:8px 26px;border-radius:14px;box-shadow:0 4px 14px rgba(15,23,42,.12);">' + esc(cfg.title) + '</span>' +
          '</div>' +
          '<div style="text-align:center;font-size:14.5px;font-weight:700;color:#0f172a;margin-top:6px;">Untuk SMP/MTs Kelas ' + esc(cfg.kelas) + ' • Semester ' + esc(cfg.semester) + ' • TP ' + esc(cfg.academicYear) + '</div>' +
          '<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:12px 0;">' +
            '<div style="background:#ffffff;padding:12px;border-radius:26px;box-shadow:0 12px 28px rgba(15,23,42,.14);">' +
              buildIllustrationHtml(theme, cfg, 'width:290px;height:270px;border-radius:18px;background:#fff;') +
            '</div>' +
          '</div>' +
          '<div style="width:78%;margin:0 auto;background:#ffffff;border:2px solid ' + p + ';border-radius:16px;padding:12px 18px;text-align:center;box-shadow:0 6px 18px rgba(15,23,42,.12);">' +
            '<div style="font-size:12px;color:#334155;font-weight:600;">Disusun oleh:</div>' +
            '<div style="font-size:17px;font-weight:900;color:#0f172a;margin-top:2px;">' + esc(cfg.teacherName) + '</div>' +
            (cfg.teacherNip ? '<div style="font-size:11.5px;font-weight:700;color:' + p + ';margin-top:1px;">NIP. ' + esc(cfg.teacherNip) + '</div>' : '') +
          '</div>' +
        '</div>';
    } else if (tpl === 2) {
      // TEMPLATE 2 — Ref. PDF 2 (Krem Minimalis Geometris)
      var cBg = eco ? '#ffffff' : '#fcf6e8';
      var c1 = eco ? '#334155' : s;
      var c2 = eco ? '#0f172a' : p;
      var c3 = eco ? '#cbd5e1' : '#f1d4b5';
      bodyInner =
        '<div style="' + baseBox + 'background:' + cBg + ';padding:10mm 14mm 12mm;color:#0f172a;' + (eco ? 'border:1.5px solid #cbd5e1;' : '') + '">' +
          '<!-- Dekorasi sudut geometris khas Ref. PDF 2 -->' +
          '<div style="position:absolute;top:0;left:0;width:72px;height:46px;pointer-events:none;">' +
            '<div style="height:8px;width:68px;background:' + acc + ';margin-bottom:5px;"></div>' +
            '<div style="height:10px;width:62px;background:' + c1 + ';margin-bottom:5px;"></div>' +
            '<div style="height:8px;width:48px;background:' + c3 + ';margin-bottom:5px;"></div>' +
            '<div style="height:7px;width:66px;background:' + c2 + ';"></div>' +
          '</div>' +
          '<div style="position:absolute;top:0;right:0;width:96px;height:96px;pointer-events:none;">' +
            '<div style="position:absolute;top:0;right:0;width:82px;height:7px;background:' + c1 + ';"></div>' +
            '<div style="position:absolute;top:14px;right:14px;width:16px;height:44px;background:' + c1 + ';"></div>' +
            '<div style="position:absolute;top:12px;right:38px;width:28px;height:14px;background:' + c2 + ';"></div>' +
            '<div style="position:absolute;top:38px;right:40px;width:30px;height:12px;background:' + c3 + ';"></div>' +
          '</div>' +
          '<div style="position:absolute;bottom:0;left:0;width:98px;height:128px;pointer-events:none;">' +
            '<div style="position:absolute;bottom:0;left:0;width:10px;height:120px;background:' + c1 + ';"></div>' +
            '<div style="position:absolute;bottom:14px;left:22px;width:22px;height:48px;background:' + c3 + ';"></div>' +
            '<div style="position:absolute;bottom:48px;left:52px;width:24px;height:42px;background:' + c1 + ';"></div>' +
            '<div style="position:absolute;bottom:14px;left:84px;width:36px;height:18px;background:' + c2 + ';"></div>' +
          '</div>' +
          '<div style="position:relative;z-index:2;text-align:center;margin-top:4px;">' +
            '<img src="' + esc(cfg.logoSekolah) + '" alt="Logo" onerror="this.style.visibility=\'hidden\'" style="width:62px;height:66px;object-fit:contain;margin:0 auto 6px;display:block;" />' +
            '<div style="font-size:13px;font-weight:900;letter-spacing:1.4px;color:#451a03;text-transform:uppercase;">' + esc(cfg.schoolName) + '</div>' +
            '<div style="font-size:38px;font-weight:900;color:' + c1 + ';line-height:1.06;margin-top:8px;">' + esc(docWord1) + '</div>' +
            '<div style="font-size:36px;font-weight:900;color:' + c2 + ';line-height:1.06;">' + esc(docWordRest) + '</div>' +
            '<div style="font-size:18px;font-weight:900;letter-spacing:1px;color:' + c1 + ';text-transform:uppercase;margin-top:8px;">' + esc(cfg.title) + '</div>' +
          '</div>' +
          '<div style="position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center;padding:12px 0;">' +
            '<div style="padding:14px;border-radius:42% 58% 52% 48% / 44% 46% 54% 56%;background:' + (eco ? '#f8fafc' : c3) + ';display:flex;align-items:center;justify-content:center;">' +
              buildIllustrationHtml(theme, cfg, 'width:250px;height:235px;border-radius:24px;background:#fff;padding:6px;') +
            '</div>' +
          '</div>' +
          '<div style="position:relative;z-index:2;text-align:center;">' +
            '<div style="font-size:15px;font-weight:800;color:' + c1 + ';">Semester ' + esc(cfg.semester) + '</div>' +
            '<div style="font-size:23px;font-weight:900;color:' + c1 + ';margin-bottom:10px;">Tahun ' + esc(cfg.academicYear) + '</div>' +
            '<div style="display:inline-block;min-width:250px;padding:10px 26px;border-radius:22px;border:2.5px dotted ' + c2 + ';background:' + (eco ? '#fff' : '#fdeccb') + ';">' +
              '<div style="font-size:11.5px;font-weight:700;color:#451a03;">Disusun oleh</div>' +
              '<div style="font-size:16px;font-weight:900;color:#451a03;margin-top:2px;">' + esc(cfg.teacherName) + '</div>' +
              (cfg.teacherNip ? '<div style="font-size:10.5px;font-weight:700;color:' + c2 + ';">NIP. ' + esc(cfg.teacherNip) + '</div>' : '') +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:10px;padding:0 8px;">' +
              buildQrCornerHtml(cfg, theme) +
              '<div style="font-size:16px;font-weight:900;color:' + c1 + ';margin-left:auto;">Kelas ' + esc(cfg.kelas) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    } else if (tpl === 3) {
      // TEMPLATE 3 — Ref. PDF 3 (Klasik Modern Garis Gelombang)
      var waveLineColor = eco ? '#94a3b8' : '#d946ef';
      var waveCyan = eco ? '#cbd5e1' : '#38bdf8';
      var waveLines = '';
      for (var wi = 0; wi < 12; wi++) {
        var ox = -18 + wi * 11;
        waveLines += '<path d="M' + ox + ',0 C' + (ox + 160) + ',260 ' + (ox - 60) + ',520 ' + (ox + 95) + ',900" fill="none" stroke="' + (wi % 2 === 0 ? waveLineColor : waveCyan) + '" stroke-width="1.4" opacity="0.48"/>';
      }
      bodyInner =
        '<div style="' + baseBox + 'background:#ffffff;padding:12mm 14mm 10mm;color:#0f172a;border:1px solid #cbd5e1;">' +
          '<svg viewBox="0 0 320 900" preserveAspectRatio="none" style="position:absolute;top:0;left:0;width:44%;height:100%;pointer-events:none;z-index:0;">' + waveLines + '</svg>' +
          '<div style="position:relative;z-index:2;text-align:center;margin-top:6px;">' +
            '<div style="font-size:38px;font-weight:900;line-height:1.05;color:#0f172a;font-family:Impact,\'Arial Narrow\',Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase;">' + esc(docWord1) + '<br>' + esc(docWordRest) + '</div>' +
            '<div style="font-size:34px;font-weight:900;color:' + (eco ? '#0f172a' : p) + ';font-family:Georgia,serif;margin-top:8px;">' + esc(cfg.title) + '</div>' +
            '<div style="font-size:21px;font-weight:900;color:' + (eco ? '#334155' : '#16a34a') + ';margin-top:6px;text-transform:uppercase;">KELAS ' + esc(cfg.kelas) + '</div>' +
            '<div style="font-size:22px;font-style:italic;font-weight:700;font-family:Georgia,serif;color:#0f172a;margin-top:4px;">Tahun Pelajaran ' + esc(cfg.academicYear) + '</div>' +
          '</div>' +
          '<div style="position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center;padding:8px 0;">' +
            buildIllustrationHtml(theme, cfg, 'width:255px;height:245px;border-radius:20px;background:#fff;padding:6px;box-shadow:0 8px 24px rgba(15,23,42,.1);') +
          '</div>' +
          '<div style="position:relative;z-index:2;">' +
            buildTeacherCodeBoxHtml(cfg, theme, eco) +
            buildBottomInstitutionFooterHtml(cfg, theme) +
          '</div>' +
        '</div>';
    } else if (tpl === 4) {
      // TEMPLATE 4 — Ref. PDF 4 (Bingkai Tegas Pita Mapel)
      var frameCol = eco ? '#0f172a' : '#22c55e';
      var ribbonCol = eco ? '#e2e8f0' : theme.primary;
      bodyInner =
        '<div style="' + baseBox + 'background:#ffffff;padding:12mm 14mm 10mm;color:#0f172a;border:12px solid ' + frameCol + ';">' +
          '<div style="text-align:center;margin-top:6px;">' +
            '<div style="font-family:Georgia,serif;font-size:29px;font-weight:900;letter-spacing:.6px;color:#0f172a;text-transform:uppercase;">' + esc(cfg.docType) + '</div>' +
            '<div style="font-family:Georgia,serif;font-size:20px;font-weight:800;color:#0f172a;margin-top:6px;text-transform:uppercase;">' + esc(cfg.schoolName) + '</div>' +
            '<div style="font-family:Georgia,serif;font-size:17px;font-weight:800;color:#0f172a;margin-top:4px;">TAHUN PELAJARAN ' + esc(cfg.academicYear) + '</div>' +
          '</div>' +
          '<div style="background:' + ribbonCol + ';color:' + (eco ? '#0f172a' : '#ffffff') + ';text-align:center;padding:10px 16px;margin:14px -14mm 8px;font-family:Georgia,serif;font-size:28px;font-weight:900;">' +
            esc(cfg.title) +
          '</div>' +
          '<div style="text-align:center;">' +
            '<div style="font-size:11.5px;font-weight:800;letter-spacing:1.2px;color:#334155;text-transform:uppercase;">SEMESTER ' + esc(cfg.semester) + '</div>' +
            '<div style="font-family:Georgia,serif;font-size:24px;font-weight:900;color:#0f172a;margin-top:4px;text-transform:uppercase;">KELAS ' + esc(cfg.kelas) + '</div>' +
          '</div>' +
          '<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:10px 0;">' +
            '<div style="padding:10px;background:' + (eco ? '#fff' : theme.softBg) + ';border-radius:18px;border:1.5px solid ' + p + '33;">' +
              buildIllustrationHtml(theme, cfg, 'width:240px;height:225px;border-radius:12px;background:#fff;') +
            '</div>' +
          '</div>' +
          buildTeacherCodeBoxHtml(cfg, theme, eco) +
          buildBottomInstitutionFooterHtml(cfg, theme) +
        '</div>';
    } else if (tpl === 5) {
      // TEMPLATE 5 — Ref. PDF 5 (Formal Bingkai Ganda Klasik)
      bodyInner =
        '<div style="' + baseBox + 'background:#ffffff;padding:12mm 13mm 10mm;color:#0f172a;border:4px solid #0f172a;outline:1.5px solid #0f172a;outline-offset:-7px;">' +
          '<div style="border:1px solid #0f172a;padding:10mm 10mm 8mm;display:flex;flex-direction:column;flex:1;">' +
            '<div style="text-align:center;margin-top:4px;">' +
              '<div style="font-family:Georgia,serif;font-size:32px;font-weight:900;line-height:1.12;color:#0f172a;text-transform:uppercase;">' + esc(cfg.docType) + '</div>' +
              '<div style="font-family:Georgia,serif;font-size:22px;font-weight:900;color:' + p + ';margin-top:8px;">' + esc(cfg.title) + '</div>' +
              '<div style="font-family:Georgia,serif;font-size:19px;font-weight:900;color:#0f172a;margin-top:6px;text-transform:uppercase;">KELAS ' + esc(cfg.kelas) + ' • SEMESTER ' + esc(cfg.semester.toUpperCase()) + '</div>' +
              '<div style="font-family:Georgia,serif;font-size:19px;font-weight:900;color:#0f172a;margin-top:4px;">TAHUN PELAJARAN ' + esc(cfg.academicYear) + '</div>' +
            '</div>' +
            '<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:10px 0;">' +
              '<div style="padding:10px;background:' + (eco ? '#fff' : theme.softBg) + ';border-radius:16px;">' +
                buildIllustrationHtml(theme, cfg, 'width:240px;height:225px;border-radius:12px;background:#fff;') +
              '</div>' +
            '</div>' +
            buildTeacherCodeBoxHtml(cfg, theme, eco) +
            buildBottomInstitutionFooterHtml(cfg, theme) +
          '</div>' +
        '</div>';
    } else {
      // TEMPLATE 6 — Ref. PDF 6 (Gelombang Ungu/Mapel + Emas Daftar Nilai)
      var t6Primary = eco ? '#334155' : (cfg.mapel === 'Lintas Mapel' ? '#581c87' : p);
      var t6Gold = eco ? '#94a3b8' : '#eab308';
      var colonRows = [
        ['MAPEL', cfg.title],
        ['KELAS', cfg.kelas],
        ['SEMESTER', cfg.semester],
        ['TAHUN PELAJARAN', cfg.academicYear],
        ['NAMA GURU', cfg.teacherName],
        ['NIP', cfg.teacherNip || '-']
      ];
      bodyInner =
        '<div style="' + baseBox + 'background:#ffffff;color:#0f172a;border:3px solid ' + t6Primary + ';border-radius:14px;">' +
          '<!-- Top flowing ribbon -->' +
          '<svg viewBox="0 0 800 105" preserveAspectRatio="none" style="display:block;width:100%;height:78px;">' +
            '<path d="M0,0 L800,0 L800,26 C620,6 450,82 0,92 Z" fill="' + t6Primary + '"/>' +
            '<path d="M0,92 C450,82 620,6 800,26 L800,40 C610,20 430,96 0,104 Z" fill="' + t6Gold + '"/>' +
          '</svg>' +
          '<div style="padding:0 12mm;display:flex;flex-direction:column;flex:1;position:relative;z-index:2;">' +
            '<!-- Multi-emblem row (Logo Kab, Logo Sekolah, Adiwiyata, SRA) -->' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:14px;margin:2px 0 12px;flex-wrap:wrap;">' +
              '<img src="' + esc(cfg.logoKab || 'assets/logo-kab.png') + '" alt="Logo Kab" onerror="this.style.visibility=\'hidden\'" style="width:54px;height:60px;object-fit:contain;" />' +
              '<img src="' + esc(cfg.logoSekolah || 'assets/logo-sekolah.png') + '" alt="Logo Sekolah" onerror="this.style.visibility=\'hidden\'" style="width:54px;height:60px;object-fit:contain;" />' +
              buildAdiwiyataBadgeSvg() +
              buildSraBadgeSvg() +
            '</div>' +
            '<div style="text-align:center;">' +
              '<div style="font-size:36px;font-weight:900;letter-spacing:1.2px;color:#0f172a;text-transform:uppercase;">' + esc(cfg.docType) + '</div>' +
              '<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin:6px auto 12px;width:72%;">' +
                '<span style="flex:1;height:2px;background:' + t6Gold + ';"></span>' +
                '<span style="width:10px;height:10px;background:' + t6Primary + ';transform:rotate(45deg);display:inline-block;"></span>' +
                '<span style="flex:1;height:2px;background:' + t6Gold + ';"></span>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;justify-content:center;margin:2px 0 12px;">' +
              buildIllustrationHtml(theme, cfg, 'width:195px;height:175px;border-radius:16px;border:2px solid ' + t6Gold + ';padding:5px;background:#fff;') +
            '</div>' +
            '<table style="width:86%;margin:4px auto 10px;border-collapse:collapse;font-size:13px;color:#0f172a;">' +
              colonRows.map(function (r) {
                return '<tr>' +
                  '<td style="padding:5.5px 6px 5.5px 0;font-weight:900;width:39%;letter-spacing:.3px;">' + esc(r[0]) + '</td>' +
                  '<td style="padding:5.5px 6px;font-weight:900;width:4%;">:</td>' +
                  '<td style="padding:5.5px 0;font-weight:700;border-bottom:1.5px dotted #94a3b8;">' + esc(r[1]) + '</td>' +
                '</tr>';
              }).join('') +
            '</table>' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin:8px auto 6px;width:76%;">' +
              '<span style="flex:1;height:2px;background:' + t6Gold + ';"></span>' +
              '<span style="color:' + t6Gold + ';font-size:18px;">&#10045;</span>' +
              '<span style="flex:1;height:2px;background:' + t6Gold + ';"></span>' +
            '</div>' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:14px;margin-top:2px;">' +
              '<div style="text-align:center;">' +
                '<div style="font-size:24px;font-weight:900;color:#0f172a;letter-spacing:.8px;text-transform:uppercase;">' + esc(cfg.schoolName) + '</div>' +
                '<div style="font-size:9.5px;color:#475569;">' + esc(cfg.city) + ' • ' + esc(formatIndoDate(cfg.dateIso)) + '</div>' +
              '</div>' +
              buildQrCornerHtml(cfg, theme) +
            '</div>' +
          '</div>' +
          '<!-- Bottom flowing ribbon -->' +
          '<svg viewBox="0 0 800 95" preserveAspectRatio="none" style="display:block;width:100%;height:70px;margin-top:auto;">' +
            '<path d="M0,12 C210,82 540,4 800,72 L800,95 L0,95 Z" fill="' + t6Gold + '"/>' +
            '<path d="M0,28 C210,94 540,18 800,82 L800,95 L0,95 Z" fill="' + t6Primary + '"/>' +
          '</svg>' +
        '</div>';
    }

    return '<div class="sim-cover-sheet" data-cover-tpl="' + tpl + '" data-cover-mapel="' + esc(theme.name) + '">' + bodyInner + '</div>';
  }

  function printCoverHtml(cfg) {
    var paper = resolvePaperDims(cfg.paperSize);
    var coverHtml = buildCoverPageHtml(cfg);
    var titleTxt = safeSlug('Sampul_' + cfg.mapel + '_Kelas_' + cfg.kelas + '_T' + cfg.templateId);
    if (global.UnifiedBridge && typeof global.UnifiedBridge.printHtml === 'function') {
      global.UnifiedBridge.printHtml(coverHtml, false, titleTxt, {
        hideHeader: true, hideFooter: true, pageSize: paper.cssSize, margin: '0mm'
      });
      return;
    }
    var w = global.open('', '_blank', 'width=900,height=1000');
    if (!w) return;
    w.document.write(
      '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(titleTxt) + '</title>' +
      '<style>@page{size:' + paper.cssSize + ';margin:0;}body{margin:0;padding:0;background:#fff;}</style>' +
      '</head><body>' + coverHtml + '<script>window.onload=function(){window.print();};</script></body></html>'
    );
    w.document.close();
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 400);
  }

  function exportCoverToWord(cfg) {
    var theme = findThemeBySubject(cfg.mapel);
    var fname = safeSlug('Sampul_' + cfg.mapel + '_Kelas_' + cfg.kelas + '_T' + cfg.templateId) + '.doc';
    var customImgs = loadCustomImages();
    var imgUrl = cfg.customImg || customImgs[theme.slug] || getImageAssetPath(theme, cfg.assetBase || '');
    var embedImg = function (url) {
      return new Promise(function (resolve) {
        if (!url || /^data:/i.test(url)) return resolve(url || '');
        if (typeof global.fetch !== 'function') return resolve(url);
        global.fetch(url).then(function (r) {
          if (!r.ok) return resolve('');
          return r.blob().then(function (b) {
            var fr = new FileReader();
            fr.onload = function () { resolve(fr.result || ''); };
            fr.onerror = function () { resolve(''); };
            fr.readAsDataURL(b);
          });
        }).catch(function () { resolve(''); });
      });
    };
    return Promise.all([embedImg(imgUrl), embedImg(cfg.logoKab), embedImg(cfg.logoSekolah)]).then(function (res) {
      var c2 = Object.assign({}, cfg, {
        customImg: res[0] || buildSvgFallbackDataUrl(theme),
        logoKab: res[1] || cfg.logoKab,
        logoSekolah: res[2] || cfg.logoSekolah
      });
      var paper = resolvePaperDims(cfg.paperSize);
      var htmlDoc =
        '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
        '<head><meta charset="utf-8"><title>' + esc(cfg.title || theme.title) + '</title>' +
        '<style>@page WordSection1{size:' + paper.wMm + 'mm ' + paper.hMm + 'mm;margin:8mm;}div.WordSection1{page:WordSection1;}body{font-family:Calibri,Arial,sans-serif;}</style></head>' +
        '<body><div class="WordSection1">' + buildCoverPageHtml(c2) + '</div></body></html>';
      downloadBlob(new Blob(['\ufeff' + htmlDoc], { type: 'application/msword;charset=utf-8' }), fname);
      return { ok: true, filename: fname };
    });
  }

  function resizeUploadedImage(file, maxDim, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        var ctx2 = cv.getContext('2d');
        ctx2.fillStyle = '#ffffff';
        ctx2.fillRect(0, 0, w, h);
        ctx2.drawImage(img, 0, 0, w, h);
        cb(null, cv.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = function () { cb(new Error('File gambar tidak dapat dibaca.')); };
      img.src = fr.result;
    };
    fr.onerror = function () { cb(new Error('Gagal membaca file.')); };
    fr.readAsDataURL(file);
  }

  /**
   * Membangun Studio Interaktif Template Sampul Perangkat Ajar (Template 1–6) di container.
   */
  function mountCoverStudio(container, opts) {
    if (!container) return;
    opts = opts || {};
    var notify = typeof opts.toast === 'function'
      ? opts.toast
      : function (t, m) { if (global.SimUI && global.SimUI.toast) global.SimUI.toast(t, m, 'SAMPUL'); };

    var sch = getSchoolDefaults();
    var roster = getTeacherRoster();
    var sign = getDocSignPrefs(sch);
    var teacherKey = (sch.teacherNip || sch.teacherName || '_default').replace(/\s+/g, '');
    var fav = getFavPref(teacherKey) || {};
    var initTheme = findThemeBySubject(opts.defaultMapel || fav.mapel || sch.teacherMapel || 'Bahasa Indonesia');

    var state = {
      templateId: fav.templateId || 1,
      docType: opts.defaultDocType || fav.docType || DOC_TYPES[0],
      mapel: initTheme.name,
      title: initTheme.title,
      subtitle: initTheme.subtitle,
      kelas: opts.defaultKelas || fav.kelas || 'VII',
      fase: 'Fase D',
      semester: sch.semester || 'Genap',
      academicYear: sch.academicYear || '2026/2027',
      teacherName: sch.teacherName,
      teacherNip: sch.teacherNip,
      teacherCode: fav.teacherCode || sch.teacherCode || '13',
      schoolName: sch.schoolName,
      address: sch.address,
      phone: sch.phone,
      email: sch.email,
      website: sch.website,
      npsn: sch.npsn,
      nss: sch.nss,
      nis: sch.nis,
      city: sch.city,
      headmasterName: sch.headmasterName,
      headmasterNip: sch.headmasterNip,
      logoKab: sch.logoKab,
      logoSekolah: sch.logoSekolah,
      signCity: sign.city,
      dateIso: sign.dateIso,
      paperSize: fav.paperSize || 'A4',
      ecoPrint: Boolean(fav.ecoPrint),
      showQr: fav.showQr !== false,
      assetBase: opts.assetBase || '',
      customImg: ''
    };

    var classChoices = ['VII', 'VIII', 'IX', 'VII & IX', 'VII–IX'].concat(
      ['VII', 'VIII', 'IX'].reduce(function (acc, k) {
        ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach(function (h) { acc.push(k + '-' + h); });
        return acc;
      }, [])
    );

    var tplCardsHtml = TEMPLATES.map(function (t) {
      return '<button type="button" class="cv-tpl-btn' + (t.id === state.templateId ? ' is-active' : '') + '" data-cv-tpl="' + t.id + '">' +
        '<strong>' + esc(t.name) + '</strong>' +
        '<span>' + esc(t.subtitle) + '</span>' +
      '</button>';
    }).join('');

    var mapelOptsHtml = SUBJECT_THEMES.map(function (m) {
      return '<option value="' + esc(m.name) + '"' + (m.name === state.mapel ? ' selected' : '') + '>' + m.emoji + ' ' + esc(m.name) + '</option>';
    }).join('');

    var teacherOptsHtml = '<option value="">— Pilih dari Data Guru (otomatis isi NIP &amp; Mapel) —</option>' +
      roster.map(function (t, i) {
        return '<option value="' + i + '">' + esc(t.name) + (t.subject ? ' • ' + esc(t.subject) : '') + (t.nip ? ' (' + esc(t.nip) + ')' : '') + '</option>';
      }).join('');

    var docTypeOptsHtml = DOC_TYPES.map(function (dt) {
      return '<option value="' + esc(dt) + '"' + (dt === state.docType ? ' selected' : '') + '>' + esc(dt) + '</option>';
    }).join('');

    var clsOptsHtml = classChoices.map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === state.kelas ? ' selected' : '') + '>Kelas ' + esc(c) + '</option>';
    }).join('');

    container.innerHTML =
      '<div class="cv-studio" id="cvStudioRoot">' +
        '<div class="panel-card" style="margin-bottom:14px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">' +
            '<div><h3 style="margin:0;">Studio Template Sampul Perangkat Ajar (Template 1–6)</h3>' +
            '<p style="font-size:0.8rem;color:var(--text-muted);margin:3px 0 0;">Mengikuti 6 referensi asli sekolah • Menempel pada semua guru • 16 tema &amp; ilustrasi anak SMP sesuai mapel • Siap cetak A4/F4 &amp; Word (.doc).</p></div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
              '<button type="button" class="btn-outline btn-sm" id="cvSaveFavBtn">⭐ Simpan Favorit Guru</button>' +
              '<button type="button" class="btn-outline btn-sm" id="cvWordBtn">Unduh Word (.doc)</button>' +
              '<button type="button" class="btn-primary btn-sm" id="cvPrintBtn">🖨️ Cetak / Simpan PDF</button>' +
            '</div>' +
          '</div>' +
          '<div class="cv-tpl-grid">' + tplCardsHtml + '</div>' +
        '</div>' +
        '<div class="cv-layout">' +
          '<div class="panel-card cv-controls">' +
            '<h4 style="margin:0 0 10px;">Pengaturan Sampul &amp; Identitas Guru</h4>' +
            '<div class="field-group"><label class="field-label">Pilih Guru (Otomatis Isi Nama, NIP &amp; Mapel)</label><select id="cvTeacherPick" class="select">' + teacherOptsHtml + '</select></div>' +
            '<div class="grid-2">' +
              '<div class="field-group"><label class="field-label">Mata Pelajaran (Tema &amp; Gambar)</label><select id="cvMapel" class="select">' + mapelOptsHtml + '</select></div>' +
              '<div class="field-group"><label class="field-label">Jenis Dokumen</label><select id="cvDocType" class="select">' + docTypeOptsHtml + '</select></div>' +
            '</div>' +
            '<div class="field-group"><label class="field-label">Judul Mapel / Sampul (Otomatis — Editabel)</label><input id="cvTitle" class="input" value="' + esc(state.title) + '" /></div>' +
            '<div class="grid-2">' +
              '<div class="field-group"><label class="field-label">Nama Penyusun</label><input id="cvTeacherName" class="input" value="' + esc(state.teacherName) + '" /></div>' +
              '<div class="field-group"><label class="field-label">NIP Penyusun</label><input id="cvTeacherNip" class="input" value="' + esc(state.teacherNip) + '" /></div>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="field-group"><label class="field-label">Kode / No. Urut Guru (T3–T5)</label><input id="cvTeacherCode" class="input" value="' + esc(state.teacherCode) + '" placeholder="mis. 13" /></div>' +
              '<div class="field-group"><label class="field-label">Kelas</label><select id="cvKelas" class="select">' + clsOptsHtml + '</select></div>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="field-group"><label class="field-label">Semester</label><select id="cvSem" class="select"><option value="Ganjil"' + (/ganjil/i.test(state.semester) && !/genap/i.test(state.semester) ? ' selected' : '') + '>Ganjil</option><option value="Genap"' + (/genap/i.test(state.semester) && !/ganjil/i.test(state.semester) ? ' selected' : '') + '>Genap</option><option value="Ganjil & Genap"' + (/ganjil/i.test(state.semester) && /genap/i.test(state.semester) ? ' selected' : '') + '>Ganjil &amp; Genap</option></select></div>' +
              '<div class="field-group"><label class="field-label">Tahun Pelajaran</label><input id="cvAy" class="input" value="' + esc(state.academicYear) + '" /></div>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="field-group"><label class="field-label">Tempat Dokumen</label><input id="cvSignCity" class="input" value="' + esc(state.signCity) + '" /></div>' +
              '<div class="field-group"><label class="field-label">Tanggal Dokumen</label><input id="cvDateIso" type="date" class="input" value="' + esc(state.dateIso) + '" /></div>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="field-group"><label class="field-label">Ukuran Kertas</label><select id="cvPaper" class="select"><option value="A4"' + (state.paperSize === 'A4' ? ' selected' : '') + '>A4 (210 × 297 mm)</option><option value="F4"' + (state.paperSize === 'F4' ? ' selected' : '') + '>F4 / Folio (215 × 330 mm)</option></select></div>' +
              '<div class="field-group"><label class="field-label">Ganti Ilustrasi Sendiri (maks 2 MB)</label><input id="cvImgUpload" type="file" accept="image/*" class="input" /></div>' +
            '</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:6px;">' +
              '<label style="display:flex;align-items:center;gap:6px;font-size:0.82rem;margin:0;"><input type="checkbox" id="cvEcoPrint"' + (state.ecoPrint ? ' checked' : '') + ' /> Mode Hemat Tinta (Eco-Print)</label>' +
              '<label style="display:flex;align-items:center;gap:6px;font-size:0.82rem;margin:0;"><input type="checkbox" id="cvShowQr"' + (state.showQr ? ' checked' : '') + ' /> Tampilkan QR Verifikasi</label>' +
              '<button type="button" class="btn-outline btn-sm" id="cvResetImgBtn">Reset Gambar Bawaan</button>' +
            '</div>' +
          '</div>' +
          '<div class="panel-card cv-preview-wrap">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
              '<strong style="font-size:0.84rem;">Pratinjau Langsung (' + esc(state.paperSize) + ' Portrait)</strong>' +
              '<span class="badge" id="cvThemeBadge">' + esc(initTheme.emoji + ' ' + initTheme.name) + '</span>' +
            '</div>' +
            '<div id="cvPreviewStage" class="cv-preview-stage"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var stage = container.querySelector('#cvPreviewStage');
    var themeBadge = container.querySelector('#cvThemeBadge');

    function redraw() {
      var th = findThemeBySubject(state.mapel);
      if (themeBadge) themeBadge.textContent = th.emoji + ' ' + th.name + ' • Template ' + state.templateId;
      if (stage) stage.innerHTML = buildCoverPageHtml(state);
    }

    container.querySelectorAll('[data-cv-tpl]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.templateId = parseInt(b.getAttribute('data-cv-tpl'), 10) || 1;
        container.querySelectorAll('[data-cv-tpl]').forEach(function (x) { x.classList.toggle('is-active', x === b); });
        redraw();
      });
    });

    function applySubjectChange(subjName) {
      var th = findThemeBySubject(subjName);
      state.mapel = th.name;
      state.title = th.title;
      state.subtitle = th.subtitle;
      var mSel = container.querySelector('#cvMapel');
      var tInp = container.querySelector('#cvTitle');
      if (mSel) mSel.value = th.name;
      if (tInp) tInp.value = th.title;
      redraw();
    }

    var teacherPick = container.querySelector('#cvTeacherPick');
    if (teacherPick) {
      teacherPick.addEventListener('change', function () {
        var idx = parseInt(teacherPick.value, 10);
        if (isNaN(idx) || !roster[idx]) return;
        var g = roster[idx];
        state.teacherName = g.name || state.teacherName;
        state.teacherNip = g.nip || '';
        state.teacherCode = g.code || state.teacherCode;
        container.querySelector('#cvTeacherName').value = state.teacherName;
        container.querySelector('#cvTeacherNip').value = state.teacherNip;
        container.querySelector('#cvTeacherCode').value = state.teacherCode;
        var tKey = (g.nip || g.name || '_default').replace(/\s+/g, '');
        var gf = getFavPref(tKey);
        if (gf && gf.templateId) {
          state.templateId = gf.templateId;
          container.querySelectorAll('[data-cv-tpl]').forEach(function (x) { x.classList.toggle('is-active', parseInt(x.getAttribute('data-cv-tpl'), 10) === state.templateId); });
        }
        if (g.subject) applySubjectChange(g.subject);
        else redraw();
      });
    }

    var mapelSel = container.querySelector('#cvMapel');
    if (mapelSel) mapelSel.addEventListener('change', function () { applySubjectChange(mapelSel.value); });

    var bindInp = function (id, key, isDateSign) {
      var el = container.querySelector('#' + id);
      if (!el) return;
      var fn = function () {
        state[key] = el.value;
        if (isDateSign) saveDocSignPrefs(state.signCity, state.dateIso);
        redraw();
      };
      el.addEventListener('input', fn);
      el.addEventListener('change', fn);
    };
    bindInp('cvDocType', 'docType');
    bindInp('cvTitle', 'title');
    bindInp('cvTeacherName', 'teacherName');
    bindInp('cvTeacherNip', 'teacherNip');
    bindInp('cvTeacherCode', 'teacherCode');
    bindInp('cvKelas', 'kelas');
    bindInp('cvSem', 'semester');
    bindInp('cvAy', 'academicYear');
    bindInp('cvSignCity', 'signCity', true);
    bindInp('cvDateIso', 'dateIso', true);
    bindInp('cvPaper', 'paperSize');

    var ecoEl = container.querySelector('#cvEcoPrint');
    if (ecoEl) ecoEl.addEventListener('change', function () { state.ecoPrint = !!ecoEl.checked; redraw(); });
    var qrEl = container.querySelector('#cvShowQr');
    if (qrEl) qrEl.addEventListener('change', function () { state.showQr = !!qrEl.checked; redraw(); });

    var imgUp = container.querySelector('#cvImgUpload');
    if (imgUp) {
      imgUp.addEventListener('change', function () {
        var f = imgUp.files && imgUp.files[0];
        if (!f) return;
        if (f.size > 2 * 1024 * 1024) {
          notify('Ukuran Gambar Terlalu Besar', 'Maksimal 2 MB agar ringan disimpan & dicetak.');
          imgUp.value = '';
          return;
        }
        var th = findThemeBySubject(state.mapel);
        resizeUploadedImage(f, 720, function (err, dataUrl) {
          if (err) return notify('Gagal Unggah', err.message);
          state.customImg = dataUrl;
          saveCustomImage(th.slug, dataUrl);
          notify('Ilustrasi Diperbarui', 'Gambar kustom disimpan untuk mapel ' + th.name + '.');
          redraw();
        });
      });
    }

    var rstImg = container.querySelector('#cvResetImgBtn');
    if (rstImg) {
      rstImg.addEventListener('click', function () {
        var th = findThemeBySubject(state.mapel);
        state.customImg = '';
        saveCustomImage(th.slug, '');
        if (imgUp) imgUp.value = '';
        notify('Gambar Direset', 'Kembali ke ilustrasi bawaan mapel ' + th.name + '.');
        redraw();
      });
    }

    var favBtn = container.querySelector('#cvSaveFavBtn');
    if (favBtn) {
      favBtn.addEventListener('click', function () {
        var tKey = (state.teacherNip || state.teacherName || '_default').replace(/\s+/g, '');
        saveFavPref(tKey, {
          templateId: state.templateId, mapel: state.mapel, kelas: state.kelas,
          docType: state.docType, teacherCode: state.teacherCode,
          paperSize: state.paperSize, ecoPrint: state.ecoPrint, showQr: state.showQr
        });
        notify('Favorit Disimpan', 'Template ' + state.templateId + ' (' + state.mapel + ') disimpan sebagai default untuk ' + state.teacherName + '.');
      });
    }

    var printBtn = container.querySelector('#cvPrintBtn');
    if (printBtn) printBtn.addEventListener('click', function () { printCoverHtml(state); });

    var wordBtn = container.querySelector('#cvWordBtn');
    if (wordBtn) {
      wordBtn.addEventListener('click', function () {
        wordBtn.disabled = true;
        exportCoverToWord(state).then(function (r) {
          wordBtn.disabled = false;
          notify('Word Diunduh', r.filename + ' berhasil diunduh.');
        }).catch(function () {
          wordBtn.disabled = false;
          notify('Gagal Ekspor', 'Tidak dapat membuat dokumen Word sampul.');
        });
      });
    }

    redraw();
  }

  global.SimCoverTemplates = {
    SUBJECT_THEMES: SUBJECT_THEMES,
    TEMPLATES: TEMPLATES,
    DOC_TYPES: DOC_TYPES,
    findThemeBySubject: findThemeBySubject,
    getFavPref: getFavPref,
    saveFavPref: saveFavPref,
    buildCoverPageHtml: buildCoverPageHtml,
    printCoverHtml: printCoverHtml,
    exportCoverToWord: exportCoverToWord,
    mountCoverStudio: mountCoverStudio
  };
})(typeof window !== 'undefined' ? window : globalThis);
