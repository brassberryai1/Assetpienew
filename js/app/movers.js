/* MarketView 6.30 · Movers strip
 *
 * "Last 5 / 10 min me koi share me jyada move hui ho to who bhi batye before market indices."
 *
 * The 5 and 10 minute numbers come from the prices THIS app collected while it was open. There is no intraday history
 * feed behind them, so the tape is a local record: one point per stock per refresh, kept in localStorage so a reload or
 * a closed app does not lose the last hour, capped so it cannot grow.
 *
 * The rule: a window with no point near its start shows nothing for that stock and says so in words. It never shows a
 * number it cannot stand behind, and a gap is never filled with zero. Two windows, never blended into one figure.
 */
'use strict';
var MV_TAPE_KEY = 'mv_px_tape_v1';
var MV_KEEP_MS = 75 * 60000;    // keep a little over an hour of prices
var MV_MAX_POINTS = 240;        // per stock; at one a minute that is four hours, and the age cap bites first
var MV_MIN_GAP_MS = 25000;      // a second identical price inside 25 s is not a new point
var MV_NEAR_MS = 90000;         // a point has to be within 90 s of the moment a window asks for
var MV_WIN = 5;                 // the window on screen: 5 or 10 minutes
var MV_TAPE = null, MV_SAVE_AT = 0;

