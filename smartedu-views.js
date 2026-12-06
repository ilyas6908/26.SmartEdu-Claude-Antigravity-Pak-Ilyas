/**
 * 26. SmartEdu_Claude-Antigravity — Modul SmartEdu Enterprise
 * Seluruh modul Administrasi Guru, AI Perangkat Ajar & Generator Soal, Bank Soal,
 * CBT Ujian Online + Proktor, Penilaian, Leger, Rapor, Jadwal, Kalender, Backup, & Portal Siswa.
 * Terintegrasi dengan Dual-Gateway API Bridge & Client-Side In-Memory Cache.
 */
(function (global) {
  'use strict';
  var LOGO = 'assets/logo-sekolah.png';
  var LOGO_KAB = 'assets/logo-kab.png';
  var AUTHOR = 'Powered by Ilyas Auliya Alqarany Spensago @2026';
  global.LOGO = LOGO;
  var VIEWS = {};
  global.onAuthExpired = function () { toast('Sesi berakhir. Silakan login kembali.', 'err'); if (global.SEApp && global.SEApp.logout) global.SEApp.logout(true); };
  var READ_CACHE_ACTIONS = {
    dashboard: 1, crudList: 1, settingsGet: 1, logsList: 1, backupStatus: 1,
    pemantauan: 1, scheduleGet: 1, bankList: 1, pkgList: 1, docList: 1, cpGet: 1
  };
  var MUTATE_ACTIONS = {
    crudSave: 1, crudDelete: 1, schoolSave: 1, usersImport: 1, classesImport: 1, studentsImport: 1, studentsCreds: 1,
    journalSave: 1, journalDelete: 1, bankSave: 1, bankBatchSave: 1, bankDelete: 1, bankDuplicate: 1,
    gradeSave: 1, raporSave: 1, scheduleSave: 1, scheduleDelete: 1, slotsSave: 1, scheduleCopy: 1,
    docSave: 1, docDelete: 1, docVersionRestore: 1, pkgSave: 1, pkgDelete: 1, pkgStatus: 1,
    pkgToken: 1, pkgPick: 1, pkgFromSet: 1, settingsSave: 1, calendarSeed: 1, backupRestore: 1,
    backupDelete: 1, backupRestorePrepare: 1, backupRestoreBatch: 1, essayScore: 1, proctorAction: 1, remedialBuild: 1, remedialStatus: 1, remedialPackage: 1
  };

/** Ubah tautan Drive (…/file/d/ID/view) menjadi alamat gambar; kosong → logo sekolah bawaan. */
function logoSrc(u) {
  if (!u) return LOGO;
  var m = /\/d\/([\w-]+)/.exec(u) || /[?&]id=([\w-]+)/.exec(u);
  return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w400' : u;
}
/* ====================================================================
   1. STATE & UTILITAS
   ==================================================================== */
var S = { token: null, user: null, boot: null, view: null, timers: [], charts: [], sel: {} };
var LS = (function () { try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); return localStorage; } catch (e) { var m = {}; return { getItem: function (k) { return m[k] || null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; } })();
var DEVICE = LS.getItem('se_dev') || (function () { var d = 'D' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); LS.setItem('se_dev', d); return d; })();
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
function go(v, arg) {
  if (global.SEApp && global.SEApp.go) return global.SEApp.go(v, arg);
}
function showLogin() {
  if (global.SEApp && global.SEApp.logout) return global.SEApp.logout(true);
}
function api(action, payload) {
  if (action === 'appLinks' && global.SEApi && !global.SEApi.isGasHosted()) {
    var base = /^https?:/.test(global.location.protocol)
      ? (global.location.origin + global.location.pathname)
      : global.SEApi.getGasUrl();
    if (base) return Promise.resolve({ staff: base, siswa: base + (base.indexOf('?') >= 0 ? '&' : '?') + 'mode=siswa' });
  }
  var cKey = null;
  if (READ_CACHE_ACTIONS[action] && global.SEStorage) {
    cKey = 'api_' + action + '_' + JSON.stringify(payload || {});
    var hit = global.SEStorage.memGet(cKey, 120000);
    if (hit !== undefined) return Promise.resolve(hit);
  }
  if (MUTATE_ACTIONS[action] && global.SEStorage) {
    global.SEStorage.memInvalidate('api_');
  }
  return global.SEApi.call(S.token, action, payload || {}).then(function (data) {
    if (cKey && global.SEStorage) global.SEStorage.memSet(cKey, data);
    return data;
  });
}
/** Menjalankan promise dengan indikator sibuk; galat ditampilkan sebagai toast, hasil undefined bila gagal. */
function safe(p, msg, quiet) {
  if (!quiet) busy(true, msg);
  return Promise.resolve(p).catch(function (e) { toast(e.message, 'err'); return undefined; }).then(function (r) { if (!quiet) busy(false); return r; });
}
function busy(on, msg) { $('#busy').classList.toggle('hidden', !on); if (msg) $('#busymsg').textContent = msg; else $('#busymsg').textContent = 'Memproses…'; }
function ensureLibs(keys) {
  return typeof global.SELoadLibs === 'function' ? global.SELoadLibs(keys) : Promise.resolve();
}
function withLibs(keys, ready, label, fn) {
  if (ready()) return fn();
  busy(true, 'Menyiapkan pustaka ' + label + '…');
  return ensureLibs(keys).then(function () {
    busy(false);
    if (!ready()) throw new Error('Pustaka ' + label + ' belum termuat. Periksa koneksi internet.');
    return fn();
  }, function (e) { busy(false); toast(e.message, 'err'); });
}
function toast(msg, type) {
  var t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.textContent = msg; $('#toasts').appendChild(t);
  setTimeout(function () { t.style.opacity = '0'; t.style.transition = '.3s'; setTimeout(function () { t.remove(); }, 300); }, type === 'err' ? 6000 : 3000);
}
var MID = 0;
function modal(o) {
  var el = document.createElement('div'); el.className = 'mback';
  el.innerHTML = '<div class="mbox ' + (o.wide ? 'wide' : '') + '"><div class="mhead"><h3>' + esc(o.title || '') + '</h3><button class="mx" data-close type="button">&times;</button></div><div class="mbody">' + (o.body || '') + '</div>' +
    (o.hideFoot ? '' : '<div class="mfoot"><button class="btn" data-close type="button">' + (o.cancelText || 'Batal') + '</button>' + (o.hideOk ? '' : '<button class="btn btn-p" data-ok type="button">' + (o.okText || 'Simpan') + '</button>') + '</div>') + '</div>';
  $('#modal-root').appendChild(el); if (global.SEUi) global.SEUi.hydrateIcons(el); document.body.classList.add('noscroll');
  var h = {
    el: el, body: $('.mbody', el),
    close: function () { el.remove(); if (!$('#modal-root').children.length) document.body.classList.remove('noscroll'); if (o.onClose) o.onClose(); }
  };
  el.addEventListener('click', function (ev) { if (ev.target.closest('[data-close]')) h.close(); });
  var ok = $('[data-ok]', el);
  if (ok) ok.onclick = function () {
    if (!o.onOk) { h.close(); return; }
    ok.disabled = true;
    Promise.resolve().then(function () { return o.onOk(h); }).then(function (r) { if (r !== false) h.close(); }).catch(function (e) { toast(e.message, 'err'); }).then(function () { ok.disabled = false; });
  };
  if (o.onOpen) o.onOpen(h);
  return h;
}
function confirmBox(msg, cb, okText) { modal({ title: 'Konfirmasi', body: '<p style="margin:12px 0;line-height:1.6">' + msg + '</p>', okText: okText || 'Ya, lanjutkan', onOk: function () { return cb(); } }); }
function badge(t, c) { return '<span class="badge b-' + (c || 'gray') + '">' + esc(t) + '</span>'; }
function opts(list, sel, vk, lk, blank) {
  return (blank !== undefined ? '<option value="">' + esc(blank) + '</option>' : '') + list.map(function (x) {
    var v = vk ? x[vk] : x.v, l = lk ? x[lk] : x.l; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>';
  }).join('');
}
function fmtDate(d) { if (!d) return '-'; var p = String(d).slice(0, 10).split('-'); var m = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']; return p.length === 3 ? (+p[2]) + ' ' + m[+p[1] - 1] + ' ' + p[0] : d; }
function fmtDT(iso) { if (!iso) return '-'; var d = new Date(iso); if (isNaN(d)) return iso; return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function toLocalInput(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; var z = d.getTimezoneOffset() * 60000; return new Date(d - z).toISOString().slice(0, 16); }
function fromLocalInput(v) { return v ? new Date(v).toISOString() : ''; }
function mmss(sec) { sec = Math.max(0, Math.floor(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' : '') + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2); }
function words(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
function fmtNum(n, d) { return n === null || n === undefined || isNaN(n) ? '-' : Number(n).toFixed(d === undefined ? 2 : d).replace(/\.?0+$/, ''); }
function dlBlob(name, blob) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); }
function dlB64(name, mime, b64) { var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); dlBlob(name, new Blob([arr], { type: mime })); }
function exportXls(name, html) { dlBlob(name + '.xls', new Blob(['<html><head><meta charset="utf-8"></head><body>' + html + '</body></html>'], { type: 'application/vnd.ms-excel' })); }
/**
 * CETAK / PDF. Dialog cetak peramban (window.print) tidak andal di tablet/HP dan diblokir pada tab hasil pop-up
 * halaman Apps Script. Karena itu dokumen dibuat sendiri menjadi berkas PDF (A4, semua halaman) lalu diunduh.
 * Tombol "Cetak" (dialog printer) tetap tersedia untuk komputer.
 */
function printDocHtml(html, landscape) {
  var pg = '@page{size:A4 ' + (landscape ? 'landscape' : 'portrait') + ';margin:10mm}';
  var css = (global.__APP_CSS_TEXT || Array.prototype.map.call(document.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n')).replace(/@media print\{/g, '@media all{');
  return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dokumen</title><style>' + css + '\n' + pg + '\nbody{padding:8px;background:#fff}</style></head><body><div id="print-area" style="display:block">' + html + '</div></body></html>';
}
/** Titik potong halaman, sebisanya tepat di batas bawah baris tabel agar baris tidak terbelah. */
function pdfCuts(bottoms, total, pageH) {
  var cuts = [], start = 0, guard = 0, b = bottoms.slice().sort(function (x, y) { return x - y; });
  while (start < total - 1 && guard++ < 500) {
    var limit = start + pageH;
    if (limit >= total) { cuts.push([start, total]); break; }
    var brk = null;
    for (var i = b.length - 1; i >= 0; i--) { if (b[i] <= limit && b[i] > start + pageH * 0.4) { brk = b[i]; break; } }
    if (brk === null) brk = limit;
    cuts.push([start, brk]); start = brk;
  }
  return cuts;
}
function savePdf(html, landscape) {
  return ensureLibs(['jspdf', 'html2canvas']).then(function () {
    return new Promise(function (resolve, reject) {
      if (!window.html2canvas || !(window.jspdf && window.jspdf.jsPDF)) { reject(new Error('Pustaka PDF belum termuat. Periksa koneksi internet lalu muat ulang halaman.')); return; }
      var W = landscape ? 1100 : 760, fr = document.createElement('iframe');
      fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;left:-30000px;top:0;width:' + W + 'px;height:800px;border:0';
      document.body.appendChild(fr);
      var clean = function () { try { fr.remove(); } catch (e) {} };
      var d = fr.contentDocument; d.open(); d.write(printDocHtml(html, landscape)); d.close();
      d.body.style.cssText = 'margin:0;padding:0;width:' + W + 'px;background:#fff';
      var wait = Promise.all(Array.prototype.slice.call(d.images).map(function (im) { return im.complete ? 0 : new Promise(function (r) { im.onload = im.onerror = r; setTimeout(r, 4000); }); }));
      wait.then(function () {
        var H = Math.max(d.body.scrollHeight, d.documentElement.scrollHeight, 1); fr.style.height = H + 'px';
        var bottoms = Array.prototype.slice.call(d.querySelectorAll('tr')).map(function (r) { return Math.floor(r.getBoundingClientRect().bottom); });
        var sc = Math.min(2, 15000 / H); if (sc < 1) sc = Math.max(0.7, sc);
        return html2canvas(d.body, { scale: sc, backgroundColor: '#ffffff', useCORS: true, logging: false, width: W, height: H, windowWidth: W, windowHeight: H }).then(function (cv) { return { cv: cv, H: H, bottoms: bottoms }; });
      }).then(function (x) {
        var jsPDF = window.jspdf.jsPDF, M = 8, pw = landscape ? 297 : 210, ph = landscape ? 210 : 297, cw = pw - 2 * M, chh = ph - 2 * M - 4;
        var pxMm = W / cw, cuts = pdfCuts(x.bottoms, x.H, chh * pxMm), pdf = new jsPDF({ orientation: landscape ? 'l' : 'p', unit: 'mm', format: 'a4' }), s = x.cv.width / W;
        cuts.forEach(function (c, i) {
          var hpx = Math.max(1, Math.round((c[1] - c[0]) * s)), pc = document.createElement('canvas'); pc.width = x.cv.width; pc.height = hpx;
          var g = pc.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, pc.width, hpx); g.drawImage(x.cv, 0, Math.round(c[0] * s), x.cv.width, hpx, 0, 0, x.cv.width, hpx);
          if (i) pdf.addPage();
          pdf.addImage(pc.toDataURL('image/jpeg', 0.92), 'JPEG', M, M, cw, (c[1] - c[0]) / pxMm);
          pdf.setFontSize(8); pdf.setTextColor(110); pdf.text('Halaman ' + (i + 1) + ' / ' + cuts.length, pw / 2, ph - 4, { align: 'center' });
        });
        clean(); resolve({ blob: pdf.output('blob'), pages: cuts.length });
      }).catch(function (e) { clean(); reject(e); });
    });
  });
}
/** Cadangan untuk komputer: dialog cetak peramban pada halaman ini. */
function printInPage(html, landscape) {
  var st = document.getElementById('pgstyle'); if (!st) { st = document.createElement('style'); st.id = 'pgstyle'; document.head.appendChild(st); }
  st.textContent = '@page{size:A4 ' + (landscape ? 'landscape' : 'portrait') + ';margin:10mm}';
  $('#print-area').innerHTML = html;
  var locked = document.body.classList.contains('noscroll'); document.body.classList.remove('noscroll');
  var restore = function () { window.removeEventListener('afterprint', restore); if (locked && $('#modal-root').children.length) document.body.classList.add('noscroll'); };
  window.addEventListener('afterprint', restore); setTimeout(restore, 120000);
  setTimeout(function () { try { window.scrollTo(0, 0); } catch (e) {} window.print(); }, 250);
}
function printHtml(html, landscape, name) {
  var fname = String(name || 'Dokumen-SmartEdu').replace(/[^\w\-\.]+/g, '_').replace(/^_+|_+$/g, '') || 'Dokumen', lastBlob = null;
  modal({
    title: 'Cetak / Simpan PDF', wide: 1, hideOk: 1, cancelText: 'Tutup',
    body: '<p class="hint" style="margin-top:12px">Pratinjau dokumen. Di <b>tablet / HP</b>, pilih <b>Unduh PDF</b> lalu buka atau cetak berkas PDF-nya. Di komputer dapat langsung memilih <b>Cetak</b>.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-p" id="pp_pdf" type="button"><i class="fa-solid fa-file-pdf"></i> Unduh PDF</button><button class="btn" id="pp_print" type="button"><i class="fa-solid fa-print"></i> Cetak</button><button class="btn hidden" id="pp_open" type="button"><i class="fa-solid fa-arrow-up-right-from-square"></i> Buka PDF di tab baru</button></div>' +
      '<iframe id="pp_prev" title="Pratinjau" style="width:100%;height:56vh;border:1px solid #cbd5e1;border-radius:10px;background:#fff"></iframe>',
    onOpen: function (m) {
      var el = m.el; try { $('#pp_prev', el).srcdoc = printDocHtml(html, landscape); } catch (e) {}
      $('#pp_pdf', el).onclick = function () {
        var b = this; b.disabled = true; busy(true, 'Membuat PDF…');
        savePdf(html, landscape).then(function (r) { lastBlob = r.blob; busy(false); b.disabled = false; dlBlob(fname + '.pdf', r.blob); $('#pp_open', el).classList.remove('hidden'); toast('PDF dibuat (' + r.pages + ' halaman) — cek folder Unduhan.', 'ok'); })
          .catch(function (e) { busy(false); b.disabled = false; toast('Gagal membuat PDF: ' + e.message, 'err'); });
      };
      $('#pp_open', el).onclick = function () { if (lastBlob) window.open(URL.createObjectURL(lastBlob), '_blank'); };
      $('#pp_print', el).onclick = function () { printInPage(html, landscape); };
    }
  });
}
/** Kop dokumen baku: logo sekolah (kiri) | nama & alamat (tengah) | logo kabupaten (kanan). Tiga kolom tabel, tidak saling menimpa. */
/** Blok tanda tangan baku: kiri = Kepala Sekolah (opsional "Mengetahui"), kanan = penandatangan (guru/wali/orang tua) dengan tempat & tanggal. */
function sigBlock(o) {
  o = o || {};
  var sch = o.sch || S.boot.school || {};
  var left = o.leftLabel === null ? '' : ('<div>' + esc(o.leftLabel || 'Mengetahui,') + '</div><div>Kepala Sekolah</div><div style="height:58px"></div><div><b><u>' + esc(sch.headmaster_name || '................................') + '</u></b></div><div>NIP. ' + esc(sch.headmaster_nip || '................................') + '</div>');
  var right = '<div>' + esc(sch.city || '') + (sch.city ? ', ' : '') + (o.dateText || longDate(new Date())) + '</div><div>' + esc(o.rightLabel || 'Guru Mata Pelajaran') + '</div><div style="height:58px"></div><div><b><u>' + esc(o.name || '................................') + '</u></b></div><div>NIP. ' + esc(o.nip || '................................') + '</div>';
  return '<table class="sig-t" style="width:100%;border:0;border-collapse:collapse;margin-top:16px;font-size:12px;break-inside:avoid"><tr><td style="width:50%;border:0;vertical-align:top;padding:0 8px 0 0">' + left + '</td><td style="width:50%;border:0;vertical-align:top;padding:0 0 0 8px">' + right + '</td></tr></table>';
}
function kop(sch) {
  sch = sch || S.boot.school || {};
  var logoL = logoSrc(sch.logo_url);
  return '<table class="kop-t" style="width:100%;border-collapse:collapse;border:0;margin-bottom:10px"><tr>' +
    '<td style="width:64px;border:0;padding:0;vertical-align:middle;text-align:left"><img src="' + esc(logoL) + '" onerror="this.onerror=null;this.src=LOGO" style="height:58px;width:auto;max-width:64px;object-fit:contain"></td>' +
    '<td style="border:0;padding:0 8px;vertical-align:middle;text-align:center"><div style="font-size:15px;font-weight:800;letter-spacing:.02em">' + esc((sch.school_name || 'NAMA SEKOLAH').toUpperCase()) + '</div>' +
    '<div style="font-size:10.5px;color:#334155;margin-top:2px">' + esc(sch.address || '') + (sch.npsn ? ' • NPSN ' + esc(sch.npsn) : '') + '</div></td>' +
    '<td style="width:64px;border:0;padding:0;vertical-align:middle;text-align:right"><img src="' + LOGO_KAB + '" style="height:58px;width:auto;max-width:64px;object-fit:contain"></td>' +
    '</tr><tr><td colspan="3" style="border:0;padding:4px 0 0"><div style="border-top:3px double #000"></div></td></tr></table>';
}
function fileToB64(file, maxW) {
  return new Promise(function (resolve, reject) {
    var fr = new FileReader();
    fr.onerror = function () { reject(new Error('Gagal membaca berkas.')); };
    fr.onload = function () {
      if (/^image\//.test(file.type)) {
        var img = new Image();
        img.onload = function () {
          var sc = Math.min(1, (maxW || 1280) / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve({ b64: c.toDataURL('image/jpeg', 0.8).split(',')[1], mime: 'image/jpeg', name: file.name.replace(/\.\w+$/, '') + '.jpg' });
        };
        img.onerror = function () { reject(new Error('Berkas gambar tidak valid.')); }; img.src = fr.result;
      } else resolve({ b64: String(fr.result).split(',')[1], mime: file.type || 'application/octet-stream', name: file.name });
    };
    fr.readAsDataURL(file);
  });
}
function mkChart(id, cfg) {
  var cv = document.getElementById(id);
  if (!cv) return null;
  if (!window.Chart) {
    ensureLibs(['chart']).then(function () { if (window.Chart && document.getElementById(id)) mkChart(id, cfg); }).catch(function () {});
    return null;
  }
  var c = new Chart(cv, cfg); S.charts.push(c); return c;
}
function clearView() { S.timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); S.timers = []; S.charts.forEach(function (c) { try { c.destroy(); } catch (e) {} }); S.charts = []; }
function every(fn, ms) { var t = setInterval(fn, ms); S.timers.push(t); return t; }
function tbl(cols, rows, o) {
  o = o || {};
  if (!rows.length) return '<div class="card empty"><i class="fa-regular fa-folder-open"></i>' + (o.empty || 'Belum ada data.') + '</div>';
  return '<div class="tw"><table class="tb"><thead><tr>' + cols.map(function (c) { return '<th class="' + (c.c ? 'c' : '') + '">' + c.h + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.map(function (r, i) { return '<tr>' + cols.map(function (c) { return '<td class="' + (c.c ? 'c' : '') + '">' + c.f(r, i) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}
function pageHead(title, sub, actions) { return '<div class="pagehead"><div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div style="display:flex;gap:8px;flex-wrap:wrap">' + (actions || '') + '</div></div>'; }
function classList() { return S.boot.classes || []; }
function subjName(id) { var s = (S.boot.subjects || []).filter(function (x) { return x.id === id; })[0]; return s ? s.name : '-'; }
function className(id) { var s = classList().filter(function (x) { return x.id === id; })[0]; return s ? s.name : '-'; }
function refreshBoot() { return api('bootstrap').then(function (b) { S.boot = b; return b; }); }

/* ---- Form generik ---- */
function fieldHtml(f, v) {
  var id = 'f_' + f.k, val = v === undefined || v === null ? '' : v, req = f.req ? ' <span style="color:#dc2626">*</span>' : '', h = '';
  if (f.type === 'checkbox') return '<label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-top:14px"><input type="checkbox" id="' + id + '"' + (val ? ' checked' : '') + '> ' + f.label + '</label>';
  h += '<label for="' + id + '">' + f.label + req + '</label>';
  if (f.type === 'select') h += '<select class="inp" id="' + id + '">' + opts(typeof f.options === 'function' ? f.options() : f.options, val, 'v', 'l', f.blank) + '</select>';
  else if (f.type === 'textarea') h += '<textarea class="inp" id="' + id + '" rows="' + (f.rows || 3) + '">' + esc(val) + '</textarea>';
  else if (f.type === 'file') h += '<div style="display:flex;gap:8px"><input class="inp" id="' + id + '" value="' + esc(val) + '" placeholder="' + (f.ph || 'Tempel tautan atau unggah berkas') + '"><label class="btn" style="margin:0;cursor:pointer"><i class="fa-solid fa-upload"></i><input type="file" data-up="' + id + '" style="display:none"></label></div>';
  else h += '<input class="inp" id="' + id + '" type="' + (f.type || 'text') + '" value="' + esc(val) + '"' + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + (f.type === 'number' ? ' step="any"' : '') + '>';
  if (f.hint) h += '<div class="hint">' + f.hint + '</div>';
  return h;
}
function formHtml(fields, obj) {
  obj = obj || {};
  return '<div class="grid2">' + fields.map(function (f) { return '<div style="' + (f.full ? 'grid-column:1/-1' : '') + '">' + fieldHtml(f, obj[f.k] !== undefined ? obj[f.k] : f.def) + '</div>'; }).join('') + '</div>';
}
function readForm(root, fields) {
  var o = {};
  fields.forEach(function (f) { var el = $('#f_' + f.k, root); if (!el) return; o[f.k] = f.type === 'checkbox' ? el.checked : (f.type === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value.trim()); });
  return o;
}
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.matches && t.matches('input[type=file][data-up]') && t.files[0]) {
    var target = document.getElementById(t.dataset.up);
    fileToB64(t.files[0], 1400).then(function (f) { busy(true, 'Mengunggah berkas…'); return api('uploadFile', f); })
      .then(function (r) { target.value = r.url; toast('Berkas terunggah.', 'ok'); }).catch(function (e) { toast(e.message, 'err'); }).then(function () { busy(false); t.value = ''; });
  }
});

/* ---- Halaman CRUD generik ---- */
function crudPage(cfg) {
  var rows = [], root = $('#content');
  function load() {
    return safe(api('crudList', { table: cfg.table, filter: cfg.filter ? cfg.filter() : {} }), 'Memuat…').then(function (r) { rows = r || []; draw(); });
  }
  function draw() {
    var q = (($('#cq') || {}).value || '').toLowerCase();
    var list = rows.filter(function (r) { return !q || JSON.stringify(r).toLowerCase().indexOf(q) >= 0; });
    if (cfg.sort) list.sort(cfg.sort);
    $('#clist').innerHTML = tbl(cfg.cols.concat([{ h: 'Aksi', f: function (r) { return (cfg.rowActions ? cfg.rowActions(r) : '') + '<button class="btn sm" data-e="' + r.id + '"><i class="fa-solid fa-pen"></i></button> <button class="btn sm btn-d" data-d="' + r.id + '"><i class="fa-solid fa-trash"></i></button>'; } }]), list, { empty: cfg.empty });
  }
  function edit(id) {
    var obj = id ? rows.filter(function (r) { return r.id === id; })[0] : (cfg.defaults || {});
    modal({
      title: (id ? 'Ubah ' : 'Tambah ') + cfg.single, body: formHtml(cfg.fields, obj), wide: cfg.wide,
      onOk: function (m) {
        var d = readForm(m.body, cfg.fields); if (id) d.id = id;
        if (cfg.extra) Object.assign(d, cfg.extra());
        return api('crudSave', { table: cfg.table, data: d }).then(function () { toast('Tersimpan.', 'ok'); return refreshBoot().then(load); });
      }
    });
  }
  root.innerHTML = pageHead(cfg.title, cfg.sub, (cfg.headExtra || '') + '<button class="btn btn-p" id="cadd"><i class="fa-solid fa-plus"></i> Tambah</button>') +
    '<div class="toolbar">' + (cfg.toolbar || '') + '<div style="flex:1;min-width:200px"><label>Cari</label><input class="inp" id="cq" placeholder="Ketik untuk mencari…"></div></div><div id="clist"></div>';
  $('#cadd').onclick = function () { edit(); };
  $('#cq').oninput = draw;
  root.onclick = function (ev) {
    var e = ev.target.closest('[data-e]'), d = ev.target.closest('[data-d]');
    if (e) edit(e.dataset.e);
    if (d) confirmBox('Hapus data ini? Tindakan tidak dapat dibatalkan.', function () { return api('crudDelete', { table: cfg.table, id: d.dataset.d }).then(function () { toast('Terhapus.', 'ok'); return refreshBoot().then(load); }); }, 'Hapus');
    if (cfg.onClick) cfg.onClick(ev, rows, load);
  };
  if (cfg.onToolbar) cfg.onToolbar(load);
  return load();
}

/* ====================================================================
   3. DASHBOARD
   ==================================================================== */
VIEWS.dashboard = function () {
  var c = $('#content');
  c.innerHTML = '<div class="empty"><div class="spin"></div></div>';
  return api('dashboard').then(function (d) {
    var cards = [['Siswa', d.counts.students, 'users', '#6366f1'], ['Kelas', d.counts.classes, 'chalkboard', '#0ea5e9'], ['Jurnal bulan ini', d.counts.journals, 'book-open', '#10b981'], ['Butir Bank Soal', d.counts.questions, 'database', '#f59e0b'], ['Paket Ujian', d.counts.packages, 'clipboard-list', '#8b5cf6'], ['Sedang Ujian', d.counts.live, 'tower-broadcast', '#ef4444']];
    c.innerHTML = pageHead('Selamat datang, ' + esc(S.boot.name), 'Ringkasan aktivitas ' + esc(d.month) + ' — ' + esc(S.boot.school.school_name || ''),
      '<button class="btn btn-sky" data-go="ljk-scan"><i class="fa-solid fa-camera"></i> Pindai LJK</button><button class="btn" data-go="journal"><i class="fa-solid fa-plus"></i> Jurnal Baru</button><button class="btn btn-p" data-go="aigen"><i class="fa-solid fa-wand-magic-sparkles"></i> Generate Soal AI</button>') +
      '<div class="kpi-grid">' + cards.map(function (x) { return '<div class="sc"><div class="ic" style="background:' + x[3] + '"><i class="fa-solid fa-' + x[2] + '"></i></div><div><b>' + x[1] + '</b><span>' + x[0] + '</span></div></div>'; }).join('') + '</div>' +
      '<div class="grid2"><div class="card"><h3>Kehadiran Siswa Bulan Ini</h3><div style="height:240px;margin-top:8px"><canvas id="ch1"></canvas></div></div><div class="card"><h3>Jurnal Mengajar per Hari</h3><div style="height:240px;margin-top:8px"><canvas id="ch2"></canvas></div></div></div>' +
      '<div class="grid2" style="margin-top:12px"><div class="card"><h3>Jurnal Terbaru</h3>' + (d.recent.length ? d.recent.map(function (j) { return '<div style="padding:9px 0;border-bottom:1px solid #f1f5f9"><b>' + esc(j.topic) + '</b><div class="hint" style="margin:2px 0 0">' + fmtDate(j.date) + ' • ' + esc(j.cls || '') + ' • ' + esc(j.subject || '') + '</div></div>'; }).join('') : '<div class="empty">Belum ada jurnal bulan ini.</div>') + '</div>' +
      '<div class="card"><h3>Ujian Aktif</h3>' + (d.upcoming.length ? d.upcoming.map(function (u) { return '<div style="padding:9px 0;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;gap:8px"><div><b>' + esc(u.title) + '</b><div class="hint" style="margin:2px 0 0">' + esc(u.subject) + ' • ' + (u.start_at ? fmtDT(u.start_at) : 'Tanpa jadwal') + '</div></div><button class="btn sm" data-mon="' + u.id + '">Awasi</button></div>'; }).join('') : '<div class="empty">Tidak ada ujian aktif.</div>') + '</div></div>';
    c.onclick = function (ev) { var g = ev.target.closest('[data-go]'), m = ev.target.closest('[data-mon]'); if (g) go(g.dataset.go); if (m) { S.sel.proctor = m.dataset.mon; go('proctor'); } };
    mkChart('ch1', { type: 'doughnut', data: { labels: ['Hadir', 'Sakit', 'Izin', 'Alpa'], datasets: [{ data: [d.attendance.H, d.attendance.S, d.attendance.I, d.attendance.A], backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'], borderWidth: 0 }] }, options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'right' } } } });
    mkChart('ch2', { type: 'bar', data: { labels: d.journalsPerDay.labels.map(function (x) { return x.slice(8); }), datasets: [{ label: 'Jurnal', data: d.journalsPerDay.values, backgroundColor: '#6366f1', borderRadius: 6 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
  });
};

/* ====================================================================
   4. MASTER DATA
   ==================================================================== */
VIEWS.school = function () {
  var f = [{ k: 'school_name', label: 'Nama Sekolah', req: 1, full: 1 }, { k: 'npsn', label: 'NPSN' }, { k: 'city', label: 'Kota/Kabupaten (untuk tanda tangan)' }, { k: 'address', label: 'Alamat', full: 1 }, { k: 'headmaster_name', label: 'Nama Kepala Sekolah' }, { k: 'headmaster_nip', label: 'NIP Kepala Sekolah' }, { k: 'academic_year', label: 'Tahun Ajaran', ph: '2026/2027' }, { k: 'semester', label: 'Semester', type: 'select', options: [{ v: 'Ganjil', l: 'Ganjil' }, { v: 'Genap', l: 'Genap' }] }, { k: 'logo_url', label: 'Logo sekolah', type: 'file', full: 1 }];
  $('#content').innerHTML = pageHead('Profil Sekolah', 'Dipakai pada kop dokumen resmi: kisi-kisi, kartu soal, laporan, dan kartu peserta.', '<button class="btn btn-p" id="ssv"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>') + '<div class="card" id="sf">' + formHtml(f, S.boot.school) + '</div>';
  $('#ssv').onclick = function () { safe(api('schoolSave', { data: readForm($('#sf'), f) }), 'Menyimpan…').then(function (r) { if (r) { S.boot.school = r; toast('Profil sekolah tersimpan.', 'ok'); } }); };
};
/* ---- Impor Data Wali Kelas (Excel / CSV) ---- */
var WALI_HEAD = ['KELAS', 'TINGKAT', 'FASE', 'TAHUN AJARAN', 'WALI KELAS', 'NIP WALI KELAS'];
function downloadWaliTemplate(rows) {
  return withLibs(['xlsx'], function () { return !!window.XLSX; }, 'Excel', function () {
    var yr = (S.boot.school || {}).academic_year || '2026/2027';
    var sorted = (rows || []).slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'id', { numeric: true }); });
    var dataRows = sorted.length
      ? sorted.map(function (c) { return [c.name || '', c.grade_level || 7, c.phase || 'D', c.academic_year || yr, c.homeroom_teacher || '', c.homeroom_nip || '']; })
      : [['(CONTOH) VII A', 7, 'D', yr, 'Budi Santoso, S.Pd.', '198501012010011001'], ['(CONTOH) VII B', 7, 'D', yr, 'Siti Aminah, M.Pd.', '']];
    var guide = [
      ['PETUNJUK IMPOR WALI KELAS — 26. SmartEdu_Claude-Antigravity'], [''],
      ['1. Isi sheet "WaliKelas": satu baris = satu kelas. Daftar kelas aktif Anda sudah otomatis diisikan agar tinggal melengkapi kolom WALI KELAS dan NIP.'],
      ['2. Penulisan nama kelas fleksibel (contoh: "VII A", "VII-A", atau "7A" otomatis dicocokkan ke kelas yang sama tanpa membuat kelas ganda).'],
      ['3. Kolom NIP WALI KELAS boleh dikosongkan apabila guru sudah ada di menu Pengguna — sistem otomatis mencarikan NIP berdasarkan nama guru.'],
      ['4. PENTING: Kolom NIP WALI KELAS sudah diformat TEKS (@) agar NIP 18 digit tidak berubah menjadi notasi ilmiah di Excel.'],
      ['5. Simpan berkas ini lalu unggah lewat tombol "Impor Wali Kelas" pada menu Data Kelas.']
    ];
    var ws = XLSX.utils.aoa_to_sheet([WALI_HEAD].concat(dataRows));
    var maxR = Math.max(dataRows.length + 20, 100);
    for (var r = 1; r <= maxR; r++) {
      var addr = XLSX.utils.encode_cell({ r: r, c: 5 }), cur = ws[addr];
      ws[addr] = { t: 's', v: cur ? String(cur.v) : '', z: '@' };
    }
    ws['!ref'] = 'A1:F' + (maxR + 1);
    ws['!cols'] = [{ wch: 14 }, { wch: 10 }, { wch: 8 }, { wch: 15 }, { wch: 34 }, { wch: 24 }];
    var wg = XLSX.utils.aoa_to_sheet(guide); wg['!cols'] = [{ wch: 120 }];
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'WaliKelas'); XLSX.utils.book_append_sheet(wb, wg, 'Petunjuk');
    dlBlob('Template-Impor-Wali-Kelas.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  });
}
function readWaliRows(raw) {
  var out = [], skipped = 0;
  raw.forEach(function (row) {
    var r = {}; Object.keys(row).forEach(function (k) { r[String(k).toLowerCase().replace(/[^a-z0-9]/g, '')] = String(row[k] === null || row[k] === undefined ? '' : row[k]).trim(); });
    var nm = r.kelas || r.class || r.namakelas || r.rombel || '';
    if (!nm) return;
    if (/^\(CONTOH\)/i.test(nm)) { skipped++; return; }
    out.push({
      name: nm.replace(/^\(CONTOH\)\s*/i, ''),
      grade_level: r.tingkat || r.grade || r.gradelevel || '',
      phase: r.fase || r.phase || '',
      academic_year: r.tahunajaran || r.academicyear || r.ta || '',
      homeroom_teacher: r.walikelas || r.wali || r.homeroomteacher || r.homeroom || r.namaguru || r.guru || '',
      homeroom_nip: r.nipwalikelas || r.nipwali || r.homeroomnip || r.nip || ''
    });
  });
  return { rows: out, skipped: skipped };
}
function parseWaliCsvText(text) {
  var lines = String(text || '').split(/\r?\n/).filter(function (l) { return l.trim(); });
  if (!lines.length) return [];
  var sep = lines[0].indexOf('\t') >= 0 ? '\t' : (lines[0].indexOf(';') >= 0 ? ';' : ',');
  var split = function (l) { return l.split(sep).map(function (x) { return x.replace(/^"|"$/g, '').trim(); }); };
  var headers = split(lines[0]);
  return lines.slice(1).map(function (l) {
    var vals = split(l), obj = {};
    headers.forEach(function (h, i) { obj[h] = vals[i] || ''; });
    return obj;
  });
}
function importWaliModal(classRows, done) {
  var parsed = null;
  modal({
    title: 'Impor Data Wali Kelas (Excel / CSV)', wide: 1, okText: 'Impor Sekarang',
    body: '<p class="hint" style="margin-top:8px">Unduh template Excel (sudah berisi daftar kelas aktif Anda), isi nama Wali Kelas & NIP, lalu unggah kembali. Jika NIP dikosongkan, sistem otomatis mencari NIP dari menu Pengguna.</p>' +
      '<div class="row-wrap"><button class="btn" id="wi_tpl" type="button"><i class="fa-solid fa-download"></i> Unduh Template Excel</button></div>' +
      '<label>Pilih Berkas Excel (.xlsx / .xls) atau CSV (.csv)</label><input type="file" id="wi_file" class="inp" accept=".xlsx,.xls,.csv">' +
      '<div id="wi_prev" style="margin-top:12px"></div>',
    onOpen: function (m) {
      $('#wi_tpl', m.el).onclick = function () { downloadWaliTemplate(classRows); };
      $('#wi_file', m.el).onchange = function () {
        var f = this.files[0]; if (!f) return;
        var isCsv = /\.csv$/i.test(f.name);
        var p = isCsv ? f.text().then(function (txt) { return parseWaliCsvText(txt); }) : Promise.all([f.arrayBuffer(), ensureLibs(['xlsx'])]).then(function (res) {
          if (!window.XLSX) throw new Error('Pustaka Excel belum termuat.');
          var wb = XLSX.read(res[0], { type: 'array' }), ws = wb.Sheets['WaliKelas'] || wb.Sheets[wb.SheetNames[0]];
          return XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
        });
        p.then(function (jsonRows) {
          parsed = readWaliRows(jsonRows);
          $('#wi_prev', m.el).innerHTML = parsed.rows.length
            ? '<div class="hint"><b>' + parsed.rows.length + '</b> baris siap diimpor' + (parsed.skipped ? ' (' + parsed.skipped + ' baris contoh dilewati)' : '') + '. Pratinjau:</div>' +
              tbl([{ h: 'Kelas', f: function (r) { return '<b>' + esc(r.name) + '</b>'; } }, { h: 'Tingkat', f: function (r) { return esc(r.grade_level || '-'); }, c: 1 }, { h: 'Tahun Ajaran', f: function (r) { return esc(r.academic_year || '-'); } }, { h: 'Wali Kelas', f: function (r) { return esc(r.homeroom_teacher || '-'); } }, { h: 'NIP Wali', f: function (r) { return esc(r.homeroom_nip || '(auto cari)'); } }], parsed.rows.slice(0, 12))
            : '<div class="card empty">Tidak ada baris kelas yang terbaca. Pastikan header kolom sesuai template.</div>';
        }).catch(function (e) { toast('Gagal membaca berkas: ' + e.message, 'err'); });
      };
    },
    onOk: function () {
      if (!parsed || !parsed.rows.length) throw new Error('Pilih berkas Excel atau CSV yang berisi data wali kelas.');
      busy(true, 'Mengimpor data wali kelas…');
      return api('classesImport', { rows: parsed.rows }).then(function (r) {
        busy(false);
        return refreshBoot().then(function () {
          if (done) done();
          toast((r.updated || 0) + ' kelas diperbarui, ' + (r.added || 0) + ' baru' + (r.matched_nip ? ', ' + r.matched_nip + ' NIP cocok otomatis' : '') + '.', 'ok');
          if (r.errors && r.errors.length) toast(r.errors.length + ' baris gagal: ' + r.errors[0], 'err');
        });
      }, function (e) { busy(false); throw e; });
    }
  });
}
VIEWS.classes = function () {
  return crudPage({
    title: 'Data Kelas', sub: 'Kelas VII–IX (Fase D) beserta wali kelas.', table: 'classes', single: 'Kelas', defaults: { phase: 'D', grade_level: 7, academic_year: (S.boot.school || {}).academic_year },
    headExtra: '<button class="btn" id="cimp"><i class="fa-solid fa-file-import"></i> Impor Wali Kelas</button>',
    onClick: function (ev, rows, load) { if (ev.target.closest('#cimp')) importWaliModal(rows, load); },
    sort: function (a, b) { return String(a.name).localeCompare(String(b.name), 'id', { numeric: true }); },
    fields: [{ k: 'name', label: 'Nama Kelas', req: 1, ph: 'VII A' }, { k: 'grade_level', label: 'Tingkat', type: 'select', options: [{ v: 7, l: 'Kelas 7' }, { v: 8, l: 'Kelas 8' }, { v: 9, l: 'Kelas 9' }] }, { k: 'phase', label: 'Fase', def: 'D' }, { k: 'academic_year', label: 'Tahun Ajaran' }, { k: 'homeroom_teacher', label: 'Wali Kelas', ph: 'Nama wali kelas' }, { k: 'homeroom_nip', label: 'NIP Wali Kelas' }],
    cols: [{ h: 'Kelas', f: function (r) { return '<b>' + esc(r.name) + '</b>'; } }, { h: 'Tingkat', f: function (r) { return r.grade_level; }, c: 1 }, { h: 'Fase', f: function (r) { return esc(r.phase); }, c: 1 }, { h: 'Tahun Ajaran', f: function (r) { return esc(r.academic_year); } }, { h: 'Wali Kelas', f: function (r) { return '<b>' + esc(r.homeroom_teacher || '-') + '</b>' + (r.homeroom_nip ? '<div class="hint" style="margin:0">NIP. ' + esc(r.homeroom_nip) + '</div>' : ''); } }]
  });
};
VIEWS.subjects = function () {
  return crudPage({ title: 'Mata Pelajaran', table: 'subjects', single: 'Mata Pelajaran', fields: [{ k: 'name', label: 'Nama Mata Pelajaran', req: 1, full: 1 }, { k: 'code', label: 'Kode' }], cols: [{ h: 'Mata Pelajaran', f: function (r) { return '<b>' + esc(r.name) + '</b>'; } }, { h: 'Kode', f: function (r) { return esc(r.code); } }], sort: function (a, b) { return a.name.localeCompare(b.name); } });
};
/* ---- Impor Pengguna dari Excel ---- */
var USER_HEAD = ['NAMA', 'NIP', 'USERNAME', 'PASSWORD', 'PERAN', 'EMAIL', 'STATUS'];
function downloadUserTemplate() {
  return withLibs(['xlsx'], function () { return !!window.XLSX; }, 'Excel', function () {
    var ex = [['(CONTOH) Budi Santoso, S.Pd.', '198501012010011001', '', '', 'GURU', 'budi@sekolah.sch.id', 'AKTIF'], ['(CONTOH) Siti Aminah, M.Pd.', '197803152005012002', 'siti.aminah', 'Rahasia123', 'GURU', '', 'AKTIF'], ['(CONTOH) Operator Sekolah', '', 'operator', '', 'ADMIN', '', 'AKTIF']];
    var guide = [['PETUNJUK IMPOR PENGGUNA — SMARTEDU ENTERPRISE'], [''],
      ['1. Isi sheet "Pengguna": satu baris = satu pengguna. Baris contoh (NAMA berawalan "(CONTOH)") otomatis dilewati.'],
      ['2. NAMA wajib. PERAN: GURU atau ADMIN (kosong = GURU). STATUS: AKTIF atau NONAKTIF (kosong = AKTIF).'],
      ['3. USERNAME boleh dikosongkan — otomatis memakai NIP tanpa spasi. Jika keduanya kosong, baris ditolak.'],
      ['4. PASSWORD boleh dikosongkan — sistem membuat password acak 8 karakter. Jika diisi, minimal 6 karakter.'],
      ['5. Username yang SUDAH ADA akan diperbarui (nama, NIP, email, peran, status), bukan digandakan. Password hanya diganti bila kolom PASSWORD diisi.'],
      ['6. Akun yang sedang Anda pakai tidak dapat diturunkan perannya / dinonaktifkan lewat impor.'],
      ['7. PENTING: kolom NIP, USERNAME, PASSWORD sudah berformat TEKS agar angka panjang tidak berubah menjadi 1,96908E+17. Jangan ubah formatnya.'],
      ['8. Setelah impor, daftar akun baru (username & password) dapat diunduh SEKALI. Simpan dan bagikan dengan aman.']];
    var aoa = [USER_HEAD].concat(ex), ws = XLSX.utils.aoa_to_sheet(aoa);
    for (var r = 1; r <= 300; r++) [1, 2, 3].forEach(function (c) { var a = XLSX.utils.encode_cell({ r: r, c: c }), cur = ws[a]; ws[a] = { t: 's', v: cur ? String(cur.v) : '', z: '@' }; });
    ws['!ref'] = 'A1:G301'; ws['!cols'] = [{ wch: 34 }, { wch: 24 }, { wch: 22 }, { wch: 16 }, { wch: 10 }, { wch: 26 }, { wch: 11 }];
    var wg = XLSX.utils.aoa_to_sheet(guide); wg['!cols'] = [{ wch: 125 }];
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Pengguna'); XLSX.utils.book_append_sheet(wb, wg, 'Petunjuk');
    dlBlob('Template-Impor-Pengguna.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  });
}
/** Baris hasil sheet_to_json -> baris pengguna baku (judul kolom fleksibel). */
function readUserRows(raw) {
  var out = [], skipped = 0;
  raw.forEach(function (row) {
    var r = {}; Object.keys(row).forEach(function (k) { r[String(k).toLowerCase().replace(/[^a-z0-9]/g, '')] = String(row[k] === null || row[k] === undefined ? '' : row[k]).trim(); });
    var o = { name: r.nama || r.name || r.namalengkap || '', nip: r.nip || '', username: r.username || r.namapengguna || '', password: r.password || r.katasandi || '', role: r.peran || r.role || r.jabatan || '', email: r.email || '', status: r.status || r.aktif || '' };
    if (!o.name && !o.nip && !o.username) return;
    if (/^\(CONTOH\)/i.test(o.name)) { skipped++; return; }
    out.push(o);
  });
  return { rows: out, skipped: skipped };
}
function importUsersModal(done) {
  var parsed = null;
  modal({
    title: 'Impor Pengguna dari Excel', wide: 1, okText: 'Impor Sekarang',
    body: '<p class="hint" style="margin-top:12px">Unduh template, isi data guru/admin, lalu unggah. Username yang sudah ada diperbarui; password kosong dibuat otomatis.</p><button class="btn" id="ui_tpl" type="button"><i class="fa-solid fa-download"></i> Unduh Template Excel</button><label>Berkas Excel / CSV</label><input type="file" id="ui_file" class="inp" accept=".xlsx,.xls,.csv"><div id="ui_prev" style="margin-top:12px"></div>',
    onOpen: function (m) {
      $('#ui_tpl', m.el).onclick = downloadUserTemplate;
      $('#ui_file', m.el).onchange = function () {
        var f = this.files[0]; if (!f) return;
        withLibs(['xlsx'], function () { return !!window.XLSX; }, 'Excel', function () {
          return f.arrayBuffer().then(function (buf) {
            var wb = XLSX.read(buf, { type: 'array' }), ws = wb.Sheets['Pengguna'] || wb.Sheets[wb.SheetNames[0]];
            parsed = readUserRows(XLSX.utils.sheet_to_json(ws, { defval: '', raw: false }));
            $('#ui_prev', m.el).innerHTML = parsed.rows.length ? '<div class="hint"><b>' + parsed.rows.length + '</b> baris siap diimpor' + (parsed.skipped ? ' (' + parsed.skipped + ' baris contoh dilewati)' : '') + '. Pratinjau 8 baris pertama:</div>' + tbl([{ h: 'Nama', f: function (r) { return esc(r.name) || '<span style="color:#dc2626">kosong</span>'; } }, { h: 'NIP', f: function (r) { return esc(r.nip); } }, { h: 'Username', f: function (r) { return esc(r.username || String(r.nip).replace(/\s+/g, '')) || '<span style="color:#dc2626">kosong</span>'; } }, { h: 'Password', f: function (r) { return r.password ? '••••••' : '<span class="hint">otomatis</span>'; } }, { h: 'Peran', f: function (r) { return /^ADMIN/i.test(r.role) ? badge('ADMIN', 'purple') : badge('GURU', 'blue'); } }], parsed.rows.slice(0, 8)) : '<div class="card empty">Tidak ada baris data yang terbaca. Pastikan memakai kolom sesuai template.</div>';
          }).catch(function (e) { toast('Gagal membaca berkas: ' + e.message, 'err'); });
        });
      };
    },
    onOk: function (m) {
      if (!parsed || !parsed.rows.length) throw new Error('Pilih berkas Excel yang berisi data pengguna.');
      busy(true, 'Mengimpor pengguna…');
      return api('usersImport', { rows: parsed.rows }).then(function (r) {
        busy(false); if (done) done(); usersImportResult(r);
      }, function (e) { busy(false); throw e; });
    }
  });
}
function usersImportResult(r) {
  var accs = r.accounts || [];
  modal({
    title: 'Hasil Impor Pengguna', wide: 1, hideOk: 1, cancelText: 'Tutup',
    body: '<div class="grid3" style="margin-top:12px"><div class="sc"><div><b>' + r.added + '</b><span>Pengguna baru</span></div></div><div class="sc"><div><b>' + r.updated + '</b><span>Diperbarui</span></div></div><div class="sc"><div><b style="color:' + (r.errors.length ? '#dc2626' : '#16a34a') + '">' + r.errors.length + '</b><span>Baris ditolak</span></div></div></div>' +
      (r.errors.length ? '<div class="card" style="border-color:#fecaca;background:#fef2f2;margin-top:12px"><b>Baris ditolak:</b><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6;max-height:150px;overflow:auto">' + r.errors.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
      (accs.length ? '<div class="card" style="border-color:#fcd34d;background:#fffbeb;margin-top:12px"><b><i class="fa-solid fa-triangle-exclamation"></i> Simpan daftar akun ini sekarang.</b> Password hanya ditampilkan sekali dan tidak dapat dilihat lagi. <button class="btn btn-g sm" id="ur_dl" style="margin-left:8px"><i class="fa-solid fa-file-excel"></i> Unduh Daftar Akun (Excel)</button></div>' + tbl([{ h: 'Nama', f: function (a) { return esc(a.name); } }, { h: 'Username', f: function (a) { return '<code>' + esc(a.username) + '</code>'; } }, { h: 'Password', f: function (a) { return '<code>' + esc(a.password) + '</code>' + (a.generated ? ' <span class="hint">(otomatis)</span>' : ''); } }, { h: 'Peran', f: function (a) { return badge(a.role, a.role === 'ADMIN' ? 'purple' : 'blue'); } }, { h: 'Status', f: function (a) { return esc(a.status); } }], accs) : ''),
    onOpen: function (m) {
      var b = $('#ur_dl', m.el); if (!b) return;
      b.onclick = function () {
        withLibs(['xlsx'], function () { return !!window.XLSX; }, 'Excel', function () {
          var ws = XLSX.utils.aoa_to_sheet([['NAMA', 'USERNAME', 'PASSWORD', 'PERAN', 'KETERANGAN']].concat(accs.map(function (a) { return [a.name, a.username, a.password, a.role, a.status]; })));
          ws['!cols'] = [{ wch: 34 }, { wch: 24 }, { wch: 16 }, { wch: 10 }, { wch: 12 }]; var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Akun');
          dlBlob('Daftar-Akun-Pengguna.xlsx', new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
        });
      };
    }
  });
}
VIEWS.users = function () {
  return crudPage({
    title: 'Pengguna (Guru & Admin)', sub: 'Siswa tidak perlu akun di sini — akun peserta dibuat otomatis dari data siswa.', table: 'users', single: 'Pengguna', defaults: { role: 'GURU', is_active: true },
    headExtra: '<button class="btn" id="uimp"><i class="fa-solid fa-file-import"></i> Impor Excel</button>',
    onClick: function (ev, rows, load) { if (ev.target.closest('#uimp')) importUsersModal(load); },
    fields: [{ k: 'name', label: 'Nama Lengkap', req: 1 }, { k: 'nip', label: 'NIP' }, { k: 'username', label: 'Username', req: 1 }, { k: 'password', label: 'Password', type: 'password', hint: 'Kosongkan jika tidak diubah (min. 6 karakter untuk pengguna baru).' }, { k: 'role', label: 'Peran', type: 'select', options: [{ v: 'GURU', l: 'Guru' }, { v: 'KEPSEK', l: 'Kepala Sekolah (hanya memantau)' }, { v: 'ADMIN', l: 'Administrator' }] }, { k: 'email', label: 'Email' }, { k: 'is_active', label: 'Akun aktif', type: 'checkbox' }],
    cols: [{ h: 'Nama', f: function (r) { return '<b>' + esc(r.name) + '</b><div class="hint" style="margin:0">' + esc(r.nip || '') + '</div>'; } }, { h: 'Username', f: function (r) { return esc(r.username); } }, { h: 'Peran', f: function (r) { return badge(r.role, r.role === 'ADMIN' ? 'purple' : 'blue'); } }, { h: 'Status', f: function (r) { return badge(r.is_active ? 'Aktif' : 'Nonaktif', r.is_active ? 'green' : 'gray'); } }]
  });
};

/* ---- Siswa & Peserta Ujian ---- */
function parseStudentText(text) {
  var lines = String(text || '').split(/\r?\n/).filter(function (l) { return l.trim(); });
  if (!lines.length) return [];
  var d = lines[0].indexOf('\t') >= 0 ? '\t' : (lines[0].indexOf(';') >= 0 ? ';' : ',');
  var split = function (l) { return l.split(d).map(function (x) { return x.replace(/^"|"$/g, '').trim(); }); };
  var first = split(lines[0]).map(function (x) { return x.toLowerCase(); });
  var hasHead = first.some(function (x) { return /^(nis|nisn|nama|name|kelas|class|jk|l\/p|gender|hp|telepon|no hp)/.test(x); });
  var map = { nis: 0, nisn: 1, name: 2, class_name: 3, gender: 4, parent_phone: 5 };
  if (hasHead) {
    map = {}; first.forEach(function (h, i) {
      if (/^nisn/.test(h)) map.nisn = i; else if (/^nis/.test(h)) map.nis = i; else if (/nama|name/.test(h)) map.name = i; else if (/kelas|class/.test(h)) map.class_name = i; else if (/jk|gender|l\/p|kelamin/.test(h)) map.gender = i; else if (/hp|telepon|phone|wa/.test(h)) map.parent_phone = i;
    });
    lines = lines.slice(1);
  }
  return lines.map(function (l) { var c = split(l), o = {}; Object.keys(map).forEach(function (k) { o[k] = c[map[k]] || ''; }); return o; });
}
/** QR code (SVG inline). Mengembalikan '' bila pustaka belum termuat. */
function qrSvg(text) {
  try {
    if (!window.qrcode) return '';
    var q = qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace('<svg ', '<svg style="width:100%;height:100%" ');
  } catch (e) { return ''; }
}
function cardLink(s, url) { return url ? url + (url.indexOf('?') >= 0 ? '&' : '?') + 'u=' + encodeURIComponent(s.exam_username) + '&p=' + encodeURIComponent(s.exam_password) : ''; }
function cardHtml(s, url) {
  var sch = S.boot.school || {}, qr = qrSvg(cardLink(s, url));
  return '<div class="cardx"><div style="display:flex;align-items:center;gap:8px;border-bottom:1px solid #000;padding-bottom:5px;margin-bottom:6px"><img src="' + LOGO + '" style="height:32px;width:auto"><div style="flex:1;text-align:center"><b style="font-size:12px">' + esc(sch.school_name || '') + '</b><div style="font-size:9px;letter-spacing:.05em">KARTU PESERTA UJIAN ONLINE (CBT)</div></div></div>' +
    '<div style="display:flex;gap:10px;align-items:center"><table class="nb" style="font-size:12px;flex:1"><tr><td style="width:62px">Nama</td><td><b>' + esc(s.name) + '</b></td></tr><tr><td>Kelas</td><td>' + esc(className(s.class_id)) + '</td></tr><tr><td>NIS</td><td>' + esc(s.nis) + '</td></tr><tr><td>Username</td><td><b>' + esc(s.exam_username) + '</b></td></tr><tr><td>Password</td><td><b>' + esc(s.exam_password) + '</b></td></tr></table>' +
    (qr ? '<div style="text-align:center;width:96px;flex-shrink:0"><div style="width:90px;height:90px;margin:0 auto">' + qr + '</div><div style="font-size:8px;margin-top:2px">Pindai untuk login</div></div>' : '') + '</div>' +
    (url ? '<div style="font-size:9px;margin-top:6px;word-break:break-all"><b>Alamat ujian:</b> ' + esc(url) + '</div>' : '') + '<div style="font-size:9px;margin-top:3px">Token ujian diberikan pengawas saat ujian dimulai. QR berisi akun Anda — jaga kerahasiaan kartu ini.</div></div>';
}
function printCards(list, url) {
  var sch = S.boot.school || {}, one = list.length === 1;
  printHtml(kop(sch) + '<div style="text-align:center;font-weight:800;margin-bottom:8px">KARTU PESERTA UJIAN ONLINE (CBT)</div><div class="cards" style="' + (one ? 'grid-template-columns:360px' : '') + '">' + list.map(function (s) { return cardHtml(s, url); }).join('') + '</div>');
}
VIEWS.students = function () {
  var rows = [];
  var c = $('#content');
  c.innerHTML = pageHead('Siswa & Peserta Ujian', 'Data siswa kelas 7–9, akun ujian otomatis, kartu peserta, dan status blokir.',
    '<button class="btn" id="slink"><i class="fa-solid fa-link"></i> Tautan Siswa</button><button class="btn" id="simp"><i class="fa-solid fa-file-import"></i> Impor Excel/CSV</button><button class="btn" id="sgen"><i class="fa-solid fa-key"></i> Generate Akun</button><button class="btn" id="scard"><i class="fa-solid fa-id-card"></i> Cetak Kartu</button><button class="btn btn-p" id="sadd"><i class="fa-solid fa-plus"></i> Tambah</button>') +
    '<div class="toolbar"><div><label>Kelas</label><select class="inp" id="scl">' + opts(classList(), S.sel.stClass || '', 'id', 'name', 'Semua kelas') + '</select></div><div style="flex:1"><label>Cari</label><input class="inp" id="sq" placeholder="Nama / NIS / username"></div></div><div id="slist"></div>';
  function load() { return safe(api('crudList', { table: 'students', filter: { class_id: $('#scl').value } }), 'Memuat siswa…').then(function (r) { rows = (r || []).sort(function (a, b) { return className(a.class_id).localeCompare(className(b.class_id), 'id', { numeric: true }) || a.name.localeCompare(b.name); }); draw(); }); }
  function cur() { var q = $('#sq').value.toLowerCase(); return rows.filter(function (r) { return !q || (r.name + r.nis + r.exam_username).toLowerCase().indexOf(q) >= 0; }); }
  function draw() {
    $('#slist').innerHTML = '<div class="hint">' + cur().length + ' siswa</div>' + tbl([
      { h: 'No', f: function (r, i) { return i + 1; }, c: 1 }, { h: 'NIS', f: function (r) { return esc(r.nis); } }, { h: 'Nama', f: function (r) { return '<b>' + esc(r.name) + '</b>'; } }, { h: 'Kelas', f: function (r) { return esc(className(r.class_id)); } }, { h: 'L/P', f: function (r) { return esc(r.gender); }, c: 1 },
      { h: 'Username', f: function (r) { return '<code>' + esc(r.exam_username) + '</code>'; } }, { h: 'Password', f: function (r) { return '<code>' + esc(r.exam_password) + '</code>'; } }, { h: 'HP Wali', f: function (r) { return esc(r.parent_phone); } },
      { h: 'Status', f: function (r) { return r.is_blocked ? badge('Diblokir', 'red') : badge('Aktif', 'green'); } },
      { h: 'Aksi', f: function (r) { return '<button class="btn sm" data-e="' + r.id + '"><i class="fa-solid fa-pen"></i></button> <button class="btn sm" data-k="' + r.id + '" title="Cetak kartu + QR"><i class="fa-solid fa-id-card"></i></button> <button class="btn sm" data-b="' + r.id + '" title="Blokir/buka"><i class="fa-solid fa-' + (r.is_blocked ? 'lock-open' : 'ban') + '"></i></button> <button class="btn sm" data-p="' + r.id + '" title="Reset password"><i class="fa-solid fa-rotate"></i></button> <button class="btn sm btn-d" data-d="' + r.id + '"><i class="fa-solid fa-trash"></i></button>'; } }], cur(), { empty: 'Belum ada siswa. Impor dari Excel atau tambah manual.' });
  }
  var F = [{ k: 'name', label: 'Nama Lengkap', req: 1, full: 1 }, { k: 'class_id', label: 'Kelas', type: 'select', req: 1, options: function () { return classList().map(function (x) { return { v: x.id, l: x.name }; }); } }, { k: 'gender', label: 'L/P', type: 'select', blank: '-', options: [{ v: 'L', l: 'Laki-laki' }, { v: 'P', l: 'Perempuan' }] }, { k: 'nis', label: 'NIS' }, { k: 'nisn', label: 'NISN' }, { k: 'parent_phone', label: 'No. WhatsApp Wali', ph: '08xxxxxxxxxx' }, { k: 'exam_username', label: 'Username ujian', hint: 'Kosongkan untuk dibuat otomatis (NIS).' }, { k: 'exam_password', label: 'Password ujian' }, { k: 'is_blocked', label: 'Blokir akun ujian', type: 'checkbox' }];
  function edit(id) {
    var o = id ? rows.filter(function (r) { return r.id === id; })[0] : { class_id: $('#scl').value };
    modal({ title: id ? 'Ubah Siswa' : 'Tambah Siswa', body: formHtml(F, o), onOk: function (m) { var d = readForm(m.body, F); if (id) d.id = id; return api('crudSave', { table: 'students', data: d }).then(function () { toast('Tersimpan.', 'ok'); return load(); }); } });
  }
  $('#scl').onchange = function () { S.sel.stClass = this.value; load(); }; $('#sq').oninput = draw; $('#sadd').onclick = function () { edit(); };
  $('#scard').onclick = function () { var l = cur(); if (!l.length) return toast('Tidak ada siswa.', 'err'); api('appLinks').then(function (k) { printCards(l, k.siswa); }).catch(function () { printCards(l); }); };
  $('#slink').onclick = function () {
    safe(api('appLinks'), 'Menyiapkan tautan…').then(function (k) {
      if (!k) return;
      var row = function (label, url, id) { return '<label>' + label + '</label><div style="display:flex;gap:8px"><input class="inp" id="' + id + '" value="' + esc(url) + '" readonly onfocus="this.select()"><button class="btn" type="button" data-copy="' + id + '"><i class="fa-solid fa-copy"></i> Salin</button></div>'; };
      modal({ title: 'Tautan Ujian untuk Siswa', hideOk: 1, cancelText: 'Tutup', body: '<p class="hint" style="margin-top:12px">Bagikan tautan <b>siswa</b> kepada peserta (grup kelas, kartu ujian). Tautan ini hanya menampilkan <b>login peserta</b>; halaman guru/admin tidak muncul.</p>' + (qrSvg(k.siswa) ? '<div style="text-align:center;margin:12px 0 0"><div style="width:150px;height:150px;margin:0 auto">' + qrSvg(k.siswa) + '</div><div class="hint">Pindai untuk membuka login siswa (dapat diproyeksikan di kelas)</div></div>' : '') + row('Tautan siswa / peserta ujian', k.siswa, 'lk_s') + row('Tautan guru / admin (jangan dibagikan ke siswa)', k.staff, 'lk_t') + '<div class="hint">Pastikan Web App diterbitkan dengan akses <b>Anyone</b> agar siswa tanpa akun Google dapat membuka tautan.</div>',
        onOpen: function (m) { m.el.addEventListener('click', function (ev) { var b = ev.target.closest('[data-copy]'); if (!b) return; var i = $('#' + b.dataset.copy, m.el); i.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} if (!ok && navigator.clipboard) navigator.clipboard.writeText(i.value); toast('Tautan disalin.', 'ok'); }); } });
    });
  };
  $('#sgen').onclick = function () { confirmBox('Buat akun untuk siswa yang belum punya username/password' + ($('#scl').value ? ' pada kelas terpilih' : '') + '?', function () { return api('studentsCreds', { class_id: $('#scl').value }).then(function (r) { toast(r.updated + ' akun dibuat.', 'ok'); return load(); }); }); };
  $('#simp').onclick = function () {
    modal({
      title: 'Impor Siswa dari Excel / CSV', wide: 1,
      body: '<p class="hint">Salin sel dari Excel (kolom: <b>NIS, NISN, Nama, Kelas, L/P, No HP Wali</b>) lalu tempel di bawah, atau pilih berkas .csv/.txt. Baris pertama boleh judul kolom. Kelas yang belum ada dibuat otomatis. NIS yang sudah ada akan diperbarui.</p>' +
        '<div class="grid2"><div><label>Berkas CSV/TXT</label><input type="file" id="imf" accept=".csv,.txt,.tsv" class="inp"></div><div><label>Paksa semua ke kelas (opsional)</label><select class="inp" id="imc">' + opts(classList(), '', 'id', 'name', '— sesuai kolom Kelas —') + '</select></div></div>' +
        '<label>Tempel data</label><textarea class="inp" id="imt" rows="9" placeholder="2026001&#9;&#9;Ahmad Fauzan&#9;VII A&#9;L&#9;081234567890"></textarea><div class="hint" id="imi"></div>' +
        '<button class="btn sm" id="imtp" type="button"><i class="fa-solid fa-download"></i> Unduh template CSV</button>',
      okText: 'Impor', onOpen: function (m) {
        $('#imf', m.el).onchange = function () { var fr = new FileReader(); fr.onload = function () { $('#imt', m.el).value = fr.result; $('#imt', m.el).oninput(); }; fr.readAsText(this.files[0]); };
        $('#imt', m.el).oninput = function () { $('#imi', m.el).textContent = parseStudentText(this.value).length + ' baris terdeteksi.'; };
        $('#imtp', m.el).onclick = function () { dlBlob('template-siswa.csv', new Blob(['\ufeffNIS,NISN,Nama,Kelas,L/P,No HP Wali\n2026001,0012345678,Contoh Siswa,VII A,L,081234567890\n'], { type: 'text/csv' })); };
      },
      onOk: function (m) { var r = parseStudentText($('#imt', m.el).value); if (!r.length) throw new Error('Tidak ada data.'); return api('studentsImport', { rows: r, class_id: $('#imc', m.el).value }).then(function (x) { toast(x.added + ' ditambah, ' + x.updated + ' diperbarui' + (x.errors.length ? ', ' + x.errors.length + ' galat' : '') + '.', x.errors.length ? 'err' : 'ok'); if (x.errors.length) alert(x.errors.join('\n')); return refreshBoot().then(load); }); }
    });
  };
  c.onclick = function (ev) {
    var e = ev.target.closest('[data-e]'), b = ev.target.closest('[data-b]'), p = ev.target.closest('[data-p]'), d = ev.target.closest('[data-d]'), kc = ev.target.closest('[data-k]');
    var byId = function (id) { return rows.filter(function (r) { return r.id === id; })[0]; };
    if (kc) { var ks = byId(kc.dataset.k); api('appLinks').then(function (k) { printCards([ks], k.siswa); }).catch(function () { printCards([ks]); }); }
    if (e) edit(e.dataset.e);
    if (b) { var s = byId(b.dataset.b); safe(api('crudSave', { table: 'students', data: { id: s.id, name: s.name, class_id: s.class_id, is_blocked: !s.is_blocked } })).then(load); }
    if (p) { var s2 = byId(p.dataset.p); safe(api('crudSave', { table: 'students', data: { id: s2.id, name: s2.name, class_id: s2.class_id, exam_password: String(Math.floor(100000 + Math.random() * 900000)) } })).then(function () { toast('Password peserta direset.', 'ok'); load(); }); }
    if (d) confirmBox('Hapus siswa ini?', function () { return api('crudDelete', { table: 'students', id: d.dataset.d }).then(load); }, 'Hapus');
  };
  return load();
};

/* ====================================================================
   5. ADMINISTRASI GURU: JURNAL, PERANGKAT AJAR, LAPORAN
   ==================================================================== */
function monthNow() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
/* ---- Cetak Jurnal per pekan / bulan ---- */
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function weekRange(d) { var m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); var e = new Date(m); e.setDate(m.getDate() + 6); return [m, e]; }
function longDate(d) { return d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear(); }
function periodLabel(a, b) { return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? a.getDate() + ' – ' + longDate(b) : (a.getFullYear() === b.getFullYear() ? a.getDate() + ' ' + BLN[a.getMonth()] + ' – ' + longDate(b) : longDate(a) + ' – ' + longDate(b)); }
function journalPrintHtml(list, o) {
  var sch = S.boot.school || {}, teachers = {}; list.forEach(function (j) { teachers[j.teacher_name] = j.teacher_nip; });
  var tn = Object.keys(teachers), single = tn.length === 1, gName = single ? tn[0] : S.boot.name, gNip = single ? teachers[tn[0]] : (S.boot.nip || '');
  var subs = {}; list.forEach(function (j) { subs[j.subject_name] = 1; });
  var tot = { H: 0, S: 0, I: 0, A: 0 }; list.forEach(function (j) { ['H', 'S', 'I', 'A'].forEach(function (k) { tot[k] += j.att[k] || 0; }); });
  var th = '<th style="width:26px">No</th><th style="width:92px">Hari / Tanggal</th><th style="width:44px">Jam ke</th><th style="width:48px">Kelas</th><th style="width:96px">Mata Pelajaran</th><th>Materi / Kegiatan Pembelajaran</th><th>Refleksi</th><th style="width:74px">Kehadiran<br>H · S · I · A</th>' + (o.incident ? '<th>Catatan Kejadian</th>' : '') + (o.photo ? '<th style="width:70px">Foto</th>' : '');
  var rows = list.map(function (j, i) {
    var d = new Date(j.date + 'T00:00:00'), m = /\/d\/([^/]+)/.exec(j.photo_url || '');
    return '<tr><td style="text-align:center">' + (i + 1) + '</td><td>' + HARI[d.getDay()] + ',<br>' + fmtDate(j.date) + '</td><td style="text-align:center">' + esc(j.lesson_hour) + '</td><td style="text-align:center">' + esc(j.class_name) + '</td><td>' + esc(j.subject_name) + '</td><td>' + esc(j.topic) + '</td><td>' + esc(j.reflection || '-') + '</td><td style="text-align:center">' + j.att.H + ' · ' + j.att.S + ' · ' + j.att.I + ' · ' + j.att.A + '</td>' + (o.incident ? '<td>' + esc(j.incident_note || '-') + '</td>' : '') + (o.photo ? '<td style="text-align:center">' + (m ? '<img src="https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w160" style="width:62px;height:46px;object-fit:cover">' : '-') + '</td>' : '') + '</tr>';
  }).join('');
  return kop(sch) + '<div style="text-align:center;font-weight:800;font-size:14px">JURNAL MENGAJAR GURU</div><div style="text-align:center;margin-bottom:8px;font-size:12px">' + esc(o.label) + '</div>' +
    '<table style="border:0;font-size:12px;margin-bottom:6px;width:auto"><tr><td style="border:0;padding:1px 8px 1px 0">Nama Guru</td><td style="border:0">: <b>' + esc(gName) + '</b></td></tr><tr><td style="border:0;padding:1px 8px 1px 0">NIP</td><td style="border:0">: ' + esc(gNip || '-') + '</td></tr><tr><td style="border:0;padding:1px 8px 1px 0">Mata Pelajaran</td><td style="border:0">: ' + esc(Object.keys(subs).join(', ') || '-') + '</td></tr><tr><td style="border:0;padding:1px 8px 1px 0">Tahun Ajaran / Semester</td><td style="border:0">: ' + esc(sch.academic_year || '-') + ' / ' + esc(sch.semester || '-') + '</td></tr></table>' +
    '<table class="jp"><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td colspan="7" style="text-align:right;font-weight:700">Jumlah pertemuan: ' + list.length + ' • Total kehadiran siswa</td><td style="text-align:center;font-weight:700">' + tot.H + ' · ' + tot.S + ' · ' + tot.I + ' · ' + tot.A + '</td>' + (o.incident ? '<td></td>' : '') + (o.photo ? '<td></td>' : '') + '</tr></tfoot></table>' +
    '' + sigBlock({ rightLabel: 'Guru Mata Pelajaran', name: (S.boot.name || ''), nip: (S.boot.nip || '') }) + '';
}
function journalPrintModal(defClass, defSubj) {
  var ref = new Date(), mode = 'week';
  function range() { if (mode === 'week') return weekRange(ref); return [new Date(ref.getFullYear(), ref.getMonth(), 1), new Date(ref.getFullYear(), ref.getMonth() + 1, 0)]; }
  modal({
    title: 'Cetak Jurnal Mengajar', okText: '<i class="fa-solid fa-print"></i> Cetak / PDF',
    body: '<label>Periode</label><div class="tabs" id="jp_mode" style="margin-bottom:8px"><button class="on" data-m="week">Per Pekan</button><button data-m="month">Per Bulan</button></div>' +
      '<div style="display:flex;gap:8px;align-items:center"><button class="btn" id="jp_prev" type="button"><i class="fa-solid fa-chevron-left"></i></button><div id="jp_lbl" style="flex:1;text-align:center;font-weight:700;padding:9px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc"></div><button class="btn" id="jp_next" type="button"><i class="fa-solid fa-chevron-right"></i></button><button class="btn" id="jp_now" type="button">Pekan ini</button></div>' +
      '<div class="grid2"><div><label>Kelas</label><select class="inp" id="jp_c">' + opts(classList(), defClass || '', 'id', 'name', 'Semua kelas') + '</select></div><div><label>Mata pelajaran</label><select class="inp" id="jp_s">' + opts(S.boot.subjects, defSubj || '', 'id', 'name', 'Semua mapel') + '</select></div></div>' +
      '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:6px"><label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="checkbox" id="jp_inc"> Sertakan catatan kejadian</label><label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="checkbox" id="jp_pho"> Sertakan foto kegiatan</label></div>' +
      '<div class="hint" style="margin-top:10px">Tanda tangan Kepala Sekolah di kiri dan guru di kanan, lengkap dengan NIP (dari Profil Sekolah dan akun guru). <button class="btn sm" id="jp_xl" type="button" style="margin-left:6px"><i class="fa-solid fa-file-excel"></i> Ekspor Excel</button></div>',
    onOpen: function (m) {
      var el = m.el;
      function paint() { var r = range(); $('#jp_lbl', el).textContent = mode === 'week' ? 'Pekan: ' + periodLabel(r[0], r[1]) : 'Bulan: ' + BLN[r[0].getMonth()] + ' ' + r[0].getFullYear(); $('#jp_now', el).textContent = mode === 'week' ? 'Pekan ini' : 'Bulan ini'; }
      function step(n) { if (mode === 'week') ref.setDate(ref.getDate() + 7 * n); else ref = new Date(ref.getFullYear(), ref.getMonth() + n, 1); paint(); }
      $('#jp_prev', el).onclick = function () { step(-1); }; $('#jp_next', el).onclick = function () { step(1); }; $('#jp_now', el).onclick = function () { ref = new Date(); paint(); };
      $('#jp_mode', el).onclick = function (ev) { var b = ev.target.closest('button[data-m]'); if (!b) return; mode = b.dataset.m; $$('#jp_mode button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); paint(); };
      m.fetch = function () {
        var r = range(); return api('journalList', { from: ymd(r[0]), to: ymd(r[1]), class_id: $('#jp_c', el).value, subject_id: $('#jp_s', el).value }).then(function (l) {
          if (!l.length) throw new Error('Tidak ada jurnal pada periode dan filter yang dipilih.');
          l.sort(function (a, b) { return (a.date + a.lesson_hour).localeCompare(b.date + b.lesson_hour, 'id', { numeric: true }); });
          return { list: l, o: { label: (mode === 'week' ? 'Pekan ' : 'Bulan ') + (mode === 'week' ? periodLabel(r[0], r[1]) : BLN[r[0].getMonth()] + ' ' + r[0].getFullYear()), incident: $('#jp_inc', el).checked, photo: $('#jp_pho', el).checked } };
        });
      };
      $('#jp_xl', el).onclick = function () { m.fetch().then(function (x) { exportXls('Jurnal-' + x.o.label.replace(/[^\w\-]+/g, '_'), journalPrintHtml(x.list, x.o)); }).catch(function (e) { toast(e.message, 'err'); }); };
      paint();
    },
    onOk: function (m) { return m.fetch().then(function (x) { printHtml(journalPrintHtml(x.list, x.o), true, 'Jurnal-' + x.o.label); }); }
  });
}
VIEWS.journal = function () {
  var c = $('#content'), rows = [];
  c.innerHTML = pageHead('Jurnal Mengajar & Presensi', 'Catat pembelajaran harian sekaligus kehadiran siswa dalam satu form.', '<button class="btn" id="jprint"><i class="fa-solid fa-print"></i> Cetak Jurnal</button><button class="btn btn-p" id="jadd"><i class="fa-solid fa-plus"></i> Jurnal Baru</button>') +
    '<div class="toolbar"><div><label>Bulan</label><input type="month" class="inp" id="jm" value="' + (S.sel.jm || monthNow()) + '"></div><div><label>Kelas</label><select class="inp" id="jc">' + opts(classList(), '', 'id', 'name', 'Semua') + '</select></div><div><label>Mapel</label><select class="inp" id="js">' + opts(S.boot.subjects, '', 'id', 'name', 'Semua') + '</select></div></div><div id="jl"></div>';
  function load() { S.sel.jm = $('#jm').value; return safe(api('journalList', { month: $('#jm').value, class_id: $('#jc').value, subject_id: $('#js').value }), 'Memuat jurnal…').then(function (r) { rows = r || []; draw(); }); }
  function draw() {
    $('#jl').innerHTML = tbl([
      { h: 'Tanggal', f: function (r) { return fmtDate(r.date) + '<div class="hint" style="margin:0">Jam ke-' + esc(r.lesson_hour) + '</div>'; } }, { h: 'Kelas', f: function (r) { return esc(r.class_name); } }, { h: 'Mapel', f: function (r) { return esc(r.subject_name); } },
      { h: 'Materi & Refleksi', f: function (r) { return '<b>' + esc(r.topic) + '</b>' + (r.reflection ? '<div class="hint" style="margin:2px 0 0">' + esc(r.reflection.slice(0, 110)) + '</div>' : ''); } },
      { h: 'Kehadiran', f: function (r) { return badge('H ' + r.att.H, 'green') + ' ' + badge('S ' + r.att.S, 'blue') + ' ' + badge('I ' + r.att.I, 'amber') + ' ' + badge('A ' + r.att.A, 'red'); } },
      { h: 'Foto', f: function (r) { var m = /\/d\/([^/]+)/.exec(r.photo_url || ''); return m ? '<a href="' + esc(r.photo_url) + '" target="_blank"><img src="https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w80" style="width:44px;height:44px;object-fit:cover;border-radius:8px"></a>' : '-'; }, c: 1 },
      { h: 'Aksi', f: function (r) { return '<button class="btn sm" data-e="' + r.id + '"><i class="fa-solid fa-pen"></i></button> <button class="btn sm btn-d" data-d="' + r.id + '"><i class="fa-solid fa-trash"></i></button>'; } }], rows, { empty: 'Belum ada jurnal pada filter ini.' });
  }
  function editor(id, defClass) {
    safe(api('journalGet', { id: id, class_id: defClass }), 'Memuat…').then(function (g) {
      if (!g) return;
      var j = g.journal || { date: new Date().toISOString().slice(0, 10), class_id: defClass || '' }, students = g.students;
      var sel = function (list, val) { return opts(list, val, 'id', 'name', '— pilih —'); };
      var body = '<div class="grid3"><div><label>Tanggal</label><input type="date" class="inp" id="j_date" value="' + esc(j.date) + '"></div><div><label>Jam ke-</label><input class="inp" id="j_hour" value="' + esc(j.lesson_hour || '') + '" placeholder="1-2"></div><div><label>Kelas</label><select class="inp" id="j_class">' + sel(classList(), j.class_id) + '</select></div></div>' +
        '<div class="grid2"><div><label>Mata Pelajaran</label><select class="inp" id="j_subj">' + sel(S.boot.subjects, j.subject_id) + '</select></div><div><label>Foto kegiatan</label><div style="display:flex;gap:8px"><input class="inp" id="j_photo" value="' + esc(j.photo_url || '') + '" placeholder="Unggah foto"><label class="btn" style="margin:0;cursor:pointer"><i class="fa-solid fa-camera"></i><input type="file" accept="image/*" data-up="j_photo" style="display:none"></label></div></div></div>' +
        '<label>Materi yang diajarkan</label><textarea class="inp" id="j_topic" rows="2">' + esc(j.topic || '') + '</textarea><div class="grid2"><div><label>Refleksi pembelajaran</label><textarea class="inp" id="j_ref" rows="2">' + esc(j.reflection || '') + '</textarea></div><div><label>Catatan kejadian kelas</label><textarea class="inp" id="j_inc" rows="2">' + esc(j.incident_note || '') + '</textarea></div></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><b>Presensi Siswa</b><div><span id="jcount" class="hint"></span> <button class="btn sm" id="jall" type="button">Semua Hadir</button></div></div><div id="jatt">' + attTable(students) + '</div>';
      var m = modal({
        title: id ? 'Ubah Jurnal' : 'Jurnal Baru', body: body, wide: 1, onOpen: function (mm) {
          countAtt(mm.el);
          var dateEl = $('#j_date', mm.el), dow0 = function (v) { var d = new Date(v + 'T00:00:00'); return isNaN(d) ? -1 : d.getDay(); };
          dateEl.insertAdjacentHTML('afterend', '<div id="j_hol" class="hint" style="color:#b45309;margin:4px 0 0"></div>');
          var chk = function () { var v = dateEl.value, el = $('#j_hol', mm.el); calLoad().then(function (l) { var h = calHolidayOf(calExpand(l), v); el.innerHTML = h ? '<i class="fa-solid fa-triangle-exclamation"></i> ' + esc(h.title) + ' (' + esc(CAL_TYPES[h.type][0]) + ') — tanggal libur.' : (dow0(v) === 0 ? '<i class="fa-solid fa-triangle-exclamation"></i> Tanggal ini hari Minggu.' : ''); }).catch(function () {}); };
          dateEl.onchange = chk; chk();
          $('#j_class', mm.el).onchange = function () { if (!this.value) return; api('journalGet', { class_id: this.value }).then(function (x) { $('#jatt', mm.el).innerHTML = attTable(x.students); countAtt(mm.el); }); };
          mm.el.addEventListener('click', function (ev) {
            var b = ev.target.closest('.ab'); if (b) { $$('.ab', b.parentNode).forEach(function (x) { x.classList.toggle('on', x === b); }); countAtt(mm.el); }
            if (ev.target.closest('#jall')) { $$('.ab-H', mm.el).forEach(function (x) { x.click(); }); }
          });
        },
        onOk: function (mm) {
          var att = $$('#jatt tr[data-sid]', mm.el).map(function (tr) { var on = $('.ab.on', tr); return { student_id: tr.dataset.sid, status: on ? on.textContent : 'H', note: $('input', tr).value.trim() }; });
          var jj = { id: id, date: $('#j_date').value, lesson_hour: $('#j_hour').value.trim(), class_id: $('#j_class').value, subject_id: $('#j_subj').value, topic: $('#j_topic').value.trim(), reflection: $('#j_ref').value.trim(), incident_note: $('#j_inc').value.trim(), photo_url: $('#j_photo').value.trim() };
          return api('journalSave', { journal: jj, attendances: att }).then(function () { toast('Jurnal tersimpan.', 'ok'); return load(); });
        }
      });
    });
  }
  function attTable(students) {
    if (!students.length) return '<div class="empty">Pilih kelas untuk memuat daftar siswa.</div>';
    return '<div class="tw" style="max-height:320px;overflow:auto"><table class="tb"><tbody>' + students.map(function (s, i) {
      return '<tr data-sid="' + s.id + '"><td style="width:30px">' + (i + 1) + '</td><td>' + esc(s.name) + '</td><td style="white-space:nowrap">' + ['H', 'S', 'I', 'A'].map(function (k) { return '<button type="button" class="ab ab-' + k + (s.status === k ? ' on' : '') + '">' + k + '</button>'; }).join('') + '</td><td><input class="inp sm" placeholder="Keterangan" value="' + esc(s.note || '') + '"></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function countAtt(el) { var c = { H: 0, S: 0, I: 0, A: 0 }; $$('.ab.on', el).forEach(function (b) { c[b.textContent]++; }); var t = $('#jcount', el); if (t) t.textContent = 'H ' + c.H + ' • S ' + c.S + ' • I ' + c.I + ' • A ' + c.A; }
  $('#jadd').onclick = function () { editor(null, $('#jc').value); };
  $('#jprint').onclick = function () { journalPrintModal($('#jc').value, $('#js').value); };
  ['jm', 'jc', 'js'].forEach(function (i) { $('#' + i).onchange = load; });
  c.onclick = function (ev) { var e = ev.target.closest('[data-e]'), d = ev.target.closest('[data-d]'); if (e) editor(e.dataset.e); if (d) confirmBox('Hapus jurnal beserta presensinya?', function () { return api('journalDelete', { id: d.dataset.d }).then(load); }, 'Hapus'); };
  return load();
};
/* ====================================================================
   GENERATOR PERANGKAT AJAR — ATP (AI) → Prota → Promes → Modul Ajar (AI)
   Prota & Promes dihitung dari Kalender Akademik (hari efektif & libur)
   ==================================================================== */
function mondayOnOrAfter(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + ((8 - x.getDay()) % 7)); return x; }
function saturdayOnOrBefore(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 1) % 7)); return x; }
function apDefaults() {
  var Y = academicStartYear(), saved = {}; try { saved = JSON.parse(LS.getItem('se_ap') || '{}'); } catch (e) {}
  var d = { subject_id: '', grade_level: 7, framework: 'PM', jp_per_week: 4, reserve: 8, cp: '', materi: '', extra: '', tp_count: 12,
    ganjil: { start: ymd(mondayOnOrAfter(new Date(Y, 6, 13))), end: ymd(saturdayOnOrBefore(new Date(Y, 11, 19))) }, genap: { start: ymd(mondayOnOrAfter(new Date(Y + 1, 0, 4))), end: ymd(saturdayOnOrBefore(new Date(Y + 1, 5, 19))) } };
  return Object.assign(d, saved.ay === Y ? saved : {});
}
function fwLabel(f) { return f === 'KM' ? 'Kurikulum Merdeka' : 'Pembelajaran Mendalam'; }
function ulist(a, ord) { a = (a || []).filter(function (x) { return String(x).trim(); }); return a.length ? '<' + (ord ? 'ol' : 'ul') + ' style="margin:2px 0 2px 18px;padding:0">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</' + (ord ? 'ol' : 'ul') + '>' : '<span style="color:#94a3b8">-</span>'; }
function apSign() {
  var sch = S.boot.school || {};
  return '' + sigBlock({ rightLabel: 'Guru Mata Pelajaran', name: (S.boot.name || ''), nip: (S.boot.nip || '') }) + '';
}
function apIdent(P, title, extra) {
  var sch = S.boot.school || {};
  return kop(sch) + '<div style="text-align:center;font-weight:800;font-size:14px">' + esc(title) + '</div><div style="text-align:center;font-size:12px;margin-bottom:8px">' + esc(subjName(P.subject_id)) + ' — Kelas ' + P.grade_level + ' (Fase D) — Tahun Ajaran ' + esc(sch.academic_year || '-') + '</div>' +
    '<table style="border:0;font-size:12px;margin-bottom:6px;width:auto"><tr><td style="border:0;padding:1px 8px 1px 0">Satuan Pendidikan</td><td style="border:0">: ' + esc(sch.school_name || '') + '</td></tr><tr><td style="border:0;padding:1px 8px 1px 0">Penyusun</td><td style="border:0">: ' + esc(S.boot.name) + (S.boot.nip ? ' (NIP. ' + esc(S.boot.nip) + ')' : '') + '</td></tr><tr><td style="border:0;padding:1px 8px 1px 0">Kerangka</td><td style="border:0">: ' + fwLabel(P.framework) + '</td></tr>' + (extra || '') + '</table>';
}
function atpTableHtml(P, rows, plan) {
  var tot = rows.reduce(function (a, r) { return a + (Number(r.jp) || 0); }, 0), semOf = {}; if (plan) plan.rows.forEach(function (r) { semOf[r.kode] = r.semester; });
  return '<table class="dt"><thead><tr><th>No</th><th>Kode</th><th>Lingkup Materi</th><th>Tujuan Pembelajaran</th><th>Materi Pokok</th><th>Dimensi ' + (P.framework === 'KM' ? 'Profil Pelajar Pancasila' : 'Profil Lulusan') + '</th><th>Asesmen</th><th>JP</th><th>Smt</th></tr></thead><tbody>' +
    rows.map(function (r, i) { return '<tr><td style="text-align:center">' + (i + 1) + '</td><td style="white-space:nowrap">' + esc(r.kode) + '</td><td>' + esc(r.lingkup) + '</td><td>' + esc(r.tp) + '</td><td>' + esc(r.materi) + '</td><td>' + esc((r.dpl || []).join(', ')) + '</td><td>' + esc(r.asesmen) + '</td><td style="text-align:center">' + (r.jp || '') + '</td><td style="text-align:center">' + esc((r.semester || semOf[r.kode] || '').slice(0, 1)) + '</td></tr>'; }).join('') +
    '</tbody><tfoot><tr><td colspan="7" style="text-align:right;font-weight:700">Jumlah alokasi waktu</td><td style="text-align:center;font-weight:700">' + tot + '</td><td></td></tr></tfoot></table>';
}
function protaHtml(P, plan) {
  return ['ganjil', 'genap'].map(function (k) {
    var s = plan[k], sem = k === 'ganjil' ? 'Ganjil' : 'Genap', list = plan.rows.filter(function (r) { return r.semester === sem; });
    return '<h4 style="margin:12px 0 4px">Semester ' + sem + ' <span style="font-weight:400;font-size:11px">(' + fmtDate(s.start) + ' – ' + fmtDate(s.end) + ', ' + s.weeks_count + ' pekan; kapasitas ' + s.capacity + ' JP, cadangan ' + plan.reserve + ' JP)</span></h4><table class="dt"><thead><tr><th>No</th><th>Lingkup Materi</th><th>Kode</th><th>Tujuan Pembelajaran</th><th>Materi Pokok</th><th>Alokasi (JP)</th></tr></thead><tbody>' +
      (list.length ? list.map(function (r, i) { return '<tr><td style="text-align:center">' + (i + 1) + '</td><td>' + esc(r.lingkup) + '</td><td style="white-space:nowrap">' + esc(r.kode) + '</td><td>' + esc(r.tp) + '</td><td>' + esc(r.materi) + '</td><td style="text-align:center">' + r.jp + '</td></tr>'; }).join('') : '<tr><td colspan="6" style="text-align:center">Tidak ada TP pada semester ini</td></tr>') +
      '</tbody><tfoot><tr><td colspan="5" style="text-align:right;font-weight:700">Jumlah JP semester ' + sem + '</td><td style="text-align:center;font-weight:700">' + s.total_jp + '</td></tr><tr><td colspan="5" style="text-align:right">Cadangan (penilaian, remedial, kegiatan sekolah)</td><td style="text-align:center">' + plan.reserve + '</td></tr></tfoot></table>';
  }).join('');
}
function promesHtml(P, plan) {
  return ['ganjil', 'genap'].map(function (k) {
    var s = plan[k], sem = k === 'ganjil' ? 'Ganjil' : 'Genap', list = plan.rows.filter(function (r) { return r.semester === sem; }), cols = [], head1 = '', head2 = '';
    s.months.forEach(function (m) { var yr = Number(m.key.slice(0, 4)), mo = Number(m.key.slice(5, 7)) - 1; head1 += '<th colspan="' + m.weeks.length + '">' + BLN[mo] + ' ' + yr + '</th>'; m.weeks.forEach(function (w, i) { head2 += '<th class="' + (w.cap === 0 ? 'wl' : '') + '">' + (i + 1) + '</th>'; cols.push(w); }); });
    var body = list.map(function (r, i) { return '<tr><td style="text-align:center">' + (i + 1) + '</td><td style="white-space:nowrap">' + esc(r.kode) + '</td><td>' + esc(r.tp) + '</td><td style="text-align:center">' + r.jp + '</td>' + cols.map(function (w) { var it = w.items.filter(function (x) { return x.kode === r.kode; }).reduce(function (a, x) { return a + x.jp; }, 0); return '<td class="' + (w.cap === 0 ? 'wl' : (it ? 'wf' : '')) + '" style="text-align:center">' + (it || '') + '</td>'; }).join('') + '</tr>'; }).join('');
    return '<h4 style="margin:12px 0 4px">Program Semester ' + sem + ' <span style="font-weight:400;font-size:11px">(' + fmtDate(s.start) + ' – ' + fmtDate(s.end) + ')</span></h4><table class="dt dp"><thead><tr><th rowspan="2">No</th><th rowspan="2">Kode</th><th rowspan="2">Tujuan Pembelajaran</th><th rowspan="2">JP</th>' + head1 + '</tr><tr>' + head2 + '</tr></thead><tbody>' + (body || '<tr><td colspan="' + (4 + cols.length) + '" style="text-align:center">Tidak ada TP</td></tr>') +
      '<tr><td colspan="4" style="text-align:right;font-weight:700">JP tersedia per pekan</td>' + cols.map(function (w) { return '<td class="' + (w.cap === 0 ? 'wl' : '') + '" style="text-align:center">' + (w.cap === 0 ? 'L' : w.cap) + '</td>'; }).join('') + '</tr></tbody></table><div style="font-size:10px;margin-top:3px">Angka = JP pada pekan tersebut; <b>L</b> = pekan tanpa hari efektif (libur). Kapasitas pekan dihitung dari hari efektif Kalender Akademik. Cadangan ' + plan.reserve + ' JP/semester untuk penilaian & remedial.</div>';
  }).join('');
}
function modulHtml(m, P) {
  var kg = m.kegiatan || {}, rows = [['Pendahuluan', kg.pendahuluan]].concat((kg.inti || []).map(function (s) { return [s.tahap, s]; })).concat([['Penutup', kg.penutup]]);
  var sec = function (t, h) { return '<h4 style="margin:12px 0 3px;border-bottom:1.5px solid #4f46e5;padding-bottom:2px">' + t + '</h4>' + h; }, kv = function (k, v) { return '<tr><td style="width:30%;font-weight:600">' + k + '</td><td>' + v + '</td></tr>'; };
  return sec('A. INFORMASI UMUM', '<table class="dt"><tbody>' + kv('Tujuan Pembelajaran (TP)', esc((m.meta || {}).tp || '')) + kv('Materi Pokok', esc((m.meta || {}).materi || '-')) + kv('Alokasi Waktu', ((m.meta || {}).jp || '-') + ' JP (' + ((m.meta || {}).pertemuan || '-') + ' pertemuan)') + kv('Kompetensi Awal', esc(m.kompetensi_awal)) + kv('Dimensi ' + (P.framework === 'KM' ? 'Profil Pelajar Pancasila' : 'Profil Lulusan'), ulist(m.dpl)) + kv('Sarana dan Prasarana', ulist(m.sarana)) + kv('Target Peserta Didik', esc(m.target_peserta)) + kv('Model / Strategi Pembelajaran', esc(m.model)) + '</tbody></table>') +
    sec('B. KOMPONEN INTI', '<table class="dt"><tbody>' + kv('Tujuan Pembelajaran', ulist(m.tujuan, 1)) + kv('Pemahaman Bermakna', ulist(m.pemahaman_bermakna)) + kv('Pertanyaan Pemantik', ulist(m.pertanyaan_pemantik)) + '</tbody></table>') +
    sec('C. KEGIATAN PEMBELAJARAN', '<table class="dt"><thead><tr><th style="width:18%">Tahap</th><th style="width:9%">Waktu</th><th>Langkah Kegiatan</th></tr></thead><tbody>' + rows.map(function (r) { var o = r[1] || {}; return '<tr><td style="font-weight:600">' + esc(r[0]) + '</td><td style="text-align:center">' + (o.menit || '') + ' menit</td><td>' + ulist(o.langkah, 1) + '</td></tr>'; }).join('') + '</tbody></table>') +
    sec('D. ASESMEN', '<table class="dt"><tbody>' + kv('Diagnostik', ulist((m.asesmen || {}).diagnostik)) + kv('Formatif', ulist((m.asesmen || {}).formatif)) + kv('Sumatif', ulist((m.asesmen || {}).sumatif)) + '</tbody></table>') +
    sec('E. PENGAYAAN, REMEDIAL, DAN REFLEKSI', '<table class="dt"><tbody>' + kv('Pengayaan', ulist(m.pengayaan)) + kv('Remedial', ulist(m.remedial)) + kv('Refleksi Guru', ulist(m.refleksi_guru)) + kv('Refleksi Peserta Didik', ulist(m.refleksi_siswa)) + '</tbody></table>') +
    sec('LAMPIRAN', '<b>LKPD: ' + esc((m.lkpd || {}).judul || '') + '</b><div>' + esc((m.lkpd || {}).petunjuk || '') + '</div>' + ulist((m.lkpd || {}).tugas, 1) + '<p style="margin:8px 0 2px"><b>Bahan Bacaan</b></p><div style="white-space:pre-wrap">' + esc(m.bahan_bacaan || '') + '</div>' + ((m.glosarium || []).length ? '<p style="margin:8px 0 2px"><b>Glosarium</b></p><table class="dt"><tbody>' + m.glosarium.map(function (g) { return '<tr><td style="width:30%;font-weight:600">' + esc(g.istilah) + '</td><td>' + esc(g.arti) + '</td></tr>'; }).join('') + '</tbody></table>' : '') + '<p style="margin:8px 0 2px"><b>Daftar Pustaka</b></p>' + ulist(m.pustaka, 1));
}
var MODUL_F = [['kompetensi_awal', 'Kompetensi awal', 'text'], ['dpl', 'Dimensi (satu per baris)', 'lines'], ['sarana', 'Sarana & prasarana', 'lines'], ['target_peserta', 'Target peserta didik', 'text'], ['model', 'Model / strategi pembelajaran', 'text'], ['tujuan', 'Tujuan pembelajaran', 'lines'], ['pemahaman_bermakna', 'Pemahaman bermakna', 'lines'], ['pertanyaan_pemantik', 'Pertanyaan pemantik', 'lines'], ['kegiatan.pendahuluan.langkah', 'Pendahuluan — langkah', 'lines'], ['kegiatan.penutup.langkah', 'Penutup — langkah', 'lines'], ['asesmen.diagnostik', 'Asesmen diagnostik', 'lines'], ['asesmen.formatif', 'Asesmen formatif', 'lines'], ['asesmen.sumatif', 'Asesmen sumatif', 'lines'], ['pengayaan', 'Pengayaan', 'lines'], ['remedial', 'Remedial', 'lines'], ['refleksi_guru', 'Refleksi guru', 'lines'], ['refleksi_siswa', 'Refleksi peserta didik', 'lines'], ['lkpd.judul', 'Judul LKPD', 'text'], ['lkpd.petunjuk', 'Petunjuk LKPD', 'text'], ['lkpd.tugas', 'Tugas LKPD', 'lines'], ['bahan_bacaan', 'Bahan bacaan', 'area'], ['pustaka', 'Daftar pustaka', 'lines']];
function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
function setPath(o, p, v) { var ks = p.split('.'), last = ks.pop(), t = ks.reduce(function (a, k) { return (a[k] = a[k] || {}); }, o); t[last] = v; }
function editModulModal(m, done) {
  var inti = m.kegiatan.inti || [];
  modal({
    title: 'Ubah Modul Ajar', wide: 1, okText: 'Terapkan',
    body: '<div class="hint" style="margin-top:10px">Satu butir per baris pada kolom bertanda (baris).</div>' + MODUL_F.map(function (f, i) { var v = getPath(m, f[0]); return '<label>' + f[1] + (f[2] === 'lines' ? ' (baris)' : '') + '</label>' + (f[2] === 'text' ? '<input class="inp" data-mf="' + i + '" value="' + esc(v || '') + '">' : '<textarea class="inp" data-mf="' + i + '" rows="' + (f[2] === 'area' ? 5 : 3) + '">' + esc(f[2] === 'lines' ? (v || []).join('\n') : (v || '')) + '</textarea>'); }).join('') +
      '<h4 style="margin:14px 0 4px">Kegiatan Inti</h4>' + inti.map(function (s, i) { return '<div class="card" style="margin-bottom:8px"><div class="grid2"><div><label>Tahap</label><input class="inp" data-it="' + i + '" data-k="tahap" value="' + esc(s.tahap) + '"></div><div><label>Menit</label><input type="number" class="inp" data-it="' + i + '" data-k="menit" value="' + s.menit + '"></div></div><label>Langkah (baris)</label><textarea class="inp" data-it="' + i + '" data-k="langkah" rows="4">' + esc((s.langkah || []).join('\n')) + '</textarea></div>'; }).join('') +
      '<label>Glosarium (baris: istilah | arti)</label><textarea class="inp" id="mf_glos" rows="4">' + esc((m.glosarium || []).map(function (g) { return g.istilah + ' | ' + g.arti; }).join('\n')) + '</textarea>',
    onOk: function (mm) {
      MODUL_F.forEach(function (f, i) { var el = $('[data-mf="' + i + '"]', mm.el), v = el.value; setPath(m, f[0], f[2] === 'lines' ? v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : v.trim()); });
      m.kegiatan.inti = inti.map(function (s, i) { var g = function (k) { return $('[data-it="' + i + '"][data-k="' + k + '"]', mm.el).value; }; return { tahap: g('tahap').trim() || 'Kegiatan Inti', menit: Number(g('menit')) || 30, langkah: g('langkah').split('\n').map(function (x) { return x.trim(); }).filter(Boolean) }; });
      m.glosarium = $('#mf_glos', mm.el).value.split('\n').map(function (l) { var p = l.split('|'); return { istilah: (p[0] || '').trim(), arti: (p.slice(1).join('|') || '').trim() }; }).filter(function (g) { return g.istilah; });
      done();
    }
  });
}


/* ---- Halaman generator ---- */
VIEWS.plans = function () {
  var c = $('#content'), sch = S.boot.school || {}, cur = { tab: 'atp' }, A = null, PLAN = null, MOD = null, MOD_P = null, ATP_P = null, DOCS = [], MODS = [], MODRES = [], JOB = null, DOCID = {};
  var P = apDefaults();
  c.innerHTML = '<div id="ap_root">' + pageHead('Perangkat Ajar', 'Susun ATP dengan AI dari CP, hitung Prota & Promes otomatis dari kalender akademik, lalu buat Modul Ajar per TP. Dokumen tersimpan dapat dibuka kembali dan dicetak.',
    '<button class="btn" id="ap_save" disabled><i class="fa-solid fa-floppy-disk"></i> Simpan ke Dokumen</button><button class="btn" id="ap_pr" disabled><i class="fa-solid fa-print"></i> Cetak / PDF</button>') +
    '<div class="tabs" id="ap_tabs" style="max-width:640px"><button class="on" data-t="atp">1 · ATP</button><button data-t="prota">2 · Prota & Promes</button><button data-t="modul">3 · Modul Ajar</button><button data-t="saved">Dokumen Tersimpan</button></div><div <div id="ap_resume"></div><div class="hint" id="ap_quota" style="margin:6px 0 0"></div><div id="ap_body" style="margin-top:12px"></div></div>';
  function save() {
    try { LS.setItem('se_ap', JSON.stringify(Object.assign({ ay: academicStartYear() }, P))); } catch (e) {}
  }
  function paramsForm() {
    var subs = S.boot.subjects || [];
    return '<div class="card"><h3>Parameter</h3><div class="grid3" style="margin-top:8px"><div><label>Mata pelajaran *</label><select class="inp" id="ap_sub">' + opts(subs, P.subject_id, 'id', 'name', '— pilih —') + '</select></div>' +
      '<div><label>Kelas</label><select class="inp" id="ap_gr">' + [7, 8, 9].map(function (g) { return '<option value="' + g + '"' + (Number(P.grade_level) === g ? ' selected' : '') + '>Kelas ' + g + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Kerangka</label><select class="inp" id="ap_fw"><option value="PM"' + (P.framework !== 'KM' ? ' selected' : '') + '>Pembelajaran Mendalam</option><option value="KM"' + (P.framework === 'KM' ? ' selected' : '') + '>Kurikulum Merdeka</option></select></div></div>' +
      '<label>Capaian Pembelajaran (CP) *</label><textarea class="inp" id="ap_cp" rows="3" placeholder="Tempel CP mapel & fase dari Kemendikdasmen">' + esc(P.cp) + '</textarea>' +
      '<div class="grid3"><div><label>Materi/lingkup wajib (opsional)</label><input class="inp" id="ap_mat" value="' + esc(P.materi) + '"></div><div><label>Jumlah TP (saran)</label><input type="number" class="inp" id="ap_tpn" min="4" max="24" value="' + P.tp_count + '"></div><div><label>Total JP setahun (target)</label><input type="number" class="inp" id="ap_tjp" min="0" value="' + (P.total_jp || '') + '" placeholder="opsional"></div><div><label>Catatan untuk AI (opsional)</label><input class="inp" id="ap_ex" value="' + esc(P.extra) + '"></div></div></div>';
  }
  function bindParams() {
    var upd = function () { P.total_jp = Number($('#ap_tjp').value) || 0; P.subject_id = $('#ap_sub').value; P.grade_level = Number($('#ap_gr').value); P.framework = $('#ap_fw').value; P.cp = $('#ap_cp').value; P.materi = $('#ap_mat').value; P.tp_count = Number($('#ap_tpn').value) || 12; P.extra = $('#ap_ex').value; save(); };
    ['ap_sub', 'ap_gr', 'ap_fw', 'ap_cp', 'ap_mat', 'ap_tpn', 'ap_tjp', 'ap_ex'].forEach(function (i) { var el = $('#' + i); if (el) { el.onchange = upd; el.oninput = upd; } });
  }
  function setDirty() { $('#ap_save').disabled = !(cur.tab === 'atp' ? A : (cur.tab === 'prota' ? PLAN : MOD)); $('#ap_pr').disabled = $('#ap_save').disabled; }

  /* ---------- 1. ATP ---------- */
  function drawATP() {
    var rows = A ? A.rows : [];
    $('#ap_body').innerHTML = paramsForm() + '<div id="ap_cpbox"></div><div class="card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div><h3>Alur Tujuan Pembelajaran (ATP)</h3><div class="hint" id="ap_tot"></div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="ap_auto" title="AI mengisi CP, materi, total JP (dari kalender), dan ATP"><i class="fa-solid fa-wand-magic-sparkles"></i> Isi Otomatis Semua</button><button class="btn btn-g" id="ap_pkg" title="Susun seluruh perangkat: ATP, Prota, Promes, dan modul untuk setiap TP"><i class="fa-solid fa-rocket"></i> Paket Otomatis Lengkap</button><button class="btn btn-p" id="ap_gen"><i class="fa-solid fa-wand-magic-sparkles"></i> ' + (rows.length ? 'Susun Ulang dengan AI' : 'Susun ATP dengan AI') + '</button>' + (rows.length ? '<button class="btn" id="ap_add">+ TP</button>' : '') + '</div></div>' +
      (rows.length ? '<div id="ap_atp" style="margin-top:10px">' + atpEditable(rows) + '</div>' : '<div class="empty" style="padding:20px"><i class="fa-solid fa-diagram-project"></i>Isi CP lalu klik “Susun ATP dengan AI”. Anda dapat mengedit setiap TP sebelum membuat Prota.</div>') + '</div>';
    bindParams(); refreshCpPanel(); $('#ap_gen').onclick = genATP; $('#ap_auto').onclick = function () { onSubjectPick(true); }; $('#ap_pkg').onclick = function () { runPaket(); }; (function () { var sub = $('#ap_sub'), prev = sub.onchange; sub.onchange = function (ev) { var before = P.subject_id; if (prev) prev(ev); if ($('#ap_sub').value && $('#ap_sub').value !== before) onSubjectPick(false); refreshCpPanel(); }; })(); if ($('#ap_add')) $('#ap_add').onclick = function () { A.rows.push({ kode: 'TP ' + P.grade_level + '.' + (A.rows.length + 1), lingkup: A.rows.length ? A.rows[A.rows.length - 1].lingkup : '', tp: '', materi: '', dpl: [], jp: 2, asesmen: '', semester: '' }); A.total_jp = sumJp(A.rows); drawATP(); };
    if (A) { $('#ap_tot').innerHTML = 'Total ' + A.total_jp + ' JP' + (A.target ? ' · target ' + A.target + ' JP' + (A.total_jp === A.target ? ' <b style="color:#15803d">✓ tepat</b>' : '') : '') + ' · ' + A.rows.length + ' TP'; bindATP(); }
    setDirty();
  }
  function sumJp(rows) { return rows.reduce(function (a, r) { return a + (Number(r.jp) || 0); }, 0); }
  function atpEditable(rows) {
    return '<div class="tw"><table class="tb"><thead><tr><th>No</th><th>Kode</th><th>Lingkup Materi</th><th>Tujuan Pembelajaran</th><th>Materi Pokok</th><th>Dimensi</th><th>Asesmen</th><th>JP</th><th></th></tr></thead><tbody>' + rows.map(function (r, i) {
      return '<tr data-i="' + i + '"><td>' + (i + 1) + '</td><td><input class="inp sm" data-k="kode" value="' + esc(r.kode) + '" style="width:80px"></td><td><input class="inp sm" data-k="lingkup" value="' + esc(r.lingkup) + '" style="min-width:120px"></td><td><textarea class="inp sm" data-k="tp" rows="2" style="min-width:220px">' + esc(r.tp) + '</textarea></td><td><input class="inp sm" data-k="materi" value="' + esc(r.materi) + '" style="min-width:120px"></td><td><input class="inp sm" data-k="dpl" value="' + esc((r.dpl || []).join('; ')) + '" style="min-width:160px"></td><td><input class="inp sm" data-k="asesmen" value="' + esc(r.asesmen) + '" style="min-width:140px"></td><td><input type="number" class="inp sm" data-k="jp" min="1" value="' + r.jp + '" style="width:64px"></td><td><button class="ico" data-del="' + i + '">×</button></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function bindATP() {
    var box = $('#ap_atp'); if (!box) return;
    box.oninput = function (ev) { var t = ev.target, tr = t.closest('tr'); if (!tr || !t.dataset.k) return; var r = A.rows[Number(tr.dataset.i)], k = t.dataset.k; r[k] = k === 'dpl' ? t.value.split(';').map(function (x) { return x.trim(); }).filter(Boolean) : (k === 'jp' ? Math.max(1, Math.round(Number(t.value) || 1)) : t.value); if (k === 'jp') A.total_jp = sumJp(A.rows), $('#ap_tot').innerHTML = 'Total ' + A.total_jp + ' JP' + (A.target ? ' · target ' + A.target + ' JP' : '') + ' · ' + A.rows.length + ' TP'; setDirty(); };
    box.onclick = function (ev) { var d = ev.target.closest('[data-del]'); if (d) { A.rows.splice(Number(d.dataset.del), 1); A.total_jp = sumJp(A.rows); drawATP(); } };
  }
  /** Dipanggil saat mapel dipilih (fromButton=false) atau tombol Isi Otomatis (fromButton=true). ATP yang sudah ada dikonfirmasi dulu. */
  function onSubjectPick(fromButton) {
    var sub = $('#ap_sub').value; if (!sub) { if (fromButton) toast('Pilih mata pelajaran dahulu.', 'err'); return; }
    if (A && A.rows && A.rows.length) confirmBox('ATP yang sudah ada akan diganti dengan hasil AI. Lanjutkan?', autoFillAll, 'Ganti dengan AI');
    else autoFillAll();
  }
  function autoFillAll() {
    var sub = $('#ap_sub').value; if (!sub) return toast('Pilih mata pelajaran dahulu.', 'err');
    bindParams(); P.subject_id = sub;
    return safe(api('aiAutofill', { subject_id: sub, grade_level: P.grade_level, framework: P.framework }), 'AI mengisi CP dan materi…').then(function (f) {
      if (!f) return;
      P.cp = f.cp; if (f.materi) P.materi = f.materi; P.tp_count = f.tp_count; P.cp_status = f.cp_status; P.cp_source = f.source || ''; save();
      // Total JP = kapasitas bersih kedua semester menurut kalender akademik (bukan tebakan AI).
      return safe(api('planSchedule', { jp_per_week: P.jp_per_week || 4, reserve: P.reserve || 0, ganjil: P.ganjil, genap: P.genap, rows: [] }), 'Menghitung JP dari kalender…').then(function (pl) {
        if (!pl) return;
        P.total_jp = pl.ganjil.net + pl.genap.net; P.tp_count = Math.max(8, Math.min(24, Math.round(P.total_jp / 4))); save(); drawATP();
        toast('CP & materi terisi (perlu diperiksa dengan CP resmi). Total ' + P.total_jp + ' JP dari kalender.', 'ok');
        return genATP();
      });
    });
  }
  /* ---------- PAKET OTOMATIS: CP -> ATP -> Prota & Promes -> modul per TP -> simpan ---------- */
  function runPaket() {
    var sub = $('#ap_sub').value; if (!sub) return toast('Pilih mata pelajaran dahulu.', 'err');
    return api('paketLatest', {}).then(function (lat) { if (lat) { toast('Ada paket yang belum selesai. Lanjutkan atau abaikan dulu di atas halaman.', 'err'); return; } return runPaketBaru(sub); });
  }
  function runPaketBaru(sub) {
    bindParams(); P.subject_id = sub; save();
    var needAtp = !(A && A.rows && A.rows.length);
    return (needAtp ? autoFillAll() : Promise.resolve()).then(function () {
      if (!A || !A.rows || !A.rows.length) throw new Error('ATP belum tersusun.');
      return api('planSchedule', { jp_per_week: P.jp_per_week || 4, reserve: P.reserve || 0, ganjil: P.ganjil, genap: P.genap, rows: A.rows })
        .then(function (r) { PLAN = r; save(); return api('paketStart', { subject_id: sub, grade_level: P.grade_level, rows: A.rows }); })
        .then(function (job) { JOB = job; return modulBatch(A.rows.map(function (_, i) { return i; })); });
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  /** Membuat modul untuk daftar indeks TP (berurutan, progres ditampilkan, bisa dihentikan). */
  function modulBatch(indices) {
    var rows = A.rows, sub = P.subject_id, stop = false;
    var md = modal({ title: 'Paket Otomatis — Modul Ajar', hideOk: 1, cancelText: 'Hentikan', body: '<div class="hint" style="margin-top:12px">Setiap modul dibuat AI lalu diperiksa mutunya. Tutup jendela ini untuk menghentikan; modul yang sudah jadi tetap tersimpan.</div><div class="bar" style="margin-top:10px"><i id="pk_b" style="width:0%"></i></div><div class="hint" id="pk_t"></div>', onClose: function () { stop = true; } });
    var n = indices.length, done = 0;
    function upd(k) { var r = rows[indices[k]]; $('#pk_b', md.el).style.width = Math.round(k / n * 100) + '%'; $('#pk_t', md.el).textContent = 'Modul ' + (k + 1) + ' dari ' + n + ' — ' + (r ? r.kode + ': ' + r.tp.slice(0, 70) : ''); }
    function step(k) {
      if (stop || k >= n) return Promise.resolve();
      upd(k); var i = indices[k], r = rows[i], jp = Math.max(1, Math.round(r.jp)), pt = Math.max(1, Math.ceil(jp / 2));
      return api('aiModul', { subject_id: sub, grade_level: P.grade_level, framework: P.framework, tp: r.tp, materi: r.materi || '', cp: P.cp, jp: jp, pertemuan: pt, extra: P.extra })
        .then(function (m) { m.kode = r.kode; m.asesmen_atp = r.asesmen; MODRES[i] = { ok: true, m: m }; return JOB ? api('paketModulSave', { job_id: JOB.id, index: i, modul: m }).catch(function () {}) : null; })
        .catch(function (e) { MODRES[i] = { ok: false, err: e.message }; return JOB ? api('paketModulSave', { job_id: JOB.id, index: i, error: e.message }).catch(function () {}) : null; })
        .then(function () { done++; return step(k + 1); });
    }
    return step(0).then(function () {
      if (md.el.isConnected) md.close();
      MODS = MODRES.map(function (x) { return x && x.ok ? x.m : null; });
      var semua = A.rows.every(function (_, i) { return MODRES[i] && MODRES[i].ok; });
      var fin = (JOB && semua) ? api('paketFinish', { job_id: JOB.id, status: 'SELESAI' }).then(function () { JOB = null; }) : Promise.resolve();
      if (stop && !semua) toast('Paket dijeda. Modul yang sudah jadi tersimpan dan bisa dilanjutkan dari halaman ini.', 'ok');
      return fin.then(function () { showPaketSummary(A.rows.map(function (_, i) { return i; })); });
    });
  }
  function showPaketSummary(indices) {
    var ok = 0, fail = [], warn = [];
    indices.forEach(function (i) { var x = MODRES[i]; if (!x) return; if (x.ok) { ok++; (x.m.kualitas || []).forEach(function (k) { warn.push(rows_(i) + ': ' + k); }); } else fail.push(i); });
    function rows_(i) { return A.rows[i].kode; }
    modal({
      title: 'Paket Otomatis — Hasil', wide: 1, okText: 'Simpan Semua ke Dokumen', cancelText: 'Tutup',
      body: '<div class="grid3" style="margin-top:12px"><div class="sc"><div><b>' + ok + '</b><span>Modul berhasil</span></div></div><div class="sc"><div><b style="color:' + (fail.length ? '#dc2626' : '#16a34a') + '">' + fail.length + '</b><span>Gagal (bisa diulang)</span></div></div><div class="sc"><div><b>' + warn.length + '</b><span>Catatan mutu</span></div></div></div>' +
        (warn.length ? '<div class="card" style="border-color:#fcd34d;background:#fffbeb;margin-top:12px"><b>Catatan mutu (periksa sebelum dipakai):</b><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6;max-height:160px;overflow:auto">' + warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '') +
        (fail.length ? '<div class="card" style="border-color:#fecaca;background:#fef2f2;margin-top:12px"><b>Gagal:</b><ul style="margin:6px 0 0;padding-left:20px">' + fail.map(function (i) { return '<li>' + esc(rows_(i)) + ' — ' + esc(MODRES[i].err) + '</li>'; }).join('') + '</ul><button class="btn sm" id="pk_retry" type="button" style="margin-top:8px"><i class="fa-solid fa-rotate"></i> Ulangi yang gagal</button></div>' : '') +
        '<div class="hint" style="margin-top:12px">Setiap modul sudah tersimpan otomatis saat selesai dibuat. Simpan Semua hanya menyimpan ATP sebagai dokumen.</div>' +
        '<div style="margin-top:10px"><button class="btn" id="pk_print" type="button"><i class="fa-solid fa-print"></i> Cetak Paket Lengkap</button></div>',
      onOpen: function (mm) {
        var r = $('#pk_retry', mm.el); if (r) r.onclick = function () { mm.close(); modulBatch(fail); };
        $('#pk_print', mm.el).onclick = function () { cetakPaket(); };
      },
      onOk: function () { return savePaket(); }
    });
  }
  function savePaket() {
    var sch = S.boot.school || {}, base = { subject_id: P.subject_id, grade_level: P.grade_level, semester: sch.semester || '', academic_year: sch.academic_year || '' };
    var jobs = [{ doc: Object.assign({ doc_type: 'ATP', title: 'ATP ' + subjName(P.subject_id) + ' Kelas ' + P.grade_level, content: { rows: A.rows, total_jp: A.total_jp, target: A.target, framework: P.framework, cp: P.cp, grade_level: P.grade_level, subject_id: P.subject_id, plan: PLAN } }, base) }];

    var k = 0; busy(true, 'Menyimpan paket…');
    function next() { if (k >= jobs.length) { busy(false); toast(jobs.length + ' dokumen tersimpan.', 'ok'); loadDocs(true); return; } var job = jobs[k++]; return api('docSave', job).then(function (r) { if (job.doc.doc_type === 'ATP') DOCID.ATP = r.id; return next(); }, function (e) { busy(false); throw e; }); }
    return next();
  }
  /** Panel status CP resmi: guru menyimpan draft, admin dapat memverifikasi. */
  function refreshCpPanel() {
    var box = $('#ap_cpbox'); if (!box) return;
    var sub = $('#ap_sub') ? $('#ap_sub').value : '', gr = $('#ap_gr') ? Number($('#ap_gr').value) : P.grade_level;
    if (!sub) { box.innerHTML = ''; return; }
    api('cpGet', { subject_id: sub, grade_level: gr }).then(function (rec) {
      var isA = S.boot.role === 'ADMIN', ver = rec && rec.status === 'DIVERIFIKASI';
      var box2 = $('#ap_cpbox'); if (!box2) return;   // elemen terbaru di halaman (tab bisa sudah digambar ulang)
      box2.innerHTML = '<div class="card" style="margin-top:12px;border-color:' + (ver ? '#86efac' : '#fcd34d') + ';background:' + (ver ? '#f0fdf4' : '#fffbeb') + '"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div><b>Status CP</b> ' + (ver ? badge('DIVERIFIKASI', 'green') : badge(rec ? 'DRAFT' : 'BELUM DIVERIFIKASI', 'amber')) +
        '<div class="hint" style="margin:4px 0 0">' + (ver ? 'Diverifikasi ' + esc(rec.verified_by || '') + ' · sumber: ' + esc(rec.source || '-') : 'CP dari AI atau draft belum dicek dengan dokumen CP resmi Kemendikdasmen. Dokumen yang dicetak akan menampilkan peringatan.') + '</div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + (ver && !isA ? '' : '<input class="inp sm" id="cp_src" placeholder="Sumber, mis. Permendikdasmen 12/2024 lampiran" value="' + esc((rec && rec.source) || '') + '" style="width:260px"><button class="btn sm" id="cp_draft" type="button">Simpan draft</button>') + (isA ? '<button class="btn sm btn-g" id="cp_ver" type="button"><i class="fa-solid fa-circle-check"></i> Simpan & verifikasi</button>' : '') + '</div></div></div>';
      function save(verify) {
        bindParams(); var text = $('#ap_cp').value.trim();
        safe(api('cpSave', { subject_id: sub, grade_level: gr, cp_text: text, source: $('#cp_src') ? $('#cp_src').value : '', verify: verify }), verify ? 'Memverifikasi CP…' : 'Menyimpan draft…').then(function (r) { if (r) { toast(verify ? 'CP diverifikasi.' : 'Draft CP tersimpan.', 'ok'); refreshCpPanel(); } });
      }
      var d = $('#cp_draft'); if (d) d.onclick = function () { save(false); };
      var v = $('#cp_ver'); if (v) v.onclick = function () { save(true); };
    }).catch(function () { box.innerHTML = ''; });
  }
  function cetakPaket() { return api('cpGet', { subject_id: P.subject_id, grade_level: P.grade_level }).catch(function () { return null; }).then(buildPaket); }
  function buildPaket(rec) {
    var sch = S.boot.school || {}, sub = subjName(P.subject_id), h = '';
    var banner = (rec && rec.status === 'DIVERIFIKASI')
      ? '<div style="border:1px solid #16a34a;background:#f0fdf4;padding:5px 10px;font-size:11px;margin-bottom:8px">CP diverifikasi oleh ' + esc(rec.verified_by || '-') + ' · Sumber: ' + esc(rec.source || '-') + '</div>'
      : '<div style="border:2px solid #dc2626;background:#fef2f2;padding:5px 10px;font-size:11px;margin-bottom:8px"><b>CP BELUM DIVERIFIKASI</b> — periksa rumusan CP dengan dokumen CP resmi sebelum digunakan.</div>';
    h += '<div style="height:90mm;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + kop(sch) + banner + '<div style="font-size:26px;font-weight:800;letter-spacing:.06em;margin-top:24px">PERANGKAT PEMBELAJARAN</div><div style="font-size:18px;font-weight:700;margin-top:6px">' + esc(sub) + '</div><div style="font-size:13px;margin-top:4px">Kelas ' + esc(P.grade_level) + ' (Fase D) · Tahun Ajaran ' + esc(sch.academic_year || '') + ' · Semester ' + esc(sch.semester || '') + '</div><div style="margin-top:28px;font-size:12px">Disusun oleh: <b>' + esc(S.boot.name) + '</b>' + (S.boot.nip ? ' (NIP. ' + esc(S.boot.nip) + ')' : '') + '</div><div style="font-size:11px;margin-top:4px">Kerangka: ' + fwLabel(P.framework) + '</div></div>';
    h += '<div style="page-break-before:always"></div><h3 style="margin:0 0 8px">Daftar Isi</h3><ol style="line-height:1.9;font-size:13px"><li>Alur Tujuan Pembelajaran (ATP)</li><li>Program Tahunan (Prota)</li><li>Program Semester (Promes)</li>' + MODS.map(function (m, i) { return m ? '<li>Modul ' + esc(m.kode || 'TP' + (i + 1)) + ' — ' + esc(((m.meta || {}).tp || '').slice(0, 80)) + '</li>' : ''; }).join('') + '</ol>';
    h += '<div style="page-break-before:always"></div>' + apIdent(P, 'ALUR TUJUAN PEMBELAJARAN (ATP)') + atpTableHtml(P, A.rows, PLAN) + '<div style="page-break-before:always"></div>';
    if (PLAN) h += apIdent(P, 'PROGRAM TAHUNAN (PROTA)') + protaHtml(P, PLAN) + '<div style="page-break-before:always"></div>' + apIdent(P, 'PROGRAM SEMESTER (PROMES)') + promesHtml(P, PLAN) + '<div style="page-break-before:always"></div>';
    MODS.forEach(function (m, i) { if (!m) return; h += '<div style="page-break-before:always"></div>' + apIdent(P, 'MODUL AJAR — ' + (m.kode || 'TP' + (i + 1))) + modulHtml(m, P); });
    h += apSign();
    printHtml(h, true, 'Perangkat-' + sub + '-Kelas-' + P.grade_level);
  }
  function genATP() {
    var sub = $('#ap_sub').value; if (!sub) return toast('Pilih mata pelajaran.', 'err'); var cp = $('#ap_cp').value.trim(); if (cp.length < 15) return toast('Isi CP minimal satu kalimat lengkap.', 'err');
    bindParams();
    return safe(api('aiAtp', { subject_id: sub, grade_level: P.grade_level, framework: P.framework, cp: cp, materi: P.materi, extra: P.extra, tp_count: P.tp_count, total_jp: totalTarget() }), 'AI menyusun ATP…').then(function (r) { if (!r) return; A = r; A.target = totalTarget(); ATP_P = { subject_id: sub, grade_level: P.grade_level, framework: P.framework }; save(); toast(r.rows.length + ' TP tersusun.', 'ok'); DOCID.ATP = null; drawATP(); });
  }
  function totalTarget() { return Number(P.total_jp) || 0; }

  /* ---------- 2. Prota & Promes ---------- */
  function drawProta() {
    var g = PLAN, pjp = P.jp_per_week || 4, days = (S.boot.settings || {}).school_days === 5 ? 5 : 6;
    $('#ap_body').innerHTML = (A ? '' : '<div class="card empty" style="margin-bottom:12px"><i class="fa-solid fa-diagram-project"></i>Susun ATP dahulu (tab 1), lalu kembali ke sini untuk menghitung Prota.</div>') +
      '<div class="card"><h3>Parameter Prota & Promes</h3><p class="hint">Tanggal semester diambil dari kalender akademik; pekan libur dan hari libur nasional dikurangkan otomatis.</p><div class="grid3" style="margin-top:8px"><div><label>JP per pekan</label><input type="number" class="inp" id="pr_jpw" min="1" max="40" value="' + pjp + '"></div><div><label>Cadangan JP (penilaian/remedial)</label><input type="number" class="inp" id="pr_res" min="0" value="' + (P.reserve || 0) + '"></div><div><label>Hari sekolah per pekan</label><input class="inp" disabled value="' + days + ' hari"></div></div>' +
      '<div class="grid2" style="margin-top:8px"><div class="card" style="margin:0"><b>Semester Ganjil</b><div class="grid2" style="margin-top:6px"><div><label>Mulai</label><input type="date" class="inp" id="pr_gs" value="' + P.ganjil.start + '"></div><div><label>Selesai</label><input type="date" class="inp" id="pr_ge" value="' + P.ganjil.end + '"></div></div></div><div class="card" style="margin:0"><b>Semester Genap</b><div class="grid2" style="margin-top:6px"><div><label>Mulai</label><input type="date" class="inp" id="pr_ns" value="' + P.genap.start + '"></div><div><label>Selesai</label><input type="date" class="inp" id="pr_ne" value="' + P.genap.end + '"></div></div></div></div>' +
      '<div style="margin-top:10px;display:flex;gap:8px"><button class="btn btn-p" id="pr_go" ' + (A ? '' : 'disabled') + '><i class="fa-solid fa-calculator"></i> Hitung Prota & Promes</button></div></div>' +
      (g ? protaPanel(g) : '');
    var sv = function () { P.jp_per_week = Number($('#pr_jpw').value) || 4; P.reserve = Number($('#pr_res').value) || 0; P.ganjil = { start: $('#pr_gs').value, end: $('#pr_ge').value }; P.genap = { start: $('#pr_ns').value, end: $('#pr_ne').value }; save(); };
    ['pr_jpw', 'pr_res', 'pr_gs', 'pr_ge', 'pr_ns', 'pr_ne'].forEach(function (i) { $('#' + i).onchange = sv; });
    $('#pr_go').onclick = function () { sv(); if (!A) return; computePlan(); };
    if (g) bindProta();
    setDirty();
  }
  function computePlan() {
    var rows = A.rows.map(function (r) { return Object.assign({}, r, { semester: '' }); });
    safe(api('planSchedule', { jp_per_week: P.jp_per_week, reserve: P.reserve, ganjil: P.ganjil, genap: P.genap, rows: rows }), 'Menghitung Prota & Promes…').then(function (r) {
      if (!r) return; PLAN = r; save(); toast('Prota & Promes dihitung.' + (r.warnings.length ? ' Ada ' + r.warnings.length + ' peringatan.' : ''), r.warnings.length ? 'err' : 'ok'); drawProta();
    });
  }
  function protaPanel(g) {
    return '<div class="card" style="margin-top:12px"><h3>Hasil Perhitungan</h3>' + g.warnings.map(function (w) { return '<div class="card" style="border-color:#fcd34d;background:#fffbeb;margin-top:8px"><i class="fa-solid fa-triangle-exclamation"></i> ' + esc(w) + '</div>'; }).join('') +
      '<div class="grid3" style="margin-top:10px">' + ['ganjil', 'genap'].map(function (k) { var s = g[k]; return '<div class="sc"><div><b>' + s.total_jp + ' / ' + s.net + ' JP</b><span>Semester ' + (k === 'ganjil' ? 'Ganjil' : 'Genap') + ' · kapasitas ' + s.capacity + ' · ' + s.weeks_count + ' pekan</span></div></div>'; }).join('') + '</div>' +
      '<h4 style="margin:12px 0 6px">Prota — pembagian JP per semester</h4><div class="tw"><table class="tb"><thead><tr><th>Smt</th><th>No</th><th>Kode</th><th>Tujuan Pembelajaran</th><th class="c">JP</th></tr></thead><tbody>' + g.rows.map(function (r, i) { return '<tr><td>' + esc(r.semester) + '</td><td>' + (i + 1) + '</td><td>' + esc(r.kode) + '</td><td>' + esc(r.tp) + '</td><td class="c"><input type="number" class="inp sm" data-jp="' + i + '" value="' + r.jp + '" min="1" style="width:70px"></td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="hint">Ubah JP lalu klik Hitung Prota & Promes lagi untuk menghitung ulang.</div>' +
      '<h4 style="margin:14px 0 6px">Promes — jadwal per pekan</h4>' + ['ganjil', 'genap'].map(function (k) { var s = g[k]; return '<div style="margin-bottom:10px"><b>Semester ' + (k === 'ganjil' ? 'Ganjil' : 'Genap') + '</b><div class="tw" style="margin-top:6px"><table class="tb" style="font-size:11px"><thead><tr><th>Bulan</th>' + s.months.reduce(function (a, m) { return a; }, '') + '</tr></thead></table></div>' + promesCompact(s, g) + '</div>'; }).join('') +
      '</div>';
  }
  function promesCompact(s, g) {
    return '<div class="tw"><table class="tb" style="font-size:11px"><thead><tr><th>Bulan</th><th>Pekan</th><th>Kode · JP per pekan</th></tr></thead><tbody>' + s.months.map(function (m) {
      return '<tr><td style="white-space:nowrap">' + BLN[Number(m.key.slice(5, 7)) - 1] + ' ' + m.key.slice(0, 4) + '</td><td>' + m.weeks.map(function (w, i) { return '<span class="badge ' + (w.cap === 0 ? 'b-red' : 'b-gray') + '" title="' + esc(w.items.map(function (x) { return x.kode + ' ' + x.jp + ' JP'; }).join(', ') || '-') + '">' + (i + 1) + (w.cap === 0 ? ' L' : '') + '</span> '; }).join('') + '</td><td>' + m.weeks.map(function (w) { return w.items.map(function (x) { return esc(x.kode.replace('TP ', '')) + ':' + x.jp; }).join(' '); }).filter(Boolean).join(' | ') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function bindProta() {
    $$('[data-jp]').forEach(function (i) { i.onchange = function () { PLAN.rows[Number(i.dataset.jp)].jp = Math.max(1, Math.round(Number(i.value) || 1)); A.rows.forEach(function (r) { var p = PLAN.rows.filter(function (x) { return x.kode === r.kode; })[0]; if (p) r.jp = p.jp; }); setDirty(); toast('JP diubah. Klik “Hitung Prota & Promes” untuk memperbarui Promes.', 'ok'); }; });
  }

  /* ---------- 3. Modul Ajar ---------- */
  function drawModul() {
    var tps = A ? A.rows : [];
    $('#ap_body').innerHTML = (A ? '' : '<div class="card empty" style="margin-bottom:12px"><i class="fa-solid fa-diagram-project"></i>Susun ATP dahulu (tab 1).</div>') +
      '<div class="card"><h3>Modul Ajar per Tujuan Pembelajaran</h3><div class="grid3" style="margin-top:8px"><div style="grid-column:span 2"><label>Tujuan pembelajaran (dari ATP)</label><select class="inp" id="mo_tp">' + tps.map(function (r, i) { return '<option value="' + i + '">' + esc(r.kode) + ' — ' + esc(r.tp.slice(0, 80)) + '</option>'; }).join('') + '</select></div><div><label>Alokasi (JP)</label><input type="number" class="inp" id="mo_jp" min="1" max="20" value="4"></div></div>' +
      '<div class="grid3" style="margin-top:8px"><div><label>Pertemuan</label><input type="number" class="inp" id="mo_pt" min="1" max="8" value="2"></div><div><label>Materi pokok</label><input class="inp" id="mo_mat" value=""></div><div><label>Catatan (opsional)</label><input class="inp" id="mo_ex" value=""></div></div>' +
      '<div style="margin-top:10px"><button class="btn btn-p" id="mo_go" ' + (tps.length ? '' : 'disabled') + '><i class="fa-solid fa-wand-magic-sparkles"></i> Buat Modul Ajar dengan AI</button></div></div>' + (MOD ? '<div style="margin-top:12px">' + modulPreview(MOD) + '</div>' : '');
    if ($('#mo_tp') && tps.length) { $('#mo_tp').onchange = function () { var r = tps[Number(this.value)]; $('#mo_jp').value = r.jp; }; $('#mo_tp').onchange(); }
    $('#mo_go') && ($('#mo_go').onclick = genModul);
    if (MOD) bindModul();
    setDirty();
  }
  function genModul() {
    var i = Number($('#mo_tp').value), r = A.rows[i]; if (!r) return toast('Pilih TP.', 'err');
    var jp = Math.max(1, Number($('#mo_jp').value) || 4), pt = Math.max(1, Number($('#mo_pt').value) || Math.ceil(jp / 2));
    safe(api('aiModul', { subject_id: ATP_P ? ATP_P.subject_id : (P.subject_id || ''), grade_level: P.grade_level, framework: P.framework, tp: r.tp, materi: $('#mo_mat').value || r.materi, cp: P.cp, jp: jp, pertemuan: pt, extra: $('#mo_ex').value }), 'AI menyusun Modul Ajar…').then(function (m) {
      if (!m) return; MOD = m; MOD.kode = r.kode; MOD.asesmen_atp = r.asesmen; DOCID.MODUL_AJAR = null; drawModul();
      toast('Modul Ajar dibuat. Periksa dan edit sebelum disimpan.', 'ok');
    });
  }
  function modulPreview(m) {
    return '<div class="card" id="mo_card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><h3>Pratinjau Modul Ajar</h3><div style="display:flex;gap:8px"><button class="btn sm" id="mo_ed"><i class="fa-solid fa-pen"></i> Edit isi</button><button class="btn sm" id="mo_rg"><i class="fa-solid fa-rotate"></i> Buat ulang</button></div></div>' +
      '<div class="hint">' + esc(m.kode || '') + ' · ' + m.meta.jp + ' JP · ' + m.meta.pertemuan + ' pertemuan</div><div style="margin-top:10px;line-height:1.6;font-size:13px">' + modulCardHtml(m) + '</div></div>';
  }
  function modulCardHtml(m) { return modulHtml(m, { framework: (m.meta || {}).framework || P.framework }); }
  function bindModul() {
    $('#mo_ed').onclick = function () { editModulModal(MOD, function () { drawModul(); toast('Isi modul diperbarui.', 'ok'); }); };
    $('#mo_rg').onclick = function () { confirmBox('Buat ulang modul ini? Isi yang sudah diedit akan diganti.', genModul, 'Buat ulang'); };
  }

  /* ---------- Simpan & cetak ---------- */
  function docContentFor() {
    if (cur.tab === 'atp') return { type: 'ATP', title: 'ATP ' + subjName(P.subject_id) + ' Kelas ' + P.grade_level, content: { rows: A.rows, total_jp: A.total_jp, target: A.target, framework: P.framework, cp: P.cp, grade_level: P.grade_level, subject_id: P.subject_id } };
    if (cur.tab === 'prota') return { type: 'ATP', title: 'Prota & Promes ' + subjName(P.subject_id) + ' Kelas ' + P.grade_level, content: { plan: PLAN, rows: A.rows, framework: P.framework, grade_level: P.grade_level, subject_id: P.subject_id } };
    return { type: 'MODUL_AJAR', title: 'Modul ' + ((MOD.meta || {}).tp || '').slice(0, 60), content: MOD };
  }
  function saveDoc() {
    var d = docContentFor(), payload = { doc: { doc_type: d.type === 'MODUL_AJAR' ? 'MODUL_AJAR' : 'ATP', title: d.title, subject_id: P.subject_id, grade_level: P.grade_level, semester: '', academic_year: sch.academic_year || '', content: d.content } };
    if (cur.tab === 'prota') payload.doc.doc_type = 'ATP';
    if (DOCID[payload.doc.doc_type]) payload.doc.id = DOCID[payload.doc.doc_type];
    safe(api('docSave', payload), 'Menyimpan…').then(function (r) { if (r) { DOCID[payload.doc.doc_type] = r.id; toast('Dokumen tersimpan.', 'ok'); loadDocs(true); } });
  }
  function printDoc() {
    var h = '', name = '';
    if (cur.tab === 'atp') { h = apIdent(P, 'ANALISIS TUJUAN PEMBELAJARAN (ATP)') + atpTableHtml(P, A.rows, PLAN) + apSign(); name = 'ATP-' + subjName(P.subject_id); }
    else if (cur.tab === 'prota') { h = apIdent(P, 'PROGRAM TAHUNAN (PROTA) & PROGRAM SEMESTER (PROMES)') + protaHtml(P, PLAN) + '<div style="page-break-before:always"></div>' + promesHtml(P, PLAN) + apSign(); name = 'Prota-Promes-' + subjName(P.subject_id); }
    else { h = apIdent(P, 'MODUL AJAR') + modulHtml(MOD, P) + apSign(); name = 'Modul-' + ((MOD.kode || 'TP')); }
    printHtml(h, cur.tab !== 'modul', name);
  }
  c.addEventListener('click', function (ev) { var t = ev.target.closest('#ap_save'), p = ev.target.closest('#ap_pr'); if (t && !t.disabled) saveDoc(); if (p && !p.disabled) printDoc(); });

  /* ---------- Dokumen tersimpan ---------- */
  function loadDocs(force) { return api('docList', {}).then(function (l) { DOCS = l || []; drawSaved(); }); }
  function drawSaved() {
    $('#ap_body').innerHTML = '<div class="card"><h3>Dokumen Tersimpan</h3><p class="hint">Dokumen ATP dan Modul Ajar yang pernah disimpan. Buka untuk melanjutkan mengedit atau mencetak.</p>' + tbl([
      { h: 'Jenis', f: function (d) { return badge(d.doc_type === 'MODUL_AJAR' ? 'Modul Ajar' : 'ATP / Prota', d.doc_type === 'MODUL_AJAR' ? 'purple' : 'indigo'); } },
      { h: 'Judul', f: function (d) { return '<b>' + esc(d.title) + '</b><div class="hint" style="margin:2px 0 0">' + esc(d.subject_name) + ' · kelas ' + esc(d.grade_level) + '</div>'; } },
      { h: 'Diubah', f: function (d) { return fmtDT(d.updated_at); } },
      { h: 'Aksi', f: function (d) { return '<button class="btn sm" data-open="' + d.id + '"><i class="fa-solid fa-folder-open"></i> Buka</button> <button class="btn sm" data-hist="' + d.id + '" data-t="' + esc(d.title) + '"><i class="fa-solid fa-clock-rotate-left"></i> Riwayat</button> <button class="btn sm btn-d" data-rm="' + d.id + '"><i class="fa-solid fa-trash"></i></button>'; } }], DOCS, { empty: 'Belum ada dokumen tersimpan.' }) + '</div>';
    $('#ap_body').onclick = function (ev) {
      var o = ev.target.closest('[data-open]'), r = ev.target.closest('[data-rm]'), hb = ev.target.closest('[data-hist]');
      if (hb) openHistory(hb.dataset.hist, hb.dataset.t);
      if (o) api('docGet', { id: o.dataset.open }).then(function (d) { openDoc(d); }).catch(function (e) { toast(e.message, 'err'); });
      if (r) confirmBox('Hapus dokumen ini?', function () { return api('docDelete', { id: r.dataset.rm }).then(function () { loadDocs(true); }); }, 'Hapus');
    };
    setDirty();
  }
  function openHistory(id, title) {
    api('docVersions', { id: id }).then(function (list) {
      var m = modal({ title: 'Riwayat — ' + title, wide: 1, hideOk: 1, cancelText: 'Tutup', body: '<p class="hint" style="margin-top:12px">Hingga 10 versi lama disimpan otomatis setiap kali dokumen diperbarui. Memulihkan versi tidak menghilangkan keadaan sekarang; keadaan itu ikut diarsipkan.</p>' + tbl([
        { h: 'Disimpan', f: function (v) { return fmtDT(v.saved_at); } }, { h: 'Judul', f: function (v) { return esc(v.title); } },
        { h: '', f: function (v) { return '<button class="btn sm btn-w" data-restore="' + esc(v.id) + '"><i class="fa-solid fa-rotate-left"></i> Pulihkan versi ini</button>'; } }], list, { empty: 'Belum ada versi lama.' }) });
      m.el.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-restore]'); if (!b) return;
        confirmBox('Pulihkan versi ini? Keadaan dokumen sekarang akan diarsipkan dulu.', function () {
          return api('docVersionRestore', { doc_id: id, version_id: b.dataset.restore }).then(function () { m.close(); toast('Versi dipulihkan.', 'ok'); loadDocs(true); });
        }, 'Pulihkan');
      });
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  function openDoc(d) {
    DOCID[d.doc_type] = d.id;
    var ct = d.content_json || {};
    if (d.doc_type === 'MODUL_AJAR') { MOD = ct; cur.tab = 'modul'; }
    else { A = { rows: ct.rows || [], total_jp: ct.total_jp || 0, target: ct.target || 0 }; if (ct.plan) PLAN = ct.plan; if (ct.framework) P.framework = ct.framework; if (ct.grade_level) P.grade_level = ct.grade_level; if (ct.subject_id) P.subject_id = ct.subject_id; if (ct.cp) P.cp = ct.cp; cur.tab = ct.plan ? 'prota' : 'atp'; ATP_P = { subject_id: P.subject_id, grade_level: P.grade_level, framework: P.framework }; }
    setTab(cur.tab);
  }
  function setTab(t) {
    cur.tab = t;
    $$('#ap_tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
    if (t === 'atp') drawATP(); else if (t === 'prota') drawProta(); else if (t === 'modul') drawModul(); else loadDocs(true);
  }
  $('#ap_tabs').onclick = function (ev) { var b = ev.target.closest('button[data-t]'); if (b) setTab(b.dataset.t); };
  function resumeBanner() {
    api('paketLatest', {}).then(function (j) {
      var box = $('#ap_resume'); if (!box) return; if (!j) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="card" style="border-color:#7dd3fc;background:#f0f9ff;margin-bottom:10px"><b><i class="fa-solid fa-rotate"></i> Paket otomatis belum selesai</b> — ' + esc(j.subject_name) + ', kelas ' + esc(j.grade_level) + ': ' + j.done + ' dari ' + j.total + ' modul sudah jadi.<div style="margin-top:8px;display:flex;gap:8px"><button class="btn sm btn-p" id="rs_go">Lanjutkan</button><button class="btn sm" id="rs_skip">Abaikan</button></div></div>';
      $('#rs_go').onclick = function () { resumePaket(j.id); };
      $('#rs_skip').onclick = function () { api('paketFinish', { job_id: j.id, status: 'DIHENTIKAN' }).then(function () { box.innerHTML = ''; toast('Paket sebelumnya diabaikan.', 'ok'); }); };
    }).catch(function () {});
  }
  function resumePaket(id) {
    busy(true, 'Memuat paket…');
    api('paketGet', { job_id: id }).then(function (g) {
      busy(false);
      A = { rows: g.rows, total_jp: g.rows.reduce(function (a, r) { return a + (Number(r.jp) || 0); }, 0), target: 0, kualitas: [] };
      P.subject_id = g.subject_id; P.grade_level = g.grade_level; $('#ap_sub').value = g.subject_id; save();
      JOB = { id: g.id }; MODRES = [];
      Object.keys(g.mods).forEach(function (k) { MODRES[Number(k)] = { ok: true, m: g.mods[k] }; });
      var sisa = g.rows.map(function (_, i) { return i; }).filter(function (i) { return !(MODRES[i] && MODRES[i].ok); });
      $('#ap_resume').innerHTML = ''; setTab('atp');
      api('planSchedule', { jp_per_week: P.jp_per_week || 4, reserve: P.reserve || 0, ganjil: P.ganjil, genap: P.genap, rows: A.rows }).then(function (pl) { PLAN = pl; save(); if (sisa.length) modulBatch(sisa); else toast('Semua modul sudah jadi.', 'ok'); });
    }).catch(function (e) { busy(false); toast(e.message, 'err'); });
  }
  resumeBanner();
  setTab('atp');
  api('aiUsage', {}).then(function (u) { var q = $('#ap_quota'); if (q) q.innerHTML = '<i class="fa-solid fa-gauge-high"></i> Kuota AI hari ini: <b>' + u.mine + '</b> dari ' + u.limit_user + ' panggilan (sekolah: ' + u.all + ' dari ' + u.limit_total + ')'; }).catch(function () {});
  return Promise.resolve();
};

/* ====================================================================
   LAPORAN BULANAN — rekap kegiatan guru per bulan (jurnal, presensi, nilai)
   ==================================================================== */
VIEWS.report = function () {
  var c = $('#content'), R = null, isA = S.boot.role === 'ADMIN', st = { m: monthNow(), c: '', t: '' };
  try { var sv = JSON.parse(LS.getItem('se_rep') || '{}'); if (sv.m) st.m = sv.m; st.c = sv.c || ''; st.t = sv.t || ''; } catch (e) {}
  c.innerHTML = '<div id="rp_root">' + pageHead('Laporan Bulanan', 'Rekap kegiatan mengajar satu bulan: jurnal, kehadiran siswa per kelas dan mapel, nilai yang diperbarui, dan agenda. Siap dicetak dengan kop sekolah.',
    '<button class="btn" id="rp_pr" disabled><i class="fa-solid fa-print"></i> Cetak / PDF</button><button class="btn" id="rp_xl" disabled><i class="fa-solid fa-file-excel"></i> Excel</button>') +
    '<div class="toolbar"><div><label>Bulan</label><input type="month" class="inp" id="rp_m" value="' + st.m + '"></div><div style="min-width:200px"><label>Kelas (opsional)</label><select class="inp" id="rp_c">' + opts(classList(), st.c, 'id', 'name', 'Semua kelas') + '</select></div>' +
    (isA ? '<div style="min-width:220px"><label>Guru</label><select class="inp" id="rp_t">' + opts(S.boot.teachers || [], st.t, 'id', 'name', 'Saya sendiri') + '</select></div>' : '') + '</div><div id="rp_body"></div></div>';
  function save() { LS.setItem('se_rep', JSON.stringify({ m: st.m, c: st.c, t: st.t })); }
  function kv(k, v) { return '<tr><td style="width:34%;color:#64748b">' + k + '</td><td><b>' + v + '</b></td></tr>'; }
  function draw() {
    if (!R) { $('#rp_body').innerHTML = '<div class="card empty"><i class="fa-solid fa-chart-pie"></i>Pilih bulan untuk melihat laporan.</div>'; return; }
    var t = R.totals, att = t.att, tot = att.H + att.S + att.I + att.A, pct = tot ? Math.round(att.H / tot * 1000) / 10 : null;
    $('#rp_body').innerHTML = '<div class="grid4" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:12px">' +
      [['Jurnal mengajar', t.journals], ['Kelas diajar', t.classes], ['Hari mengajar', t.meetings_days], ['Kehadiran siswa', pct === null ? '–' : pct + '%']].map(function (x) { return '<div class="sc"><div><b>' + x[1] + '</b><span>' + x[0] + '</span></div></div>'; }).join('') + '</div>' +
      (t.journals ? '' : '<div class="card empty" style="margin-bottom:12px"><i class="fa-regular fa-folder-open"></i>Tidak ada jurnal pada bulan ini' + (st.c ? ' untuk kelas tersebut' : '') + '.</div>') +
      (R.sessions.length ? '<h3 style="margin:6px 0 8px">A. Rekap Kehadiran per Kelas dan Mapel</h3><div class="tw"><table class="tb"><thead><tr><th>Kelas</th><th>Mapel</th><th class="c">Pertemuan</th><th class="c">H</th><th class="c">S</th><th class="c">I</th><th class="c">A</th><th class="c">% Hadir</th><th>Topik (contoh)</th></tr></thead><tbody>' + R.sessions.map(function (r) { return '<tr><td><b>' + esc(r.class_name) + '</b></td><td>' + esc(r.subject_name) + '</td><td class="c">' + r.sessions + '</td><td class="c">' + r.att.H + '</td><td class="c">' + r.att.S + '</td><td class="c">' + r.att.I + '</td><td class="c">' + r.att.A + '</td><td class="c"><b>' + (r.pct === null ? '–' : r.pct + '%') + '</b></td><td style="font-size:11px;color:#64748b">' + esc(r.topics.slice(0, 2).join(' · ')) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      (R.grades.length ? '<h3 style="margin:16px 0 8px">B. Nilai yang Diperbarui Bulan Ini</h3><div class="tw"><table class="tb"><thead><tr><th>Kelas</th><th>Mapel</th><th class="c">KKM</th><th class="c">Terisi</th><th class="c">Rata-rata</th><th class="c">Tuntas</th></tr></thead><tbody>' + R.grades.map(function (g) { return '<tr><td>' + esc(g.class_name) + '</td><td>' + esc(g.subject_name) + '</td><td class="c">' + g.kkm + '</td><td class="c">' + g.filled + ' / ' + g.total + '</td><td class="c"><b>' + (g.avg === null ? '–' : g.avg) + '</b></td><td class="c">' + g.tuntas + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      (R.exams.length || R.holidays.length ? '<h3 style="margin:16px 0 8px">C. Agenda & Kegiatan</h3><div class="card">' + R.holidays.map(function (h) { return '<div style="padding:4px 0">' + badge('Libur', 'red') + ' ' + esc(h.title) + ' <span class="hint" style="margin:0">' + fmtDate(h.start) + (h.end !== h.start ? ' – ' + fmtDate(h.end) : '') + '</span></div>'; }).join('') + R.exams.map(function (e) { return '<div style="padding:4px 0">' + badge('Ujian', 'indigo') + ' ' + esc(e.title) + ' <span class="hint" style="margin:0">' + esc(e.subject_name) + ' · ' + esc(e.status) + '</span></div>'; }).join('') + '</div>' : '');
    $('#rp_pr').disabled = $('#rp_xl').disabled = !t.journals && !R.grades.length;
  }
  function load() {
    save(); if (!st.m) { R = null; draw(); return Promise.resolve(); }
    return safe(api('monthlyReport', { month: st.m, class_id: st.c, teacher_id: st.t }), 'Menyusun laporan…').then(function (r) { if (r) { R = r; draw(); } });
  }
  $('#rp_m').onchange = function () { st.m = this.value; load(); };
  $('#rp_c').onchange = function () { st.c = this.value; load(); };
  if (isA) $('#rp_t').onchange = function () { st.t = this.value; load(); };
  $('#rp_pr').onclick = function () { if (R) printHtml(reportPrintHtml(R, st), true, 'Laporan-' + st.m); };
  $('#rp_xl').onclick = function () { if (R) exportXls('Laporan-Bulanan-' + st.m, reportPrintHtml(R, st)); };
  return load();
};
function reportPrintHtml(R, st) {
  var sch = R.school || {}, t = R.totals, att = t.att, tot = att.H + att.S + att.I + att.A, pct = tot ? Math.round(att.H / tot * 1000) / 10 : null;
  var mon = BLN[Number(R.month.slice(5, 7)) - 1] + ' ' + R.month.slice(0, 4);
  return kop(sch) + '<div style="text-align:center;font-weight:800;font-size:14px">LAPORAN BULANAN GURU</div><div style="text-align:center;font-size:12px;margin-bottom:8px">Bulan ' + esc(mon) + ' · Tahun Ajaran ' + esc(sch.academic_year || '') + ' · Semester ' + esc(sch.semester || '') + '</div>' +
    '<table style="border:0;font-size:12px;margin-bottom:8px"><tr><td style="border:0;padding:1px 10px 1px 0">Nama Guru</td><td style="border:0">: <b>' + esc(R.teacher.name) + '</b></td></tr><tr><td style="border:0;padding:1px 10px 1px 0">NIP</td><td style="border:0">: ' + esc(R.teacher.nip || '-') + '</td></tr></table>' +
    '<h4 style="margin:6px 0 4px">A. Ringkasan</h4><table class="dt"><tbody><tr><td style="width:40%">Jurnal mengajar</td><td>' + t.journals + ' jurnal, ' + t.meetings_days + ' hari mengajar</td></tr><tr><td>Kelas diajar</td><td>' + t.classes + ' kelas</td></tr><tr><td>Kehadiran siswa</td><td>' + (pct === null ? '–' : pct + '%') + ' (H ' + att.H + ' · S ' + att.S + ' · I ' + att.I + ' · A ' + att.A + ')</td></tr></tbody></table>' +
    (R.sessions.length ? '<h4 style="margin:10px 0 4px">B. Rekap Kehadiran per Kelas dan Mapel</h4><table class="dt"><thead><tr><th>Kelas</th><th>Mapel</th><th>Pertemuan</th><th>H</th><th>S</th><th>I</th><th>A</th><th>% Hadir</th></tr></thead><tbody>' + R.sessions.map(function (r) { return '<tr><td>' + esc(r.class_name) + '</td><td>' + esc(r.subject_name) + '</td><td style="text-align:center">' + r.sessions + '</td><td style="text-align:center">' + r.att.H + '</td><td style="text-align:center">' + r.att.S + '</td><td style="text-align:center">' + r.att.I + '</td><td style="text-align:center">' + r.att.A + '</td><td style="text-align:center">' + (r.pct === null ? '' : r.pct + '%') + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
    (R.grades.length ? '<h4 style="margin:10px 0 4px">C. Nilai yang Diperbarui</h4><table class="dt"><thead><tr><th>Kelas</th><th>Mapel</th><th>KKM</th><th>Terisi</th><th>Rata-rata</th><th>Tuntas</th></tr></thead><tbody>' + R.grades.map(function (g) { return '<tr><td>' + esc(g.class_name) + '</td><td>' + esc(g.subject_name) + '</td><td style="text-align:center">' + g.kkm + '</td><td style="text-align:center">' + g.filled + '/' + g.total + '</td><td style="text-align:center">' + (g.avg === null ? '' : g.avg) + '</td><td style="text-align:center">' + g.tuntas + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
    '' + sigBlock({ rightLabel: 'Guru Mata Pelajaran', name: (S.boot.name || ''), nip: (S.boot.nip || '') }) + '';
}

/* ====================================================================
   6. EDITOR SOAL (dipakai AI Preview & Bank Soal) — 5 tipe soal
   ==================================================================== */
var QTYPES = ['PG_BIASA', 'PG_KOMPLEKS', 'RELEVAN_TIDAK', 'BENAR_SALAH', 'URAIAN'];
var QLABEL = { PG_BIASA: 'Pilihan Ganda', PG_KOMPLEKS: 'PG Kompleks', RELEVAN_TIDAK: 'Relevan / Tidak Relevan', BENAR_SALAH: 'Benar / Salah', URAIAN: 'Uraian' };
var QCOLOR = { PG_BIASA: 'blue', PG_KOMPLEKS: 'purple', RELEVAN_TIDAK: 'amber', BENAR_SALAH: 'green', URAIAN: 'red' };
var QDEF = { PG_BIASA: 1, PG_KOMPLEKS: 2, RELEVAN_TIDAK: 2, BENAR_SALAH: 2, URAIAN: 4 };
var LEVELS = [{ v: 'L3_C4', l: 'HOTS C4 – Menganalisis' }, { v: 'L3_C5', l: 'HOTS C5 – Mengevaluasi' }, { v: 'L3_C6', l: 'HOTS C6 – Mencipta' }, { v: 'TKA', l: 'TKA – Penalaran' }, { v: 'L2', l: 'L2 – Penerapan' }, { v: 'L1', l: 'L1 – Pemahaman' }];
var QE_UID = 0;
function qeOpts(u, q) {
  var t = q.question_type || 'PG_BIASA', o = q.options_json || {}, k = q.answer_key_json || {}, h = '';
  if (t === 'PG_BIASA') {
    ['A', 'B', 'C', 'D'].forEach(function (x) { h += '<div class="orow"><label class="rad"><input type="radio" name="' + u + '-k" value="' + x + '"' + (k.correct === x ? ' checked' : '') + '><b>' + x + '</b></label><input class="inp qe-o" data-k="' + x + '" value="' + esc(o[x] || '') + '" placeholder="Opsi ' + x + '"></div>'; });
    return h + '<div class="hint">Pilih tombol bulat pada opsi yang menjadi kunci jawaban.</div>';
  }
  if (t === 'PG_KOMPLEKS') {
    ['A', 'B', 'C', 'D', 'E'].forEach(function (x) { h += '<div class="orow"><label class="rad"><input type="checkbox" class="qe-c" value="' + x + '"' + ((k.correct || []).indexOf(x) >= 0 ? ' checked' : '') + '><b>' + x + '</b></label><input class="inp qe-o" data-k="' + x + '" value="' + esc(o[x] || '') + '" placeholder="Opsi ' + x + (x === 'E' ? ' (opsional)' : '') + '"></div>'; });
    return h + '<div class="hint">Centang SEMUA opsi yang benar (minimal 2).</div>';
  }
  if (t === 'BENAR_SALAH' || t === 'RELEVAN_TIDAK') {
    var ch = t === 'BENAR_SALAH' ? [['BENAR', 'Benar'], ['SALAH', 'Salah']] : [['RELEVAN', 'Relevan'], ['TIDAK_RELEVAN', 'Tidak Relevan']];
    var st = (o.statements && o.statements.length) ? o.statements : [{ id: 1, text: '' }, { id: 2, text: '' }, { id: 3, text: '' }];
    st.forEach(function (s, i) { h += stRow(ch, s.text, (k.answers || {})[s.id]); });
    return '<div class="qe-sts" data-t="' + t + '">' + h + '</div><button type="button" class="btn sm" data-qe="addst" style="margin-top:8px"><i class="fa-solid fa-plus"></i> Pernyataan</button>';
  }
  return '<label>Jawaban model / kunci</label><textarea class="inp qe-ans" rows="2">' + esc(k.answer || '') + '</textarea><label>Rubrik / pedoman penskoran</label><textarea class="inp qe-rub" rows="3" placeholder="Skor 4: ... Skor 2: ... Skor 0: ...">' + esc(q.scoring_rubric || '') + '</textarea>';
}
function stRow(ch, text, ans) {
  return '<div class="orow st"><span class="n">•</span><input class="inp qe-st" value="' + esc(text || '') + '" placeholder="Pernyataan"><select class="inp qe-sa" style="width:150px">' + ch.map(function (c) { return '<option value="' + c[0] + '"' + (ans === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select><button type="button" class="ico" data-qe="delst">×</button></div>';
}
function qeHtml(q) {
  q = q || {}; var t = q.question_type || 'PG_BIASA', u = 'qe' + (++QE_UID);
  return '<div class="qe" id="' + u + '" data-t="' + t + '" data-u="' + u + '"><div class="grid3"><div><label>Tipe soal</label><select class="inp qe-type">' + QTYPES.map(function (x) { return '<option value="' + x + '"' + (x === t ? ' selected' : '') + '>' + QLABEL[x] + '</option>'; }).join('') + '</select></div>' +
    '<div><label>Level kognitif</label><select class="inp qe-level">' + opts(LEVELS, q.cognitive_level || 'L3_C4') + '</select></div><div><label>Skor maksimal</label><input type="number" min="0.5" step="0.5" class="inp qe-max" value="' + (q.max_score || QDEF[t]) + '"></div></div>' +
    '<label>Pertanyaan</label><textarea class="inp qe-text" rows="3">' + esc(q.question_text || '') + '</textarea><div class="qe-opts">' + qeOpts(u, q) + '</div>' +
    '<label>Pembahasan</label><textarea class="inp qe-exp" rows="2">' + esc(q.explanation_text || '') + '</textarea>' +
    '<details><summary>Metadata kisi-kisi (CP, TP, materi, indikator ABCD)</summary><div class="grid2"><div><label>Capaian Pembelajaran</label><input class="inp qe-cp" value="' + esc(q.cp_text || '') + '"></div><div><label>Tujuan Pembelajaran</label><input class="inp qe-tp" value="' + esc(q.tp_text || '') + '"></div><div><label>Materi pokok</label><input class="inp qe-topic" value="' + esc(q.material_topic || '') + '"></div><div><label>Indikator soal</label><input class="inp qe-ind" value="' + esc(q.question_indicator || '') + '"></div></div></details></div>';
}
function qeRead(r) {
  var t = r.dataset.t, q = { question_type: t, cognitive_level: $('.qe-level', r).value, max_score: Number($('.qe-max', r).value) || QDEF[t], question_text: $('.qe-text', r).value.trim(), explanation_text: $('.qe-exp', r).value.trim(), cp_text: $('.qe-cp', r).value.trim(), tp_text: $('.qe-tp', r).value.trim(), material_topic: $('.qe-topic', r).value.trim(), question_indicator: $('.qe-ind', r).value.trim(), options_json: {}, answer_key_json: {}, scoring_rubric: '' };
  if (t === 'PG_BIASA') { $$('.qe-o', r).forEach(function (i) { q.options_json[i.dataset.k] = i.value.trim(); }); var c = $('input[type=radio]:checked', r); q.answer_key_json = { correct: c ? c.value : '' }; }
  else if (t === 'PG_KOMPLEKS') { $$('.qe-o', r).forEach(function (i) { if (i.value.trim()) q.options_json[i.dataset.k] = i.value.trim(); }); q.answer_key_json = { correct: $$('.qe-c:checked', r).map(function (x) { return x.value; }) }; }
  else if (t === 'BENAR_SALAH' || t === 'RELEVAN_TIDAK') { var sts = [], ans = {}; $$('.st', r).forEach(function (row, i) { sts.push({ id: i + 1, text: $('.qe-st', row).value.trim() }); ans[i + 1] = $('.qe-sa', row).value; }); q.options_json = { statements: sts }; q.answer_key_json = { answers: ans }; }
  else { q.answer_key_json = { answer: $('.qe-ans', r).value.trim() }; q.scoring_rubric = $('.qe-rub', r).value.trim(); }
  return q;
}
document.addEventListener('change', function (ev) {
  var sel = ev.target;
  if (sel.classList && sel.classList.contains('qe-type')) {
    var r = sel.closest('.qe'), old = qeRead(r), nt = sel.value, fam = function (x) { return (x === 'PG_BIASA' || x === 'PG_KOMPLEKS') ? 'pg' : ((x === 'BENAR_SALAH' || x === 'RELEVAN_TIDAK') ? 'st' : 'u'); };
    var nq = { question_type: nt, options_json: fam(old.question_type) === fam(nt) ? old.options_json : {}, answer_key_json: {}, scoring_rubric: old.scoring_rubric };
    r.dataset.t = nt; $('.qe-opts', r).innerHTML = qeOpts(r.dataset.u, nq); $('.qe-max', r).value = QDEF[nt];
  }
});
document.addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-qe]'); if (!b) return;
  var r = b.closest('.qe'), act = b.dataset.qe;
  if (act === 'addst') { var box = $('.qe-sts', r), t = box.dataset.t, ch = t === 'BENAR_SALAH' ? [['BENAR', 'Benar'], ['SALAH', 'Salah']] : [['RELEVAN', 'Relevan'], ['TIDAK_RELEVAN', 'Tidak Relevan']]; if ($$('.st', box).length >= 6) return toast('Maksimal 6 pernyataan.', 'err'); box.insertAdjacentHTML('beforeend', stRow(ch, '', ch[0][0])); }
  if (act === 'delst') { if ($$('.st', r).length <= 2) return toast('Minimal 2 pernyataan.', 'err'); b.closest('.st').remove(); }
  if (act === 'delq') b.closest('.qwrap').remove();
});
function qSummary(q) {
  var o = q.options_json || {}, k = q.answer_key_json || {};
  if (q.question_type === 'PG_BIASA' || q.question_type === 'PG_KOMPLEKS') return Object.keys(o).map(function (x) { var ok = q.question_type === 'PG_BIASA' ? k.correct === x : (k.correct || []).indexOf(x) >= 0; return '<div style="' + (ok ? 'color:#047857;font-weight:600' : '') + '">' + x + '. ' + esc(o[x]) + (ok ? ' ✓' : '') + '</div>'; }).join('');
  if (o.statements) return o.statements.map(function (s) { return '<div>' + s.id + '. ' + esc(s.text) + ' → <b>' + esc((k.answers || {})[s.id]) + '</b></div>'; }).join('');
  return '<div><b>Kunci:</b> ' + esc(k.answer || '-') + '</div>' + (q.scoring_rubric ? '<div class="hint">Rubrik: ' + esc(q.scoring_rubric) + '</div>' : '');
}

/* ====================================================================
   7. AI GENERATOR SOAL (TKA / HOTS)
   ==================================================================== */
VIEWS.aigen = function () {
  var c = $('#content'), draft = [], failed = [];
  var B = S.boot;
  c.innerHTML = pageHead('AI Generator Soal TKA / HOTS', 'Wacana minimal 75/100/150/200 kata, 5 model soal, lengkap dengan kisi-kisi, kunci, dan pembahasan. Hasil dapat diedit sebelum masuk Bank Soal.') +
    (B.hasAI ? '' : '<div class="card" style="border-color:#fcd34d;background:#fffbeb;margin-bottom:12px"><b><i class="fa-solid fa-triangle-exclamation"></i> API Key Gemini belum diatur.</b> Admin dapat mengisinya di menu Pengaturan, atau jalankan <code>setGeminiApiKey()</code> di setup.gs.</div>') +
    '<div class="card"><div class="grid3"><div><label>Mata pelajaran *</label><select class="inp" id="g_sub">' + opts(B.subjects, S.sel.gsub || '', 'id', 'name', '— pilih —') + '</select></div><div><label>Kelas / Fase</label><select class="inp" id="g_grade"><option value="VII (Fase D)">Kelas VII (Fase D)</option><option value="VIII (Fase D)">Kelas VIII (Fase D)</option><option value="IX (Fase D)">Kelas IX (Fase D)</option></select></div><div><label>Level kognitif</label><select class="inp" id="g_lvl">' + opts(LEVELS.slice(0, 4), 'L3_C4') + '</select></div></div>' +
    '<label>Capaian Pembelajaran / Topik *</label><textarea class="inp" id="g_cp" rows="2" placeholder="mis. Peserta didik dapat menganalisis data dan peluang dalam kehidupan sehari-hari"></textarea>' +
    '<div class="grid2"><div><label>Nama paket soal * <span class="hint" style="display:inline">(pengelompok di Bank Soal)</span></label><input class="inp" id="g_set" list="g_setl" placeholder="mis. PH 1 Teks Prosedur Kelas VII"><datalist id="g_setl"></datalist></div><div></div></div><div class="grid2"><div><label>Materi pokok *</label><input class="inp" id="g_topic" placeholder="mis. Statistika: ukuran pemusatan data"></div><div><label>Catatan tambahan untuk AI (opsional)</label><input class="inp" id="g_extra" placeholder="mis. konteks pertanian lokal Mojokerto"></div></div>' +
    '<div class="grid3"><div><label>Panjang wacana (minimal)</label><select class="inp" id="g_min"><option value="75">75 kata</option><option value="100" selected>100 kata</option><option value="150">150 kata</option><option value="200">200 kata</option></select></div><div><label>Mode</label><select class="inp" id="g_mode"><option value="CAMPUR">Campur semua model (otomatis seimbang)</option><option value="MANUAL">Manual per model</option></select></div><div><label>Soal per wacana</label><select class="inp" id="g_per"><option>2</option><option selected>3</option><option>4</option><option>5</option></select></div></div>' +
    '<div id="g_tot" style="margin-top:6px"><label>Jumlah total soal (maks. 60)</label><input type="number" class="inp" id="g_total" min="1" max="60" value="10" style="max-width:200px"></div>' +
    '<div id="g_man" class="hidden"><div class="grid4" style="grid-template-columns:repeat(5,1fr)">' + QTYPES.map(function (t) { return '<div><label>' + QLABEL[t] + '</label><input type="number" class="inp g_cnt" data-t="' + t + '" min="0" value="' + (t === 'PG_BIASA' ? 2 : 1) + '"></div>'; }).join('') + '</div></div>' +
    '<div style="margin-top:14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn btn-p" id="g_go"><i class="fa-solid fa-wand-magic-sparkles"></i> Generate Soal</button><span class="hint" id="g_info"></span></div><div id="g_prog" class="hidden" style="margin-top:12px"><div class="bar"><i id="g_bar" style="width:0%"></i></div><div class="hint" id="g_ptxt"></div></div></div><div id="g_res" style="margin-top:14px"></div>';
  loadSets().then(function () { var dl = $('#g_setl'); if (dl) dl.innerHTML = SETS.filter(function (s) { return s.name; }).map(function (s) { return '<option value="' + esc(s.name) + '">'; }).join(''); }).catch(function () {});
  $('#g_mode').onchange = function () { var m = this.value === 'MANUAL'; $('#g_man').classList.toggle('hidden', !m); $('#g_tot').classList.toggle('hidden', m); };
  function spec(blk) {
    return { subject: subjName($('#g_sub').value), grade: $('#g_grade').value, level: $('#g_lvl').value, cp: $('#g_cp').value.trim(), topic: $('#g_topic').value.trim(), extra: $('#g_extra').value.trim(), min_words: Number($('#g_min').value), types: blk.types };
  }
  function runBlocks(blocks) {
    var done = 0; $('#g_prog').classList.remove('hidden'); $('#g_go').disabled = true; failed = [];
    function step(i) {
      if (i >= blocks.length) { $('#g_go').disabled = false; $('#g_ptxt').textContent = 'Selesai: ' + (blocks.length - failed.length) + ' wacana berhasil' + (failed.length ? ', ' + failed.length + ' gagal.' : '.'); render(); return; }
      $('#g_ptxt').textContent = 'Membuat wacana ' + (i + 1) + ' dari ' + blocks.length + ' (' + blocks[i].types.length + ' soal)… mohon tunggu.';
      $('#g_bar').style.width = Math.round(i / blocks.length * 100) + '%';
      return api('aiBlock', { spec: spec(blocks[i]) }).then(function (r) { draft.push(r); }).catch(function (e) { failed.push(blocks[i]); toast('Blok ' + (i + 1) + ' gagal: ' + e.message, 'err'); }).then(function () { $('#g_bar').style.width = Math.round((i + 1) / blocks.length * 100) + '%'; render(); return step(i + 1); });
    }
    return step(0);
  }
  $('#g_go').onclick = function () {
    if (!$('#g_sub').value) return toast('Pilih mata pelajaran.', 'err');
    if (!$('#g_set').value.trim()) return toast('Isi nama paket soal agar soal terpetakan di Bank Soal.', 'err');
    if (!$('#g_topic').value.trim() || !($('#g_cp').value.trim() || $('#g_topic').value.trim())) return toast('Isi topik/CP dan materi.', 'err');
    S.sel.gsub = $('#g_sub').value;
    var counts = {}; $$('.g_cnt').forEach(function (i) { counts[i.dataset.t] = Number(i.value) || 0; });
    safe(api('aiPlan', { mode: $('#g_mode').value, total: $('#g_total').value, counts: counts, per_stimulus: $('#g_per').value }), 'Menyusun rencana…').then(function (pl) {
      if (!pl) return; $('#g_info').textContent = pl.total + ' soal dalam ' + pl.blocks.length + ' wacana: ' + QTYPES.map(function (t) { return pl.counts[t] ? QLABEL[t] + ' ' + pl.counts[t] : ''; }).filter(Boolean).join(', ');
      runBlocks(pl.blocks);
    });
  };
  function render() {
    var r = $('#g_res'); if (!draft.length && !failed.length) { r.innerHTML = ''; return; }
    var n = 0;
    r.innerHTML = '<div class="card" style="position:sticky;top:-20px;z-index:5;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div><b>Pratinjau & Validasi</b> <span class="hint">Periksa wacana, kunci, dan pembahasan sebelum disimpan.</span></div><div style="display:flex;gap:8px">' + (failed.length ? '<button class="btn btn-w" id="g_retry"><i class="fa-solid fa-rotate"></i> Ulangi ' + failed.length + ' blok gagal</button>' : '') + '<button class="btn" id="g_clear">Buang semua</button><button class="btn btn-g" id="g_save"><i class="fa-solid fa-database"></i> Simpan Semua ke Bank Soal</button></div></div>' +
      draft.map(function (it, i) {
        return '<div class="card item" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center"><h3>Wacana ' + (i + 1) + ' ' + badge(it.stimulus.word_count + ' kata', it.stimulus.word_count >= it.stimulus.min_words ? 'green' : 'amber') + '</h3><button class="btn sm btn-d" data-delitem="' + i + '"><i class="fa-solid fa-trash"></i> Hapus wacana</button></div>' +
          '<label>Judul wacana</label><input class="inp st-title" value="' + esc(it.stimulus.title) + '"><label>Teks wacana</label><textarea class="inp st-text" rows="7">' + esc(it.stimulus.content_text) + '</textarea><div class="hint st-wc">' + it.stimulus.word_count + ' kata (minimal ' + it.stimulus.min_words + ')</div>' +
          it.questions.map(function (q) { n++; return '<div class="qwrap"><div class="qhead"><span>Soal ' + n + ' ' + badge(QLABEL[q.question_type], QCOLOR[q.question_type]) + '</span><button type="button" class="btn sm btn-d" data-qe="delq"><i class="fa-solid fa-xmark"></i></button></div>' + qeHtml(q) + '</div>'; }).join('') + '</div>';
      }).join('');
    $$('.st-text', r).forEach(function (t) { t.oninput = function () { $('.st-wc', t.closest('.item')).textContent = words(t.value) + ' kata'; }; });
    var cl = $('#g_clear'); if (cl) cl.onclick = function () { confirmBox('Buang seluruh hasil generate?', function () { draft = []; failed = []; render(); }); };
    var rt = $('#g_retry'); if (rt) rt.onclick = function () { runBlocks(failed.slice()); };
    $$('[data-delitem]', r).forEach(function (b) { b.onclick = function () { draft = collect(); draft.splice(Number(b.dataset.delitem), 1); render(); }; });
    var sv = $('#g_save'); if (sv) sv.onclick = function () {
      var items = collect(true); if (!items.length) return toast('Tidak ada soal.', 'err');
      if (!$('#g_set').value.trim()) return toast('Isi nama paket soal.', 'err');
      safe(api('bankBatchSave', { subject_id: $('#g_sub').value, set_name: $('#g_set').value.trim(), items: items }), 'Menyimpan ke Bank Soal…').then(function (x) { if (x) { toast(x.saved + ' soal masuk paket “' + $('#g_set').value.trim() + '”.', 'ok'); draft = []; render(); } });
    };
  }
  function collect(forSave) {
    return $$('#g_res .item').map(function (el) {
      var qs = $$('.qe', el).map(qeRead);
      var st = { title: $('.st-title', el).value.trim(), content_text: $('.st-text', el).value.trim(), cognitive_level: qs[0] ? qs[0].cognitive_level : '' };
      return forSave ? { stimulus: st, questions: qs } : { stimulus: { title: st.title, content_text: st.content_text, word_count: words(st.content_text), min_words: Number($('#g_min').value), cognitive_level: st.cognitive_level }, questions: qs };
    });
  }
};

/* ====================================================================
   8. BANK SOAL
   ==================================================================== */
/* ---- Paket Soal (pemetaan Bank Soal) ---- */
var SETS = [];
function loadSets() { return api('setList').then(function (l) { SETS = l || []; return SETS; }); }
function setDatalist(id) { return '<datalist id="' + id + '">' + SETS.filter(function (s) { return s.name; }).map(function (s) { return '<option value="' + esc(s.name) + '">'; }).join('') + '</datalist>'; }

/* ---- Unduh dokumen (Word .docx / PDF) ---- */
var DOC_KINDS = [{ v: 'NASKAH', l: 'Naskah Soal (tanpa kunci) — untuk dicetak / dibagikan' }, { v: 'NASKAH_KUNCI', l: 'Naskah Soal + Kunci & Pembahasan' }, { v: 'KISI', l: 'Kisi-Kisi Penulisan Soal (landscape)' }, { v: 'KARTU', l: 'Kartu Soal Standar' }, { v: 'KUNCI', l: 'Kunci Jawaban & Pedoman Penskoran' }];
function runDocExport(p) {
  busy(true, 'Menyusun dokumen…');
  return api('docExport', p).then(function (r) { dlB64(r.name, r.mime, r.b64); toast('Dokumen diunduh: ' + r.name, 'ok'); }).then(function () { busy(false); }, function (e) { busy(false); throw e; });
}
function docDownloadModal(payload, title) {
  modal({
    title: 'Unduh Dokumen', body: '<p class="hint">Dokumen berkop sekolah (logo kiri-kanan), tersedia dalam Word dan PDF.</p><label>Jenis dokumen</label><select class="inp" id="dk">' + opts(DOC_KINDS, 'NASKAH') + '</select><label>Format</label><select class="inp" id="df"><option value="docx">Word (.docx) — dapat diedit</option><option value="pdf">PDF — siap cetak</option></select>',
    okText: 'Unduh', onOk: function () { return runDocExport(Object.assign({}, payload, { logos: { left: LOGO.split(',')[1], right: LOGO_KAB.split(',')[1] }, kind: $('#dk').value, format: $('#df').value, title: title || 'Asesmen' })); }
  });
}
function bankDownloadModal(ids, preSet) {
  var sets = SETS.map(function (s) { return { v: s.name || '__none', l: (s.name || '(Tanpa paket)') + ' — ' + s.count + ' soal' }; });
  var hasSel = ids.length > 0;
  modal({
    title: 'Unduh Soal / Dokumen Asesmen',
    body: '<label>Yang diunduh</label><div style="display:flex;flex-direction:column;gap:6px"><label style="display:flex;gap:8px;align-items:center;margin:0;font-weight:500"><input type="radio" name="bd_sc" value="sel"' + (hasSel ? ' checked' : ' disabled') + '> Soal yang dicentang (' + ids.length + ')</label><label style="display:flex;gap:8px;align-items:center;margin:0;font-weight:500"><input type="radio" name="bd_sc" value="set"' + (hasSel ? '' : ' checked') + '> Seluruh soal dalam satu paket:</label><select class="inp" id="bd_set">' + opts(sets, preSet || (sets[0] && sets[0].v), 'v', 'l') + '</select></div>' +
      '<label>Jenis dokumen</label><select class="inp" id="dk">' + opts(DOC_KINDS, 'NASKAH') + '</select><label>Format</label><select class="inp" id="df"><option value="docx">Word (.docx) — dapat diedit</option><option value="pdf">PDF — siap cetak</option></select>',
    okText: 'Unduh', onOk: function () {
      var sc = ($('input[name=bd_sc]:checked') || {}).value, set = $('#bd_set').value;
      var p = { logos: { left: LOGO.split(',')[1], right: LOGO_KAB.split(',')[1] }, kind: $('#dk').value, format: $('#df').value };
      if (sc === 'sel') { p.question_ids = ids; p.title = 'Bank Soal'; } else { if (!set) throw new Error('Pilih paket soal.'); p.set_name = set; p.title = set === '__none' ? 'Bank Soal' : set; }
      return runDocExport(p);
    }
  });
}

/* ---- Pratinjau & penyimpanan hasil impor ---- */
function draftHtml(items) {
  var n = 0;
  return items.map(function (it, i) {
    var st = it.stimulus;
    return '<div class="card item" style="margin-top:12px">' + (st ? '<h3>Wacana ' + (i + 1) + ' ' + badge(words(st.content_text) + ' kata', 'blue') + '</h3><label>Judul wacana</label><input class="inp st-title" value="' + esc(st.title) + '"><label>Teks wacana</label><textarea class="inp st-text" rows="6">' + esc(st.content_text) + '</textarea>' : '<h3>Soal tanpa wacana</h3>') +
      it.questions.map(function (q) { n++; return '<div class="qwrap"><div class="qhead"><span>Soal ' + n + ' ' + badge(QLABEL[q.question_type], QCOLOR[q.question_type]) + '</span><button type="button" class="btn sm btn-d" data-qe="delq"><i class="fa-solid fa-xmark"></i></button></div>' + qeHtml(q) + '</div>'; }).join('') + '</div>';
  }).join('');
}
function draftCollect(root) {
  return $$('.item', root).map(function (el) {
    var qs = $$('.qe', el).map(qeRead); if (!qs.length) return null;
    var t = $('.st-title', el), st = t ? { title: t.value.trim() || 'Wacana', content_text: $('.st-text', el).value.trim(), cognitive_level: qs[0].cognitive_level } : null;
    if (st && !st.content_text) st = null;
    return { stimulus: st, questions: qs };
  }).filter(Boolean);
}
function importPreview(res, o) {
  var warn = res.warnings && res.warnings.length ? '<div class="card" style="border-color:#fcd34d;background:#fffbeb;margin-top:12px"><b><i class="fa-solid fa-triangle-exclamation"></i> ' + res.warnings.length + ' catatan — periksa & perbaiki di bawah sebelum menyimpan:</b><ul style="margin:6px 0 0;padding-left:20px;line-height:1.6;max-height:140px;overflow:auto">' + res.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '';
  modal({
    title: 'Pratinjau Impor — ' + res.total + ' soal terbaca', wide: 1, okText: 'Simpan ke Bank Soal',
    body: '<div class="grid2"><div><label>Mata pelajaran *</label><select class="inp" id="ip_sub">' + opts(S.boot.subjects, o.defaultSubject || S.sel.bs || '', 'id', 'name', '— pilih —') + '</select></div><div><label>Nama paket soal * <span class="hint" style="display:inline">(pengelompok di Bank Soal)</span></label><input class="inp" id="ip_set" list="ip_setl" value="' + esc(o.defaultSet || '') + '" placeholder="mis. PH 1 Teks Prosedur Kelas VII">' + setDatalist('ip_setl') + '</div></div>' + warn + '<div id="ip_items">' + draftHtml(res.items) + '</div>',
    onOk: function (m) {
      var sub = $('#ip_sub', m.el).value, set = $('#ip_set', m.el).value.trim();
      if (!sub) throw new Error('Pilih mata pelajaran.'); if (!set) throw new Error('Isi nama paket soal.');
      var items = draftCollect($('#ip_items', m.el)); if (!items.length) throw new Error('Tidak ada soal untuk disimpan.');
      busy(true, 'Menyimpan ke Bank Soal…');
      return api('bankBatchSave', { subject_id: sub, set_name: set, items: items }).then(function (r) { busy(false); toast(r.saved + ' soal masuk ke paket “' + set + '”.', 'ok'); S.sel.bs = sub; if (o.onDone) o.onDone(set); }, function (e) { busy(false); throw e; });
    }
  });
}

/* ---- Impor Excel (template + pembaca) ---- */
var XL_HEAD = ['KODE_WACANA', 'JUDUL_WACANA', 'TEKS_WACANA', 'TIPE', 'PERTANYAAN', 'OPSI_A', 'OPSI_B', 'OPSI_C', 'OPSI_D', 'OPSI_E', 'PERNYATAAN_1', 'PERNYATAAN_2', 'PERNYATAAN_3', 'PERNYATAAN_4', 'PERNYATAAN_5', 'KUNCI', 'PEMBAHASAN', 'RUBRIK', 'SKOR', 'LEVEL', 'CP', 'TP', 'MATERI', 'INDIKATOR'];
function downloadExcelTemplate() {
  return withLibs(['xlsx'], function () { return !!window.XLSX; }, 'Excel', function () {
    var W = 'Pada musim hujan, warga Kampung Sukamaju rutin kerja bakti membersihkan saluran air. Kegiatan ini dilakukan setiap hari Minggu pagi karena sebelumnya beberapa rumah sempat tergenang akibat selokan tersumbat sampah plastik. Ketua RT mencatat bahwa setelah kerja bakti dilakukan secara teratur selama dua bulan, genangan air berkurang drastis dan jumlah warga yang terserang demam berdarah menurun.';
    var rows = [
      ['CONTOH-1', 'Kerja Bakti Warga', W, 'PG', 'Apa kesimpulan yang paling tepat berdasarkan wacana?', 'Kerja bakti tidak berpengaruh', 'Kerja bakti rutin mengurangi genangan dan penyakit', 'Sampah plastik tidak berbahaya', 'Demam berdarah disebabkan hujan', '', '', '', '', '', '', 'B', 'Wacana menyebut genangan dan kasus DBD turun setelah kerja bakti rutin.', '', 1, 'C4', 'Menganalisis informasi pada teks', 'Peserta didik dapat menganalisis hubungan sebab akibat', 'Teks Eksposisi', 'Disajikan teks, peserta didik dapat menyimpulkan hubungan sebab-akibat dengan tepat.'],
      ['CONTOH-1', '', '', 'PGK', 'Pilih SEMUA pernyataan yang sesuai dengan wacana.', 'Kerja bakti dilakukan tiap Minggu', 'Selokan tersumbat sampah plastik', 'Warga menolak kerja bakti', 'Genangan air berkurang', 'Kasus DBD meningkat', '', '', '', '', '', 'A,B,D', 'A, B, dan D tercantum pada wacana.', '', 2, 'C4', '', '', '', ''],
      ['CONTOH-1', '', '', 'BS', 'Tentukan Benar atau Salah setiap pernyataan.', '', '', '', '', '', 'Kerja bakti dilakukan setiap hari Sabtu', 'Genangan berkurang setelah dua bulan', 'Ketua RT mencatat perkembangan', '', '', 'SALAH,BENAR,BENAR', '', '', 2, 'C4', '', '', '', ''],
      ['CONTOH-1', '', '', 'RT', 'Tentukan relevan atau tidak relevan informasi berikut sebagai alasan kerja bakti.', '', '', '', '', '', 'Selokan tersumbat sampah', 'Harga sembako naik', '', '', '', 'RELEVAN,TIDAK RELEVAN', '', '', 2, 'C5', '', '', '', ''],
      ['CONTOH-1', '', '', 'URAIAN', 'Jelaskan mengapa kerja bakti rutin lebih efektif daripada kerja bakti sesekali!', '', '', '', '', '', '', '', '', '', '', 'Karena rutin mencegah penumpukan sampah sehingga genangan dan sarang nyamuk tidak terbentuk.', '', 'Skor 4: alasan tepat + bukti dari wacana; Skor 2: alasan tepat tanpa bukti; Skor 0: tidak relevan', 4, 'C5', '', '', '', '']
    ];
    var guide = [['PETUNJUK PENGISIAN TEMPLATE IMPOR SOAL — SMARTEDU ENTERPRISE'], [''],
      ['1. Isi sheet "Soal": satu baris = satu soal. Baris contoh (KODE_WACANA berawalan CONTOH) otomatis dilewati — boleh dihapus.'],
      ['2. Mata pelajaran dan NAMA PAKET SOAL dipilih pada layar pratinjau saat impor.'],
      ['3. KODE_WACANA: baris dengan kode sama memakai wacana yang sama. Isi JUDUL_WACANA & TEKS_WACANA hanya pada baris pertama kode tersebut. Kosongkan kode jika soal tanpa wacana.'],
      ['4. TIPE: PG (pilihan ganda) | PGK (PG kompleks) | BS (benar/salah) | RT (relevan/tidak relevan) | URAIAN.'],
      ['5. PG: isi OPSI_A–D; KUNCI satu huruf (mis. B).  PGK: OPSI_A–E; KUNCI beberapa huruf dipisah koma (mis. A,C).'],
      ['6. BS/RT: isi PERNYATAAN_1..5; KUNCI berurutan dipisah koma. BS: BENAR,SALAH,BENAR (atau B,S,B). RT: RELEVAN,TIDAK RELEVAN (atau R,T).'],
      ['7. URAIAN: KUNCI = jawaban model; RUBRIK = pedoman penskoran; SKOR = skor maksimal.'],
      ['8. LEVEL: C4 | C5 | C6 | TKA (kosong = C4). SKOR kosong = bawaan (PG 1, lainnya 2, uraian 4).'],
      ['9. CP, TP, MATERI, INDIKATOR bersifat opsional, dipakai untuk kisi-kisi & analisis indikator.']];
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet([XL_HEAD].concat(rows)), wg = XLSX.utils.aoa_to_sheet(guide);
    ws['!cols'] = XL_HEAD.map(function (h) { return { wch: /TEKS|PERTANYAAN|PEMBAHASAN|RUBRIK|INDIKATOR|OPSI|PERNYATAAN/.test(h) ? 34 : 14 }; });
    wg['!cols'] = [{ wch: 130 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Soal'); XLSX.utils.book_append_sheet(wb, wg, 'Petunjuk');
    var out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    dlBlob('Template-Impor-Soal.xlsx', new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  });
}
function lvlCode(s) { s = String(s || '').toUpperCase(); if (/C6/.test(s)) return 'L3_C6'; if (/C5/.test(s)) return 'L3_C5'; if (/C4/.test(s)) return 'L3_C4'; if (/TKA/.test(s)) return 'TKA'; if (/L2|C3/.test(s)) return 'L2'; if (/L1|C1|C2/.test(s)) return 'L1'; return 'L3_C4'; }
function ansCode(s, t) { var x = String(s || '').toUpperCase().replace(/[\s_\-]+/g, ''); if (t === 'BENAR_SALAH') return /^B/.test(x) ? 'BENAR' : (/^S/.test(x) ? 'SALAH' : ''); return /^(TIDAK|T)/.test(x) ? 'TIDAK_RELEVAN' : (/^R/.test(x) ? 'RELEVAN' : ''); }
function excelRowsToItems(rows) {
  var W = [], items = [], byCode = {}, plain = null, total = 0, skipped = 0;
  var TY = { PG: 'PG_BIASA', PGB: 'PG_BIASA', PILIHANGANDA: 'PG_BIASA', PGK: 'PG_KOMPLEKS', PGKOMPLEKS: 'PG_KOMPLEKS', PILIHANGANDAKOMPLEKS: 'PG_KOMPLEKS', BS: 'BENAR_SALAH', BENARSALAH: 'BENAR_SALAH', RT: 'RELEVAN_TIDAK', RELEVANTIDAK: 'RELEVAN_TIDAK', RELEVANTIDAKRELEVAN: 'RELEVAN_TIDAK', URAIAN: 'URAIAN', ESAI: 'URAIAN', ESSAY: 'URAIAN' };
  rows.forEach(function (raw, idx) {
    var r = {}; Object.keys(raw).forEach(function (k) { r[String(k).toLowerCase().replace(/[^a-z0-9]/g, '')] = String(raw[k] === null || raw[k] === undefined ? '' : raw[k]).trim(); });
    var text = r.pertanyaan || r.soal || '', tipeRaw = (r.tipe || r.tipesoal || '').toUpperCase().replace(/[^A-Z]/g, ''), label = 'Baris ' + (idx + 2);
    if (!text && !tipeRaw) return;
    var code = r.kodewacana || r.wacana || '';
    if (/^CONTOH/i.test(code)) { skipped++; return; }
    var t = TY[tipeRaw]; if (!t) { W.push(label + ': TIPE "' + (r.tipe || '') + '" tidak dikenal (gunakan PG, PGK, BS, RT, URAIAN) — baris dilewati.'); return; }
    if (!text) { W.push(label + ': kolom PERTANYAAN kosong — baris dilewati.'); return; }
    var teks = r.tekswacana || '', item;
    if (code || teks) {
      var key = code || ('__r' + idx); item = byCode[key];
      if (!item) { item = { stimulus: teks ? { title: r.judulwacana || 'Wacana', content_text: teks, cognitive_level: '' } : null, questions: [] }; if (!teks) W.push(label + ': kode wacana "' + code + '" belum punya TEKS_WACANA.'); byCode[key] = item; items.push(item); }
    } else { if (!plain) { plain = { stimulus: null, questions: [] }; items.push(plain); } item = plain; }
    var q = { question_type: t, question_text: text, explanation_text: r.pembahasan || '', scoring_rubric: r.rubrik || '', cp_text: r.cp || '', tp_text: r.tp || '', material_topic: r.materi || '', question_indicator: r.indikator || '', cognitive_level: lvlCode(r.level), options_json: {}, answer_key_json: {} };
    var def = { PG_BIASA: 1, PG_KOMPLEKS: 2, BENAR_SALAH: 2, RELEVAN_TIDAK: 2, URAIAN: 4 }[t]; q.max_score = Number(String(r.skor || '').replace(',', '.')) || def;
    var key2 = String(r.kunci || '').toUpperCase(), toks = key2.split(/[\s,;|\/&]+/).filter(Boolean);
    if (t === 'PG_BIASA') { ['A', 'B', 'C', 'D'].forEach(function (L) { q.options_json[L] = r['opsi' + L.toLowerCase()] || ''; }); var c = toks.filter(function (x) { return /^[A-D]$/.test(x); })[0]; q.answer_key_json = { correct: c || '' }; if (!c) W.push(label + ': KUNCI PG belum valid (A–D).'); }
    else if (t === 'PG_KOMPLEKS') { ['A', 'B', 'C', 'D', 'E'].forEach(function (L) { var v = r['opsi' + L.toLowerCase()]; if (v) q.options_json[L] = v; }); var cs = toks.filter(function (x) { return /^[A-E]$/.test(x); }); q.answer_key_json = { correct: cs }; if (cs.length < 2) W.push(label + ': PG kompleks perlu minimal 2 kunci (mis. A,C).'); }
    else if (t === 'URAIAN') { q.answer_key_json = { answer: r.kunci || '' }; }
    else {
      var sts = []; for (var i = 1; i <= 5; i++) { if (r['pernyataan' + i]) sts.push({ id: sts.length + 1, text: r['pernyataan' + i] }); }
      var ans = {}; sts.forEach(function (s, i) { ans[s.id] = ansCode(toks[i] === 'TIDAK' && toks[i + 1] === 'RELEVAN' ? 'TIDAK' : toks[i], t); if (!ans[s.id]) W.push(label + ' pernyataan ' + s.id + ': kunci tidak terbaca.'); });
      if (/TIDAK RELEVAN/.test(key2)) { var parts = key2.split(/[,;|]+/).map(function (x) { return x.trim(); }).filter(Boolean); sts.forEach(function (s, i) { ans[s.id] = ansCode(parts[i], t); }); }
      q.options_json = { statements: sts }; q.answer_key_json = { answers: ans };
      if (sts.length < 2) W.push(label + ': minimal 2 pernyataan.');
    }
    item.questions.push(q); total++;
  });
  if (skipped) W.unshift(skipped + ' baris contoh dilewati.');
  if (!total) W.push('Tidak ada soal yang terbaca. Pastikan memakai kolom sesuai template.');
  return { items: items.filter(function (x) { return x.questions.length; }), warnings: W, total: total };
}

/* ---- Menu Impor (Excel / Word-PDF / Google Form) ---- */
function importModal(onDone) {
  var h = modal({
    title: 'Impor Soal ke Bank Soal', wide: 1, hideOk: 1, cancelText: 'Tutup',
    body: '<div class="tabs" id="im_tabs" style="margin-top:12px"><button class="on" data-t="xl"><i class="fa-solid fa-file-excel"></i> Excel</button><button data-t="dc"><i class="fa-solid fa-file-word"></i> Word / PDF</button><button data-t="gf"><i class="fa-brands fa-google"></i> Google Form</button></div>' +
      '<div data-p="xl"><p class="hint">Isi template Excel (satu baris = satu soal, mendukung 5 model soal dan wacana bersama), lalu unggah. Anda dapat memeriksa & mengedit semua soal sebelum disimpan.</p><button class="btn" id="im_xlt"><i class="fa-solid fa-download"></i> Unduh Template Excel</button><label>Berkas Excel / CSV</label><input type="file" id="im_xlf" class="inp" accept=".xlsx,.xls,.csv"><button class="btn btn-p" id="im_xlgo" style="margin-top:12px">Baca & Pratinjau</button></div>' +
      '<div data-p="dc" class="hidden"><p class="hint">Unggah naskah soal berformat <b>.docx / .doc / .pdf</b>. Sistem mengenali format baku (tag [PG] [PGK] [BS] [RT] [URAIAN], opsi A–E, baris “Kunci:”) dan juga soal bernomor biasa. PDF dibaca dengan OCR Google — hasil terbaik pada PDF teks, bukan hasil pindai buram.</p><button class="btn" id="im_dct"><i class="fa-solid fa-download"></i> Unduh Template Word</button><label>Berkas Word / PDF</label><input type="file" id="im_dcf" class="inp" accept=".docx,.doc,.pdf"><button class="btn btn-p" id="im_dcgo" style="margin-top:12px">Baca & Pratinjau</button></div>' +
      '<div data-p="gf" class="hidden"><p class="hint">Tempel tautan Google Form <b>mode edit</b> (…/forms/d/<i>ID</i>/edit). Form harus bisa diakses akun pemilik skrip ini (bagikan sebagai editor). Kuis dengan kunci jawaban terbaca otomatis; Form hasil ekspor aplikasi ini terbaca lengkap, termasuk wacana.</p><label>Tautan Google Form</label><input class="inp" id="im_gfu" placeholder="https://docs.google.com/forms/d/…/edit"><button class="btn btn-p" id="im_gfgo" style="margin-top:12px">Baca Form & Pratinjau</button></div>',
    onOpen: function (m) {
      var el = m.el;
      $('#im_tabs', el).onclick = function (ev) { var b = ev.target.closest('button[data-t]'); if (!b) return; $$('#im_tabs button', el).forEach(function (x) { x.classList.toggle('on', x === b); }); $$('[data-p]', el).forEach(function (p) { p.classList.toggle('hidden', p.dataset.p !== b.dataset.t); }); };
      var done = function (res, name) { m.close(); importPreview(res, { defaultSet: name, onDone: onDone }); };
      var baseName = function (f) { return f.name.replace(/\.\w+$/, '').replace(/[_]+/g, ' '); };
      $('#im_xlt', el).onclick = downloadExcelTemplate;
      $('#im_xlgo', el).onclick = function () {
        var f = $('#im_xlf', el).files[0]; if (!f) return toast('Pilih berkas Excel/CSV.', 'err');
        busy(true, 'Membaca berkas…');
        Promise.all([f.arrayBuffer(), ensureLibs(['xlsx'])]).then(function (res) {
          if (!window.XLSX) throw new Error('Pustaka Excel belum termuat. Periksa koneksi internet.');
          var wb = XLSX.read(res[0], { type: 'array' }); var ws = wb.Sheets['Soal'] || wb.Sheets[wb.SheetNames[0]];
          return excelRowsToItems(XLSX.utils.sheet_to_json(ws, { defval: '', raw: false }));
        }).then(function (res) { busy(false); if (!res.total) { toast(res.warnings.join(' ') || 'Tidak ada soal.', 'err'); return; } done(res, baseName(f)); }).catch(function (e) { busy(false); toast('Gagal membaca Excel: ' + e.message, 'err'); });
      };
      $('#im_dct', el).onclick = function () { safe(api('templateDoc'), 'Menyiapkan template…').then(function (r) { if (r) dlB64(r.name, r.mime, r.b64); }); };
      $('#im_dcgo', el).onclick = function () {
        var f = $('#im_dcf', el).files[0]; if (!f) return toast('Pilih berkas Word/PDF.', 'err');
        var mime = /\.pdf$/i.test(f.name) ? 'application/pdf' : (/\.doc$/i.test(f.name) ? 'application/msword' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        busy(true, 'Mengonversi & membaca dokumen (bisa 10–30 detik)…');
        fileToB64(f).then(function (x) { return api('importDoc', { name: f.name, mime: mime, b64: x.b64 }); })
          .then(function (res) { busy(false); if (!res.total) { toast(res.warnings.join(' '), 'err'); return; } done(res, baseName(f)); }).catch(function (e) { busy(false); toast(e.message, 'err'); });
      };
      $('#im_gfgo', el).onclick = function () {
        var u = $('#im_gfu', el).value.trim(); if (!u) return toast('Tempel tautan Google Form.', 'err');
        busy(true, 'Membaca Google Form…');
        api('importForm', { url: u }).then(function (res) { busy(false); if (!res.items.length) { toast(res.warnings.join(' '), 'err'); return; } done(res, res.title); }).catch(function (e) { busy(false); toast(e.message, 'err'); });
      };
    }
  });
}

/* ====================================================================
   8. BANK SOAL — dikelompokkan per paket soal
   ==================================================================== */
/** Paket Ujian dibuat langsung dari satu paket soal di bank (wacana tetap utuh), lalu dibuka untuk disesuaikan. */
function examFromSetModal(grp) {
  var mins = { PG_BIASA: 1.5, PG_KOMPLEKS: 2, BENAR_SALAH: 2, RELEVAN_TIDAK: 2, URAIAN: 5 }, subs = {};
  grp.rows.forEach(function (r) { subs[r.subject_name] = (subs[r.subject_name] || 0) + 1; });
  var est = Math.max(15, Math.ceil(grp.rows.reduce(function (a, r) { return a + (mins[r.question_type] || 2); }, 0) / 5) * 5), multi = Object.keys(subs).length > 1;
  var types = {}; grp.rows.forEach(function (r) { types[r.question_type] = (types[r.question_type] || 0) + 1; });
  modal({
    title: 'Buat Paket Ujian dari Paket Soal', okText: 'Buat Paket Ujian',
    body: '<div class="card" style="background:#eef2ff;border-color:#c7d2fe;margin-top:12px"><b><i class="fa-solid fa-box-archive"></i> ' + esc(grp.name) + '</b><div class="hint" style="margin:4px 0 0">' + grp.rows.length + ' soal: ' + Object.keys(types).map(function (t) { return QLABEL[t] + ' ' + types[t]; }).join(', ') + '. Wacana dan urutan soal dipertahankan; bobot = skor tiap soal.</div></div>' +
      (multi ? '<div class="hint" style="color:#b45309">Paket soal ini memuat beberapa mapel (' + esc(Object.keys(subs).join(', ')) + '). Paket ujian memakai mapel terbanyak; soal mapel lain dilewati.</div>' : '') +
      '<label>Judul paket ujian</label><input class="inp" id="ef_t" value="' + esc('Ujian - ' + grp.name) + '"><div class="grid2"><div><label>Jenis</label><select class="inp" id="ef_y">' + opts(['PH', 'PTS', 'PAS', 'ASAJ', 'TKA', 'REMEDIAL'].map(function (x) { return { v: x, l: x }; }), 'PH') + '</select></div><div><label>Durasi (menit) <span class="hint" style="display:inline">saran: ' + est + '</span></label><input type="number" class="inp" id="ef_d" min="5" value="' + est + '"></div></div>' +
      '<label>Peserta (kelas) — kosongkan untuk semua kelas</label><div id="ef_c" style="display:flex;gap:8px;flex-wrap:wrap">' + classList().map(function (x) { return '<label style="display:flex;gap:5px;align-items:center;margin:0;font-weight:500;background:#f1f5f9;padding:5px 10px;border-radius:99px"><input type="checkbox" value="' + x.id + '"> ' + esc(x.name) + '</label>'; }).join('') + '</div>' +
      '<div class="hint" style="margin-top:10px">Paket dibuat sebagai <b>DRAFT</b> dengan acak soal & opsi aktif. Setelah dibuat, halaman pengaturan paket terbuka untuk menyesuaikan jadwal, token, dan soal.</div>',
    onOk: function (m) {
      var title = $('#ef_t', m.el).value.trim(); if (!title) throw new Error('Isi judul paket ujian.');
      return api('pkgFromSet', { set_name: grp.name, title: title, exam_type: $('#ef_y', m.el).value, duration_minutes: $('#ef_d', m.el).value, class_ids: $$('#ef_c input:checked', m.el).map(function (x) { return x.value; }) }).then(function (r) {
        toast('Paket ujian “' + r.title + '” dibuat (' + r.q_count + ' soal)' + (r.skipped ? ', ' + r.skipped + ' soal mapel lain dilewati' : '') + '.', 'ok'); go('pkgedit', r.id);
      });
    }
  });
}
VIEWS.bank = function () {
  var c = $('#content'), rows = [], sel = {}, G = [];
  c.innerHTML = pageHead('Bank Soal', 'Setiap soal tergabung dalam <b>paket soal</b> bernama, sehingga bank terpetakan rapi. Impor dari Excel/Word/PDF/Google Form atau buat dengan AI.',
    '<button class="btn" id="b_imp"><i class="fa-solid fa-file-import"></i> Impor Soal</button><button class="btn" id="b_doc"><i class="fa-solid fa-download"></i> Unduh Soal (<span id="b_n">0</span>)</button><button class="btn" data-go="aigen"><i class="fa-solid fa-wand-magic-sparkles"></i> AI Generator</button><button class="btn btn-p" id="b_add"><i class="fa-solid fa-plus"></i> Soal Baru</button>') +
    '<div class="toolbar"><div style="min-width:210px"><label>Paket soal</label><select class="inp" id="b_p"></select></div><div><label>Mapel</label><select class="inp" id="b_s">' + opts(S.boot.subjects, S.sel.bs || '', 'id', 'name', 'Semua') + '</select></div><div><label>Tipe</label><select class="inp" id="b_t">' + opts(QTYPES.map(function (t) { return { v: t, l: QLABEL[t] }; }), '', 'v', 'l', 'Semua') + '</select></div><div><label>Level</label><select class="inp" id="b_l">' + opts(LEVELS, '', 'v', 'l', 'Semua') + '</select></div><div><label>Mutu</label><select class="inp" id="b_q">' + opts(['Layak Simpan', 'Perlu Revisi', 'Ditolak'].map(function (x) { return { v: x, l: x }; }), '', 'v', 'l', 'Semua') + '</select></div><div style="flex:1"><label>Cari</label><input class="inp" id="b_x" placeholder="kata kunci soal / wacana / materi"></div></div><div id="b_list"></div>';
  function fillSets() {
    var cur = ($('#b_p') || {}).value || S.sel.bp || '';
    $('#b_p').innerHTML = '<option value="">Semua paket (' + SETS.reduce(function (a, s) { return a + s.count; }, 0) + ' soal)</option>' + SETS.map(function (s) { var v = s.name || '__none'; return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(s.name || '(Tanpa paket)') + ' — ' + s.count + ' soal</option>'; }).join('');
  }
  function load() {
    S.sel.bs = $('#b_s').value; S.sel.bp = $('#b_p').value;
    return safe(Promise.all([loadSets(), api('bankList', { set_name: $('#b_p').value, subject_id: $('#b_s').value, type: $('#b_t').value, level: $('#b_l').value, status: $('#b_q').value, q: $('#b_x').value })]), 'Memuat bank soal…').then(function (r) {
      if (!r) return; rows = r[1] || []; var keep = S.sel.bp; fillSets(); $('#b_p').value = keep; if ($('#b_p').value !== keep) $('#b_p').value = ''; draw();
    });
  }
  function draw() {
    $('#b_n').textContent = Object.keys(sel).length;
    G = []; var idx = {};
    rows.forEach(function (r) { var n = String(r.set_name || '').trim(); if (idx[n] === undefined) { idx[n] = G.length; G.push({ name: n, rows: [] }); } G[idx[n]].rows.push(r); });
    if (!rows.length) { $('#b_list').innerHTML = '<div class="card empty"><i class="fa-regular fa-folder-open"></i>Bank soal kosong. Gunakan <b>Impor Soal</b>, AI Generator, atau Soal Baru.</div>'; return; }
    var head = '<thead><tr><th class="c"></th><th class="c">No</th><th>Soal</th><th>Tipe</th><th>Level</th><th class="c">P</th><th class="c">D</th><th>Mutu</th><th class="c">Dipakai</th><th>Aksi</th></tr></thead>';
    $('#b_list').innerHTML = '<div class="hint">' + rows.length + ' soal dalam ' + G.length + ' paket' + (rows.length >= 1200 ? ' (ditampilkan 1200 pertama)' : '') + '</div><div class="tw"><table class="tb">' + head + '<tbody>' + G.map(function (g, gi) {
      return '<tr><td colspan="10" style="background:#eef2ff;border-bottom:1px solid #c7d2fe"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b style="color:#3730a3"><i class="fa-solid fa-box-archive"></i> ' + esc(g.name || '(Tanpa paket)') + '</b><span class="hint" style="margin:0">' + g.rows.length + ' soal • ' + esc(g.rows[0].subject_name) + '</span><span>' + (g.name ? '<button class="btn sm btn-g" data-ga="exam|' + gi + '"><i class="fa-solid fa-clipboard-list"></i> Buat Paket Ujian</button> ' : '') + '<button class="btn sm" data-ga="sel|' + gi + '">Pilih semua</button> <button class="btn sm" data-ga="dl|' + gi + '"><i class="fa-solid fa-download"></i> Unduh paket</button> ' + (g.name ? '<button class="btn sm" data-ga="ren|' + gi + '"><i class="fa-solid fa-pen"></i> Ubah nama</button>' : '') + '</span></div></td></tr>' +
        g.rows.map(function (r, i) {
          return '<tr><td class="c"><input type="checkbox" data-s="' + r.id + '"' + (sel[r.id] ? ' checked' : '') + '></td><td class="c">' + (i + 1) + '</td><td>' + (r.stimulus ? '<div class="hint" style="margin:0 0 3px"><i class="fa-solid fa-link"></i> ' + esc(r.stimulus.title) + ' • ' + r.stimulus.word_count + ' kata</div>' : '') + '<div style="max-width:480px">' + esc(r.question_text.slice(0, 150)) + (r.question_text.length > 150 ? '…' : '') + '</div>' + (r.material_topic ? '<div class="hint" style="margin:3px 0 0">' + esc(r.material_topic) + '</div>' : '') + '</td><td>' + badge(QLABEL[r.question_type], QCOLOR[r.question_type]) + '</td><td>' + esc((r.cognitive_level || '').replace('_', ' ')) + '</td><td class="c">' + fmtNum(r.difficulty_index, 2) + '</td><td class="c">' + fmtNum(r.discrimination_index, 2) + '</td><td>' + (r.quality_status ? badge(r.quality_status, r.quality_status === 'Layak Simpan' ? 'green' : (r.quality_status === 'Ditolak' ? 'red' : 'amber')) : '-') + '</td><td class="c">' + r.used + '</td><td style="white-space:nowrap"><button class="btn sm" data-v="' + r.id + '" title="Lihat"><i class="fa-solid fa-eye"></i></button> ' + (r.can_edit ? '<button class="btn sm" data-e="' + r.id + '"><i class="fa-solid fa-pen"></i></button> ' : '') + '<button class="btn sm" data-c="' + r.id + '" title="Duplikat"><i class="fa-solid fa-copy"></i></button> ' + (r.can_edit ? '<button class="btn sm btn-d" data-d="' + r.id + '"><i class="fa-solid fa-trash"></i></button>' : '') + '</td></tr>';
        }).join('');
    }).join('') + '</tbody></table></div>';
  }
  function view(q) { modal({ title: QLABEL[q.question_type] + ' — ' + (q.set_name || 'Tanpa paket'), body: (q.stimulus ? '<div class="stim" style="margin-top:10px"><b>' + esc(q.stimulus.title) + '</b><br>' + nl2br(q.stimulus.content_text) + '</div>' : '') + '<p style="font-weight:600;line-height:1.6">' + nl2br(q.question_text) + '</p>' + qSummary(q) + (q.explanation_text ? '<div class="hint" style="margin-top:10px"><b>Pembahasan:</b> ' + esc(q.explanation_text) + '</div>' : '') + (q.question_indicator ? '<div class="hint"><b>Indikator:</b> ' + esc(q.question_indicator) + '</div>' : ''), hideOk: 1, cancelText: 'Tutup' }); }
  function edit(id) {
    var q = id ? rows.filter(function (r) { return r.id === id; })[0] : { subject_id: $('#b_s').value, question_type: 'PG_BIASA', set_name: ($('#b_p').value && $('#b_p').value !== '__none') ? $('#b_p').value : '' }, stims = [];
    function stimOpts(cur) { return '<option value="">— Tanpa wacana —</option><option value="__new">+ Wacana baru</option>' + stims.map(function (s) { return '<option value="' + s.id + '"' + (s.id === cur ? ' selected' : '') + '>' + esc(s.title) + ' (' + s.word_count + ' kata)</option>'; }).join(''); }
    function loadStims(subj, cur) { return api('stimulusList', { subject_id: subj }).then(function (l) { stims = l; $('#bq_stim').innerHTML = stimOpts(cur); fillStim(); }); }
    function fillStim() { var v = $('#bq_stim').value, box = $('#bq_stbox'); box.classList.toggle('hidden', !v); if (v && v !== '__new') { var s = stims.filter(function (x) { return x.id === v; })[0]; if (s) { $('#bq_st_t').value = s.title; $('#bq_st_c').value = s.content_text; wc(); } } else if (v === '__new') { $('#bq_st_t').value = ''; $('#bq_st_c').value = ''; wc(); } }
    function wc() { $('#bq_wc').textContent = words($('#bq_st_c').value) + ' kata'; }
    modal({
      title: id ? 'Ubah Soal' : 'Soal Baru', wide: 1,
      body: '<div class="grid2"><div><label>Nama paket soal * <span class="hint" style="display:inline">(pengelompok di Bank Soal)</span></label><input class="inp" id="bq_set" list="bq_setl" value="' + esc(q.set_name || '') + '" placeholder="mis. PH 1 Teks Prosedur Kelas VII">' + setDatalist('bq_setl') + '</div><div><label>Mata pelajaran *</label><select class="inp" id="bq_sub">' + opts(S.boot.subjects, q.subject_id, 'id', 'name', '— pilih —') + '</select></div></div><div class="grid2"><div style="grid-column:1/-1"><label>Wacana (dapat dipakai bersama beberapa soal)</label><select class="inp" id="bq_stim"></select></div></div>' +
        '<div id="bq_stbox" class="hidden stim" style="margin-top:10px"><label style="margin-top:0">Judul wacana</label><input class="inp" id="bq_st_t"><label>Teks wacana <span class="hint" id="bq_wc" style="display:inline"></span></label><textarea class="inp" id="bq_st_c" rows="6"></textarea><div class="hint">Mengubah wacana yang sudah ada akan berlaku untuk semua soal yang memakainya.</div></div><div id="bq_qe">' + qeHtml(q) + '</div>',
      onOpen: function (m) { loadStims(q.subject_id, q.stimulus_id || ''); $('#bq_sub', m.el).onchange = function () { loadStims(this.value, ''); }; $('#bq_stim', m.el).onchange = fillStim; $('#bq_st_c', m.el).oninput = wc; },
      onOk: function (m) {
        var qq = qeRead($('.qe', m.el)); qq.subject_id = $('#bq_sub').value; qq.set_name = $('#bq_set').value.trim(); if (id) qq.id = id;
        if (!qq.set_name) throw new Error('Isi nama paket soal.');
        var v = $('#bq_stim').value, st = null; if (v) { st = { title: $('#bq_st_t').value.trim() || 'Wacana', content_text: $('#bq_st_c').value.trim() }; if (v !== '__new') st.id = v; }
        return api('bankSave', { question: qq, stimulus: st }).then(function () { toast('Soal tersimpan di paket “' + qq.set_name + '”.', 'ok'); return load(); });
      }
    });
  }
  ['b_p', 'b_s', 'b_t', 'b_l', 'b_q'].forEach(function (i) { $('#' + i).onchange = load; }); var tm; $('#b_x').oninput = function () { clearTimeout(tm); tm = setTimeout(load, 400); };
  $('#b_add').onclick = function () { edit(); };
  $('#b_imp').onclick = function () { importModal(function () { load(); }); };
  $('#b_doc').onclick = function () { bankDownloadModal(Object.keys(sel), ($('#b_p').value) || ''); };
  c.onclick = function (ev) {
    var g = ev.target.closest('[data-go]'), e = ev.target.closest('[data-e]'), v = ev.target.closest('[data-v]'), d = ev.target.closest('[data-d]'), cp = ev.target.closest('[data-c]'), s = ev.target.closest('[data-s]'), ga = ev.target.closest('[data-ga]');
    var by = function (id) { return rows.filter(function (r) { return r.id === id; })[0]; };
    if (g) go(g.dataset.go); if (e) edit(e.dataset.e); if (v) view(by(v.dataset.v));
    if (cp) safe(api('bankDuplicate', { id: cp.dataset.c })).then(function (r) { if (r) { toast('Soal diduplikasi.', 'ok'); load(); } });
    if (d) confirmBox('Hapus soal ini dari Bank Soal?', function () { return api('bankDelete', { id: d.dataset.d }).then(load); }, 'Hapus');
    if (s) { if (s.checked) sel[s.dataset.s] = 1; else delete sel[s.dataset.s]; $('#b_n').textContent = Object.keys(sel).length; }
    if (ga) {
      var p = ga.dataset.ga.split('|'), grp = G[+p[1]];
      if (p[0] === 'sel') { grp.rows.forEach(function (r) { sel[r.id] = 1; }); draw(); }
      if (p[0] === 'dl') bankDownloadModal([], grp.name || '__none');
      if (p[0] === 'exam') examFromSetModal(grp);
      if (p[0] === 'ren') modal({ title: 'Ubah Nama Paket Soal', body: '<label>Nama baru</label><input class="inp" id="rn_to" value="' + esc(grp.name) + '">', onOk: function () { return api('setRename', { from: grp.name, to: $('#rn_to').value }).then(function (r) { toast(r.updated + ' soal dipindahkan ke nama baru.', 'ok'); return load(); }); } });
    }
    if (ev.target.id === 'b_all') { rows.forEach(function (r) { if (ev.target.checked) sel[r.id] = 1; else delete sel[r.id]; }); draw(); }
  };
  return loadSets().then(function () { fillSets(); $('#b_p').value = S.sel.bp || ''; return load(); });
};

/* ====================================================================
   KALENDER AKADEMIK — libur nasional, cuti bersama, libur sekolah, agenda
   ==================================================================== */
var CAL_TYPES = { LIBUR_NASIONAL: ['Libur Nasional', 'red'], CUTI_BERSAMA: ['Cuti Bersama', 'amber'], LIBUR_SEKOLAH: ['Libur Sekolah', 'purple'], KEGIATAN: ['Kegiatan / Agenda', 'blue'] };
var CAL = { list: [], at: 0 };
function calLoad(force) {
  if (!force && CAL.at && Date.now() - CAL.at < 60000) return Promise.resolve(CAL.list);
  return api('crudList', { table: 'calendar_events' }).then(function (l) { CAL.list = l || []; CAL.at = Date.now(); return CAL.list; });
}
/** { 'YYYY-MM-DD': [agenda,...] } — dipakai kalender & peringatan jurnal. */
function calExpand(list) {
  var m = {};
  list.forEach(function (e) { var d = new Date(e.start_date + 'T00:00:00'), end = new Date((e.end_date || e.start_date) + 'T00:00:00'), g = 0; while (d <= end && g++ < 400) { var k = ymd(d); (m[k] = m[k] || []).push(e); d.setDate(d.getDate() + 1); } });
  return m;
}
function calHolidayOf(map, day) { var l = (map[day] || []).filter(function (e) { return e.is_holiday; }); if (!l.length) return null; return l.filter(function (e) { return e.type === 'LIBUR_NASIONAL'; })[0] || l[0]; }
function academicStartYear() { var m = /^(\d{4})/.exec((S.boot.school || {}).academic_year || ''); if (m) return Number(m[1]); var n = new Date(); return n.getMonth() >= 6 ? n.getFullYear() : n.getFullYear() - 1; }
var CAL_FIELDS = [{ k: 'title', label: 'Nama libur / agenda', req: 1, full: 1 }, { k: 'type', label: 'Jenis', type: 'select', options: Object.keys(CAL_TYPES).map(function (k) { return { v: k, l: CAL_TYPES[k][0] }; }) }, { k: 'start_date', label: 'Tanggal mulai', type: 'date', req: 1 }, { k: 'end_date', label: 'Tanggal selesai (kosongkan bila 1 hari)', type: 'date' }, { k: 'is_holiday', label: 'Tandai sebagai hari libur (kolom merah di Rekap Presensi)', type: 'checkbox', full: 1 }, { k: 'notes', label: 'Catatan', type: 'textarea', full: 1, rows: 2 }];
VIEWS.calendar = function () {
  var c = $('#content'), isA = S.boot.role === 'ADMIN', Y = academicStartYear(), five = ((S.boot.settings || {}).school_days === 5);
  c.innerHTML = '<div id="cal_root">' + pageHead('Kalender Akademik', 'Libur nasional, cuti bersama, libur sekolah, dan agenda. Tanggal bertanda libur otomatis menjadi <b>kolom merah</b> pada Rekap Presensi dan dikecualikan dari hari efektif.',
    (isA ? '<button class="btn" id="cal_seed"><i class="fa-solid fa-cloud-arrow-down"></i> Muat Libur Nasional Resmi</button><button class="btn btn-p" id="cal_add"><i class="fa-solid fa-plus"></i> Tambah Agenda</button>' : '')) +
    '<div class="toolbar"><button class="btn" id="cal_prev"><i class="fa-solid fa-chevron-left"></i></button><div id="cal_ay" style="font-weight:800;font-size:16px;min-width:210px;text-align:center"></div><button class="btn" id="cal_next"><i class="fa-solid fa-chevron-right"></i></button><div style="flex:1"></div><div class="hint" style="margin:0"><span class="badge b-red">Libur nasional</span> <span class="badge b-amber">Cuti bersama</span> <span class="badge b-purple">Libur sekolah</span> <span class="badge b-blue">Agenda</span></div></div>' +
    '<div id="cal_sum" style="margin-bottom:12px"></div><div class="calg" id="cal_grid"></div><h3 style="margin:18px 0 8px">Daftar Libur & Agenda</h3><div id="cal_list"></div></div>';
  var list = [];
  function draw() {
    var map = calExpand(list), today = ymd(new Date()), eff = 0, hol = 0, months = '';
    $('#cal_ay').textContent = 'Tahun Ajaran ' + Y + '/' + (Y + 1);
    for (var i = 0; i < 12; i++) {
      var yr = i < 6 ? Y : Y + 1, mo = (6 + i) % 12, first = new Date(yr, mo, 1), n = new Date(yr, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, cells = '';
      for (var b = 0; b < lead; b++) cells += '<td></td>';
      for (var d = 1; d <= n; d++) {
        var dt = new Date(yr, mo, d), key = ymd(dt), ev = map[key] || [], h = calHolidayOf(map, key), sun = dt.getDay() === 0, sat = dt.getDay() === 6, cls = '';
        if (h) { cls = h.type === 'LIBUR_NASIONAL' ? 'hol' : (h.type === 'CUTI_BERSAMA' ? 'cb' : 'ls'); }
        else if (sun) cls = 'sun';
        if (ev.some(function (e) { return !e.is_holiday; })) cls += ' evt'; if (key === today) cls += ' today';
        if (!(sun || (five && sat) || h)) eff++; if (h && !sun) hol++;
        cells += '<td class="' + cls + '"' + (ev.length ? ' title="' + esc(ev.map(function (e) { return e.title; }).join(' • ')) + '"' : '') + '>' + d + '</td>';
        if ((lead + d) % 7 === 0 && d < n) cells += '</tr><tr>';
      }
      months += '<div class="cm"><h4>' + BLN[mo] + ' ' + yr + '</h4><table><tr><th>Sen</th><th>Sel</th><th>Rab</th><th>Kam</th><th>Jum</th><th>Sab</th><th class="sun">Min</th></tr><tr>' + cells + '</tr></table></div>';
    }
    $('#cal_grid').innerHTML = months;
    $('#cal_sum').innerHTML = '<div class="card" style="display:flex;gap:22px;flex-wrap:wrap"><div><b style="font-size:22px">' + eff + '</b><div class="hint" style="margin:0">hari efektif (' + (five ? 'Senin–Jumat' : 'Senin–Sabtu') + ', tanpa libur)</div></div><div><b style="font-size:22px">' + hol + '</b><div class="hint" style="margin:0">hari libur di luar hari Minggu</div></div><div class="hint" style="margin:0;align-self:center">Jumlah hari sekolah per pekan dapat diubah di Pengaturan.</div></div>';
    var from = Y + '-07-01', to = (Y + 1) + '-06-30', rows = list.filter(function (e) { return e.start_date <= to && (e.end_date || e.start_date) >= from; }).sort(function (a, b) { return a.start_date.localeCompare(b.start_date); });
    $('#cal_list').innerHTML = tbl([{ h: 'Tanggal', f: function (e) { var s = new Date(e.start_date + 'T00:00:00'), t = new Date((e.end_date || e.start_date) + 'T00:00:00'); return '<b>' + (e.end_date && e.end_date !== e.start_date ? periodLabel(s, t) : HARI[s.getDay()] + ', ' + longDate(s)) + '</b>'; } }, { h: 'Libur / Agenda', f: function (e) { return esc(e.title) + (e.source ? '<div class="hint" style="margin:2px 0 0;font-size:11px">' + esc(e.source) + '</div>' : ''); } }, { h: 'Jenis', f: function (e) { return badge(CAL_TYPES[e.type][0], CAL_TYPES[e.type][1]); } }, { h: 'Kolom merah', f: function (e) { return e.is_holiday ? 'Ya' : '-'; }, c: 1 }].concat(isA ? [{ h: 'Aksi', f: function (e) { return '<button class="btn sm" data-e="' + e.id + '"><i class="fa-solid fa-pen"></i></button> <button class="btn sm btn-d" data-d="' + e.id + '"><i class="fa-solid fa-trash"></i></button>'; } }] : []), rows, { empty: 'Belum ada data pada tahun ajaran ini.' + (isA ? ' Klik “Muat Libur Nasional Resmi” untuk memuat libur 2026–2027.' : '') });
  }
  function load(force) { return safe(calLoad(force), 'Memuat kalender…').then(function (l) { list = l || []; draw(); }); }
  function edit(id) {
    var o = id ? list.filter(function (e) { return e.id === id; })[0] : { type: 'LIBUR_SEKOLAH', is_holiday: true };
    modal({
      title: id ? 'Ubah Agenda' : 'Tambah Libur / Agenda', body: formHtml(CAL_FIELDS, o),
      onOpen: function (m) { $('#f_type', m.el).onchange = function () { $('#f_is_holiday', m.el).checked = this.value !== 'KEGIATAN'; }; },
      onOk: function (m) { var d = readForm(m.body, CAL_FIELDS); if (id) d.id = id; return api('crudSave', { table: 'calendar_events', data: d }).then(function () { toast('Tersimpan.', 'ok'); return load(true); }); }
    });
  }
  $('#cal_prev').onclick = function () { Y--; draw(); }; $('#cal_next').onclick = function () { Y++; draw(); };
  if (isA) {
    $('#cal_add').onclick = function () { edit(); };
    $('#cal_seed').onclick = function () {
      confirmBox('Muat daftar libur nasional dan cuti bersama resmi (sisa 2026 dan seluruh 2027) dari SKB 3 Menteri? Data yang sudah ada tidak digandakan. Tanggal Idul Fitri/Idul Adha ditetapkan Menteri Agama — verifikasi bila ada perubahan.', function () { return api('calendarSeed').then(function (r) { toast(r.added + ' ditambahkan, ' + r.skipped + ' sudah ada.', 'ok'); return load(true); }); }, 'Muat');
    };
  }
  $('#cal_root').addEventListener('click', function (ev) {
    var e = ev.target.closest('[data-e]'), d = ev.target.closest('[data-d]');
    if (e) edit(e.dataset.e);
    if (d) confirmBox('Hapus agenda ini?', function () { return api('crudDelete', { table: 'calendar_events', id: d.dataset.d }).then(function () { return load(true); }); }, 'Hapus');
  });
  return load(true);
};

/* ====================================================================
   JADWAL PELAJARAN — tabel jam × hari, per guru / per kelas
   ==================================================================== */
var JD_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function jdCell(e, mode) {
  if (!e) return '<span class="jd-empty">+</span>';
  return '<div class="jd-sub">' + esc(e.subject_name) + '</div><div class="jd-who">' + esc(mode === 'teacher' ? e.class_name : e.teacher_name) + '</div>';
}
VIEWS.schedule = function () {
  var c = $('#content'), isA = S.boot.role === 'ADMIN', st = { mode: 'teacher', id: '' };
  try { var sv = JSON.parse(LS.getItem('se_jd') || '{}'); if (sv.mode) st.mode = sv.mode; if (sv.id) st.id = sv.id; } catch (e) {}
  c.innerHTML = '<div id="jd_root">' + pageHead('Jadwal Pelajaran', isA ? 'Semua guru dan kelas. Klik sel kosong untuk mengisi, klik sel terisi untuk mengubah atau menghapus.' : 'Jadwal mengajar Anda. Klik sel kosong untuk mengisi jadwal.',
    '<span class="badge b-green" id="jd_per"></span><button class="btn" id="jd_print"><i class="fa-solid fa-print"></i> Cetak (A4 / F4)</button>' + (isA ? '<button class="btn" id="jd_copy"><i class="fa-solid fa-copy"></i> Salin dari Semester Lain</button><button class="btn" id="jd_slots"><i class="fa-solid fa-clock"></i> Pengaturan Jam</button>' : '')) +
    '<div class="toolbar"><div style="min-width:130px"><label>Tampilan</label><select class="inp" id="jd_m">' + (isA ? '<option value="teacher">Per Guru</option><option value="class">Per Kelas</option>' : '<option value="teacher">Jadwal Saya</option>') + '</select></div><div style="min-width:240px"><label id="jd_lbl">Guru</label><select class="inp" id="jd_e"></select></div></div><div id="jd_info"></div><div id="jd_body"></div></div>';
  var D = null;
  function loadMeta() { return api('scheduleGet', { mode: st.mode, id: st.id }); }
  function options() {
    var list = st.mode === 'teacher' ? (D.teachers || []).map(function (t) { return { v: t.id, l: t.name }; }) : classList().map(function (k) { return { v: k.id, l: k.name }; });
    $('#jd_lbl').textContent = st.mode === 'teacher' ? 'Guru' : 'Kelas';
    $('#jd_e').innerHTML = opts(list, st.id || (D.entity && D.entity.id) || '', 'v', 'l');
    $('#jd_e').disabled = !isA;
  }
  function draw() {
    var slots = D.slots, days = D.days || 6, ent = D.entries, grid = {}, mode = D.mode;
    ent.forEach(function (e) { grid[e.day + '|' + e.jp_no] = e; });
    var head = '<tr><th style="width:110px">Jam</th>' + JD_DAYS.slice(0, days).map(function (d) { return '<th>' + d.toUpperCase() + '</th>'; }).join('') + '</tr>';
    var body = slots.map(function (s) {
      var lbl = s.type === 'ISTIRAHAT' ? '<span class="jd-br">' + esc(s.label) + ' (' + s.start_time + ' – ' + s.end_time + ')</span>' : '<b>' + esc(s.label) + '</b><div class="jd-time">' + s.start_time + ' – ' + s.end_time + '</div>';
      if (s.type === 'ISTIRAHAT') return '<tr class="jd-brr"><td>' + lbl + '</td><td colspan="' + days + '"></td></tr>';
      return '<tr><td>' + lbl + '</td>' + JD_DAYS.slice(0, days).map(function (_, i) { var e = grid[(i + 1) + '|' + s.jp_no]; return '<td class="jd-c ' + (e ? 'full' : 'free') + '" data-day="' + (i + 1) + '" data-jp="' + s.jp_no + '" data-id="' + (e ? e.id : '') + '">' + jdCell(e, mode) + '</td>'; }).join('') + '</tr>';
    }).join('');
    $('#jd_per').textContent = 'TP ' + D.period.academic_year + ' - ' + D.period.semester.toUpperCase();
    $('#jd_info').innerHTML = (D.entity ? '<div class="card" style="margin-bottom:10px;display:flex;gap:14px;flex-wrap:wrap;align-items:center"><b style="font-size:16px">' + esc(D.entity.name) + '</b>' + (mode === 'teacher' && D.entity.nip ? '<span class="hint" style="margin:0">NIP ' + esc(D.entity.nip) + '</span>' : '') + (mode === 'class' && D.entity.homeroom ? '<span class="hint" style="margin:0">Wali kelas: ' + esc(D.entity.homeroom) + '</span>' : '') + '<span class="hint" style="margin:0">' + ent.length + ' jam per pekan</span></div>' : '') +
      (ent.length || isA ? '' : '<div class="card empty" style="margin-bottom:10px"><i class="fa-regular fa-calendar"></i>Jadwal Anda belum diisi. Klik sel “+” pada tabel untuk mulai mengisi.</div>');
    $('#jd_body').innerHTML = '<div class="tw jd-tw"><table class="jd"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }
  function load() {
    // Mode kelas tanpa pilihan: otomatis memakai kelas pertama agar jadwal langsung tampil.
    if (st.mode === 'class' && !st.id) { var first = classList()[0]; st.id = first ? first.id : ''; }
    if (st.mode === 'class' && !st.id) { $('#jd_body').innerHTML = '<div class="card empty">Belum ada kelas. Tambahkan kelas di menu Master Data.</div>'; return Promise.resolve(); }
    return safe(loadMeta(), 'Memuat jadwal…').then(function (r) {
      if (!r) return; D = r; if (!st.id) st.id = (r.entity && r.entity.id) || ''; LS.setItem('se_jd', JSON.stringify({ mode: st.mode, id: st.id })); options(); draw();
    });
  }
  /** Dialog isi/ubah satu jam (atau blok beberapa jam berurutan). */
  function editCell(td) {
    var day = Number(td.dataset.day), jp = Number(td.dataset.jp), id = td.dataset.id, cur = D.entries.filter(function (e) { return e.id === id; })[0];
    var sub = (S.boot.subjects || []), cls = classList(), tch = D.teachers || [];
    var slotRow = D.slots.filter(function (s) { return s.type === 'JP' && s.jp_no === jp; })[0];
    var title = (cur ? 'Ubah' : 'Isi') + ' Jadwal — ' + JD_DAYS[day - 1] + ', ' + (slotRow ? slotRow.label : 'Jam ' + jp);
    var body = (isA ? '<label>Guru pengampu</label><select class="inp" id="jf_t">' + opts(tch.map(function (t) { return { v: t.id, l: t.name }; }), cur ? cur.teacher_id : (st.mode === 'teacher' ? st.id : ''), 'v', 'l', '— pilih guru —') + '</select>' : '') +
      '<div class="grid2"><div><label>Kelas</label><select class="inp" id="jf_c">' + opts(cls.map(function (k) { return { v: k.id, l: k.name }; }), cur ? cur.class_id : (st.mode === 'class' ? st.id : ''), 'v', 'l', '— pilih kelas —') + '</select></div>' +
      '<div><label>Mata pelajaran</label><select class="inp" id="jf_s">' + opts(sub.map(function (k) { return { v: k.id, l: k.name }; }), cur ? cur.subject_id : '', 'v', 'l', '— pilih mapel —') + '</select></div></div>' +
      (cur ? '' : '<label>Jumlah jam berurutan</label><input type="number" class="inp" id="jf_n" min="1" max="6" value="1"><div class="hint">2 jam berurutan dapat melintasi istirahat. Jika ada yang bentrok, tidak ada jam yang disimpan.</div>') +
      (cur ? '<div style="margin-top:8px"><button class="btn sm btn-d" id="jf_del" type="button"><i class="fa-solid fa-trash"></i> Hapus jam ini</button>' + '<button class="btn sm btn-d" id="jf_delb" type="button" style="margin-left:6px"><i class="fa-solid fa-trash"></i> Hapus seluruh blok</button></div>' : '');
    var m = modal({
      title: title, body: body, okText: cur ? 'Simpan Perubahan' : 'Simpan Jadwal',
      onOpen: function (mm) {
        var del = $('#jf_del', mm.el); if (del) del.onclick = function () { mm.close(); safe(api('scheduleDelete', { id: id }), 'Menghapus…').then(function (r) { if (r) { toast('Jam dihapus.', 'ok'); load(); } }); };
        var delb = $('#jf_delb', mm.el); if (delb) delb.onclick = function () { mm.close(); safe(api('scheduleDelete', { id: id, block: true }), 'Menghapus…').then(function (r) { if (r) { toast(r.deleted + ' jam dihapus.', 'ok'); load(); } }); };
      },
      onOk: function (mm) {
        var t = isA ? $('#jf_t', mm.el).value : S.boot.userId || S.boot.me || '', cl = $('#jf_c', mm.el).value, sb = $('#jf_s', mm.el).value;
        if (isA && !t) throw new Error('Pilih guru pengampu.'); if (!cl) throw new Error('Pilih kelas.'); if (!sb) throw new Error('Pilih mata pelajaran.');
        var payload = cur ? { id: id, class_id: cl, subject_id: sb, teacher_id: t } : { teacher_id: t, class_id: cl, subject_id: sb, day: day, jp_no: jp, count: Number(($('#jf_n', mm.el) || { value: 1 }).value) || 1 };
        if (!isA) delete payload.teacher_id;
        return api('scheduleSave', payload).then(function () { toast(cur ? 'Jadwal diubah.' : 'Jadwal tersimpan.', 'ok'); return load(); });
      }
    });
  }
  $('#jd_m').onchange = function () { st.mode = this.value; st.id = (st.mode === 'teacher' && D && D.entity && D.entity.id && isA) ? '' : ''; load(); };
  $('#jd_e').onchange = function () { st.id = this.value; load(); };
  $('#jd_body').addEventListener('click', function (ev) { var td = ev.target.closest('td.jd-c'); if (td) editCell(td); });
  $('#jd_print').onclick = function () { if (!D) return; var h = schedulePrintHtml(D); printHtml(h, true, 'Jadwal-' + (D.entity ? D.entity.name : '')); };
  if (isA) {
    $('#jd_copy').onclick = function () {
      api('scheduleGet', {}).then(function (r) {
        var per = (r.periods || []).filter(function (p) { return !(p.academic_year === r.period.academic_year && p.semester === r.period.semester) && p.count > 0; });
        if (!per.length) return toast('Belum ada jadwal pada semester lain.', 'err');
        modal({ title: 'Salin Jadwal dari Semester Lain', body: '<label>Sumber</label><select class="inp" id="cp_s">' + opts(per.map(function (p) { return { v: p.academic_year + '|' + p.semester, l: p.academic_year + ' — ' + p.semester + ' (' + p.count + ' jam)' }; }), '', 'v', 'l', '— pilih —') + '</select><div class="hint">Salin ke TP ' + esc(r.period.academic_year) + ' ' + esc(r.period.semester) + '. Jam yang bentrok atau tidak tersedia dilewati.</div>',
          onOk: function (mm) { var v = $('#cp_s', mm.el).value; if (!v) throw new Error('Pilih sumber.'); var a = v.split('|'); return api('scheduleCopy', { from_year: a[0], from_semester: a[1] }).then(function (x) { toast(x.copied + ' jam disalin, ' + x.skipped + ' dilewati.', 'ok'); load(); }); } });
      }).catch(function (e) { toast(e.message, 'err'); });
    };
    $('#jd_slots').onclick = function () { slotsModal(D.slots, load); };
  }
  return load();
};
/** Cetakan Jadwal (A4/F4 lanskap) dengan kop sekolah. */
function schedulePrintHtml(D) {
  var sch = S.boot.school || {}, days = D.days || 6, grid = {}, mode = D.mode;
  D.entries.forEach(function (e) { grid[e.day + '|' + e.jp_no] = e; });
  var head = '<tr><th style="width:90px">Jam</th>' + JD_DAYS.slice(0, days).map(function (d) { return '<th>' + d + '</th>'; }).join('') + '</tr>';
  var rows = D.slots.map(function (s) {
    if (s.type === 'ISTIRAHAT') return '<tr><td style="background:#fef9c3;font-weight:700">' + esc(s.label) + '<br><span style="font-weight:400">' + s.start_time + '–' + s.end_time + '</span></td><td colspan="' + days + '" style="background:#fef9c3;text-align:center;font-weight:700;letter-spacing:.1em">ISTIRAHAT</td></tr>';
    return '<tr><td><b>' + esc(s.label) + '</b><br><span style="font-size:9px">' + s.start_time + '–' + s.end_time + '</span></td>' + JD_DAYS.slice(0, days).map(function (_, i) { var e = grid[(i + 1) + '|' + s.jp_no]; return '<td style="text-align:center;height:34px">' + (e ? '<b>' + esc(e.subject_name) + '</b><br>' + esc(mode === 'teacher' ? e.class_name : e.teacher_name) : '') + '</td>'; }).join('') + '</tr>';
  }).join('');
  var who = D.entity ? D.entity.name : '';
  return kop(sch) + '<div style="text-align:center;font-weight:800;font-size:14px">JADWAL PELAJARAN ' + (mode === 'teacher' ? '(PER GURU)' : '(PER KELAS)') + '</div><div style="text-align:center;font-size:12px;margin-bottom:8px">Tahun Pelajaran ' + esc(D.period.academic_year) + ' — Semester ' + esc(D.period.semester) + '</div>' +
    '<table style="border:0;font-size:12px;margin-bottom:6px"><tr><td style="border:0;padding:1px 10px 1px 0">' + (mode === 'teacher' ? 'Nama Guru' : 'Kelas') + '</td><td style="border:0">: <b>' + esc(who) + '</b></td></tr>' + (mode === 'teacher' && D.entity.nip ? '<tr><td style="border:0;padding:1px 10px 1px 0">NIP</td><td style="border:0">: ' + esc(D.entity.nip) + '</td></tr>' : '') + (mode === 'class' && D.entity.homeroom ? '<tr><td style="border:0;padding:1px 10px 1px 0">Wali Kelas</td><td style="border:0">: ' + esc(D.entity.homeroom) + '</td></tr>' : '') + '</table>' +
    '<table class="dt" style="table-layout:fixed"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>' +
    '' + sigBlock({ rightLabel: 'Wali Kelas', name: '', nip: '' }) + '';
}
/** Pengaturan jam pelajaran (admin): daftar baris JP dan istirahat, validasi di server. */
function slotsModal(slots, done) {
  var rows = slots.map(function (s) { return { type: s.type, start: s.start_time, end: s.end_time, label: s.type === 'ISTIRAHAT' ? s.label : '' }; });
  var draw = function (el) {
    $('#sl_list', el).innerHTML = rows.map(function (r, i) { return '<div class="orow" style="align-items:center"><span class="n">' + (i + 1) + '</span><select class="inp sm" data-k="type" data-i="' + i + '" style="width:120px"><option value="JP"' + (r.type === 'JP' ? ' selected' : '') + '>Jam pelajaran</option><option value="ISTIRAHAT"' + (r.type === 'ISTIRAHAT' ? ' selected' : '') + '>Istirahat</option></select><input class="inp sm" data-k="start" data-i="' + i + '" value="' + esc(r.start) + '" placeholder="07:00" style="width:90px"><span>–</span><input class="inp sm" data-k="end" data-i="' + i + '" value="' + esc(r.end) + '" placeholder="07:40" style="width:90px"><input class="inp sm" data-k="label" data-i="' + i + '" value="' + esc(r.label) + '" placeholder="Nama istirahat (opsional)" style="flex:1"><button class="ico" type="button" data-rm="' + i + '">×</button></div>'; }).join('');
  };
  var m = modal({
    title: 'Pengaturan Jam Pelajaran', wide: 1, okText: 'Simpan Jam',
    body: '<p class="hint" style="margin-top:12px">Format jam HH:MM. Jam pelajaran dinomori otomatis (Jam 1, 2, …) mengikuti urutan waktu. Istirahat tidak diberi nomor. Jika jumlah JP dikurangi dan ada jadwal di jam yang dihapus, sistem meminta konfirmasi.</p><div id="sl_list"></div><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" type="button" id="sl_add">+ Jam pelajaran</button><button class="btn sm" type="button" id="sl_addb">+ Istirahat</button><button class="btn sm" type="button" id="sl_def">Kembalikan bawaan</button></div>',
    onOpen: function (mm) {
      draw(mm.el);
      mm.el.addEventListener('input', function (ev) { var t = ev.target; if (t.dataset && t.dataset.k) rows[Number(t.dataset.i)][t.dataset.k] = t.value; });
      mm.el.addEventListener('change', function (ev) { var t = ev.target; if (t.dataset && t.dataset.k === 'type') { rows[Number(t.dataset.i)].type = t.value; draw(mm.el); } });
      mm.el.addEventListener('click', function (ev) {
        var rm = ev.target.closest('[data-rm]'); if (rm) { rows.splice(Number(rm.dataset.rm), 1); draw(mm.el); return; }
        if (ev.target.closest('#sl_add')) { var last = rows[rows.length - 1]; rows.push({ type: 'JP', start: last ? last.end : '07:00', end: '', label: '' }); draw(mm.el); }
        if (ev.target.closest('#sl_addb')) { var l2 = rows[rows.length - 1]; rows.push({ type: 'ISTIRAHAT', start: l2 ? l2.end : '09:00', end: '', label: '' }); draw(mm.el); }
        if (ev.target.closest('#sl_def')) { rows.length = 0; [['JP', '07:00', '07:40'], ['JP', '07:40', '08:20'], ['JP', '08:20', '09:00'], ['ISTIRAHAT', '09:00', '09:30'], ['JP', '09:30', '10:10'], ['JP', '10:10', '10:50'], ['JP', '10:50', '11:30'], ['ISTIRAHAT', '11:30', '12:00'], ['JP', '12:00', '12:40'], ['JP', '12:40', '13:20']].forEach(function (d) { rows.push({ type: d[0], start: d[1], end: d[2], label: '' }); }); draw(mm.el); }
      });
    },
    onOk: function () {
      var send = function (force) { return api('slotsSave', { slots: rows, force: force }); };
      return send(false).then(function (r) { toast('Jam pelajaran disimpan (' + r.slots.filter(function (x) { return x.type === 'JP'; }).length + ' JP).', 'ok'); done(); })
        .catch(function (e) {
          if (!/^ORPHAN:/.test(e.message)) throw e;
          confirmBox(esc(e.message.replace(/^ORPHAN:/, '')), function () { return send(true).then(function (r) { toast('Jam disimpan; ' + r.removed + ' jadwal di jam yang dihapus dikeluarkan.', 'ok'); done(); }); }, 'Hapus & simpan');
          return false;
        });
    }
  });
}

/* ====================================================================
   RAPOR & LEGER NILAI — leger per kelas, rapor per siswa
   ==================================================================== */
VIEWS.pemantauan = function () {
  var c = $('#content'), isA = S.boot.role === 'ADMIN', month = monthNow();
  c.innerHTML = '<div id="pm_root">' + pageHead('Pemantauan Sekolah', 'Kelengkapan jurnal, presensi, dan nilai setiap guru pada bulan terpilih. Hanya untuk melihat; tidak mengubah data.',
    '<button class="btn" id="pm_pr"><i class="fa-solid fa-print"></i> Cetak</button>') + '<div class="toolbar"><div><label>Bulan</label><input type="month" class="inp" id="pm_m" value="' + month + '"></div></div><div id="pm_body"></div>' + (isA ? '<div id="pm_notif" style="margin-top:18px"></div>' : '') + '</div>';
  function draw(d) {
    var t = d.totals;
    $('#pm_body').innerHTML = '<div class="grid4" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:12px">' + [['Guru aktif', t.guru, '#4f46e5'], ['Perlu perhatian', t.perhatian, t.perhatian ? '#dc2626' : '#16a34a'], ['Jurnal bulan ini', t.jurnal, '#0ea5e9'], ['Siswa alpa ≥ ' + t.batas_alpa + 'x', t.siswa_alpa, t.siswa_alpa ? '#f59e0b' : '#16a34a']].map(function (x) { return '<div class="sc"><div class="ic" style="background:' + x[2] + '"><i class="fa-solid fa-chart-simple"></i></div><div><b>' + x[1] + '</b><span>' + x[0] + '</span></div></div>'; }).join('') + '</div>' +
      '<h3 style="margin:6px 0 8px">Kelengkapan per guru</h3>' + tbl([
        { h: 'Guru', f: function (g) { return '<b>' + esc(g.name) + '</b><div class="hint" style="margin:0">' + esc(g.nip) + '</div>'; } },
        { h: 'Jurnal', f: function (g) { return g.jurnal; }, c: 1 }, { h: 'Hari mengajar', f: function (g) { return g.hari; }, c: 1 },
        { h: 'Lembar nilai', f: function (g) { return g.lembar; }, c: 1 }, { h: 'Belum lengkap', f: function (g) { return g.lembar_kosong; }, c: 1 },
        { h: 'Status', f: function (g) { return badge(g.status, g.perhatian ? 'red' : 'green'); } }], d.guru, { empty: 'Belum ada guru aktif.' }) +
      '<h3 style="margin:18px 0 8px">Siswa dengan alpa berulang bulan ini</h3>' + tbl([
        { h: 'Siswa', f: function (s) { return '<b>' + esc(s.name) + '</b>'; } }, { h: 'Kelas', f: function (s) { return esc(s.kelas); } },
        { h: 'Alpa', f: function (s) { return s.alpa; }, c: 1 }, { h: 'Nomor wali', f: function (s) { return s.wali === 'ada' ? badge('ada', 'green') : badge('tidak ada', 'gray'); } }], d.siswa_alpa, { empty: 'Tidak ada siswa yang mencapai batas alpa bulan ini.' });
  }
  function load() { var m = $('#pm_m').value; return safe(api('pemantauan', { month: m }), 'Memuat pemantauan…').then(function (d) { if (d) { draw(d); if (isA) loadNotif(); } }); }
  function loadNotif() {
    var box = $('#pm_notif'); if (!box) return;
    api('notifList', {}).then(function (list) {
      var n = list.length, menunggu = list.filter(function (x) { return x.status === 'MENUNGGU' || x.status === 'GAGAL'; }).length;
      box.innerHTML = '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div><h3>Notifikasi Wali (WhatsApp)</h3><div class="hint" style="margin:2px 0 0">Antrian dibuat otomatis untuk siswa yang alpa berulang. ' + menunggu + ' menunggu dikirim.</div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="nt_build"><i class="fa-solid fa-list-check"></i> Susun Antrian</button><button class="btn sm btn-p" id="nt_send"><i class="fa-solid fa-paper-plane"></i> Kirim Antrian</button></div></div>' +
        tbl([{ h: 'Siswa', f: function (x) { return '<b>' + esc(x.student_name) + '</b><div class="hint" style="margin:0">' + esc(x.class_name) + '</div>'; } }, { h: 'Jenis', f: function (x) { return badge(x.type, 'indigo'); } }, { h: 'Nomor', f: function (x) { return '<code>' + esc(x.phone) + '</code>'; } }, { h: 'Pesan', f: function (x) { return '<div style="max-width:380px;font-size:12px">' + esc(x.message) + '</div>'; } }, { h: 'Status', f: function (x) { return badge(x.status, x.status === 'TERKIRIM' ? 'green' : (x.status === 'GAGAL' ? 'red' : 'amber')) + (x.error ? '<div class="hint" style="margin:2px 0 0">' + esc(x.error) + '</div>' : ''); } }], list, { empty: 'Belum ada antrian. Klik “Susun Antrian”.' }) + '</div>';
      $('#nt_build').onclick = function () { safe(api('notifBuild', {}), 'Menyusun antrian…').then(function (r) { if (r) { toast(r.added + ' pesan masuk antrian' + (r.skipped_no_phone ? ', ' + r.skipped_no_phone + ' siswa tanpa nomor wali dilewati' : '') + '.', 'ok'); loadNotif(); } }); };
      $('#nt_send').onclick = function () { confirmBox('Kirim ' + menunggu + ' pesan ke wali lewat penyedia WhatsApp yang diatur di Pengaturan?', function () { return safe(api('notifSend', {}), 'Mengirim…').then(function (r) { if (r) { toast(r.sent + ' terkirim, ' + r.failed + ' gagal.', r.failed ? 'err' : 'ok'); loadNotif(); } }); }, 'Kirim'); };
    }).catch(function (e) { box.innerHTML = '<div class="hint" style="color:#b91c1c">' + esc(e.message) + '</div>'; });
  }
  $('#pm_m').onchange = load; $('#pm_pr').onclick = function () { printHtml(pemantauanPrint(), true, 'Pemantauan-' + $('#pm_m').value); };
  function pemantauanPrint() { return $('#pm_body').innerHTML; }
  return load();
};
VIEWS.leger = function () {
  var c = $('#content'), st = { c: '', tab: 'leger', s: '' }, L = null, R = null;
  try { var sv = JSON.parse(LS.getItem('se_leger') || '{}'); st.c = sv.c || ''; st.tab = sv.tab || 'leger'; st.s = sv.s || ''; } catch (e) {}
  c.innerHTML = '<div id="lg_root">' + pageHead('Rapor & Leger Nilai', 'Leger memuat nilai akhir semua mapel per kelas dari lembar Penilaian. Rapor per siswa dibuat dari leger, dengan deskripsi capaian otomatis dan catatan wali kelas.',
    '<span class="badge b-green" id="lg_per"></span><button class="btn" id="lg_pr" disabled><i class="fa-solid fa-print"></i> Cetak / PDF</button><button class="btn" id="lg_xl" disabled><i class="fa-solid fa-file-excel"></i> Excel</button>') +
    '<div class="tabs" id="lg_tabs" style="max-width:360px"><button data-t="leger" class="on">Leger Kelas</button><button data-t="rapor">Rapor Siswa</button></div>' +
    '<div class="toolbar"><div style="min-width:200px"><label>Kelas</label><select class="inp" id="lg_c">' + opts(classList(), st.c, 'id', 'name', '— pilih kelas —') + '</select></div><div style="min-width:240px;display:none" id="lg_sw"><label>Siswa</label><select class="inp" id="lg_s"></select></div></div><div id="lg_body"></div></div>';
  function periodOf() { var p = (S.boot.school || {}); return { y: p.academic_year || '', s: p.semester || 'Ganjil' }; }
  function setPer() { var p = periodOf(); $('#lg_per').textContent = 'TP ' + p.y + ' - ' + p.s.toUpperCase(); }
  function save() { LS.setItem('se_leger', JSON.stringify({ c: st.c, tab: st.tab, s: st.s })); }
  function drawLeger() {
    if (!L) { $('#lg_body').innerHTML = '<div class="card empty"><i class="fa-solid fa-table-list"></i>Pilih kelas untuk menampilkan leger.</div>'; return; }
    var head = '<tr><th style="width:36px">No</th><th style="width:90px">NIS</th><th>Nama</th>' + L.subjects.map(function (s) { return '<th class="c" style="min-width:90px"><div style="font-size:10px">' + esc(s.name) + '</div><div style="font-weight:400;font-size:10px;color:#64748b">KKM ' + s.kkm + '</div></th>'; }).join('') + '<th class="c">Rata-rata</th><th class="c">Tuntas</th><th class="c">Rank</th></tr>';
    var body = L.rows.map(function (r, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.nis) + '</td><td><b>' + esc(r.name) + '</b></td>' + r.cells.map(function (x) { var s = L.subjects.filter(function (q) { return q.subject_id === x.subject_id; })[0]; var bad = x.final !== null && x.final !== undefined && Number(x.final) < s.kkm; return '<td class="c" style="' + (bad ? 'color:#dc2626;font-weight:700' : '') + '">' + (x.final === null || x.final === undefined ? '<span style="color:#cbd5e1">–</span>' : x.final) + '</td>'; }).join('') + '<td class="c"><b>' + (r.avg === null ? '–' : r.avg) + '</b></td><td class="c">' + r.tuntas + '/' + L.subjects.length + '</td><td class="c">' + (r.rank || '–') + '</td></tr>';
    }).join('');
    $('#lg_body').innerHTML = '<div class="card" style="margin-bottom:10px;display:flex;gap:14px;flex-wrap:wrap"><b>' + esc(L.class.name) + '</b><span class="hint" style="margin:0">Wali kelas: ' + esc(L.class.homeroom || '-') + '</span><span class="hint" style="margin:0">' + L.rows.length + ' siswa · ' + L.ranked + ' punya nilai' + (L.empty_students ? ' · ' + L.empty_students + ' belum ada nilai' : '') + '</span></div>' +
      (L.subjects.length ? '<div class="tw"><table class="tb"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' : '<div class="card empty">Belum ada lembar nilai untuk kelas ini. Isi nilai di menu Penilaian lebih dulu.</div>');
  }
  function drawRapor() {
    if (!R) { $('#lg_body').innerHTML = '<div class="card empty"><i class="fa-solid fa-id-card"></i>Pilih kelas lalu siswa untuk menampilkan rapor.</div>'; return; }
    var sch = R.school || {};
    $('#lg_body').innerHTML = '<div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;align-items:flex-start"><div><b style="font-size:16px">' + esc(R.student.name) + '</b><div class="hint" style="margin:2px 0 0">NIS ' + esc(R.student.nis) + ' · NISN ' + esc(R.student.nisn || '-') + ' · Kelas ' + esc(R.student.class_name) + '</div></div><div class="hint" style="margin:0">Semester ' + esc(R.semester) + ' · TA ' + esc(R.academic_year) + '</div></div>' +
      '<div class="tw" style="margin-top:12px"><table class="tb"><thead><tr><th>No</th><th>Mata Pelajaran</th><th class="c">KKM</th><th class="c">Nilai Akhir</th><th>Ketercapaian</th><th>Deskripsi Capaian</th></tr></thead><tbody>' + R.items.map(function (it, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(it.name) + '</td><td class="c">' + it.kkm + '</td><td class="c"><b>' + (it.final === null ? '–' : it.final) + '</b></td><td>' + (it.status ? badge(it.status, it.status === 'TUNTAS' ? 'green' : 'red') : '-') + '</td><td style="font-size:12px">' + esc(it.desc) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="grid2" style="margin-top:14px"><div><label>Catatan wali kelas</label><textarea class="inp" id="rp_note" rows="3">' + esc(R.note || '') + '</textarea><label>Sikap / perilaku</label><input class="inp" id="rp_att" value="' + esc(R.attitude || '') + '"><label>Ekstrakurikuler</label><input class="inp" id="rp_ekskul" value="' + esc(R.ekskul || '') + '"></div>' +
      '<div><label>Ketidakhadiran</label><div class="grid3"><div><label>Sakit</label><input type="number" min="0" class="inp" id="rp_s" value="' + ((R.absen || {}).S || 0) + '"></div><div><label>Izin</label><input type="number" min="0" class="inp" id="rp_i" value="' + ((R.absen || {}).I || 0) + '"></div><div><label>Alpa</label><input type="number" min="0" class="inp" id="rp_a" value="' + ((R.absen || {}).A || 0) + '"></div></div><div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-p" id="rp_sv"><i class="fa-solid fa-floppy-disk"></i> Simpan Catatan</button><button class="btn" id="rp_pr"><i class="fa-solid fa-print"></i> Cetak Rapor Siswa</button></div></div></div></div>';
    $('#rp_sv').onclick = function () { safe(api('raporSave', { student_id: R.student.id, note: $('#rp_note').value, attitude: $('#rp_att').value, ekskul: $('#rp_ekskul').value, absen: { S: $('#rp_s').value, I: $('#rp_i').value, A: $('#rp_a').value } }), 'Menyimpan…').then(function (r) { if (r) toast('Catatan rapor tersimpan.', 'ok'); }); };
    $('#rp_pr').onclick = function () { printHtml(raporPrintHtml(R), false, 'Rapor-' + R.student.name); };
  }
  function loadLeger() {
    if (!st.c) { L = null; drawLeger(); return Promise.resolve(); }
    return safe(api('legerGet', { class_id: st.c }), 'Menyusun leger…').then(function (r) { if (!r) return; L = r; drawLeger(); $('#lg_pr').disabled = $('#lg_xl').disabled = !L.subjects.length; });
  }
  function loadRapor() {
    if (!st.s) { R = null; drawRapor(); return Promise.resolve(); }
    return safe(api('raporGet', { student_id: st.s }), 'Menyusun rapor…').then(function (r) { if (!r) return; R = r; drawRapor(); $('#lg_pr').disabled = false; });
  }
  function fillStudents() {
    if (!st.c) { $('#lg_sw').style.display = 'none'; return Promise.resolve(); }
    return api('crudList', { table: 'students', filter: { class_id: st.c } }).then(function (l) {
      l.sort(function (a, b) { return a.name.localeCompare(b.name, 'id'); });
      if (!st.s || !l.some(function (x) { return x.id === st.s; })) st.s = l[0] ? l[0].id : '';
      $('#lg_s').innerHTML = opts(l.map(function (x) { return { v: x.id, l: x.name + ' (' + x.nis + ')' }; }), st.s, 'v', 'l');
    });
  }
  function setTab(t) {
    st.tab = t; $$('#lg_tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === t); });
    $('#lg_sw').style.display = t === 'rapor' ? '' : 'none'; $('#lg_xl').style.display = t === 'leger' ? '' : 'none';
    save();
    if (t === 'leger') loadLeger(); else fillStudents().then(loadRapor);
  }
  $('#lg_tabs').onclick = function (ev) { var b = ev.target.closest('button[data-t]'); if (b) setTab(b.dataset.t); };
  if (S.boot.role === 'KEPSEK') { $('#lg_tabs').style.display = 'none'; st.tab = 'leger'; }   // Kepala Sekolah: hanya leger (baca)
  $('#lg_c').onchange = function () { st.c = this.value; st.s = ''; save(); if (st.tab === 'leger') loadLeger(); else fillStudents().then(loadRapor); };
  $('#lg_s').onchange = function () { st.s = this.value; save(); loadRapor(); };
  $('#lg_pr').onclick = function () {
    if (st.tab === 'leger' && L) printHtml(legerPrintHtml(L), true, 'Leger-' + L.class.name + '-' + L.semester);
    else if (R) printHtml(raporPrintHtml(R), false, 'Rapor-' + R.student.name);
  };
  $('#lg_xl').onclick = function () { if (L) exportXls('Leger-' + L.class.name + '-' + L.semester, legerPrintHtml(L)); };
  setPer(); setTab(st.tab);
  return Promise.resolve();
};
function legerPrintHtml(L) {
  var sch = L.school || {};
  return kop(sch) + '<div style="text-align:center;font-weight:800;font-size:14px">LEGER NILAI SISWA</div><div style="text-align:center;font-size:12px;margin-bottom:8px">Kelas ' + esc(L.class.name) + ' · Semester ' + esc(L.semester) + ' · Tahun Ajaran ' + esc(L.academic_year) + '</div>' +
    '<table class="dt"><thead><tr><th>No</th><th>NIS</th><th>Nama</th>' + L.subjects.map(function (s) { return '<th>' + esc(s.name) + '<br><span style="font-weight:400">KKM ' + s.kkm + '</span></th>'; }).join('') + '<th>Rata-rata</th><th>Rank</th></tr></thead><tbody>' +
    L.rows.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.nis) + '</td><td>' + esc(r.name) + '</td>' + r.cells.map(function (x) { return '<td style="text-align:center">' + (x.final === null || x.final === undefined ? '' : x.final) + '</td>'; }).join('') + '<td style="text-align:center"><b>' + (r.avg === null ? '' : r.avg) + '</b></td><td style="text-align:center">' + (r.rank || '') + '</td></tr>'; }).join('') +
    '</tbody></table>' + '' + sigBlock({ rightLabel: 'Wali Kelas', name: '', nip: '' }) + '';
}
function raporPrintHtml(R) {
  var sch = R.school || {};
  return kop(sch) + '<div style="text-align:center;font-weight:800;font-size:14px">LAPORAN HASIL BELAJAR (RAPOR)</div><div style="text-align:center;font-size:12px;margin-bottom:10px">Semester ' + esc(R.semester) + ' · Tahun Ajaran ' + esc(R.academic_year) + '</div>' +
    '<table style="border:0;font-size:12px;margin-bottom:8px"><tr><td style="border:0;padding:1px 10px 1px 0">Nama</td><td style="border:0">: <b>' + esc(R.student.name) + '</b></td></tr><tr><td style="border:0;padding:1px 10px 1px 0">NIS / NISN</td><td style="border:0">: ' + esc(R.student.nis) + ' / ' + esc(R.student.nisn || '-') + '</td></tr><tr><td style="border:0;padding:1px 10px 1px 0">Kelas</td><td style="border:0">: ' + esc(R.student.class_name) + '</td></tr></table>' +
    '<h4 style="margin:6px 0 4px">A. Capaian Akademik</h4><table class="dt"><thead><tr><th>No</th><th>Mata Pelajaran</th><th>KKM</th><th>Nilai Akhir</th><th>Ketercapaian</th><th>Deskripsi Capaian</th></tr></thead><tbody>' + R.items.map(function (it, i) { return '<tr><td style="text-align:center">' + (i + 1) + '</td><td>' + esc(it.name) + '</td><td style="text-align:center">' + it.kkm + '</td><td style="text-align:center"><b>' + (it.final === null ? '–' : it.final) + '</b></td><td style="text-align:center">' + esc(it.status || '-') + '</td><td>' + esc(it.desc) + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<h4 style="margin:10px 0 4px">B. Sikap dan Ekstrakurikuler</h4><table class="dt"><tbody><tr><td style="width:30%">Sikap / perilaku</td><td>' + esc(R.attitude || '-') + '</td></tr><tr><td>Ekstrakurikuler</td><td>' + esc(R.ekskul || '-') + '</td></tr></tbody></table>' +
    '<h4 style="margin:10px 0 4px">C. Ketidakhadiran</h4><table class="dt"><tbody><tr><td>Sakit</td><td>' + ((R.absen || {}).S || 0) + ' hari</td><td>Izin</td><td>' + ((R.absen || {}).I || 0) + ' hari</td><td>Alpa</td><td>' + ((R.absen || {}).A || 0) + ' hari</td></tr></tbody></table>' +
    '<h4 style="margin:10px 0 4px">D. Catatan Wali Kelas</h4><div style="border:1px solid #64748b;border-radius:6px;padding:8px;min-height:50px">' + esc(R.note || '-') + '</div>' +
    '<table style="border:0;width:100%;margin-top:18px;font-size:12px"><tr><td style="border:0;width:50%">Mengetahui,<br>Orang Tua/Wali<br><br><br><br><br>.........................................</td><td style="border:0;padding-left:40px">' + esc(sch.city || '') + ', ' + longDate(new Date()) + '<br>Wali Kelas ' + esc(R.student.class_name) + '<br><br><br><br><br><b><u>' + esc(R.homeroom || '................................') + '</u></b><br>NIP. ' + esc(R.homeroom_nip || '') + '</td></tr></table>';
}

/* ====================================================================
   BACKUP & PEMULIHAN — menu khusus administrator
   ==================================================================== */
function safeZipEntryName(name, idx) {
  return String(idx + 1).padStart(2, '0') + '-' + String(name || 'sheet').replace(/[^a-zA-Z0-9_-]/g, '_') + '.json';
}
function readLocalBackupData() {
  var kv = {}, ls = {};
  try {
    var gUrl = LS.getItem('se26_gas_url'), gTheme = LS.getItem('se26_theme');
    if (gUrl) ls.se26_gas_url = gUrl;
    if (gTheme) ls.se26_theme = gTheme;
  } catch (e) {}
  if (!global.indexedDB) {
    try {
      for (var i = 0; i < LS.length; i++) {
        var k = LS.key(i);
        if (k && k.indexOf('idb_') === 0) kv[k.slice(4)] = JSON.parse(LS.getItem(k));
      }
    } catch (e) {}
    return Promise.resolve({ idb_kv: kv, ls: ls });
  }
  return new Promise(function (resolve) {
    var settled = false;
    function done() { if (!settled) { settled = true; clearTimeout(tm); resolve({ idb_kv: kv, ls: ls }); } }
    var tm = setTimeout(done, 1200);
    try {
      var req = global.indexedDB.open('SmartEdu26DB', 1);
      req.onupgradeneeded = function (ev) {
        try {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'k' });
        } catch (e) {}
      };
      req.onblocked = done;
      req.onsuccess = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains('kv')) { try { db.close(); } catch (e) {} done(); return; }
        try {
          var tx = db.transaction('kv', 'readonly'), g = tx.objectStore('kv').getAll();
          g.onsuccess = function () {
            (g.result || []).forEach(function (it) { if (it && it.k) kv[it.k] = it.v; });
            try { db.close(); } catch (e) {}
            done();
          };
          g.onerror = function () { try { db.close(); } catch (e) {} done(); };
        } catch (e) { try { db.close(); } catch (x) {} done(); }
      };
      req.onerror = done;
    } catch (e) { done(); }
  });
}
function restoreLocalBackupData(localObj) {
  if (!localObj || typeof localObj !== 'object') return Promise.resolve(false);
  var tasks = [], kv = localObj.idb_kv || {}, ls = localObj.ls || {};
  Object.keys(kv).forEach(function (k) {
    if (global.SEStorage && global.SEStorage.set) tasks.push(global.SEStorage.set(k, kv[k]));
    else try { LS.setItem('idb_' + k, JSON.stringify(kv[k])); } catch (e) {}
  });
  try {
    if (ls.se26_theme) LS.setItem('se26_theme', ls.se26_theme);
    if (ls.se26_gas_url && !LS.getItem('se26_gas_url')) LS.setItem('se26_gas_url', ls.se26_gas_url);
  } catch (e) {}
  return new Promise(function (resolve) {
    var tm = setTimeout(function () { resolve(false); }, 1500);
    Promise.all(tasks).then(function () { clearTimeout(tm); resolve(true); }, function () { clearTimeout(tm); resolve(false); });
  });
}
function backupGroupLabel(g) {
  if (g === 'smartedu') return 'SmartEdu';
  if (g === 'ljk') return 'Koreksi LJK';
  if (g === 'rekap') return 'Rekap LJK';
  return 'Lainnya';
}
function parseAllBackupFile(file) {
  var isZip = /\.zip$/i.test(file.name || '');
  if (isZip) {
    return Promise.all([file.arrayBuffer(), ensureLibs(['jszip'])]).then(function (arr) {
      if (!global.JSZip) throw new Error('Pustaka ZIP belum termuat di aplikasi.');
      return global.JSZip.loadAsync(arr[0]).then(function (zip) {
        var manFile = zip.file('manifest.json');
        if (!manFile) throw new Error('Berkas ZIP tidak valid (manifest.json tidak ditemukan).');
        return manFile.async('string').then(function (mTxt) {
          var manifest = JSON.parse(mTxt);
          if (!manifest || manifest.app !== 'smartedu-26') throw new Error('Berkas ZIP bukan cadangan SmartEdu 26.');
          var entryList = Array.isArray(manifest.entries) ? manifest.entries : Object.keys(zip.files).filter(function (k) { return /^sheets\/.+\.json$/i.test(k); }).map(function (k) { return { file: k }; });
          var jobs = entryList.map(function (ent) {
            var zf = zip.file(ent.file);
            if (!zf) return Promise.resolve(null);
            return zf.async('string').then(function (sTxt) { return JSON.parse(sTxt); });
          });
          var locFile = zip.file('local-device.json');
          var locJob = locFile ? locFile.async('string').then(function (lTxt) { try { return JSON.parse(lTxt); } catch (e) { return null; } }) : Promise.resolve(null);
          return Promise.all([Promise.all(jobs), locJob]).then(function (res) {
            var sheetList = res[0].filter(Boolean);
            return { meta: manifest.meta || manifest, sheetList: sheetList, local: res[1] };
          });
        });
      });
    });
  }
  return file.text().then(function (txt) {
    var obj;
    try { obj = JSON.parse(txt); } catch (e) { throw new Error('Berkas JSON tidak dapat dibaca (format rusak).'); }
    if (obj && obj.app === 'koreksi-ljk') throw new Error('Ini adalah berkas cadangan khusus LJK lokal. Pilih berkas "Backup Semua Data SmartEdu" untuk memulihkan seluruh sistem, atau pulihkan berkas ini lewat menu Koreksi LJK.');
    if (!obj || obj.app !== 'smartedu-26' || !Array.isArray(obj.sheets)) throw new Error('Berkas JSON bukan cadangan lengkap SmartEdu 26.');
    return { meta: obj.meta || {}, sheetList: obj.sheets, local: obj.local || null };
  });
}
function openFullBackupModal(defaultFmt) {
  var canZip = !!(global.JSZip || global.SELoadLibs);
  var useJson = defaultFmt === 'json' || !canZip;
  modal({
    title: 'Backup Semua Data (JSON / ZIP)', okText: 'Unduh Backup Sekarang',
    body: '<p class="hint" style="margin-top:6px">Mengunduh salinan lengkap seluruh database (29 tabel SmartEdu + 6 sheet LJK terpadu + sheet rekap) langsung ke perangkat Anda. Kunci API Gemini & token sesi tidak ikut disalin demi keamanan.</p>' +
      '<label>Format berkas cadangan</label><select class="inp" id="bk_exp_fmt">' +
      '<option value="json"' + (useJson ? ' selected' : '') + '>JSON (.json) — Mudah Dibaca & Dipulihkan Langsung</option>' +
      (canZip ? '<option value="zip"' + (useJson ? '' : ' selected') + '>ZIP Terkompresi (.zip) — Ukuran Hemat</option>' : '') +
      '</select>' +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="bk_inc_loc" checked> Sertakan data LJK lokal browser perangkat ini (IndexedDB)</label>' +
      '<div id="bk_exp_prog" class="hidden" style="margin-top:14px"><div id="bk_exp_msg" class="hint" style="margin-bottom:6px;font-weight:600">Menyiapkan metadata…</div>' +
      '<div style="height:8px;border-radius:999px;background:var(--bd,#e2e8f0);overflow:hidden"><div id="bk_exp_bar" style="height:100%;width:5%;background:var(--p,#4f46e5);transition:width .2s"></div></div></div>',
    onOk: function (m) {
      var fmt = $('#bk_exp_fmt', m.el).value;
      var incLoc = $('#bk_inc_loc', m.el).checked;
      var prog = $('#bk_exp_prog', m.el), msg = $('#bk_exp_msg', m.el), bar = $('#bk_exp_bar', m.el);
      prog.classList.remove('hidden');
      function setProg(pct, txt) { bar.style.width = Math.max(4, Math.min(100, pct)) + '%'; msg.textContent = txt; }
      var prepLib = fmt === 'zip' ? ensureLibs(['jszip']) : Promise.resolve();
      return prepLib.then(function () { return api('backupExportMeta', {}); }).then(function (meta) {
        var metas = (meta && meta.sheets) || [];
        if (!metas.length) throw new Error('Tidak ada sheet yang ditemukan.');
        var small = [], large = [];
        metas.forEach(function (s) { if (s.rows > 700) large.push(s); else small.push(s); });
        var batches = [];
        for (var i = 0; i < small.length;) {
          var grp = [], sumR = 0;
          while (i < small.length && grp.length < 6 && (grp.length === 0 || sumR + small[i].rows <= 700)) {
            grp.push({ name: small[i].name, start_row: 2, limit: 1000 });
            sumR += small[i].rows;
            i++;
          }
          batches.push({ reqs: grp });
        }
        var totalUnits = batches.length + large.length, doneUnits = 0;
        var dataByName = {};
        function stepDone(label) { doneUnits++; setProg(10 + Math.round((doneUnits / Math.max(1, totalUnits)) * 75), label); }
        var p = Promise.resolve();
        batches.forEach(function (b) {
          p = p.then(function () {
            return api('backupExportBatch', { requests: b.reqs }).then(function (res) {
              ((res && res.items) || []).forEach(function (it) {
                dataByName[it.name] = { name: it.name, group: it.group || 'other', headers: it.headers || [], rows: it.rows || [] };
              });
              stepDone('Mengunduh tabel (' + Object.keys(dataByName).length + '/' + metas.length + ' sheet)…');
            });
          });
        });
        large.forEach(function (ls) {
          p = p.then(function () {
            var acc = { name: ls.name, group: ls.group || 'other', headers: [], rows: [] };
            function pullPage(startRow) {
              return api('backupExportBatch', { requests: [{ name: ls.name, start_row: startRow, limit: 700 }] }).then(function (res) {
                var it = (res && res.items && res.items[0]) || {};
                if (it.headers && it.headers.length) acc.headers = it.headers;
                if (it.rows && it.rows.length) acc.rows = acc.rows.concat(it.rows);
                setProg(10 + Math.round((doneUnits / Math.max(1, totalUnits)) * 75), 'Mengunduh ' + ls.name + ' (' + acc.rows.length + '/' + ls.rows + ' baris)…');
                if (it.next_row) return pullPage(it.next_row);
                dataByName[ls.name] = acc;
                stepDone('Selesai mengunduh ' + ls.name);
              });
            }
            return pullPage(2);
          });
        });
        return p.then(function () {
          return incLoc ? readLocalBackupData() : null;
        }).then(function (localData) {
          var orderedSheets = metas.map(function (s) {
            return dataByName[s.name] || { name: s.name, group: s.group || 'other', headers: [], rows: [] };
          });
          var totalRows = orderedSheets.reduce(function (a, s) { return a + (s.rows ? s.rows.length : 0); }, 0);
          var stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
          setProg(92, 'Mengemas berkas cadangan…');
          if (fmt === 'zip' && global.JSZip) {
            var zip = new global.JSZip();
            var entries = [];
            orderedSheets.forEach(function (shObj, idx) {
              var entPath = 'sheets/' + safeZipEntryName(shObj.name, idx);
              entries.push({ name: shObj.name, group: shObj.group, rows: shObj.rows.length, file: entPath });
              zip.file(entPath, JSON.stringify(shObj));
            });
            zip.file('manifest.json', JSON.stringify({ app: 'smartedu-26', format_v: 1, meta: meta, entries: entries, has_local: !!localData, total_rows: totalRows }));
            if (localData) zip.file('local-device.json', JSON.stringify(localData));
            return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }).then(function (blob) {
              setProg(100, 'Selesai!');
              dlBlob('Backup-Semua-Data-SmartEdu-' + stamp + '.zip', blob);
              toast('Backup ZIP berhasil diunduh (' + orderedSheets.length + ' sheet, ' + totalRows + ' baris).', 'ok');
            });
          }
          var payload = { app: 'smartedu-26', format_v: 1, meta: meta, sheets: orderedSheets, local: localData };
          setProg(100, 'Selesai!');
          dlBlob('Backup-Semua-Data-SmartEdu-' + stamp + '.json', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
          toast('Backup JSON berhasil diunduh (' + orderedSheets.length + ' sheet, ' + totalRows + ' baris).', 'ok');
        });
      });
    }
  });
}
function openFullRestoreModal(onDone) {
  var parsed = null;
  modal({
    title: 'Restore Semua Data dari Berkas (.zip / .json)', wide: 1, okText: 'Pulihkan Semua Data',
    body: '<p class="hint" style="margin-top:6px">Pilih berkas cadangan lengkap hasil <b>Backup Semua Data</b> (<code>.zip</code> atau <code>.json</code>). Sebelum menimpa database, server otomatis membuat cadangan pengaman di Google Drive terlebih dahulu.</p>' +
      '<label>Pilih Berkas Backup (.zip atau .json)</label><input type="file" id="bk_imp_file" class="inp" accept=".zip,.json,application/zip,application/json">' +
      '<div id="bk_imp_prev" style="margin-top:12px"></div>' +
      '<div id="bk_imp_prog" class="hidden" style="margin-top:12px"><div id="bk_imp_msg" class="hint" style="margin-bottom:6px;font-weight:600">Mempersiapkan pemulihan…</div>' +
      '<div style="height:8px;border-radius:999px;background:var(--bd,#e2e8f0);overflow:hidden"><div id="bk_imp_bar" style="height:100%;width:5%;background:var(--p,#4f46e5);transition:width .2s"></div></div></div>',
    onOpen: function (m) {
      $('#bk_imp_file', m.el).onchange = function () {
        var f = this.files[0];
        if (!f) return;
        parsed = null;
        $('#bk_imp_prev', m.el).innerHTML = '<div class="hint">Membaca isi berkas cadangan…</div>';
        parseAllBackupFile(f).then(function (data) {
          parsed = data;
          var list = data.sheetList || [];
          var totalRows = 0, byGrp = { smartedu: 0, ljk: 0, rekap: 0, other: 0 };
          list.forEach(function (s) {
            var n = (s.rows && s.rows.length) || 0;
            totalRows += n;
            var g = byGrp.hasOwnProperty(s.group) ? s.group : 'other';
            byGrp[g] += n;
          });
          var mInfo = data.meta || {};
          var schName = (mInfo.school && mInfo.school.school_name) || '-';
          var hasLoc = !!(data.local && data.local.idb_kv && Object.keys(data.local.idb_kv).length);
          var prevHtml = '<div class="card" style="border-color:#fecaca;background:#fef2f2;margin-bottom:10px">' +
            '<b><i class="fa-solid fa-triangle-exclamation" style="color:#dc2626"></i> Konfirmasi Pemulihan Penuh</b>' +
            '<div style="margin-top:4px;line-height:1.6">Seluruh tabel yang ada di berkas akan menggantikan isi database aktif. Sistem lebih dulu menyimpan <b>cadangan pengaman otomatis</b> ke Google Drive sebelum pemulihan dimulai.</div></div>' +
            '<div class="grid3" style="margin-bottom:10px">' +
            '<div class="sc"><div class="ic" style="background:#4f46e5"><i class="fa-solid fa-database"></i></div><div><b>' + list.length + ' sheet</b><span>' + totalRows + ' total baris</span></div></div>' +
            '<div class="sc"><div class="ic" style="background:#0ea5e9"><i class="fa-solid fa-school"></i></div><div><b>' + esc(schName) + '</b><span>' + (mInfo.exported_at ? fmtDT(mInfo.exported_at) : 'Tanggal tidak tercatat') + '</span></div></div>' +
            '<div class="sc"><div class="ic" style="background:#10b981"><i class="fa-solid fa-clipboard-check"></i></div><div><b>SmartEdu: ' + byGrp.smartedu + ' • LJK: ' + (byGrp.ljk + byGrp.rekap) + '</b><span>Rincian baris per modul</span></div></div></div>' +
            '<div style="max-height:210px;overflow:auto;border:1px solid var(--bd,#e2e8f0);border-radius:10px;margin-bottom:10px">' +
            tbl([{ h: 'Sheet / Tabel', f: function (s) { return '<b>' + esc(s.name) + '</b>'; } }, { h: 'Kelompok', f: function (s) { return badge(backupGroupLabel(s.group), s.group === 'ljk' ? 'amber' : 'gray'); } }, { h: 'Baris Data', f: function (s) { return (s.rows && s.rows.length) || 0; }, c: 1 }], list) +
            '</div>' +
            (hasLoc ? '<label style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input type="checkbox" id="bk_imp_loc" checked> Ikut pulihkan data LJK lokal perangkat ini (IndexedDB: ' + Object.keys(data.local.idb_kv).length + ' entri)</label>' : '') +
            '<label>Ketik <b>PULIHKAN</b> untuk melanjutkan</label><input class="inp" id="bk_imp_conf" autocomplete="off" placeholder="PULIHKAN">';
          $('#bk_imp_prev', m.el).innerHTML = prevHtml;
          if (global.SEUi) global.SEUi.hydrateIcons($('#bk_imp_prev', m.el));
        }).catch(function (e) {
          parsed = null;
          $('#bk_imp_prev', m.el).innerHTML = '<div class="card empty" style="border-color:#fecaca;color:#dc2626">' + esc(e.message) + '</div>';
          toast(e.message, 'err');
        });
      };
    },
    onOk: function (m) {
      if (!parsed || !parsed.sheetList || !parsed.sheetList.length) throw new Error('Pilih berkas backup .zip atau .json terlebih dahulu.');
      var confEl = $('#bk_imp_conf', m.el);
      var confVal = confEl ? confEl.value.trim() : '';
      if (confVal !== 'PULIHKAN') throw new Error('Ketik PULIHKAN dengan huruf kapital untuk mengonfirmasi pemulihan.');
      var locChk = $('#bk_imp_loc', m.el);
      var doRestoreLocal = !!(locChk && locChk.checked && parsed.local);
      var prog = $('#bk_imp_prog', m.el), msg = $('#bk_imp_msg', m.el), bar = $('#bk_imp_bar', m.el);
      prog.classList.remove('hidden');
      function setProg(pct, txt) { bar.style.width = Math.max(4, Math.min(100, pct)) + '%'; msg.textContent = txt; }
      var sheets = parsed.sheetList;
      var sheetNames = sheets.map(function (s) { return s.name; });
      setProg(8, 'Membuat cadangan pengaman otomatis di Google Drive…');
      return api('backupRestorePrepare', { confirm: confVal, sheet_names: sheetNames }).then(function (prep) {
        var batches = [], curItems = [], curRows = 0;
        function flushCur() { if (curItems.length) { batches.push(curItems); curItems = []; curRows = 0; } }
        sheets.forEach(function (s) {
          var rows = Array.isArray(s.rows) ? s.rows : [];
          var headers = Array.isArray(s.headers) ? s.headers : [];
          if (rows.length <= 600) {
            if (curItems.length >= 5 || (curItems.length && curRows + rows.length > 600)) flushCur();
            curItems.push({ name: s.name, headers: headers, rows: rows, mode: 'replace' });
            curRows += Math.max(rows.length, 1);
          } else {
            flushCur();
            for (var i = 0; i < rows.length; i += 600) {
              batches.push([{ name: s.name, headers: i === 0 ? headers : [], rows: rows.slice(i, i + 600), mode: i === 0 ? 'replace' : 'append' }]);
            }
          }
        });
        flushCur();
        if (!batches.length) throw new Error('Tidak ada data sheet yang dapat dipulihkan.');
        var doneB = 0, p = Promise.resolve();
        var totalRowsAll = sheets.reduce(function (a, s) { return a + ((s.rows && s.rows.length) || 0); }, 0);
        batches.forEach(function (items, idx) {
          var isLast = idx === batches.length - 1;
          p = p.then(function () {
            var labelNames = items.map(function (x) { return x.name; }).join(', ');
            setProg(15 + Math.round((doneB / batches.length) * 75), 'Memulihkan (' + (idx + 1) + '/' + batches.length + '): ' + labelNames + '…');
            return api('backupRestoreBatch', {
              items: items,
              finish: isLast,
              meta_desc: sheets.length + ' sheet, ' + totalRowsAll + ' baris'
            }).then(function () { doneB++; });
          });
        });
        return p.then(function () {
          return doRestoreLocal ? restoreLocalBackupData(parsed.local) : false;
        }).then(function () {
          setProg(100, 'Pemulihan selesai!');
          if (global.SEStorage && global.SEStorage.memInvalidate) global.SEStorage.memInvalidate('api_');
          toast('Semua data dipulihkan (pengaman Drive: ' + (prep && prep.safety ? prep.safety : 'dibuat') + '). Jika guru memakai LJK, arahkan klik "Muat dari Sheets & Roster".', 'ok');
          if (onDone) onDone();
          setTimeout(function () { location.reload(); }, 2000);
        });
      });
    }
  });
}

VIEWS.backup = function () {
  var c = $('#content');
  if (S.boot.role !== 'ADMIN') { c.innerHTML = '<div class="card empty"><i class="fa-solid fa-lock"></i>Menu ini khusus administrator.</div>'; return Promise.resolve(); }
  c.innerHTML = '<div id="bk_card">' + pageHead('Backup & Pemulihan', 'Salinan lengkap database disimpan ke Google Drive maupun diunduh portabel (.zip / .json). Pemulihan selalu membuat cadangan pengaman otomatis lebih dulu.', '') + '<div id="bk_body"></div></div>';
  var ST = null;
  function cfg(enable) { return { enable: enable, hour: $('#bk_h').value, keep: $('#bk_k').value }; }
  function openRestore(id, name) {
    modal({
      title: 'Pulihkan Database', okText: 'Pulihkan Sekarang',
      body: '<div class="card" style="border-color:#fecaca;background:#fef2f2;margin-top:12px"><b><i class="fa-solid fa-triangle-exclamation" style="color:#dc2626"></i> Peringatan</b><div style="margin-top:4px;line-height:1.6">Database aktif akan diganti dengan cadangan <b>' + esc(name) + '</b>. Semua data yang dibuat setelah cadangan itu (jurnal, presensi, nilai, pengguna, ujian) tidak lagi ada di aplikasi.</div></div>' +
        '<p class="hint">Sebelum memulihkan, sistem membuat cadangan pengaman dari kondisi sekarang, sehingga pemulihan ini bisa dibatalkan.</p><label>Ketik <b>PULIHKAN</b> untuk melanjutkan</label><input class="inp" id="rs_conf" autocomplete="off" placeholder="PULIHKAN">',
      onOk: function (m) {
        var v = $('#rs_conf', m.el).value.trim();
        if (v !== 'PULIHKAN') throw new Error('Ketik PULIHKAN dengan huruf kapital untuk melanjutkan.');
        busy(true, 'Memulihkan database… (bisa 30 detik)');
        return api('backupRestore', { file_id: id, confirm: v }).then(function (r) {
          busy(false); toast('Database dipulihkan. Cadangan pengaman: ' + r.safety, 'ok');
          setTimeout(function () { location.reload(); }, 2000);
        }, function (e) { busy(false); throw e; });
      }
    });
  }
  function draw(st) {
    ST = st;
    var l = st.last, hours = []; for (var i = 0; i < 24; i++) hours.push({ v: i, l: ('0' + i).slice(-2) + ':00' });
    var act = st.active || {};
    var lastVal = l ? fmtDT(l.time) : 'Belum ada';
    var lastSub = l ? (l.ok ? 'Berhasil' : 'Gagal') : 'Klik Cadangkan Sekarang';
    var cards = [
      { i: 'clock-rotate-left', v: lastVal, t: 'Cadangan terakhir · ' + lastSub, c: l ? (l.ok ? '#16a34a' : '#dc2626') : '#94a3b8' },
      { i: 'calendar-day', v: st.auto ? 'Aktif · ' + ('0' + st.hour).slice(-2) + ':00' : 'Belum aktif', t: 'Cadangan harian otomatis', c: st.auto ? '#16a34a' : '#94a3b8' },
      { i: 'layer-group', v: st.backups.length + ' / ' + st.keep, t: 'Tersimpan / batas simpan', c: '#4f46e5' },
      { i: 'database', v: act.name || 'Database aktif', t: 'Database yang sedang dipakai', c: '#0ea5e9' }
    ];
    var h = '<div class="grid4" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin-bottom:12px">' + cards.map(function (x) { return '<div class="sc"><div class="ic" style="background:' + x.c + '"><i class="fa-solid fa-' + x.i + '"></i></div><div style="min-width:0"><b style="font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block">' + esc(x.v) + '</b><span>' + esc(x.t) + '</span></div></div>'; }).join('') + '</div>';
    if (l && !l.ok) h += '<div class="card" style="border-color:#fecaca;background:#fef2f2;margin-bottom:12px"><b><i class="fa-solid fa-circle-xmark" style="color:#dc2626"></i> Cadangan terakhir gagal</b><div class="hint" style="margin:4px 0 0">' + esc(l.msg || '') + '</div></div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px"><button class="btn btn-p" id="bk_now"><i class="fa-solid fa-cloud-arrow-up"></i> Cadangkan Sekarang</button><button class="btn ' + (st.auto ? '' : 'btn-g') + '" id="bk_tog">' + (st.auto ? '<i class="fa-solid fa-pause"></i> Matikan cadangan harian' : '<i class="fa-solid fa-clock"></i> Aktifkan cadangan harian') + '</button>' + (st.folder_url ? '<a class="btn" target="_blank" href="' + esc(st.folder_url) + '"><i class="fa-solid fa-folder-open"></i> Buka Folder Drive</a>' : '') + '</div>';
    h += '<div class="card" style="margin-bottom:12px"><h3>Backup & Restore Semua Data (JSON / ZIP)</h3>' +
      '<p class="hint" style="margin:4px 0 10px">Mencakup seluruh <b>29 tabel SmartEdu</b>, <b>6 sheet Koreksi LJK terpadu</b>, sheet rekap, serta data LJK lokal browser (tidak menyertakan API Key Gemini / token sesi).</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-p" type="button" id="bk_all_json"><i class="fa-solid fa-download"></i> Backup JSON</button><button class="btn" type="button" id="bk_all_dl"><i class="fa-solid fa-download"></i> Backup ZIP</button><button class="btn btn-w" type="button" id="bk_all_rs"><i class="fa-solid fa-upload"></i> Restore JSON / ZIP</button></div></div>';
    h += '<div class="card" style="margin-bottom:12px"><h3>Jadwal & Batas Simpan</h3><div class="grid3" style="margin-top:8px"><div><label>Jam cadangan harian</label><select class="inp" id="bk_h">' + opts(hours, st.hour, 'v', 'l') + '</select></div><div><label>Jumlah cadangan disimpan (3–60)</label><input type="number" class="inp" id="bk_k" min="3" max="60" value="' + st.keep + '"></div><div style="display:flex;align-items:end"><button class="btn" id="bk_sv">Simpan jadwal</button></div></div>' +
      (st.tz && st.tz !== 'Asia/Jakarta' ? '<div class="hint" style="color:#b45309;margin-top:8px"><i class="fa-solid fa-triangle-exclamation"></i> Zona waktu skrip <b>' + esc(st.tz) + '</b>; jam cadangan mengikuti zona ini. Ubah di Project Settings → Time zone → Asia/Jakarta.</div>' : '') + '</div>';
    h += '<div class="card"><h3>Daftar Cadangan (' + st.backups.length + ')</h3>' + tbl([
      { h: 'Nama cadangan', f: function (b) { var pengaman = /sebelum pemulihan/.test(b.name); return esc(b.name) + (pengaman ? ' ' + badge('pengaman', 'amber') : '') + (act.id === b.id ? ' ' + badge('AKTIF', 'green') : ''); } },
      { h: 'Dibuat', f: function (b) { return fmtDT(b.created); } },
      { h: 'Aksi', f: function (b) {
        var aktif = act.id === b.id;
        return '<div style="display:flex;gap:6px;flex-wrap:wrap"><a class="btn sm" target="_blank" href="' + esc(b.url) + '"><i class="fa-solid fa-arrow-up-right-from-square"></i> Buka</a><button class="btn sm" type="button" data-cid="' + esc(b.id) + '" title="Salin ID"><i class="fa-solid fa-copy"></i></button>' +
          (aktif ? '' : '<button class="btn sm btn-w" type="button" data-restore="' + esc(b.id) + '" data-name="' + esc(b.name) + '"><i class="fa-solid fa-rotate-left"></i> Pulihkan</button> <button class="btn sm btn-d" type="button" data-del="' + esc(b.id) + '"><i class="fa-solid fa-trash"></i></button>') + '</div>';
      } }
    ], st.backups, { empty: 'Belum ada cadangan. Klik “Cadangkan Sekarang” untuk membuat yang pertama.' }) + '</div>';
    h += '<div class="card" style="margin-top:12px"><h3>Cara kerja pemulihan</h3><ol style="line-height:1.8;padding-left:20px;margin:8px 0 0"><li>Pilih cadangan Drive atau unggah berkas Backup Semua Data (.zip / .json), lalu ketik PULIHKAN.</li><li>Sistem membuat cadangan pengaman otomatis di Drive dari kondisi sekarang sebelum menimpa data.</li><li>Database aktif diganti dengan cadangan yang dipilih. Data yang dibuat setelah cadangan itu tidak lagi ada di aplikasi.</li><li>Semua pengguna disarankan masuk ulang (dan pengguna LJK klik “Muat dari Sheets & Roster” bila memulihkan data lama).</li></ol></div>';
    $('#bk_body').innerHTML = h;
    $('#bk_now').onclick = function () { safe(api('backupRun'), 'Membuat cadangan…').then(function (s) { if (s) { toast(s.last && s.last.ok ? 'Cadangan dibuat.' : 'Cadangan selesai.', 'ok'); draw(s); } }); };
    $('#bk_tog').onclick = function () { safe(api('backupTrigger', cfg(!ST.auto)), 'Menyimpan…').then(function (s) { if (s) { toast(s.auto ? 'Cadangan harian aktif.' : 'Cadangan harian dimatikan.', 'ok'); draw(s); } }); };
    $('#bk_sv').onclick = function () { safe(api('backupTrigger', cfg(ST.auto)), 'Menyimpan…').then(function (s) { if (s) { toast('Jadwal cadangan disimpan.', 'ok'); draw(s); } }); };
    $('#bk_all_json').onclick = function () { openFullBackupModal('json'); };
    $('#bk_all_dl').onclick = function () { openFullBackupModal('zip'); };
    $('#bk_all_rs').onclick = function () { openFullRestoreModal(load); };
    $('#bk_body').onclick = function (ev) {
      var cid = ev.target.closest('[data-cid]'), rs = ev.target.closest('[data-restore]'), dl = ev.target.closest('[data-del]');
      if (cid) { var t = document.createElement('textarea'); t.value = cid.dataset.cid; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); if (!ok && navigator.clipboard) navigator.clipboard.writeText(cid.dataset.cid); toast('ID cadangan disalin.', 'ok'); }
      if (rs) openRestore(rs.dataset.restore, rs.dataset.name);
      if (dl) confirmBox('Hapus cadangan ini? Berkasnya dipindah ke sampah Drive.', function () { return api('backupDelete', { file_id: dl.dataset.del }).then(function () { toast('Cadangan dihapus.', 'ok'); return load(); }); }, 'Hapus');
    };
  }
  function load() { return safe(api('backupStatus'), 'Memuat status cadangan…').then(function (s) { if (s) draw(s); }); }
  return load();
};

/* ====================================================================
   REKAP PRESENSI HARIAN — format "Daftar Hadir Siswa" per bulan
   ==================================================================== */
function presenceHeaderHtml(D, sch) {
  var d = new Date(), ds = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(), c = D.header.cls;
  return '<table class="phd"><tr><td class="phd-date">' + ds + '</td><td class="phd-title" colspan="4">DAFTAR HADIR SISWA ' + esc(String(sch.school_name || '').toUpperCase()) + ' &nbsp;&nbsp; ' + esc(D.header.academic_year || '') + '</td></tr>' +
    '<tr><td class="phd-cls">' + esc(c.name ? c.name.replace(/\s+/g, '-') : '—') + '</td><td class="phd-tch">' + esc(D.header.teacher.name) + '<br>NIP. ' + esc(D.header.teacher.nip || '-') + '</td>' +
    '<td class="phd-mon"><span class="phd-no">' + D.monthNo + '</span><span class="phd-mn"><b>' + BLN[D.monthNo - 1] + '</b><br><i>' + D.year + '</i></span></td>' +
    '<td class="phd-sem">SEMESTER<br><span>' + esc(String(D.header.semester || '').toUpperCase()) + '</span></td><td class="phd-wali">Wali kelas :<br><b>' + esc(c.homeroom || '-') + '</b><br>' + esc(c.homeroom_nip || '') + '</td></tr></table>';
}
/** Lebar kolom baku (px) — semua kolom tanggal sama persis; Minggu tidak lebih lebar. */
var PH_W = { no: 28, nis: 54, nisn: 88, nm: 206, lp: 28, day: 22, sia: 26, pct: 38 };
function presenceWidth(n) { return PH_W.no + PH_W.nis + PH_W.nisn + PH_W.nm + PH_W.lp + PH_W.day * n + PH_W.sia * 3 + PH_W.pct; }
function presenceGridHtml(D, print) {
  var n = D.daysInMonth, y = D.year, m = D.monthNo, i, tw = presenceWidth(n), cg = '';
  [PH_W.no, PH_W.nis, PH_W.nisn, PH_W.nm, PH_W.lp].forEach(function (w) { cg += '<col style="width:' + (w / tw * 100).toFixed(4) + '%">'; });
  for (i = 0; i < n; i++) cg += '<col style="width:' + (PH_W.day / tw * 100).toFixed(4) + '%">';
  for (i = 0; i < 3; i++) cg += '<col style="width:' + (PH_W.sia / tw * 100).toFixed(4) + '%">';
  cg += '<col style="width:' + (PH_W.pct / tw * 100).toFixed(4) + '%">';
  var h = '<table class="phg" style="width:' + (print ? '100%' : tw + 'px') + '"><colgroup>' + cg + '</colgroup><thead>';
  var dow = function (day) { return new Date(y, m - 1, day).getDay(); }, HOL = D.holidays || {}, off = function (day) { return dow(day) === 0 || !!HOL[('0' + day).slice(-2)]; };
  h += '<tr><th rowspan="3" class="c1">NO</th><th rowspan="3" class="c2">NIS</th><th rowspan="3" class="c3">NISN</th><th rowspan="3" class="c4">NAMA SISWA</th><th rowspan="3">L/P</th><th colspan="' + n + '" class="ph-top">TANGGAL &amp; HARI</th><th colspan="3" class="ph-jml">JUMLAH</th><th rowspan="3" class="ph-pct"><span class="vt">% KHD</span></th></tr><tr>';
  for (i = 1; i <= n; i++) h += '<th class="ph-d' + (off(i) ? ' sun' : '') + '"' + (HOL[('0' + i).slice(-2)] ? ' title="' + esc(HOL[('0' + i).slice(-2)].title) + '"' : '') + '>' + ('0' + i).slice(-2) + '</th>';
  h += '<th rowspan="2" class="ph-sia">S</th><th rowspan="2" class="ph-sia">I</th><th rowspan="2" class="ph-sia">A</th></tr><tr>';
  for (i = 1; i <= n; i++) h += '<th class="ph-w' + (off(i) ? ' sun' : '') + '"><span class="vt">' + HARI[dow(i)] + '</span></th>';
  h += '</tr><tr>'; var total = 5 + n + 4; for (i = 1; i <= total; i++) h += '<td class="ph-n">' + i + '</td>'; h += '</tr></thead><tbody>';
  D.students.forEach(function (s, idx) {
    h += '<tr><td class="c1">' + (idx + 1) + '</td><td class="c2">' + esc(s.nis) + '</td><td class="c3">' + esc(s.nisn) + '</td><td class="nm c4">' + esc(String(s.name).toUpperCase()) + '</td><td>' + esc(s.gender) + '</td>';
    for (i = 1; i <= n; i++) {
      var st = s.days[('0' + i).slice(-2)] || '', sun = off(i);
      h += '<td class="ph-c' + (sun ? ' sun' : '') + (st ? ' s' + st : '') + '">' + (st === 'H' ? '·' : st) + '</td>';
    }
    h += '<td class="ph-sum">' + (s.S || '') + '</td><td class="ph-sum">' + (s.I || '') + '</td><td class="ph-sum">' + (s.A || '') + '</td><td class="ph-sum">' + (s.pct === null ? '' : s.pct) + '</td></tr>';
  });
  return h + '</tbody></table>';
}
/** Keterangan libur & hari efektif pada catatan Daftar Hadir. */
function holidayNote(D) {
  var ks = Object.keys(D.holidays || {}).sort(); if (!ks.length && D.effective === undefined) return '';
  var items = [], i = 0;
  while (i < ks.length) { var j = i; while (j + 1 < ks.length && D.holidays[ks[j + 1]].title === D.holidays[ks[i]].title && Number(ks[j + 1]) === Number(ks[j]) + 1) j++; items.push((i === j ? Number(ks[i]) : Number(ks[i]) + '–' + Number(ks[j])) + ' ' + esc(D.holidays[ks[i]].title)); i = j + 1; }
  return '<div style="font-size:9px;margin-top:3px">' + (items.length ? '<b>Libur:</b> ' + items.join('; ') + '. ' : '') + (D.effective !== undefined ? '<b>Hari efektif bulan ini: ' + D.effective + ' hari.</b>' : '') + '</div>';
}
function presenceFooterHtml(D, sch) {
  var L = D.students.filter(function (s) { return s.gender === 'L'; }).length, P = D.students.filter(function (s) { return s.gender === 'P'; }).length;
  return '<table class="phf"><tr><td class="phf-note"><b>CATATAN :</b> <span style="font-size:9px">· = hadir &nbsp; S = sakit &nbsp; I = izin &nbsp; A = alpa &nbsp; (kolom merah = hari Minggu / libur) &nbsp; % KHD = persentase kehadiran pada hari yang tercatat jurnal</span>' + holidayNote(D) + '<div style="margin-top:3px">L = ' + L + ' &nbsp;&nbsp; P = ' + P + '</div><div class="ph-lines"></div></td>' +
    '<td class="phf-sig"><table><tr><td style="width:50%">Mengetahui,<br>Kepala Sekolah<br><br><br><br><b>' + esc(sch.headmaster_name || '................') + '</b><br>NIP. ' + esc(sch.headmaster_nip || '') + '</td><td>' + esc(sch.city || '') + ', ......................... ' + D.year + '<br>Guru Mapel,<br><br><br><br><b>' + esc(D.header.teacher.name) + '</b><br>NIP. ' + esc(D.header.teacher.nip || '') + '</td></tr></table></td></tr></table>';
}
VIEWS.presence = function () {
  var c = $('#content'), D = null, sch = S.boot.school || {}, saved = {};
  try { saved = JSON.parse(LS.getItem('se_psel') || '{}'); } catch (e) {}
  var H0 = function () { var mn = $('#pr_m').value || monthNow(), p = mn.split('-'); return { monthNo: Number(p[1]), year: Number(p[0]), header: { teacher: { name: S.boot.name, nip: S.boot.nip || '' }, cls: { name: '', homeroom: '', homeroom_nip: '' }, academic_year: sch.academic_year || '', semester: sch.semester || '' } }; };
  c.innerHTML = '<div id="pr_root">' + pageHead('Rekap Presensi Harian', 'Rekap kehadiran siswa per bulan dari jurnal mengajar Anda, dalam format Daftar Hadir Siswa. Identitas guru, kelas, wali kelas, dan semester terisi otomatis.',
    '<button class="btn" id="pr_xl" disabled><i class="fa-solid fa-file-excel"></i> Excel</button><button class="btn btn-p" id="pr_pr" disabled><i class="fa-solid fa-print"></i> Cetak / PDF</button>') +
    '<div class="toolbar"><div><label>Bulan</label><input type="month" class="inp" id="pr_m" value="' + (saved.m || monthNow()) + '"></div><div><label>Kelas</label><select class="inp" id="pr_c">' + opts(classList(), saved.c || '', 'id', 'name', '— pilih kelas —') + '</select></div><div style="min-width:200px"><label>Mata pelajaran (opsional)</label><select class="inp" id="pr_s">' + opts(S.boot.subjects, '', 'id', 'name', 'Semua mapel saya') + '</select></div></div>' +
    '<div id="pr_head"></div><div id="pr_body"></div></div>';
  function printable() { return presenceHeaderHtml(D, sch) + presenceGridHtml(D, true) + presenceFooterHtml(D, sch); }
  function load() {
    var mn = $('#pr_m').value, cl = $('#pr_c').value; $('#pr_xl').disabled = $('#pr_pr').disabled = true; D = null;
    if (!mn) { $('#pr_body').innerHTML = '<div class="card empty">Pilih bulan.</div>'; return Promise.resolve(); }
    $('#pr_head').innerHTML = presenceHeaderHtml(H0(), sch);
    if (!cl) { $('#pr_body').innerHTML = '<div class="card empty"><i class="fa-regular fa-calendar-check"></i>Pilih kelas untuk menampilkan rekap presensi.</div>'; return Promise.resolve(); }
    LS.setItem('se_psel', JSON.stringify({ m: mn, c: cl }));
    return safe(api('presenceMonthly', { month: mn, class_id: cl, subject_id: $('#pr_s').value }), 'Menyusun rekap presensi…').then(function (r) {
      if (!r) return; D = r; $('#pr_head').innerHTML = '';
      $('#pr_body').innerHTML = (D.sessions ? '' : '<div class="card" style="border-color:#fcd34d;background:#fffbeb;margin-bottom:10px"><i class="fa-solid fa-triangle-exclamation"></i> Belum ada jurnal mengajar pada bulan ini untuk kelas tersebut — rekap kosong. Isi presensi lewat menu <b>Jurnal & Presensi</b>.</div>') +
        (D.students.length ? '<div class="gwrap2"><div class="phdoc" style="width:' + presenceWidth(D.daysInMonth) + 'px">' + presenceHeaderHtml(D, sch) + presenceGridHtml(D) + presenceFooterHtml(D, sch) + '</div></div><div class="hint">' + D.sessions + ' jurnal pada ' + Object.keys(D.hasDay).length + ' hari. Jika ada beberapa jurnal pada satu hari, status terberat yang dipakai (A &gt; S &gt; I &gt; hadir).</div>' : '<div class="card empty">Kelas ini belum memiliki siswa.</div>');
      $('#pr_xl').disabled = $('#pr_pr').disabled = !D.students.length;
    });
  }
  ['pr_m', 'pr_c', 'pr_s'].forEach(function (i) { $('#' + i).onchange = load; });
  $('#pr_pr').onclick = function () { printHtml(printable(), true, 'Daftar-Hadir-' + D.header.cls.name + '-' + D.month); };
  $('#pr_xl').onclick = function () { exportXls('Daftar-Hadir-' + D.header.cls.name + '-' + D.month, printable()); };
  return load();
};

/* ====================================================================
   9b. PENILAIAN — Daftar Nilai (format Kurikulum Merdeka / Deep Learning)
   ==================================================================== */
function gradeCols() {
  var a = [], l, t;
  for (l = 1; l <= 4; l++) for (t = 1; t <= 4; t++) a.push({ c: 'F' + l + '_' + t, lm: l, label: 'Formatif — Lingkup Materi ' + l + ' / TP' + t });
  for (l = 1; l <= 4; l++) a.push({ c: 'S' + l, lm: l, label: 'Sumatif Lingkup Materi ' + l + ' (LM' + l + ')' });
  a.push({ c: 'SAS', lm: 0, label: 'Sumatif Akhir Semester' });
  return a;
}
function gradeFinal(sc, cfg) {
  var f = [], s = [], w = (cfg && cfg.weights) || { f: 30, s: 40, sas: 30 }, parts = [], avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
  gradeCols().forEach(function (k) { var v = sc[k.c]; if (v === null || v === undefined || v === '' || isNaN(Number(v))) return; v = Number(v); if (/^F/.test(k.c)) f.push(v); else if (/^S\d$/.test(k.c)) s.push(v); });
  if (f.length) parts.push([avg(f), Number(w.f) || 0]); if (s.length) parts.push([avg(s), Number(w.s) || 0]);
  if (sc.SAS !== null && sc.SAS !== undefined && sc.SAS !== '' && !isNaN(Number(sc.SAS))) parts.push([Number(sc.SAS), Number(w.sas) || 0]);
  var tw = parts.reduce(function (a, p) { return a + p[1]; }, 0);
  if (!parts.length || !tw) return null;
  return Math.round(parts.reduce(function (a, p) { return a + p[0] * p[1]; }, 0) / tw);
}
function gradeCompute(G) {
  G.students.forEach(function (s) { s.final = gradeFinal(s.scores, G.sheet.config); s.status = s.final === null ? '' : (s.final >= G.sheet.kkm ? 'TUNTAS' : 'TIDAK TUNTAS'); });
  G.students.forEach(function (s) { s.rank = s.final === null ? '' : 1 + G.students.filter(function (o) { return o.final !== null && o.final > s.final; }).length; });
}
function gradeHeaderHtml(H) {
  var d = new Date(), ds = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(), c = H.cls, sch = H.school;
  return '<table class="gh"><tr><td class="gd" style="width:13%">' + ds + '</td><td class="gt" colspan="3">DAFTAR NILAI ' + esc(H.subject.name || '…') + ' ' + esc(String(sch.school_name || '').toUpperCase()) + '</td><td class="gy" style="width:17%">' + esc(H.academic_year || '') + '</td></tr>' +
    '<tr><td class="gc">' + esc(c.name ? c.name.replace(/\s+/g, '-') : '—') + '</td><td class="gtn" style="width:24%">' + esc(H.teacher.name) + '<br>NIP. ' + esc(H.teacher.nip || '-') + '</td><td class="gsub" style="width:26%">' + esc(H.subject.name || '…') + '</td><td class="gsem" style="width:16%">SEMESTER ' + esc(String(H.semester || '').toUpperCase()) + '<br><span class="gk">KKM ' + esc(H.kkm) + '</span></td><td class="gw">Wali kelas :<br><b>' + esc(c.homeroom || '-') + '</b><br>' + esc(c.homeroom_nip || '') + '</td></tr></table>';
}
function gradeGridHtml(G, edit) {
  var cfg = G.sheet.config, cols = gradeCols(), h = '<table class="gp' + (edit ? ' ge' : '') + '"><thead>';
  var sh = function (lm) { return lm === 3 ? ' shade' : ''; }, n, i, l, t;
  h += '<tr><th rowspan="4" class="c1">NO</th><th rowspan="4" class="c2">NIS</th><th rowspan="4" class="c3">NISN</th><th rowspan="4" class="c4">NAMA</th><th rowspan="3">L/P</th><th colspan="16">FORMATIF (HARIAN, PRAKTIK)</th><th colspan="4" rowspan="2">SUMATIF LINGKUP MATERI</th><th rowspan="4">SUMATIF AKHIR SEMESTER</th><th rowspan="4">NILAI AKHIR / RAPOR</th><th rowspan="4">KETERCAPAIAN<br>(TUNTAS / TIDAK TUNTAS)</th><th rowspan="4" class="shade">RANK</th></tr><tr>';
  for (l = 1; l <= 4; l++) h += '<th colspan="4" class="' + sh(l).trim() + '">Lingkup Materi ' + l + ' / BAB</th>';
  h += '</tr><tr>';
  for (l = 1; l <= 4; l++) for (t = 1; t <= 4; t++) h += '<th class="' + sh(l).trim() + '">TP' + t + '</th>';
  for (l = 1; l <= 4; l++) h += '<th>LM' + l + '</th>';
  h += '</tr><tr><th>TGL</th>';
  cols.slice(0, 20).forEach(function (k) { var v = (cfg.dates || {})[k.c] || ''; h += '<th class="' + sh(k.lm > 0 && /^F/.test(k.c) ? k.lm : 0).trim() + '">' + (edit ? '<input class="gdi" data-d="' + k.c + '" value="' + esc(v) + '" placeholder="dd/mm" maxlength="8">' : esc(v)) + '</th>'; });
  h += '</tr><tr>'; for (n = 1; n <= 29; n++) h += '<td class="gn">' + n + '</td>'; h += '</tr></thead><tbody>';
  G.students.forEach(function (s, i) {
    h += '<tr><td class="c1">' + (i + 1) + '</td><td class="c2">' + esc(s.nis) + '</td><td class="c3">' + esc(s.nisn) + '</td><td class="nm c4">' + esc(String(s.name).toUpperCase()) + '</td><td>' + esc(s.gender) + '</td>';
    cols.forEach(function (k) {
      var v = s.scores[k.c], cls = /^F/.test(k.c) ? sh(k.lm).trim() : '';
      h += '<td class="' + cls + '">' + (edit ? '<input class="gi" data-s="' + s.id + '" data-c="' + k.c + '" type="text" inputmode="decimal" value="' + (v === undefined || v === null ? '' : esc(v)) + '" autocomplete="off">' : (v === undefined || v === null ? '' : esc(v))) + '</td>';
    });
    h += '<td><b data-fin="' + s.id + '">' + (s.final === null ? '' : s.final) + '</b></td><td data-st="' + s.id + '" style="font-size:9px;font-weight:700;color:' + (s.status === 'TUNTAS' ? '#15803d' : '#b91c1c') + '">' + esc(s.status) + '</td><td class="shade" data-rk="' + s.id + '">' + s.rank + '</td></tr>';
  });
  return h + '</tbody></table>';
}
function gradeFooterHtml(G) {
  var H = G.header, cfg = G.sheet.config, L = G.students.filter(function (s) { return s.gender === 'L'; }).length, P = G.students.filter(function (s) { return s.gender === 'P'; }).length, tp = '';
  for (var l = 1; l <= 4; l++) {
    var lines = [1, 2, 3, 4].filter(function (t) { return (cfg.tp_texts || {})['LM' + l + 'TP' + t]; });
    if (!(cfg.lm_names || [])[l - 1] && !lines.length) continue;
    tp += '<div style="margin-top:6px"><b>Lingkup Materi ' + l + ' / BAB :</b> ' + esc((cfg.lm_names || [])[l - 1] || '') + '</div>' + lines.map(function (t) { return '<div>TP' + t + ' : ' + esc(cfg.tp_texts['LM' + l + 'TP' + t]) + '</div>'; }).join('');
  }
  return '<table class="gf" style="width:100%;margin-top:6px;font-size:11px;border-collapse:collapse"><tr><td style="width:56%;vertical-align:top;border:0;padding:4px"><b>CATATAN :</b> ' + esc(cfg.notes || '') + '<div style="margin-top:4px">L = ' + L + ' &nbsp;&nbsp; P = ' + P + '</div>' + tp + '</td>' +
    '<td style="vertical-align:top;border:0;padding:4px"><table style="width:100%;border:0"><tr><td style="border:0;width:50%">Mengetahui,<br>Kepala Sekolah<br><br><br><br><b>' + esc(H.school.headmaster_name || '................') + '</b><br>NIP. ' + esc(H.school.headmaster_nip || '') + '</td><td style="border:0">' + esc(H.school.city || '') + ', ......................... 20..<br>Guru Mata Pelajaran<br><br><br><br><b>' + esc(H.teacher.name) + '</b><br>NIP. ' + esc(H.teacher.nip || '') + '</td></tr></table></td></tr></table>';
}
VIEWS.grades = function () {
  var c = $('#content'), G = null, dirty = {}, cfgDirty = false, timer = null, sch = S.boot.school || {};
  var saved = {}; try { saved = JSON.parse(LS.getItem('se_gsel') || '{}'); } catch (e) {}
  var H0 = { school: sch, teacher: { name: S.boot.name, nip: S.boot.nip || '' }, cls: { name: '', homeroom: '', homeroom_nip: '' }, subject: { name: '' }, academic_year: sch.academic_year || '', semester: sch.semester || 'Ganjil', kkm: (S.boot.settings || {}).kkm_default || 75 };
  c.innerHTML = '<div id="g_root">' + pageHead('Penilaian', 'Daftar nilai formatif, sumatif lingkup materi, dan sumatif akhir semester. Identitas guru, sekolah, tahun ajaran, dan KKM terisi otomatis dari akun Anda.',
    '<span class="hint" id="g_stat" style="margin:0 6px 0 0"></span><button class="btn" id="g_exam" disabled><i class="fa-solid fa-link"></i> Tarik dari Ujian</button><button class="btn" id="g_xl" disabled><i class="fa-solid fa-file-excel"></i> Excel</button><button class="btn" id="g_pr" disabled><i class="fa-solid fa-print"></i> Cetak / PDF</button><button class="btn btn-p" id="g_sv" disabled><i class="fa-solid fa-floppy-disk"></i> Simpan</button>') +
    '<div class="toolbar"><div><label>Kelas</label><select class="inp" id="g_c">' + opts(classList(), saved.c || '', 'id', 'name', '— pilih kelas —') + '</select></div><div style="min-width:220px"><label>Mata pelajaran</label><select class="inp" id="g_s">' + opts(S.boot.subjects, saved.s || '', 'id', 'name', '— pilih mapel —') + '</select></div><div><label>Semester</label><select class="inp" id="g_m">' + opts([{ v: 'Ganjil', l: 'Ganjil' }, { v: 'Genap', l: 'Genap' }], H0.semester) + '</select></div></div>' +
    '<div id="g_head">' + gradeHeaderHtml(H0) + '</div><div id="g_body"></div></div>';
  var root = $('#g_root');
  function stat(t) { var e = $('#g_stat'); if (e) e.textContent = t; }
  function refreshComputed() {
    gradeCompute(G);
    G.students.forEach(function (s) {
      var f = $('[data-fin="' + s.id + '"]'), st = $('[data-st="' + s.id + '"]'), rk = $('[data-rk="' + s.id + '"]');
      if (f) f.textContent = s.final === null ? '' : s.final; if (st) { st.textContent = s.status; st.style.color = s.status === 'TUNTAS' ? '#15803d' : '#b91c1c'; } if (rk) rk.textContent = s.rank;
    });
  }
  function saveNow() {
    if (!G) return Promise.resolve(); clearTimeout(timer);
    var ids = Object.keys(dirty); if (!ids.length && !cfgDirty) return Promise.resolve();
    var payload = { sheet_id: G.sheet.id, kkm: G.sheet.kkm, config: cfgDirty ? G.sheet.config : undefined, students: ids.map(function (id) { var s = G.students.filter(function (x) { return x.id === id; })[0]; return { student_id: id, scores: s.scores }; }) };
    var backup = { d: dirty, c: cfgDirty }; dirty = {}; cfgDirty = false; stat('Menyimpan…');
    return api('gradeSave', payload).then(function () { var d = new Date(); stat('Tersimpan ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2)); })
      .catch(function (e) { Object.keys(backup.d).forEach(function (k) { dirty[k] = 1; }); cfgDirty = cfgDirty || backup.c; stat('Gagal menyimpan'); toast('Gagal menyimpan nilai: ' + e.message, 'err'); });
  }
  function later() { stat('Belum disimpan…'); clearTimeout(timer); timer = setTimeout(saveNow, 2500); }
  function drawAll() {
    $('#g_head').innerHTML = gradeHeaderHtml(G.header); gradeCompute(G);
    var cfg = G.sheet.config;
    $('#g_body').innerHTML = '<div class="gwrap" id="g_wrap">' + gradeGridHtml(G, true) + '</div><div class="grid2" style="margin-top:14px"><div class="card"><h3>Lingkup Materi & Tujuan Pembelajaran (TP)</h3><p class="hint">Tampil pada bagian bawah cetakan. Isi nama lingkup materi dan rumusan TP.</p>' +
      [1, 2, 3, 4].map(function (l) { return '<div style="margin-top:10px;padding:10px;border:1px solid var(--bd);border-radius:12px"><label style="margin-top:0">Lingkup Materi ' + l + ' / BAB</label><input class="inp" data-lm="' + (l - 1) + '" value="' + esc((cfg.lm_names || [])[l - 1] || '') + '">' + [1, 2, 3, 4].map(function (t) { return '<div style="display:flex;gap:6px;align-items:center;margin-top:5px"><b style="width:34px;font-size:12px">TP' + t + '</b><input class="inp sm" data-tp="LM' + l + 'TP' + t + '" value="' + esc((cfg.tp_texts || {})['LM' + l + 'TP' + t] || '') + '" placeholder="Tujuan pembelajaran…"></div>'; }).join('') + '</div>'; }).join('') + '</div>' +
      '<div class="card"><h3>Pengaturan Nilai Akhir</h3><div class="grid2"><div><label>KKM</label><input type="number" class="inp" id="g_kkm" min="0" max="100" value="' + G.sheet.kkm + '"></div><div></div><div><label>Bobot Formatif (%)</label><input type="number" class="inp" data-w="f" min="0" value="' + cfg.weights.f + '"></div><div><label>Bobot Sumatif LM (%)</label><input type="number" class="inp" data-w="s" min="0" value="' + cfg.weights.s + '"></div><div><label>Bobot SAS (%)</label><input type="number" class="inp" data-w="sas" min="0" value="' + cfg.weights.sas + '"></div></div>' +
      '<p class="hint" style="margin-top:10px"><b>Rumus Nilai Akhir (rapor):</b> rata-rata tertimbang dari <i>rata-rata formatif</i>, <i>rata-rata sumatif LM</i>, dan <i>SAS</i> yang sudah terisi, dibulatkan. Komponen yang masih kosong tidak dihitung. Tuntas bila nilai akhir ≥ KKM. Peringkat diurutkan dari nilai akhir tertinggi.</p><label>Catatan (tercetak)</label><textarea class="inp" id="g_notes" rows="3">' + esc(cfg.notes || '') + '</textarea>' +
      '<p class="hint" style="margin-top:12px"><i class="fa-solid fa-circle-info"></i> Tips: ketik nilai 0–100; tekan Enter/↓ untuk pindah ke siswa berikutnya; tempel (Ctrl+V) kolom dari Excel langsung ke tabel. Perubahan tersimpan otomatis.</p></div></div>';
    ['g_exam', 'g_xl', 'g_pr', 'g_sv'].forEach(function (i) { $('#' + i).disabled = false; });
  }
  function load() {
    var cl = $('#g_c').value, sb = $('#g_s').value, sem = $('#g_m').value;
    if (!cl || !sb) { G = null; $('#g_head').innerHTML = gradeHeaderHtml(Object.assign({}, H0, { semester: sem })); $('#g_body').innerHTML = '<div class="card empty"><i class="fa-regular fa-clipboard"></i>Pilih kelas dan mata pelajaran untuk menampilkan daftar nilai.</div>'; return Promise.resolve(); }
    LS.setItem('se_gsel', JSON.stringify({ c: cl, s: sb }));
    return saveNow().then(function () { return safe(api('gradeSheet', { class_id: cl, subject_id: sb, semester: sem }), 'Memuat daftar nilai…'); }).then(function (r) { if (!r) return; G = r; dirty = {}; cfgDirty = false; stat(''); drawAll(); });
  }
  ['g_c', 'g_s', 'g_m'].forEach(function (i) { $('#' + i).onchange = load; });
  $('#g_sv').onclick = function () { saveNow().then(function () { toast('Nilai tersimpan.', 'ok'); }); };
  function exportHtml() { return gradeHeaderHtml(G.header) + gradeGridHtml(G, false) + gradeFooterHtml(G); }
  $('#g_pr').onclick = function () { saveNow().then(function () { printHtml(exportHtml(), true, 'Daftar-Nilai-' + G.header.subject.name + '-' + G.header.cls.name); }); };
  $('#g_xl').onclick = function () { exportXls('Daftar-Nilai-' + G.header.subject.name + '-' + G.header.cls.name, exportHtml()); };
  $('#g_exam').onclick = function () {
    api('pkgList').then(function (l) {
      var rel = l.filter(function (p) { return p.status !== 'DRAFT'; });
      var colOpts = opts(gradeCols().map(function (k) { return { v: k.c, l: k.label }; }), 'S1', 'v', 'l');
      modal({
        title: 'Tarik Nilai dari Hasil Ujian (CBT)', okText: 'Isikan ke Kolom',
        body: '<p class="hint" style="margin-top:12px">Nilai akhir ujian setiap siswa diisikan ke kolom yang dipilih. Siswa yang belum selesai ujian dibiarkan. Nilai tetap dapat diedit.</p><label>Paket ujian</label><select class="inp" id="ge_p">' + opts(rel.map(function (p) { return { v: p.id, l: p.title + ' — ' + p.subject_name + ' [' + p.status + ']' }; }), '', 'v', 'l', '— pilih paket —') + '</select><label>Isikan ke kolom</label><select class="inp" id="ge_c">' + colOpts + '</select>',
        onOk: function () {
          var pid = $('#ge_p').value, code = $('#ge_c').value; if (!pid) throw new Error('Pilih paket ujian.');
          return api('gradeFromExam', { package_id: pid }).then(function (r) {
            var n = 0; G.students.forEach(function (s) { if (r.scores[s.id] !== undefined) { s.scores[code] = r.scores[s.id]; dirty[s.id] = 1; n++; } });
            if (!n) throw new Error('Tidak ada nilai siswa kelas ini pada paket tersebut.');
            drawAll(); later(); toast(n + ' nilai dari “' + r.title + '” diisikan.', 'ok');
          });
        }
      });
    });
  };
  /* ---- interaksi tabel ---- */
  root.addEventListener('input', function (ev) {
    var t = ev.target; if (!G) return;
    if (t.classList.contains('gi')) {
      var v = t.value.replace(',', '.').trim(), s = G.students.filter(function (x) { return x.id === t.dataset.s; })[0];
      if (v === '') delete s.scores[t.dataset.c]; else { var num = Number(v); if (isNaN(num)) return; if (num < 0 || num > 100) { t.style.background = '#fee2e2'; return; } t.style.background = ''; s.scores[t.dataset.c] = num; }
      dirty[s.id] = 1; refreshComputed(); later();
    } else if (t.dataset.d) { G.sheet.config.dates[t.dataset.d] = t.value; cfgDirty = true; later(); }
    else if (t.dataset.lm !== undefined) { G.sheet.config.lm_names[Number(t.dataset.lm)] = t.value; cfgDirty = true; later(); }
    else if (t.dataset.tp) { G.sheet.config.tp_texts[t.dataset.tp] = t.value; cfgDirty = true; later(); }
    else if (t.dataset.w) { G.sheet.config.weights[t.dataset.w] = Number(t.value) || 0; cfgDirty = true; refreshComputed(); Object.keys(G.students).forEach(function (k) { dirty[G.students[k].id] = 1; }); later(); }
    else if (t.id === 'g_kkm') { G.sheet.kkm = Number(t.value) || 0; G.header.kkm = G.sheet.kkm; cfgDirty = true; $('#g_head').innerHTML = gradeHeaderHtml(G.header); refreshComputed(); Object.keys(G.students).forEach(function (k) { dirty[G.students[k].id] = 1; }); later(); }
    else if (t.id === 'g_notes') { G.sheet.config.notes = t.value; cfgDirty = true; later(); }
  });
  root.addEventListener('keydown', function (ev) {
    var t = ev.target; if (!t.classList || !t.classList.contains('gi')) return;
    if (ev.key === 'Enter' || ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault(); var inputs = $$('input.gi[data-c="' + t.dataset.c + '"]'), i = inputs.indexOf(t), n = inputs[ev.key === 'ArrowUp' ? i - 1 : i + 1]; if (n) { n.focus(); n.select(); }
    }
  });
  root.addEventListener('paste', function (ev) {
    var t = ev.target; if (!G || !t.classList || !t.classList.contains('gi')) return;
    var txt = (ev.clipboardData || window.clipboardData).getData('text'); if (!/[\n\t]/.test(txt.trim())) return;
    ev.preventDefault();
    var rows = txt.replace(/\r/g, '').split('\n').filter(function (r) { return r !== ''; }).map(function (r) { return r.split('\t'); }), codes = gradeCols().map(function (k) { return k.c; });
    var r0 = G.students.map(function (s) { return s.id; }).indexOf(t.dataset.s), c0 = codes.indexOf(t.dataset.c), n = 0;
    rows.forEach(function (row, ri) { var s = G.students[r0 + ri]; if (!s) return; row.forEach(function (val, ci) { var code = codes[c0 + ci]; if (!code) return; var v = String(val).replace(',', '.').trim(); if (v === '') return; var num = Number(v); if (isNaN(num) || num < 0 || num > 100) return; s.scores[code] = num; dirty[s.id] = 1; n++; }); });
    var sc = $('#g_wrap').scrollLeft, st = $('#g_wrap').scrollTop; drawAll(); $('#g_wrap').scrollLeft = sc; $('#g_wrap').scrollTop = st; later(); toast(n + ' nilai ditempel.', 'ok');
  });
  window.__gradeFlush = saveNow;
  return load();
};

/* ====================================================================
   9. PAKET & JADWAL UJIAN
   ==================================================================== */
var STATUS_C = { DRAFT: 'gray', AKTIF: 'green', SELESAI: 'blue' };
VIEWS.packages = function () {
  var c = $('#content'), rows = [];
  c.innerHTML = pageHead('Paket & Jadwal Ujian', 'Pilih soal dari bank (manual/acak), atur durasi, KKM, token dinamis, dan jadwal.', '<button class="btn btn-p" id="p_add"><i class="fa-solid fa-plus"></i> Paket Baru</button>') + '<div id="p_list"></div>';
  function load() { return safe(api('pkgList'), 'Memuat paket…').then(function (r) { rows = r || []; draw(); }); }
  function draw() {
    $('#p_list').innerHTML = tbl([
      { h: 'Paket', f: function (r) { return '<b>' + esc(r.title) + '</b><div class="hint" style="margin:2px 0 0">' + esc(r.subject_name) + ' • ' + esc(r.class_names) + '</div>'; } }, { h: 'Jenis', f: function (r) { return badge(r.exam_type, 'indigo'); }, c: 1 },
      { h: 'Soal', f: function (r) { return r.q_count; }, c: 1 }, { h: 'Durasi/KKM', f: function (r) { return r.duration_minutes + ' mnt • ' + r.kkm; } },
      { h: 'Jadwal', f: function (r) { return r.start_at ? fmtDT(r.start_at) + '<div class="hint" style="margin:0">s.d. ' + fmtDT(r.end_at) + '</div>' : '<span class="hint">Tanpa batas</span>'; } },
      { h: 'Status', f: function (r) { return badge(r.status, STATUS_C[r.status]) + '<div class="hint" style="margin:3px 0 0">' + r.sessions + ' peserta</div>'; } },
      { h: 'Aksi', f: function (r) { return '<div style="display:flex;gap:4px;flex-wrap:wrap;max-width:340px"><button class="btn sm" data-e="' + r.id + '" title="Ubah"><i class="fa-solid fa-pen"></i></button>' + (r.status === 'AKTIF' ? '<button class="btn sm btn-w" data-st="SELESAI|' + r.id + '">Tutup</button><button class="btn sm" data-tk="' + r.id + '"><i class="fa-solid fa-key"></i> Token</button><button class="btn sm" data-mo="' + r.id + '"><i class="fa-solid fa-tower-broadcast"></i> Awasi</button>' : '<button class="btn sm btn-g" data-st="AKTIF|' + r.id + '">Aktifkan</button>') + '<button class="btn sm" data-an="' + r.id + '" title="Hasil & analisis"><i class="fa-solid fa-chart-column"></i></button><button class="btn sm" data-gf="' + r.id + '" title="Ekspor ke Google Form"><i class="fa-brands fa-google"></i></button><button class="btn sm" data-dc="' + r.id + '" title="Kisi-kisi / Kartu soal / Kunci"><i class="fa-solid fa-file-word"></i></button><button class="btn sm btn-d" data-d="' + r.id + '"><i class="fa-solid fa-trash"></i></button></div>'; } }], rows, { empty: 'Belum ada paket ujian.' });
  }
  function tokenModal(id) {
    var t = 0, left = 0, iv = 0, m = modal({ title: 'Token Ujian', hideOk: 1, cancelText: 'Tutup', body: '<div style="text-align:center;padding:20px 0"><div class="tok" id="tkv">······</div><div class="hint" id="tkx" style="font-size:14px"></div><p class="hint">Bacakan/proyeksikan token ini kepada peserta. Token berganti otomatis agar tidak bocor ke luar kelas.</p></div>', onClose: function () { clearInterval(t); } });
    function pull() { api('pkgToken', { id: id }).then(function (r) { $('#tkv', m.el).textContent = r.token; left = r.expires_in; iv = r.interval; paint(); }); }
    function paint() { $('#tkx', m.el).textContent = iv ? 'Berganti dalam ' + mmss(left) : 'Token tetap (tidak berganti)'; }
    pull(); t = setInterval(function () { if (!iv) return; left--; if (left <= 0) pull(); else paint(); }, 1000);
  }
  c.onclick = function (ev) {
    var q = function (a) { return ev.target.closest('[' + a + ']'); }, e = q('data-e'), st = q('data-st'), tk = q('data-tk'), mo = q('data-mo'), an = q('data-an'), gf = q('data-gf'), dc = q('data-dc'), d = q('data-d');
    if (e) go('pkgedit', e.dataset.e);
    if (st) { var p = st.dataset.st.split('|'); confirmBox(p[0] === 'AKTIF' ? 'Aktifkan paket? Peserta dapat memulai ujian dengan token.' : 'Tutup ujian? Peserta yang sedang mengerjakan akan otomatis dikumpulkan.', function () { return api('pkgStatus', { id: p[1], status: p[0] }).then(load); }, p[0] === 'AKTIF' ? 'Aktifkan' : 'Tutup ujian'); }
    if (tk) tokenModal(tk.dataset.tk);
    if (mo) { S.sel.proctor = mo.dataset.mo; go('proctor'); }
    if (an) { S.sel.analysis = an.dataset.an; go('analysis'); }
    if (gf) confirmBox('Buat Google Form kuis dari paket ini? Form dibuat di Google Drive pemilik skrip.', function () { busy(true, 'Membuat Google Form…'); return api('formExport', { package_id: gf.dataset.gf }).then(function (r) { busy(false); modal({ title: 'Google Form Siap', hideOk: 1, cancelText: 'Tutup', body: '<p style="margin:12px 0">Form berhasil dibuat.</p><p><a class="btn btn-p" target="_blank" href="' + esc(r.published_url) + '">Buka Form (peserta)</a> <a class="btn" target="_blank" href="' + esc(r.edit_url) + '">Edit Form</a></p><div class="hint">' + esc(r.note) + '</div>' }); load(); }, function (er) { busy(false); throw er; }); }, 'Buat Form');
    if (dc) { var pk = rows.filter(function (r) { return r.id === dc.dataset.dc; })[0]; docDownloadModal({ package_id: pk.id }, pk.title); }
    if (d) confirmBox('Hapus paket ini?', function () { var pk = rows.filter(function (r) { return r.id === d.dataset.d; })[0]; if (pk.sessions) return new Promise(function (res) { setTimeout(function () { confirmBox('Paket memiliki ' + pk.sessions + ' peserta. Hapus BESERTA seluruh hasil ujiannya?', function () { return api('pkgDelete', { id: pk.id, force: true }).then(load); }, 'Hapus semua'); }, 50); res(); }); return api('pkgDelete', { id: pk.id }).then(load); }, 'Hapus');
  };
  $('#p_add').onclick = function () { go('pkgedit', ''); };
  return load();
};

VIEWS.pkgedit = function (id) {
  var c = $('#content'), items = [], changed = false, cfg = S.boot.settings;
  $('#vt').textContent = id ? 'Ubah Paket Ujian' : 'Paket Ujian Baru';
  function build(pkg) {
    pkg = pkg || { exam_type: 'PH', duration_minutes: 60, kkm: cfg.kkm_default, token_interval: cfg.token_interval, max_violations: cfg.max_violations, status: 'DRAFT', shuffle_questions: true, shuffle_options: true, show_result: false };
    var selCls = String(pkg.class_id || '').split(',').filter(Boolean);
    c.innerHTML = pageHead(id ? 'Ubah Paket Ujian' : 'Paket Ujian Baru', '', '<button class="btn" id="k_back"><i class="fa-solid fa-arrow-left"></i> Kembali</button><button class="btn btn-p" id="k_save"><i class="fa-solid fa-floppy-disk"></i> Simpan Paket</button>') +
      '<div class="card"><div class="grid3"><div style="grid-column:span 2"><label>Judul paket *</label><input class="inp" id="k_title" value="' + esc(pkg.title || '') + '"></div><div><label>Jenis</label><select class="inp" id="k_type">' + opts(['PH', 'PTS', 'PAS', 'ASAJ', 'TKA', 'REMEDIAL'].map(function (x) { return { v: x, l: x }; }), pkg.exam_type) + '</select></div>' +
      '<div><label>Mata pelajaran *</label><select class="inp" id="k_sub">' + opts(S.boot.subjects, pkg.subject_id, 'id', 'name', '— pilih —') + '</select></div><div><label>Durasi (menit)</label><input type="number" class="inp" id="k_dur" value="' + pkg.duration_minutes + '"></div><div><label>KKM</label><input type="number" class="inp" id="k_kkm" value="' + pkg.kkm + '"></div>' +
      '<div><label>Token berganti tiap (menit, 0 = tetap)</label><input type="number" class="inp" id="k_iv" value="' + pkg.token_interval + '"></div><div><label>Token tetap (jika 0)</label><input class="inp" id="k_tok" value="' + esc(pkg.token || '') + '" placeholder="otomatis"></div><div><label>Maks. pelanggaran sebelum terkunci</label><input type="number" class="inp" id="k_vio" value="' + pkg.max_violations + '"></div>' +
      '<div><label>Mulai dapat diakses</label><input type="datetime-local" class="inp" id="k_s" value="' + toLocalInput(pkg.start_at) + '"></div><div><label>Batas akhir mulai</label><input type="datetime-local" class="inp" id="k_e" value="' + toLocalInput(pkg.end_at) + '"></div><div><label>Status</label><select class="inp" id="k_st">' + opts(['DRAFT', 'AKTIF', 'SELESAI'].map(function (x) { return { v: x, l: x }; }), pkg.status) + '</select></div></div>' +
      '<label>Peserta (kelas) — kosongkan untuk semua kelas</label><div id="k_cls" style="display:flex;gap:8px;flex-wrap:wrap">' + classList().map(function (x) { return '<label style="display:flex;gap:5px;align-items:center;margin:0;font-weight:500;background:#f1f5f9;padding:5px 10px;border-radius:99px"><input type="checkbox" value="' + x.id + '"' + (selCls.indexOf(x.id) >= 0 ? ' checked' : '') + '> ' + esc(x.name) + '</label>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:6px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="k_sq"' + (pkg.shuffle_questions ? ' checked' : '') + '> Acak urutan soal (grup wacana tetap utuh)</label><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="k_so"' + (pkg.shuffle_options ? ' checked' : '') + '> Acak opsi jawaban</label><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="k_sr"' + (pkg.show_result ? ' checked' : '') + '> Tampilkan nilai ke peserta setelah selesai</label></div></div>' +
      '<div class="card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div><h3>Soal dalam Paket</h3><div class="hint" id="k_sum"></div></div><div style="display:flex;gap:8px"><button class="btn" id="k_pick"><i class="fa-solid fa-list-check"></i> Pilih dari Bank</button><button class="btn" id="k_rand"><i class="fa-solid fa-shuffle"></i> Ambil Acak</button></div></div><div id="k_items" style="margin-top:10px"></div></div>';
    $('#k_back').onclick = function () { go('packages'); }; $('#k_save').onclick = save; $('#k_pick').onclick = picker; $('#k_rand').onclick = randomPick;
    $('#k_items').onclick = function (ev) {
      var u = ev.target.closest('[data-u]'), dn = ev.target.closest('[data-dn]'), r = ev.target.closest('[data-r]');
      if (u && +u.dataset.u > 0) { var i = +u.dataset.u; var t = items[i]; items[i] = items[i - 1]; items[i - 1] = t; changed = true; drawItems(); }
      if (dn && +dn.dataset.dn < items.length - 1) { var j = +dn.dataset.dn; var t2 = items[j]; items[j] = items[j + 1]; items[j + 1] = t2; changed = true; drawItems(); }
      if (r) { items.splice(+r.dataset.r, 1); changed = true; drawItems(); }
    };
    $('#k_items').oninput = function (ev) { if (ev.target.dataset.w !== undefined) { items[+ev.target.dataset.w].weight_score = Number(ev.target.value) || 1; changed = true; sum(); } };
    drawItems();
  }
  function sum() { var w = items.reduce(function (a, b) { return a + (Number(b.weight_score) || 0); }, 0); $('#k_sum').textContent = items.length + ' soal • total bobot ' + fmtNum(w, 1) + ' (nilai akhir dinormalisasi ke 0–100)'; }
  function drawItems() {
    sum();
    $('#k_items').innerHTML = tbl([{ h: 'No', f: function (r, i) { return i + 1; }, c: 1 }, { h: 'Soal', f: function (r) { return (r.stimulus_title ? '<div class="hint" style="margin:0"><i class="fa-solid fa-link"></i> ' + esc(r.stimulus_title) + '</div>' : '') + esc(String(r.question_text).slice(0, 130)); } }, { h: 'Tipe', f: function (r) { return badge(QLABEL[r.question_type], QCOLOR[r.question_type]); } },
      { h: 'Bobot', f: function (r, i) { return '<input type="number" class="inp sm" style="width:80px" step="0.5" data-w="' + i + '" value="' + r.weight_score + '">'; } }, { h: '', f: function (r, i) { return '<button class="btn sm" data-u="' + i + '"><i class="fa-solid fa-arrow-up"></i></button> <button class="btn sm" data-dn="' + i + '"><i class="fa-solid fa-arrow-down"></i></button> <button class="btn sm btn-d" data-r="' + i + '"><i class="fa-solid fa-xmark"></i></button>'; } }], items, { empty: 'Belum ada soal. Pilih dari Bank Soal atau ambil acak.' });
  }
  function addQs(list) { var have = {}; items.forEach(function (x) { have[x.id] = 1; }); list.forEach(function (q) { if (!have[q.id]) { q.weight_score = q.max_score || 1; q.stimulus_title = q.stimulus ? q.stimulus.title : (q.stimulus_title || ''); items.push(q); } }); changed = true; drawItems(); }
  function picker() { loadSets().catch(function () {}).then(openPicker); }
  function openPicker() {
    var rows = [];
    var m = modal({
      title: 'Pilih Soal dari Bank', wide: 1, okText: 'Tambahkan', body: '<div class="toolbar" style="margin-top:10px"><div style="min-width:200px"><label>Paket soal</label><select class="inp" id="pk_p">' + opts(SETS.map(function (s) { return { v: s.name || '__none', l: (s.name || '(Tanpa paket)') + ' — ' + s.count }; }), '', 'v', 'l', 'Semua paket') + '</select></div><div><label>Mapel</label><select class="inp" id="pk_s">' + opts(S.boot.subjects, $('#k_sub').value, 'id', 'name', 'Semua') + '</select></div><div><label>Tipe</label><select class="inp" id="pk_t">' + opts(QTYPES.map(function (t) { return { v: t, l: QLABEL[t] }; }), '', 'v', 'l', 'Semua') + '</select></div><div style="flex:1"><label>Cari</label><input class="inp" id="pk_x"></div></div><div id="pk_l" style="max-height:50vh;overflow:auto"></div>',
      onOpen: function (mm) { var t; function ld() { api('bankList', { set_name: $('#pk_p', mm.el).value, subject_id: $('#pk_s', mm.el).value, type: $('#pk_t', mm.el).value, q: $('#pk_x', mm.el).value }).then(function (r) { rows = r; var have = {}; items.forEach(function (x) { have[x.id] = 1; }); $('#pk_l', mm.el).innerHTML = tbl([{ h: '<input type="checkbox" id="pk_all" title="Pilih semua">', f: function (q) { return have[q.id] ? '✓' : '<input type="checkbox" data-pk="' + q.id + '">'; }, c: 1 }, { h: 'Soal', f: function (q) { return (q.stimulus ? '<div class="hint" style="margin:0"><i class="fa-solid fa-link"></i> ' + esc(q.stimulus.title) + '</div>' : '') + esc(q.question_text.slice(0, 130)); } }, { h: 'Tipe', f: function (q) { return badge(QLABEL[q.question_type], QCOLOR[q.question_type]); } }, { h: 'Mutu', f: function (q) { return esc(q.quality_status || '-'); } }], r); var all = $('#pk_all', mm.el); if (all) all.onclick = function () { var on = this.checked; $$('[data-pk]', mm.el).forEach(function (x) { x.checked = on; }); }; }); } ld(); ['pk_p', 'pk_s', 'pk_t'].forEach(function (i) { $('#' + i, mm.el).onchange = ld; }); $('#pk_x', mm.el).oninput = function () { clearTimeout(t); t = setTimeout(ld, 400); }; },
      onOk: function (mm) { var ids = $$('[data-pk]:checked', mm.el).map(function (x) { return x.dataset.pk; }); addQs(rows.filter(function (r) { return ids.indexOf(r.id) >= 0; })); }
    });
  }
  function randomPick() {
    modal({
      title: 'Ambil Soal Acak', okText: 'Ambil', body: '<label>Mapel</label><select class="inp" id="rp_s">' + opts(S.boot.subjects, $('#k_sub').value, 'id', 'name', 'Semua') + '</select><label>Jumlah soal</label><input type="number" class="inp" id="rp_n" value="10" min="1"><label>Tipe (kosong = semua)</label><div style="display:flex;gap:10px;flex-wrap:wrap">' + QTYPES.map(function (t) { return '<label style="display:flex;gap:5px;align-items:center;margin:0;font-weight:500"><input type="checkbox" class="rp_t" value="' + t + '"> ' + QLABEL[t] + '</label>'; }).join('') + '</div><label>Level</label><select class="inp" id="rp_l">' + opts(LEVELS, '', 'v', 'l', 'Semua') + '</select><div class="hint">Soal yang berbagi wacana diambil sekaligus agar wacana tidak terpisah.</div>',
      onOk: function () { return api('pkgPick', { subject_id: $('#rp_s').value, count: $('#rp_n').value, types: $$('.rp_t:checked').map(function (x) { return x.value; }), level: $('#rp_l').value, exclude: items.map(function (x) { return x.id; }) }).then(function (r) { if (!r.length) throw new Error('Tidak ada soal yang cocok.'); addQs(r); toast(r.length + ' soal ditambahkan.', 'ok'); }); }
    });
  }
  function save() {
    var cls = $$('#k_cls input:checked').map(function (x) { return x.value; }).join(',');
    var pkg = { id: id || undefined, title: $('#k_title').value.trim(), subject_id: $('#k_sub').value, class_id: cls, exam_type: $('#k_type').value, duration_minutes: Number($('#k_dur').value), kkm: Number($('#k_kkm').value), token_interval: Number($('#k_iv').value) || 0, token: $('#k_tok').value.trim(), max_violations: Number($('#k_vio').value) || 3, start_at: fromLocalInput($('#k_s').value), end_at: fromLocalInput($('#k_e').value), status: $('#k_st').value, shuffle_questions: $('#k_sq').checked, shuffle_options: $('#k_so').checked, show_result: $('#k_sr').checked };
    safe(api('pkgSave', { pkg: pkg, items: items.map(function (x) { return { question_id: x.id, weight_score: x.weight_score }; }), items_changed: changed }), 'Menyimpan paket…').then(function (r) { if (r) { toast('Paket tersimpan.', 'ok'); go('packages'); } });
  }
  if (!id) return build();
  return safe(api('pkgGet', { id: id }), 'Memuat paket…').then(function (d) { if (!d) return; items = d.items; build(d.pkg); });
};

/* ====================================================================
   10. PENGAWASAN REAL-TIME (polling tiap 5 detik)
   ==================================================================== */
function pkgPicker(key, onPick, onlyActive) {
  return api('pkgList').then(function (l) {
    if (onlyActive) l = l.filter(function (p) { return p.status !== 'DRAFT'; });
    var html = '<div class="toolbar"><div style="min-width:280px"><label>Paket ujian</label><select class="inp" id="pp">' + opts(l.map(function (p) { return { v: p.id, l: p.title + ' — ' + p.subject_name + ' [' + p.status + ']' }; }), S.sel[key] || '', 'v', 'l', '— pilih paket —') + '</select></div>' + (onPick.extra || '') + '</div>';
    return { html: html, list: l };
  });
}
var ST_LABEL = { BELUM_LOGIN: ['Belum Login', 'gray'], MENGERJAKAN: ['Mengerjakan', 'blue'], SELESAI: ['Selesai', 'green'], TERINDIKASI_CURANG: ['Terindikasi Curang', 'amber'], TERKUNCI: ['Terkunci', 'red'] };
VIEWS.proctor = function () {
  var c = $('#content'), data = null, rem = {};
  c.innerHTML = pageHead('Pengawasan Real-Time', 'Pantau status peserta, pelanggaran anti-cheat, dan kendalikan ujian secara langsung (pembaruan otomatis tiap 5 detik).') + '<div id="pp_w"></div><div id="pr_b"></div>';
  return pkgPicker('proctor', {}, true).then(function (p) {
    $('#pp_w').innerHTML = p.html; $('#pp').onchange = function () { S.sel.proctor = this.value; poll(); };
    function poll() {
      var id = S.sel.proctor; if (!id) { $('#pr_b').innerHTML = '<div class="card empty"><i class="fa-solid fa-tower-broadcast"></i>Pilih paket ujian untuk mulai mengawasi.</div>'; return; }
      api('monitor', { package_id: id }).then(function (d) { data = d; d.rows.forEach(function (r) { if (r.remaining !== null) rem[r.student_id] = r.remaining; }); draw(); }).catch(function (e) { toast(e.message, 'err'); });
    }
    var tkLeft = 0, tkIv = 0;
    function draw() {
      var d = data, s = d.summary; tkLeft = d.token.expires_in; tkIv = d.token.interval;
      var cl = {}; d.rows.forEach(function (r) { cl[r.class_name] = 1; });
      var fc = ($('#pr_fc') || {}).value || '', fs = ($('#pr_fs') || {}).value || '';
      var rows = d.rows.filter(function (r) { return (!fc || r.class_name === fc) && (!fs || r.state === fs); });
      $('#pr_b').innerHTML = '<div class="grid4" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:12px"><div class="card" style="text-align:center"><div class="hint" style="margin:0">TOKEN SAAT INI</div><div class="tok" style="font-size:30px" id="pr_tok">' + esc(d.token.token) + '</div><div class="hint" style="margin:0" id="pr_tl"></div></div>' +
        [['Total', s.total, '#64748b'], ['Belum login', s.belum, '#94a3b8'], ['Mengerjakan', s.mengerjakan, '#3b82f6'], ['Selesai', s.selesai, '#22c55e'], ['Pelanggaran', s.curang, '#ef4444']].map(function (x) { return '<div class="card" style="text-align:center"><div style="font-size:30px;font-weight:800;color:' + x[2] + '">' + x[1] + '</div><div class="hint" style="margin:0">' + x[0] + '</div></div>'; }).join('') + '</div>' +
        '<div class="toolbar"><div><label>Kelas</label><select class="inp" id="pr_fc">' + opts(Object.keys(cl).sort().map(function (x) { return { v: x, l: x }; }), fc, 'v', 'l', 'Semua') + '</select></div><div><label>Status</label><select class="inp" id="pr_fs">' + opts(Object.keys(ST_LABEL).map(function (x) { return { v: x, l: ST_LABEL[x][0] }; }), fs, 'v', 'l', 'Semua') + '</select></div><div style="flex:1"></div><button class="btn btn-w" id="pr_all"><i class="fa-solid fa-clock"></i> Tambah Waktu Semua</button></div>' +
        tbl([{ h: 'Peserta', f: function (r) { return '<span class="dot ' + (r.online ? 'on' : '') + '"></span><b>' + esc(r.name) + '</b><div class="hint" style="margin:0 0 0 15px">' + esc(r.class_name) + ' • ' + esc(r.nis) + '</div>'; } }, { h: 'Status', f: function (r) { var l = ST_LABEL[r.state]; return badge(l[0], l[1]); } },
          { h: 'Progres', f: function (r) { var pc = r.total_q ? Math.round(r.answered / r.total_q * 100) : 0; return r.session_id ? '<div class="bar" style="width:110px"><i style="width:' + pc + '%"></i></div><div class="hint" style="margin:2px 0 0">' + r.answered + '/' + r.total_q + '</div>' : '-'; } },
          { h: 'Sisa Waktu', f: function (r) { return r.remaining !== null && r.state !== 'SELESAI' ? '<span data-rem="' + r.student_id + '">' + mmss(rem[r.student_id]) + '</span>' + (r.extra ? ' <span class="hint">(+' + r.extra + ')</span>' : '') : (r.score !== null ? '<b>Nilai ' + fmtNum(r.score, 1) + '</b>' : '-'); } },
          { h: 'Pelanggaran', f: function (r) { return r.cheat_count ? '<b style="color:#dc2626">' + r.cheat_count + 'x</b><div class="hint" style="margin:0">' + esc(r.last_event) + '</div>' : '0'; }, c: 1 },
          { h: 'Aksi', f: function (r) { if (!r.session_id || r.state === 'SELESAI') return ''; return '<button class="btn sm" data-a="RESET_LOGIN|' + r.session_id + '" title="Reset login">Reset Login</button> ' + (r.state === 'TERKUNCI' ? '<button class="btn sm btn-g" data-a="UNLOCK|' + r.session_id + '">Buka Kunci</button> ' : '') + '<button class="btn sm" data-a="ADD_TIME|' + r.session_id + '">+Waktu</button> <button class="btn sm btn-d" data-a="FORCE_FINISH|' + r.session_id + '">Paksa Selesai</button>'; } }], rows, { empty: 'Tidak ada peserta.' });
      $('#pr_fc').onchange = $('#pr_fs').onchange = draw; paintTok();
    }
    function paintTok() { var t = $('#pr_tl'); if (t) t.textContent = tkIv ? 'berganti dalam ' + mmss(tkLeft) : 'token tetap'; }
    c.onclick = function (ev) {
      var a = ev.target.closest('[data-a]');
      if (ev.target.closest('#pr_all')) { modal({ title: 'Tambah Waktu Semua Peserta', body: '<label>Menit tambahan</label><input type="number" class="inp" id="am" value="10" min="1">', onOk: function () { return api('proctorAction', { action: 'ADD_TIME_ALL', package_id: S.sel.proctor, minutes: $('#am').value }).then(function (r) { toast(r.affected + ' peserta ditambah waktu.', 'ok'); poll(); }); } }); }
      if (!a) return; var p = a.dataset.a.split('|'), act = p[0], sid = p[1];
      var run = function (min) { return api('proctorAction', { action: act, session_id: sid, minutes: min }).then(function () { toast('Berhasil.', 'ok'); poll(); }); };
      if (act === 'ADD_TIME') modal({ title: 'Tambah Waktu', body: '<label>Menit tambahan</label><input type="number" class="inp" id="am" value="10" min="1">', onOk: function () { return run($('#am').value); } });
      else if (act === 'FORCE_FINISH') confirmBox('Paksa selesai? Jawaban saat ini dikumpulkan dan dinilai.', function () { return run(); }, 'Paksa Selesai');
      else safe(run());
    };
    every(function () { Object.keys(rem).forEach(function (k) { rem[k] = Math.max(0, rem[k] - 1); }); $$('[data-rem]').forEach(function (el) { el.textContent = mmss(rem[el.dataset.rem]); }); if (tkIv) { tkLeft = Math.max(0, tkLeft - 1); paintTok(); } }, 1000);
    every(poll, 5000); poll();
  });
};

/* ====================================================================
   11. KOREKSI URAIAN
   ==================================================================== */
VIEWS.essay = function () {
  var c = $('#content');
  c.innerHTML = pageHead('Koreksi Uraian', 'Beri skor jawaban uraian. Nilai akhir peserta dihitung ulang otomatis.') + '<div id="pp_w"></div><div id="es_b"></div>';
  return pkgPicker('essay', {}, true).then(function (p) {
    $('#pp_w').innerHTML = p.html;
    function load() {
      S.sel.essay = $('#pp').value; if (!S.sel.essay) { $('#es_b').innerHTML = ''; return; }
      safe(api('essayList', { package_id: S.sel.essay }), 'Memuat jawaban…').then(function (l) {
        if (!l) return; if (!l.length) { $('#es_b').innerHTML = '<div class="card empty"><i class="fa-solid fa-circle-check"></i>Tidak ada jawaban uraian untuk dikoreksi.</div>'; return; }
        var last = '', h = '';
        l.forEach(function (e) {
          if (e.question_id !== last) { last = e.question_id; h += '<div class="card" style="margin-top:14px;background:#eef2ff;border-color:#c7d2fe">' + (e.stimulus ? '<div class="hint" style="margin:0 0 6px">' + esc(e.stimulus.slice(0, 220)) + '…</div>' : '') + '<b>' + nl2br(e.question) + '</b>' + (e.key ? '<div class="hint"><b>Jawaban model:</b> ' + esc(e.key) + '</div>' : '') + (e.rubric ? '<div class="hint"><b>Rubrik:</b> ' + esc(e.rubric) + '</div>' : '') + '</div>'; }
          h += '<div class="card" style="margin-top:6px;display:grid;grid-template-columns:1fr 170px;gap:12px;align-items:center"><div><b>' + esc(e.student) + '</b><div style="margin-top:4px;line-height:1.6">' + nl2br(e.answer) + '</div></div><div><label style="margin:0">Skor (maks ' + e.max + ') ' + (e.graded ? badge('✓', 'green') : '') + '</label><input type="number" class="inp es" min="0" max="' + e.max + '" step="0.5" data-id="' + e.answer_id + '" value="' + (e.graded ? e.earned : '') + '" placeholder="0–' + e.max + '"></div></div>';
        });
        $('#es_b').innerHTML = h;
        $$('.es').forEach(function (i) { i.onchange = function () { if (i.value === '') return; api('essayScore', { answer_id: i.dataset.id, score: i.value }).then(function () { i.style.borderColor = '#22c55e'; toast('Skor tersimpan.', 'ok'); }).catch(function (e) { toast(e.message, 'err'); }); }; });
      });
    }
    $('#pp').onchange = load; load();
  });
};

/* ====================================================================
   12. HASIL & ANALISIS (klasikal, butir soal, grafik)
   ==================================================================== */
VIEWS.analysis = function () {
  var c = $('#content'), A = null;
  c.innerHTML = pageHead('Hasil Ujian & Analisis Butir Soal', 'Statistik nilai, ketuntasan KKM, tingkat kesukaran (P), daya pembeda (D, formula Kelley), dan efektivitas pengecoh.', '<button class="btn" id="an_pr" disabled><i class="fa-solid fa-print"></i> Cetak</button><button class="btn" id="an_xl" disabled><i class="fa-solid fa-file-excel"></i> Excel</button><button class="btn btn-g" id="an_sv" disabled><i class="fa-solid fa-database"></i> Simpan Mutu ke Bank Soal</button>') + '<div id="pp_w"></div><div id="an_b"></div>';
  var Q_C = { 'Layak Simpan': 'green', 'Perlu Revisi': 'amber', 'Ditolak': 'red', 'Belum cukup data': 'gray' };
  return pkgPicker('analysis', {}, true).then(function (p) {
    $('#pp_w').innerHTML = p.html;
    function load() {
      S.sel.analysis = $('#pp').value; if (!S.sel.analysis) { $('#an_b').innerHTML = ''; return; }
      safe(api('analysis', { package_id: S.sel.analysis }), 'Menganalisis hasil…').then(function (a) { if (!a) return; A = a; draw(); $('#an_pr').disabled = $('#an_xl').disabled = $('#an_sv').disabled = !a.n; });
    }
    function rankTable(print) { return tbl([{ h: 'Rank', f: function (r) { return r.rank; }, c: 1 }, { h: 'Nama', f: function (r) { return esc(r.name); } }, { h: 'Kelas', f: function (r) { return esc(r.class_name); } }, { h: 'Nilai', f: function (r) { return '<b>' + fmtNum(r.score, 1) + '</b>' + (r.needs_manual ? ' <span class="hint">(uraian belum dikoreksi)</span>' : ''); }, c: 1 }, { h: 'Status', f: function (r) { return r.passed ? 'Tuntas' : 'Remedial'; }, c: 1 }, { h: 'Pelanggaran', f: function (r) { return r.cheat; }, c: 1 }], A.ranking); }
    function itemTable() {
      return tbl([{ h: 'No', f: function (r) { return r.no; }, c: 1 }, { h: 'Soal', f: function (r) { return badge(QLABEL[r.type], QCOLOR[r.type]) + '<div style="max-width:380px;margin-top:3px">' + esc(r.text.slice(0, 110)) + '</div>'; } }, { h: 'P', f: function (r) { return fmtNum(r.P, 2); }, c: 1 }, { h: 'Kesukaran', f: function (r) { return r.P_cat; }, c: 1 }, { h: 'D', f: function (r) { return fmtNum(r.D, 2); }, c: 1 }, { h: 'Daya Pembeda', f: function (r) { return r.D_cat; }, c: 1 },
        { h: 'Pengecoh', f: function (r) { return r.distractors ? r.distractors.map(function (d) { return '<span title="' + d.status + '" style="display:inline-block;margin-right:6px;' + (d.is_key ? 'font-weight:800;color:#047857' : (d.status === 'Tidak berfungsi' ? 'color:#dc2626' : '')) + '">' + d.key + ':' + d.total + '</span>'; }).join('') : '-'; } }, { h: 'Rekomendasi', f: function (r) { return badge(r.quality, Q_C[r.quality]); }, c: 1 }], A.items);
    }
    function draw() {
      var s = A.stats, b = $('#an_b');
      if (!A.n) { b.innerHTML = '<div class="card empty"><i class="fa-solid fa-chart-column"></i>Belum ada peserta yang menyelesaikan ujian ini.</div>'; return; }
      b.innerHTML = (A.pending_manual ? '<div class="card" style="border-color:#fcd34d;background:#fffbeb;margin-bottom:12px"><i class="fa-solid fa-triangle-exclamation"></i> ' + A.pending_manual + ' peserta masih memiliki uraian yang belum dikoreksi — nilai bersifat sementara. <a href="#" id="an_es" style="color:#4338ca;font-weight:700">Koreksi sekarang</a></div>' : '') +
        '<div class="grid4" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr));margin-bottom:12px">' + [['Peserta', A.n], ['Rata-rata', s.mean], ['Tertinggi', s.max], ['Terendah', s.min], ['Simpangan baku', s.sd], ['Tuntas (KKM ' + A.pkg.kkm + ')', s.pass + ' (' + s.pass_pct + '%)']].map(function (x) { return '<div class="sc"><div><b>' + x[1] + '</b><span>' + x[0] + '</span></div></div>'; }).join('') + '</div>' +
        '<div class="grid3" style="grid-template-columns:1.4fr 1fr 1.4fr"><div class="card"><h3>Distribusi Nilai</h3><div style="height:230px"><canvas id="an1"></canvas></div></div><div class="card"><h3>Ketuntasan KKM</h3><div style="height:230px"><canvas id="an2"></canvas></div></div><div class="card"><h3>Kualitas Butir (P & D)</h3><div style="height:230px"><canvas id="an3"></canvas></div></div></div>' +
        '<h3 style="margin:18px 0 8px">Analisis Butir Soal <span class="hint" style="display:inline">Kelompok atas/bawah: ' + A.group_size + ' peserta (' + (A.n >= 30 ? '27% Kelley' : '50%, peserta < 30') + ')</span></h3>' + itemTable() +
        '<h3 style="margin:18px 0 8px">Penguasaan per Indikator</h3>' + tbl([{ h: 'Indikator / Materi', f: function (r) { return esc(r.indicator); } }, { h: 'Butir', f: function (r) { return r.items; }, c: 1 }, { h: 'Penguasaan', f: function (r) { return '<div style="display:flex;gap:8px;align-items:center"><div class="bar" style="width:140px"><i style="width:' + Math.round(r.mastery * 100) + '%;background:' + (r.mastery < 0.6 ? '#ef4444' : '#22c55e') + '"></i></div>' + Math.round(r.mastery * 100) + '%</div>'; } }], A.indicators, { empty: 'Belum ada metadata indikator.' }) +
        '<h3 style="margin:18px 0 8px">Peringkat Peserta</h3>' + rankTable();
      var es = $('#an_es'); if (es) es.onclick = function (e) { e.preventDefault(); S.sel.essay = S.sel.analysis; go('essay'); };
      mkChart('an1', { type: 'bar', data: { labels: A.hist.labels, datasets: [{ label: 'Peserta', data: A.hist.values, backgroundColor: A.hist.labels.map(function (l, i) { return i * 10 + 10 <= A.pkg.kkm ? '#f87171' : '#6366f1'; }), borderRadius: 6 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
      mkChart('an2', { type: 'doughnut', data: { labels: ['Tuntas', 'Remedial'], datasets: [{ data: [s.pass, s.remedial], backgroundColor: ['#22c55e', '#ef4444'], borderWidth: 0 }] }, options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom' } } } });
      mkChart('an3', { type: 'bar', data: { labels: A.items.map(function (i) { return i.no; }), datasets: [{ label: 'P (kesukaran)', data: A.items.map(function (i) { return i.P; }), backgroundColor: '#6366f1', borderRadius: 4 }, { label: 'D (daya pembeda)', data: A.items.map(function (i) { return i.D; }), backgroundColor: '#f59e0b', borderRadius: 4 }] }, options: { maintainAspectRatio: false, scales: { y: { min: -0.2, max: 1 } }, plugins: { legend: { position: 'bottom' } } } });
    }
    function printable() { var imgs = ['an1', 'an2', 'an3'].map(function (id) { var cv = document.getElementById(id); return cv ? '<img src="' + cv.toDataURL() + '" style="height:170px;margin:4px">' : ''; }).join(''); return kop() + '<div style="text-align:center;font-weight:800">LAPORAN HASIL & ANALISIS BUTIR SOAL</div><div style="text-align:center;margin-bottom:8px">' + esc(A.pkg.title) + ' — ' + esc(A.pkg.subject) + ' (KKM ' + A.pkg.kkm + ')</div><div style="text-align:center">' + imgs + '</div><p>Peserta ' + A.n + ' • Rata-rata ' + A.stats.mean + ' • Tertinggi ' + A.stats.max + ' • Terendah ' + A.stats.min + ' • SD ' + A.stats.sd + ' • Tuntas ' + A.stats.pass + ' (' + A.stats.pass_pct + '%)</p><h4>Analisis Butir</h4>' + itemTable() + '<h4 style="margin-top:10px">Peringkat</h4>' + rankTable(); }
    $('#pp').onchange = load;
    $('#an_pr').onclick = function () { printHtml(printable(), true, 'Analisis-' + A.pkg.title); };
    $('#an_xl').onclick = function () { exportXls('analisis-' + A.pkg.title, '<h3>' + esc(A.pkg.title) + '</h3>' + itemTable() + '<br>' + rankTable()); };
    $('#an_sv').onclick = function () { confirmBox('Simpan nilai P, D, dan rekomendasi mutu ke setiap butir di Bank Soal?', function () { return api('analysisSave', { package_id: S.sel.analysis }).then(function (r) { toast(r.updated + ' butir diperbarui di Bank Soal.', 'ok'); }); }, 'Simpan'); };
    load();
  });
};

/* ====================================================================
   13. REMEDIAL & PENGAYAAN
   ==================================================================== */
VIEWS.remedial = function () {
  var c = $('#content'), R = null, tpl = '';
  c.innerHTML = pageHead('Program Remedial & Pengayaan', 'Pengelompokan otomatis berdasarkan KKM dan indikator dengan penguasaan terendah.', '<button class="btn btn-p" id="rm_build"><i class="fa-solid fa-wand-magic-sparkles"></i> Susun Program Otomatis</button><button class="btn" id="rm_pkg"><i class="fa-solid fa-file-circle-plus"></i> Buat Paket Remedial</button>') + '<div id="pp_w"></div><div id="rm_b"></div>';
  return Promise.all([pkgPicker('remedial', {}, true), api('settingsGet')]).then(function (res) {
    tpl = res[1].wa_template; $('#pp_w').innerHTML = res[0].html;
    function load() { S.sel.remedial = $('#pp').value; if (!S.sel.remedial) { $('#rm_b').innerHTML = ''; return; } safe(api('remedialList', { package_id: S.sel.remedial })).then(function (r) { if (r) { R = r; draw(); } }); }
    function wa(r) {
      var ph = String(r.parent_phone || '').replace(/\D/g, ''); if (!ph) return '<span class="hint">no HP kosong</span>'; if (ph.charAt(0) === '0') ph = '62' + ph.slice(1);
      var msg = tpl.replace('{nama}', r.name).replace('{ujian}', R.pkg.title).replace('{nilai}', fmtNum(r.final_score, 1)).replace('{status}', r.program_type === 'REMEDIAL' ? 'perlu remedial' : 'tuntas (program pengayaan)').replace('{sekolah}', S.boot.school.school_name || '');
      return '<a class="btn sm btn-g" target="_blank" href="https://wa.me/' + ph + '?text=' + encodeURIComponent(msg) + '"><i class="fa-brands fa-whatsapp"></i> Kabari</a>';
    }
    function draw() {
      var rem = R.list.filter(function (x) { return x.program_type === 'REMEDIAL'; }).length;
      $('#rm_b').innerHTML = (R.top_weak.length ? '<div class="card" style="margin-bottom:12px"><h3>Indikator dengan Kesalahan Tertinggi (kelas)</h3>' + R.top_weak.map(function (w) { return '<div style="margin-top:8px"><div style="display:flex;justify-content:space-between"><span>' + esc(w.indicator) + '</span><b>' + Math.round(w.error * 100) + '% salah</b></div><div class="bar"><i style="width:' + Math.round(w.error * 100) + '%;background:#ef4444"></i></div></div>'; }).join('') + '</div>' : '') +
        (R.list.length ? '<div class="hint">' + rem + ' peserta remedial • ' + (R.list.length - rem) + ' peserta pengayaan</div>' : '<div class="card empty"><i class="fa-solid fa-life-ring"></i>Klik “Susun Program Otomatis” untuk membuat program dari hasil ujian.</div>') +
        (R.list.length ? tbl([{ h: 'Peserta', f: function (r) { return '<b>' + esc(r.name) + '</b><div class="hint" style="margin:0">' + esc(r.class_name) + '</div>'; } }, { h: 'Nilai', f: function (r) { return fmtNum(r.final_score, 1); }, c: 1 }, { h: 'Program', f: function (r) { return badge(r.program_type, r.program_type === 'REMEDIAL' ? 'red' : 'green'); }, c: 1 },
          { h: 'Indikator ' + '& Rekomendasi', f: function (r) { return '<div style="max-width:440px">' + esc(r.recommendation) + '</div>'; } }, { h: 'Status', f: function (r) { return '<select class="inp sm" data-rs="' + r.id + '">' + opts(['BARU', 'BERLANGSUNG', 'SELESAI'].map(function (x) { return { v: x, l: x }; }), r.remedial_status) + '</select>'; } }, { h: 'Wali', f: wa }], R.list) : '');
      $$('[data-rs]').forEach(function (s) { s.onchange = function () { api('remedialStatus', { id: s.dataset.rs, status: s.value }).then(function () { toast('Status diperbarui.', 'ok'); }); }; });
    }
    $('#pp').onchange = load;
    $('#rm_build').onclick = function () { if (!$('#pp').value) return toast('Pilih paket.', 'err'); safe(api('remedialBuild', { package_id: $('#pp').value }), 'Menyusun program…').then(function (r) { if (r) { R = r; draw(); toast('Program tersusun.', 'ok'); } }); };
    $('#rm_pkg').onclick = function () { if (!$('#pp').value) return toast('Pilih paket.', 'err'); confirmBox('Buat paket remedial (draf) dari butir dengan penguasaan rendah + soal sejenis di bank?', function () { return api('remedialPackage', { package_id: $('#pp').value }).then(function (r) { toast('Paket "' + r.title + '" (' + r.q_count + ' soal) dibuat.', 'ok'); go('pkgedit', r.id); }); }, 'Buat'); };
    load();
  });
};

/* ====================================================================
   14. PENGATURAN & LOG
   ==================================================================== */
VIEWS.settings = function () {
  var c = $('#content');
  return safe(api('settingsGet')).then(function (s) {
    if (!s) return;
    c.innerHTML = pageHead('Pengaturan Sistem', '', '<button class="btn btn-p" id="st_sv"><i class="fa-solid fa-floppy-disk"></i> Simpan</button>') +
      '<div class="card"><h3><i class="fa-solid fa-wand-magic-sparkles" style="color:#6366f1"></i> AI Generator (Google Gemini)</h3><p class="hint">Dapatkan API Key gratis di aistudio.google.com/apikey. Kunci disimpan aman di Script Properties dan tidak pernah dikirim ke browser. Status: ' + (s.has_key ? badge('Terpasang', 'green') : badge('Belum diatur', 'red')) + '</p><div class="grid2"><div><label>API Key Gemini</label><input class="inp" id="st_key" type="password" placeholder="' + (s.has_key ? '•••••••• (kosongkan bila tidak diubah)' : 'AIza…') + '"></div><div><label>Model</label><input class="inp" id="st_model" value="' + esc(s.gemini_model) + '"></div></div>' + (s.has_key ? '<button class="btn sm btn-d" id="st_clr" style="margin-top:10px">Hapus API Key</button>' : '') + '</div>' +
      '<div class="card" style="margin-top:12px"><h3>Bawaan Ujian</h3><div class="grid3"><div><label>KKM bawaan</label><input type="number" class="inp" id="st_kkm" value="' + s.kkm_default + '"></div><div><label>Maks. pelanggaran anti-cheat</label><input type="number" class="inp" id="st_vio" value="' + s.max_violations + '"></div><div><label>Token berganti tiap (menit)</label><input type="number" class="inp" id="st_iv" value="' + s.token_interval + '"></div></div></div>' +
      '<div class="card" style="margin-top:12px"><h3>Notifikasi Wali (WhatsApp)</h3><p class="hint">Sistem tidak bisa mengirim WhatsApp sendiri. Isi alamat API penyedia WhatsApp Gateway yang Anda pilih (menerima POST berisi <code>target</code> dan <code>message</code>). Token disimpan terpisah dan tidak pernah ditampilkan.</p><div class="grid2"><div><label>Alamat API penyedia</label><input class="inp" id="st_nurl" value="' + esc(s.notif_url || '') + '" placeholder="https://…"></div><div><label>Token penyedia</label><input type="password" class="inp" id="st_ntok" placeholder="' + (s.has_notif_token ? '•••••• tersimpan (kosongkan bila tidak diubah)' : 'isi token') + '"></div><div><label>Alpa berulang per bulan (pemicu)</label><input type="number" class="inp" id="st_nlim" min="1" value="' + s.notif_alpa_limit + '"></div><div><label>Pesan ke wali (alpa)</label><input class="inp" id="st_ntpl" value="' + esc(s.notif_template_alpa || '') + '"></div></div><p class="hint">Variabel: {nama} {jumlah} {bulan} {sekolah}. Pemicu harian dipasang dengan installNotifTrigger() di setup.gs.</p></div>' +
      '<div class="card" style="margin-top:12px"><h3>Kuota AI</h3><div class="grid2"><div><label>Batas panggilan AI per guru per hari</label><input type="number" class="inp" id="st_aiu" min="5" value="' + s.ai_limit_user + '"></div><div><label>Batas panggilan AI total sekolah per hari</label><input type="number" class="inp" id="st_ait" min="10" value="' + s.ai_limit_total + '"></div></div><p class="hint">Setiap panggilan ke Gemini dihitung, termasuk isi otomatis, ATP, dan modul. Hari ini terpakai: <b>' + s.ai_used_today + '</b> panggilan.</p></div>' +
      '<div class="card" style="margin-top:12px"><h3>Hari Sekolah</h3><div class="grid3"><div><label>Hari sekolah per pekan</label><select class="inp" id="st_sd"><option value="6"' + (s.school_days !== 5 ? ' selected' : '') + '>6 hari (Senin–Sabtu)</option><option value="5"' + (s.school_days === 5 ? ' selected' : '') + '>5 hari (Senin–Jumat)</option></select></div></div><p class="hint">Dipakai menghitung <b>hari efektif</b> pada Kalender Akademik dan Rekap Presensi. Hari Minggu dan hari libur selalu dikecualikan.</p></div>' +
      '<div class="card" style="margin-top:12px"><h3>Pesan WhatsApp ke Wali</h3><p class="hint">Variabel: {nama} {ujian} {nilai} {status} {sekolah}</p><textarea class="inp" id="st_wa" rows="3">' + esc(s.wa_template) + '</textarea></div>';
    $('#st_sv').onclick = function () { safe(api('settingsSave', { data: { gemini_key: $('#st_key').value, gemini_model: $('#st_model').value, kkm_default: $('#st_kkm').value, max_violations: $('#st_vio').value, token_interval: $('#st_iv').value, school_days: $('#st_sd').value, ai_limit_user: $('#st_aiu').value, ai_limit_total: $('#st_ait').value, notif_url: $('#st_nurl').value, notif_token: $('#st_ntok').value, notif_alpa_limit: $('#st_nlim').value, notif_template_alpa: $('#st_ntpl').value, wa_template: $('#st_wa').value } }), 'Menyimpan…').then(function (r) { if (r) { toast('Pengaturan tersimpan.', 'ok'); return refreshBoot().then(function () { VIEWS.settings(); }); } }); };
    var cl = $('#st_clr'); if (cl) cl.onclick = function () { confirmBox('Hapus API Key Gemini?', function () { return api('settingsSave', { data: { clear_key: true } }).then(function () { return refreshBoot().then(function () { VIEWS.settings(); }); }); }, 'Hapus'); };
  });
};
VIEWS.logs = function () {
  var c = $('#content');
  return safe(api('logsList')).then(function (l) { c.innerHTML = pageHead('Log Aktivitas', '300 aktivitas terakhir.') + tbl([{ h: 'Waktu', f: function (r) { return fmtDT(r.time); } }, { h: 'Pengguna', f: function (r) { return esc(r.user_name); } }, { h: 'Aksi', f: function (r) { return badge(r.action, 'indigo'); } }, { h: 'Detail', f: function (r) { return esc(r.detail); } }], l || []); });
};

/* ====================================================================
   15. APLIKASI PESERTA UJIAN (CBT) — auto-save, timer, anti-cheat
   ==================================================================== */
(function () { var st = document.createElement('style'); st.textContent = '.exgrid{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:16px;padding:16px;max-width:1400px;margin:0 auto}@media(max-width:900px){.exgrid{grid-template-columns:1fr}}'; document.head.appendChild(st); })();
var E = null;
function renderStudentApp() {
  var b = S.boot;
  $('#root').innerHTML = '<div style="min-height:100vh;display:flex;flex-direction:column"><header style="background:linear-gradient(90deg,#312e81,#4f46e5);color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><div style="display:flex;align-items:center;gap:12px"><img src="' + LOGO + '" alt="Logo" style="height:44px;width:auto;object-fit:contain;flex-shrink:0"><div><div style="font-size:12px;opacity:.8;letter-spacing:.08em">UJIAN ONLINE (CBT)</div><b style="font-size:17px">' + esc(b.school.school_name || '') + '</b><div style="font-size:11px;opacity:.85">Powered by Ilyas Auliya Alqarany @2026</div></div></div><div style="display:flex;align-items:center;gap:12px"><span><i class="fa-solid fa-user-graduate"></i> ' + esc(b.name) + '</span><button class="btn sm" id="s_out">Keluar</button></div></header><main style="max-width:900px;width:100%;margin:0 auto;padding:20px;flex:1"><h2 style="font-size:20px;font-weight:800;margin-bottom:4px">Daftar Ujian</h2><p class="hint" style="margin-top:0">Pastikan baterai dan koneksi stabil. Ujian dikerjakan pada layar penuh; berpindah tab/aplikasi tercatat sebagai pelanggaran.</p><div id="s_list"></div></main><footer class="app-ftr">Powered by Ilyas Auliya Alqarany @2026</footer></div>';
  $('#s_out').onclick = function () { api('logout').catch(function () {}).then(function () { if (global.SEApp && global.SEApp.logout) global.SEApp.logout(); }); };
  if (global.SEUi) global.SEUi.hydrateIcons($('#root'));
  loadExams();
}
function loadExams() {
  $('#s_list').innerHTML = '<div class="empty"><div class="spin"></div></div>';
  return api('studentExams').then(function (l) {
    var SC = { BELUM: ['Belum dikerjakan', 'gray'], BERLANGSUNG: ['Sedang berlangsung', 'blue'], SELESAI: ['Selesai', 'green'], TERKUNCI: ['Terkunci', 'red'] };
    $('#s_list').innerHTML = l.length ? l.map(function (x) {
      return '<div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><b style="font-size:16px">' + esc(x.title) + '</b><div class="hint" style="margin:3px 0">' + esc(x.subject) + ' • ' + esc(x.exam_type) + ' • ' + x.duration + ' menit' + (x.start_at ? ' • ' + fmtDT(x.start_at) : '') + '</div>' + badge(SC[x.state][0], SC[x.state][1]) + (x.score !== null ? ' ' + badge('Nilai ' + fmtNum(x.score, 1), x.passed ? 'green' : 'amber') : '') + (x.reason ? ' <span class="hint">' + esc(x.reason) + '</span>' : '') + (x.state === 'TERKUNCI' ? '<div class="hint" style="color:#b91c1c">Ujian terkunci. Hubungi pengawas untuk membuka kunci.</div>' : '') + '</div>' +
        (x.available ? '<button class="btn btn-p" data-x="' + x.id + '|' + x.state + '">' + (x.state === 'BERLANGSUNG' ? 'Lanjutkan' : 'Mulai Ujian') + ' <i class="fa-solid fa-arrow-right"></i></button>' : '') + '</div>';
    }).join('') : '<div class="card empty"><i class="fa-regular fa-clipboard"></i>Belum ada ujian untuk kelas Anda.</div>';
    $('#s_list').onclick = function (ev) { var b = ev.target.closest('[data-x]'); if (!b) return; var p = b.dataset.x.split('|'); tryStart(p[0], p[1] === 'BELUM'); };
  }).catch(function (e) { toast(e.message, 'err'); });
}
function tryStart(pkgId, needToken) {
  var go1 = function (token) { busy(true, 'Menyiapkan ujian…'); return api('examStart', { package_id: pkgId, token: token || '', device_id: DEVICE }).then(function (p) { busy(false); intro(p); }, function (e) { busy(false); if (!needToken && /token/i.test(e.message) && !token) { askToken(pkgId); } else { toast(e.message, 'err'); } }); };
  if (needToken) askToken(pkgId); else go1('');
  function askToken(id) { modal({ title: 'Masukkan Token Ujian', body: '<p class="hint">Token diberikan oleh pengawas ruang ujian.</p><input class="inp" id="tkin" style="font-size:26px;letter-spacing:.3em;text-align:center;text-transform:uppercase" maxlength="8" autofocus>', okText: 'Masuk', onOk: function () { var t = $('#tkin').value.trim(); if (!t) throw new Error('Token wajib diisi.'); return go1(t).then(function () {}); } }); }
}
function intro(p) {
  var ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = '<div style="max-width:520px;text-align:left"><h2 style="font-size:20px;font-weight:800;text-align:center">' + esc(p.pkg.title) + '</h2><p style="text-align:center;color:#64748b">' + p.questions.length + ' soal • ' + p.pkg.duration + ' menit</p><ul style="line-height:1.8;padding-left:20px;margin:12px 0"><li>Ujian berjalan pada <b>layar penuh</b>.</li><li>Keluar layar penuh atau pindah tab/aplikasi dicatat sebagai <b>pelanggaran</b>.</li><li>Pelanggaran ke-<b>' + p.pkg.max_violations + '</b> mengunci ujian dan harus dibuka pengawas.</li><li>Jawaban tersimpan otomatis, termasuk saat koneksi putus sementara.</li><li>Waktu terus berjalan dan ujian otomatis dikumpulkan saat habis.</li></ul><button class="btn btn-p" id="ibegin" style="width:100%;justify-content:center;padding:12px">Saya Mengerti — Mulai Mengerjakan</button><button class="btn" id="icancel" style="width:100%;justify-content:center;margin-top:8px">Kembali</button></div>';
  document.body.appendChild(ov);
  $('#icancel', ov).onclick = function () { ov.remove(); loadExams(); };
  $('#ibegin', ov).onclick = function () { ov.remove(); beginExam(p); };
}
function beginExam(p) {
  E = { pkg: p.pkg, qs: p.questions, stims: p.stimuli, sid: p.session.id, idx: 0, max: p.pkg.max_violations, cheat: p.session.cheat_count || 0, offset: Date.parse(p.server_now) - Date.now(), end: Date.parse(p.session.end_time), events: [], dirty: false, fsOk: true, lastV: 0, running: true, locked: false, tm: [], submitting: false, syncing: false };
  var loc = null; try { loc = JSON.parse(LS.getItem('se_ex_' + E.sid) || 'null'); } catch (e) {}
  E.ans = Object.assign({}, p.draft || {}, (loc && loc.ans) || {}); E.flags = (loc && loc.flags) || {}; E.events = (loc && loc.events) || [];
  $('#root').innerHTML = '<div class="noselect" style="min-height:100vh;background:#f1f5f9"><header style="position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid var(--bd);padding:10px 16px;display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div style="flex:1;min-width:160px"><b>' + esc(E.pkg.title) + '</b><div class="hint" style="margin:0" id="ex_prog"></div></div><span class="hint" id="ex_save" style="margin:0"></span><div style="background:#0f172a;color:#fff;border-radius:12px;padding:7px 14px;font-weight:800;font-family:ui-monospace,monospace;font-size:18px" id="ex_t">--:--</div><button class="btn btn-g" id="ex_sub"><i class="fa-solid fa-paper-plane"></i> Kumpulkan</button></header><div class="exgrid"><div id="qarea"></div><aside><div class="card" style="position:sticky;top:76px"><b>Navigasi Soal</b><div class="qnav" id="qnav" style="margin-top:10px"></div><div class="hint" style="margin-top:12px"><span class="badge b-green">terjawab</span> <span class="badge b-amber">ragu-ragu</span></div></div></aside></div></div>';
  E.onVis = function () { if (document.hidden) violation('Berpindah tab/aplikasi'); };
  E.onFs = function () { if (E.running && E.fsOk && !document.fullscreenElement) violation('Keluar layar penuh'); };
  E.block = function (ev) { if (!(ev.target.tagName === 'TEXTAREA' && ev.type !== 'paste')) ev.preventDefault(); };
  document.addEventListener('visibilitychange', E.onVis); document.addEventListener('fullscreenchange', E.onFs);
  ['contextmenu', 'copy', 'cut', 'paste'].forEach(function (t) { document.addEventListener(t, E.block); });
  E.unload = function (ev) { if (E.running) { ev.preventDefault(); ev.returnValue = ''; } }; window.addEventListener('beforeunload', E.unload);
  enterFs();
  $('#ex_sub').onclick = function () { submit(false); };
  $('#qnav').onclick = function (ev) { var b = ev.target.closest('[data-n]'); if (b) { E.idx = +b.dataset.n; renderQ(); } };
  $('#qarea').onclick = onQClick; $('#qarea').oninput = onQInput;
  E.tm.push(setInterval(tick, 1000), setInterval(function () { sync(); }, 10000));
  renderQ(); tick(); sync();
}
function enterFs() { var el = document.documentElement; try { if (el.requestFullscreen) { var r = el.requestFullscreen(); if (r && r.catch) r.catch(function () { if (E) E.fsOk = false; }); } else if (E) E.fsOk = false; } catch (e) { if (E) E.fsOk = false; } }
function ansCount() { return E.qs.filter(function (q) { var a = E.ans[q.id]; return Array.isArray(a) ? a.length : (a && typeof a === 'object' ? Object.keys(a).length : String(a || '').trim() !== ''); }).length; }
function isAns(q) { var a = E.ans[q.id]; return Array.isArray(a) ? a.length > 0 : (a && typeof a === 'object' ? Object.keys(a).length > 0 : String(a || '').trim() !== ''); }
function renderQ() {
  var q = E.qs[E.idx], st = q.stimulus_id ? E.stims[q.stimulus_id] : null, a = E.ans[q.id], y = window.scrollY, h = '';
  var hint = { PG_BIASA: 'Pilih satu jawaban yang paling tepat.', PG_KOMPLEKS: 'Pilih SATU ATAU LEBIH jawaban yang benar.', BENAR_SALAH: 'Tentukan BENAR atau SALAH untuk setiap pernyataan.', RELEVAN_TIDAK: 'Tentukan RELEVAN atau TIDAK RELEVAN untuk setiap pernyataan.', URAIAN: 'Tulis jawaban uraian Anda dengan jelas.' }[q.type];
  if (st) h += '<div class="stim" style="margin-bottom:12px"><b style="font-size:15px">' + esc(st.title) + '</b><div style="margin-top:6px">' + nl2br(st.content) + '</div></div>';
  h += '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><b style="color:#4338ca">Soal ' + (E.idx + 1) + ' dari ' + E.qs.length + '</b><span class="hint" style="margin:0">' + hint + '</span></div><p style="font-size:16px;line-height:1.7;margin:12px 0">' + nl2br(q.text) + '</p>';
  if (q.type === 'PG_BIASA' || q.type === 'PG_KOMPLEKS') {
    h += q.options.map(function (o, i) { var on = q.type === 'PG_BIASA' ? a === o.key : (a || []).indexOf(o.key) >= 0; return '<div class="opt ' + (on ? 'sel' : '') + '" data-k="' + o.key + '"><span class="lt">' + (q.type === 'PG_KOMPLEKS' ? (on ? '✓' : String.fromCharCode(65 + i)) : String.fromCharCode(65 + i)) + '</span><div style="line-height:1.6">' + esc(o.text) + '</div></div>'; }).join('');
  } else if (q.type === 'URAIAN') {
    h += '<textarea class="inp" id="ex_ta" rows="9" style="font-size:15px;line-height:1.6" placeholder="Ketik jawaban di sini…">' + esc(a || '') + '</textarea>';
  } else {
    h += '<div class="tw"><table class="tb"><thead><tr><th>Pernyataan</th>' + q.columns.map(function (c) { return '<th class="c">' + c.replace('_', ' ') + '</th>'; }).join('') + '</tr></thead><tbody>' + q.options.map(function (o) { return '<tr><td style="line-height:1.6">' + o.id + '. ' + esc(o.text) + '</td>' + q.columns.map(function (c) { var on = a && a[o.id] === c; return '<td class="c"><button type="button" class="btn sm ' + (on ? 'btn-p' : '') + '" data-bs="' + o.id + '|' + c + '" style="min-width:36px">' + (on ? '●' : '○') + '</button></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  h += '<div style="display:flex;justify-content:space-between;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="btn" data-nav="-1"' + (E.idx === 0 ? ' disabled' : '') + '><i class="fa-solid fa-arrow-left"></i> Sebelumnya</button><button class="btn ' + (E.flags[q.id] ? 'btn-w' : '') + '" data-flag="1"><i class="fa-solid fa-flag"></i> Ragu-ragu</button>' + (E.idx === E.qs.length - 1 ? '<button class="btn btn-g" data-sub="1">Selesai & Kumpulkan</button>' : '<button class="btn btn-p" data-nav="1">Berikutnya <i class="fa-solid fa-arrow-right"></i></button>') + '</div></div>';
  $('#qarea').innerHTML = h; if (global.SEUi) global.SEUi.hydrateIcons($('#qarea')); window.scrollTo(0, y); paintNav();
}
function paintNav() {
  $('#qnav').innerHTML = E.qs.map(function (q, i) { return '<button data-n="' + i + '" class="' + (E.flags[q.id] ? 'flag ' : (isAns(q) ? 'ans ' : '')) + (i === E.idx ? 'cur' : '') + '">' + (i + 1) + '</button>'; }).join('');
  $('#ex_prog').textContent = ansCount() + ' dari ' + E.qs.length + ' terjawab';
}
function setAns(qid, v) { E.ans[qid] = v; touch(); }
function touch() { E.dirty = true; saveLocal(); setSave('pending'); clearTimeout(E.dt); E.dt = setTimeout(function () { sync(); }, 3000); paintNav(); }
function saveLocal() { try { LS.setItem('se_ex_' + E.sid, JSON.stringify({ ans: E.ans, flags: E.flags, events: E.events })); } catch (e) {} }
function setSave(ok) { var t = $('#ex_save'); if (!t) return; t.innerHTML = ok === true ? '<i class="fa-solid fa-cloud-check" style="color:#16a34a"></i> Tersimpan' : (ok === 'pending' ? '<i class="fa-solid fa-spinner"></i> Menyimpan…' : '<i class="fa-solid fa-triangle-exclamation" style="color:#d97706"></i> Offline — tersimpan di perangkat'); }
function onQClick(ev) {
  var q = E.qs[E.idx], o = ev.target.closest('.opt'), bs = ev.target.closest('[data-bs]'), nv = ev.target.closest('[data-nav]'), fl = ev.target.closest('[data-flag]'), sb = ev.target.closest('[data-sub]');
  if (o) { var k = o.dataset.k; if (q.type === 'PG_BIASA') setAns(q.id, k); else { var cur = (E.ans[q.id] || []).slice(), i = cur.indexOf(k); if (i >= 0) cur.splice(i, 1); else cur.push(k); setAns(q.id, cur); } renderQ(); }
  if (bs) { var p = bs.dataset.bs.split('|'), m = Object.assign({}, E.ans[q.id] || {}); m[p[0]] = p[1]; setAns(q.id, m); renderQ(); }
  if (nv) { E.idx = Math.max(0, Math.min(E.qs.length - 1, E.idx + Number(nv.dataset.nav))); renderQ(); }
  if (fl) { E.flags[q.id] = !E.flags[q.id]; saveLocal(); renderQ(); }
  if (sb) submit(false);
}
function onQInput(ev) { if (ev.target.id === 'ex_ta') { E.ans[E.qs[E.idx].id] = ev.target.value; touch(); } }
function tick() {
  if (!E || !E.running) return;
  var rem = (E.end - (Date.now() + E.offset)) / 1000, t = $('#ex_t');
  if (t) { t.textContent = mmss(rem); t.style.background = rem < 300 ? '#b91c1c' : '#0f172a'; }
  if (rem <= 0 && !E.submitting) submit(true);
}
function sync() {
  if (!E || !E.running || E.syncing) return; E.syncing = true;
  var evs = E.events.slice();
  api('examSync', { session_id: E.sid, device_id: DEVICE, answers: E.ans, events: evs }).then(function (r) {
    E.events.splice(0, evs.length); E.dirty = false; saveLocal(); setSave(true); statusOf(r);
  }).catch(function (e) { setSave(false); }).then(function () { if (E) E.syncing = false; });
}
function statusOf(r) {
  if (!E) return;
  if (r.end_time) { E.end = Date.parse(r.end_time); E.offset = Date.parse(r.server_now) - Date.now(); }
  E.max = r.max_violations || E.max; E.cheat = Math.max(E.cheat, r.cheat_count || 0);
  if (r.status === 'SELESAI') finish(r);
  else if (r.status === 'TERKUNCI') lockScreen();
  else if (r.status === 'RESET') { E.running = false; teardown(); overlay('<i class="fa-solid fa-rotate" style="font-size:36px;color:#4f46e5"></i><h3 style="margin:12px 0">Login Direset oleh Pengawas</h3><p>Masuk kembali dengan token terbaru dari pengawas. Jawaban Anda tersimpan.</p><button class="btn btn-p" id="ov_ok">Kembali ke Daftar Ujian</button>', function () { renderStudentApp(); }); }
}
function violation(type) {
  if (!E || !E.running || E.locked) return;
  var now = Date.now(); if (now - E.lastV < 1500) return; E.lastV = now;
  E.events.push({ type: type, t: new Date().toISOString() }); E.cheat++; saveLocal();
  if (E.cheat >= E.max) { lockScreen(); } else {
    overlay('<i class="fa-solid fa-triangle-exclamation" style="font-size:40px;color:#d97706"></i><h3 style="margin:12px 0">Peringatan ' + E.cheat + ' dari ' + E.max + '</h3><p>' + esc(type) + ' terdeteksi dan dilaporkan ke pengawas. Pelanggaran ke-' + E.max + ' akan <b>mengunci ujian</b>.</p><button class="btn btn-p" id="ov_ok">Kembali ke Ujian</button>', function () { enterFs(); });
  }
  sync();
}
function overlay(html, onOk) {
  $$('.overlay.ex').forEach(function (x) { x.remove(); });
  var ov = document.createElement('div'); ov.className = 'overlay ex'; ov.innerHTML = '<div>' + html + '</div>'; document.body.appendChild(ov);
  var b = $('#ov_ok', ov); if (b) b.onclick = function () { ov.remove(); if (onOk) onOk(); };
}
function lockScreen() {
  if (E.locked) return; E.locked = true; E.running = false; teardown();
  overlay('<i class="fa-solid fa-lock" style="font-size:40px;color:#dc2626"></i><h3 style="margin:12px 0">Ujian Terkunci</h3><p>Batas pelanggaran terlampaui. Panggil pengawas untuk membuka kunci. Jawaban Anda sudah tersimpan.</p><button class="btn btn-p" id="ov_ok">Kembali ke Daftar Ujian</button>', function () { renderStudentApp(); });
  api('examSync', { session_id: E.sid, device_id: DEVICE, answers: E.ans, events: E.events.splice(0) }).catch(function () {});
}
function teardown() {
  if (!E) return; E.tm.forEach(clearInterval); clearTimeout(E.dt);
  document.removeEventListener('visibilitychange', E.onVis); document.removeEventListener('fullscreenchange', E.onFs);
  ['contextmenu', 'copy', 'cut', 'paste'].forEach(function (t) { document.removeEventListener(t, E.block); }); window.removeEventListener('beforeunload', E.unload);
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
}
function submit(auto) {
  if (!E || E.submitting) return;
  var un = E.qs.length - ansCount(), fl = E.qs.filter(function (q) { return E.flags[q.id]; }).length;
  function doIt() {
    E.submitting = true; busy(true, 'Mengumpulkan jawaban…'); var tries = 0;
    (function attempt() {
      api('examSubmit', { session_id: E.sid, answers: E.ans }).then(function (r) { busy(false); finish(r); }).catch(function (e) {
        if (++tries < 4) setTimeout(attempt, 1500 * tries); else { busy(false); E.submitting = false; toast('Gagal mengirim: ' + e.message + '. Jawaban aman di perangkat; coba lagi.', 'err'); }
      });
    })();
  }
  if (auto) { toast('Waktu habis. Jawaban dikumpulkan otomatis.', 'ok'); doIt(); return; }
  modal({ title: 'Kumpulkan Jawaban?', body: '<p style="line-height:1.7;margin:12px 0">Terjawab: <b>' + ansCount() + '</b> dari ' + E.qs.length + (un ? ' — <b style="color:#dc2626">' + un + ' soal belum dijawab</b>' : '') + (fl ? '<br>Ragu-ragu: <b>' + fl + '</b> soal' : '') + '.<br>Setelah dikumpulkan, jawaban tidak dapat diubah.</p>', okText: 'Ya, Kumpulkan', cancelText: 'Periksa Lagi', onOk: function () { doIt(); } });
}
function finish(r) {
  if (!E) return; E.running = false; teardown(); try { LS.removeItem('se_ex_' + E.sid); } catch (e) {}
  $$('.overlay.ex').forEach(function (x) { x.remove(); });
  var show = r.score !== undefined && r.score !== null;
  $('#root').innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;padding:20px"><div class="card" style="max-width:460px;text-align:center;padding:32px"><div style="font-size:52px;color:#22c55e"><i class="fa-solid fa-circle-check"></i></div><h2 style="font-size:22px;font-weight:800;margin:10px 0">Jawaban Terkirim</h2><p class="hint" style="font-size:14px">Terima kasih, ' + esc(S.boot.name) + '. Jawaban Anda telah direkam.</p>' + (show ? '<div style="margin:16px 0"><div class="hint" style="margin:0">Nilai sementara</div><div style="font-size:48px;font-weight:800;color:#4338ca">' + fmtNum(r.score, 1) + '</div>' + (r.needs_manual ? '<div class="hint">Soal uraian akan dikoreksi guru; nilai dapat berubah.</div>' : '') + '</div>' : '<p class="hint">Hasil akan diumumkan oleh guru.</p>') + '<button class="btn btn-p" id="f_back">Kembali ke Daftar Ujian</button></div></div>';
  $('#f_back').onclick = function () { E = null; renderStudentApp(); };
}

  global.SmartEduModule = {
    views: VIEWS,
    state: S,
    api: api,
    clearView: clearView,
    refreshBoot: refreshBoot,
    renderStudentApp: renderStudentApp,
    hydrate: function () {
      var r = document.getElementById('root');
      if (r && global.SEUi) global.SEUi.hydrateIcons(r);
    }
  };
})(window);