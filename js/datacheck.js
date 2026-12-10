/* Dugar MarketView 2.19.4 - Check accounts: duplicate holdings and stray single-word names. Pure helpers, browser
 * (window.DataCheck) and Node (module.exports) compatible; no DOM, no app state of its own.
 *   holdingKeys(h)                 what makes two holdings "the same" (any one match): stock / SGB / bond = ISIN or symbol
 *                                  (a short position kept apart); fund = AMFI scheme code or ISIN (name only without both).
 *                                  FDs and 'Other' assets are never compared (two FDs in one bank are normal). [] = not checked.
 *   findDuplicates(state, opts)    groups of 2+ open holdings with the same person, same holding and same broker.
 *                                  opts.canon(broker) -> canonical broker name (Core.brokerCanon); opts.ok = signatures
 *                                  the user marked "keep both" (state.dupOk). Funds with two different folio numbers are
 *                                  separate holdings; an entry without a folio joins the only folio group.
 *   groupSig(ids)                  stable signature of a group (sorted ids): a new duplicate later is flagged again
 *   mergeHoldings(list)            { keep, removeIds, fields } - quantities / units / invested / realised P&L added,
 *                                  weighted average cost, earliest buy date, missing identifiers filled from the others
 *   strayNames(persons)            single-word main names ("Priya") that are a word of another, fuller main name
 *                                  ("Priya Dugar") -> [{ id, name, like:[{ id, name }] }]  (companies / HUFs skipped)
 */
