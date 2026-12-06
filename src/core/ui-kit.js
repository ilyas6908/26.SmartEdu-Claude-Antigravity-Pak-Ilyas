/**
 * 26. SmartEdu_Claude-Antigravity — UI Kit & Inline SVG Vector Icons
 * Menjamin tampilan Anti-AI yang bersih, tajam, bebas emoji berlebihan,
 * dan 100% bebas ketergantungan CDN FontAwesome saat mode offline.
 */
(function (global) {
  'use strict';

  var SVG_PATHS = {
    'gauge-high': '<path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    'user-check': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    'calendar-check': '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/>',
    'table-cells': '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>',
    'clipboard-check': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    'award': '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    'folder-open': '<path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2"/>',
    'file-lines': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    'school': '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    'chalkboard': '<rect x="2" y="4" width="20" height="12" rx="2"/><path d="M6 20h12"/><path d="M12 16v4"/>',
    'book': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    'calendar-days': '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    'users': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'user-shield': '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v4c0 2.5-1.5 4-3 5-1.5-1-3-2.5-3-5V8l3-1.5z"/>',
    'wand-magic-sparkles': '<path d="m15 4-1 1 4 4 1-1a2.828 2.828 0 1 0-4-4z"/><path d="m13 6-9 9a2.828 2.828 0 1 0 4 4l9-9"/><path d="m5 6 1-3 1 3 3 1-3 1-1 3-1-3-3-1z"/>',
    'database': '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    'clipboard-list': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    'tower-broadcast': '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>',
    'pen-to-square': '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    'chart-column': '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    'life-ring': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.93" y1="4.93" x2="9.17" y2="9.17"/><line x1="14.83" y1="14.83" x2="19.07" y2="19.07"/><line x1="14.83" y1="9.17" x2="19.07" y2="4.93"/><line x1="4.93" y1="19.07" x2="9.17" y2="14.83"/>',
    'shield-halved': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    'gear': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    'clock-rotate-left': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    'camera': '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    'scan': '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/>',
    'key': '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    'bars': '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    'plus': '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    'trash': '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'pen': '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    'print': '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    'rotate': '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    'right-from-bracket': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    'floppy-disk': '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    'lock': '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'eye': '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    'copy': '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    'check': '<polyline points="20 6 9 17 4 12"/>',
    'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    'circle-info': '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    'triangle-exclamation': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    'cloud-check': '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><path d="m9 13 2 2 4-4"/>',
    'cloud-arrow-up': '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/><polyline points="12 16 12 10"/><polyline points="9 13 12 10 15 13"/>',
    'moon': '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    'sun': '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>',
    'smartphone': '<rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    'grid': '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
    'chevron-right': '<polyline points="9 18 15 12 9 6"/>',
    'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    'arrow-up': '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    'arrow-down': '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
    'xmark': '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'flag': '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    'id-card': '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4"/><path d="M14 14h4"/>',
    'paper-plane': '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    'shuffle': '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    'rocket': '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>'
  };

  var ALIAS = {
    'file-excel': 'table-cells',
    'file-pdf': 'file-lines',
    'file-word': 'file-lines',
    'file-import': 'upload',
    'file-circle-plus': 'plus',
    'cloud-arrow-down': 'download',
    'box-archive': 'folder-open',
    'chart-pie': 'chart-column',
    'chart-simple': 'chart-column',
    'diagram-project': 'grid',
    'table-list': 'clipboard-list',
    'list-check': 'clipboard-check',
    'calculator': 'clipboard-check',
    'calendar': 'calendar-days',
    'clock': 'clock-rotate-left',
    'rotate-left': 'rotate',
    'spinner': 'rotate',
    'circle-xmark': 'xmark',
    'user-graduate': 'users',
    'clipboard': 'clipboard-list',
    'link': 'cloud-check',
    'google': 'cloud-check',
    'whatsapp': 'paper-plane',
    'pause': 'clock-rotate-left',
    'arrow-up-right-from-square': 'arrow-right'
  };

  function ico(name, size) {
    var sz = size || 16;
    var key = SVG_PATHS[name] ? name : (ALIAS[name] || 'circle-info');
    var body = SVG_PATHS[key] || SVG_PATHS['circle-info'];
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;vertical-align:-0.15em">' + body + '</svg>';
  }

  /** Konversi otomatis elemen <i class="fa-..."> menjadi SVG vektor lokal. */
  function hydrateIcons(root) {
    if (!root || !root.querySelectorAll) return;
    var nodes = root.querySelectorAll('i[class*="fa-"]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var cls = el.className || '';
      var m = cls.match(/fa-([a-z0-9-]+)/g) || [];
      var iconName = 'circle-info';
      for (var j = 0; j < m.length; j++) {
        var cand = m[j].slice(3);
        if (cand !== 'solid' && cand !== 'regular' && cand !== 'brands' && cand !== 'spin') {
          iconName = cand;
          break;
        }
      }
      var wrap = document.createElement('span');
      wrap.className = 'nav-ico';
      wrap.innerHTML = ico(iconName, 16);
      if (el.parentNode) el.parentNode.replaceChild(wrap, el);
    }
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }

  function fmtDate(d) {
    if (!d) return '-';
    var s = String(d).slice(0, 10).split('-');
    if (s.length !== 3) return String(d);
    return s[2] + '/' + s[1] + '/' + s[0];
  }

  function fmtDT(d) {
    if (!d) return '-';
    try {
      return new Date(d).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' });
    } catch (e) { return String(d); }
  }

  function toast(msg, type) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () {
      t.style.opacity = '0';
      t.style.transition = '.25s';
      setTimeout(function () { if (t.parentNode) t.remove(); }, 260);
    }, type === 'err' ? 5200 : 2800);
  }

  function busy(on, msg) {
    var el = document.getElementById('busy');
    if (!el) return;
    el.classList.toggle('hidden', !on);
    var m = document.getElementById('busymsg');
    if (m) m.textContent = msg || 'Memproses...';
  }

  function pageHead(title, sub, actions) {
    return '<div class="pagehead"><div><h2>' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (actions ? '<div class="row-wrap">' + actions + '</div>' : '') + '</div>';
  }

  function modal(opts) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    var okTxt = opts.okLabel || 'Simpan';
    var cancelTxt = opts.cancelLabel || 'Batal';
    var html = '<div class="mback" id="mback"><div class="mbox' + (opts.wide ? ' wide' : '') + '">' +
      '<div class="mhead"><h3>' + esc(opts.title || 'Dialog') + '</h3><button class="mx" type="button" id="mclose" aria-label="Tutup">' + ico('xmark', 18) + '</button></div>' +
      '<div class="mbody">' + (opts.body || '') + '</div>' +
      (opts.noFooter ? '' : '<div class="mfoot"><button class="btn" type="button" id="mcancel">' + esc(cancelTxt) + '</button>' + (opts.onOk ? '<button class="btn btn-p" type="button" id="mok">' + esc(okTxt) + '</button>' : '') + '</div>') +
      '</div></div>';
    root.innerHTML = html;
    hydrateIcons(root);
    document.body.classList.add('noscroll');
    function close() {
      root.innerHTML = '';
      document.body.classList.remove('noscroll');
      if (opts.onClose) opts.onClose();
    }
    var mclose = document.getElementById('mclose');
    var mcancel = document.getElementById('mcancel');
    var mback = document.getElementById('mback');
    if (mclose) mclose.onclick = close;
    if (mcancel) mcancel.onclick = close;
    if (mback) mback.onclick = function (e) { if (e.target === mback) close(); };
    var mok = document.getElementById('mok');
    if (mok && opts.onOk) {
      mok.onclick = function () {
        mok.disabled = true;
        Promise.resolve().then(function () { return opts.onOk(); }).then(function (keepOpen) {
          if (keepOpen !== false) close();
          else mok.disabled = false;
        }).catch(function (err) {
          mok.disabled = false;
          toast((err && err.message) || String(err), 'err');
        });
      };
    }
    if (opts.onOpen) opts.onOpen(root, close);
    return { close: close, root: root };
  }

  function confirmBox(msg, onYes) {
    modal({
      title: 'Konfirmasi',
      body: '<p style="margin:8px 0">' + esc(msg) + '</p>',
      okLabel: 'Ya, Lanjutkan',
      onOk: function () { return onYes(); }
    });
  }

  /* Deteksi Perangkat & PWA Install Helper (Android / iOS / Tablet / Desktop) */
  var deferredPrompt = null;
  global.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var btn = document.getElementById('hdr-install');
    if (btn) btn.classList.remove('hidden');
  });

  function isStandalone() {
    return (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) || global.navigator.standalone === true;
  }

  function isIOS() {
    return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function promptInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      return deferredPrompt.userChoice.catch(function () {}).then(function () {
        deferredPrompt = null;
        var btn = document.getElementById('hdr-install');
        if (btn) btn.classList.add('hidden');
      });
    }
    if (isIOS()) {
      modal({
        title: 'Pasang di iPhone / iPad (iOS)',
        body: '<ol style="padding-left:18px;margin:8px 0;line-height:1.7"><li>Pastikan halaman ini dibuka menggunakan browser <b>Safari</b>.</li><li>Ketuk ikon <b>Bagikan (Share)</b> di bilah bawah/atas Safari.</li><li>Pilih <b>Tambahkan ke Layar Utama (Add to Home Screen)</b>.</li><li>Ketuk <b>Tambah</b>. Ikon <b>26. SmartEdu_Claude-Antigravity</b> akan muncul seperti aplikasi native.</li></ol>',
        noFooter: true
      });
    } else {
      modal({
        title: 'Cara Pasang Aplikasi (PWA)',
        body: '<p class="hint">Aplikasi ini dapat dipasang di HP Android, Tablet, Laptop Windows, dan Mac:</p><ul style="padding-left:18px;line-height:1.7"><li><b>Android (Chrome):</b> Ketuk menu titik tiga di kanan atas, lalu pilih <b>Pasang aplikasi / Tambahkan ke layar utama</b>.</li><li><b>PC / Laptop (Chrome / Edge):</b> Klik ikon instalasi di ujung kanan kolom alamat URL, atau buka menu browser lalu pilih <b>Instal 26. SmartEdu_Claude-Antigravity</b>.</li></ul>',
        noFooter: true
      });
    }
    return Promise.resolve();
  }

  function pwaInstallCard() {
    var msg;
    if (isStandalone()) {
      msg = '<span class="badge b-green">' + ico('circle-check', 13) + ' Terpasang</span> Aplikasi sudah berjalan dalam mode terinstal (Standalone).';
    } else if (deferredPrompt) {
      msg = 'Pasang aplikasi ini ke layar utama agar dapat dibuka langsung seperti aplikasi native dan siap offline.<div style="margin-top:10px"><button class="btn btn-p" type="button" onclick="SEUi.promptInstall()">' + ico('smartphone', 15) + ' Pasang Aplikasi Sekarang</button></div>';
    } else if (isIOS()) {
      msg = '<b>Pengguna iPhone / iPad (iOS):</b> Buka lewat <b>Safari</b>, ketuk ikon <b>Bagikan (Share)</b>, lalu pilih <b>Tambahkan ke Layar Utama</b>.<div style="margin-top:8px"><button class="btn sm" type="button" onclick="SEUi.promptInstall()">Lihat Panduan iOS</button></div>';
    } else {
      msg = 'Buka lewat Chrome/Edge di Android, Tablet, atau Laptop untuk memasang ke layar utama / menu Start.<div style="margin-top:8px"><button class="btn sm" type="button" onclick="SEUi.promptInstall()">Panduan Instalasi</button></div>';
    }
    return '<div class="card"><h3>' + ico('smartphone', 16) + ' Pasang di Multi-Device (HP, Tablet, iOS, PC)</h3><p class="hint" style="margin-top:6px">' + msg + '</p></div>';
  }

  global.SEUi = {
    ico: ico,
    hydrateIcons: hydrateIcons,
    esc: esc,
    nl2br: nl2br,
    fmtDate: fmtDate,
    fmtDT: fmtDT,
    toast: toast,
    busy: busy,
    pageHead: pageHead,
    modal: modal,
    confirmBox: confirmBox,
    isStandalone: isStandalone,
    isIOS: isIOS,
    canInstallPrompt: function () { return !!deferredPrompt; },
    promptInstall: promptInstall,
    pwaInstallCard: pwaInstallCard
  };
})(window);
