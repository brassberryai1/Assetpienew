var assert = require('assert');
global.window = global;
require('../js/isinmap.js');
var C = require('../js/core.js'), MFC = require('../js/mfcodes.js'), RC = require('../js/recordcheck.js');
var S = { holdings: [
  { id: 'a', type: 'stock', memberId: 'm', symbol: '', isin: 'INE031A01017', qty: 10, avgPrice: 100 },
  { id: 'b', type: 'stock', memberId: 'm', symbol: 'TCS', isin: '', qty: 5, avgPrice: 0 },
  { id: 'c', type: 'stock', memberId: 'm', symbol: 'SGBAUG28V', name: 'SGB 2020-21 SR V', isin: 'IN0020200153', qty: 4, avgPrice: 5000 },
  { id: 'd', type: 'stock', memberId: 'm', symbol: 'INF179K01UT0', name: 'HDFC Flexi Cap Fund Direct Growth', isin: 'INF179K01UT0', qty: 12, avgPrice: 1500 },
  { id: 'e', type: 'mf', memberId: 'm', name: 'Parag Parikh Flexi Cap', units: 3, invested: 0, schemeCode: '' }
] };
var ctx = { C: C, MFC: MFC, isinNse: global.ISIN_NSE, mfByName: function (n) { return /parag/i.test(n) ? { schemeCode: 122639, schemeName: 'Parag Parikh Flexi Cap Fund - Direct Plan - Growth' } : null; } };
var items = RC.scan(S, ctx), kinds = items.map(function (i) { return i.kind + ':' + i.hid; });
assert(kinds.indexOf('sym:a') >= 0, 'symbol from ISIN');
assert(kinds.indexOf('isin:b') >= 0, 'ISIN from symbol');
assert(kinds.indexOf('nocost:b') >= 0, 'no cost flagged');
assert(kinds.indexOf('sgb:c') >= 0, 'SGB saved as share');
assert(kinds.indexOf('mf:d') >= 0, 'MF saved as share');
assert(kinds.indexOf('mfcode:e') >= 0 && kinds.indexOf('nocost:e') >= 0, 'MF code + no invested');
// apply only some
var pick = items.filter(function (i) { return i.kind === 'sym' || i.kind === 'sgb' || i.kind === 'mfcode'; });
var r = RC.apply(S, pick, ctx);
assert.strictEqual(r.done, 3);
assert.strictEqual(S.holdings[0].symbol, 'HUDCO');
assert.strictEqual(S.holdings[1].isin, '', 'unticked fix left alone');
assert(C.isSgb(S.holdings[2]), 'moved to SGB');
assert.strictEqual(S.holdings[3].type, 'stock', 'unticked MF left as stock');
assert.strictEqual(S.holdings[4].schemeCode, '122639');
r = RC.apply(S, RC.scan(S, ctx).filter(function (i) { return i.kind === 'mf'; }), ctx);
assert.strictEqual(S.holdings[3].type, 'mf');
console.log('recordcheck ok');

// 4.09: Angel One short fund codes and a GOI bond saved as shares
(function () {
  const assert = require('assert');
  const R = require('../js/recordcheck.js');
  assert.strictEqual(R.shortMfName('HDFCMIDCAPDGR'), 'HDFC Mid Cap Direct Growth');
  assert.strictEqual(R.shortMfName('PPFASFLEXICAPDGR'), 'Parag Parikh Flexi Cap Direct Growth');
  ['HDFCBANK', 'ICICIBANK', 'SBIN', 'TATAMOTORS', 'HDFCAMC', 'KOTAKBANK', 'HDFCSML250'].forEach(s => assert.strictEqual(R.shortMfName(s), '', s));
  const S = { holdings: [
    { id: 'a', type: 'stock', memberId: 'm', symbol: 'HDFCMIDCAPDGR', name: 'HDFCMIDCAPDGR', qty: 196, avgPrice: 150 },
    { id: 'b', type: 'stock', memberId: 'm', symbol: 'GOI', name: 'GOI', qty: 2, avgPrice: 1000 },
    { id: 'c', type: 'stock', memberId: 'm', symbol: 'HDFCBANK', name: 'HDFC Bank', isin: 'INE040A01034', qty: 1, avgPrice: 900 }
  ] };
  const kinds = R.scan(S, { listed: () => false, C: { debtKind: () => '' } }).map(x => x.kind + ':' + x.hid);
  assert.ok(kinds.includes('mf:a') && kinds.includes('sgb:b') && !kinds.includes('mf:c'), kinds.join());
  const MFC = { toMf: h => ({ id: h.id, type: 'mf', memberId: h.memberId, name: '', units: h.qty, invested: h.qty * h.avgPrice, schemeCode: '' }) };
  let moved = 0; const C = { debtKind: () => '', toDebt: (h, k) => { h.type = k; moved++; return true; } };
  const items = R.scan(S, { listed: () => false, C }).filter(x => x.kind === 'mf' || x.kind === 'sgb');
  R.apply(S, items, { MFC, C, mfByName: n => n.indexOf('Mid Cap') > 0 ? { schemeCode: 118989, schemeName: 'HDFC Mid Cap Fund - Direct Plan - Growth' } : null });
  assert.strictEqual(S.holdings[0].type, 'mf'); assert.strictEqual(S.holdings[0].schemeCode, '118989'); assert.strictEqual(S.holdings[0].name, 'HDFC Mid Cap Direct Growth');
  assert.strictEqual(moved, 1);
  console.log('recordcheck 4.09 ok');
})();

(function () {
  const assert = require('assert'); const R = require('../js/recordcheck.js');
  const S = { holdings: [{ id: 'g', type: 'other', subtype: 'bond', memberId: 'm', symbol: 'GOI', name: 'GOI', qty: 2 }] };
  const it = R.scan(S, {}); assert.strictEqual(it[0].kind, 'sgb');
  let k = ''; R.apply(S, it, { C: { toDebt: (h, x) => { k = x; h.subtype = x; return true; } } }); assert.strictEqual(k, 'sgb');
  console.log('recordcheck 4.10 ok');
})();
