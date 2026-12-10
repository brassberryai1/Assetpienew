/* node tests/mv618.test.js - 6.18: every theme card in Settings > Theme must draw a preview.
 * Rajiv (Dec 9, 2026): the six 6.10 themes (Onyx Gold, Slate Navy, Dusk Sunset, Harbor Beige, Prism, Meadow Coral) showed
 * only the name and the description over an empty box, because css/kits-6-10.css never carried the .thp-* preview rules
 * the other kits have. This test fails if any theme in THEME_KITS has no preview, so a new theme cannot ship without one. */
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..'), rd = function (f) { return fs.readFileSync(path.join(root, f), 'utf8'); };
var fails = 0;
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); } }

var kitsSrc = rd('js/app/themes.js');
var kitIds = [];
kitsSrc.slice(kitsSrc.indexOf('var THEME_KITS = ['), kitsSrc.indexOf('function themesPickerHtml')).replace(/\['([a-z0-9]+)',/g, function (m, id) { kitIds.push(id); return m; });
var css = fs.readdirSync(path.join(root, 'css')).filter(function (f) { return /\.css$/.test(f); })
  .map(function (f) { return rd('css/' + f); }).join('\n');
var key = function (id) { return id === 'auto' ? 'default' : id; };
function hasPreview(id) {
  var k = key(id);
  var m = css.match(new RegExp('\\.thp-' + k + '\\s+\\.thp-m\\s*\\{[^}]*background'));
  var c = css.match(new RegExp('\\.thp-' + k + '\\s+\\.c\\s*\\{[^}]*background'));
  return !!(m && c);
}

check('the picker lists every kit theme', function () {
  assert.ok(kitIds.length >= 65, 'kits found: ' + kitIds.length);
  ['auto', 'onyxgold', 'slatenavy', 'dusksunset', 'harborbeige', 'prismdark', 'meadowcoral', 'icesquircle', 'forest', 'wallet'].forEach(function (id) {
    assert.ok(kitIds.indexOf(id) >= 0, 'kit ' + id + ' is listed');
  });
});

check('every theme card has a painted preview (page and card background)', function () {
  var missing = kitIds.filter(function (id) { return !hasPreview(id); });
  assert.deepStrictEqual(missing, [], 'themes with no preview: ' + missing.join(', '));
});

check('the six 6.10 themes have their own preview, in their own colours', function () {
  var want = { onyxgold: '#161514', slatenavy: '#e4e8ef', dusksunset: '#1f1727', harborbeige: '#e3ebf1', prismdark: '#1c1e25', meadowcoral: '#f4efe9' };
  Object.keys(want).forEach(function (id) {
    var m = css.match(new RegExp('\\.thp-' + id + '\\s+\\.thp-m\\s*\\{[^}]*background:\\s*([^;]+);'));
    assert.ok(m, 'preview rule for ' + id);
    assert.strictEqual(m[1].trim(), want[id], id + ' page colour');
    assert.ok(new RegExp('\\.thp-' + id + '\\s+\\.s\\s*\\{[^}]*background').test(css), id + ' accent swatch');
    assert.ok(new RegExp('\\.thp-' + id + '\\s+\\.h\\s*\\{[^}]*background').test(css), id + ' top bar');
  });
});

check('the new preview rules live in the kit file that owns those themes', function () {
  var k = rd('css/kits-6-10.css');
  ['onyxgold', 'slatenavy', 'dusksunset', 'harborbeige', 'prismdark', 'meadowcoral'].forEach(function (id) {
    assert.ok(k.indexOf('.thp-' + id + ' .thp-m {') > 0, id + ' in kits-6-10.css');
  });
  // no preview rule for a theme that is not in the picker
  var ids = (k.match(/\.thp-([a-z0-9]+) \.thp-m \{/g) || []).map(function (s) { return s.replace(/\.thp-| \.thp-m \{/g, ''); });
  ids.forEach(function (id) { assert.ok(kitIds.some(function (x) { return key(x) === id; }), 'orphan preview rule: ' + id); });
});

check('version 6.24 everywhere, release notes and guide', function () {
  var v = JSON.parse(rd('version.json'));
  assert.strictEqual(v.version, '6.35');
  assert.strictEqual(v.history[0].version, '6.35');
  assert.ok(/APP_VERSION = '6\.35'/.test(rd('js/app.js')), 'APP_VERSION');
  assert.ok(/var VERSION = 'b2-web-v6\.35'/.test(rd('sw.js')), 'sw.js VERSION');
  assert.ok(rd('README.md').indexOf('# Dugar MarketView (web app) v6.35') === 0, 'README title');
  assert.ok(rd('README.md').indexOf('## New in 6.24') > 0, 'README release notes');
  var g = rd('UPLOAD-GUIDE.txt');
  assert.ok(g.indexOf('MarketView 6.35') === 0 && g.indexOf('market-view-6.35') > 0 && g.indexOf('"version": "6.35"') > 0, 'upload guide');
});

console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
