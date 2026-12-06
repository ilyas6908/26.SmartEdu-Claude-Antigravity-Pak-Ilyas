/**
 * 26. SmartEdu_Claude-Antigravity — Koreksi LJK OMR Engine
 * Menyediakan: Koordinat LJK standar ASAS, Deteksi sudut otomatis (Otsu),
 * Perspective Warp (1132x1600), Pembacaan bulatan adaptif, Penilaian 4 tipe soal,
 * Katrol 5 metode, Analisis Psikometri (p, DP, pengecoh, KR-20), dan Normalizer Kelas.
 * Powered by Ilyas Auliya Alqarany Spensago @2026
 */
(function (global) {
  'use strict';

  var MP = [
    'Bahasa Indonesia', 'PAIBP', 'Matematika', 'Seni Budaya',
    'IPA', 'Pend. Pancasila', 'IPS', 'Bahasa Jawa',
    'Bahasa Inggris', 'Informatika', 'PJOK', 'Prakarya'
  ];

  var COLS = [[122, 149, 176, 202], [268, 295, 322, 349], [419, 446, 473, 500]];
  var KX = [592, 619, 646, 673];
  var KY = [727, 754, 781, 808, 836];
  var BX = [[778, 815], [887, 924], [988, 1024], [778, 815], [887, 924]];
  var NX = [76, 102, 156, 182, 237];
  var TX = [680, 706, 733, 760, 787, 813];
  var TM = [4, 10, 2, 10, 10, 10];
  var W = 1132, H = 1600;
  var KT = { A4: [210, 297], F4: [215, 330] };
  var PW = 'Powered by Ilyas Auliya Alqarany Spensago @2026';

  var BSTD = [];
  (function initStandardBubbles() {
    var n, i, r, j, d, v, c;
    for (n = 0; n < 30; n++) for (i = 0; i < 4; i++) BSTD.push({ t: 'pg', n: n, i: i, x: COLS[n / 10 | 0][i], y: 727 + (n % 10) * 26.8 });
    for (n = 0; n < 5; n++) for (i = 0; i < 4; i++) BSTD.push({ t: 'kk', n: n, i: i, x: KX[i], y: KY[n] });
    for (n = 0; n < 5; n++) for (r = 0; r < 5; r++) for (j = 0; j < 2; j++) BSTD.push({ t: 'bs', n: n, r: r, i: j, x: BX[n][j], y: (n < 3 ? 737 : 886) + r * 22.5 });
    for (d = 0; d < 5; d++) for (v = 0; v < 10; v++) BSTD.push({ t: 'no', n: d, i: v, x: NX[d], y: 405 + 27 * v });
    for (i = 0; i < 12; i++) BSTD.push({ t: 'mp', n: 0, i: i, x: 858, y: 380 + i * 24.1 });
    for (c = 0; c < 6; c++) for (v = 0; v < TM[c]; v++) BSTD.push({ t: 'tg', n: c, i: v, x: TX[c], y: 405 + 26.9 * v });
  })();

  function normClassKey(nm) {
    var s = String(nm || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return s.replace(/^IX/, '9').replace(/^VIII/, '8').replace(/^VII/, '7');
  }

  function defaultState() {
    return {
      cfg: {
        sekolah: 'SMPN 1 GONDANG',
        tp: '2026/2027',
        sem: 'Ganjil',
        kelas: '',
        tgl: '',
        guru: 'ILYAS, S.Pd.',
        nipG: '196908052007011026',
        kepsek: "SUBA'I, S.Pd.",
        nipK: '196812071997031003',
        mapel: MP[0],
        kkm: 75
      },
      keys: {},
      hasil: [],
      tpl: [],
      sis: [],
      kat: {},
      katLog: [],
      lock: {},
      audit: [],
      bank: [],
      thr: 0.3,
      tv: 140,
      fm: 'all',
      at: 'std',
      lp: 'A',
      pk: 'A',
      kertas: 'A4',
      ori: 'landscape',
      pen: 90,
      remCap: true,
      foto: true,
      ts: 0
    };
  }

  function ensureKey(S, m) {
    if (!S.keys[m]) {
      var bsInit = [];
      for (var i = 0; i < 5; i++) bsInit.push(['', '', '', '', '']);
      S.keys[m] = {
        nIS: 5,
        isk: new Array(20).fill(''),
        iss: new Array(20).fill(2),
        bl: ['BS', 'BS', 'BS', 'BS', 'BS'],
        pg: new Array(60).fill(''),
        kk: [[], [], [], [], []],
        bs: bsInit,
        nPG: 30,
        nKK: 5,
        nBS: 5,
        mu: 20,
        w: { pg: 50, kk: 15, bs: 15, ur: 20 },
        tp: []
      };
    }
    var k = S.keys[m];
    if (k.nIS === undefined) { k.nIS = 0; k.isk = new Array(20).fill(''); k.iss = new Array(20).fill(2); }
    if (!k.bl) k.bl = ['BS', 'BS', 'BS', 'BS', 'BS'];
    if (!k.tp) k.tp = [];
    return k;
  }

  function KP(S, m, p) {
    return ensureKey(S, p === 'B' ? m + '|B' : m);
  }

  function tgen(b) {
    var o = [];
    for (var r = 0; r < b.n; r++) {
      for (var i = 0; i < b.m; i++) {
        o.push({
          x: b.x0 + (b.x1 - b.x0) * (b.m > 1 ? i / (b.m - 1) : 0),
          y: b.y0 + (b.y1 - b.y0) * (b.n > 1 ? r / (b.n - 1) : 0),
          n: b.s - 1 + r,
          i: i
        });
      }
    }
    return o;
  }

  function buildBubbles(S) {
    var t = (S.tpl || []).find(function (x) { return x.id == S.at; });
    if (!t) return BSTD.slice();
    var out = [];
    (t.blocks || []).forEach(function (b) {
      tgen(b).forEach(function (q) {
        out.push({ t: 'pg', n: q.n, i: q.i, x: q.x, y: q.y });
      });
    });
    return out;
  }

  function eqArr(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    var sa = a.slice().sort().join(',');
    var sb = b.slice().sort().join(',');
    return sa === sb;
  }

  function nI(k) { return Math.min(20, k.nIS || 0); }

  function nilai(a, k) {
    var p = 0, q = 0, s = 0, nb = k.nBS * 5;
    var i, r;
    for (i = 0; i < k.nPG; i++) if (k.pg[i] && a.pg[i] === k.pg[i]) p++;
    for (i = 0; i < k.nKK; i++) if (k.kk[i] && k.kk[i].length && eqArr(a.kk[i], k.kk[i])) q++;
    for (i = 0; i < k.nBS; i++) for (r = 0; r < 5; r++) if (k.bs[i] && k.bs[i][r] && a.bs[i] && a.bs[i][r] === k.bs[i][r]) s++;
    var ni = nI(k), u = 0, um = 0;
    if (ni) {
      for (i = 0; i < ni; i++) {
        var sk = k.iss[i] || 0;
        var v = (a.is || [])[i];
        um += sk;
        u += sk * (v === 2 ? 1 : (v === 1 ? 0.5 : 0));
      }
    } else {
      um = k.mu || 0;
      u = Math.min(a.ur || 0, um);
    }
    var rp = k.nPG ? p / k.nPG : 0;
    var rk = k.nKK ? q / k.nKK : 0;
    var rb = nb ? s / nb : 0;
    var ru = um ? u / um : 0;
    var w = k.w || { pg: 50, kk: 15, bs: 15, ur: 20 };
    var hv = {
      pg: k.pg.slice(0, k.nPG).some(Boolean),
      kk: k.kk.slice(0, k.nKK).some(function (l) { return l && l.length; }),
      bs: k.bs.slice(0, k.nBS).some(function (row) { return row && row.some(Boolean); }),
      ur: um > 0
    };
    var sw = w.pg + w.kk + w.bs + w.ur;
    var aw = (hv.pg ? w.pg : 0) + (hv.kk ? w.kk : 0) + (hv.bs ? w.bs : 0) + (hv.ur ? w.ur : 0);
    var t = aw ? (rp * (hv.pg ? w.pg : 0) + rk * (hv.kk ? w.kk : 0) + rb * (hv.bs ? w.bs : 0) + ru * (hv.ur ? w.ur : 0)) * sw / aw : 0;
    return {
      p: p, q: q, s: s, nb: nb,
      u: Math.round(u * 10) / 10, um: um,
      rp: rp, rk: rk, rb: rb, ru: ru,
      hv: hv, tot: Math.round(t * 10) / 10
    };
  }

  /* ---- Pengolahan Citra OMR ---- */
  function bgOf(D, b) {
    var cx = Math.round(b.x), cy = Math.round(b.y);
    var R = (b.t === 'pg' || b.t === 'no' || b.t === 'tg' || b.t === 'mp') ? 15 : 13;
    var v = [];
    for (var k = 0; k < 16; k++) {
      var an = k * Math.PI / 8;
      var x = Math.round(cx + R * Math.cos(an));
      var y = Math.round(cy + R * Math.sin(an));
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      var p = (y * W + x) * 4;
      v.push(Math.max(D[p], D[p + 1], D[p + 2]));
    }
    v.sort(function (a, b) { return a - b; });
    return v.length ? v[v.length >> 1] : 255;
  }

  function sco(D, b) {
    var m = 0, t = 0;
    var r = (b.t === 'kk' || b.t === 'bs') ? 7 : 6;
    var cx = Math.round(b.x), cy = Math.round(b.y);
    var th = bgOf(D, b) * 0.70;
    for (var y = -r; y <= r; y++) {
      for (var x = -r; x <= r; x++) {
        if (x * x + y * y > r * r) continue;
        var px = cx + x, py = cy + y;
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        var p = (py * W + px) * 4;
        var R = D[p], G = D[p + 1], Bl = D[p + 2];
        var mx = Math.max(R, G, Bl);
        t++;
        if (mx < th && (mx - Math.min(R, G, Bl)) < 60) m++;
      }
    }
    return t ? (m / t) : 0;
  }

  function derive(D, B, thr) {
    var bsBlank = [];
    for (var i = 0; i < 5; i++) bsBlank.push(['', '', '', '', '']);
    var a = {
      pg: new Array(60).fill(''),
      kk: [[], [], [], [], []],
      bs: bsBlank,
      no: '-----',
      mp: -1,
      ur: 0,
      is: new Array(20).fill(-1),
      tg: '------'
    };
    var bm = {}, bn = {}, bt = {}, fa = [], bp = { v: thr, i: -1 };
    B.forEach(function (b, bi) {
      var tq = (b.t === 'kk' || b.t === 'bs') ? thr * 0.8 : thr;
      var v = sco(D, b);
      var f = v > tq;
      if (!f && v > tq * 0.5) fa.push(bi);
      if (b.t === 'pg' && f) a.pg[b.n] = a.pg[b.n] === '' ? 'ABCD'[b.i] : '*';
      else if (b.t === 'kk' && f) a.kk[b.n].push(b.i);
      else if (b.t === 'bs' && f) {
        var key = b.n + '_' + b.r;
        (bm[key] = bm[key] || []).push(b.i);
      } else if (b.t === 'no' && v > (bn[b.n] ? bn[b.n].v : thr)) bn[b.n] = { v: v, i: b.i };
      else if (b.t === 'tg' && v > (bt[b.n] ? bt[b.n].v : thr)) bt[b.n] = { v: v, i: b.i };
      else if (b.t === 'mp' && v > bp.v) { bp.v = v; bp.i = b.i; }
    });
    Object.keys(bm).forEach(function (k) {
      var parts = k.split('_');
      var m = bm[k];
      a.bs[parts[0]][parts[1]] = m.length === 1 ? 'BS'[m[0]] : '*';
    });
    var s = a.no.split('');
    Object.keys(bn).forEach(function (n) { s[n] = bn[n].i; });
    a.no = s.join('');
    var t6 = ['-', '-', '-', '-', '-', '-'];
    Object.keys(bt).forEach(function (n) { t6[n] = bt[n].i; });
    a.tg = t6.join('');
    a.mp = bp.i;
    Object.defineProperty(a, 'fa', { value: fa.map(function (idx) { return B[idx]; }), enumerable: false, writable: true });
    return a;
  }

  function solveHomography(d, s) {
    var A = [];
    d.forEach(function (p, i) {
      var x = p[0], y = p[1], u = s[i][0], v = s[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    });
    for (var i = 0; i < 8; i++) {
      var m = i;
      for (var j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j;
      var tmp = A[i]; A[i] = A[m]; A[m] = tmp;
      for (var j2 = 0; j2 < 8; j2++) {
        if (j2 !== i) {
          var f = A[j2][i] / A[i][i];
          for (var k = i; k < 9; k++) A[j2][k] -= f * A[i][k];
        }
      }
    }
    return A.map(function (r, idx) { return r[8] / r[idx]; }).slice(0, 8);
  }

  function warpImage(im, pts) {
    var sc = document.createElement('canvas');
    var fs = Math.min(1, 3200 / Math.max(im.width, im.height));
    sc.width = Math.round(im.width * fs);
    sc.height = Math.round(im.height * fs);
    var sx = sc.getContext('2d');
    sx.drawImage(im, 0, 0, sc.width, sc.height);
    var sd = sx.getImageData(0, 0, sc.width, sc.height);
    var h = solveHomography([[0, 0], [W, 0], [W, H], [0, H]], pts.map(function (q) { return [q[0] * fs, q[1] * fs]; }));
    var o = new ImageData(W, H), sw = sc.width, sh = sc.height;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var z = h[6] * x + h[7] * y + 1;
        var u = Math.round((h[0] * x + h[1] * y + h[2]) / z);
        var v = Math.round((h[3] * x + h[4] * y + h[5]) / z);
        var p = (y * W + x) * 4;
        if (u >= 0 && v >= 0 && u < sw && v < sh) {
          var q = (v * sw + u) * 4;
          o.data[p] = sd.data[q];
          o.data[p + 1] = sd.data[q + 1];
          o.data[p + 2] = sd.data[q + 2];
        } else {
          o.data[p] = o.data[p + 1] = o.data[p + 2] = 255;
        }
        o.data[p + 3] = 255;
      }
    }
    return o;
  }

  function autoCornerDetect(im) {
    var w = Math.min(500, im.width), s = w / im.width, h = Math.round(im.height * s);
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h), hi = new Array(256).fill(0);
    var i;
    for (i = 0; i < w * h; i++) {
      var v = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) | 0;
      g[i] = v; hi[v]++;
    }
    var tot = w * h, sum = 0, sb = 0, wb = 0, mx = 0, th = 128;
    for (i = 0; i < 256; i++) sum += i * hi[i];
    for (i = 0; i < 256; i++) {
      wb += hi[i]; if (!wb) continue;
      var wf = tot - wb; if (!wf) break;
      sb += i * hi[i];
      var mb = sb / wb, mf = (sum - sb) / wf;
      var vr = wb * wf * (mb - mf) * (mb - mf);
      if (vr > mx) { mx = vr; th = i; }
    }
    var be = [[1e9], [-1e9], [-1e9], [1e9]];
    for (var yy = 0; yy < h; yy++) {
      for (var xx = 0; xx < w; xx++) {
        if (g[yy * w + xx] > th) {
          var a = xx + yy, b = xx - yy;
          if (a < be[0][0]) be[0] = [a, xx, yy];
          if (a > be[1][0]) be[1] = [a, xx, yy];
          if (b > be[2][0]) be[2] = [b, xx, yy];
          if (b < be[3][0]) be[3] = [b, xx, yy];
        }
      }
    }
    return [be[0], be[2], be[1], be[3]].map(function (q) { return [q[1] / s, q[2] / s]; });
  }

  function okQuad(q, im) {
    var dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    var w = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2;
    var h = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
    var r = h / w;
    var ar = Math.abs(q[0][0] * q[1][1] - q[1][0] * q[0][1] + q[1][0] * q[2][1] - q[2][0] * q[1][1] + q[2][0] * q[3][1] - q[3][0] * q[2][1] + q[3][0] * q[0][1] - q[0][0] * q[3][1]) / 2;
    return r > 1.15 && r < 1.75 && ar > 0.25 * im.width * im.height;
  }

  /* ---- Katrol, Remedial & TP ---- */
  function katCfg(S, m, k) {
    var K = S.kat || {};
    return K[m + '|' + (k || '')] || K[m + '|'] || null;
  }

  function katFn(S, c, v, st) {
    var r = v, f = (+c.f || 0) / 100, kkm = Number(S.cfg.kkm || 75);
    if (c.m === 'tambah') r = v + (+c.p || 0);
    else if (c.m === 'rata') r = v + ((+c.t || 0) - st.mean);
    else if (c.m === 'skala') {
      var a = +c.a || 0, b = +c.b || 100;
      r = st.max > st.min ? a + (v - st.min) / (st.max - st.min) * (b - a) : b;
    } else if (c.m === 'kkm') {
      if (v < kkm) r = v + (kkm - v) * f;
    } else if (c.m === 'akar') {
      r = 10 * Math.sqrt(Math.max(0, v));
    }
    if (c.nd !== false && r < v) r = v;
    if (+c.fl) r = Math.max(+c.fl, r);
    r = Math.min(+c.cap || 100, r);
    r = Math.max(0, r);
    return c.r === 'd1' ? Math.round(r * 10) / 10 : Math.round(r);
  }

  function katHitung(S, rows, c) {
    var v = rows.map(function (x) { return x.n.tot; });
    var sum = v.reduce(function (a, b) { return a + b; }, 0);
    var st = { min: Math.min.apply(null, v), max: Math.max.apply(null, v), mean: sum / (v.length || 1) };
    rows.forEach(function (x) { x.fin = (c && c.m && c.m !== 'none') ? katFn(S, c, x.n.tot, st) : x.n.tot; });
    return rows;
  }

  function katrolApply(S, rows) {
    var gr = {}, kkm = Number(S.cfg.kkm || 75);
    rows.forEach(function (x) {
      x.fin = x.n.tot;
      var c = katCfg(S, x.mapel, x.kelas);
      if (c && c.on && c.m && c.m !== 'none') {
        var sk = (S.kat && S.kat[x.mapel + '|' + (x.kelas || '')]) ? (x.kelas || '') : '';
        var key = x.mapel + '|' + sk;
        if (!gr[key]) gr[key] = { c: c, a: [] };
        gr[key].a.push(x);
      }
    });
    Object.keys(gr).forEach(function (k) { katHitung(S, gr[k].a, gr[k].c); });
    rows.forEach(function (x) {
      x.fin0 = x.fin;
      var r = x.rem;
      if (r && r.nilai !== undefined && r.nilai !== '' && !isNaN(+r.nilai)) {
        var val = +r.nilai;
        x.fin = S.remCap !== false ? Math.max(x.fin, Math.min(kkm, val)) : Math.max(x.fin, val);
        x.remOn = 1;
      }
    });
    return rows;
  }

  function parseRange(t) {
    var o = [];
    String(t || '').split(/[,;\s]+/).forEach(function (p) {
      var m = p.match(/^(\d+)(?:-(\d+))?$/);
      if (m) {
        var a = +m[1], b = +(m[2] || m[1]);
        for (var i = a; i <= b && i <= 60; i++) o.push(i);
      }
    });
    return o;
  }

  function itemSc(a, k, f, n) {
    if (f === 'pg') return k.pg[n - 1] && a.pg[n - 1] === k.pg[n - 1] ? 1 : 0;
    if (f === 'kk') return k.kk[n - 1] && k.kk[n - 1].length && eqArr(a.kk[n - 1], k.kk[n - 1]) ? 1 : 0;
    if (f === 'bs') {
      var r = k.bs[n - 1]; if (!r) return 0;
      var t = 0, o = 0;
      r.forEach(function (v, j) { if (v) { t++; if (a.bs[n - 1] && a.bs[n - 1][j] === v) o++; } });
      return t ? o / t : 0;
    }
    var q = (a.is || [])[n - 1];
    return q === 2 ? 1 : (q === 1 ? 0.5 : 0);
  }

  function tpSiswa(S, x) {
    var k = KP(S, x.mapel, x.pk), a = x.a, o = [];
    (k.tp || []).forEach(function (t) {
      var it = [];
      parseRange(t.pg).forEach(function (n) { if (n <= k.nPG && k.pg[n - 1]) it.push(itemSc(a, k, 'pg', n)); });
      parseRange(t.kk).forEach(function (n) { if (n <= k.nKK && k.kk[n - 1] && k.kk[n - 1].length) it.push(itemSc(a, k, 'kk', n)); });
      parseRange(t.bs).forEach(function (n) { if (n <= k.nBS && k.bs[n - 1] && k.bs[n - 1].some(Boolean)) it.push(itemSc(a, k, 'bs', n)); });
      parseRange(t.is).forEach(function (n) { if (n <= nI(k)) it.push(itemSc(a, k, 'is', n)); });
      if (it.length) o.push({ kode: t.kode, teks: t.teks, pct: it.reduce(function (s, v) { return s + v; }, 0) / it.length * 100, n: it.length });
    });
    return o;
  }

  function stat(v) {
    var n = v.length; if (!n) return null;
    var s = v.slice().sort(function (a, b) { return a - b; });
    var m = v.reduce(function (a, b) { return a + b; }, 0) / n;
    var sd = Math.sqrt(v.reduce(function (t, x) { return t + (x - m) * (x - m); }, 0) / n);
    var med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    return { n: n, m: m, sd: sd, med: med, mx: s[n - 1], mn: s[0] };
  }

  function hitungAnalisis(S) {
    var m = S.am || S.cfg.mapel, k = ensureKey(S, m), kkm = Number(S.cfg.kkm || 75), peng = +S.pen || 90;
    var all = katrolApply(S, S.hasil.filter(function (h) { return h.mapel === m; }).map(function (h) {
      return Object.assign({}, h, { n: nilai(h.a, KP(S, h.mapel, h.pk)) });
    }));
    var kl = [];
    all.forEach(function (x) { var c = x.kelas || '-'; if (kl.indexOf(c) < 0) kl.push(c); });
    kl.sort();
    var L = all.filter(function (x) { return !S.ak || (x.kelas || '-') === S.ak; });
    if (!L.length) return { m: m, k: k, L: L, kl: kl };

    var v = L.map(function (x) { return x.fin; });
    var st = stat(v);
    var tun = v.filter(function (x) { return x >= kkm; }).length;
    var pen = v.filter(function (x) { return x >= peng; }).length;
    var bn = [['0-39', 0, 39.99], ['40-49', 40, 49.99], ['50-59', 50, 59.99], ['60-69', 60, 69.99], ['70-79', 70, 79.99], ['80-89', 80, 89.99], ['90-100', 90, 1e9]].map(function (r) {
      return [r[0], v.filter(function (x) { return x >= r[1] && x <= r[2]; }).length];
    });
    var bag = [['Pilihan ganda', 'rp', 'pg'], ['PG kompleks', 'rk', 'kk'], ['Benar-salah / R-TR', 'rb', 'bs'], ['Isian / uraian', 'ru', 'ur']].map(function (r) {
      var a = L.filter(function (x) { return x.n.hv[r[2]]; });
      return [r[0], a.length ? Math.round(a.reduce(function (t, x) { return t + x.n[r[1]]; }, 0) / a.length * 100) : null];
    });
    var per = kl.map(function (c) {
      var a = all.filter(function (x) { return (x.kelas || '-') === c; }).map(function (x) { return x.fin; });
      var s = stat(a);
      return [c, a.length, s.m, a.filter(function (x) { return x >= kkm; }).length / a.length * 100];
    });

    var A = L.filter(function (x) { return x.pk !== 'B'; }), n = A.length;
    var g = Math.max(1, Math.round(n * 0.27));
    var srt = A.slice().sort(function (a, b) { return b.n.tot - a.n.tot; });
    var at = srt.slice(0, g), bw = srt.slice(-g), pg = [];
    for (var i = 0; i < k.nPG; i++) {
      var kc = k.pg[i]; if (!kc || !n) continue;
      var ok = function (x) { return x.a.pg[i] === kc ? 1 : 0; };
      var p = A.reduce(function (t, x) { return t + ok(x); }, 0) / n;
      var dp = (at.reduce(function (t, x) { return t + ok(x); }, 0) - bw.reduce(function (t, x) { return t + ok(x); }, 0)) / g;
      var dist = ['A', 'B', 'C', 'D'].map(function (o) { return A.filter(function (x) { return x.a.pg[i] === o; }).length / n * 100; });
      var kos = A.filter(function (x) { return !x.a.pg[i] || x.a.pg[i] === '*'; }).length / n * 100;
      var dead = ['A', 'B', 'C', 'D'].filter(function (o, j) { return o !== kc && dist[j] < 5; });
      var kat = p > 0.7 ? 'Mudah' : (p < 0.3 ? 'Sukar' : 'Sedang');
      var dk = dp >= 0.4 ? 'Baik' : (dp >= 0.2 ? 'Cukup' : (dp >= 0 ? 'Jelek' : 'Negatif'));
      var rc = [];
      if (dp < 0) rc.push('periksa kunci'); else if (dp < 0.2) rc.push('revisi butir');
      if (p > 0.9) rc.push('terlalu mudah');
      if (p < 0.2) rc.push('terlalu sukar, cek materi');
      if (dead.length) rc.push('perbaiki pengecoh ' + dead.join(','));
      pg.push({ no: i + 1, kc: kc, p: p, kat: kat, dp: dp, dk: dk, dist: dist, kos: kos, rc: rc.length ? rc.join('; ') : 'dipertahankan' });
    }

    var kr = null, it = pg.length;
    if (n >= 2 && it >= 2) {
      var tot = A.map(function (x) { return pg.reduce(function (t, q) { return t + (x.a.pg[q.no - 1] === q.kc ? 1 : 0); }, 0); });
      var mu = tot.reduce(function (a, b) { return a + b; }, 0) / n;
      var va = tot.reduce(function (t, x) { return t + (x - mu) * (x - mu); }, 0) / n;
      if (va > 0) kr = it / (it - 1) * (1 - pg.reduce(function (t, q) { return t + q.p * (1 - q.p); }, 0) / va);
    }

    var kk = [], bs = [], isi = [];
    if (n) {
      for (var i2 = 0; i2 < k.nKK; i2++) if (k.kk[i2].length) kk.push([i2 + 1, A.filter(function (x) { return eqArr(x.a.kk[i2], k.kk[i2]); }).length / n * 100]);
      for (var i3 = 0; i3 < k.nBS; i3++) {
        var row = [];
        for (var j3 = 0; j3 < 5; j3++) if (k.bs[i3][j3]) row.push(A.filter(function (x) { return x.a.bs[i3][j3] === k.bs[i3][j3]; }).length / n * 100);
        if (row.length) bs.push([i3 + 1, k.bl && k.bl[i3] === 'RT' ? 'R/TR' : 'B/S', row]);
      }
      for (var i4 = 0; i4 < nI(k); i4++) {
        if (!(k.iss[i4] > 0)) continue;
        isi.push([i4 + 1, A.reduce(function (t, x) { var q = (x.a.is || [])[i4]; return t + (q === 2 ? 1 : (q === 1 ? 0.5 : 0)); }, 0) / n * 100]);
      }
    }

    var rem = L.filter(function (x) { return x.fin < kkm; }).sort(function (a, b) { return a.fin - b.fin; });
    var top = L.filter(function (x) { return x.fin >= peng; });
    var tpPct = tun / L.length * 100;
    var rek = [];
    rek.push('Rata-rata ' + st.m.toFixed(1) + ' ' + (st.m >= kkm ? 'mencapai' : 'belum mencapai') + ' KKM ' + kkm + '; ' + tun + ' dari ' + L.length + ' peserta (' + tpPct.toFixed(0) + '%) tuntas.');
    if (tpPct < 60) rek.push('Ketuntasan klasikal rendah: pertimbangkan pembelajaran ulang klasikal pada materi butir sukar sebelum remedial individual.');
    else if (rem.length) rek.push('Remedial individual untuk ' + rem.length + ' peserta.');
    if (pen) rek.push('Pengayaan untuk ' + pen + ' peserta bernilai ' + peng + ' ke atas.');
    if (st.sd > 15) rek.push('Sebaran nilai lebar (simpangan baku ' + st.sd.toFixed(1) + '): gunakan pembelajaran berdiferensiasi.');
    var bl = bag.filter(function (b) { return b[1] !== null; }).sort(function (a, b) { return a[1] - b[1]; })[0];
    if (bl && bl[1] < 60) rek.push('Bagian ' + bl[0] + ' paling rendah (' + bl[1] + '%): perbanyak latihan bentuk soal ini.');
    var suk = pg.filter(function (q) { return q.p < 0.3; }).map(function (q) { return q.no; });
    var jel = pg.filter(function (q) { return q.dp < 0.2; }).map(function (q) { return q.no; });
    var dn = pg.filter(function (q) { return q.rc.indexOf('pengecoh') >= 0; }).map(function (q) { return q.no; });
    if (suk.length) rek.push('Butir sukar (p < 0,30): no. ' + suk.join(', ') + '. Tinjau materi atau kualitas soal.');
    if (jel.length) rek.push('Daya pembeda kurang (< 0,20): no. ' + jel.join(', ') + '. Revisi sebelum dipakai ulang.');
    if (dn.length) rek.push('Pengecoh tidak berfungsi pada butir no. ' + dn.join(', ') + '.');
    if (kr !== null) rek.push('Reliabilitas KR-20 = ' + kr.toFixed(2) + ' (' + (kr >= 0.7 ? 'baik' : (kr >= 0.5 ? 'cukup' : 'rendah')) + ').');
    if (n < 10) rek.push('Jumlah peserta kurang dari 10: analisis butir bersifat indikatif.');

    var tpm = {};
    L.forEach(function (x) {
      tpSiswa(S, x).forEach(function (r) {
        if (!tpm[r.kode]) tpm[r.kode] = { kode: r.kode, teks: r.teks, a: [] };
        tpm[r.kode].a.push(r.pct);
      });
    });
    var tpa = Object.keys(tpm).map(function (k2) {
      var t = tpm[k2];
      return { kode: t.kode, teks: t.teks, n: t.a.length, pct: t.a.reduce(function (s, v) { return s + v; }, 0) / t.a.length };
    }).sort(function (a, b) { return String(a.kode).localeCompare(String(b.kode), 'id', { numeric: true }); });
    var tpl = tpa.filter(function (t) { return t.pct < 60; });
    if (tpl.length) rek.push('TP belum tercapai (< 60%): ' + tpl.map(function (t) { return t.kode + ' (' + t.pct.toFixed(0) + '%)'; }).join(', ') + '.');
    else if (tpa.length) {
      var lo = tpa.slice().sort(function (a, b) { return a.pct - b.pct; })[0];
      if (lo.pct < 75) rek.push('TP ' + lo.kode + ' paling rendah (' + lo.pct.toFixed(0) + '%), perlu penguatan.');
    }

    return { m: m, k: k, L: L, kl: kl, st: st, tun: tun, pen: pen, bn: bn, bag: bag, per: per, pg: pg, kr: kr, kk: kk, bs: bs, isi: isi, rek: rek, rem: rem, top: top, n: n, tpa: tpa };
  }

  global.LjkEngine = {
    MP: MP,
    NX: NX,
    TX: TX,
    BX: BX,
    W: W,
    H: H,
    KT: KT,
    PW: PW,
    BSTD: BSTD,
    normClassKey: normClassKey,
    defaultState: defaultState,
    ensureKey: ensureKey,
    KP: KP,
    tgen: tgen,
    buildBubbles: buildBubbles,
    nI: nI,
    nilai: nilai,
    derive: derive,
    warpImage: warpImage,
    autoCornerDetect: autoCornerDetect,
    okQuad: okQuad,
    katCfg: katCfg,
    katHitung: katHitung,
    katrolApply: katrolApply,
    tpSiswa: tpSiswa,
    hitungAnalisis: hitungAnalisis
  };
})(window);
