/* MarketView - on-device vault: profile documents in IndexedDB + app PIN hashing.
 * Nothing here ever leaves the device. Documents are stored as Blobs in the "docs" store:
 *   { id, personId, name, type, size, added, note, blob }
 * The PIN is stored only as a salted SHA-256 hash (PBKDF2 when available) in state.settings.pin. */
((() => {
  'use strict';
  const DB_NAME = 'dugar_portfolio_vault';
  const DB_VER = 1;
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('IndexedDB not available in this browser'));
      const r = indexedDB.open(DB_NAME, DB_VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('docs')) { const s = d.createObjectStore('docs', { keyPath: 'id' }); s.createIndex('personId', 'personId', { unique: false }); }
      };
      r.onsuccess = () => { res(r.result); };
      r.onerror = () => { rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => {
      return new Promise(function (res, rej) {
        const t = d.transaction('docs', mode);
        const st = t.objectStore('docs');
        var out;
        const r = fn(st);
        if (r) r.onsuccess = () => { out = r.result; };
        t.oncomplete = () => { res(out); };
        t.onerror = () => { rej(t.error); };
        t.onabort = () => { rej(t.error || new Error('Storage aborted (device storage full?)')); };
      });
    });
  }
  function putDoc(doc) { return tx('readwrite', s => { return s.put(doc); }); }
  function getDoc(id) { return tx('readonly', s => { return s.get(id); }); }
  function delDoc(id) { return tx('readwrite', s => { return s.delete(id); }); }
  function listDocs(personId) {
    return tx('readonly', s => { return personId ? s.index('personId').getAll(personId) : s.getAll(); }).then(l => {
      return (l || []).sort((a, b) => { return b.added - a.added; });
    });
  }
  function clearDocs() { return tx('readwrite', s => { return s.clear(); }); }
  function blobToDataUrl(b) { return new Promise(function (res, rej) { const r = new FileReader(); r.onload = () => { res(r.result); }; r.onerror = () => { rej(r.error); }; r.readAsDataURL(b); }); }
  function dataUrlToBlob(u) {
    const m = String(u).match(/^data:([^;,]*)(;base64)?,(.*)$/);
    if (!m) throw new Error('Bad document data');
    const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: m[1] || 'application/octet-stream' });
  }
  // backup helpers: documents as data URLs (large!)
  function exportDocs() {
    return listDocs().then(l => {
      return Promise.all(l.map(d => {
        return blobToDataUrl(d.blob).then(u => { const o = Object.assign({}, d); delete o.blob; o.data = u; return o; });
      }));
    });
  }
  function importDocs(arr, replace) {
    const p = replace ? clearDocs() : Promise.resolve();
    return p.then(() => {
      let n = 0;
      return (arr || []).reduce((chain, o) => {
        return chain.then(() => {
          if (!o || !o.id || !o.data) return;
          const d = Object.assign({}, o); d.blob = dataUrlToBlob(o.data); delete d.data;
          return putDoc(d).then(() => { n++; });
        });
      }, Promise.resolve()).then(() => { return n; });
    });
  }
  function estimate() {
    if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate();
    return Promise.resolve(null);
  }
  function persist() { if (navigator.storage && navigator.storage.persist) return navigator.storage.persist().catch(() => { return false; }); return Promise.resolve(false); }

  // ---------- PIN ----------
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), b => { return (`0${b.toString(16)}`).slice(-2); }).join(''); }
  function randSalt() { const a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a); return hex(a); }
  function hashPin(pin, salt) {
    const subtle = window.crypto && window.crypto.subtle;
    if (!subtle) return Promise.reject(new Error('Secure crypto needs https (or localhost)'));
    const enc = new TextEncoder();
    return subtle.importKey('raw', enc.encode(String(pin)), { name: 'PBKDF2' }, false, ['deriveBits']).then(k => {
      return subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, k, 256);
    }).then(hex);
  }
  function makePin(pin) { const salt = randSalt(); return hashPin(pin, salt).then(h => { return { salt: salt, hash: h, algo: 'pbkdf2-sha256-150k', set: Date.now() }; }); }
  function checkPin(pin, rec) { if (!rec || !rec.hash) return Promise.resolve(true); return hashPin(pin, rec.salt).then(h => { return h === rec.hash; }); }

  window.Vault = {
    putDoc: putDoc, getDoc: getDoc, delDoc: delDoc, listDocs: listDocs, clearDocs: clearDocs,
    exportDocs: exportDocs, importDocs: importDocs, estimate: estimate, persist: persist,
    makePin: makePin, checkPin: checkPin, blobToDataUrl: blobToDataUrl, dataUrlToBlob: dataUrlToBlob
  };
}))();
