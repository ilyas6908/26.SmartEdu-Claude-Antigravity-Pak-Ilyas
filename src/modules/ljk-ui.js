/**
 * 26. SmartEdu_Claude-Antigravity — Modul Antarmuka Koreksi LJK OMR
 * Seluruh fitur 25. Koreksi LJK terintegrasi penuh dengan SmartEdu & Offline-First IndexedDB.
 * Powered by Ilyas Auliya Alqarany Spensago @2026
 */
(function (global) {
  'use strict';

  var E = global.LjkEngine;
  var UI = global.SEUi;
  var API = global.SEApi;
  var ST = global.SEStorage;

  var S = E.defaultState();
  var B = E.buildBubbles(S);
  var loadedScope = '';
  var smartRoster = [];
  var smartClasses = [];
  var smartSubjects = [];
  var syncTimer = null;

  /* ---- Runtime OMR Scanner State ---- */
  var D = null, orig = null, cur = null, queue = [], pts = [], im = null, sc0 = 1;
  var aut = null, tmode = false, tmpl = { b: [], p: [] };
  var turIdx = 0;

  function scopeKey() {
    var ctx = global.SEApp && global.SEApp.user ? global.SEApp.user : null;
    return ctx ? ('ljk26_' + (ctx.id || ctx.name || 'guru')) : 'ljk26_offline';
  }

  function loadLocal() {
    var sk = scopeKey();
    if (loadedScope === sk) return Promise.resolve(S);
    return ST.get(sk).then(function (data) {
      if (!data) {
        try {
          var legacy = global.localStorage.getItem('ljk1');
          if (legacy) data = JSON.parse(legacy);
        } catch (e) {}
      }
      var def = E.defaultState();
      if (data && typeof data === 'object') {
        Object.keys(def).forEach(function (k) {
          if (data[k] !== undefined) S[k] = data[k];
        });
        S.cfg = Object.assign(def.cfg, data.cfg || {});
      } else {
        S = def;
      }
      S.tpl = S.tpl || [];
      S.sis = S.sis || [];
      S.kat = S.kat || {};
      S.katLog = S.katLog || [];
      S.lock = S.lock || {};
      S.audit = S.audit || [];
      S.bank = S.bank || [];
      S.at = S.at || 'std';
      if (/^SMP Negeri 1 Gondang$/i.test(S.cfg.sekolah)) S.cfg.sekolah = 'SMPN 1 GONDANG';
      B = E.buildBubbles(S);
      loadedScope = sk;
      return S;
    });
  }

  function applyBootDefaults(boot) {
    if (!boot) return;
    if (boot.school) {
      if (!S.cfg.sekolah || S.cfg.sekolah === 'SMPN 1 GONDANG') {
        S.cfg.sekolah = boot.school.school_name || S.cfg.sekolah;
      }
      if (boot.school.academic_year) S.cfg.tp = boot.school.academic_year;
      if (boot.school.semester) S.cfg.sem = boot.school.semester;
      if (boot.school.headmaster_name) S.cfg.kepsek = boot.school.headmaster_name;
      if (boot.school.headmaster_nip) S.cfg.nipK = boot.school.headmaster_nip;
    }
    if (boot.name && (!S.cfg.guru || S.cfg.guru === 'ILYAS, S.Pd.')) S.cfg.guru = boot.name;
    if (boot.nip && !S.cfg.nipG) S.cfg.nipG = boot.nip;
    if (boot.classes) smartClasses = boot.classes;
    if (boot.subjects) smartSubjects = boot.subjects;
  }

  function saveState(skipCloud) {
    S.ts = Date.now();
    ST.set(scopeKey(), S);
    if (!skipCloud) scheduleCloudSync();
  }

  function scheduleCloudSync() {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      if (navigator.onLine) syncToCloud(true);
      else ST.queuePush({ type: 'ljkSync', ts: Date.now() });
    }, 2500);
  }

  function syncToCloud(silent) {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) {
      if (!silent) UI.toast('Mode Offline aktif: data tersimpan aman di perangkat. Masuk ke server sekolah untuk sinkron ke Google Sheets.', 'err');
      return Promise.resolve(false);
    }
    var list = getAllScored();
    var rows = list.map(function (h) {
      var n = h.n;
      return [h.nama, h.kelas, h.mapel, h.pk || 'A', h.tgl || '', n.p, n.q, n.s, n.u, h.fin, ketN(h.fin)];
    });
    var items = list.map(function (h) {
      return {
        id: h.id, studentId: h.studentId || '', nis: h.nis || '', nama: h.nama,
        kelas: h.kelas, mapel: h.mapel, pk: h.pk || 'A', tgl: h.tgl || '',
        skorAwal: h.n.tot, skorAkhir: h.fin,
        katrol: E.katCfg(S, h.mapel, h.kelas) || {},
        rem: h.rem || {}, a: h.a, foto: h.foto || ''
      };
    });
    var payload = {
      json: JSON.stringify(S),
      rows: rows,
      items: items,
      meta: {
        sekolah: S.cfg.sekolah, guru: S.cfg.guru, nipG: S.cfg.nipG,
        kepsek: S.cfg.kepsek, nipK: S.cfg.nipK, tp: S.cfg.tp, sem: S.cfg.sem
      }
    };
    if (!silent) setMsg('Menyinkronkan ke Google Sheets...');
    return API.call(token, 'ljkSync', payload).then(function () {
      setMsg('Tersinkron ke Google Sheets pada ' + new Date().toLocaleTimeString('id-ID'));
      if (!silent) UI.toast('Data LJK berhasil disinkronkan ke Google Sheets.', 'ok');
      if (typeof global.SEApp.refreshSyncBadge === 'function') global.SEApp.refreshSyncBadge();
      return true;
    }).catch(function (err) {
      ST.queuePush({ type: 'ljkSync', ts: Date.now() });
      if (!silent) UI.toast('Gagal sinkron: ' + err.message, 'err');
      setMsg('Menunggu koneksi untuk sinkronisasi otomatis.');
      return false;
    });
  }

  function pullFromCloud(manual) {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) {
      if (manual) UI.toast('Server Google Apps Script belum terhubung.', 'err');
      return Promise.resolve(false);
    }
    if (manual) UI.busy(true, 'Memuat data LJK & daftar siswa...');
    return API.call(token, 'ljkPull', {}).then(function (res) {
      if (res.roster && res.roster.length) {
        smartRoster = res.roster;
        if (!S.sis.length || manual) {
          S.sis = res.roster.map(function (r) { return { no: r.nis || '', nama: r.nama, kelas: r.kelas || '', id: r.id }; });
        }
      }
      if (res.classes) smartClasses = res.classes;
      if (res.subjects) smartSubjects = res.subjects;
      if (res.stateJson) {
        try {
          var remote = JSON.parse(res.stateJson);
          if (manual || ((remote.ts || 0) > (S.ts || 0))) {
            var def = E.defaultState();
            S.cfg = Object.assign(def.cfg, remote.cfg || {});
            ['keys', 'hasil', 'tpl', 'sis', 'thr', 'tv', 'at', 'lp', 'pk', 'kertas', 'ori', 'fm', 'bank', 'foto', 'lw', 'kat', 'katLog', 'pen', 'remCap', 'lock', 'audit'].forEach(function (k) {
              if (remote[k] !== undefined) S[k] = remote[k];
            });
            S.ts = remote.ts || Date.now();
            B = E.buildBubbles(S);
            ST.set(scopeKey(), S);
            if (manual) UI.toast('Data LJK & roster berhasil dimuat dari Google Sheets.', 'ok');
          } else if ((S.ts || 0) > (remote.ts || 0)) {
            syncToCloud(true);
          }
        } catch (e) {}
      } else if (!manual && S.hasil.length) {
        syncToCloud(true);
      }
      if (manual) UI.busy(false);
      return true;
    }).catch(function (err) {
      if (manual) { UI.busy(false); UI.toast(err.message, 'err'); }
      return false;
    });
  }

  function flushOfflineQueue() {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer() || !navigator.onLine) return Promise.resolve();
    return ST.queueAll().then(function (items) {
      if (!items.length) return;
      return syncToCloud(true).then(function (ok) {
        if (!ok) return;
        return Promise.all(items.map(function (it) { return ST.queueDelete(it.id); }));
      });
    });
  }

  /* ---- Helpers ---- */
  function esc(s) { return UI.esc(s); }
  function fm1(v) { return Number.isInteger(v) ? String(v) : Number(v).toFixed(1); }
  function f2(x, d) { return Number(x).toFixed(d === undefined ? 2 : d); }
  function PENG() { return +S.pen || 90; }
  function ketN(n) { return n >= PENG() ? 'Pengayaan' : (n >= Number(S.cfg.kkm || 75) ? 'Tuntas' : 'Remedial'); }
  function barHtml(p, c) {
    var pct = Math.max(0, Math.min(100, p));
    return '<div class="bar"><i style="width:' + pct + '%;' + (c ? 'background:' + c : '') + '"></i></div>';
  }
  function setMsg(t) {
    var el = document.getElementById('ljk-msg');
    if (el) el.textContent = t;
  }
  function kopLines() {
    return ['PEMERINTAH KABUPATEN MOJOKERTO', 'DINAS PENDIDIKAN', String(S.cfg.sekolah || 'SMPN 1 GONDANG').toUpperCase()];
  }
  function fmtT(i) {
    if (!i || i.indexOf('-') < 0) return i || '-';
    var p = i.split('-');
    return p[2] + '-' + p[1] + '-' + p[0];
  }
  function tgIso(c) {
    if (!c || /-/.test(c)) return '';
    var d = +c.slice(0, 2), m = +c.slice(2, 4);
    return (d < 1 || d > 31 || m < 1 || m > 12) ? '' : ('20' + c.slice(4, 6) + '-' + c.slice(2, 4) + '-' + c.slice(0, 2));
  }
  function tgR(L) {
    var seen = {}, out = [];
    L.forEach(function (x) { if (x.tgl && !seen[x.tgl]) { seen[x.tgl] = 1; out.push(x.tgl); } });
    out.sort();
    return out.length ? out.map(fmtT).join(', ') : (S.cfg.tgl || '-');
  }
  function getAllScored() {
    return E.katrolApply(S, S.hasil.map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk)) });
    }));
  }
  function getFilteredScored() {
    return E.katrolApply(S, S.hasil.filter(function (h) {
      return S.fm === 'all' || h.mapel === S.fm;
    }).map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk)) });
    }));
  }

  function mapelOptions(selected) {
    return E.MP.map(function (m) {
      return '<option value="' + esc(m) + '"' + (m === selected ? ' selected' : '') + '>' + esc(m) + '</option>';
    }).join('');
  }

  var MT = {
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    csv: 'text/csv',
    json: 'application/json'
  };

  function ensureLjkLibs(keys, check, label, fn) {
    if (check()) return fn();
    if (typeof global.SELoadLibs !== 'function') return UI.toast('Pustaka ' + label + ' belum termuat.', 'err');
    UI.busy(true, 'Menyiapkan pustaka ' + label + '...');
    return global.SELoadLibs(keys).then(function () {
      UI.busy(false);
      if (!check()) return UI.toast('Pustaka ' + label + ' gagal dimuat.', 'err');
      return fn();
    }, function (e) { UI.busy(false); UI.toast(e.message, 'err'); });
  }

  function downloadBlob(name, data) {
    var ex = String(name).split('.').pop();
    var b = new Blob([data], { type: MT[ex] || 'application/octet-stream' });
    if (UI.isIOS() && navigator.canShare && global.File) {
      var file = new File([b], name, { type: b.type });
      if (navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: name }).then(function () {
          UI.toast('Berkas dibagikan: ' + name, 'ok');
        }).catch(function (e) {
          if (e && e.name === 'AbortError') return;
          fallbackDownload(b, name);
        });
      }
    }
    fallbackDownload(b, name);
    return Promise.resolve();
  }

  function fallbackDownload(b, name) {
    try {
      var u = URL.createObjectURL(b);
      var a = document.createElement('a');
      a.href = u; a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      UI.toast('Berkas diunduh: ' + name, 'ok');
    } catch (e) {
      UI.toast('Gagal mengunduh berkas.', 'err');
    }
  }

  /* ---- Audit & Lock Kunci ---- */
  function addAudit(aksi, ket) {
    S.audit = S.audit || [];
    var last = S.audit[S.audit.length - 1];
    if (last && last.aksi === aksi && last.ket === ket && (Date.now() - last.t < 30000)) return;
    S.audit.push({ t: Date.now(), oleh: S.cfg.guru || '-', aksi: aksi, ket: ket });
    if (S.audit.length > 300) S.audit.shift();
  }
  function lkKey() { return S.pk === 'B' ? (S.cfg.mapel + '|B') : S.cfg.mapel; }
  function isKeyLocked() { return !!(S.lock && S.lock[lkKey()]); }
  function auditKeyChange(desc) {
    var n = S.hasil.filter(function (h) { return h.mapel === S.cfg.mapel && (h.pk || 'A') === (S.pk || 'A'); }).length;
    if (n) addAudit('Ubah kunci', S.cfg.mapel + ' paket ' + (S.pk || 'A') + ': ' + desc + ' (' + n + ' hasil terhitung ulang)');
  }
  var LOCK_MSG = 'Kunci terkunci. Buka kunci di bagian atas dengan alasan untuk mengubahnya.';

  /* ==================================================================
     TAB 1: PINDAI LJK & ENTRI MANUAL (`ljk-scan`)
     ================================================================== */
  function actBubble(b, k) {
    if (b.t === 'pg') return b.n < k.nPG;
    if (b.t === 'kk') return b.n < k.nKK;
    if (b.t === 'bs') return b.n < k.nBS;
    return true;
  }

  function bubbleState(b, a, k) {
    if (b.t === 'pg') return [a.pg[b.n] === 'ABCD'[b.i], k.pg[b.n] === 'ABCD'[b.i], !!k.pg[b.n]];
    if (b.t === 'kk') return [a.kk[b.n].indexOf(b.i) >= 0, k.kk[b.n].indexOf(b.i) >= 0, k.kk[b.n].length > 0];
    if (b.t === 'bs') return [a.bs[b.n][b.r] === 'BS'[b.i], k.bs[b.n][b.r] === 'BS'[b.i], !!k.bs[b.n][b.r]];
    if (b.t === 'no') return [a.no[b.n] == b.i, false, false];
    if (b.t === 'tg') return [(a.tg || '------')[b.n] == b.i, false, false];
    return [a.mp === b.i, false, false];
  }

  function curKey() { return E.KP(S, E.MP[cur.cm], cur.pk); }

  function renderScanView(c) {
    c.innerHTML =
      UI.pageHead('Pindai & Koreksi LJK', 'Pindai foto LJK dengan kamera/galeri secara offline di perangkat atau entri jawaban manual.',
        '<button class="btn" type="button" id="ljk-btn-sync">' + UI.ico('cloud-arrow-up', 15) + ' Sinkron Cloud</button>') +
      '<div class="card">' +
      '<h3>' + UI.ico('camera', 16) + ' Sumber Lembar Jawaban</h3>' +
      '<div class="row-wrap" style="margin-top:8px">' +
      '<button class="btn btn-p" type="button" id="ljk-cam-btn">' + UI.ico('camera', 16) + ' Ambil Foto</button>' +
      '<button class="btn btn-sky" type="button" id="ljk-gal-btn">' + UI.ico('upload', 16) + ' Pilih dari Galeri</button>' +
      '<button class="btn" type="button" id="ljk-man-btn">' + UI.ico('pen-to-square', 16) + ' Entri Manual</button>' +
      '</div>' +
      '<input id="ljk-fc" type="file" accept="image/*" capture="environment" hidden>' +
      '<input id="ljk-fg" type="file" accept="image/*" multiple hidden>' +
      '<p class="hint" style="margin-top:8px">Bisa memilih banyak foto sekaligus. Pengolahan citra berjalan 100% di perangkat Anda tanpa mengunggah foto mentah ke server.</p>' +
      '</div>' +
      '<div class="card" id="ljk-step" hidden>' +
      '<h3 id="ljk-stx">Menandai sudut kertas</h3>' +
      '<div class="ljk-sc"><canvas id="ljk-cv"></canvas></div>' +
      '<div class="row-wrap" style="margin-top:10px">' +
      '<button class="btn btn-g" id="ljk-ba" type="button" hidden>' + UI.ico('check', 15) + ' Pakai Sudut Otomatis</button>' +
      '<button class="btn" id="ljk-full" type="button">Foto Sudah Rata (Penuh)</button>' +
      '<button class="btn" id="ljk-skip1" type="button">Lewati</button>' +
      '</div></div>' +
      '<div class="card" id="ljk-tp" hidden>' +
      '<h3>Template Baru dari Foto</h3><p class="hint" id="ljk-tph"></p>' +
      '<div class="ljk-sc z"><canvas id="ljk-tc" width="1132" height="1600"></canvas></div>' +
      '<div class="grid3" style="margin-top:10px">' +
      '<div><label>Jumlah soal pada blok</label><input id="ljk-tqn" type="number" min="1" max="60" value="10"></div>' +
      '<div><label>Jumlah pilihan (A sampai D)</label><input id="ljk-tqm" type="number" min="2" max="4" value="4"></div>' +
      '<div><label>Nomor soal pertama blok</label><input id="ljk-tqs" type="number" min="1" value="1"></div>' +
      '</div>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn btn-p" type="button" id="ljk-tadd">Tambah Blok</button><button class="btn" type="button" id="ljk-tundo">Urungkan</button></div>' +
      '<label>Nama template</label><input id="ljk-tqname" placeholder="mis. LJK PTS 40 PG">' +
      '<div class="row-wrap" style="margin-top:10px"><button class="btn btn-g" type="button" id="ljk-tsave">Simpan Template</button><button class="btn" type="button" id="ljk-tcancel">Batal</button></div>' +
      '</div>' +
      '<div class="card" id="ljk-res" hidden>' +
      '<div class="row-wrap" style="justify-content:space-between;align-items:center">' +
      '<div><div class="ljk-big" id="ljk-tot">0</div><div class="hint" id="ljk-det"></div></div>' +
      '<button class="btn" id="ljk-bz" type="button">Perbesar / Normal</button>' +
      '</div>' +
      '<p class="hint" id="ljk-hz">Ketuk bulatan pada gambar untuk mengoreksi hasil baca. Hijau benar, merah salah, garis putus-putus kunci yang tidak dihitamkan.</p>' +
      '<div id="ljk-rv" role="status"></div>' +
      '<div id="ljk-ent" hidden></div>' +
      '<div class="row-wrap" id="ljk-rb" style="margin:8px 0">' +
      '<span class="hint" style="margin:0">Baca ulang:</span>' +
      '<button class="btn sm" type="button" data-sens="0">Lebih Peka</button>' +
      '<button class="btn sm" type="button" data-sens="1">Normal</button>' +
      '<button class="btn sm" type="button" data-sens="2">Kurang Peka</button>' +
      '</div>' +
      '<div class="ljk-sc w"><canvas id="ljk-wc" width="1132" height="1600"></canvas></div>' +
      '<div class="grid3" style="margin-top:12px">' +
      '<div><label>Nama peserta</label><input id="ljk-nm" list="ljk-dsis" autocomplete="off"><datalist id="ljk-dsis"></datalist></div>' +
      '<div><label>Kelas</label><input id="ljk-kl"></div>' +
      '<div><label>Nomor peserta (terbaca)</label><input id="ljk-np" readonly></div>' +
      '<div><label>Mata pelajaran (kunci)</label><select id="ljk-cm"></select></div>' +
      '<div><label>Paket soal</label><select id="ljk-pk"><option>A</option><option>B</option></select></div>' +
      '<div><label>Tanggal ujian</label><input id="ljk-tgl" type="date"></div>' +
      '<div><label>Nilai uraian (maks <span id="ljk-mu">20</span>)</label><input id="ljk-ur" type="number" min="0" step="0.5" value="0"></div>' +
      '</div>' +
      '<div id="ljk-isi"></div>' +
      '<div class="row-wrap" style="margin-top:14px">' +
      '<button class="btn btn-p" type="button" id="ljk-simpan">' + UI.ico('floppy-disk', 15) + ' Simpan Nilai</button>' +
      '<button class="btn btn-d" type="button" id="ljk-buang">Buang</button>' +
      '</div></div>' +
      '<p id="ljk-msg" class="hint" role="status"></p>';

    bindScanEvents(c);
    refreshDatalist();
  }

  function refreshDatalist() {
    var dl = document.getElementById('ljk-dsis');
    if (!dl) return;
    dl.innerHTML = (S.sis || []).map(function (q) { return '<option value="' + esc(q.nama) + '">'; }).join('');
  }

  function bindScanEvents(c) {
    c.querySelector('#ljk-btn-sync').onclick = function () { syncToCloud(false); };
    c.querySelector('#ljk-cam-btn').onclick = function () { c.querySelector('#ljk-fc').click(); };
    c.querySelector('#ljk-gal-btn').onclick = function () { c.querySelector('#ljk-fg').click(); };
    c.querySelector('#ljk-man-btn').onclick = function () { openManual(); };
    c.querySelector('#ljk-fc').onchange = function (e) { pickFiles(e.target.files); e.target.value = ''; };
    c.querySelector('#ljk-fg').onchange = function (e) { pickFiles(e.target.files); e.target.value = ''; };

    c.querySelector('#ljk-ba').onclick = function () { pts = aut; runWarp(); };
    c.querySelector('#ljk-full').onclick = function () { pts = [[0, 0], [im.width, 0], [im.width, im.height], [0, im.height]]; runWarp(); };
    c.querySelector('#ljk-skip1').onclick = skipItem;
    c.querySelector('#ljk-buang').onclick = skipItem;
    c.querySelector('#ljk-bz').onclick = function () { c.querySelector('.ljk-sc.w').classList.toggle('z'); };

    c.querySelector('#ljk-cv').onclick = function (e) {
      var cv = e.currentTarget;
      if (pts.length >= 4) return;
      if (!pts.length && aut) {
        aut = null;
        c.querySelector('#ljk-ba').hidden = true;
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      }
      var r = cv.getBoundingClientRect();
      var x = (e.clientX - r.left) * cv.width / r.width;
      var y = (e.clientY - r.top) * cv.height / r.height;
      var ctx = cv.getContext('2d');
      pts.push([x / sc0, y / sc0]);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
      updateStepPrompt();
      if (pts.length === 4) setTimeout(runWarp, 40);
    };

    c.querySelector('#ljk-wc').onclick = function (e) {
      if (!cur || cur.man) return;
      var wc = e.currentTarget, r = wc.getBoundingClientRect();
      var x = (e.clientX - r.left) * E.W / r.width;
      var y = (e.clientY - r.top) * E.H / r.height;
      var k = curKey(), b = null, d = 15;
      B.forEach(function (q) {
        if (!actBubble(q, k)) return;
        var m = Math.hypot(q.x - x, q.y - y);
        if (m < d) { d = m; b = q; }
      });
      if (!b) return;
      var a = cur.a;
      if (b.t === 'pg') a.pg[b.n] = a.pg[b.n] === 'ABCD'[b.i] ? '' : 'ABCD'[b.i];
      else if (b.t === 'kk') {
        var idx = a.kk[b.n].indexOf(b.i);
        if (idx < 0) a.kk[b.n].push(b.i); else a.kk[b.n].splice(idx, 1);
      } else if (b.t === 'bs') {
        var v = 'BS'[b.i];
        a.bs[b.n][b.r] = a.bs[b.n][b.r] === v ? '' : v;
      } else if (b.t === 'no') {
        var s = a.no.split('');
        s[b.n] = s[b.n] == b.i ? '-' : b.i;
        a.no = s.join('');
      } else if (b.t === 'tg') {
        var t = (a.tg || '------').split('');
        t[b.n] = t[b.n] == b.i ? '-' : b.i;
        a.tg = t.join('');
      } else {
        a.mp = a.mp === b.i ? -1 : b.i;
      }
      drawResult();
    };

    c.querySelector('#ljk-rb').onclick = function (e) {
      var btn = e.target.closest('button[data-sens]');
      if (!btn || !D || !cur || cur.man) return;
      var m = +btn.dataset.sens;
      var mult = [0.7, 1, 1.35][m];
      var a = E.derive(D, B, S.thr * mult);
      a.ur = cur.a.ur; a.is = cur.a.is;
      cur.a = a; cur.tgs = null;
      drawResult();
      UI.toast(['Dibaca ulang: lebih peka', 'Dibaca ulang: normal', 'Dibaca ulang: kurang peka'][m]);
    };

    c.querySelector('#ljk-cm').onchange = function (e) { cur.cm = +e.target.value; drawResult(); };
    c.querySelector('#ljk-ur').oninput = drawResult;
    c.querySelector('#ljk-pk').onchange = function (e) { cur.pk = e.target.value; drawResult(); };
    c.querySelector('#ljk-nm').onchange = function () {
      var val = document.getElementById('ljk-nm').value;
      var q = (S.sis || []).find(function (x) { return x.nama === val; });
      if (q && q.kelas) document.getElementById('ljk-kl').value = q.kelas;
    };

    c.querySelector('#ljk-isi').onclick = function (e) {
      var b = e.target.closest('button[data-isi]');
      if (!b || !cur) return;
      var i = +b.dataset.isi, x = +b.dataset.v;
      cur.a.is[i] = cur.a.is[i] === x ? -1 : x;
      drawResult();
    };

    c.querySelector('#ljk-ent').onclick = function (e) {
      var b = e.target.closest('button[data-m]');
      if (!b || !cur) return;
      var a = cur.a, n = +b.dataset.n, v = b.dataset.v, m = b.dataset.m;
      if (m === 'pg') a.pg[n] = a.pg[n] === v ? '' : v;
      else if (m === 'kk') {
        var l = a.kk[n], p = l.indexOf(+v);
        if (p < 0) l.push(+v); else l.splice(p, 1);
      } else {
        var curV = a.bs[n][+v];
        a.bs[n][+v] = curV === '' ? 'B' : (curV === 'B' ? 'S' : '');
      }
      renderManualEntry();
      drawManualScore();
    };

    c.querySelector('#ljk-simpan').onclick = saveCurrentResult;

    /* Template Builder Events */
    c.querySelector('#ljk-tc').onclick = function (e) {
      if (tmpl.p.length >= 2) return;
      var tc = e.currentTarget, r = tc.getBoundingClientRect();
      tmpl.p.push([(e.clientX - r.left) * E.W / r.width, (e.clientY - r.top) * E.H / r.height]);
      drawTemplateEditor();
    };
    ['ljk-tqn', 'ljk-tqm', 'ljk-tqs'].forEach(function (id) {
      c.querySelector('#' + id).oninput = drawTemplateEditor;
    });
    c.querySelector('#ljk-tadd').onclick = function () {
      if (tmpl.p.length < 2) return UI.toast('Tandai dulu dua titik: bulatan pertama dan terakhir.', 'err');
      var b = getTemplateBlock();
      tmpl.b.push(b);
      document.getElementById('ljk-tqs').value = b.s + b.n;
      tmpl.p = [];
      drawTemplateEditor();
      UI.toast('Blok ' + tmpl.b.length + ' ditambahkan.', 'ok');
    };
    c.querySelector('#ljk-tundo').onclick = function () {
      if (tmpl.p.length) tmpl.p.pop(); else tmpl.b.pop();
      drawTemplateEditor();
    };
    c.querySelector('#ljk-tcancel').onclick = function () {
      tmode = false; queue = [];
      document.getElementById('ljk-tp').hidden = true;
    };
    c.querySelector('#ljk-tsave').onclick = function () {
      if (!tmpl.b.length) return UI.toast('Tambahkan minimal satu blok soal.', 'err');
      var id = '' + Date.now();
      var nama = (document.getElementById('ljk-tqname').value || '').trim() || ('Template ' + (S.tpl.length + 1));
      var tot = tmpl.b.reduce(function (a, b) { return Math.max(a, b.s - 1 + b.n); }, 0);
      S.tpl.push({ id: id, nama: nama, blocks: tmpl.b });
      S.at = id;
      var k = E.ensureKey(S, S.cfg.mapel);
      k.nPG = tot; k.nKK = 0; k.nBS = 0;
      saveState();
      B = E.buildBubbles(S);
      tmode = false; queue = [];
      document.getElementById('ljk-tp').hidden = true;
      UI.toast('Template "' + nama + '" (' + tot + ' soal) tersimpan.', 'ok');
      global.SEApp.go('ljk-atur');
    };
  }

  function pickFiles(fs) {
    queue = Array.prototype.slice.call(fs || []);
    nextFile();
  }

  function nextFile() {
    var res = document.getElementById('ljk-res'), step = document.getElementById('ljk-step');
    if (res) res.hidden = true;
    if (!queue.length) { if (step) step.hidden = true; return; }
    var f = queue.shift(), u = URL.createObjectURL(f);
    im = new Image();
    im.onload = function () {
      var cv = document.getElementById('ljk-cv');
      sc0 = Math.min(1, 1000 / im.width);
      cv.width = im.width * sc0;
      cv.height = im.height * sc0;
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      pts = [];
      step.hidden = false;
      updateStepPrompt();
      showAutoCorners();
    };
    im.src = u;
  }

  function updateStepPrompt() {
    var el = document.getElementById('ljk-stx');
    if (!el) return;
    var labels = ['Ketuk sudut kiri-atas kertas', 'Ketuk sudut kanan-atas', 'Ketuk sudut kanan-bawah', 'Ketuk sudut kiri-bawah'];
    el.textContent = pts.length < 4 ? (labels[pts.length] + ' (' + (queue.length + 1) + ' foto tersisa)') : 'Memproses gambar...';
  }

  function showAutoCorners() {
    aut = null;
    var ba = document.getElementById('ljk-ba'), cv = document.getElementById('ljk-cv');
    if (ba) ba.hidden = true;
    try {
      var a = E.autoCornerDetect(im);
      if (E.okQuad(a, im)) {
        aut = a;
        if (ba) ba.hidden = false;
        var c = cv.getContext('2d');
        c.fillStyle = '#059669';
        a.forEach(function (q) { c.beginPath(); c.arc(q[0] * sc0, q[1] * sc0, 10, 0, 7); c.fill(); });
        document.getElementById('ljk-stx').textContent = 'Sudut terdeteksi (titik hijau). Ketuk Pakai Sudut Otomatis, atau ketuk 4 sudut manual.';
      }
    } catch (e) {}
  }

  function runWarp() {
    orig = E.warpImage(im, pts);
    D = orig.data;
    var a = E.derive(D, B, S.thr);
    cur = {
      a: a,
      pk: S.lp || 'A',
      cm: (a.mp >= 0 && S.keys[E.MP[a.mp]]) ? a.mp : Math.max(0, E.MP.indexOf(S.cfg.mapel))
    };
    document.getElementById('ljk-cm').innerHTML = E.MP.map(function (m, i) {
      return '<option value="' + i + '"' + (i === cur.cm ? ' selected' : '') + '>' + esc(m) + '</option>';
    }).join('');
    document.getElementById('ljk-kl').value = S.cfg.kelas || '';
    document.getElementById('ljk-nm').value = '';
    document.getElementById('ljk-ur').value = 0;
    document.getElementById('ljk-pk').value = cur.pk;
    matchStudentFromNo();
    document.getElementById('ljk-tgl').value = tgIso(cur.a.tg);
    cur.tgs = cur.a.tg;
    document.getElementById('ljk-step').hidden = true;
    if (tmode) return startTemplateBuilder();
    setScanMode(false);
    document.getElementById('ljk-res').hidden = false;
    drawResult();
    document.getElementById('ljk-res').scrollIntoView({ behavior: 'smooth' });
  }

  function matchStudentFromNo() {
    var d = cur.a.no.replace(/-/g, '');
    if (!d) return;
    var q = (S.sis || []).find(function (x) {
      return x.no && (x.no === d || x.no.slice(-d.length) === d);
    });
    if (q) {
      document.getElementById('ljk-nm').value = q.nama;
      document.getElementById('ljk-kl').value = q.kelas || S.cfg.kelas || '';
      cur.matchedStudent = q;
    }
  }

  function skipItem() {
    if (queue.length) nextFile();
    else {
      var step = document.getElementById('ljk-step'), res = document.getElementById('ljk-res');
      if (step) step.hidden = true;
      if (res) res.hidden = true;
    }
  }

  function setScanMode(isManual) {
    document.querySelector('.ljk-sc.w').hidden = isManual;
    document.getElementById('ljk-bz').hidden = isManual;
    document.getElementById('ljk-hz').hidden = isManual;
    document.getElementById('ljk-ent').hidden = !isManual;
    document.getElementById('ljk-rb').hidden = isManual;
    document.getElementById('ljk-np').closest('div').hidden = isManual;
  }

  function drawRing(ctx, b, color, dashed) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, (b.t === 'pg' || b.t === 'no' || b.t === 'mp') ? 12 : 13, 0, 7);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = color;
    ctx.setLineDash(dashed ? [4, 3] : []);
    ctx.stroke();
  }

  function drawResult() {
    if (cur.man) { renderManualEntry(); return drawManualScore(); }
    var wc = document.getElementById('ljk-wc');
    var ctx = wc.getContext('2d'), k = curKey();
    ctx.putImageData(orig, 0, 0);
    B.forEach(function (b) {
      if (!actBubble(b, k)) return;
      var st = bubbleState(b, cur.a, k), s = st[0], kx = st[1], kd = st[2];
      if (s) drawRing(ctx, b, kd ? (kx ? '#19a05a' : '#e03a3a') : '#0b8fd6');
      else if (kd && kx) drawRing(ctx, b, '#19a05a', 1);
    });
    (cur.a.fa || []).forEach(function (b) {
      if (actBubble(b, k) && !bubbleState(b, cur.a, k)[0]) drawRing(ctx, b, '#e8a317', 1);
    });
    cur.a.ur = Math.min(+document.getElementById('ljk-ur').value || 0, k.mu);
    var t = E.nilai(cur.a, k);
    document.getElementById('ljk-tot').textContent = t.tot;
    document.getElementById('ljk-mu').textContent = k.mu;
    document.getElementById('ljk-det').textContent = 'PG ' + t.p + '/' + k.nPG + ' · Kompleks ' + t.q + '/' + k.nKK + ' · Benar-Salah ' + t.s + '/' + t.nb + ' · Isian/Uraian ' + t.u + '/' + t.um;
    document.getElementById('ljk-np').value = cur.a.no.replace(/-/g, '·');
    var io = tgIso(cur.a.tg);
    if (io && cur.tgs !== cur.a.tg) { document.getElementById('ljk-tgl').value = io; cur.tgs = cur.a.tg; }
    renderReviewBox();
    renderIsianBox();
  }

  function renderReviewBox() {
    var a = cur.a, k = curKey(), L = [], g = [], ko = [], bg = [], kk = [];
    var i, r;
    for (i = 0; i < k.nPG; i++) {
      if (a.pg[i] === '*') g.push(i + 1);
      else if (k.pg[i] && !a.pg[i]) ko.push(i + 1);
    }
    for (i = 0; i < k.nBS; i++) for (r = 0; r < 5; r++) if (a.bs[i][r] === '*') bg.push((i + 1) + '.' + (r + 1));
    for (i = 0; i < k.nKK; i++) if (k.kk[i].length && !a.kk[i].length) kk.push(i + 1);
    var ni = E.nI(k), ib = [];
    for (i = 0; i < ni; i++) if (!(a.is[i] >= 0)) ib.push(i + 1);
    if (ib.length) L.push('Isian belum dinilai: no. ' + ib.join(', '));
    if (g.length) L.push('PG ganda (dihitung salah): no. ' + g.join(', '));
    if (ko.length) L.push('PG kosong: no. ' + ko.join(', '));
    if (bg.length) L.push('Benar-salah ganda: ' + bg.join(', '));
    if (kk.length) L.push('PG kompleks kosong: no. ' + kk.join(', '));
    if (S.at === 'std' && !cur.man) {
      if (/-/.test(a.no)) L.push('Nomor peserta belum terbaca lengkap');
      if (!tgIso(a.tg)) L.push('Tanggal ujian belum terbaca');
    }
    var fa = (a.fa || []).filter(function (b) { return actBubble(b, k) && !bubbleState(b, a, k)[0]; }).length;
    if (fa) L.push(fa + ' goresan samar (lingkaran jingga putus-putus), ketuk bulatan bila perlu');
    var rv = document.getElementById('ljk-rv');
    if (!rv) return;
    rv.innerHTML = L.length
      ? '<div class="card" style="border-color:var(--warn);background:rgba(217,119,6,0.06)"><b>Perlu ditinjau (' + L.length + ')</b><ul style="margin:6px 0 0;padding-left:18px">' + L.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>'
      : '<div class="card" style="border-color:var(--ok);background:rgba(5,150,105,0.06)"><b>' + UI.ico('circle-check', 15) + ' Pembacaan bersih — siap disimpan.</b></div>';
  }

  function renderIsianBox() {
    var k = curKey(), n = E.nI(k), a = cur.a, el = document.getElementById('ljk-isi');
    document.getElementById('ljk-ur').closest('div').hidden = n > 0;
    if (!n) { el.innerHTML = ''; return; }
    var rows = [];
    for (var i = 0; i < n; i++) {
      var v = a.is[i];
      var btns = [[2, 'Benar'], [1, 'Sebagian'], [0, 'Salah']].map(function (pr) {
        return '<button class="ljk-o' + (v === pr[0] ? ' on' : '') + '" type="button" style="width:auto;border-radius:8px;padding:0 10px" data-isi="' + i + '" data-v="' + pr[0] + '">' + pr[1] + '</button>';
      }).join('');
      rows.push('<div class="ljk-q"><b>' + (i + 1) + '</b><span style="flex:1;min-width:100px;font-size:13px">' + esc(k.isk[i] || '(kunci belum diisi)') + '</span>' + btns + '</div>');
    }
    el.innerHTML = '<h4 style="margin:14px 0 6px">IV. Isian (ketuk untuk menilai)</h4>' + rows.join('');
  }

  function openManual(pv) {
    var cm = pv ? pv.cm : Math.max(0, E.MP.indexOf(S.cfg.mapel));
    var bsInit = [];
    for (var i = 0; i < 5; i++) bsInit.push(['', '', '', '', '']);
    cur = {
      a: { pg: new Array(60).fill(''), kk: [[], [], [], [], []], bs: bsInit, no: '-----', mp: -1, ur: 0, is: new Array(20).fill(-1), tg: '------' },
      pk: pv ? pv.pk : (S.lp || 'A'),
      cm: cm,
      man: true
    };
    orig = null; queue = [];
    document.getElementById('ljk-step').hidden = true;
    document.getElementById('ljk-tp').hidden = true;
    document.getElementById('ljk-cm').innerHTML = E.MP.map(function (m, idx) {
      return '<option value="' + idx + '"' + (idx === cm ? ' selected' : '') + '>' + esc(m) + '</option>';
    }).join('');
    document.getElementById('ljk-pk').value = cur.pk;
    if (!pv) document.getElementById('ljk-kl').value = S.cfg.kelas || '';
    document.getElementById('ljk-nm').value = '';
    document.getElementById('ljk-ur').value = 0;
    document.getElementById('ljk-tgl').value = S.lt || '';
    setScanMode(true);
    document.getElementById('ljk-res').hidden = false;
    renderManualEntry();
    drawManualScore();
    document.getElementById('ljk-res').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('ljk-nm').focus();
  }

  function labelBS(k, i, v) {
    if (!v) return '·';
    return (k.bl && k.bl[i] === 'RT') ? (v === 'B' ? 'R' : 'TR') : v;
  }

  function renderManualEntry() {
    var k = curKey(), a = cur.a;
    var h = '<label for="ljk-qs">Ketik cepat jawaban PG (contoh ABCDDA; tanda - berarti kosong)</label>' +
      '<div class="row-wrap"><input id="ljk-qs" autocomplete="off" autocapitalize="characters" style="flex:1" placeholder="ABCDABCD..."><button class="btn" type="button" id="ljk-qisi">Terapkan</button></div>' +
      '<h4 style="margin:12px 0 4px">I. Pilihan Ganda</h4><div class="ljk-k">';
    var i, r;
    for (i = 0; i < k.nPG; i++) {
      h += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + ['A', 'B', 'C', 'D'].map(function (l) {
        return '<button class="ljk-o' + (a.pg[i] === l ? ' on' : '') + '" type="button" data-m="pg" data-n="' + i + '" data-v="' + l + '">' + l + '</button>';
      }).join('') + '</div>';
    }
    h += '</div>';
    if (k.nKK) {
      h += '<h4 style="margin:12px 0 4px">II. PG Kompleks</h4>';
      for (i = 0; i < k.nKK; i++) {
        h += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + [0, 1, 2, 3].map(function (j) {
          return '<button class="ljk-o' + (a.kk[i].indexOf(j) >= 0 ? ' on' : '') + '" type="button" data-m="kk" data-n="' + i + '" data-v="' + j + '">' + (j + 1) + '</button>';
        }).join('') + '</div>';
      }
    }
    if (k.nBS) {
      h += '<h4 style="margin:12px 0 4px">III. Benar-Salah / Relevan-Tidak Relevan</h4><p class="hint">Ketuk untuk bergantian: kosong, B, S.</p>';
      for (i = 0; i < k.nBS; i++) {
        h += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + [0, 1, 2, 3, 4].map(function (rr) {
          return '<button class="ljk-o' + (a.bs[i][rr] ? ' on' : '') + '" type="button" data-m="bs" data-n="' + i + '" data-v="' + rr + '">' + labelBS(k, i, a.bs[i][rr]) + '</button>';
        }).join('') + '</div>';
      }
    }
    var box = document.getElementById('ljk-ent');
    box.innerHTML = h;
    var qbtn = document.getElementById('ljk-qisi');
    if (qbtn) {
      qbtn.onclick = function () {
        var k2 = curKey(), t = (document.getElementById('ljk-qs').value || '').toUpperCase().replace(/\s/g, '');
        for (var idx = 0; idx < Math.min(t.length, k2.nPG); idx++) cur.a.pg[idx] = 'ABCD'.indexOf(t[idx]) >= 0 ? t[idx] : '';
        renderManualEntry();
        drawManualScore();
      };
    }
  }

  function drawManualScore() {
    var k = curKey();
    cur.a.ur = Math.min(+document.getElementById('ljk-ur').value || 0, k.mu);
    var t = E.nilai(cur.a, k);
    document.getElementById('ljk-tot').textContent = t.tot;
    document.getElementById('ljk-mu').textContent = k.mu;
    document.getElementById('ljk-det').textContent = 'PG ' + t.p + '/' + k.nPG + ' · Kompleks ' + t.q + '/' + k.nKK + ' · Benar-Salah ' + t.s + '/' + t.nb + ' · Isian/Uraian ' + t.u + '/' + t.um;
    renderReviewBox();
    renderIsianBox();
  }

  function saveCurrentResult() {
    cur.a.ur = +document.getElementById('ljk-ur').value || 0;
    if (cur.edit) return saveEditedResult();
    S.lp = cur.pk;
    S.lt = document.getElementById('ljk-tgl').value;
    var mpName = E.MP[cur.cm];
    var lk = cur.pk === 'B' ? (mpName + '|B') : mpName;
    S.lock = S.lock || {};
    if (S.lock[lk] === undefined) {
      S.lock[lk] = true;
      addAudit('Kunci dikunci', 'Otomatis setelah hasil pertama disimpan: ' + mpName + ' paket ' + cur.pk);
    }
    var namaVal = (document.getElementById('ljk-nm').value || '').trim() || 'Tanpa nama';
    var kelasVal = (document.getElementById('ljk-kl').value || '').trim();
    var matchedStu = cur.matchedStudent || (S.sis || []).find(function (x) { return x.nama === namaVal; }) || {};
    var item = {
      id: Date.now(),
      studentId: matchedStu.id || '',
      nis: matchedStu.no || cur.a.no.replace(/-/g, ''),
      nama: namaVal,
      kelas: kelasVal,
      mapel: mpName,
      pk: cur.pk,
      tgl: document.getElementById('ljk-tgl').value,
      a: JSON.parse(JSON.stringify(cur.a))
    };
    S.hasil.push(item);
    saveState();
    UI.toast('Nilai ' + item.nama + ' tersimpan.', 'ok');

    var token = global.SEApp ? global.SEApp.token : null;
    if (!cur.man && S.foto !== false && token && API.hasServer() && navigator.onLine) {
      var wc = document.getElementById('ljk-wc');
      API.call(token, 'ljkSavePhoto', {
        nama: item.nama, mapel: item.mapel, dataUrl: wc.toDataURL('image/jpeg', 0.72)
      }).then(function (res) {
        if (res && res.fileId) { item.foto = res.fileId; saveState(); }
      }).catch(function () {});
    }

    if (cur.man) {
      var pc = cur;
      setMsg('Tersimpan: ' + item.nama + '. Siap entri siswa berikutnya.');
      return openManual(pc);
    }
    if (queue.length) nextFile();
    else {
      document.getElementById('ljk-res').hidden = true;
      document.getElementById('ljk-step').hidden = true;
      global.SEApp.go('ljk-hasil');
    }
  }

  function saveEditedResult() {
    var h = S.hasil.find(function (x) { return x.id == cur.edit; });
    if (!h) return UI.toast('Hasil tidak ditemukan.', 'err');
    var mp = E.MP[cur.cm];
    var sb = E.nilai(h.a, E.KP(S, h.mapel, h.pk)).tot;
    var ds = diffAnswers(h.a, cur.a);
    var lama = { nama: h.nama, kelas: h.kelas, mapel: h.mapel, pk: h.pk || 'A', tgl: h.tgl };
    Object.assign(h, {
      nama: document.getElementById('ljk-nm').value || 'Tanpa nama',
      kelas: document.getElementById('ljk-kl').value,
      mapel: mp, pk: cur.pk,
      tgl: document.getElementById('ljk-tgl').value,
      a: JSON.parse(JSON.stringify(cur.a))
    });
    var sa = E.nilai(h.a, E.KP(S, h.mapel, h.pk)).tot;
    var meta = ['nama', 'kelas', 'mapel', 'pk', 'tgl'].filter(function (k) {
      return (lama[k] || '') !== (h[k] || '');
    }).map(function (k) { return k + ' ' + (lama[k] || '-') + ' menjadi ' + (h[k] || '-'); });
    addAudit('Ubah hasil', h.nama + ' (' + mp + '): nilai awal ' + fm1(sb) + ' menjadi ' + fm1(sa) + (ds ? '; ' + ds : '') + (meta.length ? '; ' + meta.join(', ') : ''));
    saveState();
    UI.toast('Hasil diperbarui dan dicatat di Riwayat perubahan.', 'ok');
    global.SEApp.go('ljk-hasil');
  }

  function diffAnswers(a, b) {
    var o = [], pg = [];
    var i, j;
    for (i = 0; i < 60; i++) if ((a.pg[i] || '') !== (b.pg[i] || '')) pg.push(i + 1);
    if (pg.length) o.push('PG no. ' + pg.slice(0, 12).join(',') + (pg.length > 12 ? '...' : ''));
    var kk = 0, bs = 0, is = 0;
    for (i = 0; i < 5; i++) {
      if (JSON.stringify((a.kk[i] || []).slice().sort()) !== JSON.stringify((b.kk[i] || []).slice().sort())) kk++;
      for (j = 0; j < 5; j++) if ((a.bs[i][j] || '') !== (b.bs[i][j] || '')) bs++;
    }
    for (i = 0; i < 20; i++) if ((a.is || [])[i] !== (b.is || [])[i]) is++;
    if (kk) o.push(kk + ' PG kompleks');
    if (bs) o.push(bs + ' pernyataan B-S/R-TR');
    if (is) o.push(is + ' isian');
    if ((a.ur || 0) !== (b.ur || 0)) o.push('uraian ' + (a.ur || 0) + ' menjadi ' + (b.ur || 0));
    return o.length ? 'jawaban diubah: ' + o.join(', ') : '';
  }

  /* ---- Template Builder ---- */
  function startTemplateBuilder() {
    tmpl = { b: [], p: [] };
    document.getElementById('ljk-tp').hidden = false;
    document.getElementById('ljk-tph').textContent = 'Ketuk bulatan pilihan pertama pada soal pertama blok (titik merah), lalu bulatan pilihan terakhir pada soal terakhir blok. Isi jumlah soal & pilihan, lalu ketuk Tambah Blok.';
    drawTemplateEditor();
    document.getElementById('ljk-tp').scrollIntoView({ behavior: 'smooth' });
  }
  function getTemplateBlock() {
    var q = tmpl.p;
    return {
      s: +document.getElementById('ljk-tqs').value || 1,
      n: Math.max(1, Math.min(60, +document.getElementById('ljk-tqn').value || 1)),
      m: Math.max(2, Math.min(4, +document.getElementById('ljk-tqm').value || 4)),
      x0: q[0][0], y0: q[0][1], x1: q[1][0], y1: q[1][1]
    };
  }
  function drawTemplateEditor() {
    var tc = document.getElementById('ljk-tc'), x = tc.getContext('2d');
    function drawB(b, col) {
      x.strokeStyle = col;
      E.tgen(b).forEach(function (q) { x.beginPath(); x.arc(q.x, q.y, 11, 0, 7); x.stroke(); });
    }
    x.putImageData(orig, 0, 0);
    x.lineWidth = 3;
    tmpl.b.forEach(function (b) { drawB(b, '#19a05a'); });
    if (tmpl.p.length === 2) drawB(getTemplateBlock(), '#0b8fd6');
    x.fillStyle = '#dc2626';
    tmpl.p.forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], 7, 0, 7); x.fill(); });
  }

  /* ==================================================================
     TAB 2: KUNCI JAWABAN, TP & BANK SOAL (`ljk-kunci`)
     ================================================================== */
  function renderKunciView(c) {
    var k = E.KP(S, S.cfg.mapel, S.pk), w = k.w;
    var lk = isKeyLocked(), ada = S.hasil.some(function (h) { return h.mapel === S.cfg.mapel && (h.pk || 'A') === (S.pk || 'A'); });
    var lockHtml = '<div class="card" style="border-color:' + (lk ? 'var(--ok)' : (ada ? 'var(--warn)' : 'var(--bd)')) + '">' +
      '<h3>' + UI.ico('lock', 15) + ' ' + (lk ? 'Kunci Terkunci' : 'Kunci Terbuka') + '</h3>' +
      '<p class="hint">' + (lk ? 'Kunci sudah dipakai menilai dan terkunci agar nilai tidak berubah tanpa sengaja. Isi alasan untuk membuka.' : (ada ? 'Sudah ada hasil yang dinilai dengan kunci ini. Perubahan akan menghitung ulang nilai.' : 'Kunci otomatis terkunci setelah hasil pertama disimpan.')) + '</p>' +
      (lk ? '<label for="ljk-ka">Alasan membuka kunci</label><div class="row-wrap"><input id="ljk-ka" placeholder="mis. koreksi kunci no. 7" style="flex:1"><button class="btn" type="button" id="ljk-kbuka">Buka Kunci</button></div>' : '<button class="btn" type="button" id="ljk-kkunci">Kunci Sekarang</button>') +
      '</div>';

    var pgHtml = '';
    var i, r;
    for (i = 0; i < k.nPG; i++) {
      pgHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + ['A', 'B', 'C', 'D'].map(function (l) {
        return '<button class="ljk-o' + (k.pg[i] === l ? ' on' : '') + '" type="button" data-t="pg" data-n="' + i + '" data-v="' + l + '">' + l + '</button>';
      }).join('') + '</div>';
    }
    var kkHtml = '';
    for (i = 0; i < k.nKK; i++) {
      kkHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b>' + [0, 1, 2, 3].map(function (j) {
        return '<button class="ljk-o' + (k.kk[i].indexOf(j) >= 0 ? ' on' : '') + '" type="button" data-t="kk" data-n="' + i + '" data-v="' + j + '">' + (j + 1) + '</button>';
      }).join('') + '</div>';
    }
    var bsHtml = '';
    for (i = 0; i < k.nBS; i++) {
      bsHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b><button class="btn sm" type="button" data-t="bl" data-n="' + i + '">' + (k.bl[i] === 'RT' ? 'R/TR' : 'B/S') + '</button>' + [0, 1, 2, 3, 4].map(function (rr) {
        return '<button class="ljk-o' + (k.bs[i][rr] ? ' on' : '') + '" type="button" data-t="bs" data-n="' + i + '" data-v="' + rr + '">' + labelBS(k, i, k.bs[i][rr]) + '</button>';
      }).join('') + '</div>';
    }
    var isHtml = '';
    for (i = 0; i < E.nI(k); i++) {
      isHtml += '<div class="ljk-q"><b>' + (i + 1) + '</b><input data-is="' + i + '" data-f="k" value="' + esc(k.isk[i] || '') + '" placeholder="Kunci jawaban" style="flex:1;min-width:140px"><input type="number" data-is="' + i + '" data-f="s" value="' + k.iss[i] + '" min="0" step="0.5" style="width:80px"></div>';
    }

    var tpList = k.tp || [];
    var tpHtml = '<div class="card"><h3>Tujuan Pembelajaran (TP)</h3><p class="hint">Tandai tiap TP dengan nomor soal (contoh: 1-5, 8, 10) untuk paket ' + (S.pk === 'B' ? 'B' : 'A') + '.</p>' +
      tpList.map(function (t, idx) {
        var fields = [['pg', 'No. PG'], ['kk', 'No. Kompleks'], ['bs', 'No. B-S/R-TR'], ['is', 'No. Isian']].map(function (f) {
          return '<div><label>' + f[1] + '</label><input data-tp="' + idx + '" data-f="' + f[0] + '" value="' + esc(t[f[0]] || '') + '"></div>';
        }).join('');
        return '<div style="border:1px solid var(--bd);border-radius:10px;padding:10px;margin-bottom:8px">' +
          '<div class="row-wrap"><input data-tp="' + idx + '" data-f="kode" value="' + esc(t.kode) + '" style="width:90px"><input data-tp="' + idx + '" data-f="teks" value="' + esc(t.teks) + '" placeholder="Uraian TP / materi" style="flex:1;min-width:160px"><button class="btn sm btn-d" type="button" data-t="tpdel" data-n="' + idx + '">Hapus</button></div>' +
          '<div class="grid4" style="margin-top:6px">' + fields + '</div></div>';
      }).join('') +
      '<button class="btn" type="button" data-t="tpadd">' + UI.ico('plus', 15) + ' Tambah TP</button></div>';

    var bankL = S.bank || [];
    var bankHtml = '<div class="card"><h3>Bank Kunci & TP Lokal</h3><p class="hint">Simpan kunci beserta TP untuk dipakai ulang atau dibagikan ke guru lain via berkas JSON.</p>' +
      '<div class="row-wrap"><input id="ljk-bn" placeholder="mis. IPA Kelas 8 ASAS Ganjil" style="flex:1;min-width:180px"><button class="btn btn-p" type="button" id="ljk-bsimpan">Simpan Kunci Ini</button></div>' +
      (bankL.length ? '<div class="tw" style="margin-top:10px"><table class="tb"><thead><tr><th>Nama</th><th>Mapel</th><th>Aksi</th></tr></thead><tbody>' +
        bankL.map(function (b) {
          return '<tr><td><b>' + esc(b.nama) + '</b></td><td>' + esc(b.mapel) + '</td><td><button class="btn sm" type="button" data-bpakai="' + b.id + '">Pakai</button> <button class="btn sm btn-d" type="button" data-bhapus="' + b.id + '">Hapus</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="hint">Belum ada simpanan.</p>') +
      '<div class="row-wrap" style="margin-top:10px"><button class="btn sm" type="button" id="ljk-bekspor">Unduh Bank (JSON)</button><input type="file" id="ljk-bf" accept=".json,application/json" style="width:auto"></div></div>';

    c.innerHTML =
      UI.pageHead('Kunci Jawaban & TP LJK', 'Atur kunci jawaban, bobot bagian soal, Tujuan Pembelajaran, dan kunci pengaman.') +
      lockHtml +
      '<div class="card"><h3>Pengaturan Kunci & Bobot</h3>' +
      '<div class="grid2">' +
      '<div><label>Mata pelajaran</label><select id="ljk-km">' + mapelOptions(S.cfg.mapel) + '</select></div>' +
      '<div><label>Paket soal</label><select id="ljk-kp"><option' + (S.pk !== 'B' ? ' selected' : '') + '>A</option><option' + (S.pk === 'B' ? ' selected' : '') + '>B</option></select></div>' +
      '</div>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn sm" type="button" id="ljk-salinab">Salin Kunci Paket A ke B</button></div>' +
      '<div class="grid4" style="margin-top:6px">' +
      '<div><label>Jumlah PG (maks 60)</label><input type="number" data-n="nPG" max="60" min="0" value="' + k.nPG + '"></div>' +
      '<div><label>PG Kompleks (maks 5)</label><input type="number" data-n="nKK" max="5" min="0" value="' + k.nKK + '"></div>' +
      '<div><label>Benar-Salah (maks 5)</label><input type="number" data-n="nBS" max="5" min="0" value="' + k.nBS + '"></div>' +
      '<div><label>Maks Uraian (jika isian 0)</label><input type="number" data-n="mu" min="0" value="' + k.mu + '"></div>' +
      '</div>' +
      '<label>Bobot skor (total ' + (w.pg + w.kk + w.bs + w.ur) + '): PG / Kompleks / B-S / Isian-Uraian</label>' +
      '<div class="grid4">' +
      '<input type="number" data-w="pg" value="' + w.pg + '">' +
      '<input type="number" data-w="kk" value="' + w.kk + '">' +
      '<input type="number" data-w="bs" value="' + w.bs + '">' +
      '<input type="number" data-w="ur" value="' + w.ur + '">' +
      '</div></div>' +
      '<div class="card"><h3>Ketik Cepat Kunci PG</h3><label for="ljk-kc">Contoh: ABCDDABC (tanda - untuk soal tanpa kunci)</label><div class="row-wrap"><input id="ljk-kc" autocapitalize="characters" autocomplete="off" style="flex:1"><button class="btn btn-p" type="button" id="ljk-kcap">Terapkan</button></div></div>' +
      '<div class="card"><h3>I. Pilihan Ganda</h3><div class="ljk-k">' + pgHtml + '</div></div>' +
      '<div class="card"><h3>II. Pilihan Ganda Kompleks</h3>' + kkHtml + '</div>' +
      '<div class="card"><h3>III. Benar-Salah / Relevan-Tidak Relevan</h3><p class="hint">Ketuk B/S di sebelah nomor untuk mengganti mode ke R/TR.</p>' + bsHtml + '</div>' +
      '<div class="card"><h3>IV. Isian (Nilai per Nomor)</h3><div class="grid2"><div><label>Jumlah isian (maks 20)</label><input type="number" data-n="nIS" min="0" max="20" value="' + (k.nIS || 0) + '"></div></div>' + isHtml + '</div>' +
      tpHtml + bankHtml;

    bindKunciEvents(c);
  }

  function bindKunciEvents(c) {
    var kb = c.querySelector('#ljk-kbuka');
    if (kb) {
      kb.onclick = function () {
        var a = (document.getElementById('ljk-ka').value || '').trim();
        if (a.length < 5) return UI.toast('Isi alasan minimal 5 huruf.', 'err');
        S.lock[lkKey()] = false;
        addAudit('Buka kunci', S.cfg.mapel + ' paket ' + (S.pk || 'A') + '. Alasan: ' + a);
        saveState();
        UI.toast('Kunci dibuka. Perubahan dicatat.', 'ok');
        renderKunciView(c);
      };
    }
    var kk = c.querySelector('#ljk-kkunci');
    if (kk) {
      kk.onclick = function () {
        S.lock[lkKey()] = true;
        addAudit('Kunci dikunci', S.cfg.mapel + ' paket ' + (S.pk || 'A'));
        saveState();
        UI.toast('Kunci dikunci.', 'ok');
        renderKunciView(c);
      };
    }
    c.querySelector('#ljk-salinab').onclick = function () {
      if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
      S.keys[S.cfg.mapel + '|B'] = JSON.parse(JSON.stringify(E.ensureKey(S, S.cfg.mapel)));
      S.pk = 'B';
      saveState();
      renderKunciView(c);
    };
    c.querySelector('#ljk-kcap').onclick = function () {
      if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
      auditKeyChange('Ketik cepat kunci PG');
      var k = E.KP(S, S.cfg.mapel, S.pk);
      var t = (document.getElementById('ljk-kc').value || '').toUpperCase().replace(/[^A-D\-]/g, '').slice(0, 60);
      if (!t) return;
      for (var i = 0; i < t.length; i++) k.pg[i] = t[i] === '-' ? '' : t[i];
      k.nPG = t.length;
      saveState();
      renderKunciView(c);
    };
    c.querySelector('#ljk-bsimpan').onclick = function () {
      S.bank.push({
        id: '' + Date.now(),
        nama: (document.getElementById('ljk-bn').value || '').trim() || ('Kunci ' + S.cfg.mapel),
        mapel: S.cfg.mapel,
        key: JSON.parse(JSON.stringify(E.KP(S, S.cfg.mapel, S.pk)))
      });
      saveState();
      renderKunciView(c);
    };
    c.querySelector('#ljk-bekspor').onclick = function () {
      downloadBlob('Bank-Soal-LJK.json', JSON.stringify({ app: 'koreksi-ljk-bank', v: 1, bank: S.bank || [] }));
    };
    c.querySelector('#ljk-bf').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) {
        var n = 0;
        var j = JSON.parse(t);
        if (j.app !== 'koreksi-ljk-bank' || !Array.isArray(j.bank)) throw new Error('Format bank tidak valid.');
        j.bank.forEach(function (b) {
          if (b && b.key && b.nama) {
            S.bank.push({ id: '' + Date.now() + (n++), nama: String(b.nama), mapel: String(b.mapel || ''), key: b.key });
          }
        });
        saveState();
        UI.toast(n + ' simpanan kunci diimpor.', 'ok');
        renderKunciView(c);
      }).catch(function (err) { UI.toast(err.message, 'err'); });
    };

    c.onclick = function (e) {
      var pakai = e.target.closest('button[data-bpakai]');
      if (pakai) {
        if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
        var q = S.bank.find(function (x) { return x.id === pakai.dataset.bpakai; });
        if (!q) return;
        if (!pakai.dataset.s) { pakai.dataset.s = '1'; pakai.textContent = 'Ketuk lagi: Timpa'; return; }
        S.keys[S.pk === 'B' ? S.cfg.mapel + '|B' : S.cfg.mapel] = JSON.parse(JSON.stringify(q.key));
        saveState();
        renderKunciView(c);
        return;
      }
      var hapus = e.target.closest('button[data-bhapus]');
      if (hapus) {
        if (!hapus.dataset.s) { hapus.dataset.s = '1'; hapus.textContent = 'Yakin?'; return; }
        S.bank = S.bank.filter(function (x) { return x.id !== hapus.dataset.bhapus; });
        saveState();
        renderKunciView(c);
        return;
      }
      var b = e.target.closest('button[data-t]');
      if (!b) return;
      if (isKeyLocked()) return UI.toast(LOCK_MSG, 'err');
      var k = E.KP(S, S.cfg.mapel, S.pk), n = +b.dataset.n, v = b.dataset.v, typ = b.dataset.t;
      if (typ === 'pg') k.pg[n] = k.pg[n] === v ? '' : v;
      else if (typ === 'kk') {
        var l = k.kk[n], p = l.indexOf(+v);
        if (p < 0) l.push(+v); else l.splice(p, 1);
      } else if (typ === 'tpadd') k.tp.push({ kode: 'TP' + (k.tp.length + 1), teks: '', pg: '', kk: '', bs: '', is: '' });
      else if (typ === 'tpdel') k.tp.splice(n, 1);
      else if (typ === 'bl') k.bl[n] = k.bl[n] === 'RT' ? 'BS' : 'RT';
      else {
        var curV = k.bs[n][+v];
        k.bs[n][+v] = curV === '' ? 'B' : (curV === 'B' ? 'S' : '');
      }
      auditKeyChange('Kunci diubah (' + typ + ')');
      saveState();
      renderKunciView(c);
    };

    c.onchange = function (e) {
      var t = e.target;
      if (t.id === 'ljk-km') S.cfg.mapel = t.value;
      else if (t.id === 'ljk-kp') S.pk = t.value;
      else if (t.id === 'ljk-bf' || t.id === 'ljk-kc' || t.id === 'ljk-bn' || t.id === 'ljk-ka') return;
      else if (isKeyLocked()) { UI.toast(LOCK_MSG, 'err'); }
      else if (t.dataset.tp !== undefined) E.KP(S, S.cfg.mapel, S.pk).tp[+t.dataset.tp][t.dataset.f] = t.value;
      else if (t.dataset.is !== undefined) {
        var kq = E.KP(S, S.cfg.mapel, S.pk), ii = +t.dataset.is;
        if (t.dataset.f === 'k') kq.isk[ii] = t.value; else kq.iss[ii] = Math.max(0, +t.value || 0);
      } else if (t.dataset.n) E.KP(S, S.cfg.mapel, S.pk)[t.dataset.n] = Math.max(0, +t.value);
      else if (t.dataset.w) E.KP(S, S.cfg.mapel, S.pk).w[t.dataset.w] = +t.value;
      if (!isKeyLocked() && t.id !== 'ljk-km' && t.id !== 'ljk-kp') auditKeyChange('Pengaturan kunci diubah');
      saveState();
      renderKunciView(c);
    };
  }

  /* ==================================================================
     TAB 3: HASIL KOREKSI, KATROL & KIRIM KE SMARTEDU (`ljk-hasil`)
     ================================================================== */
  function renderHasilView(c) {
    var L = getFilteredScored(), v = L.map(function (x) { return x.fin; });
    var avg = v.length ? (v.reduce(function (a, b) { return a + b; }, 0) / v.length) : 0;
    var kkm = Number(S.cfg.kkm || 75);
    var tuntas = v.filter(function (x) { return x >= kkm; }).length;
    var maxV = v.length ? Math.max.apply(null, v) : 0;
    var minV = v.length ? Math.min.apply(null, v) : 0;

    var kpis = [
      ['Peserta', L.length, 'users', '#4f46e5'],
      ['Rata-Rata', avg.toFixed(1), 'chart-column', '#0b8fd6'],
      ['Tuntas (KKM ' + kkm + ')', tuntas, 'circle-check', '#059669'],
      ['Tertinggi / Terendah', fm1(maxV) + ' / ' + fm1(minV), 'award', '#d97706']
    ];

    var rowsHtml = L.length ? L.map(function (x) {
      return '<tr><td><b>' + esc(x.nama) + '</b>' + (x.tgl ? '<div class="hint" style="margin:0">' + fmtT(x.tgl) + '</div>' : '') + '</td>' +
        '<td>' + esc(x.kelas || '-') + '</td>' +
        '<td>' + esc(x.mapel) + (x.pk === 'B' ? ' (B)' : '') + '</td>' +
        '<td><b style="font-size:15px">' + fm1(x.fin) + '</b>' + (x.fin !== x.n.tot ? '<div class="hint" style="margin:0">awal ' + fm1(x.n.tot) + '</div>' : '') + '</td>' +
        '<td><div class="row-wrap">' +
        (x.foto ? '<button class="btn sm" type="button" data-foto="' + x.id + '">Foto</button>' : '') +
        '<button class="btn sm" type="button" data-ubah="' + x.id + '">Ubah</button>' +
        '<button class="btn sm" type="button" data-lembar="' + x.id + '">Lembar</button>' +
        '<button class="btn sm btn-d" type="button" data-del="' + x.id + '">Hapus</button>' +
        '</div></td></tr>';
    }).join('') : '<tr><td colspan="5" class="hint" style="text-align:center;padding:24px">Belum ada hasil koreksi. Pindai LJK di menu Pindai LJK.</td></tr>';

    c.innerHTML =
      UI.pageHead('Hasil Koreksi & Katrol LJK', 'Rekap nilai, kirim otomatis ke Buku Nilai SmartEdu, katrol nilai, dan unduh dokumen.',
        '<button class="btn btn-g" type="button" id="ljk-push-grades">' + UI.ico('cloud-arrow-up', 15) + ' Kirim ke Buku Nilai</button>') +
      '<div class="kpi-grid">' + kpis.map(function (x) {
        return '<div class="sc"><div class="ic" style="background:' + x[3] + '">' + UI.ico(x[2], 18) + '</div><div><b>' + x[1] + '</b><span>' + x[0] + '</span></div></div>';
      }).join('') + '</div>' +
      '<div class="card">' +
      '<div class="toolbar">' +
      '<div><label>Filter Mata Pelajaran</label><select id="ljk-fm"><option value="all">Semua Mata Pelajaran</option>' + mapelOptions(S.fm) + '</select></div>' +
      '<div><label>Ukuran Kertas</label><select id="ljk-kt"><option' + (S.kertas !== 'F4' ? ' selected' : '') + '>A4</option><option' + (S.kertas === 'F4' ? ' selected' : '') + '>F4</option></select></div>' +
      '<div><label>Orientasi</label><select id="ljk-ori"><option value="landscape"' + (S.ori !== 'portrait' ? ' selected' : '') + '>Mendatar</option><option value="portrait"' + (S.ori === 'portrait' ? ' selected' : '') + '>Tegak</option></select></div>' +
      '</div>' +
      '<div class="tw"><table class="tb"><thead><tr><th>Nama Peserta</th><th>Kelas</th><th>Mata Pelajaran</th><th>Nilai</th><th>Aksi</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="row-wrap" style="margin-top:12px">' +
      '<button class="btn btn-p" type="button" data-dl="pdf">' + UI.ico('file-lines', 15) + ' Unduh PDF</button>' +
      '<button class="btn" type="button" data-dl="docx">Unduh Word</button>' +
      '<button class="btn" type="button" data-dl="xlsx">Unduh Excel</button>' +
      '<button class="btn" type="button" data-dl="csv">Unduh CSV</button>' +
      '<button class="btn btn-sky" type="button" id="ljk-lembar-all">Lembar Siswa (PDF)</button>' +
      '<button class="btn" type="button" id="ljk-salin">Salin Rekap</button>' +
      '</div>' +
      '<textarea id="ljk-ta" hidden style="margin-top:8px;height:110px"></textarea>' +
      '</div>' +
      buildKatrolCard() +
      buildAuditCard() +
      '<div class="card"><div class="ljk-ttd"><div>Mengetahui,<br>Kepala Sekolah<br><br><br><b><u>' + esc(S.cfg.kepsek) + '</u></b><br>NIP. ' + esc(S.cfg.nipK) + '</div>' +
      '<div>Guru Mata Pelajaran<br>' + (S.fm === 'all' ? '' : esc(S.fm)) + '<br><br><br><b><u>' + esc(S.cfg.guru) + '</u></b><br>NIP. ' + esc(S.cfg.nipG) + '</div></div></div>';

    bindHasilEvents(c);
  }

  function buildKatrolCard() {
    var m = S.fm;
    if (m === 'all') return '<div class="card"><h3>Katrol Nilai</h3><p class="hint">Pilih satu mata pelajaran di filter atas untuk mengatur katrol nilai.</p></div>';
    var klMap = {};
    S.hasil.filter(function (h) { return h.mapel === m; }).forEach(function (h) { if (h.kelas) klMap[h.kelas] = 1; });
    var kl = Object.keys(klMap).sort();
    var sk = (S.kk && kl.indexOf(S.kk) >= 0) ? S.kk : '';
    var key = m + '|' + sk;
    var c = (S.kat && S.kat[key]) || { m: 'none', on: false, nd: true, cap: 100, fl: 0, r: 'int' };
    var scopeRows = S.hasil.filter(function (h) { return h.mapel === m && (!sk || (h.kelas || '') === sk); }).map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk)) });
    });
    var rows = E.katHitung(S, scopeRows, c);
    var kkm = Number(S.cfg.kkm || 75);
    function sumStats(arr) {
      if (!arr.length) return null;
      return [
        arr.reduce(function (s, v) { return s + v; }, 0) / arr.length,
        Math.max.apply(null, arr),
        Math.min.apply(null, arr),
        arr.filter(function (v) { return v >= kkm; }).length
      ];
    }
    var b = sumStats(rows.map(function (x) { return x.n.tot; }));
    var z = sumStats(rows.map(function (x) { return x.fin; }));
    function inp(f, l, v) { return '<div><label>' + l + '</label><input type="number" data-kat="' + f + '" value="' + (v === undefined ? '' : v) + '" step="any"></div>'; }
    function opt2(v, l) { return '<option value="' + v + '"' + (c.m === v ? ' selected' : '') + '>' + l + '</option>'; }

    var params = '';
    if (c.m !== 'none') {
      params = '<div class="grid3" style="margin-top:8px">' +
        (c.m === 'tambah' ? inp('p', 'Poin ditambahkan', c.p) : '') +
        (c.m === 'rata' ? inp('t', 'Rata-rata target', c.t) : '') +
        (c.m === 'skala' ? inp('a', 'Terendah baru', c.a) + inp('b', 'Tertinggi baru', c.b) : '') +
        (c.m === 'kkm' ? inp('f', 'Persen mendekati KKM', c.f) : '') +
        inp('cap', 'Nilai maksimum', c.cap) + inp('fl', 'Nilai minimum', c.fl) +
        '<div><label>Pembulatan</label><select data-kat="r"><option value="int"' + (c.r !== 'd1' ? ' selected' : '') + '>Bilangan bulat</option><option value="d1"' + (c.r === 'd1' ? ' selected' : '') + '>Satu desimal</option></select></div></div>' +
        '<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" data-kat="nd" ' + (c.nd !== false ? 'checked' : '') + '> Tidak boleh menurunkan nilai awal</label>' +
        '<label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" data-kat="on" ' + (c.on ? 'checked' : '') + '> <b>Terapkan ke Rekap & Analisis</b></label>' +
        '<label>Dasar atau catatan kebijakan (tercetak di dokumen)</label><textarea data-kat="cat" rows="2">' + esc(c.cat || '') + '</textarea>';
    }

    var preview = b ? '<h4 style="margin-top:12px">Pratinjau (' + rows.length + ' peserta)</h4><div class="tw"><table class="tb"><thead><tr><th>Ukuran</th><th>Awal</th><th>Akhir</th></tr></thead><tbody>' +
      '<tr><td>Rata-rata</td><td>' + f2(b[0], 1) + '</td><td>' + f2(z[0], 1) + '</td></tr>' +
      '<tr><td>Tertinggi</td><td>' + fm1(b[1]) + '</td><td>' + fm1(z[1]) + '</td></tr>' +
      '<tr><td>Terendah</td><td>' + fm1(b[2]) + '</td><td>' + fm1(z[2]) + '</td></tr>' +
      '<tr><td>Tuntas (KKM ' + kkm + ')</td><td>' + b[3] + ' / ' + rows.length + '</td><td>' + z[3] + ' / ' + rows.length + '</td></tr>' +
      '</tbody></table></div><div class="row-wrap" style="margin-top:10px"><button class="btn btn-p" type="button" id="ljk-kat-pdf">Cetak Daftar Nilai (PDF)</button><button class="btn" type="button" id="ljk-kat-xlsx">Unduh Excel</button></div>' : '';

    return '<div class="card" id="ljk-kat"><h3>Katrol Nilai</h3><p class="hint">Nilai awal tetap tersimpan; katrol menghitung nilai akhir sesuai kebijakan.</p>' +
      '<div class="grid2"><div><label>Berlaku untuk</label><select data-kat="scope"><option value="">Semua kelas</option>' + kl.map(function (x) { return '<option' + (sk === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Metode</label><select data-kat="m">' + opt2('none', 'Tanpa katrol') + opt2('tambah', 'Tambah poin tetap') + opt2('rata', 'Geser rata-rata ke target') + opt2('skala', 'Skala linear rentang nilai') + opt2('kkm', 'Naikkan di bawah KKM sebagian') + opt2('akar', 'Akar kuadrat (10 x akar)') + '</select></div></div>' +
      params + preview + '</div>';
  }

  function buildAuditCard() {
    var L = (S.audit || []).slice(-15).reverse();
    return '<div class="card"><h3>Riwayat Perubahan (Audit Log)</h3><p class="hint">Mencatat perubahan hasil, penghapusan, buka/tutup kunci (maks 300 catatan).</p>' +
      (L.length ? '<div class="tw"><table class="tb"><thead><tr><th>Waktu</th><th>Oleh</th><th>Aksi</th><th>Keterangan</th></tr></thead><tbody>' +
        L.map(function (x) { return '<tr><td>' + UI.fmtDT(x.t) + '</td><td>' + esc(x.oleh) + '</td><td>' + esc(x.aksi) + '</td><td>' + esc(x.ket) + '</td></tr>'; }).join('') +
        '</tbody></table></div><div style="margin-top:10px"><button class="btn sm" type="button" id="ljk-aud-xlsx">Unduh Riwayat (Excel)</button></div>' : '<p class="hint">Belum ada catatan perubahan.</p>') +
      '</div>';
  }

  function bindHasilEvents(c) {
    c.querySelector('#ljk-fm').onchange = function (e) { S.fm = e.target.value; saveState(); renderHasilView(c); };
    c.querySelector('#ljk-kt').onchange = function (e) { S.kertas = e.target.value; saveState(); };
    c.querySelector('#ljk-ori').onchange = function (e) { S.ori = e.target.value; saveState(); };
    c.querySelector('#ljk-salin').onclick = function () {
      var t = ['No\tNama\tKelas\tMapel\tNilai'].concat(getFilteredScored().map(function (x, i) { return [i + 1, x.nama, x.kelas, x.mapel, x.fin].join('\t'); })).join('\n');
      var ta = c.querySelector('#ljk-ta');
      ta.hidden = false; ta.value = t; ta.select();
      try { navigator.clipboard.writeText(t); UI.toast('Rekap disalin ke clipboard.', 'ok'); } catch (e) {}
    };
    c.querySelector('#ljk-lembar-all').onclick = function () { exportLembarPdf(getFilteredScored(), 'Lembar-Siswa-' + (S.fm === 'all' ? 'Semua' : S.fm) + '.pdf'); };
    c.querySelector('#ljk-push-grades').onclick = openPushToSmartEduModal;

    var audBtn = c.querySelector('#ljk-aud-xlsx');
    if (audBtn) {
      audBtn.onclick = function () {
        ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () {
          var L = S.audit || [];
          var wb = global.XLSX.utils.book_new();
          global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([[S.cfg.sekolah], ['Riwayat Perubahan - ' + S.cfg.guru], [], ['Waktu', 'Oleh', 'Aksi', 'Keterangan']].concat(L.map(function (x) { return [new Date(x.t).toLocaleString('id-ID'), x.oleh, x.aksi, x.ket]; }))), 'Riwayat');
          downloadBlob('Riwayat-Perubahan-LJK.xlsx', global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
        });
      };
    }

    var kp = c.querySelector('#ljk-kat-pdf'), kx = c.querySelector('#ljk-kat-xlsx');
    if (kp) kp.onclick = function () { exportKatrol('pdf'); };
    if (kx) kx.onclick = function () { exportKatrol('xlsx'); };

    var katBox = c.querySelector('#ljk-kat');
    if (katBox) {
      katBox.onchange = function (e) {
        var t = e.target, f = t.dataset && t.dataset.kat;
        if (!f || S.fm === 'all') return;
        if (f === 'scope') { S.kk = t.value; saveState(); return renderHasilView(c); }
        var key = S.fm + '|' + (S.kk || '');
        S.kat = S.kat || {};
        var cfg = S.kat[key] || (S.kat[key] = { m: 'none', on: false, nd: true, cap: 100, fl: 0, r: 'int' });
        if (f === 'm') {
          cfg.m = t.value;
          var defs = { tambah: { p: 5 }, rata: { t: 80 }, skala: { a: 60, b: 100 }, kkm: { f: 50 } }[cfg.m];
          if (defs) Object.keys(defs).forEach(function (k2) { if (cfg[k2] === undefined) cfg[k2] = defs[k2]; });
          if (cfg.m === 'none') cfg.on = false;
        } else if (f === 'nd' || f === 'on') cfg[f] = t.checked;
        else cfg[f] = t.value;
        saveState();
        renderHasilView(c);
      };
    }

    c.onclick = function (e) {
      var dl = e.target.closest('button[data-dl]');
      if (dl) { exportRekap(dl.dataset.dl); return; }
      var ubah = e.target.closest('button[data-ubah]');
      if (ubah) { editExistingResult(ubah.dataset.ubah); return; }
      var lem = e.target.closest('button[data-lembar]');
      if (lem) {
        var x = getFilteredScored().find(function (q) { return q.id == lem.dataset.lembar; });
        if (x) exportLembarPdf([x], 'Lembar-' + String(x.nama).replace(/[^\w]+/g, '-') + '.pdf');
        return;
      }
      var foto = e.target.closest('button[data-foto]');
      if (foto) { viewProofPhoto(foto.dataset.foto); return; }
      var del = e.target.closest('button[data-del]');
      if (del) {
        if (!del.dataset.s) { del.dataset.s = '1'; del.textContent = 'Yakin?'; return; }
        var id = del.dataset.del;
        var hx = S.hasil.find(function (x) { return x.id == id; });
        if (hx) addAudit('Hapus hasil', hx.nama + ' (' + hx.mapel + ')');
        if (hx && hx.foto && global.SEApp && global.SEApp.token && API.hasServer() && navigator.onLine) {
          API.call(global.SEApp.token, 'ljkDeletePhoto', { fileId: hx.foto }).catch(function () {});
        }
        S.hasil = S.hasil.filter(function (x) { return x.id != id; });
        saveState();
        renderHasilView(c);
      }
    };
  }

  function editExistingResult(id) {
    var h = S.hasil.find(function (x) { return x.id == id; });
    if (!h) return;
    var cm = Math.max(0, E.MP.indexOf(h.mapel));
    cur = { a: JSON.parse(JSON.stringify(h.a)), pk: h.pk || 'A', cm: cm, man: true, edit: id };
    global.SEApp.go('ljk-scan').then(function () {
      document.getElementById('ljk-step').hidden = true;
      document.getElementById('ljk-tp').hidden = true;
      document.getElementById('ljk-cm').innerHTML = E.MP.map(function (m, idx) {
        return '<option value="' + idx + '"' + (idx === cm ? ' selected' : '') + '>' + esc(m) + '</option>';
      }).join('');
      document.getElementById('ljk-pk').value = cur.pk;
      document.getElementById('ljk-kl').value = h.kelas || '';
      document.getElementById('ljk-nm').value = h.nama;
      document.getElementById('ljk-ur').value = h.a.ur || 0;
      document.getElementById('ljk-tgl').value = h.tgl || '';
      setScanMode(true);
      document.getElementById('ljk-res').hidden = false;
      renderManualEntry();
      drawManualScore();
      UI.toast('Mengubah hasil: ' + h.nama);
    });
  }

  function viewProofPhoto(id) {
    var h = S.hasil.find(function (x) { return x.id == id; });
    var token = global.SEApp ? global.SEApp.token : null;
    if (!h || !h.foto || !token) return UI.toast('Foto bukti tersimpan di Drive saat terhubung server.', 'err');
    UI.busy(true, 'Memuat foto bukti dari Drive...');
    API.call(token, 'ljkGetPhoto', { fileId: h.foto }).then(function (r) {
      UI.busy(false);
      UI.modal({
        title: 'Foto Bukti LJK — ' + h.nama,
        body: '<img src="' + r.dataUrl + '" style="width:100%;border-radius:10px" alt="Foto LJK">',
        noFooter: true
      });
    }).catch(function (e) { UI.busy(false); UI.toast(e.message, 'err'); });
  }

  function openPushToSmartEduModal() {
    var token = global.SEApp ? global.SEApp.token : null;
    if (!token || !API.hasServer()) {
      return UI.toast('Masuk ke server SmartEdu terlebih dahulu untuk mengirim nilai ke Buku Nilai.', 'err');
    }
    var list = getFilteredScored();
    if (!list.length) return UI.toast('Belum ada hasil LJK untuk dikirim.', 'err');
    if (!smartClasses.length || !smartSubjects.length) {
      return pullFromCloud(true).then(function () { if (smartClasses.length) openPushToSmartEduModal(); });
    }
    var cols = [];
    for (var l = 1; l <= 4; l++) for (var t = 1; t <= 4; t++) cols.push('F' + l + '_' + t);
    for (var l2 = 1; l2 <= 4; l2++) cols.push('S' + l2);
    cols.push('SAS');

    var body = '<p class="hint">Nilai akhir dari tabel hasil LJK (' + list.length + ' data aktif) akan dicocokkan otomatis dengan siswa pada kelas & mata pelajaran SmartEdu.</p>' +
      '<label>Kelas Tujuan di SmartEdu</label><select id="push-cls">' + smartClasses.map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</select>' +
      '<label>Mata Pelajaran Tujuan</label><select id="push-sub">' + smartSubjects.map(function (x) { return '<option value="' + x.id + '">' + esc(x.name) + '</option>'; }).join('') + '</select>' +
      '<label>Kolom Nilai Target</label><select id="push-col">' + cols.reverse().map(function (c) { return '<option value="' + c + '">' + c + (c === 'SAS' ? ' (Sumatif Akhir Semester)' : '') + '</option>'; }).join('') + '</select>';

    UI.modal({
      title: 'Kirim Nilai LJK ke Buku Nilai SmartEdu',
      body: body,
      okLabel: 'Kirim Nilai Sekarang',
      onOk: function () {
        var cid = document.getElementById('push-cls').value;
        var sid = document.getElementById('push-sub').value;
        var col = document.getElementById('push-col').value;
        var clsObj = smartClasses.find(function (x) { return x.id === cid; });
        var clsNorm = clsObj ? E.normClassKey(clsObj.name) : '';
        var filtered = list.filter(function (x) { return !x.kelas || E.normClassKey(x.kelas) === clsNorm; });
        if (!filtered.length) throw new Error('Tidak ada hasil LJK yang cocok dengan kelas ' + (clsObj ? clsObj.name : '') + '.');
        return API.call(token, 'ljkPushToGrades', {
          class_id: cid,
          subject_id: sid,
          grade_code: col,
          items: filtered.map(function (x) { return { nama: x.nama, nis: x.nis || '', kelas: x.kelas || '', nilai: x.fin }; })
        }).then(function (r) {
          ST.memInvalidate('grades');
          UI.toast('Berhasil mengirim ' + r.matched + ' nilai ke kolom ' + r.target_code + '!' + (r.unmatched.length ? ' (' + r.unmatched.length + ' tidak cocok)' : ''), 'ok');
        });
      }
    });
  }

  /* ---- Ekspor Rekap, Lembar Siswa, Katrol ---- */
  function exportRekap(f) {
    var L = getFilteredScored();
    if (!L.length) return UI.toast('Belum ada hasil untuk diunduh.', 'err');
    var HD = ['No', 'Nama', 'Kelas', 'Mapel', 'PG benar', 'Kompleks', 'B/S-R/TR', 'Isian', 'Nilai awal', 'Nilai akhir', 'Ket.'];
    var R = L.map(function (x, i) { return [i + 1, x.nama, x.kelas, x.mapel + (x.pk === 'B' ? ' (B)' : ''), x.n.p, x.n.q, x.n.s, x.n.u, x.n.tot, x.fin, ketN(x.fin)]; });
    var ju = 'Rekap Hasil Koreksi LJK ' + (S.fm === 'all' ? 'Semua Mapel' : S.fm) + ' - ' + S.cfg.sem + ' ' + S.cfg.tp;
    var ke = 'Kelas: ' + (S.cfg.kelas || '-') + '   Tanggal ujian: ' + tgR(L);
    var fn = 'Rekap-' + (S.fm === 'all' ? 'Semua' : S.fm).replace(/[^\w]+/g, '-') + '-' + String(S.cfg.tp).replace('/', '-') + '.' + f;
    var sz = E.KT[S.kertas] || E.KT.A4, ls = (S.ori || 'landscape') === 'landscape', pw = ls ? sz[1] : sz[0], ph = ls ? sz[0] : sz[1], m = 15;

    if (f === 'csv') {
      var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
      return downloadBlob(fn, '\ufeff' + [HD].concat(R).map(function (r) { return r.map(q).join(','); }).join('\r\n'));
    }
    if (f === 'xlsx') {
      if (!global.XLSX) return ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () { return exportRekap(f); });
      var wb = global.XLSX.utils.book_new();
      var aoa = [[kopLines()[0]], [kopLines()[1]], [kopLines()[2]], [ju], [ke], [], HD].concat(R).concat([[], ['', 'Mengetahui, Kepala Sekolah', '', '', '', '', 'Guru Mata Pelajaran'], [], [], ['', S.cfg.kepsek, '', '', '', '', S.cfg.guru], ['', 'NIP. ' + S.cfg.nipK, '', '', '', '', 'NIP. ' + S.cfg.nipG], [], [E.PW]]);
      var ws = global.XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = [5, 28, 8, 18, 10, 12, 10, 8, 9, 9, 10].map(function (w) { return { wch: w }; });
      global.XLSX.utils.book_append_sheet(wb, ws, 'Rekap');
      return downloadBlob(fn, global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }
    if (f === 'pdf') {
      if (!global.jspdf) return ensureLjkLibs(['jspdf'], function () { return !!global.jspdf; }, 'PDF', function () { return exportRekap(f); });
      var d = new global.jspdf.jsPDF({ orientation: ls ? 'l' : 'p', unit: 'mm', format: sz });
      var y = 14; d.setFont('helvetica', 'bold');
      kopLines().forEach(function (t, i) { d.setFontSize(i < 2 ? 11 : 13); d.text(t, pw / 2, y, { align: 'center' }); y += i < 2 ? 5 : 6; });
      d.setLineWidth(0.8); d.line(m, y, pw - m, y); d.setLineWidth(0.2); d.line(m, y + 1.2, pw - m, y + 1.2); y += 8;
      d.setFont('helvetica', 'normal'); d.setFontSize(11); d.text(ju, pw / 2, y, { align: 'center' }); y += 5.5;
      d.setFontSize(9); d.text(ke, pw / 2, y, { align: 'center' });
      d.autoTable({ head: [HD], body: R, startY: y + 4, margin: { left: m, right: m, bottom: m + 8 }, styles: { fontSize: 9 }, headStyles: { fillColor: [15, 23, 42] } });
      var yy = d.lastAutoTable.finalY + 10;
      if (yy > ph - m - 45) { d.addPage(); yy = m + 5; }
      d.setFontSize(10);
      d.text('Mengetahui, Kepala Sekolah', pw * 0.25, yy, { align: 'center' });
      d.text('Guru Mata Pelajaran', pw * 0.75, yy, { align: 'center' });
      d.text(S.cfg.kepsek, pw * 0.25, yy + 26, { align: 'center' });
      d.text(S.cfg.guru, pw * 0.75, yy + 26, { align: 'center' });
      d.text('NIP. ' + S.cfg.nipK, pw * 0.25, yy + 31, { align: 'center' });
      d.text('NIP. ' + S.cfg.nipG, pw * 0.75, yy + 31, { align: 'center' });
      var np = d.getNumberOfPages();
      for (var pIdx = 1; pIdx <= np; pIdx++) { d.setPage(pIdx); d.setFontSize(8); d.text(E.PW + '  |  Hal. ' + pIdx + '/' + np, pw / 2, ph - 8, { align: 'center' }); }
      return downloadBlob(fn, d.output('arraybuffer'));
    }
    if (!global.JSZip) return ensureLjkLibs(['jszip'], function () { return !!global.JSZip; }, 'Word', function () { return exportRekap(f); });
    var xEsc = function (s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    var cen = '<w:jc w:val="center"/>', tw = function (v) { return Math.round(v * 56.693); };
    var pXml = function (t, o, b) { return '<w:p><w:pPr>' + (o || '') + '</w:pPr><w:r>' + (b ? '<w:rPr><w:b/></w:rPr>' : '') + '<w:t xml:space="preserve">' + xEsc(t) + '</w:t></w:r></w:p>'; };
    var trXml = function (arr) { return '<w:tr>' + arr.map(function (t) { return '<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>' + pXml(t) + '</w:tc>'; }).join('') + '</w:tr>'; };
    var bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (b) { return '<w:' + b + ' w:val="single" w:sz="4" w:color="888888"/>'; }).join('');
    var tb = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' + bd + '</w:tblBorders></w:tblPr>' + trXml(HD) + R.map(trXml).join('') + '</w:tbl>';
    var sg = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/></w:tblPr>' + trXml(['Mengetahui, Kepala Sekolah', 'Guru Mata Pelajaran']) + trXml(['', '']) + trXml(['', '']) + trXml([S.cfg.kepsek, S.cfg.guru]) + trXml(['NIP. ' + S.cfg.nipK, 'NIP. ' + S.cfg.nipG]) + '</w:tbl>';
    var k = kopLines(), line = '<w:pBdr><w:bottom w:val="thick" w:sz="12" w:space="1" w:color="000000"/></w:pBdr>' + cen;
    var bo = pXml(k[0], cen, 1) + pXml(k[1], cen, 1) + pXml(k[2], line, 1) + pXml(ju, cen) + pXml(ke, cen) + tb + pXml('') + sg + pXml('') + pXml(E.PW, cen) +
      '<w:sectPr><w:pgSz w:w="' + tw(pw) + '" w:h="' + tw(ph) + '"' + (ls ? ' w:orient="landscape"' : '') + '/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850"/></w:sectPr>';
    var hdr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', z = new global.JSZip();
    z.file('[Content_Types].xml', hdr + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    z.file('_rels/.rels', hdr + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/document.xml', hdr + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + bo + '</w:body></w:document>');
    return z.generateAsync({ type: 'blob' }).then(function (blob) { return downloadBlob(fn, blob); });
  }

  function exportLembarPdf(L, nama) {
    if (!L.length) return UI.toast('Belum ada hasil.', 'err');
    if (!global.jspdf) return ensureLjkLibs(['jspdf'], function () { return !!global.jspdf; }, 'PDF', function () { return exportLembarPdf(L, nama); });
    var sz = E.KT[S.kertas] || E.KT.A4, d = new global.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: sz });
    L.forEach(function (x, idx) {
      if (idx) d.addPage();
      var k = E.KP(S, x.mapel, x.pk), a = x.a, n = x.n, pw = sz[0], ph = sz[1], m = 18, y = 14;
      d.setFont('helvetica', 'bold');
      kopLines().forEach(function (t, i) { d.setFontSize(i < 2 ? 11 : 13); d.text(t, pw / 2, y, { align: 'center' }); y += i < 2 ? 5 : 6; });
      d.setLineWidth(0.8); d.line(m, y, pw - m, y); y += 9;
      d.setFontSize(12); d.text('LEMBAR HASIL KOREKSI LJK', pw / 2, y, { align: 'center' }); y += 7;
      d.setFont('helvetica', 'normal'); d.setFontSize(10);
      [['Nama', x.nama], ['Kelas', x.kelas || '-'], ['Mata pelajaran', x.mapel + (x.pk === 'B' ? ' (Paket B)' : '')], ['Tanggal ujian', x.tgl ? fmtT(x.tgl) : (S.cfg.tgl || '-')], ['Penilaian', S.cfg.sem + ' ' + S.cfg.tp]].forEach(function (r) {
        d.text(r[0], m, y); d.text(': ' + r[1], m + 38, y); y += 5.5;
      });
      y += 3; d.setFont('helvetica', 'bold'); d.setFontSize(26); d.text(String(x.fin), m, y + 8);
      d.setFontSize(11); d.text(ketN(x.fin) + ' (KKM ' + S.cfg.kkm + ')' + (x.fin !== n.tot ? '   Nilai awal ' + n.tot : ''), m + 38, y + 8);
      d.setFont('helvetica', 'normal'); y += 14;
      d.autoTable({
        head: [['Bagian', 'Benar', 'Jumlah']],
        body: [['Pilihan ganda', n.p, k.nPG], ['PG kompleks', n.q, k.nKK], ['Benar-salah', n.s, n.nb], ['Isian/uraian', n.u, n.um]],
        startY: y, margin: { left: m, right: m }, styles: { fontSize: 9 }, headStyles: { fillColor: [15, 23, 42] }
      });
      y = d.lastAutoTable.finalY + 8;
      var w = [];
      for (var i2 = 0; i2 < k.nPG; i2++) if (k.pg[i2] && a.pg[i2] !== k.pg[i2]) w.push([i2 + 1, a.pg[i2] === '*' ? 'ganda' : (a.pg[i2] || 'kosong'), k.pg[i2]]);
      d.setFont('helvetica', 'bold'); d.setFontSize(10); d.text('Butir PG yang perlu diperbaiki', m, y); d.setFont('helvetica', 'normal'); y += 3;
      if (w.length) d.autoTable({ head: [['No', 'Jawaban siswa', 'Kunci']], body: w, startY: y, margin: { left: m, right: m }, styles: { fontSize: 9 }, headStyles: { fillColor: [71, 85, 105] } });
      else d.text('Semua butir PG benar.', m, y + 5);
      y = (w.length ? d.lastAutoTable.finalY : y + 5) + 14;
      if (y > ph - 45) { d.addPage(); y = m; }
      var cx = pw - m - 40;
      d.text('Guru Mata Pelajaran', cx, y, { align: 'center' });
      d.text(S.cfg.guru, cx, y + 22, { align: 'center' });
      d.text('NIP. ' + S.cfg.nipG, cx, y + 27, { align: 'center' });
    });
    return downloadBlob(nama, d.output('arraybuffer'));
  }

  function exportKatrol(f) {
    var m = S.fm, sk = S.kk || '';
    if (m === 'all') return UI.toast('Pilih satu mata pelajaran.', 'err');
    var c = (S.kat && S.kat[m + '|' + sk]) || null;
    var rows = E.katHitung(S, S.hasil.filter(function (h) { return h.mapel === m && (!sk || (h.kelas || '') === sk); }).map(function (h) {
      return Object.assign({}, h, { n: E.nilai(h.a, E.KP(S, h.mapel, h.pk)) });
    }), c);
    if (!rows.length) return UI.toast('Belum ada hasil.', 'err');
    var HDK = ['No', 'Nama', 'Kelas', 'Nilai awal', 'Nilai akhir', 'Selisih', 'Ket.'];
    var body = rows.map(function (x, i) {
      var diff = Math.round((x.fin - x.n.tot) * 10) / 10;
      return [i + 1, x.nama, x.kelas || '-', fm1(x.n.tot), fm1(x.fin), (diff >= 0 ? '+' : '') + fm1(diff), ketN(x.fin)];
    });
    var nm = 'Nilai-Katrol-' + m.replace(/[^\w]+/g, '-');
    if (f === 'xlsx') {
      if (!global.XLSX) return ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () { return exportKatrol(f); });
      var wb = global.XLSX.utils.book_new();
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([[S.cfg.sekolah], ['Daftar Nilai Katrol - ' + m], [], HDK].concat(body)), 'Nilai Katrol');
      return downloadBlob(nm + '.xlsx', global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }
    if (!global.jspdf) return ensureLjkLibs(['jspdf'], function () { return !!global.jspdf; }, 'PDF', function () { return exportKatrol(f); });
    var sz = E.KT[S.kertas] || E.KT.A4, d = new global.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: sz });
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.text('DAFTAR NILAI SETELAH KATROL — ' + m.toUpperCase(), sz[0] / 2, 16, { align: 'center' });
    d.autoTable({ head: [HDK], body: body, startY: 22, margin: { left: 15, right: 15 }, styles: { fontSize: 9 }, headStyles: { fillColor: [15, 23, 42] } });
    return downloadBlob(nm + '.pdf', d.output('arraybuffer'));
  }

  /* ==================================================================
     TAB 4: ANALISIS & PROGRAM REMEDIAL (`ljk-ana`)
     ================================================================== */
  function renderAnalisisView(c) {
    var mp = S.am || S.cfg.mapel;
    var klMap = {};
    S.hasil.filter(function (h) { return h.mapel === mp; }).forEach(function (h) { klMap[h.kelas || '-'] = 1; });
    var kl = Object.keys(klMap).sort();
    var A = E.hitungAnalisis(S);

    var headerHtml = UI.pageHead('Analisis Hasil Belajar & Butir Soal', 'Statistik, tingkat kesukaran (p), daya pembeda (DP), reliabilitas KR-20, TP, dan program remedial.') +
      '<div class="card"><div class="grid2">' +
      '<div><label>Mata pelajaran</label><select id="ljk-am">' + mapelOptions(mp) + '</select></div>' +
      '<div><label>Kelas</label><select id="ljk-ak"><option value="">Semua kelas</option>' + kl.map(function (cl) { return '<option' + (S.ak === cl ? ' selected' : '') + '>' + esc(cl) + '</option>'; }).join('') + '</select></div>' +
      '</div>';

    if (!A.L.length) {
      c.innerHTML = headerHtml + '<p class="hint" style="margin-top:10px">Belum ada hasil koreksi untuk pilihan ini.</p></div>';
      c.querySelector('#ljk-am').onchange = function (e) { S.am = e.target.value; S.ak = ''; saveState(); renderAnalisisView(c); };
      c.querySelector('#ljk-ak').onchange = function (e) { S.ak = e.target.value; saveState(); renderAnalisisView(c); };
      return;
    }

    var kkm = Number(S.cfg.kkm || 75);
    var ring = [
      ['Jumlah peserta', A.L.length], ['Rata-rata', f2(A.st.m, 1)], ['Median', f2(A.st.med, 1)],
      ['Simpangan baku', f2(A.st.sd, 1)], ['Tertinggi / Terendah', fm1(A.st.mx) + ' / ' + fm1(A.st.mn)],
      ['Tuntas (KKM ' + kkm + ')', A.tun + ' (' + f2(A.tun / A.L.length * 100, 0) + '%)'],
      ['Pengayaan', A.pen], ['Reliabilitas KR-20', A.kr === null ? '-' : f2(A.kr)]
    ];

    var tpSec = A.tpa.length ? '<div class="card"><h3>Capaian Tujuan Pembelajaran (TP)</h3>' + A.tpa.map(function (t) {
      var st = t.pct >= 75 ? 'Tercapai' : (t.pct >= 60 ? 'Perlu penguatan' : 'Belum tercapai');
      return '<div class="ljk-q"><b style="width:52px;text-align:left">' + esc(t.kode) + '</b>' + barHtml(t.pct, t.pct < 60 ? 'var(--bad)' : '') + '<span style="width:44px;text-align:right">' + f2(t.pct, 0) + '%</span></div><div class="hint" style="margin:-2px 0 6px 58px">' + esc(t.teks || '-') + ' · ' + st + '</div>';
    }).join('') + '</div>' : '';

    var pgTable = A.pg.length ? '<div class="tw"><table class="tb"><thead><tr><th>No</th><th>Kunci</th><th>p</th><th>Kesukaran</th><th>DP</th><th>Daya Pembeda</th><th>A%</th><th>B%</th><th>C%</th><th>D%</th><th>Kosong%</th><th>Catatan</th></tr></thead><tbody>' +
      A.pg.map(function (q) {
        return '<tr><td>' + q.no + '</td><td><b>' + q.kc + '</b></td><td>' + f2(q.p) + '</td><td' + (q.kat === 'Sukar' ? ' style="color:var(--bad)"' : '') + '>' + q.kat + '</td><td>' + f2(q.dp) + '</td><td' + ((q.dk === 'Jelek' || q.dk === 'Negatif') ? ' style="color:var(--bad)"' : '') + '>' + q.dk + '</td>' +
          q.dist.map(function (x, j) { return '<td>' + ('ABCD'[j] === q.kc ? '<b>' + f2(x, 0) + '</b>' : f2(x, 0)) + '</td>'; }).join('') +
          '<td>' + f2(q.kos, 0) + '</td><td>' + esc(q.rc) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="hint">Belum ada kunci PG atau peserta Paket A untuk dianalisis.</p>';

    var BNT = ['Tes ulang', 'Penugasan terstruktur', 'Pembelajaran ulang kelompok', 'Tutor sebaya', 'Proyek mini'];
    var KEG = ['Soal tingkat lanjut (HOTS)', 'Proyek atau eksplorasi', 'Tutor sebaya untuk teman', 'Presentasi atau diskusi', 'Riset mandiri'];
    var remRows = A.L.filter(function (x) { return x.fin0 < kkm; }).sort(function (a, b) { return a.fin0 - b.fin0; });
    var penRows = A.L.filter(function (x) { return x.fin0 >= PENG(); }).sort(function (a, b) { return b.fin0 - a.fin0; });

    function remSel(val, list, kind, id) {
      return '<select data-' + kind + '="' + id + '" data-f="' + (kind === 'rem' ? 'bentuk' : 'kegiatan') + '" style="min-width:140px"><option value="">Pilih</option>' + list.map(function (o) {
        return '<option' + (val === o ? ' selected' : '') + '>' + o + '</option>';
      }).join('') + '</select>';
    }

    var remHtml = '<div class="card" id="ljk-remc"><h3>Program Remedial & Pengayaan</h3>' +
      '<div class="grid2"><div><label>Batas nilai pengayaan</label><input id="ljk-rp" type="number" min="50" max="100" data-rset="pen" value="' + PENG() + '"></div>' +
      '<div style="display:flex;align-items:end"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-rset="cap" ' + (S.remCap !== false ? 'checked' : '') + '> Nilai remedial dibatasi maks KKM (' + kkm + ')</label></div></div>' +
      '<h4 style="margin-top:12px">Peserta Remedial (' + remRows.length + ')</h4>' +
      (remRows.length ? '<div class="tw"><table class="tb"><thead><tr><th>Nama</th><th>Awal</th><th>Bentuk</th><th>Tanggal</th><th>Nilai Rem.</th><th>Akhir</th></tr></thead><tbody>' +
        remRows.map(function (h) {
          var m2 = h.rem || {};
          return '<tr><td><b>' + esc(h.nama) + '</b><div class="hint" style="margin:0">' + esc(h.kelas || '') + '</div></td><td>' + fm1(h.fin0) + '</td><td>' + remSel(m2.bentuk, BNT, 'rem', h.id) + '</td><td><input type="date" data-rem="' + h.id + '" data-f="tgl" value="' + esc(m2.tgl || '') + '" style="width:136px"></td><td><input type="number" min="0" max="100" step="any" data-rem="' + h.id + '" data-f="nilai" value="' + (m2.nilai === undefined ? '' : esc(m2.nilai)) + '" style="width:76px"></td><td><b>' + fm1(h.fin) + '</b></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="hint">Tidak ada peserta di bawah KKM.</p>') +
      '<h4 style="margin-top:12px">Peserta Pengayaan (' + penRows.length + ')</h4>' +
      (penRows.length ? '<div class="tw"><table class="tb"><thead><tr><th>Nama</th><th>Nilai</th><th>Kegiatan</th><th>Tanggal</th></tr></thead><tbody>' +
        penRows.map(function (h) {
          var m3 = h.pen || {};
          return '<tr><td><b>' + esc(h.nama) + '</b><div class="hint" style="margin:0">' + esc(h.kelas || '') + '</div></td><td>' + fm1(h.fin0) + '</td><td>' + remSel(m3.kegiatan, KEG, 'pen', h.id) + '</td><td><input type="date" data-pen="' + h.id + '" data-f="tgl" value="' + esc(m3.tgl || '') + '" style="width:136px"></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="hint">Belum ada peserta mencapai batas pengayaan.</p>') +
      '<div class="row-wrap" style="margin-top:12px"><button class="btn btn-p" type="button" id="ljk-rem-pdf">Cetak Program (PDF)</button><button class="btn" type="button" id="ljk-rem-xlsx">Unduh Program (Excel)</button></div></div>';

    c.innerHTML = headerHtml +
      '<div class="row-wrap" style="margin-top:10px"><button class="btn btn-p" type="button" id="ljk-ana-pdf">Unduh Laporan Analisis (PDF)</button><button class="btn" type="button" id="ljk-ana-xlsx">Unduh Analisis (Excel)</button></div></div>' +
      '<div class="kpi-grid">' + ring.slice(0, 6).map(function (r) {
        return '<div class="sc"><div class="ic" style="background:#4f46e5">' + UI.ico('chart-column', 17) + '</div><div><b>' + r[1] + '</b><span>' + r[0] + '</span></div></div>';
      }).join('') + '</div>' +
      '<div class="card"><h3>Distribusi Nilai</h3>' + A.bn.map(function (b) {
        return '<div class="ljk-q"><b style="width:56px;text-align:left">' + b[0] + '</b>' + barHtml(b[1] / A.L.length * 100) + '<span style="width:28px;text-align:right">' + b[1] + '</span></div>';
      }).join('') + '</div>' +
      tpSec +
      '<div class="card"><h3>Analisis Butir PG (Paket A, n=' + A.n + ')</h3>' + pgTable + '</div>' +
      '<div class="card"><h3>Rekomendasi Tindak Lanjut</h3><ul style="padding-left:18px;margin:0">' + A.rek.map(function (t) { return '<li style="margin-bottom:6px">' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      remHtml;

    c.querySelector('#ljk-am').onchange = function (e) { S.am = e.target.value; S.ak = ''; saveState(); renderAnalisisView(c); };
    c.querySelector('#ljk-ak').onchange = function (e) { S.ak = e.target.value; saveState(); renderAnalisisView(c); };
    c.querySelector('#ljk-ana-pdf').onclick = function () { exportAnalisis('pdf'); };
    c.querySelector('#ljk-ana-xlsx').onclick = function () { exportAnalisis('xlsx'); };
    c.querySelector('#ljk-rem-pdf').onclick = function () { exportRemedialProgram('pdf'); };
    c.querySelector('#ljk-rem-xlsx').onclick = function () { exportRemedialProgram('xlsx'); };

    c.querySelector('#ljk-remc').onchange = function (e) {
      var t = e.target, d = t.dataset || {};
      if (d.rem || d.pen) {
        var h = S.hasil.find(function (x) { return x.id == (d.rem || d.pen); });
        if (!h) return;
        var k2 = d.rem ? 'rem' : 'pen';
        h[k2] = h[k2] || {};
        h[k2][d.f] = t.value;
        saveState();
        renderAnalisisView(c);
      } else if (d.rset === 'pen') {
        S.pen = Math.max(50, Math.min(100, +t.value || 90));
        saveState();
        renderAnalisisView(c);
      } else if (d.rset === 'cap') {
        S.remCap = t.checked;
        saveState();
        renderAnalisisView(c);
      }
    };
  }

  function exportAnalisis(f) {
    var A = E.hitungAnalisis(S);
    if (!A.L.length) return UI.toast('Belum ada hasil.', 'err');
    var jd = 'Analisis Hasil Belajar & Butir Soal ' + A.m + ' - ' + S.cfg.sem + ' ' + S.cfg.tp;
    var PGH = ['No', 'Kunci', 'p', 'Kategori', 'DP', 'Kategori', 'A%', 'B%', 'C%', 'D%', 'Kosong%', 'Catatan'];
    var pgr = A.pg.map(function (q) { return [q.no, q.kc, f2(q.p), q.kat, f2(q.dp), q.dk].concat(q.dist.map(function (x) { return f2(x, 0); }), [f2(q.kos, 0), q.rc]); });
    var nm = 'Analisis-' + A.m.replace(/[^\w]+/g, '-') + '.' + f;
    if (f === 'xlsx') {
      if (!global.XLSX) return ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () { return exportAnalisis(f); });
      var wb = global.XLSX.utils.book_new();
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([[jd], [], ['Rata-rata', f2(A.st.m, 1)], ['Tuntas', A.tun + ' / ' + A.L.length], ['KR-20', A.kr === null ? '-' : f2(A.kr)], [], ['Distribusi']].concat(A.bn)), 'Ringkasan');
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([PGH].concat(pgr)), 'Butir PG');
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([['Rekomendasi']].concat(A.rek.map(function (t) { return [t]; }))), 'Rekomendasi');
      return downloadBlob(nm, global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }
    if (!global.jspdf) return ensureLjkLibs(['jspdf'], function () { return !!global.jspdf; }, 'PDF', function () { return exportAnalisis(f); });
    var sz = E.KT[S.kertas] || E.KT.A4, d = new global.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: sz });
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.text(jd, sz[0] / 2, 16, { align: 'center' });
    d.autoTable({ head: [PGH], body: pgr.length ? pgr : [['-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', 'Belum ada data']], startY: 24, margin: { left: 12, right: 12 }, styles: { fontSize: 7.5 }, headStyles: { fillColor: [15, 23, 42] } });
    return downloadBlob(nm, d.output('arraybuffer'));
  }

  function exportRemedialProgram(f) {
    var A = E.hitungAnalisis(S);
    if (!A.L.length) return UI.toast('Belum ada hasil.', 'err');
    var kkm = Number(S.cfg.kkm || 75);
    var rem = A.L.filter(function (x) { return x.fin0 < kkm; });
    var pen = A.L.filter(function (x) { return x.fin0 >= PENG(); });
    var HR = ['No', 'Nama', 'Kelas', 'Nilai awal', 'Bentuk', 'Tanggal', 'Nilai remedial', 'Akhir'];
    var RR = rem.map(function (h, i) { var m = h.rem || {}; return [i + 1, h.nama, h.kelas || '-', fm1(h.fin0), m.bentuk || '-', m.tgl || '-', m.nilai || '-', fm1(h.fin)]; });
    var nm = 'Program-Remedial-Pengayaan-' + A.m.replace(/[^\w]+/g, '-') + '.' + f;
    if (f === 'xlsx') {
      if (!global.XLSX) return ensureLjkLibs(['xlsx'], function () { return !!global.XLSX; }, 'Excel', function () { return exportRemedialProgram(f); });
      var wb = global.XLSX.utils.book_new();
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([[S.cfg.sekolah], ['Program Remedial - ' + A.m], [], HR].concat(RR)), 'Remedial');
      global.XLSX.utils.book_append_sheet(wb, global.XLSX.utils.aoa_to_sheet([['No', 'Nama', 'Kelas', 'Nilai', 'Kegiatan', 'Tanggal']].concat(pen.map(function (h, i) { var m = h.pen || {}; return [i + 1, h.nama, h.kelas || '-', fm1(h.fin0), m.kegiatan || '-', m.tgl || '-']; }))), 'Pengayaan');
      return downloadBlob(nm, global.XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }
    if (!global.jspdf) return ensureLjkLibs(['jspdf'], function () { return !!global.jspdf; }, 'PDF', function () { return exportRemedialProgram(f); });
    var sz = E.KT[S.kertas] || E.KT.A4, d = new global.jspdf.jsPDF({ orientation: 'l', unit: 'mm', format: [sz[0], sz[1]] });
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.text('PROGRAM REMEDIAL & PENGAYAAN — ' + A.m.toUpperCase(), sz[1] / 2, 16, { align: 'center' });
    d.autoTable({ head: [HR], body: RR.length ? RR : [['-', 'Tidak ada peserta remedial', '-', '-', '-', '-', '-', '-']], startY: 22, margin: { left: 12, right: 12 }, styles: { fontSize: 8.5 }, headStyles: { fillColor: [15, 23, 42] } });
    return downloadBlob(nm, d.output('arraybuffer'));
  }

  /* ==================================================================
     TAB 5: PENGATURAN LJK, CETAK TEMPLATE, BACKUP & TUR (`ljk-atur`)
     ================================================================== */
  function cetakLjkPdf() {
    if (!global.jspdf) return ensureLjkLibs(['jspdf'], function () { return !!global.jspdf; }, 'PDF', cetakLjkPdf);
    var sz = E.KT[S.kertas] || E.KT.A4, w0 = sz[0], h0 = sz[1], mg = 6;
    var u = Math.min((w0 - 2 * mg) / E.W, (h0 - 2 * mg) / E.H), ox = (w0 - E.W * u) / 2, oy = (h0 - E.H * u) / 2;
    var d = new global.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: sz }), gr = S.lw === 'abu';
    var cB = gr ? [175, 175, 175] : [0, 160, 230], cT = gr ? [60, 60, 60] : [0, 115, 175], cK = [40, 40, 40];
    var X = function (v) { return ox + v * u; }, Y = function (v) { return oy + v * u; }, pt = function (px) { return px * u * 72 / 25.4; };
    var ln = function (a, b, c, e, w) { d.setLineWidth((w || 1.4) * u); d.line(X(a), Y(b), X(c), Y(e)); };
    var rc = function (x, y, w, h, f) { d.setLineWidth(1.4 * u); d.rect(X(x), Y(y), w * u, h * u, f ? 'F' : 'S'); };
    var tx = function (t, x, y, s, o, b) { d.setFont('helvetica', b ? 'bold' : 'normal'); d.setFontSize(pt(s)); d.text(String(t), X(x), Y(y), o || {}); };
    var ci = function (x, y, r, f) { d.setLineWidth(1.3 * u); d.circle(X(x), Y(y), r * u, f ? 'FD' : 'S'); };
    var judul = function (t, cx, y) { d.setTextColor.apply(d, cT); tx(t, cx, y, 14, { align: 'center' }, 1); };

    d.setDrawColor.apply(d, cK);
    [[0, 0, 1, 1], [E.W, 0, -1, 1], [0, E.H, 1, -1], [E.W, E.H, -1, -1]].forEach(function (c) {
      ln(c[0], c[1], c[0] + 26 * c[2], c[1], 2.4);
      ln(c[0], c[1], c[0], c[1] + 26 * c[3], 2.4);
    });
    d.setDrawColor.apply(d, cB); d.setFillColor.apply(d, cB); rc(62, 55, 1008, 27, 1);
    rc(62, 83, 538, 114); ln(150, 83, 150, 197);
    d.setTextColor.apply(d, cT);
    [['PEMERINTAH KABUPATEN MOJOKERTO', 101, 16], ['DINAS PENDIDIKAN', 121, 16], [String(S.cfg.sekolah).toUpperCase(), 142, 17], ['ASESMEN SUMATIF AKHIR SEMESTER ' + String(S.cfg.sem).toUpperCase(), 168, 18], ['TAHUN PELAJARAN ' + S.cfg.tp, 189, 16]].forEach(function (r) {
      tx(r[0], 375, r[1], r[2], { align: 'center' }, 1);
    });
    d.setDrawColor.apply(d, cB); rc(62, 203, 538, 28, 1); d.setTextColor(255, 255, 255); tx('LEMBAR JAWABAN', 331, 224, 20, { align: 'center' }, 1);
    rc(62, 237, 538, 94); d.setTextColor.apply(d, cT); tx('CONTOH CARA MENGHITAMKAN', 331, 256, 14, { align: 'center' });
    d.setDrawColor.apply(d, cB);
    var bx = function (x, y, w, h, t) { rc(x, y, w, h); judul(t, x + w / 2, y + 18); ln(x, y + 25, x + w, y + 25); };
    bx(62, 337, 188, 323, 'NOMOR PESERTA'); E.NX.forEach(function (x) { rc(x - 13, 366, 26, 24); });
    bx(257, 337, 403, 108, 'NAMA PESERTA'); bx(257, 456, 403, 92, ''); ln(458, 456, 458, 548); judul('KELAS', 357, 473); judul('TANDA TANGAN', 559, 473); bx(257, 557, 403, 103, 'NAMA SEKOLAH');
    bx(667, 337, 160, 323, 'TANGGAL UJIAN'); E.TX.forEach(function (x) { rc(x - 13, 366, 26, 24); }); bx(835, 337, 235, 323, 'MATA PELAJARAN');
    d.setTextColor.apply(d, cT); E.MP.forEach(function (m, i) { tx(m.toUpperCase(), 878, 380 + i * 24.1 + 5, 15); });
    rc(62, 667, 1008, 328); ln(62, 700, 1070, 700); judul('JAWABAN', 410, 692);
    tx('I.', 70, 734, 20, {}, 1); tx('II.', 540, 734, 20, {}, 1); tx('III.', 722, 734, 20, {}, 1);
    E.BSTD.forEach(function (b) {
      d.setDrawColor.apply(d, cB); d.setTextColor.apply(d, cB);
      var lbl = b.t === 'pg' ? 'ABCD'[b.i] : (b.t === 'kk' ? String(b.i + 1) : ((b.t === 'no' || b.t === 'tg') ? String(b.i) : ''));
      if (b.t === 'kk') rc(b.x - 10.5, b.y - 10.5, 21, 21);
      else if (b.t === 'bs') rc(b.x - 9, b.y - 9, 18, 18);
      else ci(b.x, b.y, 9.5);
      if (lbl) tx(lbl, b.x, b.y + 4, 11, { align: 'center' });
      if ((b.t === 'pg' || b.t === 'kk') && b.i === 0) { d.setTextColor.apply(d, cT); tx(b.n + 1, b.x - 18, b.y + 4, 11, { align: 'right' }); }
    });
    d.setTextColor.apply(d, cT);
    E.BX.forEach(function (c, n) {
      var y0 = n < 3 ? 719 : 868;
      tx('B/R', c[0], y0, 11, { align: 'center' });
      tx('S/TR', c[1], y0, 11, { align: 'center' });
      tx(n + 1, c[0] - 26, y0 + 19, 11, { align: 'center' });
    });
    d.setDrawColor.apply(d, cB);
    for (var i = 0; i < 16; i++) ln(62, 1029 + i * 33.6, 1070, 1029 + i * 33.6, 1);
    d.setTextColor.apply(d, cT); tx('IV.', 66, 1022, 20, {}, 1);
    d.setTextColor(120, 120, 120); tx('Template LJK 26. SmartEdu_Claude-Antigravity - ' + E.PW, E.W / 2, (h0 - 4.5 - oy) / u, 8, { align: 'center' });
    return downloadBlob('Template-LJK-' + (S.kertas || 'A4') + (gr ? '-abu' : '') + '.pdf', d.output('arraybuffer'));
  }

  function renderAturView(c) {
    var F = [['sekolah', 'Nama sekolah'], ['tp', 'Tahun pelajaran'], ['sem', 'Semester'], ['kelas', 'Kelas bawaan'], ['tgl', 'Tanggal ujian cadangan'], ['guru', 'Nama guru'], ['nipG', 'NIP guru'], ['kepsek', 'Nama kepala sekolah'], ['nipK', 'NIP kepala sekolah'], ['kkm', 'KKM']];
    var sisTxt = (S.sis || []).map(function (s) { return [s.no || '', s.nama, s.kelas || ''].join(';'); }).join('\n');

    c.innerHTML =
      UI.pageHead('Pengaturan LJK, Template & Cadangan', 'Sinkronisasi Cloud Google Sheets, cetak template LJK, daftar siswa, dan backup JSON.') +
      '<div class="card"><h3>' + UI.ico('cloud-check', 16) + ' Sinkronisasi Google Sheets & Drive</h3>' +
      '<p class="hint">Simpan hasil LJK, kunci, template, dan foto bukti ke Google Sheets/Drive sekolah.</p>' +
      '<div class="row-wrap">' +
      '<button class="btn btn-p" type="button" id="ljk-sync-now">' + UI.ico('cloud-arrow-up', 15) + ' Simpan ke Sheets Sekarang</button>' +
      '<button class="btn" type="button" id="ljk-pull-now">' + UI.ico('download', 15) + ' Muat dari Sheets & Roster</button>' +
      '</div>' +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="ljk-foto-on" ' + (S.foto !== false ? 'checked' : '') + '> Unggah foto bukti LJK otomatis ke Google Drive</label>' +
      '</div>' +
      '<div class="card"><h3>Cetak Template LJK Resmi</h3><p class="hint">Cetak dengan skala 100% (Actual Size). Saat memindai cetakan ini, ketuk 4 tanda siku di sudut kertas.</p>' +
      '<div class="grid2"><div><label>Ukuran Kertas</label><select id="ljk-lkt"><option' + (S.kertas !== 'F4' ? ' selected' : '') + '>A4</option><option' + (S.kertas === 'F4' ? ' selected' : '') + '>F4</option></select></div>' +
      '<div><label>Warna Cetak</label><select id="ljk-lkw"><option value="biru"' + (S.lw !== 'abu' ? ' selected' : '') + '>Biru (Printer Berwarna)</option><option value="abu"' + (S.lw === 'abu' ? ' selected' : '') + '>Abu-abu Muda (Hitam Putih)</option></select></div></div>' +
      '<div style="margin-top:10px"><button class="btn btn-p" type="button" id="ljk-cetak-btn">' + UI.ico('print', 15) + ' Unduh PDF Template LJK</button></div></div>' +
      '<div class="card"><h3>Identitas Sekolah & Pengesahan</h3><div class="grid2">' +
      F.map(function (f) { return '<div><label>' + f[1] + '</label><input data-cfg="' + f[0] + '" value="' + esc(S.cfg[f[0]]) + '"></div>'; }).join('') +
      '<div><label>Mata pelajaran aktif</label><select data-cfg="mapel">' + mapelOptions(S.cfg.mapel) + '</select></div></div></div>' +
      '<div class="card"><h3>Daftar Siswa untuk Auto-Cocok Nomor Peserta</h3><p class="hint">Format: NomorPeserta;Nama;Kelas per baris, atau tarik otomatis dari Master Siswa SmartEdu.</p>' +
      '<textarea id="ljk-ssis" rows="5">' + esc(sisTxt) + '</textarea>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn btn-p" type="button" id="ljk-sis-simpan">Simpan Daftar</button><button class="btn btn-sky" type="button" id="ljk-sis-tarik">Tarik dari Master SmartEdu</button><input type="file" id="ljk-sisf" accept=".csv,.txt" style="width:auto"></div>' +
      '<p class="hint" id="ljk-sism">' + (S.sis || []).length + ' siswa tersimpan.</p></div>' +
      '<div class="card"><h3>Template Pembacaan & Kepekaan</h3>' +
      '<label>Template aktif</label><select id="ljk-tsel"><option value="std"' + (S.at === 'std' ? ' selected' : '') + '>Standar ASAS Ganjil (30 PG, 5 Kompleks, 5 B/S)</option>' +
      (S.tpl || []).map(function (t) { return '<option value="' + esc(t.id) + '"' + (S.at === t.id ? ' selected' : '') + '>' + esc(t.nama) + ' (PG)</option>'; }).join('') + '</select>' +
      '<div class="row-wrap" style="margin-top:8px"><button class="btn" type="button" id="ljk-tnew">Tambah Template dari Foto</button><button class="btn btn-d" type="button" id="ljk-tdel">Hapus Template</button></div>' +
      '<label>Batas bulatan dianggap terisi: <span id="ljk-v1">' + Math.round(S.thr * 100) + '</span>%</label><input type="range" id="ljk-thr" min="10" max="70" value="' + Math.round(S.thr * 100) + '">' +
      '<label>Batas gelap pensil: <span id="ljk-v2">' + S.tv + '</span></label><input type="range" id="ljk-tv" min="80" max="200" value="' + S.tv + '">' +
      '</div>' +
      '<div class="card"><h3>Cadangan & Pulihkan Data LJK (JSON)</h3>' +
      '<div class="row-wrap"><button class="btn" type="button" id="ljk-bak-dl">' + UI.ico('download', 15) + ' Unduh Cadangan JSON</button><input type="file" id="ljk-rf" accept=".json,application/json" style="width:auto"><button class="btn btn-d" type="button" id="ljk-rs">Hapus Semua Hasil LJK</button></div>' +
      '<div style="margin-top:10px"><button class="btn sm" type="button" id="ljk-tur-btn">Mulai Panduan Singkat LJK</button></div></div>';

    bindAturEvents(c);
  }

  function bindAturEvents(c) {
    c.querySelector('#ljk-sync-now').onclick = function () { syncToCloud(false); };
    c.querySelector('#ljk-pull-now').onclick = function () { pullFromCloud(true).then(function () { renderAturView(c); }); };
    c.querySelector('#ljk-cetak-btn').onclick = cetakLjkPdf;
    c.querySelector('#ljk-foto-on').onchange = function (e) { S.foto = e.target.checked; saveState(); };
    c.querySelector('#ljk-lkt').onchange = function (e) { S.kertas = e.target.value; saveState(); };
    c.querySelector('#ljk-lkw').onchange = function (e) { S.lw = e.target.value; saveState(); };
    c.querySelector('#ljk-tsel').onchange = function (e) { S.at = e.target.value; saveState(); B = E.buildBubbles(S); };
    c.querySelector('#ljk-tnew').onclick = function () {
      tmode = true;
      global.SEApp.go('ljk-scan').then(function () { document.getElementById('ljk-fg').click(); });
    };
    c.querySelector('#ljk-tdel').onclick = function (e) {
      if (S.at === 'std') return UI.toast('Template standar tidak dapat dihapus.', 'err');
      var b = e.currentTarget;
      if (!b.dataset.s) { b.dataset.s = '1'; b.textContent = 'Ketuk lagi untuk hapus'; return; }
      S.tpl = S.tpl.filter(function (t) { return t.id != S.at; });
      S.at = 'std'; saveState(); B = E.buildBubbles(S);
      renderAturView(c);
    };
    c.querySelector('#ljk-sis-simpan').onclick = function () {
      S.sis = document.getElementById('ljk-ssis').value.split(/\r?\n/).map(function (l) {
        return l.split(/[\t;,]/).map(function (x) { return x.trim(); });
      }).filter(function (a, i) {
        return a[0] && !(i === 0 && /^(no|nomor|nama|nis)/i.test(a[0]));
      }).map(function (a) {
        return /^[\d\- ]+$/.test(a[0]) && a.length > 1 ? { no: a[0].replace(/\D/g, ''), nama: a[1], kelas: a[2] || '' } : { no: '', nama: a[0], kelas: a[1] || '' };
      });
      saveState();
      refreshDatalist();
      document.getElementById('ljk-sism').textContent = S.sis.length + ' siswa tersimpan.';
      UI.toast(S.sis.length + ' siswa tersimpan.', 'ok');
    };
    c.querySelector('#ljk-sis-tarik').onclick = function () {
      pullFromCloud(true).then(function () { renderAturView(c); });
    };
    c.querySelector('#ljk-sisf').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (t) { document.getElementById('ljk-ssis').value = t; c.querySelector('#ljk-sis-simpan').click(); });
    };
    c.querySelector('#ljk-bak-dl').onclick = function () {
      downloadBlob('Cadangan-LJK-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ app: 'koreksi-ljk', v: 1, data: S }));
    };
    c.querySelector('#ljk-rf').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (txt) {
        var j = JSON.parse(txt), d = j.data;
        if (j.app !== 'koreksi-ljk' || !d || !d.cfg || !Array.isArray(d.hasil)) throw new Error('Berkas cadangan tidak valid.');
        S.cfg = Object.assign(S.cfg, d.cfg);
        S.keys = d.keys || S.keys;
        S.hasil = d.hasil;
        S.thr = d.thr || 0.3;
        S.tv = d.tv || 140;
        saveState();
        UI.toast('Dipulihkan: ' + d.hasil.length + ' hasil koreksi.', 'ok');
        renderAturView(c);
      }).catch(function (err) { UI.toast(err.message, 'err'); });
    };
    c.querySelector('#ljk-rs').onclick = function (e) {
      var b = e.currentTarget;
      if (!b.dataset.s) { b.dataset.s = '1'; b.textContent = 'Ketuk lagi untuk hapus semua'; return; }
      S.hasil = []; saveState();
      UI.toast('Semua hasil LJK lokal dihapus.');
      renderAturView(c);
    };
    c.querySelector('#ljk-tur-btn').onclick = startTour;
    c.oninput = function (e) {
      var t = e.target;
      if (t.dataset.cfg) S.cfg[t.dataset.cfg] = t.dataset.cfg === 'kkm' ? +t.value : t.value;
      else if (t.id === 'ljk-thr') { S.thr = t.value / 100; document.getElementById('ljk-v1').textContent = t.value; }
      else if (t.id === 'ljk-tv') { S.tv = +t.value; document.getElementById('ljk-v2').textContent = t.value; }
      else return;
      saveState();
    };
  }

  /* ---- Tur Panduan Singkat LJK ---- */
  var TUR = [
    { t: 'Selamat datang di Modul Koreksi LJK', x: 'Panduan singkat ini membantu Anda mulai memindai lembar jawaban secara cepat.', v: 'ljk-scan' },
    { t: '1. Atur Data & Roster', x: 'Isi data sekolah, guru, KKM, atau tarik roster siswa langsung dari SmartEdu.', v: 'ljk-atur' },
    { t: '2. Isi Kunci & TP', x: 'Pilih mapel dan paket, atur bobot soal PG, Kompleks, B/S, Isian, serta Tujuan Pembelajaran.', v: 'ljk-kunci' },
    { t: '3. Pindai / Entri LJK', x: 'Ambil foto LJK atau gunakan Entri Manual. Periksa kotak Perlu ditinjau lalu Simpan.', v: 'ljk-scan' },
    { t: '4. Hasil, Katrol & Kirim ke SmartEdu', x: 'Di Hasil, Anda bisa mengekspor PDF/Word/Excel dan mengirim nilai langsung ke Buku Nilai SmartEdu.', v: 'ljk-hasil' },
    { t: '5. Analisis & Remedial', x: 'Lihat KR-20, daya pembeda butir PG, dan cetak lembar penugasan remedial/pengayaan.', v: 'ljk-ana' }
  ];

  function startTour() {
    turIdx = 0;
    showTourStep();
  }
  function showTourStep() {
    var box = document.getElementById('ljk-tur');
    if (!box) return;
    var s = TUR[turIdx];
    global.SEApp.go(s.v).then(function () {
      box.hidden = false;
      document.getElementById('ljk-tt').textContent = s.t;
      document.getElementById('ljk-tx').textContent = s.x;
      document.getElementById('ljk-tp2').textContent = 'Langkah ' + (turIdx + 1) + ' dari ' + TUR.length;
      document.getElementById('ljk-tb').hidden = turIdx === 0;
      document.getElementById('ljk-tn').textContent = turIdx === TUR.length - 1 ? 'Selesai' : 'Berikutnya';
    });
  }

  function initTourListeners() {
    var cls = document.getElementById('ljk-tur-close');
    var prev = document.getElementById('ljk-tb');
    var next = document.getElementById('ljk-tn');
    if (cls) cls.onclick = function () { document.getElementById('ljk-tur').hidden = true; S.tur = 1; saveState(); };
    if (prev) prev.onclick = function () { if (turIdx > 0) { turIdx--; showTourStep(); } };
    if (next) next.onclick = function () {
      if (turIdx >= TUR.length - 1) { document.getElementById('ljk-tur').hidden = true; S.tur = 1; saveState(); }
      else { turIdx++; showTourStep(); }
    };
  }

  global.LjkModule = {
    load: loadLocal,
    applyBootDefaults: applyBootDefaults,
    pullFromCloud: pullFromCloud,
    syncToCloud: syncToCloud,
    flushOfflineQueue: flushOfflineQueue,
    initTourListeners: initTourListeners,
    openManual: openManual,
    getStats: function () {
      var list = getAllScored();
      return { count: list.length, mapel: S.cfg.mapel };
    },
    views: {
      'ljk-scan': function (c) { return loadLocal().then(function () { renderScanView(c); }); },
      'ljk-kunci': function (c) { return loadLocal().then(function () { renderKunciView(c); }); },
      'ljk-hasil': function (c) { return loadLocal().then(function () { renderHasilView(c); }); },
      'ljk-ana': function (c) { return loadLocal().then(function () { renderAnalisisView(c); }); },
      'ljk-atur': function (c) { return loadLocal().then(function () { renderAturView(c); }); }
    }
  };
})(window);
