/* node tests/holdingsummary.test.js — 4.02: broker "Holdings Summary" PDFs (Angel One and others) list stocks, demat
 * mutual funds, SGBs and FDs in one file. Each section goes to its own class: shares -> Stocks, funds -> Mutual Funds
 * (plan / option kept so the scheme search finds the Direct Growth code), SGB -> SGBs, FD rows -> FDs.
 * Fixture: text as pdf.js gives it (C.pdfItemsToLines) of an Angel One summary, account number removed. */
'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var C = require('../js/core.js');
var MFC = require('../js/mfcodes.js');
var fails = 0;
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); } }
function sum(list) { return Math.round(list.reduce(function (s, d) { return s + (+d.value || 0); }, 0)); }

var text = fs.readFileSync(path.join(__dirname, 'fixtures', 'holdings-summary-angel.txt'), 'utf8');
var drafts = C.parsePlainText(text);
var stocks = drafts.filter(function (d) { return d.type === 'stock' && !C.debtKind(d); });
var mfs = drafts.filter(function (d) { return d.type === 'mf'; });
var sgbs = drafts.filter(function (d) { return d.type === 'stock' && C.debtKind(d) === 'sgb'; });

check('Angel One summary: every share row is a stock, totals match the statement', function () {
  assert.strictEqual(stocks.length, 28); // 21 rows on page 1 + 7 on page 2
  assert.strictEqual(sum(stocks), 786436);
  assert.ok(stocks.some(function (d) { return d.name === 'Azad Engineering' && d.qty === 42; }));
  assert.ok(stocks.some(function (d) { return d.name === 'Harshil Agrotech' && d.qty === 201; }));
  assert.ok(stocks.some(function (d) { return d.name === 'ICICI Prudential' && d.qty === 6; }), 'ICICI Prudential (the share) stays a stock');
});
check('Angel One summary: the Units / NAV table is mutual funds, Direct Growth kept', function () {
  assert.strictEqual(mfs.length, 6);
  assert.strictEqual(sum(mfs), 190881);
  mfs.forEach(function (d) { assert.ok(/Direct Growth/.test(d.name), d.name); });
  assert.ok(mfs.some(function (d) { return /^Parag Parikh Flexi Cap/.test(d.name) && d.qty === 220; }));
  assert.ok(mfs.some(function (d) { return /^HDFC Pharma & Healthcare/.test(d.name) && d.qty === 2137 && d.ltp === 24.3 && d.avgPrice === 0; }));
});
check('Angel One summary: GOI SGB 2031 is one SGB (year not read as the quantity)', function () {
  assert.strictEqual(sgbs.length, 1);
  assert.strictEqual(sgbs[0].name, 'GOI SGB 2031');
  assert.strictEqual(sgbs[0].qty, 1);
  assert.strictEqual(sum(sgbs), 13184);
  assert.strictEqual(drafts.length, 35);
});
check('scheme picker gets the Direct Growth plan from the expanded name', function () {
  var res = [{ schemeCode: '1', schemeName: 'HDFC Mid Cap Fund - Growth Option' }, { schemeCode: '2', schemeName: 'HDFC Mid Cap Fund - Direct Plan - Growth Option' }, { schemeCode: '3', schemeName: 'HDFC Mid Cap Fund - Direct Plan - IDCW Option' }];
  assert.strictEqual(MFC.pickScheme(res, 'HDFC Mid Cap D-Gr').schemeCode, '2');
  assert.strictEqual(MFC.expandName('PPFAS Flexi Cap D-Gr'), 'Parag Parikh Flexi Cap Direct Growth');
});
check('another broker layout: sections by title, FD rows go to FDs', function () {
  var t = [
    'Equity', 'Scrip Name  Quantity  LTP  Market Value', 'RELIANCE  10  1,300.00  13,000', 'TCS  2  3,500.00  7,000',
    'Mutual Funds', 'Scheme Name  Units  NAV  Current Value', 'Axis Bluechip Fund Direct Growth  100.5  50.00  5,025',
    'Sovereign Gold Bonds', 'Security  Qty  Price  Value', 'SGB 2028 Sr IV  5  12,000.00  60,000',
    'Fixed Deposits', 'Bank  Principal  Rate  Start Date  Maturity Date', 'SBI Term Deposit  1,00,000  7.10%  01/04/2025  01/04/2027'
  ].join('\n');
  var d = C.parsePlainText(t);
  var by = function (k) { return d.filter(function (x) { return (x.type === 'stock' ? (C.debtKind(x) || 'stock') : x.type) === k; }); };
  assert.strictEqual(by('stock').length, 2);
  assert.strictEqual(by('mf').length, 1);
  assert.strictEqual(by('sgb').length, 1);
  assert.strictEqual(by('sgb')[0].qty, 5);
  var fd = by('fd');
  assert.strictEqual(fd.length, 1);
  assert.strictEqual(fd[0].name, 'SBI Term Deposit');
  assert.strictEqual(fd[0].avgPrice, 100000);
  assert.strictEqual(fd[0].rate, 7.1);
  assert.strictEqual(fd[0].date, '2025-04-01');
  assert.strictEqual(fd[0].maturityDate, '2027-04-01');
});
check('plain lists without section titles parse as before', function () {
  var d = C.parsePlainText('INFY 10 1500\nHDFCBANK 5 1600');
  assert.strictEqual(d.length, 2);
  assert.ok(d.every(function (x) { return x.type === 'stock'; }));
});

if (fails) { console.log(fails + ' failed'); process.exit(1); }
console.log('all checks passed');
