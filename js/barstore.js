/* Dugar MarketView 2.20.0 - daily candles per stock kept in IndexedDB ('b2_bars'), so a rescan the same day reads them
 * from the device instead of the network. localStorage is too small for ~500 stocks x 1 year of OHLCV.
 * window.BarStore.all() -> Promise<{ sym: { d: 'YYYY-MM-DD' (IST day fetched), ts, b: bars } }>
 * window.BarStore.put(sym, rec), BarStore.prune(keepDays). Everything fails soft (no IndexedDB = always network). */
((() => {
  'use strict';
  const DB = 'b2_bars';
  const ST = 'bars';
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (typeof indexedDB === 'undefined') return rej(new Error('no IndexedDB'));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST); };
      r.onsuccess = () => { res(r.result); };
      r.onerror = () => { rej(r.error || new Error('IndexedDB')); };
    }).catch(e => { dbp = null; throw e; });
    return dbp;
  }
  function tx(mode, fn) {
    return open().then(db => {
      return new Promise(function (res, rej) {
        const t = db.transaction(ST, mode);
        const s = t.objectStore(ST);
        const out = fn(s);
        t.oncomplete = () => { res(out && out.result !== undefined ? out.result : out); };
        t.onerror = t.onabort = () => { rej(t.error || new Error('IndexedDB')); };
      });
    });
  }
  let mem = null;
  function all() {
    if (mem) return Promise.resolve(mem);
    return open().then(db => {
      return new Promise(function (res) {
        const out = {};
        const t = db.transaction(ST, 'readonly');
        const c = t.objectStore(ST).openCursor();
        c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } };
        t.oncomplete = () => { mem = out; res(out); };
        t.onerror = () => { mem = out; res(out); };
      });
    }).catch(() => { mem = mem || {}; return mem; });
  }
  function put(sym, rec) {
    if (mem) mem[sym] = rec;
    return tx('readwrite', s => { s.put(rec, sym); }).catch(() => { });
  }
  function prune(keepDays) { // drop symbols not fetched in keepDays (stocks sold / universe changed)
    const cut = Date.now() - (keepDays || 10) * 864e5;
    return all().then(m => {
      const old = Object.keys(m).filter(k => { return !m[k] || !(m[k].ts > cut); });
      if (!old.length) return 0;
      old.forEach(k => { delete m[k]; });
      return tx('readwrite', s => { old.forEach(k => { s.delete(k); }); }).then(() => { return old.length; }, () => { return 0; });
    });
  }
  window.BarStore = { all: all, put: put, prune: prune };
}))();
