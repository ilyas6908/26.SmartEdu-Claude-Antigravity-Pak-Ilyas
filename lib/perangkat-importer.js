/**
 * SIM Sekolah Pro — Importer Terpadu Perangkat Ajar Semua Mapel (PDF / DOCX / Excel / CSV / JSON)
 * Mendukung standar Kemendikdasmen: ATP, CP (BSKAP 046/2025), KKTP, Prota, Promes, Modul Ajar,
 * LKPD, Asesmen, Kokurikuler & Jurnal Refleksi untuk seluruh mata pelajaran & fase (A-F).
 */
(function (global) {
  'use strict';

  var KEMENDIKDASMEN_MAPELS = [
    'Bahasa Indonesia',
    'Matematika',
    'IPA',
    'IPS',
    'Pendidikan Pancasila',
    'Bahasa Inggris',
    'Koding & AI (KKA)',
    'PAIBP',
    'PJOK',
    'Seni Budaya',
    'Prakarya',
    'Informatika',
    'Bahasa Daerah',
    'Bimbingan Konseling (BK)',
    'Kokurikuler (7 Kebiasaan / P5)',
    'Lintas Mapel / Umum'
  ];

  var KEMENDIKDASMEN_TYPES = [
    'Modul Ajar',
    'ATP',
    'CP',
    'KKTP',
    'Prota',
    'Promes',
    'LKPD',
    'Asesmen',
    'Kokurikuler',
    'Jurnal & Refleksi',
    'Perangkat Lainnya'
  ];

  var KEMENDIKDASMEN_CLASSES = [
    'VII',
    'VIII',
    'IX',
    'Fase A (I-II)',
    'Fase B (III-IV)',
    'Fase C (V-VI)',
    'Fase D (VII-IX)',
    'Fase E (X)',
    'Fase F (XI-XII)',
    'Semua Kelas'
  ];

  var MAPEL_RULES = [
    { mapel: 'Koding & AI (KKA)', re: /\b(koding|kecerdasan\s+artifisial|kka|127\/p\/2025)\b/i },
    { mapel: 'Bahasa Indonesia', re: /\b(bahasa\s+indonesia|b\.?\s*indo|bindo|bin\b|teks\s+deskripsi|puisi|hikayat|pidato)\b/i },
    { mapel: 'Matematika', re: /\b(matematika|mtk|aljabar|pythagoras|geometri|spldv|trigonometri|statistika)\b/i },
    { mapel: 'IPA', re: /\b(ipa|ilmu\s+pengetahuan\s+alam|fisika|biologi|kimia|ekosistem|kalor|sel)\b/i },
    { mapel: 'IPS', re: /\b(ips|ilmu\s+pengetahuan\s+sosial|geografi|sejarah|ekonomi|sosiologi)\b/i },
    { mapel: 'Pendidikan Pancasila', re: /\b(pancasila|ppkn|pkn|ppn|bhinneka|nkri|uud\s*1945)\b/i },
    { mapel: 'Bahasa Inggris', re: /\b(bahasa\s+inggris|english|b\.?\s*ing|bing|narrative\s+text|recount|procedure)\b/i },
    { mapel: 'PAIBP', re: /\b(paibp|pai\b|pendidikan\s+agama|budi\s+pekerti|aqidah|akidah|fikih|fiqih|quran|hadits)\b/i },
    { mapel: 'PJOK', re: /\b(pjok|penjas|penjasorkes|jasmani|olahraga|kebugaran|atletik|permainan\s+bola)\b/i },
    { mapel: 'Seni Budaya', re: /\b(seni\s+budaya|seni\s+musik|seni\s+rupa|seni\s+tari|seni\s+teater|sbk|sbdp)\b/i },
    { mapel: 'Prakarya', re: /\b(prakarya|kewirausahaan|kerajinan|rekayasa|budidaya|pengolahan)\b/i },
    { mapel: 'Informatika', re: /\b(informatika|tik\b|algoritma|pemrograman|berpikir\s+komputasional)\b/i },
    { mapel: 'Bahasa Daerah', re: /\b(bahasa\s+jawa|bahasa\s+sunda|bahasa\s+daerah|bahasa\s+madura|basa\s+jawa|aksara)\b/i },
    { mapel: 'Bimbingan Konseling (BK)', re: /\b(bimbingan\s+(dan\s+)?konseling|\bbk\b|layanan\s+klasikal|konseling)\b/i },
    { mapel: 'Kokurikuler (7 Kebiasaan / P5)', re: /\b(kokurikuler|7\s+kebiasaan|profil\s+lulusan|p5|projek\s+penguatan)\b/i }
  ];

  var TYPE_RULES = [
    { jenis: 'Prota', re: /\b(prota|program\s+tahunan)\b/i },
    { jenis: 'Promes', re: /\b(promes|prosem|program\s+semester)\b/i },
    { jenis: 'KKTP', re: /\b(kktp|kriteria\s+ketercapaian\s+tujuan)\b/i },
    { jenis: 'ATP', re: /\b(atp\b|alur\s+tujuan\s+pembelajaran)\b/i },
    { jenis: 'CP', re: /\b(\bcp\b|capaian\s+pembelajaran|bskap\s*046)\b/i },
    { jenis: 'LKPD', re: /\b(lkpd|lembar\s+kerja\s+peserta\s+didik|lks)\b/i },
    { jenis: 'Asesmen', re: /\b(asesmen|kisi[\s-]*kisi|sumatif|formatif|bank\s+soal|rubrik\s+penilaian|uji\s+kompetensi)\b/i },
    { jenis: 'Kokurikuler', re: /\b(kokurikuler|projek\s+profil|7\s+kebiasaan|modul\s+p5)\b/i },
    { jenis: 'Jurnal & Refleksi', re: /\b(jurnal\s+(mengajar|harian|guru)|refleksi\s+pembelajaran|agenda\s+mengajar)\b/i },
    { jenis: 'Modul Ajar', re: /\b(modul\s+ajar|rpp\+?|rencana\s+pelaksanaan\s+pembelajaran|deep\s+learning|pembelajaran\s+mendalam)\b/i }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function decodeXmlEntities(s) {
    return String(s || '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 10)); })
      .replace(/&amp;/g, '&');
  }

  function cleanTitleFromFilename(fileName) {
    var base = String(fileName || 'Perangkat Ajar')
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return base || 'Perangkat Ajar Impor';
  }

  function inferFaseFromKelas(kelas) {
    var k = String(kelas || '').trim();
    if (/^(I|II|1|2)$/i.test(k) || k.indexOf('Fase A') >= 0) return 'Fase A (SD 1-2)';
    if (/^(III|IV|3|4)$/i.test(k) || k.indexOf('Fase B') >= 0) return 'Fase B (SD 3-4)';
    if (/^(V|VI|5|6)$/i.test(k) || k.indexOf('Fase C') >= 0) return 'Fase C (SD 5-6)';
    if (/^(VII|VIII|IX|7|8|9)$/i.test(k) || k.indexOf('Fase D') >= 0) return 'Fase D (SMP 7-9)';
    if (/^(X|10)$/i.test(k) || k.indexOf('Fase E') >= 0) return 'Fase E (SMA 10)';
    if (/^(XI|XII|11|12)$/i.test(k) || k.indexOf('Fase F') >= 0) return 'Fase F (SMA 11-12)';
    return 'Fase D (Kurikulum Merdeka)';
  }

  function detectMetadata(fileName, extractedText, defaultMapel) {
    var rawName = cleanTitleFromFilename(fileName);
    var sample = (rawName + '\n' + String(extractedText || '').slice(0, 3500)).replace(/[_]+/g, ' ');

    var jenis = 'Modul Ajar';
    for (var ti = 0; ti < TYPE_RULES.length; ti++) {
      if (TYPE_RULES[ti].re.test(rawName)) { jenis = TYPE_RULES[ti].jenis; break; }
    }
    if (jenis === 'Modul Ajar') {
      for (var ti2 = 0; ti2 < TYPE_RULES.length; ti2++) {
        if (TYPE_RULES[ti2].re.test(sample)) { jenis = TYPE_RULES[ti2].jenis; break; }
      }
    }

    var mapel = defaultMapel && defaultMapel !== 'ALL' ? defaultMapel : '';
    if (!mapel) {
      for (var mi = 0; mi < MAPEL_RULES.length; mi++) {
        if (MAPEL_RULES[mi].re.test(rawName)) { mapel = MAPEL_RULES[mi].mapel; break; }
      }
    }
    if (!mapel) {
      for (var mi2 = 0; mi2 < MAPEL_RULES.length; mi2++) {
        if (MAPEL_RULES[mi2].re.test(sample)) { mapel = MAPEL_RULES[mi2].mapel; break; }
      }
    }
    if (!mapel) mapel = 'Bahasa Indonesia';

    var kelas = 'VII';
    if (/\b(kelas|kls)\s*(ix|9)\b|\bix\b/i.test(sample)) kelas = 'IX';
    else if (/\b(kelas|kls)\s*(viii|8)\b|\bviii\b/i.test(sample)) kelas = 'VIII';
    else if (/\b(kelas|kls)\s*(vii|7)\b|\bvii\b/i.test(sample)) kelas = 'VII';
    else if (/\bfase\s*a\b|\bkelas\s*[12]\b/i.test(sample)) kelas = 'Fase A (I-II)';
    else if (/\bfase\s*b\b|\bkelas\s*[34]\b/i.test(sample)) kelas = 'Fase B (III-IV)';
    else if (/\bfase\s*c\b|\bkelas\s*[56]\b/i.test(sample)) kelas = 'Fase C (V-VI)';
    else if (/\bfase\s*e\b|\bkelas\s*(10|x)\b/i.test(sample)) kelas = 'Fase E (X)';
    else if (/\bfase\s*f\b|\bkelas\s*(11|12|xi|xii)\b/i.test(sample)) kelas = 'Fase F (XI-XII)';

    var sem = 'I & II (Ganjil & Genap)';
    if (/\b(semester\s*(2|ii|genap)|genap)\b/i.test(sample)) sem = 'II (Genap)';
    else if (/\b(semester\s*(1|i\b|ganjil)|ganjil)\b/i.test(sample)) sem = 'I (Ganjil)';

    var jpM = sample.match(/(\d+\s*x\s*\d+\s*(?:menit|mnt)|\d+\s*JP(?:\s*\([^)]+\))?)/i);
    var alokasi = jpM ? jpM[1] : (jenis === 'Prota' ? '1 Tahun Pelajaran' : (jenis === 'Promes' ? '1 Semester' : '2 x 40 Menit'));

    var lines = String(extractedText || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var firstHeading = '';
    for (var li = 0; li < Math.min(8, lines.length); li++) {
      var cand = lines[li].replace(/^#+\s*/, '').trim();
      if (cand.length >= 6 && cand.length <= 130 && !/^(page|hal|sheet:|\d+)$/i.test(cand)) {
        firstHeading = cand;
        break;
      }
    }

    var judul = cleanTitleFromFilename(rawName);
    if (judul.length < 6 && firstHeading) judul = firstHeading;

    var babM = sample.match(/\b(bab\s*\d+[^,\n]{0,50}|materi\s*[:\-]\s*[^\n]{3,50})/i);
    var bab = babM ? babM[1].trim() : (jenis + ' — ' + mapel);

    return {
      judul: judul,
      mapel: mapel,
      jenisDokumen: jenis,
      kelas: kelas,
      fase: inferFaseFromKelas(kelas),
      semester: sem,
      alokasiWaktu: alokasi,
      bab: bab
    };
  }

  function linesToBlocks(lines) {
    var blocks = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = String(lines[i] || '').replace(/\s+/g, ' ').trim();
      if (!ln) continue;
      if (/^#{1,3}\s+/.test(ln)) {
        blocks.push({ type: 'heading', text: ln.replace(/^#+\s+/, '').trim() });
      } else if (/^([A-Z]\.|BAB\s+\d+|I{1,3}V?\.|BAGIAN\s+[A-Z0-9])/i.test(ln) && ln.length <= 95 && ln === ln.toUpperCase()) {
        blocks.push({ type: 'heading', text: ln });
      } else if (/^(?:[-*•▪●]|(?:\d{1,2}|[a-z])[.)])\s+/.test(ln)) {
        blocks.push({ type: 'listItem', text: ln.replace(/^(?:[-*•▪●])\s+/, '').trim() });
      } else {
        blocks.push({ type: 'paragraph', text: ln });
      }
    }
    return blocks;
  }

  function summarizeBlocks(blocks, fallbackTitle) {
    var parts = [];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (!b) continue;
      if (b.type === 'paragraph' || b.type === 'listItem' || b.type === 'heading') {
        if (b.text) parts.push(b.text);
      } else if (b.type === 'table' && Array.isArray(b.rows)) {
        parts.push('[Tabel ' + b.rows.length + ' baris]');
      }
      if (parts.join(' ').length >= 220) break;
    }
    var txt = parts.join(' ').trim() || fallbackTitle || 'Perangkat ajar hasil impor';
    return txt.length > 220 ? (txt.slice(0, 217) + '...') : txt;
  }

  function sanitizeSheetRows(rawRows, maxRows) {
    var limit = maxRows || 350;
    var cleaned = [];
    var maxCols = 0;
    for (var r = 0; r < rawRows.length && cleaned.length < limit; r++) {
      var row = Array.isArray(rawRows[r]) ? rawRows[r] : [];
      var vals = [];
      var lastNonEmpty = -1;
      for (var c = 0; c < row.length; c++) {
        var v = row[c] === null || row[c] === undefined ? '' : String(row[c]).trim();
        vals.push(v);
        if (v !== '') lastNonEmpty = c;
      }
      if (lastNonEmpty < 0) continue;
      vals = vals.slice(0, lastNonEmpty + 1);
      if (vals.length > maxCols) maxCols = vals.length;
      cleaned.push(vals);
    }
    if (!cleaned.length || !maxCols) return null;
    maxCols = Math.min(maxCols, 18);
    var tableRows = cleaned.map(function (row, idx) {
      var out = [];
      for (var c = 0; c < maxCols; c++) {
        var txt = row[c] || '';
        out.push(idx === 0 ? { t: txt || ('Kolom ' + (c + 1)), h: true } : txt);
      }
      return out;
    });
    return {
      cols: maxCols,
      rows: tableRows,
      truncated: rawRows.length > limit
    };
  }

  function extractCsvRows(text) {
    var raw = String(text || '').replace(/^\uFEFF/, '');
    var firstLine = (raw.split(/\r?\n/)[0] || '');
    var semiCount = (firstLine.match(/;/g) || []).length;
    var commaCount = (firstLine.match(/,/g) || []).length;
    var delim = semiCount > commaCount ? ';' : ',';
    var rows = [];
    var curRow = [];
    var curField = '';
    var inQuotes = false;
    for (var i = 0; i < raw.length; i++) {
      var ch = raw[i];
      if (inQuotes) {
        if (ch === '"') {
          if (raw[i + 1] === '"') { curField += '"'; i++; }
          else inQuotes = false;
        } else {
          curField += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        curRow.push(curField);
        curField = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && raw[i + 1] === '\n') i++;
        curRow.push(curField);
        rows.push(curRow);
        curRow = [];
        curField = '';
      } else {
        curField += ch;
      }
    }
    if (curField !== '' || curRow.length) {
      curRow.push(curField);
      rows.push(curRow);
    }
    return rows;
  }

  function parseCsvString(text, fileName, opts) {
    var rows = extractCsvRows(text);
    var tbl = sanitizeSheetRows(rows, 350);
    var blocks = [];
    var rawLines = [];
    if (tbl) {
      blocks.push({ type: 'heading', text: 'Data Tabel CSV: ' + cleanTitleFromFilename(fileName) });
      blocks.push({ type: 'table', cols: tbl.cols, rows: tbl.rows });
      if (tbl.truncated) blocks.push({ type: 'paragraph', text: 'Catatan: Baris dibatasi 350 baris pertama untuk menjaga performa simpan.' });
      for (var i = 0; i < Math.min(20, tbl.rows.length); i++) {
        rawLines.push(tbl.rows[i].map(function (c) { return (c && typeof c === 'object') ? c.t : String(c || ''); }).join(' | '));
      }
    } else {
      blocks = linesToBlocks(String(text || '').split(/\r?\n/));
      rawLines = String(text || '').split(/\r?\n/).slice(0, 20);
    }
    var meta = detectMetadata(fileName, rawLines.join('\n'), opts && opts.defaultMapel);
    return {
      ok: true,
      format: 'CSV',
      sourceFile: fileName,
      doc: Object.assign({}, meta, {
        ringkasan: summarizeBlocks(blocks, meta.judul),
        blocks: blocks
      }),
      stats: { tables: tbl ? 1 : 0, lines: rawLines.length, rows: tbl ? tbl.rows.length : 0 }
    };
  }

  function ensureLib(key) {
    if (key === 'xlsx' && global.XLSX) return Promise.resolve();
    if (key === 'jszip' && global.JSZip) return Promise.resolve();
    if (key === 'pdfjs' && global.pdfjsLib) return Promise.resolve();
    if (typeof global.SELoadLibs === 'function') {
      return global.SELoadLibs([key]).then(function () {
        if (key === 'xlsx' && !global.XLSX) throw new Error('Pustaka Excel (xlsx.full.min.js) belum termuat.');
        if (key === 'jszip' && !global.JSZip) throw new Error('Pustaka ZIP/DOCX (jszip.min.js) belum termuat.');
        if (key === 'pdfjs' && !global.pdfjsLib) throw new Error('Pustaka PDF (pdf.min.js) belum termuat.');
      });
    }
    return Promise.reject(new Error('Loader pustaka "' + key + '" tidak tersedia.'));
  }

  function parseExcelArrayBuffer(buf, fileName, opts) {
    return ensureLib('xlsx').then(function () {
      var u8 = new Uint8Array(buf);
      var wb = global.XLSX.read(u8, { type: 'array' });
      var blocks = [];
      var rawLines = [];
      var tableCount = 0;
      var totalRows = 0;

      (wb.SheetNames || []).forEach(function (sheetName) {
        var ws = wb.Sheets[sheetName];
        if (!ws) return;
        var rows = global.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        var tbl = sanitizeSheetRows(rows, 350);
        if (!tbl) return;
        blocks.push({ type: 'heading', text: 'Sheet: ' + sheetName });
        blocks.push({ type: 'table', cols: tbl.cols, rows: tbl.rows });
        if (tbl.truncated) {
          blocks.push({ type: 'paragraph', text: 'Catatan sheet "' + sheetName + '": menampilkan 350 baris pertama.' });
        }
        tableCount++;
        totalRows += tbl.rows.length;
        for (var i = 0; i < Math.min(20, tbl.rows.length); i++) {
          rawLines.push(tbl.rows[i].map(function (c) { return (c && typeof c === 'object') ? c.t : String(c || ''); }).join(' | '));
        }
      });

      if (!blocks.length) {
        throw new Error('Workbook Excel tidak memiliki baris data yang dapat dibaca.');
      }

      var meta = detectMetadata(fileName, rawLines.join('\n'), opts && opts.defaultMapel);
      return {
        ok: true,
        format: 'EXCEL',
        sourceFile: fileName,
        doc: Object.assign({}, meta, {
          ringkasan: summarizeBlocks(blocks, meta.judul),
          blocks: blocks
        }),
        stats: { sheets: (wb.SheetNames || []).length, tables: tableCount, rows: totalRows }
      };
    });
  }

  var HIGHLIGHT_MAP = {
    yellow: '#fef08a',
    green: '#86efac',
    cyan: '#67e8f9',
    magenta: '#f0abfc',
    blue: '#93c5fd',
    red: '#fca5a5',
    darkblue: '#1e3a8a',
    darkcyan: '#0e7490',
    darkgreen: '#166534',
    darkmagenta: '#86198f',
    darkred: '#991b1b',
    darkyellow: '#a16207',
    darkgray: '#64748b',
    lightgray: '#e2e8f0',
    black: '#0f172a',
    white: '#ffffff'
  };
  var HIGHLIGHT_RAW_MAP = {
    yellow: '#ffff00',
    green: '#00ff00',
    cyan: '#00ffff',
    magenta: '#ff00ff',
    blue: '#0000ff',
    red: '#ff0000',
    darkblue: '#000080',
    darkcyan: '#008080',
    darkgreen: '#008000',
    darkmagenta: '#800080',
    darkred: '#800000',
    darkyellow: '#808000',
    darkgray: '#808080',
    lightgray: '#d9d9d9',
    black: '#000000',
    white: '#ffffff'
  };
  var SAFE_FONTS = {
    'times new roman': "'Times New Roman', Times, serif",
    'calibri': "Calibri, 'Segoe UI', Arial, sans-serif",
    'arial': "Arial, Helvetica, sans-serif",
    'georgia': "Georgia, serif",
    'cambria': "Cambria, Georgia, serif",
    'tahoma': "Tahoma, Arial, sans-serif",
    'verdana': "Verdana, Arial, sans-serif",
    'trebuchet ms': "'Trebuchet MS', Arial, sans-serif",
    'courier new': "'Courier New', monospace",
    'garamond': "Garamond, Georgia, serif",
    'book antiqua': "'Book Antiqua', Georgia, serif"
  };

  function normHexColor(raw) {
    var s = String(raw || '').trim().replace(/^#/, '');
    if (!s || /^(auto|none|transparent)$/i.test(s)) return '';
    if (/^[0-9a-f]{3}$/i.test(s)) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-f]{6}$/i.test(s)) return '';
    return '#' + s.toLowerCase();
  }

  function hexToHsl(hex) {
    var h = normHexColor(hex);
    if (!h) return null;
    var r = parseInt(h.slice(1, 3), 16) / 255;
    var g = parseInt(h.slice(3, 5), 16) / 255;
    var b = parseInt(h.slice(5, 7), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2;
    var s = 0, hu = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) hu = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) hu = ((b - r) / d + 2) / 6;
      else hu = ((r - g) / d + 4) / 6;
    }
    return { h: hu * 360, s: s * 100, l: l * 100 };
  }

  function softenBgColor(hex) {
    var h = normHexColor(hex);
    if (!h) return '';
    if (h === '#ffffff') return '';
    var hsl = hexToHsl(h);
    if (!hsl) return '';
    // Neon / sangat jenuh (mis. magenta #FF00FF, cyan #00FFFF, lime #00FF00) -> palet teal/navy sekolah yang elegan
    if (hsl.s >= 65 && hsl.l >= 35 && hsl.l <= 72) return '#0d6e66';
    if (hsl.s >= 40 && hsl.l >= 72) return '#ecfdf5';
    return h;
  }

  function softenTextForBg(textHex, bgHex) {
    if (bgHex === '#0d6e66') return '#ffffff';
    return textHex;
  }

  function sanitizeRichHtml(html) {
    return String(html || '')
      .replace(/<(script|iframe|object|embed|style|link|meta|form|input|button|textarea|select)\b[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|iframe|object|embed|style|link|meta|input|button)\b[^>]*\/?>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\b(?:javascript|vbscript)\s*:/gi, '');
  }

  function safeFontCss(name) {
    var k = String(name || '').trim().toLowerCase();
    return SAFE_FONTS[k] || '';
  }

  function xmlAttr(el, localName) {
    if (!el || !el.getAttribute) return '';
    return el.getAttribute('w:' + localName) || el.getAttribute(localName) || '';
  }

  function xmlFirst(parent, localName) {
    if (!parent || !parent.getElementsByTagName) return null;
    var a = parent.getElementsByTagName('w:' + localName);
    if (a && a.length) return a[0];
    if (parent.getElementsByTagNameNS) {
      var b = parent.getElementsByTagNameNS('*', localName);
      if (b && b.length) return b[0];
    }
    return null;
  }

  function xmlDirectChild(parent, localName) {
    if (!parent || !parent.childNodes) return null;
    for (var i = 0; i < parent.childNodes.length; i++) {
      var ch = parent.childNodes[i];
      if (!ch || ch.nodeType !== 1) continue;
      var ln = ch.localName || String(ch.nodeName || '').replace(/^.*:/, '');
      if (ln === localName) return ch;
    }
    return null;
  }

  function isOffVal(val) {
    return /^(0|false|none|off)$/i.test(String(val || '').trim());
  }

  function parseRunStyleProps(rPr) {
    var st = {};
    if (!rPr) return st;
    var bEl = xmlDirectChild(rPr, 'b');
    if (bEl && !isOffVal(xmlAttr(bEl, 'val'))) st.b = true;
    var iEl = xmlDirectChild(rPr, 'i');
    if (iEl && !isOffVal(xmlAttr(iEl, 'val'))) st.i = true;
    var uEl = xmlDirectChild(rPr, 'u');
    if (uEl && !isOffVal(xmlAttr(uEl, 'val'))) st.u = true;
    var sEl = xmlDirectChild(rPr, 'strike');
    if (sEl && !isOffVal(xmlAttr(sEl, 'val'))) st.strike = true;
    var cEl = xmlDirectChild(rPr, 'color');
    if (cEl) {
      var ch = normHexColor(xmlAttr(cEl, 'val'));
      if (ch) st.color = ch;
    }
    var hlEl = xmlDirectChild(rPr, 'highlight');
    if (hlEl) {
      var hk = String(xmlAttr(hlEl, 'val') || '').toLowerCase();
      if (HIGHLIGHT_RAW_MAP[hk]) {
        st.bgRaw = HIGHLIGHT_RAW_MAP[hk];
        st.bgClean = HIGHLIGHT_MAP[hk] || softenBgColor(HIGHLIGHT_RAW_MAP[hk]);
      }
    }
    var shdEl = xmlDirectChild(rPr, 'shd');
    if (shdEl) {
      var sf = normHexColor(xmlAttr(shdEl, 'fill'));
      if (sf && sf !== '#ffffff') {
        st.bgRaw = sf;
        st.bgClean = softenBgColor(sf);
      }
    }
    var szEl = xmlDirectChild(rPr, 'sz');
    if (szEl) {
      var szHalf = Number(xmlAttr(szEl, 'val'));
      if (szHalf >= 12 && szHalf <= 96) st.sizePt = Math.round((szHalf / 2) * 10) / 10;
    }
    var rfEl = xmlDirectChild(rPr, 'rFonts');
    if (rfEl) {
      var fName = xmlAttr(rfEl, 'ascii') || xmlAttr(rfEl, 'hAnsi') || xmlAttr(rfEl, 'cs');
      var fCss = safeFontCss(fName);
      if (fCss) st.font = fCss;
    }
    return st;
  }

  function parseDocxStylesMap(stylesXml) {
    var map = {};
    if (!stylesXml || typeof global.DOMParser !== 'function') return map;
    try {
      var doc = new global.DOMParser().parseFromString(stylesXml, 'application/xml');
      var styles = doc.getElementsByTagName('w:style');
      if (!styles.length) styles = doc.getElementsByTagNameNS('*', 'style');
      for (var i = 0; i < styles.length; i++) {
        var sEl = styles[i];
        var sid = xmlAttr(sEl, 'styleId');
        if (!sid) continue;
        var pPr = xmlDirectChild(sEl, 'pPr');
        var rPr = xmlDirectChild(sEl, 'rPr');
        var jcEl = pPr ? xmlDirectChild(pPr, 'jc') : null;
        var shdEl = pPr ? xmlDirectChild(pPr, 'shd') : null;
        var sf = shdEl ? normHexColor(xmlAttr(shdEl, 'fill')) : '';
        map[sid] = {
          align: jcEl ? String(xmlAttr(jcEl, 'val') || '').toLowerCase() : '',
          bgRaw: (sf && sf !== '#ffffff') ? sf : '',
          rStyle: parseRunStyleProps(rPr)
        };
      }
    } catch (e) {}
    return map;
  }

  function parseDocxRelsMap(relsXml) {
    var map = {};
    if (!relsXml || typeof global.DOMParser !== 'function') return map;
    try {
      var doc = new global.DOMParser().parseFromString(relsXml, 'application/xml');
      var rels = doc.getElementsByTagName('Relationship');
      for (var i = 0; i < rels.length; i++) {
        var r = rels[i];
        var id = r.getAttribute('Id') || '';
        var tgt = r.getAttribute('Target') || '';
        if (id && tgt) map[id] = tgt;
      }
    } catch (e) {}
    return map;
  }

  function extractDocxMediaDataUris(zip, relsMap) {
    var out = {};
    if (!zip || !relsMap) return Promise.resolve(out);
    var mimeByExt = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
    var tasks = [];
    Object.keys(relsMap).forEach(function (rid) {
      var tgt = String(relsMap[rid] || '').replace(/^\/+/, '');
      if (!/media\//i.test(tgt)) return;
      var normPath = tgt.indexOf('word/') === 0 ? tgt : ('word/' + tgt.replace(/^\.\.\//, ''));
      var ext = normPath.split('.').pop().toLowerCase();
      if (!mimeByExt[ext]) return;
      var entry = zip.file(normPath);
      if (!entry) return;
      tasks.push(
        entry.async('base64').then(function (b64) {
          // Batas 1.5 MB per gambar tertanam agar performa tetap cepat
          if (b64 && b64.length <= 2100000) {
            out[rid] = 'data:' + mimeByExt[ext] + ';base64,' + b64;
          }
        }).catch(function () {})
      );
    });
    return Promise.all(tasks).then(function () { return out; });
  }

  function buildRunCss(st, cleanMode, parentBg) {
    var css = [];
    if (st.b) css.push('font-weight:700');
    if (st.i) css.push('font-style:italic');
    var dec = [];
    if (st.u) dec.push('underline');
    if (st.strike) dec.push('line-through');
    if (dec.length) css.push('text-decoration:' + dec.join(' '));
    var bg = cleanMode ? (st.bgClean || softenBgColor(st.bgRaw)) : st.bgRaw;
    if (bg) css.push('background:' + bg + ';padding:0 2px;border-radius:2px');
    var effBg = bg || parentBg || '';
    var col = st.color || '';
    if (cleanMode) col = softenTextForBg(col, effBg);
    if (col) css.push('color:' + col);
    if (st.sizePt) css.push('font-size:' + st.sizePt + 'pt');
    if (st.font && !cleanMode) css.push('font-family:' + st.font);
    return css.join(';');
  }

  function renderParagraphContent(pEl, stylesMap, mediaMap, cleanMode, pBg) {
    var pPr = xmlDirectChild(pEl, 'pPr');
    var pStyleEl = pPr ? xmlDirectChild(pPr, 'pStyle') : null;
    var pStyleId = pStyleEl ? xmlAttr(pStyleEl, 'val') : '';
    var defRun = (pStyleId && stylesMap[pStyleId] && stylesMap[pStyleId].rStyle) ? stylesMap[pStyleId].rStyle : {};
    var parts = [];
    var children = pEl.childNodes || [];
    for (var i = 0; i < children.length; i++) {
      var ch = children[i];
      if (!ch || ch.nodeType !== 1) continue;
      var ln = ch.localName || String(ch.nodeName || '').replace(/^.*:/, '');
      if (ln === 'r' || ln === 'hyperlink') {
        var runNodes = ln === 'hyperlink' ? Array.prototype.slice.call(ch.getElementsByTagName ? ch.getElementsByTagName('w:r') : []) : [ch];
        if (ln === 'hyperlink' && !runNodes.length && ch.getElementsByTagNameNS) runNodes = Array.prototype.slice.call(ch.getElementsByTagNameNS('*', 'r'));
        for (var ri = 0; ri < runNodes.length; ri++) {
          var r = runNodes[ri];
          var rPr = xmlDirectChild(r, 'rPr');
          var rSt = Object.assign({}, defRun, parseRunStyleProps(rPr));
          var rTextParts = [];
          var rc = r.childNodes || [];
          for (var k = 0; k < rc.length; k++) {
            var nd = rc[k];
            if (!nd || nd.nodeType !== 1) continue;
            var nln = nd.localName || String(nd.nodeName || '').replace(/^.*:/, '');
            if (nln === 't') rTextParts.push(esc(nd.textContent || ''));
            else if (nln === 'tab') rTextParts.push('\t');
            else if (nln === 'br' || nln === 'cr') rTextParts.push('<br>');
            else if (nln === 'drawing' || nln === 'pict') {
              var blips = nd.getElementsByTagName ? nd.getElementsByTagName('a:blip') : [];
              if (!blips.length && nd.getElementsByTagNameNS) blips = nd.getElementsByTagNameNS('*', 'blip');
              for (var bi = 0; bi < blips.length; bi++) {
                var rid = blips[bi].getAttribute('r:embed') || blips[bi].getAttribute('embed') || '';
                if (rid && mediaMap[rid]) {
                  rTextParts.push('<img src="' + mediaMap[rid] + '" alt="Gambar Dokumen" style="max-width:100%;height:auto;display:inline-block;margin:4px 0;vertical-align:middle;" />');
                }
              }
              var vimgs = nd.getElementsByTagName ? nd.getElementsByTagName('v:imagedata') : [];
              if (!vimgs.length && nd.getElementsByTagNameNS) vimgs = nd.getElementsByTagNameNS('*', 'imagedata');
              for (var vi = 0; vi < vimgs.length; vi++) {
                var vrid = vimgs[vi].getAttribute('r:id') || vimgs[vi].getAttribute('id') || '';
                if (vrid && mediaMap[vrid]) {
                  rTextParts.push('<img src="' + mediaMap[vrid] + '" alt="Gambar Dokumen" style="max-width:100%;height:auto;display:inline-block;margin:4px 0;vertical-align:middle;" />');
                }
              }
            }
          }
          var inner = rTextParts.join('');
          if (!inner) continue;
          var rCss = buildRunCss(rSt, cleanMode, pBg);
          parts.push(rCss ? ('<span style="' + rCss + '">' + inner + '</span>') : inner);
        }
      }
    }
    return parts.join('');
  }

  function buildDocxRichResult(xmlStr, stylesXml, relsMap, mediaMap) {
    var result = { richHtml: '', richCleanHtml: '', hasPageBorder: false, imageCount: Object.keys(mediaMap || {}).length, shadedCount: 0 };
    if (typeof global.DOMParser !== 'function') return result;
    try {
      var stylesMap = parseDocxStylesMap(stylesXml);
      var xmlDoc = new global.DOMParser().parseFromString(xmlStr, 'application/xml');
      var body = xmlDoc.getElementsByTagName('w:body')[0] || xmlDoc.getElementsByTagNameNS('*', 'body')[0];
      if (!body) return result;

      var sectPr = xmlFirst(body, 'sectPr');
      var pgBorders = sectPr ? xmlDirectChild(sectPr, 'pgBorders') : null;
      var borderColor = '#94a3b8';
      if (pgBorders) {
        result.hasPageBorder = true;
        var topB = xmlDirectChild(pgBorders, 'top') || xmlDirectChild(pgBorders, 'left');
        var bc = topB ? normHexColor(xmlAttr(topB, 'color')) : '';
        if (bc && bc !== '#000000') borderColor = bc;
      }

      function renderNodes(cleanMode) {
        var out = [];
        var colonGroup = [];
        function flushColonGroup() {
          if (colonGroup.length < 2) {
            for (var gi = 0; gi < colonGroup.length; gi++) out.push(colonGroup[gi].html);
          } else {
            var rowsH = colonGroup.map(function (it) {
              return '<tr>' +
                '<td style="border:0;padding:2px 6px 2px 0;vertical-align:top;width:30%;font-weight:' + (it.labelBold ? '700' : '600') + ';white-space:nowrap;">' + it.label + '</td>' +
                '<td style="border:0;padding:2px 6px;vertical-align:top;width:12px;">:</td>' +
                '<td style="border:0;padding:2px 0;vertical-align:top;">' + it.value + '</td>' +
                '</tr>';
            }).join('');
            out.push('<table style="width:100%;border:0;border-collapse:collapse;margin:4px 0 10px 10px;font-size:10.5pt;line-height:1.45;">' + rowsH + '</table>');
          }
          colonGroup = [];
        }

        var children = body.childNodes || [];
        for (var i = 0; i < children.length; i++) {
          var ch = children[i];
          if (!ch || ch.nodeType !== 1) continue;
          var ln = ch.localName || String(ch.nodeName || '').replace(/^.*:/, '');
          if (ln === 'p') {
            var pPr = xmlDirectChild(ch, 'pPr');
            var pStyleEl = pPr ? xmlDirectChild(pPr, 'pStyle') : null;
            var pStyleId = pStyleEl ? xmlAttr(pStyleEl, 'val') : '';
            var stDef = (pStyleId && stylesMap[pStyleId]) || {};
            var jcEl = pPr ? xmlDirectChild(pPr, 'jc') : null;
            var align = String((jcEl ? xmlAttr(jcEl, 'val') : '') || stDef.align || '').toLowerCase();
            if (align === 'both') align = 'justify';
            var shdEl = pPr ? xmlDirectChild(pPr, 'shd') : null;
            var shdFill = shdEl ? normHexColor(xmlAttr(shdEl, 'fill')) : '';
            var rawBg = (shdFill && shdFill !== '#ffffff') ? shdFill : (stDef.bgRaw || '');
            var effBg = cleanMode ? softenBgColor(rawBg) : rawBg;
            if (rawBg && !cleanMode) result.shadedCount++;

            var innerHtml = renderParagraphContent(ch, stylesMap, mediaMap, cleanMode, effBg);
            var plainText = String(ch.textContent || '').replace(/\s+/g, ' ').trim();
            var hasImg = /<img\b/i.test(innerHtml);
            if (!plainText && !hasImg) {
              flushColonGroup();
              continue;
            }

            var isHeading = /heading|title|judul/i.test(pStyleId);
            var isList = Boolean(pPr && xmlDirectChild(pPr, 'numPr'));
            var pCss = ['margin:' + (isHeading ? '10px 0 4px' : '2px 0'), 'line-height:1.48'];
            if (align && /^(left|center|right|justify)$/.test(align)) pCss.push('text-align:' + align);
            if (effBg) {
              pCss.push('background:' + effBg);
              pCss.push('padding:' + (align === 'center' ? '8px 12px' : '4px 10px'));
              pCss.push('border-radius:3px');
              if (cleanMode && effBg === '#0d6e66') pCss.push('color:#ffffff');
            }
            if (isHeading && !effBg) pCss.push('font-weight:700');
            if (isList) pCss.push('padding-left:20px');

            var spEl = pPr ? xmlDirectChild(pPr, 'spacing') : null;
            if (spEl) {
              var bTw = Number(xmlAttr(spEl, 'before'));
              var aTw = Number(xmlAttr(spEl, 'after'));
              if (bTw > 0 && bTw < 1200 && !effBg) pCss.push('margin-top:' + Math.round(bTw / 20) + 'pt');
              if (aTw > 0 && aTw < 1200 && !effBg) pCss.push('margin-bottom:' + Math.round(aTw / 20) + 'pt');
            }

            var renderedInner = innerHtml.replace(/\t+/g, ' &nbsp;&nbsp; ');
            var pHtml = '<' + (isHeading ? 'div' : 'p') + ' style="' + pCss.join(';') + '">' + (isList ? '&bull; ' : '') + renderedInner + '</' + (isHeading ? 'div' : 'p') + '>';

            // Deteksi baris identitas "Label : Nilai" agar sejajar rapi seperti Foto 2
            var cm = (!isHeading && !isList && !effBg && !hasImg && align !== 'center')
              ? plainText.match(/^([A-Za-z0-9\/\s().,'-]{2,34}?)\s*(?:\t|:)\s*(.+)$/)
              : null;
            if (cm && plainText.indexOf(':') > 0 && plainText.length <= 130 && cm[1].trim().split(/\s+/).length <= 5) {
              var splitIdx = innerHtml.indexOf(':');
              var lblHtml = cm[1].trim();
              var valHtml = cm[2].trim();
              if (splitIdx > 0) {
                var rawLeft = plainText.slice(0, plainText.indexOf(':')).trim();
                lblHtml = esc(rawLeft);
                valHtml = esc(plainText.slice(plainText.indexOf(':') + 1).trim());
              }
              colonGroup.push({ label: lblHtml, value: valHtml, labelBold: /font-weight:700/.test(innerHtml), html: pHtml });
            } else {
              flushColonGroup();
              out.push(pHtml);
            }
          } else if (ln === 'tbl') {
            flushColonGroup();
            var trNodes = [];
            var tcAll = ch.childNodes || [];
            for (var ri = 0; ri < tcAll.length && trNodes.length < 280; ri++) {
              var rnode = tcAll[ri];
              if (!rnode || rnode.nodeType !== 1) continue;
              var rln = rnode.localName || String(rnode.nodeName || '').replace(/^.*:/, '');
              if (rln === 'tr') trNodes.push(rnode);
            }
            if (!trNodes.length) continue;

            // Baca border asli OOXML (w:tblBorders) + deteksi tabel tanda tangan
            var tblPrEl = xmlDirectChild(ch, 'tblPr');
            var tblBordersEl = tblPrEl ? xmlDirectChild(tblPrEl, 'tblBorders') : null;
            var hasVisibleBorder = true;
            if (tblBordersEl) {
              var bSides = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'];
              var noneCount = 0;
              var seenCount = 0;
              for (var bs = 0; bs < bSides.length; bs++) {
                var sideEl = xmlDirectChild(tblBordersEl, bSides[bs]);
                if (!sideEl) continue;
                seenCount++;
                var sv = String(xmlAttr(sideEl, 'val') || '').toLowerCase();
                if (!sv || sv === 'none' || sv === 'nil') noneCount++;
              }
              if (seenCount > 0 && noneCount === seenCount) hasVisibleBorder = false;
            }
            var tblPlainBlob = String(ch.textContent || '').replace(/\s+/g, ' ').trim();
            var isSigTable = trNodes.length <= 3 && /\b(mengetahui|kepala\s+sekolah|kepala\s+smp|guru\s+mata\s+pelajaran|wali\s+kelas|koordinator\s+tatib)\b/i.test(tblPlainBlob) && /\b(nip\.?|nuptk|nbm)\b/i.test(tblPlainBlob);
            if (isSigTable) hasVisibleBorder = false;

            var grid = [];
            var vMergeMap = {};
            for (var r = 0; r < trNodes.length; r++) {
              var rowCells = [];
              var trCh = trNodes[r].childNodes || [];
              var colCursor = 0;
              for (var ci = 0; ci < trCh.length; ci++) {
                var cnode = trCh[ci];
                if (!cnode || cnode.nodeType !== 1) continue;
                var cln = cnode.localName || String(cnode.nodeName || '').replace(/^.*:/, '');
                if (cln !== 'tc') continue;
                var tcPr = xmlDirectChild(cnode, 'tcPr');
                var gsEl = tcPr ? xmlDirectChild(tcPr, 'gridSpan') : null;
                var colspan = gsEl ? Math.max(1, Number(xmlAttr(gsEl, 'val')) || 1) : 1;
                var vmEl = tcPr ? xmlDirectChild(tcPr, 'vMerge') : null;
                var vmVal = vmEl ? String(xmlAttr(vmEl, 'val') || 'continue').toLowerCase() : '';
                if (vmEl && vmVal !== 'restart') {
                  if (vMergeMap[colCursor]) vMergeMap[colCursor].rowspan = (vMergeMap[colCursor].rowspan || 1) + 1;
                  colCursor += colspan;
                  continue;
                }
                var cShd = tcPr ? xmlDirectChild(tcPr, 'shd') : null;
                var cFill = cShd ? normHexColor(xmlAttr(cShd, 'fill')) : '';
                var cBg = isSigTable ? '' : (cleanMode ? softenBgColor(cFill) : (cFill && cFill !== '#ffffff' ? cFill : ''));
                var vaEl = tcPr ? xmlDirectChild(tcPr, 'vAlign') : null;
                var vAlign = vaEl ? String(xmlAttr(vaEl, 'val') || 'top').toLowerCase() : 'top';
                if (vAlign === 'center') vAlign = 'middle';
                var cParts = [];
                var cPlainLines = [];
                var cChild = cnode.childNodes || [];
                for (var cp = 0; cp < cChild.length; cp++) {
                  var cpN = cChild[cp];
                  if (!cpN || cpN.nodeType !== 1) continue;
                  var cpLn = cpN.localName || String(cpN.nodeName || '').replace(/^.*:/, '');
                  if (cpLn === 'p') {
                    var cpPlain = String(cpN.textContent || '').replace(/\s+/g, ' ').trim();
                    var cpHtml = renderParagraphContent(cpN, stylesMap, mediaMap, cleanMode, cBg);
                    if (isSigTable) {
                      if (cpHtml) {
                        var formattedSigLine = cpHtml.replace(/\t+/g, ' &nbsp; ');
                        // Bungkus baris "Kota, DD Bulan YYYY" agar bisa diedit live via bar sticky Tempat & Tanggal
                        var dmSig = cpPlain.match(/^([A-Za-z.\s'-]{2,32}?),\s*(\d{1,2}\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+\d{4})$/i);
                        if (dmSig) {
                          var sigPref = dmSig[1].trim() + ', ';
                          formattedSigLine = '<span class="ub-sig-date" data-city="' + esc(sigPref) + '">' + esc(sigPref + dmSig[2].trim()) + '</span>';
                        }
                        cParts.push(formattedSigLine);
                        cPlainLines.push(cpPlain);
                      } else if (cParts.length) {
                        cParts.push('__SIG_GAP__');
                        cPlainLines.push('');
                      }
                    } else if (cpHtml) {
                      cParts.push(cpHtml.replace(/\t+/g, ' &nbsp; '));
                    }
                  }
                }
                var finalCellHtml = '&nbsp;';
                var isEmptySigGap = false;
                if (isSigTable) {
                  var nonEmptySig = cPlainLines.filter(function (x) { return x !== ''; });
                  if (!nonEmptySig.length) {
                    finalCellHtml = '&nbsp;';
                    isEmptySigGap = true;
                  } else {
                    // Susun ulang sel TTD rapi: ruang kosong 54px antara jabatan dan nama penandatangan + nama bold/underline
                    var hasExplicitGap = cParts.some(function (x) { return x === '__SIG_GAP__'; });
                    var nipIdx = -1;
                    for (var ni = 0; ni < cPlainLines.length; ni++) {
                      if (/^(nip|nuptk|nbm)\b/i.test(cPlainLines[ni])) { nipIdx = ni; break; }
                    }
                    var nameIdx = -1;
                    if (nipIdx > 0) {
                      for (var ai = nipIdx - 1; ai >= 0; ai--) {
                        if (cPlainLines[ai]) { nameIdx = ai; break; }
                      }
                    }
                    var sigOut = [];
                    var gapInserted = false;
                    for (var si = 0; si < cParts.length; si++) {
                      if (cParts[si] === '__SIG_GAP__') {
                        if (!gapInserted) { sigOut.push('<div style="height:54px"></div>'); gapInserted = true; }
                        continue;
                      }
                      if (si === nameIdx && !hasExplicitGap && !gapInserted) {
                        sigOut.push('<div style="height:54px"></div>');
                        gapInserted = true;
                      }
                      if (si === nameIdx) {
                        sigOut.push('<div style="font-weight:700;text-decoration:underline;">' + esc(cPlainLines[si]) + '</div>');
                      } else {
                        sigOut.push('<div>' + cParts[si] + '</div>');
                      }
                    }
                    finalCellHtml = sigOut.join('');
                  }
                } else {
                  finalCellHtml = cParts.join('<br>') || '&nbsp;';
                }
                var cellObj = {
                  html: finalCellHtml,
                  colspan: colspan,
                  rowspan: 1,
                  bg: cBg,
                  vAlign: /^(top|middle|bottom)$/.test(vAlign) ? vAlign : 'top',
                  isHdr: (r === 0 && Boolean(cBg) && !isSigTable),
                  isEmptySigGap: isEmptySigGap
                };
                if (vmEl && vmVal === 'restart') vMergeMap[colCursor] = cellObj;
                else delete vMergeMap[colCursor];
                rowCells.push(cellObj);
                colCursor += colspan;
              }
              grid.push(rowCells);
            }
            var tRowsHtml = grid.map(function (row) {
              return '<tr>' + row.map(function (cell) {
                var attrs = '';
                if (cell.colspan > 1) attrs += ' colspan="' + cell.colspan + '"';
                if (cell.rowspan > 1) attrs += ' rowspan="' + cell.rowspan + '"';
                var tdCss = isSigTable
                  ? ['border:0', cell.isEmptySigGap ? 'width:30mm;padding:0' : 'padding:4px 8px 4px 0', 'vertical-align:top', 'line-height:1.48']
                  : ['border:' + (hasVisibleBorder ? '1px solid #64748b' : '0'), 'padding:5px 7px', 'vertical-align:' + cell.vAlign, 'word-break:break-word'];
                if (cell.bg) tdCss.push('background:' + cell.bg);
                if (cleanMode && cell.bg === '#0d6e66') tdCss.push('color:#fff');
                if (cell.isHdr) tdCss.push('font-weight:700');
                return '<td' + attrs + ' style="' + tdCss.join(';') + '">' + cell.html + '</td>';
              }).join('') + '</tr>';
            }).join('');
            var tblStyle = isSigTable
              ? 'width:100%;border:0;border-collapse:collapse;table-layout:fixed;margin:20px 0 8px;font-size:10.5pt;page-break-inside:avoid;'
              : 'width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:9.8pt;line-height:1.4;';
            out.push('<table' + (isSigTable ? ' class="docx-sig-table"' : '') + ' style="' + tblStyle + '">' + tRowsHtml + '</table>');
          }
        }
        flushColonGroup();

        var wrapStyle = ['font-family:\'Times New Roman\',Times,serif', 'font-size:10.8pt', 'color:#0f172a', 'line-height:1.5'];
        if (!cleanMode && result.hasPageBorder) {
          // Opsi A: bingkai rapi tipis yang ringan & tetap profesional
          wrapStyle.push('border:2px solid ' + borderColor);
          wrapStyle.push('outline:1px solid #cbd5e1');
          wrapStyle.push('outline-offset:-5px');
          wrapStyle.push('padding:18px 22px');
          wrapStyle.push('border-radius:4px');
        }
        return sanitizeRichHtml('<div class="docx-rich-root" style="' + wrapStyle.join(';') + '">' + out.join('') + '</div>');
      }

      result.richHtml = renderNodes(false);
      result.richCleanHtml = renderNodes(true);
    } catch (e) {}
    return result;
  }

  function extractTextFromParagraphXml(pXml) {
    var txt = pXml
      .replace(/<w:tab\b[^>]*\/?>/gi, '\t')
      .replace(/<w:br\b[^>]*\/?>/gi, ' ')
      .replace(/<w:cr\b[^>]*\/?>/gi, ' ');
    var parts = [];
    var re = /<w:t(?:\s+[^>]*)?>([\s\S]*?)<\/w:t>/gi;
    var m;
    while ((m = re.exec(txt)) !== null) parts.push(decodeXmlEntities(m[1]));
    return parts.join('').replace(/\s+/g, ' ').trim();
  }

  function parseDocxDocumentXml(xmlStr) {
    var blocks = [];
    var rawLines = [];
    var tableCount = 0;

    if (typeof global.DOMParser === 'function') {
      try {
        var parser = new global.DOMParser();
        var xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
        var body = xmlDoc.getElementsByTagName('w:body')[0] || xmlDoc.getElementsByTagNameNS('*', 'body')[0];
        if (body) {
          var children = body.childNodes || [];
          for (var i = 0; i < children.length; i++) {
            var ch = children[i];
            if (!ch || ch.nodeType !== 1) continue;
            var ln = ch.localName || ch.nodeName.replace(/^.*:/, '');
            if (ln === 'p') {
              var txt = '';
              var tNodes = ch.getElementsByTagName('w:t');
              if (!tNodes.length) tNodes = ch.getElementsByTagNameNS('*', 't');
              for (var ti = 0; ti < tNodes.length; ti++) txt += (tNodes[ti].textContent || '');
              txt = txt.replace(/\s+/g, ' ').trim();
              if (!txt) continue;
              rawLines.push(txt);
              var pStyle = ch.getElementsByTagName('w:pStyle')[0] || ch.getElementsByTagNameNS('*', 'pStyle')[0];
              var sVal = pStyle ? (pStyle.getAttribute('w:val') || pStyle.getAttribute('val') || '') : '';
              var isList = (ch.getElementsByTagName('w:numPr').length > 0 || ch.getElementsByTagNameNS('*', 'numPr').length > 0);
              if (/heading|title|judul/i.test(sVal)) blocks.push({ type: 'heading', text: txt });
              else if (isList) blocks.push({ type: 'listItem', text: txt });
              else blocks.push({ type: 'paragraph', text: txt });
            } else if (ln === 'tbl') {
              var trNodes = ch.getElementsByTagName('w:tr');
              if (!trNodes.length) trNodes = ch.getElementsByTagNameNS('*', 'tr');
              var rawTblRows = [];
              for (var r = 0; r < trNodes.length && r < 280; r++) {
                var tcNodes = trNodes[r].getElementsByTagName('w:tc');
                if (!tcNodes.length) tcNodes = trNodes[r].getElementsByTagNameNS('*', 'tc');
                var rowVals = [];
                for (var c = 0; c < tcNodes.length; c++) {
                  var pInCell = tcNodes[c].getElementsByTagName('w:p');
                  if (!pInCell.length) pInCell = tcNodes[c].getElementsByTagNameNS('*', 'p');
                  var cParts = [];
                  for (var cp = 0; cp < pInCell.length; cp++) {
                    var sub = '';
                    var ts = pInCell[cp].getElementsByTagName('w:t');
                    if (!ts.length) ts = pInCell[cp].getElementsByTagNameNS('*', 't');
                    for (var k = 0; k < ts.length; k++) sub += (ts[k].textContent || '');
                    sub = sub.trim();
                    if (sub) cParts.push(sub);
                  }
                  var cTxt = cParts.join('\n').trim();
                  rowVals.push(cTxt);
                }
                if (rowVals.some(function (x) { return x !== ''; })) rawTblRows.push(rowVals);
              }
              var tbl = sanitizeSheetRows(rawTblRows, 280);
              if (tbl) {
                blocks.push({ type: 'table', cols: tbl.cols, rows: tbl.rows });
                tableCount++;
                rawLines.push(tbl.rows[0].map(function (c) { return c.t || ''; }).join(' | '));
              }
            }
          }
          return { blocks: blocks, rawText: rawLines.join('\n'), tableCount: tableCount };
        }
      } catch (e) {}
    }

    // Fallback regex parser (bekerja penuh juga di Node VM tanpa DOMParser)
    var bodyM = xmlStr.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/i);
    var bodyXml = bodyM ? bodyM[1] : xmlStr;
    var tokenRe = /(<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>)/gi;
    var tm;
    while ((tm = tokenRe.exec(bodyXml)) !== null) {
      var tok = tm[1];
      if (tok.slice(0, 6).toLowerCase() === '<w:tbl') {
        var trRe = /<w:tr\b[\s\S]*?<\/w:tr>/gi;
        var tblRows = [];
        var trM;
        while ((trM = trRe.exec(tok)) !== null && tblRows.length < 280) {
          var tcRe = /<w:tc\b[\s\S]*?<\/w:tc>/gi;
          var rVals = [];
          var tcM;
          while ((tcM = tcRe.exec(trM[0])) !== null) {
            var pRe2 = /<w:p\b[\s\S]*?<\/w:p>/gi;
            var pList = [];
            var pm2;
            while ((pm2 = pRe2.exec(tcM[0])) !== null) {
              var pt = extractTextFromParagraphXml(pm2[0]);
              if (pt) pList.push(pt);
            }
            rVals.push(pList.join('\n'));
          }
          if (rVals.some(function (x) { return x !== ''; })) tblRows.push(rVals);
        }
        var normTbl = sanitizeSheetRows(tblRows, 280);
        if (normTbl) {
          blocks.push({ type: 'table', cols: normTbl.cols, rows: normTbl.rows });
          tableCount++;
          rawLines.push(normTbl.rows[0].map(function (c) { return c.t || ''; }).join(' | '));
        }
      } else {
        var pTxt = extractTextFromParagraphXml(tok);
        if (!pTxt) continue;
        rawLines.push(pTxt);
        if (/w:val="(?:Heading|Title|Judul)/i.test(tok)) blocks.push({ type: 'heading', text: pTxt });
        else if (/<w:numPr\b/i.test(tok)) blocks.push({ type: 'listItem', text: pTxt });
        else blocks.push({ type: 'paragraph', text: pTxt });
      }
    }
    return { blocks: blocks, rawText: rawLines.join('\n'), tableCount: tableCount };
  }

  function stripHtmlTags(s) {
    return decodeXmlEntities(String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  }

  function parseHtmlDocString(htmlStr, fileName, opts) {
    var blocks = [];
    var rawLines = [];
    var tableCount = 0;
    var bodyM = String(htmlStr || '').match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    var src = bodyM ? bodyM[1] : String(htmlStr || '');
    var tokenRe = /(<table\b[\s\S]*?<\/table>|<h[1-6]\b[\s\S]*?<\/h[1-6]>|<li\b[\s\S]*?<\/li>|<p\b[\s\S]*?<\/p>)/gi;
    var m;
    while ((m = tokenRe.exec(src)) !== null) {
      var chunk = m[1];
      if (/^<table/i.test(chunk)) {
        var trRe = /<tr\b[\s\S]*?<\/tr>/gi;
        var rows = [];
        var rm;
        while ((rm = trRe.exec(chunk)) !== null && rows.length < 280) {
          var cellRe = /<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
          var rVals = [];
          var cm;
          while ((cm = cellRe.exec(rm[0])) !== null) rVals.push(stripHtmlTags(cm[1]));
          if (rVals.some(function (x) { return x !== ''; })) rows.push(rVals);
        }
        var normTbl = sanitizeSheetRows(rows, 280);
        if (normTbl) {
          blocks.push({ type: 'table', cols: normTbl.cols, rows: normTbl.rows });
          tableCount++;
          rawLines.push(normTbl.rows[0].map(function (c) { return c.t || ''; }).join(' | '));
        }
      } else if (/^<h[1-6]/i.test(chunk)) {
        var ht = stripHtmlTags(chunk);
        if (ht) { blocks.push({ type: 'heading', text: ht }); rawLines.push(ht); }
      } else if (/^<li/i.test(chunk)) {
        var lt = stripHtmlTags(chunk);
        if (lt) { blocks.push({ type: 'listItem', text: lt }); rawLines.push(lt); }
      } else {
        var pt = stripHtmlTags(chunk);
        if (pt) { blocks.push({ type: 'paragraph', text: pt }); rawLines.push(pt); }
      }
    }
    var meta = detectMetadata(fileName, rawLines.join('\n'), opts && opts.defaultMapel);
    return {
      ok: true,
      format: 'WORD HTML',
      sourceFile: fileName,
      doc: Object.assign({}, meta, {
        ringkasan: summarizeBlocks(blocks, meta.judul),
        blocks: blocks
      }),
      stats: { tables: tableCount, blocks: blocks.length }
    };
  }

  function parseDocxArrayBuffer(buf, fileName, opts) {
    var u8 = new Uint8Array(buf);
    if (u8.length >= 4 && u8[0] === 0xD0 && u8[1] === 0xCF && u8[2] === 0x11 && u8[3] === 0xE0) {
      return Promise.reject(new Error('File "' + fileName + '" berformat .doc biner lama (Word 97-2003). Harap buka di Word/LibreOffice lalu Simpan Sebagai .docx atau .pdf terlebih dahulu.'));
    }
    var isZip = u8.length >= 2 && u8[0] === 0x50 && u8[1] === 0x4B;
    if (!isZip) {
      var headStr = '';
      try {
        for (var i = 0; i < Math.min(400, u8.length); i++) headStr += String.fromCharCode(u8[i]);
      } catch (e) {}
      if (/<html|<body|xmlns:w=|<table/i.test(headStr)) {
        var textHtml = typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(u8) : headStr;
        return Promise.resolve(parseHtmlDocString(textHtml, fileName, opts));
      }
    }

    return ensureLib('jszip').then(function () {
      return global.JSZip.loadAsync(buf).then(function (zip) {
        var entry = zip.file('word/document.xml');
        if (!entry) throw new Error('Berkas word/document.xml tidak ditemukan dalam file DOCX.');
        var stylesEntry = zip.file('word/styles.xml');
        var relsEntry = zip.file('word/_rels/document.xml.rels');
        return Promise.all([
          entry.async('string'),
          stylesEntry ? stylesEntry.async('string').catch(function () { return ''; }) : Promise.resolve(''),
          relsEntry ? relsEntry.async('string').catch(function () { return ''; }) : Promise.resolve('')
        ]).then(function (parts) {
          var relsMap = parseDocxRelsMap(parts[2]);
          return extractDocxMediaDataUris(zip, relsMap).then(function (mediaMap) {
            return { xmlStr: parts[0], stylesXml: parts[1], relsMap: relsMap, mediaMap: mediaMap };
          });
        });
      }).then(function (pkg) {
        var parsed = parseDocxDocumentXml(pkg.xmlStr);
        if (!parsed.blocks.length) throw new Error('Tidak ditemukan paragraf atau tabel di dalam file DOCX.');
        var rich = buildDocxRichResult(pkg.xmlStr, pkg.stylesXml, pkg.relsMap, pkg.mediaMap);
        var meta = detectMetadata(fileName, parsed.rawText, opts && opts.defaultMapel);
        var saveOriginal = (u8.byteLength <= 12 * 1024 * 1024);
        return {
          ok: true,
          format: 'DOCX',
          sourceFile: fileName,
          richHtml: rich.richHtml,
          richCleanHtml: rich.richCleanHtml,
          hasPageBorder: rich.hasPageBorder,
          originalFile: saveOriginal ? {
            fileName: fileName,
            mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            size: u8.byteLength,
            format: 'DOCX',
            bytes: buf.slice ? buf.slice(0) : buf
          } : null,
          doc: Object.assign({}, meta, {
            ringkasan: summarizeBlocks(parsed.blocks, meta.judul),
            blocks: parsed.blocks,
            sumberAsli: fileName,
            hasRichHtml: Boolean(rich.richHtml),
            hasPageBorder: Boolean(rich.hasPageBorder),
            hasOriginalFile: saveOriginal,
            originalFileName: saveOriginal ? fileName : '',
            originalMime: saveOriginal ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : '',
            originalFormat: saveOriginal ? 'DOCX' : '',
            originalSize: saveOriginal ? u8.byteLength : 0
          }),
          stats: { tables: parsed.tableCount, blocks: parsed.blocks.length, images: rich.imageCount, shaded: rich.shadedCount, richFidelity: Boolean(rich.richHtml) }
        };
      });
    });
  }

  function reconstructPdfPageLines(items) {
    var positioned = [];
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !it.str) continue;
      var tr = it.transform || [1, 0, 0, 1, 0, 0];
      positioned.push({
        str: String(it.str),
        x: Number(tr[4] || 0),
        y: Number(tr[5] || 0),
        eol: Boolean(it.hasEOL)
      });
    }
    positioned.sort(function (a, b) {
      if (Math.abs(b.y - a.y) > 3.2) return b.y - a.y;
      return a.x - b.x;
    });
    var lines = [];
    var cur = '';
    var curY = null;
    for (var j = 0; j < positioned.length; j++) {
      var p = positioned[j];
      if (curY === null || Math.abs(p.y - curY) > 3.2) {
        if (cur.trim()) lines.push(cur.trim());
        cur = p.str;
        curY = p.y;
      } else {
        cur += (cur && !/\s$/.test(cur) && !/^\s/.test(p.str) ? ' ' : '') + p.str;
      }
      if (p.eol && cur.trim()) {
        lines.push(cur.trim());
        cur = '';
        curY = null;
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    return lines;
  }

  function parsePdfArrayBuffer(buf, fileName, opts) {
    return ensureLib('pdfjs').then(function () {
      var lib = global.pdfjsLib;
      if (lib.GlobalWorkerOptions && !lib.GlobalWorkerOptions.workerSrc) {
        lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      }
      var dataCopy = new Uint8Array(buf);
      function loadWithFallback() {
        try {
          var task = lib.getDocument({ data: dataCopy.slice ? dataCopy.slice(0) : new Uint8Array(dataCopy) });
          return task.promise.catch(function () {
            return lib.getDocument({ data: dataCopy.slice ? dataCopy.slice(0) : new Uint8Array(dataCopy), disableWorker: true }).promise;
          });
        } catch (err) {
          return lib.getDocument({ data: dataCopy, disableWorker: true }).promise;
        }
      }

      return loadWithFallback().then(function (pdfDoc) {
        var total = pdfDoc.numPages || 1;
        var maxPages = Math.min(total, 40);
        var allLines = [];
        var pChain = Promise.resolve();
        for (var p = 1; p <= maxPages; p++) {
          (function (pageNum) {
            pChain = pChain.then(function () {
              return pdfDoc.getPage(pageNum).then(function (page) {
                return page.getTextContent();
              }).then(function (tc) {
                var pLines = reconstructPdfPageLines(tc && tc.items);
                if (pLines.length) {
                  if (maxPages > 1) allLines.push('# Halaman ' + pageNum);
                  for (var k = 0; k < pLines.length; k++) allLines.push(pLines[k]);
                }
              });
            });
          })(p);
        }
        return pChain.then(function () {
          var blocks = linesToBlocks(allLines);
          if (!blocks.length) {
            throw new Error('PDF "' + fileName + '" tidak mengandung teks yang dapat diekstrak (kemungkinan PDF hasil scan gambar tanpa OCR).');
          }
          if (total > maxPages) {
            blocks.push({ type: 'paragraph', text: 'Catatan: Ekstraksi menampilkan ' + maxPages + ' dari ' + total + ' halaman PDF.' });
          }
          var rawText = allLines.join('\n');
          var meta = detectMetadata(fileName, rawText, opts && opts.defaultMapel);
          var saveOriginalPdf = (dataCopy.byteLength <= 12 * 1024 * 1024);
          return {
            ok: true,
            format: 'PDF',
            sourceFile: fileName,
            originalFile: saveOriginalPdf ? {
              fileName: fileName,
              mimeType: 'application/pdf',
              size: dataCopy.byteLength,
              format: 'PDF',
              bytes: buf.slice ? buf.slice(0) : buf
            } : null,
            doc: Object.assign({}, meta, {
              ringkasan: summarizeBlocks(blocks, meta.judul),
              blocks: blocks,
              sumberAsli: fileName,
              hasOriginalPdf: saveOriginalPdf,
              hasOriginalFile: saveOriginalPdf,
              originalFileName: saveOriginalPdf ? fileName : '',
              originalMime: saveOriginalPdf ? 'application/pdf' : '',
              originalFormat: saveOriginalPdf ? 'PDF' : '',
              originalSize: saveOriginalPdf ? dataCopy.byteLength : 0
            }),
            stats: { pages: total, extractedPages: maxPages, lines: allLines.length, blocks: blocks.length }
          };
        });
      });
    });
  }

  function parseTextOrJsonString(text, fileName, opts) {
    var ext = String(fileName || '').split('.').pop().toLowerCase();
    if (ext === 'json') {
      var parsed = JSON.parse(text);
      var arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.custom) ? parsed.custom : (Array.isArray(parsed.documents) ? parsed.documents : [parsed]));
      var docObj = arr[0];
      if (!docObj || !docObj.judul) throw new Error('Format JSON tidak memiliki properti perangkat ajar (judul).');
      return {
        ok: true,
        format: 'JSON',
        sourceFile: fileName,
        doc: Object.assign({
          mapel: (opts && opts.defaultMapel && opts.defaultMapel !== 'ALL') ? opts.defaultMapel : (docObj.mapel || 'Bahasa Indonesia'),
          kelas: docObj.kelas || 'VII',
          fase: docObj.fase || inferFaseFromKelas(docObj.kelas || 'VII'),
          jenisDokumen: docObj.jenisDokumen || 'Modul Ajar',
          bab: docObj.bab || 'Perangkat Impor',
          semester: docObj.semester || 'I (Ganjil)',
          alokasiWaktu: docObj.alokasiWaktu || '12 JP',
          ringkasan: docObj.ringkasan || docObj.judul,
          blocks: Array.isArray(docObj.blocks) ? docObj.blocks : []
        }, docObj),
        stats: { blocks: Array.isArray(docObj.blocks) ? docObj.blocks.length : 0 }
      };
    }
    var lines = String(text || '').split(/\r?\n/);
    var blocks = linesToBlocks(lines);
    if (!blocks.length) throw new Error('Berkas teks kosong.');
    var meta = detectMetadata(fileName, text, opts && opts.defaultMapel);
    return {
      ok: true,
      format: 'TEKS',
      sourceFile: fileName,
      doc: Object.assign({}, meta, {
        ringkasan: summarizeBlocks(blocks, meta.judul),
        blocks: blocks
      }),
      stats: { lines: lines.length, blocks: blocks.length }
    };
  }

  function parseArrayBuffer(buf, fileName, opts) {
    var name = String(fileName || 'dokumen');
    var ext = name.split('.').pop().toLowerCase();
    if (ext === 'pdf') return parsePdfArrayBuffer(buf, name, opts);
    if (ext === 'docx' || ext === 'doc') return parseDocxArrayBuffer(buf, name, opts);
    if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') return parseExcelArrayBuffer(buf, name, opts);
    var text = typeof TextDecoder === 'function' ? new TextDecoder('utf-8').decode(new Uint8Array(buf)) : '';
    if (ext === 'csv') return Promise.resolve(parseCsvString(text, name, opts));
    if (ext === 'txt' || ext === 'md' || ext === 'json') return Promise.resolve(parseTextOrJsonString(text, name, opts));
    return Promise.reject(new Error('Format "' + ext + '" belum didukung. Gunakan PDF (.pdf), Word (.docx), Excel (.xlsx/.xls/.csv), Teks (.txt/.md), atau JSON.'));
  }

  function parseFile(file, opts) {
    if (!file) return Promise.reject(new Error('File tidak valid.'));
    var readerPromise = typeof file.arrayBuffer === 'function'
      ? file.arrayBuffer()
      : new Promise(function (resolve, reject) {
          var r = new FileReader();
          r.onload = function () { resolve(r.result); };
          r.onerror = function () { reject(new Error('Gagal membaca berkas: ' + file.name)); };
          r.readAsArrayBuffer(file);
        });
    return readerPromise.then(function (buf) {
      return parseArrayBuffer(buf, file.name, opts);
    });
  }

  function renderInlinePanel(container, opts) {
    if (!container) return;
    opts = opts || {};
    var scope = opts.scope || 'simpro_default';
    var sch = opts.sch || {};
    var queue = [];

    function selectOpts(list, curVal) {
      var arr = list.slice();
      if (curVal && arr.indexOf(curVal) === -1) arr.unshift(curVal);
      return arr.map(function (v) {
        return '<option value="' + esc(v) + '"' + (v === curVal ? ' selected' : '') + '>' + esc(v) + '</option>';
      }).join('');
    }

    container.innerHTML =
      '<div class="imp-shell" style="display:flex;flex-direction:column;gap:14px;">' +
      '<div class="sub-card" style="background:color-mix(in srgb,var(--accent) 7%,var(--surface-soft));border-color:var(--border-strong);">' +
      '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">' +
      '<div><strong>Pusat Impor Perangkat Ajar Semua Mapel (Standar Kemendikdasmen)</strong>' +
      '<p style="font-size:0.8rem;color:var(--text-muted);margin:3px 0 0;">Fokus mendukung <strong>PDF (.pdf)</strong>, <strong>Excel (.xlsx / .xls / .csv)</strong> &amp; <strong>JSON</strong> untuk <strong>CP (BSKAP 046/2025)</strong>, <strong>ATP</strong>, <strong>KKTP</strong>, <strong>Prota</strong>, <strong>Promes</strong>, <strong>Modul Ajar/RPP+</strong>, <strong>LKPD</strong>, <strong>Asesmen</strong> &amp; <strong>KKA 127/2025</strong>. <em>(Untuk file Word .doc/.docx, simpan sebagai PDF agar tampilan 100% rapi.)</em></p></div>' +
      '<span class="badge">PDF &amp; Excel • Offline Ready</span>' +
      '</div></div>' +
      '<label id="imp_dropzone" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px 16px;border:2px dashed var(--border-strong);border-radius:16px;background:var(--surface-soft);cursor:pointer;text-align:center;">' +
      '<div style="font-size:1rem;font-weight:800;color:var(--accent);">Pilih atau Seret Dokumen PDF / Excel (.xlsx/.xls/.csv) ke Sini</div>' +
      '<div style="font-size:0.8rem;color:var(--text-muted);">Bisa pilih banyak file sekaligus (ATP, CP, KKTP, Prota, Promes, Modul Ajar dari semua mapel). File .doc/.docx harap diubah ke PDF terlebih dahulu.</div>' +
      '<span class="btn-primary btn-sm" style="margin-top:4px;">+ Pilih Berkas PDF / Excel</span>' +
      '<input type="file" id="imp_files" multiple accept=".pdf,.xlsx,.xls,.csv,.txt,.md,.json" style="display:none;" />' +
      '</label>' +
      '<div id="imp_status" style="font-size:0.8rem;color:var(--text-muted);"></div>' +
      '<div id="imp_queue_host"></div>' +
      '</div>';

    var dropEl = container.querySelector('#imp_dropzone');
    var fileInp = container.querySelector('#imp_files');
    var statusEl = container.querySelector('#imp_status');
    var queueHost = container.querySelector('#imp_queue_host');

    function redrawQueue() {
      if (!queue.length) {
        queueHost.innerHTML = '';
        return;
      }
      queueHost.innerHTML =
        '<div class="panel-card" style="padding:14px;">' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">' +
        '<strong>Antrean Pratinjau Impor (' + queue.length + ' Dokumen Siap Disimpan)</strong>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
        '<select id="imp_batch_mapel" class="select" style="width:auto;padding:5px 8px;font-size:0.78rem;"><option value="">Terapkan Mapel ke Semua...</option>' + selectOpts(KEMENDIKDASMEN_MAPELS, '') + '</select>' +
        '<button type="button" class="btn-outline btn-sm" id="imp_clear_q">Kosongkan</button>' +
        '<button type="button" class="btn-primary btn-sm" id="imp_save_all">Simpan Semua (' + queue.length + ') ke Gudang Perangkat</button>' +
        '</div></div>' +
        queue.map(function (item, idx) {
          var d = item.doc;
          return '<div class="sub-card" style="margin-bottom:10px;padding:12px;" data-q-idx="' + idx + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
            '<span class="badge">' + esc(item.format) + '</span>' +
            ((item.richHtml || item.originalFile) ? '<span class="badge" style="background:rgba(16,185,129,.15);color:#047857;border:1px solid rgba(16,185,129,.35);">✓ Format &amp; File Asli Tersimpan</span>' : '') +
            '<span style="font-size:0.76rem;color:var(--text-muted);">Sumber: <code>' + esc(item.sourceFile) + '</code> &bull; ' + (d.blocks ? d.blocks.length : 0) + ' blok konten' + (item.stats && item.stats.images ? (' &bull; ' + item.stats.images + ' gambar') : '') + '</span>' +
            '</div>' +
            '<button type="button" class="btn-danger btn-sm" data-q-del="' + idx + '">Hapus dari Antrean</button>' +
            '</div>' +
            '<div class="grid-3">' +
            '<div class="field-group"><label class="field-label">Judul Dokumen</label><input class="input" data-q-field="judul" data-q-idx="' + idx + '" value="' + esc(d.judul) + '" /></div>' +
            '<div class="field-group"><label class="field-label">Mata Pelajaran (Semua Mapel)</label><select class="select" data-q-field="mapel" data-q-idx="' + idx + '">' + selectOpts(KEMENDIKDASMEN_MAPELS, d.mapel) + '</select></div>' +
            '<div class="field-group"><label class="field-label">Jenis Perangkat</label><select class="select" data-q-field="jenisDokumen" data-q-idx="' + idx + '">' + selectOpts(KEMENDIKDASMEN_TYPES, d.jenisDokumen) + '</select></div>' +
            '</div>' +
            '<div class="grid-3">' +
            '<div class="field-group"><label class="field-label">Kelas / Fase</label><select class="select" data-q-field="kelas" data-q-idx="' + idx + '">' + selectOpts(KEMENDIKDASMEN_CLASSES, d.kelas) + '</select></div>' +
            '<div class="field-group"><label class="field-label">Semester</label><input class="input" data-q-field="semester" data-q-idx="' + idx + '" value="' + esc(d.semester || 'I & II') + '" /></div>' +
            '<div class="field-group"><label class="field-label">Alokasi Waktu</label><input class="input" data-q-field="alokasiWaktu" data-q-idx="' + idx + '" value="' + esc(d.alokasiWaktu || '-') + '" /></div>' +
            '</div>' +
            '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:4px;background:var(--surface);padding:8px 10px;border-radius:8px;border:1px solid var(--border);">' +
            '<strong>Pratinjau Ekstraksi:</strong> ' + esc(d.ringkasan) + '</div>' +
            '</div>';
        }).join('') +
        '</div>';

      queueHost.querySelectorAll('[data-q-field]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var idx = parseInt(inp.getAttribute('data-q-idx'), 10);
          var f = inp.getAttribute('data-q-field');
          if (!queue[idx]) return;
          queue[idx].doc[f] = inp.value;
          if (f === 'kelas') queue[idx].doc.fase = inferFaseFromKelas(inp.value);
        });
      });

      queueHost.querySelectorAll('[data-q-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = parseInt(b.getAttribute('data-q-del'), 10);
          queue.splice(idx, 1);
          redrawQueue();
        });
      });

      var batchSel = queueHost.querySelector('#imp_batch_mapel');
      if (batchSel) {
        batchSel.addEventListener('change', function () {
          if (!batchSel.value) return;
          queue.forEach(function (qItem) { qItem.doc.mapel = batchSel.value; });
          redrawQueue();
        });
      }

      var clrBtn = queueHost.querySelector('#imp_clear_q');
      if (clrBtn) clrBtn.addEventListener('click', function () { queue = []; redrawQueue(); });

      var saveAllBtn = queueHost.querySelector('#imp_save_all');
      if (saveAllBtn) {
        saveAllBtn.addEventListener('click', function () {
          if (!global.BinDeepLearningModule || typeof global.BinDeepLearningModule.saveDoc !== 'function') {
            if (global.SimUI) global.SimUI.toast('Gagal', 'Pustaka Deep Learning belum siap.', 'ERROR');
            return;
          }
          var dupHits = [];
          if (typeof global.BinDeepLearningModule.findMatchingFileDoc === 'function') {
            queue.forEach(function (item) {
              var m = global.BinDeepLearningModule.findMatchingFileDoc(scope, item.doc);
              if (m && m.doc) dupHits.push({ item: item, match: m });
            });
          }
          var doCommitImport = function (replaceDups) {
          var savedCodes = [];
          var updatedCodes = [];
          var assetSaves = [];
          queue.forEach(function (item) {
            var d = item.doc;
            var hit = replaceDups && typeof global.BinDeepLearningModule.findMatchingFileDoc === 'function'
              ? global.BinDeepLearningModule.findMatchingFileDoc(scope, d)
              : null;
            var targetCode = (hit && hit.doc && (typeof global.BinDeepLearningModule.canEditPerangkat !== 'function' || global.BinDeepLearningModule.canEditPerangkat(null, hit.doc)))
              ? hit.doc.kodeDokumen
              : '';
            var res = global.BinDeepLearningModule.saveDoc(scope, Object.assign({}, d, targetCode ? { kodeDokumen: targetCode } : {}, {
              penyusunNama: (sch && (sch.teacher_name || sch.teacherName)) || d.penyusunNama || '',
              penyusunNip: (sch && (sch.teacher_nip || sch.teacherNip)) || d.penyusunNip || ''
            }));
            if (res && res.ok) {
              savedCodes.push(res.kodeDokumen);
              if (res.mode === 'update') updatedCodes.push(res.kodeDokumen);
              if (global.SEStorage && typeof global.SEStorage.saveDocAsset === 'function' && (item.richHtml || item.originalFile)) {
                assetSaves.push(global.SEStorage.saveDocAsset(res.kodeDokumen, {
                  kodeDokumen: res.kodeDokumen,
                  format: item.format,
                  richHtml: item.richHtml || '',
                  richCleanHtml: item.richCleanHtml || '',
                  hasPageBorder: Boolean(item.hasPageBorder),
                  originalFile: item.originalFile || null,
                  savedAt: Date.now()
                }).catch(function () {}));
              }
            }
          });
          Promise.all(assetSaves).then(function () {
            if (typeof opts.onSaved === 'function') opts.onSaved(savedCodes);
          });
          queue = [];
          redrawQueue();
          statusEl.innerHTML = '<span style="color:var(--ok);font-weight:700;">' + savedCodes.length + ' perangkat ajar (' + esc(savedCodes.join(', ')) + ') tersimpan' + (updatedCodes.length ? (' — ' + updatedCodes.length + ' diperbarui anti-dobel') : '') + '!</span>';
          if (global.SimUI) global.SimUI.toast('Perangkat Tersimpan', savedCodes.length + ' dokumen berhasil disimpan' + (updatedCodes.length ? (' (' + updatedCodes.length + ' memperbarui dokumen lama agar tidak dobel)') : '') + '.', 'IMPOR');
          };
          var confirmMsg = dupHits.length
            ? ('Terdeteksi ' + dupHits.length + ' file/dokumen mirip sudah ada (' + dupHits.map(function (h) { return h.match.doc.kodeDokumen + (h.match.reason === 'file' ? ' • file sama' : ''); }).slice(0, 3).join(', ') + '). Pilih OK untuk MEMPERBARUI dokumen lama (anti-dobel) dan menyimpan sisanya.')
            : ('Pastikan Anda yakin ingin mengimpor dan menyimpan ' + queue.length + ' dokumen perangkat ajar ke Gudang Perangkat?');
          if (global.SimUI && typeof global.SimUI.confirm === 'function') {
            global.SimUI.confirm(dupHits.length ? 'Deteksi File Duplikat / Mirip' : 'Konfirmasi Impor Perangkat Ajar', confirmMsg, function () { doCommitImport(dupHits.length > 0); }, dupHits.length ? 'Perbarui & Simpan (Anti-Dobel)' : 'Ya, Impor & Simpan');
          } else if (typeof global.confirm === 'function') {
            if (global.confirm(confirmMsg)) doCommitImport(dupHits.length > 0);
          } else {
            doCommitImport(dupHits.length > 0);
          }
        });
      }
    }

    function handleFiles(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      if (!files.length) return;
      statusEl.textContent = 'Mengekstrak ' + files.length + ' dokumen (PDF / Excel)...';
      var errors = [];
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () {
          var extLow = String((f && f.name) || '').split('.').pop().toLowerCase();
          if (extLow === 'doc' || extLow === 'docx') {
            errors.push(f.name + ': Impor .doc/.docx pada Bank Modul dinonaktifkan agar tata letak selalu rapi. Simpan sebagai PDF (.pdf) atau Excel (.xlsx) lalu impor kembali.');
            return;
          }
          return parseFile(f, { defaultMapel: opts.defaultMapel }).then(function (res) {
            queue.push(res);
          }).catch(function (err) {
            errors.push(f.name + ': ' + ((err && err.message) || String(err)));
          });
        });
      });
      chain.then(function () {
        redrawQueue();
        if (errors.length) {
          statusEl.innerHTML = '<span style="color:var(--danger);font-weight:700;">Sebagian berkas gagal dibaca:</span> ' + esc(errors.join(' | '));
        } else {
          statusEl.innerHTML = '<span style="color:var(--accent);font-weight:700;">Ekstraksi selesai. Periksa metadata Mapel &amp; Jenis lalu klik Simpan Semua.</span>';
        }
      });
    }

    if (fileInp) {
      fileInp.addEventListener('change', function () {
        handleFiles(fileInp.files);
        fileInp.value = '';
      });
    }
    if (dropEl) {
      dropEl.addEventListener('dragover', function (e) { e.preventDefault(); dropEl.style.borderColor = 'var(--accent)'; });
      dropEl.addEventListener('dragleave', function () { dropEl.style.borderColor = 'var(--border-strong)'; });
      dropEl.addEventListener('drop', function (e) {
        e.preventDefault();
        dropEl.style.borderColor = 'var(--border-strong)';
        if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
      });
    }
  }

  function openImportModal(opts) {
    opts = opts || {};
    var modalFn = opts.modal || (global.SEUi && global.SEUi.modal);
    if (typeof modalFn !== 'function') {
      if (global.SimUI) global.SimUI.toast('Impor Perangkat', 'Buka tab RPP+ -> Impor PDF / Excel.', 'INFO');
      return;
    }
    var handle = modalFn({
      title: 'Impor Perangkat Ajar Semua Mapel (PDF / Excel)',
      wide: true,
      hideOk: true,
      cancelText: 'Tutup',
      body: '<div id="imp_modal_host"></div>',
      onOpen: function (rootWrap) {
        var root = (rootWrap && (rootWrap.el || rootWrap)) || document;
        var host = root.querySelector('#imp_modal_host');
        renderInlinePanel(host, Object.assign({}, opts, {
          onSaved: function (codes) {
            if (typeof opts.onSaved === 'function') opts.onSaved(codes);
            if (handle && typeof handle.close === 'function') handle.close();
          }
        }));
      }
    });
    return handle;
  }

  global.SimPerangkatImporter = {
    MAPELS: KEMENDIKDASMEN_MAPELS,
    TYPES: KEMENDIKDASMEN_TYPES,
    CLASSES: KEMENDIKDASMEN_CLASSES,
    detectMetadata: detectMetadata,
    parseCsvString: parseCsvString,
    parseExcelArrayBuffer: parseExcelArrayBuffer,
    parseDocxArrayBuffer: parseDocxArrayBuffer,
    parsePdfArrayBuffer: parsePdfArrayBuffer,
    buildDocxRichResult: buildDocxRichResult,
    sanitizeRichHtml: sanitizeRichHtml,
    parseArrayBuffer: parseArrayBuffer,
    parseFile: parseFile,
    renderInlinePanel: renderInlinePanel,
    openImportModal: openImportModal
  };
})(window);
