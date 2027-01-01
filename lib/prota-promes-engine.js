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
  var INACTIVE_HDR_RE = /^(|[-–—x×]|l|lib|libur(\s+.*)?|mpls|ld|sts(\s+.*)?|uts(\s+.*)?|sas(\s+.*)?|uas(\s+.*)?|asat(\s+.*)?|pas(\s+.*)?|pat(\s+.*)?|rpt(\s+.*)?|cm|classmeeting(\s+.*)?)$/i;
  var INACTIVE_CELL_RE = /^(l|lib|libur(\s+.*)?|mpls|ld|sts(\s+.*)?|uts(\s+.*)?|sas(\s+.*)?|uas(\s+.*)?|asat(\s+.*)?|pas(\s+.*)?|pat(\s+.*)?|rpt(\s+.*)?|cm|classmeeting(\s+.*)?)$/i;

  function isPureNumericJp(txt) {
    var s = String(txt === undefined || txt === null ? '' : txt).trim();
    if (!s) return false;
    return /^\d+([.,]\d+)?$/.test(s);
  }

  function hasNumericInBlockedCols(tbl, blockedSet) {
    if (!tbl || !Array.isArray(tbl.rows) || !blockedSet) return false;
    var weekCount = getPromesWeekCount(tbl);
    for (var r = 2; r < tbl.rows.length; r++) {
      var row = tbl.rows[r];
      if (!Array.isArray(row) || isPromesGroupRow(row) || isPromesTotalRow(row)) continue;
      for (var w = 0; w < weekCount; w++) {
        if (!blockedSet[w]) continue;
        if (isPureNumericJp(cellText(row[2 + w]))) return true;
      }
    }
    return false;
  }

  /**
   * Non-destructively clones & auto-shifts JP out of red/inactive week columns
   * (e.g. old saved Promes docs where Juli 1-2 headers are blank/red but stale numbers remained).
   */
  function autoShiftPromesIfNeeded(tbl, opts) {
    if (!tbl || !Array.isArray(tbl.rows) || !isPromesTable(tbl)) return tbl;
    opts = opts || {};
    var blk = detectPromesBlockedWeeks(tbl, opts.blockedWeeks);
    if (!blk.blockedList.length || !hasNumericInBlockedCols(tbl, blk.blockedSet)) return tbl;
    var clone = JSON.parse(JSON.stringify(tbl));
    var maxUsed = 0;
    var wkCount = getPromesWeekCount(clone);
    for (var rr = 2; rr < clone.rows.length; rr++) {
      var row = clone.rows[rr];
      if (!Array.isArray(row) || isPromesGroupRow(row) || isPromesTotalRow(row)) continue;
      for (var w = 0; w < wkCount; w++) {
        var v = isPureNumericJp(cellText(row[2 + w])) ? parseJpNum(cellText(row[2 + w])) : 0;
        if (v > maxUsed) maxUsed = v;
      }
    }
    var jpw = Math.max(parseJpNum(opts.jpPerWeek) || 0, maxUsed, 4);
    distributeProtaToPromesTable(clone, null, { jpPerWeek: jpw, blockedWeeks: opts.blockedWeeks });
    return clone;
  }

  function isInactiveWeekHeader(txt) {
    var s = String(txt === undefined || txt === null ? '' : txt).trim();
    if (!s) return true;
    return INACTIVE_HDR_RE.test(s);
  }

  function isInactiveWeekMarker(txt) {
    var s = String(txt === undefined || txt === null ? '' : txt).trim();
    if (!s) return false;
    return INACTIVE_CELL_RE.test(s);
  }

  function getPromesMonthHeaders(tbl) {
    var rows = (tbl && Array.isArray(tbl.rows)) ? tbl.rows : [];
    var r0 = rows[0] || [];
    var months = [];
    for (var c = 2; c < r0.length; c++) {
      var t = cellText(r0[c]).trim();
      if (t) months.push({ name: t, span: (r0[c] && typeof r0[c] === 'object' && r0[c].c) ? Number(r0[c].c) : 5 });
    }
    return months;
  }

  function getPromesWeekMeta(tbl) {
    var rows = (tbl && Array.isArray(tbl.rows)) ? tbl.rows : [];
    var weekCount = getPromesWeekCount(tbl);
    var r1 = Array.isArray(rows[1]) ? rows[1] : [];
    var months = getPromesMonthHeaders(tbl);
    var monthForWeek = [];
    months.forEach(function (m) {
      for (var k = 0; k < (m.span || 5); k++) monthForWeek.push(m.name);
    });
    var storedMeta = (tbl && tbl.inactiveWeeks && typeof tbl.inactiveWeeks === 'object') ? tbl.inactiveWeeks : {};
    var cellReasons = {};
    for (var rr = 2; rr < rows.length; rr++) {
      var chk = rows[rr];
      if (!Array.isArray(chk) || isPromesGroupRow(chk) || isPromesTotalRow(chk)) continue;
      for (var w = 0; w < weekCount; w++) {
        var mt = cellText(chk[2 + w]).trim();
        if (isInactiveWeekMarker(mt) && !cellReasons[w]) cellReasons[w] = mt.toUpperCase();
      }
    }
    var out = [];
    for (var wi = 0; wi < weekCount; wi++) {
      var hdrTxt = wi < r1.length ? cellText(r1[wi]).trim() : String((wi % 5) + 1);
      var hdrInactive = isInactiveWeekHeader(hdrTxt);
      var reason = storedMeta[wi] !== undefined
        ? String(storedMeta[wi] || '')
        : (cellReasons[wi] || (hdrInactive ? (hdrTxt || 'NON-AKTIF') : ''));
      var active = storedMeta[wi] === undefined && !hdrInactive && !cellReasons[wi];
      out.push({
        index: wi,
        month: monthForWeek[wi] || ('Bln ' + (Math.floor(wi / 5) + 1)),
        weekNum: (wi % 5) + 1,
        headerText: hdrTxt,
        active: active,
        reason: active ? '' : (reason || 'L')
      });
    }
    return out;
  }

  function detectPromesBlockedWeeks(tbl, extraBlocked) {
    var meta = getPromesWeekMeta(tbl);
    var blockedSet = {};
    var reasons = {};
    meta.forEach(function (m) {
      if (!m.active) { blockedSet[m.index] = true; reasons[m.index] = m.reason || 'L'; }
    });
    (Array.isArray(extraBlocked) ? extraBlocked : []).forEach(function (idx) {
      var n = parseInt(idx, 10);
      if (!isNaN(n) && n >= 0 && n < meta.length) {
        blockedSet[n] = true;
        if (!reasons[n]) reasons[n] = 'L';
      }
    });
    var blockedList = Object.keys(blockedSet).map(Number).sort(function (a, b) { return a - b; });
    return {
      blockedSet: blockedSet,
      blockedList: blockedList,
      reasons: reasons,
      totalWeeks: meta.length,
      effectiveCount: Math.max(0, meta.length - blockedList.length),
      meta: meta
    };
  }

  function setPromesWeekActive(tbl, weekIdx, active, label) {
    if (!tbl || !Array.isArray(tbl.rows)) return;
    if (!Array.isArray(tbl.rows[1])) tbl.rows[1] = [];
    var wk = parseInt(weekIdx, 10);
    if (isNaN(wk) || wk < 0) return;
    while (tbl.rows[1].length <= wk) tbl.rows[1].push({ t: String((tbl.rows[1].length % 5) + 1), h: true });
    if (!tbl.inactiveWeeks || typeof tbl.inactiveWeeks !== 'object') tbl.inactiveWeeks = {};
    if (active) {
      tbl.rows[1][wk] = { t: String((wk % 5) + 1), h: true };
      delete tbl.inactiveWeeks[wk];
      // Clear any marker in data rows for that week
      for (var r = 2; r < tbl.rows.length; r++) {
        var row = tbl.rows[r];
        if (!Array.isArray(row) || isPromesGroupRow(row) || isPromesTotalRow(row)) continue;
        if (row.length > 2 + wk && isInactiveWeekMarker(cellText(row[2 + wk]))) {
          row[2 + wk] = setCellText(row[2 + wk], '');
        }
      }
    } else {
      var lbl = String(label || '').trim();
      tbl.rows[1][wk] = { t: lbl || '', h: true };
      tbl.inactiveWeeks[wk] = lbl || 'L';
      // Clear numeric JP values in data rows for that week
      for (var r2 = 2; r2 < tbl.rows.length; r2++) {
        var row2 = tbl.rows[r2];
        if (!Array.isArray(row2) || isPromesGroupRow(row2) || isPromesTotalRow(row2)) continue;
        if (row2.length > 2 + wk) row2[2 + wk] = setCellText(row2[2 + wk], '');
      }
    }
  }

  function extractCalendarBlockedWeeks(agendas, isGenap) {
    var list = Array.isArray(agendas) ? agendas : [];
    var out = {};
    var monthMap = isGenap
      ? { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 }
      : { 6: 0, 7: 1, 8: 2, 9: 3, 10: 4, 11: 5 };
    list.forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var dStr = String(it.date || it.dateIso || it.startDate || '').slice(0, 10);
      var m = dStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return;
      var mo = parseInt(m[2], 10) - 1;
      var day = parseInt(m[3], 10);
      if (monthMap[mo] === undefined) return;
      var txt = [it.type, it.category, it.title].filter(Boolean).join(' ').toLowerCase();
      var lbl = '';
      if (/\bmpls\b/.test(txt)) lbl = 'MPLS';
      else if (/\b(sts|uts)\b/.test(txt)) lbl = 'STS';
      else if (/\b(sas|uas|pas)\b/.test(txt)) lbl = 'SAS';
      else if (/\b(asat|pat)\b/.test(txt)) lbl = 'ASAT';
      else if (/\b(classmeeting|rapor)\b/.test(txt)) lbl = 'RPT';
      else if (/\b(libur|holiday|cuti bersama|hari raya|idul|natal|nyepi|waisak|imlek)\b/.test(txt)) lbl = 'L';
      if (!lbl) return;
      var wkInMonth = Math.min(4, Math.floor((day - 1) / 7));
      var wkIdx = monthMap[mo] * 5 + wkInMonth;
      out[wkIdx] = lbl;
    });
    return out;
  }

  function distributeProtaToPromesTable(promesTbl, protaEntries, opts) {
    opts = opts || {};
    var rows = (promesTbl && Array.isArray(promesTbl.rows)) ? promesTbl.rows : [];
    var weekCount = getPromesWeekCount(promesTbl);
    var jpPerWeek = Math.max(1, parseJpNum(opts.jpPerWeek) || 4);
    var startWeek = Math.max(0, Math.min(weekCount - 1, parseInt(opts.startWeek || 0, 10)));
    var blkInfo = detectPromesBlockedWeeks(promesTbl, opts.blockedWeeks);
    var blockedSet = blkInfo.blockedSet;
    var effectiveCount = Math.max(0, weekCount - blkInfo.blockedList.filter(function (w) { return w >= startWeek; }).length - startWeek);
    var capacityJp = Math.round(effectiveCount * jpPerWeek * 100) / 100;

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
    var needTotal = 0;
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
      needTotal += jp;

      // Clear numeric values inside inactive/blocked columns (preserve text labels like 'Libur Semester 1')
      for (var c = 0; c < weekCount; c++) {
        var prevTxt = cellText(row[2 + c]).trim();
        var prevIsMarker = isInactiveWeekMarker(prevTxt);
        if (blockedSet[c]) {
          if (isPureNumericJp(prevTxt)) row[2 + c] = setCellText(row[2 + c], '');
        } else if (!prevIsMarker) {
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
    summary.blockedWeeks = blkInfo.blockedList;
    summary.effectiveWeeks = effectiveCount;
    summary.capacityJp = capacityJp;
    summary.needJp = Math.round(needTotal * 100) / 100;
    summary.shortfallJp = Math.max(0, Math.round((needTotal - capacityJp) * 100) / 100);
    summary.overflow = summary.shortfallJp > 0;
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

  function excelColLetter(idx) {
    var s = '';
    var n = idx + 1;
    while (n > 0) {
      var r = (n - 1) % 26;
      s = String.fromCharCode(65 + r) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function buildProtaSheetData(XLSX, tbl, meta) {
    var aoa = [
      ['PROGRAM TAHUNAN (PROTA) — ' + String(meta.schoolName || 'SMP NEGERI 1 GONDANG').toUpperCase()],
      ['Mata Pelajaran: ' + (meta.mapel || '-') + ' | Kelas: ' + (meta.kelas || '-') + ' | Tahun Pelajaran: ' + (meta.academicYear || '-')],
      ['Alokasi Waktu: ' + (meta.alokasiWaktu || '-')],
      []
    ];
    var hdrRowIdx = aoa.length; // 0-based (row 5 in Excel)
    aoa.push(['Bab', 'Alur Tujuan Pembelajaran', 'Materi', 'Alokasi Waktu (JP)']);
    var firstDataExcelRow = hdrRowIdx + 2; // 1-based Excel row
    var curBab = '';
    var lastDataExcelRow = firstDataExcelRow - 1;
    var rows = (tbl && Array.isArray(tbl.rows)) ? tbl.rows : [];
    for (var r = 1; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row) || !row.length || isProtaTotalRow(row)) continue;
      if (isProtaGroupRow(row)) {
        aoa.push([cellText(row[0]).trim(), '', '', '']);
        lastDataExcelRow++;
        continue;
      }
      curBab = getProtaBabText(row, curBab);
      var tp = getProtaTpText(row);
      var mat = row.length >= 4 ? cellText(row[2]).trim() : (row.length === 3 ? cellText(row[1]).trim() : '');
      var jp = parseJpNum(cellText(row[getProtaJpColIndex(row)]));
      aoa.push([curBab, tp, mat, jp > 0 ? jp : '']);
      lastDataExcelRow++;
    }
    var totalExcelRow = aoa.length + 1;
    aoa.push(['TOTAL', '', '', 0]);
    var ws = XLSX.utils.aoa_to_sheet(aoa);
    if (lastDataExcelRow >= firstDataExcelRow) {
      var info = analyzeProtaTable(tbl);
      ws['D' + totalExcelRow] = { t: 'n', f: 'SUM(D' + firstDataExcelRow + ':D' + lastDataExcelRow + ')', v: info.totalJp };
    }
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 3 } },
      { s: { r: totalExcelRow - 1, c: 0 }, e: { r: totalExcelRow - 1, c: 2 } }
    ];
    ws['!cols'] = [{ wch: 28 }, { wch: 56 }, { wch: 30 }, { wch: 16 }];
    return ws;
  }

  function buildPromesSheetData(XLSX, tbl, titleLabel, meta) {
    tbl = autoShiftPromesIfNeeded(tbl);
    var weekCount = getPromesWeekCount(tbl);
    var totalCols = 2 + weekCount;
    var aoa = [
      [titleLabel + ' — ' + String(meta.schoolName || 'SMP NEGERI 1 GONDANG').toUpperCase()],
      ['Mata Pelajaran: ' + (meta.mapel || '-') + ' | Kelas: ' + (meta.kelas || '-') + ' | Tahun Pelajaran: ' + (meta.academicYear || '-')],
      ['Alokasi Waktu: ' + (meta.alokasiWaktu || '-')],
      []
    ];
    var rows = (tbl && Array.isArray(tbl.rows)) ? tbl.rows : [];
    var r0 = ['Alur dan Tujuan Pembelajaran', 'Alokasi Waktu'];
    var r1 = ['', ''];
    var months = (titleLabel.toLowerCase().indexOf('genap') >= 0) ? MONTHS_GENAP : MONTHS_GANJIL;
    var monthsToUse = weekCount >= 30 ? months : [];
    if (monthsToUse.length) {
      monthsToUse.forEach(function (m) {
        r0.push(m, '', '', '', '');
        for (var w = 1; w <= 5; w++) r1.push(w);
      });
    } else {
      for (var wc = 1; wc <= weekCount; wc++) { r0.push('M' + wc); r1.push(wc); }
    }
    aoa.push(r0);
    aoa.push(r1);
    var firstDataExcelRow = aoa.length + 1;
    var lastDataExcelRow = firstDataExcelRow - 1;
    for (var r = 2; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row) || !row.length || isPromesTotalRow(row)) continue;
      if (isPromesGroupRow(row)) {
        var gRow = [cellText(row[0]).trim()];
        while (gRow.length < totalCols) gRow.push('');
        aoa.push(gRow);
        lastDataExcelRow++;
        continue;
      }
      var out = [cellText(row[0]).trim()];
      var alloc = parseJpNum(cellText(row[1]));
      out.push(alloc > 0 ? alloc : '');
      for (var c = 0; c < weekCount; c++) {
        var raw = cellText(row[2 + c]).trim();
        var num = parseJpNum(raw);
        if (raw && (raw.toUpperCase() === 'L' || raw.toUpperCase() === 'STS' || raw.toUpperCase() === 'SAS' || raw.toUpperCase() === 'ASAT')) {
          out.push(raw.toUpperCase());
        } else if (num > 0) {
          out.push(num);
        } else {
          out.push('');
        }
      }
      aoa.push(out);
      lastDataExcelRow++;
    }
    var sumInfo = recalcPromesTable(tbl);
    var totalExcelRow = aoa.length + 1;
    var totRow = ['JUMLAH JAM PELAJARAN', 0];
    for (var z = 0; z < weekCount; z++) totRow.push(0);
    aoa.push(totRow);

    var ws = XLSX.utils.aoa_to_sheet(aoa);
    var blkExcel = detectPromesBlockedWeeks(tbl, []);
    if (lastDataExcelRow >= firstDataExcelRow) {
      ws['B' + totalExcelRow] = { t: 'n', f: 'SUM(B' + firstDataExcelRow + ':B' + lastDataExcelRow + ')', v: sumInfo.totalAllocJp };
      for (var wi = 0; wi < weekCount; wi++) {
        var colL = excelColLetter(2 + wi);
        ws[colL + totalExcelRow] = { t: 'n', f: 'SUM(' + colL + firstDataExcelRow + ':' + colL + lastDataExcelRow + ')', v: sumInfo.weekSums[wi] || 0 };
        if (blkExcel.blockedSet[wi]) {
          for (var sr = 5; sr <= totalExcelRow; sr++) {
            var addr = colL + sr;
            if (!ws[addr]) ws[addr] = { t: 's', v: '' };
            ws[addr].s = { fill: { fgColor: { rgb: 'FEE2E2' } }, font: { color: { rgb: '991B1B' }, bold: sr === 6 } };
          }
        }
      }
    }
    var merges = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: totalCols - 1 } },
      { s: { r: 4, c: 0 }, e: { r: 5, c: 0 } },
      { s: { r: 4, c: 1 }, e: { r: 5, c: 1 } }
    ];
    if (monthsToUse.length) {
      for (var mi = 0; mi < monthsToUse.length; mi++) {
        merges.push({ s: { r: 4, c: 2 + mi * 5 }, e: { r: 4, c: 2 + mi * 5 + 4 } });
      }
    }
    ws['!merges'] = merges;
    var cols = [{ wch: 48 }, { wch: 13 }];
    for (var ci = 0; ci < weekCount; ci++) cols.push({ wch: 4.6 });
    ws['!cols'] = cols;
    return ws;
  }

  function buildProtaPromesWorkbook(XLSX, doc, opts) {
    if (!XLSX || !XLSX.utils) throw new Error('Library XLSX belum tersedia.');
    opts = opts || {};
    var sch = opts.sch || {};
    var meta = {
      schoolName: sch.school_name || sch.schoolName || 'SMP NEGERI 1 GONDANG',
      academicYear: sch.academic_year || sch.academicYear || '2026/2027',
      mapel: (doc && doc.mapel) || 'Bahasa Indonesia',
      kelas: (doc && doc.kelas) || 'VII',
      alokasiWaktu: (doc && doc.alokasiWaktu) || '-'
    };
    var wb = XLSX.utils.book_new();
    var blocks = (doc && Array.isArray(doc.blocks)) ? doc.blocks : [];
    var tbls = blocks.filter(function (b) { return b && b.type === 'table'; });
    if (doc && doc.jenisDokumen === 'Prota') {
      var pTbl = tbls.find(isProtaTable) || tbls[0];
      if (!pTbl) throw new Error('Tabel Prota tidak ditemukan.');
      XLSX.utils.book_append_sheet(wb, buildProtaSheetData(XLSX, pTbl, meta), 'Prota');
    } else {
      var pmTbls = tbls.filter(isPromesTable);
      if (!pmTbls.length) pmTbls = tbls;
      if (!pmTbls.length) throw new Error('Tabel Promes tidak ditemukan.');
      pmTbls.forEach(function (t, i) {
        var lbl = i === 0 ? 'PROGRAM SEMESTER (PROMES) I — GANJIL' : 'PROGRAM SEMESTER (PROMES) II — GENAP';
        var sName = i === 0 ? 'Promes Ganjil' : ('Promes Genap' + (i > 1 ? ' ' + (i + 1) : ''));
        XLSX.utils.book_append_sheet(wb, buildPromesSheetData(XLSX, t, lbl, meta), sName);
      });
    }
    return wb;
  }

  function exportProtaPromesToXlsx(doc, opts) {
    var ensureLib = function () {
      if (global.XLSX && global.XLSX.utils) return Promise.resolve(global.XLSX);
      if (typeof global.SELoadLibs === 'function') {
        return global.SELoadLibs(['xlsx']).then(function () { return global.XLSX; });
      }
      return Promise.reject(new Error('Library XLSX belum termuat.'));
    };
    return ensureLib().then(function (XLSX) {
      var wb = buildProtaPromesWorkbook(XLSX, doc, opts);
      var rawTitle = (doc && doc.judul) || (((doc && doc.jenisDokumen) || 'Prota') + ' ' + ((doc && doc.mapel) || 'Mapel') + ' Kelas ' + ((doc && doc.kelas) || 'VII'));
      var cleanXlsxName = String(rawTitle).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (cleanXlsxName.length > 96) cleanXlsxName = cleanXlsxName.slice(0, 96).trim();
      var finalXlsx = (cleanXlsxName || 'Prota_Promes') + '.xlsx';
      XLSX.writeFile(wb, finalXlsx);
      return { ok: true, filename: finalXlsx };
    });
  }

  var MASTER_WEEKS_BRIDGE_KEY = 'sim_master_effective_weeks_v1';

  function readMasterWeeks(kelasOpt) {
    if (global.SimStore && typeof global.SimStore.getMasterEffectiveWeeks === 'function') {
      try { return global.SimStore.getMasterEffectiveWeeks({ kelas: kelasOpt }); } catch (e) {}
    }
    try {
      var raw = localStorage.getItem(MASTER_WEEKS_BRIDGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          var k = String(kelasOpt || '').trim().toUpperCase();
          if (k && parsed.byGrade && parsed.byGrade[k]) {
            return Object.assign({}, parsed, {
              scopeGrade: k,
              isGradeOverride: true,
              ganjil: parsed.byGrade[k].ganjil,
              genap: parsed.byGrade[k].genap
            });
          }
          return Object.assign({}, parsed, { scopeGrade: 'ALL', isGradeOverride: false });
        }
      }
    } catch (e) {}
    return null;
  }

  function saveMasterWeeksBridge(patch, opts) {
    opts = opts || {};
    if (global.SimStore && typeof global.SimStore.saveMasterEffectiveWeeks === 'function') {
      return global.SimStore.saveMasterEffectiveWeeks(patch, opts);
    }
    var cur = readMasterWeeks() || {
      version: 1, locked: false, academicYear: '2026/2027',
      ganjil: { blocked: {}, effectiveCount: 30, totalSlots: 30 },
      genap: { blocked: {}, effectiveCount: 30, totalSlots: 30 },
      byGrade: {}
    };
    var gBlk = patch.ganjilBlocked || (cur.ganjil && cur.ganjil.blocked) || {};
    var nBlk = patch.genapBlocked || (cur.genap && cur.genap.blocked) || {};
    var grade = String(opts.scopeGrade || 'ALL').trim().toUpperCase();
    var next = JSON.parse(JSON.stringify(cur));
    if (grade === 'VII' || grade === 'VIII' || grade === 'IX') {
      if (!next.byGrade) next.byGrade = {};
      next.byGrade[grade] = {
        ganjil: { blocked: gBlk, effectiveCount: Math.max(0, 30 - Object.keys(gBlk).length), totalSlots: 30 },
        genap: { blocked: nBlk, effectiveCount: Math.max(0, 30 - Object.keys(nBlk).length), totalSlots: 30 },
        updatedBy: opts.actor || 'Guru',
        updatedAt: new Date().toISOString()
      };
    } else {
      next.ganjil = { blocked: gBlk, effectiveCount: Math.max(0, 30 - Object.keys(gBlk).length), totalSlots: 30 };
      next.genap = { blocked: nBlk, effectiveCount: Math.max(0, 30 - Object.keys(nBlk).length), totalSlots: 30 };
    }
    next.version = (Number(cur.version) || 1) + 1;
    next.updatedBy = opts.actor || 'Guru';
    next.updatedAt = new Date().toISOString();
    try { localStorage.setItem(MASTER_WEEKS_BRIDGE_KEY, JSON.stringify(next)); } catch (e) {}
    return { ok: true, master: next, scopeGrade: grade };
  }

  function applyMasterWeeksToPromesTable(tbl, blockedMap) {
    if (!tbl || !Array.isArray(tbl.rows)) return 0;
    var map = (blockedMap && typeof blockedMap === 'object') ? blockedMap : {};
    var applied = 0;
    for (var wk = 0; wk < 30; wk++) {
      var lbl = map[String(wk)];
      if (lbl !== undefined && String(lbl).trim() !== '') {
        setPromesWeekActive(tbl, wk, false, String(lbl).trim());
        applied++;
      } else {
        setPromesWeekActive(tbl, wk, true, '');
      }
    }
    return applied;
  }

  var KALDIK_JATIM_PRESETS = {
    '2026/2027': {
      academicYear: '2026/2027',
      region: 'Jawa Timur',
      source: 'SK Kadisdik Provinsi Jawa Timur (Kaldik 2026/2027) + SKB 3 Menteri 2026–2027',
      ganjil: { blocked: { '0': 'L', '1': 'L', '2': 'MPLS', '15': 'STS', '27': 'SAS', '28': 'L', '29': 'L' }, effectiveCount: 23, totalSlots: 30 },
      genap: { blocked: { '0': 'L', '11': 'L', '27': 'ASAT', '28': 'L', '29': 'L' }, effectiveCount: 25, totalSlots: 30 },
      holidays: [
        { date: '2026-07-01', title: 'Libur Kenaikan Kelas (1–12 Jul 2026)', type: 'Libur', category: 'Libur Kaldik Jatim' },
        { date: '2026-07-13', title: 'Hari Pertama Masuk Sekolah & MPLS TP 2026/2027', type: 'MPLS', category: 'Kaldik Jatim' },
        { date: '2026-08-17', title: 'Libur Nasional HUT RI ke-81', type: 'Libur', category: 'Libur Nasional' },
        { date: '2026-08-25', title: 'Libur Maulid Nabi Muhammad SAW 1448 H', type: 'Libur', category: 'Libur Nasional' },
        { date: '2026-10-01', title: 'Kegiatan Tengah Semester (KTS) / STS Ganjil (1–3 Okt)', type: 'STS', category: 'Kaldik Jatim' },
        { date: '2026-12-21', title: 'Libur Semester Ganjil (21–31 Des 2026)', type: 'Libur', category: 'Libur Kaldik Jatim' },
        { date: '2026-12-25', title: 'Libur Hari Raya Natal', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-01-01', title: 'Libur Tahun Baru 2027 Masehi', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-01-04', title: 'Hari Pertama Masuk Sekolah Semester Genap', type: 'Kegiatan', category: 'Kaldik Jatim' },
        { date: '2027-01-05', title: 'Libur Isra Mikraj Nabi Muhammad SAW 1448 H', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-02-05', title: 'Cuti Bersama Tahun Baru Imlek 2578', type: 'Libur', category: 'Cuti Bersama' },
        { date: '2027-02-06', title: 'Libur Tahun Baru Imlek 2578 Kongzili', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-03-08', title: 'Libur Hari Suci Nyepi 1949', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-03-09', title: 'Cuti Bersama Idulfitri 1448 H', type: 'Libur', category: 'Cuti Bersama' },
        { date: '2027-03-10', title: 'Libur Hari Raya Idulfitri 1448 H (Hari 1)', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-03-11', title: 'Libur Hari Raya Idulfitri 1448 H (Hari 2)', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-03-12', title: 'Cuti Bersama Idulfitri 1448 H', type: 'Libur', category: 'Cuti Bersama' },
        { date: '2027-03-15', title: 'Cuti Bersama Idulfitri 1448 H', type: 'Libur', category: 'Cuti Bersama' },
        { date: '2027-03-26', title: 'Libur Wafat Yesus Kristus (Jumat Agung)', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-05-01', title: 'Libur Hari Buruh Internasional', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-05-06', title: 'Libur Kenaikan Yesus Kristus', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-05-17', title: 'Libur Hari Raya Iduladha 1448 H', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-05-20', title: 'Libur Hari Raya Waisak 2571 BE', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-06-01', title: 'Libur Hari Lahir Pancasila', type: 'Libur', category: 'Libur Nasional' },
        { date: '2027-06-21', title: 'Perkiraan Awal Libur Akhir Tahun Ajaran 2026/2027', type: 'Libur', category: 'Libur Kaldik Jatim' }
      ]
    }
  };

  function getKaldikJatimPreset(academicYearOpt) {
    var yr = String(academicYearOpt || '2026/2027').trim();
    var p = KALDIK_JATIM_PRESETS[yr] || KALDIK_JATIM_PRESETS['2026/2027'];
    return JSON.parse(JSON.stringify(p));
  }

  function loadKaldikJatimManifest(academicYearOpt) {
    var yr = String(academicYearOpt || '2026/2027').trim();
    var fallback = getKaldikJatimPreset(yr);
    if (typeof fetch !== 'function') return Promise.resolve(fallback);
    return fetch('kaldik-jatim.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && data.years && (data.years[yr] || data.years[data.defaultAcademicYear])) {
          var chosen = data.years[yr] || data.years[data.defaultAcademicYear];
          return JSON.parse(JSON.stringify(chosen));
        }
        return fallback;
      })
      .catch(function () { return fallback; });
  }

  global.SimProtaPromesEngine = {
    version: '1.5.0',
    KALDIK_JATIM_PRESETS: KALDIK_JATIM_PRESETS,
    getKaldikJatimPreset: getKaldikJatimPreset,
    loadKaldikJatimManifest: loadKaldikJatimManifest,
    MASTER_WEEKS_BRIDGE_KEY: MASTER_WEEKS_BRIDGE_KEY,
    readMasterWeeks: readMasterWeeks,
    saveMasterWeeksBridge: saveMasterWeeksBridge,
    applyMasterWeeksToPromesTable: applyMasterWeeksToPromesTable,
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
    isInactiveWeekHeader: isInactiveWeekHeader,
    isInactiveWeekMarker: isInactiveWeekMarker,
    isPureNumericJp: isPureNumericJp,
    autoShiftPromesIfNeeded: autoShiftPromesIfNeeded,
    getPromesWeekMeta: getPromesWeekMeta,
    detectPromesBlockedWeeks: detectPromesBlockedWeeks,
    setPromesWeekActive: setPromesWeekActive,
    extractCalendarBlockedWeeks: extractCalendarBlockedWeeks,
    analyzeProtaTable: analyzeProtaTable,
    recalcProtaTable: recalcProtaTable,
    autoFillProtaJp: autoFillProtaJp,
    recalcPromesTable: recalcPromesTable,
    distributeProtaToPromesTable: distributeProtaToPromesTable,
    buildProtaDocTemplate: buildProtaDocTemplate,
    buildPromesDocFromProta: buildPromesDocFromProta,
    extractBabItemsFromAtpDoc: extractBabItemsFromAtpDoc,
    buildDefaultBabItems: buildDefaultBabItems,
    buildProtaPromesWorkbook: buildProtaPromesWorkbook,
    exportProtaPromesToXlsx: exportProtaPromesToXlsx
  };
})(typeof window !== 'undefined' ? window : globalThis);
