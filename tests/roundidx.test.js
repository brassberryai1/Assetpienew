/* node tests/roundidx.test.js - 6.16: Ice Squircle Sensex / Nifty tiles are round, dark, ringed. */
'use strict';
var assert = require('assert');
var fs = require('fs'), path = require('path');
function rd(p) { return fs.readFileSync(path.join(__dirname, '..', p), 'utf8'); }
var fails = 0;
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); } }

check('6.16: Ice Squircle index tiles are round with a dark fill and an outer ring', function () {
  var css = rd('css/layout-dial.css');
  var m = css.match(/html\[data-theme="icesquircle"\] \.di-tile \{([^}]*)\}/);
  assert.ok(m, 'icesquircle .di-tile rule exists');
  var body = m[1];
  assert.ok(/border-radius:\s*50%/.test(body), 'round');
  assert.ok(/aspect-ratio:\s*1\s*\/\s*1/.test(body), 'square box, so the 50% radius makes a circle');
  assert.ok(/radial-gradient/.test(body), 'dark gradient fill');
  assert.ok(/box-shadow:[^;]*0 0 0 8px var\(--card\), 0 0 0 10px var\(--line\)/.test(body), 'outer ring');
  assert.ok(/html\[data-theme="icesquircle"\] \.di-tile\.dn em \{ color: #ff9d9d; \}/.test(css), 'loss stays red');
  assert.ok(/html\[data-theme="icesquircle"\] \.di-tile em \{ color: #7ee2a8; \}/.test(css), 'gain stays green');
});

check('6.16: other themes keep their own index-tile look', function () {
  var css = rd('css/layout-dial.css');
  assert.ok(/html\[data-theme="amber3d"\] \.di-tile \{[^}]*#1b1b1f/.test(css), 'amber3d dark pills unchanged');
  assert.ok(/html\[data-theme="neoblocks"\] \.di-tile:nth-child\(1\)/.test(css), 'neoblocks tiles unchanged');
});

if (fails) { console.log(fails + ' FAIL'); process.exit(1); } else console.log('all ok');
