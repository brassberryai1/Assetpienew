# Testing

## Run
```sh
for f in js/*.js sw.js relay/worker.js; do node --check "$f"; done      # syntax
mkdir -p /tmp/t && for t in tests/*.test.js; do node "$t" || break; done # all tests
node tests/holdingsummary.test.js                                       # one test
```
Every test file ends with `all checks passed` / `all passed` (a few older ones print `all ok` / `… ok`) and exits non-zero on failure. `tests/pdfdocs.test.js` writes to `/tmp/t/`.

## Layout
- `tests/*.test.js`: standalone Node scripts, no framework. They `require('../js/core.js')` and other Node-compatible modules.
- `tests/appsrc.js`: returns `js/app.js` + every `js/app/*.js` as one string for tests that read the UI source (themes, versions, heat colours).
- `tests/fixtures/`: text fixtures. Never commit personal PDFs or real account numbers — commit extracted text with identifiers replaced (e.g. `holdings-summary-angel.txt`).

## Add a test
```js
'use strict';
var assert = require('assert');
var C = require('../js/core.js');
var fails = 0;
function check(name, fn) { try { fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); } }
check('what it proves', function () { assert.strictEqual(C.parsePlainText('INFY 10 1500').length, 1); });
if (fails) { console.log(fails + ' failed'); process.exit(1); }
console.log('all checks passed');
```
Name it `tests/<feature>.test.js`. A failing test is fixed in the code, not by changing the assertion, unless the required behaviour changed. State-shape changes need an idempotent `C.migrate()` test.

## Theme checks
`tests/softglass.test.js` (4.18: Soft Glass themes registered, new dot, preview, contrast on blended glass cards), `tests/themecontrast.test.js` (WCAG ratios, green gain / red loss, registration in `THEMES` / `THEME_KITS`, picker preview, bundled fonts, precache) and `tests/themecolors.test.js` (banner, market cube, KPI tiles, PDF header colours, version sync). Add new kit CSS files to both tests' CSS lists.

## PWA check (local server)
1. `python3 -m http.server 8080` in the repo root; open `http://localhost:8080/`.
2. DevTools › Application: service worker `sw.js` activated, cache `b2-web-v<version>` holds the SHELL files.
3. Go offline and reload: the app and lazy screens still open.
4. Optional visual check: headless Chromium (Playwright) at 390×844, set `S.settings.theme` and call `applyTheme()`, then screenshot.
