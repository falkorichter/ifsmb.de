// Prepared photos of the ➕/✏️ forms (neu.js) that are not uploaded yet: kept in IndexedDB next to the text draft in
// localStorage, so they survive a reload. Only on this device, one record per form (key = key of the text draft).
// Every function resolves, never rejects: without IndexedDB (blocked, full) the forms work as before, without photos.
var PhotoDrafts = (function () {
  "use strict";
  var DB = "form-drafts", STORE = "photos", MAX_AGE = 30 * 24 * 3600 * 1000;
  var opening = null, queue = Promise.resolve();

  function open() {
    if (!opening) {
      opening = new Promise(function (ok, fail) {
        var r = indexedDB.open(DB, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
        r.onsuccess = function () {
          r.result.onversionchange = function () { r.result.close(); opening = null; };
          ok(r.result);
        };
        r.onerror = r.onblocked = function () { fail(r.error || new Error("blocked")); };
      });
      opening.catch(function () { opening = null; });
    }
    return opening;
  }
  // run fn(store) in a transaction → Promise<result of the request fn returns>, once everything is written
  function run(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (ok, fail) {
        var tx = db.transaction(STORE, mode), request = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { ok(request && request.result); };
        tx.onerror = tx.onabort = function () { fail(tx.error); };
      });
    });
  }
  // one after the other, so an older state never overwrites a newer one
  function next(fn, fallback) {
    queue = queue.then(fn).catch(function () { return fallback; });
    return queue;
  }
  // photos: [{ folder, name, alt, video, full, thumb, social }] with blobs. → Promise<true if stored>
  function save(key, photos) {
    if (!photos.length) return remove(key);
    var record = { savedAt: Date.now(), photos: photos };
    return next(function () { return run("readwrite", function (s) { s.put(record, key); }).then(function () { return true; }); }, false)
      .then(function (ok) { return ok || remove(key).then(function () { return false; }); }); // no outdated state either
  }
  function load(key) {
    return next(function () { return run("readonly", function (s) { return s.get(key); }).then(function (r) { return r && r.savedAt > Date.now() - MAX_AGE ? r.photos : []; }); }, []);
  }
  function remove(key) {
    return next(function () { return run("readwrite", function (s) { s.delete(key); }).then(function () { return true; }); }, false);
  }
  // forgotten drafts don't fill up the browser
  function cleanUp() {
    return next(function () {
      return run("readwrite", function (s) {
        s.openCursor().onsuccess = function (e) {
          var c = e.target.result;
          if (!c) return;
          if (!(c.value.savedAt > Date.now() - MAX_AGE)) c.delete();
          c.continue();
        };
      });
    });
  }
  return { save: save, load: load, remove: remove, cleanUp: cleanUp };
})();
