/* MarketView 4.29 · portfolio health (concentration warnings) and the dividend calendar. Pure functions, no DOM.
 * Browser: window.Health. Node: module.exports. Depends on Core (viewClass) only when rows carry no `cls`. */
((root => {
  'use strict';
  const C = root.Core || (typeof require === 'function' ? require('./core.js') : null);
  const DAY = 86400000;
  const fin = v => typeof v === 'number' && isFinite(v);
  // limits in % of the portfolio (one name) or of the stock part (one sector). A warning is advice-free: it only says "a lot in one place".
  const LIMITS = { name: { warn: 15, high: 25 }, sector: { warn: 30, high: 40 }, cls: { warn: 70, high: 85 } };
  const level = (pct, lim) => (pct >= lim.high ? 'high' : (pct >= lim.warn ? 'warn' : ''));
  const lab = k => (C && C.CLASS_LABEL && C.CLASS_LABEL[k]) || k;
  const symOf = h => String((h && (h.symbol || h.name)) || '').toUpperCase();

  // rows: Core.summarize rows ({ h, value, type? }). opts: { sectorOf(row) -> string, label(row) -> string, cls(row) -> string }
  function concentration(rows, opts) {
    opts = opts || {};
    const list = (rows || []).filter(r => r && fin(r.value) && r.value > 0);
    const total = list.reduce((s, r) => s + r.value, 0);
    const out = { total: total, names: [], sectors: [], classes: [], warnings: [], level: '' };
    if (!(total > 0)) return out;
    const clsOf = r => (opts.cls ? opts.cls(r) : (C && C.viewClass ? C.viewClass(r.h) : (r.type || 'other')));
    const by = {}, cl = {}, sec = {};
    let stockTotal = 0;
    list.forEach(r => {
      const c = clsOf(r); cl[c] = (cl[c] || 0) + r.value;
      if (c !== 'stock' && c !== 'mf') return;
      const k = (c === 'mf' ? 'MF:' : '') + symOf(r.h);
      const g = by[k] || (by[k] = { key: k, label: opts.label ? opts.label(r) : (r.h.name || r.h.symbol || k), value: 0, cls: c });
      g.value += r.value;
      if (c === 'stock') {
        stockTotal += r.value;
        const s = opts.sectorOf ? opts.sectorOf(r) : '';
        if (s) sec[s] = (sec[s] || 0) + r.value;
      }
    });
    out.names = Object.keys(by).map(k => ({ key: k, label: by[k].label, cls: by[k].cls, value: by[k].value, pct: by[k].value / total * 100 })).sort((a, b) => b.value - a.value);
    out.sectors = Object.keys(sec).map(k => ({ name: k, value: sec[k], pct: stockTotal > 0 ? sec[k] / stockTotal * 100 : 0 })).sort((a, b) => b.value - a.value);
    out.classes = Object.keys(cl).map(k => ({ cls: k, value: cl[k], pct: cl[k] / total * 100 })).sort((a, b) => b.value - a.value);
    out.names.forEach(n => { const l = level(n.pct, LIMITS.name); if (l) out.warnings.push({ level: l, kind: 'name', text: `${n.label} is ${n.pct.toFixed(0)}% of your portfolio` }); });
    if (stockTotal > 0 && out.sectors.length > 1) out.sectors.forEach(s => { const l = level(s.pct, LIMITS.sector); if (l) out.warnings.push({ level: l, kind: 'sector', text: `${s.name} is ${s.pct.toFixed(0)}% of your stocks` }); });
    out.classes.forEach(k => { const l = level(k.pct, LIMITS.cls); if (l && out.classes.length > 1) out.warnings.push({ level: l, kind: 'class', text: `${lab(k.cls)} is ${k.pct.toFixed(0)}% of everything you hold` }); });
    out.warnings.sort((a, b) => (a.level === b.level ? 0 : a.level === 'high' ? -1 : 1));
    out.level = out.warnings.some(w => w.level === 'high') ? 'high' : (out.warnings.length ? 'warn' : 'ok');
    return out;
  }

  // events: [{ type:'dividend', sym, date(ms, UTC midnight), amount(per share) }]. Sums quantity across every NSE long holding of the symbol.
  function upcomingDividends(holdings, events, now, days) {
    now = now || Date.now(); days = days || 90;
    const from = now - DAY, to = now + days * DAY;
    const qty = {}, who = {};
    (holdings || []).forEach(h => {
      if (!h || h.type !== 'stock' || h.position === 'short' || (h.exchange && h.exchange !== 'NSE')) return;
      const k = String(h.symbol || '').toUpperCase(); if (!k) return;
      qty[k] = (qty[k] || 0) + (+h.qty || 0); (who[k] = who[k] || {})[h.memberId] = 1;
    });
    const seen = {}, items = [];
    (events || []).forEach(e => {
      if (!e || e.type !== 'dividend' || !(e.date >= from && e.date <= to)) return;
      const k = String(e.sym || '').toUpperCase(); if (!(qty[k] > 0)) return;
      const id = k + '|' + e.date + '|' + e.amount; if (seen[id]) return; seen[id] = 1;
      items.push({ sym: k, date: e.date, perShare: fin(e.amount) ? e.amount : NaN, qty: qty[k], amount: fin(e.amount) ? e.amount * qty[k] : NaN, memberIds: Object.keys(who[k]), text: e.text || e.title || '' });
    });
    items.sort((a, b) => a.date - b.date);
    const total = items.reduce((s, i) => s + (fin(i.amount) ? i.amount : 0), 0);
    return { items: items, total: total, days: days };
  }
  const api = { concentration: concentration, upcomingDividends: upcomingDividends, LIMITS: LIMITS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Health = api;
}))(typeof window !== 'undefined' ? window : globalThis);
