/* ============================================================================
 * MITRA SHOWCASE — Pilar 26 PAKETAPLIKASI.MD (Universal Drop-In Module)
 * Works standalone in any web app (26. SmartEdu One, 28. LAPORAN PIP, etc.)
 * Exposes window.MitraShowcase = { openModal, refresh, exportData, importData }
 * ============================================================================ */
(function (global) {
  'use strict';

  var scriptEl = document.currentScript || (function () {
    var s = document.querySelectorAll('script[src*="mitra-showcase"]');
    return s.length ? s[s.length - 1] : null;
  })();
  var TARGET_SEL = (scriptEl && scriptEl.getAttribute('data-target')) || '.logo-slider-wrap, #partner-slider-root';
  var LOGO_BASE = (scriptEl && scriptEl.getAttribute('data-logo-base')) || 'assets/logos/';
  var PREFIX = (scriptEl && scriptEl.getAttribute('data-storage-prefix')) || 'paketa_mitra_';
  var DEFAULT_NAME = (scriptEl && scriptEl.getAttribute('data-default-name')) || 'Ilyas, S.Pd.';
  var ROLE_LABEL = (scriptEl && scriptEl.getAttribute('data-role-label')) || 'Guru / Tim';
  var MAX_GAL = 6;
  var MAX_IMG_BYTES = 8 * 1024 * 1024;

  var KEYS = {
    photo: PREFIX + 'photo',
    name: PREFIX + 'name',
    show: PREFIX + 'show',
    label: PREFIX + 'label',
    frame: PREFIX + 'frame',
    gallery: PREFIX + 'gallery'
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function isSafeImg(u) {
    return typeof u === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(u);
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function initials(name) {
    var p = String(name || '').trim().split(/[\s,]+/).filter(Boolean);
    if (!p.length) return 'GS';
    if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
    return (p[0][0] + p[1][0]).toUpperCase();
  }

  function loadState() {
    var gal = [];
    try {
      var parsed = JSON.parse(lsGet(KEYS.gallery) || '[]');
      if (Array.isArray(parsed)) gal = parsed.filter(function (g) { return g && isSafeImg(g.photo); }).slice(0, MAX_GAL);
    } catch (e) {}
    var ft = String(lsGet(KEYS.frame) || 'gold');
    if (ft !== 'gold' && ft !== 'cyan' && ft !== 'merdeka') ft = 'gold';
    var ph = lsGet(KEYS.photo);
    return {
      photo: isSafeImg(ph) ? ph : '',
      name: String(lsGet(KEYS.name) || DEFAULT_NAME).slice(0, 48),
      showInMitra: lsGet(KEYS.show) !== '0',
      showLabel: lsGet(KEYS.label) !== '0',
      frameTheme: ft,
      gallery: gal
    };
  }

  function saveState(st) {
    lsSet(KEYS.photo, st.photo && isSafeImg(st.photo) ? st.photo : null);
    lsSet(KEYS.name, String(st.name || '').slice(0, 48));
    lsSet(KEYS.show, st.showInMitra ? '1' : '0');
    lsSet(KEYS.label, st.showLabel ? '1' : '0');
    lsSet(KEYS.frame, st.frameTheme || 'gold');
    lsSet(KEYS.gallery, JSON.stringify((st.gallery || []).filter(function (g) { return g && isSafeImg(g.photo); }).slice(0, MAX_GAL)));
    if (typeof global.onMitraShowcaseChange === 'function') {
      try { global.onMitraShowcaseChange(exportData()); } catch (e) {}
    }
  }

  function compressImage(file, size, quality, cb) {
    if (!file || !file.type || !file.type.startsWith('image/') || file.size > MAX_IMG_BYTES) return;
    var r = new FileReader();
    r.onload = function (ev) {
      var im = new Image();
      im.onload = function () {
        var side = Math.min(im.width, im.height);
        var c = document.createElement('canvas');
        c.width = size; c.height = size;
        c.getContext('2d').drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, size, size);
        cb(c.toDataURL('image/jpeg', quality));
      };
      im.src = String(ev.target.result || '');
    };
    r.readAsDataURL(file);
  }

  function ensureKeyframes(totalSlots) {
    var sid = 'msDynamicKeyframes';
    var styleEl = document.getElementById(sid);
    var dur = Math.max(24, totalSlots * 8);
    var pShowEnd = Math.min(92, (8.1 / dur) * 100);
    var p1 = +(pShowEnd * 0.11).toFixed(2);
    var p2 = +(pShowEnd * 0.33).toFixed(2);
    var p3 = +(pShowEnd * 0.50).toFixed(2);
    var p4 = +(pShowEnd * 0.67).toFixed(2);
    var p5 = +(pShowEnd * 0.85).toFixed(2);
    var p6 = +(pShowEnd).toFixed(2);
    var pi1 = +((0.68 / dur) * 100).toFixed(2);
    var pi2 = +((1.56 / dur) * 100).toFixed(2);
    var pi3 = +((2.40 / dur) * 100).toFixed(2);
    var kName = 'D' + totalSlots;
    var css =
      '@keyframes msLR' + kName + '{' +
        '0%{opacity:0;transform:translate3d(-12vw,calc(-50% + 5px),0) scale(.76) rotate(-7deg)}' +
        p1 + '%{opacity:1;transform:translate3d(8vw,calc(-50% - 4px),0) scale(1) rotate(-3deg)}' +
        p2 + '%{opacity:1;transform:translate3d(28vw,calc(-50% + 4px),0) scale(1.07) rotate(2deg)}' +
        p3 + '%{opacity:1;transform:translate3d(49vw,calc(-50% - 5px),0) scale(1.12) rotate(0deg)}' +
        p4 + '%{opacity:1;transform:translate3d(70vw,calc(-50% + 4px),0) scale(1.06) rotate(-2deg)}' +
        p5 + '%{opacity:1;transform:translate3d(90vw,calc(-50% - 4px),0) scale(.98) rotate(3deg)}' +
        p6 + '%{opacity:0;transform:translate3d(110vw,calc(-50% + 5px),0) scale(.76) rotate(7deg)}' +
        '100%{opacity:0;transform:translate3d(110vw,-50%,0) scale(.76)}' +
      '}' +
      '@keyframes msRL' + kName + '{' +
        '0%{opacity:0;transform:translate3d(110vw,calc(-50% + 5px),0) scale(.76) rotate(7deg)}' +
        p1 + '%{opacity:1;transform:translate3d(90vw,calc(-50% - 4px),0) scale(1) rotate(3deg)}' +
        p2 + '%{opacity:1;transform:translate3d(70vw,calc(-50% + 4px),0) scale(1.07) rotate(-2deg)}' +
        p3 + '%{opacity:1;transform:translate3d(49vw,calc(-50% - 5px),0) scale(1.12) rotate(0deg)}' +
        p4 + '%{opacity:1;transform:translate3d(28vw,calc(-50% + 4px),0) scale(1.06) rotate(2deg)}' +
        p5 + '%{opacity:1;transform:translate3d(8vw,calc(-50% - 4px),0) scale(.98) rotate(-3deg)}' +
        p6 + '%{opacity:0;transform:translate3d(-12vw,calc(-50% + 5px),0) scale(.76) rotate(-7deg)}' +
        '100%{opacity:0;transform:translate3d(-12vw,-50%,0) scale(.76)}' +
      '}' +
      '@keyframes msPop' + kName + '{' +
        '0%{opacity:0;transform:translate(-50%,-50%) scale(.1) rotate(0deg)}' +
        pi1 + '%{opacity:1;transform:translate(-50%,-50%) scale(1.05) rotate(28deg)}' +
        pi2 + '%{opacity:.72;transform:translate(-50%,-50%) scale(1.42) rotate(56deg)}' +
        pi3 + '%{opacity:0;transform:translate(-50%,-50%) scale(1.62) rotate(78deg)}' +
        '100%{opacity:0;transform:translate(-50%,-50%) scale(.1)}' +
      '}';
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = sid;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = css;
    return { dur: dur, kName: kName };
  }

  function buildStageHtml(st) {
    var baseLogos = [
      { src: LOGO_BASE + 'kab-mojokerto.png', alt: 'Logo Kabupaten Mojokerto', g1: 'rgba(250,204,21,.62)', g2: 'rgba(239,68,68,.35)', sc: '#fde047' },
      { src: LOGO_BASE + 'dies-natalis-44.png', alt: 'Logo Dies Natalis ke-44 SMPN 1 Gondang', g1: 'rgba(132,204,22,.58)', g2: 'rgba(249,115,22,.38)', sc: '#fb923c' },
      { src: LOGO_BASE + 'smpn1-gondang.png', alt: 'Logo SMPN 1 Gondang', g1: 'rgba(34,211,238,.58)', g2: 'rgba(249,115,22,.34)', sc: '#38bdf8' }
    ];
    var people = [];
    if (st.showInMitra) {
      if (isSafeImg(st.photo)) people.push({ name: st.name || DEFAULT_NAME, photo: st.photo });
      (st.gallery || []).forEach(function (g) {
        if (g && isSafeImg(g.photo)) people.push({ name: g.name || ROLE_LABEL, photo: g.photo });
      });
    }
    var total = baseLogos.length + people.length;
    var kf = ensureKeyframes(total);
    var icColors = [
      { left: '26%', c1: '#fde047', c2: '#fb7185' },
      { left: '50%', c1: '#38bdf8', c2: '#a855f7' },
      { left: '74%', c1: '#34d399', c2: '#facc15' },
      { left: '36%', c1: '#38bdf8', c2: '#fbbf24' }
    ];
    var html = '';
    for (var i = 0; i < total; i++) {
      var anim = 'animation:' + (i % 2 === 0 ? 'msLR' : 'msRL') + kf.kName + ' ' + kf.dur + 's cubic-bezier(0.37,0,0.63,1) ' + (i * 8) + 's infinite;';
      if (i < baseLogos.length) {
        var b = baseLogos[i];
        html += '<span class="ms-glide" style="--ms-glow:' + b.g1 + ';--ms-glow2:' + b.g2 + ';--ms-star-c:' + b.sc + ';' + anim + '"><img src="' + esc(b.src) + '" alt="' + esc(b.alt) + '" decoding="async"></span>';
      } else {
        var p = people[i - baseLogos.length];
        var pill = (st.showLabel && p.name) ? '<span class="ms-pill">' + esc(p.name) + '</span>' : '';
        html += '<span class="ms-glide is-person ms-frame-' + st.frameTheme + '" style="' + anim + '"><img src="' + p.photo + '" alt="Foto ' + esc(p.name) + '" decoding="async">' + pill + '</span>';
      }
    }
    for (var j = 0; j < total; j++) {
      var ic = icColors[j % icColors.length];
      html += '<span class="ms-star-pop" style="left:' + ic.left + ';--si-c1:' + ic.c1 + ';--si-c2:' + ic.c2 + ';animation:msPop' + kf.kName + ' ' + kf.dur + 's cubic-bezier(0.16,0.84,0.32,1) ' + (j * 8 + 7) + 's infinite;"></span>';
    }
    return html;
  }

  function buildFxHtml() {
    var sCls = ['ms-s1', 'ms-star-8 ms-s2', 'ms-s3', 'ms-star-8 ms-s4', 'ms-s5', 'ms-star-8 ms-s6', 'ms-s7', 'ms-star-8 ms-s8', 'ms-star-8 ms-s9', 'ms-s10', 'ms-star-8 ms-s11', 'ms-s12'];
    return '<span class="ms-beam ms-beam-1"></span><span class="ms-beam ms-beam-2"></span>' +
      ['ms-b1', 'ms-b2', 'ms-b3', 'ms-b4', 'ms-b5', 'ms-b6', 'ms-b7'].map(function (c) { return '<span class="ms-burst ' + c + '"></span>'; }).join('') +
      sCls.map(function (c) { return '<span class="ms-star ' + c + '"></span>'; }).join('');
  }

  function mountAll() {
    var hosts = document.querySelectorAll(TARGET_SEL);
    if (!hosts.length) return;
    var st = loadState();
    var stageHtml = buildStageHtml(st);
    hosts.forEach(function (host) {
      if (!host) return;
      host.classList.add('ms-host-active');
      if (!host.querySelector('.ms-fx-layer')) {
        var fx = document.createElement('div');
        fx.className = 'ms-fx-layer';
        fx.setAttribute('aria-hidden', 'true');
        fx.innerHTML = buildFxHtml();
        host.insertBefore(fx, host.firstChild);
      }
      var stage = host.querySelector('.ms-stage');
      if (!stage) {
        stage = document.createElement('div');
        stage.className = 'ms-stage';
        stage.setAttribute('aria-hidden', 'true');
        var mq = host.querySelector('.logo-marquee, .logo-marquee-viewport, .marquee-wrap');
        host.insertBefore(stage, mq || null);
      }
      stage.innerHTML = stageHtml;
      if (!host.querySelector('.ms-config-btn')) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ms-config-btn no-print';
        btn.title = 'Atur Foto Guru/Tim, Pita Nama, 3 Tema Bingkai & Galeri 6 Foto di Sinar Mitra';
        btn.innerHTML = '&#10024; Atur Foto Sinar';
        btn.addEventListener('click', openModal);
        host.appendChild(btn);
      }
    });
  }

  function openModal() {
    var old = document.getElementById('msConfigModalBack');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var st = loadState();
    var back = document.createElement('div');
    back.id = 'msConfigModalBack';
    back.className = 'ms-modal-back';
    function renderBody() {
      var avHtml = isSafeImg(st.photo) ? '<img src="' + st.photo + '" alt="Foto">' : esc(initials(st.name));
      var galHtml = (st.gallery || []).map(function (g, i) {
        return '<div class="ms-gal-chip"><img src="' + g.photo + '" alt="' + esc(g.name) + '"><span data-ms-ren="' + i + '" title="Klik ubah nama pita">' + esc(g.name || (ROLE_LABEL + ' ' + (i + 1))) + '</span><button type="button" data-ms-del="' + i + '" title="Hapus">&times;</button></div>';
      }).join('') || '<span class="ms-note" style="margin:0;">Belum ada foto tambahan.</span>';
      back.innerHTML =
        '<div class="ms-modal" role="dialog" aria-modal="true" aria-label="Atur Parade Foto Sinar Mitra">' +
          '<div class="ms-modal-head"><h3>&#10024; Parade Foto Sinar Mitra (Pilar 26)</h3><button type="button" class="ms-close" id="msClose">&times;</button></div>' +
          '<div class="ms-row">' +
            '<div class="ms-preview-av" id="msAvPrev">' + avHtml + '</div>' +
            '<input id="msNameInp" class="ms-inp" type="text" maxlength="48" placeholder="Nama pada pita terbang..." value="' + esc(st.name) + '">' +
          '</div>' +
          '<div class="ms-row">' +
            '<input id="msPhotoInp" type="file" accept="image/*" style="display:none;">' +
            '<label for="msPhotoInp" class="ms-btn ms-btn-p" style="cursor:pointer;">Pilih Foto Utama</label>' +
            (isSafeImg(st.photo) ? '<button type="button" class="ms-btn ms-btn-d" id="msPhotoDel">Hapus Foto</button>' : '') +
            '<label class="ms-chk"><input id="msShowChk" type="checkbox"' + (st.showInMitra ? ' checked' : '') + '> Tampil di Sinar</label>' +
            '<label class="ms-chk"><input id="msLabelChk" type="checkbox"' + (st.showLabel ? ' checked' : '') + '> Pita Nama</label>' +
          '</div>' +
          '<div class="ms-row"><span class="ms-note" style="margin:0;font-weight:700;">Tema Bingkai:</span>' +
            '<button type="button" class="ms-btn' + (st.frameTheme === 'gold' ? ' is-on' : '') + '" data-ms-frame="gold">Emas</button>' +
            '<button type="button" class="ms-btn' + (st.frameTheme === 'cyan' ? ' is-on' : '') + '" data-ms-frame="cyan">Cyan</button>' +
            '<button type="button" class="ms-btn' + (st.frameTheme === 'merdeka' ? ' is-on' : '') + '" data-ms-frame="merdeka">Merdeka</button>' +
          '</div>' +
          '<div style="border-top:1px solid rgba(148,163,184,.2);padding-top:10px;margin-top:6px;">' +
            '<div class="ms-row" style="margin-bottom:4px;">' +
              '<input id="msGalInp" type="file" accept="image/*" style="display:none;">' +
              '<label for="msGalInp" class="ms-btn" style="cursor:pointer;">+ Tambah Galeri ' + esc(ROLE_LABEL) + ' (Maks. 6)</label>' +
              '<button type="button" class="ms-btn" id="msExportBtn">Ekspor JSON</button>' +
              '<input id="msImportInp" type="file" accept="application/json" style="display:none;">' +
              '<label for="msImportInp" class="ms-btn" style="cursor:pointer;">Impor JSON</label>' +
            '</div>' +
            '<div class="ms-gal-list">' + galHtml + '</div>' +
            '<p class="ms-note">Foto dikompresi otomatis (160&times;160 JPEG) &amp; terbang bergantian tiap ~8 detik bersama 3 logo resmi (Kab. Mojokerto, Dies Natalis 44, SMPN 1 Gondang) + bintang meletus. Gunakan Ekspor/Impor JSON untuk sinkron cepat lintas perangkat.</p>' +
          '</div>' +
        '</div>';
      var commit = function (reRender) {
        saveState(st);
        mountAll();
        if (reRender) renderBody();
      };
      back.querySelector('#msClose').addEventListener('click', function () { back.remove(); });
      back.querySelector('#msNameInp').addEventListener('input', function (e) { st.name = e.target.value; commit(false); });
      back.querySelector('#msShowChk').addEventListener('change', function (e) { st.showInMitra = Boolean(e.target.checked); commit(false); });
      back.querySelector('#msLabelChk').addEventListener('change', function (e) { st.showLabel = Boolean(e.target.checked); commit(false); });
      back.querySelector('#msPhotoInp').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        compressImage(f, 200, 0.82, function (url) { st.photo = url; commit(true); });
      });
      var delMain = back.querySelector('#msPhotoDel');
      if (delMain) delMain.addEventListener('click', function () { st.photo = ''; commit(true); });
      back.querySelectorAll('[data-ms-frame]').forEach(function (b) {
        b.addEventListener('click', function () { st.frameTheme = b.getAttribute('data-ms-frame'); commit(true); });
      });
      back.querySelector('#msGalInp').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!f || (st.gallery || []).length >= MAX_GAL) return;
        compressImage(f, 160, 0.76, function (url) {
          var base = String(f.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 28);
          var nm = base || (ROLE_LABEL + ' ' + (st.gallery.length + 1));
          if (typeof global.prompt === 'function') {
            var asked = global.prompt('Nama pada pita terbang:', nm);
            if (asked !== null && String(asked).trim()) nm = String(asked).trim().slice(0, 32);
          }
          st.gallery.push({ id: 'mg_' + Date.now(), name: nm, photo: url });
          commit(true);
        });
      });
      back.querySelectorAll('[data-ms-del]').forEach(function (b) {
        b.addEventListener('click', function () {
          st.gallery.splice(Number(b.getAttribute('data-ms-del')), 1);
          commit(true);
        });
      });
      back.querySelectorAll('[data-ms-ren]').forEach(function (sp) {
        sp.addEventListener('click', function () {
          var idx = Number(sp.getAttribute('data-ms-ren'));
          if (!st.gallery[idx] || typeof global.prompt !== 'function') return;
          var next = global.prompt('Ubah nama pita:', st.gallery[idx].name || '');
          if (next === null) return;
          st.gallery[idx].name = String(next).trim().slice(0, 32) || (ROLE_LABEL + ' ' + (idx + 1));
          commit(true);
        });
      });
      back.querySelector('#msExportBtn').addEventListener('click', function () {
        var blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'foto-sinar-mitra.json';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      });
      back.querySelector('#msImportInp').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        var fr = new FileReader();
        fr.onload = function (ev) {
          try {
            var data = JSON.parse(String(ev.target.result || '{}'));
            importData(data);
            st = loadState();
            renderBody();
          } catch (err) {}
        };
        fr.readAsText(f);
      });
    }
    back.addEventListener('click', function (e) { if (e.target === back) back.remove(); });
    renderBody();
    document.body.appendChild(back);
  }

  function exportData() {
    var st = loadState();
    return {
      format: 'MITRA_SHOWCASE_V1',
      showInMitra: st.showInMitra,
      showLabel: st.showLabel,
      frameTheme: st.frameTheme,
      teacherName: st.name,
      teacherPhoto: st.photo,
      gallery: st.gallery,
      updatedAt: Date.now()
    };
  }

  function importData(obj) {
    if (!obj || typeof obj !== 'object') return false;
    var st = loadState();
    if (obj.showInMitra !== undefined) st.showInMitra = Boolean(obj.showInMitra);
    if (obj.showLabel !== undefined) st.showLabel = Boolean(obj.showLabel);
    if (obj.frameTheme === 'gold' || obj.frameTheme === 'cyan' || obj.frameTheme === 'merdeka') st.frameTheme = obj.frameTheme;
    if (typeof obj.teacherName === 'string') st.name = obj.teacherName.slice(0, 48);
    if (obj.teacherPhoto === '' || isSafeImg(obj.teacherPhoto)) st.photo = obj.teacherPhoto;
    if (Array.isArray(obj.gallery)) {
      st.gallery = obj.gallery.filter(function (g) { return g && isSafeImg(g.photo); }).slice(0, MAX_GAL);
    }
    saveState(st);
    mountAll();
    return true;
  }

  var obsTimer = null;
  function init() {
    mountAll();
    if (typeof MutationObserver === 'function' && document.body) {
      var obs = new MutationObserver(function () {
        if (obsTimer) clearTimeout(obsTimer);
        obsTimer = setTimeout(function () {
          var hosts = document.querySelectorAll(TARGET_SEL);
          for (var i = 0; i < hosts.length; i++) {
            if (!hosts[i].querySelector('.ms-stage')) { mountAll(); break; }
          }
        }, 120);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.MitraShowcase = {
    version: '1.0.0',
    refresh: mountAll,
    openModal: openModal,
    exportData: exportData,
    importData: importData
  };
})(window);
