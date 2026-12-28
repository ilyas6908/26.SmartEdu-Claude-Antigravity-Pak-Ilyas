/* =====================================================================
 * prota-promes-engine.js — Shared Zero-Dependency JP Auto Engine
 * Pengaturan JP Otomatis Program Tahunan (Prota) <-> Program Semester (Promes)
 * Berlaku untuk semua Mata Pelajaran & Kelas VII, VIII, IX (Kemendikdasmen).
 * Dapat dipasang identik di SIM Sekolah Pro & 26.SmartEdu-Claude-Antigravity-Pak-Ilyas.
 * ===================================================================== */
(function (global) {
  'use strict';

  var MAPEL_JP_PRESETS = {
    'Bahasa Indonesia': 6,
    'Matematika': 5,
    'IPA': 5,
    'IPS': 4,
    'Bahasa Inggris': 4,
    'Pendidikan Pancasila': 3,
    'PAIBP': 3,
    'PJOK': 3,
    'Informatika': 2,
    'Koding & AI (KKA)': 2,
    'Seni Budaya': 2,
    'Prakarya': 2,
    'Bahasa Daerah': 2,
    'BK': 1,
    'Kokurikuler': 2,
    'Lintas Mapel': 2
  };

  var MONTHS_GANJIL = ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var MONTHS_GENAP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];

  function normText(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  function cellText(cell) {
    if (cell && typeof cell === 'object') return String(cell.t != null ? cell.t : '');
    return cell == null ? '' : String(cell);
  }

  function cellObj(cell) {
    return cell && typeof cell === 'object' ? cell : null;
  }

  function setCellText(cell, val) {
    var str = val == null ? '' : String(val);
    if (cell && typeof cell === 'object') {
      return Object.assign({}, cell, { t: str });
    }
    return str;
  }

  function parseJpNum(raw) {
    var m = String(raw == null ? '' : raw).replace(',', '.').match(/\d+(\.\d+)?/);
    if (!m) return 0;
    var n = parseFloat(m[0]);
    return isFinite(n) && n >= 0 ? n : 0;
  }

  function formatJpNum(n) {
    var v = Math.round((Number(n) || 0) * 100) / 100;
    if (v <= 0) return '';
    return Number.isInteger(v) ? String(v) : String(v).replace('.', ',');
  }

  function getDefaultJpPerWeek(mapel) {
    var name = String(mapel || '').trim();
    if (MAPEL_JP_PRESETS[name] != null) return MAPEL_JP_PRESETS[name];
    var low = name.toLowerCase();
    var keys = Object.keys(MAPEL_JP_PRESETS);
    for (var i = 0; i < keys.length; i++) {
      if (low.indexOf(keys[i].toLowerCase()) >= 0 || keys[i].toLowerCase().indexOf(low) >= 0) {
        return MAPEL_JP_PRESETS[keys[i]];
      }
    }
    return 4;
  }

  /* ---- Identify table roles safely (works with rowspan/colspan variations) ---- */
  function isProtaTotalRow(row) {
    if (!Array.isArray(row) || !row.length) return false;
    var first = normText(cellText(row[0]));
    return first === 'total' || first === 'jumlah' || first.indexOf('total ') === 0 || first.indexOf('jumlah ') === 0;
  }

  function isProtaGroupRow(row) {
    if (!Array.isArray(row) || !row.length) return false;
    if (isProtaTotalRow(row)) return false;
    var obj = cellObj(row[0]);
    if (obj && obj.g) return true;
    if (row.length === 1 && parseInt((obj && obj.c) || 1, 10) >= 2) return true;
    return false;
  }

  function isProtaHeaderRow(row, ri) {
    if (!Array.isArray(row) || !row.length) return false;
    if (ri === 0) return true;
    var joined = row.map(cellText).join(' ').toLowerCase();
    return joined.indexOf('alur tujuan') >= 0 && joined.indexOf('alokasi') >= 0;
  }

  function getProtaJpColIndex(row) {
    if (!Array.isArray(row) || !row.length) return -1;
    return row.length - 1;
  }

  function getProtaTpText(row) {
    if (!Array.isArray(row) || row.length < 2) return '';
    // First row of a Bab has 4 cells: [Bab (rowspan), TP, Materi, JP]; subsequent rows have 3 cells: [TP, Materi, JP]
    if (row.length >= 4) return cellText(row[1]).trim();
    if (row.length === 3) return cellText(row[0]).trim();
    return cellText(row[0]).trim();
  }

  function getProtaBabText(row, curBab) {
    if (!Array.isArray(row) || !row.length) return curBab || '';
    if (row.length >= 4) {
      var cand = cellText(row[0]).trim();
      if (cand) return cand;
    }
    return curBab || '';
  }

  function isProtaTable(tbl) {
    if (!tbl || !Array.isArray(tbl.rows) || tbl.rows.length < 2) return false;
    var head = tbl.rows[0].map(cellText).join(' ').toLowerCase();
    return head.indexOf('alokasi') >= 0 && (head.indexOf('bab') >= 0 || head.indexOf('alur') >= 0 || head.indexOf('tujuan') >= 0);
  }

  function isPromesGroupRow(row) {
    if (!Array.isArray(row) || !row.length) return false;
    var obj = cellObj(row[0]);
    if (obj && obj.g) return true;
    if (row.length === 1 && parseInt((obj && obj.c) || 1, 10) >= 6) return true;
    return false;
  }

  function isPromesTotalRow(row) {
    if (!Array.isArray(row) || !row.length) return false;
    var first = normText(cellText(row[0]));
    return first.indexOf('jumlah jam') === 0 || first.indexOf('total jam') === 0 || first === 'jumlah jp' || first === 'total jp' || first === 'jumlah';
  }

  function isPromesTable(tbl) {
    if (!tbl || !Array.isArray(tbl.rows) || tbl.rows.length < 3) return false;
    var h0 = tbl.rows[0].map(cellText).join(' ').toLowerCase();
    var cols = Number(tbl.cols || 0);
    return cols >= 12 || (h0.indexOf('juli') >= 0 || h0.indexOf('januari') >= 0);
  }

  /* ---- PROTA: Collect TP rows, recalculate TOTAL, and auto-fill JP ---- */
  function analyzeProtaTable(tbl) {
    var rows = (tbl && Array.isArray(tbl.rows)) ? tbl.rows : [];
    var entries = [];
    var totalRowIdx = -1;
    var curBab = '';
    var sumJp = 0;

    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row) || !row.length) continue;
      if (isProtaHeaderRow(row, r)) continue;
      if (isProtaGroupRow(row)) continue;
      if (isProtaTotalRow(row)) {
        totalRowIdx = r;
        continue;
      }
      curBab = getProtaBabText(row, curBab);
      var jpIdx = getProtaJpColIndex(row);
      var tpText = getProtaTpText(row);
      var materi = row.length >= 4 ? cellText(row[2]).trim() : (row.length === 3 ? cellText(row[1]).trim() : '');
      var jp = parseJpNum(cellText(row[jpIdx]));
      sumJp += jp;
      entries.push({ rowIdx: r, jpColIdx: jpIdx, bab: curBab, tp: tpText, materi: materi, jp: jp });
    }

    return {
      entries: entries,
      totalRowIdx: totalRowIdx,
      totalJp: Math.round(sumJp * 100) / 100,
      rowCount: entries.length
    };
  }

  function recalcProtaTable(tbl) {
    var info = analyzeProtaTable(tbl);
    if (info.totalRowIdx >= 0 && tbl.rows[info.totalRowIdx]) {
      var totRow = tbl.rows[info.totalRowIdx];
      var lastIdx = totRow.length - 1;
      totRow[lastIdx] = setCellText(totRow[lastIdx], info.totalJp > 0 ? formatJpNum(info.totalJp) : '0');
    }
    return info;
  }

  /**
   * Auto-fills Prota JP values using:
   * - mode: 'even' (evenly distribute targetJp = jpPerWeek * (weeksGanjil + weeksGenap), rounding nicely to multiples of step)
   * - mode: 'uniform' (set every TP row to uniformJp)
   * - mode: 'proportional' (weight by chapter counts / existing non-zero weights)
   */
  function autoFillProtaJp(tbl, opts) {
    opts = opts || {};
    var info = analyzeProtaTable(tbl);
    if (!info.entries.length) return info;

    var mode = opts.mode || 'even';
    var jpPerWeek = Math.max(1, parseJpNum(opts.jpPerWeek) || 4);
    var weeksGanjil = Math.max(1, parseJpNum(opts.weeksGanjil) || 18);
    var weeksGenap = Math.max(1, parseJpNum(opts.weeksGenap) || 18);
    var reserveJp = Math.max(0, parseJpNum(opts.reserveJp) || 0);
    var targetTotal = opts.targetTotal != null
      ? Math.max(0, parseJpNum(opts.targetTotal))
      : Math.max(0, Math.round(jpPerWeek * (weeksGanjil + weeksGenap) - reserveJp));
    var step = Math.max(1, parseInt(opts.step || 1, 10));

    if (mode === 'uniform') {
      var uVal = Math.max(1, parseJpNum(opts.uniformJp) || 4);
      info.entries.forEach(function (e) {
        tbl.rows[e.rowIdx][e.jpColIdx] = setCellText(tbl.rows[e.rowIdx][e.jpColIdx], formatJpNum(uVal));
      });
      return recalcProtaTable(tbl);
    }

    var n = info.entries.length;
    var weights = info.entries.map(function (e) {
      if (mode === 'proportional') return e.jp > 0 ? e.jp : 1;
      return 1;
    });
    var wSum = weights.reduce(function (a, b) { return a + b; }, 0) || n;

    // Distribute integer multiples of step so sum matches targetTotal cleanly
    var targetUnits = Math.floor(targetTotal / step);
    var leftoverTarget = targetTotal - targetUnits * step;
    var rawUnits = weights.map(function (w) { return (w / wSum) * targetUnits; });
    var floorUnits = rawUnits.map(function (u) { return Math.floor(u); });
    var assignedUnits = floorUnits.reduce(function (a, b) { return a + b; }, 0);
    var remainUnits = targetUnits - assignedUnits;

    // Largest remainder allocation
    var order = rawUnits
      .map(function (u, i) { return { i: i, frac: u - Math.floor(u) }; })
      .sort(function (a, b) { return b.frac - a.frac || a.i - b.i; });
    for (var k = 0; k < remainUnits; k++) {
      floorUnits[order[k % order.length].i] += 1;
    }

    for (var j = 0; j < n; j++) {
      var jpVal = floorUnits[j] * step;
      if (j === 0 && leftoverTarget > 0) jpVal += leftoverTarget;
      tbl.rows[info.entries[j].rowIdx][info.entries[j].jpColIdx] = setCellText(
        tbl.rows[info.entries[j].rowIdx][info.entries[j].jpColIdx],
        formatJpNum(jpVal)
      );
    }

    return recalcProtaTable(tbl);
  }

  /* ---- PROMES: Recalculate totals & distribute JP from Prota ---- */
  function getPromesWeekCount(tbl) {
    var rows = (tbl && Array.isArray(tbl.rows)) ? tbl.rows : [];
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row)) continue;
      if (isPromesTotalRow(row) || (!isPromesGroupRow(row) && r >= 2 && row.length >= 4)) {
        return Math.max(0, row.length - 2);
      }
    }
    var cols = Number((tbl && tbl.cols) || 0);
    return cols > 2 ? cols - 2 : 30;
  }

  function recalcPromesTable(tbl) {
    var rows = (tbl && Array.isArray(tbl.rows)) ? tbl.rows : [];
    var weekCount = getPromesWeekCount(tbl);
    var totalRowIdx = -1;
    var sumAlloc = 0;
    var sumWeeks = new Array(weekCount);
    for (var w = 0; w < weekCount; w++) sumWeeks[w] = 0;
    var tpCount = 0;
    var distributedTotal = 0;

    for (var r = 2; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row) || !row.length) continue;
      if (isPromesGroupRow(row)) continue;
      if (isPromesTotalRow(row)) {
        totalRowIdx = r;
        continue;
      }
      if (row.length < 3) continue;
      tpCount++;
      sumAlloc += parseJpNum(cellText(row[1]));
      for (var wc = 0; wc < weekCount; wc++) {
        var raw = cellText(row[2 + wc]).trim().toUpperCase();
        if (raw && raw !== 'L' && raw !== 'STS' && raw !== 'SAS' && raw !== 'ASAT' && raw !== '-') {
          var v = parseJpNum(raw);
          sumWeeks[wc] += v;
          distributedTotal += v;
        }
      }
    }

    if (totalRowIdx >= 0 && rows[totalRowIdx]) {
      var tRow = rows[totalRowIdx];
      while (tRow.length < weekCount + 2) tRow.push('');
      tRow[1] = setCellText(tRow[1], sumAlloc > 0 ? formatJpNum(sumAlloc) : '');
      for (var wi = 0; wi < weekCount; wi++) {
        tRow[2 + wi] = setCellText(tRow[2 + wi], sumWeeks[wi] > 0 ? formatJpNum(sumWeeks[wi]) : '');
      }
    }

    return {
      tpCount: tpCount,
      totalRowIdx: totalRowIdx,
      totalAllocJp: Math.round(sumAlloc * 100) / 100,
      distributedJp: Math.round(distributedTotal * 100) / 100,
      weekSums: sumWeeks
    };
  }

  function findBestProtaMatch(tpText, protaEntries, usedMap) {
    var q = normText(tpText);
    if (!q) return null;
    // 1. Exact normalized match
    for (var i = 0; i < protaEntries.length; i++) {
      if (usedMap[i]) continue;
      if (normText(protaEntries[i].tp) === q) {
        usedMap[i] = true;
        return protaEntries[i];
      }
    }
    // 2. Prefix / substring match
    for (var j = 0; j < protaEntries.length; j++) {
      if (usedMap[j]) continue;
      var cand = normText(protaEntries[j].tp);
      if (cand && (cand.indexOf(q.slice(0, 32)) === 0 || q.indexOf(cand.slice(0, 32)) === 0)) {
        usedMap[j] = true;
        return protaEntries[j];
      }
    }
    return null;
  }

  /**
   * Distributes JP from Prota entries sequentially into a Promes table's weekly slots.
   * Respects jpPerWeek cap per column and skips blockedWeeks (0-based array of week indices).
   */
  function distributeProtaToPromesTable(promesTbl, protaEntries, opts) {
    opts = opts || {};
    var rows = (promesTbl && Array.isArray(promesTbl.rows)) ? promesTbl.rows : [];
    var weekCount = getPromesWeekCount(promesTbl);
    var jpPerWeek = Math.max(1, parseJpNum(opts.jpPerWeek) || 4);
    var startWeek = Math.max(0, Math.min(weekCount - 1, parseInt(opts.startWeek || 0, 10)));
    var blockedSet = {};
    (Array.isArray(opts.blockedWeeks) ? opts.blockedWeeks : []).forEach(function (idx) {
      blockedSet[parseInt(idx, 10)] = true;
    });
    // Also detect any week where a row already holds 'L'/'STS'/'SAS'/'ASAT'
    for (var rr = 2; rr < rows.length; rr++) {
      var chkRow = rows[rr];
      if (!Array.isArray(chkRow) || isPromesGroupRow(chkRow) || isPromesTotalRow(chkRow)) continue;
      for (var w = 0; w < weekCount; w++) {
        var mark = cellText(chkRow[2 + w]).trim().toUpperCase();
        if (mark === 'L' || mark === 'STS' || mark === 'SAS' || mark === 'ASAT') {
          blockedSet[w] = true;
        }
      }
    }

    var usedMap = opts.usedMap || {};
    var wkPtr = startWeek;
    var wkUsed = 0;
    var advanceWeek = function () {
      wkPtr++;
      wkUsed = 0;
      while (wkPtr < weekCount && blockedSet[wkPtr]) wkPtr++;
    };
    while (wkPtr < weekCount && blockedSet[wkPtr]) wkPtr++;

    var matched = 0;
    for (var r = 2; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row) || isPromesGroupRow(row) || isPromesTotalRow(row) || row.length < 3) continue;
      while (row.length < weekCount + 2) row.push('');

      var tpTxt = cellText(row[0]);
      var jp = parseJpNum(cellText(row[1]));
      if (Array.isArray(protaEntries) && protaEntries.length) {
        var hit = findBestProtaMatch(tpTxt, protaEntries, usedMap);
        if (hit) {
          jp = hit.jp;
          row[1] = setCellText(row[1], jp > 0 ? formatJpNum(jp) : '');
          matched++;
        }
      }

      // Clear non-marker numeric values in this row before refilling
      for (var c = 0; c < weekCount; c++) {
        var prevMark = cellText(row[2 + c]).trim().toUpperCase();
        if (prevMark !== 'L' && prevMark !== 'STS' && prevMark !== 'SAS' && prevMark !== 'ASAT') {
          row[2 + c] = setCellText(row[2 + c], '');
        }
      }

      // Sequentially allocate jp across available effective weeks
      var remain = jp;
      var safety = 0;
      while (remain > 0 && wkPtr < weekCount && safety < 200) {
        safety++;
        if (blockedSet[wkPtr]) { advanceWeek(); continue; }
        var room = Math.round((jpPerWeek - wkUsed) * 100) / 100;
        if (room <= 0) { advanceWeek(); continue; }
        var take = Math.min(remain, room);
        var curVal = parseJpNum(cellText(row[2 + wkPtr]));
        row[2 + wkPtr] = setCellText(row[2 + wkPtr], formatJpNum(curVal + take));
        wkUsed = Math.round((wkUsed + take) * 100) / 100;
        remain = Math.round((remain - take) * 100) / 100;
        if (wkUsed >= jpPerWeek) advanceWeek();
      }
    }

    var summary = recalcPromesTable(promesTbl);
    summary.matched = matched;
    summary.overflow = wkPtr >= weekCount;
    return summary;
  }

  /**
   * Builds a clean Prota table or Promes (2 tables: Ganjil + Genap) pair for ANY mapel & kelas (VII/VIII/IX).
   * If an existing ATP document is provided, automatically pulls Bab & TP items from it.
   */
  function buildProtaDocTemplate(opts) {
    opts = opts || {};
    var mapel = String(opts.mapel || 'Matematika').trim();
    var kelas = String(opts.kelas || 'VII').trim();
    var jpPerWeek = Math.max(1, parseJpNum(opts.jpPerWeek) || getDefaultJpPerWeek(mapel));
    var weeksGanjil = Math.max(1, parseJpNum(opts.weeksGanjil) || 18);
    var weeksGenap = Math.max(1, parseJpNum(opts.weeksGenap) || 18);
    var babItems = Array.isArray(opts.babItems) && opts.babItems.length
      ? opts.babItems
      : buildDefaultBabItems(mapel, kelas);

    var rows = [
      [{ t: 'Bab', h: true }, { t: 'Alur Tujuan Pembelajaran', h: true }, { t: 'Materi', h: true }, { t: 'Alokasi Waktu (JP)', h: true }]
    ];
    babItems.forEach(function (b) {
      var tps = Array.isArray(b.tps) && b.tps.length ? b.tps : ['Peserta didik memahami dan menerapkan konsep ' + b.bab + '.'];
      tps.forEach(function (tp, idx) {
        if (idx === 0) {
          rows.push([{ t: b.bab, r: tps.length }, tp, b.materi || b.bab, '']);
        } else {
          rows.push([tp, b.materi || b.bab, '']);
        }
      });
    });
    rows.push([{ t: 'TOTAL', c: 3 }, '0']);

    var tbl = { type: 'table', cols: 4, rows: rows };
    var info = autoFillProtaJp(tbl, {
      mode: opts.mode || 'even',
      jpPerWeek: jpPerWeek,
      weeksGanjil: weeksGanjil,
      weeksGenap: weeksGenap,
      step: opts.step || 2
    });

    return {
      kodeDokumen: '',
      mapel: mapel,
      kelas: kelas,
      fase: 'D',
      jenisDokumen: 'Prota',
      bab: 'Tahunan (' + babItems.length + ' Bab)',
      judul: 'Program Tahunan (Prota) ' + mapel + ' — Kelas ' + kelas,
      semester: 'I & II (Ganjil & Genap)',
      alokasiWaktu: info.totalJp + ' JP (' + jpPerWeek + ' JP/minggu)',
      ringkasan: 'Program Tahunan otomatis ' + mapel + ' Kelas ' + kelas + ' (' + (weeksGanjil + weeksGenap) + ' minggu efektif, ' + info.totalJp + ' JP).',
      blocks: [
        { type: 'heading', text: 'PROGRAM TAHUNAN (PROTA) — ' + mapel.toUpperCase() + ' KELAS ' + kelas },
        { type: 'text', text: 'Alokasi Mingguan: ' + jpPerWeek + ' JP/minggu | Minggu Efektif: ' + weeksGanjil + ' (Ganjil) + ' + weeksGenap + ' (Genap) | Total: ' + info.totalJp + ' JP' },
        tbl
      ]
    };
  }

  function buildSinglePromesTable(babItems, months, jpPerWeek, protaEntries, usedMap, blockedWeeks) {
    var totalCols = 2 + months.length * 5;
    var r0 = [{ t: 'Alur dan Tujuan Pembelajaran', r: 2, h: true }, { t: 'Alokasi Waktu', r: 2, h: true }];
    var r1 = [];
    months.forEach(function (m) {
      r0.push({ t: m, c: 5, h: true });
      for (var w = 1; w <= 5; w++) r1.push({ t: String(w), h: true });
    });
    var rows = [r0, r1];
    babItems.forEach(function (b) {
      rows.push([{ t: b.bab, c: totalCols, g: true }]);
      var tps = Array.isArray(b.tps) && b.tps.length ? b.tps : ['Peserta didik memahami dan menerapkan konsep ' + b.bab + '.'];
      tps.forEach(function (tp) {
        var row = [tp, ''];
        for (var k = 0; k < months.length * 5; k++) row.push('');
        rows.push(row);
      });
    });
    var totRow = ['JUMLAH JAM PELAJARAN', ''];
    for (var z = 0; z < months.length * 5; z++) totRow.push('');
    rows.push(totRow);

    var tbl = { type: 'table', cols: totalCols, rows: rows };
    distributeProtaToPromesTable(tbl, protaEntries, {
      jpPerWeek: jpPerWeek,
      usedMap: usedMap,
      blockedWeeks: blockedWeeks || []
    });
    return tbl;
  }

  function buildPromesDocFromProta(protaDoc, opts) {
    opts = opts || {};
    var mapel = String((protaDoc && protaDoc.mapel) || opts.mapel || 'Matematika').trim();
    var kelas = String((protaDoc && protaDoc.kelas) || opts.kelas || 'VII').trim();
    var jpPerWeek = Math.max(1, parseJpNum(opts.jpPerWeek) || getDefaultJpPerWeek(mapel));
    var protaTbl = (protaDoc && Array.isArray(protaDoc.blocks) ? protaDoc.blocks : []).find(function (b) {
      return b && b.type === 'table' && isProtaTable(b);
    });
    var protaInfo = protaTbl ? analyzeProtaTable(protaTbl) : { entries: [], totalJp: 0 };

    // Group Prota entries by Bab keeping original order
    var groups = [];
    var gMap = {};
    protaInfo.entries.forEach(function (e) {
      var bKey = e.bab || 'Bab 1';
      if (!gMap[bKey]) {
        gMap[bKey] = { bab: bKey, materi: e.materi, tps: [] };
        groups.push(gMap[bKey]);
      }
      gMap[bKey].tps.push(e.tp || e.materi || bKey);
    });
    if (!groups.length) groups = buildDefaultBabItems(mapel, kelas);

    var splitIdx = Math.ceil(groups.length / 2);
    var ganjilGroups = groups.slice(0, splitIdx);
    var genapGroups = groups.slice(splitIdx);
    var usedMap = {};
    var tblGanjil = buildSinglePromesTable(ganjilGroups, MONTHS_GANJIL, jpPerWeek, protaInfo.entries, usedMap, opts.blockedGanjil);
    var tblGenap = buildSinglePromesTable(genapGroups.length ? genapGroups : ganjilGroups, MONTHS_GENAP, jpPerWeek, protaInfo.entries, usedMap, opts.blockedGenap);

    return {
      kodeDokumen: '',
      mapel: mapel,
      kelas: kelas,
      fase: 'D',
      jenisDokumen: 'Promes',
      bab: 'Semester I & II (' + groups.length + ' Bab)',
      judul: 'Program Semester (Promes) ' + mapel + ' — Kelas ' + kelas,
      semester: 'I & II (Ganjil & Genap)',
      alokasiWaktu: protaInfo.totalJp + ' JP (' + jpPerWeek + ' JP/minggu)',
      ringkasan: 'Program Semester otomatis terdistribusi dari Prota ' + mapel + ' Kelas ' + kelas + ' (' + jpPerWeek + ' JP/minggu).',
      blocks: [
        { type: 'heading', text: 'PROGRAM SEMESTER (PROMES) I — GANJIL (JULI – DESEMBER)' },
        tblGanjil,
        { type: 'heading', text: 'PROGRAM SEMESTER (PROMES) II — GENAP (JANUARI – JUNI)' },
        tblGenap
      ]
    };
  }

  function buildDefaultBabItems(mapel, kelas) {
    var k = String(kelas || 'VII');
    return [
      { bab: 'Bab 1: Konsep Dasar ' + mapel + ' (' + k + ')', materi: 'Pengantar & Pemahaman Konsep', tps: [
        'Peserta didik mampu memahami konsep dasar dan karakteristik materi Bab 1 ' + mapel + ' kelas ' + k + '.',
        'Peserta didik mampu mengidentifikasi permasalahan kontekstual terkait Bab 1 secara tepat.',
        'Peserta didik mampu menyajikan hasil eksplorasi Bab 1 secara kolaboratif.'
      ]},
      { bab: 'Bab 2: Penerapan & Penalaran ' + mapel, materi: 'Analisis & Latihan Kontekstual', tps: [
        'Peserta didik mampu menerapkan prosedur dan konsep Bab 2 dalam situasi nyata.',
        'Peserta didik mampu menganalisis pola dan hubungan antar konsep secara kritis.',
        'Peserta didik mampu mengevaluasi solusi yang dihasilkan pada proyek mini Bab 2.'
      ]},
      { bab: 'Bab 3: Pendalaman Semester Ganjil', materi: 'Proyek & Refleksi Tengah Tahun', tps: [
        'Peserta didik mampu menyintesis pemahaman Bab 1–2 melalui tugas proyek terpadu.',
        'Peserta didik mampu merefleksikan capaian dan perbaikan belajar semester ganjil.'
      ]},
      { bab: 'Bab 4: Pengembangan Konsep Lanjutan', materi: 'Eksplorasi & Pemodelan', tps: [
        'Peserta didik mampu mengembangkan pemodelan sederhana dari konsep lanjutan Bab 4.',
        'Peserta didik mampu membandingkan beberapa alternatif penyelesaian masalah.',
        'Peserta didik mampu mengomunikasikan hasil kerja secara runtut dan berbasis bukti.'
      ]},
      { bab: 'Bab 5: Kolaborasi & Inovasi Terapan', materi: 'Studi Kasus Nyata', tps: [
        'Peserta didik mampu merancang produk atau solusi terapan berbasis studi kasus.',
        'Peserta didik mampu bekerja sama dan memberi umpan balik konstruktif.',
        'Peserta didik mampu mendemonstrasikan karya inovatif di depan kelas.'
      ]},
      { bab: 'Bab 6: Evaluasi & Refleksi Akhir Tahun', materi: 'Penguatan & Asesmen Akhir', tps: [
        'Peserta didik mampu meninjau kembali keterkaitan seluruh materi selama 1 tahun.',
        'Peserta didik mampu menyelesaikan asesmen reflektif akhir tahun secara mandiri.'
      ]}
    ];
  }

  function extractBabItemsFromAtpDoc(atpDoc) {
    if (!atpDoc || !Array.isArray(atpDoc.blocks)) return null;
    var tbl = atpDoc.blocks.find(function (b) { return b && b.type === 'table' && Array.isArray(b.rows) && b.rows.length > 2; });
    if (!tbl) return null;
    var groups = [];
    var cur = null;
    for (var r = 1; r < tbl.rows.length; r++) {
      var row = tbl.rows[r];
      if (!Array.isArray(row) || row.length < 2) continue;
      var c0 = cellText(row[0]).trim();
      var c1 = cellText(row[1]).trim();
      if (/^bab\s*\d+/i.test(c0) || row.length >= 4) {
        if (c0 && (!cur || cur.bab !== c0)) {
          cur = { bab: c0, materi: cellText(row[2] || row[1]).trim(), tps: [] };
          groups.push(cur);
        }
        if (c1 && cur) cur.tps.push(c1);
      } else if (cur && c0) {
        cur.tps.push(c0);
      }
    }
    return groups.length ? groups : null;
  }

  global.SimProtaPromesEngine = {
    version: '1.0.1',
    MAPEL_JP_PRESETS: MAPEL_JP_PRESETS,
    MONTHS_GANJIL: MONTHS_GANJIL,
    MONTHS_GENAP: MONTHS_GENAP,
    normText: normText,
    parseJpNum: parseJpNum,
    formatJpNum: formatJpNum,
    getDefaultJpPerWeek: getDefaultJpPerWeek,
    isProtaTable: isProtaTable,
    isProtaGroupRow: isProtaGroupRow,
    isPromesTable: isPromesTable,
    isProtaTotalRow: isProtaTotalRow,
    isPromesTotalRow: isPromesTotalRow,
    analyzeProtaTable: analyzeProtaTable,
    recalcProtaTable: recalcProtaTable,
    autoFillProtaJp: autoFillProtaJp,
    recalcPromesTable: recalcPromesTable,
    distributeProtaToPromesTable: distributeProtaToPromesTable,
    buildProtaDocTemplate: buildProtaDocTemplate,
    buildPromesDocFromProta: buildPromesDocFromProta,
    extractBabItemsFromAtpDoc: extractBabItemsFromAtpDoc,
    buildDefaultBabItems: buildDefaultBabItems
  };
})(typeof window !== 'undefined' ? window : globalThis);
