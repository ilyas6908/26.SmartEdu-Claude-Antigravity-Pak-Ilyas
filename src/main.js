/**
 * 26. SmartEdu_Claude-Antigravity — Main Application Controller & Router
 * Menggabungkan:
 *  - Autentikasi Multi-Peran (Username/Password, PIN Cepat LJK, Portal CBT Siswa, Mode Offline LJK)
 *  - Navigasi Pintar Multi-Device (Sidebar Desktop + Bottom Bar 4 Menu & Drawer "Lainnya" di HP)
 *  - Sinkronisasi Offline-First & Pengaturan URL Google Apps Script
 */
(function (global) {
  'use strict';

  var UI = global.SEUi;
  var API = global.SEApi;
  var ST = global.SEStorage;
  var LJK = global.LjkModule;
  var SE = global.SmartEduModule;

  var qs = new URLSearchParams(global.location.search || '');
  if (qs.get('gas')) {
    try { API.setGasUrl(qs.get('gas')); } catch (e) {}
  }

  var APP_MODE = global.APP_MODE || (String(qs.get('mode') || '').toLowerCase() === 'siswa' ? 'siswa' : 'staff');
  var APP_PREFILL = global.APP_PREFILL || ((qs.get('u') && qs.get('p')) ? { u: qs.get('u'), p: qs.get('p') } : null);
  var TOK_KEY = APP_MODE === 'siswa' ? 'se26_token_siswa' : 'se26_token_staff';
  var APP_CREDIT = 'Powered by Ilyas Auliya Alqarany @2026';

  var APP = {
    token: null,
    user: null,
    boot: null,
    view: null,
    offlineOnly: false,
    theme: (function () { try { return localStorage.getItem('se26_theme') || 'light'; } catch (e) { return 'light'; } })()
  };

  if (APP.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

  /* Preload app.css teks untuk generator PDF / cetak iframe offline */
  if (!global.__APP_CSS_TEXT && /^https?:/.test(global.location.protocol)) {
    fetch('src/app.css').then(function (r) { return r.ok ? r.text() : ''; }).then(function (txt) {
      if (txt) global.__APP_CSS_TEXT = txt;
    }).catch(function () {});
  }

  var NAV = [
    {
      g: 'Utama',
      items: [
        { id: 'dashboard', t: 'Dashboard', i: 'gauge-high' },
        { id: 'pemantauan', t: 'Pemantauan Sekolah', i: 'user-check', roles: ['ADMIN', 'KEPSEK'] },
        { id: 'ljk-kepsek', t: 'Rekap LJK Sekolah', i: 'award', roles: ['ADMIN', 'KEPSEK'] }
      ]
    },
    {
      g: 'Koreksi LJK (OMR)',
      items: [
        { id: 'ljk-scan', t: 'Pindai & Entri LJK', i: 'camera', offline: 1 },
        { id: 'ljk-kunci', t: 'Kunci, TP & Bank LJK', i: 'key', offline: 1 },
        { id: 'ljk-hasil', t: 'Hasil, Katrol & Ekspor', i: 'clipboard-check', offline: 1 },
        { id: 'ljk-ana', t: 'Analisis & Remedial LJK', i: 'chart-column', offline: 1 },
        { id: 'ljk-atur', t: 'Template, Cetak & Backup', i: 'gear', offline: 1 }
      ]
    },
    {
      g: 'Administrasi Guru',
      items: [
        { id: 'journal', t: 'Jurnal & Presensi', i: 'book-open' },
        { id: 'presence', t: 'Rekap Presensi', i: 'calendar-check' },
        { id: 'schedule', t: 'Jadwal Pelajaran', i: 'table-cells' },
        { id: 'grades', t: 'Buku Nilai', i: 'clipboard-check' },
        { id: 'leger', t: 'Rapor & Leger', i: 'award', roles: ['ADMIN', 'GURU', 'KEPSEK'] },
        { id: 'plans', t: 'Perangkat Ajar AI', i: 'folder-open' },
        { id: 'report', t: 'Laporan Bulanan', i: 'file-lines' }
      ]
    },
    {
      g: 'Asesmen & CBT',
      items: [
        { id: 'aigen', t: 'AI Generator Soal', i: 'wand-magic-sparkles' },
        { id: 'bank', t: 'Bank Soal', i: 'database' },
        { id: 'packages', t: 'Paket & Jadwal Ujian', i: 'clipboard-list' },
        { id: 'proctor', t: 'Pengawasan CBT', i: 'tower-broadcast' },
        { id: 'essay', t: 'Koreksi Uraian CBT', i: 'pen-to-square' },
        { id: 'analysis', t: 'Analisis CBT', i: 'chart-column' },
        { id: 'remedial', t: 'Remedial CBT', i: 'life-ring' }
      ]
    },
    {
      g: 'Master Data & Sistem',
      items: [
        { id: 'school', t: 'Profil Sekolah', i: 'school', roles: ['ADMIN'] },
        { id: 'classes', t: 'Kelas', i: 'chalkboard' },
        { id: 'subjects', t: 'Mata Pelajaran', i: 'book' },
        { id: 'calendar', t: 'Kalender Akademik', i: 'calendar-days' },
        { id: 'students', t: 'Siswa & Peserta', i: 'users' },
        { id: 'users', t: 'Pengguna', i: 'user-shield', roles: ['ADMIN'] },
        { id: 'backup', t: 'Backup & Pemulihan', i: 'shield-halved', roles: ['ADMIN'] },
        { id: 'settings', t: 'Pengaturan Sistem', i: 'gear', roles: ['ADMIN'] },
        { id: 'logs', t: 'Log Aktivitas', i: 'clock-rotate-left', roles: ['ADMIN'] }
      ]
    }
  ];

  /* Tambahan View Khusus Rekap LJK Sekolah (Admin & Kepala Sekolah) */
  function renderLjkKepsekView(c) {
    c.innerHTML = UI.pageHead('Rekap LJK Seluruh Guru', 'Gabungan hasil koreksi LJK lintas guru dari lembar "Semua Rekap" Google Sheets.') +
      '<div class="empty"><div class="spin"></div>Memuat rekap gabungan...</div>';
    API.call(APP.token, 'ljkKepsekRekap', {}).then(function (r) {
      var rows = (r && r.rows) || [];
      if (!rows.length) {
        c.innerHTML = UI.pageHead('Rekap LJK Seluruh Guru', '') + '<div class="card empty">Belum ada data pada lembar "Semua Rekap". Guru perlu menekan Sinkron Cloud setelah koreksi LJK.</div>';
        return;
      }
      c.innerHTML = UI.pageHead('Rekap LJK Seluruh Guru', 'Total ' + rows.length + ' entri nilai LJK tercatat.') +
        '<div class="card"><div class="tw"><table class="tb"><thead><tr><th>Guru</th><th>Nama Siswa</th><th>Kelas</th><th>Mapel</th><th>Paket</th><th>Nilai</th><th>Ket.</th></tr></thead><tbody>' +
        rows.map(function (x) {
          return '<tr><td>' + UI.esc(x.guru) + '</td><td><b>' + UI.esc(x.nama) + '</b></td><td>' + UI.esc(x.kelas) + '</td><td>' + UI.esc(x.mapel) + '</td><td class="c">' + UI.esc(x.paket) + '</td><td class="c"><b>' + UI.esc(x.nilai) + '</b></td><td>' + UI.esc(x.ket) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }).catch(function (e) { UI.toast(e.message, 'err'); });
  }

  function isItemVisible(item, role, offlineOnly) {
    if (offlineOnly) return !!item.offline;
    if (role === 'KEPSEK') return item.id === 'pemantauan' || item.id === 'leger' || item.id === 'ljk-kepsek';
    if (item.roles && item.roles.indexOf(role) < 0) return false;
    return true;
  }

  function renderLogin() {
    SE.clearView();
    var root = document.getElementById('root');
    var stu = APP_MODE === 'siswa';
    var hasSrv = API.hasServer();
    var gasUrl = API.getGasUrl();

    var features = stu
      ? ['Masuk memakai username & password kartu peserta', 'Token ujian diberikan pengawas ruang', 'Jawaban tersimpan otomatis meski koneksi putus sesaat', 'Dapat diinstal di HP, Tablet, Laptop & iOS']
      : ['Koreksi LJK OMR via kamera / galeri 100% offline', 'Administrasi Guru, Jurnal, Presensi, Jadwal & Leger', 'AI Generator Soal TKA/HOTS & Perangkat Ajar Gemini', 'CBT Online anti-cheat, Proktor & Analisis Psikometri'];

    root.innerHTML =
      '<div class="loginwrap">' +
      '<div class="lhero">' +
      '<img src="assets/logo-sekolah.png" alt="Logo Sekolah" style="height:108px;width:auto;object-fit:contain;margin-bottom:18px;filter:drop-shadow(0 8px 18px rgba(0,0,0,.35))">' +
      '<h1 style="font-size:32px;font-weight:800;letter-spacing:-.02em;line-height:1.15;color:#fff">26. SmartEdu<br>Claude-Antigravity</h1>' +
      '<div style="color:#93c5fd;font-weight:600;margin-top:8px">' + APP_CREDIT + '</div>' +
      '<p style="margin:14px 0 22px;color:#cbd5e1;font-size:15px;max-width:440px;line-height:1.6">' +
      (stu ? 'Portal Ujian Online (CBT). Masuk dengan akun peserta Anda.' : 'Platform sekolah terpadu: Koreksi LJK OMR Cerdas + SmartEdu Enterprise dalam satu aplikasi multi-device.') +
      '</p>' +
      features.map(function (t) {
        return '<div style="margin:7px 0;display:flex;align-items:center;gap:10px;color:#e2e8f0">' + UI.ico('circle-check', 16) + '<span>' + t + '</span></div>';
      }).join('') +
      '</div>' +
      '<div style="display:grid;place-items:center;padding:24px 16px">' +
      '<div style="width:100%;max-width:420px">' +
      '<div style="text-align:center;margin-bottom:16px">' +
      '<img src="assets/logo-sekolah.png" alt="Logo" style="display:block;margin:0 auto 10px;height:82px;width:auto;object-fit:contain">' +
      '<div style="font-size:11.5px;font-weight:700;color:var(--p);letter-spacing:.08em">' + (stu ? 'PORTAL UJIAN ONLINE (CBT)' : 'APLIKASI SEKOLAH TERPADU') + '</div>' +
      '<h2 id="lg-sch" style="font-size:20px;font-weight:800;margin-top:4px">26. SmartEdu_Claude-Antigravity</h2>' +
      '<div class="hdr-credit" style="margin-top:3px">' + APP_CREDIT + '</div>' +
      '<div id="lg-srv-st" class="hint">' + (hasSrv ? (navigator.onLine ? 'Terhubung ke Server Google Apps Script' : 'Offline — gunakan Mode LJK Offline atau tunggu sinyal') : 'Belum terhubung ke Server GAS (Mode Offline LJK tersedia)') + '</div>' +
      '</div>' +
      '<div class="card">' +
      (stu ? '' : '<div class="tabs"><button class="on" type="button" data-lt="staff">Guru / Admin</button><button type="button" data-lt="pin">PIN LJK</button><button type="button" data-lt="siswa">Peserta CBT</button></div>') +
      '<div id="lg-form-pw">' +
      '<label id="lg-l1">' + (stu ? 'Username Peserta (kartu ujian)' : 'Username / NIP') + '</label><input class="inp" id="lg-u" autocomplete="username">' +
      '<label>Password</label><input class="inp" id="lg-p" type="password" autocomplete="current-password">' +
      '<button class="btn btn-p" id="lg-go" type="button" style="width:100%;margin-top:14px;min-height:42px">' + UI.ico('arrow-right', 16) + ' Masuk</button>' +
      '</div>' +
      '<div id="lg-form-pin" hidden>' +
      '<div id="lg-pin-body"><p class="hint">Memuat daftar guru yang mengaktifkan PIN cepat...</p></div>' +
      '</div>' +
      (stu ? '' : '<div style="border-top:1px solid var(--bd);margin-top:14px;padding-top:12px;display:flex;flex-direction:column;gap:8px">' +
        '<button class="btn btn-sky" id="lg-offline" type="button" style="width:100%">' + UI.ico('camera', 16) + ' Buka Koreksi LJK Langsung (Offline)</button>' +
        '<div class="row-wrap" style="justify-content:space-between">' +
        '<button class="btn sm" id="lg-gas-btn" type="button">' + UI.ico('cloud-check', 14) + ' ' + (gasUrl ? 'Ubah URL Server GAS' : 'Hubungkan Server GAS') + '</button>' +
        '<button class="btn sm" id="lg-inst-btn" type="button">' + UI.ico('smartphone', 14) + ' Pasang App</button>' +
        '</div></div>') +
      '</div><footer class="lg-ftr">' + APP_CREDIT + '</footer></div></div></div>';

    var mode = stu ? 'siswa' : 'staff';
    if (hasSrv && navigator.onLine) {
      API.call(null, 'publicInfo', {}).then(function (info) {
        if (info && info.school_name) document.getElementById('lg-sch').textContent = info.school_name;
      }).catch(function () {});
    }

    var tabBtns = root.querySelectorAll('.tabs button');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].onclick = function (ev) {
        var b = ev.currentTarget;
        mode = b.dataset.lt;
        for (var j = 0; j < tabBtns.length; j++) tabBtns[j].classList.toggle('on', tabBtns[j] === b);
        var fPw = document.getElementById('lg-form-pw');
        var fPin = document.getElementById('lg-form-pin');
        if (mode === 'pin') {
          fPw.hidden = true; fPin.hidden = false;
          loadPinUsers();
        } else {
          fPw.hidden = false; fPin.hidden = true;
          document.getElementById('lg-l1').textContent = mode === 'staff' ? 'Username / NIP' : 'Username Peserta (kartu ujian)';
        }
      };
    }

    function doLogin() {
      if (!API.hasServer()) return UI.toast('Isi URL Server Google Apps Script terlebih dahulu lewat tombol "Hubungkan Server GAS", atau gunakan Mode Koreksi LJK Offline.', 'err');
      UI.busy(true, 'Memeriksa akun...');
      API.call(null, mode === 'siswa' ? 'studentLogin' : 'login', {
        username: document.getElementById('lg-u').value,
        password: document.getElementById('lg-p').value
      }).then(function (r) {
        APP.token = r.token;
        APP.user = r.user;
        APP.offlineOnly = false;
        SE.state.token = r.token;
        SE.state.user = r.user;
        try { localStorage.setItem(TOK_KEY, r.token); } catch (e) {}
        return startStaffOrStudent();
      }).catch(function (e) {
        UI.toast(e.message, 'err');
      }).then(function () { UI.busy(false); });
    }

    document.getElementById('lg-go').onclick = doLogin;
    document.getElementById('lg-p').onkeydown = function (e) { if (e.key === 'Enter') doLogin(); };

    var offBtn = document.getElementById('lg-offline');
    if (offBtn) {
      offBtn.onclick = function () {
        APP.offlineOnly = true;
        APP.token = null;
        APP.user = { id: 'offline', name: 'Mode Offline LJK', role: 'GURU' };
        APP.boot = { name: 'Mode Offline LJK', role: 'GURU', school: { school_name: 'SMP Negeri 1 Gondang' } };
        renderShell();
        go('ljk-scan');
      };
    }
    var gasBtn = document.getElementById('lg-gas-btn');
    if (gasBtn) gasBtn.onclick = openGasConfigModal;
    var instBtn = document.getElementById('lg-inst-btn');
    if (instBtn) instBtn.onclick = UI.promptInstall;

    if (stu && APP_PREFILL) {
      document.getElementById('lg-u').value = APP_PREFILL.u;
      document.getElementById('lg-p').value = APP_PREFILL.p;
      APP_PREFILL = null;
      setTimeout(doLogin, 250);
    }
  }

  function loadPinUsers() {
    var box = document.getElementById('lg-pin-body');
    if (!box) return;
    if (!API.hasServer()) {
      box.innerHTML = '<p class="hint">Hubungkan URL Server GAS terlebih dahulu untuk masuk memakai PIN guru.</p>';
      return;
    }
    API.call(null, 'ljkPinUsers', {}).then(function (r) {
      var list = (r && r.users) || [];
      if (!list.length) {
        box.innerHTML = '<p class="hint">Belum ada guru yang mengatur PIN Cepat. Silakan masuk lewat tab <b>Guru / Admin</b> dulu, lalu atur PIN di profil Anda.</p>';
        return;
      }
      box.innerHTML = '<label>Pilih Nama Guru</label><select class="inp" id="lg-pin-id">' +
        list.map(function (u) { return '<option value="' + u.id + '">' + UI.esc(u.name) + '</option>'; }).join('') +
        '</select><label>PIN Cepat (6-8 angka)</label><input class="inp" id="lg-pin-val" type="password" inputmode="numeric" autocomplete="current-password">' +
        '<button class="btn btn-p" id="lg-pin-go" type="button" style="width:100%;margin-top:14px;min-height:42px">Masuk dengan PIN</button>';
      document.getElementById('lg-pin-go').onclick = function () {
        UI.busy(true, 'Memeriksa PIN...');
        API.call(null, 'ljkPinLogin', {
          teacher_id: document.getElementById('lg-pin-id').value,
          pin: document.getElementById('lg-pin-val').value
        }).then(function (res) {
          APP.token = res.token;
          APP.user = res.user;
          APP.offlineOnly = false;
          SE.state.token = res.token;
          SE.state.user = res.user;
          try { localStorage.setItem(TOK_KEY, res.token); } catch (e) {}
          return startStaffOrStudent();
        }).catch(function (e) { UI.toast(e.message, 'err'); }).then(function () { UI.busy(false); });
      };
    }).catch(function (e) {
      box.innerHTML = '<p class="hint">' + UI.esc(e.message) + '</p>';
    });
  }

  function openGasConfigModal() {
    UI.modal({
      title: 'Koneksi Server Google Apps Script',
      body: '<p class="hint">Tempel alamat Web App Google Apps Script berakhiran <code>/exec</code> (hasil Deploy dengan akses <b>Anyone</b>). Kosongkan jika ingin memutus koneksi.</p>' +
        '<label>URL Web App (/exec)</label><input class="inp" id="cfg-gas-url" value="' + UI.esc(API.getGasUrl()) + '" placeholder="https://script.google.com/macros/s/.../exec">',
      okLabel: 'Simpan URL',
      onOk: function () {
        var val = document.getElementById('cfg-gas-url').value.trim();
        API.setGasUrl(val);
        UI.toast(val ? 'URL Server GAS tersimpan.' : 'URL Server GAS dihapus.', 'ok');
        if (!APP.token && !APP.offlineOnly) renderLogin();
      }
    });
  }

  function startStaffOrStudent() {
    SE.state.token = APP.token;
    return SE.refreshBoot().then(function (b) {
      APP.boot = b;
      APP.user = { id: b.userId || '', name: b.name, role: b.role, nip: b.nip || '' };
      if (APP_MODE === 'siswa' && b.role !== 'SISWA') {
        logout();
        return;
      }
      if (b.role === 'SISWA') {
        document.title = (b.school.school_name || 'SmartEdu') + ' — CBT';
        return SE.renderStudentApp();
      }
      renderShell();
      LJK.load().then(function () {
        LJK.applyBootDefaults(b);
        LJK.pullFromCloud(false).then(function () { LJK.flushOfflineQueue(); });
      });
      var hashView = (global.location.hash || '').replace(/^#/, '');
      var startView = hashView || (b.role === 'KEPSEK' ? 'pemantauan' : 'dashboard');
      if (hashView === 'ljk-manual') {
        return go('ljk-scan').then(function () { LJK.openManual(); });
      }
      return go(startView);
    });
  }

  function renderShell() {
    var b = APP.boot || { name: 'Pengguna', role: 'GURU', school: { school_name: 'SMP Negeri 1 Gondang' } };
    var role = b.role || 'GURU';
    var navHtml = NAV.map(function (grp) {
      var vis = grp.items.filter(function (it) { return isItemVisible(it, role, APP.offlineOnly); });
      if (!vis.length) return '';
      return '<div class="grp">' + UI.esc(grp.g) + '</div>' + vis.map(function (it) {
        return '<a data-v="' + it.id + '"><span class="nav-ico">' + UI.ico(it.i, 16) + '</span><span>' + UI.esc(it.t) + '</span></a>';
      }).join('');
    }).join('');

    var bnavItems = APP.offlineOnly
      ? [
          { id: 'ljk-scan', t: 'Pindai', i: 'camera' },
          { id: 'ljk-kunci', t: 'Kunci', i: 'key' },
          { id: 'ljk-hasil', t: 'Hasil', i: 'clipboard-check' },
          { id: 'ljk-ana', t: 'Analisis', i: 'chart-column' }
        ]
      : (role === 'KEPSEK'
        ? [
            { id: 'pemantauan', t: 'Pantau', i: 'user-check' },
            { id: 'ljk-kepsek', t: 'LJK', i: 'camera' },
            { id: 'leger', t: 'Leger', i: 'award' },
            { id: 'ljk-atur', t: 'Atur', i: 'gear' }
          ]
        : [
            { id: 'dashboard', t: 'Beranda', i: 'gauge-high' },
            { id: 'ljk-scan', t: 'Scan LJK', i: 'camera' },
            { id: 'ljk-hasil', t: 'Hasil LJK', i: 'clipboard-check' },
            { id: 'journal', t: 'Jurnal', i: 'book-open' }
          ]);

    var root = document.getElementById('root');
    root.innerHTML =
      '<div class="app-shell">' +
      '<aside id="sb">' +
      '<div class="brand"><div style="display:flex;align-items:center;gap:10px">' +
      '<img src="assets/logo-sekolah.png" alt="Logo" style="height:42px;width:auto;object-fit:contain">' +
      '<div><b>26. SmartEdu</b><div style="font-size:11px;color:#94a3b8">' + UI.esc(b.school.school_name || 'SMP Negeri 1 Gondang') + '</div></div>' +
      '</div></div>' +
      '<nav>' + navHtml + '</nav>' +
      '</aside>' +
      '<div class="app-main">' +
      '<header class="app-hdr">' +
      '<button class="btn sm mobile-only" id="hdr-menu" type="button" aria-label="Menu">' + UI.ico('bars', 18) + '</button>' +
      '<div style="flex:1;min-width:0"><b id="vt" style="font-size:15px">26. SmartEdu_Claude-Antigravity</b><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span id="sync-badge" class="hint" style="margin:0;font-size:11px"></span><span class="hdr-credit" id="hdr-credit">' + APP_CREDIT + '</span></div></div>' +
      '<button class="btn sm hidden" id="hdr-install" type="button" title="Pasang Aplikasi">' + UI.ico('smartphone', 15) + ' <span class="desktop-hide-label">Pasang</span></button>' +
      '<button class="btn sm" id="hdr-refresh" type="button" title="Segarkan Data">' + UI.ico('rotate', 15) + '</button>' +
      '<button class="btn sm" id="hdr-theme" type="button" title="Mode Gelap/Terang">' + UI.ico(APP.theme === 'dark' ? 'sun' : 'moon', 15) + '</button>' +
      '<button class="btn sm" id="hdr-acc" type="button" title="Akun & PIN">' + UI.ico('key', 15) + '</button>' +
      '<button class="btn sm btn-d" id="hdr-out" type="button" title="Keluar">' + UI.ico('right-from-bracket', 15) + '</button>' +
      '</header>' +
      '<div class="app-scroll" id="app-scroll"><main id="content"></main><footer class="app-ftr">' + APP_CREDIT + '</footer></div>' +
      '</div></div>' +
      '<nav id="bnav">' +
      bnavItems.map(function (x) {
        return '<button type="button" data-v="' + x.id + '">' + UI.ico(x.i, 18) + '<span>' + x.t + '</span></button>';
      }).join('') +
      '<button type="button" id="bnav-more">' + UI.ico('grid', 18) + '<span>Lainnya</span></button>' +
      '</nav>';

    if (UI.canInstallPrompt()) document.getElementById('hdr-install').classList.remove('hidden');

    document.getElementById('hdr-menu').onclick = function () { document.getElementById('sb').classList.toggle('open'); };
    document.getElementById('sb').onclick = function (ev) {
      var a = ev.target.closest('a[data-v]');
      if (a) { document.getElementById('sb').classList.remove('open'); go(a.dataset.v); }
    };
    document.getElementById('bnav').onclick = function (ev) {
      var btn = ev.target.closest('button[data-v]');
      if (btn) go(btn.dataset.v);
    };
    document.getElementById('bnav-more').onclick = openMoreDrawer;
    document.getElementById('hdr-install').onclick = UI.promptInstall;
    document.getElementById('hdr-refresh').onclick = function () {
      ST.memInvalidate();
      UI.toast('Cache dibersihkan, menyegarkan data...', 'ok');
      go(APP.view || 'dashboard');
    };
    document.getElementById('hdr-theme').onclick = toggleTheme;
    document.getElementById('hdr-acc').onclick = openAccountModal;
    document.getElementById('hdr-out').onclick = function () { logout(); };

    refreshSyncBadge();
    LJK.initTourListeners();
  }

  function openMoreDrawer() {
    var role = (APP.boot && APP.boot.role) || 'GURU';
    var root = document.getElementById('modal-root');
    var groupsHtml = NAV.map(function (grp) {
      var vis = grp.items.filter(function (it) { return isItemVisible(it, role, APP.offlineOnly); });
      if (!vis.length) return '';
      return '<div style="margin-top:12px"><div style="font-size:11px;font-weight:700;color:var(--mu);text-transform:uppercase;letter-spacing:.06em">' + UI.esc(grp.g) + '</div>' +
        '<div class="drawer-grid">' + vis.map(function (it) {
          return '<button class="drawer-item' + (APP.view === it.id ? ' on' : '') + '" type="button" data-v="' + it.id + '">' + UI.ico(it.i, 16) + '<span>' + UI.esc(it.t) + '</span></button>';
        }).join('') + '</div></div>';
    }).join('');

    root.innerHTML =
      '<div class="drawer-back" id="dr-back"><div class="drawer-sheet">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><b>Semua Menu Aplikasi</b><button class="mx" type="button" id="dr-cls">' + UI.ico('xmark', 18) + '</button></div>' +
      groupsHtml +
      '</div></div>';

    document.getElementById('dr-cls').onclick = function () { root.innerHTML = ''; };
    document.getElementById('dr-back').onclick = function (e) {
      if (e.target.id === 'dr-back') { root.innerHTML = ''; return; }
      var item = e.target.closest('button[data-v]');
      if (item) { root.innerHTML = ''; go(item.dataset.v); }
    };
  }

  function toggleTheme() {
    APP.theme = APP.theme === 'dark' ? 'light' : 'dark';
    if (APP.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('se26_theme', APP.theme); } catch (e) {}
    var btn = document.getElementById('hdr-theme');
    if (btn) btn.innerHTML = UI.ico(APP.theme === 'dark' ? 'sun' : 'moon', 15);
  }

  function openAccountModal() {
    if (APP.offlineOnly) {
      return UI.modal({
        title: 'Mode Offline LJK & Instalasi',
        body: UI.pwaInstallCard() +
          '<div class="card"><h3>Hubungkan ke Server Sekolah (GAS)</h3><p class="hint">Masuk ke akun guru SmartEdu untuk sinkronisasi otomatis ke Google Sheets & Google Drive.</p><button class="btn btn-p" type="button" id="acc-gas">Atur URL Server & Masuk</button></div>',
        noFooter: true,
        onOpen: function (root, close) {
          root.querySelector('#acc-gas').onclick = function () { close(); openGasConfigModal(); };
        }
      });
    }
    var b = APP.boot || {};
    var body = '<div class="card"><b>' + UI.esc(b.name || '') + '</b><div class="hint">Peran: ' + UI.esc(b.role || '') + (b.nip ? ' • NIP ' + UI.esc(b.nip) : '') + '</div></div>' +
      UI.pwaInstallCard() +
      '<div class="card"><h3>Atur PIN Cepat LJK (6–8 Angka)</h3><p class="hint">Memudahkan login cepat di HP saat hanya ingin memindai LJK.</p>' +
      '<div class="row-wrap"><input class="inp" id="acc-pin" type="password" inputmode="numeric" placeholder="PIN 6-8 angka" style="flex:1"><button class="btn btn-p" type="button" id="acc-pin-sv">Simpan PIN</button></div></div>' +
      '<div class="card"><h3>Ganti Password SmartEdu</h3>' +
      '<label>Password lama</label><input class="inp" id="pw0" type="password">' +
      '<label>Password baru (min. 6 karakter)</label><input class="inp" id="pw1" type="password">' +
      '<label>Ulangi password baru</label><input class="inp" id="pw2" type="password">' +
      '<div style="margin-top:10px"><button class="btn" type="button" id="acc-pw-sv">Ubah Password</button></div></div>';

    UI.modal({
      title: 'Akun, PIN LJK & Perangkat',
      body: body,
      noFooter: true,
      onOpen: function (root) {
        root.querySelector('#acc-pin-sv').onclick = function () {
          var pin = root.querySelector('#acc-pin').value.trim();
          API.call(APP.token, 'ljkSetPin', { pin: pin }).then(function () {
            UI.toast('PIN Cepat LJK tersimpan.', 'ok');
            root.querySelector('#acc-pin').value = '';
          }).catch(function (e) { UI.toast(e.message, 'err'); });
        };
        root.querySelector('#acc-pw-sv').onclick = function () {
          var p0 = root.querySelector('#pw0').value, p1 = root.querySelector('#pw1').value, p2 = root.querySelector('#pw2').value;
          if (p1 !== p2) return UI.toast('Konfirmasi password baru tidak sama.', 'err');
          API.call(APP.token, 'changePassword', { old_password: p0, new_password: p1 }).then(function () {
            UI.toast('Password berhasil diubah.', 'ok');
            root.querySelector('#pw0').value = root.querySelector('#pw1').value = root.querySelector('#pw2').value = '';
          }).catch(function (e) { UI.toast(e.message, 'err'); });
        };
      }
    });
  }

  function refreshSyncBadge() {
    var el = document.getElementById('sync-badge');
    if (!el) return;
    if (APP.offlineOnly) {
      el.textContent = 'Mode LJK Offline · Tersimpan di Perangkat · v2.2.4';
      return;
    }
    ST.queueAll().then(function (q) {
      var st = navigator.onLine ? 'Online' : 'Offline';
      el.textContent = st + (q.length ? ' · ' + q.length + ' antrean sinkron' : ' · Terhubung') + ' · v2.2.4';
    });
  }

  function go(v, arg) {
    if (APP.view === 'grades' && global.__gradeFlush) { try { global.__gradeFlush(); } catch (e) {} }
    SE.clearView();
    APP.view = v;
    SE.state.view = v;
    SE.state.arg = arg;

    var sbLinks = document.querySelectorAll('#sb a[data-v]');
    for (var i = 0; i < sbLinks.length; i++) sbLinks[i].classList.toggle('on', sbLinks[i].dataset.v === v);
    var bnBtns = document.querySelectorAll('#bnav button[data-v]');
    for (var j = 0; j < bnBtns.length; j++) bnBtns[j].classList.toggle('on', bnBtns[j].dataset.v === v);

    var title = '26. SmartEdu_Claude-Antigravity';
    NAV.forEach(function (g) { g.items.forEach(function (it) { if (it.id === v) title = it.t; }); });
    var vt = document.getElementById('vt');
    if (vt) vt.textContent = title;

    var content = document.getElementById('content');
    if (!content) return Promise.resolve();
    content.onclick = null;
    content.onchange = null;
    content.oninput = null;
    content.scrollTop = 0;
    var asc = document.getElementById('app-scroll');
    if (asc) asc.scrollTop = 0;

    var handler = null;
    if (v === 'ljk-kepsek') handler = function () { return renderLjkKepsekView(content); };
    else if (LJK.views[v]) handler = function () { return LJK.views[v](content); };
    else if (SE.views[v]) handler = function () { return SE.views[v](arg); };

    if (!handler) {
      content.innerHTML = '<div class="empty">Halaman tidak ditemukan.</div>';
      return Promise.resolve();
    }
    return Promise.resolve().then(handler).then(function () {
      UI.hydrateIcons(content);
    }).catch(function (e) {
      UI.toast((e && e.message) || String(e), 'err');
    });
  }

  function logout(skipServer) {
    var tok = APP.token;
    APP.token = null;
    APP.user = null;
    APP.boot = null;
    APP.offlineOnly = false;
    SE.state.token = null;
    try { localStorage.removeItem(TOK_KEY); } catch (e) {}
    if (!skipServer && tok && API.hasServer()) {
      API.call(tok, 'logout', {}).catch(function () {});
    }
    renderLogin();
  }

  /* Observe DOM updates di #content agar icon <i class="fa-..."> async selalu jadi inline SVG */
  function attachIconObserver() {
    if (!global.MutationObserver) return;
    var obs = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        for (var i = 0; i < m.addedNodes.length; i++) {
          var n = m.addedNodes[i];
          if (n.nodeType === 1) UI.hydrateIcons(n);
        }
      });
    });
    obs.observe(document.getElementById('root'), { childList: true, subtree: true });
  }

  global.addEventListener('online', function () {
    refreshSyncBadge();
    LJK.flushOfflineQueue().then(refreshSyncBadge);
  });
  global.addEventListener('offline', refreshSyncBadge);

  global.SEApp = {
    get token() { return APP.token; },
    get user() { return APP.user; },
    go: go,
    logout: logout,
    refreshSyncBadge: refreshSyncBadge
  };

  /* Boot Aplikasi */
  attachIconObserver();
  var savedToken = null;
  try { savedToken = localStorage.getItem(TOK_KEY); } catch (e) {}
  if (savedToken && API.hasServer()) {
    APP.token = savedToken;
    startStaffOrStudent().catch(function () {
      try { localStorage.removeItem(TOK_KEY); } catch (e) {}
      APP.token = null;
      renderLogin();
    });
  } else {
    renderLogin();
  }
})(window);
