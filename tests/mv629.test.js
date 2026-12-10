// 6.30: the round pull tab is a breathing star, drawn not emoji.
// Run: node tests/mv629.test.js
var fs = require('fs');
var path = require('path');
var root = path.join(__dirname, '..');
function rd(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }

var fails = 0;
function check(name, fn) {
  try { fn(); console.log('ok   ' + name); }
  catch (e) { fails++; console.log('FAIL ' + name + ': ' + e.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }

var css = rd('css/app.css');
var nav = rd('js/app/nav.js');
var tabCss = css.slice(css.indexOf('.sp-tab {'), css.indexOf('@media (prefers-reduced-motion: reduce) { body.sp-pulse .sp-tab::before'));
var tabMarkup = nav.slice(nav.indexOf('class="sp-tab"'), nav.indexOf('class="sp-tab"') + 400);

check('the round tab is gone: no pill, no round background, no glyph', function () {
  assert(/\.sp-tab \{[^}]*background: none/.test(tabCss), 'no background behind the star');
  assert(!/border-radius: 50%/.test(tabCss.slice(0, 400)), 'not a circle any more');
  assert(/\.sp-tab span \{ display: none; \}/.test(tabCss), 'the old glyph is hidden');
  assert(tabMarkup.indexOf('\u2728') < 0, 'no sparkle emoji in the tab');
  assert(!/[\u2600-\u27BF\uD83C-\uDBFF]/.test(tabMarkup), 'no emoji at all in the tab markup');
});

check('the star is drawn, so it scales smoothly and looks the same on every phone', function () {
  assert(/\.sp-tab::before \{[^}]*clip-path: polygon\(/.test(tabCss), 'the star is a clip-path polygon');
  assert(/transform-origin: 50% 55%/.test(tabCss), 'it grows from its own centre');
});

check('it breathes slowly, and only when the pulse is on', function () {
  var m = tabCss.match(/body\.sp-pulse \.sp-tab::before \{ animation: spBreathe ([\d.]+)s/);
  assert(m, 'the animation is behind body.sp-pulse');
  assert(parseFloat(m[1]) >= 3, 'slow, not a blink: ' + (m && m[1]) + 's');
  var k = css.slice(css.indexOf('@keyframes spBreathe'), css.indexOf('@keyframes spBreathe') + 120);
  assert(/0%, 100% \{ transform: scale\(1\)/.test(k) && /50% \{ transform: scale\(1\.14\)/.test(k), 'it grows and comes back, no flash');
});

check('it sits still while the panel is open, so it does not breathe at him while he reads', function () {
  assert(/body\.sp-open \.sp-tab::before \{ animation: none; transform: scale\(1\.06\); \}/.test(tabCss), 'no breathing when open');
  assert(/body\.sp-open \.sp-tab \{ opacity: \.82; \}/.test(tabCss), 'and it is clearly there to tap again');
});

check('it fades while he scrolls and comes back when the screen is still', function () {
  assert(/body\.sp-scrolling \.sp-tab \{ opacity: \.1; \}/.test(tabCss), 'almost gone while scrolling');
  assert(/body\.sp-scrolling \.sp-tab::before \{ animation: none; \}/.test(tabCss), 'and still while scrolling');
  assert(/addEventListener\('scroll'/.test(nav) && /classList\.add\('sp-scrolling'\)/.test(nav), 'the scroll listener');
  assert(/setTimeout\(\(\) => \{ document\.body\.classList\.remove\('sp-scrolling'\); \}, 520\)/.test(nav), 'and it comes back half a second after the screen stops');
});

check('the phone\u2019s reduced-motion setting is respected, the same rule the ticker follows', function () {
  assert(/@media \(prefers-reduced-motion: reduce\) \{ body\.sp-pulse \.sp-tab::before \{ animation: none; \} \}/.test(css), 'one size, no breathing');
});

check('the pulse is one gate, so removing it is one line', function () {
  assert(/function spPulseOn\(\) \{ return S\.settings\.spPulse !== false; \}/.test(nav), 'one function decides');
  assert(/document\.body\.classList\.toggle\('sp-pulse', spPulseOn\(\)\);/.test(nav), 'and one line applies it');
});

check('two switches: stop the breathing, or remove the star with the panel', function () {
  assert(/'#spPulse', body\)\.onchange/.test(nav), 'the breathing switch');
  assert(/S\.settings\.spPulse = this\.checked/.test(nav), 'saved on the device');
  assert(/'#spOn', body\)\.onchange = function \(\) \{ S\.settings\.sidePanel = this\.checked/.test(nav), 'and Show side panel off still removes the whole panel');
  assert(/id="spPulse"\$\{\(spPulseOn\(\) \? ' checked' : ''\)\}/.test(nav), 'on by default');
});

check('a swipe near the star belongs to the page', function () {
  assert(nav.indexOf("// 4.26: swipe the handle toward the screen") < 0, 'the edge-swipe gesture on the tab is gone');
  assert(/the star is a tap target only/.test(nav), 'and the reason is written down');
  assert(/\$\('#spTab', box\)\.onclick/.test(nav), 'tap still opens and closes the panel');
});

check('nothing else moves: the star has its own hit area and takes no space in the layout', function () {
  assert(/\.sp-tab::after \{ content: ''; position: absolute; inset: -12px; \}/.test(tabCss), 'a finger target that is not layout');
  assert(/\.side-panel \{ position: fixed;/.test(css), 'the panel is still fixed, so no content is pushed');
});

check('version 6.30 everywhere, with this build in the notes', function () {
  var v = JSON.parse(rd('version.json'));
  assert(v.version === '6.34', 'version.json');
  assert(v.history[0].version === '6.34', 'history carries it first');
  var notes = v.notes.join(' ');
  assert(notes.indexOf('star that grows and shrinks') > 0, 'the notes say what changed');
  assert(notes.indexOf('stops breathing') > 0, 'including what it does while the panel is open');
  assert(rd('js/app.js').indexOf("var APP_VERSION = '6.34'") > 0, 'APP_VERSION');
  assert(rd('sw.js').indexOf("var VERSION = 'b2-web-v6.34'") > 0, 'sw.js VERSION');
  assert(rd('README.md').indexOf('# Dugar MarketView (web app) v6.34') === 0, 'README title');
});

if (fails) { console.log('\n' + fails + ' check(s) failed'); process.exit(1); }
console.log('\nall 6.30 checks passed');
