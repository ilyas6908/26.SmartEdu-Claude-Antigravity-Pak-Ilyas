/**
 * 26. SmartEdu_Claude-Antigravity — Dual-Gateway API Bridge
 * Mendukung 3 mode otomatis:
 *  1) GAS Hosted (google.script.run.api)
 *  2) PWA Remote HTTPS (fetch POST text/plain anti-CORS ke Web App GAS /exec)
 *  3) Offline LJK Mode (bekerja penuh di perangkat tanpa koneksi server)
 */
(function (global) {
  'use strict';

  var GAS_URL_KEY = 'se26_gas_url';

  function isGasHosted() {
    return typeof global.google !== 'undefined' && !!global.google.script && !!global.google.script.run;
  }

  function getGasUrl() {
    try { return (global.localStorage.getItem(GAS_URL_KEY) || '').trim(); } catch (e) { return ''; }
  }

  function setGasUrl(url) {
    var clean = String(url || '').trim();
    if (clean && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(clean) && !/^https:\/\/script\.googleusercontent\.com\//.test(clean)) {
      if (!/^https:\/\//.test(clean)) throw new Error('Alamat Web App Google Apps Script harus berawalan https://');
    }
    try {
      if (clean) global.localStorage.setItem(GAS_URL_KEY, clean);
      else global.localStorage.removeItem(GAS_URL_KEY);
    } catch (e) {}
    return clean;
  }

  function hasServer() {
    return isGasHosted() || /^https:\/\/script\.google\.com\//.test(getGasUrl());
  }

  var HEAVY_ACTIONS = {
    aiAutofill: 1, aiModul: 1, aiAtp: 1, aiPlan: 1, aiBlock: 1, paketStart: 1,
    importDoc: 1, docExport: 1, backupRun: 1, backupRestore: 1,
    backupRestorePrepare: 1, backupRestoreBatch: 1, backupExportBatch: 1
  };

  function timeoutFor(action, opts) {
    if (opts && opts.timeoutMs) return opts.timeoutMs;
    return HEAVY_ACTIONS[action] ? 75000 : 30000;
  }

  function call(token, action, payload, opts) {
    opts = opts || {};
    if (isGasHosted()) {
      return new Promise(function (resolve, reject) {
        global.google.script.run
          .withSuccessHandler(function (r) {
            if (r && r.ok) resolve(r.data);
            else {
              if (r && r.code === 'AUTH' && typeof global.onAuthExpired === 'function') global.onAuthExpired();
              reject(new Error((r && r.error) || 'Permintaan gagal diproses server.'));
            }
          })
          .withFailureHandler(function (e) {
            reject(new Error((e && e.message) || 'Koneksi ke Google Apps Script gagal.'));
          })
          .api(token || null, action, payload || {});
      });
    }

    var url = opts.url || getGasUrl();
    if (!url) {
      return Promise.reject(new Error('URL Server Google Apps Script belum diatur. Silakan isi di menu Pengaturan Cloud atau gunakan Mode LJK Offline.'));
    }
    if (!navigator.onLine) {
      return Promise.reject(new Error('Perangkat sedang offline. Fitur ini memerlukan koneksi internet.'));
    }

    var ctrl = typeof global.AbortController === 'function' ? new global.AbortController() : null;
    var ms = timeoutFor(action, opts);
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;

    // Gunakan text/plain agar tidak memicu CORS OPTIONS preflight yang tidak didukung Apps Script
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: token || null, action: action, payload: payload || {} }),
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('Server mengembalikan status HTTP ' + res.status);
      return res.text();
    }, function (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === 'AbortError') {
        throw new Error('Koneksi ke Google Apps Script melebihi batas waktu (' + Math.round(ms / 1000) + ' detik). Periksa jaringan Anda lalu coba lagi.');
      }
      throw err;
    }).then(function (txt) {
      var parsed;
      try {
        parsed = JSON.parse(txt);
      } catch (e) {
        throw new Error('Respons server bukan JSON valid. Pastikan akses Web App GAS diatur "Who has access: Anyone" dan gunakan URL /exec terbaru.');
      }
      if (parsed && parsed.ok) return parsed.data;
      if (parsed && parsed.code === 'AUTH' && typeof global.onAuthExpired === 'function') global.onAuthExpired();
      throw new Error((parsed && parsed.error) || 'Terjadi kesalahan pada server.');
    });
  }

  global.SEApi = {
    isGasHosted: isGasHosted,
    getGasUrl: getGasUrl,
    setGasUrl: setGasUrl,
    hasServer: hasServer,
    call: call
  };
})(window);
