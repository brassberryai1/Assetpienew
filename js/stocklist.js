/* 6.33: the whole NSE and BSE equity list, inside the app.
 *
 * Where it comes from: the instrument master Upstox publishes for API users
 * (assets.upstox.com/market-quote/instruments/exchange/complete.json.gz). It is a public file, so no token is
 * used, nothing about the token touches this code, and the exchange websites are never scraped.
 *
 * What is kept per company: NSE symbol, BSE scrip code, BSE ticker, ISIN and company name. The instrument key
 * Upstox needs is derived from the ISIN (NSE_EQ|ISIN, BSE_EQ|ISIN), so it is never stored twice.
 *
 * How it is kept fresh, in the order that keeps search instant:
 *   1. a copy ships with the app (data/stock-list.json) - search answers from it with no network at all;
 *   2. a refresh writes a newer copy to this device and every later open reads that copy first;
 *   3. a refresh runs by itself once a week, and once on demand when a search finds nothing;
 *   4. a refresh that fails keeps the copy that already works - the old list is only replaced by a good one.
 */
(function (root) {
  'use strict';
  const FILE = 'data/stock-list.json';
  const MASTER = 'https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz';
  const LS_LIST = 'fp_stocklist_v1';
  const LS_OK = 'fp_stocklist_ok';     // when a refresh last succeeded
  const LS_TRY = 'fp_stocklist_try';   // when a refresh was last attempted
  const WEEK = 7 * 86400000;
  const GAP = 10 * 60 * 1000;          // an on-demand refresh waits this long after the last attempt
  const NSE_OK = { EQ: 1, BE: 1, BZ: 1, SM: 1, ST: 1 };
  const BSE_OK = { A: 1, B: 1, X: 1, XT: 1, T: 1, Z: 1, M: 1, P: 1, E: 1, MT: 1, TS: 1, MS: 1, R: 1, IF: 1, ZP: 1 };

  let rows = [];          // [nseSymbol, name, isin, bseCode, bseOnlyTicker]
  let meta = null;        // { v, asOf, src, nse, bse, from: 'bundled' | 'refreshed' }
  let ready = false;
  let busy = null;

  function ls() { try { return root.localStorage; } catch (e) { return null; } }
  function num(k) { const L = ls(); if (!L) return 0; return +L.getItem(k) || 0; }

  function index(doc, from) {
    if (!doc || !doc.rows || !doc.rows.length) return false;
    rows = doc.rows;
    meta = { v: doc.v || 1, asOf: doc.asOf || '', src: doc.src || '', nse: doc.nse || 0, bse: doc.bse || 0, from: from };
    ready = true;
    return true;
  }

  // the copy this device already holds (a refresh wrote it), else the copy that shipped with the app
  function load() {
    if (ready) return Promise.resolve(api);
    if (busy) return busy;
    busy = new Promise(resolve => {
      const L = ls();
      if (L) {
        try {
          const raw = L.getItem(LS_LIST);
          if (raw && index(JSON.parse(raw), 'refreshed')) return resolve(api);
        } catch (e) { /* a damaged copy is ignored, never fatal */ }
      }
      fetch(FILE, { cache: 'no-cache' }).then(r => { return r.ok ? r.json() : null; }).then(doc => {
        index(doc, 'bundled');
        resolve(api);
      }).catch(() => { resolve(api); });
    }).then(() => { busy = null; return api; });
    return busy;
  }

  function yahooOf(r) { return r[0] ? r[0] + '.NS' : ((r[4] || r[3]) + '.BO'); }
  function out(r) {
    return {
      symbol: r[0] || r[4] || r[3], name: r[1], isin: r[2], bseCode: r[3], bseTicker: r[4] || '',
      nse: r[0] || '',
      exchange: r[0] ? 'NSE' : 'BSE', yahoo: yahooOf(r), instrumentKey: r[0] ? 'NSE_EQ|' + r[2] : 'BSE_EQ|' + r[2],
      source: 'stock-list'
    };
  }

  // the same shape C.localStockSearch returns, best matches first
  function search(q, max) {
    const Q = String(q || '').trim().toUpperCase();
    if (!ready || Q.length < 2) return [];
    const words = Q.split(/\s+/).filter(Boolean);
    const res = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const n = r[0], t = r[4], nm = r[1] || '';
      let sc = 0;
      if (n === Q || t === Q || r[3] === Q || r[2] === Q) sc = 100;
      else if ((n && n.indexOf(Q) === 0) || (t && t.indexOf(Q) === 0)) sc = 60;
      else if (nm.toUpperCase().indexOf(Q) === 0) sc = 50;
      else if (words.every(w => { return nm.toUpperCase().indexOf(w) >= 0 || (n && n.indexOf(w) >= 0); })) sc = 30;
      if (!sc) continue;
      if (n) sc += 5;
      res.push({ sc: sc, r: r });
    }
    res.sort((a, b) => { return b.sc - a.sc || (a.r[1] || '').length - (b.r[1] || '').length; });
    return res.slice(0, max || 12).map(x => { return out(x.r); });
  }

  function info(v) {
    if (!ready) return null;
    const s = String(v || '').trim().toUpperCase().replace(/\.(NS|BO)$/, '').replace(/^(NSE|BSE):/, '').replace(/-EQ$|-BE$/, '');
    if (!s) return null;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r[2] === s || r[0] === s || r[3] === s || r[4] === s) return out(r);
    }
    return null;
  }

  function count() { return rows.length; }
  function status() { return { ready: ready, count: rows.length, meta: meta, lastOk: num(LS_OK), lastTry: num(LS_TRY) }; }

  // one row of the master -> our five fields, or null when the row is not an exchange-traded equity
  function take(obj) {
    const seg = obj.segment, it = obj.instrument_type;
    const isNse = seg === 'NSE_EQ' && NSE_OK[it], isBse = seg === 'BSE_EQ' && BSE_OK[it];
    if (!isNse && !isBse) return null;
    const isin = String(obj.isin || '').toUpperCase();
    if (!/^IN[A-Z0-9]{9}\d$/.test(isin)) return null;
    const name = String(obj.name || '').replace(/\s+/g, ' ').trim();
    if (!name || name.indexOf('%') >= 0) return null;   // a rate in the name means debt
    return { isin: isin, name: name, nse: isNse ? String(obj.trading_symbol || '').toUpperCase() : '', code: isBse ? String(obj.exchange_token || '') : '', tick: isBse ? String(obj.trading_symbol || '').toUpperCase() : '' };
  }

  // The master is 3.8 MB gzipped and 65 MB as text. It is read as a stream and split object by object, so the
  // whole 65 MB is never held in memory on his phone: only the equity rows are parsed.
  async function readMaster(onProgress) {
    const res = await fetch(MASTER, { cache: 'no-store' });
    if (!res.ok) throw new Error('list download failed: HTTP ' + res.status);
    if (!res.body || !root.DecompressionStream) throw new Error('this browser cannot unpack the list');
    const stream = res.body.pipeThrough(new root.DecompressionStream('gzip'));
    const reader = stream.getReader();
    const dec = new TextDecoder();
    const byIsin = new Map();
    let carry = '', seen = 0, done = 0;
    const eat = text => {
      // one object of the master: the array brackets and the object's own braces are stripped either way
      let t = String(text).trim().replace(/^[\[\s]+/, '').replace(/[\]\s]+$/, '');
      if (t.charAt(0) === '{') t = t.slice(1);
      if (t.charAt(t.length - 1) === '}') t = t.slice(0, -1);
      if (!t.trim()) return true;
      let o = null;
      try { o = JSON.parse('{' + t + '}'); } catch (e) { return false; }
      seen++;
      const e = take(o);
      if (e) {
        let r = byIsin.get(e.isin);
        if (!r) { r = { isin: e.isin, name: e.name, nse: '', code: '', tick: '' }; byIsin.set(e.isin, r); }
        if (e.nse && !r.nse) r.nse = e.nse;
        if (e.name && e.name.length > r.name.length) r.name = e.name;
        if (e.code && !r.code) r.code = e.code;
        if (e.tick && !r.tick) r.tick = e.tick;
      }
      done++;
      if (onProgress && done % 5000 === 0) onProgress(done);
      return true;
    };
    for (;;) {
      const { value, done: fin } = await reader.read();
      if (fin) break;
      carry += dec.decode(value, { stream: true });
      let cut;
      while ((cut = carry.indexOf('},{')) >= 0) {
        const piece = carry.slice(0, cut);
        const rest = carry.slice(cut + 2);
        if (!eat(piece.replace(/^[\s[]+/, ''))) { carry = piece + '},{' + rest; break; }
        carry = rest;
      }
    }
    if (carry.trim()) eat(carry);
    if (!byIsin.size) throw new Error('the list came back empty');
    const list = [];
    // the NSE symbol stays empty for a BSE-only company, so nothing can price it as NSE.NS by mistake
    byIsin.forEach(r => { list.push([r.nse, r.name, r.isin, r.code, r.tick]); });
    list.sort((a, b) => { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    return { v: 1, asOf: new Date().toISOString().slice(0, 10), src: 'upstox-instrument-master', nse: seen, bse: 0, rows: list };
  }

  // Refresh now, unless one just ran. A failure changes nothing: the working list stays.
  function refresh(opts) {
    opts = opts || {};
    const L = ls();
    const lastTry = num(LS_TRY);
    if (!opts.force && lastTry && Date.now() - lastTry < GAP) {
      return Promise.resolve({ ok: false, skipped: 'recent', why: 'a refresh was tried ' + Math.round((Date.now() - lastTry) / 60000) + ' min ago' });
    }
    if (L) L.setItem(LS_TRY, String(Date.now()));
    return readMaster(opts.onProgress).then(doc => {
      const raw = JSON.stringify(doc);
      let stored = false;
      if (L) { try { L.setItem(LS_LIST, raw); L.setItem(LS_OK, String(Date.now())); stored = true; } catch (e) { stored = false; } }
      index(doc, 'refreshed');
      return { ok: true, count: doc.rows.length, stored: stored };
    }).catch(e => {
      // the list that works is left exactly as it was
      return { ok: false, why: (e && e.message) || 'refresh failed', kept: ready ? rows.length : 0 };
    });
  }

  // once a week, by itself, without holding anything up
  function maybeWeekly() {
    const last = num(LS_OK);
    if (last && Date.now() - last < WEEK) return Promise.resolve({ ok: false, skipped: 'fresh' });
    return refresh({});
  }

  const api = {
    load: load, search: search, info: info, refresh: refresh, maybeWeekly: maybeWeekly,
    count: count, status: status, ready: function () { return ready; }, MASTER: MASTER, FILE: FILE
  };
  root.StockList = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
