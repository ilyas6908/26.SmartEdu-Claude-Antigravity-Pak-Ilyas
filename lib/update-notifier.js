/**
 * AppUpdateNotifier — Kartu Notifikasi Pembaruan Aplikasi & Riwayat Versi (Universal)
 * Standar seragam seluruh ekosistem aplikasi Ilyas Auliya Alqarany:
 *  - Desain kartu modern (ikon sparkle, "Pembaruan Aplikasi — Versi X.Y.Z (Build N)",
 *    ringkasan catatan rilis, tombol "Riwayat Versi" + "Mengerti", & tombol tutup ×).
 *  - Adaptif mode terang/gelap, responsif HP/Tablet/iPad/PC/Laptop/Mac.
 *  - Anti-loop (tersimpan di localStorage + sessionStorage), deteksi versi baru otomatis
 *    dari version.json (cache: 'no-store') dengan opsi "Muat Ulang" jika versi server lebih baru.
 */
(function (global) {
  'use strict';

  if (global.AppUpdateNotifier) return;

  var scriptEl = document.currentScript || (function () {
    var list = document.querySelectorAll('script[src*="update-notifier.js"]');
    return list.length ? list[list.length - 1] : null;
  })();

  var userCfg = global.APP_UPDATE_CONFIG || {};
  var cfg = {
    appName: (scriptEl && scriptEl.getAttribute('data-app-name')) || userCfg.appName || document.title || 'Aplikasi',
    version: String((scriptEl && scriptEl.getAttribute('data-version')) || userCfg.version || '1.0.0').trim(),
    build: Number((scriptEl && scriptEl.getAttribute('data-build')) || userCfg.build || 0) || 0,
    versionUrl: (scriptEl && scriptEl.getAttribute('data-version-url')) || userCfg.versionUrl || 'version.json',
    storageKey: (scriptEl && scriptEl.getAttribute('data-storage-key')) || userCfg.storageKey || ('aupd_seen_' + String(location.pathname || '/').replace(/[^\w]+/g, '_')),
    autoCheckDelay: 1800,
    pollMs: 600000
  };

  var STYLE_ID = 'aupd-universal-styles';
  var CARD_ID = 'aupd-card-root';
  var MODAL_ID = 'aupd-modal-root';
  var _manifestCache = null;
  var _lastPromptedRemote = '';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripMd(str) {
    return String(str == null ? '' : str)
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function fmtVersionLabel(ver, bld) {
    var v = String(ver || cfg.version).replace(/^v/i, '').trim();
    var b = Number(bld || 0);
    return b > 0 ? ('Versi ' + v + ' (Build ' + b + ')') : ('Versi ' + v);
  }

  function verKey(ver, bld) {
    return String(ver || '').replace(/^v/i, '').trim() + '#' + (Number(bld || 0) || 0);
  }

  function cmpVer(va, ba, vb, bb) {
    var nA = Number(ba || 0), nB = Number(bb || 0);
    if (nA > 0 && nB > 0 && nA !== nB) return nA > nB ? 1 : -1;
    var a = String(va || '0').replace(/^v/i, '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    var b = String(vb || '0').replace(/^v/i, '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    for (var i = 0; i < Math.max(a.length, b.length); i++) {
      if ((a[i] || 0) > (b[i] || 0)) return 1;
      if ((a[i] || 0) < (b[i] || 0)) return -1;
    }
    return 0;
  }

  function isDarkActive() {
    var de = document.documentElement;
    var bd = document.body;
    var t1 = de ? (de.getAttribute('data-theme') || '').toLowerCase() : '';
    var t2 = bd ? (bd.getAttribute('data-theme') || '').toLowerCase() : '';
    if (t1 === 'light' || t2 === 'light' || (bd && bd.classList.contains('light'))) return false;
    if (t1 === 'dark' || t2 === 'dark' || (de && de.classList.contains('dark')) || (bd && bd.classList.contains('dark'))) return true;
    return false;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.aupd-card{position:fixed;top:16px;right:16px;z-index:12500;width:min(440px,calc(100vw - 24px));box-sizing:border-box;display:flex;gap:12px;align-items:flex-start;padding:15px 16px 14px;border-radius:18px;background:#ffffff;color:#0f172a;border:1.5px solid rgba(13,148,136,0.34);box-shadow:0 18px 44px rgba(15,23,42,0.18),0 2px 8px rgba(13,148,136,0.12);font-family:"Plus Jakarta Sans",Inter,system-ui,-apple-system,sans-serif;opacity:0;transform:translateY(-14px) scale(0.98);transition:opacity .26s ease,transform .26s cubic-bezier(.16,.84,.32,1);pointer-events:auto}',
      '.aupd-card.is-show{opacity:1;transform:translateY(0) scale(1)}',
      '.aupd-card.is-dark{background:#0f172a;color:#f8fafc;border-color:rgba(45,212,191,0.45);box-shadow:0 20px 50px rgba(0,0,0,0.52),0 0 0 1px rgba(45,212,191,0.12)}',
      '.aupd-ico{flex-shrink:0;width:24px;height:24px;margin-top:2px;color:#0d9488;display:flex;align-items:center;justify-content:center}',
      '.aupd-card.is-dark .aupd-ico{color:#2dd4bf}',
      '.aupd-body{flex:1;min-width:0}',
      '.aupd-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:4px}',
      '.aupd-title{font-size:14.5px;font-weight:800;line-height:1.3;letter-spacing:-0.01em;margin:0;color:inherit}',
      '.aupd-x{flex-shrink:0;background:transparent;border:0;color:#64748b;cursor:pointer;font-size:18px;line-height:1;padding:0 2px;border-radius:6px;transition:background .15s,color .15s}',
      '.aupd-x:hover{background:rgba(100,116,139,0.14);color:#0f172a}',
      '.aupd-card.is-dark .aupd-x{color:#94a3b8}',
      '.aupd-card.is-dark .aupd-x:hover{background:rgba(148,163,184,0.18);color:#fff}',
      '.aupd-msg{font-size:12.5px;line-height:1.48;color:#475569;margin:0 0 12px;word-wrap:break-word}',
      '.aupd-card.is-dark .aupd-msg{color:#cbd5e1}',
      '.aupd-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap}',
      '.aupd-btn{appearance:none;border:0;cursor:pointer;font-family:inherit;font-size:12.5px;font-weight:700;padding:8px 14px;border-radius:10px;line-height:1;transition:transform .12s ease,filter .15s ease,background .15s ease}',
      '.aupd-btn:active{transform:scale(0.96)}',
      '.aupd-btn-sec{background:#f1f5f9;color:#0f172a;border:1px solid #e2e8f0}',
      '.aupd-btn-sec:hover{background:#e2e8f0}',
      '.aupd-card.is-dark .aupd-btn-sec{background:#1e293b;color:#f1f5f9;border-color:#334155}',
      '.aupd-card.is-dark .aupd-btn-sec:hover{background:#334155}',
      '.aupd-btn-pri{background:#0d9488;color:#ffffff;box-shadow:0 4px 12px rgba(13,148,136,0.28)}',
      '.aupd-btn-pri:hover{filter:brightness(1.07)}',
      '.aupd-btn-upd{background:linear-gradient(135deg,#0d9488,#0284c7);color:#ffffff;box-shadow:0 4px 14px rgba(2,132,199,0.32)}',
      '.aupd-btn-upd:hover{filter:brightness(1.07)}',
      '.aupd-backdrop{position:fixed;inset:0;z-index:12600;background:rgba(2,6,23,0.58);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px}',
      '.aupd-modal{width:min(580px,100%);max-height:84vh;display:flex;flex-direction:column;border-radius:18px;background:#ffffff;color:#0f172a;border:1px solid rgba(13,148,136,0.28);box-shadow:0 24px 60px rgba(2,6,23,0.36);overflow:hidden;font-family:"Plus Jakarta Sans",Inter,system-ui,-apple-system,sans-serif}',
      '.aupd-modal.is-dark{background:#0f172a;color:#f8fafc;border-color:rgba(45,212,191,0.32)}',
      '.aupd-modal-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-bottom:1px solid rgba(148,163,184,0.24)}',
      '.aupd-modal-hd h3{margin:0;font-size:15px;font-weight:800;display:flex;align-items:center;gap:8px}',
      '.aupd-modal-bd{padding:14px 18px;overflow-y:auto;display:flex;flex-direction:column;gap:10px}',
      '.aupd-log-item{padding:11px 13px;border-radius:12px;border:1px solid rgba(148,163,184,0.26);background:#f8fafc}',
      '.aupd-modal.is-dark .aupd-log-item{background:rgba(30,41,59,0.72);border-color:rgba(148,163,184,0.22)}',
      '.aupd-log-item.is-latest{border-color:rgba(13,148,136,0.5);background:#f0fdfa}',
      '.aupd-modal.is-dark .aupd-log-item.is-latest{background:rgba(13,148,136,0.16);border-color:rgba(45,212,191,0.48)}',
      '.aupd-log-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}',
      '.aupd-log-ver{font-size:13px;font-weight:800;color:#0d9488}',
      '.aupd-modal.is-dark .aupd-log-ver{color:#2dd4bf}',
      '.aupd-log-date{font-size:11px;font-weight:700;color:#64748b}',
      '.aupd-modal.is-dark .aupd-log-date{color:#94a3b8}',
      '.aupd-log-txt{font-size:12.5px;line-height:1.45;color:#334155;margin:0}',
      '.aupd-modal.is-dark .aupd-log-txt{color:#cbd5e1}',
      '.aupd-modal-ft{padding:11px 18px;border-top:1px solid rgba(148,163,184,0.24);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}',
      '@media (max-width:520px){.aupd-card{top:10px;left:12px;right:12px;width:auto;padding:13px 13px 12px}.aupd-title{font-size:13.5px}.aupd-msg{font-size:12px}}',
      '@media print{.aupd-card,.aupd-backdrop{display:none !important}}'
    ].join('');
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  function sparkleSvg() {
    return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>' +
      '<path d="M19 3v4M17 5h4M5 17v3M3.5 18.5h3"/></svg>';
  }

  function dismissCard() {
    var el = document.getElementById(CARD_ID);
    if (!el) return;
    el.classList.remove('is-show');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
  }

  function markSeen(ver, bld) {
    try { localStorage.setItem(cfg.storageKey, verKey(ver, bld)); } catch (e) {}
  }

  function forceReloadLatest(targetKey) {
    try { if (targetKey) sessionStorage.setItem('aupd_reloaded_' + cfg.storageKey, String(targetKey)); } catch (e) {}
    var done = function () {
      try {
        var u = new URL(location.href);
        u.searchParams.set('_v', String(Date.now()));
        location.replace(u.toString());
      } catch (e) { location.reload(); }
    };
    if ('caches' in global && caches.keys) {
      caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      }).catch(function () {}).then(function () {
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          return navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(regs.map(function (r) { return r.unregister().catch(function () {}); }));
          }).catch(function () {});
        }
      }).then(done);
    } else {
      done();
    }
  }

  function getNotesFromManifest(m) {
    if (!m || typeof m !== 'object') return 'Pembaruan sistem, peningkatan performa, dan perbaikan fitur terbaru telah aktif.';
    if (Array.isArray(m.highlights) && m.highlights.length) return stripMd(m.highlights[0]);
    if (m.notes) return stripMd(m.notes);
    if (Array.isArray(m.history) && m.history[0] && (m.history[0].notes || m.history[0].summary)) {
      return stripMd(m.history[0].notes || m.history[0].summary);
    }
    return 'Pembaruan fitur dan peningkatan kenyamanan penggunaan telah siap dipakai.';
  }

  function openChangelog(manifestOpt) {
    injectStyles();
    var m = manifestOpt || _manifestCache || { version: cfg.version, build: cfg.build, notes: '' };
    var old = document.getElementById(MODAL_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var items = [];
    if (Array.isArray(m.history) && m.history.length) {
      items = m.history;
    } else {
      items = [{
        version: m.version || cfg.version,
        build: m.build || cfg.build,
        date: m.releasedAt || m.releaseDate || '',
        notes: getNotesFromManifest(m)
      }];
    }

    var ov = document.createElement('div');
    ov.id = MODAL_ID;
    ov.className = 'aupd-backdrop';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML =
      '<div class="aupd-modal' + (isDarkActive() ? ' is-dark' : '') + '">' +
        '<div class="aupd-modal-hd">' +
          '<h3><span class="aupd-ico" style="margin:0">' + sparkleSvg() + '</span> Riwayat Versi &amp; Catatan Build</h3>' +
          '<button type="button" class="aupd-x" id="aupdModalClose" aria-label="Tutup">&times;</button>' +
        '</div>' +
        '<div class="aupd-modal-bd">' +
          items.map(function (it, idx) {
            var vLbl = fmtVersionLabel(it.version || cfg.version, it.build || 0);
            var dt = it.date || it.releasedAt || '';
            var txt = stripMd(it.notes || it.summary || '');
            return '<div class="aupd-log-item' + (idx === 0 ? ' is-latest' : '') + '">' +
              '<div class="aupd-log-top"><span class="aupd-log-ver">' + esc(vLbl) + (idx === 0 ? ' • Terbaru' : '') + '</span><span class="aupd-log-date">' + esc(dt) + '</span></div>' +
              '<p class="aupd-log-txt">' + esc(txt) + '</p></div>';
          }).join('') +
        '</div>' +
        '<div class="aupd-modal-ft">' +
          '<span class="aupd-log-date">Aktif: ' + esc(fmtVersionLabel(cfg.version, cfg.build)) + '</span>' +
          '<button type="button" class="aupd-btn aupd-btn-pri" id="aupdModalOk">Mengerti</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);

    var closeModal = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
    ov.addEventListener('click', function (ev) { if (ev.target === ov) closeModal(); });
    ov.querySelector('#aupdModalClose').addEventListener('click', closeModal);
    ov.querySelector('#aupdModalOk').addEventListener('click', closeModal);
  }

  function showCard(manifest, opts) {
    opts = opts || {};
    injectStyles();
    _manifestCache = manifest || _manifestCache;
    var old = document.getElementById(CARD_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var ver = (manifest && manifest.version) || cfg.version;
    var bld = (manifest && manifest.build) || (opts.isRemoteNewer ? 0 : cfg.build);
    var vTitle = opts.isUpToDate
      ? ('Aplikasi Sudah Terbaru — ' + fmtVersionLabel(ver, bld))
      : ('Pembaruan Aplikasi — ' + fmtVersionLabel(ver, bld));
    var summary = opts.isUpToDate
      ? ('Anda sudah menggunakan rilis terbaru. ' + getNotesFromManifest(manifest))
      : getNotesFromManifest(manifest);

    var card = document.createElement('div');
    card.id = CARD_ID;
    card.className = 'aupd-card' + (isDarkActive() ? ' is-dark' : '');
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');

    var actionsHtml = '<button type="button" class="aupd-btn aupd-btn-sec" id="aupdHistBtn">Riwayat Versi</button>';
    if (opts.isRemoteNewer) {
      actionsHtml += '<button type="button" class="aupd-btn aupd-btn-upd" id="aupdReloadBtn">Muat Ulang</button>';
    }
    actionsHtml += '<button type="button" class="aupd-btn aupd-btn-pri" id="aupdOkBtn">Mengerti</button>';

    card.innerHTML =
      '<div class="aupd-ico">' + sparkleSvg() + '</div>' +
      '<div class="aupd-body">' +
        '<div class="aupd-head">' +
          '<h4 class="aupd-title">' + esc(vTitle) + '</h4>' +
          '<button type="button" class="aupd-x" id="aupdCloseBtn" aria-label="Tutup">&times;</button>' +
        '</div>' +
        '<p class="aupd-msg">' + esc(summary) + '</p>' +
        '<div class="aupd-actions">' + actionsHtml + '</div>' +
      '</div>';

    document.body.appendChild(card);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { card.classList.add('is-show'); });
    });

    var acknowledge = function () {
      if (!opts.isRemoteNewer) markSeen(cfg.version, cfg.build);
      dismissCard();
    };
    card.querySelector('#aupdCloseBtn').addEventListener('click', acknowledge);
    card.querySelector('#aupdOkBtn').addEventListener('click', acknowledge);
    card.querySelector('#aupdHistBtn').addEventListener('click', function () {
      openChangelog(manifest);
    });
    var rBtn = card.querySelector('#aupdReloadBtn');
    if (rBtn) {
      rBtn.addEventListener('click', function () {
        markSeen(ver, bld);
        forceReloadLatest(verKey(ver, bld));
      });
    }
  }

  function check(manual) {
    if (typeof fetch !== 'function') {
      if (manual) showCard(_manifestCache || { version: cfg.version, build: cfg.build }, { isUpToDate: true });
      return Promise.resolve(null);
    }
    if (!navigator.onLine && !manual) return Promise.resolve(null);
    var url = cfg.versionUrl + (cfg.versionUrl.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
    return fetch(url, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || typeof d !== 'object') return null;
        _manifestCache = d;
        var cmp = cmpVer(d.version, d.build, cfg.version, cfg.build);
        var remoteKey = verKey(d.version, d.build);
        var seenKey = '';
        var reloadedKey = '';
        try { seenKey = localStorage.getItem(cfg.storageKey) || ''; } catch (e) {}
        try { reloadedKey = sessionStorage.getItem('aupd_reloaded_' + cfg.storageKey) || ''; } catch (e) {}

        if (cmp > 0) {
          if (!manual && reloadedKey === remoteKey) return d;
          if (manual || _lastPromptedRemote !== remoteKey) {
            _lastPromptedRemote = remoteKey;
            showCard(d, { isRemoteNewer: true });
          }
        } else if (manual) {
          showCard(d, { isUpToDate: true });
        } else if (seenKey !== verKey(cfg.version, cfg.build)) {
          showCard(d, { isRemoteNewer: false });
        }
        return d;
      })
      .catch(function () {
        if (manual) {
          showCard({ version: cfg.version, build: cfg.build, notes: 'Sedang offline — aplikasi tetap berjalan normal pada versi yang tersimpan di perangkat.' }, { isUpToDate: true });
        }
        return null;
      });
  }

  function wireTriggerButtons() {
    var ids = ['checkUpdateFooterBtn', 'btn-check-update', 'btn-check-update-settings'];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.getAttribute('data-aupd-wired') === '1') return;
      el.setAttribute('data-aupd-wired', '1');
      el.addEventListener('click', function (ev) {
        if (id === 'checkUpdateFooterBtn' || id === 'btn-check-update') {
          ev.stopImmediatePropagation();
          check(true);
        }
      }, true);
    });
  }

  global.AppUpdateNotifier = {
    version: '1.0.0',
    config: cfg,
    check: check,
    showCard: showCard,
    openChangelog: openChangelog,
    dismiss: dismissCard,
    markSeen: markSeen
  };

  function boot() {
    wireTriggerButtons();
    if (typeof location !== 'undefined' && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      setTimeout(function () { check(false); }, cfg.autoCheckDelay);
      setInterval(function () { check(false); }, cfg.pollMs);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') check(false);
      });
    } else {
      var seen = '';
      try { seen = localStorage.getItem(cfg.storageKey) || ''; } catch (e) {}
      if (seen !== verKey(cfg.version, cfg.build)) {
        setTimeout(function () { showCard({ version: cfg.version, build: cfg.build, notes: 'Mode lokal aktif.' }, { isRemoteNewer: false }); }, 900);
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