function mvSyms() {
  var out = [];
  (S.holdings || []).forEach(function (h) {
    if (h.type !== 'stock' || !h.symbol) return;
    var ys = C.yahooSymbol(h.symbol, h.exchange || 'NSE');
    if (ys && out.indexOf(ys) < 0) out.push(ys);
  });
  return out;
}
function mvName(ys) {
  var h = (S.holdings || []).filter(function (x) { return x.type === 'stock' && x.symbol && C.yahooSymbol(x.symbol, x.exchange || 'NSE') === ys; })[0];
  return (h && (h.name || h.symbol)) || ys.replace(/\.(NS|BO)$/, '');
}
function mvTapeLoad() {
  if (MV_TAPE) return MV_TAPE;
  MV_TAPE = {};
  try { var raw = localStorage.getItem(MV_TAPE_KEY); if (raw) MV_TAPE = JSON.parse(raw) || {}; } catch (e) { MV_TAPE = {}; }
  var cut = Date.now() - MV_KEEP_MS;
  Object.keys(MV_TAPE).forEach(function (k) {
    var a = (MV_TAPE[k] || []).filter(function (p) { return p && p[0] >= cut && isFinite(p[1]) && p[1] > 0; });
    if (a.length) MV_TAPE[k] = a.slice(-MV_MAX_POINTS); else delete MV_TAPE[k];
  });
  return MV_TAPE;
}
function mvTapeSave(force) {
  var now = Date.now();
  if (!force && now - MV_SAVE_AT < 30000) return;   // write at most every 30 s, so a refresh is not a disk write
  MV_SAVE_AT = now;
  try { localStorage.setItem(MV_TAPE_KEY, JSON.stringify(mvTapeLoad())); } catch (e) { }
}
// called from gotPrice() after every price the app stores
function mvTapeRecord() {
  var T = mvTapeLoad(), now = Date.now(), keep = mvSyms(), changed = false;
  var today = new Date(now).toDateString();
  keep.forEach(function (ys) {
    var q = (CACHE.quotes || {})[ys];
    if (!q || !isFinite(q.price) || q.price <= 0 || q.stale) return;
    // a point is the QUOTE'S OWN time and its source, never the moment the app received it: a cached or stale price
    // arriving again is not a new tick, and two prices from different sources are two prices, not a move.
    var ts = +q.time || 0;
    if (!(ts > 0)) return;
    var a = T[ys] || [];
    var last = a[a.length - 1];
    if (last && new Date(last[0]).toDateString() !== today) a = [];   // yesterday's tape is not today's move
    if (last && last[0] >= ts) return;                                // the same quote again, or an older one
    a.push([ts, +q.price, String(q.src || '')]);
    T[ys] = a.filter(function (p) { return p[0] >= now - MV_KEEP_MS; }).slice(-MV_MAX_POINTS);
    changed = true;
  });
  Object.keys(T).forEach(function (k) { if (keep.indexOf(k) < 0) delete T[k]; });   // a sold stock leaves the tape
  if (changed) mvTapeSave(false);
}
// the point at or near `msAgo`, from the same source as the price now, and only if it is that close: a gap is not bridged
function mvPointNear(sym, msAgo, src) {
  var a = mvTapeLoad()[sym] || [];
  if (!a.length) return null;
  var target = Date.now() - msAgo, best = null, bestD = Infinity;
  for (var i = 0; i < a.length; i++) {
    if (src !== undefined && String(a[i][2] || '') !== String(src || '')) continue;   // never mix sources in one comparison
    var d = Math.abs(a[i][0] - target);
    if (d < bestD) { bestD = d; best = a[i]; }
  }
  if (!best || bestD > MV_NEAR_MS) return null;
  return best;
}
// every holding that has a price now AND a point near the start of this window
function mvRows(win) {
  var rows = [];
  mvSyms().forEach(function (ys) {
    var q = (CACHE.quotes || {})[ys];
    if (!q || !isFinite(q.price) || q.price <= 0) return;
    var from = mvPointNear(ys, win * 60000, q.src);
    if (!from || !(from[1] > 0)) return;
    if (+q.time && from[0] >= +q.time) return;   // the two points must be two different quotes, oldest first
    rows.push({ sym: ys, name: mvName(ys), from: from[1], to: +q.price, pct: (q.price - from[1]) / from[1] * 100, at: from[0], src: q.src || '' });
  });
  rows.sort(function (a, b) { return Math.abs(b.pct) - Math.abs(a.pct); });
  return rows;
}
function mvThinText(win) {
  return bi('No price from ' + win + ' min ago is on this phone yet, so nothing is shown for the last ' + win + ' minutes. The app keeps a price each time it refreshes while it is open.',
    win + ' मिनट पुराना कोई भाव इस फ़ोन पर अभी नहीं है, इसलिए पिछले ' + win + ' मिनट के लिए कुछ नहीं दिखाया गया। ऐप खुला रहने पर हर रीफ़्रेश पर एक भाव सहेजता है।');
}
function mvWhen(ms) {
  return new Date(ms).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
}
// one row of detail: name, the price it came from, the price now, and the move
function mvRowHtml(r, win, more) {
  var up = r.pct >= 0;
  return '<button type="button" class="mv-row" id="mvOpen"><span class="mv-nm">' + esc(r.name) + '</span>' +
    '<span class="mv-px">' + C.fmtNum(r.from, 2) + ' → <b>' + C.fmtNum(r.to, 2) + '</b></span>' +
    '<span class="mv-pct ' + (up ? 'up' : 'down') + '">' + (up ? '+' : '') + r.pct.toFixed(2) + '%</span>' +
    (more ? '<span class="mv-more-n">' + esc(more) + '</span>' : '') + '</button>';   // the window is named in the strip's title, so the row gives its room to the stock's name
}
function moversStripHtml() {
  var rows = mvRows(MV_WIN);
  var held = mvSyms().length;
  var seg = '<span class="mv-seg" role="group" aria-label="' + esc(bi('Mover window', 'मूवर अवधि')) + '">' +
    [5, 10].map(function (w) { return '<button type="button" data-mvwin="' + w + '" class="' + (w === MV_WIN ? 'on' : '') + '" aria-pressed="' + (w === MV_WIN) + '">' + esc(bi(w + ' min', w + ' मिनट')) + '</button>'; }).join('') + '</span>';
  var body;
  if (!held) body = '<div class="hint">' + esc(bi('No shares in your holdings yet.', 'आपकी होल्डिंग्स में अभी कोई शेयर नहीं है।')) + '</div>';
  else if (!rows.length) body = '<div class="hint mv-thin">' + esc(mvThinText(MV_WIN)) + '</div>';
  else {
    // the biggest mover carries the detail; the row itself opens the full list for this window
    // no "and N more" chip in the row: at 369 px it took the room the stock's name needed. The row opens the full list.
    body = mvRowHtml(rows[0], MV_WIN);
  }
  return '<div class="card mv-strip" id="mvStrip"><div class="row between mv-top"><b>' + esc(bi('Movers · last ' + MV_WIN + ' min', 'मूवर · पिछले ' + MV_WIN + ' मिनट')) + '</b>' + seg + '</div>' + body +
    '<div class="hint mv-src">' + esc(bi('From the prices this app collected · not a signal to trade', 'इस ऐप ने जो भाव जुटाए उनसे · खरीद-बेचने का संकेत नहीं')) + '</div></div>';
}
function mvWire() {
  var strip = document.getElementById('mvStrip');
  if (!strip) return;
  Array.prototype.forEach.call(strip.querySelectorAll('[data-mvwin]'), function (b) {
    b.onclick = function (e) { e.stopPropagation(); MV_WIN = +b.getAttribute('data-mvwin') || 5; render(true); };
  });
  var open = document.getElementById('mvOpen');
  if (open) open.onclick = function (e) { e.stopPropagation(); mvOpenList(); };
}
function mvOpenList() {
  var rows = mvRows(MV_WIN);
  openSheet(bi('Movers · last ' + MV_WIN + ' min', 'मूवर · पिछले ' + MV_WIN + ' मिनट'), function (body) {
    if (!rows.length) { body.innerHTML = '<div class="hint">' + esc(mvThinText(MV_WIN)) + '</div>'; return; }
    body.innerHTML = '<div class="mv-list">' + rows.map(function (r) { return mvRowHtml(r, MV_WIN).replace('<button type="button" class="mv-row" id="mvOpen">', '<div class="mv-row">').replace('</button>', '</div>'); }).join('') + '</div>' +
      '<div class="hint mt">' + esc(bi('Each move compares the price this app collected ' + MV_WIN + ' minutes ago with the price now. From the prices this app collected, not a signal to trade.',
        'हर बदलाव ' + MV_WIN + ' मिनट पहले इस ऐप ने जो भाव जुटाया था और अब के भाव की तुलना है। इस ऐप ने जो भाव जुटाए उनसे, खरीद-बेचने का संकेत नहीं।')) + '</div>';
  }, '', { size: 'form' });
}
