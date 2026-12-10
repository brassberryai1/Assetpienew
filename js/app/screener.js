/* MarketView 6.30 · Screener
 *
 * Rajiv's two screener.in formulas (14 conditions and 19 conditions) plus one of ours, run over HIS OWN holdings.
 *
 * Where the numbers come from: the Upstox Company Fundamentals suite, which is free with the same Analytics Token he
 * already entered (read-only, no static IP). Nothing is scraped: screener.in, Trendlyne and Moneycontrol are not
 * touched, and no paid feed is used.
 *
 * The rule that shapes this file: a condition is a tick only when it was really checked. Three states, and the third
 * one is the point -
 *   pass / fail  the check ran, from Upstox fundamentals and our own price history
 *   approx       the check ran, but with OUR arithmetic (market cap, debt/equity), so it is never shown as screener's
 *                own number
 *   na           the check could NOT be made from a source we are allowed to use. It shows as a dash, it never counts
 *                as a pass, and it is never hidden. 5-year average ROCE, interest coverage, pledged percentage and the
 *                Piotroski score are the four.
 */
'use strict';

var SCR_STATE = { preset: 'a', running: false, rows: [], at: 0, err: '', open: {}, done: 0, total: 0, note: '' };

// ---------------- the conditions, written once ----------------
// kind: 'solid' | 'approx' | 'na'.  val(ctx) returns a number, or null when it could not be worked out.
var SCR_CONDS = {
  mcap: {
    kind: 'approx', en: 'Market cap above 500 Cr', hi: 'बाज़ार पूँजी 500 करोड़ से ऊपर',
    note_en: 'our figure: price x shares (net profit / EPS), not screener.in\'s', note_hi: 'हमारा आँकड़ा: भाव × शेयर (शुद्ध लाभ ÷ EPS), स्क्रीनर.इन का नहीं',
    val: function (c) { var np = scrLast(c.np), eps = scrLast(c.eps); if (!(np > 0) || !(eps > 0) || !(c.price > 0)) return null; return c.price * (np / eps); },
    test: function (v) { return v > 500; }, unit: 'Cr'
  },
  sales5: { kind: 'solid', en: 'Sales growth 5 years above 12%', hi: '5 साल की बिक्री वृद्धि 12% से ऊपर', val: function (c) { return scrGrowth(c.rev, 5); }, test: function (v) { return v > 12; }, unit: '%' },
  profit5: { kind: 'solid', en: 'Profit growth 5 years above 15%', hi: '5 साल का लाभ वृद्धि 15% से ऊपर', val: function (c) { return scrGrowth(c.np, 5); }, test: function (v) { return v > 15; }, unit: '%' },
  sales3: { kind: 'solid', en: 'Sales growth 3 years above 12%', hi: '3 साल की बिक्री वृद्धि 12% से ऊपर', val: function (c) { return scrGrowth(c.rev, 3); }, test: function (v) { return v > 12; }, unit: '%' },
  profit3: { kind: 'solid', en: 'Profit growth 3 years above 15%', hi: '3 साल का लाभ वृद्धि 15% से ऊपर', val: function (c) { return scrGrowth(c.np, 3); }, test: function (v) { return v > 15; }, unit: '%' },
  qsales: { kind: 'solid', en: 'Quarterly sales up 10% from a year ago', hi: 'तिमाही बिक्री पिछले साल से 10% ऊपर', val: function (c) { return scrYoy(c.qrev); }, test: function (v) { return v > 10; }, unit: '%' },
  qprofit: { kind: 'solid', en: 'Quarterly profit up 12% from a year ago', hi: 'तिमाही लाभ पिछले साल से 12% ऊपर', val: function (c) { return scrYoy(c.qnp); }, test: function (v) { return v > 12; }, unit: '%' },
  opm: { kind: 'solid', en: 'Operating margin above 12%', hi: 'परिचालन मार्जिन 12% से ऊपर', val: function (c) { return scrMargin(c, 0); }, test: function (v) { return v > 12; }, unit: '%' },
  opm5: { kind: 'solid', en: 'Margin at least its own 5-year average', hi: 'मार्जिन अपने 5 साल के औसत से कम नहीं', val: function (c) { var now = scrMargin(c, 0), avg = scrMarginAvg(c); return (now === null || avg === null) ? null : now - avg; }, test: function (v) { return v >= 0; }, unit: 'pp' },
  roce5: { kind: 'na', en: 'Average ROCE 5 years above 15%', hi: '5 साल का औसत ROCE 15% से ऊपर', why_en: 'Upstox publishes only the current ROCE, and its statements have no interest or depreciation lines, so a 5-year average cannot be worked out', why_hi: 'Upstox सिर्फ़ मौजूदा ROCE देता है, और उसके ब्यौरों में ब्याज या मूल्यह्रास की पंक्ति नहीं है, इसलिए 5 साल का औसत नहीं निकल सकता' },
  roce: { kind: 'solid', en: 'ROCE above 15%', hi: 'ROCE 15% से ऊपर', val: function (c) { return c.r.ROCE; }, test: function (v) { return v > 15; }, unit: '%' },
  roe: { kind: 'solid', en: 'ROE above 15%', hi: 'ROE 15% से ऊपर', val: function (c) { return c.r.ROE; }, test: function (v) { return v > 15; }, unit: '%' },
  de: {
    kind: 'approx', en: 'Debt to equity below 0.5', hi: 'कर्ज़-से-इक्विटी 0.5 से नीचे',
    note_en: 'our figure: all liabilities / equity, which includes payables, so it reads higher than screener.in\'s borrowings-only number',
    note_hi: 'हमारा आँकड़ा: सारी देनदारियाँ ÷ इक्विटी, जिसमें देय रकम भी है, इसलिए स्क्रीनर.इन के सिर्फ़ कर्ज़ वाले आँकड़े से ऊँचा दिखता है',
    val: function (c) { if (!(c.assets > 0) || !(c.liab >= 0)) return null; var eq = c.assets - c.liab; return eq > 0 ? c.liab / eq : null; },
    test: function (v) { return v < 0.5; }, unit: 'x'
  },
  intcov: { kind: 'na', en: 'Interest cover above 5x', hi: 'ब्याज कवर 5 गुना से ऊपर', why_en: 'interest expense is not in the Upstox statements', why_hi: 'Upstox के ब्यौरों में ब्याज खर्च नहीं है' },
  cfo_np: { kind: 'solid', en: 'Cash from operations at least 0.8x net profit', hi: 'परिचालन से नकदी शुद्ध लाभ की कम से कम 0.8 गुना', val: function (c) { var cf = scrLast(c.cfo), np = scrLast(c.np); return (cf === null || !(np > 0)) ? null : cf / np; }, test: function (v) { return v > 0.8; }, unit: 'x' },
  cfo_pos: { kind: 'solid', en: 'Cash from operations positive last year', hi: 'पिछले साल परिचालन से नकदी धनात्मक', val: function (c) { return scrLast(c.cfo); }, test: function (v) { return v > 0; }, unit: 'Cr' },
  cfo_prev: { kind: 'solid', en: 'Cash from operations positive the year before', hi: 'उससे पिछले साल भी परिचालन से नकदी धनात्मक', val: function (c) { return scrPrev(c.cfo); }, test: function (v) { return v > 0; }, unit: 'Cr' },
  promoter: { kind: 'solid', en: 'Promoter holding above 40%', hi: 'प्रमोटर की हिस्सेदारी 40% से ऊपर', val: function (c) { return c.h.promoters; }, test: function (v) { return v > 40; }, unit: '%' },
  prom_fii_dii: { kind: 'solid', en: 'Promoter + FII + DII above 60%', hi: 'प्रमोटर + FII + DII 60% से ऊपर', val: function (c) { var p = c.h.promoters, f = c.h.fii, d = c.h.dii; return (p === null || f === null || d === null) ? null : p + f + d; }, test: function (v) { return v > 60; }, unit: '%' },
  pledged: { kind: 'na', en: 'Pledged shares below 5%', hi: 'गिरवी रखे शेयर 5% से कम', why_en: 'Upstox share holdings has no pledged field; it exists only in the exchange shareholding filings, which we do not read', why_hi: 'Upstox की शेयरधारिता में गिरवी का कोई खाना नहीं है; वह सिर्फ़ एक्सचेंज की फ़ाइलों में है, जिन्हें हम नहीं पढ़ते' },
  piotroski: { kind: 'na', en: 'Piotroski score 6 or more', hi: 'पियोट्रोस्की स्कोर 6 या ज़्यादा', why_en: 'it needs gross profit, long-term debt and share count across two years, which these statements do not all carry', why_hi: 'इसके लिए दो साल का सकल लाभ, दीर्घकालीन कर्ज़ और शेयर संख्या चाहिए, जो इन ब्यौरों में पूरी नहीं है' },
  pe_hist: {
    kind: 'solid', en: 'P/E at or below its own 5-year average P/E', hi: 'P/E अपने 5 साल के औसत P/E से ज़्यादा नहीं',
    note_en: 'our P/E series: yearly EPS from Upstox against the year-end price, not screener.in\'s series', note_hi: 'हमारी P/E श्रृंखला: Upstox का सालाना EPS और साल के आख़िर का भाव, स्क्रीनर.इन की श्रृंखला नहीं',
    val: function (c) { var pe = c.r['P/E'], avg = scrPeAvg(c); return (pe === null || avg === null) ? null : pe - avg; }, test: function (v) { return v <= 0; }, unit: 'pp'
  },
  peg: { kind: 'solid', en: 'PEG below 1.5', hi: 'PEG 1.5 से नीचे', val: function (c) { var pe = c.r['P/E'], g = scrGrowth(c.np, 3); return (pe === null || g === null || !(g > 0)) ? null : pe / g; }, test: function (v) { return v < 1.5; }, unit: 'x' },
  pe_or_peg: { kind: 'solid', en: 'P/E at or below its 5-year average, or PEG below 1.5', hi: 'P/E 5 साल के औसत से कम, या PEG 1.5 से नीचे', val: function (c) { var pe = c.r['P/E'], avg = scrPeAvg(c), g = scrGrowth(c.np, 3); if (pe === null) return null; if (avg !== null && pe <= avg) return 1; if (g !== null && g > 0 && pe / g < 1.5) return 1; return 0; }, test: function (v) { return v === 1; }, unit: '' },
  dma200: { kind: 'solid', en: 'Price above the 200-day average', hi: 'भाव 200 दिन के औसत से ऊपर', val: function (c) { return (c.price > 0 && c.ma200 > 0) ? c.price - c.ma200 : null; }, test: function (v) { return v > 0; }, unit: '₹' },
  dma50: { kind: 'solid', en: 'Price above the 50-day average', hi: 'भाव 50 दिन के औसत से ऊपर', val: function (c) { return (c.price > 0 && c.ma50 > 0) ? c.price - c.ma50 : null; }, test: function (v) { return v > 0; }, unit: '₹' },
  // ---- ours, in the third preset ----
  neverfell_sales3: { kind: 'solid', en: 'Sales never fell in the last 3 years', hi: 'पिछले 3 साल बिक्री कभी नहीं गिरी', val: function (c) { return scrNeverFell(c.rev, 3); }, test: function (v) { return v === 1; }, unit: '' },
  neverfell_profit3: { kind: 'solid', en: 'Profit never fell in the last 3 years', hi: 'पिछले 3 साल लाभ कभी नहीं गिरा', val: function (c) { return scrNeverFell(c.np, 3); }, test: function (v) { return v === 1; }, unit: '' },
  roce_sector: { kind: 'solid', en: 'ROCE at or above its sector', hi: 'ROCE अपने सेक्टर से कम नहीं', val: function (c) { var v = c.r.ROCE, s = c.rSector.ROCE; return (v === null || s === null) ? null : v - s; }, test: function (v) { return v >= 0; }, unit: 'pp' }
};

