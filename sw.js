// Service Worker — 26. SmartEdu_Claude-Antigravity
// Naikkan nomor VERSI setiap kali memperbarui berkas aplikasi di hosting.
const VERSI = 'smartedu26-v4';
const ASET = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/icon-maskable-512.png',
  'assets/apple-touch-icon.png',
  'assets/logo-sekolah.png',
  'assets/logo-kab.png',
  'lib/xlsx.full.min.js',
  'lib/jszip.min.js',
  'lib/jspdf.umd.min.js',
  'lib/jspdf.plugin.autotable.min.js',
  'lib/chart.umd.min.js',
  'lib/qrcode.min.js',
  'lib/html2canvas.min.js',
  'src/app.css',
  'src/core/storage-idb.js',
  'src/core/api-bridge.js',
  'src/core/ui-kit.js',
  'src/modules/ljk-omr.js',
  'src/modules/ljk-ui.js',
  'src/modules/smartedu-views.js',
  'src/main.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSI).then(function (cache) {
      return Promise.all(
        ASET.map(function (url) {
          return cache.add(url).catch(function () { return null; });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return;

  if (req.mode === 'navigate' || /\/src\/|manifest\.webmanifest$/i.test(url.pathname)) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSI).then(function (c) { c.put(req.mode === 'navigate' ? 'index.html' : req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSI).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    })
  );
});
