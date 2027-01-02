/**
 * 26. SmartEdu One — Modul Bank Modul Ajar Bahasa Indonesia Deep Learning (Fase D: VII–IX)
 * Integrasi native dari 31. Modul Ajar BIN Deep Learning ke menu Perangkat Ajar.
 * Memanfaatkan Kop Surat, Tanda Tangan (ruang stempel 18%), Cetak/PDF Engine, Modal & Tema Proyek 26.
 */
(function (global) {
  'use strict';

  var DEFAULT_PAGE_LIMIT = 9;
  var JP_MAPEL_PREF_PREFIX = 'sim_jpw_mapel_v1:';
  var queryCache = new Map();
  var cachedScope = '';

  function readMapelJpPref(mapel) {
    var k = JP_MAPEL_PREF_PREFIX + String(mapel || '').trim().toLowerCase();
    try {
      var v = parseFloat(global.localStorage.getItem(k) || '');
      return (isFinite(v) && v >= 1 && v <= 12) ? v : 0;
    } catch (e) { return 0; }
  }

  function saveMapelJpPref(mapel, val) {
    var n = parseFloat(val);
    if (!isFinite(n) || n < 1 || n > 12) return;
    var k = JP_MAPEL_PREF_PREFIX + String(mapel || '').trim().toLowerCase();
    try { global.localStorage.setItem(k, String(n)); } catch (e) {}
  }

  function resolveDocJpPerWeek(docObj, mapelVal, PPE) {
    if (docObj && Number(docObj.jpPerWeek) >= 1 && Number(docObj.jpPerWeek) <= 12) {
      return Number(docObj.jpPerWeek);
    }
    var txt = String((docObj && docObj.alokasiWaktu) || '') + ' ' + String((docObj && docObj.ringkasan) || '');
    var m = txt.match(/(\d+(?:[.,]\d+)?)\s*JP\s*\/\s*(?:minggu|mgg|pekan)/i);
    if (m) {
      var parsed = parseFloat(m[1].replace(',', '.'));
      if (isFinite(parsed) && parsed >= 1 && parsed <= 12) return parsed;
    }
    var pref = readMapelJpPref(mapelVal || (docObj && docObj.mapel) || '');
    if (pref > 0) return pref;
    return (PPE && typeof PPE.getDefaultJpPerWeek === 'function') ? PPE.getDefaultJpPerWeek(mapelVal || (docObj && docObj.mapel) || 'Bahasa Indonesia') : 4;
  }

  function replaceAlokasiJpw(rawText, totalJp, jpw) {
    var s = String(rawText || '').trim();
    if (!jpw) return s;
    if (/(\d+(?:[.,]\d+)?)\s*JP\s*\/\s*(?:minggu|mgg|pekan)/i.test(s)) {
      return s.replace(/(\d+(?:[.,]\d+)?)\s*JP\s*\/\s*(?:minggu|mgg|pekan)/i, jpw + ' JP/minggu');
    }
    if (totalJp > 0) return totalJp + ' JP (' + jpw + ' JP/minggu)';
    return s ? (s + ' (' + jpw + ' JP/minggu)') : (jpw + ' JP/minggu');
  }

  function pad3(n) {
    var s = String(n);
    while (s.length < 3) s = '0' + s;
    return s;
  }

  function nowStamp() {
    var d = new Date();
    function p2(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
  }

  function escHtml(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function lsRead(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function lsWrite(key, val) {
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function lsRemove(key) {
    try { global.localStorage.removeItem(key); } catch (e) {}
  }

  function scopeKeys(scope) {
    var s = String(scope || 'default');
    return {
      scope: s,
      CUSTOM: 'se26_bindl_custom_' + s,
      EDITED: 'se26_bindl_edited_' + s,
      DELETED: 'se26_bindl_deleted_' + s,
      TRASH: 'se26_bindl_trash_' + s
    };
  }
  var TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

  function logDocAudit(action, detail) {
    var S = global.SimStore;
    if (!S || typeof S.addAudit !== 'function') return;
    try {
      var role = typeof S.getActiveRole === 'function' ? S.getActiveRole() : 'USER';
      S.addAudit(role, action, detail);
    } catch (e) {}
  }

  function getTrashItems(scope) {
    var K = scopeKeys(scope);
    var raw = lsRead(K.TRASH, []);
    if (!Array.isArray(raw)) return [];
    var now = Date.now();
    var kept = [];
    var pruned = [];
    for (var i = 0; i < raw.length; i++) {
      var it = raw[i];
      if (!it || !it.kodeDokumen) continue;
      if (it.expiresAt && Number(it.expiresAt) <= now) pruned.push(it);
      else kept.push(it);
    }
    if (pruned.length) {
      lsWrite(K.TRASH, kept);
      if (global.SEStorage && typeof global.SEStorage.delDocAsset === 'function') {
        pruned.forEach(function (p) {
          try { global.SEStorage.delDocAsset(p.kodeDokumen); } catch (e) {}
        });
      }
    }
    return kept;
  }

  function recordTrashItem(scope, docSnapshot, ctx) {
    if (!docSnapshot || !docSnapshot.kodeDokumen) return null;
    var K = scopeKeys(scope);
    var items = getTrashItems(scope).filter(function (x) { return x.kodeDokumen !== docSnapshot.kodeDokumen; });
    var actor = getActiveTeacherIdentity(ctx);
    var now = Date.now();
    var entry = {
      kodeDokumen: docSnapshot.kodeDokumen,
      judul: docSnapshot.judul || docSnapshot.kodeDokumen,
      mapel: docSnapshot.mapel || '',
      kelas: docSnapshot.kelas || '',
      jenisDokumen: docSnapshot.jenisDokumen || '',
      _status: docSnapshot._status || 'official',
      doc: Object.assign({}, docSnapshot),
      deletedAt: new Date(now).toISOString(),
      expiresAt: now + TRASH_TTL_MS,
      deletedBy: actor.name || actor.role || 'User',
      deletedByNip: actor.nip || '',
      deletedByRole: actor.role || 'USER'
    };
    items.unshift(entry);
    if (items.length > 80) items.length = 80;
    lsWrite(K.TRASH, items);
    return entry;
  }

  function purgeTrashItem(scope, kode) {
    var K = scopeKeys(scope);
    var next = getTrashItems(scope).filter(function (x) { return x.kodeDokumen !== kode; });
    lsWrite(K.TRASH, next);
    if (global.SEStorage && typeof global.SEStorage.delDocAsset === 'function') {
      try { global.SEStorage.delDocAsset(kode); } catch (e) {}
    }
    return next;
  }

  function emptyTrash(scope) {
    var K = scopeKeys(scope);
    var cur = getTrashItems(scope);
    lsRemove(K.TRASH);
    if (global.SEStorage && typeof global.SEStorage.delDocAsset === 'function') {
      cur.forEach(function (it) {
        try { global.SEStorage.delDocAsset(it.kodeDokumen); } catch (e) {}
      });
    }
    return cur.length;
  }

  function getActiveTeacherIdentity(ctx) {
    var S = global.SimStore;
    var st = (S && typeof S.getState === 'function') ? (S.getState() || {}) : {};
    var sch = st.school || {};
    var boot = (ctx && ctx.S && ctx.S.boot) || {};
    var role = (S && typeof S.getActiveRole === 'function') ? String(S.getActiveRole() || 'GURU').toUpperCase() : String(boot.role || 'GURU').toUpperCase();
    return {
      name: String(boot.name || sch.teacherName || '').trim(),
      nip: String(boot.nip || sch.teacherNip || '').replace(/\s+/g, ''),
      role: role
    };
  }

  function isDocOfficial(doc) {
    if (!doc) return false;
    if (doc.isOfficial === true || doc.approvedByKepsek === true || doc.isLocked === true) return true;
    return doc._status !== 'custom' && !doc.hasOriginalFile;
  }

  function isDocOwnedByActiveTeacher(doc, ctx) {
    if (!doc) return false;
    var actor = getActiveTeacherIdentity(ctx);
    var docNip = String(doc.penyusunNip || '').replace(/\s+/g, '');
    if (actor.nip && docNip && docNip === actor.nip) return true;
    var norm = function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
    var aName = norm(actor.name);
    var dName = norm(doc.penyusunNama);
    if (aName && dName && (aName === dName || dName.indexOf(aName) >= 0 || aName.indexOf(dName) >= 0)) return true;
    return false;
  }

  function isOfficialLockActive() {
    var S = global.SimStore;
    if (!S || typeof S.getAuthorityPolicy !== 'function') return true;
    return S.getAuthorityPolicy().lockOfficialDocs !== false;
  }

  var OFFLINE_ID_KEY = 'se26_offline_school_v1';
  var DEFAULT_OFFLINE_SCHOOL = {
    school_name: 'SMP NEGERI 1 GONDANG',
    address: 'Jl. Raya Karangkuten, Gondang, Mojokerto, 61372',
    npsn: '20502646',
    city: 'Mojokerto',
    academic_year: '2026/2027',
    semester: 'I (Ganjil)',
    headmaster_name: "SUBA'I, S.Pd.",
    headmaster_nip: '196812071997031003',
    teacher_name: 'ILYAS, S.Pd.',
    teacher_nip: '196908052007011026',
    teacher_mapel: 'Bahasa Indonesia',
    logo_kab_url: '',
    logo_url: ''
  };

  function getOfflineIdentity() {
    var saved = lsRead(OFFLINE_ID_KEY, null);
    if (saved && typeof saved === 'object') {
      return Object.assign({}, DEFAULT_OFFLINE_SCHOOL, saved);
    }
    // Migrasi otomatis satu kali dari PustakaAjar BIN versi sebelumnya jika ada
    var legacy = lsRead('pustakaAjar.identitasSekolah.v1', null);
    if (legacy && typeof legacy === 'object') {
      var migrated = Object.assign({}, DEFAULT_OFFLINE_SCHOOL, {
        school_name: legacy.namaSekolah || DEFAULT_OFFLINE_SCHOOL.school_name,
        address: legacy.alamatSekolah || DEFAULT_OFFLINE_SCHOOL.address,
        npsn: legacy.npsn || DEFAULT_OFFLINE_SCHOOL.npsn,
        city: legacy.kotaPenetapan || DEFAULT_OFFLINE_SCHOOL.city,
        academic_year: legacy.tahunPelajaran || DEFAULT_OFFLINE_SCHOOL.academic_year,
        semester: legacy.semester || DEFAULT_OFFLINE_SCHOOL.semester,
        headmaster_name: legacy.namaKepalaSekolah || DEFAULT_OFFLINE_SCHOOL.headmaster_name,
        headmaster_nip: legacy.nipKepalaSekolah || DEFAULT_OFFLINE_SCHOOL.headmaster_nip,
        teacher_name: legacy.namaGuru || DEFAULT_OFFLINE_SCHOOL.teacher_name,
        teacher_nip: legacy.nipGuru || DEFAULT_OFFLINE_SCHOOL.teacher_nip,
        teacher_mapel: legacy.mataPelajaran || DEFAULT_OFFLINE_SCHOOL.teacher_mapel,
        logo_kab_url: legacy.logoKabupaten || '',
        logo_url: legacy.logoSekolah || ''
      });
      lsWrite(OFFLINE_ID_KEY, migrated);
      return migrated;
    }
    return Object.assign({}, DEFAULT_OFFLINE_SCHOOL);
  }

  function saveOfflineIdentity(nextObj) {
    var merged = Object.assign({}, getOfflineIdentity(), nextObj || {});
    lsWrite(OFFLINE_ID_KEY, merged);
    return merged;
  }

  function maybeMigrateLegacyDocs(scope) {
    var K = scopeKeys(scope);
    var migKey = 'se26_bindl_mig_' + K.scope;
    try {
      if (global.localStorage.getItem(migKey)) return;
      var lCust = lsRead('pustakaAjar.customDocs.v1', null);
      var lEdit = lsRead('pustakaAjar.editedDocs.v1', null);
      var lDel = lsRead('pustakaAjar.deletedCodes.v1', null);
      if (Array.isArray(lCust) && lCust.length && !lsRead(K.CUSTOM, null)) lsWrite(K.CUSTOM, lCust);
      if (lEdit && typeof lEdit === 'object' && Object.keys(lEdit).length && !lsRead(K.EDITED, null)) lsWrite(K.EDITED, lEdit);
      if (Array.isArray(lDel) && lDel.length && !lsRead(K.DELETED, null)) lsWrite(K.DELETED, lDel);
      global.localStorage.setItem(migKey, '1');
    } catch (e) {}
  }

  function ensureCacheScope(scope) {
    var s = String(scope || 'default');
    if (cachedScope !== s) {
      queryCache.clear();
      cachedScope = s;
    }
  }

  function invalidateCache() {
    queryCache.clear();
  }

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeDocMapel(d) {
    if (!d || typeof d !== 'object') return d;
    if (!d.mapel) return Object.assign({}, d, { mapel: 'Bahasa Indonesia' });
    return d;
  }

  function getSeedDocs() {
    var list = [];
    if (Array.isArray(global.BIN_DL_SEED)) {
      for (var i = 0; i < global.BIN_DL_SEED.length; i++) {
        if (global.BIN_DL_SEED[i]) list.push(normalizeDocMapel(global.BIN_DL_SEED[i]));
      }
    }
    if (Array.isArray(global.CROSS_MAPEL_DL_SEED)) {
      for (var j = 0; j < global.CROSS_MAPEL_DL_SEED.length; j++) {
        if (global.CROSS_MAPEL_DL_SEED[j]) list.push(normalizeDocMapel(global.CROSS_MAPEL_DL_SEED[j]));
      }
    }
    if (Array.isArray(global.ALL_MAPEL_DL_SEED)) {
      for (var k = 0; k < global.ALL_MAPEL_DL_SEED.length; k++) {
        if (global.ALL_MAPEL_DL_SEED[k]) list.push(normalizeDocMapel(global.ALL_MAPEL_DL_SEED[k]));
      }
    }
    return list;
  }

  function getMergedDocs(scope) {
    maybeMigrateLegacyDocs(scope);
    var K = scopeKeys(scope);
    var seed = getSeedDocs();
    var editedMap = lsRead(K.EDITED, {});
    var customList = lsRead(K.CUSTOM, []);
    var deletedList = lsRead(K.DELETED, []);
    var deletedSet = {};
    if (Array.isArray(deletedList)) {
      for (var d = 0; d < deletedList.length; d++) deletedSet[deletedList[d]] = true;
    }

    var merged = [];
    for (var i = 0; i < seed.length; i++) {
      var doc = seed[i];
      if (!doc || deletedSet[doc.kodeDokumen]) continue;
      if (editedMap && typeof editedMap === 'object' && editedMap[doc.kodeDokumen]) {
        var upd = Object.assign({}, doc, editedMap[doc.kodeDokumen]);
        upd._status = 'edited';
        merged.push(upd);
      } else {
        merged.push(doc);
      }
    }

    if (Array.isArray(customList)) {
      for (var j = 0; j < customList.length; j++) {
        var cd = customList[j];
        if (!cd || deletedSet[cd.kodeDokumen]) continue;
        var copy = Object.assign({ mapel: 'Bahasa Indonesia' }, cd);
        copy._status = 'custom';
        merged.unshift(copy);
      }
    }
    return merged;
  }

  function generateNextModCode(scope) {
    var K = scopeKeys(scope);
    var all = getMergedDocs(scope);
    var deletedList = lsRead(K.DELETED, []);
    var codes = [];
    for (var i = 0; i < all.length; i++) codes.push(all[i].kodeDokumen);
    if (Array.isArray(deletedList)) {
      for (var j = 0; j < deletedList.length; j++) codes.push(deletedList[j]);
    }
    var now = new Date();
    var m = now.getMonth() + 1;
    var ym = String(now.getFullYear()) + (m < 10 ? '0' + m : String(m));
    var re = new RegExp('^MOD-' + ym + '-(\\d+)$');
    var maxNum = 0;
    for (var k = 0; k < codes.length; k++) {
      var match = String(codes[k] || '').match(re);
      if (match) {
        var num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    }
    return 'MOD-' + ym + '-' + pad3(maxNum + 1);
  }

  function docSlotKey(doc) {
    if (!doc) return '';
    return [
      String(doc.mapel || 'Bahasa Indonesia').trim().toLowerCase(),
      String(doc.kelas || 'VII').trim().toUpperCase(),
      String(doc.jenisDokumen || 'Modul Ajar').trim().toLowerCase()
    ].join('|');
  }

  function docRankScore(doc) {
    if (!doc) return 0;
    var base = doc._status === 'custom' ? 300 : (doc._status === 'edited' ? 200 : 100);
    var ts = Date.parse(String(doc.tanggalDiperbarui || '').replace(' ', 'T')) || 0;
    var codeNum = 0;
    var m = String(doc.kodeDokumen || '').match(/(\d+)$/);
    if (m) codeNum = parseInt(m[1], 10) || 0;
    return base * 1e13 + ts + codeNum;
  }

  function analyzeSlotVersions(allDocs) {
    var groups = {};
    var order = [];
    for (var i = 0; i < allDocs.length; i++) {
      var d = allDocs[i];
      var k = docSlotKey(d);
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(d);
    }
    var winnerByKey = {};
    var altCountByKey = {};
    var versionLabelByCode = {};
    var supersededSet = {};
    var dupGroups = [];

    for (var oi = 0; oi < order.length; oi++) {
      var gk = order[oi];
      var arr = groups[gk].slice().sort(function (a, b) { return docRankScore(b) - docRankScore(a); });
      var winner = arr[0];
      winnerByKey[gk] = winner;
      altCountByKey[gk] = arr.length;
      for (var vi = 0; vi < arr.length; vi++) {
        var verNum = arr.length - vi;
        versionLabelByCode[arr[vi].kodeDokumen] = 'v' + verNum;
        if (vi > 0) supersededSet[arr[vi].kodeDokumen] = winner.kodeDokumen;
      }
      if (arr.length > 1) {
        dupGroups.push({
          key: gk,
          mapel: String(winner.mapel || 'Bahasa Indonesia'),
          kelas: String(winner.kelas || 'VII'),
          jenisDokumen: String(winner.jenisDokumen || 'Modul Ajar'),
          winner: winner,
          superseded: arr.slice(1),
          count: arr.length
        });
      }
    }
    return {
      groups: groups,
      winnerByKey: winnerByKey,
      altCountByKey: altCountByKey,
      versionLabelByCode: versionLabelByCode,
      supersededSet: supersededSet,
      dupGroups: dupGroups
    };
  }

  function findSlotDuplicates(scope) {
    return analyzeSlotVersions(getMergedDocs(scope)).dupGroups;
  }

  function findExistingSlotDocs(scope, docLike) {
    var key = docSlotKey(docLike);
    if (!key) return [];
    var all = getMergedDocs(scope);
    return all.filter(function (d) { return docSlotKey(d) === key; }).sort(function (a, b) { return docRankScore(b) - docRankScore(a); });
  }

  function findMatchingFileDoc(scope, docLike) {
    if (!docLike) return null;
    var all = getMergedDocs(scope);
    var fn = String(docLike.originalFileName || '').trim().toLowerCase();
    var fsz = Number(docLike.originalSize || 0);
    if (fn) {
      var byFile = all.find(function (d) {
        var dfn = String(d.originalFileName || '').trim().toLowerCase();
        var dsz = Number(d.originalSize || 0);
        return dfn === fn && (!fsz || !dsz || dsz === fsz);
      });
      if (byFile) return { reason: 'file', doc: byFile };
    }
    var slotKey = docSlotKey(docLike);
    var ttl = String(docLike.judul || '').trim().toLowerCase();
    var bySlotTitle = all.find(function (d) {
      return docSlotKey(d) === slotKey && String(d.judul || '').trim().toLowerCase() === ttl;
    });
    if (bySlotTitle) return { reason: 'title', doc: bySlotTitle };
    var slotMatches = all.filter(function (d) { return docSlotKey(d) === slotKey; }).sort(function (a, b) { return docRankScore(b) - docRankScore(a); });
    if (slotMatches.length) return { reason: 'slot', doc: slotMatches[0] };
    return null;
  }

  function queryDocuments(opts) {
    var p = opts || {};
    var scope = String(p.scope || 'default');
    ensureCacheScope(scope);

    var search = String(p.search || '').trim().toLowerCase();
    var mapel = String(p.mapel || 'ALL');
    var kelas = String(p.kelas || 'ALL');
    var jenis = String(p.jenis || 'ALL');
    var viewMode = String(p.viewMode || 'all'); // 'latest' | 'all' | 'official' | 'custom'
    var page = Math.max(1, parseInt(p.page || 1, 10));
    var limit = Math.max(1, parseInt(p.limit || DEFAULT_PAGE_LIMIT, 10));

    var cacheKey = [scope, search, mapel, kelas, jenis, viewMode, page, limit].join('::');
    if (queryCache.has(cacheKey)) {
      return queryCache.get(cacheKey);
    }

    var all = getMergedDocs(scope);
    var verInfo = analyzeSlotVersions(all);
    var stats = {
      totalAll: all.length,
      totalUnique: Object.keys(verInfo.winnerByKey).length,
      dupGroups: verInfo.dupGroups.length,
      supersededCount: Object.keys(verInfo.supersededSet).length,
      vii: 0,
      viii: 0,
      ix: 0,
      modified: 0,
      byMapel: {},
      byClass: {},
      mapels: [],
      classes: []
    };
    var filtered = [];
    for (var i = 0; i < all.length; i++) {
      var d = all[i];
      var dMapel = String(d.mapel || 'Bahasa Indonesia');
      var dCls = String(d.kelas || 'VII');
      var isSuperseded = Boolean(verInfo.supersededSet[d.kodeDokumen]);
      var slotCount = verInfo.altCountByKey[docSlotKey(d)] || 1;
      var decorated = Object.assign({}, d, {
        _verLabel: verInfo.versionLabelByCode[d.kodeDokumen] || 'v1',
        _slotCount: slotCount,
        _isLatest: !isSuperseded,
        _supersededBy: verInfo.supersededSet[d.kodeDokumen] || ''
      });
      if (viewMode === 'latest' && isSuperseded) continue;
      if (viewMode === 'official' && (d._status === 'custom' || d._status === 'edited')) continue;
      if (viewMode === 'custom' && d._status !== 'custom' && d._status !== 'edited') continue;

      stats.byMapel[dMapel] = (stats.byMapel[dMapel] || 0) + 1;
      stats.byClass[dCls] = (stats.byClass[dCls] || 0) + 1;
      if (dCls === 'VII') stats.vii++;
      else if (dCls === 'VIII') stats.viii++;
      else if (dCls === 'IX') stats.ix++;
      if (d._status === 'custom' || d._status === 'edited') stats.modified++;

      if (mapel !== 'ALL' && dMapel !== mapel) continue;
      if (kelas !== 'ALL' && dCls !== kelas) continue;
      if (jenis !== 'ALL' && d.jenisDokumen !== jenis) continue;
      if (search) {
        var hay = [
          d.kodeDokumen,
          dMapel,
          d.judul,
          d.bab,
          dCls,
          d.jenisDokumen,
          d.ringkasan,
          Array.isArray(d.dimensiProfil) ? d.dimensiProfil.join(' ') : ''
        ].join(' ').toLowerCase();
        if (hay.indexOf(search) === -1) continue;
      }
      filtered.push(decorated);
    }
    stats.mapels = Object.keys(stats.byMapel);
    stats.classes = Object.keys(stats.byClass);

    var totalItems = filtered.length;
    var totalPages = Math.max(1, Math.ceil(totalItems / limit));
    if (page > totalPages) page = totalPages;
    var offset = (page - 1) * limit;
    var items = filtered.slice(offset, offset + limit);

    var res = {
      items: items,
      totalItems: totalItems,
      stats: stats,
      page: page,
      limit: limit,
      totalPages: totalPages
    };
    queryCache.set(cacheKey, res);
    return res;
  }

  function getDocByCode(scope, kode) {
    var all = getMergedDocs(scope);
    for (var i = 0; i < all.length; i++) {
      if (all[i].kodeDokumen === kode) return all[i];
    }
    return null;
  }

  function saveDoc(scope, payload) {
    var K = scopeKeys(scope);
    var stamp = nowStamp();
    var isEdit = Boolean(payload && payload.kodeDokumen);

    if (isEdit) {
      var customList = lsRead(K.CUSTOM, []);
      if (!Array.isArray(customList)) customList = [];
      var cIdx = -1;
      for (var i = 0; i < customList.length; i++) {
        if (customList[i].kodeDokumen === payload.kodeDokumen) {
          cIdx = i;
          break;
        }
      }
      if (cIdx >= 0) {
        customList[cIdx] = Object.assign({}, customList[cIdx], payload, { tanggalDiperbarui: stamp });
        if (!lsWrite(K.CUSTOM, customList)) return { ok: false, error: 'Penyimpanan browser penuh.' };
      } else {
        var editedMap = lsRead(K.EDITED, {});
        if (!editedMap || typeof editedMap !== 'object') editedMap = {};
        var baseDoc = getDocByCode(scope, payload.kodeDokumen) || {};
        editedMap[payload.kodeDokumen] = Object.assign({}, baseDoc, payload, { tanggalDiperbarui: stamp });
        if (!lsWrite(K.EDITED, editedMap)) return { ok: false, error: 'Penyimpanan browser penuh.' };
      }
      invalidateCache();
      if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === 'function') global.UnifiedBridge.notifyExternalChange('perangkat_ajar');
      return { ok: true, kodeDokumen: payload.kodeDokumen, mode: 'update' };
    }

    var newCode = generateNextModCode(scope);
    var newDoc = {
      kodeDokumen: newCode,
      mapel: payload.mapel || 'Bahasa Indonesia',
      kelas: payload.kelas || 'VII',
      jenisDokumen: payload.jenisDokumen || 'Modul Ajar',
      bab: payload.bab || 'Bab Baru',
      judul: payload.judul || 'Modul Ajar Baru',
      fase: 'Fase D',
      semester: payload.semester || 'I (Ganjil)',
      alokasiWaktu: payload.alokasiWaktu || '12 JP (6 kali pertemuan)',
      dimensiProfil: Array.isArray(payload.dimensiProfil) && payload.dimensiProfil.length
        ? payload.dimensiProfil
        : ['Penalaran Kritis', 'Kreativitas', 'Kolaborasi', 'Komunikasi'],
      tujuanPembelajaran: Array.isArray(payload.tujuanPembelajaran) ? payload.tujuanPembelajaran : [],
      ringkasan: payload.ringkasan || payload.judul || '',
      penyusunNama: payload.penyusunNama || '',
      penyusunNip: payload.penyusunNip || '',
      sumberAsli: payload.sumberAsli || 'Dibuat oleh Guru (SmartEdu)',
      hasRichHtml: Boolean(payload.hasRichHtml),
      hasPageBorder: Boolean(payload.hasPageBorder),
      hasOriginalFile: Boolean(payload.hasOriginalFile),
      hasOriginalPdf: Boolean(payload.hasOriginalPdf),
      originalFileName: payload.originalFileName || '',
      originalMime: payload.originalMime || '',
      originalFormat: payload.originalFormat || '',
      originalSize: Number(payload.originalSize || 0),
      tanggalDiperbarui: stamp,
      blocks: Array.isArray(payload.blocks) ? payload.blocks : []
    };

    var customs = lsRead(K.CUSTOM, []);
    if (!Array.isArray(customs)) customs = [];
    customs.unshift(newDoc);
    if (!lsWrite(K.CUSTOM, customs)) return { ok: false, error: 'Penyimpanan browser penuh.' };
    invalidateCache();
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === 'function') global.UnifiedBridge.notifyExternalChange('perangkat_ajar');
    return { ok: true, kodeDokumen: newCode, mode: 'create', doc: newDoc };
  }

  function deleteDoc(scope, kode, opts) {
    opts = opts || {};
    var K = scopeKeys(scope);
    var snap = opts.snapshot || getDocByCode(scope, kode);
    var customList = lsRead(K.CUSTOM, []);
    var nextCustom = [];
    var removedCustom = false;
    if (Array.isArray(customList)) {
      for (var i = 0; i < customList.length; i++) {
        if (customList[i].kodeDokumen === kode) removedCustom = true;
        else nextCustom.push(customList[i]);
      }
    }
    if (removedCustom) {
      lsWrite(K.CUSTOM, nextCustom);
    } else {
      var delList = lsRead(K.DELETED, []);
      if (!Array.isArray(delList)) delList = [];
      if (delList.indexOf(kode) === -1) delList.push(kode);
      lsWrite(K.DELETED, delList);
    }
    invalidateCache();
    if (opts.permanent) {
      purgeTrashItem(scope, kode);
    } else if (snap) {
      if (typeof snap._status === 'undefined') snap = Object.assign({}, snap, { _status: removedCustom ? 'custom' : 'official' });
      recordTrashItem(scope, snap, opts.ctx || null);
    }
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === 'function') global.UnifiedBridge.notifyExternalChange('perangkat_ajar');
    return { ok: true };
  }

  function restoreDoc(scope, docObj, assetObj) {
    if (!docObj || !docObj.kodeDokumen) return { ok: false };
    var K = scopeKeys(scope);
    var delList = lsRead(K.DELETED, []);
    if (Array.isArray(delList) && delList.indexOf(docObj.kodeDokumen) >= 0) {
      lsWrite(K.DELETED, delList.filter(function (c) { return c !== docObj.kodeDokumen; }));
    }
    var customs = lsRead(K.CUSTOM, []);
    if (!Array.isArray(customs)) customs = [];
    if (docObj._status === 'custom' && !customs.some(function (x) { return x.kodeDokumen === docObj.kodeDokumen; })) {
      var cleanCopy = Object.assign({}, docObj);
      delete cleanCopy._status;
      customs.unshift(cleanCopy);
      lsWrite(K.CUSTOM, customs);
    }
    var nextTrash = getTrashItems(scope).filter(function (x) { return x.kodeDokumen !== docObj.kodeDokumen; });
    lsWrite(K.TRASH, nextTrash);
    if (assetObj && global.SEStorage && typeof global.SEStorage.saveDocAsset === 'function') {
      try { global.SEStorage.saveDocAsset(docObj.kodeDokumen, assetObj); } catch (e) {}
    }
    invalidateCache();
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === 'function') global.UnifiedBridge.notifyExternalChange('perangkat_ajar');
    return { ok: true };
  }

  function resetScopeOverrides(scope) {
    var K = scopeKeys(scope);
    lsRemove(K.CUSTOM);
    lsRemove(K.EDITED);
    lsRemove(K.DELETED);
    invalidateCache();
  }

  function exportScopeBackup(scope) {
    var K = scopeKeys(scope);
    return JSON.stringify({
      exportedAt: nowStamp(),
      module: 'BinDeepLearningModule',
      scope: K.scope,
      customDocs: lsRead(K.CUSTOM, []),
      editedDocs: lsRead(K.EDITED, {}),
      deletedCodes: lsRead(K.DELETED, [])
    }, null, 2);
  }

  function importScopeBackup(scope, jsonText) {
    var parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      return { ok: false, error: 'Format JSON tidak valid.' };
    }
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Struktur berkas JSON tidak dikenali.' };
    }
    if (!Array.isArray(parsed.customDocs) && (!parsed.editedDocs || typeof parsed.editedDocs !== 'object') && !Array.isArray(parsed.deletedCodes)) {
      return { ok: false, error: 'JSON tidak memuat data modul BIN (customDocs/editedDocs/deletedCodes).' };
    }
    var K = scopeKeys(scope);
    if (Array.isArray(parsed.customDocs)) lsWrite(K.CUSTOM, parsed.customDocs);
    if (parsed.editedDocs && typeof parsed.editedDocs === 'object' && !Array.isArray(parsed.editedDocs)) {
      lsWrite(K.EDITED, parsed.editedDocs);
    }
    if (Array.isArray(parsed.deletedCodes)) lsWrite(K.DELETED, parsed.deletedCodes);
    invalidateCache();
    if (global.UnifiedBridge && typeof global.UnifiedBridge.notifyExternalChange === 'function') global.UnifiedBridge.notifyExternalChange('perangkat_ajar');
    return { ok: true };
  }

  /* ---------- Structured Table & Rich Text Renderers ---------- */
  function getCellProps(cell) {
    if (cell && typeof cell === 'object') {
      return {
        text: (cell.t === undefined || cell.t === null) ? '' : String(cell.t),
        colspan: cell.c && cell.c > 1 ? cell.c : 1,
        rowspan: cell.r && cell.r > 1 ? cell.r : 1,
        isHeader: Boolean(cell.h),
        isGroup: Boolean(cell.g)
      };
    }
    return {
      text: (cell === undefined || cell === null) ? '' : String(cell),
      colspan: 1,
      rowspan: 1,
      isHeader: false,
      isGroup: false
    };
  }

  function formatRichTextHtml(text) {
    return escHtml(text).replace(/\r?\n/g, '<br>');
  }

  function buildTableHtml(blockOrRows) {
    var rawRows = Array.isArray(blockOrRows)
      ? blockOrRows
      : (blockOrRows && Array.isArray(blockOrRows.rows) ? blockOrRows.rows : []);
    if (rawRows.length === 0) return '';

    // Auto-shift stale JP out of red/inactive week columns non-destructively when viewing/printing
    var activeBlock = blockOrRows;
    if (!Array.isArray(blockOrRows) && global.SimProtaPromesEngine && typeof global.SimProtaPromesEngine.autoShiftPromesIfNeeded === 'function') {
      try { activeBlock = global.SimProtaPromesEngine.autoShiftPromesIfNeeded(blockOrRows); } catch (e) { activeBlock = blockOrRows; }
    }
    var rows = Array.isArray(activeBlock)
      ? activeBlock
      : (activeBlock && Array.isArray(activeBlock.rows) ? activeBlock.rows : []);
    if (rows.length === 0) return '';

    var totalCols = (activeBlock && activeBlock.cols) ? activeBlock.cols : 0;
    if (!totalCols) {
      for (var rc = 0; rc < rows.length; rc++) {
        if (!Array.isArray(rows[rc])) continue;
        var spanSum = 0;
        for (var cc = 0; cc < rows[rc].length; cc++) {
          spanSum += getCellProps(rows[rc][cc]).colspan;
        }
        if (spanSum > totalCols) totalCols = spanSum;
      }
    }

    var tableCls = 'bindl-table';
    if (totalCols >= 12) tableCls += ' wide-matrix-table';
    else if (totalCols === 6) tableCls += ' kktp-table';
    else if (totalCols === 4) tableCls += ' atp-table';

    var inactiveColSet = {};
    if (totalCols >= 12 && global.SimProtaPromesEngine && typeof global.SimProtaPromesEngine.detectPromesBlockedWeeks === 'function') {
      try {
        var blkMeta = global.SimProtaPromesEngine.detectPromesBlockedWeeks({ cols: totalCols, rows: rows, inactiveWeeks: blockOrRows && blockOrRows.inactiveWeeks });
        if (blkMeta && blkMeta.blockedSet) inactiveColSet = blkMeta.blockedSet;
      } catch (e) {}
    }

    var spanLeft = [];
    for (var z = 0; z < totalCols; z++) spanLeft.push(0);

    var theadHtml = '';
    var tbodyHtml = '';

    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row)) continue;

      var rowIsHeader = (r === 0);
      for (var k = 0; k < row.length; k++) {
        if (getCellProps(row[k]).isHeader) {
          rowIsHeader = true;
          break;
        }
      }

      var trHtml = '<tr>';
      var logicalCol = 0;
      for (var c = 0; c < row.length; c++) {
        while (logicalCol < totalCols && spanLeft[logicalCol] > 0) {
          logicalCol++;
        }
        var cp = getCellProps(row[c]);
        var tag = (rowIsHeader || cp.isHeader) ? 'th' : 'td';
        var attrs = '';
        if (cp.colspan > 1) attrs += ' colspan="' + cp.colspan + '"';
        if (cp.rowspan > 1) attrs += ' rowspan="' + cp.rowspan + '"';

        var clsList = [];
        if (cp.isGroup) clsList.push('group-row-cell');
        if (cp.colspan === 1 && !cp.isGroup) {
          if (totalCols >= 12) {
            if (logicalCol === 0) clsList.push('col-atp');
            else if (logicalCol === 1) clsList.push('col-jp');
            else clsList.push('col-wk');
          } else if (totalCols === 6) {
            if (logicalCol === 0) clsList.push('col-bab');
            else if (logicalCol === 1) clsList.push('col-atp');
            else clsList.push('col-scale');
          } else if (totalCols === 4) {
            if (logicalCol === 0) clsList.push('col-bab');
            else if (logicalCol === 1) clsList.push('col-atp');
            else if (logicalCol === 2) clsList.push('col-materi');
            else clsList.push('col-jp');
          }
        }
        var styleStr = '';
        if (totalCols >= 12 && cp.colspan === 1 && !cp.isGroup && logicalCol >= 2 && inactiveColSet[logicalCol - 2]) {
          clsList.push('promes-wk-inactive');
          styleStr = tag === 'th'
            ? ' style="background:#fecaca;color:#991b1b;"'
            : ' style="background:#fee2e2;color:#991b1b;"';
        }
        if (clsList.length > 0) attrs += ' class="' + clsList.join(' ') + '"';
        attrs += styleStr;

        trHtml += '<' + tag + attrs + '>' + formatRichTextHtml(cp.text) + '</' + tag + '>';

        for (var s = 0; s < cp.colspan; s++) {
          if (logicalCol + s < totalCols) spanLeft[logicalCol + s] = cp.rowspan;
        }
        logicalCol += cp.colspan;
      }
      trHtml += '</tr>';

      for (var dec = 0; dec < totalCols; dec++) {
        if (spanLeft[dec] > 0) spanLeft[dec]--;
      }

      if (rowIsHeader) theadHtml += trHtml;
      else tbodyHtml += trHtml;
    }

    var out = '<div class="bindl-table-wrap"><table class="' + tableCls + '">';
    if (theadHtml) out += '<thead>' + theadHtml + '</thead>';
    if (tbodyHtml) out += '<tbody>' + tbodyHtml + '</tbody>';
    out += '</table></div>';
    return out;
  }

  function resolveTeacherSignature(doc, ctx) {
    var boot = (ctx && ctx.S && ctx.S.boot) || {};
    var sch = boot.school || {};
    var mapelNm = (doc && doc.mapel) || sch.teacher_mapel || 'Bahasa Indonesia';
    var guruName = doc.penyusunNama || boot.name || sch.teacher_name || ('Guru ' + mapelNm);
    var guruNip = doc.penyusunNip || boot.nip || sch.teacher_nip || '-';
    return {
      sch: sch,
      guruName: guruName,
      guruNip: guruNip,
      mapel: mapelNm
    };
  }

  function buildBlocksHtml(doc) {
    var blocks = Array.isArray(doc.blocks) ? doc.blocks : [];
    if (blocks.length === 0) {
      return '<p class="doc-paragraph-block">' + formatRichTextHtml(doc.ringkasan || '') + '</p>';
    }
    var h = '';
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (!b) continue;
      if (b.type === 'table') {
        h += buildTableHtml(b);
      } else if (b.type === 'heading') {
        h += '<h4 class="doc-heading-block">' + formatRichTextHtml(b.text) + '</h4>';
      } else if (b.type === 'listItem') {
        h += '<div class="doc-list-item"><span class="doc-list-bullet" aria-hidden="true"></span><div>' + formatRichTextHtml(b.text) + '</div></div>';
      } else {
        h += '<p class="doc-paragraph-block">' + formatRichTextHtml(b.text) + '</p>';
      }
    }
    return h;
  }

  function todayIsoLocal() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function getDocSignPrefs(sch) {
    var defCity = String((sch && sch.city) || 'Mojokerto').trim();
    var defIso = todayIsoLocal();
    try {
      var raw = localStorage.getItem('sim_doc_sign_prefs_v1');
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          return {
            city: o.city !== undefined ? String(o.city).trim() : defCity,
            dateIso: (o.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(o.dateIso)) ? o.dateIso : defIso
          };
        }
      }
    } catch (e) {}
    return { city: defCity, dateIso: defIso };
  }
  function saveDocSignPrefs(city, dateIso) {
    try {
      localStorage.setItem('sim_doc_sign_prefs_v1', JSON.stringify({
        city: String(city || '').trim(),
        dateIso: String(dateIso || todayIsoLocal()).trim()
      }));
    } catch (e) {}
  }
  function dateFromIso(iso) {
    if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      var p = iso.split('-');
      return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    }
    return new Date();
  }

  function buildDocumentBodyHtml(doc, ctx) {
    var sig = resolveTeacherSignature(doc, ctx);
    var sch = sig.sch;
    var sp = getDocSignPrefs(sch);
    var kopHtml = ctx && typeof ctx.kop === 'function' ? ctx.kop(sch) : '';
    var sigHtml = ctx && typeof ctx.sigBlock === 'function'
      ? ctx.sigBlock({
          rightLabel: 'Guru Mata Pelajaran ' + sig.mapel,
          name: sig.guruName,
          nip: sig.guruNip,
          city: sp.city,
          dateText: formatIndoDate(dateFromIso(sp.dateIso)),
          sch: sch
        })
      : '';

    var semLabel = doc.semester || sch.semester || 'I & II (Ganjil & Genap)';
    var metaHtml = '<div class="bindl-doc-meta">' +
      '<div class="bindl-doc-title">' + escHtml(doc.judul) + '</div>' +
      '<div class="bindl-doc-grid">' +
      '<div><strong>Mata Pelajaran:</strong> ' + escHtml(sig.mapel) + '</div>' +
      '<div><strong>Kode:</strong> ' + escHtml(doc.kodeDokumen) + '</div>' +
      '<div><strong>Kelas / Fase:</strong> ' + escHtml(doc.kelas) + ' / ' + escHtml(doc.fase || 'Fase D') + '</div>' +
      '<div><strong>Jenis:</strong> ' + escHtml(doc.jenisDokumen) + '</div>' +
      '<div><strong>Semester:</strong> ' + escHtml(semLabel) + '</div>' +
      '<div><strong>Alokasi Waktu:</strong> ' + escHtml(doc.alokasiWaktu || '-') + '</div>' +
      '<div><strong>Tahun Pelajaran:</strong> ' + escHtml(sch.academic_year || '-') + '</div>' +
      '<div><strong>Penyusun:</strong> ' + escHtml(sig.guruName) + '</div>' +
      '<div><strong>NIP:</strong> ' + escHtml(sig.guruNip) + '</div>' +
      '</div></div>';

    return '<div class="bindl-doc">' + kopHtml + metaHtml + buildBlocksHtml(doc) + sigHtml + '</div>';
  }

  function isDocLandscape(doc) {
    var j = doc && doc.jenisDokumen;
    return j === 'Promes' || j === 'KKTP' || j === 'ATP' || j === 'Prota';
  }

  function safeSlug(s) {
    return String(s || 'modul').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
  }

  /* ---------- Export Word (.doc) Ber-Kop Surat & Ruang Stempel Kiri ---------- */
  function formatIndoDate(dateObj) {
    var months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var d = dateObj || new Date();
    return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }

  var COVER_PREF_KEY = 'sim_bindl_cover_prefs_v1';

  function getCoverPrefs() {
    var def = { enabled: false, templateId: 1 };
    var saved = lsRead(COVER_PREF_KEY, null);
    if (saved && typeof saved === 'object') {
      def.enabled = Boolean(saved.enabled);
      def.templateId = Math.max(1, Math.min(6, parseInt(saved.templateId || 1, 10) || 1));
    }
    return def;
  }

  function saveCoverPrefs(enabled, templateId) {
    lsWrite(COVER_PREF_KEY, {
      enabled: Boolean(enabled),
      templateId: Math.max(1, Math.min(6, parseInt(templateId || 1, 10) || 1))
    });
  }

  function buildCoverOverlayHtml(doc, sch, tplId) {
    if (!global.SimCoverTemplates || typeof global.SimCoverTemplates.buildCoverPageHtml !== 'function') return '';
    var curSp = getDocSignPrefs(sch);
    var cvDocType = doc.jenisDokumen === 'Prota' || doc.jenisDokumen === 'Promes'
      ? 'PROGRAM TAHUNAN & SEMESTER'
      : (doc.jenisDokumen === 'ATP' || doc.jenisDokumen === 'CP' ? 'CAPAIAN & ALUR TUJUAN (CP–ATP)' : 'MODUL AJAR DEEP LEARNING');
    return global.SimCoverTemplates.buildCoverPageHtml({
      templateId: Math.max(1, Math.min(6, parseInt(tplId || 1, 10) || 1)),
      docType: cvDocType,
      mapel: doc.mapel || (sch && sch.teacher_mapel) || 'Bahasa Indonesia',
      kelas: doc.kelas || 'VII',
      semester: doc.semester || (sch && sch.semester) || 'Genap',
      academicYear: (sch && sch.academic_year) || '2026/2027',
      teacherName: doc.penyusunNama || (sch && sch.teacher_name) || '',
      teacherNip: doc.penyusunNip || (sch && sch.teacher_nip) || '',
      signCity: curSp.city,
      dateIso: curSp.dateIso
    });
  }

  function renderOriginalPdfToPrintHtml(pdfBytes, opts) {
    opts = opts || {};
    var loadPdf = function () {
      if (global.pdfjsLib && typeof global.pdfjsLib.getDocument === 'function') return Promise.resolve(global.pdfjsLib);
      if (typeof global.SELoadLibs === 'function') {
        return global.SELoadLibs(['pdfjs']).then(function () {
          if (!global.pdfjsLib || typeof global.pdfjsLib.getDocument !== 'function') {
            throw new Error('Pustaka PDF (lib/pdf.min.js) belum tersedia.');
          }
          return global.pdfjsLib;
        });
      }
      return Promise.reject(new Error('Pustaka PDF (lib/pdf.min.js) belum tersedia.'));
    };

    var srcBytes = pdfBytes instanceof Uint8Array ? pdfBytes.slice(0) : new Uint8Array(pdfBytes);
    return loadPdf().then(function (lib) {
      if (lib.GlobalWorkerOptions && !lib.GlobalWorkerOptions.workerSrc) {
        lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      }
      var task = lib.getDocument({ data: srcBytes });
      return task.promise.then(function (pdfDoc) {
        var total = pdfDoc.numPages || 0;
        if (!total) throw new Error('File PDF tidak memiliki halaman.');
        var pagesHtml = [];
        var firstLandscape = false;
        var baseScale = typeof opts.scale === 'number' ? opts.scale : 2.0;
        var maxDim = typeof opts.maxDim === 'number' ? opts.maxDim : 1680;
        var q = typeof opts.quality === 'number' ? opts.quality : 0.92;
        var chain = Promise.resolve();
        var renderOne = function (pageNum) {
          return pdfDoc.getPage(pageNum).then(function (page) {
            var vp0 = page.getViewport({ scale: 1 });
            if (pageNum === 1) firstLandscape = vp0.width > vp0.height;
            var sc = baseScale;
            var maxSide = Math.max(vp0.width || 1, vp0.height || 1);
            if (maxSide * sc > maxDim) sc = Math.max(1.0, maxDim / maxSide);
            var vp = page.getViewport({ scale: sc });
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(vp.width));
            canvas.height = Math.max(1, Math.round(vp.height));
            var c2d = canvas.getContext('2d', { alpha: false });
            if (c2d) {
              c2d.fillStyle = '#ffffff';
              c2d.fillRect(0, 0, canvas.width, canvas.height);
            }
            return page.render({ canvasContext: c2d, viewport: vp }).promise.then(function () {
              var dataUrl = canvas.toDataURL('image/jpeg', q);
              canvas.width = 0; canvas.height = 0;
              var isLast = pageNum >= total;
              var brCss = isLast ? 'page-break-after:auto;break-after:auto;' : 'page-break-after:always;break-after:page;';
              pagesHtml.push(
                '<div class="bindl-orig-pdf-page" style="margin:0;padding:0;border:0;outline:0;box-shadow:none;background:#fff;line-height:0;page-break-inside:avoid;break-inside:avoid;' + brCss + '">' +
                '<img src="' + dataUrl + '" alt="Halaman ' + pageNum + '" style="width:100%;height:auto;display:block;border:0;margin:0;padding:0;">' +
                '</div>'
              );
              if (typeof opts.onProgress === 'function') opts.onProgress(pageNum, total);
            });
          });
        };
        for (var p = 1; p <= total; p++) {
          (function (pn) { chain = chain.then(function () { return renderOne(pn); }); })(p);
        }
        return chain.then(function () {
          try { if (typeof pdfDoc.destroy === 'function') pdfDoc.destroy(); } catch (e) {}
          return { html: pagesHtml.join(''), numPages: total, landscape: firstLandscape };
        });
      });
    });
  }

  function exportDocumentToWord(doc, ctx, wordOpts) {
    wordOpts = wordOpts || {};
    var sig = resolveTeacherSignature(doc, ctx);
    var sch = sig.sch;
    var leftSrc = (sch.logo_kab_url ? (ctx && ctx.logoSrc ? ctx.logoSrc(sch.logo_kab_url) : sch.logo_kab_url) : '') || (ctx && ctx.LOGO_KAB) || 'assets/logo-kab.png';
    var rightSrc = (ctx && ctx.logoSrc ? ctx.logoSrc(sch.logo_url) : '') || (ctx && ctx.LOGO) || 'assets/logo-sekolah.png';
    var toB64 = (ctx && typeof ctx.logoToB64 === 'function')
      ? ctx.logoToB64
      : function () { return Promise.resolve(''); };

    return Promise.all([
      toB64(leftSrc, false).catch(function () { return ''; }),
      toB64(rightSrc, true).catch(function () { return ''; })
    ]).then(function (b64s) {
      var kabCell = b64s[0] ? '<img src="data:image/png;base64,' + b64s[0] + '" width="64" height="64" style="width:64px;height:64px;object-fit:contain;display:block;margin:0 auto" alt="Logo Kabupaten">' : '';
      var sekCell = b64s[1] ? '<img src="data:image/png;base64,' + b64s[1] + '" width="64" height="64" style="width:64px;height:64px;object-fit:contain;display:block;margin:0 auto" alt="Logo Sekolah">' : '';

      var schName = sch.school_name || 'SMP NEGERI';
      var schAddr = sch.address || '';
      var schNpsn = sch.npsn ? ('NPSN: ' + sch.npsn) : '';
      var tpText = sch.academic_year ? ('Tahun Pelajaran ' + sch.academic_year) : '';
      var semText = doc.semester || sch.semester || '';
      var subParts = [];
      if (schNpsn) subParts.push(schNpsn);
      if (tpText) subParts.push(tpText);
      if (semText) subParts.push('Semester ' + semText);

      var body = '';
      if (wordOpts.includeCover) {
        var cvWordHtml = buildCoverOverlayHtml(doc, sch, wordOpts.templateId || getCoverPrefs().templateId);
        if (cvWordHtml) {
          body += '<div style="margin:0;padding:0;border:0;page-break-after:always;">' + cvWordHtml + '</div><br clear="all" style="page-break-before:always" />';
        }
      }
      if (wordOpts.richHtml) {
        var safeWordRich = (global.SimPerangkatImporter && typeof global.SimPerangkatImporter.sanitizeRichHtml === 'function')
          ? global.SimPerangkatImporter.sanitizeRichHtml(wordOpts.richHtml)
          : String(wordOpts.richHtml || '');
        body += '<div style="margin:0;padding:0;border:0;">' + safeWordRich + '</div>';
      } else {
      body += '<table style="width:100%;border-collapse:collapse;border-bottom:3px double #000000;margin-bottom:14px"><tr>';
      body += '<td style="width:78px;text-align:center;vertical-align:middle;padding:4px">' + kabCell + '</td>';
      body += '<td style="text-align:center;vertical-align:middle;padding:4px">';
      body += '<div style="font-size:14pt;font-weight:bold;text-transform:uppercase">' + escHtml(schName) + '</div>';
      if (schAddr) body += '<div style="font-size:10pt">' + escHtml(schAddr) + '</div>';
      if (subParts.length) body += '<div style="font-size:9.5pt">' + escHtml(subParts.join(' • ')) + '</div>';
      body += '</td>';
      body += '<td style="width:78px;text-align:center;vertical-align:middle;padding:4px">' + sekCell + '</td>';
      body += '</tr></table>';

      body += '<h2 style="font-size:13pt;margin:10px 0 8px">' + escHtml(doc.judul) + '</h2>';
      body += '<table style="width:100%;border-collapse:collapse;margin-bottom:12px;font-size:10pt">';
      body += '<tr><td style="padding:4px 6px;border:1px solid #888"><strong>Kode Dokumen</strong></td><td style="padding:4px 6px;border:1px solid #888">' + escHtml(doc.kodeDokumen) + '</td><td style="padding:4px 6px;border:1px solid #888"><strong>Kelas / Fase</strong></td><td style="padding:4px 6px;border:1px solid #888">' + escHtml(doc.kelas) + ' / ' + escHtml(doc.fase || 'Fase D') + '</td></tr>';
      body += '<tr><td style="padding:4px 6px;border:1px solid #888"><strong>Semester</strong></td><td style="padding:4px 6px;border:1px solid #888">' + escHtml(semText || '-') + '</td><td style="padding:4px 6px;border:1px solid #888"><strong>Alokasi Waktu</strong></td><td style="padding:4px 6px;border:1px solid #888">' + escHtml(doc.alokasiWaktu || '-') + '</td></tr>';
      body += '<tr><td style="padding:4px 6px;border:1px solid #888"><strong>Guru Penyusun</strong></td><td style="padding:4px 6px;border:1px solid #888">' + escHtml(sig.guruName) + '</td><td style="padding:4px 6px;border:1px solid #888"><strong>NIP</strong></td><td style="padding:4px 6px;border:1px solid #888">' + escHtml(sig.guruNip) + '</td></tr>';
      body += '</table>';

      var blocks = Array.isArray(doc.blocks) ? doc.blocks : [];
      if (blocks.length === 0) {
        body += '<p style="font-size:10.5pt;line-height:1.45">' + formatRichTextHtml(doc.ringkasan || '') + '</p>';
      } else {
        for (var i = 0; i < blocks.length; i++) {
          var b = blocks[i];
          if (!b) continue;
          if (b.type === 'table' && Array.isArray(b.rows)) {
            var wTbl = (global.SimProtaPromesEngine && typeof global.SimProtaPromesEngine.autoShiftPromesIfNeeded === 'function')
              ? global.SimProtaPromesEngine.autoShiftPromesIfNeeded(b)
              : b;
            var wBlkSet = {};
            if ((wTbl.cols || 0) >= 12 && global.SimProtaPromesEngine && typeof global.SimProtaPromesEngine.detectPromesBlockedWeeks === 'function') {
              try { wBlkSet = global.SimProtaPromesEngine.detectPromesBlockedWeeks(wTbl).blockedSet || {}; } catch (e) {}
            }
            body += '<table style="width:100%;border-collapse:collapse;margin:10px 0;font-size:8.5pt">';
            for (var r = 0; r < wTbl.rows.length; r++) {
              var row = wTbl.rows[r];
              if (!Array.isArray(row)) continue;
              body += '<tr>';
              var wLogCol = 0;
              for (var c = 0; c < row.length; c++) {
                var cp = getCellProps(row[c]);
                var isHdr = (r === 0 || cp.isHeader);
                var tag = isHdr ? 'th' : 'td';
                var isRedCol = (wTbl.cols || 0) >= 12 && cp.colspan === 1 && !cp.isGroup && ((r === 1 && wBlkSet[c]) || (r >= 2 && wLogCol >= 2 && wBlkSet[wLogCol - 2]));
                var bg = isRedCol
                  ? (isHdr ? 'background:#fecaca;color:#991b1b;font-weight:bold;text-align:center;' : 'background:#fee2e2;color:#991b1b;text-align:center;')
                  : (isHdr ? 'background:#eeeeee;font-weight:bold;text-align:center;' : (cp.isGroup ? 'background:#e9f2ec;font-weight:bold;text-align:center;' : ''));
                var spans = '';
                if (cp.colspan > 1) spans += ' colspan="' + cp.colspan + '"';
                if (cp.rowspan > 1) spans += ' rowspan="' + cp.rowspan + '"';
                body += '<' + tag + spans + ' style="border:1px solid #333;padding:4px 5px;vertical-align:top;' + bg + '">' + formatRichTextHtml(cp.text) + '</' + tag + '>';
                wLogCol += cp.colspan;
              }
              body += '</tr>';
            }
            body += '</table>';
          } else if (b.type === 'heading') {
            body += '<h3 style="font-size:11pt;margin:12px 0 4px">' + formatRichTextHtml(b.text) + '</h3>';
          } else if (b.type === 'listItem') {
            body += '<p style="margin:3px 0 3px 18px;font-size:10.5pt;line-height:1.45">&bull; ' + formatRichTextHtml(b.text) + '</p>';
          } else {
            body += '<p style="margin:4px 0;font-size:10.5pt;line-height:1.45">' + formatRichTextHtml(b.text) + '</p>';
          }
        }
      }

      var spW = getDocSignPrefs(sch);
      var city = spW.city || sch.city || 'Mojokerto';
      var ksName = sch.headmaster_name || '-';
      var ksNip = sch.headmaster_nip || '-';
      body += '<table style="width:100%;border-collapse:collapse;table-layout:fixed;margin-top:26px;font-size:10.5pt"><colgroup><col style="width:30mm"><col><col></colgroup><tr>';
      body += '<td style="width:30mm;vertical-align:top;padding:6px">&nbsp;</td>';
      body += '<td style="vertical-align:top;padding:6px 8px 6px 0">Mengetahui,<br>Kepala Sekolah<br><br><br><br><br><strong>' + escHtml(ksName) + '</strong><br>NIP. ' + escHtml(ksNip) + '</td>';
      body += '<td style="vertical-align:top;padding:6px 6px 6px 14px">' + escHtml(city) + ', ' + escHtml(formatIndoDate(dateFromIso(spW.dateIso))) + '<br>Guru Mata Pelajaran ' + escHtml(sig.mapel) + '<br><br><br><br><br><strong>' + escHtml(sig.guruName) + '</strong><br>NIP. ' + escHtml(sig.guruNip) + '</td>';
      body += '</tr></table>';
      }

      var nowDt = new Date();
      var hh = String(nowDt.getHours()).padStart(2, '0');
      var mm = String(nowDt.getMinutes()).padStart(2, '0');
      var stampTxt = formatIndoDate(nowDt) + ', ' + hh + '.' + mm + ' WIB';
      var brandLeft = (sch.school_name ? ('SIM ' + sch.school_name + ' Pro') : 'SIM Sekolah Pro') + ' • ' + (doc.judul || doc.kodeDokumen || 'Perangkat Ajar');
      body += '<table style="width:100%;border:0;border-top:1px solid #cbd5e1;border-collapse:collapse;margin-top:18px;font-size:8pt;color:#475569;"><tr>' +
        '<td style="border:0;padding:6px 6px 0 0;text-align:left;">' + escHtml(brandLeft) + '</td>' +
        '<td style="border:0;padding:6px 0 0 6px;text-align:right;white-space:nowrap;">Diunduh/Dicetak: ' + escHtml(stampTxt) + '</td></tr></table>';

      var land = isDocLandscape(doc);
      var pageCss = land ? '@page{size:A4 landscape;margin:1.5cm;}' : '@page{size:A4 portrait;margin:2cm;}';
      var cleanWordTitle = String(doc.judul || doc.kodeDokumen || 'Perangkat Ajar').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (cleanWordTitle.length > 96) cleanWordTitle = cleanWordTitle.slice(0, 96).trim();
      var wordHtml = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
        '<head><meta charset="utf-8"><title>' + escHtml(cleanWordTitle) + '</title>' +
        '<style>' + pageCss + ' body{font-family:\'Times New Roman\',serif;}</style></head>' +
        '<body>' + body + '</body></html>';

      var blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = cleanWordTitle + '.doc';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
  }

  /* ---------- Interactive Form & Table Editor Helpers ---------- */
  function extractNonTableText(blocks) {
    if (!Array.isArray(blocks) || blocks.length === 0) return '';
    var lines = [];
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      if (!b || b.type === 'table') continue;
      if (b.type === 'heading') lines.push('# ' + (b.text || ''));
      else if (b.type === 'listItem') lines.push('- ' + (b.text || ''));
      else lines.push(b.text || '');
    }
    return lines.join('\n');
  }

  function parseTextToBlocks(text) {
    var lines = String(text || '').split(/\r?\n/);
    var blocks = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;
      if (line.indexOf('# ') === 0) {
        blocks.push({ type: 'heading', text: line.slice(2).trim() });
      } else if (line.indexOf('- ') === 0 || line.indexOf('• ') === 0) {
        blocks.push({ type: 'listItem', text: line.slice(2).trim() });
      } else {
        blocks.push({ type: 'paragraph', text: line });
      }
    }
    return blocks;
  }

  function extractEditableTables(blocks) {
    var out = [];
    if (!Array.isArray(blocks)) return out;
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i] && blocks[i].type === 'table' && Array.isArray(blocks[i].rows)) {
        out.push(cloneJson(blocks[i]));
      }
    }
    return out;
  }

  function updateCellValuePreservingMeta(cell, newValue) {
    if (cell && typeof cell === 'object') {
      return Object.assign({}, cell, { t: newValue });
    }
    return newValue;
  }

  function isSignatureTableData(tbl) {
    var rows = Array.isArray(tbl && tbl.rows) ? tbl.rows : [];
    if (!rows.length || rows.length > 3) return false;
    var blob = '';
    for (var r = 0; r < rows.length; r++) {
      var row = Array.isArray(rows[r]) ? rows[r] : [];
      for (var c = 0; c < row.length; c++) blob += ' ' + getCellProps(row[c]).text;
    }
    return /\b(mengetahui|kepala\s+sekolah|kepala\s+smp|guru\s+mata\s+pelajaran|wali\s+kelas|koordinator\s+tatib)\b/i.test(blob) && /\b(nip\.?|nuptk|nbm)\b/i.test(blob);
  }

  function calcTextareaRows(txt, isSig) {
    var s = String(txt || '');
    var nl = (s.match(/\n/g) || []).length + 1;
    var est = Math.max(nl, Math.ceil(s.length / 42));
    if (isSig) return Math.max(6, Math.min(10, est + 1));
    return Math.max(2, Math.min(7, est));
  }

  function renderEditableTablesHtml(tables) {
    if (!Array.isArray(tables) || tables.length === 0) {
      return '<div class="bindl-ed-card"><p class="hint" style="margin:0 0 8px">Belum ada tabel terstruktur pada dokumen ini.</p>' +
        '<button type="button" class="btn sm" data-tact="add-table">+ Tambah Tabel Baru</button></div>';
    }
    var h = '';
    for (var t = 0; t < tables.length; t++) {
      var tbl = tables[t];
      var rows = Array.isArray(tbl && tbl.rows) ? tbl.rows : [];
      var isSig = isSignatureTableData(tbl);
      var edBlkSet = {};
      var isPromesTbl = Boolean(global.SimProtaPromesEngine && typeof global.SimProtaPromesEngine.isPromesTable === 'function' && global.SimProtaPromesEngine.isPromesTable(tbl));
      if (isPromesTbl && typeof global.SimProtaPromesEngine.detectPromesBlockedWeeks === 'function') {
        try { edBlkSet = global.SimProtaPromesEngine.detectPromesBlockedWeeks(tbl).blockedSet || {}; } catch (e) {}
      }
      h += '<div class="bindl-ed-card" data-tcard="' + t + '">';
      h += '<div class="bindl-ed-head"><strong>Tabel #' + (t + 1) + ' (' + rows.length + ' baris)' + (isSig ? ' <span class="badge b-sky" style="margin-left:6px;">Blok Tanda Tangan</span>' : '') + (isPromesTbl ? ' <span class="badge b-amber" style="margin-left:6px;">Sel merah terkunci angka JP (boleh isi ket. teks)</span>' : '') + '</strong>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
        '<button type="button" class="btn sm btn-p" data-tact="save-doc" title="Simpan perubahan dokumen ini sekarang">Simpan</button>' +
        '<button type="button" class="btn sm" data-tact="close-doc" title="Tutup editor dokumen">Tutup</button>' +
        '<button type="button" class="btn sm" data-tact="add-row" data-ti="' + t + '">+ Tambah Baris</button>' +
        '</div></div>';
      h += '<div class="bindl-table-wrap"><table class="bindl-table bindl-ed-table">';
      for (var r = 0; r < rows.length; r++) {
        var row = Array.isArray(rows[r]) ? rows[r] : [];
        h += '<tr>';
        for (var c = 0; c < row.length; c++) {
          var cp = getCellProps(row[c]);
          var spanAttrs = '';
          if (cp.colspan > 1) spanAttrs += ' colspan="' + cp.colspan + '"';
          if (cp.rowspan > 1) spanAttrs += ' rowspan="' + cp.rowspan + '"';
          var isRedEd = isPromesTbl && cp.colspan === 1 && !cp.isGroup && ((r === 1 && edBlkSet[c]) || (r >= 2 && c >= 2 && edBlkSet[c - 2]));
          var rCount = calcTextareaRows(cp.text, isSig && cp.text.trim() !== '');
          var taCls = 'inp sm bindl-cell-inp' + (isSig ? ' bindl-cell-sig' : '') + (isRedEd ? ' promes-wk-inactive promes-wk-locked' : '');
          var lockAttr = isRedEd ? ' data-promes-locked="1" placeholder="Ket. Libur"' : '';
          h += '<td' + spanAttrs + (isRedEd ? ' class="promes-wk-inactive"' : '') + '><textarea class="' + taCls + '" rows="' + rCount + '" data-ti="' + t + '" data-ri="' + r + '" data-ci="' + c + '"' + lockAttr + '>' + escHtml(cp.text) + '</textarea></td>';
        }
        h += '<td style="width:42px;text-align:center"><button type="button" class="btn sm btn-d" data-tact="del-row" data-ti="' + t + '" data-ri="' + r + '" title="Hapus baris">&times;</button></td>';
        h += '</tr>';
      }
      h += '</table></div></div>';
    }
    return h;
  }

  /* ---------- UI Controller ---------- */
  function hydrate(el) {
    if (global.SEUi && typeof global.SEUi.hydrateIcons === 'function') {
      global.SEUi.hydrateIcons(el);
    }
  }

  function computeInitials(name) {
    if (global.SEUi && typeof global.SEUi.computeAvatarInitials === 'function') {
      return global.SEUi.computeAvatarInitials(name);
    }
    var cleaned = String(name || '').split(',')[0].trim();
    if (!cleaned) return 'IA';
    var parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function resizeLogoFileToDataUrl(file, callback) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxSide = 220;
        var scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * scale));
        cv.height = Math.max(1, Math.round(img.height * scale));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        try {
          callback(cv.toDataURL('image/png'));
        } catch (e) {
          callback(reader.result);
        }
      };
      img.onerror = function () { callback(reader.result); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  var FALLBACK_MAPEL_GROUPS = [
    {
      label: 'Mata Pelajaran Wajib (Permendikdasmen 10 & 13/2025)',
      items: [
        'Pendidikan Agama Islam dan Budi Pekerti (PAIBP)',
        'Pendidikan Agama Kristen dan Budi Pekerti',
        'Pendidikan Agama Katolik dan Budi Pekerti',
        'Pendidikan Agama Hindu dan Budi Pekerti',
        'Pendidikan Agama Buddha dan Budi Pekerti',
        'Pendidikan Agama Khonghucu dan Budi Pekerti',
        'Pendidikan Pancasila',
        'Bahasa Indonesia',
        'Matematika',
        'Ilmu Pengetahuan Alam (IPA)',
        'Ilmu Pengetahuan Sosial (IPS)',
        'Bahasa Inggris',
        'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
        'Informatika',
        'Seni Musik',
        'Seni Rupa',
        'Seni Teater',
        'Seni Tari',
        'Prakarya'
      ]
    },
    {
      label: 'Pilihan & Muatan Lokal (KKA 127/P/2025)',
      items: [
        'Koding dan Kecerdasan Artifisial (KKA)',
        'Muatan Lokal — Bahasa Jawa / Daerah',
        'Muatan Lokal — Lainnya'
      ]
    },
    {
      label: 'Layanan, Kokurikuler & Pembiasaan',
      items: [
        'Bimbingan dan Konseling (BK)',
        'Kokurikuler / Penguatan Karakter (7 Kebiasaan)',
        'Upacara / Literasi & Numerasi'
      ]
    }
  ];

  function getOfficialMapelGroups() {
    if (global.SimStore && Array.isArray(global.SimStore.KEMENDIKDASMEN_SUBJECT_GROUPS) && global.SimStore.KEMENDIKDASMEN_SUBJECT_GROUPS.length) {
      return global.SimStore.KEMENDIKDASMEN_SUBJECT_GROUPS;
    }
    return FALLBACK_MAPEL_GROUPS;
  }

  function getFlatOfficialMapels() {
    var out = [];
    getOfficialMapelGroups().forEach(function (g) {
      (g.items || []).forEach(function (it) {
        if (out.indexOf(it) === -1) out.push(it);
      });
    });
    return out;
  }

  function resolveMapelOptionValue(rawMapel) {
    var val = String(rawMapel || '').trim();
    if (!val) return { selectVal: 'Bahasa Indonesia', customVal: '' };
    var all = getFlatOfficialMapels();
    if (all.indexOf(val) >= 0) return { selectVal: val, customVal: '' };
    if (global.SimStore && typeof global.SimStore.matchSubjectToOfficial === 'function') {
      var matched = global.SimStore.matchSubjectToOfficial(val);
      if (matched && all.indexOf(matched) >= 0) return { selectVal: matched, customVal: '' };
    }
    var low = val.toLowerCase();
    for (var i = 0; i < all.length; i++) {
      var cand = all[i].toLowerCase();
      if (cand === low || cand.indexOf('(' + low + ')') >= 0) {
        return { selectVal: all[i], customVal: '' };
      }
    }
    return { selectVal: '__OTHER__', customVal: val };
  }

  function buildMapelSelectOptionsHtml(selectedVal) {
    var groups = getOfficialMapelGroups();
    var html = '';
    groups.forEach(function (g) {
      html += '<optgroup label="' + escHtml(g.label) + '">';
      (g.items || []).forEach(function (it) {
        html += '<option value="' + escHtml(it) + '"' + (it === selectedVal ? ' selected' : '') + '>' + escHtml(it) + '</option>';
      });
      html += '</optgroup>';
    });
    html += '<optgroup label="Tambahan / Kustom">';
    html += '<option value="__OTHER__"' + (selectedVal === '__OTHER__' ? ' selected' : '') + '>➕ Mapel Lainnya (Ketik Sendiri)...</option>';
    html += '</optgroup>';
    return html;
  }

  function getTeacherDirectoryList(ctx) {
    var rawStaff = [];
    try {
      if (global.SimStore && typeof global.SimStore.getState === 'function') {
        var st = global.SimStore.getState();
        if (st && Array.isArray(st.staff)) rawStaff = rawStaff.concat(st.staff);
      }
    } catch (e) {}
    if (!rawStaff.length) {
      try {
        var stored = lsRead('simsekolah_unified_v2', null);
        if (stored && Array.isArray(stored.staff)) rawStaff = rawStaff.concat(stored.staff);
      } catch (e2) {}
    }
    var boot = (ctx && ctx.S && ctx.S.boot) || {};
    if (Array.isArray(boot.staff)) rawStaff = rawStaff.concat(boot.staff);
    if (Array.isArray(boot.teachers)) rawStaff = rawStaff.concat(boot.teachers);
    if (ctx && ctx.S && Array.isArray(ctx.S.teachers)) rawStaff = rawStaff.concat(ctx.S.teachers);

    var seen = {};
    var teachers = [];
    rawStaff.forEach(function (g) {
      if (!g || !g.name) return;
      var roleStr = String(g.role || g.jabatan || '').trim();
      if (/^(tas|tata\s*usaha|tenaga\s*administrasi|tendik|penjaga|satpam|kebersihan|pramu|sopir|staf\s*tu)/i.test(roleStr)) return;
      var nm = String(g.name || '').trim();
      var nip = String(g.nip || g.nuptk || '').trim();
      if (nip === '-') nip = '';
      var subj = String(g.subject || g.mapel || '').trim();
      if (!subj && global.SimStore && typeof global.SimStore.resolveStaffSubjects === 'function') {
        try {
          var arrS = global.SimStore.resolveStaffSubjects(g);
          if (Array.isArray(arrS) && arrS.length) subj = arrS[0];
        } catch (e3) {}
      }
      var key = nm.toLowerCase() + '|' + nip.replace(/\s+/g, '');
      if (seen[key]) return;
      seen[key] = true;
      teachers.push({ name: nm, nip: nip, subject: subj, role: roleStr || 'Guru' });
    });

    teachers.sort(function (a, b) {
      return a.name.localeCompare(b.name, 'id');
    });
    return teachers;
  }

  function openOfflineIdentityModal(ctx, onUpdated) {
    var cur = getOfflineIdentity();
    var teachers = getTeacherDirectoryList(ctx);
    var curGuruNorm = String(cur.teacher_name || '').trim().toLowerCase();
    var curNipNorm = String(cur.teacher_nip || '').replace(/\s+/g, '');
    var matchedTeacherIdx = -1;
    for (var ti = 0; ti < teachers.length; ti++) {
      var t = teachers[ti];
      if (t.name.toLowerCase() === curGuruNorm && (!curNipNorm || t.nip.replace(/\s+/g, '') === curNipNorm)) {
        matchedTeacherIdx = ti;
        break;
      }
    }
    if (matchedTeacherIdx === -1) {
      for (var tj = 0; tj < teachers.length; tj++) {
        if (teachers[tj].name.toLowerCase() === curGuruNorm) {
          matchedTeacherIdx = tj;
          break;
        }
      }
    }

    var teacherOptionsHtml = '<option value=""' + (matchedTeacherIdx === -1 ? ' selected' : '') + '>-- Ketik Manual / Guru Lain --</option>';
    teachers.forEach(function (t, idx) {
      var metaParts = [];
      if (t.subject) metaParts.push(t.subject);
      if (t.nip) metaParts.push('NIP ' + t.nip);
      var lbl = t.name + (metaParts.length ? (' — ' + metaParts.join(' · ')) : '');
      teacherOptionsHtml += '<option value="' + idx + '"' + (idx === matchedTeacherIdx ? ' selected' : '') + '>' + escHtml(lbl) + '</option>';
    });

    var mapelResolved = resolveMapelOptionValue(cur.teacher_mapel || 'Bahasa Indonesia');
    var mapelHint = teachers.length
      ? (teachers.length + ' guru ditarik otomatis dari Data Guru sekolah — pilih nama untuk mengisi NIP & Mapel otomatis.')
      : 'Belum ada Data Guru di perangkat ini — Anda tetap dapat mengetik Nama, NIP & memilih Mapel.';

    var bodyHtml =
      '<p class="hint" style="margin-top:0">Ubah identitas sekolah, pejabat pengesahan, guru penyusun, mata pelajaran, dan unggah Logo Kabupaten / Sekolah khusus mode offline (disimpan di browser perangkat ini).</p>' +
      '<div class="bindl-id-grid">' +
      '<div style="grid-column:1/-1"><label>Nama Sekolah *</label><input type="text" class="inp" id="oid_sch" value="' + escHtml(cur.school_name) + '"></div>' +
      '<div style="grid-column:1/-1"><label>Alamat Sekolah</label><input type="text" class="inp" id="oid_addr" value="' + escHtml(cur.address) + '"></div>' +
      '<div><label>NPSN</label><input type="text" class="inp" id="oid_npsn" value="' + escHtml(cur.npsn) + '"></div>' +
      '<div><label>Kota Penetapan</label><input type="text" class="inp" id="oid_city" value="' + escHtml(cur.city) + '"></div>' +
      '<div><label>Tahun Pelajaran</label><input type="text" class="inp" id="oid_ay" value="' + escHtml(cur.academic_year) + '"></div>' +
      '<div><label>Semester</label><input type="text" class="inp" id="oid_sem" value="' + escHtml(cur.semester) + '"></div>' +
      '<div style="grid-column:1/-1">' +
      '<label>Pilih Guru Penyusun (dari Data Guru Sekolah)</label>' +
      '<select class="inp" id="oid_guru_pick">' + teacherOptionsHtml + '</select>' +
      '<div class="hint" style="margin-top:3px;font-size:11px">' + escHtml(mapelHint) + '</div>' +
      '</div>' +
      '<div><label>Nama Guru Penyusun</label><input type="text" class="inp" id="oid_guru" value="' + escHtml(cur.teacher_name) + '" placeholder="Ketik manual atau pilih dari dropdown di atas"></div>' +
      '<div><label>NIP Guru</label><input type="text" class="inp" id="oid_gnip" value="' + escHtml(cur.teacher_nip) + '" placeholder="Terisi otomatis sesuai guru dipilih"></div>' +
      '<div style="grid-column:1/-1">' +
      '<label>Mata Pelajaran yang Diampu / Mapel Lainnya</label>' +
      '<select class="inp" id="oid_mapel">' + buildMapelSelectOptionsHtml(mapelResolved.selectVal) + '</select>' +
      '<input type="text" class="inp" id="oid_mapel_custom" value="' + escHtml(mapelResolved.customVal) + '" placeholder="Ketik nama mata pelajaran lainnya..." style="margin-top:6px;' + (mapelResolved.selectVal === '__OTHER__' ? '' : 'display:none;') + '">' +
      '</div>' +
      '<div><label>Nama Kepala Sekolah</label><input type="text" class="inp" id="oid_ks" value="' + escHtml(cur.headmaster_name) + '"></div>' +
      '<div><label>NIP Kepala Sekolah</label><input type="text" class="inp" id="oid_ksnip" value="' + escHtml(cur.headmaster_nip) + '"></div>' +
      '<div><label>Unggah Logo Kabupaten (Kiri Kop)</label><input type="file" class="inp sm" id="oid_lkab" accept="image/*">' +
      '<div class="row-wrap" style="margin-top:6px"><img id="oid_pkab" src="' + escHtml(cur.logo_kab_url || (ctx && ctx.LOGO_KAB) || 'assets/logo-kab.png') + '" style="height:40px;width:auto;object-fit:contain"><button type="button" class="btn sm" id="oid_rkab">Reset Default</button></div></div>' +
      '<div><label>Unggah Logo Sekolah (Kanan Kop)</label><input type="file" class="inp sm" id="oid_lsch" accept="image/*">' +
      '<div class="row-wrap" style="margin-top:6px"><img id="oid_psch" src="' + escHtml(cur.logo_url || (ctx && ctx.LOGO) || 'assets/logo-sekolah.png') + '" style="height:40px;width:auto;object-fit:contain"><button type="button" class="btn sm" id="oid_rsch">Reset Default</button></div></div>' +
      '</div>';

    var nextKab = cur.logo_kab_url || '';
    var nextSch = cur.logo_url || '';
    ctx.modal({
      title: 'Identitas Sekolah & Logo Kop Surat (Offline)',
      wide: true,
      okText: 'Simpan Identitas',
      body: bodyHtml,
      onOpen: function (handle) {
        var root = (handle && (handle.el || handle)) || document;
        var gPick = root.querySelector('#oid_guru_pick');
        var gInp = root.querySelector('#oid_guru');
        var nInp = root.querySelector('#oid_gnip');
        var mSel = root.querySelector('#oid_mapel');
        var mCust = root.querySelector('#oid_mapel_custom');
        var fKab = root.querySelector('#oid_lkab');
        var fSch = root.querySelector('#oid_lsch');
        var pKab = root.querySelector('#oid_pkab');
        var pSch = root.querySelector('#oid_psch');
        var rKab = root.querySelector('#oid_rkab');
        var rSch = root.querySelector('#oid_rsch');
        if (mSel && mCust) {
          mSel.onchange = function () {
            mCust.style.display = mSel.value === '__OTHER__' ? '' : 'none';
            if (mSel.value === '__OTHER__') mCust.focus();
          };
        }
        if (gPick) {
          gPick.onchange = function () {
            var idxVal = gPick.value;
            if (idxVal === '') return;
            var picked = teachers[parseInt(idxVal, 10)];
            if (!picked) return;
            if (gInp) gInp.value = picked.name || '';
            if (nInp) nInp.value = picked.nip || '';
            if (picked.subject && mSel) {
              var mRes = resolveMapelOptionValue(picked.subject);
              mSel.value = mRes.selectVal;
              if (mCust) {
                mCust.value = mRes.customVal || '';
                mCust.style.display = mRes.selectVal === '__OTHER__' ? '' : 'none';
              }
            }
          };
        }
        if (fKab) fKab.onchange = function () {
          if (fKab.files && fKab.files[0]) resizeLogoFileToDataUrl(fKab.files[0], function (u) { nextKab = u; if (pKab) pKab.src = u; });
        };
        if (fSch) fSch.onchange = function () {
          if (fSch.files && fSch.files[0]) resizeLogoFileToDataUrl(fSch.files[0], function (u) { nextSch = u; if (pSch) pSch.src = u; });
        };
        if (rKab) rKab.onclick = function () { nextKab = ''; if (pKab) pKab.src = (ctx && ctx.LOGO_KAB) || 'assets/logo-kab.png'; };
        if (rSch) rSch.onclick = function () { nextSch = ''; if (pSch) pSch.src = (ctx && ctx.LOGO) || 'assets/logo-sekolah.png'; };
      },
      onOk: function (handle) {
        var root = (handle && (handle.el || handle)) || document;
        var sName = ((root.querySelector('#oid_sch') || {}).value || '').trim();
        if (!sName) {
          ctx.toast('Nama sekolah wajib diisi.', 'err');
          return false;
        }
        var mSelVal = ((root.querySelector('#oid_mapel') || {}).value || '').trim();
        var mCustVal = ((root.querySelector('#oid_mapel_custom') || {}).value || '').trim();
        var finalMapel = mSelVal === '__OTHER__' ? (mCustVal || 'Mapel Lainnya') : (mSelVal || 'Bahasa Indonesia');
        var saved = saveOfflineIdentity({
          school_name: sName,
          address: ((root.querySelector('#oid_addr') || {}).value || '').trim(),
          npsn: ((root.querySelector('#oid_npsn') || {}).value || '').trim(),
          city: ((root.querySelector('#oid_city') || {}).value || '').trim(),
          academic_year: ((root.querySelector('#oid_ay') || {}).value || '').trim(),
          semester: ((root.querySelector('#oid_sem') || {}).value || '').trim(),
          teacher_name: ((root.querySelector('#oid_guru') || {}).value || '').trim(),
          teacher_nip: ((root.querySelector('#oid_gnip') || {}).value || '').trim(),
          teacher_mapel: finalMapel,
          headmaster_name: ((root.querySelector('#oid_ks') || {}).value || '').trim(),
          headmaster_nip: ((root.querySelector('#oid_ksnip') || {}).value || '').trim(),
          logo_kab_url: nextKab,
          logo_url: nextSch
        });
        var SRef = global.SimStore;
        if (SRef && typeof SRef.switchPeriodView === 'function' && (saved.academic_year || saved.semester)) {
          var curSc = (SRef.getState && SRef.getState().school) || {};
          var nextAy = SRef.normalizeAcademicYear ? SRef.normalizeAcademicYear(saved.academic_year || curSc.academicYear) : saved.academic_year;
          var nextSem = SRef.normalizeSemester ? SRef.normalizeSemester(saved.semester || curSc.semester) : saved.semester;
          var prevAy = SRef.normalizeAcademicYear ? SRef.normalizeAcademicYear(curSc.academicYear) : curSc.academicYear;
          var prevSem = SRef.normalizeSemester ? SRef.normalizeSemester(curSc.semester) : curSc.semester;
          if (nextAy !== prevAy || nextSem !== prevSem) {
            SRef.switchPeriodView(nextAy, nextSem, { setAsActive: true });
          }
        }
        ctx.toast('Identitas, Guru Penyusun, NIP, Mapel & Logo Kop Surat tersimpan.', 'ok');
        if (typeof onUpdated === 'function') onUpdated(saved);
      }
    });
  }

  function canEditPerangkat(ctx, doc) {
    var ro = ctx && typeof ctx.isRO === 'function' ? ctx.isRO() : false;
    if (ro) return false;
    if (canManageResetOrDelete(ctx)) return true;
    var S = global.SimStore;
    if (S && typeof S.canRole === 'function' && !S.canRole('editPerangkat')) return false;
    if (isOfficialLockActive() && doc && isDocOfficial(doc)) return false;
    return true;
  }

  function canDeletePerangkat(ctx, doc) {
    if (ctx && typeof ctx.canDeletePerangkat === 'function') {
      return Boolean(ctx.canDeletePerangkat(doc));
    }
    if (canManageResetOrDelete(ctx)) return true;
    var S = global.SimStore;
    if (S && typeof S.canRole === 'function') {
      if (!S.canRole('deletePerangkat')) return false;
      if (isOfficialLockActive() && doc && isDocOfficial(doc)) return false;
      var mode = typeof S.getGuruDeleteDocMode === 'function' ? S.getGuruDeleteDocMode() : 'own';
      if (mode === 'none') return false;
      if (mode === 'all') return true;
      if (!doc) return true;
      return isDocOwnedByActiveTeacher(doc, ctx);
    }
    var boot = (ctx && ctx.S && ctx.S.boot) || {};
    var role = String(boot.role || '').trim().toUpperCase();
    return role === 'ADMIN' || role === 'GURU' || role === 'KEPSEK' || role === 'KEPALA_SEKOLAH' || role === 'WAKA' || role === 'WAKA_AKADEMIK' || role === 'WAKA_KURIKULUM';
  }

  function canManageResetOrDelete(ctx) {
    if (ctx && typeof ctx.canResetDelete === 'function') {
      return Boolean(ctx.canResetDelete());
    }
    var S = global.SimStore;
    if (S && typeof S.canRole === 'function') {
      return Boolean(S.canRole('resetOrDeletePerangkat'));
    }
    var boot = (ctx && ctx.S && ctx.S.boot) || {};
    var role = String(boot.role || '').trim().toUpperCase();
    if (role === 'ADMIN' || role === 'KEPSEK' || role === 'KEPALA_SEKOLAH' || role === 'WAKA' || role === 'WAKA_AKADEMIK' || role === 'WAKA_KURIKULUM' || role === 'KURIKULUM') {
      return true;
    }
    var titleBlob = [boot.jabatan, boot.title, boot.position, boot.roleLabel].join(' ');
    if (/waka\s*(akademik|kurikulum)|wakil\s*kepala|kepala\s*sekolah|kepsek|admin/i.test(titleBlob)) {
      return true;
    }
    return false;
  }

  function render(container, ctx) {
    if (!container) return;
    var ro = ctx && typeof ctx.isRO === 'function' ? ctx.isRO() : false;
    var canEditAny = canEditPerangkat(ctx);
    var canDel = canDeletePerangkat(ctx);
    var canResetDel = canManageResetOrDelete(ctx);
    var trashCntInit = canResetDel ? getTrashItems(scope).length : 0;
    var delModeLbl = (global.SimStore && typeof global.SimStore.getGuruDeleteDocMode === 'function') ? global.SimStore.getGuruDeleteDocMode() : (canDel ? 'own' : 'none');
    var lockLbl = isOfficialLockActive() ? ' • Resmi Terkunci' : '';
    var isOfflineMode = Boolean(ctx && ctx.offlineMode);
    var scope = ctx && typeof ctx.seScope === 'function' ? ctx.seScope() : 'default';
    var boot = (ctx && ctx.S && ctx.S.boot) || {};
    var sch = (isOfflineMode ? getOfflineIdentity() : (boot.school || {}));
    if (isOfflineMode && ctx && ctx.S && ctx.S.boot) {
      ctx.S.boot.school = sch;
      if (sch.teacher_name) ctx.S.boot.name = sch.teacher_name;
      if (sch.teacher_nip) ctx.S.boot.nip = sch.teacher_nip;
    }

    var state = {
      search: '',
      mapel: 'ALL',
      kelas: 'ALL',
      jenis: 'ALL',
      viewMode: 'latest',
      groupByClass: false,
      page: 1,
      limit: DEFAULT_PAGE_LIMIT
    };

    var guruAktif = (boot.name || sch.teacher_name || 'ILYAS, S.Pd.');
    var avatarInit = computeInitials(guruAktif);
    var topSignPrefs = getDocSignPrefs(sch);

    container.innerHTML =
      '<div class="bindl-wrap" id="bindl_root">' +
      '<div class="bindl-banner">' +
      '<div class="bindl-banner-copy">' +
      '<h3><i class="fa-solid fa-book-open"></i> Bank Perangkat Ajar Lengkap Semua Mapel (14 Mapel • Kelas VII, VIII &amp; IX)</h3>' +
      '<p>Pustaka terpadu <strong>SELURUH 14 mapel SMP</strong> (<strong>Bahasa Indonesia, Matematika, IPA, IPS, B. Inggris, Pendidikan Pancasila, KKA, PAIBP, PJOK, Informatika, Seni Budaya, Prakarya, Bahasa Daerah &amp; BK</strong>) — lengkap <strong>CP (BSKAP 046/2025)</strong>, <strong>ATP</strong>, <strong>Prota</strong>, <strong>Promes</strong>, <strong>KKTP</strong>, dan <strong>Modul Ajar</strong> untuk Kelas <strong>VII, VIII &amp; IX</strong>. Kop 2 Logo &amp; pengesahan otomatis memakai Profil Sekolah (<strong id="bindl_sch_lbl">' + escHtml(sch.school_name || 'SMP NEGERI 1 GONDANG') + '</strong>).</p>' +
      '</div>' +
      (ro ? '<span class="badge b-blue">Mode Kepala Sekolah / Arsip (Hanya Baca &amp; Cetak)</span>' : (isOfflineMode ? '<span class="badge b-teal">Mode Portal Mandiri Tanpa Login GAS</span>' : '')) +
      '</div>' +
      '<div class="bindl-editorial-grid">' +
      '<div class="card" style="margin-bottom:0">' +
      '<h4 class="bindl-serif-title">Standar Pembelajaran Mendalam Bahasa Indonesia Fase D</h4>' +
      '<p class="bindl-sans-copy">Komposisi dokumen memadukan pedagogi genre &amp; alur <b>Memahami · Mengaplikasi · Merefleksi</b> untuk membentuk 8 Dimensi Profil Lulusan siap cetak ber-Kop Surat sekolah.</p>' +
      '<div class="bindl-avatar-row">' +
      '<span class="se-avatar-ini bindl-avatar-lg" id="bindl_av_badge" title="Avatar Inisial Otomatis">' + escHtml(avatarInit) + '</span>' +
      '<div style="flex:1;min-width:140px">' +
      '<div style="font-size:11px;font-weight:700;color:var(--mu);text-transform:uppercase;letter-spacing:.04em">Avatar Initials Penyusun (Real-Time)</div>' +
      '<input type="text" class="inp sm" id="bindl_av_inp" value="' + escHtml(guruAktif) + '" placeholder="Ketik nama penyusun untuk cek inisial...">' +
      '</div></div></div>' +
      '<div class="bindl-mono-box">' +
      '<div class="bindl-mono-tag">// SPEK KURIKULUM &amp; PENGESAHAN</div>' +
      '<div>REGULASI : <span class="bindl-mono-hl" id="bindl_reg_code">' + escHtml(getInstalledCurriculumManifest().regulationCode) + '</span> <span id="bindl_reg_badge" class="bindl-reg-badge is-ok">Aktif ✓</span></div>' +
      '<div>VERIFIKASI: <span id="bindl_reg_date">' + escHtml(getInstalledCurriculumManifest().lastVerified) + '</span> (v' + escHtml(getInstalledCurriculumManifest().manifestVersion) + ')</div>' +
      '<div>INSTANSI : ' + escHtml(sch.school_name || 'SMP NEGERI 1 GONDANG') + '</div>' +
      '<div>NPSN / TP: ' + escHtml((sch.npsn || '-') + ' · ' + (sch.academic_year || '2026/2027')) + '</div>' +
      '<div>KEPALA SK: ' + escHtml(sch.headmaster_name || "SUBA'I, S.Pd.") + '</div>' +
      '<div>PENYUSUN : <span id="bindl_mono_guru">' + escHtml(guruAktif) + '</span></div>' +
      (sch.teacher_mapel ? '<div>MAPEL    : ' + escHtml(sch.teacher_mapel) + '</div>' : '') +
      '<div class="bindl-reg-actions">' +
      '<button type="button" class="btn sm btn-sky" id="bindl_check_kurikulum" title="Cek pembaruan regulasi kurikulum Kemendikdasmen &amp; impor paket JSON tanpa menimpa modul kustom guru"><i class="fa-solid fa-arrows-rotate"></i> Cek Update Kurikulum</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="kpi-grid" id="bindl_kpi"></div>' +
      '<div class="card">' +
      '<div class="bindl-toolbar">' +
      '<div class="bindl-search-box">' +
      '<input type="text" class="inp" id="bindl_q" placeholder="Cari judul, mapel, bab, atau kode modul (mis. Pythagoras, IPA, KKA, Promes, MTK-)...">' +
      '</div>' +
      '<div class="bindl-filters">' +
      '<select class="inp" id="bindl_mapel"><option value="ALL">Semua Mapel</option></select>' +
      '<select class="inp" id="bindl_cls">' +
      '<option value="ALL">Semua Kelas</option>' +
      '<option value="VII">Kelas VII</option>' +
      '<option value="VIII">Kelas VIII</option>' +
      '<option value="IX">Kelas IX</option>' +
      '</select>' +
      '<select class="inp" id="bindl_kind">' +
      '<option value="ALL">Semua Jenis</option>' +
      ((global.SimPerangkatImporter && global.SimPerangkatImporter.TYPES) || ['Modul Ajar', 'ATP', 'CP', 'KKTP', 'Prota', 'Promes', 'LKPD', 'Asesmen', 'Kokurikuler', 'Jurnal & Refleksi', 'Perangkat Lainnya']).map(function (t) {
        return '<option value="' + escHtml(t) + '">' + escHtml(t) + '</option>';
      }).join('') +
      '</select>' +
      '</div>' +
      '<div class="bindl-actions row-wrap">' +
      ((isOfflineMode && !ro) ? '<button type="button" class="btn btn-sky sm" id="bindl_id_btn"><i class="fa-solid fa-school"></i> Identitas &amp; Logo</button>' : '') +
      (canEditAny ? '<button type="button" class="btn btn-p sm" id="bindl_import_doc"><i class="fa-solid fa-file-arrow-up"></i> Impor PDF / Excel</button>' : '') +
      (canEditAny ? '<button type="button" class="btn btn-sky sm" id="bindl_gen_pp"><i class="fa-solid fa-wand-magic-sparkles"></i> Prota/Promes Otomatis</button>' : '') +
      (canEditAny ? '<button type="button" class="btn btn-p sm" id="bindl_add"><i class="fa-solid fa-plus"></i> Tambah Modul</button>' : '') +
      '<button type="button" class="btn sm" id="bindl_export"><i class="fa-solid fa-download"></i> Ekspor JSON</button>' +
      (global.SimCoverTemplates ? '<button type="button" class="btn sm btn-sky" id="bindl_open_cover" title="Buka Studio Template Sampul (1–6) sesuai mapel &amp; guru"><i class="fa-solid fa-book"></i> Cetak Sampul</button>' : '') +
      (canEditAny ? '<button type="button" class="btn sm" id="bindl_import"><i class="fa-solid fa-upload"></i> Impor JSON</button>' : '') +
      (canResetDel ? '<button type="button" class="btn sm" id="bindl_dedup" title="Pindai &amp; rapikan dokumen dobel (Mapel + Kelas + Jenis) ke Kotak Sampah 30 hari"><i class="fa-solid fa-broom"></i> Rapikan Duplikat (<span id="bindl_dup_cnt">0</span>)</button>' : '') +
      (canResetDel ? '<button type="button" class="btn sm" id="bindl_trash" title="Kotak Sampah 30 Hari &amp; Riwayat Hapus (Admin, Kepsek &amp; Waka)"><i class="fa-solid fa-trash-can-arrow-up"></i> Kotak Sampah (<span id="bindl_trash_cnt">' + trashCntInit + '</span>)</button>' : '') +
      (canResetDel
        ? '<button type="button" class="btn sm btn-d" id="bindl_reset" title="Khusus Admin, Kepala Sekolah &amp; Waka Akademik"><i class="fa-solid fa-rotate"></i> Reset Bawaan</button>'
        : (canDel
            ? '<span class="badge b-gray" title="Reset Bawaan khusus Admin, Kepsek &amp; Waka. Izin Hapus Guru dikelola Admin di Tata Kelola → Kebijakan Kewenangan.">Reset: Admin · Kepsek · Waka &bull; Hapus: ' + (delModeLbl === 'all' ? 'Semua' : 'Milik Sendiri') + lockLbl + '</span>'
            : '<span class="badge b-gray" title="Menu Reset Bawaan &amp; Hapus hanya dapat diakses oleh Admin, Kepala Sekolah, dan Waka Akademik. Admin dapat mengatur izin Guru di Tata Kelola → Kebijakan Kewenangan.">Reset/Hapus: Admin · Kepsek · Waka' + lockLbl + '</span>')) +
      '<input type="file" id="bindl_import_file" accept=".json,application/json" style="display:none">' +
      '</div>' +
      '</div>' +
      '<div class="row-wrap" id="bindl_sign_bar" style="align-items:center;gap:8px;margin-top:10px;padding:8px 10px;border:1px solid var(--border,#cbd5e1);border-radius:10px;background:var(--surface-alt,rgba(13,110,102,.06));">' +
      '<span class="badge b-teal" style="font-weight:700;">Tempat &amp; Tanggal Dokumen</span>' +
      '<label style="display:flex;align-items:center;gap:5px;font-size:.82rem;margin:0;"><span>Tempat:</span><input type="text" class="inp sm" id="bindl_sig_city" value="' + escHtml(topSignPrefs.city) + '" placeholder="Kota/Tempat" style="width:130px;"></label>' +
      '<label style="display:flex;align-items:center;gap:5px;font-size:.82rem;margin:0;"><span>Tanggal:</span><input type="date" class="inp sm" id="bindl_sig_date" value="' + escHtml(topSignPrefs.dateIso) + '" style="width:auto;"></label>' +
      '<button type="button" class="btn sm" id="bindl_sig_today">Hari Ini</button>' +
      '<span class="hint" style="margin:0;font-size:.76rem;">Otomatis diterapkan ke Pratinjau, PDF &amp; Word (.doc).</span>' +
      '</div>' +
      '<div class="row-wrap" id="bindl_view_bar" style="align-items:center;gap:6px;margin-top:8px;">' +
      '<span class="hint" style="margin:0;font-size:.76rem;font-weight:700;">Tampilan:</span>' +
      '<button type="button" class="btn sm btn-p" data-bview="latest" title="Sembunyikan versi lama/duplikat agar hanya 1 kartu aktif per Mapel + Kelas + Jenis">Terbaru (Anti-Dobel)</button>' +
      '<button type="button" class="btn sm" data-bview="all" title="Tampilkan seluruh versi termasuk arsip resmi yang tergantikan">Semua Versi</button>' +
      '<button type="button" class="btn sm" data-bview="official">Resmi</button>' +
      '<button type="button" class="btn sm" data-bview="custom">Kustom / Disunting</button>' +
      '<label style="display:inline-flex;align-items:center;gap:5px;margin-left:auto;font-size:.76rem;cursor:pointer;"><input type="checkbox" id="bindl_group_toggle" /> Kelompok per Kelas</label>' +
      '</div>' +
      '<div class="row-wrap" id="bindl_mapel_pills" style="margin-top:8px;gap:6px;"></div>' +
      '<div class="hint" id="bindl_meta" style="margin-top:8px"></div>' +
      '</div>' +
      '<div class="bindl-grid" id="bindl_grid"></div>' +
      '<div class="bindl-pager" id="bindl_pager"></div>' +
      '</div>';

    hydrate(container);

    var qInp = container.querySelector('#bindl_q');
    var sigCityTop = container.querySelector('#bindl_sig_city');
    var sigDateTop = container.querySelector('#bindl_sig_date');
    var sigTodayTop = container.querySelector('#bindl_sig_today');
    var persistTopSign = function () {
      saveDocSignPrefs(sigCityTop ? sigCityTop.value : '', sigDateTop ? sigDateTop.value : todayIsoLocal());
    };
    if (sigCityTop) { sigCityTop.addEventListener('input', persistTopSign); sigCityTop.addEventListener('change', persistTopSign); }
    if (sigDateTop) { sigDateTop.addEventListener('input', persistTopSign); sigDateTop.addEventListener('change', persistTopSign); }
    if (sigTodayTop) { sigTodayTop.addEventListener('click', function () { if (sigDateTop) sigDateTop.value = todayIsoLocal(); persistTopSign(); }); }
    var mapelSel = container.querySelector('#bindl_mapel');
    var mapelPills = container.querySelector('#bindl_mapel_pills');
    var clsSel = container.querySelector('#bindl_cls');
    var kindSel = container.querySelector('#bindl_kind');
    var kpiEl = container.querySelector('#bindl_kpi');
    var metaEl = container.querySelector('#bindl_meta');
    var gridEl = container.querySelector('#bindl_grid');
    var pagerEl = container.querySelector('#bindl_pager');
    var importFile = container.querySelector('#bindl_import_file');

    function redraw() {
      var res = queryDocuments({
        scope: scope,
        search: state.search,
        mapel: state.mapel,
        kelas: state.kelas,
        jenis: state.jenis,
        viewMode: state.viewMode,
        page: state.page,
        limit: state.limit
      });
      state.page = res.page;
      var dupCntEl = container.querySelector('#bindl_dup_cnt');
      if (dupCntEl) dupCntEl.textContent = String(res.stats.dupGroups || 0);
      container.querySelectorAll('[data-bview]').forEach(function (vb) {
        var on = vb.getAttribute('data-bview') === state.viewMode;
        vb.className = 'btn sm' + (on ? ' btn-p' : '');
      });

      var mapelsList = res.stats.mapels || [];
      if (mapelSel) {
        mapelSel.innerHTML = '<option value="ALL">Semua Mapel (' + res.stats.totalAll + ')</option>' +
          mapelsList.map(function (m) {
            return '<option value="' + escHtml(m) + '"' + (state.mapel === m ? ' selected' : '') + '>' + escHtml(m) + ' (' + (res.stats.byMapel[m] || 0) + ')</option>';
          }).join('');
      }
      if (clsSel) {
        var extraCls = (res.stats.classes || []).filter(function (c) { return c !== 'VII' && c !== 'VIII' && c !== 'IX'; });
        var clsOpts = ['ALL', 'VII', 'VIII', 'IX'].concat(extraCls);
        clsSel.innerHTML = clsOpts.map(function (c) {
          var lbl = c === 'ALL' ? 'Semua Kelas' : (/^(VII|VIII|IX)$/.test(c) ? ('Kelas ' + c) : c);
          return '<option value="' + escHtml(c) + '"' + (state.kelas === c ? ' selected' : '') + '>' + escHtml(lbl) + '</option>';
        }).join('');
      }
      if (mapelPills) {
        mapelPills.innerHTML = ['ALL'].concat(mapelsList).map(function (m) {
          var isAct = state.mapel === m;
          var lbl = m === 'ALL' ? ('Semua (' + res.stats.totalAll + ')') : (m + ' (' + (res.stats.byMapel[m] || 0) + ')');
          return '<button type="button" class="btn sm ' + (isAct ? 'btn-p' : '') + '" data-bmapel="' + escHtml(m) + '">' + escHtml(lbl) + '</button>';
        }).join('');
      }

      kpiEl.innerHTML =
        '<div class="sc"><div class="sl">Total Perangkat DL</div><div class="sv">' + res.stats.totalUnique + '</div><div class="sh">' + (res.stats.supersededCount > 0 ? (res.stats.totalAll + ' total • ' + res.stats.supersededCount + ' arsip versi lama tersembunyi') : (mapelsList.length + ' Mapel Fase D (' + escHtml(sch.academic_year || 'TP Aktif') + ')')) + '</div></div>' +
        '<div class="sc"><div class="sl">Sebaran Kelas</div><div class="sv">' + res.stats.vii + ' · ' + res.stats.viii + ' · ' + res.stats.ix + '</div><div class="sh">Kelas VII · VIII · IX</div></div>' +
        '<div class="sc"><div class="sl">Status Penyesuaian</div><div class="sv">' + res.stats.modified + '</div><div class="sh">' + (res.stats.dupGroups > 0 ? (res.stats.dupGroups + ' slot memiliki >1 versi') : 'Dokumen rapi tanpa duplikat') + '</div></div>';

      metaEl.textContent = 'Menampilkan ' + res.items.length + ' dari ' + res.totalItems + ' perangkat [' + (state.viewMode === 'latest' ? 'Terbaru' : (state.viewMode === 'official' ? 'Resmi' : (state.viewMode === 'custom' ? 'Kustom' : 'Semua Versi'))) + ']' + (state.mapel !== 'ALL' ? (' [' + state.mapel + ']') : '') + ' (Bank unik: ' + res.stats.totalUnique + ' / Total: ' + res.stats.totalAll + ').';

      var trashCntEl = container.querySelector('#bindl_trash_cnt');
      if (trashCntEl) trashCntEl.textContent = String(getTrashItems(scope).length);
      if (res.items.length === 0) {
        gridEl.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;padding:28px"><p class="hint" style="margin:0">Tidak ada perangkat yang cocok dengan kata kunci atau filter saat ini.</p></div>';
      } else {
        var lockOn = isOfficialLockActive();
        var renderCardHtml = function (d) {
          var dMapel = d.mapel || 'Bahasa Indonesia';
          var statusBadge = d._status === 'custom'
            ? '<span class="badge b-green">Kustom</span>'
            : (d._status === 'edited' ? '<span class="badge b-amber">Disunting</span>' : '');
          var origBadge = (d.hasOriginalFile || d.hasRichHtml)
            ? '<span class="badge b-sky" title="Tersimpan sesuai dokumen aslinya (' + escHtml(d.originalFileName || d.sumberAsli || 'DOCX/PDF') + ')">Asli ' + escHtml(d.originalFormat || (d.hasOriginalPdf ? 'PDF' : 'DOCX')) + '</span>'
            : '';
          var lockBadge = (lockOn && isDocOfficial(d))
            ? '<span class="badge b-gray" title="Dokumen Bank Resmi — hanya Admin, Kepsek &amp; Waka yang dapat mengedit atau menghapus">🔒 Resmi</span>'
            : '';
          var verBadge = '';
          if (d._slotCount > 1) {
            if (d._isLatest) {
              verBadge = '<button type="button" class="badge b-teal" style="cursor:pointer;border:0;" data-show-vers="' + escHtml(dMapel + '|' + d.kelas + '|' + d.jenisDokumen) + '" title="Klik untuk melihat seluruh ' + d._slotCount + ' versi dokumen ini">' + escHtml(d._verLabel || 'v2') + ' • Aktif (' + d._slotCount + ' versi)</button>';
            } else {
              verBadge = '<span class="badge b-gray" style="opacity:.78;" title="Digantikan oleh ' + escHtml(d._supersededBy || 'versi terbaru') + '">Digantikan (' + escHtml(d._verLabel || 'v1') + ')</span>';
            }
          }
          var updMeta = d.tanggalDiperbarui ? (' &bull; ' + escHtml(String(d.tanggalDiperbarui).slice(0, 10))) : '';
          return '<div class="bindl-card card" data-kode="' + escHtml(d.kodeDokumen) + '"' + (d._isLatest === false ? ' style="opacity:.72;border-style:dashed;"' : '') + '>' +
            '<div class="bindl-card-top">' +
            '<div class="row-wrap" style="gap:5px">' +
            '<span class="badge b-teal">' + escHtml(dMapel) + '</span>' +
            '<span class="badge b-blue">Kelas ' + escHtml(d.kelas) + '</span>' +
            '<span class="badge b-gray">' + escHtml(d.jenisDokumen) + '</span>' +
            statusBadge + origBadge + lockBadge + verBadge +
            '</div>' +
            '<span class="bindl-code">' + escHtml(d.kodeDokumen) + '</span>' +
            '</div>' +
            '<h4 class="bindl-card-title">' + escHtml(d.judul) + '</h4>' +
            '<div class="bindl-card-sub">' + escHtml(d.bab) + ' &bull; ' + escHtml(d.alokasiWaktu || '-') + updMeta + '</div>' +
            '<p class="bindl-card-desc">' + escHtml(d.ringkasan || d.judul) + '</p>' +
            '<div class="bindl-card-foot row-wrap">' +
            '<button type="button" class="btn btn-p sm" data-bact="preview" data-kode="' + escHtml(d.kodeDokumen) + '"><i class="fa-solid fa-eye"></i> Pratinjau &amp; Cetak</button>' +
            '<button type="button" class="btn sm" data-bact="word" data-kode="' + escHtml(d.kodeDokumen) + '"><i class="fa-solid fa-download"></i> Word (.doc)</button>' +
            (canEditPerangkat(ctx, d) ? '<button type="button" class="btn sm" data-bact="edit" data-kode="' + escHtml(d.kodeDokumen) + '"><i class="fa-solid fa-pen"></i> Edit</button>' : '') +
            (canDeletePerangkat(ctx, d) ? '<button type="button" class="btn sm btn-d" data-bact="del" data-kode="' + escHtml(d.kodeDokumen) + '" title="Hapus perangkat ajar ke Kotak Sampah 30 hari"><i class="fa-solid fa-trash"></i> Hapus</button>' : '') +
            '</div>' +
            '</div>';
        };
        var cards = '';
        if (state.groupByClass) {
          var clsOrder = ['VII', 'VIII', 'IX'];
          var byCls = {};
          res.items.forEach(function (it) {
            var ck = String(it.kelas || 'VII');
            if (!byCls[ck]) byCls[ck] = [];
            byCls[ck].push(it);
          });
          Object.keys(byCls).sort(function (a, b) {
            var ia = clsOrder.indexOf(a), ib = clsOrder.indexOf(b);
            return (ia >= 0 ? ia : 99) - (ib >= 0 ? ib : 99) || a.localeCompare(b);
          }).forEach(function (ck) {
            cards += '<div style="grid-column:1/-1;font-weight:800;font-size:.88rem;padding:6px 10px;border-radius:8px;background:var(--surface-alt,rgba(13,110,102,.08));border-left:4px solid var(--accent,#0d9488);">Kelas ' + escHtml(ck) + ' (' + byCls[ck].length + ' perangkat)</div>';
            cards += byCls[ck].map(renderCardHtml).join('');
          });
        } else {
          cards = res.items.map(renderCardHtml).join('');
        }
        gridEl.innerHTML = cards;
        gridEl.querySelectorAll('[data-show-vers]').forEach(function (vb) {
          vb.onclick = function () {
            var parts = String(vb.getAttribute('data-show-vers') || '').split('|');
            state.mapel = parts[0] || 'ALL';
            state.kelas = parts[1] || 'ALL';
            state.jenis = parts[2] || 'ALL';
            state.viewMode = 'all';
            state.page = 1;
            redraw();
          };
        });
      }

      if (res.totalPages <= 1) {
        pagerEl.innerHTML = '';
      } else {
        pagerEl.innerHTML =
          '<button type="button" class="btn sm" id="bindl_prev"' + (res.page <= 1 ? ' disabled' : '') + '><i class="fa-solid fa-chevron-left"></i> Sebelumnya</button>' +
          '<span class="hint">Halaman <strong>' + res.page + '</strong> / ' + res.totalPages + '</span>' +
          '<button type="button" class="btn sm" id="bindl_next"' + (res.page >= res.totalPages ? ' disabled' : '') + '>Berikutnya <i class="fa-solid fa-chevron-right"></i></button>';
      }
      hydrate(container);
    }

    function buildRichDocViewHtml(doc, richHtmlStr, includeKopSig, ctxObj) {
      var safeRich = (global.SimPerangkatImporter && typeof global.SimPerangkatImporter.sanitizeRichHtml === 'function')
        ? global.SimPerangkatImporter.sanitizeRichHtml(richHtmlStr)
        : String(richHtmlStr || '');
      if (!includeKopSig) {
        return '<div class="bindl-doc bindl-doc-orig">' + safeRich + '</div>';
      }
      var sig = resolveTeacherSignature(doc, ctxObj);
      var schObj = sig.sch;
      var spObj = getDocSignPrefs(schObj);
      var kopHtml = ctxObj && typeof ctxObj.kop === 'function' ? ctxObj.kop(schObj) : '';
      var sigHtml = ctxObj && typeof ctxObj.sigBlock === 'function'
        ? ctxObj.sigBlock({
            rightLabel: 'Guru Mata Pelajaran ' + sig.mapel,
            name: sig.guruName,
            nip: sig.guruNip,
            city: spObj.city,
            dateText: formatIndoDate(dateFromIso(spObj.dateIso)),
            sch: schObj
          })
        : '';
      return '<div class="bindl-doc bindl-doc-clean">' + kopHtml + safeRich + sigHtml + '</div>';
    }

    function downloadOriginalFileAsset(asset, fallbackName) {
      if (!asset || !asset.originalFile || !asset.originalFile.bytes) {
        return ctx.toast('File asli tidak tersedia di penyimpanan perangkat ini.', 'err');
      }
      try {
        var of = asset.originalFile;
        var blob = new Blob([of.bytes], { type: of.mimeType || 'application/octet-stream' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = of.fileName || fallbackName || 'Dokumen_Asli';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        ctx.toast('File asli (' + (of.fileName || '') + ') berhasil diunduh.', 'ok');
      } catch (e) {
        ctx.toast('Gagal mengunduh file asli: ' + ((e && e.message) || e), 'err');
      }
    }

    function openPreviewModal(doc) {
      var standardBody = buildDocumentBodyHtml(doc, ctx);
      var previewBody = standardBody;
      var pmSp = getDocSignPrefs(sch);
      var hasNativeAsset = Boolean(doc.hasRichHtml || doc.hasOriginalFile || doc.hasOriginalPdf);
      var mBody =
        '<div class="bindl-preview-bar row-wrap" style="position:sticky;top:0;z-index:20;background:var(--surface,#fff);padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 4px 12px rgba(15,23,42,.12);margin-bottom:10px;justify-content:space-between;align-items:center;gap:8px;">' +
        '<div class="row-wrap" style="gap:6px;align-items:center;">' +
        '<span class="badge b-gray">' + escHtml(doc.kodeDokumen) + '</span>' +
        (hasNativeAsset ? (
          '<span id="bm_pr_modes" class="row-wrap" style="gap:4px;">' +
          '<button type="button" class="btn btn-p sm" data-vmode="orig" title="Tampilan sesuai file asli (Word/PDF)">Dokumen Asli</button>' +
          '<button type="button" class="btn sm" data-vmode="clean" title="Warna & tipografi dirapikan standar sekolah">Tampilan Rapi</button>' +
          '<button type="button" class="btn sm" data-vmode="std" title="Struktur teks/tabel standar">Standar SIM</button>' +
          '</span>'
        ) : '') +
        '<label style="display:flex;align-items:center;gap:4px;font-size:.82rem;margin:0;color:var(--text,#0f172a);"><strong>Tempat:</strong><input type="text" class="inp sm" id="bm_pr_city" value="' + escHtml(pmSp.city) + '" placeholder="Kota/Tempat" style="width:110px;"></label>' +
        '<label style="display:flex;align-items:center;gap:4px;font-size:.82rem;margin:0;color:var(--text,#0f172a);"><strong>Tanggal:</strong><input type="date" class="inp sm" id="bm_pr_date" value="' + escHtml(pmSp.dateIso) + '" style="width:auto;"></label>' +
        '<button type="button" class="btn sm" id="bm_pr_today">Hari Ini</button>' +
        '</div>' +
        '<div class="row-wrap" style="gap:6px;">' +
        '<button type="button" class="btn sm btn-sky" id="bm_pr_orig" style="display:none;"><i class="fa-solid fa-file-arrow-down"></i> Unduh File Asli</button>' +
        '<button type="button" class="btn btn-p sm" id="bm_pr_print"><i class="fa-solid fa-print"></i> Cetak / Unduh PDF</button>' +
        (global.SimCoverTemplates
          ? (function () {
              var cpPref = getCoverPrefs();
              return '<label style="display:inline-flex;align-items:center;gap:4px;font-size:.76rem;margin:0;cursor:pointer;" title="Tampilkan sampul mapel di halaman 1 tanpa mengubah dokumen asli"><input type="checkbox" id="bm_pr_cover"' + (cpPref.enabled ? ' checked' : '') + '> Sampul Hal. 1</label>' +
                '<select id="bm_pr_cover_tpl" class="inp sm" style="width:auto;padding:2px 6px;font-size:.74rem;min-height:28px;" title="Pilih gaya Template Sampul (1–6)">' +
                [1, 2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (cpPref.templateId === n ? ' selected' : '') + '>Sampul #' + n + '</option>'; }).join('') +
                '</select>';
            })()
          : '') +
        '<button type="button" class="btn sm" id="bm_pr_word"><i class="fa-solid fa-download"></i> Unduh Word (.doc)</button>' +
        ((doc.jenisDokumen === 'Prota' || doc.jenisDokumen === 'Promes') ? '<button type="button" class="btn sm btn-sky" id="bm_pr_xlsx"><i class="fa-solid fa-file-excel"></i> Unduh Excel (.xlsx)</button>' : '') +
        '<button type="button" class="btn sm" id="bm_pr_fs"><i class="fa-solid fa-grid"></i> Layar Penuh</button>' +
        (ro ? '' : '<button type="button" class="btn sm" id="bm_pr_edit"><i class="fa-solid fa-pen"></i> Edit Dokumen</button>') +
        '</div>' +
        '</div>' +
        '<div id="bm_pr_mode_note" class="hint" style="display:none;margin:0 0 8px;font-size:.78rem;"></div>' +
        '<div class="bindl-paper" id="bm_pr_paper">' + previewBody + '</div>';

      var activePdfUrl = null;
      var h = ctx.modal({
        title: doc.judul,
        wide: true,
        hideOk: true,
        cancelText: 'Tutup',
        body: mBody,
        onClose: function () {
          if (activePdfUrl) { try { URL.revokeObjectURL(activePdfUrl); } catch (e) {} activePdfUrl = null; }
        },
        onOpen: function (handle) {
          var el = (handle && (handle.el || handle)) || document;
          var btnPrint = el.querySelector('#bm_pr_print');
          var btnWord = el.querySelector('#bm_pr_word');
          var btnOrig = el.querySelector('#bm_pr_orig');
          var btnXlsx = el.querySelector('#bm_pr_xlsx');
          var btnFs = el.querySelector('#bm_pr_fs');
          var btnEdit = el.querySelector('#bm_pr_edit');
          var prCity = el.querySelector('#bm_pr_city');
          var prDate = el.querySelector('#bm_pr_date');
          var prToday = el.querySelector('#bm_pr_today');
          var paperEl = el.querySelector('#bm_pr_paper');
          var modeNote = el.querySelector('#bm_pr_mode_note');
          var modeWrap = el.querySelector('#bm_pr_modes');
          var loadedAsset = null;
          var activeMode = hasNativeAsset ? 'orig' : 'std';

          function paintMode(mode) {
            activeMode = mode;
            if (modeWrap) {
              modeWrap.querySelectorAll('button[data-vmode]').forEach(function (mb) {
                if (mb.getAttribute('data-vmode') === mode) mb.classList.add('btn-p');
                else mb.classList.remove('btn-p');
              });
            }
            if (!paperEl) return;
            if (mode === 'orig' && loadedAsset) {
              if (loadedAsset.originalFile && loadedAsset.originalFile.format === 'PDF' && loadedAsset.originalFile.bytes) {
                if (activePdfUrl) { try { URL.revokeObjectURL(activePdfUrl); } catch (e) {} }
                var pdfBlob = new Blob([loadedAsset.originalFile.bytes], { type: 'application/pdf' });
                activePdfUrl = URL.createObjectURL(pdfBlob);
                paperEl.innerHTML = '<iframe src="' + activePdfUrl + '" title="Pratinjau PDF Asli" style="width:100%;height:74vh;border:0;border-radius:6px;background:#fff;"></iframe>';
                if (modeNote) {
                  modeNote.style.display = 'block';
                  modeNote.textContent = 'Menampilkan file PDF asli 100% persis dokumen sumber (' + (loadedAsset.originalFile.fileName || doc.sumberAsli || 'PDF') + '). Gunakan "Unduh File Asli" untuk menyimpan PDF utuh.';
                }
                return;
              }
              if (loadedAsset.richHtml) {
                previewBody = buildRichDocViewHtml(doc, loadedAsset.richHtml, false, ctx);
                paperEl.innerHTML = previewBody;
                if (modeNote) {
                  modeNote.style.display = 'block';
                  modeNote.textContent = 'Mode Dokumen Asli: mempertahankan format bold, warna/highlight, perataan, tabel merge, identitas sejajar (:), gambar tertanam & bingkai tipis rapi (Opsi A).';
                }
                return;
              }
            }
            if (mode === 'clean' && loadedAsset && loadedAsset.richCleanHtml) {
              previewBody = buildRichDocViewHtml(doc, loadedAsset.richCleanHtml, true, ctx);
              paperEl.innerHTML = previewBody;
              if (modeNote) {
                modeNote.style.display = 'block';
                modeNote.textContent = 'Mode Tampilan Rapi: warna kontras tinggi diperhalus ke palet sekolah elegan + Kop Sekolah & blok TTD resmi.';
              }
              return;
            }
            previewBody = standardBody;
            paperEl.innerHTML = standardBody;
            if (modeNote) { modeNote.style.display = 'none'; modeNote.textContent = ''; }
            syncPreviewSign();
            if (typeof renderCoverOverlayLive === 'function') renderCoverOverlayLive();
          }

          if (modeWrap) {
            modeWrap.addEventListener('click', function (ev) {
              var b = ev.target.closest('button[data-vmode]');
              if (!b) return;
              paintMode(b.getAttribute('data-vmode'));
            });
          }
          if (btnOrig) {
            btnOrig.onclick = function () {
              downloadOriginalFileAsset(loadedAsset, doc.originalFileName || doc.sumberAsli || (doc.kodeDokumen + '.docx'));
            };
          }
          if (hasNativeAsset && global.SEStorage && typeof global.SEStorage.getDocAsset === 'function') {
            global.SEStorage.getDocAsset(doc.kodeDokumen).then(function (asset) {
              loadedAsset = asset || null;
              if (loadedAsset && loadedAsset.originalFile && btnOrig) {
                btnOrig.style.display = '';
                btnOrig.innerHTML = '<i class="fa-solid fa-file-arrow-down"></i> Unduh File Asli (.' + escHtml(String(loadedAsset.originalFile.format || 'docx').toLowerCase()) + ')';
              }
              if (loadedAsset) paintMode('orig');
              else paintMode('std');
              if (typeof renderCoverOverlayLive === 'function') renderCoverOverlayLive();
            }).catch(function () { paintMode('std'); });
          }

          var syncPreviewSign = function () {
            var nextC = prCity ? prCity.value.trim() : pmSp.city;
            var nextD = prDate ? prDate.value : pmSp.dateIso;
            saveDocSignPrefs(nextC, nextD);
            if (sigCityTop) sigCityTop.value = nextC;
            if (sigDateTop) sigDateTop.value = nextD;
            var pref = nextC ? (nextC + ', ') : '';
            var dTxt = nextD ? formatIndoDate(dateFromIso(nextD)) : '....................';
            if (paperEl) {
              paperEl.querySelectorAll('.ub-sig-date').forEach(function (node) {
                node.setAttribute('data-city', pref);
                node.textContent = pref + dTxt;
              });
              if (!paperEl.querySelector('iframe')) previewBody = paperEl.innerHTML;
            }
          };
          if (prCity) { prCity.oninput = syncPreviewSign; prCity.onchange = syncPreviewSign; }
          if (prDate) { prDate.oninput = syncPreviewSign; prDate.onchange = syncPreviewSign; }
          if (prToday) { prToday.onclick = function () { if (prDate) { prDate.value = todayIsoLocal(); syncPreviewSign(); } }; }
          var prCoverChk = el.querySelector('#bm_pr_cover');
          var prCoverTpl = el.querySelector('#bm_pr_cover_tpl');
          var renderCoverOverlayLive = function () {
            if (!paperEl) return;
            var oldWrap = paperEl.querySelector('#bm_pr_cover_wrap');
            if (oldWrap && oldWrap.parentNode) oldWrap.parentNode.removeChild(oldWrap);
            var inc = Boolean(prCoverChk && prCoverChk.checked);
            var tid = prCoverTpl ? (parseInt(prCoverTpl.value, 10) || 1) : 1;
            saveCoverPrefs(inc, tid);
            if (!inc) return;
            // Non-destructive guard: NEVER modify native uploaded PDF Blob/iframe!
            if (paperEl.querySelector('iframe')) {
              if (modeNote) {
                modeNote.style.display = 'block';
                modeNote.textContent = 'Sampul Hal. 1 (# ' + tid + ') siap ditempel saat klik "Cetak / Unduh PDF" — seluruh isi halaman PDF asli tetap utuh 100% tanpa diubah dan tanpa Kop/TTD ganda.';
              }
              return;
            }
            var cvHtml = buildCoverOverlayHtml(doc, sch, tid);
            if (!cvHtml) return;
            var div = document.createElement('div');
            div.id = 'bm_pr_cover_wrap';
            div.className = 'bindl-cover-preview-wrap';
            div.innerHTML = cvHtml;
            paperEl.insertBefore(div, paperEl.firstChild);
          };
          if (prCoverChk) prCoverChk.onchange = renderCoverOverlayLive;
          if (prCoverTpl) prCoverTpl.onchange = renderCoverOverlayLive;

          if (btnPrint) {
            btnPrint.onclick = function () {
              var slug = safeSlug(doc.kodeDokumen + '_' + doc.kelas + '_' + doc.jenisDokumen);
              var curSp = getDocSignPrefs(sch);
              var incCover = Boolean(prCoverChk && prCoverChk.checked);
              var tid = prCoverTpl ? (parseInt(prCoverTpl.value, 10) || 1) : 1;
              var origPdf = (activeMode === 'orig' && loadedAsset && loadedAsset.originalFile && loadedAsset.originalFile.format === 'PDF' && loadedAsset.originalFile.bytes)
                ? loadedAsset.originalFile
                : null;

              if (origPdf) {
                var oldLbl = btnPrint.innerHTML;
                btnPrint.disabled = true;
                btnPrint.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyiapkan PDF Asli...';
                renderOriginalPdfToPrintHtml(origPdf.bytes, {
                  scale: 2.0,
                  maxDim: 1680,
                  quality: 0.92,
                  onProgress: function (cur, tot) {
                    btnPrint.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Hal. ' + cur + '/' + tot + '...';
                  }
                }).then(function (res) {
                  btnPrint.disabled = false;
                  btnPrint.innerHTML = oldLbl;
                  var finalHtml = '';
                  if (incCover) {
                    var cvPdf = buildCoverOverlayHtml(doc, sch, tid);
                    if (cvPdf) {
                      finalHtml += '<div class="bindl-cover-preview-wrap" style="margin:0;padding:0;border:0;outline:0;box-shadow:none;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact;">' + cvPdf + '</div>';
                    }
                  }
                  finalHtml += res.html;
                  ctx.printHtml(finalHtml, Boolean(res.landscape), slug, {
                    sub: doc.kodeDokumen + ' · Kelas ' + doc.kelas + ' · ' + doc.jenisDokumen,
                    city: curSp.city,
                    dateIso: curSp.dateIso,
                    fullBleedPdf: true
                  });
                }, function (err) {
                  btnPrint.disabled = false;
                  btnPrint.innerHTML = oldLbl;
                  ctx.toast('Gagal merender halaman PDF asli: ' + ((err && err.message) || err) + '. Silakan gunakan tombol "Unduh File Asli".', 'err');
                });
                return;
              }

              var htmlToPrint = (paperEl && !paperEl.querySelector('iframe')) ? paperEl.innerHTML : previewBody;
              if (incCover && htmlToPrint.indexOf('bm_pr_cover_wrap') === -1 && htmlToPrint.indexOf('bindl-cover-preview-wrap') === -1) {
                var cvP = buildCoverOverlayHtml(doc, sch, tid);
                if (cvP) htmlToPrint = '<div class="bindl-cover-preview-wrap" style="margin:0;padding:0;border:0;outline:0;box-shadow:none;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact;">' + cvP + '</div>' + htmlToPrint;
              }
              ctx.printHtml(htmlToPrint, isDocLandscape(doc), slug, {
                sub: doc.kodeDokumen + ' · Kelas ' + doc.kelas + ' · ' + doc.jenisDokumen,
                city: curSp.city,
                dateIso: curSp.dateIso
              });
            };
          }
          if (btnWord) {
            btnWord.onclick = function () {
              btnWord.disabled = true;
              var incW = Boolean(prCoverChk && prCoverChk.checked);
              var tidW = prCoverTpl ? (parseInt(prCoverTpl.value, 10) || 1) : 1;
              var richWord = (activeMode === 'orig' && loadedAsset && loadedAsset.richHtml)
                ? loadedAsset.richHtml
                : ((activeMode === 'clean' && loadedAsset && loadedAsset.richCleanHtml) ? loadedAsset.richCleanHtml : '');
              exportDocumentToWord(doc, ctx, { includeCover: incW, templateId: tidW, richHtml: richWord }).then(function () {
                btnWord.disabled = false;
                ctx.toast('Dokumen Word (.doc) berhasil diunduh' + (incW ? ' beserta Sampul Hal. 1!' : '.'), 'ok');
              }, function (err) {
                btnWord.disabled = false;
                ctx.toast((err && err.message) || 'Gagal mengekspor Word.', 'err');
              });
            };
          }
          renderCoverOverlayLive();
          if (btnXlsx) {
            btnXlsx.onclick = function () {
              if (!global.SimProtaPromesEngine || typeof global.SimProtaPromesEngine.exportProtaPromesToXlsx !== 'function') {
                return ctx.toast('Fitur ekspor Excel belum tersedia.', 'err');
              }
              btnXlsx.disabled = true;
              global.SimProtaPromesEngine.exportProtaPromesToXlsx(doc, { sch: sch }).then(function (r) {
                btnXlsx.disabled = false;
                ctx.toast('Excel rumus =SUM() berhasil diunduh: ' + (r && r.filename ? r.filename : '.xlsx'), 'ok');
              }, function (err) {
                btnXlsx.disabled = false;
                ctx.toast((err && err.message) || 'Gagal mengekspor Excel.', 'err');
              });
            };
          }
          if (btnFs) {
            btnFs.onclick = function () {
              var mbox = el.querySelector ? (el.classList && el.classList.contains('mbox') ? el : el.querySelector('.mbox')) : null;
              if (!mbox) mbox = document.querySelector('#modal-root .mbox');
              if (!mbox) return;
              var full = mbox.classList.toggle('bindl-mbox-fs');
              btnFs.textContent = full ? 'Keluar Layar Penuh' : 'Layar Penuh';
            };
          }
          if (btnEdit) {
            btnEdit.onclick = function () {
              if (h && typeof h.close === 'function') h.close();
              openEditModal(doc);
            };
          }
          hydrate(el);
        }
      });
    }

    function openEditModal(existingDoc) {
      if (ro) return;
      var isEdit = Boolean(existingDoc);
      var draft = isEdit
        ? cloneJson(existingDoc)
        : {
            kodeDokumen: '',
            mapel: state.mapel !== 'ALL' ? state.mapel : 'Bahasa Indonesia',
            kelas: 'VII',
            jenisDokumen: 'Modul Ajar',
            bab: 'Bab Baru',
            judul: '',
            semester: sch.semester || 'I (Ganjil)',
            alokasiWaktu: '12 JP (6 kali pertemuan)',
            ringkasan: '',
            blocks: []
          };

      var suggestedCode = isEdit ? draft.kodeDokumen : generateNextModCode(scope);
      var initialText = isEdit ? extractNonTableText(draft.blocks) : '';
      var tablesState = extractEditableTables(draft.blocks);
      var mapelChoices = ((global.SimPerangkatImporter && global.SimPerangkatImporter.MAPELS) || ['Bahasa Indonesia', 'Matematika', 'IPA', 'IPS', 'Pendidikan Pancasila', 'Bahasa Inggris', 'Koding & AI (KKA)', 'PAIBP', 'PJOK', 'Seni Budaya', 'Prakarya']).slice();
      if (draft.mapel && mapelChoices.indexOf(draft.mapel) === -1) mapelChoices.push(draft.mapel);
      var classChoices = ((global.SimPerangkatImporter && global.SimPerangkatImporter.CLASSES) || ['VII', 'VIII', 'IX']).slice();
      if (draft.kelas && classChoices.indexOf(draft.kelas) === -1) classChoices.push(draft.kelas);
      var typeChoices = ((global.SimPerangkatImporter && global.SimPerangkatImporter.TYPES) || ['Modul Ajar', 'ATP', 'CP', 'KKTP', 'Prota', 'Promes', 'LKPD', 'Asesmen', 'Kokurikuler', 'Jurnal & Refleksi', 'Perangkat Lainnya']).slice();
      if (draft.jenisDokumen && typeChoices.indexOf(draft.jenisDokumen) === -1) typeChoices.push(draft.jenisDokumen);

      function selOpt(vals, curVal) {
        return vals.map(function (v) {
          return '<option value="' + escHtml(v) + '"' + (v === curVal ? ' selected' : '') + '>' + escHtml(v) + '</option>';
        }).join('');
      }

      var formHtml =
        '<div class="bindl-form-meta row-wrap">' +
        '<span class="badge b-blue">' + (isEdit ? 'Mode Edit' : 'Kode Otomatis Berikutnya') + ': <strong>' + escHtml(suggestedCode) + '</strong></span>' +
        '<span class="badge b-amber">Peringatan: Periksa kembali isi &amp; blok tanda tangan sebelum menyimpan perubahan.</span>' +
        '</div>' +
        '<div class="bindl-form-grid">' +
        '<div style="grid-column:1/-1"><label>Judul Dokumen / Modul *</label><input type="text" class="inp" id="bf_judul" value="' + escHtml(draft.judul) + '" placeholder="Mis. Modul Ajar Deep Learning — Bab 1"></div>' +
        '<div><label>Mata Pelajaran</label><select class="inp" id="bf_mapel">' + selOpt(mapelChoices, draft.mapel || 'Bahasa Indonesia') + '</select></div>' +
        '<div><label>Kelas / Fase</label><select class="inp" id="bf_kelas">' + selOpt(classChoices, draft.kelas || 'VII') + '</select></div>' +
        '<div><label>Jenis Dokumen</label><select class="inp" id="bf_jenis">' + selOpt(typeChoices, draft.jenisDokumen || 'Modul Ajar') + '</select></div>' +
        '<div><label>Bab / Materi</label><input type="text" class="inp" id="bf_bab" value="' + escHtml(draft.bab || '') + '"></div>' +
        '<div><label>Semester</label><input type="text" class="inp" id="bf_sem" value="' + escHtml(draft.semester || '') + '"></div>' +
        '<div><label>Alokasi Waktu</label><input type="text" class="inp" id="bf_jp" value="' + escHtml(draft.alokasiWaktu || '') + '"></div>' +
        '<div style="grid-column:1/-1"><label>Ringkasan Singkat</label><textarea class="inp" id="bf_ring" rows="2">' + escHtml(draft.ringkasan || '') + '</textarea></div>' +
        '<div style="grid-column:1/-1"><label>Konten Teks Non-Tabel (awalan <code># </code> untuk Judul Bagian, <code>- </code> untuk poin daftar)</label>' +
        '<textarea class="inp" id="bf_text" rows="7" placeholder="# A. IDENTITAS MODUL&#10;Mata Pelajaran: Bahasa Indonesia&#10;- Tujuan pembelajaran pertama">' + escHtml(initialText) + '</textarea></div>' +
        '</div>' +
        '<div id="bf_jp_panel"></div>' +
        '<div style="margin-top:12px"><label>Editor Sel Tabel Terstruktur (klik sel untuk menyunting langsung)</label>' +
        '<div id="bf_tables">' + renderEditableTablesHtml(tablesState) + '</div></div>';

      ctx.modal({
        title: isEdit ? ('Edit Perangkat: ' + draft.kodeDokumen) : 'Tambah Modul Ajar Deep Learning Baru',
        wide: true,
        okText: 'Simpan Dokumen',
        body: formHtml,
        onOpen: function (handle) {
          var root = (handle && (handle.el || handle)) || document;
          var tblHost = root.querySelector('#bf_tables');
          var jpPanel = root.querySelector('#bf_jp_panel');
          var PPE = global.SimProtaPromesEngine;
          if (!tblHost) return;

          function parseWeekIdxList(raw) {
            return String(raw || '')
              .split(/[,\s;]+/)
              .map(function (s) { return parseInt(s, 10) - 1; })
              .filter(function (n) { return isFinite(n) && n >= 0 && n < 30; });
          }

          function findMatchingDoc(jenisTarget, mapelTarget, kelasTarget) {
            var list = getMergedDocs(scope);
            var mLow = String(mapelTarget || 'Bahasa Indonesia').toLowerCase();
            var kStr = String(kelasTarget || 'VII').toUpperCase();
            return list.find(function (d) {
              var dm = String(d.mapel || 'Bahasa Indonesia').toLowerCase();
              return d.jenisDokumen === jenisTarget && String(d.kelas || '').toUpperCase() === kStr && dm === mLow;
            }) || null;
          }

          function syncTotalInputsInDom() {
            if (!PPE) return;
            var jVal = (root.querySelector('#bf_jenis') || {}).value || draft.jenisDokumen;
            if (jVal === 'Prota') {
              tablesState.forEach(function (tbl, ti) {
                if (!PPE.isProtaTable(tbl)) return;
                var info = PPE.recalcProtaTable(tbl);
                if (info.totalRowIdx >= 0) {
                  var lastCi = tbl.rows[info.totalRowIdx].length - 1;
                  var inp = tblHost.querySelector('.bindl-cell-inp[data-ti="' + ti + '"][data-ri="' + info.totalRowIdx + '"][data-ci="' + lastCi + '"]');
                  if (inp) inp.value = info.totalJp > 0 ? PPE.formatJpNum(info.totalJp) : '0';
                }
                var statEl = root.querySelector('#bf_prota_stat');
                if (statEl) {
                  var jpw = PPE.parseJpNum((root.querySelector('#pp_jpw') || {}).value) || resolveDocJpPerWeek(draft, (root.querySelector('#bf_mapel') || {}).value, PPE);
                  var mg = PPE.parseJpNum((root.querySelector('#pp_mg') || {}).value) || 18;
                  var mn = PPE.parseJpNum((root.querySelector('#pp_mn') || {}).value) || 18;
                  var cad = PPE.parseJpNum((root.querySelector('#pp_cad') || {}).value) || 0;
                  var target = Math.max(0, Math.round(jpw * (mg + mn) - cad));
                  var diff = Math.round((info.totalJp - target) * 100) / 100;
                  var clr = diff === 0 ? '#10b981' : (diff < 0 ? '#f59e0b' : '#ef4444');
                  statEl.innerHTML = 'Total JP: <strong>' + info.totalJp + ' JP</strong> · Target: <strong>' + target + ' JP</strong> · Selisih: <strong style="color:' + clr + '">' + (diff > 0 ? '+' : '') + diff + ' JP</strong>';
                }
              });
            } else if (jVal === 'Promes') {
              var parts = [];
              var jpwNow = PPE.parseJpNum((root.querySelector('#pm_jpw') || {}).value) || resolveDocJpPerWeek(draft, (root.querySelector('#bf_mapel') || {}).value || draft.mapel || 'Bahasa Indonesia', PPE);
              tablesState.forEach(function (tbl, ti) {
                if (!PPE.isPromesTable(tbl)) return;
                var info = PPE.recalcPromesTable(tbl);
                var blkNow = typeof PPE.detectPromesBlockedWeeks === 'function' ? PPE.detectPromesBlockedWeeks(tbl) : { effectiveCount: 0, blockedList: [] };
                var capJp = Math.round((blkNow.effectiveCount || 0) * jpwNow * 100) / 100;
                var diffJp = Math.round((capJp - info.totalAllocJp) * 100) / 100;
                if (info.totalRowIdx >= 0) {
                  var row = tbl.rows[info.totalRowIdx];
                  for (var ci = 1; ci < row.length; ci++) {
                    var inp = tblHost.querySelector('.bindl-cell-inp[data-ti="' + ti + '"][data-ri="' + info.totalRowIdx + '"][data-ci="' + ci + '"]');
                    if (inp) inp.value = (row[ci] && typeof row[ci] === 'object') ? String(row[ci].t || '') : String(row[ci] || '');
                  }
                }
                var okMatch = info.totalAllocJp > 0 && info.distributedJp === info.totalAllocJp && diffJp >= 0;
                var clr = okMatch ? '#10b981' : '#f59e0b';
                var capNote = diffJp < 0 ? (' (&#9888; kurang ' + Math.abs(diffJp) + ' JP)') : (okMatch ? ' &#10003;' : '');
                parts.push((ti === 0 ? 'Ganjil' : 'Genap') + ': ' + (blkNow.effectiveCount || 0) + ' mgg &times; ' + jpwNow + ' JP = <strong>' + capJp + '</strong> | Terdistribusi <strong style="color:' + clr + '">' + info.distributedJp + '/' + info.totalAllocJp + ' JP</strong>' + capNote);
              });
              var pStat = root.querySelector('#bf_promes_stat');
              if (pStat && parts.length) pStat.innerHTML = parts.join(' &nbsp;•&nbsp; ');
            }
          }

          function renderJpPanel() {
            if (!jpPanel || !PPE) return;
            var jVal = (root.querySelector('#bf_jenis') || {}).value || draft.jenisDokumen;
            var mVal = (root.querySelector('#bf_mapel') || {}).value || draft.mapel || 'Bahasa Indonesia';
            var defJpw = resolveDocJpPerWeek(draft, mVal, PPE);
            if (jVal === 'Prota') {
              jpPanel.innerHTML =
                '<div style="margin-top:12px;padding:11px 12px;border-radius:12px;border:1.5px solid rgba(20,184,166,.45);background:rgba(20,184,166,.08);">' +
                '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">' +
                '<strong style="font-size:0.86rem;">&#9889; Pengaturan JP Otomatis Program Tahunan (Prota &rarr; Promes)</strong>' +
                '<span id="bf_prota_stat" style="font-size:0.78rem;"></span></div>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin-bottom:8px;">' +
                '<div><label style="font-size:11px;">JP/Minggu</label><input type="number" min="1" max="12" class="inp sm" id="pp_jpw" value="' + defJpw + '"></div>' +
                '<div><label style="font-size:11px;">Mgg Ganjil</label><input type="number" min="1" max="26" class="inp sm" id="pp_mg" value="18"></div>' +
                '<div><label style="font-size:11px;">Mgg Genap</label><input type="number" min="1" max="26" class="inp sm" id="pp_mn" value="18"></div>' +
                '<div><label style="font-size:11px;">Cadangan JP</label><input type="number" min="0" max="100" class="inp sm" id="pp_cad" value="0"></div>' +
                '<div><label style="font-size:11px;">Seragam JP</label><input type="number" min="1" max="24" class="inp sm" id="pp_uni" value="4"></div>' +
                '</div>' +
                '<div class="row-wrap" style="gap:6px;">' +
                '<button type="button" class="btn sm btn-p" id="pp_btn_even">Bagi Rata JP</button>' +
                '<button type="button" class="btn sm" id="pp_btn_uni">Isi Seragam</button>' +
                '<button type="button" class="btn sm" id="pp_btn_sum">Hitung TOTAL</button>' +
                '<button type="button" class="btn sm btn-sky" id="pp_btn_push_promes">Distribusi ke Promes &rarr;</button>' +
                '</div></div>';

              var btnEven = jpPanel.querySelector('#pp_btn_even');
              if (btnEven) btnEven.onclick = function () {
                tablesState.forEach(function (tbl) {
                  if (!PPE.isProtaTable(tbl)) return;
                  PPE.autoFillProtaJp(tbl, {
                    mode: 'even',
                    jpPerWeek: root.querySelector('#pp_jpw').value,
                    weeksGanjil: root.querySelector('#pp_mg').value,
                    weeksGenap: root.querySelector('#pp_mn').value,
                    reserveJp: root.querySelector('#pp_cad').value,
                    step: 2
                  });
                });
                tblHost.innerHTML = renderEditableTablesHtml(tablesState);
                syncTotalInputsInDom();
                ctx.toast('JP Prota berhasil dibagi rata otomatis & TOTAL dihitung ulang.', 'ok');
              };
              var btnUni = jpPanel.querySelector('#pp_btn_uni');
              if (btnUni) btnUni.onclick = function () {
                var uVal = root.querySelector('#pp_uni').value || 4;
                tablesState.forEach(function (tbl) {
                  if (!PPE.isProtaTable(tbl)) return;
                  PPE.autoFillProtaJp(tbl, { mode: 'uniform', uniformJp: uVal });
                });
                tblHost.innerHTML = renderEditableTablesHtml(tablesState);
                syncTotalInputsInDom();
                ctx.toast('Semua baris TP diisi seragam ' + uVal + ' JP & TOTAL diperbarui.', 'ok');
              };
              var btnSum = jpPanel.querySelector('#pp_btn_sum');
              if (btnSum) btnSum.onclick = function () {
                syncTotalInputsInDom();
                ctx.toast('TOTAL JP Prota dihitung ulang otomatis.', 'ok');
              };
              ['#pp_jpw', '#pp_mg', '#pp_mn', '#pp_cad'].forEach(function (sel) {
                var inpEl = jpPanel.querySelector(sel);
                if (inpEl) inpEl.addEventListener('input', function () {
                  if (sel === '#pp_jpw') {
                    var pv = PPE.parseJpNum(inpEl.value);
                    if (pv >= 1 && pv <= 12) {
                      draft.jpPerWeek = pv;
                      var cm = (root.querySelector('#bf_mapel') || {}).value || draft.mapel || 'Bahasa Indonesia';
                      saveMapelJpPref(cm, pv);
                      var bfJpP = root.querySelector('#bf_jp');
                      if (bfJpP) bfJpP.value = replaceAlokasiJpw(bfJpP.value, 0, pv);
                    }
                  }
                  syncTotalInputsInDom();
                });
              });
              var btnPush = jpPanel.querySelector('#pp_btn_push_promes');
              if (btnPush) btnPush.onclick = function () {
                var curMapel = (root.querySelector('#bf_mapel') || {}).value || 'Bahasa Indonesia';
                var curKelas = (root.querySelector('#bf_kelas') || {}).value || 'VII';
                var jpw = PPE.parseJpNum((root.querySelector('#pp_jpw') || {}).value) || PPE.getDefaultJpPerWeek(curMapel);
                var protaTbl = tablesState.find(function (t) { return PPE.isProtaTable(t); });
                if (!protaTbl) return ctx.toast('Tabel Prota tidak ditemukan pada dokumen ini.', 'err');
                var pInfo = PPE.recalcProtaTable(protaTbl);
                if (pInfo.totalJp <= 0) {
                  return ctx.toast('JP Prota masih 0. Klik "Bagi Rata JP" atau isi JP terlebih dahulu.', 'err');
                }
                var bfJpEl = root.querySelector('#bf_jp');
                if (bfJpEl) bfJpEl.value = pInfo.totalJp + ' JP (' + jpw + ' JP/minggu)';
                syncTotalInputsInDom();
                var existingPromes = findMatchingDoc('Promes', curMapel, curKelas);
                if (existingPromes && Array.isArray(existingPromes.blocks)) {
                  var cloned = cloneJson(existingPromes);
                  var usedMap = {};
                  var matchedTotal = 0;
                  var distParts = [];
                  var hasOverflow = false;
                  var tblIdx = 0;
                  cloned.blocks.forEach(function (blk) {
                    if (blk && blk.type === 'table' && PPE.isPromesTable(blk)) {
                      var resD = PPE.distributeProtaToPromesTable(blk, pInfo.entries, { jpPerWeek: jpw, usedMap: usedMap });
                      matchedTotal += resD.matched || 0;
                      if (resD.overflow) hasOverflow = true;
                      distParts.push((tblIdx === 0 ? 'Ganjil' : 'Genap') + ' ' + resD.distributedJp + ' JP');
                      tblIdx++;
                    }
                  });
                  cloned.jpPerWeek = jpw;
                  cloned.alokasiWaktu = pInfo.totalJp + ' JP (' + jpw + ' JP/minggu)';
                  var sr = saveDoc(scope, cloned);
                  if (!sr || !sr.ok) return ctx.toast((sr && sr.error) || 'Gagal menyimpan Promes.', 'err');
                  var statEl2 = root.querySelector('#bf_prota_stat');
                  if (statEl2) statEl2.innerHTML += ' · <strong style="color:#0284c7">&#10003; Terdistribusi ke Promes (' + escHtml(distParts.join(', ')) + ')</strong>';
                  ctx.toast('Sukses! ' + matchedTotal + ' TP (' + pInfo.totalJp + ' JP: ' + distParts.join(', ') + ') terdistribusi ke Promes ' + curMapel + ' Kelas ' + curKelas + (hasOverflow ? ' [cek overflow minggu]' : '') + '. Klik Simpan Dokumen untuk menyimpan Prota.', 'ok');
                } else {
                  var tempProta = Object.assign({}, draft, { mapel: curMapel, kelas: curKelas, blocks: [protaTbl] });
                  var newPromes = PPE.buildPromesDocFromProta(tempProta, { mapel: curMapel, kelas: curKelas, jpPerWeek: jpw });
                  newPromes.penyusunNama = boot.name || '';
                  newPromes.penyusunNip = boot.nip || '';
                  var savedPr = saveDoc(scope, newPromes);
                  if (!savedPr || !savedPr.ok) return ctx.toast((savedPr && savedPr.error) || 'Gagal membuat Promes baru.', 'err');
                  ctx.toast('Promes baru dibuat & ' + pInfo.totalJp + ' JP otomatis terdistribusi (' + savedPr.kodeDokumen + '). Klik Simpan Dokumen untuk menyimpan Prota.', 'ok');
                }
                redraw();
              };
              syncTotalInputsInDom();
            } else if (jVal === 'Promes') {
              var buildWeekChipsHtml = function () {
                if (typeof PPE.getPromesWeekMeta !== 'function') return '';
                var chunks = [];
                tablesState.forEach(function (tbl, ti) {
                  if (!PPE.isPromesTable(tbl)) return;
                  var meta = PPE.getPromesWeekMeta(tbl);
                  var byMo = {};
                  var moOrder = [];
                  meta.forEach(function (m) {
                    if (!byMo[m.month]) { byMo[m.month] = []; moOrder.push(m.month); }
                    byMo[m.month].push(m);
                  });
                  var semLbl = ti === 0 ? 'Ganjil (Jul–Des)' : 'Genap (Jan–Jun)';
                  var moHtml = moOrder.map(function (mn) {
                    var shortMo = mn.slice(0, 3);
                    var chips = byMo[mn].map(function (wk) {
                      var titleTxt = mn + ' Mgg ' + wk.weekNum + (wk.active ? ' (Aktif — klik untuk non-aktifkan)' : (' (Non-aktif: ' + wk.reason + ' — klik untuk aktifkan)'));
                      var txt = wk.active ? String(wk.weekNum) : (wk.reason && wk.reason !== 'NON-AKTIF' && wk.reason.length <= 4 ? wk.reason : '✕');
                      return '<button type="button" class="promes-wk-chip' + (wk.active ? '' : ' is-off') + '" data-pwt-ti="' + ti + '" data-pwt-wk="' + wk.index + '" title="' + escHtml(titleTxt) + '">' + escHtml(txt) + '</button>';
                    }).join('');
                    return '<span class="promes-wk-month"><strong>' + escHtml(shortMo) + '</strong>' + chips + '</span>';
                  }).join('');
                  chunks.push('<div style="margin-top:4px;"><div style="font-size:10.5px;font-weight:700;color:var(--mu);margin-bottom:2px;">' + semLbl + ' (hijau = efektif, merah = non-aktif / merah samar di cetak):</div><div class="promes-wk-chip-grid">' + moHtml + '</div></div>');
                });
                return chunks.join('');
              };

              var curKelasDoc = (root.querySelector('#bf_kelas') || {}).value || draft.kelas || 'VII';
              var masterInfo = (typeof PPE.readMasterWeeks === 'function') ? PPE.readMasterWeeks(curKelasDoc) : null;
              var canLockMaster = (global.SimStore && typeof global.SimStore.canManageMasterEffectiveWeeks === 'function')
                ? global.SimStore.canManageMasterEffectiveWeeks()
                : canResetDel;
              var masterStripHtml = (function () {
                if (!masterInfo) return '';
                var lk = Boolean(masterInfo.locked);
                var byTxt = masterInfo.updatedBy ? ('oleh ' + masterInfo.updatedBy) : 'Default Sekolah';
                var dtTxt = masterInfo.updatedAt ? String(masterInfo.updatedAt).slice(0, 10) : '';
                var scTxt = masterInfo.isGradeOverride ? ('Override Kelas ' + masterInfo.scopeGrade) : 'Master Sekolah';
                return '<div class="promes-master-strip">' +
                  '<div class="promes-master-info">' +
                    '<span class="promes-master-pill ' + (lk ? 'is-locked' : 'is-open') + '">' + (lk ? '🔒 Master Terkunci' : '✓ ' + escHtml(scTxt)) + '</span>' +
                    '<span>v' + escHtml(masterInfo.version || 1) + ' • ' + escHtml(byTxt) + (dtTxt ? (' • ' + escHtml(dtTxt)) : '') + ' • Ganjil <strong>' + escHtml((masterInfo.ganjil && masterInfo.ganjil.effectiveCount) || 30) + ' mgg</strong> / Genap <strong>' + escHtml((masterInfo.genap && masterInfo.genap.effectiveCount) || 30) + ' mgg</strong></span>' +
                  '</div>' +
                  '<div class="row-wrap" style="gap:5px;">' +
                    '<select class="inp sm" id="pm_master_scope" style="width:auto;min-height:28px;font-size:11px;padding:2px 6px;" title="Tentukan cakupan penerapan Master Minggu Efektif">' +
                      '<option value="ALL">Semua Tingkat (VII–IX)</option>' +
                      '<option value="VII">Khusus Kelas VII</option>' +
                      '<option value="VIII">Khusus Kelas VIII</option>' +
                      '<option value="IX">Khusus Kelas IX</option>' +
                    '</select>' +
                    '<button type="button" class="btn sm btn-p" id="pm_btn_apply_master" title="Simpan &amp; sebarkan pengaturan minggu ini ke seluruh Promes, Prota/Promes Otomatis, Kalkulator Minggu Efektif &amp; Rekap Jurnal">Terapkan ke Sekolah</button>' +
                    '<button type="button" class="btn sm" id="pm_btn_pull_master" title="Tarik minggu efektif terbaru dari Master Sekolah ke tabel Promes ini">Tarik Master</button>' +
                    (canLockMaster ? '<button type="button" class="btn sm" id="pm_btn_lock_master" title="Kunci / buka kunci agar guru tidak menimpa Master tanpa izin">' + (lk ? 'Buka Kunci' : 'Kunci Master') + '</button>' : '') +
                    (global.SimStore && typeof global.SimStore.undoMasterEffectiveWeeks === 'function' ? '<button type="button" class="btn sm" id="pm_btn_undo_master" title="Urungkan perubahan Master Minggu Efektif terakhir">Urungkan</button>' : '') +
                  '</div>' +
                '</div>';
              })();

              jpPanel.innerHTML =
                '<div style="margin-top:12px;padding:11px 12px;border-radius:12px;border:1.5px solid rgba(56,189,248,.45);background:rgba(56,189,248,.08);">' +
                '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">' +
                '<strong style="font-size:0.86rem;">&#9889; Pengaturan Minggu Efektif &amp; Distribusi JP Otomatis (Promes)</strong>' +
                '<span id="bf_promes_stat" style="font-size:0.75rem;"></span></div>' +
                masterStripHtml +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px;margin-bottom:8px;">' +
                '<div><label style="font-size:11px;">JP/Minggu</label><input type="number" min="1" max="12" class="inp sm" id="pm_jpw" value="' + defJpw + '"></div>' +
                '<div><label style="font-size:11px;">Label Saat Non-Aktif</label><select class="inp sm" id="pm_inactive_lbl"><option value="">Kosong (Merah Samar)</option><option value="L">L (Libur)</option><option value="Libur Semester 1">Libur Semester 1</option><option value="Libur Semester 2">Libur Semester 2</option><option value="Libur Hari Raya">Libur Hari Raya</option><option value="MPLS">MPLS</option><option value="STS">STS / UTS</option><option value="SAS">SAS / UAS</option><option value="ASAT">ASAT / PAT</option><option value="RPT">RPT / Classmeeting</option></select></div>' +
                '<div><label style="font-size:11px;">Blokir Ganjil (mgg)</label><input type="text" class="inp sm" id="pm_blk1" placeholder="mis. 1,2,13,25"></div>' +
                '<div><label style="font-size:11px;">Blokir Genap (mgg)</label><input type="text" class="inp sm" id="pm_blk2" placeholder="mis. 12,13,24,25"></div>' +
                '</div>' +
                '<div id="pm_week_toggles">' + buildWeekChipsHtml() + '</div>' +
                '<div class="row-wrap" style="gap:6px;margin-top:6px;">' +
                '<button type="button" class="btn sm btn-sky" id="pm_btn_pull">&larr; Tarik &amp; Distribusi dari Prota</button>' +
                '<button type="button" class="btn sm btn-p" id="pm_btn_redist">Distribusi Ulang Minggu</button>' +
                '<button type="button" class="btn sm btn-sky" id="pm_btn_kaldik_jatim" title="Isi otomatis minggu efektif &amp; libur resmi sesuai Kaldik Provinsi Jawa Timur TP 2026/2027 + SKB 3 Menteri">Kaldik Jatim 2026/2027</button>' +
                '<button type="button" class="btn sm" id="pm_btn_preset_jul">Preset Jul 1–2 Libur</button>' +
                '<button type="button" class="btn sm" id="pm_btn_sync_cal">Sinkron Kalender Sekolah</button>' +
                '<button type="button" class="btn sm" id="pm_btn_sum">Hitung Jumlah Jam</button>' +
                '</div></div>';

              var wkHost = jpPanel.querySelector('#pm_week_toggles');
              var btnApplyMaster = jpPanel.querySelector('#pm_btn_apply_master');
              if (btnApplyMaster) btnApplyMaster.onclick = function () {
                var targetScope = (jpPanel.querySelector('#pm_master_scope') || {}).value || 'ALL';
                var gMap = {}, nMap = {};
                var pmIdx = 0;
                tablesState.forEach(function (tbl) {
                  if (!PPE.isPromesTable(tbl)) return;
                  var det = PPE.detectPromesBlockedWeeks(tbl);
                  var dst = pmIdx === 0 ? gMap : nMap;
                  (det.blockedList || []).forEach(function (wk) {
                    dst[String(wk)] = (det.reasons && det.reasons[wk]) || 'L';
                  });
                  pmIdx++;
                });
                var gEff = Math.max(0, 30 - Object.keys(gMap).length);
                var nEff = Math.max(0, 30 - Object.keys(nMap).length);
                var scopeLabel = targetScope === 'ALL' ? 'SELURUH TINGKAT (VII, VIII & IX)' : ('Khusus Kelas ' + targetScope);
                var doApply = function () {
                  var jpwNow2 = PPE.parseJpNum((root.querySelector('#pm_jpw') || {}).value) || defJpw;
                  draft.jpPerWeek = jpwNow2;
                  saveMapelJpPref((root.querySelector('#bf_mapel') || {}).value || draft.mapel, jpwNow2);
                  var activeMapelLow = String((root.querySelector('#bf_mapel') || {}).value || draft.mapel || '').trim().toLowerCase();
                  var resM = typeof PPE.saveMasterWeeksBridge === 'function'
                    ? PPE.saveMasterWeeksBridge({ ganjilBlocked: gMap, genapBlocked: nMap, jpPerWeek: jpwNow2 }, { scopeGrade: targetScope, actor: boot.name || (global.SimStore && global.SimStore.roleDisplayLabel ? global.SimStore.roleDisplayLabel() : 'Guru') })
                    : { ok: false };
                  if (!resM || !resM.ok) {
                    ctx.toast((resM && resM.error) || 'Master sedang terkunci — disimpan lokal saja di dokumen ini.', 'err');
                    return;
                  }
                  // Cascade update across all existing custom/saved Promes documents matching targetScope
                  var updatedDocs = 0;
                  var allPromes = queryDocuments(scope, { jenis: 'Promes' });
                  (allPromes.items || allPromes || []).forEach(function (pDoc) {
                    if (!pDoc || !pDoc.kodeDokumen || pDoc.kodeDokumen === draft.kodeDokumen) return;
                    if (targetScope !== 'ALL' && String(pDoc.kelas || '').toUpperCase() !== targetScope) return;
                    if (isOfficialLockActive() && isDocOfficial(pDoc)) return;
                    var clonedP = cloneJson(pDoc);
                    var isSameMapel = String(clonedP.mapel || '').trim().toLowerCase() === activeMapelLow;
                    var docJpw = isSameMapel ? jpwNow2 : resolveDocJpPerWeek(clonedP, clonedP.mapel || 'Bahasa Indonesia', PPE);
                    if (isSameMapel) {
                      clonedP.jpPerWeek = jpwNow2;
                      clonedP.alokasiWaktu = replaceAlokasiJpw(clonedP.alokasiWaktu, 0, jpwNow2);
                    }
                    var tiC = 0;
                    var changed = false;
                    (clonedP.blocks || []).forEach(function (b) {
                      if (b && b.type === 'table' && PPE.isPromesTable(b)) {
                        PPE.applyMasterWeeksToPromesTable(b, tiC === 0 ? gMap : nMap);
                        PPE.distributeProtaToPromesTable(b, null, { jpPerWeek: docJpw });
                        tiC++; changed = true;
                      }
                    });
                    if (changed) {
                      var sRes = saveDoc(scope, clonedP);
                      if (sRes && sRes.ok) updatedDocs++;
                    }
                  });
                  ctx.toast('Master Minggu Efektif diperbarui (' + scopeLabel + ': Ganjil ' + gEff + ' mgg, Genap ' + nEff + ' mgg). ' + updatedDocs + ' dokumen Promes & Kalkulator otomatis tersinkron!', 'ok');
                  renderJpPanel();
                  redraw();
                };
                if (typeof ctx.confirmBox === 'function') {
                  ctx.confirmBox(
                    'Terapkan pengaturan minggu efektif ini ke <strong>' + escHtml(scopeLabel) + '</strong>?<br>' +
                    '<small>Ganjil: <strong>' + gEff + ' mgg efektif</strong> • Genap: <strong>' + nEff + ' mgg efektif</strong>.<br>' +
                    'Otomatis berimbas ke semua Promes, Kalkulator Minggu Efektif, Generator Prota/Promes, &amp; Rekap Jurnal.</small>',
                    doApply,
                    'Ya, Terapkan ke Sekolah'
                  );
                } else { doApply(); }
              };

              var btnPullMaster = jpPanel.querySelector('#pm_btn_pull_master');
              if (btnPullMaster) btnPullMaster.onclick = function () {
                var kNow = (root.querySelector('#bf_kelas') || {}).value || draft.kelas || 'VII';
                var mNow = typeof PPE.readMasterWeeks === 'function' ? PPE.readMasterWeeks(kNow) : null;
                if (!mNow) return ctx.toast('Belum ada Master Minggu Efektif tersimpan.', 'info');
                var pmI = 0;
                tablesState.forEach(function (tbl) {
                  if (!PPE.isPromesTable(tbl)) return;
                  var bMap = pmI === 0 ? (mNow.ganjil && mNow.ganjil.blocked) : (mNow.genap && mNow.genap.blocked);
                  if (typeof PPE.applyMasterWeeksToPromesTable === 'function') {
                    PPE.applyMasterWeeksToPromesTable(tbl, bMap || {});
                  }
                  pmI++;
                });
                refreshPromesAll();
                ctx.toast('Promes berhasil disinkronkan dari Master Sekolah (v' + (mNow.version || 1) + ')!', 'ok');
              };

              var btnLockMaster = jpPanel.querySelector('#pm_btn_lock_master');
              if (btnLockMaster && global.SimStore && typeof global.SimStore.setMasterEffectiveWeeksLock === 'function') {
                btnLockMaster.onclick = function () {
                  var curM = global.SimStore.getMasterEffectiveWeeks();
                  var lr = global.SimStore.setMasterEffectiveWeeksLock(!curM.locked);
                  if (lr && lr.ok) {
                    ctx.toast(lr.master.locked ? 'Master Minggu Efektif DIKUNCI — guru hanya dapat mengubah lokal.' : 'Kunci Master Minggu Efektif DIBUKA.', 'ok');
                    renderJpPanel();
                  } else {
                    ctx.toast((lr && lr.error) || 'Akses ditolak.', 'err');
                  }
                };
              }

              var btnUndoMaster = jpPanel.querySelector('#pm_btn_undo_master');
              if (btnUndoMaster && global.SimStore && typeof global.SimStore.undoMasterEffectiveWeeks === 'function') {
                btnUndoMaster.onclick = function () {
                  var ur = global.SimStore.undoMasterEffectiveWeeks();
                  if (ur && ur.ok) {
                    ctx.toast('Perubahan Master Minggu Efektif terakhir berhasil diurungkan (v' + ur.master.version + ').', 'ok');
                    renderJpPanel();
                  } else {
                    ctx.toast((ur && ur.error) || 'Tidak ada riwayat untuk diurungkan.', 'info');
                  }
                };
              }
              var refreshPromesAll = function () {
                var jpw = PPE.parseJpNum((root.querySelector('#pm_jpw') || {}).value) || defJpw;
                var blk1 = parseWeekIdxList((root.querySelector('#pm_blk1') || {}).value);
                var blk2 = parseWeekIdxList((root.querySelector('#pm_blk2') || {}).value);
                var warnings = [];
                tablesState.forEach(function (tbl, ti) {
                  if (!PPE.isPromesTable(tbl)) return;
                  var rd = PPE.distributeProtaToPromesTable(tbl, null, {
                    jpPerWeek: jpw,
                    blockedWeeks: ti === 0 ? blk1 : blk2
                  });
                  if (rd && rd.shortfallJp > 0) warnings.push((ti === 0 ? 'Ganjil' : 'Genap') + ' kurang ' + rd.shortfallJp + ' JP');
                });
                if (wkHost) wkHost.innerHTML = buildWeekChipsHtml();
                tblHost.innerHTML = renderEditableTablesHtml(tablesState);
                syncTotalInputsInDom();
                if (warnings.length) ctx.toast('Perhatian kapasitas: ' + warnings.join(', ') + '. Aktifkan minggu tambahan.', 'err');
              };

              if (wkHost) {
                wkHost.addEventListener('click', function (ev) {
                  var chip = ev.target.closest('.promes-wk-chip');
                  if (!chip) return;
                  var ti = parseInt(chip.getAttribute('data-pwt-ti'), 10);
                  var wk = parseInt(chip.getAttribute('data-pwt-wk'), 10);
                  var tbl = tablesState[ti];
                  if (!tbl || typeof PPE.setPromesWeekActive !== 'function') return;
                  var turnOn = chip.classList.contains('is-off');
                  var lbl = ((root.querySelector('#pm_inactive_lbl') || {}).value || '').trim();
                  PPE.setPromesWeekActive(tbl, wk, turnOn, lbl);
                  refreshPromesAll();
                });
              }

              var btnKaldik = jpPanel.querySelector('#pm_btn_kaldik_jatim');
              if (btnKaldik) btnKaldik.onclick = function () {
                var applyPreset = function () {
                  var yr = (global.SimStore && global.SimStore.getState && global.SimStore.getState().school && global.SimStore.getState().school.academicYear) || '2026/2027';
                  var pLoad = typeof PPE.loadKaldikJatimManifest === 'function' ? PPE.loadKaldikJatimManifest(yr) : Promise.resolve(PPE.getKaldikJatimPreset(yr));
                  pLoad.then(function (preset) {
                    var pmI = 0;
                    tablesState.forEach(function (tbl) {
                      if (!PPE.isPromesTable(tbl)) return;
                      var bMap = pmI === 0 ? (preset.ganjil && preset.ganjil.blocked) : (preset.genap && preset.genap.blocked);
                      if (typeof PPE.applyMasterWeeksToPromesTable === 'function') PPE.applyMasterWeeksToPromesTable(tbl, bMap || {});
                      pmI++;
                    });
                    refreshPromesAll();
                    if (global.SimStore && typeof global.SimStore.applyKaldikJatimPreset === 'function') {
                      var resK = global.SimStore.applyKaldikJatimPreset(preset.academicYear, { includeAgendas: true });
                      if (resK && resK.ok) {
                        ctx.toast('Kaldik Jatim ' + preset.academicYear + ' diterapkan! Ganjil ' + resK.master.ganjil.effectiveCount + ' mgg / Genap ' + resK.master.genap.effectiveCount + ' mgg + ' + resK.addedAgendas + ' agenda libur masuk Kalender.', 'ok');
                        renderJpPanel();
                        return;
                      }
                    }
                    ctx.toast('Kaldik Jatim ' + preset.academicYear + ' diterapkan ke Promes ini (Ganjil ' + (preset.ganjil.effectiveCount) + ' mgg / Genap ' + (preset.genap.effectiveCount) + ' mgg).', 'ok');
                  });
                };
                if (typeof ctx.confirmBox === 'function') {
                  ctx.confirmBox(
                    'Terapkan <strong>Preset Kalender Pendidikan Jawa Timur TP 2026/2027</strong>?<br>' +
                    '<small>Ganjil: <strong>23 mgg efektif</strong> (Jul 1–2 L, Jul 3 MPLS, Okt 1 STS, Des 3 SAS, Des 4–5 L) • ' +
                    'Genap: <strong>25 mgg efektif</strong> (Jan 1 L, Mar 2 Nyepi/Idulfitri, Jun 3 ASAT, Jun 4–5 L).<br>' +
                    'Sekaligus mengisi <strong>25 tanggal resmi</strong> ke Kalender Akademik &amp; otomatis dilewati Absensi Gerbang Pagi.</small>',
                    applyPreset,
                    'Ya, Terapkan Kaldik Jatim'
                  );
                } else { applyPreset(); }
              };

              var btnPresetJul = jpPanel.querySelector('#pm_btn_preset_jul');
              if (btnPresetJul) btnPresetJul.onclick = function () {
                var pm0 = tablesState.find(function (t) { return PPE.isPromesTable(t); });
                if (!pm0 || typeof PPE.setPromesWeekActive !== 'function') return;
                PPE.setPromesWeekActive(pm0, 0, false, '');
                PPE.setPromesWeekActive(pm0, 1, false, '');
                refreshPromesAll();
                ctx.toast('Juli minggu ke-1 & ke-2 ditandai non-aktif (merah samar) — JP otomatis bergeser ke minggu ke-3!', 'ok');
              };

              var btnSyncCal = jpPanel.querySelector('#pm_btn_sync_cal');
              if (btnSyncCal) btnSyncCal.onclick = function () {
                var agendas = (global.SimStore && typeof global.SimStore.getState === 'function' && global.SimStore.getState().agendas) || [];
                if (typeof PPE.extractCalendarBlockedWeeks !== 'function') return;
                var hitCnt = 0;
                tablesState.forEach(function (tbl, ti) {
                  if (!PPE.isPromesTable(tbl)) return;
                  var map = PPE.extractCalendarBlockedWeeks(agendas, ti === 1);
                  Object.keys(map).forEach(function (wkStr) {
                    PPE.setPromesWeekActive(tbl, parseInt(wkStr, 10), false, map[wkStr]);
                    hitCnt++;
                  });
                });
                refreshPromesAll();
                ctx.toast(hitCnt > 0 ? ('Sinkron kalender selesai: ' + hitCnt + ' minggu libur/STS/SAS diterapkan & JP digeser otomatis!') : 'Tidak ada agenda libur/STS/SAS di Kalender Sekolah.', hitCnt > 0 ? 'ok' : 'info');
              };

              var btnPull = jpPanel.querySelector('#pm_btn_pull');
              if (btnPull) btnPull.onclick = function () {
                var curMapel = (root.querySelector('#bf_mapel') || {}).value || 'Bahasa Indonesia';
                var curKelas = (root.querySelector('#bf_kelas') || {}).value || 'VII';
                var protaDoc = findMatchingDoc('Prota', curMapel, curKelas);
                if (!protaDoc) return ctx.toast('Prota ' + curMapel + ' Kelas ' + curKelas + ' belum ditemukan.', 'err');
                var pTbl = (protaDoc.blocks || []).find(function (b) { return b && b.type === 'table' && PPE.isProtaTable(b); });
                if (!pTbl) return ctx.toast('Tabel Prota tidak ditemukan.', 'err');
                var pInfo = PPE.analyzeProtaTable(pTbl);
                var jpw = PPE.parseJpNum((root.querySelector('#pm_jpw') || {}).value) || PPE.getDefaultJpPerWeek(curMapel);
                var blk1 = parseWeekIdxList((root.querySelector('#pm_blk1') || {}).value);
                var blk2 = parseWeekIdxList((root.querySelector('#pm_blk2') || {}).value);
                var usedMap = {};
                var totalMatched = 0;
                tablesState.forEach(function (tbl, ti) {
                  if (!PPE.isPromesTable(tbl)) return;
                  var rD = PPE.distributeProtaToPromesTable(tbl, pInfo.entries, {
                    jpPerWeek: jpw,
                    blockedWeeks: ti === 0 ? blk1 : blk2,
                    usedMap: usedMap
                  });
                  totalMatched += rD.matched || 0;
                });
                if (wkHost) wkHost.innerHTML = buildWeekChipsHtml();
                tblHost.innerHTML = renderEditableTablesHtml(tablesState);
                syncTotalInputsInDom();
                ctx.toast('Tarik dari Prota selesai: ' + totalMatched + ' TP terdistribusi mengikuti minggu efektif!', 'ok');
              };
              var btnRedist = jpPanel.querySelector('#pm_btn_redist');
              if (btnRedist) btnRedist.onclick = function () {
                refreshPromesAll();
                ctx.toast('Alokasi JP berhasil digeser mengikuti minggu efektif aktif.', 'ok');
              };
              var btnPSum = jpPanel.querySelector('#pm_btn_sum');
              if (btnPSum) btnPSum.onclick = function () {
                syncTotalInputsInDom();
                ctx.toast('Jumlah jam per minggu & total semester dihitung ulang.', 'ok');
              };
              var jpwInp = jpPanel.querySelector('#pm_jpw');
              if (jpwInp) {
                var onJpwEdit = function () {
                  var v = PPE.parseJpNum(jpwInp.value);
                  if (v >= 1 && v <= 12) {
                    draft.jpPerWeek = v;
                    var curM = (root.querySelector('#bf_mapel') || {}).value || draft.mapel || 'Bahasa Indonesia';
                    saveMapelJpPref(curM, v);
                    var bfJpEl2 = root.querySelector('#bf_jp');
                    if (bfJpEl2) bfJpEl2.value = replaceAlokasiJpw(bfJpEl2.value, 0, v);
                  }
                  syncTotalInputsInDom();
                };
                jpwInp.addEventListener('input', onJpwEdit);
                jpwInp.addEventListener('change', onJpwEdit);
              }
              syncTotalInputsInDom();
            } else {
              jpPanel.innerHTML = '';
            }
          }

          renderJpPanel();
          var selJenisEl = root.querySelector('#bf_jenis');
          if (selJenisEl) selJenisEl.addEventListener('change', renderJpPanel);
          var selMapelEl = root.querySelector('#bf_mapel');
          if (selMapelEl) selMapelEl.addEventListener('change', renderJpPanel);

          tblHost.addEventListener('input', function (ev) {
            var inp = ev.target.closest('.bindl-cell-inp');
            if (!inp) return;
            var ti = parseInt(inp.getAttribute('data-ti'), 10);
            var ri = parseInt(inp.getAttribute('data-ri'), 10);
            var ci = parseInt(inp.getAttribute('data-ci'), 10);
            if (inp.getAttribute('data-promes-locked') === '1' && PPE && typeof PPE.isPureNumericJp === 'function' && PPE.isPureNumericJp(inp.value)) {
              inp.value = '';
              ctx.toast('Kolom merah non-aktif terkunci dari angka JP. Isi teks keterangan (mis. Libur Semester 1) atau aktifkan minggu terlebih dahulu.', 'err');
              if (tablesState[ti] && tablesState[ti].rows && tablesState[ti].rows[ri]) {
                tablesState[ti].rows[ri][ci] = updateCellValuePreservingMeta(tablesState[ti].rows[ri][ci], '');
                syncTotalInputsInDom();
              }
              return;
            }
            if (tablesState[ti] && tablesState[ti].rows && tablesState[ti].rows[ri]) {
              tablesState[ti].rows[ri][ci] = updateCellValuePreservingMeta(tablesState[ti].rows[ri][ci], inp.value);
              syncTotalInputsInDom();
            }
          });

          tblHost.addEventListener('click', function (ev) {
            var btn = ev.target.closest('[data-tact]');
            if (!btn) return;
            var act = btn.getAttribute('data-tact');
            if (act === 'save-doc') {
              var okBtnTop = root.querySelector('[data-ok], #mok, .mfoot .btn-p');
              if (okBtnTop && typeof okBtnTop.click === 'function') okBtnTop.click();
              return;
            }
            if (act === 'close-doc') {
              if (handle && typeof handle.close === 'function') { handle.close(); return; }
              var clBtnTop = root.querySelector('[data-close], #mcancel, #mclose');
              if (clBtnTop && typeof clBtnTop.click === 'function') clBtnTop.click();
              return;
            }
            if (act === 'add-table') {
              tablesState.push({
                type: 'table',
                cols: 3,
                rows: [
                  [{ t: 'Komponen', h: true }, { t: 'Uraian', h: true }, { t: 'Keterangan', h: true }],
                  ['', '', '']
                ]
              });
              tblHost.innerHTML = renderEditableTablesHtml(tablesState);
              return;
            }
            var ti = parseInt(btn.getAttribute('data-ti'), 10);
            if (act === 'add-row' && tablesState[ti] && tablesState[ti].rows) {
              var rows = tablesState[ti].rows;
              var colCount = tablesState[ti].cols || (rows[0] ? rows[0].length : 3);
              var newRow = [];
              for (var c = 0; c < colCount; c++) newRow.push('');
              rows.push(newRow);
              tblHost.innerHTML = renderEditableTablesHtml(tablesState);
              return;
            }
            if (act === 'del-row' && tablesState[ti] && tablesState[ti].rows) {
              var ri = parseInt(btn.getAttribute('data-ri'), 10);
              if (tablesState[ti].rows.length <= 1) {
                ctx.toast('Minimal sisakan 1 baris tabel.', 'err');
                return;
              }
              var doDelRow = function () {
                tablesState[ti].rows.splice(ri, 1);
                tblHost.innerHTML = renderEditableTablesHtml(tablesState);
              };
              if (ctx && typeof ctx.confirmBox === 'function') {
                ctx.confirmBox('Pastikan Anda yakin ingin menghapus <strong>baris #' + (ri + 1) + '</strong> dari Tabel #' + (ti + 1) + '?', doDelRow, 'Ya, Hapus Baris');
              } else {
                doDelRow();
              }
            }
          });
          hydrate(root);
        },
        onOk: function (handle) {
          var root = (handle && (handle.el || handle)) || document;
          var judul = ((root.querySelector('#bf_judul') || {}).value || '').trim();
          if (!judul) {
            ctx.toast('Judul dokumen wajib diisi.', 'err');
            return false;
          }
          var nextText = ((root.querySelector('#bf_text') || {}).value || '');
          var nextBlocks = [];

          if (isEdit && nextText.trim() === initialText.trim() && Array.isArray(draft.blocks) && draft.blocks.length) {
            // Preserve original interleaved sequence & block formatting, substituting updated table rows
            var tPtr = 0;
            for (var bIdx = 0; bIdx < draft.blocks.length; bIdx++) {
              var blk = draft.blocks[bIdx];
              if (blk && blk.type === 'table') {
                if (tPtr < tablesState.length) nextBlocks.push(tablesState[tPtr++]);
              } else {
                nextBlocks.push(blk);
              }
            }
            while (tPtr < tablesState.length) nextBlocks.push(tablesState[tPtr++]);
          } else {
            nextBlocks = parseTextToBlocks(nextText);
            for (var ti2 = 0; ti2 < tablesState.length; ti2++) nextBlocks.push(tablesState[ti2]);
          }

          var liveJpwEl = root.querySelector('#pm_jpw') || root.querySelector('#pp_jpw');
          var savedJpw = (liveJpwEl && PPE) ? PPE.parseJpNum(liveJpwEl.value) : (Number(draft.jpPerWeek) || 0);
          var mapelSaved = (root.querySelector('#bf_mapel') || {}).value || 'Bahasa Indonesia';
          if (savedJpw >= 1 && savedJpw <= 12) saveMapelJpPref(mapelSaved, savedJpw);
          var rawAlok = ((root.querySelector('#bf_jp') || {}).value || '').trim() || '12 JP';
          var finalAlok = (savedJpw >= 1 && savedJpw <= 12 && (root.querySelector('#pm_jpw') || root.querySelector('#pp_jpw')))
            ? replaceAlokasiJpw(rawAlok, 0, savedJpw)
            : rawAlok;
          var payload = {
            kodeDokumen: isEdit ? draft.kodeDokumen : '',
            mapel: mapelSaved,
            judul: judul,
            kelas: (root.querySelector('#bf_kelas') || {}).value || 'VII',
            jenisDokumen: (root.querySelector('#bf_jenis') || {}).value || 'Modul Ajar',
            bab: ((root.querySelector('#bf_bab') || {}).value || '').trim() || 'Bab Baru',
            semester: ((root.querySelector('#bf_sem') || {}).value || '').trim() || 'I (Ganjil)',
            alokasiWaktu: finalAlok,
            jpPerWeek: (savedJpw >= 1 && savedJpw <= 12) ? savedJpw : undefined,
            ringkasan: ((root.querySelector('#bf_ring') || {}).value || '').trim() || judul,
            penyusunNama: boot.name || draft.penyusunNama || '',
            penyusunNip: boot.nip || draft.penyusunNip || '',
            blocks: nextBlocks
          };

          var commitSavePayload = function (finalPayload) {
            var res = saveDoc(scope, finalPayload);
            if (!res.ok) {
              ctx.toast(res.error || 'Gagal menyimpan dokumen.', 'err');
              return false;
            }
            ctx.toast((finalPayload.kodeDokumen ? 'Dokumen diperbarui: ' : 'Modul baru ditambahkan: ') + res.kodeDokumen, 'ok');
            redraw();
          };
          if (!isEdit) {
            var existingSame = findExistingSlotDocs(scope, payload);
            if (existingSame.length) {
              var topMatch = existingSame[0];
              var canReplaceTop = canEditPerangkat(ctx, topMatch);
              ctx.modal({
                title: 'Dokumen Sejenis Sudah Ada (Cegah Dobel)',
                okText: canReplaceTop ? 'Perbarui yang Ada (' + topMatch.kodeDokumen + ')' : 'Simpan Versi Baru',
                cancelText: 'Batal',
                body: '<p class="hint" style="margin-top:0">Sudah ada <strong>' + existingSame.length + ' dokumen</strong> untuk <strong>' + escHtml(payload.mapel) + ' • Kelas ' + escHtml(payload.kelas) + ' • ' + escHtml(payload.jenisDokumen) + '</strong>:</p>' +
                  '<div class="card" style="padding:10px;font-size:.82rem;"><strong>' + escHtml(topMatch.judul) + '</strong><br><span class="hint">' + escHtml(topMatch.kodeDokumen) + ' &bull; ' + escHtml(topMatch._status === 'custom' ? 'Kustom' : (topMatch._status === 'edited' ? 'Disunting' : 'Resmi')) + '</span></div>' +
                  (canReplaceTop ? '<label style="display:flex;align-items:center;gap:6px;margin-top:10px;font-size:.82rem;cursor:pointer;"><input type="checkbox" id="dup_save_as_new" /> Simpan sebagai versi baru (jangan perbarui ' + escHtml(topMatch.kodeDokumen) + ')</label>' : '<p class="hint">Dokumen lama terkunci resmi; menyimpan akan membuat versi baru (versi lama tetap aman).</p>'),
                onOk: function (hh) {
                  var b = (hh && (hh.el || hh)) || document;
                  var asNew = !canReplaceTop || Boolean((b.querySelector('#dup_save_as_new') || {}).checked);
                  commitSavePayload(asNew ? payload : Object.assign({}, payload, { kodeDokumen: topMatch.kodeDokumen }));
                }
              });
              return;
            }
          }
          return commitSavePayload(payload);
        }
      });
    }

    var searchTimer = null;
    qInp.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.search = qInp.value;
        state.page = 1;
        redraw();
      }, 150);
    });
    if (mapelSel) {
      mapelSel.addEventListener('change', function () {
        state.mapel = mapelSel.value;
        state.page = 1;
        redraw();
      });
    }
    if (mapelPills) {
      mapelPills.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-bmapel]');
        if (!b) return;
        state.mapel = b.getAttribute('data-bmapel') || 'ALL';
        state.page = 1;
        redraw();
      });
    }
    clsSel.addEventListener('change', function () {
      state.kelas = clsSel.value;
      state.page = 1;
      redraw();
    });
    kindSel.addEventListener('change', function () {
      state.jenis = kindSel.value;
      state.page = 1;
      redraw();
    });

    gridEl.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-bact]');
      if (!btn) return;
      var act = btn.getAttribute('data-bact');
      var kode = btn.getAttribute('data-kode');
      var doc = getDocByCode(scope, kode);
      if (!doc) return ctx.toast('Dokumen tidak ditemukan.', 'err');

      if (act === 'preview') {
        openPreviewModal(doc);
      } else if (act === 'word') {
        btn.disabled = true;
        exportDocumentToWord(doc, ctx).then(function () {
          btn.disabled = false;
          ctx.toast('Dokumen Word (.doc) berhasil diunduh.', 'ok');
        }, function (err) {
          btn.disabled = false;
          ctx.toast((err && err.message) || 'Gagal mengekspor Word.', 'err');
        });
      } else if (act === 'edit') {
        if (!canEditPerangkat(ctx, doc)) {
          return ctx.toast('Akses dibatasi: Dokumen resmi terkunci atau Admin menonaktifkan izin edit untuk peran Anda.', 'err');
        }
        openEditModal(doc);
      } else if (act === 'del') {
        if (!canDeletePerangkat(ctx, doc)) {
          return ctx.toast('Akses dibatasi: Dokumen ini terkunci / bukan milik Anda atau Admin menonaktifkan izin hapus.', 'err');
        }
        var docSnapshot = Object.assign({}, doc);
        var actor = getActiveTeacherIdentity(ctx);
        ctx.confirmBox('<strong>PERINGATAN:</strong> Pastikan Anda yakin ingin menghapus perangkat <strong>' + escHtml(doc.judul) + '</strong> (' + escHtml(doc.kodeDokumen) + ')?<br><small>Dokumen akan dipindahkan ke <strong>Kotak Sampah (30 hari)</strong> dan tercatat di Audit Log.</small>', function () {
          deleteDoc(scope, docSnapshot.kodeDokumen, { snapshot: docSnapshot, ctx: ctx });
          logDocAudit('Hapus Perangkat Ajar', docSnapshot.kodeDokumen + ' • ' + docSnapshot.judul + ' (oleh ' + (actor.name || actor.role) + (actor.nip ? ' / ' + actor.nip : '') + ')');
          redraw();
          if (global.SimUI && typeof global.SimUI.toastUndo === 'function') {
            global.SimUI.toastUndo('Perangkat Dipindah ke Sampah', docSnapshot.judul + ' (' + docSnapshot.kodeDokumen + ')', function () {
              restoreDoc(scope, docSnapshot, null);
              logDocAudit('Pulihkan Perangkat Ajar', docSnapshot.kodeDokumen + ' • ' + docSnapshot.judul + ' (Undo)');
              ctx.toast('Perangkat dipulihkan kembali.', 'ok');
              redraw();
            }, 10000);
          } else {
            ctx.toast('Perangkat dipindahkan ke Kotak Sampah (30 hari).', 'ok');
          }
        }, 'Ya, Hapus');
      }
    });

    pagerEl.addEventListener('click', function (ev) {
      var prev = ev.target.closest('#bindl_prev');
      var next = ev.target.closest('#bindl_next');
      if (prev && state.page > 1) {
        state.page--;
        redraw();
      } else if (next) {
        state.page++;
        redraw();
      }
    });

    var avInp = container.querySelector('#bindl_av_inp');
    var avBadge = container.querySelector('#bindl_av_badge');
    var monoGuru = container.querySelector('#bindl_mono_guru');
    if (avInp && avBadge) {
      avInp.addEventListener('input', function () {
        avBadge.textContent = computeInitials(avInp.value);
        if (monoGuru) monoGuru.textContent = avInp.value.trim() || '-';
      });
    }

    var idBtn = container.querySelector('#bindl_id_btn');
    if (idBtn) {
      idBtn.onclick = function () {
        openOfflineIdentityModal(ctx, function (saved) {
          sch = saved;
          if (ctx && ctx.onIdentityUpdated) ctx.onIdentityUpdated(saved);
          render(container, ctx);
        });
      };
    }

    var impDocBtn = container.querySelector('#bindl_import_doc');
    if (impDocBtn && global.SimPerangkatImporter) {
      impDocBtn.onclick = function () {
        global.SimPerangkatImporter.openImportModal({
          scope: scope,
          sch: sch,
          modal: ctx.modal,
          defaultMapel: state.mapel,
          onSaved: function () {
            invalidateCache();
            state.page = 1;
            redraw();
          }
        });
      };
    }

    function openProtaPromesGeneratorModal() {
      var PPE = global.SimProtaPromesEngine;
      if (!PPE) return ctx.toast('Engine Prota/Promes belum termuat.', 'err');
      var mapelChoices = Object.keys(PPE.MAPEL_JP_PRESETS);
      var defMapel = (state.mapel && state.mapel !== 'ALL' && mapelChoices.indexOf(state.mapel) >= 0) ? state.mapel : 'Matematika';
      var defKelas = (state.kelas && state.kelas !== 'ALL') ? state.kelas : 'VII';
      var optsHtml = mapelChoices.map(function (m) {
        return '<option value="' + escHtml(m) + '"' + (m === defMapel ? ' selected' : '') + '>' + escHtml(m) + ' (' + PPE.getDefaultJpPerWeek(m) + ' JP/mgg)</option>';
      }).join('');
      var kOpts = ['VII', 'VIII', 'IX'].map(function (k) {
        return '<option value="' + k + '"' + (k === defKelas ? ' selected' : '') + '>Kelas ' + k + '</option>';
      }).join('');

      ctx.modal({
        title: 'Buat Pasangan Prota & Promes Otomatis (Semua Mapel Kelas VII–IX)',
        okText: 'Buat Prota + Promes',
        body:
          '<p class="hint" style="margin-top:0">Otomatis membuat <strong>1 Program Tahunan (Prota)</strong> dan <strong>1 Program Semester (Promes: Juli–Desember &amp; Januari–Juni)</strong> dengan JP terhitung &amp; terdistribusi rapi (menarik Bab &amp; TP dari dokumen ATP bila tersedia).</p>' +
          '<div class="bindl-form-grid">' +
          '<div><label>Mata Pelajaran</label><select class="inp" id="gpp_mapel">' + optsHtml + '</select></div>' +
          '<div><label>Kelas</label><select class="inp" id="gpp_kelas">' + kOpts + '</select></div>' +
          '<div><label>JP per Minggu</label><input type="number" min="1" max="12" class="inp" id="gpp_jpw" value="' + PPE.getDefaultJpPerWeek(defMapel) + '"></div>' +
          '<div><label>Mode Pengisian JP</label><select class="inp" id="gpp_mode"><option value="even">Bagi Rata Otomatis</option><option value="uniform">Seragam 4 JP per Baris</option></select></div>' +
          '<div><label>Minggu Efektif Ganjil</label><input type="number" min="1" max="26" class="inp" id="gpp_mg" value="18"></div>' +
          '<div><label>Minggu Efektif Genap</label><input type="number" min="1" max="26" class="inp" id="gpp_mn" value="18"></div>' +
          '</div>' +
          '<label style="display:flex;align-items:center;gap:7px;margin-top:10px;font-size:.82rem;font-weight:700;cursor:pointer;"><input type="checkbox" id="gpp_upsert" checked /> Perbarui dokumen yang sudah ada (cegah file dobel &amp; simpan arsip Resmi tetap utuh)</label>' +
          '<div id="gpp_dup_warn" class="hint" style="margin-top:6px;color:#b45309;"></div>',
        onOpen: function (handle) {
          var el = (handle && (handle.el || handle)) || document;
          var mSel = el.querySelector('#gpp_mapel');
          var kSel = el.querySelector('#gpp_kelas');
          var jInp = el.querySelector('#gpp_jpw');
          var warnEl = el.querySelector('#gpp_dup_warn');
          var updateWarn = function () {
            if (!warnEl || !mSel || !kSel) return;
            var pEx = findExistingSlotDocs(scope, { mapel: mSel.value, kelas: kSel.value, jenisDokumen: 'Prota' });
            var prEx = findExistingSlotDocs(scope, { mapel: mSel.value, kelas: kSel.value, jenisDokumen: 'Promes' });
            if (pEx.length || prEx.length) {
              warnEl.innerHTML = '&#9888; Terdeteksi Prota (' + (pEx[0] ? pEx[0].kodeDokumen : '-') + ') / Promes (' + (prEx[0] ? prEx[0].kodeDokumen : '-') + ') sudah ada. Dengan opsi di atas dicentang, dokumen langsung <strong>diperbarui tanpa dobel</strong>.';
            } else {
              warnEl.textContent = '';
            }
          };
          if (mSel && jInp) {
            mSel.addEventListener('change', function () {
              jInp.value = String(PPE.getDefaultJpPerWeek(mSel.value));
              updateWarn();
            });
          }
          if (kSel) kSel.addEventListener('change', updateWarn);
          updateWarn();
        },
        onOk: function (handle) {
          var el = (handle && (handle.el || handle)) || document;
          var mVal = (el.querySelector('#gpp_mapel') || {}).value || 'Matematika';
          var kVal = (el.querySelector('#gpp_kelas') || {}).value || 'VII';
          var jpw = PPE.parseJpNum((el.querySelector('#gpp_jpw') || {}).value) || PPE.getDefaultJpPerWeek(mVal);
          var mg = PPE.parseJpNum((el.querySelector('#gpp_mg') || {}).value) || 18;
          var mn = PPE.parseJpNum((el.querySelector('#gpp_mn') || {}).value) || 18;
          var mode = (el.querySelector('#gpp_mode') || {}).value || 'even';
          var doUpsert = (el.querySelector('#gpp_upsert') || {}).checked !== false;

          var allDocs = getMergedDocs(scope);
          var atpDoc = allDocs.find(function (d) {
            return d.jenisDokumen === 'ATP' && String(d.mapel || '').toLowerCase() === mVal.toLowerCase() && String(d.kelas || '').toUpperCase() === kVal;
          });
          var babItems = atpDoc ? PPE.extractBabItemsFromAtpDoc(atpDoc) : null;
          var protaDoc = PPE.buildProtaDocTemplate({ mapel: mVal, kelas: kVal, jpPerWeek: jpw, weeksGanjil: mg, weeksGenap: mn, mode: mode, babItems: babItems });
          protaDoc.penyusunNama = boot.name || '';
          protaDoc.penyusunNip = boot.nip || '';
          if (doUpsert) {
            var exProta = findExistingSlotDocs(scope, protaDoc).find(function (x) { return canEditPerangkat(ctx, x); });
            if (exProta) protaDoc.kodeDokumen = exProta.kodeDokumen;
          }
          var savedProta = saveDoc(scope, protaDoc);
          var promesDoc = PPE.buildPromesDocFromProta(protaDoc, { mapel: mVal, kelas: kVal, jpPerWeek: jpw });
          promesDoc.penyusunNama = boot.name || '';
          promesDoc.penyusunNip = boot.nip || '';
          if (doUpsert) {
            var exPromes = findExistingSlotDocs(scope, promesDoc).find(function (x) { return canEditPerangkat(ctx, x); });
            if (exPromes) promesDoc.kodeDokumen = exPromes.kodeDokumen;
          }
          var savedPromes = saveDoc(scope, promesDoc);
          state.mapel = mVal;
          state.kelas = kVal;
          state.jenis = 'ALL';
          state.page = 1;
          redraw();
          ctx.toast((doUpsert && (savedProta.mode === 'update' || savedPromes.mode === 'update') ? 'Berhasil memperbarui (anti-dobel) ' : 'Berhasil membuat ') + 'Prota (' + savedProta.kodeDokumen + ') & Promes (' + savedPromes.kodeDokumen + ') untuk ' + mVal + ' Kelas ' + kVal + '!', 'ok');
        }
      });
    }

    var genPpBtn = container.querySelector('#bindl_gen_pp');
    if (genPpBtn) genPpBtn.onclick = openProtaPromesGeneratorModal;

    var addBtn = container.querySelector('#bindl_add');
    if (addBtn) addBtn.onclick = function () { openEditModal(null); };

    var expBtn = container.querySelector('#bindl_export');
    if (expBtn) {
      expBtn.onclick = function () {
        var data = exportScopeBackup(scope);
        var blob = new Blob([data], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'Bank-Modul-BIN-' + safeSlug(scope) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 800);
        ctx.toast('Cadangan JSON Bank Modul BIN diunduh.', 'ok');
      };
    }

    var impBtn = container.querySelector('#bindl_import');
    if (impBtn && importFile) {
      impBtn.onclick = function () { importFile.click(); };
      importFile.onchange = function () {
        var file = importFile.files && importFile.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var res = importScopeBackup(scope, reader.result);
          importFile.value = '';
          if (!res.ok) return ctx.toast(res.error || 'Gagal mengimpor JSON.', 'err');
          state.page = 1;
          redraw();
          ctx.toast('Data Bank Modul BIN berhasil diimpor.', 'ok');
        };
        reader.readAsText(file, 'utf-8');
      };
    }

    function openTrashModal() {
      if (!canResetDel) {
        return ctx.toast('Akses dibatasi: Kotak Sampah hanya untuk Admin, Kepala Sekolah, dan Waka Akademik.', 'err');
      }
      var renderTrashBody = function () {
        var items = getTrashItems(scope);
        var auditAll = (global.SimStore && typeof global.SimStore.getState === 'function' && Array.isArray(global.SimStore.getState().auditLogs))
          ? global.SimStore.getState().auditLogs.filter(function (a) { return /perangkat/i.test(String(a.action || '')); }).slice(0, 10)
          : [];
        var listHtml = !items.length
          ? '<div class="hint" style="padding:12px 0;text-align:center;">Kotak Sampah kosong. Dokumen yang dihapus akan tersimpan di sini selama 30 hari.</div>'
          : items.map(function (it) {
              var daysLeft = Math.max(0, Math.ceil((Number(it.expiresAt || 0) - Date.now()) / (24 * 60 * 60 * 1000)));
              return '<div class="card" style="padding:8px 10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<div style="min-width:180px;flex:1;">' +
                '<div style="font-weight:700;font-size:0.84rem;">' + escHtml(it.judul) + ' <span class="badge b-gray">' + escHtml(it.kodeDokumen) + '</span></div>' +
                '<div class="hint" style="margin:2px 0 0;font-size:0.74rem;">' + escHtml((it.mapel || '-') + ' • Kelas ' + (it.kelas || '-') + ' • Dihapus oleh ' + (it.deletedBy || '-') + ' (' + (it.deletedByRole || '-') + ') • Sisa ' + daysLeft + ' hari') + '</div>' +
                '</div>' +
                '<div class="row-wrap" style="gap:6px;">' +
                '<button type="button" class="btn sm btn-p" data-tr-restore="' + escHtml(it.kodeDokumen) + '">Pulihkan</button>' +
                '<button type="button" class="btn sm btn-d" data-tr-purge="' + escHtml(it.kodeDokumen) + '">Hapus Permanen</button>' +
                '</div></div>';
            }).join('');
        var auditHtml = !auditAll.length
          ? '<div class="hint" style="font-size:0.75rem;">Belum ada riwayat hapus/pulih perangkat ajar tercatat.</div>'
          : '<div style="max-height:140px;overflow-y:auto;border:1px solid var(--border,#cbd5e1);border-radius:8px;padding:6px 8px;font-size:0.74rem;">' +
            auditAll.map(function (a) {
              var dt = String(a.at || '').replace('T', ' ').slice(0, 16);
              return '<div style="padding:3px 0;border-bottom:1px dashed var(--border,#e2e8f0);"><strong>' + escHtml(a.action) + '</strong> <span class="hint">(' + escHtml(dt) + ' • ' + escHtml(a.role || '-') + ')</span><br>' + escHtml(a.detail || '') + '</div>';
            }).join('') +
            '</div>';
        return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
          '<span class="hint" style="margin:0;">Tersimpan <strong>' + items.length + '</strong> dokumen (otomatis terhapus permanen setelah 30 hari).</span>' +
          (items.length ? '<button type="button" class="btn sm btn-d" id="bindl_trash_empty">Kosongkan Sampah</button>' : '') +
          '</div>' +
          '<div id="bindl_trash_list">' + listHtml + '</div>' +
          '<hr style="margin:12px 0;opacity:.3;">' +
          '<div style="font-weight:700;font-size:0.82rem;margin-bottom:6px;">Riwayat Hapus / Pulih Dokumen (Audit Log)</div>' +
          auditHtml;
      };

      ctx.modal({
        title: 'Kotak Sampah Perangkat Ajar (30 Hari)',
        wide: true,
        hideFoot: true,
        body: renderTrashBody(),
        onOpen: function (handle) {
          var rootEl = (handle && (handle.el || handle)) || document;
          var bodyEl = (handle && handle.body) || rootEl;
          var rebind = function () {
            if (bodyEl && handle && handle.body) bodyEl.innerHTML = renderTrashBody();
            var emp = bodyEl.querySelector('#bindl_trash_empty');
            if (emp) emp.onclick = function () {
              ctx.confirmBox('<strong>PERINGATAN:</strong> Pastikan Anda yakin ingin mengosongkan seluruh Kotak Sampah secara permanen?', function () {
                var n = emptyTrash(scope);
                logDocAudit('Kosongkan Kotak Sampah Perangkat', n + ' dokumen dihapus permanen');
                ctx.toast(n + ' dokumen dihapus permanen.', 'ok');
                redraw();
                rebind();
              }, 'Ya, Kosongkan');
            };
            bodyEl.querySelectorAll('[data-tr-restore]').forEach(function (b) {
              b.onclick = function () {
                var k = b.getAttribute('data-tr-restore');
                var it = getTrashItems(scope).filter(function (x) { return x.kodeDokumen === k; })[0];
                if (!it) return;
                restoreDoc(scope, it.doc || { kodeDokumen: k, _status: it._status }, null);
                logDocAudit('Pulihkan Perangkat Ajar', k + ' • ' + (it.judul || k) + ' dari Kotak Sampah');
                ctx.toast('Dokumen "' + (it.judul || k) + '" dipulihkan.', 'ok');
                redraw();
                rebind();
              };
            });
            bodyEl.querySelectorAll('[data-tr-purge]').forEach(function (b) {
              b.onclick = function () {
                var k = b.getAttribute('data-tr-purge');
                var it = getTrashItems(scope).filter(function (x) { return x.kodeDokumen === k; })[0];
                ctx.confirmBox('<strong>PERINGATAN:</strong> Pastikan Anda yakin ingin menghapus permanen <strong>' + escHtml((it && it.judul) || k) + '</strong>?', function () {
                  purgeTrashItem(scope, k);
                  logDocAudit('Hapus Permanen Perangkat', k + ' • ' + ((it && it.judul) || k));
                  ctx.toast('Dokumen dihapus permanen.', 'ok');
                  redraw();
                  rebind();
                }, 'Ya, Permanen');
              };
            });
          };
          rebind();
        }
      });
    }

    function openDedupModal() {
      if (!canResetDel) {
        return ctx.toast('Akses dibatasi: Rapikan Duplikat khusus Admin, Kepala Sekolah, dan Waka Akademik.', 'err');
      }
      var groups = findSlotDuplicates(scope);
      if (!groups.length) {
        return ctx.toast('Bank Perangkat Ajar sudah rapi — tidak ada dokumen dobel!', 'ok');
      }
      var extraCustomCount = 0;
      groups.forEach(function (g) {
        g.superseded.forEach(function (s) { if (s._status === 'custom') extraCustomCount++; });
      });
      var rowsHtml = groups.map(function (g) {
        var extraHtml = g.superseded.map(function (s) {
          var lbl = s._status === 'custom' ? 'Kustom (dipindah ke Kotak Sampah)' : (s._status === 'edited' ? 'Disunting (tersembunyi di Terbaru)' : 'Resmi (aman — disembunyikan di mode Terbaru)');
          return '<div style="font-size:.75rem;color:var(--text-muted);margin-top:2px;">↳ Lama: <code>' + escHtml(s.kodeDokumen) + '</code> — ' + escHtml(s.judul) + ' • <em>' + lbl + '</em></div>';
        }).join('');
        return '<div class="card" style="padding:10px;margin-bottom:8px;">' +
          '<div class="row-wrap" style="gap:6px;align-items:center;"><span class="badge b-teal">' + escHtml(g.mapel) + '</span><span class="badge b-blue">Kelas ' + escHtml(g.kelas) + '</span><span class="badge b-gray">' + escHtml(g.jenisDokumen) + '</span><span class="badge b-amber">' + g.count + ' versi</span></div>' +
          '<div style="font-size:.82rem;margin-top:5px;"><strong>Aktif (Disimpan):</strong> <code>' + escHtml(g.winner.kodeDokumen) + '</code> — ' + escHtml(g.winner.judul) + '</div>' +
          extraHtml +
        '</div>';
      }).join('');
      ctx.modal({
        title: 'Rapikan Duplikat Perangkat Ajar (' + groups.length + ' Slot Dobel)',
        wide: true,
        okText: extraCustomCount > 0 ? ('Arsipkan ' + extraCustomCount + ' Duplikat Kustom ke Kotak Sampah') : 'Aktifkan Mode Terbaru (Sembunyikan Resmi Lama)',
        cancelText: 'Tutup',
        body: '<p class="hint" style="margin-top:0">Dokumen <strong>&#128274; Resmi</strong> tidak pernah dihapus permanen agar <em>Reset Bawaan</em> tetap utuh. Hanya salinan <strong>Kustom ganda</strong> yang dipindahkan aman ke <strong>Kotak Sampah 30 Hari</strong>.</p>' +
          '<div style="max-height:52vh;overflow-y:auto;">' + rowsHtml + '</div>',
        onOk: function () {
          var moved = 0;
          findSlotDuplicates(scope).forEach(function (g) {
            g.superseded.forEach(function (s) {
              if (s._status === 'custom') {
                deleteDoc(scope, s.kodeDokumen, { snapshot: s, ctx: ctx });
                moved++;
              }
            });
          });
          state.viewMode = 'latest';
          state.page = 1;
          redraw();
          logDocAudit('Rapikan Duplikat Perangkat', moved + ' salinan kustom dipindah ke Kotak Sampah');
          ctx.toast(moved > 0 ? ('Selesai! ' + moved + ' duplikat kustom dipindah ke Kotak Sampah & tampilan disetel ke Terbaru.') : 'Tampilan disetel ke mode Terbaru (versi Resmi lama tersimpan aman sebagai cadangan).', 'ok');
        }
      });
    }

    var dedupBtn = container.querySelector('#bindl_dedup');
    if (dedupBtn) dedupBtn.onclick = openDedupModal;

    container.querySelectorAll('[data-bview]').forEach(function (vb) {
      vb.onclick = function () {
        state.viewMode = vb.getAttribute('data-bview') || 'latest';
        state.page = 1;
        redraw();
      };
    });
    var grpToggle = container.querySelector('#bindl_group_toggle');
    if (grpToggle) grpToggle.onchange = function () {
      state.groupByClass = Boolean(grpToggle.checked);
      redraw();
    };

    var trashBtn = container.querySelector('#bindl_trash');
    if (trashBtn) trashBtn.onclick = openTrashModal;

    var openCoverBtn = container.querySelector('#bindl_open_cover');
    if (openCoverBtn) {
      openCoverBtn.onclick = function () {
        var tabBtn = document.querySelector('.ws-subtab[data-sub="sampul"]');
        if (tabBtn) { tabBtn.click(); return; }
        if (global.SimCoverTemplates && typeof global.SimCoverTemplates.mountCoverStudio === 'function') {
          ctx.modal({
            title: 'Studio Template Sampul Perangkat Ajar (1–6)',
            wide: true, hideOk: true, cancelText: 'Tutup',
            body: '<div id="bindl_cover_modal_host"></div>',
            onOpen: function (h) {
              var b = (h && h.body) || (h && h.el) || document;
              global.SimCoverTemplates.mountCoverStudio(b.querySelector('#bindl_cover_modal_host'), {
                defaultMapel: state.mapel !== 'ALL' ? state.mapel : undefined,
                defaultKelas: state.kelas !== 'ALL' ? state.kelas : 'VII'
              });
            }
          });
        }
      };
    }

    var rstBtn = container.querySelector('#bindl_reset');
    if (rstBtn) {
      rstBtn.onclick = function () {
        if (!canResetDel) {
          return ctx.toast('Akses dibatasi: Reset Bawaan hanya untuk Admin, Kepala Sekolah, dan Waka Akademik.', 'err');
        }
        ctx.confirmBox('<strong>PERINGATAN:</strong> Pastikan Anda yakin ingin mereset seluruh Bank Modul Deep Learning pada akun &amp; periode ini ke perangkat bawaan asli?<br><small>Seluruh hasil edit, impor &amp; tambahan guru pada periode ini akan dikembalikan.</small>', function () {
          resetScopeOverrides(scope);
          logDocAudit('Reset Bank Perangkat Ajar', 'Scope: ' + scope);
          state.page = 1;
          redraw();
          ctx.toast('Bank Modul Deep Learning dipulihkan ke perangkat bawaan asli.', 'ok');
        }, 'Ya, Reset Bawaan');
      };
    }

    var chkKurBtn = container.querySelector('#bindl_check_kurikulum');
    if (chkKurBtn) {
      chkKurBtn.onclick = function () { openCurriculumUpdateModal(ctx, scope, redraw); };
    }
    // Passive non-blocking check against curriculum-manifest.json
    checkCurriculumUpdate().then(function (info) {
      var bEl = container.querySelector('#bindl_reg_badge');
      var cEl = container.querySelector('#bindl_reg_code');
      var dEl = container.querySelector('#bindl_reg_date');
      if (!info) return;
      if (info.local) {
        if (cEl) cEl.textContent = info.local.regulationCode;
        if (dEl) dEl.textContent = info.local.lastVerified;
      }
      if (bEl && info.hasUpdate) {
        bEl.className = 'bindl-reg-badge is-update';
        bEl.textContent = 'Update v' + info.remote.manifestVersion + '!';
      }
    }).catch(function () {});

    redraw();
  }

  /* ---------- Curriculum Manifest & Non-Destructive Update Monitor ---------- */
  var CURRICULUM_MANIFEST_KEY = 'sim_kurikulum_manifest_v1';
  var DEFAULT_CURRICULUM_MANIFEST = {
    manifestVersion: '1.0.0',
    regulationCode: 'BSKAP No. 046/H/KR/2025',
    regulationShort: '046/H/KR/2025',
    regulationTitle: 'Keputusan Kepala BSKAP Kemendikdasmen tentang Capaian Pembelajaran PAUD, Dikdas & Dikmen',
    replaces: 'BSKAP No. 032/H/KR/2024',
    effectiveDate: '2025-07-16',
    lastVerified: '2026-12-31',
    status: 'ACTIVE',
    totalSubjects: 14,
    totalDocs: 267,
    masterUrl: 'https://sim-sekolah-pro.vercel.app/curriculum-manifest.json',
    officialSources: [
      { name: 'Kurikulum Kemendikdasmen (BSKAP)', url: 'https://kurikulum.kemdikbud.go.id/', desc: 'Rujukan resmi CP, ATP & panduan Pembelajaran Mendalam.' },
      { name: 'JDIH Kemendikdasmen', url: 'https://jdih.kemendikdasmen.go.id/', desc: 'Salinan hukum resmi Permendikdasmen & SK BSKAP terbaru.' },
      { name: 'SIBI Buku Kemendikdasmen', url: 'https://buku.kemendikdasmen.go.id/', desc: 'Buku teks utama & panduan guru PDF terbaru semua mapel SMP.' },
      { name: 'Ruang GTK — Rumah Pendidikan', url: 'https://rumah.pendidikan.go.id/', desc: 'Perangkat ajar & modul kokurikuler kurasi kementerian.' },
      { name: 'Pusmendik (Asesmen Nasional)', url: 'https://pusmendik.kemdikbud.go.id/', desc: 'Kisi-kisi literasi/numerasi & asesmen nasional.' }
    ],
    changelog: []
  };

  function getInstalledCurriculumManifest() {
    var saved = lsRead(CURRICULUM_MANIFEST_KEY, null);
    if (saved && saved.manifestVersion && saved.regulationCode) {
      return Object.assign({}, DEFAULT_CURRICULUM_MANIFEST, saved);
    }
    return Object.assign({}, DEFAULT_CURRICULUM_MANIFEST);
  }

  function compareSemver(a, b) {
    var pa = String(a || '0.0.0').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    var pb = String(b || '0.0.0').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    for (var i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    }
    return 0;
  }

  function checkCurriculumUpdate() {
    var local = getInstalledCurriculumManifest();
    var urls = ['curriculum-manifest.json?ts=' + Date.now(), 'https://sim-sekolah-pro.vercel.app/curriculum-manifest.json?ts=' + Date.now()];
    if (typeof fetch !== 'function') {
      return Promise.resolve({ ok: false, local: local, remote: null, hasUpdate: false, error: 'Fetch tidak tersedia.' });
    }
    var tryIdx = function (idx) {
      if (idx >= urls.length) {
        return Promise.resolve({ ok: false, local: local, remote: null, hasUpdate: false, error: 'Offline / tidak dapat menjangkau manifest kurikulum.' });
      }
      return fetch(urls[idx], { cache: 'no-store' }).then(function (r) {
        if (!r.ok) return tryIdx(idx + 1);
        return r.json().then(function (remote) {
          if (!remote || !remote.regulationCode) return tryIdx(idx + 1);
          var hasUpdate = compareSemver(remote.manifestVersion, local.manifestVersion) > 0 ||
            String(remote.regulationCode) !== String(local.regulationCode);
          return { ok: true, local: local, remote: remote, hasUpdate: hasUpdate, sourceUrl: urls[idx].split('?')[0] };
        });
      }).catch(function () { return tryIdx(idx + 1); });
    };
    return tryIdx(0);
  }

  function applyCurriculumManifestRecord(manifestObj) {
    if (!manifestObj || !manifestObj.regulationCode) return false;
    var merged = Object.assign({}, DEFAULT_CURRICULUM_MANIFEST, manifestObj, {
      lastAppliedAt: new Date().toISOString().slice(0, 10)
    });
    return lsWrite(CURRICULUM_MANIFEST_KEY, merged);
  }

  function openCurriculumUpdateModal(ctx, scope, onUpdated) {
    var local = getInstalledCurriculumManifest();
    var canEditAny = canEditPerangkat(ctx);
    var srcList = (local.officialSources || DEFAULT_CURRICULUM_MANIFEST.officialSources).map(function (s) {
      return '<a href="' + escHtml(s.url) + '" target="_blank" rel="noopener noreferrer" class="bindl-reg-src-item">' +
        '<strong>' + escHtml(s.name) + ' &#8599;</strong>' +
        '<span>' + escHtml(s.desc || '') + '</span></a>';
    }).join('');

    var bodyHtml =
      '<div class="bindl-reg-modal">' +
      '<div id="bkm_status" class="bindl-reg-status-box">Memeriksa pembaruan dari <code>curriculum-manifest.json</code>…</div>' +
      '<div class="bindl-reg-grid">' +
        '<div><strong>Regulasi Terpasang:</strong><br>' + escHtml(local.regulationCode) + '<br><small>Versi manifest: v' + escHtml(local.manifestVersion) + ' • Diverifikasi: ' + escHtml(local.lastVerified) + '</small></div>' +
        '<div><strong>Menggantikan:</strong><br>' + escHtml(local.replaces || '-') + '<br><small>Berlaku efektif: ' + escHtml(local.effectiveDate || '-') + ' • ' + escHtml(local.totalSubjects || 14) + ' Mapel (' + escHtml(local.totalDocs || 267) + ' dok)</small></div>' +
      '</div>' +
      '<div class="bindl-reg-sec"><h5>Tautan Resmi Pemantauan Kemendikdasmen</h5><div class="bindl-reg-src-grid">' + srcList + '</div></div>' +
      '<div id="bkm_changelog_wrap" class="bindl-reg-sec" style="display:none;"><h5>Riwayat Perubahan Manifest</h5><ul id="bkm_changelog" style="margin:6px 0 0;padding-left:18px;font-size:.82rem;"></ul></div>' +
      '<div class="bindl-reg-sec">' +
        '<h5>Pembaruan Paket Kurikulum (Non-Destruktif)</h5>' +
        '<p class="hint" style="margin:0 0 8px;">Pembaruan regulasi atau impor paket kurikulum <code>.json</code> <strong>tidak pernah menghapus atau menimpa</strong> modul kustom &amp; hasil edit guru.</p>' +
        '<div class="row-wrap" style="gap:8px;">' +
          '<button type="button" class="btn sm btn-p" id="bkm_apply_remote" style="display:none;"><i class="fa-solid fa-download"></i> Terapkan Status Terbaru</button>' +
          '<button type="button" class="btn sm" id="bkm_export_manifest"><i class="fa-solid fa-file-export"></i> Ekspor Manifest (.json)</button>' +
          (canEditAny ? '<label class="btn sm btn-sky" style="cursor:pointer;margin:0;"><i class="fa-solid fa-file-import"></i> Impor Paket Kurikulum (.json)<input type="file" id="bkm_import_file" accept=".json,application/json" style="display:none;"></label>' : '') +
        '</div>' +
      '</div>' +
      '<p class="hint" style="margin:8px 0 0;font-size:.76rem;">Pemantau otomatis mingguan aktif via GitHub Actions (<code>watch-kemendikdasmen.yml</code>) setiap Senin 08.30 WIB — hanya membuka notifikasi Issue bila terdeteksi nomor SK BSKAP lebih baru.</p>' +
      '</div>';

    ctx.modal({
      title: 'Status Regulasi & Pembaruan Kurikulum Kemendikdasmen',
      wide: true,
      hideOk: true,
      cancelText: 'Tutup',
      body: bodyHtml,
      onOpen: function (handle) {
        var el = (handle && (handle.el || handle)) || document;
        var stBox = el.querySelector('#bkm_status');
        var applyBtn = el.querySelector('#bkm_apply_remote');
        var expBtn = el.querySelector('#bkm_export_manifest');
        var impInp = el.querySelector('#bkm_import_file');
        var clWrap = el.querySelector('#bkm_changelog_wrap');
        var clList = el.querySelector('#bkm_changelog');
        var latestRemote = null;

        if (expBtn) {
          expBtn.onclick = function () {
            var data = latestRemote || getInstalledCurriculumManifest();
            var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            var url = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = url;
            a.download = 'curriculum-manifest-v' + String(data.manifestVersion || '1.0.0').replace(/[^\w.-]/g, '') + '.json';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
          };
        }
        if (impInp) {
          impInp.onchange = function () {
            var f = impInp.files && impInp.files[0];
            if (!f) return;
            var rd = new FileReader();
            rd.onload = function () {
              try {
                var parsed = JSON.parse(String(rd.result || '{}'));
                var updatedMsg = [];
                if (parsed.regulationCode && parsed.manifestVersion) {
                  applyCurriculumManifestRecord(parsed);
                  updatedMsg.push('Manifest ' + parsed.regulationCode + ' (v' + parsed.manifestVersion + ')');
                }
                if (Array.isArray(parsed.docs) && parsed.docs.length) {
                  var added = 0;
                  parsed.docs.forEach(function (d) {
                    if (d && d.judul && d.kelas && d.jenisDokumen) {
                      var res = saveDoc(scope, d);
                      if (res && res.ok) added++;
                    }
                  });
                  updatedMsg.push(added + ' perangkat ditambahkan (aman tanpa hapus modul guru)');
                }
                if (!updatedMsg.length && (Array.isArray(parsed.customDocs) || parsed.editedDocs)) {
                  var bRes = importScopeBackup(scope, String(rd.result || ''));
                  if (bRes && bRes.ok) updatedMsg.push('Paket cadangan modul diimpor');
                  else throw new Error((bRes && bRes.error) || 'Format paket JSON tidak dikenali.');
                }
                if (!updatedMsg.length) throw new Error('JSON tidak memuat manifest kurikulum maupun daftar dokumen perangkat.');
                ctx.toast('Berhasil: ' + updatedMsg.join(' • '), 'ok');
                if (typeof onUpdated === 'function') onUpdated();
                if (stBox) { stBox.className = 'bindl-reg-status-box is-ok'; stBox.textContent = 'Paket kurikulum berhasil diterapkan (' + updatedMsg.join(' • ') + ').'; }
              } catch (err) {
                ctx.toast('Gagal impor paket kurikulum: ' + ((err && err.message) || err), 'err');
              }
              impInp.value = '';
            };
            rd.readAsText(f);
          };
        }

        checkCurriculumUpdate().then(function (info) {
          if (!stBox) return;
          if (!info.ok || !info.remote) {
            stBox.className = 'bindl-reg-status-box is-warn';
            stBox.textContent = 'Mode offline / manifest server tidak terjangkau. Anda tetap memakai ' + local.regulationCode + ' (v' + local.manifestVersion + ').';
            return;
          }
          latestRemote = info.remote;
          if (Array.isArray(info.remote.changelog) && info.remote.changelog.length && clWrap && clList) {
            clWrap.style.display = '';
            clList.innerHTML = info.remote.changelog.map(function (c) {
              return '<li><strong>v' + escHtml(c.version || '-') + ' (' + escHtml(c.date || '-') + ')</strong> — <code>' + escHtml(c.reg || '') + '</code>: ' + escHtml(c.summary || '') + '</li>';
            }).join('');
          }
          if (info.hasUpdate) {
            stBox.className = 'bindl-reg-status-box is-update';
            stBox.innerHTML = '<strong>Pembaruan Kurikulum Tersedia!</strong> Server memuat <strong>' + escHtml(info.remote.regulationCode) + '</strong> (v' + escHtml(info.remote.manifestVersion) + ' • ' + escHtml(info.remote.lastVerified || '-') + ').';
            if (applyBtn) {
              applyBtn.style.display = '';
              applyBtn.onclick = function () {
                applyCurriculumManifestRecord(info.remote);
                applyBtn.style.display = 'none';
                stBox.className = 'bindl-reg-status-box is-ok';
                stBox.textContent = 'Status regulasi diperbarui ke ' + info.remote.regulationCode + ' (v' + info.remote.manifestVersion + '). Modul kustom guru tetap aman!';
                ctx.toast('Manifest kurikulum diperbarui ke ' + info.remote.regulationCode + '.', 'ok');
                if (typeof onUpdated === 'function') onUpdated();
              };
            }
          } else {
            stBox.className = 'bindl-reg-status-box is-ok';
            stBox.innerHTML = '<strong>Sudah Paling Terbaru ✓</strong> Bank Modul Anda telah sinkron dengan regulasi resmi <strong>' + escHtml(info.remote.regulationCode) + '</strong> (v' + escHtml(info.remote.manifestVersion) + ' • diverifikasi ' + escHtml(info.remote.lastVerified || '-') + ').';
          }
        });
      }
    });
  }

  global.BinDeepLearningModule = {
    render: render,
    queryDocuments: queryDocuments,
    getDocByCode: getDocByCode,
    exportDocumentToWord: exportDocumentToWord,
    renderOriginalPdfToPrintHtml: renderOriginalPdfToPrintHtml,
    invalidateCache: invalidateCache,
    saveDoc: saveDoc,
    deleteDoc: deleteDoc,
    restoreDoc: restoreDoc,
    resetScopeOverrides: resetScopeOverrides,
    exportScopeBackup: exportScopeBackup,
    importScopeBackup: importScopeBackup,
    generateNextModCode: generateNextModCode,
    docSlotKey: docSlotKey,
    findSlotDuplicates: findSlotDuplicates,
    findExistingSlotDocs: findExistingSlotDocs,
    findMatchingFileDoc: findMatchingFileDoc,
    getCoverPrefs: getCoverPrefs,
    buildCoverOverlayHtml: buildCoverOverlayHtml,
    buildTableHtml: buildTableHtml,
    buildDocumentBodyHtml: buildDocumentBodyHtml,
    getCellProps: getCellProps,
    formatRichTextHtml: formatRichTextHtml,
    getOfflineIdentity: getOfflineIdentity,
    saveOfflineIdentity: saveOfflineIdentity,
    getTeacherDirectoryList: getTeacherDirectoryList,
    getOfficialMapelGroups: getOfficialMapelGroups,
    canDeletePerangkat: canDeletePerangkat,
    canEditPerangkat: canEditPerangkat,
    isDocOfficial: isDocOfficial,
    getTrashItems: getTrashItems,
    purgeTrashItem: purgeTrashItem,
    emptyTrash: emptyTrash,
    canManageResetOrDelete: canManageResetOrDelete,
    computeInitials: computeInitials,
    getInstalledCurriculumManifest: getInstalledCurriculumManifest,
    checkCurriculumUpdate: checkCurriculumUpdate,
    openCurriculumUpdateModal: openCurriculumUpdateModal,
    applyCurriculumManifestRecord: applyCurriculumManifestRecord
  };
})(window);
