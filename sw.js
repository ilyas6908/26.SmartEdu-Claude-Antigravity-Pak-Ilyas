// Service Worker — 26. SmartEdu One
// Naikkan nomor VERSI setiap kali memperbarui berkas aplikasi di hosting.
const VERSI = 'smartedu26-v68';
const ASET = [
  './',
  'index.html',
  'manifest.webmanifest',
  'curriculum-manifest.json',
  'kaldik-jatim.json',
  'assets/icon-192.png',
  'assets/logo-sekolah.png',
  'assets/logo-kab.png',
  'assets/logos/kab-mojokerto.png',
  'assets/logos/dies-natalis-44.png',
  'assets/logos/smpn1-gondang.png',
  'assets/omr-bindl.css',
  'assets/mitra-showcase.css',
  'lib/qrcode.min.js',
  'lib/prota-promes-engine.js',
  'lib/kurikulum-lintas-mapel-dl.js',
  'lib/kurikulum-semua-mapel-dl.js',
  'lib/perangkat-importer.js',
  'lib/cover-templates.js',
  'lib/bin-deeplearning.js',
  'lib/mitra-showcase.js',
  'lib/modul-ai-free.js',
  'lib/update-notifier.js'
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

  if (req.mode === 'navigate' || /\/(src|lib)\/|omr-bindl\.css|manifest\.webmanifest$/i.test(url.pathname)) {
    var cacheKey = req.mode === 'navigate' ? 'index.html' : req;
    e.respondWith(
      caches.match(cacheKey, { ignoreSearch: true }).then(function (cached) {
        var netFetch = fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(VERSI).then(function (c) { c.put(cacheKey, copy); });
          }
          return res;
        });
        if (!cached) return netFetch;
        // Batas tunggu jaringan 1.8 detik: bila lambat, tampilkan cache instan sambil menyegarkan di latar belakang
        var timedFallback = new Promise(function (resolve) {
          setTimeout(function () { resolve(cached); }, 1800);
        });
        e.waitUntil(netFetch.catch(function () { return null; }));
        return Promise.race([netFetch.catch(function () { return cached; }), timedFallback]);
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