((root => {
  'use strict';
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function norm(s) { return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function sym(s) { return String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/^(NSE|BSE):/, '').replace(/\.(NS|BO)$/, '').replace(/-(EQ|BE)$/, ''); }
  function isin(s) { const v = String(s || '').trim().toUpperCase(); return /^IN[A-Z0-9]{9}\d$/.test(v) ? v : ''; }
  function isOpen(h) {
    if (!h || h.closedDate || /redeem|closed|sold/i.test(String(h.fdStatus || h.status || ''))) return false;
    if (h.type === 'mf') return num(h.units) > 0 || (!('units' in h) && num(h.invested) > 0);
    if ('qty' in h) return num(h.qty) > 0;
    if ('units' in h) return num(h.units) > 0;
    return true;
  }

  // every identity a holding can be matched by: two entries are the same holding when any one matches
  // (a manual entry with only the symbol and an imported one with ISIN + symbol are the same scrip)
  function holdingKeys(h) {
    if (!h) return [];
    const t = h.type;
    const out = [];
    if (t === 'stock') {
      const sf = h.position === 'short' ? ':short' : '';
      if (isin(h.isin)) out.push(`stock:I:${isin(h.isin)}${sf}`);
      if (sym(h.symbol)) out.push(`stock:S:${sym(h.symbol)}${sf}`);
    } else if (t === 'mf') {
      const sc = String(h.schemeCode || '').trim();
      if (sc) out.push(`mf:C:${sc}`);
      if (isin(h.isin)) out.push(`mf:I:${isin(h.isin)}`);
      if (!out.length && norm(h.name)) out.push(`mf:N:${norm(h.name)}`); // name only when there is no code / ISIN
    } else if (t === 'sgb' || t === 'bond') {
      if (isin(h.isin)) out.push(t + ':I:' + isin(h.isin));
      if (sym(h.symbol)) out.push(t + ':S:' + sym(h.symbol));
      if (!out.length && norm(h.name)) out.push(t + ':N:' + norm(h.name));
    }
    return out; // fd, other: not compared
  }
  function holdingKey(h) { return holdingKeys(h)[0] || ''; }
  function groupSig(ids) { return ids.slice().sort().join('+'); }

  function findDuplicates(state, opts) {
    opts = opts || {};
    const canon = opts.canon || (b => { return String(b || '').trim(); });
    const ok = {};(opts.ok || (state && state.dupOk) || []).forEach(s => { ok[s] = 1; });
    const mem = {};((state && state.members) || []).forEach(m => { mem[m.id] = m; });
    let buckets = {};
    let order = [];
    ((state && state.holdings) || []).forEach(h => {
      if (!isOpen(h)) return;
      const keys = holdingKeys(h);if (!keys.length) return;
      const m = mem[h.memberId];
      const pid = m ? (m.personId || '') : '';
      const src = h.source && h.source !== 'Manual' ? h.source : (m ? m.broker : '');
      const broker = canon(src) || '';
      const pb = pid + '|' + broker;
      if (!buckets[pb]) { buckets[pb] = { personId: pid, broker: broker, list: [] }; order.push(pb); }
      buckets[pb].list.push({ h: h, keys: keys });
    });
    // within one person + broker: union entries that share any identity
    const groups = [];
    order.forEach(pb => {
      const b = buckets[pb];
      const parent = b.list.map((x, i) => { return i; });
      const seen = {};
      const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
      b.list.forEach((x, i) => { x.keys.forEach(k => { if (seen[k] === undefined) seen[k] = i; else parent[find(i)] = find(seen[k]); }); });
      const by = {};
      const ord = [];
      b.list.forEach((x, i) => { const r = find(i); if (!by[r]) { by[r] = []; ord.push(r); } by[r].push(x.h); });
      ord.forEach(r => { if (by[r].length > 1) groups.push({ key: holdingKey(by[r][0]), personId: b.personId, broker: b.broker, list: by[r] }); });
    });
    buckets = {};order = [];
    groups.forEach((g, i) => { buckets[i] = g; order.push(i); });
    const out = [];
    order.forEach(bk => {
      const b = buckets[bk]; if (b.list.length < 2) return;
      var parts;
      if (b.list[0].type === 'mf') {
        const byFolio = {};
        const blank = [];
        const folios = [];
        b.list.forEach(h => { const f = String(h.folio || '').replace(/\s+/g, '').toUpperCase(); if (!f) blank.push(h); else { if (!byFolio[f]) { byFolio[f] = []; folios.push(f); } byFolio[f].push(h); } });
        if (folios.length === 1) parts = [byFolio[folios[0]].concat(blank)];
        else parts = folios.map(f => { return byFolio[f]; }).concat([blank]);
      } else parts = [b.list];
      parts.forEach(list => {
        if (list.length < 2) return;
        const ids = list.map(h => { return h.id; });
        const sig = groupSig(ids);
        if (ok[sig]) return;
        out.push({ key: b.key, personId: b.personId, broker: b.broker, ids: ids, sig: sig, holdings: list });
      });
    });
    return out;
  }

  function dateKey(d) {
    const s = String(d || '').trim();
    var m;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + m[2] + m[3];
    if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/))) return m[3] + (m[2].length < 2 ? '0' : '') + m[2] + (m[1].length < 2 ? '0' : '') + m[1];
    return '';
  }
  const FILL = ['isin', 'bseCode', 'schemeCode', 'folio', 'exchange', 'symbol', 'name', 'msId', 'issueDate', 'maturityDate', 'coupon', 'couponFreq', 'faceValue', 'issuePrice', 'series', 'lastPrice', 'lastNav', 'mfBroker', 'notes'];
  function mergeHoldings(list) {
    list = (list || []).filter(Boolean);
    if (list.length < 2) return null;
    // keep the entry bought first (else the first listed): its folder, id and history stay
    const keep = list.slice().sort((a, b) => {
      const x = dateKey(a.buyDate) || '99999999';
      const y = dateKey(b.buyDate) || '99999999';
      return x < y ? -1 : x > y ? 1 : list.indexOf(a) - list.indexOf(b);
    })[0];
    const f = {};
    const has = k => { return list.some(h => { return h[k] !== undefined && h[k] !== '' && h[k] !== null; }); };
    const sum = k => { return list.reduce((s, h) => { return s + num(h[k]); }, 0); };
    const round = (v, d) => { const p = Math.pow(10, d); return Math.round(v * p) / p; };
    if (has('qty')) {
      const q = sum('qty'); f.qty = round(q, 6);
      if (has('avgPrice') && q > 0) f.avgPrice = round(list.reduce((s, h) => { return s + num(h.qty) * num(h.avgPrice); }, 0) / q, 4);
    }
    if (has('units')) f.units = round(sum('units'), 6);
    if (has('invested')) f.invested = round(sum('invested'), 2);
    if (has('realizedPnl')) f.realizedPnl = round(sum('realizedPnl'), 2);
    if (has('statementUnrealisedPnl')) f.statementUnrealisedPnl = round(sum('statementUnrealisedPnl'), 2);
    if (has('sipBaseInvested')) f.sipBaseInvested = round(sum('sipBaseInvested'), 2);
    const dates = list.map(h => { return { k: dateKey(h.buyDate), v: h.buyDate }; }).filter(d => { return d.k; }).sort((a, b) => { return a.k < b.k ? -1 : 1; });
    if (dates.length) f.buyDate = dates[0].v;
    FILL.forEach(k => {
      if (keep[k] !== undefined && keep[k] !== '' && keep[k] !== null) return;
      const o = list.filter(h => { return h !== keep && h[k] !== undefined && h[k] !== '' && h[k] !== null; })[0];
      if (o) f[k] = o[k];
    });
    return { keep: keep, keepId: keep.id, removeIds: list.filter(h => { return h !== keep; }).map(h => { return h.id; }), fields: f };
  }

  const SKIP_ENTITY = /^(huf|company|firm|trust|llp|partnership|business)$/i;
  function strayNames(persons) {
    const ps = (persons || []).filter(p => { return p && p.name; });
    const out = [];
    ps.forEach(p => {
      const w = norm(p.name);
      if (!w || w.indexOf(' ') >= 0 || w.length < 3 || /^\d+$/.test(w)) return;
      if (p.entity && p.entity !== 'Individual' && SKIP_ENTITY.test(p.entity)) return;
      const like = ps.filter(q => {
        if (q.id === p.id) return false;
        const t = norm(q.name).split(' ');
        return t.length >= 2 && t.indexOf(w) >= 0 && !/\bhuf\b/.test(norm(q.name));
      }).map(q => { return { id: q.id, name: q.name }; });
      if (like.length) out.push({ id: p.id, name: p.name, like: like });
    });
    return out;
  }

  // ---------------- 6.31: re-index a portfolio against the app's own lists ----------------
  // Fills what is BLANK (symbol, exchange, name, ISIN, BSE code, BSE symbol, sector) from the NSE / BSE list the app
  // already carries, and never touches a value the user typed: a field with anything in it stays exactly as it is,
  // except a company name that is only the ticker ('ENCUBE.NS'), which is a name the app put there by mistake.
  // A field that cannot be resolved stays empty and is listed with the reason; a guess is worse than a blank.
  function reindexHoldings(state, opts) {
    opts = opts || {};
    const listed = opts.listedInfo || function () { return null; };
    const search = opts.search || function () { return []; };
    const sectorOf = opts.sector || function () { return ''; };
    const codeLike = opts.codeLike || function () { return false; };
    const out = { total: 0, touched: 0, already: 0, changed: [], blank: [], names: [] };
    (state.holdings || []).forEach(function (h) {
      if (!h || h.type !== 'stock') return;
      if (opts.isDebt && opts.isDebt(h)) return;
      out.total++;
      let li = listed(h.isin) || listed(h.symbol) || null;
      if (!li && h.name && !codeLike(h.name)) {
        const hit = (search(h.name, 1) || [])[0];
        if (hit) li = listed(hit.isin || hit.symbol) || { isin: hit.isin || '', nse: /^\d{6}$/.test(String(hit.symbol || '')) ? '' : (hit.symbol || ''), bseCode: hit.bseCode || '', bseTicker: '', name: hit.name || '' };
      }
      if (!li) { out.blank.push({ id: h.id, label: (h.symbol || h.name || h.id), why: 'not in the app\u2019s NSE / BSE list' }); return; }
      let n = 0;
      const fill = function (k, v) {
        if (!v) return;
        const cur = String(h[k] === undefined || h[k] === null ? '' : h[k]).trim();
        if (cur) return;
        h[k] = v; n++; out.changed.push({ id: h.id, field: k, to: v, label: (h.symbol || h.name || h.id) });
      };
      if (!h.symbolManual) fill('symbol', li.nse || '');
      fill('exchange', li.nse ? 'NSE' : (li.bseCode ? 'BSE' : ''));
      // a name that is only the ticker is the app's own mistake, not something he typed
      const nm = String(h.name || '').trim();
      const bare = nm.toUpperCase().replace(/\.(NS|BO)$/, '');
      const tick = [String(h.symbol || '').toUpperCase(), String(li.nse || '').toUpperCase(), String(li.bseTicker || '').toUpperCase()].filter(Boolean);
      if (li.name && (!nm || tick.indexOf(bare) >= 0) && nm !== li.name) { out.names.push({ id: h.id, from: nm, to: li.name }); h.name = li.name; n++; }
      fill('isin', li.isin);
      fill('bseCode', li.bseCode);
      fill('bseSymbol', li.bseTicker);
      // A sector lookup can hand back a record rather than a name; only a plain name is stored.
      const rawSec = sectorOf(h.symbol, [h.name, li.name]);
      const sec = !rawSec ? '' : (typeof rawSec === 'string' ? rawSec : (rawSec.sector || rawSec.name || ''));
      if (typeof sec === 'string' && sec && sec !== '[object Object]') fill('sector', sec);
      if (n) out.touched++; else out.already++;
      ['isin', 'bseCode', 'sector'].forEach(function (k) {
        if (!String(h[k] || '').trim()) out.blank.push({ id: h.id, field: k, label: (h.symbol || h.name || h.id), why: 'no ' + (k === 'sector' ? 'sector' : k === 'isin' ? 'ISIN' : 'BSE code') + ' in the app\u2019s list for this stock' });
      });
    });
    return out;
  }

  const api = { holdingKey: holdingKey, holdingKeys: holdingKeys, findDuplicates: findDuplicates, groupSig: groupSig, mergeHoldings: mergeHoldings, strayNames: strayNames, isOpen: isOpen, dateKey: dateKey, reindexHoldings: reindexHoldings };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DataCheck = api;
}))(typeof window !== 'undefined' ? window : this);
