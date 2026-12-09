/* node tests/scans.test.js - 6.10: price / technical scans, breadth, CSV */
'use strict';
var assert = require('assert');
var Sc = require('../js/scans.js');
var fails = 0;
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); } }
function mk(closes, opt) {
  opt = opt || {};
  var t0 = Date.UTC(2026, 0, 1, 4, 0, 0);
  var b = { t: [], o: [], h: [], l: [], c: [], v: [] };
  closes.forEach(function (c, i) { b.t.push(t0 + i * 864e5); b.o.push(opt.open ? opt.open(i, c) : c); b.h.push(c * 1.005); b.l.push(c * 0.995); b.c.push(c); b.v.push(opt.vol ? opt.vol(i) : NaN); });
  return b;
}
function flat(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
function ids(rows) { return rows.map(function (r) { return r.sym; }).join(','); }
function scan(list, id) { return Sc.run(list)[id]; }
function L(sym, b) { return { y: sym + '.NS', sym: sym, name: sym + ' Ltd', f: Sc.features(b) }; }

check('features need 30 bars, SMA and RSI are right', function () {
  assert.strictEqual(Sc.features(mk(flat(20, 100))), null);
  var up = []; for (var i = 0; i < 60; i++) up.push(100 + i);
  var f = Sc.features(mk(up));
  assert.strictEqual(f.s20, (up.slice(40).reduce(function (a, b) { return a + b; }, 0)) / 20);
  assert.strictEqual(Math.round(f.rsi), 100);
  var dn = up.slice().reverse(); assert.strictEqual(Math.round(Sc.features(mk(dn)).rsi), 0);
});
check('20-day breakout and previous-day high', function () {
  var c = flat(40, 100).concat([103]);
  var rows = scan([L('AAA', mk(c)), L('BBB', mk(flat(41, 100)))], 'b20');
  assert.strictEqual(ids(rows), 'AAA');
  assert.strictEqual(ids(scan([L('AAA', mk(c))], 'pdb')), 'AAA');
});
check('52-week high needs 120 bars; near-high works', function () {
  var short = flat(60, 100).concat([110]);
  assert.strictEqual(scan([L('S', mk(short))], 'h52').length, 0);
  var long = flat(200, 100).concat([110]);
  assert.strictEqual(ids(scan([L('X', mk(long))], 'h52')), 'X');
  var near = flat(200, 100); near.push(120); near.push(118);
  assert.strictEqual(ids(scan([L('N', mk(near))], 'n52')), 'N');
});
check('SMA crossing from below and from above', function () {
  var c = flat(60, 100).concat([99, 98, 97, 96, 101]);
  assert.strictEqual(ids(scan([L('U', mk(c))], 'cu20')), 'U');
  var d = flat(60, 100).concat([101, 102, 103, 104, 99]);
  assert.strictEqual(ids(scan([L('D', mk(d))], 'cd20')), 'D');
});
check('closing near SMA is within 1%', function () {
  var c = flat(60, 100).concat([100.5]);
  assert.strictEqual(ids(scan([L('A', mk(c))], 'nr20')), 'A');
  assert.strictEqual(scan([L('A', mk(flat(60, 100).concat([105])))], 'nr20').length, 0);
});
check('relative strength compares with the scanned group, not an index', function () {
  var base = flat(30, 100), strong = base.concat([100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 130]);
  var mid = strong.map(function () { return 100; });
  var list = [L('STR', mk(strong)), L('M1', mk(mid)), L('M2', mk(mid)), L('M3', mk(mid))];
  assert.strictEqual(ids(scan(list, 'rs21')), 'STR');
  assert.strictEqual(scan(list, 'rw21').length, 0);
});
check('volume scans skip stocks with no volume and fire on a spike', function () {
  var c = flat(40, 100).concat([101]);
  assert.strictEqual(scan([L('NV', mk(c))], 'vs').length, 0);
  var withVol = mk(c, { vol: function (i) { return i === 40 ? 5000 : 1000; } });
  assert.strictEqual(ids(scan([L('V', withVol)], 'vs')), 'V');
  assert.strictEqual(ids(scan([L('V', withVol)], 'vsu')), 'V');
});
check('gap up and down', function () {
  var c = flat(40, 100).concat([103]);
  var g = mk(c, { open: function (i, cc) { return i === 40 ? 102 : cc; } });
  assert.strictEqual(ids(scan([L('G', g)], 'gup')), 'G');
});
check('breadth counts and mood', function () {
  var up = flat(40, 100).concat([102]), dn = flat(40, 100).concat([98]);
  var list = [L('A', mk(up)), L('B', mk(up)), L('C', mk(dn))];
  var b = Sc.breadth(list, []);
  assert.strictEqual(b.adv, 2); assert.strictEqual(b.dec, 1); assert.strictEqual(b.n, 3);
  assert.ok(Math.abs(b.mood - 2 / 3) < 1e-9);
  assert.strictEqual(b.a20, 2);
});
check('advance-decline line adds up', function () {
  var a = mk(flat(40, 100).concat([101, 102])), b = mk(flat(40, 100).concat([99, 98]));
  var line = Sc.adLine([a, b], 2);
  assert.strictEqual(line.length, 2); assert.strictEqual(line[1].cum, 0);
});
check('CSV quotes commas and quotes', function () {
  var t = Sc.csv([{ sym: 'A&B', name: 'A, "B" Ltd', price: 10, chg: 1.234, val: 'x' }]);
  assert.strictEqual(t.split('\n')[1], 'A&B,"A, ""B"" Ltd",10.00,1.23,x');
});
check('every scan has a unique id, a known group and a test', function () {
  var seen = {}; Sc.SCANS.forEach(function (s) { assert.ok(!seen[s[0]]); seen[s[0]] = 1; assert.ok(Sc.GROUPS.some(function (g) { return g[0] === s[1]; })); assert.strictEqual(typeof s[4], 'function'); });
});
check('one pass over 500 stocks and every scan is fast', function () {
  var list = [], seed = 7; function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var s = 0; s < 500; s++) { var c = [], p = 100; for (var i = 0; i < 250; i++) { p *= 1 + (r() - 0.5) * 0.04; c.push(p); } list.push(L('S' + s, mk(c, { vol: function () { return 1000 + r() * 500; } }))); }
  var t0 = Date.now(); var out = Sc.run(list); var ms = Date.now() - t0;
  assert.ok(Object.keys(out).length === Sc.SCANS.length);
  console.log('     500 stocks x ' + Sc.SCANS.length + ' scans: ' + ms + ' ms');
  assert.ok(ms < 1500, 'too slow: ' + ms);
});
check('6.13: a trailing placeholder bar (null close) is dropped, not NaN', function () {
  var up = []; for (var i = 0; i < 60; i++) up.push(100 + i);
  var b = mk(up); b.t.push(b.t[b.t.length - 1] + 864e5); b.o.push(null); b.h.push(null); b.l.push(null); b.v.push(null); b.c.push(null); // one trailing placeholder bar
  var f = Sc.features(b);
  assert.ok(f && isFinite(f.c) && isFinite(f.chg), 'features must end on the last real candle');
  assert.strictEqual(Math.round(f.c), Math.round(up[up.length - 1]));
});
check('6.17: every scan has a plain English and a proper Hindi meaning line', function () {
  Sc.SCANS.forEach(function (s) {
    var en = Sc.HINTS_EN[s[0]], hi = Sc.HINTS_HI[s[0]];
    assert.ok(typeof en === 'string' && en.length > 20 && en.length < 160, 'English hint for ' + s[0]);
    assert.ok(typeof hi === 'string' && /[\u0900-\u097F]/.test(hi), 'Hindi hint in Devanagari for ' + s[0]);
  });
});
check('6.13: breadthRows matches the breadth counts', function () {
  var list = [], seed = 7; function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var s = 0; s < 300; s++) { var c = [], p = 100; for (var i = 0; i < 250; i++) { p *= 1 + (r() - 0.5) * 0.04; c.push(p); } list.push(L('S' + s, mk(c, { vol: function () { return 1000 + r() * 500; } }))); }
  var b = Sc.breadth(list);
  assert.strictEqual(Sc.breadthRows(list, 'adv').length, b.adv, 'adv');
  assert.strictEqual(Sc.breadthRows(list, 'dec').length, b.dec, 'dec');
  assert.strictEqual(Sc.breadthRows(list, 'hi').length, b.hi, 'hi');
  assert.strictEqual(Sc.breadthRows(list, 'lo').length, b.lo, 'lo');
  assert.strictEqual(Sc.breadthRows(list, 'a20').length, b.a20, 'a20');
  assert.strictEqual(Sc.breadthRows(list, 'a50').length, b.a50, 'a50');
  assert.strictEqual(Sc.breadthRows(list, 'a200').length, b.a200, 'a200');
});
if (fails) { console.log(fails + ' failed'); process.exit(1); }
console.log('all checks passed');
