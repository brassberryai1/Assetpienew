/* node tests/buysell.test.js - 4.01: Buy more / Sell on stocks and funds (average-cost method), FD close early,
 * per-holding trade history (h.txns) and holdings saved before 4.01 (no history). */
'use strict';
var assert = require('assert');
var C = require('../js/core.js');
var fails = 0;
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); } }
function near(a, b) { assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b); }

check('stock buy more: qty adds up and the average cost is quantity-weighted', function () {
  var h = { id: 's1', type: 'stock', symbol: 'TCS', qty: 10, avgPrice: 100 };
  assert.strictEqual(C.buyMore(h, 30, 200, '2026-12-01'), true);
  assert.strictEqual(h.qty, 40); near(h.avgPrice, 175);
  assert.deepStrictEqual(h.txns, [{ t: 'buy', qty: 30, price: 200, date: '2026-12-01' }]);
});
check('MF buy more: units and invested add up, average NAV follows', function () {
  var h = { id: 'm1', type: 'mf', units: 100, invested: 1000 };
  C.buyMore(h, 50, 16, '2026-12-01');
  near(h.units, 150); near(h.invested, 1800); near(C.avgCost(h), 12);
});
check('partial sell: realised P&L = (sell price - average cost) x qty sold; average cost unchanged', function () {
  var h = { id: 's2', type: 'stock', qty: 40, avgPrice: 175 };
  var pnl = C.sellUnits(h, 15, 210, '2026-12-02');
  near(pnl, 525); near(h.realizedPnl, 525); assert.strictEqual(h.qty, 25); near(h.avgPrice, 175);
  assert.ok(!C.soldOut(h) && !C.holdingInactive(h));
  near(C.sellUnits(h, 5, 150, '2026-12-03'), -125); near(h.realizedPnl, 400); // a loss reduces it
  var m = { id: 'm2', type: 'mf', units: 150, invested: 1800 };
  near(C.sellUnits(m, 50, 20, '2026-12-02'), 400); near(m.units, 100); near(m.invested, 1200);
});
check('sell adds to a realised P&L imported from a statement', function () {
  var h = { type: 'stock', qty: 10, avgPrice: 50, realizedPnl: 1000 };
  C.sellUnits(h, 2, 60, '2026-12-02'); near(h.realizedPnl, 1020);
});
check('full sell closes the holding but keeps it (and its history) in the data', function () {
  var S = { members: [{ id: 'a', name: 'Indra' }], holdings: [{ id: 's3', type: 'stock', memberId: 'a', symbol: 'INFY', qty: 8, avgPrice: 100 }] };
  var h = S.holdings[0];
  near(C.sellUnits(h, 8, 125, '2026-12-04'), 200);
  assert.strictEqual(h.qty, 0); assert.strictEqual(h.soldOut, '2026-12-04'); assert.ok(C.soldOut(h) && C.holdingInactive(h));
  assert.strictEqual(S.holdings.length, 1); assert.strictEqual(h.txns.length, 1);
  assert.strictEqual(C.summarize(S, {}, {}).rows.length, 0, 'not in totals');
  assert.strictEqual(C.summarize(S, {}, { includeClosed: true }).rows.length, 1, 'kept in history');
  C.buyMore(h, 2, 90, '2026-12-05'); assert.ok(!C.soldOut(h) && h.soldOut === undefined, 'buying again re-opens it');
});
check('sell refuses more than held, zero / bad values and short positions', function () {
  var h = { type: 'stock', qty: 5, avgPrice: 10 };
  assert.strictEqual(C.sellUnits(h, 6, 10, 'x'), null); assert.strictEqual(C.sellUnits(h, 0, 10, 'x'), null); assert.strictEqual(C.sellUnits(h, 1, 0, 'x'), null);
  assert.strictEqual(C.buyMore({ type: 'stock', qty: 5, avgPrice: 10, position: 'short' }, 1, 10, 'x'), false);
  assert.strictEqual(C.buyMore({ type: 'fd', principal: 1 }, 1, 10, 'x'), false);
  assert.strictEqual(h.qty, 5); assert.strictEqual(h.txns, undefined);
});
check('FD close early: realised gain = amount received - principal, out of net worth', function () {
  var S = { members: [{ id: 'a', name: 'Indra' }], holdings: [{ id: 'f1', type: 'fd', memberId: 'a', bank: 'SBI', principal: 100000, rate: 7, startDate: '2025-01-01', tenureMonths: 36, compounding: 'quarterly' }] };
  var h = S.holdings[0];
  near(C.fdCloseEarly(h, '2026-06-30', 109500), 9500);
  assert.strictEqual(h.closedDate, '2026-06-30'); assert.strictEqual(h.closeAmount, 109500); near(h.realizedPnl, 9500);
  assert.ok(C.fdRedeemed(h)); assert.strictEqual(C.summarize(S, {}, {}).rows.length, 0);
  assert.deepStrictEqual(h.txns, [{ t: 'close', date: '2026-06-30', amount: 109500, pnl: 9500 }]);
  assert.strictEqual(C.fdCloseEarly({ type: 'fd', principal: 1 }, '', 5), null);
});
check('old holdings without history keep working', function () {
  var S = { members: [{ id: 'a', name: 'A' }], holdings: [{ id: 'o1', type: 'stock', memberId: 'a', symbol: 'ITC', qty: 10, avgPrice: 400 }, { id: 'o2', type: 'mf', memberId: 'a', units: 10, invested: 500 }] };
  var t = C.summarize(S, {}, {});
  assert.strictEqual(t.rows.length, 2); near(t.invested, 4500);
  assert.ok(!C.soldOut(S.holdings[0]) && !C.soldOut(S.holdings[1]));
  near(C.avgCost(S.holdings[1]), 50);
  near(C.sellUnits(S.holdings[0], 4, 450, '2026-12-01'), 200);
  assert.strictEqual(S.holdings[0].txns.length, 1);
  // a soldOut flag left on a holding that has quantity again (e.g. re-imported) never hides it
  assert.ok(!C.soldOut({ type: 'stock', qty: 3, soldOut: '2026-01-01' }));
});
console.log(fails ? fails + ' FAILED' : 'all checks passed'); process.exit(fails ? 1 : 0);
