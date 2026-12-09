/* MarketView 6.10 - basic price and technical scans on daily bars. Pure functions, browser (window.Scans) and Node.
 *  - features(b): one pass over a stock's daily bars ({t,o,h,l,c,v}) -> the numbers every scan needs (SMAs, RSI, 52-week range, returns, volume)
 *  - run(list): list of { y, sym, f } -> { scanId: [ { y, sym, price, chg, val, key } ] }, counts and results for every scan in SCANS
 *  - breadth(list): advances / declines, share above the 20 / 50 / 200 day average, 52-week highs and lows, advance-decline line
 * Rule-based screens on end-of-day closes from the free price feed already in the app. They describe price action, they are not advice.
 * Fails soft: a stock with fewer bars than a scan needs is simply left out of that scan. Volume scans skip stocks that have no volume. */
((root => {
  'use strict';
  function fin(x) { return typeof x === 'number' && isFinite(x); }
  function smaAt(c, n, i) { if (i + 1 < n || i < 0) return NaN; let s = 0; for (let k = i - n + 1; k <= i; k++) s += c[k]; return s / n; }
  function rsi14(c) {
    const n = 14; if (c.length < n + 2) return NaN;
    let g = 0, l = 0;
    for (let i = 1; i <= n; i++) { const d = c[i] - c[i - 1]; if (d > 0) g += d; else l -= d; }
    g /= n; l /= n;
    for (let i = n + 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g = (g * (n - 1) + (d > 0 ? d : 0)) / n; l = (l * (n - 1) + (d < 0 ? -d : 0)) / n; }
    return l === 0 ? 100 : 100 - 100 / (1 + g / l);
  }
  function maxOf(a, from, to) { let m = -Infinity; for (let i = Math.max(0, from); i <= to; i++) if (fin(a[i]) && a[i] > m) m = a[i]; return m; }
  function minOf(a, from, to) { let m = Infinity; for (let i = Math.max(0, from); i <= to; i++) if (fin(a[i]) && a[i] < m) m = a[i]; return m; }
  function istDay(ms) { return new Date(ms + 19800000).toISOString().slice(0, 10); }
  function features(b) {
    if (!b || !b.c || b.c.length < 30) return null;
    const c = b.c, h = b.h || c, l = b.l || c, o = b.o || c, v = b.v || [];
    const i = c.length - 1, p = i - 1;
    const f = { n: c.length, c: c[i], pc: c[p], o: o[i], h: h[i], l: l[i], day: b.t && b.t[i] ? istDay(b.t[i]) : '' };
    f.chg = (c[i] / c[p] - 1) * 100;
    [20, 50, 100, 200].forEach(n => { f['s' + n] = smaAt(c, n, i); f['ps' + n] = smaAt(c, n, p); });
    f.rsi = rsi14(c);
    const w = Math.min(251, i - 1);
    f.hi52 = maxOf(h, i - w, p); f.lo52 = minOf(l, i - w, p); // the range before today, so a new high is a real breakout
    f.hi52all = Math.max(f.hi52, h[i]); f.lo52all = Math.min(f.lo52, l[i]);
    f.pos52 = f.hi52all > f.lo52all ? (c[i] - f.lo52all) / (f.hi52all - f.lo52all) : NaN;
    f.hi20 = maxOf(h, i - 20, p); f.lo20 = minOf(l, i - 20, p);
    f.pdh = h[p]; f.pdl = l[p];
    f.gap = (o[i] / c[p] - 1) * 100;
    f.r21 = i >= 21 ? (c[i] / c[i - 21] - 1) * 100 : NaN;
    f.r55 = i >= 55 ? (c[i] / c[i - 55] - 1) * 100 : NaN;
    f.up3 = i >= 3 && c[i] > c[i - 1] && c[i - 1] > c[i - 2] && c[i - 2] > c[i - 3];
    f.dn3 = i >= 3 && c[i] < c[i - 1] && c[i - 1] < c[i - 2] && c[i - 2] < c[i - 3];
    let vs = 0, vn = 0; for (let k = i - 20; k < i; k++) if (k >= 0 && fin(v[k]) && v[k] > 0) { vs += v[k]; vn++; }
    f.vr = vn >= 10 && fin(v[i]) && v[i] > 0 ? v[i] / (vs / vn) : NaN;
    // 50 / 200 cross in the last 5 sessions
    f.golden = false; f.death = false;
    for (let k = i - 4; k <= i; k++) { const a = smaAt(c, 50, k), b2 = smaAt(c, 200, k), a0 = smaAt(c, 50, k - 1), b0 = smaAt(c, 200, k - 1); if (fin(a) && fin(b2) && fin(a0) && fin(b0)) { if (a0 <= b0 && a > b2) f.golden = true; if (a0 >= b0 && a < b2) f.death = true; } }
    return f;
  }
  function pct(x) { return (x >= 0 ? '+' : '') + x.toFixed(1) + '%'; }
  function near(f, n) { const s = f['s' + n]; return fin(s) && Math.abs(f.c / s - 1) <= 0.01 ? { val: `${n} SMA ${s.toFixed(1)} (${pct((f.c / s - 1) * 100)})`, key: Math.abs(f.c / s - 1) } : null; }
  function crossUp(f, n) { const s = f['s' + n], ps = f['ps' + n]; return fin(s) && fin(ps) && f.pc <= ps && f.c > s ? { val: `crossed ${n} SMA ${s.toFixed(1)}`, key: -(f.c / s - 1) } : null; }
  function crossDn(f, n) { const s = f['s' + n], ps = f['ps' + n]; return fin(s) && fin(ps) && f.pc >= ps && f.c < s ? { val: `fell below ${n} SMA ${s.toFixed(1)}`, key: (f.c / s - 1) } : null; }
  // [id, group, short code, label, test(f, ctx)]  ctx = { med21, med55 } (median return of the scanned stocks)
  const SCANS = [
    ['pdb', 'price', 'PD', 'Closed above previous day high', f => f.c > f.pdh ? { val: `above ${f.pdh.toFixed(1)}`, key: -(f.c / f.pdh - 1) } : null],
    ['pdd', 'price', 'PD', 'Closed below previous day low', f => f.c < f.pdl ? { val: `below ${f.pdl.toFixed(1)}`, key: (f.c / f.pdl - 1) } : null],
    ['b20', 'price', '20D', '20-day breakout', f => f.c > f.hi20 ? { val: `above 20D high ${f.hi20.toFixed(1)}`, key: -(f.c / f.hi20 - 1) } : null],
    ['d20', 'price', '20D', '20-day breakdown', f => f.c < f.lo20 ? { val: `below 20D low ${f.lo20.toFixed(1)}`, key: (f.c / f.lo20 - 1) } : null],
    ['h52', 'price', '52W', 'New 52-week high', f => f.n >= 120 && f.c > f.hi52 ? { val: `above ${f.hi52.toFixed(1)}`, key: -(f.c / f.hi52 - 1) } : null],
    ['n52', 'price', '52W', 'Near 52-week high (within 3%)', f => f.n >= 120 && f.c <= f.hi52 && f.c >= f.hi52 * 0.97 ? { val: `${((1 - f.c / f.hi52) * 100).toFixed(1)}% below ${f.hi52.toFixed(1)}`, key: f.c / f.hi52 - 1 } : null],
    ['l52', 'price', '52W', 'New 52-week low', f => f.n >= 120 && f.c < f.lo52 ? { val: `below ${f.lo52.toFixed(1)}`, key: (f.c / f.lo52 - 1) } : null],
    ['m52', 'price', '52W', 'Near 52-week low (within 3%)', f => f.n >= 120 && f.c >= f.lo52 && f.c <= f.lo52 * 1.03 ? { val: `${((f.c / f.lo52 - 1) * 100).toFixed(1)}% above ${f.lo52.toFixed(1)}`, key: f.c / f.lo52 - 1 } : null],
    ['top', 'price', 'RNG', 'Top 10% of 52-week range', f => f.n >= 120 && fin(f.pos52) && f.pos52 >= 0.9 ? { val: `${Math.round(f.pos52 * 100)}% of range`, key: -f.pos52 } : null],
    ['bot', 'price', 'RNG', 'Bottom 10% of 52-week range', f => f.n >= 120 && fin(f.pos52) && f.pos52 <= 0.1 ? { val: `${Math.round(f.pos52 * 100)}% of range`, key: f.pos52 } : null],
    ['up3', 'price', '3D', 'Up three sessions in a row', f => f.up3 ? { val: `today ${pct(f.chg)}`, key: -f.chg } : null],
    ['dn3', 'price', '3D', 'Down three sessions in a row', f => f.dn3 ? { val: `today ${pct(f.chg)}`, key: f.chg } : null],
    ['gup', 'price', '1D', 'Gap up 1% or more', f => f.gap >= 1 ? { val: `opened ${pct(f.gap)}`, key: -f.gap } : null],
    ['gdn', 'price', '1D', 'Gap down 1% or more', f => f.gap <= -1 ? { val: `opened ${pct(f.gap)}`, key: f.gap } : null],
    ['g21', 'price', 'AR', 'Up 10% or more in 21 sessions', f => fin(f.r21) && f.r21 >= 10 ? { val: `21D ${pct(f.r21)}`, key: -f.r21 } : null],
    ['l21', 'price', 'AR', 'Down 10% or more in 21 sessions', f => fin(f.r21) && f.r21 <= -10 ? { val: `21D ${pct(f.r21)}`, key: f.r21 } : null],
    ['g55', 'price', 'AR', 'Up 20% or more in 55 sessions', f => fin(f.r55) && f.r55 >= 20 ? { val: `55D ${pct(f.r55)}`, key: -f.r55 } : null],
    ['l55', 'price', 'AR', 'Down 20% or more in 55 sessions', f => fin(f.r55) && f.r55 <= -20 ? { val: `55D ${pct(f.r55)}`, key: f.r55 } : null],
    ['rs21', 'price', 'RS', 'Stronger than the group, 21 sessions (5 pts or more)', (f, x) => fin(f.r21) && fin(x.med21) && f.r21 - x.med21 >= 5 ? { val: `${pct(f.r21)} vs group ${pct(x.med21)}`, key: -(f.r21 - x.med21) } : null],
    ['rw21', 'price', 'RS', 'Weaker than the group, 21 sessions (5 pts or more)', (f, x) => fin(f.r21) && fin(x.med21) && x.med21 - f.r21 >= 5 ? { val: `${pct(f.r21)} vs group ${pct(x.med21)}`, key: (f.r21 - x.med21) } : null],
    ['rs55', 'price', 'RS', 'Stronger than the group, 55 sessions (8 pts or more)', (f, x) => fin(f.r55) && fin(x.med55) && f.r55 - x.med55 >= 8 ? { val: `${pct(f.r55)} vs group ${pct(x.med55)}`, key: -(f.r55 - x.med55) } : null],
    ['rw55', 'price', 'RS', 'Weaker than the group, 55 sessions (8 pts or more)', (f, x) => fin(f.r55) && fin(x.med55) && x.med55 - f.r55 >= 8 ? { val: `${pct(f.r55)} vs group ${pct(x.med55)}`, key: (f.r55 - x.med55) } : null],
    ['nr20', 'tech', '20', 'Closing near 20 SMA (within 1%)', f => near(f, 20)],
    ['nr50', 'tech', '50', 'Closing near 50 SMA (within 1%)', f => near(f, 50)],
    ['nr100', 'tech', '100', 'Closing near 100 SMA (within 1%)', f => near(f, 100)],
    ['nr200', 'tech', '200', 'Closing near 200 SMA (within 1%)', f => near(f, 200)],
    ['cu20', 'tech', '20', 'Close crossing 20 SMA from below', f => crossUp(f, 20)],
    ['cd20', 'tech', '20', 'Close crossing 20 SMA from above', f => crossDn(f, 20)],
    ['cu50', 'tech', '50', 'Close crossing 50 SMA from below', f => crossUp(f, 50)],
    ['cd50', 'tech', '50', 'Close crossing 50 SMA from above', f => crossDn(f, 50)],
    ['cu100', 'tech', '100', 'Close crossing 100 SMA from below', f => crossUp(f, 100)],
    ['cd100', 'tech', '100', 'Close crossing 100 SMA from above', f => crossDn(f, 100)],
    ['cu200', 'tech', '200', 'Close crossing 200 SMA from below', f => crossUp(f, 200)],
    ['cd200', 'tech', '200', 'Close crossing 200 SMA from above', f => crossDn(f, 200)],
    ['gold', 'tech', 'X', 'Golden cross (50 over 200 SMA, last 5 sessions)', f => f.golden ? { val: `50 SMA ${f.s50.toFixed(1)} over 200 SMA ${f.s200.toFixed(1)}`, key: 0 } : null],
    ['dead', 'tech', 'X', 'Death cross (50 under 200 SMA, last 5 sessions)', f => f.death ? { val: `50 SMA ${f.s50.toFixed(1)} under 200 SMA ${f.s200.toFixed(1)}`, key: 0 } : null],
    ['abv', 'tech', 'T', 'Above 20, 50 and 200 SMA', f => fin(f.s200) && f.c > f.s20 && f.c > f.s50 && f.c > f.s200 ? { val: `${pct((f.c / f.s200 - 1) * 100)} over 200 SMA`, key: -(f.c / f.s200 - 1) } : null],
    ['blw', 'tech', 'T', 'Below 20, 50 and 200 SMA', f => fin(f.s200) && f.c < f.s20 && f.c < f.s50 && f.c < f.s200 ? { val: `${pct((f.c / f.s200 - 1) * 100)} vs 200 SMA`, key: (f.c / f.s200 - 1) } : null],
    ['ob', 'tech', 'RSI', 'RSI 70 or more (overbought)', f => fin(f.rsi) && f.rsi >= 70 ? { val: `RSI ${f.rsi.toFixed(0)}`, key: -f.rsi } : null],
    ['os', 'tech', 'RSI', 'RSI 30 or less (oversold)', f => fin(f.rsi) && f.rsi <= 30 ? { val: `RSI ${f.rsi.toFixed(0)}`, key: f.rsi } : null],
    ['vs', 'volume', 'V', 'Volume 2x the 20-day average', f => fin(f.vr) && f.vr >= 2 ? { val: `${f.vr.toFixed(1)}x volume`, key: -f.vr } : null],
    ['vsu', 'volume', 'V', 'High volume with price up', f => fin(f.vr) && f.vr >= 1.5 && f.chg > 0 ? { val: `${f.vr.toFixed(1)}x volume, ${pct(f.chg)}`, key: -f.vr } : null],
    ['vsd', 'volume', 'V', 'High volume with price down', f => fin(f.vr) && f.vr >= 1.5 && f.chg < 0 ? { val: `${f.vr.toFixed(1)}x volume, ${pct(f.chg)}`, key: -f.vr } : null]
  ];
  const GROUPS = [['price', 'Price scans', 'Breakouts, 52-week range, returns, relative strength'], ['tech', 'Technical scans', 'Moving averages, crossings, RSI'], ['volume', 'Volume scans', 'Volume spikes (needs volume in the price feed)']];
  function median(a) { const s = a.filter(fin).sort((x, y) => { return x - y; }); if (!s.length) return NaN; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function run(list) {
    const ctx = { med21: median(list.map(e => { return e.f.r21; })), med55: median(list.map(e => { return e.f.r55; })) };
    const out = {};
    SCANS.forEach(s => {
      const rows = [];
      list.forEach(e => {
        let r = null; try { r = s[4](e.f, ctx); } catch (x) { r = null; }
        if (r) rows.push({ y: e.y, sym: e.sym, name: e.name || '', price: e.f.c, chg: e.f.chg, val: r.val, key: r.key });
      });
      rows.sort((a, b) => { return a.key - b.key || (a.sym < b.sym ? -1 : 1); });
      out[s[0]] = rows;
    });
    return out;
  }
  function breadth(list, series) {
    const b = { n: list.length, adv: 0, dec: 0, flat: 0, a20: 0, a50: 0, a200: 0, n20: 0, n50: 0, n200: 0, hi: 0, lo: 0, day: '' };
    list.forEach(e => {
      const f = e.f; if (f.day > b.day) b.day = f.day;
      if (f.chg > 0.005) b.adv++; else if (f.chg < -0.005) b.dec++; else b.flat++;
      [20, 50, 200].forEach(n => { if (fin(f['s' + n])) { b['n' + n]++; if (f.c > f['s' + n]) b['a' + n]++; } });
      if (f.n >= 120 && f.c >= f.hi52 * 0.98) b.hi++;
      if (f.n >= 120 && f.c <= f.lo52 * 1.02) b.lo++;
    });
    b.mood = b.adv + b.dec ? b.adv / (b.adv + b.dec) : 0.5;
    b.line = series || [];
    return b;
  }
  // advances minus declines per IST day over the last `days` sessions, from each stock's own bars
  function adLine(bars, days) {
    const m = {};
    bars.forEach(b => { if (!b || !b.c || !b.t) return; for (let i = Math.max(1, b.c.length - days - 1); i < b.c.length; i++) { const d = istDay(b.t[i]); const x = m[d] || (m[d] = { a: 0, d: 0 }); if (b.c[i] > b.c[i - 1]) x.a++; else if (b.c[i] < b.c[i - 1]) x.d++; } });
    const ks = Object.keys(m).sort().slice(-days); let cum = 0;
    return ks.map(k => { cum += m[k].a - m[k].d; return { d: k, a: m[k].a, dc: m[k].d, cum: cum }; });
  }
  function csv(rows) {
    const q = v => { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return ['Symbol,Name,Price,Day change %,Detail'].concat(rows.map(r => { return [r.sym, r.name, r.price.toFixed(2), r.chg.toFixed(2), r.val].map(q).join(','); })).join('\n');
  }
  const api = { features: features, run: run, breadth: breadth, adLine: adLine, csv: csv, SCANS: SCANS, GROUPS: GROUPS, smaAt: smaAt, rsi14: rsi14, median: median };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Scans = api;
})(typeof window !== 'undefined' ? window : globalThis));