// ---------------- his two lists, exactly as he sent them, plus ours ----------------
var SCR_PRESETS = [
  { id: 'a', en: 'Quality + Growth (14)', hi: 'गुणवत्ता + वृद्धि (14)', mode: 'filter', ids: ['mcap', 'sales5', 'profit5', 'roce5', 'roce', 'roe', 'de', 'cfo_np', 'promoter', 'pledged', 'piotroski', 'pe_hist', 'dma200', 'dma50'] },
  { id: 'b', en: 'Stricter (19)', hi: 'सख़्त (19)', mode: 'filter', ids: ['mcap', 'sales3', 'profit3', 'qsales', 'qprofit', 'opm', 'opm5', 'roce5', 'roce', 'roe', 'de', 'intcov', 'cfo_pos', 'cfo_prev', 'prom_fii_dii', 'pledged', 'piotroski', 'pe_or_peg', 'dma200'] },
  { id: 'c', en: 'MarketView pick', hi: 'मार्केटव्यू चुनाव', mode: 'rank', ids: ['roce', 'roe', 'de', 'cfo_np', 'promoter', 'sales3', 'profit3', 'neverfell_sales3', 'neverfell_profit3', 'roce_sector'] }
];

// ---------------- small maths, shared ----------------
function scrNum(v) { var n = (v === null || v === undefined || v === '') ? NaN : parseFloat(String(v).replace(/[%,]/g, '')); return isFinite(n) ? n : null; }
function scrPeriodMs(p) {
  var m = /^([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec(String(p || '').trim());
  if (!m) return null;
  var i = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[1].toLowerCase());
  return i < 0 ? null : Date.UTC(+m[2], i, 1);
}
// oldest -> newest, so [length-1] is the latest reported period
function scrSeries(arr) {
  if (!arr || !arr.length) return [];
  var out = arr.map(function (x) { return { t: scrPeriodMs(x.period), v: scrNum(x.value) }; }).filter(function (x) { return x.t !== null && x.v !== null; });
  out.sort(function (a, b) { return a.t - b.t; });
  return out;
}
function scrLast(s) { return (s && s.length) ? s[s.length - 1].v : null; }
function scrPrev(s) { return (s && s.length > 1) ? s[s.length - 2].v : null; }
function scrGrowth(s, years) {
  if (!s || s.length < years + 1) return null;
  var now = s[s.length - 1].v, then = s[s.length - 1 - years].v;
  if (!(then > 0) || !(now > 0)) return null;
  return (Math.pow(now / then, 1 / years) - 1) * 100;
}
function scrYoy(s) {
  if (!s || s.length < 5) return null;
  var now = s[s.length - 1], then = null;
  for (var i = s.length - 5; i >= 0 && i >= s.length - 5; i--) if (s[i] && Math.abs(s[i].t - now.t - 365 * 86400000) < 60 * 86400000) then = s[i].v;
  if (then === null) then = s[s.length - 5].v;   // four quarters back
  if (!(then > 0) || !(now.v > 0)) return null;
  return (now.v / then - 1) * 100;
}
function scrMargin(c, back) {
  var r = c.rev, o = c.op;
  if (!r || !o || !r.length || !o.length) return null;
  var i = r.length - 1 - (back || 0);
  if (i < 0) return null;
  var rev = r[i].v, opv = o[Math.min(o.length - 1, i)] && o[Math.min(o.length - 1, i)].v;
  if (!(rev > 0) || opv === null || opv === undefined) return null;
  return opv / rev * 100;
}
function scrMarginAvg(c) {
  var vals = [], i;
  for (i = 0; i < 5; i++) { var m = scrMargin(c, i); if (m !== null) vals.push(m); }
  if (vals.length < 3) return null;
  return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
}
function scrNeverFell(s, years) {
  if (!s || s.length < years + 1) return null;
  for (var i = s.length - years; i < s.length; i++) if (!(s[i].v >= s[i - 1].v)) return 0;
  return 1;
}
// our own 5-year average P/E: the yearly EPS we have, against the price near that year's end
function scrPeAvg(c) {
  if (!c.eps || c.eps.length < 3 || !c.px || c.px.length < 60) return null;
  var pes = [];
  c.eps.forEach(function (e) {
    if (!(e.v > 0)) return;
    var px = scrPriceNear(c.px, e.t + 365 * 86400000);
    if (px > 0) pes.push(px / e.v);
  });
  if (pes.length < 3) return null;
  return pes.reduce(function (a, b) { return a + b; }, 0) / pes.length;
}
function scrPriceNear(px, ms) {
  var best = null, bestD = Infinity;
  for (var i = 0; i < px.length; i++) { var d = Math.abs(px[i][0] - ms); if (d < bestD) { bestD = d; best = px[i][1]; } }
  return bestD < 90 * 86400000 ? best : null;
}
function scrMa(px, days) {
  if (!px || px.length < days) return null;
  var sum = 0;
  for (var i = px.length - days; i < px.length; i++) sum += px[i][1];
  return sum / days;
}

// ---------------- evaluate one condition for one company ----------------
function scrEval(id, c) {
  var d = SCR_CONDS[id];
  if (!d) return { id: id, state: 'na', kind: 'na', value: null, why_en: 'unknown condition', why_hi: 'अज्ञात शर्त' };
  if (d.kind === 'na') return { id: id, state: 'na', kind: 'na', value: null, why_en: d.why_en, why_hi: d.why_hi };
  var v = null;
  try { v = d.val(c); } catch (e) { v = null; }
  if (v === null || v === undefined || !isFinite(v)) {
    // a hole in THIS company's data, not a condition no free source can answer: marked missing so it can never be
    // counted as a pass, and a company with a hole is not shown as passing
    return { id: id, state: 'na', kind: d.kind, missing: true, value: null, why_en: 'the data for this check did not arrive for this company', why_hi: 'इस कंपनी के लिए इस जाँच का आँकड़ा नहीं आया' };
  }
  var ok = false;
  try { ok = !!d.test(v); } catch (e) { ok = false; }
  return { id: id, state: ok ? 'pass' : 'fail', kind: d.kind, value: v, approx: d.kind === 'approx', note_en: d.note_en, note_hi: d.note_hi, unit: d.unit };
}

// how many of the 33 checks in his two lists can actually run
function scrCoverage() {
  var seen = {}, total = 0, solid = 0, approx = 0, na = 0;
  SCR_PRESETS[0].ids.concat(SCR_PRESETS[1].ids).forEach(function (id) {
    total++;
    var k = (SCR_CONDS[id] || {}).kind;
    if (k === 'approx') approx++; else if (k === 'na') na++; else solid++;
  });
  return { total: total, solid: solid, approx: approx, na: na, seen: seen };
}
function scrPresetCoverage(p) {
  var solid = 0, approx = 0, na = 0;
  p.ids.forEach(function (id) { var k = (SCR_CONDS[id] || {}).kind; if (k === 'approx') approx++; else if (k === 'na') na++; else solid++; });
  return { total: p.ids.length, solid: solid, approx: approx, na: na };
}
// a row passes only when every checkable condition passed, and it says how many could not be checked
function scrRowResult(row, ids) {
  var pass = 0, fail = 0, na = 0, approx = 0, missing = 0, score = 0;
  row.checks = ids.map(function (id) {
    var r = scrEval(id, row.ctx);
    if (r.state === 'na') { na++; if (r.missing) missing++; } else if (r.state === 'pass') pass++; else fail++;
    if (r.approx && r.state !== 'na') approx++;
    return r;
  });
  row.pass = pass; row.fail = fail; row.na = na; row.approx = approx; row.missing = missing;
  row.checked = pass + fail;
  // 6.30: a condition no free source can answer (pledged, Piotroski, 5Y average ROCE, interest cover) is a dash on
  // every company and does not block a pass. A condition that could not be checked for THIS company does block it:
  // a company must never pass because its data quietly failed to arrive.
  row.qualified = (fail === 0 && pass > 0 && missing === 0);
  score = (row.ctx.r.ROCE || 0) + (scrGrowth(row.ctx.rev, 3) || 0) + (scrGrowth(row.ctx.np, 3) || 0);
  row.score = score;
  return row;
}

// ---------------- reading the Upstox payloads ----------------
function scrCtxFrom(raw) {
  var inc = raw.inc || {}, incq = raw.incq || {}, cf = raw.cf || {}, rat = raw.rat || [], hold = raw.hold || [], bs = raw.bs || {};
  var pick = function (list, cat) {
    var row = (list || []).filter(function (x) { return String(x.category || '').toLowerCase() === cat; })[0];
    return scrSeries(row && row.history);
  };
  var r = {}, rSector = {};
  (rat || []).forEach(function (x) {
    var n = String(x.name || '').toUpperCase();
    var cv = scrNum(x.company_value), sv = scrNum(x.sector_value);
    if (n === 'P/E') { r['P/E'] = cv; rSector['P/E'] = sv; }
    else if (n === 'P/B') { r['P/B'] = cv; rSector['P/B'] = sv; }
    else if (n === 'ROA') { r.ROA = cv; rSector.ROA = sv; }
    else if (n === 'ROE') { r.ROE = cv; rSector.ROE = sv; }
    else if (n === 'ROCE') { r.ROCE = cv; rSector.ROCE = sv; }
    else if (n === 'EV/EBITDA') { r['EV/EBITDA'] = cv; rSector['EV/EBITDA'] = sv; }
  });
  var h = { promoters: null, fii: null, dii: null, public: null };
  (hold || []).forEach(function (x) {
    var cat = String(x.category || '').toLowerCase(), last = scrLast(scrSeries(x.history));
    if (cat === 'promoters') h.promoters = last;
    else if (cat === 'fii') h.fii = last;
    else if (cat === 'dii') h.dii = last;
    else if (cat === 'public') h.public = last;
  });
  var bsh = (bs.history || []).slice().sort(function (a, b) { return (scrPeriodMs(a.period) || 0) - (scrPeriodMs(b.period) || 0); });
  var lastBs = bsh[bsh.length - 1] || {};
  // EPS - Basic from the full statement, yearly
  var epsRow = ((inc.full_statement) || []).filter(function (x) { return /^EPS\s*-\s*Basic/i.test(String(x.particular || '')); })[0];
  return {
    rev: pick(inc.income_statement, 'revenue'), op: pick(inc.income_statement, 'operating_profit'), np: pick(inc.income_statement, 'net_profit'),
    qrev: pick(incq.income_statement, 'revenue'), qnp: pick(incq.income_statement, 'net_profit'),
    cfo: pick(cf.cash_flow, 'operating'),
    eps: scrSeries(epsRow && epsRow.history),
    r: r, rSector: rSector, h: h,
    assets: scrNum(lastBs.total_asset), liab: scrNum(lastBs.total_liability),
    price: 0, ma50: null, ma200: null, px: []
  };
}

// ---------------- run ----------------
function scrHoldings() {
  var seen = {}, out = [];
  S.holdings.forEach(function (h) {
    if (h.type !== 'stock' || !h.symbol) return;
    var isin = String(h.isin || '').toUpperCase();
    if (!isin || seen[isin]) return;
    seen[isin] = 1;
    out.push({ isin: isin, symbol: C.cleanSymbol ? C.cleanSymbol(h.symbol) : h.symbol, name: h.name || h.symbol, exchange: h.exchange || 'NSE' });
  });
  return out;
}
function scrRun() {
  if (SCR_STATE.running) return;
  var list = scrHoldings();
  var P = SCR_PRESETS.filter(function (p) { return p.id === SCR_STATE.preset; })[0] || SCR_PRESETS[0];
  SCR_STATE.err = ''; SCR_STATE.note = ''; SCR_STATE.rows = []; SCR_STATE.open = {};
  if (!list.length) { SCR_STATE.err = bi('No share in your holdings carries an ISIN, so there is nothing to screen.', 'आपकी होल्डिंग्स में किसी शेयर के पास ISIN नहीं है, इसलिए स्क्रीन करने को कुछ नहीं है।'); renderScreener(); return; }
  if (!window.Upstox || !window.Upstox.hasToken()) { SCR_STATE.err = bi('The Upstox token is locked or not saved, so the fundamentals cannot be read. Open API keys and unlock it first.', 'Upstox टोकन लॉक है या सहेजा नहीं गया, इसलिए बुनियादी आँकड़े नहीं पढ़े जा सकते। पहले API keys खोलकर टोकन अनलॉक करें।'); renderScreener(); return; }
  SCR_STATE.running = true; SCR_STATE.done = 0; SCR_STATE.total = list.length; SCR_STATE.at = Date.now();
  renderScreener();
  var out = [];
  var step = function (i) {
    if (i >= list.length) {
      out.forEach(function (row) { scrRowResult(row, P.ids); });
      SCR_STATE.rows = out; SCR_STATE.running = false; SCR_STATE.at = Date.now();
      if (P.mode === 'rank') out.sort(function (a, b) { return (b.qualified - a.qualified) || (b.score - a.score); });
      renderScreener();
      return;
    }
    var one = list[i];
    scrFetchOne(one).then(function (row) {
      out.push(row);
    }, function (e) {
      out.push({ symbol: one.symbol, name: one.name, isin: one.isin, failed: true, reason: scrErrText(e), ctx: scrEmptyCtx() });
    }).then(function () {
      SCR_STATE.done = i + 1; SCR_STATE.rows = out.slice(); renderScreener();
      setTimeout(function () { step(i + 1); }, 220);   // be gentle with the API: one company at a time
    });
  };
  step(0);
}
function scrEmptyCtx() { return scrCtxFrom({}); }
function scrErrText(e) {
  var k = e && e.kind;
  if (k === 'token') return bi('Upstox did not accept the token', 'Upstox ने टोकन स्वीकार नहीं किया');
  if (k === 'rate') return bi('Upstox rate limit reached', 'Upstox की सीमा पूरी हो गई');
  if (k === 'empty') return bi('Upstox has no fundamentals for this ISIN', 'इस ISIN के लिए Upstox के पास बुनियादी आँकड़े नहीं हैं');
  return bi('the fundamentals could not be read', 'बुनियादी आँकड़े नहीं पढ़े जा सके');
}
function scrFetchOne(one) {
  var U = window.Upstox;
  var get = function (what) { return U.fundamentals(one.isin, what); };
  return Promise.all([
    get('income-statement'), get('income-statement-q'), get('cash-flow'), get('key-ratios'), get('share-holdings'), get('balance-sheet')
  ]).then(function (a) {
    var ctx = scrCtxFrom({ inc: a[0], incq: a[1], cf: a[2], rat: a[3], hold: a[4], bs: a[5] });
    var sym = C.yahooSymbol(one.symbol, one.exchange);
    var quote = (CACHE.quotes || {})[sym];
    if (quote && isFinite(quote.price)) ctx.price = +quote.price;
    return scrLoadPrices(sym).then(function (px) {
      if (px && px.length) {
        ctx.px = px;
        if (!(ctx.price > 0)) ctx.price = px[px.length - 1][1];
        ctx.ma50 = scrMa(px, 50); ctx.ma200 = scrMa(px, 200);
      }
      return { symbol: one.symbol, name: one.name, isin: one.isin, ctx: ctx };
    });
  });
}
function scrLoadPrices(sym) {
  if (!sym || !window.DP || !DP.yahoo) return Promise.resolve([]);
  return DP.yahoo('/v8/finance/chart/' + encodeURIComponent(sym) + '?range=2y&interval=1d').then(function (t) {
    var q = C.parseYahooChart(t);
    return (q && q.series) || [];
  }, function () { return []; });
}

// ---------------- the screen ----------------
function scrFmt(v, unit) {
  if (v === null || v === undefined || !isFinite(v)) return '—';
  var n = Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1);
  if (unit === '%' || unit === 'pp') return n + '%';
  if (unit === 'x') return n + 'x';
  if (unit === 'Cr') return '₹' + C.fmtNum(v, 0) + ' Cr';
  if (unit === '₹') return '₹' + C.fmtNum(v, 2);
  return n;
}
function scrStateIcon(state) { return state === 'pass' ? '✓' : (state === 'fail' ? '✗' : '—'); }
function scrCoverageLine() {
  var c = scrCoverage();
  return bi(c.solid + ' of ' + c.total + ' checks ran · ' + c.approx + ' approximate · ' + c.na + ' not available',
    c.solid + ' में से ' + c.total + ' जाँच चलीं · ' + c.approx + ' अनुमानित · ' + c.na + ' उपलब्ध नहीं');
}
function renderScreener(main) {
  main = main || document.getElementById('main');
  if (!main) return;
  var P = SCR_PRESETS.filter(function (p) { return p.id === SCR_STATE.preset; })[0] || SCR_PRESETS[0];
  var pc = scrPresetCoverage(P);
  var x = '';
  x += '<div class="card scr-head">';
  x += '<div class="row between"><div><b>' + bi('Screener', 'स्क्रीनर') + '</b><div class="hint">' + bi('Runs your two screener.in formulas and one of ours on your own holdings, from the free Upstox fundamentals data.', 'आपकी दोनों स्क्रीनर.इन कसौटियाँ और हमारी एक, आपकी अपनी होल्डिंग्स पर, Upstox के मुफ़्त बुनियादी आँकड़ों से।') + '</div></div></div>';
  x += '<div class="row wrap gap mt scr-presets">' + SCR_PRESETS.map(function (p) {
    return '<button type="button" class="chip scr-preset' + (p.id === SCR_STATE.preset ? ' on' : '') + '" data-scrpreset="' + p.id + '" aria-pressed="' + (p.id === SCR_STATE.preset) + '">' + esc(bi(p.en, p.hi)) + '</button>';
  }).join('') + '</div>';
  x += '<div class="row between mt"><button type="button" class="btn" id="scrRun"' + (SCR_STATE.running ? ' disabled' : '') + '>' + (SCR_STATE.running ? bi('Checking…', 'जाँच चल रही है…') : bi('Run', 'चलाएँ')) + '</button>';
  x += '<span class="small muted">' + (SCR_STATE.running ? bi(SCR_STATE.done + ' of ' + SCR_STATE.total + ' companies', SCR_STATE.done + ' में से ' + SCR_STATE.total + ' कंपनियाँ') : (SCR_STATE.at ? bi('Checked ' + scrWhen(SCR_STATE.at), scrWhenHi(SCR_STATE.at) + ' को जाँचा') : bi('Not run yet', 'अभी नहीं चला'))) + '</span></div>';
  x += '</div>';

  // the honest line, always visible: what this screen can and cannot check
  x += '<div class="card scr-cov"><div class="small"><b>' + esc(scrCoverageLine()) + '</b></div>';
  x += '<div class="hint">' + bi('A dash means the check could not be made. It is never counted as a pass and never hidden. This preset asks ' + P.ids.length + ' conditions: ' + pc.solid + ' checked, ' + pc.approx + ' approximate, ' + pc.na + ' not available.',
    'डैश का मतलब है कि जाँच नहीं हो सकी। उसे कभी पास नहीं गिना जाता और कभी छिपाया नहीं जाता। यह कसौटी ' + P.ids.length + ' शर्तें पूछती है: ' + pc.solid + ' जाँची जाती हैं, ' + pc.approx + ' अनुमानित, ' + pc.na + ' उपलब्ध नहीं।') + '</div>';
  x += '<div class="hint">' + bi('Data: Upstox company fundamentals (income statement, cash flow, key ratios, shareholding) and the app\'s own price history. Not investment advice.', 'आँकड़े: Upstox की कंपनी बुनियादी जानकारी (लाभ-हानि, नकदी प्रवाह, मुख्य अनुपात, शेयरधारिता) और ऐप का अपना भाव इतिहास। यह निवेश की सलाह नहीं है।') + '</div></div>';

  if (SCR_STATE.err) x += '<div class="card warn-t" role="alert">' + esc(SCR_STATE.err) + '</div>';

  if (SCR_STATE.rows.length) {
    var rows = SCR_STATE.rows.slice();
    var qualified = rows.filter(function (r) { return r.qualified; });
    var rest = rows.filter(function (r) { return !r.qualified; });
    if (P.mode === 'rank') { rows.sort(function (a, b) { return (b.qualified - a.qualified) || (b.score - a.score); }); qualified = rows.filter(function (r) { return r.qualified; }); rest = rows.filter(function (r) { return !r.qualified; }); }
    x += '<div class="card"><b>' + bi('Passes ' + P.en, P.hi + ' में पास') + '</b> <span class="small muted">' + esc(bi(qualified.length + ' of ' + rows.length + ' companies', rows.length + ' में से ' + qualified.length + ' कंपनियाँ')) + '</span>';
    x += qualified.length ? qualified.map(function (r, i) { return scrRowHtml(r, i, P); }).join('') : '<div class="hint mt">' + bi('None of your holdings clears every check in this preset. That is a result, not an error.', 'इस कसौटी की हर जाँच आपकी कोई होल्डिंग नहीं पार करती। यह भी नतीजा है, गड़बड़ नहीं।') + '</div>';
    x += '</div>';
    if (rest.length) {
      x += '<div class="card"><b>' + bi('Did not clear it', 'पास नहीं हुईं') + '</b> <span class="small muted">' + esc(bi(rest.length + ' companies', rest.length + ' कंपनियाँ')) + '</span>';
      x += rest.map(function (r, i) { return scrRowHtml(r, qualified.length + i, P); }).join('');
      x += '</div>';
    }
  }
  main.innerHTML = x;
  var runBtn = document.getElementById('scrRun');
  if (runBtn) runBtn.onclick = function () { scrRun(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-scrpreset]'), function (b) {
    b.onclick = function () { SCR_STATE.preset = b.getAttribute('data-scrpreset'); SCR_STATE.open = {}; renderScreener(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-scrrow]'), function (b) {
    b.onclick = function () { var i = b.getAttribute('data-scrrow'); SCR_STATE.open[i] = !SCR_STATE.open[i]; renderScreener(); };
  });
}
function scrWhen(ms) { return new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'; }
function scrWhenHi(ms) { return new Date(ms).toLocaleString('hi-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); }
function scrRowHtml(r, i, P) {
  var open = !!SCR_STATE.open[i];
  var head = '<button type="button" class="scr-row" data-scrrow="' + i + '" aria-expanded="' + open + '"><span class="scr-sym">' + esc(r.symbol) + '</span><span class="scr-nm">' + esc(r.name) + '</span>';
  if (r.failed) head += '<span class="scr-badge na">' + esc(bi('not read', 'नहीं पढ़ा')) + '</span>';
  else head += '<span class="scr-badge ' + (r.qualified ? 'pass' : 'fail') + '">' + (r.qualified ? '✓' : '✗') + ' ' + esc(bi(r.pass + '/' + r.checked, r.pass + '/' + r.checked)) + (r.na ? ' · ' + r.na + ' —' : '') + '</span>';
  head += '<span class="scr-chev">' + (open ? '▾' : '▸') + '</span></button>';
  if (!open) return head;
  var body = '<div class="scr-list">';
  if (r.failed) body += '<div class="hint">' + esc(r.reason || '') + '</div>';
  else body += (r.checks || []).map(function (ck) {
    var d = SCR_CONDS[ck.id] || {};
    var icon = ck.state === 'na' ? '—' : (ck.state === 'pass' ? '✓' : '✗');
    var cls = ck.state === 'na' ? 'na' : (ck.state === 'pass' ? 'pass' : 'fail');
    var val = ck.state === 'na' ? '' : ('<b>' + esc(scrFmt(ck.value, ck.unit)) + '</b>');
    var tag = ck.approx ? ' <span class="scr-tag">' + esc(bi('approx', 'अनुमानित')) + '</span>' : '';
    var note = (ck.state !== 'na' && ck.note_en) ? '<div class="scr-note">' + esc(bi(ck.note_en, ck.note_hi || ck.note_en)) + '</div>' : '';
    var why = ck.state === 'na' ? '<div class="scr-note">' + esc(bi(ck.why_en || '', ck.why_hi || ck.why_en || '')) + '</div>' : '';
    return '<div class="scr-item ' + cls + '"><span class="scr-ic">' + icon + '</span><span class="scr-lb">' + esc(bi(d.en || ck.id, d.hi || d.en || ck.id)) + tag + note + why + '</span><span class="scr-vl">' + val + '</span></div>';
  }).join('');
  body += '</div>';
  return head + body;
}
