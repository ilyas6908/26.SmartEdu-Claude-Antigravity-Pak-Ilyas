/**
 * 26. SmartEdu_Claude-Antigravity — Storage & In-Memory Cache Layer
 * Menggunakan IndexedDB untuk ketahanan data besar di iOS/Android/Desktop
 * serta In-Memory Cache agar perpindahan antar menu terasa instan (0ms).
 */
(function (global) {
  'use strict';

  var DB_NAME = 'SmartEdu26DB';
  var DB_VER = 1;
  var dbPromise = null;

  var MEM = {
    routes: {},
    ts: {}
  };

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      if (!global.indexedDB) { resolve(null); return; }
      try {
        var req = global.indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'k' });
          if (!db.objectStoreNames.contains('queue')) db.createObjectStore('queue', { keyPath: 'id', autoIncrement: true });
        };
        req.onsuccess = function (ev) { resolve(ev.target.result); };
        req.onerror = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return dbPromise;
  }

  function idbGet(key) {
    return openDB().then(function (db) {
      if (!db) {
        try { var r = global.localStorage.getItem('idb_' + key); return r ? JSON.parse(r) : null; } catch (e) { return null; }
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readonly');
          var req = tx.objectStore('kv').get(key);
          req.onsuccess = function () { resolve(req.result ? req.result.v : null); };
          req.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }

  function idbSet(key, val) {
    return openDB().then(function (db) {
      if (!db) {
        try { global.localStorage.setItem('idb_' + key, JSON.stringify(val)); } catch (e) {}
        return true;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').put({ k: key, v: val, t: Date.now() });
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function idbDel(key) {
    return openDB().then(function (db) {
      if (!db) {
        try { global.localStorage.removeItem('idb_' + key); } catch (e) {}
        return true;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').delete(key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function queuePush(item) {
    return openDB().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('queue', 'readwrite');
          tx.objectStore('queue').add({ item: item, ts: Date.now() });
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function queueAll() {
    return openDB().then(function (db) {
      if (!db) return [];
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('queue', 'readonly');
          var req = tx.objectStore('queue').getAll();
          req.onsuccess = function () { resolve(req.result || []); };
          req.onerror = function () { resolve([]); };
        } catch (e) { resolve([]); }
      });
    });
  }

  function queueDelete(id) {
    return openDB().then(function (db) {
      if (!db) return true;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('queue', 'readwrite');
          tx.objectStore('queue').delete(id);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  /* In-Memory Route Cache (Nol loading berulang saat pindah menu) */
  function memGet(key, maxAgeMs) {
    if (!(key in MEM.routes)) return undefined;
    if (maxAgeMs && (Date.now() - (MEM.ts[key] || 0) > maxAgeMs)) return undefined;
    return MEM.routes[key];
  }

  function memSet(key, val) {
    MEM.routes[key] = val;
    MEM.ts[key] = Date.now();
    return val;
  }

  function memInvalidate(prefix) {
    if (!prefix) { MEM.routes = {}; MEM.ts = {}; return; }
    Object.keys(MEM.routes).forEach(function (k) {
      if (k.indexOf(prefix) === 0) {
        delete MEM.routes[k];
        delete MEM.ts[k];
      }
    });
  }

  global.SEStorage = {
    get: idbGet,
    set: idbSet,
    del: idbDel,
    queuePush: queuePush,
    queueAll: queueAll,
    queueDelete: queueDelete,
    memGet: memGet,
    memSet: memSet,
    memInvalidate: memInvalidate
  };
})(window);
